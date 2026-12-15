export type DataSourceMode = 'mock' | 'sage_x3';

export type SageX3Protocol = 'graphql' | 'rest' | 'soap' | 'batch';

export type PeriodStatus = 'OPEN' | 'PRE_CLOSE' | 'CLOSED';

export type ProposalStatus =
  | 'SIMULATED'
  | 'PENDING_APPROVAL'
  | 'EXCEPTION_FLAGGED'
  | 'POSTED'
  | 'REJECTED';

export type WorkflowType = 'AP_3WAY_MATCH' | 'BANK_RECONCILIATION' | 'PERIOD_CLOSE_ACCRUAL';

export interface CompanySite {
  company: string;
  companyName: string;
  site: string;
  siteName: string;
  currency: string;
  decimalPrecision: number;
}

export interface FiscalPeriod {
  company: string;
  periodCode: string; // e.g. '2026-12'
  fiscalYear: number;
  month: number;
  startDate: string;
  endDate: string;
  status: PeriodStatus;
  note?: string;
}

export interface ChartAccount {
  code: string;
  name: string;
  type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE' | 'TAX';
  active: boolean;
  restricted: boolean; // Requires HITL when used in automated/manual adjustments
  requiresAnalytics: boolean;
}

export interface TaxCode {
  code: string;
  description: string;
  ratePct: number;
  deductiblePct: number;
  inputAccount: string;
  outputAccount: string;
  active: boolean;
}

export interface AnalyticalDimension {
  axis: 'CCE' | 'PRJ' | 'DEP';
  code: string;
  name: string;
  active: boolean;
}

export interface JournalType {
  code: string;
  name: string;
  module: 'AP' | 'BANK' | 'GL';
}

export interface Supplier {
  code: string;
  name: string;
  taxId: string;
  iban: string;
  swift: string;
  ibanVerified: boolean;
  ibanChangedRecently: boolean;
  ibanChangedAt?: string;
  paymentTermsDays: number;
  defaultExpenseAccount: string;
  defaultDimension: string;
}

export interface PurchaseOrderLine {
  lineNumber: number;
  itemCode: string;
  description: string;
  orderedQty: number;
  unitPrice: number;
  taxCode: string;
  expenseAccount: string;
  dimensionCode: string;
}

export interface PurchaseOrder {
  poNumber: string;
  company: string;
  site: string;
  supplierCode: string;
  orderDate: string;
  currency: string;
  status: 'OPEN' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CLOSED';
  lines: PurchaseOrderLine[];
}

export interface GoodsReceiptLine {
  poLineNumber: number;
  itemCode: string;
  receivedQty: number;
}

export interface GoodsReceipt {
  receiptNumber: string;
  poNumber: string;
  company: string;
  site: string;
  receiptDate: string;
  status: 'VALIDATED' | 'PENDING';
  lines: GoodsReceiptLine[];
}

export interface SupplierInvoiceLine {
  lineNumber: number;
  poLineNumber: number;
  itemCode: string;
  description: string;
  invoicedQty: number;
  unitPrice: number;
  taxCode: string;
  lineNetAmount: number;
  lineTaxAmount: number;
}

export interface SupplierInvoice {
  invoiceId: string;
  invoiceNumber: string;
  company: string;
  site: string;
  supplierCode: string;
  poNumber: string;
  invoiceDate: string;
  accountingDate: string;
  currency: string;
  netTotal: number;
  taxTotal: number;
  grossTotal: number;
  declaredIban: string;
  status: 'NEW' | 'SIMULATED' | 'PENDING_APPROVAL' | 'POSTED' | 'REJECTED' | 'EXCEPTION_FLAGGED';
  proposalId?: string;
  lines: SupplierInvoiceLine[];
}

export interface OpenItem {
  openItemId: string;
  company: string;
  site: string;
  partyType: 'SUPPLIER' | 'CUSTOMER';
  partyCode: string;
  partyName: string;
  documentNumber: string;
  dueDate: string;
  currency: string;
  openAmount: number;
  settledAmount: number;
  status: 'OPEN' | 'PARTIAL' | 'MATCHED' | 'CLOSED';
}

export interface BankTransaction {
  bankTxId: string;
  statementId: string;
  company: string;
  site: string;
  bankAccountCode: string;
  valueDate: string;
  bookingDate: string;
  reference: string;
  counterpartyName: string;
  counterpartyIban?: string;
  amount: number; // Positive = inflow (cobro), Negative = outflow (pago)
  currency: string;
  status: 'UNMATCHED' | 'SIMULATED' | 'PENDING_APPROVAL' | 'RECONCILED' | 'EXCEPTION_FLAGGED';
  matchedOpenItemId?: string;
  proposalId?: string;
}

export interface AccrualItem {
  accrualId: string;
  company: string;
  site: string;
  targetPeriod: string;
  category: 'DEVENGO_GASTO' | 'PERIODIFICACION_ANTICIPADA' | 'PROVISION_SUMINISTRO';
  description: string;
  contractReference: string;
  totalContractAmount: number;
  serviceStartDate: string;
  serviceEndDate: string;
  expenseAccount: string;
  accrualBalanceAccount: string;
  dimensionCode: string;
  status: 'PENDING_CALCULATION' | 'PENDING_APPROVAL' | 'POSTED' | 'REJECTED';
  proposalId?: string;
}

export interface JournalLine {
  lineNumber: number;
  accountCode: string;
  accountName: string;
  description: string;
  dimensionCode: string;
  taxCode: string;
  debit: number;
  credit: number;
}

export interface ThreeWayMatchLineComparison {
  lineNumber: number;
  itemCode: string;
  description: string;
  poQty: number;
  receivedQty: number;
  invoicedQty: number;
  qtyVariancePct: number;
  poUnitPrice: number;
  invoicedUnitPrice: number;
  priceVariancePct: number;
  expectedTaxCode: string;
  invoicedTaxCode: string;
  taxMatch: boolean;
  withinTolerance: boolean;
  notes: string[];
}

export interface ThreeWayMatchResult {
  invoiceId: string;
  poNumber: string;
  receiptNumbers: string[];
  overallStatus: 'MATCHED' | 'WITHIN_TOLERANCE' | 'DISCREPANCY_FLAGGED';
  totalNetVariance: number;
  lineComparisons: ThreeWayMatchLineComparison[];
  discrepancies: string[];
}

export interface ReconciliationMatchResult {
  bankTxId: string;
  matchType: 'EXACT_MATCH' | 'FEE_TOLERANCE_MATCH' | 'UNMATCHED_EXCEPTION';
  matchedOpenItemId?: string;
  matchedDocumentNumber?: string;
  bankAmount: number;
  openItemAmount: number;
  varianceAmount: number;
  notes: string[];
}

export interface GovernancePolicy {
  autoApproveLimit: number;
  priceTolerancePct: number;
  qtyTolerancePct: number;
  bankFeeTolerance: number;
  decimalPrecision: number;
}

export interface HitlEvaluation {
  requiresHitl: boolean;
  reasons: string[];
  triggers: Array<
    | 'AMOUNT_EXCEEDS_THRESHOLD'
    | 'THREE_WAY_MATCH_DISCREPANCY'
    | 'RECENT_IBAN_CHANGE'
    | 'RESTRICTED_ACCOUNT'
    | 'PERIOD_PRE_CLOSE'
    | 'MANUAL_CLOSING_ACCRUAL'
    | 'UNMATCHED_BANK_EXCEPTION'
  >;
}

export interface ValidationCheck {
  code: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface JournalProposal {
  proposalId: string;
  idempotencyKey: string;
  workflowType: WorkflowType;
  sourceDocumentId: string;
  sourceDocumentRef: string;
  company: string;
  site: string;
  journalCode: string;
  accountingDate: string;
  periodCode: string;
  currency: string;
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
  status: ProposalStatus;
  erpDocumentNumber?: string;
  connectorUsed: string;
  lines: JournalLine[];
  validations: ValidationCheck[];
  hitlEvaluation: HitlEvaluation;
  threeWayMatch?: ThreeWayMatchResult;
  reconciliationMatch?: ReconciliationMatchResult;
  reasoningSummary: {
    contextEvaluated: string;
    validationsSummary: string;
    actionTaken: string;
    escalationReason?: string;
    aiNarrative?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface HitlQueueItem {
  hitlId: string;
  proposalId: string;
  idempotencyKey: string;
  workflowType: WorkflowType;
  sourceDocumentRef: string;
  company: string;
  site: string;
  amount: number;
  currency: string;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
  reasons: string[];
  triggers: HitlEvaluation['triggers'];
  createdAt: string;
  decidedAt?: string;
  decidedBy?: string;
  decisionComment?: string;
}

export interface AuditLogEntry {
  auditId: string;
  timestamp: string;
  actor: string;
  action: string;
  toolName: string;
  idempotencyKey?: string;
  sourceDocumentRef?: string;
  proposalId?: string;
  connectorProtocol: string;
  dataSourceMode: DataSourceMode;
  outcome: 'SUCCESS' | 'BLOCKED' | 'ESCALATED' | 'ERROR';
  summary: string;
  details?: Record<string, unknown>;
}

export interface CatalogBundle {
  companySite: CompanySite;
  chartOfAccounts: ChartAccount[];
  taxCodes: TaxCode[];
  analyticalDimensions: AnalyticalDimension[];
  journalTypes: JournalType[];
  suppliers: Supplier[];
}

export interface SageX3ConfigStatus {
  dataSourceMode: DataSourceMode;
  primaryProtocol: SageX3Protocol;
  authMode: 'oauth2' | 'basic';
  company: string;
  site: string;
  currency: string;
  techUser: string;
  autoApproveLimit: number;
  priceTolerancePct: number;
  qtyTolerancePct: number;
  bankFeeTolerance: number;
  timeoutMs: number;
  maxRetries: number;
  hasRealEndpointsConfigured: boolean;
  missingFields: string[];
  protocols: Array<{
    protocol: SageX3Protocol;
    label: string;
    endpointPreview: string;
    configured: boolean;
    usage: string;
  }>;
}

export interface WorkbenchState {
  initializedAt: string;
  invoices: SupplierInvoice[];
  purchaseOrders: PurchaseOrder[];
  goodsReceipts: GoodsReceipt[];
  openItems: OpenItem[];
  bankTransactions: BankTransaction[];
  accruals: AccrualItem[];
  proposals: JournalProposal[];
  hitlQueue: HitlQueueItem[];
  auditLog: AuditLogEntry[];
  idempotencyRegistry: Record<
    string,
    {
      idempotencyKey: string;
      toolName: string;
      proposalId?: string;
      status: string;
      createdAt: string;
      responseSnapshot: unknown;
    }
  >;
}
