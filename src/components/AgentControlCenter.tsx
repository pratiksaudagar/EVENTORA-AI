import React, { useState } from 'react';
import {
  Brain,
  Wrench,
  ShieldCheck,
  ArrowRight,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Play,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Scissors,
  Sparkles,
} from 'lucide-react';
import type {
  AgentExchangeRecord,
  AgentStateMap,
  AgentStatus,
  DevilsAdvocateOutput,
  EventInput,
  MastermindOutput,
  WorkhorseOutput,
} from '../types/event.ts';
import { formatINR } from '../utils/eventMetrics.ts';

interface AgentControlCenterProps {
  eventInput: EventInput;
  agentStates: AgentStateMap;
  strategy: MastermindOutput | null;
  execution: WorkhorseOutput | null;
  audit: DevilsAdvocateOutput | null;
  exchangeLog: AgentExchangeRecord[];
  currentCycle: number;
  maxRevisionCycles: number;
  isRunning: boolean;
  runtimeMode: 'live' | 'demo';
  pipelineError: string | null;
  onRunFullPipeline: () => void;
  onRunDemoMode: () => void;
  onReAuditOnly: () => void;
  onSimulateBudgetCut: (newBudget: number) => void;
  onOpenEditModal: () => void;
}

function getRealProgressPercent(status: AgentStatus): number {
  switch (status) {
    case 'Waiting':
      return 0;
    case 'Thinking':
      return 35;
    case 'Working':
    case 'Reviewing':
      return 70;
    case 'Revision Required':
      return 60;
    case 'Approved':
    case 'Completed':
      return 100;
    case 'Failed':
      return 100;
  }
}

function getStatusBadge(status: AgentStatus): {
  label: string;
  classes: string;
  icon: React.ReactNode;
} {
  switch (status) {
    case 'Approved':
    case 'Completed':
      return {
        label: status,
        classes: 'bg-[#ECFDF5] border-[#A7F3D0] text-[#15803D]',
        icon: <CheckCircle2 className="w-3.5 h-3.5" />,
      };
    case 'Thinking':
    case 'Working':
    case 'Reviewing':
      return {
        label: status,
        classes: 'bg-white border-[#E85D91] text-[#C83E74]',
        icon: <RefreshCw className="w-3.5 h-3.5 animate-spin" />,
      };
    case 'Revision Required':
      return {
        label: status,
        classes: 'bg-[#FEF3C7] border-[#FCD34D] text-[#B45309]',
        icon: <AlertTriangle className="w-3.5 h-3.5" />,
      };
    case 'Failed':
      return {
        label: status,
        classes: 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]',
        icon: <XCircle className="w-3.5 h-3.5" />,
      };
    default:
      return {
        label: 'Waiting',
        classes: 'bg-white/80 border-[#E6CFD9] text-[#695660]',
        icon: <Clock className="w-3.5 h-3.5" />,
      };
  }
}

export function AgentControlCenter({
  eventInput,
  agentStates,
  strategy,
  execution,
  audit,
  exchangeLog,
  currentCycle,
  maxRevisionCycles,
  isRunning,
  runtimeMode,
  pipelineError,
  onRunFullPipeline,
  onRunDemoMode,
  onReAuditOnly,
  onSimulateBudgetCut,
  onOpenEditModal,
}: AgentControlCenterProps) {
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const revisionsCompleted = Math.max(0, currentCycle - 1);

  const agentCards = [
    {
      id: 'mastermind' as const,
      name: 'Mastermind',
      role: 'Strategic Planner',
      responsibility:
        'Understands your event goals, audience size, and budget to create a clear roadmap and priorities.',
      cardClasses: 'bg-[#FCE8F0] border-[#F4A6C1]',
      iconClasses: 'bg-[#E85D91] text-white',
      barFill: 'bg-[#E85D91]',
      icon: <Brain className="w-5 h-5" />,
      state: agentStates.mastermind,
      outputStats: strategy
        ? `${strategy.strategicObjectives.length} goals · ${strategy.majorActivities.length} key tracks · ${strategy.strategicTasks.length} roadmap steps`
        : 'Waiting to receive your event details.',
      outputText: strategy?.executiveSummary,
      issues: [] as string[],
    },
    {
      id: 'workhorse' as const,
      name: 'Workhorse',
      role: 'Execution Manager',
      responsibility:
        'Converts Mastermind’s strategy into an hour-by-hour schedule, 8-category INR budget, and task checklist.',
      cardClasses: 'bg-[#FFF6D1] border-[#FFD84D]',
      iconClasses: 'bg-[#FFD84D] text-[#30252B]',
      barFill: 'bg-[#E5A900]',
      icon: <Wrench className="w-5 h-5" />,
      state: agentStates.workhorse,
      outputStats: execution
        ? `${execution.timeline.length} schedule blocks · 8 budget categories · ${execution.tasks.length} tasks`
        : 'Waiting for Mastermind’s roadmap.',
      outputText: execution?.executionSummary,
      issues: [] as string[],
    },
    {
      id: 'devilsAdvocate' as const,
      name: "Devil's Advocate",
      role: 'Quality Auditor',
      responsibility:
        'Checks both plans for overspending, clashing times, missing tasks, and risks—and sends fixes back when needed.',
      cardClasses: 'bg-gradient-to-br from-[#FFF8E8] to-[#FCE8F0] border-[#F4A6C1]',
      iconClasses: 'bg-[#30252B] text-[#FFD84D]',
      barFill: 'bg-[#C83E74]',
      icon: <ShieldCheck className="w-5 h-5" />,
      state: agentStates.devilsAdvocate,
      outputStats: audit
        ? `Verdict: ${audit.approvalStatus} · ${audit.risks.length} risks reviewed`
        : 'Waiting for Mastermind & Workhorse to finish.',
      outputText: audit?.decisionRationale,
      issues: audit
        ? [
            ...audit.detectedIssues.map((i) => `${i.area}: ${i.description}`),
            ...audit.unresolvedIssues,
          ].slice(0, 3)
        : [],
    },
  ];

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#EFE2CA]">
        <div>
          <h2 className="text-2xl font-extrabold text-[#30252B] tracking-tight">
            AI Agents Team
          </h2>
          <p className="mt-1 text-sm text-[#695660]">
            Watch your three AI specialists collaborate in real time ·{' '}
            <span className="font-semibold text-[#30252B]">
              {runtimeMode === 'live' ? 'Live Gemini AI' : 'Demo Simulation Mode'}
            </span>{' '}
            · Revision cycles used:{' '}
            <span className="font-mono tabular-nums text-[#30252B]">
              {revisionsCompleted} / {maxRevisionCycles}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {eventInput.totalBudget > 30000 && execution && (
            <button
              type="button"
              disabled={isRunning}
              onClick={() => onSimulateBudgetCut(30000)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-[#30252B] bg-[#FFD84D] hover:bg-[#F5C726] rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer shadow-sm"
            >
              <Scissors className="w-3.5 h-3.5" />
              Test Budget Cut ({formatINR(eventInput.totalBudget)} → ₹30,000)
            </button>
          )}
          {strategy && execution && (
            <button
              type="button"
              disabled={isRunning}
              onClick={onReAuditOnly}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#30252B] bg-white hover:bg-[#FCE8F0] border border-[#E6CFD9] rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#E85D91]" />
              Re-Check Plan
            </button>
          )}
          <button
            type="button"
            disabled={isRunning}
            onClick={onOpenEditModal}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#30252B] bg-white hover:bg-[#FFF8E8] border border-[#EFE2CA] rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
          >
            Edit Event
          </button>
          <button
            type="button"
            disabled={isRunning}
            onClick={onRunFullPipeline}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#E85D91] hover:bg-[#D54A80] rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer shadow-sm"
          >
            <Play className="w-3.5 h-3.5" />
            {isRunning ? 'Agents Running...' : 'Run All 3 Agents'}
          </button>
        </div>
      </div>

      {/* Error State */}
      {pipelineError && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-[#FFF1F2] border border-[#FECDD3]">
          <div className="flex items-start gap-3">
            <XCircle className="w-5 h-5 text-[#BE123C] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-[#9F1239]">
                Live AI Agent Request Could Not Complete
              </h3>
              <p className="mt-1 text-xs text-[#BE123C] leading-relaxed">{pipelineError}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRunFullPipeline}
              disabled={isRunning}
              className="px-3.5 py-2 text-xs font-bold text-white bg-[#BE123C] hover:bg-[#9F1239] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              Retry Live AI
            </button>
            <button
              type="button"
              onClick={onRunDemoMode}
              disabled={isRunning}
              className="px-3.5 py-2 text-xs font-bold text-[#30252B] bg-[#FFD84D] hover:bg-[#F5C726] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              Run in Demo Mode (Simulated)
            </button>
          </div>
        </div>
      )}

      {/* 3 Distinct Event-Poster Agent Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {agentCards.map((agent, idx) => {
          const badge = getStatusBadge(agent.state.status);
          const pct = getRealProgressPercent(agent.state.status);
          const isWorkingNow =
            agent.state.status === 'Thinking' ||
            agent.state.status === 'Working' ||
            agent.state.status === 'Reviewing';

          return (
            <div key={agent.id} className="relative flex flex-col">
              <div
                className={`flex-1 flex flex-col p-5 rounded-2xl border transition-all ${agent.cardClasses} ${
                  isWorkingNow ? 'ring-2 ring-[#E85D91]/50 shadow-md' : 'shadow-xs'
                }`}
              >
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${agent.iconClasses}`}
                    >
                      {agent.icon}
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-[#30252B]">
                        {agent.name}
                      </h3>
                      <p className="text-xs font-medium text-[#695660]">{agent.role}</p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 ${badge.classes}`}
                  >
                    {badge.icon}
                    {badge.label}
                  </span>
                </div>

                {/* Plain-language Responsibility */}
                <p className="mt-3.5 text-xs text-[#5C4A54] leading-relaxed">
                  {agent.responsibility}
                </p>

                {/* Real Progress Indicator — strictly reflects actual state, never fake animation when idle */}
                <div className="mt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#695660]">
                    <span>{agent.state.detail}</span>
                    <span className="font-mono tabular-nums ml-2 shrink-0 text-[#30252B]">
                      {pct}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white/80 overflow-hidden border border-[#30252B]/10">
                    <div
                      className={`h-full transition-all duration-300 ${
                        agent.state.status === 'Failed' ? 'bg-[#BE123C]' : agent.barFill
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Actual Output Summary */}
                <div className="mt-4 pt-3.5 border-t border-[#30252B]/10 space-y-2.5">
                  <div className="text-xs font-semibold text-[#30252B]">
                    {agent.outputStats}
                  </div>
                  {agent.outputText && (
                    <p className="text-xs text-[#5C4A54] bg-white/85 border border-[#30252B]/10 rounded-xl p-3 leading-relaxed line-clamp-4">
                      {agent.outputText}
                    </p>
                  )}

                  {/* Issues Identified (for Devil's Advocate) */}
                  {agent.issues.length > 0 && (
                    <div className="bg-white/90 border border-[#FECDD3] rounded-xl p-3 space-y-1.5">
                      <div className="text-[11px] font-bold text-[#BE123C]">
                        Issues Identified ({agent.issues.length})
                      </div>
                      <ul className="space-y-1 text-xs text-[#5C4A54]">
                        {agent.issues.map((iss, i) => (
                          <li key={i} className="leading-snug">
                            • {iss}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {agent.state.lastUpdated && (
                  <div className="mt-auto pt-3 text-[11px] font-mono tabular-nums text-[#8A7580]">
                    Last activity: {agent.state.lastUpdated}
                  </div>
                )}
              </div>

              {idx < 2 && (
                <div className="hidden lg:flex items-center justify-center absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-[#F4A6C1] text-[#E85D91] shadow-xs">
                  <ArrowRight className="w-4 h-4" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Simple Workflow Explanation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 rounded-2xl bg-white border border-[#EFE2CA] text-xs text-[#5C4A54]">
        <div className="flex items-center gap-2.5">
          <RotateCcw className="w-4 h-4 text-[#E85D91] shrink-0" />
          <span>
            <strong>Smart Revision Loop:</strong> If Devil&apos;s Advocate spots overspending or overlapping timings, it sends specific feedback back to Mastermind or Workhorse (up to {maxRevisionCycles} revision rounds) and re-checks the updated plan.
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#30252B] font-semibold whitespace-nowrap shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-[#E85D91]" />
          {exchangeLog.length} handoffs
        </span>
      </div>

      {/* Visual Agent Communication Timeline */}
      <div className="rounded-2xl bg-white border border-[#EFE2CA] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFE2CA] bg-[#FFF8E8]/60 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#30252B]">
              Agent Communication Log
            </h3>
            <p className="text-xs text-[#695660] mt-0.5">
              See the exact messages and plans passed between Mastermind, Workhorse, and Devil&apos;s Advocate.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#695660]">
            {exchangeLog.length} step(s)
          </span>
        </div>

        {exchangeLog.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#695660]">
            Click &quot;Run All 3 Agents&quot; above to see the agents exchange plans live.
          </div>
        ) : (
          <div className="divide-y divide-[#F3E9D8]">
            {exchangeLog.map((entry) => {
              const isExpanded = expandedLogId === entry.id;
              const fromLabel =
                entry.from === 'devilsAdvocate'
                  ? "Devil's Advocate"
                  : entry.from === 'mastermind'
                  ? 'Mastermind'
                  : entry.from === 'workhorse'
                  ? 'Workhorse'
                  : 'You';
              const toLabel =
                entry.to === 'devilsAdvocate'
                  ? "Devil's Advocate"
                  : entry.to === 'mastermind'
                  ? 'Mastermind'
                  : entry.to === 'workhorse'
                  ? 'Workhorse'
                  : 'Final Plan';

              return (
                <div
                  key={entry.id}
                  className="px-5 py-3.5 hover:bg-[#FFF8E8]/60 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono tabular-nums text-[#8A7580]">
                        {entry.timestamp}
                      </span>
                      <span className="text-[#D4B8C4]">·</span>
                      <span className="font-semibold text-[#C83E74]">
                        Round {entry.cycle}
                      </span>
                      <span className="text-[#D4B8C4]">·</span>
                      <span className="font-bold text-[#30252B]">{fromLabel}</span>
                      <ArrowRight className="w-3 h-3 text-[#E85D91]" />
                      <span className="font-bold text-[#30252B]">{toLabel}</span>
                      <span className="text-[#D4B8C4]">·</span>
                      <span className="font-medium text-[#5C4A54]">{entry.action}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedLogId(isExpanded ? null : entry.id)
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#C83E74] hover:text-[#E85D91] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isExpanded ? 'Hide Details' : 'View Data'}
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs text-[#695660] leading-relaxed">
                    {entry.summary}
                  </p>

                  {isExpanded && (
                    <pre className="mt-3 p-3.5 rounded-xl bg-[#FFF8E8] border border-[#EFE2CA] text-[11px] font-mono text-[#30252B] overflow-x-auto max-h-72">
                      {JSON.stringify(entry.payloadPreview, null, 2)}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
