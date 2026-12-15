import { UI_DICTIONARIES, type Locale } from '@/lib/i18n';
import type { PeriodStatus, ProposalStatus, WorkflowType } from '@/lib/types';

export function formatCurrency(
  amount: number,
  currency = 'EUR',
  locale: Locale = 'es'
): string {
  const intlLocale = locale === 'en' ? 'en-US' : 'es-ES';
  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateTime(iso: string, locale: Locale = 'es'): string {
  const intlLocale = locale === 'en' ? 'en-US' : 'es-ES';
  try {
    return new Intl.DateTimeFormat(intlLocale, {
      dateStyle: 'short',
      timeStyle: 'medium',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function getStatusLabel(
  status: ProposalStatus | string,
  locale: Locale = 'es'
): string {
  const statuses = UI_DICTIONARIES[locale].statuses as Record<string, string>;
  return statuses[status] ?? status;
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

export function getPeriodLabel(status: PeriodStatus, locale: Locale = 'es'): string {
  return UI_DICTIONARIES[locale].statuses[status];
}

export function getWorkflowLabel(wf: WorkflowType, locale: Locale = 'es'): string {
  return UI_DICTIONARIES[locale].workflows[wf];
}
