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
  getMockAccrualItems,
  getMockBankTransactions,
  getMockCatalogs,
  getMockFiscalPeriods,
  getMockGoodsReceipts,
  getMockOpenItems,
  getMockPurchaseOrders,
  getMockSupplierInvoices,
} from '../mock-dataset';
import { resetWorkbenchState } from '../persistence/store';
import { callMcpTool } from '../mcp/server';
import type { GovernancePolicy, JournalLine } from '../types';

const DEFAULT_POLICY: GovernancePolicy = {
  autoApproveLimit: 5000,
  priceTolerancePct: 1.5,
  qtyTolerancePct: 2.0,
  bankFeeTolerance: 15,
  decimalPrecision: 2,
};

test('validateJournalBalance enforces exact debit == credit with decimal precision', () => {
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

  const okRes = validateJournalBalance(balancedLines, 2);
  assert.equal(okRes.isBalanced, true);
  assert.equal(okRes.difference, 0);

  const unbalancedLines = [...balancedLines];
  unbalancedLines[2] = { ...unbalancedLines[2], credit: 1754.64 };
  const badRes = validateJournalBalance(unbalancedLines, 2);
  assert.equal(badRes.isBalanced, false);
  assert.equal(badRes.difference, 0.01);
});

test('validateFiscalPeriod blocks CLOSED periods and flags PRE_CLOSE for HITL', () => {
  const periods = getMockFiscalPeriods();

  const closedRes = validateFiscalPeriod('2026-10-15', 'SOC01', periods);
  assert.equal(closedRes.canSimulate, false);
  assert.equal(closedRes.check.passed, false);

  const preCloseRes = validateFiscalPeriod('2026-11-28', 'SOC01', periods);
  assert.equal(preCloseRes.canSimulate, true);
  assert.equal(preCloseRes.canPostAutomatically, false);
  assert.equal(preCloseRes.requiresHitlPreClose, true);

  const openRes = validateFiscalPeriod('2026-12-10', 'SOC01', periods);
  assert.equal(openRes.canSimulate, true);
  assert.equal(openRes.canPostAutomatically, true);
  assert.equal(openRes.requiresHitlPreClose, false);
});

test('validateCatalogs rejects non-existent accounts, tax codes, and dimensions', () => {
  const catalogs = getMockCatalogs();
  const invalidLines: JournalLine[] = [
    {
      lineNumber: 1,
      accountCode: '999999', // does not exist
      accountName: 'Inventada',
      description: 'Error',
      dimensionCode: 'CC-NOEXISTE',
      taxCode: 'IVA99',
      debit: 100,
      credit: 0,
    },
    {
      lineNumber: 2,
      accountCode: '400000',
      accountName: 'Proveedores',
      description: 'OK',
      dimensionCode: '',
      taxCode: '',
      debit: 0,
      credit: 100,
    },
  ];

  const res = validateCatalogs(invalidLines, catalogs);
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.includes('999999')));
});

test('evaluateThreeWayMatch handles exact match, tolerance match, and discrepancy', () => {
  const invoices = getMockSupplierInvoices();
  const pos = getMockPurchaseOrders();
  const receipts = getMockGoodsReceipts();

  // INV-0141: exact match
  const inv1 = invoices[0];
  const m1 = evaluateThreeWayMatch(
    inv1,
    pos.find((p) => p.poNumber === inv1.poNumber) ?? null,
    receipts.filter((r) => r.poNumber === inv1.poNumber),
    DEFAULT_POLICY
  );
  assert.equal(m1.result.overallStatus, 'MATCHED');
  assert.equal(m1.check.passed, true);

  // INV-0142: within tolerance (+0.69% <= 1.5%)
  const inv2 = invoices[1];
  const m2 = evaluateThreeWayMatch(
    inv2,
    pos.find((p) => p.poNumber === inv2.poNumber) ?? null,
    receipts.filter((r) => r.poNumber === inv2.poNumber),
    DEFAULT_POLICY
  );
  assert.equal(m2.result.overallStatus, 'WITHIN_TOLERANCE');
  assert.equal(m2.check.passed, true);

  // INV-0143: out-of-tolerance (qty 4 vs 3 + price 2020 vs 1850)
  const inv3 = invoices[2];
  const m3 = evaluateThreeWayMatch(
    inv3,
    pos.find((p) => p.poNumber === inv3.poNumber) ?? null,
    receipts.filter((r) => r.poNumber === inv3.poNumber),
    DEFAULT_POLICY
  );
  assert.equal(m3.result.overallStatus, 'DISCREPANCY_FLAGGED');
  assert.equal(m3.check.passed, false);
});

test('reconcileBankTransaction matches exact, fee tolerance, and unmatched exceptions', () => {
  const txs = getMockBankTransactions();
  const openItems = getMockOpenItems();

  const r1 = reconcileBankTransaction(txs[0], openItems, DEFAULT_POLICY);
  assert.equal(r1.match.matchType, 'EXACT_MATCH');
  assert.equal(r1.match.varianceAmount, 0);

  const r2 = reconcileBankTransaction(txs[1], openItems, DEFAULT_POLICY);
  assert.equal(r2.match.matchType, 'FEE_TOLERANCE_MATCH');
  assert.equal(r2.match.varianceAmount, 11.5);

  const r3 = reconcileBankTransaction(txs[2], openItems, DEFAULT_POLICY);
  assert.equal(r3.match.matchType, 'UNMATCHED_EXCEPTION');
  assert.equal(r3.check.passed, false);
});

test('calculateAccrualDraft produces balanced prorated journal lines', () => {
  const catalogs = getMockCatalogs();
  const periods = getMockFiscalPeriods();
  const decPeriod = periods.find((p) => p.periodCode === '2026-12')!;
  const accruals = getMockAccrualItems();

  const draft = calculateAccrualDraft(accruals[0], decPeriod, catalogs);
  assert.equal(draft.periodOverlapDays, 31);
  assert.equal(draft.serviceDaysTotal, 92);
  assert.equal(draft.proratedAmount, 3100.0);
  const bal = validateJournalBalance(draft.lines, 2);
  assert.equal(bal.isBalanced, true);
});

test('evaluateHitlPolicy catches threshold, IBAN change, restricted account, and pre-close', () => {
  const catalogs = getMockCatalogs();
  const recentSupplier = catalogs.suppliers.find((s) => s.code === 'PROV-003')!;

  const hitl = evaluateHitlPolicy({
    grossAmount: 9776.8,
    policy: DEFAULT_POLICY,
    supplier: recentSupplier,
    declaredIban: recentSupplier.iban,
    restrictedAccountsUsed: ['629000'],
    periodStatus: 'PRE_CLOSE',
    isManualClosingAccrual: true,
  });

  assert.equal(hitl.requiresHitl, true);
  assert.ok(hitl.triggers.includes('AMOUNT_EXCEEDS_THRESHOLD'));
  assert.ok(hitl.triggers.includes('RECENT_IBAN_CHANGE'));
  assert.ok(hitl.triggers.includes('RESTRICTED_ACCOUNT'));
  assert.ok(hitl.triggers.includes('PERIOD_PRE_CLOSE'));
  assert.ok(hitl.triggers.includes('MANUAL_CLOSING_ACCRUAL'));
});

test('MCP Gateway enforces idempotency, SoD blocking before HITL, and approval posting', async () => {
  await resetWorkbenchState();
  const idemKey = `test-idem-${Date.now()}`;

  // Simulate an entry exceeding auto-approval threshold (> 5000 EUR)
  const simRes = await callMcpTool('simulate_journal_entry', {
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
        description: 'Compra equipo',
        dimensionCode: 'CC-PROD',
        taxCode: 'IVA21',
        debit: 6000,
        credit: 0,
      },
      {
        lineNumber: 2,
        accountCode: '400000',
        description: 'Proveedor',
        dimensionCode: '',
        taxCode: '',
        debit: 0,
        credit: 6000,
      },
    ],
  });

  assert.equal(simRes.ok, true);
  const prop = simRes.data as { proposalId: string; hitlEvaluation: { requiresHitl: boolean } };
  assert.equal(prop.hitlEvaluation.requiresHitl, true);

  // Idempotent replay check
  const replayRes = await callMcpTool('simulate_journal_entry', {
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
  });
  assert.equal(replayRes.ok, true);
  assert.equal(replayRes.idempotentReplay, true);

  // Attempt direct posting without HITL approval -> MUST be blocked by SoD
  const blockedPost = await callMcpTool('post_journal_entry', {
    idempotencyKey: `direct-post-${idemKey}`,
    proposalId: prop.proposalId,
  });
  assert.equal(blockedPost.ok, false);
  assert.ok(blockedPost.error?.includes('HITL'));

  // Submit for approval & reject without reason -> MUST fail
  const submitRes = await callMcpTool('submit_for_approval', {
    idempotencyKey: `hitl-${idemKey}`,
    proposalId: prop.proposalId,
  });
  assert.equal(submitRes.ok, true);
  const hitlItem = submitRes.data as { hitlId: string };

  const badReject = await callMcpTool('approve_or_reject_item', {
    idempotencyKey: `rej-${idemKey}`,
    hitlId: hitlItem.hitlId,
    decision: 'REJECT',
    decidedBy: 'controller@empresa.es',
    comment: 'No',
  });
  assert.equal(badReject.ok, false);

  // Approve -> MUST post automatically
  const approveRes = await callMcpTool('approve_or_reject_item', {
    idempotencyKey: `app-${idemKey}`,
    hitlId: hitlItem.hitlId,
    decision: 'APPROVE',
    decidedBy: 'controller@empresa.es',
    comment: 'Verificado con dirección técnica.',
  });
  assert.equal(approveRes.ok, true);

  // Clean up store back to fresh seed for browser tests
  await resetWorkbenchState();
});
