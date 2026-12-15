'use client';

import { useState } from 'react';
import { CheckCircle2, ShieldAlert, XCircle } from 'lucide-react';
import { formatMsg } from '@/lib/i18n';
import type { HitlQueueItem, JournalProposal } from '@/lib/types';
import { useI18n } from './I18nProvider';
import {
  formatCurrency,
  formatDateTime,
  getStatusLabel,
  getStatusToneClass,
  getWorkflowLabel,
} from './formatters';
import ProposalInspector from './ProposalInspector';

interface HitlQueueViewProps {
  hitlQueue: HitlQueueItem[];
  proposals: JournalProposal[];
  busyKey: string | null;
  onDecideHitl: (params: {
    hitlId: string;
    decision: 'APPROVE' | 'REJECT';
    decidedBy: string;
    comment: string;
  }) => Promise<boolean>;
  onGoToWorkflows: () => void;
}

export default function HitlQueueView({
  hitlQueue,
  proposals,
  busyKey,
  onDecideHitl,
  onGoToWorkflows,
}: HitlQueueViewProps) {
  const { locale, dict } = useI18n();
  const hitl = dict.hitl;
  const common = dict.common;

  const [filter, setFilter] = useState<'ALL' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED'>('ALL');
  const [selectedHitlId, setSelectedHitlId] = useState<string>(hitlQueue[0]?.hitlId ?? '');
  const [reviewerEmail, setReviewerEmail] = useState<string>('controller.finanzas@empresa.es');
  const [comment, setComment] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const filtered =
    filter === 'ALL' ? hitlQueue : hitlQueue.filter((item) => item.status === filter);

  const selectedItem =
    filtered.find((h) => h.hitlId === selectedHitlId) ?? filtered[0] ?? null;

  const selectedProposal = selectedItem
    ? proposals.find((p) => p.proposalId === selectedItem.proposalId) ?? null
    : null;

  const handleDecision = async (decision: 'APPROVE' | 'REJECT') => {
    if (!selectedItem) return;
    setValidationError(null);

    if (reviewerEmail.trim().length < 3) {
      setValidationError(hitl.errMissingReviewer);
      return;
    }
    if (decision === 'REJECT' && comment.trim().length < 5) {
      setValidationError(hitl.errMissingRejectReason);
      return;
    }

    const ok = await onDecideHitl({
      hitlId: selectedItem.hitlId,
      decision,
      decidedBy: reviewerEmail.trim(),
      comment: comment.trim(),
    });
    if (ok) {
      setComment('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {hitl.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{hitl.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(
              [
                ['ALL', hitl.filterAll],
                ['PENDING_APPROVAL', hitl.filterPending],
                ['APPROVED', hitl.filterApproved],
                ['REJECTED', hitl.filterRejected],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 text-left">
            <ShieldAlert className="w-6 h-6 text-slate-400 mb-2" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              {hitl.emptyTitle}
            </h3>
            <p className="text-xs text-slate-600 mt-1 max-w-prose">{hitl.emptyDesc}</p>
            <button
              type="button"
              onClick={onGoToWorkflows}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {common.goToAp}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 px-3">{hitl.colIdDoc}</th>
                  <th className="py-2.5 px-3">{hitl.colWorkflow}</th>
                  <th className="py-2.5 px-3">{hitl.colReason}</th>
                  <th className="py-2.5 px-3 text-right">{hitl.colAmount}</th>
                  <th className="py-2.5 px-3">{hitl.colStatus}</th>
                  <th className="py-2.5 px-3 text-right">{hitl.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => {
                  const isSelected = selectedItem?.hitlId === item.hitlId;
                  return (
                    <tr
                      key={item.hitlId}
                      className={`transition-colors ${isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50'}`}
                    >
                      <td className="py-3 px-3 font-mono whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{item.sourceDocumentRef}</div>
                        <div className="text-slate-500 text-[11px]">{item.hitlId}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        {getWorkflowLabel(item.workflowType, locale)}
                      </td>
                      <td className="py-3 px-3 text-slate-700 max-w-xs">
                        <div className="truncate">{item.reasons[0]}</div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                        {formatCurrency(item.amount, item.currency, locale)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className={`font-semibold ${getStatusToneClass(item.status)}`}>
                          {getStatusLabel(item.status, locale)}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedHitlId(item.hitlId);
                            setValidationError(null);
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {common.review}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Decision Action Box */}
      {selectedItem ? (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <span className="text-xs font-mono text-slate-500">
                {selectedItem.hitlId} · {hitl.createdPrefix}{' '}
                {formatDateTime(selectedItem.createdAt, locale)}
              </span>
              <h3 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                {formatMsg(hitl.decisionTitle, { ref: selectedItem.sourceDocumentRef })}
              </h3>
            </div>
            <span className={`text-sm font-semibold ${getStatusToneClass(selectedItem.status)}`}>
              {getStatusLabel(selectedItem.status, locale)}
            </span>
          </div>

          {selectedItem.status === 'PENDING_APPROVAL' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="hitl-reviewer"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    {hitl.reviewerLabel}
                  </label>
                  <input
                    id="hitl-reviewer"
                    type="text"
                    value={reviewerEmail}
                    onChange={(e) => setReviewerEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="hitl-comment"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    {hitl.commentLabel}
                  </label>
                  <input
                    id="hitl-comment"
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={hitl.commentPlaceholder}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                  />
                </div>
              </div>

              {validationError ? (
                <p className="text-xs font-medium text-red-700" role="alert">
                  {validationError}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={busyKey === `hitl:${selectedItem.hitlId}`}
                  onClick={() => handleDecision('APPROVE')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  {hitl.approveAndPost}
                </button>
                <button
                  type="button"
                  disabled={busyKey === `hitl:${selectedItem.hitlId}`}
                  onClick={() => handleDecision('REJECT')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 disabled:bg-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
                >
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  {hitl.rejectProposal}
                </button>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-700 space-y-1">
              <p>
                {hitl.resolvedBy} <span className="font-semibold">{selectedItem.decidedBy}</span>{' '}
                {hitl.onDate}{' '}
                <span className="font-mono">
                  {selectedItem.decidedAt ? formatDateTime(selectedItem.decidedAt, locale) : '—'}
                </span>
                .
              </p>
              <p>
                {hitl.reasonLabel} <span className="font-medium">{selectedItem.decisionComment}</span>
              </p>
            </div>
          )}
        </div>
      ) : null}

      <ProposalInspector proposal={selectedProposal} />
    </div>
  );
}
