import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  Check,
  RotateCcw,
} from 'lucide-react';
import type {
  BudgetCategoryItem,
  DevilsAdvocateOutput,
  SeverityLevel,
  TimelineItem,
} from '../types/event.ts';
import {
  calculateBudgetSummary,
  computeRiskMetrics,
  detectScheduleConflicts,
  formatINR,
} from '../utils/eventMetrics.ts';

interface RisksSectionProps {
  totalBudget: number;
  guestCount: number;
  budget: BudgetCategoryItem[];
  timeline: TimelineItem[];
  audit: DevilsAdvocateOutput | null;
  isRunning: boolean;
  pipelineError?: string | null;
  onToggleRiskResolved: (riskId: string) => void;
  onReRunAudit: () => void;
  onRunDemoMode?: () => void;
}

export function RisksSection({
  totalBudget,
  guestCount,
  budget,
  timeline,
  audit,
  isRunning,
  pipelineError,
  onToggleRiskResolved,
  onReRunAudit,
  onRunDemoMode,
}: RisksSectionProps) {
  const [severityFilter, setSeverityFilter] = useState<'All' | SeverityLevel>('All');

  const budgetSummary = useMemo(
    () => calculateBudgetSummary(totalBudget, budget, guestCount),
    [totalBudget, budget, guestCount]
  );
  const conflicts = useMemo(() => detectScheduleConflicts(timeline), [timeline]);
  const riskMetrics = useMemo(
    () => computeRiskMetrics(audit?.risks ?? [], budgetSummary, conflicts),
    [audit, budgetSummary, conflicts]
  );

  const filteredRisks = useMemo(() => {
    const list = audit?.risks ?? [];
    if (severityFilter === 'All') return list;
    return list.filter((r) => r.severity === severityFilter);
  }, [audit, severityFilter]);

  const scoreColor =
    riskMetrics.score >= 70
      ? 'text-[#BE123C]'
      : riskMetrics.score >= 45
      ? 'text-[#B45309]'
      : riskMetrics.score >= 22
      ? 'text-[#C83E74]'
      : 'text-[#15803D]';

  const barColor =
    riskMetrics.score >= 70
      ? 'bg-[#BE123C]'
      : riskMetrics.score >= 45
      ? 'bg-[#E5A900]'
      : riskMetrics.score >= 22
      ? 'bg-[#E85D91]'
      : 'bg-[#15803D]';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EFE2CA]">
        <div>
          <h2 className="text-2xl font-extrabold text-[#30252B] tracking-tight">
            Risk Analysis
          </h2>
          <p className="mt-1 text-sm text-[#695660]">
            Independent quality check from Devil&apos;s Advocate covering budget limits, food per guest, permits, timings, equipment, and weather.
          </p>
        </div>

        <button
          type="button"
          disabled={isRunning}
          onClick={onReRunAudit}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#E85D91] hover:bg-[#D54A80] rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer shadow-xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
          Re-Check Risks
        </button>
      </div>

      {pipelineError && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] text-xs">
          <div className="flex items-start gap-2.5 text-[#BE123C]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{pipelineError}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isRunning}
              onClick={onReRunAudit}
              className="px-3 py-1.5 font-bold text-white bg-[#BE123C] hover:bg-[#9F1239] rounded-lg cursor-pointer"
            >
              Retry
            </button>
            {onRunDemoMode && (
              <button
                type="button"
                disabled={isRunning}
                onClick={onRunDemoMode}
                className="px-3 py-1.5 font-bold text-[#30252B] bg-[#FFD84D] hover:bg-[#F5C726] rounded-lg cursor-pointer"
              >
                Run Demo Mode
              </button>
            )}
          </div>
        </div>
      )}

      {/* Risk Score + Devil's Advocate Verdict */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-[#FCE8F0]/75 border border-[#F4A6C1] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-[#C83E74]">
              <span>Overall Risk Score</span>
              <ShieldCheck className="w-4 h-4 text-[#E85D91]" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className={`text-4xl font-extrabold font-mono tabular-nums ${scoreColor}`}>
                {riskMetrics.score}
              </span>
              <span className="text-sm font-mono text-[#695660]">/ 100</span>
              <span className={`ml-auto text-xs font-bold ${scoreColor}`}>
                {riskMetrics.band}
              </span>
            </div>
            <div className="mt-3 w-full h-2.5 rounded-full bg-white overflow-hidden border border-[#F0D5E0]">
              <div
                className={`h-full transition-all duration-300 ${barColor}`}
                style={{ width: `${riskMetrics.score}%` }}
              />
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#F4A6C1]/70 grid grid-cols-3 gap-2 text-center text-xs">
            <div>
              <div className="font-mono tabular-nums text-lg font-extrabold text-[#BE123C]">
                {riskMetrics.activeHigh}
              </div>
              <div className="text-[#695660]">High</div>
            </div>
            <div>
              <div className="font-mono tabular-nums text-lg font-extrabold text-[#B45309]">
                {riskMetrics.activeMedium}
              </div>
              <div className="text-[#695660]">Medium</div>
            </div>
            <div>
              <div className="font-mono tabular-nums text-lg font-extrabold text-[#30252B]">
                {riskMetrics.activeLow}
              </div>
              <div className="text-[#695660]">Low</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-[#EFE2CA] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#30252B]">
              Devil&apos;s Advocate Decision
            </h3>
            {audit && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg border ${
                  audit.approvalStatus === 'Approved'
                    ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#15803D]'
                    : audit.approvalStatus === 'Approved with Warnings'
                    ? 'bg-[#FEF3C7] border-[#FCD34D] text-[#B45309]'
                    : 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                }`}
              >
                {audit.approvalStatus === 'Approved' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5" />
                )}
                {audit.approvalStatus}
              </span>
            )}
          </div>

          <p className="text-sm text-[#5C4A54] leading-relaxed">
            {audit
              ? audit.decisionRationale
              : "Run the AI agents to see Devil's Advocate's independent evaluation of your plan."}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-xl bg-[#FFF8E8] border border-[#EFE2CA] text-xs">
              <div className="text-[#695660]">Live Budget Check</div>
              <div
                className={`mt-1 font-bold font-mono tabular-nums ${
                  budgetSummary.isOverBudget ? 'text-[#BE123C]' : 'text-[#15803D]'
                }`}
              >
                {budgetSummary.isOverBudget
                  ? `Overrun by ${formatINR(budgetSummary.overrunAmount)}`
                  : `Within Budget (${formatINR(budgetSummary.remainingBalance)} left)`}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FFF8E8] border border-[#EFE2CA] text-xs">
              <div className="text-[#695660]">Live Schedule Check</div>
              <div
                className={`mt-1 font-bold ${
                  conflicts.length > 0 ? 'text-[#BE123C]' : 'text-[#15803D]'
                }`}
              >
                {conflicts.length > 0
                  ? `${conflicts.length} overlapping timing(s) found`
                  : 'Zero overlapping activities'}
              </div>
            </div>
          </div>

          {audit && audit.unresolvedIssues.length > 0 && (
            <div className="p-4 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] space-y-1.5">
              <div className="text-xs font-bold text-[#BE123C]">
                Unresolved Items Needing Your Decision ({audit.unresolvedIssues.length})
              </div>
              <ul className="space-y-1 text-xs text-[#30252B] list-disc pl-4">
                {audit.unresolvedIssues.map((issue, idx) => (
                  <li key={idx}>{issue}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-white border border-[#EFE2CA] rounded-xl">
          {(['All', 'High', 'Medium', 'Low'] as const).map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter(sev)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                severityFilter === sev
                  ? 'bg-[#FCE8F0] text-[#30252B]'
                  : 'text-[#695660] hover:text-[#30252B]'
              }`}
            >
              {sev === 'All' ? 'All Risks' : `${sev} Priority`}
            </button>
          ))}
        </div>
        <span className="text-xs font-mono tabular-nums text-[#695660]">
          {filteredRisks.length} risk(s)
        </span>
      </div>

      {/* Risk Cards */}
      {filteredRisks.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white border border-[#EFE2CA] text-center text-sm text-[#695660]">
          No risks match this filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRisks.map((risk) => {
            const isResolved = Boolean(risk.resolved);
            return (
              <div
                key={risk.id}
                className={`p-5 rounded-2xl border transition-colors ${
                  isResolved
                    ? 'bg-[#FFF8E8]/60 border-[#EFE2CA] opacity-75'
                    : 'bg-white border-[#EFE2CA]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`font-bold ${
                          isResolved
                            ? 'text-[#15803D]'
                            : risk.severity === 'High'
                            ? 'text-[#BE123C]'
                            : risk.severity === 'Medium'
                            ? 'text-[#B45309]'
                            : 'text-[#695660]'
                        }`}
                      >
                        {isResolved ? 'Handled' : `${risk.severity} Risk`}
                      </span>
                      <span className="text-[#D4B8C4]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#695660]">{risk.category}</span>
                    </div>
                    <h4
                      className={`mt-1 text-sm font-bold ${
                        isResolved ? 'line-through text-[#8A7580]' : 'text-[#30252B]'
                      }`}
                    >
                      {risk.title}
                    </h4>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleRiskResolved(risk.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isResolved
                        ? 'bg-white border-[#EFE2CA] text-[#695660] hover:text-[#30252B]'
                        : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#15803D] hover:bg-[#D1FAE5]'
                    }`}
                  >
                    {isResolved ? (
                      <>
                        <RotateCcw className="w-3 h-3" />
                        Reopen
                      </>
                    ) : (
                      <>
                        <Check className="w-3 h-3" />
                        Mark Handled
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-3 text-xs text-[#5C4A54] leading-relaxed">
                  {risk.explanation}
                </p>

                <div className="mt-3.5 pt-3 border-t border-[#F3E9D8] text-xs">
                  <strong className="text-[#C83E74]">Suggested Fix: </strong>
                  <span className="text-[#30252B]">{risk.recommendedSolution}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
