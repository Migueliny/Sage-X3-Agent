import { z } from 'zod';
import {
  evaluateHitlPolicy,
  evaluateThreeWayMatch,
  roundCurrency,
  validateCatalogs,
  validateFiscalPeriod,
  validateJournalBalance,
} from '../accounting-math';
import type { Locale } from '../i18n';
import { getMockCatalogs, getMockFiscalPeriods } from '../mock-dataset';
import { getWorkbenchState, mutateWorkbenchState } from '../persistence/store';
import { loadSageX3Config, getSanitizedSageX3Status } from '../sage-x3/config';
import {
  executeBatchImportExport,
  executeGraphQLQuery,
  executeRestRequest,
  executeSoapCall,
  SageX3ConnectorError,
} from '../sage-x3/connectors';
import type {
  AuditLogEntry,
  CatalogBundle,
  FiscalPeriod,
  HitlQueueItem,
  JournalLine,
  JournalProposal,
  WorkflowType,
} from '../types';

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

const JournalLineSchema = z.object({
  lineNumber: z.number().int().positive(),
  accountCode: z.string().min(1),
  accountName: z.string().optional().default(''),
  description: z.string().min(1),
  dimensionCode: z.string().optional().default(''),
  taxCode: z.string().optional().default(''),
  debit: z.number().nonnegative(),
  credit: z.number().nonnegative(),
});

export const ToolSchemas = {
  get_catalogs: z.object({
    company: z.string().optional(),
    site: z.string().optional(),
  }),
  get_fiscal_periods: z.object({
    company: z.string().optional(),
  }),
  get_purchase_orders_and_receipts: z.object({
    company: z.string().optional(),
    poNumber: z.string().optional(),
  }),
  get_open_items: z.object({
    company: z.string().optional(),
    partyType: z.enum(['SUPPLIER', 'CUSTOMER', 'ALL']).optional().default('ALL'),
  }),
  get_bank_transactions: z.object({
    company: z.string().optional(),
    statementId: z.string().optional(),
  }),
  simulate_journal_entry: z.object({
    idempotencyKey: z.string().min(6),
    workflowType: z.enum(['AP_3WAY_MATCH', 'BANK_RECONCILIATION', 'PERIOD_CLOSE_ACCRUAL']),
    sourceDocumentId: z.string().min(1),
    sourceDocumentRef: z.string().min(1),
    company: z.string().min(1),
    site: z.string().min(1),
    journalCode: z.string().min(1),
    accountingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    supplierCode: z.string().optional(),
    declaredIban: z.string().optional(),
    invoiceId: z.string().optional(),
    isManualClosingAccrual: z.boolean().optional().default(false),
    lines: z.array(JournalLineSchema).min(2),
  }),
  submit_for_approval: z.object({
    idempotencyKey: z.string().min(6),
    proposalId: z.string().min(1),
    submittedBy: z.string().optional().default('agent.accounting'),
  }),
  approve_or_reject_item: z.object({
    idempotencyKey: z.string().min(6),
    hitlId: z.string().min(1),
    decision: z.enum(['APPROVE', 'REJECT']),
    decidedBy: z.string().min(2),
    comment: z.string().optional().default(''),
  }),
  post_journal_entry: z.object({
    idempotencyKey: z.string().min(6),
    proposalId: z.string().min(1),
    actor: z.string().optional().default('agent.accounting'),
  }),
  get_audit_log: z.object({
    limit: z.number().int().min(1).max(200).optional().default(50),
    proposalId: z.string().optional(),
  }),
} as const;

export type McpToolName = keyof typeof ToolSchemas;

export function getMcpToolsCatalog(locale: Locale = 'es'): McpToolDefinition[] {
  const isEn = locale === 'en';
  return [
    {
      name: 'get_catalogs',
      description: isEn
        ? 'Queries Sage X3 for the active chart of accounts, tax codes, analytical dimensions, journals, and supplier master.'
        : 'Consulta en Sage X3 el plan de cuentas vigente, códigos de IVA, dimensiones analíticas, diarios y maestro de proveedores.',
      inputSchema: {
        type: 'object',
        properties: {
          company: {
            type: 'string',
            description: isEn ? 'Sage X3 company code (e.g. SOC01)' : 'Código de sociedad Sage X3 (ej. SOC01)',
          },
          site: {
            type: 'string',
            description: isEn ? 'Sage X3 site code (e.g. MAD01)' : 'Código de sitio Sage X3 (ej. MAD01)',
          },
        },
      },
    },
    {
      name: 'get_fiscal_periods',
      description: isEn
        ? 'Queries fiscal period statuses (OPEN, PRE_CLOSE, CLOSED) for the specified company.'
        : 'Consulta el estado de los periodos contables (OPEN, PRE_CLOSE, CLOSED) para la sociedad indicada.',
      inputSchema: {
        type: 'object',
        properties: {
          company: { type: 'string' },
        },
      },
    },
    {
      name: 'get_purchase_orders_and_receipts',
      description: isEn
        ? 'Retrieves purchase orders (PO) and validated goods receipts to execute 3-Way Match.'
        : 'Obtiene pedidos de compra (PO) y albaranes/recepciones validadas para ejecutar 3-Way Match.',
      inputSchema: {
        type: 'object',
        properties: {
          company: { type: 'string' },
          poNumber: { type: 'string' },
        },
      },
    },
    {
      name: 'get_open_items',
      description: isEn
        ? 'Retrieves open customer and supplier subledger items pending settlement.'
        : 'Obtiene partidas abiertas de clientes y proveedores (subledger) pendientes de cobro o pago.',
      inputSchema: {
        type: 'object',
        properties: {
          company: { type: 'string' },
          partyType: { type: 'string', enum: ['SUPPLIER', 'CUSTOMER', 'ALL'] },
        },
      },
    },
    {
      name: 'get_bank_transactions',
      description: isEn
        ? 'Reads imported bank statement lines pending reconciliation.'
        : 'Lee movimientos bancarios del extracto importado pendientes de conciliación.',
      inputSchema: {
        type: 'object',
        properties: {
          company: { type: 'string' },
          statementId: { type: 'string' },
        },
      },
    },
    {
      name: 'simulate_journal_entry',
      description: isEn
        ? 'Simulates and validates a journal entry against catalogs, fiscal period, Debit/Credit balance, and HITL policy without posting.'
        : 'Simula y valida un asiento contable contra catálogos, periodo fiscal, cuadre Debe/Haber y política HITL sin contabilizarlo en firme.',
      inputSchema: {
        type: 'object',
        required: [
          'idempotencyKey',
          'workflowType',
          'sourceDocumentId',
          'sourceDocumentRef',
          'company',
          'site',
          'journalCode',
          'accountingDate',
          'lines',
        ],
        properties: {
          idempotencyKey: { type: 'string' },
          workflowType: { type: 'string' },
          sourceDocumentId: { type: 'string' },
          sourceDocumentRef: { type: 'string' },
          company: { type: 'string' },
          site: { type: 'string' },
          journalCode: { type: 'string' },
          accountingDate: { type: 'string' },
          lines: { type: 'array' },
        },
      },
    },
    {
      name: 'submit_for_approval',
      description: isEn
        ? 'Routes a simulated journal proposal to the Human-in-the-Loop queue (PENDING_APPROVAL) with full traceability.'
        : 'Envía una propuesta contable simulada a la cola Human-in-the-Loop (PENDING_APPROVAL) con trazabilidad completa.',
      inputSchema: {
        type: 'object',
        required: ['idempotencyKey', 'proposalId'],
        properties: {
          idempotencyKey: { type: 'string' },
          proposalId: { type: 'string' },
          submittedBy: { type: 'string' },
        },
      },
    },
    {
      name: 'approve_or_reject_item',
      description: isEn
        ? 'Records human governance decision (APPROVE or REJECT with mandatory reason) on a HITL queue item.'
        : 'Registra decisión humana (APPROVE o REJECT con motivo obligatorio) sobre un elemento en cola HITL.',
      inputSchema: {
        type: 'object',
        required: ['idempotencyKey', 'hitlId', 'decision', 'decidedBy'],
        properties: {
          idempotencyKey: { type: 'string' },
          hitlId: { type: 'string' },
          decision: { type: 'string', enum: ['APPROVE', 'REJECT'] },
          decidedBy: { type: 'string' },
          comment: { type: 'string' },
        },
      },
    },
    {
      name: 'post_journal_entry',
      description: isEn
        ? 'Posts a previously simulated and validated journal entry to Sage X3 (blocked if HITL approval is required and missing).'
        : 'Contabiliza en Sage X3 un asiento previamente simulado y validado (bloqueado si requiere HITL sin aprobación).',
      inputSchema: {
        type: 'object',
        required: ['idempotencyKey', 'proposalId'],
        properties: {
          idempotencyKey: { type: 'string' },
          proposalId: { type: 'string' },
          actor: { type: 'string' },
        },
      },
    },
    {
      name: 'get_audit_log',
      description: isEn
        ? 'Queries the immutable audit log of accounting operations and MCP calls.'
        : 'Consulta la bitácora inmutable de auditoría de operaciones contables y llamadas MCP.',
      inputSchema: {
        type: 'object',
        properties: {
          limit: { type: 'number' },
          proposalId: { type: 'string' },
        },
      },
    },
  ];
}

export const MCP_TOOLS_CATALOG: McpToolDefinition[] = getMcpToolsCatalog('es');

async function appendAudit(entry: Omit<AuditLogEntry, 'auditId' | 'timestamp'>): Promise<AuditLogEntry> {
  const fullEntry: AuditLogEntry = {
    ...entry,
    auditId: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    timestamp: new Date().toISOString(),
  };

  await mutateWorkbenchState((state) => {
    state.auditLog.unshift(fullEntry);
    if (state.auditLog.length > 500) {
      state.auditLog = state.auditLog.slice(0, 500);
    }
  });

  return fullEntry;
}

async function fetchCatalogsFromGateway(
  company?: string,
  locale: Locale = 'es'
): Promise<CatalogBundle> {
  const cfg = loadSageX3Config();
  if (cfg.dataSourceMode === 'mock') {
    return getMockCatalogs(locale);
  }

  try {
    if (cfg.primaryProtocol === 'graphql') {
      const data = await executeGraphQLQuery<{
        sageX3Catalogs?: CatalogBundle;
      }>(
        `query GetSageX3Catalogs($company: String!) {
          sageX3Catalogs(company: $company) {
            companySite { company companyName site siteName currency decimalPrecision }
            chartOfAccounts { code name type active restricted requiresAnalytics }
            taxCodes { code description ratePct deductiblePct inputAccount outputAccount active }
            analyticalDimensions { axis code name active }
            journalTypes { code name module }
            suppliers { code name taxId iban swift ibanVerified ibanChangedRecently paymentTermsDays defaultExpenseAccount defaultDimension }
          }
        }`,
        { company: company || cfg.company },
        cfg
      );
      if (data.sageX3Catalogs) return data.sageX3Catalogs;
    }

    if (cfg.primaryProtocol === 'rest') {
      return await executeRestRequest<CatalogBundle>(
        `/GACCOUNT?company=${encodeURIComponent(company || cfg.company)}`,
        { method: 'GET' },
        cfg
      );
    }

    if (cfg.primaryProtocol === 'soap') {
      const soapRes = await executeSoapCall(
        'YCAT_GET',
        `<PARAM><COMPANY>${company || cfg.company}</COMPANY></PARAM>`,
        undefined,
        cfg
      );
      return JSON.parse(soapRes.rawResponse) as CatalogBundle;
    }

    return getMockCatalogs(locale);
  } catch (err) {
    if (cfg.enableFallbackOnMissingConfig && err instanceof SageX3ConnectorError) {
      return getMockCatalogs(locale);
    }
    throw err;
  }
}

async function fetchPeriodsFromGateway(
  company?: string,
  locale: Locale = 'es'
): Promise<FiscalPeriod[]> {
  const cfg = loadSageX3Config();
  if (cfg.dataSourceMode === 'mock') {
    return getMockFiscalPeriods(locale);
  }

  try {
    if (cfg.primaryProtocol === 'graphql') {
      const data = await executeGraphQLQuery<{ fiscalPeriods: FiscalPeriod[] }>(
        `query GetFiscalPeriods($company: String!) {
          fiscalPeriods(company: $company) { company periodCode fiscalYear month startDate endDate status note }
        }`,
        { company: company || cfg.company },
        cfg
      );
      return data.fiscalPeriods;
    }
    return await executeRestRequest<FiscalPeriod[]>(
      `/PERIOD?company=${encodeURIComponent(company || cfg.company)}`,
      { method: 'GET' },
      cfg
    );
  } catch (err) {
    if (cfg.enableFallbackOnMissingConfig && err instanceof SageX3ConnectorError) {
      return getMockFiscalPeriods(locale);
    }
    throw err;
  }
}

export async function callMcpTool<TName extends McpToolName>(
  toolName: TName,
  rawArgs: unknown,
  actor = 'agent.accounting',
  locale: Locale = 'es'
): Promise<{
  ok: boolean;
  toolName: TName;
  idempotentReplay?: boolean;
  data?: unknown;
  error?: string;
}> {
  const isEn = locale === 'en';
  const cfg = loadSageX3Config();
  const schema = ToolSchemas[toolName];
  if (!schema) {
    return {
      ok: false,
      toolName,
      error: isEn
        ? `Unknown MCP tool: ${String(toolName)}`
        : `Herramienta MCP desconocida: ${String(toolName)}`,
    };
  }

  const parsed = schema.safeParse(rawArgs ?? {});
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => i.message).join('; ');
    const detailedIssues = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    await appendAudit({
      actor,
      action: 'TOOL_VALIDATION_FAILED',
      toolName,
      connectorProtocol: cfg.primaryProtocol,
      dataSourceMode: cfg.dataSourceMode,
      outcome: 'ERROR',
      summary: isEn
        ? `Invalid schema on ${toolName}: ${issues}`
        : `Esquema inválido en ${toolName}: ${issues}`,
    });
    return {
      ok: false,
      toolName,
      error: isEn
        ? `MCP schema validation error: ${detailedIssues}`
        : `Error de validación de esquema MCP: ${detailedIssues}`,
    };
  }

  const args = parsed.data as Record<string, unknown>;

  try {
    switch (toolName) {
      case 'get_catalogs': {
        const catalogs = await fetchCatalogsFromGateway(args.company as string | undefined, locale);
        await appendAudit({
          actor,
          action: 'CATALOGS_READ',
          toolName,
          connectorProtocol: cfg.dataSourceMode === 'mock' ? 'mock_gateway' : cfg.primaryProtocol,
          dataSourceMode: cfg.dataSourceMode,
          outcome: 'SUCCESS',
          summary: isEn
            ? `Catalogs queried (${catalogs.chartOfAccounts.length} accounts, ${catalogs.taxCodes.length} tax codes, ${catalogs.suppliers.length} suppliers).`
            : `Catálogos consultados (${catalogs.chartOfAccounts.length} cuentas, ${catalogs.taxCodes.length} códigos IVA, ${catalogs.suppliers.length} proveedores).`,
        });
        return { ok: true, toolName, data: catalogs };
      }

      case 'get_fiscal_periods': {
        const periods = await fetchPeriodsFromGateway(args.company as string | undefined, locale);
        await appendAudit({
          actor,
          action: 'FISCAL_PERIODS_READ',
          toolName,
          connectorProtocol: cfg.dataSourceMode === 'mock' ? 'mock_gateway' : cfg.primaryProtocol,
          dataSourceMode: cfg.dataSourceMode,
          outcome: 'SUCCESS',
          summary: isEn
            ? `Fiscal periods queried (${periods.length} periods).`
            : `Periodos fiscales consultados (${periods.length} periodos).`,
        });
        return { ok: true, toolName, data: periods };
      }

      case 'get_purchase_orders_and_receipts': {
        const state = await getWorkbenchState();
        const poNumber = args.poNumber as string | undefined;
        const purchaseOrders = poNumber
          ? state.purchaseOrders.filter((p) => p.poNumber === poNumber)
          : state.purchaseOrders;
        const goodsReceipts = poNumber
          ? state.goodsReceipts.filter((r) => r.poNumber === poNumber)
          : state.goodsReceipts;

        await appendAudit({
          actor,
          action: 'PO_AND_RECEIPTS_READ',
          toolName,
          connectorProtocol: cfg.dataSourceMode === 'mock' ? 'mock_gateway' : cfg.primaryProtocol,
          dataSourceMode: cfg.dataSourceMode,
          outcome: 'SUCCESS',
          summary: isEn
            ? `Purchase orders (${purchaseOrders.length}) and receipts (${goodsReceipts.length}) queried.`
            : `Pedidos (${purchaseOrders.length}) y recepciones (${goodsReceipts.length}) consultados.`,
        });
        return { ok: true, toolName, data: { purchaseOrders, goodsReceipts } };
      }

      case 'get_open_items': {
        const state = await getWorkbenchState();
        const partyType = (args.partyType as string) ?? 'ALL';
        const openItems =
          partyType === 'ALL'
            ? state.openItems
            : state.openItems.filter((o) => o.partyType === partyType);
        await appendAudit({
          actor,
          action: 'OPEN_ITEMS_READ',
          toolName,
          connectorProtocol: cfg.dataSourceMode === 'mock' ? 'mock_gateway' : cfg.primaryProtocol,
          dataSourceMode: cfg.dataSourceMode,
          outcome: 'SUCCESS',
          summary: isEn
            ? `Open subledger items queried (${openItems.length}).`
            : `Partidas abiertas consultadas (${openItems.length}).`,
        });
        return { ok: true, toolName, data: openItems };
      }

      case 'get_bank_transactions': {
        const state = await getWorkbenchState();
        const statementId = args.statementId as string | undefined;
        const txs = statementId
          ? state.bankTransactions.filter((t) => t.statementId === statementId)
          : state.bankTransactions;
        await appendAudit({
          actor,
          action: 'BANK_TX_READ',
          toolName,
          connectorProtocol: cfg.dataSourceMode === 'mock' ? 'mock_gateway' : cfg.primaryProtocol,
          dataSourceMode: cfg.dataSourceMode,
          outcome: 'SUCCESS',
          summary: isEn
            ? `Bank transactions queried (${txs.length}).`
            : `Movimientos bancarios consultados (${txs.length}).`,
        });
        return { ok: true, toolName, data: txs };
      }

      case 'simulate_journal_entry': {
        const input = args as z.infer<typeof ToolSchemas.simulate_journal_entry>;
        const state = await getWorkbenchState();
        const existingIdem = state.idempotencyRegistry[`sim:${input.idempotencyKey}`];
        if (existingIdem) {
          const snapshot = existingIdem.responseSnapshot as JournalProposal;
          const isBlockedSnapshot = snapshot?.status === 'EXCEPTION_FLAGGED';
          await appendAudit({
            actor,
            action: 'IDEMPOTENT_REPLAY',
            toolName,
            idempotencyKey: input.idempotencyKey,
            sourceDocumentRef: input.sourceDocumentRef,
            proposalId: existingIdem.proposalId,
            connectorProtocol: cfg.primaryProtocol,
            dataSourceMode: cfg.dataSourceMode,
            outcome: isBlockedSnapshot ? 'BLOCKED' : 'SUCCESS',
            summary: isEn
              ? `Idempotent retry detected on simulation (${input.idempotencyKey}). Returning existing proposal.`
              : `Reintento idempotente detectado en simulación (${input.idempotencyKey}). Se devuelve propuesta existente.`,
          });
          return {
            ok: !isBlockedSnapshot,
            toolName,
            idempotentReplay: true,
            data: snapshot,
            error: isBlockedSnapshot
              ? snapshot.validations
                  .filter((v) => !v.passed)
                  .map((v) => v.detail)
                  .join(' ')
              : undefined,
          };
        }

        const catalogs = await fetchCatalogsFromGateway(input.company, locale);
        const periods = await fetchPeriodsFromGateway(input.company, locale);

        const accountNameMap = new Map(catalogs.chartOfAccounts.map((a) => [a.code, a.name]));
        const normalizedLines: JournalLine[] = input.lines.map((l) => ({
          ...l,
          accountName:
            l.accountName ||
            accountNameMap.get(l.accountCode) ||
            (isEn ? 'Uncataloged account' : 'Cuenta no catalogada'),
          debit: roundCurrency(l.debit, cfg.policy.decimalPrecision),
          credit: roundCurrency(l.credit, cfg.policy.decimalPrecision),
        }));

        const balanceResult = validateJournalBalance(
          normalizedLines,
          cfg.policy.decimalPrecision,
          locale
        );
        const catalogResult = validateCatalogs(normalizedLines, catalogs, locale);
        const periodResult = validateFiscalPeriod(
          input.accountingDate,
          input.company,
          periods,
          locale
        );

        let threeWayMatchResult = undefined;
        let threeWayCheck = undefined;
        if (input.workflowType === 'AP_3WAY_MATCH' && input.invoiceId) {
          const invoice = state.invoices.find((i) => i.invoiceId === input.invoiceId);
          if (invoice) {
            const po = state.purchaseOrders.find((p) => p.poNumber === invoice.poNumber) ?? null;
            const receipts = state.goodsReceipts.filter((r) => r.poNumber === invoice.poNumber);
            const matchEval = evaluateThreeWayMatch(invoice, po, receipts, cfg.policy, locale);
            threeWayMatchResult = matchEval.result;
            threeWayCheck = matchEval.check;
          }
        }

        const validations = [
          balanceResult.check,
          catalogResult.check,
          periodResult.check,
          ...(threeWayCheck ? [threeWayCheck] : []),
        ];

        const supplier = input.supplierCode
          ? catalogs.suppliers.find((s) => s.code === input.supplierCode) ?? null
          : null;

        const hitlEvaluation = evaluateHitlPolicy({
          grossAmount: balanceResult.totalDebit,
          policy: cfg.policy,
          supplier,
          declaredIban: input.declaredIban,
          threeWayMatch: threeWayMatchResult,
          restrictedAccountsUsed: catalogResult.restrictedAccountsUsed,
          periodStatus: periodResult.period?.status ?? null,
          isManualClosingAccrual: input.isManualClosingAccrual,
          locale,
        });

        const hasHardBlocker =
          !balanceResult.isBalanced || !catalogResult.valid || !periodResult.canSimulate;

        const status: JournalProposal['status'] = hasHardBlocker
          ? 'EXCEPTION_FLAGGED'
          : 'SIMULATED';

        const proposalId = `PROP-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
        const now = new Date().toISOString();

        const proposal: JournalProposal = {
          proposalId,
          idempotencyKey: input.idempotencyKey,
          workflowType: input.workflowType as WorkflowType,
          sourceDocumentId: input.sourceDocumentId,
          sourceDocumentRef: input.sourceDocumentRef,
          company: input.company,
          site: input.site,
          journalCode: input.journalCode,
          accountingDate: input.accountingDate,
          periodCode: periodResult.period?.periodCode ?? 'N/A',
          currency: catalogs.companySite.currency,
          totalDebit: balanceResult.totalDebit,
          totalCredit: balanceResult.totalCredit,
          isBalanced: balanceResult.isBalanced,
          status,
          connectorUsed:
            cfg.dataSourceMode === 'mock'
              ? isEn
                ? 'mock_gateway (GAS simulation)'
                : 'mock_gateway (simulación GAS)'
              : `${cfg.primaryProtocol}_connector`,
          lines: normalizedLines,
          validations,
          hitlEvaluation,
          threeWayMatch: threeWayMatchResult,
          reasoningSummary: {
            contextEvaluated: isEn
              ? `Company ${input.company} / Site ${input.site} · Period ${periodResult.period?.periodCode ?? 'Unknown'} (${periodResult.period?.status ?? 'NO_PERIOD'}) · Document ${input.sourceDocumentRef}.`
              : `Sociedad ${input.company} / Sitio ${input.site} · Periodo ${periodResult.period?.periodCode ?? 'Desconocido'} (${periodResult.period?.status ?? 'SIN_PERIODO'}) · Documento ${input.sourceDocumentRef}.`,
            validationsSummary: validations
              .map((v) => `${v.passed ? '[OK]' : '[ERROR]'} ${v.label}: ${v.detail}`)
              .join(' | '),
            actionTaken: hasHardBlocker
              ? isEn
                ? 'Proposal blocked due to accounting validation error or closed fiscal period (EXCEPTION_FLAGGED).'
                : 'Propuesta bloqueada por error de validación contable o periodo cerrado (EXCEPTION_FLAGGED).'
              : hitlEvaluation.requiresHitl
                ? isEn
                  ? 'Journal entry simulated and balanced; flagged for mandatory Human-in-the-Loop review.'
                  : 'Asiento simulado y cuadrado; marcado para revisión obligatoria Human-in-the-Loop.'
                : isEn
                  ? 'Journal entry simulated and validated under automated posting policy.'
                  : 'Asiento simulado y validado dentro de política automática.',
            escalationReason: hitlEvaluation.requiresHitl
              ? hitlEvaluation.reasons.join(' ')
              : undefined,
          },
          createdAt: now,
          updatedAt: now,
        };

        await mutateWorkbenchState((st) => {
          st.proposals.unshift(proposal);
          st.idempotencyRegistry[`sim:${input.idempotencyKey}`] = {
            idempotencyKey: input.idempotencyKey,
            toolName,
            proposalId,
            status: proposal.status,
            createdAt: now,
            responseSnapshot: proposal,
          };
        });

        await appendAudit({
          actor,
          action: hasHardBlocker ? 'SIMULATION_BLOCKED' : 'JOURNAL_SIMULATED',
          toolName,
          idempotencyKey: input.idempotencyKey,
          sourceDocumentRef: input.sourceDocumentRef,
          proposalId,
          connectorProtocol: cfg.primaryProtocol,
          dataSourceMode: cfg.dataSourceMode,
          outcome: hasHardBlocker ? 'BLOCKED' : 'SUCCESS',
          summary: `${proposal.status}: ${input.sourceDocumentRef} (${balanceResult.totalDebit.toFixed(2)} ${proposal.currency}). ${hasHardBlocker ? validations.filter((v) => !v.passed).map((v) => v.detail).join(' ') : ''}`,
        });

        if (hasHardBlocker) {
          return {
            ok: false,
            toolName,
            data: proposal,
            error: validations
              .filter((v) => !v.passed)
              .map((v) => v.detail)
              .join(' '),
          };
        }

        return { ok: true, toolName, data: proposal };
      }

      case 'submit_for_approval': {
        const input = args as z.infer<typeof ToolSchemas.submit_for_approval>;
        const state = await getWorkbenchState();
        const existingIdem = state.idempotencyRegistry[`hitl:${input.idempotencyKey}`];
        if (existingIdem) {
          return {
            ok: true,
            toolName,
            idempotentReplay: true,
            data: existingIdem.responseSnapshot,
          };
        }

        const proposal = state.proposals.find((p) => p.proposalId === input.proposalId);
        if (!proposal) {
          return {
            ok: false,
            toolName,
            error: isEn
              ? `Proposal ${input.proposalId} not found.`
              : `Propuesta ${input.proposalId} no encontrada.`,
          };
        }
        if (!proposal.isBalanced) {
          return {
            ok: false,
            toolName,
            error: isEn
              ? 'Cannot submit an unbalanced journal proposal for HITL approval.'
              : 'No se puede enviar a aprobación HITL una propuesta descuadrada.',
          };
        }
        if (
          proposal.status === 'POSTED' ||
          proposal.status === 'REJECTED' ||
          proposal.status === 'EXCEPTION_FLAGGED'
        ) {
          return {
            ok: false,
            toolName,
            error: isEn
              ? `Cannot submit proposal ${proposal.proposalId} in status ${proposal.status}.`
              : `No se puede enviar a HITL la propuesta ${proposal.proposalId} en estado ${proposal.status}.`,
          };
        }

        const hitlId = `HITL-${Date.now()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
        const now = new Date().toISOString();

        const queueItem: HitlQueueItem = {
          hitlId,
          proposalId: proposal.proposalId,
          idempotencyKey: input.idempotencyKey,
          workflowType: proposal.workflowType,
          sourceDocumentRef: proposal.sourceDocumentRef,
          company: proposal.company,
          site: proposal.site,
          amount: proposal.totalDebit,
          currency: proposal.currency,
          status: 'PENDING_APPROVAL',
          reasons:
            proposal.hitlEvaluation.reasons.length > 0
              ? proposal.hitlEvaluation.reasons
              : [
                  isEn
                    ? 'Review explicitly requested by operator.'
                    : 'Revisión solicitada explícitamente por operador.',
                ],
          triggers: proposal.hitlEvaluation.triggers,
          createdAt: now,
        };

        await mutateWorkbenchState((st) => {
          const prop = st.proposals.find((p) => p.proposalId === proposal.proposalId);
          if (prop) {
            prop.status = 'PENDING_APPROVAL';
            prop.updatedAt = now;
            prop.reasoningSummary.actionTaken = isEn
              ? `Routed to human approval queue (${hitlId}).`
              : `Enviado a cola de aprobación humana (${hitlId}).`;
          }
          st.hitlQueue.unshift(queueItem);
          st.idempotencyRegistry[`hitl:${input.idempotencyKey}`] = {
            idempotencyKey: input.idempotencyKey,
            toolName,
            proposalId: proposal.proposalId,
            status: 'PENDING_APPROVAL',
            createdAt: now,
            responseSnapshot: queueItem,
          };
        });

        await appendAudit({
          actor: input.submittedBy,
          action: 'SUBMITTED_FOR_HITL',
          toolName,
          idempotencyKey: input.idempotencyKey,
          sourceDocumentRef: proposal.sourceDocumentRef,
          proposalId: proposal.proposalId,
          connectorProtocol: 'hitl_governance',
          dataSourceMode: cfg.dataSourceMode,
          outcome: 'ESCALATED',
          summary: isEn
            ? `Escalated for human approval (${hitlId}): ${queueItem.reasons.join(' ')}`
            : `Derivado a aprobación humana (${hitlId}): ${queueItem.reasons.join(' ')}`,
        });

        return { ok: true, toolName, data: queueItem };
      }

      case 'approve_or_reject_item': {
        const input = args as z.infer<typeof ToolSchemas.approve_or_reject_item>;
        if (input.decision === 'REJECT' && input.comment.trim().length < 5) {
          return {
            ok: false,
            toolName,
            error: isEn
              ? 'HITL rejection requires a mandatory reason (minimum 5 characters).'
              : 'El rechazo HITL requiere un motivo obligatorio (mínimo 5 caracteres).',
          };
        }

        const state = await getWorkbenchState();
        const existingIdem = state.idempotencyRegistry[`dec:${input.idempotencyKey}`];
        if (existingIdem) {
          return {
            ok: true,
            toolName,
            idempotentReplay: true,
            data: existingIdem.responseSnapshot,
          };
        }

        const item = state.hitlQueue.find((h) => h.hitlId === input.hitlId);
        if (!item) {
          return {
            ok: false,
            toolName,
            error: isEn
              ? `HITL queue item ${input.hitlId} not found.`
              : `Elemento HITL ${input.hitlId} no encontrado.`,
          };
        }
        if (item.status !== 'PENDING_APPROVAL') {
          return {
            ok: false,
            toolName,
            error: isEn
              ? `Item ${input.hitlId} was already resolved with status ${item.status}.`
              : `El elemento ${input.hitlId} ya fue resuelto con estado ${item.status}.`,
          };
        }

        const now = new Date().toISOString();
        const defaultApproveComment = isEn
          ? 'Approved after accounting review.'
          : 'Aprobado tras revisión contable.';

        const updatedItem = await mutateWorkbenchState((st) => {
          const target = st.hitlQueue.find((h) => h.hitlId === input.hitlId)!;
          target.status = input.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED';
          target.decidedAt = now;
          target.decidedBy = input.decidedBy;
          target.decisionComment = input.comment.trim() || defaultApproveComment;

          const prop = st.proposals.find((p) => p.proposalId === target.proposalId);
          if (prop && input.decision === 'REJECT') {
            prop.status = 'REJECTED';
            prop.updatedAt = now;
            prop.reasoningSummary.actionTaken = isEn
              ? `Rejected by ${input.decidedBy}: ${target.decisionComment}`
              : `Rechazado por ${input.decidedBy}: ${target.decisionComment}`;

            const inv = st.invoices.find((i) => i.proposalId === prop.proposalId);
            if (inv) inv.status = 'REJECTED';
            const acc = st.accruals.find((a) => a.proposalId === prop.proposalId);
            if (acc) acc.status = 'REJECTED';
            const btx = st.bankTransactions.find((b) => b.proposalId === prop.proposalId);
            if (btx) btx.status = 'EXCEPTION_FLAGGED';
          }

          st.idempotencyRegistry[`dec:${input.idempotencyKey}`] = {
            idempotencyKey: input.idempotencyKey,
            toolName,
            proposalId: target.proposalId,
            status: target.status,
            createdAt: now,
            responseSnapshot: target,
          };
          return target;
        });

        await appendAudit({
          actor: input.decidedBy,
          action: input.decision === 'APPROVE' ? 'HITL_APPROVED' : 'HITL_REJECTED',
          toolName,
          idempotencyKey: input.idempotencyKey,
          sourceDocumentRef: updatedItem.sourceDocumentRef,
          proposalId: updatedItem.proposalId,
          connectorProtocol: 'hitl_governance',
          dataSourceMode: cfg.dataSourceMode,
          outcome: input.decision === 'APPROVE' ? 'SUCCESS' : 'BLOCKED',
          summary: isEn
            ? `${input.decision === 'APPROVE' ? 'Approved' : 'Rejected'} by ${input.decidedBy}. Reason: ${updatedItem.decisionComment}`
            : `${input.decision === 'APPROVE' ? 'Aprobado' : 'Rechazado'} por ${input.decidedBy}. Motivo: ${updatedItem.decisionComment}`,
        });

        if (input.decision === 'APPROVE') {
          const postRes = await callMcpTool(
            'post_journal_entry',
            {
              idempotencyKey: `post-after-${input.idempotencyKey}`,
              proposalId: updatedItem.proposalId,
              actor: input.decidedBy,
            },
            input.decidedBy,
            locale
          );
          return {
            ok: postRes.ok,
            toolName,
            data: { hitlItem: updatedItem, postResult: postRes.data },
            error: postRes.error,
          };
        }

        return { ok: true, toolName, data: { hitlItem: updatedItem } };
      }

      case 'post_journal_entry': {
        const input = args as z.infer<typeof ToolSchemas.post_journal_entry>;
        const state = await getWorkbenchState();
        const existingIdem = state.idempotencyRegistry[`post:${input.idempotencyKey}`];
        if (existingIdem) {
          await appendAudit({
            actor: input.actor,
            action: 'IDEMPOTENT_POST_REPLAY',
            toolName,
            idempotencyKey: input.idempotencyKey,
            proposalId: existingIdem.proposalId,
            connectorProtocol: cfg.primaryProtocol,
            dataSourceMode: cfg.dataSourceMode,
            outcome: 'SUCCESS',
            summary: isEn
              ? `Idempotent retry prevented duplicate posting (${input.idempotencyKey}).`
              : `Reintento idempotente evitó duplicación de asiento (${input.idempotencyKey}).`,
          });
          return {
            ok: true,
            toolName,
            idempotentReplay: true,
            data: existingIdem.responseSnapshot,
          };
        }

        const proposal = state.proposals.find((p) => p.proposalId === input.proposalId);
        if (!proposal) {
          return {
            ok: false,
            toolName,
            error: isEn
              ? `Proposal ${input.proposalId} not found.`
              : `Propuesta ${input.proposalId} no encontrada.`,
          };
        }
        if (proposal.status === 'REJECTED' || proposal.status === 'EXCEPTION_FLAGGED') {
          return {
            ok: false,
            toolName,
            error: isEn
              ? `Posting aborted: proposal ${proposal.proposalId} is in ${proposal.status} status.`
              : `Contabilización abortada: la propuesta ${proposal.proposalId} está en estado ${proposal.status}.`,
          };
        }
        if (proposal.status === 'POSTED') {
          return {
            ok: false,
            toolName,
            error: isEn
              ? `Proposal ${proposal.proposalId} was already posted (${proposal.erpDocumentNumber ?? 'ERP'}).`
              : `La propuesta ${proposal.proposalId} ya fue contabilizada (${proposal.erpDocumentNumber ?? 'ERP'}).`,
          };
        }
        if (!proposal.isBalanced) {
          return {
            ok: false,
            toolName,
            error: isEn
              ? 'Posting aborted: journal entry does not satisfy SUM(Debit) == SUM(Credit).'
              : 'Contabilización abortada: el asiento no cumple SUM(Debe) == SUM(Haber).',
          };
        }

        if (proposal.hitlEvaluation.requiresHitl) {
          const approvedHitl = state.hitlQueue.find(
            (h) => h.proposalId === proposal.proposalId && h.status === 'APPROVED'
          );
          if (!approvedHitl) {
            await appendAudit({
              actor: input.actor,
              action: 'SOD_POSTING_BLOCKED',
              toolName,
              idempotencyKey: input.idempotencyKey,
              sourceDocumentRef: proposal.sourceDocumentRef,
              proposalId: proposal.proposalId,
              connectorProtocol: 'hitl_governance',
              dataSourceMode: cfg.dataSourceMode,
              outcome: 'BLOCKED',
              summary: isEn
                ? 'Direct posting attempt blocked by SoD/HITL policy without prior human approval.'
                : 'Intento de contabilización directa bloqueado por política SoD/HITL sin aprobación humana previa.',
            });
            return {
              ok: false,
              toolName,
              error: isEn
                ? 'Blocked by SoD/HITL governance: this proposal requires human approval before posting to Sage X3.'
                : 'Bloqueado por gobernanza SoD/HITL: esta propuesta requiere aprobación humana antes de contabilizarse en Sage X3.',
            };
          }
        }

        const periods = await fetchPeriodsFromGateway(proposal.company, locale);
        const periodCheck = validateFiscalPeriod(
          proposal.accountingDate,
          proposal.company,
          periods,
          locale
        );
        if (!periodCheck.canSimulate) {
          return { ok: false, toolName, error: periodCheck.check.detail };
        }

        const dispatch = await executeBatchImportExport(proposal, cfg);
        const now = new Date().toISOString();

        const updatedProposal = await mutateWorkbenchState((st) => {
          const prop = st.proposals.find((p) => p.proposalId === proposal.proposalId)!;
          prop.status = 'POSTED';
          prop.erpDocumentNumber = dispatch.erpDocumentNumber;
          prop.updatedAt = now;
          prop.reasoningSummary.actionTaken = isEn
            ? `Posted to Sage X3 with journal entry number ${dispatch.erpDocumentNumber}.`
            : `Contabilizado en Sage X3 con número de asiento ${dispatch.erpDocumentNumber}.`;

          const inv = st.invoices.find((i) => i.proposalId === prop.proposalId);
          if (inv) inv.status = 'POSTED';

          const acc = st.accruals.find((a) => a.proposalId === prop.proposalId);
          if (acc) acc.status = 'POSTED';

          const btx = st.bankTransactions.find((b) => b.proposalId === prop.proposalId);
          if (btx) {
            btx.status = 'RECONCILED';
            if (btx.matchedOpenItemId) {
              const oi = st.openItems.find((o) => o.openItemId === btx.matchedOpenItemId);
              if (oi) {
                oi.settledAmount = oi.openAmount;
                oi.status = 'CLOSED';
              }
            }
          }

          st.idempotencyRegistry[`post:${input.idempotencyKey}`] = {
            idempotencyKey: input.idempotencyKey,
            toolName,
            proposalId: prop.proposalId,
            status: 'POSTED',
            createdAt: now,
            responseSnapshot: {
              proposal: prop,
              erpDocumentNumber: dispatch.erpDocumentNumber,
              gasBatchPreview: dispatch.batchPayload,
            },
          };

          return prop;
        });

        await appendAudit({
          actor: input.actor,
          action: 'JOURNAL_POSTED',
          toolName,
          idempotencyKey: input.idempotencyKey,
          sourceDocumentRef: updatedProposal.sourceDocumentRef,
          proposalId: updatedProposal.proposalId,
          connectorProtocol: cfg.dataSourceMode === 'mock' ? 'mock_gas_batch' : cfg.primaryProtocol,
          dataSourceMode: cfg.dataSourceMode,
          outcome: 'SUCCESS',
          summary: isEn
            ? `Journal entry posted (${dispatch.erpDocumentNumber}) for ${updatedProposal.totalDebit.toFixed(2)} ${updatedProposal.currency}.`
            : `Asiento contabilizado (${dispatch.erpDocumentNumber}) por ${updatedProposal.totalDebit.toFixed(2)} ${updatedProposal.currency}.`,
          details: { erpDocumentNumber: dispatch.erpDocumentNumber },
        });

        return {
          ok: true,
          toolName,
          data: {
            proposal: updatedProposal,
            erpDocumentNumber: dispatch.erpDocumentNumber,
            gasBatchPreview: dispatch.batchPayload,
          },
        };
      }

      case 'get_audit_log': {
        const input = args as z.infer<typeof ToolSchemas.get_audit_log>;
        const state = await getWorkbenchState();
        const filtered = input.proposalId
          ? state.auditLog.filter((a) => a.proposalId === input.proposalId)
          : state.auditLog;
        return { ok: true, toolName, data: filtered.slice(0, input.limit) };
      }
    }
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : isEn
          ? 'Unexpected error in Tool Gateway'
          : 'Error inesperado en Tool Gateway';
    await appendAudit({
      actor,
      action: 'TOOL_EXECUTION_ERROR',
      toolName,
      connectorProtocol: cfg.primaryProtocol,
      dataSourceMode: cfg.dataSourceMode,
      outcome: 'ERROR',
      summary: message,
    });
    return { ok: false, toolName, error: message };
  }
}

export async function handleMcpJsonRpc(
  body: {
    jsonrpc?: string;
    id?: string | number | null;
    method?: string;
    params?: Record<string, unknown>;
  },
  locale: Locale = 'es'
) {
  const isEn = locale === 'en';
  const id = body.id ?? null;
  if (body.jsonrpc !== '2.0' || !body.method) {
    return {
      jsonrpc: '2.0',
      id,
      error: {
        code: -32600,
        message: isEn ? 'Invalid JSON-RPC 2.0 request.' : 'Solicitud JSON-RPC 2.0 inválida.',
      },
    };
  }

  switch (body.method) {
    case 'initialize': {
      const status = getSanitizedSageX3Status(undefined, locale);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2025-03-26',
          serverInfo: {
            name: 'sage-x3-accounting-mcp',
            version: '1.0.0',
          },
          capabilities: {
            tools: { listChanged: false },
          },
          gatewayStatus: {
            dataSourceMode: status.dataSourceMode,
            primaryProtocol: status.primaryProtocol,
            company: status.company,
            site: status.site,
          },
        },
      };
    }

    case 'tools/list': {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          tools: getMcpToolsCatalog(locale),
        },
      };
    }

    case 'tools/call': {
      const name = body.params?.name as McpToolName | undefined;
      const args = body.params?.arguments ?? {};
      if (!name || !(name in ToolSchemas)) {
        return {
          jsonrpc: '2.0',
          id,
          error: {
            code: -32601,
            message: isEn
              ? `MCP tool not found: ${String(name)}`
              : `Herramienta MCP no encontrada: ${String(name)}`,
          },
        };
      }
      const res = await callMcpTool(name, args, 'mcp.client', locale);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: !res.ok,
          idempotentReplay: Boolean(res.idempotentReplay),
          content: [
            {
              type: 'text',
              text: JSON.stringify(res.ok ? res.data : { error: res.error }, null, 2),
            },
          ],
          structuredContent: res.ok ? res.data : { error: res.error },
        },
      };
    }

    default:
      return {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32601,
          message: isEn
            ? `Unsupported MCP method: ${body.method}`
            : `Método MCP no soportado: ${body.method}`,
        },
      };
  }
}
