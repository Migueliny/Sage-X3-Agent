import { GoogleGenAI } from '@google/genai';
import {
  calculateAccrualDraft,
  reconcileBankTransaction,
  roundCurrency,
} from '../accounting-math';
import type { Locale } from '../i18n';
import { callMcpTool } from '../mcp/server';
import { getWorkbenchState, mutateWorkbenchState } from '../persistence/store';
import { loadSageX3Config } from '../sage-x3/config';
import type {
  CatalogBundle,
  FiscalPeriod,
  JournalLine,
  JournalProposal,
  ReconciliationMatchResult,
} from '../types';

async function generateOptionalAuditNarrative(
  proposal: JournalProposal,
  locale: Locale = 'es'
): Promise<string | undefined> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return undefined;
  }

  const isEn = locale === 'en';
  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    const response = await Promise.race([
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: isEn
          ? `Summarize in 2 concise, auditable sentences in English for a financial controller the following Sage X3 journal entry. Do not invent any codes.\nDocument: ${proposal.sourceDocumentRef}\nStatus: ${proposal.status}\nDebit/Credit: ${proposal.totalDebit.toFixed(2)} ${proposal.currency}\nValidations: ${proposal.reasoningSummary.validationsSummary}\nHITL Reason: ${proposal.reasoningSummary.escalationReason ?? 'None'}`
          : `Resume en 2 frases concisas y auditables en español para un controller financiero el siguiente asiento contable de Sage X3. No inventes códigos.\nDocumento: ${proposal.sourceDocumentRef}\nEstado: ${proposal.status}\nDebe/Haber: ${proposal.totalDebit.toFixed(2)} ${proposal.currency}\nValidaciones: ${proposal.reasoningSummary.validationsSummary}\nMotivo HITL: ${proposal.reasoningSummary.escalationReason ?? 'Ninguno'}`,
        config: {
          systemInstruction: isEn
            ? 'You are a senior accounting auditor specializing in Sage X3. Respond in at most 2 clear plain-text sentences without markdown.'
            : 'Eres un auditor contable senior especialista en Sage X3. Responde en máximo 2 frases claras sin formato markdown.',
        },
      }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
    ]);
    return response?.text?.trim() || undefined;
  } catch {
    return undefined;
  }
}

export async function runAccountsPayableWorkflow(params: {
  invoiceId: string;
  idempotencyKey?: string;
  locale?: Locale;
}): Promise<{
  ok: boolean;
  proposal?: JournalProposal;
  error?: string;
}> {
  const locale: Locale = params.locale ?? 'es';
  const isEn = locale === 'en';
  const state = await getWorkbenchState();
  const invoice = state.invoices.find((i) => i.invoiceId === params.invoiceId);
  if (!invoice) {
    return {
      ok: false,
      error: isEn
        ? `Invoice ${params.invoiceId} not found.`
        : `Factura ${params.invoiceId} no encontrada.`,
    };
  }

  const reprocessSuffix =
    !params.idempotencyKey &&
    (invoice.status === 'REJECTED' || invoice.status === 'EXCEPTION_FLAGGED')
      ? `-r${Date.now()}`
      : '';
  const idemKey =
    params.idempotencyKey ||
    `ap-${invoice.invoiceNumber}-${invoice.accountingDate}${reprocessSuffix}`;

  // 1. Mandatory MCP catalog & PO/receipts reads before proposal
  const catRes = await callMcpTool(
    'get_catalogs',
    { company: invoice.company, site: invoice.site },
    'agent.ap_3way_match',
    locale
  );
  if (!catRes.ok) {
    return { ok: false, error: catRes.error };
  }
  const catalogs = catRes.data as CatalogBundle;

  await callMcpTool(
    'get_fiscal_periods',
    { company: invoice.company },
    'agent.ap_3way_match',
    locale
  );
  const poRes = await callMcpTool(
    'get_purchase_orders_and_receipts',
    { company: invoice.company, poNumber: invoice.poNumber },
    'agent.ap_3way_match',
    locale
  );
  if (!poRes.ok) {
    return { ok: false, error: poRes.error };
  }

  const { purchaseOrders } = poRes.data as {
    purchaseOrders: typeof state.purchaseOrders;
  };
  const po = purchaseOrders[0];
  const supplier = catalogs.suppliers.find((s) => s.code === invoice.supplierCode);
  const accountMap = new Map(catalogs.chartOfAccounts.map((a) => [a.code, a.name]));
  const taxMap = new Map(catalogs.taxCodes.map((t) => [t.code, t]));

  // 2. Construct balanced journal entry lines (Expense + Input VAT -> Supplier Liability)
  const lines: JournalLine[] = [];
  let lineNum = 1;
  let totalDebit = 0;

  for (const invLine of invoice.lines) {
    const poLine = po?.lines.find((l) => l.lineNumber === invLine.poLineNumber);
    const expenseAcc = poLine?.expenseAccount || supplier?.defaultExpenseAccount || '600000';
    const dimCode = poLine?.dimensionCode || supplier?.defaultDimension || 'CC-PROD';
    const net = roundCurrency(invLine.lineNetAmount, catalogs.companySite.decimalPrecision);
    totalDebit = roundCurrency(totalDebit + net, catalogs.companySite.decimalPrecision);

    lines.push({
      lineNumber: lineNum++,
      accountCode: expenseAcc,
      accountName: accountMap.get(expenseAcc) || '',
      description: `${invoice.invoiceNumber} · ${invLine.description}`,
      dimensionCode: dimCode,
      taxCode: invLine.taxCode,
      debit: net,
      credit: 0,
    });

    const taxObj = taxMap.get(invLine.taxCode);
    const taxAcc = taxObj?.inputAccount || '472021';
    const taxAmt = roundCurrency(invLine.lineTaxAmount, catalogs.companySite.decimalPrecision);
    if (taxAmt > 0) {
      totalDebit = roundCurrency(totalDebit + taxAmt, catalogs.companySite.decimalPrecision);
      lines.push({
        lineNumber: lineNum++,
        accountCode: taxAcc,
        accountName: accountMap.get(taxAcc) || '',
        description: `${isEn ? 'VAT' : 'IVA'} ${invLine.taxCode} · ${invoice.invoiceNumber}`,
        dimensionCode: '',
        taxCode: invLine.taxCode,
        debit: taxAmt,
        credit: 0,
      });
    }
  }

  lines.push({
    lineNumber: lineNum++,
    accountCode: '400000',
    accountName: accountMap.get('400000') || '',
    description: `${supplier?.name || invoice.supplierCode} · ${invoice.invoiceNumber}`,
    dimensionCode: '',
    taxCode: '',
    debit: 0,
    credit: totalDebit,
  });

  // 3. Simulate journal entry via MCP Tool Gateway
  const simRes = await callMcpTool(
    'simulate_journal_entry',
    {
      idempotencyKey: idemKey,
      workflowType: 'AP_3WAY_MATCH',
      sourceDocumentId: invoice.invoiceId,
      sourceDocumentRef: invoice.invoiceNumber,
      company: invoice.company,
      site: invoice.site,
      journalCode: 'COMPR',
      accountingDate: invoice.accountingDate,
      supplierCode: invoice.supplierCode,
      declaredIban: invoice.declaredIban,
      invoiceId: invoice.invoiceId,
      isManualClosingAccrual: false,
      lines,
    },
    'agent.ap_3way_match',
    locale
  );

  if (!simRes.ok || !simRes.data) {
    return {
      ok: false,
      error:
        simRes.error ||
        (isEn ? 'Failed to simulate AP journal entry.' : 'Fallo al simular asiento AP.'),
    };
  }

  let proposal = simRes.data as JournalProposal;

  // Link invoice to live proposal status (never overwrite POSTED/PENDING_APPROVAL on replay)
  await mutateWorkbenchState((st) => {
    const liveProposal = st.proposals.find((p) => p.proposalId === proposal.proposalId);
    const effectiveStatus = liveProposal?.status ?? proposal.status;
    const inv = st.invoices.find((i) => i.invoiceId === invoice.invoiceId);
    if (inv) {
      inv.proposalId = proposal.proposalId;
      inv.status =
        effectiveStatus === 'POSTED'
          ? 'POSTED'
          : effectiveStatus === 'REJECTED'
            ? 'REJECTED'
            : effectiveStatus === 'EXCEPTION_FLAGGED'
              ? 'EXCEPTION_FLAGGED'
              : proposal.hitlEvaluation.requiresHitl || effectiveStatus === 'PENDING_APPROVAL'
                ? 'PENDING_APPROVAL'
                : 'SIMULATED';
    }
  });

  // 4. Route based on HITL governance
  if (!simRes.idempotentReplay) {
    if (proposal.hitlEvaluation.requiresHitl) {
      await callMcpTool(
        'submit_for_approval',
        {
          idempotencyKey: `hitl-${idemKey}`,
          proposalId: proposal.proposalId,
          submittedBy: 'agent.ap_3way_match',
        },
        'agent.ap_3way_match',
        locale
      );
    } else {
      const postRes = await callMcpTool(
        'post_journal_entry',
        {
          idempotencyKey: `post-${idemKey}`,
          proposalId: proposal.proposalId,
          actor: 'agent.ap_3way_match',
        },
        'agent.ap_3way_match',
        locale
      );
      if (postRes.ok && postRes.data) {
        proposal = (postRes.data as { proposal: JournalProposal }).proposal;
      }
    }

    const narrative = await generateOptionalAuditNarrative(proposal, locale);
    if (narrative) {
      await mutateWorkbenchState((st) => {
        const target = st.proposals.find((p) => p.proposalId === proposal.proposalId);
        if (target) {
          target.reasoningSummary.aiNarrative = narrative;
          proposal = target;
        }
      });
    }
  }

  const latestState = await getWorkbenchState();
  const refreshed =
    latestState.proposals.find((p) => p.proposalId === proposal.proposalId) ?? proposal;

  return { ok: true, proposal: refreshed };
}

export async function runBankReconciliationWorkflow(params: {
  bankTxId: string;
  idempotencyKey?: string;
  locale?: Locale;
}): Promise<{
  ok: boolean;
  proposal?: JournalProposal;
  match?: ReconciliationMatchResult;
  error?: string;
}> {
  const locale: Locale = params.locale ?? 'es';
  const isEn = locale === 'en';
  const cfg = loadSageX3Config();
  const state = await getWorkbenchState();
  const tx = state.bankTransactions.find((t) => t.bankTxId === params.bankTxId);
  if (!tx) {
    return {
      ok: false,
      error: isEn
        ? `Bank transaction ${params.bankTxId} not found.`
        : `Movimiento bancario ${params.bankTxId} no encontrado.`,
    };
  }

  const reprocessSuffix =
    !params.idempotencyKey && tx.status === 'EXCEPTION_FLAGGED' ? `-r${Date.now()}` : '';
  const idemKey = params.idempotencyKey || `bank-${tx.bankTxId}-${tx.bookingDate}${reprocessSuffix}`;

  const catRes = await callMcpTool(
    'get_catalogs',
    { company: tx.company, site: tx.site },
    'agent.bank_reconciliation',
    locale
  );
  if (!catRes.ok) return { ok: false, error: catRes.error };
  const catalogs = catRes.data as CatalogBundle;

  const oiRes = await callMcpTool(
    'get_open_items',
    { company: tx.company, partyType: 'ALL' },
    'agent.bank_reconciliation',
    locale
  );
  if (!oiRes.ok) return { ok: false, error: oiRes.error };
  const openItems = oiRes.data as typeof state.openItems;

  await callMcpTool(
    'get_bank_transactions',
    { company: tx.company, statementId: tx.statementId },
    'agent.bank_reconciliation',
    locale
  );

  const recon = reconcileBankTransaction(tx, openItems, cfg.policy, locale);
  const accountMap = new Map(catalogs.chartOfAccounts.map((a) => [a.code, a.name]));
  const absBank = roundCurrency(Math.abs(tx.amount), cfg.policy.decimalPrecision);
  const lines: JournalLine[] = [];

  if (recon.match.matchType === 'EXACT_MATCH' && recon.matchedOpenItem) {
    const isInflow = tx.amount >= 0;
    const subledgerAcc = recon.matchedOpenItem.partyType === 'CUSTOMER' ? '430000' : '400000';
    lines.push(
      {
        lineNumber: 1,
        accountCode: tx.bankAccountCode,
        accountName: accountMap.get(tx.bankAccountCode) || '',
        description: `${isEn ? 'Statement' : 'Extracto'} ${tx.statementId} · ${tx.reference}`,
        dimensionCode: '',
        taxCode: '',
        debit: isInflow ? absBank : 0,
        credit: isInflow ? 0 : absBank,
      },
      {
        lineNumber: 2,
        accountCode: subledgerAcc,
        accountName: accountMap.get(subledgerAcc) || '',
        description: `${isEn ? 'Open item settlement' : 'Cancelación partida'} ${recon.matchedOpenItem.documentNumber} (${recon.matchedOpenItem.partyName})`,
        dimensionCode: '',
        taxCode: '',
        debit: isInflow ? 0 : absBank,
        credit: isInflow ? absBank : 0,
      }
    );
  } else if (recon.match.matchType === 'FEE_TOLERANCE_MATCH' && recon.matchedOpenItem) {
    const feeAmt = roundCurrency(Math.abs(recon.match.varianceAmount), cfg.policy.decimalPrecision);
    const fullOpen = roundCurrency(recon.matchedOpenItem.openAmount, cfg.policy.decimalPrecision);
    lines.push(
      {
        lineNumber: 1,
        accountCode: tx.bankAccountCode,
        accountName: accountMap.get(tx.bankAccountCode) || '',
        description: `${isEn ? 'Net statement receipt' : 'Cobro neto extracto'} ${tx.reference}`,
        dimensionCode: '',
        taxCode: '',
        debit: absBank,
        credit: 0,
      },
      {
        lineNumber: 2,
        accountCode: '626000',
        accountName: accountMap.get('626000') || '',
        description: `${isEn ? 'Bank fee deducted on remittance' : 'Comisión bancaria descontada en remesa'} ${recon.matchedOpenItem.documentNumber}`,
        dimensionCode: 'CC-ADM',
        taxCode: '',
        debit: feeAmt,
        credit: 0,
      },
      {
        lineNumber: 3,
        accountCode: '430000',
        accountName: accountMap.get('430000') || '',
        description: `${isEn ? 'Full item settlement' : 'Cancelación íntegra'} ${recon.matchedOpenItem.documentNumber}`,
        dimensionCode: '',
        taxCode: '',
        debit: 0,
        credit: fullOpen,
      }
    );
  } else {
    // Unmatched suspense account 555000 (restricted -> triggers HITL)
    const isInflow = tx.amount >= 0;
    lines.push(
      {
        lineNumber: 1,
        accountCode: tx.bankAccountCode,
        accountName: accountMap.get(tx.bankAccountCode) || '',
        description: `${isEn ? 'Unidentified bank line' : 'Movimiento bancario sin identificar'}: ${tx.reference}`,
        dimensionCode: '',
        taxCode: '',
        debit: isInflow ? absBank : 0,
        credit: isInflow ? 0 : absBank,
      },
      {
        lineNumber: 2,
        accountCode: '555000',
        accountName: accountMap.get('555000') || '',
        description: `${isEn ? 'Unapplied bank suspense item' : 'Partida pendiente de aplicación'} (${tx.counterpartyName})`,
        dimensionCode: '',
        taxCode: '',
        debit: isInflow ? 0 : absBank,
        credit: isInflow ? absBank : 0,
      }
    );
  }

  const simRes = await callMcpTool(
    'simulate_journal_entry',
    {
      idempotencyKey: idemKey,
      workflowType: 'BANK_RECONCILIATION',
      sourceDocumentId: tx.bankTxId,
      sourceDocumentRef: `${tx.statementId} / ${tx.bankTxId}`,
      company: tx.company,
      site: tx.site,
      journalCode: 'BANCO',
      accountingDate: tx.bookingDate,
      isManualClosingAccrual: false,
      lines,
    },
    'agent.bank_reconciliation',
    locale
  );

  if (!simRes.ok || !simRes.data) {
    return {
      ok: false,
      error:
        simRes.error ||
        (isEn
          ? 'Failed to simulate bank reconciliation entry.'
          : 'Error al simular asiento bancario.'),
    };
  }

  let proposal = simRes.data as JournalProposal;
  const requiresReconHitl = recon.match.matchType !== 'EXACT_MATCH';

  await mutateWorkbenchState((st) => {
    const prop = st.proposals.find((p) => p.proposalId === proposal.proposalId);
    if (prop) {
      if (!simRes.idempotentReplay) {
        prop.reconciliationMatch = recon.match;
        prop.validations.push(recon.check);
        if (requiresReconHitl) {
          prop.hitlEvaluation.requiresHitl = true;
          if (!prop.hitlEvaluation.triggers.includes('UNMATCHED_BANK_EXCEPTION')) {
            prop.hitlEvaluation.triggers.push('UNMATCHED_BANK_EXCEPTION');
            prop.hitlEvaluation.reasons.push(recon.match.notes.join(' '));
          }
          prop.reasoningSummary.escalationReason = prop.hitlEvaluation.reasons.join(' ');
        }
      }
      proposal = prop;
    }

    const bankTx = st.bankTransactions.find((b) => b.bankTxId === tx.bankTxId);
    if (bankTx) {
      bankTx.proposalId = proposal.proposalId;
      bankTx.matchedOpenItemId = recon.matchedOpenItem?.openItemId;
      bankTx.status =
        proposal.status === 'POSTED'
          ? 'RECONCILED'
          : proposal.status === 'REJECTED' || proposal.status === 'EXCEPTION_FLAGGED'
            ? 'EXCEPTION_FLAGGED'
            : proposal.hitlEvaluation.requiresHitl || proposal.status === 'PENDING_APPROVAL'
              ? 'PENDING_APPROVAL'
              : 'SIMULATED';
    }
  });

  if (!simRes.idempotentReplay) {
    if (proposal.hitlEvaluation.requiresHitl) {
      await callMcpTool(
        'submit_for_approval',
        {
          idempotencyKey: `hitl-${idemKey}`,
          proposalId: proposal.proposalId,
          submittedBy: 'agent.bank_reconciliation',
        },
        'agent.bank_reconciliation',
        locale
      );
    } else {
      await callMcpTool(
        'post_journal_entry',
        {
          idempotencyKey: `post-${idemKey}`,
          proposalId: proposal.proposalId,
          actor: 'agent.bank_reconciliation',
        },
        'agent.bank_reconciliation',
        locale
      );
    }
  }

  const latestState = await getWorkbenchState();
  const refreshed =
    latestState.proposals.find((p) => p.proposalId === proposal.proposalId) ?? proposal;

  return { ok: true, proposal: refreshed, match: recon.match };
}

export async function runClosingAccrualsWorkflow(params: {
  accrualId: string;
  targetPeriod?: string;
  idempotencyKey?: string;
  locale?: Locale;
}): Promise<{
  ok: boolean;
  proposal?: JournalProposal;
  formulaExplanation?: string;
  error?: string;
}> {
  const locale: Locale = params.locale ?? 'es';
  const isEn = locale === 'en';
  const state = await getWorkbenchState();
  const accrual = state.accruals.find((a) => a.accrualId === params.accrualId);
  if (!accrual) {
    return {
      ok: false,
      error: isEn
        ? `Accrual item ${params.accrualId} not found.`
        : `Devengo ${params.accrualId} no encontrado.`,
    };
  }

  const catRes = await callMcpTool(
    'get_catalogs',
    { company: accrual.company, site: accrual.site },
    'agent.period_close',
    locale
  );
  if (!catRes.ok) return { ok: false, error: catRes.error };
  const catalogs = catRes.data as CatalogBundle;

  const perRes = await callMcpTool(
    'get_fiscal_periods',
    { company: accrual.company },
    'agent.period_close',
    locale
  );
  if (!perRes.ok) return { ok: false, error: perRes.error };
  const periods = perRes.data as FiscalPeriod[];

  const targetCode = params.targetPeriod || accrual.targetPeriod;
  const period = periods.find((p) => p.company === accrual.company && p.periodCode === targetCode);
  if (!period) {
    return {
      ok: false,
      error: isEn
        ? `Fiscal period ${targetCode} not found.`
        : `Periodo contable ${targetCode} no encontrado.`,
    };
  }

  const draft = calculateAccrualDraft(accrual, period, catalogs, locale);
  const reprocessSuffix =
    !params.idempotencyKey && accrual.status === 'REJECTED' ? `-r${Date.now()}` : '';
  const idemKey =
    params.idempotencyKey || `accrual-${accrual.accrualId}-${period.periodCode}${reprocessSuffix}`;

  // Always simulate via MCP so closed-period blocks are evaluated AND recorded in audit log
  const simRes = await callMcpTool(
    'simulate_journal_entry',
    {
      idempotencyKey: idemKey,
      workflowType: 'PERIOD_CLOSE_ACCRUAL',
      sourceDocumentId: accrual.accrualId,
      sourceDocumentRef: `${accrual.contractReference} (${period.periodCode})`,
      company: accrual.company,
      site: accrual.site,
      journalCode: 'CIERR',
      accountingDate: period.endDate,
      isManualClosingAccrual: true,
      lines: draft.lines,
    },
    'agent.period_close',
    locale
  );

  if (!simRes.ok || !simRes.data) {
    return {
      ok: false,
      error:
        simRes.error ||
        (isEn ? 'Error simulating closing accrual.' : 'Error simulando devengo.'),
    };
  }

  let proposal = simRes.data as JournalProposal;

  await mutateWorkbenchState((st) => {
    const prop = st.proposals.find((p) => p.proposalId === proposal.proposalId);
    if (prop) {
      if (!simRes.idempotentReplay) {
        prop.reasoningSummary.contextEvaluated += isEn
          ? ` · Proration formula: ${draft.formulaExplanation}`
          : ` · Cálculo prorrata: ${draft.formulaExplanation}`;
      }
      proposal = prop;
    }
    const targetAcc = st.accruals.find((a) => a.accrualId === accrual.accrualId);
    if (targetAcc) {
      targetAcc.proposalId = proposal.proposalId;
      targetAcc.status =
        proposal.status === 'POSTED'
          ? 'POSTED'
          : proposal.status === 'REJECTED'
            ? 'REJECTED'
            : 'PENDING_APPROVAL';
    }
  });

  if (!simRes.idempotentReplay) {
    await callMcpTool(
      'submit_for_approval',
      {
        idempotencyKey: `hitl-${idemKey}`,
        proposalId: proposal.proposalId,
        submittedBy: 'agent.period_close',
      },
      'agent.period_close',
      locale
    );
  }

  const latestState = await getWorkbenchState();
  const refreshed =
    latestState.proposals.find((p) => p.proposalId === proposal.proposalId) ?? proposal;

  return { ok: true, proposal: refreshed, formulaExplanation: draft.formulaExplanation };
}
