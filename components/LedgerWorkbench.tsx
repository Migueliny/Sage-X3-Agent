'use client';

import { useCallback, useState } from 'react';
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
import { formatCurrency } from './formatters';

type ActiveTab = 'ap' | 'bank' | 'accruals' | 'hitl' | 'audit';

interface WorkbenchPayload {
  state: WorkbenchState;
  catalogs: CatalogBundle;
  fiscalPeriods: FiscalPeriod[];
  sageX3Status: SageX3ConfigStatus;
}

interface LedgerWorkbenchProps {
  initialData: WorkbenchPayload;
}

export default function LedgerWorkbench({ initialData }: LedgerWorkbenchProps) {
  const [data, setData] = useState<WorkbenchPayload>(initialData);
  const [activeTab, setActiveTab] = useState<ActiveTab>('ap');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'info' | 'error'; text: string } | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const loadWorkbench = useCallback(async () => {
    try {
      const res = await fetch('/api/workbench', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`Error HTTP ${res.status} cargando el entorno contable.`);
      }
      const payload = (await res.json()) as WorkbenchPayload;
      setData(payload);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Error cargando datos de Sage X3.',
      });
    }
  }, []);

  const handleRunApWorkflow = async (invoiceId: string) => {
    setBusyKey(`ap:${invoiceId}`);
    setBanner(null);
    try {
      const res = await fetch('/api/workflows/ap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoiceId }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setBanner({ type: 'error', text: json.error || 'No se pudo procesar la factura.' });
      } else {
        setBanner({
          type: 'info',
          text: `Propuesta ${json.proposal.sourceDocumentRef} procesada (${json.proposal.status}).`,
        });
      }
      await loadWorkbench();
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bankTxId }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setBanner({ type: 'error', text: json.error || 'Error en conciliación bancaria.' });
      } else {
        setBanner({
          type: 'info',
          text: `Movimiento ${bankTxId} evaluado (${json.proposal.status}).`,
        });
      }
      await loadWorkbench();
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accrualId, targetPeriod }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setBanner({ type: 'error', text: json.error || 'Error calculando devengo.' });
      } else {
        setBanner({
          type: 'info',
          text: `Devengo calculado y enviado a revisión HITL (${json.proposal.sourceDocumentRef}).`,
        });
      }
      await loadWorkbench();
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setBanner({ type: 'error', text: json.error || 'Error al registrar decisión HITL.' });
        return false;
      }
      setBanner({
        type: 'info',
        text:
          params.decision === 'APPROVE'
            ? `Aprobado y contabilizado en Sage X3 correctamente.`
            : `Propuesta rechazada con trazabilidad de auditoría.`,
      });
      await loadWorkbench();
      return true;
    } finally {
      setBusyKey(null);
    }
  };

  const handleResetDemo = async () => {
    setBusyKey('reset');
    setBanner(null);
    try {
      await fetch('/api/workbench/reset', { method: 'POST' });
      await loadWorkbench();
      setBanner({ type: 'info', text: 'Dataset contable restaurado al estado inicial.' });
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
    { id: 'ap', label: 'Cuentas a Pagar', shortLabel: 'AP', icon: FileSpreadsheet },
    { id: 'bank', label: 'Conciliación Bancaria', shortLabel: 'Bancos', icon: Landmark },
    { id: 'accruals', label: 'Cierre y Devengos', shortLabel: 'Cierre', icon: CalendarClock },
    {
      id: 'hitl',
      label: `Cola HITL (${pendingHitlCount})`,
      shortLabel: `HITL (${pendingHitlCount})`,
      icon: ShieldCheck,
    },
    { id: 'audit', label: 'Auditoría y Conectores', shortLabel: 'MCP', icon: BookOpenCheck },
  ];

  const activeTitle =
    navItems.find((n) => n.id === activeTab)?.label ?? 'Automatización Contable';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-zone Top Bar */}
      <header className="bg-white border-b border-slate-200 px-4 md:px-6 py-3 flex items-center justify-between gap-3 md:gap-8 sticky top-0 z-30">
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-1.5 -ml-1 text-slate-600 hover:text-slate-900 rounded-md cursor-pointer"
            aria-label={mobileMenuOpen ? 'Cerrar navegación' : 'Abrir navegación'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <Link
            href="/"
            className="font-display text-base md:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Sage X3 LedgerPilot
          </Link>
        </div>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 overflow-x-auto"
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

        <div className="flex items-center shrink-0">
          <button
            type="button"
            disabled={busyKey === 'reset'}
            onClick={handleResetDemo}
            className="px-3 md:px-4 py-1.5 md:py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Restaurar demo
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
        </div>
      ) : null}

      <div className="flex-1 flex max-w-[1440px] w-full mx-auto">
        {/* Desktop ERP Context & Governance Policy Rail (232px) */}
        <aside className="hidden lg:flex w-[232px] shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-6 justify-between">
          <div className="space-y-6">
            <div className="space-y-2 text-xs">
              <div className="font-semibold text-slate-900">Contexto ERP activo</div>
              <div className="text-slate-700 font-medium">
                {data.catalogs.companySite.companyName}
              </div>
              <div className="font-mono text-slate-500">
                {data.sageX3Status.company} · {data.sageX3Status.site} · {data.sageX3Status.currency}
              </div>
              <div className="font-mono text-slate-600 pt-1">
                Modo: <span className="font-semibold text-slate-900">{data.sageX3Status.dataSourceMode.toUpperCase()}</span>
              </div>
              <div className="font-mono text-slate-600">
                Conector: <span className="font-semibold text-slate-900">{data.sageX3Status.primaryProtocol.toUpperCase()}</span>
              </div>
            </div>

            <div className="pt-5 border-t border-slate-200 space-y-2.5 text-xs">
              <div className="font-semibold text-slate-900">Políticas de gobernanza</div>
              <div className="flex justify-between gap-2 text-slate-600">
                <span>Umbral auto-aprobación</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(data.sageX3Status.autoApproveLimit, 'EUR')}
                </span>
              </div>
              <div className="flex justify-between gap-2 text-slate-600">
                <span>Tolerancia precio 3WM</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {data.sageX3Status.priceTolerancePct}%
                </span>
              </div>
              <div className="flex justify-between gap-2 text-slate-600">
                <span>Tolerancia cant. 3WM</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {data.sageX3Status.qtyTolerancePct}%
                </span>
              </div>
              <div className="flex justify-between gap-2 text-slate-600">
                <span>Tolerancia com. banco</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(data.sageX3Status.bankFeeTolerance, 'EUR')}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
            <div>Control SoD activo</div>
            <div className="font-mono text-slate-700">
              {data.state.auditLog.length} registros en bitácora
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
                Automatización Contable y Gobernanza HITL
              </h1>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-6 text-left sm:text-right shrink-0">
              <div>
                <div className="text-[11px] sm:text-xs text-slate-500">Pendientes HITL</div>
                <div className="font-mono text-base sm:text-lg font-semibold tabular-nums text-amber-700">
                  {pendingHitlCount}
                </div>
              </div>
              <div>
                <div className="text-[11px] sm:text-xs text-slate-500">Contabilizados</div>
                <div className="font-mono text-base sm:text-lg font-semibold tabular-nums text-emerald-700">
                  {postedCount}
                </div>
              </div>
              <div>
                <div className="text-[11px] sm:text-xs text-slate-500">Importe total</div>
                <div className="font-mono text-base sm:text-lg font-semibold tabular-nums text-slate-900">
                  {formatCurrency(postedVolume, 'EUR')}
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
                aria-label="Cerrar aviso"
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
                    onRefreshState={loadWorkbench}
                  />
                ) : null}
              </motion.div>
            </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
