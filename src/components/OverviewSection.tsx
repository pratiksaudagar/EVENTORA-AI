import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  Scissors,
  Users,
  CheckSquare,
  ShieldCheck,
  Wallet,
  RefreshCw,
  IndianRupee,
  TrendingUp,
} from 'lucide-react';
import type {
  AgentStateMap,
  DashboardSection,
  DevilsAdvocateOutput,
  EventInput,
  MastermindOutput,
  WorkhorseOutput,
} from '../types/event.ts';
import {
  calculateBudgetSummary,
  computeRiskMetrics,
  detectScheduleConflicts,
  formatINR,
} from '../utils/eventMetrics.ts';

interface OverviewSectionProps {
  eventInput: EventInput;
  strategy: MastermindOutput | null;
  execution: WorkhorseOutput | null;
  audit: DevilsAdvocateOutput | null;
  agentStates: AgentStateMap;
  isRunning: boolean;
  onNavigate: (section: DashboardSection) => void;
  onSimulateBudgetCut: (newBudget: number) => void;
  onOpenEditModal: () => void;
}

export function OverviewSection({
  eventInput,
  strategy,
  execution,
  audit,
  agentStates,
  isRunning,
  onNavigate,
  onSimulateBudgetCut,
  onOpenEditModal,
}: OverviewSectionProps) {
  const [customBudget, setCustomBudget] = useState<string>(
    String(Math.max(1000, Math.round(eventInput.totalBudget * 0.6)))
  );

  useEffect(() => {
    setCustomBudget(
      String(Math.max(1000, Math.round(eventInput.totalBudget * 0.6)))
    );
  }, [eventInput.totalBudget]);

  const budgetSummary = execution
    ? calculateBudgetSummary(
        eventInput.totalBudget,
        execution.budget,
        eventInput.guestCount
      )
    : null;
  const conflicts = execution ? detectScheduleConflicts(execution.timeline) : [];
  const riskMetrics =
    audit && budgetSummary
      ? computeRiskMetrics(audit.risks, budgetSummary, conflicts)
      : null;

  const pendingTasks = execution
    ? execution.tasks.filter((t) => t.status !== 'Completed').length
    : 0;
  const totalTasks = execution ? execution.tasks.length : 0;
  const activeRisks = audit
    ? audit.risks.filter((r) => !r.resolved).length
    : 0;

  return (
    <div className="space-y-6">
      {/* Event Hero Banner — Event Poster Style */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-[#FCE8F0] via-[#FFF8E8] to-[#FFF4CC] border border-[#F4A6C1] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#C83E74]">
            <span>{eventInput.eventType}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#5C4A54]">{eventInput.eventLocation}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#5C4A54]">
              {eventInput.eventDate}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#5C4A54]">{eventInput.eventDuration}</span>
          </div>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#30252B] tracking-tight">
            {eventInput.eventName}
          </h1>
          <p className="mt-1 text-sm text-[#5C4A54] max-w-2xl">
            Theme: <strong className="text-[#30252B]">{eventInput.eventTheme || 'Celebration'}</strong>
            {eventInput.additionalRequirements && (
              <> — {eventInput.additionalRequirements}</>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenEditModal}
            className="px-4 py-2.5 text-xs font-semibold text-[#30252B] bg-white hover:bg-[#FCE8F0] border border-[#E6CFD9] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Edit Event
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-[#30252B] bg-[#FFD84D] hover:bg-[#F5C726] rounded-xl transition-colors whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
          >
            Final Report & PDF
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Key Metrics Grid — Highlights ALL 6 requested metrics cleanly */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Total Budget */}
        <button
          type="button"
          onClick={() => onNavigate('budget')}
          className="text-left p-4 rounded-2xl bg-white border border-[#EFE2CA] hover:border-[#F4A6C1] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-[#695660]">
            <span>Total Budget</span>
            <Wallet className="w-4 h-4 text-[#E85D91]" />
          </div>
          <div className="mt-2 text-xl font-extrabold font-mono tabular-nums text-[#30252B]">
            {formatINR(eventInput.totalBudget)}
          </div>
          <div className="mt-1 text-[11px] font-mono text-[#695660]">
            {formatINR(Math.round(eventInput.totalBudget / Math.max(1, eventInput.guestCount)))} / guest
          </div>
        </button>

        {/* Expected Guests */}
        <button
          type="button"
          onClick={() => onNavigate('my-event')}
          className="text-left p-4 rounded-2xl bg-white border border-[#EFE2CA] hover:border-[#F4A6C1] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-[#695660]">
            <span>Expected Guests</span>
            <Users className="w-4 h-4 text-[#E85D91]" />
          </div>
          <div className="mt-2 text-xl font-extrabold font-mono tabular-nums text-[#30252B]">
            {eventInput.guestCount.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-[11px] text-[#695660]">
            {execution
              ? `${execution.resourceAllocation.reduce((s, r) => s + r.headcount, 0)} team members`
              : 'Planning crew'}
          </div>
        </button>

        {/* Estimated Expenses */}
        <button
          type="button"
          onClick={() => onNavigate('budget')}
          className="text-left p-4 rounded-2xl bg-white border border-[#EFE2CA] hover:border-[#F4A6C1] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-[#695660]">
            <span>Estimated Cost</span>
            <IndianRupee className="w-4 h-4 text-[#E5A900]" />
          </div>
          <div
            className={`mt-2 text-xl font-extrabold font-mono tabular-nums ${
              budgetSummary?.isOverBudget ? 'text-[#BE123C]' : 'text-[#30252B]'
            }`}
          >
            {budgetSummary ? formatINR(budgetSummary.estimatedExpenses) : '—'}
          </div>
          <div className="mt-1 text-[11px] text-[#695660]">
            Across 8 categories
          </div>
        </button>

        {/* Remaining Balance */}
        <button
          type="button"
          onClick={() => onNavigate('budget')}
          className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
            budgetSummary?.isOverBudget
              ? 'bg-[#FFF1F2] border-[#FECDD3]'
              : 'bg-white border-[#EFE2CA] hover:border-[#F4A6C1]'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-[#695660]">
            <span>{budgetSummary?.isOverBudget ? 'Budget Overrun' : 'Remaining'}</span>
            <TrendingUp
              className={`w-4 h-4 ${
                budgetSummary?.isOverBudget ? 'text-[#BE123C]' : 'text-[#15803D]'
              }`}
            />
          </div>
          <div
            className={`mt-2 text-xl font-extrabold font-mono tabular-nums ${
              budgetSummary?.isOverBudget ? 'text-[#BE123C]' : 'text-[#15803D]'
            }`}
          >
            {budgetSummary
              ? budgetSummary.isOverBudget
                ? `-${formatINR(budgetSummary.overrunAmount)}`
                : formatINR(budgetSummary.remainingBalance)
              : '—'}
          </div>
          <div className="mt-1 text-[11px] font-semibold text-[#695660]">
            {budgetSummary ? budgetSummary.budgetStatus : 'Pending'}
          </div>
        </button>

        {/* Pending Tasks */}
        <button
          type="button"
          onClick={() => onNavigate('my-event')}
          className="text-left p-4 rounded-2xl bg-white border border-[#EFE2CA] hover:border-[#F4A6C1] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-[#695660]">
            <span>Pending Tasks</span>
            <CheckSquare className="w-4 h-4 text-[#E85D91]" />
          </div>
          <div className="mt-2 text-xl font-extrabold font-mono tabular-nums text-[#30252B]">
            {pendingTasks}
          </div>
          <div className="mt-1 text-[11px] text-[#695660]">
            of {totalTasks} checklist tasks
          </div>
        </button>

        {/* Identified Risks */}
        <button
          type="button"
          onClick={() => onNavigate('risks')}
          className="text-left p-4 rounded-2xl bg-white border border-[#EFE2CA] hover:border-[#F4A6C1] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-[#695660]">
            <span>Active Risks</span>
            <ShieldCheck className="w-4 h-4 text-[#C83E74]" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-xl font-extrabold font-mono tabular-nums text-[#30252B]">
              {activeRisks}
            </span>
            {riskMetrics && (
              <span
                className={`text-[11px] font-semibold ${
                  riskMetrics.score >= 70
                    ? 'text-[#BE123C]'
                    : riskMetrics.score >= 45
                    ? 'text-[#B45309]'
                    : 'text-[#15803D]'
                }`}
              >
                ({riskMetrics.score}/100)
              </span>
            )}
          </div>
          <div className="mt-1 text-[11px] text-[#695660] truncate">
            {audit ? audit.approvalStatus : 'Awaiting audit'}
          </div>
        </button>
      </div>

      {/* Live Demo: Try Cutting the Budget */}
      <div className="p-5 rounded-2xl bg-[#FFF6D1] border border-[#FFD84D] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-[#9A5B00]">
            <Scissors className="w-4 h-4" />
            Try Live Budget Revision
          </div>
          <p className="text-sm text-[#30252B]">
            Want to see the three AI agents adapt to a tighter budget? Reduce the budget right here and watch them rebalance your plan and flag trade-offs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {eventInput.totalBudget !== 30000 && (
            <button
              type="button"
              disabled={isRunning}
              onClick={() => onSimulateBudgetCut(30000)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#E85D91] hover:bg-[#D54A80] rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer shadow-xs"
            >
              <Scissors className="w-3.5 h-3.5" />
              Cut Budget to ₹30,000
            </button>
          )}
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={1000}
              step={1000}
              value={customBudget}
              onChange={(e) => setCustomBudget(e.target.value)}
              aria-label="Custom budget amount in INR"
              className="w-28 px-3 py-2 text-xs font-mono tabular-nums bg-white border border-[#E5C24C] rounded-xl text-[#30252B] focus:outline-none focus:border-[#E85D91]"
            />
            <button
              type="button"
              disabled={isRunning || !Number(customBudget) || Number(customBudget) < 1000}
              onClick={() => onSimulateBudgetCut(Number(customBudget))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#30252B] bg-white hover:bg-[#FCE8F0] border border-[#E5C24C] rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
              Revise Plan
            </button>
          </div>
        </div>
      </div>

      {/* Main 2-Column Overview: Strategy Summary & Audit Verdict */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left: Mastermind Strategy Snapshot */}
        <div className="xl:col-span-2 p-6 rounded-2xl bg-white border border-[#EFE2CA] space-y-4">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#F3E9D8]">
            <div>
              <h2 className="text-base font-bold text-[#30252B]">
                Your Event Strategy (Mastermind)
              </h2>
              <p className="text-xs text-[#695660] mt-0.5">
                Agent status: <span className="font-semibold text-[#30252B]">{agentStates.mastermind.status}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('agents')}
              className="text-xs font-bold text-[#C83E74] hover:text-[#E85D91] whitespace-nowrap shrink-0 cursor-pointer"
            >
              View All 3 Agents →
            </button>
          </div>

          {strategy ? (
            <div className="space-y-5">
              <p className="text-sm text-[#5C4A54] leading-relaxed">
                {strategy.executiveSummary}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-4 rounded-xl bg-[#FCE8F0]/55 border border-[#F4A6C1]/60">
                  <h3 className="text-xs font-bold text-[#C83E74] mb-2">
                    Top Goals
                  </h3>
                  <ul className="space-y-1.5">
                    {strategy.strategicObjectives.map((obj, i) => (
                      <li key={i} className="text-xs text-[#30252B] leading-relaxed flex gap-2">
                        <span className="font-mono font-bold text-[#E85D91] shrink-0">
                          0{i + 1}.
                        </span>
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-[#FFF8E8] border border-[#EFE2CA]">
                  <h3 className="text-xs font-bold text-[#9A5B00] mb-2">
                    Recommended Setup
                  </h3>
                  <ul className="space-y-1.5">
                    {strategy.recommendedArrangements.map((arr, i) => (
                      <li key={i} className="text-xs text-[#30252B] leading-relaxed flex gap-2">
                        <span className="font-mono font-bold text-[#B45309] shrink-0">
                          0{i + 1}.
                        </span>
                        <span>{arr}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-3 border-t border-[#F3E9D8] text-xs text-[#5C4A54]">
                <strong className="text-[#30252B]">Budget Advice: </strong>
                {strategy.budgetGuidance}
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#695660]">
              Your event strategy will appear here as soon as Mastermind completes.
            </p>
          )}
        </div>

        {/* Right: Devil's Advocate Audit Summary */}
        <div className="p-6 rounded-2xl bg-gradient-to-b from-[#FFF8E8] to-[#FCE8F0]/75 border border-[#F4A6C1] space-y-4">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#F0D5E0]">
            <h2 className="text-base font-bold text-[#30252B]">
              Quality Check (Devil&apos;s Advocate)
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('risks')}
              className="text-xs font-bold text-[#C83E74] hover:text-[#E85D91] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Full Audit →
            </button>
          </div>

          {audit ? (
            <div className="space-y-4">
              <div
                className={`flex items-center gap-2.5 p-3.5 rounded-xl border text-xs font-bold ${
                  audit.approvalStatus === 'Approved'
                    ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#15803D]'
                    : audit.approvalStatus === 'Approved with Warnings'
                    ? 'bg-[#FEF3C7] border-[#FCD34D] text-[#B45309]'
                    : 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                }`}
              >
                {audit.approvalStatus === 'Approved' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                <span>Status: {audit.approvalStatus}</span>
              </div>

              <p className="text-xs text-[#5C4A54] leading-relaxed">
                {audit.decisionRationale}
              </p>

              {audit.unresolvedIssues.length > 0 && (
                <div className="pt-3 border-t border-[#F0D5E0] space-y-2">
                  <h3 className="text-xs font-bold text-[#BE123C]">
                    Items Needing Your Attention ({audit.unresolvedIssues.length})
                  </h3>
                  {audit.unresolvedIssues.map((issue, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-xl bg-white border border-[#FECDD3] text-xs text-[#30252B] leading-relaxed"
                    >
                      {issue}
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-[#F0D5E0] space-y-2">
                <h3 className="text-xs font-bold text-[#30252B]">
                  Key Risks Checked
                </h3>
                {audit.risks.slice(0, 4).map((r) => (
                  <div
                    key={r.id}
                    className="flex items-start justify-between gap-2 text-xs py-1"
                  >
                    <span className="text-[#5C4A54]">{r.title}</span>
                    <span
                      className={`font-bold whitespace-nowrap shrink-0 ${
                        r.severity === 'High'
                          ? 'text-[#BE123C]'
                          : r.severity === 'Medium'
                          ? 'text-[#B45309]'
                          : 'text-[#695660]'
                      }`}
                    >
                      {r.severity}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#695660]">
              Waiting for Devil&apos;s Advocate to complete its independent audit.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
