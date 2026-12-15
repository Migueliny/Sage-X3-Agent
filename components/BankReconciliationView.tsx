'use client';

import { useState } from 'react';
import { Play, Eye, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import type { BankTransaction, JournalProposal, OpenItem } from '@/lib/types';
import { formatCurrency, getStatusLabel, getStatusToneClass } from './formatters';
import ProposalInspector from './ProposalInspector';

interface BankReconciliationViewProps {
  bankTransactions: BankTransaction[];
  openItems: OpenItem[];
  proposals: JournalProposal[];
  busyKey: string | null;
  onRunBankWorkflow: (bankTxId: string) => Promise<void>;
  onNavigateToHitl: () => void;
}

export default function BankReconciliationView({
  bankTransactions,
  openItems,
  proposals,
  busyKey,
  onRunBankWorkflow,
  onNavigateToHitl,
}: BankReconciliationViewProps) {
  const [selectedTxId, setSelectedTxId] = useState<string>(
    bankTransactions[0]?.bankTxId ?? ''
  );

  const selectedTx =
    bankTransactions.find((t) => t.bankTxId === selectedTxId) ?? bankTransactions[0] ?? null;

  const selectedProposal = selectedTx?.proposalId
    ? proposals.find((p) => p.proposalId === selectedTx.proposalId) ?? null
    : proposals.find((p) => p.sourceDocumentId === selectedTx?.bankTxId) ?? null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bank Transactions */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Extracto bancario (572001 · BBVA)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Emparejamiento contra partidas abiertas de subledger, detección de comisiones y escalado de partidas no identificadas.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {bankTransactions.length} apuntes
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">Fecha / Ref.</th>
                  <th className="py-2.5 px-4">Contraparte y concepto</th>
                  <th className="py-2.5 px-4 text-right">Importe</th>
                  <th className="py-2.5 px-4">Estado</th>
                  <th className="py-2.5 px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bankTransactions.map((tx) => {
                  const isSelected = selectedTx?.bankTxId === tx.bankTxId;
                  const isRunning = busyKey === `bank:${tx.bankTxId}`;
                  const StatusIcon =
                    tx.status === 'RECONCILED'
                      ? CheckCircle2
                      : tx.status === 'PENDING_APPROVAL' || tx.status === 'EXCEPTION_FLAGGED'
                        ? AlertTriangle
                        : Clock;

                  return (
                    <tr
                      key={tx.bankTxId}
                      className={`transition-colors ${isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50'}`}
                    >
                      <td className="py-3 px-4 font-mono whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{tx.bankTxId}</div>
                        <div className="text-slate-500">{tx.bookingDate}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{tx.counterpartyName}</div>
                        <div className="text-slate-500 truncate max-w-[260px]">{tx.reference}</div>
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${tx.amount >= 0 ? 'text-emerald-700' : 'text-slate-900'}`}
                      >
                        {formatCurrency(tx.amount, tx.currency)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${getStatusToneClass(tx.status)}`}
                        >
                          <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          {getStatusLabel(tx.status)}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedTxId(tx.bankTxId)}
                            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1"
                            aria-label={`Ver detalle ${tx.bankTxId}`}
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            Detalle
                          </button>
                          {tx.status === 'PENDING_APPROVAL' ? (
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
                              disabled={isRunning || tx.status === 'RECONCILED'}
                              onClick={async () => {
                                setSelectedTxId(tx.bankTxId);
                                await onRunBankWorkflow(tx.bankTxId);
                              }}
                              className="px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-600 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1"
                            >
                              <Play className="w-3.5 h-3.5" aria-hidden="true" />
                              {isRunning
                                ? 'Conciliando...'
                                : tx.status === 'RECONCILED'
                                  ? 'Conciliado'
                                  : 'Conciliar'}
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

        {/* Subledger Open Items */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Partidas abiertas (Subledger)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Efectos vivos consultados vía <span className="font-mono">get_open_items</span>.
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {openItems.map((oi) => (
              <div key={oi.openItemId} className="px-5 py-3 text-xs flex items-center justify-between gap-3">
                <div>
                  <div className="font-mono font-semibold text-slate-900">
                    {oi.documentNumber} · {oi.partyType === 'CUSTOMER' ? 'Cobro' : 'Pago'}
                  </div>
                  <div className="text-slate-600 mt-0.5">{oi.partyName}</div>
                  <div className="text-slate-400 font-mono mt-0.5">Vto. {oi.dueDate}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono font-semibold tabular-nums text-slate-900">
                    {formatCurrency(oi.openAmount, oi.currency)}
                  </div>
                  <div className={`font-medium mt-0.5 ${getStatusToneClass(oi.status)}`}>
                    {getStatusLabel(oi.status)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ProposalInspector
        proposal={selectedProposal}
        emptyTitle={
          selectedTx
            ? `Movimiento ${selectedTx.bankTxId} listo para conciliación`
            : 'Selecciona un movimiento bancario'
        }
        emptyDescription="Pulsa 'Conciliar' para contrastar el extracto bancario contra las partidas abiertas de Sage X3 y generar el asiento correspondiente."
        onNavigateToHitl={onNavigateToHitl}
      />
    </div>
  );
}
