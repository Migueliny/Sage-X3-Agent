'use client';

import { useState } from 'react';
import { Play, Eye, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import type {
  CatalogBundle,
  JournalProposal,
  PurchaseOrder,
  SupplierInvoice,
} from '@/lib/types';
import { formatCurrency, getStatusLabel, getStatusToneClass } from './formatters';
import ProposalInspector from './ProposalInspector';

interface AccountsPayableViewProps {
  invoices: SupplierInvoice[];
  purchaseOrders: PurchaseOrder[];
  catalogs: CatalogBundle;
  proposals: JournalProposal[];
  busyKey: string | null;
  onRunApWorkflow: (invoiceId: string) => Promise<void>;
  onNavigateToHitl: () => void;
}

export default function AccountsPayableView({
  invoices,
  purchaseOrders,
  catalogs,
  proposals,
  busyKey,
  onRunApWorkflow,
  onNavigateToHitl,
}: AccountsPayableViewProps) {
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>(
    invoices[0]?.invoiceId ?? ''
  );

  const selectedInvoice =
    invoices.find((i) => i.invoiceId === selectedInvoiceId) ?? invoices[0] ?? null;

  const selectedProposal = selectedInvoice?.proposalId
    ? proposals.find((p) => p.proposalId === selectedInvoice.proposalId) ?? null
    : proposals.find((p) => p.sourceDocumentId === selectedInvoice?.invoiceId) ?? null;

  const supplierMap = new Map(catalogs.suppliers.map((s) => [s.code, s]));
  const poMap = new Map(purchaseOrders.map((p) => [p.poNumber, p]));

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Facturas de proveedores y 3-Way Match
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Comprobación automática frente a pedido de compra, albarán de recepción, IBAN del proveedor y tolerancias fiscales.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {invoices.length} facturas en bandeja
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2.5 px-3">Factura</th>
                <th className="py-2.5 px-3">Proveedor</th>
                <th className="py-2.5 px-3">Pedido / Fecha</th>
                <th className="py-2.5 px-3 text-right">Importe bruto</th>
                <th className="py-2.5 px-3">Estado</th>
                <th className="py-2.5 px-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => {
                const supplier = supplierMap.get(inv.supplierCode);
                const po = poMap.get(inv.poNumber);
                const isSelected = selectedInvoice?.invoiceId === inv.invoiceId;
                const isRunning = busyKey === `ap:${inv.invoiceId}`;
                const StatusIcon =
                  inv.status === 'POSTED'
                    ? CheckCircle2
                    : inv.status === 'PENDING_APPROVAL' || inv.status === 'REJECTED'
                      ? AlertTriangle
                      : Clock;

                return (
                  <tr
                    key={inv.invoiceId}
                    className={`transition-colors ${isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50'}`}
                  >
                    <td className="py-3 px-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-slate-900">
                        {supplier?.name ?? inv.supplierCode}
                      </div>
                      <div className="text-slate-500 font-mono">
                        {inv.supplierCode}
                        {supplier?.ibanChangedRecently ? ' · Alerta cambio IBAN' : ''}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">
                      <div>{inv.poNumber} · {inv.accountingDate}</div>
                      {po ? <div className="text-[11px] text-slate-400">{po.status}</div> : null}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {formatCurrency(inv.grossTotal, inv.currency)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${getStatusToneClass(inv.status)}`}
                      >
                        <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {getStatusLabel(inv.status)}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedInvoiceId(inv.invoiceId)}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1"
                          aria-label={`Ver detalle ${inv.invoiceNumber}`}
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          Detalle
                        </button>
                        {inv.status === 'PENDING_APPROVAL' ? (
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
                            disabled={isRunning || inv.status === 'POSTED'}
                            onClick={async () => {
                              setSelectedInvoiceId(inv.invoiceId);
                              await onRunApWorkflow(inv.invoiceId);
                            }}
                            className="px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-600 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1"
                          >
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                            {isRunning
                              ? 'Procesando...'
                              : inv.status === 'POSTED'
                                ? 'Contabilizada'
                                : 'Ejecutar flujo'}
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
        emptyTitle={
          selectedInvoice
            ? `Factura ${selectedInvoice.invoiceNumber} pendiente de ejecución`
            : 'Selecciona una factura'
        }
        emptyDescription={
          selectedInvoice
            ? `Pulsa "Ejecutar flujo" en ${selectedInvoice.invoiceNumber} para consultar catálogos en Sage X3, calcular el 3-Way Match y simular o escalar el asiento.`
            : 'Selecciona una factura para inspeccionar su trazabilidad.'
        }
        onNavigateToHitl={onNavigateToHitl}
      />
    </div>
  );
}
