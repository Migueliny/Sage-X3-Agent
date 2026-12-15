export type Locale = 'es' | 'en';

export function normalizeLocale(value?: string | null): Locale {
  if (!value) return 'es';
  return value.toLowerCase().startsWith('en') ? 'en' : 'es';
}

export interface UiDictionary {
  common: {
    appName: string;
    heroTitle: string;
    resetDemo: string;
    detail: string;
    viewInHitl: string;
    review: string;
    processing: string;
    posted: string;
    reconciled: string;
    closeNotice: string;
    openNav: string;
    closeNav: string;
    languageLabel: string;
    unknownError: string;
    goToAp: string;
  };
  nav: {
    mainAria: string;
    ap: string;
    apShort: string;
    bank: string;
    bankShort: string;
    accruals: string;
    accrualsShort: string;
    hitl: string;
    hitlShort: string;
    audit: string;
    auditShort: string;
  };
  sidebar: {
    erpContext: string;
    mode: string;
    connector: string;
    governancePolicies: string;
    autoApproveThreshold: string;
    priceTolerance3wm: string;
    qtyTolerance3wm: string;
    bankFeeTolerance: string;
    sodActive: string;
    auditRecordsSuffix: string;
  };
  kpis: {
    pendingHitl: string;
    posted: string;
    totalVolume: string;
  };
  banners: {
    httpErrorLoading: string;
    errorLoadingSage: string;
    apFailed: string;
    apProcessed: string;
    bankFailed: string;
    bankEvaluated: string;
    accrualFailed: string;
    accrualQueued: string;
    hitlFailed: string;
    hitlApproved: string;
    hitlRejected: string;
    demoReset: string;
  };
  statuses: {
    NEW: string;
    UNMATCHED: string;
    PENDING_CALCULATION: string;
    SIMULATED: string;
    PENDING_APPROVAL: string;
    APPROVED: string;
    POSTED: string;
    RECONCILED: string;
    REJECTED: string;
    EXCEPTION_FLAGGED: string;
    OPEN: string;
    PRE_CLOSE: string;
    CLOSED: string;
    PARTIAL: string;
    MATCHED: string;
    PARTIALLY_RECEIVED: string;
    RECEIVED: string;
    VALIDATED: string;
    PENDING: string;
  };
  workflows: {
    AP_3WAY_MATCH: string;
    BANK_RECONCILIATION: string;
    PERIOD_CLOSE_ACCRUAL: string;
  };
  accrualCategories: {
    DEVENGO_GASTO: string;
    PERIODIFICACION_ANTICIPADA: string;
    PROVISION_SUMINISTRO: string;
  };
  ap: {
    title: string;
    subtitle: string;
    countLabel: string;
    colInvoice: string;
    colSupplier: string;
    colPoDate: string;
    colGrossAmount: string;
    colStatus: string;
    colAction: string;
    ibanAlert: string;
    runWorkflow: string;
    reprocessWorkflow: string;
    viewDetailAria: string;
    emptyTitlePending: string;
    emptyTitleNone: string;
    emptyDescPending: string;
    emptyDescNone: string;
  };
  bank: {
    title: string;
    subtitle: string;
    entriesCount: string;
    colDateRef: string;
    colCounterparty: string;
    colAmount: string;
    colStatus: string;
    colAction: string;
    reconciling: string;
    reconcile: string;
    reprocess: string;
    viewDetailAria: string;
    openItemsTitle: string;
    openItemsSubtitlePrefix: string;
    customerInflow: string;
    supplierOutflow: string;
    duePrefix: string;
    emptyTitleReady: string;
    emptyTitleNone: string;
    emptyDesc: string;
  };
  accruals: {
    periodsTitle: string;
    periodsSubtitle: string;
    targetPeriodLabel: string;
    periodPrefix: string;
    contractsTitle: string;
    itemsCount: string;
    colContractType: string;
    colDescAccounts: string;
    colTerm: string;
    colTotalAmount: string;
    colStatus: string;
    colAction: string;
    debitLabel: string;
    creditLabel: string;
    calculating: string;
    calculateAccrual: string;
    recalculateAccrual: string;
    viewDetailAria: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  hitl: {
    title: string;
    subtitle: string;
    filterAll: string;
    filterPending: string;
    filterApproved: string;
    filterRejected: string;
    emptyTitle: string;
    emptyDesc: string;
    colIdDoc: string;
    colWorkflow: string;
    colReason: string;
    colAmount: string;
    colStatus: string;
    colAction: string;
    createdPrefix: string;
    decisionTitle: string;
    reviewerLabel: string;
    commentLabel: string;
    commentPlaceholder: string;
    errMissingReviewer: string;
    errMissingRejectReason: string;
    approveAndPost: string;
    rejectProposal: string;
    resolvedBy: string;
    onDate: string;
    reasonLabel: string;
  };
  audit: {
    connectorsTitle: string;
    companyLabel: string;
    siteLabel: string;
    currencyLabel: string;
    autoLimitLabel: string;
    activeProtocol: string;
    authLabel: string;
    mockNoticePrefix: string;
    mockNoticeMiddle: string;
    mockNoticeIn: string;
    mockNoticeFollowing: string;
    colConnector: string;
    colEndpoint: string;
    colUsage: string;
    colStatus: string;
    statusConfigured: string;
    statusPendingMock: string;
    mcpTitle: string;
    mcpSubtitle: string;
    invoking: string;
    invokeBtn: string;
    mcpToolLabel: string;
    mcpArgsLabel: string;
    mcpResponseLabel: string;
    mcpPlaceholder: string;
    invalidJsonError: string;
    auditTitle: string;
    auditSubtitle: string;
    eventsCount: string;
    colTimestamp: string;
    colToolAction: string;
    colActor: string;
    colIdempotencyDoc: string;
    colOutcome: string;
    colSummary: string;
    outcomeLabels: {
      SUCCESS: string;
      BLOCKED: string;
      ESCALATED: string;
      ERROR: string;
    };
  };
  inspector: {
    defaultEmptyTitle: string;
    defaultEmptyDesc: string;
    ariaDetailPrefix: string;
    erpEntryPrefix: string;
    contextEvaluated: string;
    journalLabel: string;
    dateLabel: string;
    idempotencyLabel: string;
    actionTraceability: string;
    executiveNote: string;
    hitlEscalationTitle: string;
    reviewInHitl: string;
    validationsExecuted: string;
    badgeOk: string;
    badgeBlocked: string;
    threeWayTitle: string;
    colItem: string;
    colPoQty: string;
    colReceivedQty: string;
    colInvoicedQty: string;
    colPoPrice: string;
    colInvPrice: string;
    colState: string;
    withinTolerance: string;
    deviation: string;
    proposalLinesTitle: string;
    balancedVerified: string;
    imbalanceDetected: string;
    colAccount: string;
    colDescription: string;
    colDimension: string;
    colTax: string;
    colDebit: string;
    colCredit: string;
    totalEntry: string;
  };
}

export const UI_DICTIONARIES: Record<Locale, UiDictionary> = {
  es: {
    common: {
      appName: 'Sage X3 LedgerPilot',
      heroTitle: 'Automatización Contable y Gobernanza HITL',
      resetDemo: 'Restaurar demo',
      detail: 'Detalle',
      viewInHitl: 'Ver en HITL',
      review: 'Revisar',
      processing: 'Procesando...',
      posted: 'Contabilizada',
      reconciled: 'Conciliado',
      closeNotice: 'Cerrar aviso',
      openNav: 'Abrir navegación',
      closeNav: 'Cerrar navegación',
      languageLabel: 'Idioma de la interfaz',
      unknownError: 'Error inesperado',
      goToAp: 'Ir a Cuentas a Pagar',
    },
    nav: {
      mainAria: 'Navegación principal',
      ap: 'Cuentas a Pagar',
      apShort: 'AP',
      bank: 'Conciliación Bancaria',
      bankShort: 'Bancos',
      accruals: 'Cierre y Devengos',
      accrualsShort: 'Cierre',
      hitl: 'Cola HITL',
      hitlShort: 'HITL',
      audit: 'Auditoría y Conectores',
      auditShort: 'MCP',
    },
    sidebar: {
      erpContext: 'Contexto ERP activo',
      mode: 'Modo',
      connector: 'Conector',
      governancePolicies: 'Políticas de gobernanza',
      autoApproveThreshold: 'Umbral auto-aprobación',
      priceTolerance3wm: 'Tolerancia precio 3WM',
      qtyTolerance3wm: 'Tolerancia cant. 3WM',
      bankFeeTolerance: 'Tolerancia com. banco',
      sodActive: 'Control SoD activo',
      auditRecordsSuffix: 'registros en bitácora',
    },
    kpis: {
      pendingHitl: 'Pendientes HITL',
      posted: 'Contabilizados',
      totalVolume: 'Importe total',
    },
    banners: {
      httpErrorLoading: 'Error HTTP {status} cargando el entorno contable.',
      errorLoadingSage: 'Error cargando datos de Sage X3.',
      apFailed: 'No se pudo procesar la factura.',
      apProcessed: 'Propuesta {ref} procesada ({status}).',
      bankFailed: 'Error en conciliación bancaria.',
      bankEvaluated: 'Movimiento {id} evaluado ({status}).',
      accrualFailed: 'Error calculando devengo.',
      accrualQueued: 'Devengo calculado y enviado a revisión HITL ({ref}).',
      hitlFailed: 'Error al registrar decisión HITL.',
      hitlApproved: 'Aprobado y contabilizado en Sage X3 correctamente.',
      hitlRejected: 'Propuesta rechazada con trazabilidad de auditoría.',
      demoReset: 'Dataset contable restaurado al estado inicial.',
    },
    statuses: {
      NEW: 'Pendiente de procesar',
      UNMATCHED: 'Sin conciliar',
      PENDING_CALCULATION: 'Pendiente de cálculo',
      SIMULATED: 'Simulado',
      PENDING_APPROVAL: 'Pendiente HITL',
      APPROVED: 'Aprobado',
      POSTED: 'Contabilizado',
      RECONCILED: 'Conciliado',
      REJECTED: 'Rechazado',
      EXCEPTION_FLAGGED: 'Excepción bloqueante',
      OPEN: 'Abierto',
      PRE_CLOSE: 'Precierre restringido',
      CLOSED: 'Cerrado',
      PARTIAL: 'Parcial',
      MATCHED: 'Conciliada',
      PARTIALLY_RECEIVED: 'Recibido parcial',
      RECEIVED: 'Recibido',
      VALIDATED: 'Validado',
      PENDING: 'Pendiente',
    },
    workflows: {
      AP_3WAY_MATCH: 'Cuentas a Pagar · 3-Way Match',
      BANK_RECONCILIATION: 'Conciliación Bancaria',
      PERIOD_CLOSE_ACCRUAL: 'Cierre y Devengos',
    },
    accrualCategories: {
      DEVENGO_GASTO: 'Devengo de gasto',
      PERIODIFICACION_ANTICIPADA: 'Periodificación anticipada',
      PROVISION_SUMINISTRO: 'Provisión de suministro',
    },
    ap: {
      title: 'Facturas de proveedores y 3-Way Match',
      subtitle:
        'Comprobación automática frente a pedido de compra, albarán de recepción, IBAN del proveedor y tolerancias fiscales.',
      countLabel: '{count} facturas en bandeja',
      colInvoice: 'Factura',
      colSupplier: 'Proveedor',
      colPoDate: 'Pedido / Fecha',
      colGrossAmount: 'Importe bruto',
      colStatus: 'Estado',
      colAction: 'Acción',
      ibanAlert: 'Alerta cambio IBAN',
      runWorkflow: 'Ejecutar flujo',
      reprocessWorkflow: 'Reprocesar',
      viewDetailAria: 'Ver detalle {ref}',
      emptyTitlePending: 'Factura {ref} pendiente de ejecución',
      emptyTitleNone: 'Selecciona una factura',
      emptyDescPending:
        'Pulsa "Ejecutar flujo" en {ref} para consultar catálogos en Sage X3, calcular el 3-Way Match y simular o escalar el asiento.',
      emptyDescNone: 'Selecciona una factura para inspeccionar su trazabilidad.',
    },
    bank: {
      title: 'Extracto bancario (572001 · BBVA)',
      subtitle:
        'Emparejamiento contra partidas abiertas de subledger, detección de comisiones y escalado de partidas no identificadas.',
      entriesCount: '{count} apuntes',
      colDateRef: 'Fecha / Ref.',
      colCounterparty: 'Contraparte y concepto',
      colAmount: 'Importe',
      colStatus: 'Estado',
      colAction: 'Acción',
      reconciling: 'Conciliando...',
      reconcile: 'Conciliar',
      reprocess: 'Reintentar',
      viewDetailAria: 'Ver detalle {ref}',
      openItemsTitle: 'Partidas abiertas (Subledger)',
      openItemsSubtitlePrefix: 'Efectos vivos consultados vía',
      customerInflow: 'Cobro',
      supplierOutflow: 'Pago',
      duePrefix: 'Vto.',
      emptyTitleReady: 'Movimiento {ref} listo para conciliación',
      emptyTitleNone: 'Selecciona un movimiento bancario',
      emptyDesc:
        "Pulsa 'Conciliar' para contrastar el extracto bancario contra las partidas abiertas de Sage X3 y generar el asiento correspondiente.",
    },
    accruals: {
      periodsTitle: 'Control de periodos contables y devengos de cierre',
      periodsSubtitle:
        'Los ajustes de cierre y periodificación derivan obligatoriamente a cola HITL por segregación de funciones (SoD).',
      targetPeriodLabel: 'Periodo objetivo:',
      periodPrefix: 'Periodo',
      contractsTitle: 'Contratos y provisiones de cierre',
      itemsCount: '{count} partidas de periodificación',
      colContractType: 'Contrato / Tipo',
      colDescAccounts: 'Descripción y cuentas',
      colTerm: 'Vigencia',
      colTotalAmount: 'Importe total',
      colStatus: 'Estado',
      colAction: 'Acción',
      debitLabel: 'Debe',
      creditLabel: 'Haber',
      calculating: 'Calculando...',
      calculateAccrual: 'Calcular devengo',
      recalculateAccrual: 'Recalcular devengo',
      viewDetailAria: 'Ver detalle {ref}',
      emptyTitle: 'Calcula una periodificación o devengo',
      emptyDesc:
        "Selecciona un contrato y pulsa 'Calcular devengo'. Si seleccionas el periodo 2026-10 (Cerrado), el motor bloqueará la operación por política contable.",
    },
    hitl: {
      title: 'Cola de aprobación Human-in-the-Loop (HITL)',
      subtitle:
        'Segregación de funciones (SoD): ningún asiento escalado puede contabilizarse sin decisión explícita del revisor.',
      filterAll: 'Todas',
      filterPending: 'Pendientes',
      filterApproved: 'Aprobadas',
      filterRejected: 'Rechazadas',
      emptyTitle: 'No hay elementos en la cola con este filtro',
      emptyDesc:
        'Cuando ejecutes facturas con discrepancias de 3-Way Match, cambios de IBAN, movimientos bancarios sin identificar o devengos de cierre, aparecerán aquí para aprobación.',
      colIdDoc: 'ID HITL / Documento',
      colWorkflow: 'Flujo',
      colReason: 'Motivo de escalado',
      colAmount: 'Importe',
      colStatus: 'Estado',
      colAction: 'Acción',
      createdPrefix: 'Creado',
      decisionTitle: 'Decisión de gobernanza sobre {ref}',
      reviewerLabel: 'Revisor contable responsable (SoD)',
      commentLabel: 'Nota de aprobación / Motivo de rechazo (obligatorio al rechazar)',
      commentPlaceholder: 'Ej. Precio validado con compras / Discrepancia no autorizada',
      errMissingReviewer: 'Indica el identificador del revisor contable.',
      errMissingRejectReason:
        'Para rechazar un asiento en cola HITL es obligatorio indicar un motivo claro (mínimo 5 caracteres).',
      approveAndPost: 'Aprobar y contabilizar en Sage X3',
      rejectProposal: 'Rechazar propuesta',
      resolvedBy: 'Resuelto por',
      onDate: 'el',
      reasonLabel: 'Motivo / Comentario:',
    },
    audit: {
      connectorsTitle: 'Conectores Sage X3 y Modo Dual',
      companyLabel: 'Sociedad',
      siteLabel: 'Sitio',
      currencyLabel: 'Divisa',
      autoLimitLabel: 'Umbral automático',
      activeProtocol: 'Protocolo activo',
      authLabel: 'Auth',
      mockNoticePrefix: 'Operando en modo',
      mockNoticeMiddle: 'con datos contables de prueba. Para conectar con tu instancia real de Sage X3, sustituye las variables marcadas en',
      mockNoticeIn: 'siguiendo la tabla del',
      mockNoticeFollowing: '.',
      colConnector: 'Conector',
      colEndpoint: 'Endpoint configurado',
      colUsage: 'Uso operativo',
      colStatus: 'Estado',
      statusConfigured: 'Configurado',
      statusPendingMock: 'Pendiente URL real (modo mock)',
      mcpTitle: 'Inspector de Servidor MCP (JSON-RPC 2.0 · /api/mcp)',
      mcpSubtitle:
        'Ejecuta directamente las herramientas MCP tipadas registradas en el Tool Gateway.',
      invoking: 'Invocando...',
      invokeBtn: 'Invocar herramienta MCP',
      mcpToolLabel: 'Herramienta MCP',
      mcpArgsLabel: 'Argumentos JSON',
      mcpResponseLabel: 'Respuesta JSON-RPC 2.0 del Tool Gateway',
      mcpPlaceholder:
        '// Selecciona una herramienta y pulsa "Invocar herramienta MCP" para inspeccionar la respuesta.',
      invalidJsonError: 'JSON inválido en argumentos',
      auditTitle: 'Bitácora inmutable de auditoría',
      auditSubtitle:
        'Registro cronológico de consultas MCP, validaciones, claves de idempotencia y decisiones HITL.',
      eventsCount: '{count} eventos',
      colTimestamp: 'Fecha/Hora',
      colToolAction: 'Herramienta / Acción',
      colActor: 'Actor',
      colIdempotencyDoc: 'Idempotencia / Doc',
      colOutcome: 'Resultado',
      colSummary: 'Resumen',
      outcomeLabels: {
        SUCCESS: 'ÉXITO',
        BLOCKED: 'BLOQUEADO',
        ESCALATED: 'ESCALADO',
        ERROR: 'ERROR',
      },
    },
    inspector: {
      defaultEmptyTitle: 'Selecciona o ejecuta un documento',
      defaultEmptyDesc:
        'Al procesar una factura, movimiento bancario o devengo, verás aquí la trazabilidad contable, las validaciones de Sage X3 y el desglose Debe/Haber.',
      ariaDetailPrefix: 'Detalle contable',
      erpEntryPrefix: 'Asiento ERP',
      contextEvaluated: 'Contexto evaluado',
      journalLabel: 'Diario',
      dateLabel: 'Fecha',
      idempotencyLabel: 'Idempotencia',
      actionTraceability: 'Acción y trazabilidad',
      executiveNote: 'Nota ejecutiva:',
      hitlEscalationTitle: 'Escalado obligatorio a revisión humana (HITL)',
      reviewInHitl: 'Revisar en Cola HITL',
      validationsExecuted: 'Validaciones ejecutadas',
      badgeOk: 'OK',
      badgeBlocked: 'BLOQUEO',
      threeWayTitle: 'Detalle comparativo 3-Way Match (Pedido vs Recepción vs Factura)',
      colItem: 'Artículo',
      colPoQty: 'Cant. PO',
      colReceivedQty: 'Recibida',
      colInvoicedQty: 'Facturada',
      colPoPrice: 'Precio PO',
      colInvPrice: 'Precio Fact.',
      colState: 'Estado',
      withinTolerance: 'En tolerancia',
      deviation: 'Desviación',
      proposalLinesTitle: 'Propuesta de asiento contable ({count} apuntes)',
      balancedVerified: 'Cuadre verificado',
      imbalanceDetected: 'Descuadre detectado',
      colAccount: 'Cuenta',
      colDescription: 'Descripción',
      colDimension: 'Dimensión',
      colTax: 'IVA',
      colDebit: 'Debe',
      colCredit: 'Haber',
      totalEntry: 'Total asiento ({currency})',
    },
  },
  en: {
    common: {
      appName: 'Sage X3 LedgerPilot',
      heroTitle: 'Accounting Automation & HITL Governance',
      resetDemo: 'Reset demo',
      detail: 'Details',
      viewInHitl: 'View in HITL',
      review: 'Review',
      processing: 'Processing...',
      posted: 'Posted',
      reconciled: 'Reconciled',
      closeNotice: 'Dismiss notice',
      openNav: 'Open navigation',
      closeNav: 'Close navigation',
      languageLabel: 'Interface language',
      unknownError: 'Unexpected error',
      goToAp: 'Go to Accounts Payable',
    },
    nav: {
      mainAria: 'Main navigation',
      ap: 'Accounts Payable',
      apShort: 'AP',
      bank: 'Bank Reconciliation',
      bankShort: 'Bank',
      accruals: 'Period Close & Accruals',
      accrualsShort: 'Close',
      hitl: 'HITL Queue',
      hitlShort: 'HITL',
      audit: 'Audit & Connectors',
      auditShort: 'MCP',
    },
    sidebar: {
      erpContext: 'Active ERP context',
      mode: 'Mode',
      connector: 'Connector',
      governancePolicies: 'Governance policies',
      autoApproveThreshold: 'Auto-approve limit',
      priceTolerance3wm: '3WM price tolerance',
      qtyTolerance3wm: '3WM qty tolerance',
      bankFeeTolerance: 'Bank fee tolerance',
      sodActive: 'SoD control active',
      auditRecordsSuffix: 'audit log entries',
    },
    kpis: {
      pendingHitl: 'Pending HITL',
      posted: 'Posted',
      totalVolume: 'Total volume',
    },
    banners: {
      httpErrorLoading: 'HTTP {status} error loading accounting workbench.',
      errorLoadingSage: 'Error loading Sage X3 data.',
      apFailed: 'Failed to process supplier invoice.',
      apProcessed: 'Proposal {ref} processed ({status}).',
      bankFailed: 'Bank reconciliation error.',
      bankEvaluated: 'Bank transaction {id} evaluated ({status}).',
      accrualFailed: 'Error calculating accrual.',
      accrualQueued: 'Accrual calculated and routed to HITL review ({ref}).',
      hitlFailed: 'Error recording HITL decision.',
      hitlApproved: 'Approved and posted to Sage X3 successfully.',
      hitlRejected: 'Proposal rejected with full audit traceability.',
      demoReset: 'Accounting dataset restored to initial baseline.',
    },
    statuses: {
      NEW: 'Pending processing',
      UNMATCHED: 'Unmatched',
      PENDING_CALCULATION: 'Pending calculation',
      SIMULATED: 'Simulated',
      PENDING_APPROVAL: 'Pending HITL',
      APPROVED: 'Approved',
      POSTED: 'Posted',
      RECONCILED: 'Reconciled',
      REJECTED: 'Rejected',
      EXCEPTION_FLAGGED: 'Blocking exception',
      OPEN: 'Open',
      PRE_CLOSE: 'Restricted pre-close',
      CLOSED: 'Closed',
      PARTIAL: 'Partial',
      MATCHED: 'Matched',
      PARTIALLY_RECEIVED: 'Partially received',
      RECEIVED: 'Received',
      VALIDATED: 'Validated',
      PENDING: 'Pending',
    },
    workflows: {
      AP_3WAY_MATCH: 'Accounts Payable · 3-Way Match',
      BANK_RECONCILIATION: 'Bank Reconciliation',
      PERIOD_CLOSE_ACCRUAL: 'Period Close & Accruals',
    },
    accrualCategories: {
      DEVENGO_GASTO: 'Expense accrual',
      PERIODIFICACION_ANTICIPADA: 'Prepaid amortization',
      PROVISION_SUMINISTRO: 'Utility provision',
    },
    ap: {
      title: 'Supplier Invoices & 3-Way Match',
      subtitle:
        'Automated verification against purchase order, goods receipt, supplier IBAN master, and tax tolerances.',
      countLabel: '{count} invoices in inbox',
      colInvoice: 'Invoice',
      colSupplier: 'Supplier',
      colPoDate: 'PO / Date',
      colGrossAmount: 'Gross amount',
      colStatus: 'Status',
      colAction: 'Action',
      ibanAlert: 'IBAN change alert',
      runWorkflow: 'Run workflow',
      reprocessWorkflow: 'Reprocess',
      viewDetailAria: 'View details for {ref}',
      emptyTitlePending: 'Invoice {ref} awaiting execution',
      emptyTitleNone: 'Select an invoice',
      emptyDescPending:
        'Click "Run workflow" on {ref} to query Sage X3 catalogs, compute 3-Way Match, and simulate or escalate the journal entry.',
      emptyDescNone: 'Select an invoice to inspect its accounting traceability.',
    },
    bank: {
      title: 'Bank Statement (572001 · BBVA)',
      subtitle:
        'Subledger open-item matching, bank fee variance detection, and escalation of unidentified transactions.',
      entriesCount: '{count} entries',
      colDateRef: 'Date / Ref.',
      colCounterparty: 'Counterparty & narrative',
      colAmount: 'Amount',
      colStatus: 'Status',
      colAction: 'Action',
      reconciling: 'Reconciling...',
      reconcile: 'Reconcile',
      reprocess: 'Retry',
      viewDetailAria: 'View details for {ref}',
      openItemsTitle: 'Open Items (Subledger)',
      openItemsSubtitlePrefix: 'Live open items queried via',
      customerInflow: 'Receivable',
      supplierOutflow: 'Payable',
      duePrefix: 'Due',
      emptyTitleReady: 'Transaction {ref} ready for reconciliation',
      emptyTitleNone: 'Select a bank transaction',
      emptyDesc:
        'Click "Reconcile" to match the bank statement line against Sage X3 open items and generate the journal proposal.',
    },
    accruals: {
      periodsTitle: 'Fiscal Period Control & Closing Accruals',
      periodsSubtitle:
        'Period-close accruals and deferrals are mandatorily routed to the HITL queue under Segregation of Duties (SoD).',
      targetPeriodLabel: 'Target period:',
      periodPrefix: 'Period',
      contractsTitle: 'Closing Contracts & Provisions',
      itemsCount: '{count} accrual items',
      colContractType: 'Contract / Type',
      colDescAccounts: 'Description & accounts',
      colTerm: 'Service term',
      colTotalAmount: 'Total amount',
      colStatus: 'Status',
      colAction: 'Action',
      debitLabel: 'Debit',
      creditLabel: 'Credit',
      calculating: 'Calculating...',
      calculateAccrual: 'Calculate accrual',
      recalculateAccrual: 'Recalculate accrual',
      viewDetailAria: 'View details for {ref}',
      emptyTitle: 'Calculate a closing deferral or accrual',
      emptyDesc:
        'Select a contract and click "Calculate accrual". Selecting period 2026-10 (Closed) blocks execution per ERP accounting policy.',
    },
    hitl: {
      title: 'Human-in-the-Loop (HITL) Approval Queue',
      subtitle:
        'Segregation of Duties (SoD): no escalated journal entry can be posted without explicit reviewer sign-off.',
      filterAll: 'All',
      filterPending: 'Pending',
      filterApproved: 'Approved',
      filterRejected: 'Rejected',
      emptyTitle: 'No queue items match this filter',
      emptyDesc:
        'Invoices with 3-Way Match discrepancies or IBAN changes, unidentified bank lines, and closing accruals will appear here for review.',
      colIdDoc: 'HITL ID / Document',
      colWorkflow: 'Workflow',
      colReason: 'Escalation reason',
      colAmount: 'Amount',
      colStatus: 'Status',
      colAction: 'Action',
      createdPrefix: 'Created',
      decisionTitle: 'Governance decision for {ref}',
      reviewerLabel: 'Responsible accounting reviewer (SoD)',
      commentLabel: 'Approval note / Rejection reason (mandatory when rejecting)',
      commentPlaceholder: 'e.g. Price verified with procurement / Unauthorized variance',
      errMissingReviewer: 'Enter the accounting reviewer identifier.',
      errMissingRejectReason:
        'Rejecting a HITL item requires a clear justification (minimum 5 characters).',
      approveAndPost: 'Approve & post to Sage X3',
      rejectProposal: 'Reject proposal',
      resolvedBy: 'Resolved by',
      onDate: 'on',
      reasonLabel: 'Reason / Comment:',
    },
    audit: {
      connectorsTitle: 'Sage X3 Connectors & Dual Mode',
      companyLabel: 'Company',
      siteLabel: 'Site',
      currencyLabel: 'Currency',
      autoLimitLabel: 'Auto-approve limit',
      activeProtocol: 'Active protocol',
      authLabel: 'Auth',
      mockNoticePrefix: 'Running in',
      mockNoticeMiddle: 'mode with sample accounting data. To connect your live Sage X3 instance, replace the placeholder variables in',
      mockNoticeIn: 'following the table in',
      mockNoticeFollowing: '.',
      colConnector: 'Connector',
      colEndpoint: 'Configured endpoint',
      colUsage: 'Operational role',
      colStatus: 'Status',
      statusConfigured: 'Configured',
      statusPendingMock: 'Pending live URL (mock mode)',
      mcpTitle: 'MCP Server Inspector (JSON-RPC 2.0 · /api/mcp)',
      mcpSubtitle:
        'Directly invoke typed MCP tools registered on the Sage X3 Tool Gateway.',
      invoking: 'Invoking...',
      invokeBtn: 'Invoke MCP tool',
      mcpToolLabel: 'MCP Tool',
      mcpArgsLabel: 'JSON Arguments',
      mcpResponseLabel: 'Tool Gateway JSON-RPC 2.0 Response',
      mcpPlaceholder:
        '// Select a tool and click "Invoke MCP tool" to inspect the JSON-RPC response.',
      invalidJsonError: 'Invalid JSON in tool arguments',
      auditTitle: 'Immutable Audit Log',
      auditSubtitle:
        'Chronological ledger of MCP calls, validations, idempotency keys, and HITL governance decisions.',
      eventsCount: '{count} events',
      colTimestamp: 'Timestamp',
      colToolAction: 'Tool / Action',
      colActor: 'Actor',
      colIdempotencyDoc: 'Idempotency / Doc',
      colOutcome: 'Outcome',
      colSummary: 'Summary',
      outcomeLabels: {
        SUCCESS: 'SUCCESS',
        BLOCKED: 'BLOCKED',
        ESCALATED: 'ESCALATED',
        ERROR: 'ERROR',
      },
    },
    inspector: {
      defaultEmptyTitle: 'Select or run a document',
      defaultEmptyDesc:
        'When you process an invoice, bank transaction, or closing accrual, full accounting traceability, Sage X3 checks, and Debit/Credit lines appear here.',
      ariaDetailPrefix: 'Accounting detail',
      erpEntryPrefix: 'ERP Entry',
      contextEvaluated: 'Evaluated context',
      journalLabel: 'Journal',
      dateLabel: 'Date',
      idempotencyLabel: 'Idempotency',
      actionTraceability: 'Action & traceability',
      executiveNote: 'Executive note:',
      hitlEscalationTitle: 'Mandatory escalation to human review (HITL)',
      reviewInHitl: 'Review in HITL Queue',
      validationsExecuted: 'Executed validations',
      badgeOk: 'OK',
      badgeBlocked: 'BLOCKED',
      threeWayTitle: '3-Way Match Comparison (PO vs Goods Receipt vs Invoice)',
      colItem: 'Item',
      colPoQty: 'PO Qty',
      colReceivedQty: 'Received',
      colInvoicedQty: 'Invoiced',
      colPoPrice: 'PO Price',
      colInvPrice: 'Inv. Price',
      colState: 'Status',
      withinTolerance: 'Within tolerance',
      deviation: 'Discrepancy',
      proposalLinesTitle: 'Proposed journal entry ({count} lines)',
      balancedVerified: 'Balance verified',
      imbalanceDetected: 'Imbalance detected',
      colAccount: 'Account',
      colDescription: 'Description',
      colDimension: 'Dimension',
      colTax: 'Tax',
      colDebit: 'Debit',
      colCredit: 'Credit',
      totalEntry: 'Entry total ({currency})',
    },
  },
};

export function formatMsg(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in vars ? String(vars[key]) : `{${key}}`
  );
}

export interface EngineStrings {
  balanceLabel: string;
  minTwoLines: string;
  negativeLine: (line: number) => string;
  bothDebitCredit: (line: number) => string;
  balancedDetail: (debit: string, credit: string) => string;
  unbalancedDetail: (debit: string, credit: string, diff: string) => string;
  catalogLabel: string;
  missingAccount: (code: string, line: number) => string;
  inactiveAccount: (code: string, name: string) => string;
  requiresAnalytics: (code: string, line: number) => string;
  invalidDimension: (dim: string, line: number) => string;
  invalidTax: (tax: string, line: number) => string;
  catalogAllValid: (lineCount: number, company: string) => string;
  periodLabel: string;
  periodNotFound: (company: string, date: string) => string;
  periodClosed: (periodCode: string, company: string) => string;
  periodPreClose: (periodCode: string) => string;
  periodOpen: (periodCode: string, company: string) => string;
  twmLabel: string;
  twmMissingPo: (poNumber: string) => string;
  twmMissingPoDetail: (poNumber: string) => string;
  twmMissingPoLine: (invLine: number, poLine: number) => string;
  twmNoReceiptNote: string;
  twmNoReceiptDiscrepancy: (line: number, item: string, qty: number) => string;
  twmQtyExceededNote: (pct: number, tol: number, rec: number, inv: number) => string;
  twmQtyExceededDiscrepancy: (line: number, pct: number, rec: number, inv: number) => string;
  twmQtyToleranceNote: (pct: number, tol: number) => string;
  twmPriceExceededNote: (pct: number, tol: number, poPrice: string, invPrice: string) => string;
  twmPriceExceededDiscrepancy: (line: number, invPrice: string, poPrice: string, pct: number) => string;
  twmPriceToleranceNote: (pct: number, tol: number) => string;
  twmTaxMismatchNote: (invTax: string, poTax: string) => string;
  twmTaxMismatchDiscrepancy: (line: number, invTax: string, poTax: string) => string;
  twmExactLineNote: string;
  twmBlockedDetail: (discrepancies: string) => string;
  twmToleranceDetail: (variance: string, currency: string) => string;
  twmExactDetail: (po: string, receipts: string) => string;
  bankLabel: string;
  bankExactNote: (doc: string, amount: string, currency: string) => string;
  bankExactDetail: (doc: string, party: string, amount: string, currency: string) => string;
  bankFeeNote: (doc: string, diff: string, currency: string, tol: string) => string;
  bankFeeDetail: (doc: string, diff: string, currency: string) => string;
  bankUnmatchedNote: (ref: string, amount: string, currency: string) => string;
  bankUnmatchedDetail: (ref: string, amount: string, currency: string) => string;
  accrualLineDesc: (periodCode: string, desc: string) => string;
  accrualCounterpartDesc: (ref: string, periodCode: string) => string;
  accrualFormula: (total: string, overlap: number, periodCode: string, totalDays: number, prorated: string, currency: string) => string;
  hitlThreshold: (gross: string, limit: string) => string;
  hitlTwm: (discrepancies: string) => string;
  hitlIbanMismatch: (declared: string, master: string) => string;
  hitlIbanRecent: (supplier: string, dateOrUnverified: string) => string;
  unverifiedLabel: string;
  hitlRestrictedAcc: (accounts: string) => string;
  hitlPreClose: string;
  hitlManualAccrual: string;
}

const ENGINE_STRINGS: Record<Locale, EngineStrings> = {
  es: {
    balanceLabel: 'Cuadre contable (Debe == Haber)',
    minTwoLines: 'Un asiento contable requiere al menos 2 apuntes (Debe y Haber).',
    negativeLine: (line) => `Línea ${line} contiene importe negativo no permitido.`,
    bothDebitCredit: (line) => `Línea ${line} tiene Debe y Haber simultáneos.`,
    balancedDetail: (d, c) => `Asiento cuadrado exactamente: Debe ${d} = Haber ${c}.`,
    unbalancedDetail: (d, c, diff) =>
      `Asiento descuadrado: Debe ${d} vs Haber ${c} (desviación ${diff}).`,
    catalogLabel: 'Validación de catálogos maestros ERP',
    missingAccount: (code, line) => `Cuenta contable inexistente en Sage X3: ${code} (línea ${line}).`,
    inactiveAccount: (code, name) => `Cuenta contable inactiva en Sage X3: ${code} - ${name}.`,
    requiresAnalytics: (code, line) =>
      `La cuenta ${code} requiere dimensión analítica obligatoria (línea ${line}).`,
    invalidDimension: (dim, line) =>
      `Dimensión analítica inválida o inactiva: ${dim} (línea ${line}).`,
    invalidTax: (tax, line) => `Código de IVA inválido o inactivo: ${tax} (línea ${line}).`,
    catalogAllValid: (count, company) =>
      `Todas las cuentas (${count} líneas), códigos de IVA y dimensiones analíticas existen y están activos en ${company}.`,
    periodLabel: 'Control de periodo contable',
    periodNotFound: (company, date) =>
      `No existe periodo fiscal configurado en ${company} para la fecha contable ${date}.`,
    periodClosed: (code, company) =>
      `Periodo ${code} (${company}) CERRADO. Contabilización y simulación bloqueadas por política ERP.`,
    periodPreClose: (code) =>
      `Periodo ${code} en ventana de PRECIERRE RESTRINGIDA. Requiere aprobación HITL obligatoria.`,
    periodOpen: (code, company) => `Periodo ${code} (${company}) ABIERTO para registro contable.`,
    twmLabel: 'Conciliación 3-Way Match (Factura / PO / Recepción)',
    twmMissingPo: (po) => `No se encontró el pedido de compra ${po} en Sage X3.`,
    twmMissingPoDetail: (po) => `Pedido ${po} inexistente en el ERP.`,
    twmMissingPoLine: (invLine, poLine) =>
      `Línea factura ${invLine}: referencia a línea PO ${poLine} inexistente.`,
    twmNoReceiptNote: 'Sin recepción registrada en albarán.',
    twmNoReceiptDiscrepancy: (line, item, qty) =>
      `Línea ${line} (${item}): cantidad recibida 0 vs facturada ${qty}.`,
    twmQtyExceededNote: (pct, tol, rec, inv) =>
      `Desviación de cantidad ${pct}% supera tolerancia (${tol}%). Recibido: ${rec}, Facturado: ${inv}.`,
    twmQtyExceededDiscrepancy: (line, pct, rec, inv) =>
      `Línea ${line}: desviación de cantidad ${pct}% (recibido ${rec}, facturado ${inv}).`,
    twmQtyToleranceNote: (pct, tol) => `Cantidad dentro de tolerancia (${pct}% <= ${tol}%).`,
    twmPriceExceededNote: (pct, tol, poPrice, invPrice) =>
      `Desviación de precio ${pct}% supera tolerancia (${tol}%). PO: ${poPrice}, Factura: ${invPrice}.`,
    twmPriceExceededDiscrepancy: (line, invPrice, poPrice, pct) =>
      `Línea ${line}: precio unitario ${invPrice} vs PO ${poPrice} (+${pct}%).`,
    twmPriceToleranceNote: (pct, tol) => `Precio dentro de tolerancia (${pct}% <= ${tol}%).`,
    twmTaxMismatchNote: (invTax, poTax) => `IVA distinto: Factura ${invTax} vs PO ${poTax}.`,
    twmTaxMismatchDiscrepancy: (line, invTax, poTax) =>
      `Línea ${line}: código IVA ${invTax} no coincide con PO (${poTax}).`,
    twmExactLineNote: 'Coincidencia exacta Factura / PO / Recepción.',
    twmBlockedDetail: (discrepancies) => `Discrepancias fuera de tolerancia detectadas: ${discrepancies}`,
    twmToleranceDetail: (variance, currency) =>
      `3-Way Match validado dentro de tolerancias (variación neta ${variance} ${currency}).`,
    twmExactDetail: (po, receipts) =>
      `3-Way Match exacto contra PO ${po} y recepción(es) ${receipts}.`,
    bankLabel: 'Conciliación bancaria y subledger',
    bankExactNote: (doc, amt, cur) =>
      `Emparejamiento exacto por referencia ${doc} e importe ${amt} ${cur}.`,
    bankExactDetail: (doc, party, amt, cur) =>
      `Partida abierta ${doc} (${party}) conciliada exactamente por ${amt} ${cur}.`,
    bankFeeNote: (doc, diff, cur, tol) =>
      `Documento ${doc} localizado con diferencia de ${diff} ${cur} atribuible a comisión/gasto bancario dentro de tolerancia (<= ${tol}).`,
    bankFeeDetail: (doc, diff, cur) =>
      `Emparejado ${doc} con diferencia bancaria de ${diff} ${cur} (cuenta 626000). Requiere validación HITL por ajuste bancario.`,
    bankUnmatchedNote: (ref, amt, cur) =>
      `No existe partida abierta en subledger que coincida con la referencia "${ref}" por ${amt} ${cur}.`,
    bankUnmatchedDetail: (ref, amt, cur) =>
      `Movimiento bancario sin partida abierta asociada (${ref}, ${amt} ${cur}). Escalado obligatorio a HITL.`,
    accrualLineDesc: (period, desc) => `Devengo periodo ${period}: ${desc}`,
    accrualCounterpartDesc: (ref, period) => `Contrapartida devengo ${ref} (${period})`,
    accrualFormula: (total, overlap, period, totalDays, prorated, cur) =>
      `Importe contrato ${total} × (${overlap} días en ${period} / ${totalDays} días totales) = ${prorated} ${cur}`,
    hitlThreshold: (gross, limit) =>
      `El importe (${gross}) supera el umbral de aprobación automática (${limit}).`,
    hitlTwm: (discrepancies) => `Discrepancia fuera de tolerancia en 3-Way Match: ${discrepancies}`,
    hitlIbanMismatch: (declared, master) =>
      `El IBAN de la factura (${declared}) no coincide con el maestro del proveedor (${master}).`,
    hitlIbanRecent: (supplier, dateOrUnverified) =>
      `Cambio reciente o no verificado en datos bancarios del proveedor ${supplier} (${dateOrUnverified}).`,
    unverifiedLabel: 'sin verificar',
    hitlRestrictedAcc: (accounts) => `El asiento afecta a cuentas contables restringidas: ${accounts}.`,
    hitlPreClose: 'El periodo contable se encuentra en ventana de precierre restringida.',
    hitlManualAccrual: 'Ajuste de cierre / devengo contable sujeto a segregación de funciones (SoD).',
  },
  en: {
    balanceLabel: 'Accounting balance (Debit == Credit)',
    minTwoLines: 'A journal entry requires at least 2 lines (Debit and Credit).',
    negativeLine: (line) => `Line ${line} contains a disallowed negative amount.`,
    bothDebitCredit: (line) => `Line ${line} contains both Debit and Credit amounts simultaneously.`,
    balancedDetail: (d, c) => `Entry strictly balanced: Debit ${d} = Credit ${c}.`,
    unbalancedDetail: (d, c, diff) =>
      `Entry out of balance: Debit ${d} vs Credit ${c} (variance ${diff}).`,
    catalogLabel: 'ERP master catalog validation',
    missingAccount: (code, line) => `Account code does not exist in Sage X3: ${code} (line ${line}).`,
    inactiveAccount: (code, name) => `Account code is inactive in Sage X3: ${code} - ${name}.`,
    requiresAnalytics: (code, line) =>
      `Account ${code} requires a mandatory analytical dimension (line ${line}).`,
    invalidDimension: (dim, line) =>
      `Invalid or inactive analytical dimension: ${dim} (line ${line}).`,
    invalidTax: (tax, line) => `Invalid or inactive tax/VAT code: ${tax} (line ${line}).`,
    catalogAllValid: (count, company) =>
      `All accounts (${count} lines), tax codes, and analytical dimensions exist and are active in ${company}.`,
    periodLabel: 'Fiscal period control',
    periodNotFound: (company, date) =>
      `No fiscal period configured in ${company} for accounting date ${date}.`,
    periodClosed: (code, company) =>
      `Period ${code} (${company}) is CLOSED. Posting and simulation blocked by ERP policy.`,
    periodPreClose: (code) =>
      `Period ${code} is in RESTRICTED PRE-CLOSE window. Mandatory HITL approval required.`,
    periodOpen: (code, company) => `Period ${code} (${company}) is OPEN for accounting entries.`,
    twmLabel: '3-Way Match Verification (Invoice / PO / Goods Receipt)',
    twmMissingPo: (po) => `Purchase order ${po} was not found in Sage X3.`,
    twmMissingPoDetail: (po) => `Purchase order ${po} does not exist in the ERP.`,
    twmMissingPoLine: (invLine, poLine) =>
      `Invoice line ${invLine}: references non-existent PO line ${poLine}.`,
    twmNoReceiptNote: 'No validated goods receipt recorded.',
    twmNoReceiptDiscrepancy: (line, item, qty) =>
      `Line ${line} (${item}): received quantity 0 vs invoiced ${qty}.`,
    twmQtyExceededNote: (pct, tol, rec, inv) =>
      `Quantity variance ${pct}% exceeds tolerance (${tol}%). Received: ${rec}, Invoiced: ${inv}.`,
    twmQtyExceededDiscrepancy: (line, pct, rec, inv) =>
      `Line ${line}: quantity variance ${pct}% (received ${rec}, invoiced ${inv}).`,
    twmQtyToleranceNote: (pct, tol) => `Quantity within tolerance (${pct}% <= ${tol}%).`,
    twmPriceExceededNote: (pct, tol, poPrice, invPrice) =>
      `Price variance ${pct}% exceeds tolerance (${tol}%). PO: ${poPrice}, Invoice: ${invPrice}.`,
    twmPriceExceededDiscrepancy: (line, invPrice, poPrice, pct) =>
      `Line ${line}: unit price ${invPrice} vs PO ${poPrice} (+${pct}%).`,
    twmPriceToleranceNote: (pct, tol) => `Price within tolerance (${pct}% <= ${tol}%).`,
    twmTaxMismatchNote: (invTax, poTax) => `Tax mismatch: Invoice ${invTax} vs PO ${poTax}.`,
    twmTaxMismatchDiscrepancy: (line, invTax, poTax) =>
      `Line ${line}: tax code ${invTax} does not match PO (${poTax}).`,
    twmExactLineNote: 'Exact match across Invoice / PO / Receipt.',
    twmBlockedDetail: (discrepancies) => `Out-of-tolerance discrepancies detected: ${discrepancies}`,
    twmToleranceDetail: (variance, currency) =>
      `3-Way Match validated within tolerances (net variance ${variance} ${currency}).`,
    twmExactDetail: (po, receipts) =>
      `Exact 3-Way Match against PO ${po} and receipt(s) ${receipts}.`,
    bankLabel: 'Bank & subledger reconciliation',
    bankExactNote: (doc, amt, cur) =>
      `Exact match on reference ${doc} and amount ${amt} ${cur}.`,
    bankExactDetail: (doc, party, amt, cur) =>
      `Open item ${doc} (${party}) reconciled exactly for ${amt} ${cur}.`,
    bankFeeNote: (doc, diff, cur, tol) =>
      `Matched document ${doc} with a ${diff} ${cur} variance attributable to bank charges within tolerance (<= ${tol}).`,
    bankFeeDetail: (doc, diff, cur) =>
      `Matched ${doc} with ${diff} ${cur} bank fee variance (account 626000). Requires HITL approval for bank fee adjustment.`,
    bankUnmatchedNote: (ref, amt, cur) =>
      `No open subledger item matches reference "${ref}" for ${amt} ${cur}.`,
    bankUnmatchedDetail: (ref, amt, cur) =>
      `Bank transaction has no matching open item (${ref}, ${amt} ${cur}). Mandatory HITL escalation.`,
    accrualLineDesc: (period, desc) => `Period ${period} accrual: ${desc}`,
    accrualCounterpartDesc: (ref, period) => `Accrual offset ${ref} (${period})`,
    accrualFormula: (total, overlap, period, totalDays, prorated, cur) =>
      `Contract total ${total} × (${overlap} days in ${period} / ${totalDays} total days) = ${prorated} ${cur}`,
    hitlThreshold: (gross, limit) =>
      `Amount (${gross}) exceeds the automated approval threshold (${limit}).`,
    hitlTwm: (discrepancies) => `Out-of-tolerance 3-Way Match discrepancy: ${discrepancies}`,
    hitlIbanMismatch: (declared, master) =>
      `Invoice IBAN (${declared}) does not match supplier master record (${master}).`,
    hitlIbanRecent: (supplier, dateOrUnverified) =>
      `Recent or unverified bank detail change on supplier ${supplier} (${dateOrUnverified}).`,
    unverifiedLabel: 'unverified',
    hitlRestrictedAcc: (accounts) =>
      `Journal entry impacts restricted ledger accounts: ${accounts}.`,
    hitlPreClose: 'Accounting period is in a restricted pre-close window.',
    hitlManualAccrual: 'Period-close accrual / deferral subject to Segregation of Duties (SoD).',
  },
};

export function getEngineStrings(locale: Locale = 'es'): EngineStrings {
  return ENGINE_STRINGS[locale];
}
