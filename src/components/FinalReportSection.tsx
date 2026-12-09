import React, { useMemo } from 'react';
import { Download, CheckCircle2, AlertTriangle, FileText } from 'lucide-react';
import type {
  AgentExchangeRecord,
  DevilsAdvocateOutput,
  EventInput,
  MastermindOutput,
  WorkhorseOutput,
} from '../types/event.ts';
import {
  calculateBudgetSummary,
  computeRiskMetrics,
  detectScheduleConflicts,
  formatDisplayTime,
  formatINR,
} from '../utils/eventMetrics.ts';
import { exportEventReportPDF } from '../utils/pdfExport.ts';

interface FinalReportSectionProps {
  eventInput: EventInput;
  strategy: MastermindOutput | null;
  execution: WorkhorseOutput | null;
  audit: DevilsAdvocateOutput | null;
  exchangeLog: AgentExchangeRecord[];
  runtimeMode: 'live' | 'demo';
}

export function FinalReportSection({
  eventInput,
  strategy,
  execution,
  audit,
  exchangeLog,
  runtimeMode,
}: FinalReportSectionProps) {
  const budgetSummary = useMemo(
    () =>
      execution
        ? calculateBudgetSummary(
            eventInput.totalBudget,
            execution.budget,
            eventInput.guestCount
          )
        : null,
    [eventInput.totalBudget, eventInput.guestCount, execution]
  );
  const conflicts = useMemo(
    () => (execution ? detectScheduleConflicts(execution.timeline) : []),
    [execution]
  );
  const riskMetrics = useMemo(
    () =>
      audit && budgetSummary
        ? computeRiskMetrics(audit.risks, budgetSummary, conflicts)
        : null,
    [audit, budgetSummary, conflicts]
  );

  const handleExportPDF = () => {
    exportEventReportPDF({
      eventInput,
      strategy,
      execution,
      audit,
      exchangeLog,
      runtimeMode,
    });
  };

  if (!strategy || !execution || !audit || !budgetSummary) {
    return (
      <div className="p-10 rounded-2xl bg-white border border-[#EFE2CA] text-center space-y-2">
        <FileText className="w-8 h-8 text-[#E85D91] mx-auto" />
        <h2 className="text-lg font-bold text-[#30252B]">Final Report Coming Right Up</h2>
        <p className="text-sm text-[#695660]">
          Wait for all three AI agents to finish their review to view and download your complete PDF report.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EFE2CA]">
        <div>
          <h2 className="text-2xl font-extrabold text-[#30252B] tracking-tight">
            Final Event Report
          </h2>
          <p className="mt-1 text-sm text-[#695660]">
            Your complete, ready-to-share event plan verified by Mastermind, Workhorse, and Devil&apos;s Advocate.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportPDF}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-[#30252B] bg-[#FFD84D] hover:bg-[#F5C726] rounded-xl transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Download Event Plan PDF
        </button>
      </div>

      {/* Report Document Sheet */}
      <div className="rounded-2xl bg-white border border-[#F0D5E0] divide-y divide-[#F3E9D8] overflow-hidden shadow-xs">
        {/* 1. Event Overview */}
        <section className="p-6 bg-gradient-to-r from-[#FCE8F0]/60 via-[#FFF8E8]/60 to-[#FFF4CC]/60 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[#C83E74]">01. Event Overview</p>
              <h3 className="mt-1 text-xl font-extrabold text-[#30252B]">
                {eventInput.eventName}
              </h3>
              <p className="mt-1 text-xs text-[#5C4A54]">
                {eventInput.eventType} · {eventInput.eventDate} · {eventInput.eventLocation} · {eventInput.eventDuration}
              </p>
            </div>
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border ${
                audit.approvalStatus === 'Approved'
                  ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#15803D]'
                  : 'bg-[#FEF3C7] border-[#FCD34D] text-[#B45309]'
              }`}
            >
              {audit.approvalStatus === 'Approved' ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <AlertTriangle className="w-4 h-4" />
              )}
              {audit.approvalStatus}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 text-xs">
            <div className="p-3.5 rounded-xl bg-white border border-[#EFE2CA]">
              <div className="text-[#695660]">Total Budget</div>
              <div className="mt-1 text-base font-extrabold font-mono tabular-nums text-[#30252B]">
                {formatINR(eventInput.totalBudget)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-[#EFE2CA]">
              <div className="text-[#695660]">Estimated Cost</div>
              <div
                className={`mt-1 text-base font-extrabold font-mono tabular-nums ${
                  budgetSummary.isOverBudget ? 'text-[#BE123C]' : 'text-[#C83E74]'
                }`}
              >
                {formatINR(budgetSummary.estimatedExpenses)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-[#EFE2CA]">
              <div className="text-[#695660]">Guests / Per Guest</div>
              <div className="mt-1 text-base font-extrabold font-mono tabular-nums text-[#30252B]">
                {eventInput.guestCount} · {formatINR(budgetSummary.costPerGuest)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-[#EFE2CA]">
              <div className="text-[#695660]">Risk Score</div>
              <div className="mt-1 text-base font-extrabold font-mono tabular-nums text-[#30252B]">
                {riskMetrics?.score ?? 0}/100 ({riskMetrics?.band})
              </div>
            </div>
          </div>
        </section>

        {/* 2. Strategic Plan */}
        <section className="p-6 space-y-3">
          <p className="text-xs font-bold text-[#C83E74]">02. Strategic Plan (Mastermind)</p>
          <p className="text-sm text-[#5C4A54] leading-relaxed">
            {strategy.executiveSummary}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs">
            <div className="p-4 rounded-xl bg-[#FCE8F0]/40 border border-[#F0D5E0]">
              <h4 className="font-bold text-[#30252B] mb-1.5">Key Objectives</h4>
              <ul className="space-y-1 text-[#5C4A54] list-disc pl-4">
                {strategy.strategicObjectives.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="p-4 rounded-xl bg-[#FFF8E8] border border-[#EFE2CA]">
              <h4 className="font-bold text-[#30252B] mb-1.5">Recommended Setup</h4>
              <ul className="space-y-1 text-[#5C4A54] list-disc pl-4">
                {strategy.recommendedArrangements.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 3. Execution Schedule */}
        <section className="p-6 space-y-3">
          <p className="text-xs font-bold text-[#9A5B00]">03. Event Schedule (Workhorse)</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#EFE2CA] text-[#695660]">
                  <th className="py-2 pr-4 font-semibold">Time</th>
                  <th className="py-2 px-4 font-semibold">Activity</th>
                  <th className="py-2 px-4 font-semibold">Team</th>
                  <th className="py-2 px-4 font-semibold">Priority</th>
                  <th className="py-2 pl-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3E9D8]">
                {execution.timeline.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-4 font-mono tabular-nums font-semibold text-[#C83E74] whitespace-nowrap">
                      {formatDisplayTime(item.startTime)} – {formatDisplayTime(item.endTime)}
                    </td>
                    <td className="py-2.5 px-4 text-[#30252B] font-semibold">{item.activity}</td>
                    <td className="py-2.5 px-4 text-[#695660]">{item.responsibleTeam}</td>
                    <td className="py-2.5 px-4 text-[#30252B]">{item.priority}</td>
                    <td className="py-2.5 pl-4 text-[#695660]">{item.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. Budget Breakdown */}
        <section className="p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#9A5B00]">04. Budget Breakdown (INR)</p>
            <span
              className={`text-xs font-mono tabular-nums font-bold ${
                budgetSummary.isOverBudget ? 'text-[#BE123C]' : 'text-[#15803D]'
              }`}
            >
              {budgetSummary.isOverBudget
                ? `Overrun by ${formatINR(budgetSummary.overrunAmount)}`
                : `${budgetSummary.budgetStatus} · ${formatINR(budgetSummary.remainingBalance)} remaining`}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#EFE2CA] text-[#695660]">
                  <th className="py-2 pr-4 font-semibold">Category</th>
                  <th className="py-2 px-4 font-semibold text-right">Allocated</th>
                  <th className="py-2 px-4 font-semibold text-right">Estimated</th>
                  <th className="py-2 pl-4 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3E9D8]">
                {execution.budget.map((b) => (
                  <tr key={b.category}>
                    <td className="py-2.5 pr-4 text-[#30252B] font-semibold">{b.category}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#5C4A54]">
                      {formatINR(b.allocated)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#C83E74]">
                      {formatINR(b.estimated)}
                    </td>
                    <td className="py-2.5 pl-4 text-[#695660]">{b.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 5. Task Checklist */}
        <section className="p-6 space-y-3">
          <p className="text-xs font-bold text-[#9A5B00]">05. Task Checklist</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
            {execution.tasks.map((t) => (
              <div
                key={t.id}
                className="flex items-start justify-between gap-2 p-3 rounded-xl bg-[#FFF8E8] border border-[#EFE2CA]"
              >
                <div>
                  <div className="font-semibold text-[#30252B]">{t.title}</div>
                  <div className="mt-0.5 text-[#695660]">
                    {t.assignee} · {t.dueLabel} · {t.priority}
                  </div>
                </div>
                <span
                  className={`font-bold whitespace-nowrap shrink-0 ${
                    t.status === 'Completed' ? 'text-[#15803D]' : 'text-[#C83E74]'
                  }`}
                >
                  {t.status}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Risk Assessment & Unresolved Issues */}
        <section className="p-6 space-y-3">
          <p className="text-xs font-bold text-[#BE123C]">
            06. Risk Assessment & Quality Audit (Devil&apos;s Advocate)
          </p>
          <p className="text-sm text-[#5C4A54] leading-relaxed">
            {audit.decisionRationale}
          </p>

          {audit.unresolvedIssues.length > 0 && (
            <div className="p-4 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-xs space-y-1">
              <div className="font-bold text-[#BE123C]">
                Unresolved Risks Requiring Organizer Attention
              </div>
              <ul className="list-disc pl-4 space-y-1 text-[#30252B]">
                {audit.unresolvedIssues.map((u, idx) => (
                  <li key={idx}>{u}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-2 pt-1 text-xs">
            {audit.risks.map((r) => (
              <div
                key={r.id}
                className="p-3.5 rounded-xl bg-[#FFF8E8]/70 border border-[#EFE2CA] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="font-bold text-[#30252B]">{r.title}</span>
                  <span className="text-[#695660]"> · {r.category}</span>
                  <p className="mt-1 text-[#5C4A54]">Fix: {r.recommendedSolution}</p>
                </div>
                <span
                  className={`font-bold whitespace-nowrap shrink-0 ${
                    r.resolved
                      ? 'text-[#15803D]'
                      : r.severity === 'High'
                      ? 'text-[#BE123C]'
                      : r.severity === 'Medium'
                      ? 'text-[#B45309]'
                      : 'text-[#695660]'
                  }`}
                >
                  {r.resolved ? 'Handled' : `${r.severity} Risk`}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 7. Multi-Agent Review Results & 8. Final Recommendations */}
        <section className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <p className="text-xs font-bold text-[#C83E74]">
              07. Agent Collaboration History ({exchangeLog.length} Steps)
            </p>
            <div className="space-y-2 text-xs">
              {exchangeLog.map((e) => (
                <div
                  key={e.id}
                  className="p-3 rounded-xl bg-[#FFF8E8] border border-[#EFE2CA]"
                >
                  <div className="font-mono text-[11px] font-semibold text-[#C83E74]">
                    Round {e.cycle} · {e.from} → {e.to} · {e.action}
                  </div>
                  <div className="mt-0.5 text-[#5C4A54]">{e.summary}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-bold text-[#15803D]">
              08. Final Recommendations
            </p>
            <ul className="space-y-2 text-xs text-[#30252B]">
              {audit.recommendedCorrections.map((rec, i) => (
                <li
                  key={i}
                  className="p-3 rounded-xl bg-[#FCE8F0]/45 border border-[#F0D5E0] leading-relaxed"
                >
                  <span className="font-mono font-bold text-[#E85D91] mr-2">
                    0{i + 1}.
                  </span>
                  {rec}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
