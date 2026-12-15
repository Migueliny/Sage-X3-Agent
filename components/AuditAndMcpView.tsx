'use client';

import { useState } from 'react';
import { Server, Terminal, CheckCircle2, AlertTriangle } from 'lucide-react';
import { formatMsg } from '@/lib/i18n';
import type { AuditLogEntry, SageX3ConfigStatus, WorkbenchState } from '@/lib/types';
import { useI18n } from './I18nProvider';
import { formatDateTime } from './formatters';

interface AuditAndMcpViewProps {
  auditLog: AuditLogEntry[];
  sageX3Status: SageX3ConfigStatus;
  stateSnapshot: WorkbenchState;
  stateSignature?: string;
  onSyncState: (
    nextState: WorkbenchState,
    nextSig?: string,
    nextMode?: 'disk' | 'ephemeral'
  ) => void;
  onRefreshState: () => Promise<void>;
}

const MCP_PRESETS: Record<string, string> = {
  get_catalogs: JSON.stringify({ company: 'SOC01', site: 'MAD01' }, null, 2),
  get_fiscal_periods: JSON.stringify({ company: 'SOC01' }, null, 2),
  get_purchase_orders_and_receipts: JSON.stringify({ company: 'SOC01', poNumber: 'PO-2026-0893' }, null, 2),
  get_open_items: JSON.stringify({ company: 'SOC01', partyType: 'ALL' }, null, 2),
  get_bank_transactions: JSON.stringify({ company: 'SOC01', statementId: 'EXT-2026-12-BBVA' }, null, 2),
  get_audit_log: JSON.stringify({ limit: 15 }, null, 2),
};

export default function AuditAndMcpView({
  auditLog,
  sageX3Status,
  stateSnapshot,
  stateSignature,
  onSyncState,
  onRefreshState,
}: AuditAndMcpViewProps) {
  const { locale, dict } = useI18n();
  const auditCopy = dict.audit;

  const [selectedTool, setSelectedTool] = useState<string>('get_catalogs');
  const [argsJson, setArgsJson] = useState<string>(MCP_PRESETS.get_catalogs);
  const [mcpResponse, setMcpResponse] = useState<string>('');
  const [mcpLoading, setMcpLoading] = useState<boolean>(false);

  const handleInvokeMcp = async () => {
    setMcpLoading(true);
    setMcpResponse('');
    try {
      const parsedArgs = JSON.parse(argsJson || '{}');
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-locale': locale,
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: `ui-mcp-${Date.now()}`,
          method: 'tools/call',
          params: {
            name: selectedTool,
            arguments: parsedArgs,
            locale,
          },
          stateSnapshot,
          stateSignature,
          includeWorkbenchState: true,
        }),
      });
      const data = await res.json();
      const { _workbench, ...cleanJsonRpc } = data as Record<string, unknown> & {
        _workbench?: {
          state?: WorkbenchState;
          stateSignature?: string;
          persistenceMode?: 'disk' | 'ephemeral';
        };
      };
      setMcpResponse(JSON.stringify(cleanJsonRpc, null, 2));
      if (_workbench?.state) {
        onSyncState(
          _workbench.state,
          _workbench.stateSignature,
          _workbench.persistenceMode
        );
      } else {
        await onRefreshState();
      }
    } catch (err) {
      setMcpResponse(
        JSON.stringify(
          { error: err instanceof Error ? err.message : auditCopy.invalidJsonError },
          null,
          2
        )
      );
    } finally {
      setMcpLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sage X3 Dual-Mode & Connectors Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Server className="w-5 h-5 text-slate-700" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {auditCopy.connectorsTitle} ({sageX3Status.dataSourceMode.toUpperCase()})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {auditCopy.companyLabel} {sageX3Status.company} · {auditCopy.siteLabel}{' '}
                {sageX3Status.site} · {auditCopy.currencyLabel} {sageX3Status.currency} ·{' '}
                {auditCopy.autoLimitLabel} {sageX3Status.autoApproveLimit} {sageX3Status.currency}
              </p>
            </div>
          </div>

          <div className="text-xs font-mono text-slate-700">
            {auditCopy.activeProtocol}:{' '}
            <span className="font-semibold">{sageX3Status.primaryProtocol.toUpperCase()}</span> ·{' '}
            {auditCopy.authLabel}:{' '}
            <span className="font-semibold">{sageX3Status.authMode.toUpperCase()}</span>
          </div>
        </div>

        {sageX3Status.dataSourceMode === 'mock' ? (
          <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 text-xs text-slate-700 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              {auditCopy.mockNoticePrefix}{' '}
              <span className="font-mono font-semibold">DATA_SOURCE_MODE=mock</span>{' '}
              {auditCopy.mockNoticeMiddle}{' '}
              <span className="font-mono">.env.local</span> {auditCopy.mockNoticeIn}{' '}
              <span className="font-mono">README.md</span>
              {auditCopy.mockNoticeFollowing}
            </p>
          </div>
        ) : null}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2.5 px-4">{auditCopy.colConnector}</th>
                <th className="py-2.5 px-4">{auditCopy.colEndpoint}</th>
                <th className="py-2.5 px-4">{auditCopy.colUsage}</th>
                <th className="py-2.5 px-4">{auditCopy.colStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sageX3Status.protocols.map((proto) => (
                <tr key={proto.protocol} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                    {proto.label}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600 max-w-xs truncate">
                    {proto.endpointPreview}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{proto.usage}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {proto.configured ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {auditCopy.statusConfigured}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        {auditCopy.statusPendingMock}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive MCP JSON-RPC 2.0 Tool Inspector */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-5 h-5 text-slate-700" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                {auditCopy.mcpTitle}
              </h3>
              <p className="text-xs text-slate-500">{auditCopy.mcpSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            disabled={mcpLoading}
            onClick={handleInvokeMcp}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {mcpLoading ? auditCopy.invoking : auditCopy.invokeBtn}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div>
              <label htmlFor="mcp-tool-select" className="block text-xs font-medium text-slate-700 mb-1">
                {auditCopy.mcpToolLabel}
              </label>
              <select
                id="mcp-tool-select"
                value={selectedTool}
                onChange={(e) => {
                  const tool = e.target.value;
                  setSelectedTool(tool);
                  setArgsJson(MCP_PRESETS[tool] ?? '{}');
                }}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              >
                {Object.keys(MCP_PRESETS).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="mcp-args-json" className="block text-xs font-medium text-slate-700 mb-1">
                {auditCopy.mcpArgsLabel}
              </label>
              <textarea
                id="mcp-args-json"
                rows={7}
                value={argsJson}
                onChange={(e) => setArgsJson(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md text-slate-900"
              />
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-700 mb-1">
              {auditCopy.mcpResponseLabel}
            </div>
            <pre className="h-[212px] overflow-auto p-3 text-xs font-mono bg-slate-900 text-slate-100 rounded-md border border-slate-800">
              {mcpResponse || auditCopy.mcpPlaceholder}
            </pre>
          </div>
        </div>
      </section>

      {/* Immutable Audit Log */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              {auditCopy.auditTitle}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">{auditCopy.auditSubtitle}</p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {formatMsg(auditCopy.eventsCount, { count: auditLog.length })}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2.5 px-4">{auditCopy.colTimestamp}</th>
                <th className="py-2.5 px-4">{auditCopy.colToolAction}</th>
                <th className="py-2.5 px-4">{auditCopy.colActor}</th>
                <th className="py-2.5 px-4">{auditCopy.colIdempotencyDoc}</th>
                <th className="py-2.5 px-4">{auditCopy.colOutcome}</th>
                <th className="py-2.5 px-4">{auditCopy.colSummary}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLog.slice(0, 40).map((entry) => {
                const outcomeTone =
                  entry.outcome === 'SUCCESS'
                    ? 'text-emerald-700'
                    : entry.outcome === 'ESCALATED'
                      ? 'text-amber-700'
                      : 'text-red-700';
                const localizedSummary =
                  entry.auditId === 'AUD-INIT-0001'
                    ? locale === 'en'
                      ? 'Accounting workbench initialized with master catalogs, supplier invoices, bank statement, and period-close accruals.'
                      : 'Entorno contable inicializado con catálogos maestros, facturas de proveedores, extracto bancario y devengos de cierre.'
                    : entry.summary;

                return (
                  <tr key={entry.auditId} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {formatDateTime(entry.timestamp, locale)}
                    </td>
                    <td className="py-2.5 px-4 font-mono whitespace-nowrap">
                      <div className="font-semibold text-slate-900">{entry.toolName}</div>
                      <div className="text-slate-500">{entry.action}</div>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {entry.actor}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {entry.sourceDocumentRef || entry.idempotencyKey || '—'}
                    </td>
                    <td className={`py-2.5 px-4 font-semibold whitespace-nowrap ${outcomeTone}`}>
                      {auditCopy.outcomeLabels[entry.outcome]}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 max-w-md">{localizedSummary}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
