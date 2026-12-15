import type {
  AccrualItem,
  BankTransaction,
  CatalogBundle,
  FiscalPeriod,
  GoodsReceipt,
  GovernancePolicy,
  HitlEvaluation,
  JournalLine,
  OpenItem,
  PurchaseOrder,
  ReconciliationMatchResult,
  Supplier,
  SupplierInvoice,
  ThreeWayMatchLineComparison,
  ThreeWayMatchResult,
  ValidationCheck,
} from './types';

export function roundCurrency(value: number, precision = 2): number {
  if (!Number.isFinite(value)) return 0;
  const shifted = Number(`${value}e${precision}`);
  if (Number.isFinite(shifted)) {
    return Number(`${Math.round(shifted)}e-${precision}`);
  }
  const factor = Math.pow(10, precision);
  return Math.round(value * factor + 1e-9) / factor;
}

export function validateJournalBalance(
  lines: JournalLine[],
  precision = 2
): {
  totalDebit: number;
  totalCredit: number;
  difference: number;
  isBalanced: boolean;
  check: ValidationCheck;
} {
  if (lines.length < 2) {
    return {
      totalDebit: 0,
      totalCredit: 0,
      difference: 0,
      isBalanced: false,
      check: {
        code: 'JOURNAL_BALANCE',
        label: 'Cuadre contable (Debe == Haber)',
        passed: false,
        detail: 'Un asiento contable requiere al menos 2 apuntes (Debe y Haber).',
      },
    };
  }

  let debitSum = 0;
  let creditSum = 0;

  for (const line of lines) {
    if (line.debit < 0 || line.credit < 0) {
      return {
        totalDebit: roundCurrency(debitSum, precision),
        totalCredit: roundCurrency(creditSum, precision),
        difference: 0,
        isBalanced: false,
        check: {
          code: 'JOURNAL_BALANCE',
          label: 'Cuadre contable (Debe == Haber)',
          passed: false,
          detail: `Línea ${line.lineNumber} contiene importe negativo no permitido.`,
        },
      };
    }
    if (line.debit > 0 && line.credit > 0) {
      return {
        totalDebit: roundCurrency(debitSum, precision),
        totalCredit: roundCurrency(creditSum, precision),
        difference: 0,
        isBalanced: false,
        check: {
          code: 'JOURNAL_BALANCE',
          label: 'Cuadre contable (Debe == Haber)',
          passed: false,
          detail: `Línea ${line.lineNumber} tiene Debe y Haber simultáneos.`,
        },
      };
    }
    debitSum = roundCurrency(debitSum + roundCurrency(line.debit, precision), precision);
    creditSum = roundCurrency(creditSum + roundCurrency(line.credit, precision), precision);
  }

  const difference = roundCurrency(Math.abs(debitSum - creditSum), precision);
  const isBalanced = difference === 0 && debitSum > 0;

  return {
    totalDebit: debitSum,
    totalCredit: creditSum,
    difference,
    isBalanced,
    check: {
      code: 'JOURNAL_BALANCE',
      label: 'Cuadre contable (Debe == Haber)',
      passed: isBalanced,
      detail: isBalanced
        ? `Asiento cuadrado exactamente: Debe ${debitSum.toFixed(precision)} = Haber ${creditSum.toFixed(precision)}.`
        : `Asiento descuadrado: Debe ${debitSum.toFixed(precision)} vs Haber ${creditSum.toFixed(precision)} (desviación ${difference.toFixed(precision)}).`,
    },
  };
}

export function validateCatalogs(
  lines: JournalLine[],
  catalogs: CatalogBundle
): {
  valid: boolean;
  restrictedAccountsUsed: string[];
  errors: string[];
  check: ValidationCheck;
} {
  const accountMap = new Map(catalogs.chartOfAccounts.map((a) => [a.code, a]));
  const taxMap = new Map(catalogs.taxCodes.map((t) => [t.code, t]));
  const dimMap = new Map(catalogs.analyticalDimensions.map((d) => [d.code, d]));

  const errors: string[] = [];
  const restrictedAccountsUsed: string[] = [];

  for (const line of lines) {
    const account = accountMap.get(line.accountCode);
    if (!account) {
      errors.push(`Cuenta contable inexistente en Sage X3: ${line.accountCode} (línea ${line.lineNumber}).`);
      continue;
    }
    if (!account.active) {
      errors.push(`Cuenta contable inactiva en Sage X3: ${line.accountCode} - ${account.name}.`);
    }
    if (account.restricted && !restrictedAccountsUsed.includes(account.code)) {
      restrictedAccountsUsed.push(account.code);
    }
    if (account.requiresAnalytics && !line.dimensionCode) {
      errors.push(`La cuenta ${account.code} requiere dimensión analítica obligatoria (línea ${line.lineNumber}).`);
    }
    if (line.dimensionCode) {
      const dim = dimMap.get(line.dimensionCode);
      if (!dim || !dim.active) {
        errors.push(`Dimensión analítica inválida o inactiva: ${line.dimensionCode} (línea ${line.lineNumber}).`);
      }
    }
    if (line.taxCode) {
      const tax = taxMap.get(line.taxCode);
      if (!tax || !tax.active) {
        errors.push(`Código de IVA inválido o inactivo: ${line.taxCode} (línea ${line.lineNumber}).`);
      }
    }
  }

  const valid = errors.length === 0;
  return {
    valid,
    restrictedAccountsUsed,
    errors,
    check: {
      code: 'CATALOG_INTEGRITY',
      label: 'Validación de catálogos maestros ERP',
      passed: valid,
      detail: valid
        ? `Todas las cuentas (${lines.length} líneas), códigos de IVA y dimensiones analíticas existen y están activos en ${catalogs.companySite.company}.`
        : errors.join(' '),
    },
  };
}

export function validateFiscalPeriod(
  accountingDate: string,
  company: string,
  periods: FiscalPeriod[]
): {
  period: FiscalPeriod | null;
  canSimulate: boolean;
  canPostAutomatically: boolean;
  requiresHitlPreClose: boolean;
  check: ValidationCheck;
} {
  const matched =
    periods.find(
      (p) => p.company === company && accountingDate >= p.startDate && accountingDate <= p.endDate
    ) ?? null;

  if (!matched) {
    return {
      period: null,
      canSimulate: false,
      canPostAutomatically: false,
      requiresHitlPreClose: false,
      check: {
        code: 'FISCAL_PERIOD',
        label: 'Control de periodo contable',
        passed: false,
        detail: `No existe periodo fiscal configurado en ${company} para la fecha contable ${accountingDate}.`,
      },
    };
  }

  if (matched.status === 'CLOSED') {
    return {
      period: matched,
      canSimulate: false,
      canPostAutomatically: false,
      requiresHitlPreClose: false,
      check: {
        code: 'FISCAL_PERIOD',
        label: 'Control de periodo contable',
        passed: false,
        detail: `Periodo ${matched.periodCode} (${company}) CERRADO. Contabilización y simulación bloqueadas por política ERP.`,
      },
    };
  }

  if (matched.status === 'PRE_CLOSE') {
    return {
      period: matched,
      canSimulate: true,
      canPostAutomatically: false,
      requiresHitlPreClose: true,
      check: {
        code: 'FISCAL_PERIOD',
        label: 'Control de periodo contable',
        passed: true,
        detail: `Periodo ${matched.periodCode} en ventana de PRECIERRE RESTRINGIDA. Requiere aprobación HITL obligatoria.`,
      },
    };
  }

  return {
    period: matched,
    canSimulate: true,
    canPostAutomatically: true,
    requiresHitlPreClose: false,
    check: {
      code: 'FISCAL_PERIOD',
      label: 'Control de periodo contable',
      passed: true,
      detail: `Periodo ${matched.periodCode} (${company}) ABIERTO para registro contable.`,
    },
  };
}

export function evaluateThreeWayMatch(
  invoice: SupplierInvoice,
  po: PurchaseOrder | null,
  receipts: GoodsReceipt[],
  policy: GovernancePolicy
): {
  result: ThreeWayMatchResult;
  check: ValidationCheck;
} {
  if (!po) {
    return {
      result: {
        invoiceId: invoice.invoiceId,
        poNumber: invoice.poNumber,
        receiptNumbers: [],
        overallStatus: 'DISCREPANCY_FLAGGED',
        totalNetVariance: invoice.netTotal,
        lineComparisons: [],
        discrepancies: [`No se encontró el pedido de compra ${invoice.poNumber} en Sage X3.`],
      },
      check: {
        code: 'THREE_WAY_MATCH',
        label: 'Conciliación 3-Way Match (Factura / PO / Recepción)',
        passed: false,
        detail: `Pedido ${invoice.poNumber} inexistente en el ERP.`,
      },
    };
  }

  const receiptNumbers = receipts.map((r) => r.receiptNumber);
  const receivedQtyByPoLine = new Map<number, number>();
  for (const r of receipts) {
    for (const rl of r.lines) {
      receivedQtyByPoLine.set(
        rl.poLineNumber,
        (receivedQtyByPoLine.get(rl.poLineNumber) ?? 0) + rl.receivedQty
      );
    }
  }

  const lineComparisons: ThreeWayMatchLineComparison[] = [];
  const discrepancies: string[] = [];
  let expectedNetTotal = 0;
  let hasToleranceDeviation = false;
  let hasBlockingDiscrepancy = false;

  for (const invLine of invoice.lines) {
    const poLine = po.lines.find((l) => l.lineNumber === invLine.poLineNumber);
    if (!poLine) {
      hasBlockingDiscrepancy = true;
      discrepancies.push(
        `Línea factura ${invLine.lineNumber}: referencia a línea PO ${invLine.poLineNumber} inexistente.`
      );
      continue;
    }

    const receivedQty = receivedQtyByPoLine.get(poLine.lineNumber) ?? 0;
    const baseQty = receivedQty > 0 ? receivedQty : poLine.orderedQty;
    const qtyVariancePct =
      receivedQty === 0 && invLine.invoicedQty > 0
        ? 100
        : baseQty > 0
          ? roundCurrency((Math.abs(invLine.invoicedQty - receivedQty) / baseQty) * 100, 2)
          : 0;

    const priceVariancePct =
      poLine.unitPrice > 0
        ? roundCurrency(
            (Math.abs(invLine.unitPrice - poLine.unitPrice) / poLine.unitPrice) * 100,
            2
          )
        : 0;

    const taxMatch = invLine.taxCode === poLine.taxCode;
    const qtyOk = receivedQty > 0 && qtyVariancePct <= policy.qtyTolerancePct;
    const priceOk = priceVariancePct <= policy.priceTolerancePct;
    const withinTolerance = qtyOk && priceOk && taxMatch;

    const notes: string[] = [];
    if (receivedQty === 0) {
      notes.push('Sin recepción registrada en albarán.');
      discrepancies.push(`Línea ${invLine.lineNumber} (${invLine.itemCode}): cantidad recibida 0 vs facturada ${invLine.invoicedQty}.`);
    } else if (!qtyOk) {
      notes.push(
        `Desviación de cantidad ${qtyVariancePct}% supera tolerancia (${policy.qtyTolerancePct}%). Recibido: ${receivedQty}, Facturado: ${invLine.invoicedQty}.`
      );
      discrepancies.push(`Línea ${invLine.lineNumber}: desviación de cantidad ${qtyVariancePct}% (recibido ${receivedQty}, facturado ${invLine.invoicedQty}).`);
    } else if (qtyVariancePct > 0) {
      hasToleranceDeviation = true;
      notes.push(`Cantidad dentro de tolerancia (${qtyVariancePct}% <= ${policy.qtyTolerancePct}%).`);
    }

    if (!priceOk) {
      notes.push(
        `Desviación de precio ${priceVariancePct}% supera tolerancia (${policy.priceTolerancePct}%). PO: ${poLine.unitPrice.toFixed(2)}, Factura: ${invLine.unitPrice.toFixed(2)}.`
      );
      discrepancies.push(
        `Línea ${invLine.lineNumber}: precio unitario ${invLine.unitPrice.toFixed(2)} vs PO ${poLine.unitPrice.toFixed(2)} (+${priceVariancePct}%).`
      );
    } else if (priceVariancePct > 0) {
      hasToleranceDeviation = true;
      notes.push(`Precio dentro de tolerancia (${priceVariancePct}% <= ${policy.priceTolerancePct}%).`);
    }

    if (!taxMatch) {
      notes.push(`IVA distinto: Factura ${invLine.taxCode} vs PO ${poLine.taxCode}.`);
      discrepancies.push(`Línea ${invLine.lineNumber}: código IVA ${invLine.taxCode} no coincide con PO (${poLine.taxCode}).`);
    }

    if (!withinTolerance) {
      hasBlockingDiscrepancy = true;
    }

    expectedNetTotal = roundCurrency(
      expectedNetTotal + roundCurrency(receivedQty * poLine.unitPrice, policy.decimalPrecision),
      policy.decimalPrecision
    );

    lineComparisons.push({
      lineNumber: invLine.lineNumber,
      itemCode: invLine.itemCode,
      description: invLine.description,
      poQty: poLine.orderedQty,
      receivedQty,
      invoicedQty: invLine.invoicedQty,
      qtyVariancePct,
      poUnitPrice: poLine.unitPrice,
      invoicedUnitPrice: invLine.unitPrice,
      priceVariancePct,
      expectedTaxCode: poLine.taxCode,
      invoicedTaxCode: invLine.taxCode,
      taxMatch,
      withinTolerance,
      notes: notes.length > 0 ? notes : ['Coincidencia exacta Factura / PO / Recepción.'],
    });
  }

  const totalNetVariance = roundCurrency(invoice.netTotal - expectedNetTotal, policy.decimalPrecision);
  const overallStatus: ThreeWayMatchResult['overallStatus'] = hasBlockingDiscrepancy
    ? 'DISCREPANCY_FLAGGED'
    : hasToleranceDeviation
      ? 'WITHIN_TOLERANCE'
      : 'MATCHED';

  return {
    result: {
      invoiceId: invoice.invoiceId,
      poNumber: invoice.poNumber,
      receiptNumbers,
      overallStatus,
      totalNetVariance,
      lineComparisons,
      discrepancies,
    },
    check: {
      code: 'THREE_WAY_MATCH',
      label: 'Conciliación 3-Way Match (Factura / PO / Recepción)',
      passed: !hasBlockingDiscrepancy,
      detail: hasBlockingDiscrepancy
        ? `Discrepancias fuera de tolerancia detectadas: ${discrepancies.join(' ')}`
        : hasToleranceDeviation
          ? `3-Way Match validado dentro de tolerancias (variación neta ${totalNetVariance.toFixed(2)} ${invoice.currency}).`
          : `3-Way Match exacto contra PO ${po.poNumber} y recepción(es) ${receiptNumbers.join(', ')}.`,
    },
  };
}

export function reconcileBankTransaction(
  tx: BankTransaction,
  openItems: OpenItem[],
  policy: GovernancePolicy
): {
  match: ReconciliationMatchResult;
  matchedOpenItem: OpenItem | null;
  check: ValidationCheck;
} {
  const absBank = roundCurrency(Math.abs(tx.amount), policy.decimalPrecision);
  const expectedPartyType = tx.amount < 0 ? 'SUPPLIER' : 'CUSTOMER';

  // 1. Exact reference + amount match
  const candidates = openItems.filter(
    (oi) =>
      oi.company === tx.company &&
      oi.status !== 'CLOSED' &&
      oi.partyType === expectedPartyType
  );

  const exactByRef = candidates.find(
    (oi) =>
      tx.reference.toUpperCase().includes(oi.documentNumber.toUpperCase()) &&
      roundCurrency(oi.openAmount, policy.decimalPrecision) === absBank
  );

  if (exactByRef) {
    return {
      matchedOpenItem: exactByRef,
      match: {
        bankTxId: tx.bankTxId,
        matchType: 'EXACT_MATCH',
        matchedOpenItemId: exactByRef.openItemId,
        matchedDocumentNumber: exactByRef.documentNumber,
        bankAmount: absBank,
        openItemAmount: exactByRef.openAmount,
        varianceAmount: 0,
        notes: [
          `Emparejamiento exacto por referencia ${exactByRef.documentNumber} e importe ${absBank.toFixed(2)} ${tx.currency}.`,
        ],
      },
      check: {
        code: 'BANK_MATCH',
        label: 'Conciliación bancaria y subledger',
        passed: true,
        detail: `Partida abierta ${exactByRef.documentNumber} (${exactByRef.partyName}) conciliada exactamente por ${absBank.toFixed(2)} ${tx.currency}.`,
      },
    };
  }

  // 2. Reference match with bank fee / minor difference within tolerance
  const refWithFee = candidates.find((oi) => {
    const refHits = tx.reference.toUpperCase().includes(oi.documentNumber.toUpperCase());
    const diff = roundCurrency(Math.abs(oi.openAmount - absBank), policy.decimalPrecision);
    return refHits && diff > 0 && diff <= policy.bankFeeTolerance;
  });

  if (refWithFee) {
    const variance = roundCurrency(refWithFee.openAmount - absBank, policy.decimalPrecision);
    return {
      matchedOpenItem: refWithFee,
      match: {
        bankTxId: tx.bankTxId,
        matchType: 'FEE_TOLERANCE_MATCH',
        matchedOpenItemId: refWithFee.openItemId,
        matchedDocumentNumber: refWithFee.documentNumber,
        bankAmount: absBank,
        openItemAmount: refWithFee.openAmount,
        varianceAmount: variance,
        notes: [
          `Documento ${refWithFee.documentNumber} localizado con diferencia de ${Math.abs(variance).toFixed(2)} ${tx.currency} atribuible a comisión/gasto bancario dentro de tolerancia (<= ${policy.bankFeeTolerance.toFixed(2)}).`,
        ],
      },
      check: {
        code: 'BANK_MATCH',
        label: 'Conciliación bancaria y subledger',
        passed: true,
        detail: `Emparejado ${refWithFee.documentNumber} con diferencia bancaria de ${Math.abs(variance).toFixed(2)} ${tx.currency} (cuenta 626000). Requiere validación HITL por ajuste bancario.`,
      },
    };
  }

  // 3. Unmatched exception
  return {
    matchedOpenItem: null,
    match: {
      bankTxId: tx.bankTxId,
      matchType: 'UNMATCHED_EXCEPTION',
      bankAmount: absBank,
      openItemAmount: 0,
      varianceAmount: absBank,
      notes: [
        `No existe partida abierta en subledger que coincida con la referencia "${tx.reference}" por ${absBank.toFixed(2)} ${tx.currency}.`,
      ],
    },
    check: {
      code: 'BANK_MATCH',
      label: 'Conciliación bancaria y subledger',
      passed: false,
      detail: `Movimiento bancario sin partida abierta asociada (${tx.reference}, ${absBank.toFixed(2)} ${tx.currency}). Escalado obligatorio a HITL.`,
    },
  };
}

export function calculateAccrualDraft(
  item: AccrualItem,
  period: FiscalPeriod,
  catalogs: CatalogBundle
): {
  proratedAmount: number;
  serviceDaysTotal: number;
  periodOverlapDays: number;
  lines: JournalLine[];
  formulaExplanation: string;
} {
  const start = new Date(`${item.serviceStartDate}T00:00:00Z`).getTime();
  const end = new Date(`${item.serviceEndDate}T00:00:00Z`).getTime();
  const pStart = new Date(`${period.startDate}T00:00:00Z`).getTime();
  const pEnd = new Date(`${period.endDate}T00:00:00Z`).getTime();

  const msPerDay = 86_400_000;
  const serviceDaysTotal = Math.max(1, Math.round((end - start) / msPerDay) + 1);
  const overlapStart = Math.max(start, pStart);
  const overlapEnd = Math.min(end, pEnd);
  const periodOverlapDays =
    overlapEnd >= overlapStart ? Math.round((overlapEnd - overlapStart) / msPerDay) + 1 : 0;

  const rawAmount =
    periodOverlapDays > 0
      ? (item.totalContractAmount * periodOverlapDays) / serviceDaysTotal
      : 0;
  const proratedAmount = roundCurrency(rawAmount, catalogs.companySite.decimalPrecision);

  const accountMap = new Map(catalogs.chartOfAccounts.map((a) => [a.code, a.name]));
  const expName = accountMap.get(item.expenseAccount) ?? item.expenseAccount;
  const balName = accountMap.get(item.accrualBalanceAccount) ?? item.accrualBalanceAccount;

  const lines: JournalLine[] = [
    {
      lineNumber: 1,
      accountCode: item.expenseAccount,
      accountName: expName,
      description: `Devengo periodo ${period.periodCode}: ${item.description}`,
      dimensionCode: item.dimensionCode,
      taxCode: '',
      debit: proratedAmount,
      credit: 0,
    },
    {
      lineNumber: 2,
      accountCode: item.accrualBalanceAccount,
      accountName: balName,
      description: `Contrapartida devengo ${item.contractReference} (${period.periodCode})`,
      dimensionCode: '',
      taxCode: '',
      debit: 0,
      credit: proratedAmount,
    },
  ];

  const formulaExplanation = `Importe contrato ${item.totalContractAmount.toFixed(2)} × (${periodOverlapDays} días en ${period.periodCode} / ${serviceDaysTotal} días totales) = ${proratedAmount.toFixed(2)} ${catalogs.companySite.currency}`;

  return {
    proratedAmount,
    serviceDaysTotal,
    periodOverlapDays,
    lines,
    formulaExplanation,
  };
}

export function evaluateHitlPolicy(params: {
  grossAmount: number;
  policy: GovernancePolicy;
  supplier?: Supplier | null;
  declaredIban?: string;
  threeWayMatch?: ThreeWayMatchResult;
  reconciliationMatch?: ReconciliationMatchResult;
  restrictedAccountsUsed: string[];
  periodStatus: FiscalPeriod['status'] | null;
  isManualClosingAccrual?: boolean;
}): HitlEvaluation {
  const triggers: HitlEvaluation['triggers'] = [];
  const reasons: string[] = [];

  if (params.grossAmount > params.policy.autoApproveLimit) {
    triggers.push('AMOUNT_EXCEEDS_THRESHOLD');
    reasons.push(
      `El importe (${params.grossAmount.toFixed(2)}) supera el umbral de aprobación automática (${params.policy.autoApproveLimit.toFixed(2)}).`
    );
  }

  if (params.threeWayMatch && params.threeWayMatch.overallStatus === 'DISCREPANCY_FLAGGED') {
    triggers.push('THREE_WAY_MATCH_DISCREPANCY');
    reasons.push(
      `Discrepancia fuera de tolerancia en 3-Way Match: ${params.threeWayMatch.discrepancies.join(' ')}`
    );
  }

  if (params.supplier) {
    const ibanMismatch =
      params.declaredIban &&
      params.declaredIban.replace(/\s+/g, '') !== params.supplier.iban.replace(/\s+/g, '');
    if (params.supplier.ibanChangedRecently || !params.supplier.ibanVerified || ibanMismatch) {
      triggers.push('RECENT_IBAN_CHANGE');
      reasons.push(
        ibanMismatch
          ? `El IBAN de la factura (${params.declaredIban}) no coincide con el maestro del proveedor (${params.supplier.iban}).`
          : `Cambio reciente o no verificado en datos bancarios del proveedor ${params.supplier.name} (${params.supplier.ibanChangedAt ?? 'sin verificar'}).`
      );
    }
  }

  if (params.restrictedAccountsUsed.length > 0) {
    triggers.push('RESTRICTED_ACCOUNT');
    reasons.push(
      `El asiento afecta a cuentas contables restringidas: ${params.restrictedAccountsUsed.join(', ')}.`
    );
  }

  if (params.periodStatus === 'PRE_CLOSE') {
    triggers.push('PERIOD_PRE_CLOSE');
    reasons.push('El periodo contable se encuentra en ventana de precierre restringida.');
  }

  if (params.isManualClosingAccrual) {
    triggers.push('MANUAL_CLOSING_ACCRUAL');
    reasons.push('Ajuste de cierre / devengo contable sujeto a segregación de funciones (SoD).');
  }

  if (
    params.reconciliationMatch &&
    (params.reconciliationMatch.matchType === 'UNMATCHED_EXCEPTION' ||
      params.reconciliationMatch.matchType === 'FEE_TOLERANCE_MATCH')
  ) {
    triggers.push('UNMATCHED_BANK_EXCEPTION');
    reasons.push(params.reconciliationMatch.notes.join(' '));
  }

  return {
    requiresHitl: triggers.length > 0,
    reasons,
    triggers,
  };
}
