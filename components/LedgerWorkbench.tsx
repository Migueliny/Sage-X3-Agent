'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpenCheck,
  CalendarClock,
  FileSpreadsheet,
  Landmark,
  Menu,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { formatMsg, type Locale } from '@/lib/i18n';
import type {
  CatalogBundle,
  FiscalPeriod,
  SageX3ConfigStatus,
  WorkbenchState,
} from '@/lib/types';
import AccountsPayableView from './AccountsPayableView';
import BankReconciliationView from './BankReconciliationView';
import ClosingAccrualsView from './ClosingAccrualsView';
import HitlQueueView from './HitlQueueView';
import AuditAndMcpView from './AuditAndMcpView';
import { useI18n } from './I18nProvider';
import { formatCurrency, getStatusLabel } from './formatters';

type ActiveTab = 'ap' | 'bank' | 'accruals' | 'hitl' | 'audit';

const WORKBENCH_STORAGE_KEY = 'ledgerpilot_workbench_state_v1';

interface WorkbenchPayload {
  state: WorkbenchState;
  stateSignature?: string;
  persistenceMode?: 'disk' | 'ephemeral';
  catalogs: CatalogBundle;
  fiscalPeriods: FiscalPeriod[];
  sageX3Status: SageX3ConfigStatus;
}

interface LedgerWorkbenchProps {
  initialData: WorkbenchPayload;
}

function readStoredEphemeralState(): { state: WorkbenchState; stateSignature?: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(WORKBENCH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { state?: WorkbenchState; stateSignature?: string };
    if (
      parsed?.state &&
      Array.isArray(parsed.state.invoices) &&
      Array.isArray(parsed.state.proposals) &&
      Array.isArray(parsed.state.hitlQueue) &&
      Array.isArray(parsed.state.auditLog)
    ) {
      return { state: parsed.state, stateSignature: parsed.stateSignature };
    }
  } catch {
    return null;
  }
  return null;
}

export default function LedgerWorkbench({ initialData }: LedgerWorkbenchProps) {
  const { locale, dict, setLocale } = useI18n();
  const [data, setData] = useState<WorkbenchPayload>(initialData);
  const [activeTab, setActiveTab] = useState<ActiveTab>('ap');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'info' | 'error'; text: string } | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const applyMutationState = useCallback(
    (nextState: WorkbenchState, nextSig?: string, nextMode?: 'disk' | 'ephemeral') => {
      setData((prev) => {
        const mode = nextMode ?? prev.persistenceMode ?? 'disk';
        if (mode === 'ephemeral' && typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(
              WORKBENCH_STORAGE_KEY,
              JSON.stringify({ state: nextState, stateSignature: nextSig })
            );
          } catch {
            // ignore storage quota errors
          }
        }
        return {
          ...prev,
          state: nextState,
          stateSignature: nextSig ?? prev.stateSignature,
          persistenceMode: mode,
        };
      });
    },
    []
  );

  const loadWorkbench = useCallback(
    async (targetLocale: Locale = locale) => {
      try {
        const res = await fetch(`/api/workbench?locale=${targetLocale}`, { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(formatMsg(dict.banners.httpErrorLoading, { status: res.status }));
        }
        const payload = (await res.json()) as WorkbenchPayload;
        setData((prev) => {
          if (payload.persistenceMode === 'ephemeral') {
            const stored = readStoredEphemeralState();
            const hasClientProgress =
              prev.state.auditLog.length > payload.state.auditLog.length ||
              prev.state.proposals.length > payload.state.proposals.length;
            if (hasClientProgress) {
              return { ...payload, state: prev.state, stateSignature: prev.stateSignature };
            }
            if (stored && stored.state.auditLog.length >= payload.state.auditLog.length) {
              return { ...payload, state: stored.state, stateSignature: stored.stateSignature };
            }
          }
          return payload;
        });
      } catch (err) {
        setBanner({
          type: 'error',
          text: err instanceof Error ? err.message : dict.banners.errorLoadingSage,
        });
      }
    },
    [locale, dict.banners.httpErrorLoading, dict.banners.errorLoadingSage]
  );

  // Sync SSR catalogs/periods if initial browser locale differs from default 'es',
  // and restore ephemeral session state in serverless deployments (e.g., Vercel)
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/workbench?locale=${locale}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: WorkbenchPayload | null) => {
        if (!cancelled && payload) {
          setData((prev) => {
            if (payload.persistenceMode === 'ephemeral') {
              const hasClientProgress =
                prev.state.auditLog.length > payload.state.auditLog.length ||
                prev.state.proposals.length > payload.state.proposals.length;
              if (hasClientProgress) {
                return { ...payload, state: prev.state, stateSignature: prev.stateSignature };
              }
              const stored = readStoredEphemeralState();
              if (stored && stored.state.auditLog.length >= payload.state.auditLog.length) {
                return { ...payload, state: stored.state, stateSignature: stored.stateSignature };
              }
            }
            return payload;
          });
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const handleSelectLocale = (nextLocale: Locale) => {
    if (nextLocale === locale) return;
    setLocale(nextLocale);
    setBanner(null);
  };

  const handleRunApWorkflow = async (invoiceId: string) => {
    setBusyKey(`ap:${invoiceId}`);
    setBanner(null);
    try {
      const res = await fetch('/api/workflows/ap', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-locale': locale,
        },
        body: JSON.stringify({
          invoiceId,
          locale,
          stateSnapshot: data.state,
          stateSignature: data.stateSignature,
        }),
      });
      const json = await res.json();
      if (json.state) {
        applyMutationState(json.state, json.stateSignature, json.persistenceMode);
      } else {
        await loadWorkbench(locale);
      }
      if (!res.ok || !json.ok) {
        setBanner({ type: 'error', text: json.error || dict.banners.apFailed });
      } else {
        setBanner({
          type: 'info',
          text: formatMsg(dict.banners.apProcessed, {
            ref: json.proposal.sourceDocumentRef,
            status: getStatusLabel(json.proposal.status, locale),
          }),
        });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : dict.banners.apFailed,
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleRunBankWorkflow = async (bankTxId: string) => {
    setBusyKey(`bank:${bankTxId}`);
    setBanner(null);
    try {
      const res = await fetch('/api/workflows/reconciliation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-locale': locale,
        },
        body: JSON.stringify({
          bankTxId,
          locale,
          stateSnapshot: data.state,
          stateSignature: data.stateSignature,
        }),
      });
      const json = await res.json();
      if (json.state) {
        applyMutationState(json.state, json.stateSignature, json.persistenceMode);
      } else {
        await loadWorkbench(locale);
      }
      if (!res.ok || !json.ok) {
        setBanner({ type: 'error', text: json.error || dict.banners.bankFailed });
      } else {
        setBanner({
          type: 'info',
          text: formatMsg(dict.banners.bankEvaluated, {
            id: bankTxId,
            status: getStatusLabel(json.proposal.status, locale),
          }),
        });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : dict.banners.bankFailed,
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleRunAccrualWorkflow = async (accrualId: string, targetPeriod: string) => {
    setBusyKey(`accrual:${accrualId}`);
    setBanner(null);
    try {
      const res = await fetch('/api/workflows/accruals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-locale': locale,
        },
        body: JSON.stringify({
          accrualId,
          targetPeriod,
          locale,
          stateSnapshot: data.state,
          stateSignature: data.stateSignature,
        }),
      });
      const json = await res.json();
      if (json.state) {
        applyMutationState(json.state, json.stateSignature, json.persistenceMode);
      } else {
        await loadWorkbench(locale);
      }
      if (!res.ok || !json.ok) {
        setBanner({ type: 'error', text: json.error || dict.banners.accrualFailed });
      } else {
        setBanner({
          type: 'info',
          text: formatMsg(dict.banners.accrualQueued, {
            ref: json.proposal.sourceDocumentRef,
          }),
        });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : dict.banners.accrualFailed,
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleDecideHitl = async (params: {
    hitlId: string;
    decision: 'APPROVE' | 'REJECT';
    decidedBy: string;
    comment: string;
  }): Promise<boolean> => {
    setBusyKey(`hitl:${params.hitlId}`);
    setBanner(null);
    try {
      const res = await fetch(`/api/hitl/${encodeURIComponent(params.hitlId)}/decision`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-locale': locale,
        },
        body: JSON.stringify({
          ...params,
          locale,
          stateSnapshot: data.state,
          stateSignature: data.stateSignature,
        }),
      });
      const json = await res.json();
      if (json.state) {
        applyMutationState(json.state, json.stateSignature, json.persistenceMode);
      } else {
        await loadWorkbench(locale);
      }
      if (!res.ok || !json.ok) {
        setBanner({ type: 'error', text: json.error || dict.banners.hitlFailed });
        return false;
      }
      setBanner({
        type: 'info',
        text:
          params.decision === 'APPROVE'
            ? dict.banners.hitlApproved
            : dict.banners.hitlRejected,
      });
      return true;
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : dict.banners.hitlFailed,
      });
      return false;
    } finally {
      setBusyKey(null);
    }
  };

  const handleResetDemo = async () => {
    setBusyKey('reset');
    setBanner(null);
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(WORKBENCH_STORAGE_KEY);
      }
      const res = await fetch('/api/workbench/reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-locale': locale,
        },
        body: JSON.stringify({ locale }),
      });
      const json = await res.json();
      if (json.state) {
        applyMutationState(json.state, json.stateSignature, json.persistenceMode);
      } else {
        await loadWorkbench(locale);
      }
      setBanner({ type: 'info', text: dict.banners.demoReset });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : dict.banners.errorLoadingSage,
      });
    } finally {
      setBusyKey(null);
    }
  };

  const pendingHitlCount =
    data?.state.hitlQueue.filter((h) => h.status === 'PENDING_APPROVAL').length ?? 0;

  const postedCount =
    data?.state.proposals.filter((p) => p.status === 'POSTED').length ?? 0;

  const postedVolume =
    data?.state.proposals
      .filter((p) => p.status === 'POSTED')
      .reduce((acc, p) => acc + p.totalDebit, 0) ?? 0;

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    shortLabel: string;
    icon: typeof FileSpreadsheet;
  }> = [
    { id: 'ap', label: dict.nav.ap, shortLabel: dict.nav.apShort, icon: FileSpreadsheet },
    { id: 'bank', label: dict.nav.bank, shortLabel: dict.nav.bankShort, icon: Landmark },
    { id: 'accruals', label: dict.nav.accruals, shortLabel: dict.nav.accrualsShort, icon: CalendarClock },
    {
      id: 'hitl',
      label: `${dict.nav.hitl} (${pendingHitlCount})`,
      shortLabel: `${dict.nav.hitlShort} (${pendingHitlCount})`,
      icon: ShieldCheck,
    },
    { id: 'audit', label: dict.nav.audit, shortLabel: dict.nav.auditShort, icon: BookOpenCheck },
  ];

  const activeTitle =
    navItems.find((n) => n.id === activeTab)?.label ?? dict.common.heroTitle;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-zone Top Bar */}
      <header className="bg-white border-b border-slate-200 px-3 sm:px-4 md:px-6 py-3 flex items-center justify-between gap-2 md:gap-6 sticky top-0 z-30">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-1.5 -ml-1 text-slate-600 hover:text-slate-900 rounded-md cursor-pointer"
            aria-label={mobileMenuOpen ? dict.common.closeNav : dict.common.openNav}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <Link
            href="/"
            className="font-display text-sm sm:text-base md:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            {dict.common.appName}
          </Link>
        </div>

        <nav
          aria-label={dict.nav.mainAria}
          className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-medium text-slate-600 overflow-x-auto"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                activeTab === item.id
                  ? 'text-slate-950 font-semibold border-b-2 border-blue-700'
                  : 'hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {/* ES | EN Language Switcher */}
          <div
            role="group"
            aria-label={dict.common.languageLabel}
            className="inline-flex items-center bg-slate-100 border border-slate-200 rounded-md p-0.5 shrink-0"
          >
            {(['es', 'en'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                aria-pressed={locale === lang}
                onClick={() => handleSelectLocale(lang)}
                className={`px-2 py-1 text-[11px] font-mono font-semibold uppercase rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  locale === lang
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {lang.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={busyKey === 'reset'}
            onClick={handleResetDemo}
            className="px-2.5 sm:px-3 md:px-3.5 py-1.5 md:py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{dict.common.resetDemo}</span>
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen ? (
        <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-md text-left cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-blue-50 text-blue-800 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            disabled={busyKey === 'reset'}
            onClick={() => {
              setMobileMenuOpen(false);
              void handleResetDemo();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-md text-left text-slate-700 hover:bg-slate-50 cursor-pointer border-t border-slate-100 mt-1 pt-2"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{dict.common.resetDemo}</span>
          </button>
        </div>
      ) : null}

      <div className="flex-1 flex max-w-[1440px] w-full mx-auto">
        {/* Desktop ERP Context & Governance Policy Rail (232px) */}
        <aside className="hidden lg:flex w-[232px] shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-6 justify-between">
          <div className="space-y-6">
            <div className="space-y-2 text-xs">
              <div className="font-semibold text-slate-900">{dict.sidebar.erpContext}</div>
              <div className="text-slate-700 font-medium">
                {data.catalogs.companySite.companyName}
              </div>
              <div className="font-mono text-slate-500">
                {data.sageX3Status.company} · {data.sageX3Status.site} · {data.sageX3Status.currency}
              </div>
              <div className="font-mono text-slate-600 pt-1">
                {dict.sidebar.mode}:{' '}
                <span className="font-semibold text-slate-900">
                  {data.sageX3Status.dataSourceMode.toUpperCase()}
                </span>
              </div>
              <div className="font-mono text-slate-600">
                {dict.sidebar.connector}:{' '}
                <span className="font-semibold text-slate-900">
                  {data.sageX3Status.primaryProtocol.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="pt-5 border-t border-slate-200 space-y-2.5 text-xs">
              <div className="font-semibold text-slate-900">
                {dict.sidebar.governancePolicies}
              </div>
              <div className="flex justify-between gap-2 text-slate-600">
                <span>{dict.sidebar.autoApproveThreshold}</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(data.sageX3Status.autoApproveLimit, 'EUR', locale)}
                </span>
              </div>
              <div className="flex justify-between gap-2 text-slate-600">
                <span>{dict.sidebar.priceTolerance3wm}</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {data.sageX3Status.priceTolerancePct}%
                </span>
              </div>
              <div className="flex justify-between gap-2 text-slate-600">
                <span>{dict.sidebar.qtyTolerance3wm}</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {data.sageX3Status.qtyTolerancePct}%
                </span>
              </div>
              <div className="flex justify-between gap-2 text-slate-600">
                <span>{dict.sidebar.bankFeeTolerance}</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(data.sageX3Status.bankFeeTolerance, 'EUR', locale)}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
            <div>{dict.sidebar.sodActive}</div>
            <div className="font-mono text-slate-700">
              {data.state.auditLog.length} {dict.sidebar.auditRecordsSuffix}
            </div>
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 space-y-6">
          {/* Operational Hero / Summary Strip */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <span>Sage X3</span>
                <span aria-hidden="true">/</span>
                <span>{data?.sageX3Status.company ?? 'SOC01'}</span>
                <span aria-hidden="true">/</span>
                <span className="text-slate-800 font-medium">{activeTitle}</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-950 tracking-tight mt-1 text-balance">
                {dict.common.heroTitle}
              </h1>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-6 text-left sm:text-right shrink-0">
              <div>
                <div className="text-[11px] sm:text-xs text-slate-500">{dict.kpis.pendingHitl}</div>
                <div className="font-mono text-base sm:text-lg font-semibold tabular-nums text-amber-700">
                  {pendingHitlCount}
                </div>
              </div>
              <div>
                <div className="text-[11px] sm:text-xs text-slate-500">{dict.kpis.posted}</div>
                <div className="font-mono text-base sm:text-lg font-semibold tabular-nums text-emerald-700">
                  {postedCount}
                </div>
              </div>
              <div>
                <div className="text-[11px] sm:text-xs text-slate-500">{dict.kpis.totalVolume}</div>
                <div className="font-mono text-base sm:text-lg font-semibold tabular-nums text-slate-900">
                  {formatCurrency(postedVolume, 'EUR', locale)}
                </div>
              </div>
            </div>
          </div>

          {banner ? (
            <div
              role={banner.type === 'error' ? 'alert' : 'status'}
              className={`px-4 py-3 rounded-md border text-xs font-medium flex items-center justify-between gap-4 ${
                banner.type === 'error'
                  ? 'bg-red-50 border-red-300 text-red-900'
                  : 'bg-blue-50 border-blue-300 text-blue-900'
              }`}
            >
              <span>{banner.text}</span>
              <button
                type="button"
                onClick={() => setBanner(null)}
                className="text-current hover:opacity-75 cursor-pointer"
                aria-label={dict.common.closeNotice}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : null}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'ap' ? (
                <AccountsPayableView
                  invoices={data.state.invoices}
                  purchaseOrders={data.state.purchaseOrders}
                  catalogs={data.catalogs}
                  proposals={data.state.proposals}
                  busyKey={busyKey}
                  onRunApWorkflow={handleRunApWorkflow}
                  onNavigateToHitl={() => setActiveTab('hitl')}
                />
              ) : null}

              {activeTab === 'bank' ? (
                <BankReconciliationView
                  bankTransactions={data.state.bankTransactions}
                  openItems={data.state.openItems}
                  proposals={data.state.proposals}
                  busyKey={busyKey}
                  onRunBankWorkflow={handleRunBankWorkflow}
                  onNavigateToHitl={() => setActiveTab('hitl')}
                />
              ) : null}

              {activeTab === 'accruals' ? (
                <ClosingAccrualsView
                  fiscalPeriods={data.fiscalPeriods}
                  accruals={data.state.accruals}
                  proposals={data.state.proposals}
                  busyKey={busyKey}
                  onRunAccrualWorkflow={handleRunAccrualWorkflow}
                  onNavigateToHitl={() => setActiveTab('hitl')}
                />
              ) : null}

              {activeTab === 'hitl' ? (
                <HitlQueueView
                  hitlQueue={data.state.hitlQueue}
                  proposals={data.state.proposals}
                  busyKey={busyKey}
                  onDecideHitl={handleDecideHitl}
                  onGoToWorkflows={() => setActiveTab('ap')}
                />
              ) : null}

              {activeTab === 'audit' ? (
                <AuditAndMcpView
                  auditLog={data.state.auditLog}
                  sageX3Status={data.sageX3Status}
                  stateSnapshot={data.state}
                  stateSignature={data.stateSignature}
                  onSyncState={applyMutationState}
                  onRefreshState={() => loadWorkbench(locale)}
                />
              ) : null}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
