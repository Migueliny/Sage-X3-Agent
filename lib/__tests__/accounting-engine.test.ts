import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAccrualDraft,
  evaluateHitlPolicy,
  evaluateThreeWayMatch,
  reconcileBankTransaction,
  roundCurrency,
  validateCatalogs,
  validateFiscalPeriod,
  validateJournalBalance,
} from '../accounting-math';
import {
  runAccountsPayableWorkflow,
  runBankReconciliationWorkflow,
  runClosingAccrualsWorkflow,
} from '../agents/accounting-orchestrator';
import { getEngineStrings, UI_DICTIONARIES } from '../i18n';
import {
  getMockAccrualItems,
  getMockBankTransactions,
  getMockCatalogs,
  getMockFiscalPeriods,
  getMockGoodsReceipts,
  getMockOpenItems,
  getMockPurchaseOrders,
  getMockSupplierInvoices,
} from '../mock-dataset';
import { callMcpTool, handleMcpJsonRpc } from '../mcp/server';
import {
  createInitialWorkbenchState,
  getWorkbenchState,
  resetWorkbenchState,
  runWithWorkbenchSeed,
  signWorkbenchState,
} from '../persistence/store';
import type { GovernancePolicy, JournalLine } from '../types';

const DEFAULT_POLICY: GovernancePolicy = {
  autoApproveLimit: 5000,
  priceTolerancePct: 1.5,
  qtyTolerancePct: 2.0,
  bankFeeTolerance: 15,
  decimalPrecision: 2,
};

function collectLeafKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v as Record<string, unknown>, path));
    } else {
      assert.equal(typeof v, 'string', `Expected string leaf at ${path}`);
      assert.ok((v as string).trim().length > 0, `Empty translation string at ${path}`);
      keys.push(path);
    }
  }
  return keys.sort();
}

test('i18n dictionaries have 100% key parity and non-empty strings across ES and EN', () => {
  const esKeys = collectLeafKeys(UI_DICTIONARIES.es as unknown as Record<string, unknown>);
  const enKeys = collectLeafKeys(UI_DICTIONARIES.en as unknown as Record<string, unknown>);
  assert.deepEqual(esKeys, enKeys);

  const esEngineKeys = Object.keys(getEngineStrings('es')).sort();
  const enEngineKeys = Object.keys(getEngineStrings('en')).sort();
  assert.deepEqual(esEngineKeys, enEngineKeys);
});

test('validateJournalBalance enforces exact debit == credit with decimal precision in ES and EN', () => {
  const balancedLines: JournalLine[] = [
    {
      lineNumber: 1,
      accountCode: '600000',
      accountName: 'Compras',
      description: 'Compra',
      dimensionCode: 'CC-PROD',
      taxCode: 'IVA21',
      debit: 1450.123,
      credit: 0,
    },
    {
      lineNumber: 2,
      accountCode: '472021',
      accountName: 'IVA',
      description: 'IVA',
      dimensionCode: '',
      taxCode: 'IVA21',
      debit: 304.525,
      credit: 0,
    },
    {
      lineNumber: 3,
      accountCode: '400000',
      accountName: 'Proveedores',
      description: 'Prov',
      dimensionCode: '',
      taxCode: '',
      debit: 0,
      credit: roundCurrency(1450.12 + 304.53, 2),
    },
  ];

  const okEs = validateJournalBalance(balancedLines, 2, 'es');
  assert.equal(okEs.isBalanced, true);
  assert.equal(okEs.difference, 0);
  assert.ok(okEs.check.detail.includes('Asiento cuadrado'));

  const okEn = validateJournalBalance(balancedLines, 2, 'en');
  assert.equal(okEn.isBalanced, true);
  assert.ok(okEn.check.detail.includes('Entry strictly balanced'));

  const unbalancedLines = [...balancedLines];
  unbalancedLines[2] = { ...unbalancedLines[2], credit: 1754.64 };
  const badRes = validateJournalBalance(unbalancedLines, 2, 'en');
  assert.equal(badRes.isBalanced, false);
  assert.equal(badRes.difference, 0.01);
  assert.ok(badRes.check.detail.includes('out of balance'));
});

test('validateFiscalPeriod blocks CLOSED periods and flags PRE_CLOSE for HITL', () => {
  const periods = getMockFiscalPeriods('en');

  const closedRes = validateFiscalPeriod('2026-10-15', 'SOC01', periods, 'en');
  assert.equal(closedRes.canSimulate, false);
  assert.equal(closedRes.check.passed, false);
  assert.ok(closedRes.check.detail.includes('CLOSED'));

  const preCloseRes = validateFiscalPeriod('2026-11-28', 'SOC01', periods, 'en');
  assert.equal(preCloseRes.canSimulate, true);
  assert.equal(preCloseRes.canPostAutomatically, false);
  assert.equal(preCloseRes.requiresHitlPreClose, true);

  const openRes = validateFiscalPeriod('2026-12-10', 'SOC01', periods, 'en');
  assert.equal(openRes.canSimulate, true);
  assert.equal(openRes.canPostAutomatically, true);
  assert.equal(openRes.requiresHitlPreClose, false);
});

test('validateCatalogs rejects non-existent accounts, tax codes, and dimensions', () => {
  const catalogs = getMockCatalogs('en');
  const invalidLines: JournalLine[] = [
    {
      lineNumber: 1,
      accountCode: '999999',
      accountName: 'Unknown',
      description: 'Error',
      dimensionCode: 'CC-NOEXISTE',
      taxCode: 'IVA99',
      debit: 100,
      credit: 0,
    },
    {
      lineNumber: 2,
      accountCode: '400000',
      accountName: 'Suppliers',
      description: 'OK',
      dimensionCode: '',
      taxCode: '',
      debit: 0,
      credit: 100,
    },
  ];

  const res = validateCatalogs(invalidLines, catalogs, 'en');
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.includes('999999')));
  assert.ok(res.errors.some((e) => e.includes('does not exist')));
});

test('evaluateThreeWayMatch handles exact match, tolerance match, and discrepancy', () => {
  const invoices = getMockSupplierInvoices();
  const pos = getMockPurchaseOrders();
  const receipts = getMockGoodsReceipts();

  const inv1 = invoices[0];
  const m1 = evaluateThreeWayMatch(
    inv1,
    pos.find((p) => p.poNumber === inv1.poNumber) ?? null,
    receipts.filter((r) => r.poNumber === inv1.poNumber),
    DEFAULT_POLICY,
    'en'
  );
  assert.equal(m1.result.overallStatus, 'MATCHED');
  assert.equal(m1.check.passed, true);

  const inv2 = invoices[1];
  const m2 = evaluateThreeWayMatch(
    inv2,
    pos.find((p) => p.poNumber === inv2.poNumber) ?? null,
    receipts.filter((r) => r.poNumber === inv2.poNumber),
    DEFAULT_POLICY,
    'en'
  );
  assert.equal(m2.result.overallStatus, 'WITHIN_TOLERANCE');
  assert.equal(m2.check.passed, true);

  const inv3 = invoices[2];
  const m3 = evaluateThreeWayMatch(
    inv3,
    pos.find((p) => p.poNumber === inv3.poNumber) ?? null,
    receipts.filter((r) => r.poNumber === inv3.poNumber),
    DEFAULT_POLICY,
    'en'
  );
  assert.equal(m3.result.overallStatus, 'DISCREPANCY_FLAGGED');
  assert.equal(m3.check.passed, false);
  assert.ok(m3.check.detail.includes('Out-of-tolerance'));
});

test('reconcileBankTransaction matches exact, fee tolerance, and unmatched exceptions', () => {
  const txs = getMockBankTransactions();
  const openItems = getMockOpenItems();

  const r1 = reconcileBankTransaction(txs[0], openItems, DEFAULT_POLICY, 'en');
  assert.equal(r1.match.matchType, 'EXACT_MATCH');
  assert.equal(r1.match.varianceAmount, 0);

  const r2 = reconcileBankTransaction(txs[1], openItems, DEFAULT_POLICY, 'en');
  assert.equal(r2.match.matchType, 'FEE_TOLERANCE_MATCH');
  assert.equal(r2.match.varianceAmount, 11.5);

  const r3 = reconcileBankTransaction(txs[2], openItems, DEFAULT_POLICY, 'en');
  assert.equal(r3.match.matchType, 'UNMATCHED_EXCEPTION');
  assert.equal(r3.check.passed, false);
});

test('calculateAccrualDraft produces balanced prorated journal lines', () => {
  const catalogs = getMockCatalogs('en');
  const periods = getMockFiscalPeriods('en');
  const decPeriod = periods.find((p) => p.periodCode === '2026-12')!;
  const accruals = getMockAccrualItems();

  const draft = calculateAccrualDraft(accruals[0], decPeriod, catalogs, 'en');
  assert.equal(draft.periodOverlapDays, 31);
  assert.equal(draft.serviceDaysTotal, 92);
  assert.equal(draft.proratedAmount, 3100.0);
  assert.ok(draft.formulaExplanation.includes('days in 2026-12'));
  const bal = validateJournalBalance(draft.lines, 2, 'en');
  assert.equal(bal.isBalanced, true);
});

test('evaluateHitlPolicy catches threshold, IBAN change, restricted account, and pre-close', () => {
  const catalogs = getMockCatalogs('en');
  const recentSupplier = catalogs.suppliers.find((s) => s.code === 'PROV-003')!;

  const hitl = evaluateHitlPolicy({
    grossAmount: 9776.8,
    policy: DEFAULT_POLICY,
    supplier: recentSupplier,
    declaredIban: recentSupplier.iban,
    restrictedAccountsUsed: ['629000'],
    periodStatus: 'PRE_CLOSE',
    isManualClosingAccrual: true,
    locale: 'en',
  });

  assert.equal(hitl.requiresHitl, true);
  assert.ok(hitl.triggers.includes('AMOUNT_EXCEEDS_THRESHOLD'));
  assert.ok(hitl.triggers.includes('RECENT_IBAN_CHANGE'));
  assert.ok(hitl.triggers.includes('RESTRICTED_ACCOUNT'));
  assert.ok(hitl.triggers.includes('PERIOD_PRE_CLOSE'));
  assert.ok(hitl.triggers.includes('MANUAL_CLOSING_ACCRUAL'));
  assert.ok(hitl.reasons.some((r) => r.includes('automated approval threshold')));
});

test('MCP Gateway enforces idempotency, SoD blocking before HITL, and approval posting', async () => {
  await resetWorkbenchState('en');
  const idemKey = `test-idem-${Date.now()}`;

  const simRes = await callMcpTool(
    'simulate_journal_entry',
    {
      idempotencyKey: idemKey,
      workflowType: 'AP_3WAY_MATCH',
      sourceDocumentId: 'INV-TEST-1',
      sourceDocumentRef: 'FAC-TEST-900',
      company: 'SOC01',
      site: 'MAD01',
      journalCode: 'COMPR',
      accountingDate: '2026-12-10',
      supplierCode: 'PROV-001',
      declaredIban: 'ES9121000418450200051332',
      isManualClosingAccrual: false,
      lines: [
        {
          lineNumber: 1,
          accountCode: '600000',
          description: 'Equipment purchase',
          dimensionCode: 'CC-PROD',
          taxCode: 'IVA21',
          debit: 6000,
          credit: 0,
        },
        {
          lineNumber: 2,
          accountCode: '400000',
          description: 'Supplier',
          dimensionCode: '',
          taxCode: '',
          debit: 0,
          credit: 6000,
        },
      ],
    },
    'test.agent',
    'en'
  );

  assert.equal(simRes.ok, true);
  const prop = simRes.data as { proposalId: string; hitlEvaluation: { requiresHitl: boolean } };
  assert.equal(prop.hitlEvaluation.requiresHitl, true);

  // Idempotent replay check
  const replayRes = await callMcpTool(
    'simulate_journal_entry',
    {
      idempotencyKey: idemKey,
      workflowType: 'AP_3WAY_MATCH',
      sourceDocumentId: 'INV-TEST-1',
      sourceDocumentRef: 'FAC-TEST-900',
      company: 'SOC01',
      site: 'MAD01',
      journalCode: 'COMPR',
      accountingDate: '2026-12-10',
      lines: [
        { lineNumber: 1, accountCode: '600000', description: 'X', dimensionCode: 'CC-PROD', taxCode: '', debit: 6000, credit: 0 },
        { lineNumber: 2, accountCode: '400000', description: 'Y', dimensionCode: '', taxCode: '', debit: 0, credit: 6000 },
      ],
    },
    'test.agent',
    'en'
  );
  assert.equal(replayRes.ok, true);
  assert.equal(replayRes.idempotentReplay, true);

  // Attempt direct posting without HITL approval -> MUST be blocked by SoD
  const blockedPost = await callMcpTool(
    'post_journal_entry',
    {
      idempotencyKey: `direct-post-${idemKey}`,
      proposalId: prop.proposalId,
    },
    'test.agent',
    'en'
  );
  assert.equal(blockedPost.ok, false);
  assert.ok(blockedPost.error?.includes('HITL'));

  // Submit for approval & reject without reason -> MUST fail
  const submitRes = await callMcpTool(
    'submit_for_approval',
    {
      idempotencyKey: `hitl-${idemKey}`,
      proposalId: prop.proposalId,
    },
    'test.agent',
    'en'
  );
  assert.equal(submitRes.ok, true);
  const hitlItem = submitRes.data as { hitlId: string };

  const badReject = await callMcpTool(
    'approve_or_reject_item',
    {
      idempotencyKey: `rej-${idemKey}`,
      hitlId: hitlItem.hitlId,
      decision: 'REJECT',
      decidedBy: 'controller@empresa.es',
      comment: 'No',
    },
    'controller@empresa.es',
    'en'
  );
  assert.equal(badReject.ok, false);

  // Approve -> MUST post automatically
  const approveRes = await callMcpTool(
    'approve_or_reject_item',
    {
      idempotencyKey: `app-${idemKey}`,
      hitlId: hitlItem.hitlId,
      decision: 'APPROVE',
      decidedBy: 'controller@empresa.es',
      comment: 'Verified with procurement.',
    },
    'controller@empresa.es',
    'en'
  );
  assert.equal(approveRes.ok, true);

  // Double posting after already POSTED must be rejected
  const duplicatePost = await callMcpTool(
    'post_journal_entry',
    {
      idempotencyKey: `dup-post-${idemKey}`,
      proposalId: prop.proposalId,
    },
    'test.agent',
    'en'
  );
  assert.equal(duplicatePost.ok, false);
});

test('End-to-end workflows (AP, Bank Recon, Accruals, Closed Period, HITL Reject/Approve) & MCP JSON-RPC', async () => {
  await resetWorkbenchState('en');

  // 1. AP auto-post (INV-0141) + replay must stay POSTED
  const apAuto = await runAccountsPayableWorkflow({ invoiceId: 'INV-0141', locale: 'en' });
  assert.equal(apAuto.ok, true);
  assert.equal(apAuto.proposal?.status, 'POSTED');

  const apReplay = await runAccountsPayableWorkflow({ invoiceId: 'INV-0141', locale: 'en' });
  assert.equal(apReplay.ok, true);
  const stateAfterReplay = await getWorkbenchState();
  assert.equal(
    stateAfterReplay.invoices.find((i) => i.invoiceId === 'INV-0141')?.status,
    'POSTED'
  );

  // 2. AP escalation (INV-0143) -> HITL Reject with reason
  const apEscalated = await runAccountsPayableWorkflow({ invoiceId: 'INV-0143', locale: 'en' });
  assert.equal(apEscalated.ok, true);
  assert.equal(apEscalated.proposal?.status, 'PENDING_APPROVAL');
  const st2 = await getWorkbenchState();
  const inv143Hitl = st2.hitlQueue.find((h) => h.proposalId === apEscalated.proposal?.proposalId);
  assert.ok(inv143Hitl);

  const rejRes = await callMcpTool(
    'approve_or_reject_item',
    {
      idempotencyKey: `e2e-rej-${inv143Hitl.hitlId}`,
      hitlId: inv143Hitl.hitlId,
      decision: 'REJECT',
      decidedBy: 'controller@empresa.es',
      comment: 'Quantity invoiced exceeds goods receipt',
    },
    'controller@empresa.es',
    'en'
  );
  assert.equal(rejRes.ok, true);
  const st3 = await getWorkbenchState();
  assert.equal(st3.invoices.find((i) => i.invoiceId === 'INV-0143')?.status, 'REJECTED');

  // 3. Bank Recon exact match (BTX-2026-901) & fee tolerance (BTX-2026-902 -> HITL Approve)
  const bankExact = await runBankReconciliationWorkflow({ bankTxId: 'BTX-2026-901', locale: 'en' });
  assert.equal(bankExact.ok, true);
  assert.equal(bankExact.proposal?.status, 'POSTED');

  const bankFee = await runBankReconciliationWorkflow({ bankTxId: 'BTX-2026-902', locale: 'en' });
  assert.equal(bankFee.ok, true);
  assert.equal(bankFee.proposal?.status, 'PENDING_APPROVAL');
  const st4 = await getWorkbenchState();
  assert.equal(st4.openItems.find((o) => o.openItemId === 'OI-2026-501')?.status, 'CLOSED');
  const btx902Hitl = st4.hitlQueue.find((h) => h.proposalId === bankFee.proposal?.proposalId);
  assert.ok(btx902Hitl);
  const appBank = await callMcpTool(
    'approve_or_reject_item',
    {
      idempotencyKey: `e2e-app-${btx902Hitl.hitlId}`,
      hitlId: btx902Hitl.hitlId,
      decision: 'APPROVE',
      decidedBy: 'controller@empresa.es',
      comment: 'SEPA bank fee verified.',
    },
    'controller@empresa.es',
    'en'
  );
  assert.equal(appBank.ok, true);
  const st5 = await getWorkbenchState();
  assert.equal(st5.bankTransactions.find((b) => b.bankTxId === 'BTX-2026-902')?.status, 'RECONCILED');
  assert.equal(st5.openItems.find((o) => o.openItemId === 'OI-2026-503')?.status, 'CLOSED');

  // 4. Closing Accrual against CLOSED period 2026-10 -> MUST fail both initially and on replay
  const closedAccrual1 = await runClosingAccrualsWorkflow({
    accrualId: 'ACR-2026-01',
    targetPeriod: '2026-10',
    locale: 'en',
  });
  assert.equal(closedAccrual1.ok, false);
  assert.ok(closedAccrual1.error?.includes('CLOSED'));

  const closedAccrualReplay = await runClosingAccrualsWorkflow({
    accrualId: 'ACR-2026-01',
    targetPeriod: '2026-10',
    locale: 'en',
  });
  assert.equal(closedAccrualReplay.ok, false);

  // 5. Closing Accrual against OPEN period 2026-12 -> HITL queue
  const openAccrual = await runClosingAccrualsWorkflow({
    accrualId: 'ACR-2026-01',
    targetPeriod: '2026-12',
    locale: 'en',
  });
  assert.equal(openAccrual.ok, true);
  assert.equal(openAccrual.proposal?.status, 'PENDING_APPROVAL');

  // 6. MCP JSON-RPC tools/list in EN & tools/call
  const listRes = await handleMcpJsonRpc({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, 'en');
  assert.ok('result' in listRes);
  const tools = (listRes.result as { tools: Array<{ name: string; description: string }> }).tools;
  assert.equal(tools.length, 10);
  assert.ok(tools[0].description.includes('Queries Sage X3'));

  // Clean up back to default Spanish seed
  await resetWorkbenchState('es');
});

test('Serverless runWithWorkbenchSeed carries signed state seamlessly across stateless invocations (Vercel mode)', async () => {
  const freshState = createInitialWorkbenchState('es');
  const freshSig = signWorkbenchState(freshState);

  // Lambda 1: runs AP workflow on INV-0143 -> routes to HITL
  const lambda1 = await runWithWorkbenchSeed(
    { stateSnapshot: freshState, stateSignature: freshSig, forceEphemeralSeed: true },
    () => runAccountsPayableWorkflow({ invoiceId: 'INV-0143', locale: 'es' })
  );

  assert.equal(lambda1.result.ok, true);
  assert.equal(lambda1.result.proposal?.status, 'PENDING_APPROVAL');
  assert.equal(lambda1.state.proposals.length, 1);
  assert.equal(lambda1.state.hitlQueue.length, 1);
  assert.equal(
    lambda1.state.invoices.find((i) => i.invoiceId === 'INV-0143')?.status,
    'PENDING_APPROVAL'
  );

  // Tampered signature must NOT seed tampered state
  const tampered = structuredClone(lambda1.state);
  tampered.invoices[0].grossTotal = 999999;
  const lambdaTampered = await runWithWorkbenchSeed(
    {
      stateSnapshot: tampered,
      stateSignature: lambda1.stateSignature,
      forceEphemeralSeed: true,
    },
    () => getWorkbenchState()
  );
  // Falls back to disk state rather than accepting tampered grossTotal
  assert.notEqual(lambdaTampered.result.invoices[0].grossTotal, 999999);

  // Lambda 2 (separate stateless container): receives signed state from Lambda 1 and approves HITL item
  const hitlId = lambda1.state.hitlQueue[0].hitlId;
  const lambda2 = await runWithWorkbenchSeed(
    {
      stateSnapshot: lambda1.state,
      stateSignature: lambda1.stateSignature,
      forceEphemeralSeed: true,
    },
    () =>
      callMcpTool(
        'approve_or_reject_item',
        {
          idempotencyKey: `serverless-approve-${hitlId}`,
          hitlId,
          decision: 'APPROVE',
          decidedBy: 'controller@empresa.es',
          comment: 'Aprobado en entorno serverless.',
        },
        'controller@empresa.es',
        'es'
      )
  );

  assert.equal(lambda2.result.ok, true);
  assert.equal(lambda2.state.proposals[0].status, 'POSTED');
  assert.equal(
    lambda2.state.invoices.find((i) => i.invoiceId === 'INV-0143')?.status,
    'POSTED'
  );
});

