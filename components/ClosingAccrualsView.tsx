'use client';

import { useState } from 'react';
import { Calculator, Eye, Lock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { AccrualItem, FiscalPeriod, JournalProposal } from '@/lib/types';
import {
  formatCurrency,
  getPeriodLabel,
  getStatusLabel,
  getStatusToneClass,
} from './formatters';
import ProposalInspector from './ProposalInspector';

interface ClosingAccrualsViewProps {
  fiscalPeriods: FiscalPeriod[];
  accruals: AccrualItem[];
  proposals: JournalProposal[];
  busyKey: string | null;
  onRunAccrualWorkflow: (accrualId: string, targetPeriod: string) => Promise<void>;
  onNavigateToHitl: () => void;
}

export default function ClosingAccrualsView({
  fiscalPeriods,
  accruals,
  proposals,
  busyKey,
  onRunAccrualWorkflow,
  onNavigateToHitl,
}: ClosingAccrualsViewProps) {
  const [selectedAccrualId, setSelectedAccrualId] = useState<string>(
    accruals[0]?.accrualId ?? ''
  );
  const [selectedPeriod, setSelectedPeriod] = useState<string>('2026-12');

  const selectedAccrual =
    accruals.find((a) => a.accrualId === selectedAccrualId) ?? accruals[0] ?? null;

  const selectedProposal = selectedAccrual?.proposalId
    ? proposals.find((p) => p.proposalId === selectedAccrual.proposalId) ?? null
    : proposals.find((p) => p.sourceDocumentId === selectedAccrual?.accrualId) ?? null;

  return (
    <div className="space-y-6">
      {/* Fiscal Periods Control Strip */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Control de periodos contables y devengos de cierre
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Los ajustes de cierre y periodificación derivan obligatoriamente a cola HITL por segregación de funciones (SoD).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="period-select" className="text-xs font-medium text-slate-600">
              Periodo objetivo:
            </label>
            <select
              id="period-select"
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
            >
              {fiscalPeriods.map((p) => (
                <option key={p.periodCode} value={p.periodCode}>
                  {p.periodCode} ({getPeriodLabel(p.status)})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {fiscalPeriods.map((p) => {
            const Icon =
              p.status === 'CLOSED'
                ? Lock
                : p.status === 'PRE_CLOSE'
                  ? AlertTriangle
                  : CheckCircle2;
            const isTarget = selectedPeriod === p.periodCode;
            return (
              <div
                key={p.periodCode}
                className={`border rounded-md p-3.5 text-xs ${
                  isTarget ? 'border-blue-600 bg-blue-50/30' : 'border-slate-200 bg-slate-50/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-slate-900">
                    Periodo {p.periodCode}
                  </span>
                  <span className={`inline-flex items-center gap-1 font-medium ${getStatusToneClass(p.status)}`}>
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {getPeriodLabel(p.status)}
                  </span>
                </div>
                <p className="text-slate-600 mt-1.5">{p.note}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Accrual Items Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Contratos y provisiones de cierre
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {accruals.length} partidas de periodificación
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2.5 px-4">Contrato / Tipo</th>
                <th className="py-2.5 px-4">Descripción y cuentas</th>
                <th className="py-2.5 px-4">Vigencia</th>
                <th className="py-2.5 px-4 text-right">Importe total</th>
                <th className="py-2.5 px-4">Estado</th>
                <th className="py-2.5 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {accruals.map((acc) => {
                const isSelected = selectedAccrual?.accrualId === acc.accrualId;
                const isRunning = busyKey === `accrual:${acc.accrualId}`;
                return (
                  <tr
                    key={acc.accrualId}
                    className={`transition-colors ${isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50'}`}
                  >
                    <td className="py-3 px-4 font-mono whitespace-nowrap">
                      <div className="font-semibold text-slate-900">{acc.contractReference}</div>
                      <div className="text-slate-500">{acc.category}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{acc.description}</div>
                      <div className="text-slate-500 font-mono">
                        Debe {acc.expenseAccount} ({acc.dimensionCode}) → Haber {acc.accrualBalanceAccount}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {acc.serviceStartDate} / {acc.serviceEndDate}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {formatCurrency(acc.totalContractAmount, 'EUR')}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`font-medium ${getStatusToneClass(acc.status)}`}>
                        {getStatusLabel(acc.status)}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedAccrualId(acc.accrualId)}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1"
                          aria-label={`Ver detalle ${acc.contractReference}`}
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          Detalle
                        </button>
                        {acc.status === 'PENDING_APPROVAL' ? (
                          <button
                            type="button"
                            onClick={onNavigateToHitl}
                            className="px-2.5 py-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-300 hover:bg-amber-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Ver en HITL
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isRunning || acc.status === 'POSTED'}
                            onClick={async () => {
                              setSelectedAccrualId(acc.accrualId);
                              await onRunAccrualWorkflow(acc.accrualId, selectedPeriod);
                            }}
                            className="px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-600 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1"
                          >
                            <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                            {isRunning
                              ? 'Calculando...'
                              : acc.status === 'POSTED'
                                ? 'Contabilizado'
                                : 'Calcular devengo'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ProposalInspector
        proposal={selectedProposal}
        emptyTitle="Calcula una periodificación o devengo"
        emptyDescription="Selecciona un contrato y pulsa 'Calcular devengo'. Si seleccionas el periodo 2026-10 (Cerrado), el motor bloqueará la operación por política contable."
        onNavigateToHitl={onNavigateToHitl}
      />
    </div>
  );
}
