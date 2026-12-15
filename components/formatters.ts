import type { PeriodStatus, ProposalStatus, WorkflowType } from '@/lib/types';

export function formatCurrency(amount: number, currency = 'EUR'): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-ES', {
      dateStyle: 'short',
      timeStyle: 'medium',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function getStatusLabel(status: ProposalStatus | string): string {
  switch (status) {
    case 'NEW':
      return 'Pendiente de procesar';
    case 'UNMATCHED':
      return 'Sin conciliar';
    case 'PENDING_CALCULATION':
      return 'Pendiente de cálculo';
    case 'SIMULATED':
      return 'Simulado';
    case 'PENDING_APPROVAL':
      return 'Pendiente HITL';
    case 'APPROVED':
      return 'Aprobado';
    case 'POSTED':
    case 'RECONCILED':
      return 'Contabilizado';
    case 'REJECTED':
      return 'Rechazado';
    case 'EXCEPTION_FLAGGED':
      return 'Excepción bloqueante';
    case 'OPEN':
      return 'Abierto';
    case 'CLOSED':
      return 'Cerrado';
    default:
      return status;
  }
}

export function getStatusToneClass(status: string): string {
  switch (status) {
    case 'POSTED':
    case 'RECONCILED':
    case 'APPROVED':
    case 'OPEN':
    case 'MATCHED':
      return 'text-emerald-700';
    case 'PENDING_APPROVAL':
    case 'SIMULATED':
    case 'PRE_CLOSE':
    case 'WITHIN_TOLERANCE':
    case 'FEE_TOLERANCE_MATCH':
      return 'text-amber-700';
    case 'REJECTED':
    case 'EXCEPTION_FLAGGED':
    case 'CLOSED':
    case 'DISCREPANCY_FLAGGED':
    case 'UNMATCHED_EXCEPTION':
      return 'text-red-700';
    default:
      return 'text-slate-600';
  }
}

export function getPeriodLabel(status: PeriodStatus): string {
  switch (status) {
    case 'OPEN':
      return 'Abierto';
    case 'PRE_CLOSE':
      return 'Precierre restringido';
    case 'CLOSED':
      return 'Cerrado';
  }
}

export function getWorkflowLabel(wf: WorkflowType): string {
  switch (wf) {
    case 'AP_3WAY_MATCH':
      return 'Cuentas a Pagar · 3-Way Match';
    case 'BANK_RECONCILIATION':
      return 'Conciliación Bancaria';
    case 'PERIOD_CLOSE_ACCRUAL':
      return 'Cierre y Devengos';
  }
}
