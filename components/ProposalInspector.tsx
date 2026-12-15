'use client';

import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type { JournalProposal } from '@/lib/types';
import {
  formatCurrency,
  getStatusLabel,
  getStatusToneClass,
  getWorkflowLabel,
} from './formatters';

interface ProposalInspectorProps {
  proposal: JournalProposal | null;
  emptyTitle?: string;
  emptyDescription?: string;
  onNavigateToHitl?: () => void;
}

export default function ProposalInspector({
  proposal,
  emptyTitle = 'Selecciona o ejecuta un documento',
  emptyDescription = 'Al procesar una factura, movimiento bancario o devengo, verás aquí la trazabilidad contable, las validaciones de Sage X3 y el desglose Debe/Haber.',
  onNavigateToHitl,
}: ProposalInspectorProps) {
  if (!proposal) {
    return (
      <section className="bg-white border border-slate-200 rounded-lg p-8 flex flex-col items-start justify-center min-h-[320px]">
        <FileText className="w-6 h-6 text-slate-400 mb-3" aria-hidden="true" />
        <h3 className="font-display text-base font-semibold text-slate-900 mb-1">
          {emptyTitle}
        </h3>
        <p className="text-sm text-slate-600 max-w-prose">{emptyDescription}</p>
      </section>
    );
  }

  const StatusIcon =
    proposal.status === 'POSTED'
      ? CheckCircle2
      : proposal.status === 'PENDING_APPROVAL' || proposal.status === 'SIMULATED'
        ? AlertTriangle
        : XCircle;

  return (
    <section
      aria-label={`Detalle contable ${proposal.sourceDocumentRef}`}
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      {/* Header strip */}
      <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>{getWorkflowLabel(proposal.workflowType)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{proposal.proposalId}</span>
            {proposal.erpDocumentNumber ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums font-medium text-slate-800">
                  Asiento ERP {proposal.erpDocumentNumber}
                </span>
              </>
            ) : null}
          </div>
          <h3 className="font-display text-lg font-semibold text-slate-900 mt-0.5">
            {proposal.sourceDocumentRef}
          </h3>
        </div>

        <div className={`flex items-center gap-2 text-sm font-semibold ${getStatusToneClass(proposal.status)}`}>
          <StatusIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{getStatusLabel(proposal.status)}</span>
        </div>
      </div>

      {/* Reasoning & Audit Breakdown */}
      <div className="px-6 py-5 space-y-5 border-b border-slate-200">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-xs font-semibold text-slate-500 tracking-wide mb-1.5">
              Contexto evaluado
            </h4>
            <p className="text-sm text-slate-800 leading-relaxed">
              {proposal.reasoningSummary.contextEvaluated}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-mono tabular-nums">
              <span>Diario: {proposal.journalCode}</span>
              <span aria-hidden="true">·</span>
              <span>Fecha: {proposal.accountingDate}</span>
              <span aria-hidden="true">·</span>
              <span>Idempotencia: {proposal.idempotencyKey}</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-500 tracking-wide mb-1.5">
              Acción y trazabilidad
            </h4>
            <p className="text-sm text-slate-800 leading-relaxed">
              {proposal.reasoningSummary.actionTaken}
            </p>
            {proposal.reasoningSummary.aiNarrative ? (
              <p className="text-xs text-slate-600 mt-2 pt-2 border-t border-slate-100">
                Nota ejecutiva: {proposal.reasoningSummary.aiNarrative}
              </p>
            ) : null}
          </div>
        </div>

        {/* Escalation notice (no thick left border per design constitution) */}
        {proposal.hitlEvaluation.requiresHitl ? (
          <div className="border border-amber-300 bg-amber-50/70 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-amber-900">
                  Escalado obligatorio a revisión humana (HITL)
                </p>
                <ul className="mt-1 space-y-1 text-xs text-amber-800 list-disc list-inside">
                  {proposal.hitlEvaluation.reasons.map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
            {proposal.status === 'PENDING_APPROVAL' && onNavigateToHitl ? (
              <button
                type="button"
                onClick={onNavigateToHitl}
                className="px-4 py-2 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Revisar en Cola HITL
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Validations */}
        <div>
          <h4 className="text-xs font-semibold text-slate-500 tracking-wide mb-2">
            Validaciones ejecutadas
          </h4>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
            {proposal.validations.map((val) => (
              <div
                key={val.code}
                className="px-3.5 py-2.5 flex items-start justify-between gap-4 text-xs"
              >
                <div className="flex items-start gap-2.5">
                  {val.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div>
                    <span className="font-semibold text-slate-900">{val.label}</span>
                    <p className="text-slate-600 mt-0.5">{val.detail}</p>
                  </div>
                </div>
                <span
                  className={`font-mono font-medium shrink-0 ${val.passed ? 'text-emerald-700' : 'text-red-700'}`}
                >
                  {val.passed ? 'OK' : 'BLOQUEO'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 3-Way Match line table if present */}
        {proposal.threeWayMatch && proposal.threeWayMatch.lineComparisons.length > 0 ? (
          <div>
            <h4 className="text-xs font-semibold text-slate-500 tracking-wide mb-2">
              Detalle comparativo 3-Way Match (Pedido vs Recepción vs Factura)
            </h4>
            <div className="overflow-x-auto border border-slate-200 rounded-md">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2 px-3">Artículo</th>
                    <th className="py-2 px-3 text-right">Cant. PO</th>
                    <th className="py-2 px-3 text-right">Recibida</th>
                    <th className="py-2 px-3 text-right">Facturada</th>
                    <th className="py-2 px-3 text-right">Precio PO</th>
                    <th className="py-2 px-3 text-right">Precio Fact.</th>
                    <th className="py-2 px-3">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {proposal.threeWayMatch.lineComparisons.map((lc) => (
                    <tr key={lc.lineNumber} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3 font-medium text-slate-900">
                        <span className="font-mono">{lc.itemCode}</span>
                        <span className="text-slate-500 ml-2">{lc.description}</span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">{lc.poQty}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">{lc.receivedQty}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">{lc.invoicedQty}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {formatCurrency(lc.poUnitPrice, proposal.currency)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {formatCurrency(lc.invoicedUnitPrice, proposal.currency)}
                      </td>
                      <td
                        className={`py-2 px-3 font-medium ${lc.withinTolerance ? 'text-emerald-700' : 'text-red-700'}`}
                      >
                        {lc.withinTolerance ? 'En tolerancia' : 'Desviación'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>

      {/* Journal Lines Table */}
      <div className="px-6 py-5">
        <div className="flex items-center justify-between gap-4 mb-3">
          <h4 className="text-xs font-semibold text-slate-500 tracking-wide">
            Propuesta de asiento contable ({proposal.lines.length} apuntes)
          </h4>
          <span
            className={`text-xs font-mono font-semibold tabular-nums ${proposal.isBalanced ? 'text-emerald-700' : 'text-red-700'}`}
          >
            {proposal.isBalanced
              ? `Cuadre verificado · ${formatCurrency(proposal.totalDebit, proposal.currency)}`
              : `Descuadre detectado`}
          </span>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2.5 px-3">Cuenta</th>
                <th className="py-2.5 px-3">Descripción</th>
                <th className="py-2.5 px-3">Dimensión</th>
                <th className="py-2.5 px-3">IVA</th>
                <th className="py-2.5 px-3 text-right">Debe</th>
                <th className="py-2.5 px-3 text-right">Haber</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {proposal.lines.map((line) => (
                <tr key={line.lineNumber} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3">
                    <div className="font-mono font-semibold text-slate-900">{line.accountCode}</div>
                    <div className="text-slate-500 truncate max-w-[180px]">{line.accountName}</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700">{line.description}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-600">
                    {line.dimensionCode || '—'}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-600">
                    {line.taxCode || '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                    {line.debit > 0 ? formatCurrency(line.debit, proposal.currency) : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                    {line.credit > 0 ? formatCurrency(line.credit, proposal.currency) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t border-slate-200 font-semibold text-slate-900">
                <td colSpan={4} className="py-2.5 px-3 text-right">
                  Total asiento ({proposal.currency})
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatCurrency(proposal.totalDebit, proposal.currency)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatCurrency(proposal.totalCredit, proposal.currency)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </section>
  );
}
