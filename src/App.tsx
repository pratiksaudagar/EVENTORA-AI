import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  LayoutDashboard,
  Sparkles,
  Bot,
  CalendarClock,
  Wallet,
  ShieldCheck,
  FileText,
  Edit3,
  RotateCcw,
  Download,
  Menu,
  X,
  Info,
  Home,
} from 'lucide-react';
import type {
  AgentExchangeRecord,
  AgentStateMap,
  BudgetCategoryItem,
  DashboardSection,
  DevilsAdvocateOutput,
  EventInput,
  MastermindOutput,
  TaskChecklistItem,
  TimelineItem,
  WorkhorseOutput,
} from './types/event.ts';
import { SAMPLE_TECH_FEST_INPUT } from './types/event.ts';
import {
  calculateBudgetSummary,
  detectScheduleConflicts,
  formatINR,
} from './utils/eventMetrics.ts';
import { exportEventReportPDF } from './utils/pdfExport.ts';
import { HomePage } from './components/HomePage.tsx';
import { StepEventWizard } from './components/StepEventWizard.tsx';
import { OverviewSection } from './components/OverviewSection.tsx';
import { MyEventSection } from './components/MyEventSection.tsx';
import { AgentControlCenter } from './components/AgentControlCenter.tsx';
import { TimelineSection } from './components/TimelineSection.tsx';
import { BudgetSection } from './components/BudgetSection.tsx';
import { RisksSection } from './components/RisksSection.tsx';
import { FinalReportSection } from './components/FinalReportSection.tsx';

const STORAGE_KEY = 'eventora_ai_workspace_v2';
const MAX_REVISION_CYCLES = 2;

const INITIAL_AGENT_STATES: AgentStateMap = {
  mastermind: {
    status: 'Waiting',
    detail: 'Ready to design your event roadmap.',
    lastUpdated: null,
  },
  workhorse: {
    status: 'Waiting',
    detail: 'Waiting for Mastermind’s strategy.',
    lastUpdated: null,
  },
  devilsAdvocate: {
    status: 'Waiting',
    detail: 'Waiting to audit schedule, budget, and risks.',
    lastUpdated: null,
  },
};

function nowStamp(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

async function postAgentApi<T>(
  endpoint: string,
  body: Record<string, unknown>
): Promise<{ data: T; mode: 'live' | 'demo' }> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      `Unexpected server response (${res.status}). Please refresh or retry in a moment.`
    );
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      (json && typeof json.error === 'string' && json.error) ||
        `Agent request failed (${res.status})`
    );
  }
  if (!json || typeof json !== 'object' || !json.data) {
    throw new Error('Server returned an empty agent payload. Please retry.');
  }
  return { data: json.data as T, mode: json.mode === 'demo' ? 'demo' : 'live' };
}

interface PersistedWorkspace {
  eventInput: EventInput;
  strategy: MastermindOutput | null;
  execution: WorkhorseOutput | null;
  audit: DevilsAdvocateOutput | null;
  exchangeLog: AgentExchangeRecord[];
  currentCycle: number;
  hasGeneratedPlan: boolean;
  runtimeMode: 'live' | 'demo';
}

type AppView = 'home' | 'wizard' | 'dashboard';

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [activeSection, setActiveSection] = useState<DashboardSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showEditWizardModal, setShowEditWizardModal] = useState(false);

  const [eventInput, setEventInput] = useState<EventInput>(SAMPLE_TECH_FEST_INPUT);
  const [strategy, setStrategy] = useState<MastermindOutput | null>(null);
  const [execution, setExecution] = useState<WorkhorseOutput | null>(null);
  const [audit, setAudit] = useState<DevilsAdvocateOutput | null>(null);
  const [exchangeLog, setExchangeLog] = useState<AgentExchangeRecord[]>([]);
  const [agentStates, setAgentStates] = useState<AgentStateMap>(INITIAL_AGENT_STATES);
  const [currentCycle, setCurrentCycle] = useState(1);
  const [hasGeneratedPlan, setHasGeneratedPlan] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [pipelineError, setPipelineError] = useState<string | null>(null);
  const [runtimeMode, setRuntimeMode] = useState<'live' | 'demo'>('live');
  const [serverMode, setServerMode] = useState<'live' | 'demo'>('live');
  const [serverModeChecked, setServerModeChecked] = useState(false);

  // Hydrate persisted workspace on mount (keep Home accessible, allow instant return to dashboard)
  useEffect(() => {
    try {
      const savedRaw = localStorage.getItem(STORAGE_KEY);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw) as PersistedWorkspace;
        if (parsed && parsed.eventInput && parsed.hasGeneratedPlan) {
          setEventInput(parsed.eventInput);
          setStrategy(parsed.strategy);
          setExecution(parsed.execution);
          setAudit(parsed.audit);
          setExchangeLog(parsed.exchangeLog || []);
          setCurrentCycle(parsed.currentCycle || 1);
          setHasGeneratedPlan(true);
          setRuntimeMode(parsed.runtimeMode || 'live');
          if (parsed.strategy && parsed.execution && parsed.audit) {
            setAgentStates({
              mastermind: {
                status: 'Completed',
                detail: 'Event strategy and roadmap ready.',
                lastUpdated: nowStamp(),
              },
              workhorse: {
                status: 'Completed',
                detail: 'Schedule, 8-category budget, and checklist ready.',
                lastUpdated: nowStamp(),
              },
              devilsAdvocate: {
                status:
                  parsed.audit.approvalStatus === 'Approved'
                    ? 'Approved'
                    : 'Completed',
                detail: parsed.audit.decisionRationale,
                lastUpdated: nowStamp(),
              },
            });
          }
        }
      }
    } catch {
      // Ignore corrupted localStorage
    }
  }, []);

  // Check server health & live vs demo mode
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => {
        if (d?.mode === 'demo' || d?.mode === 'live') {
          setServerMode(d.mode);
          if (d.mode === 'demo') {
            setRuntimeMode('demo');
          }
        }
      })
      .catch(() => {
        // Keep default until next call
      })
      .finally(() => setServerModeChecked(true));
  }, []);

  // Persist workspace whenever state updates
  useEffect(() => {
    if (!hasGeneratedPlan) return;
    try {
      const payload: PersistedWorkspace = {
        eventInput,
        strategy,
        execution,
        audit,
        exchangeLog,
        currentCycle,
        hasGeneratedPlan,
        runtimeMode,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [
    eventInput,
    strategy,
    execution,
    audit,
    exchangeLog,
    currentCycle,
    hasGeneratedPlan,
    runtimeMode,
  ]);

  const appendExchange = useCallback(
    (entry: Omit<AgentExchangeRecord, 'id' | 'timestamp'>) => {
      setExchangeLog((prev) => [
        ...prev,
        {
          ...entry,
          id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowStamp(),
        },
      ]);
    },
    []
  );

  // Full real multi-agent workflow with bounded revision cycles (max 2 revisions)
  const runMultiAgentWorkflow = useCallback(
    async (
      targetInput: EventInput,
      options?: {
        jumpToAgents?: boolean;
        budgetChangeContext?: { previousBudget: number; newBudget: number };
        useDemoMode?: boolean;
      }
    ) => {
      setIsRunning(true);
      setPipelineError(null);
      setEventInput(targetInput);
      setHasGeneratedPlan(true);
      setShowEditWizardModal(false);
      setView('dashboard');
      if (!options?.budgetChangeContext) {
        setStrategy(null);
        setExecution(null);
        setAudit(null);
      }
      if (options?.jumpToAgents) {
        setActiveSection('agents');
      }

      const startingLog: AgentExchangeRecord[] = options?.budgetChangeContext
        ? [
            {
              id: `ex-cut-${Date.now()}`,
              timestamp: nowStamp(),
              cycle: 1,
              from: 'user',
              to: 'mastermind',
              action: 'Budget Updated',
              summary: `Budget changed from ${formatINR(options.budgetChangeContext.previousBudget)} to ${formatINR(options.budgetChangeContext.newBudget)} for ${targetInput.guestCount} guests. Agents are revising the plan.`,
              payloadPreview: {
                previousBudget: options.budgetChangeContext.previousBudget,
                newBudget: options.budgetChangeContext.newBudget,
                guestCount: targetInput.guestCount,
              },
              mode: runtimeMode,
            },
          ]
        : [
            {
              id: `ex-init-${Date.now()}`,
              timestamp: nowStamp(),
              cycle: 1,
              from: 'user',
              to: 'mastermind',
              action: 'Event Details Sent',
              summary: `${targetInput.eventName} (${targetInput.eventType}) · ${targetInput.guestCount} guests · ${formatINR(targetInput.totalBudget)}`,
              payloadPreview: targetInput as unknown as Record<string, unknown>,
              mode: runtimeMode,
            },
          ];

      setExchangeLog(startingLog);
      setCurrentCycle(1);
      setAgentStates({
        mastermind: {
          status: 'Thinking',
          detail: 'Reading your event goals, guests, and budget...',
          lastUpdated: nowStamp(),
        },
        workhorse: {
          status: 'Waiting',
          detail: 'Waiting for Mastermind’s event roadmap.',
          lastUpdated: nowStamp(),
        },
        devilsAdvocate: {
          status: 'Waiting',
          detail: 'Waiting for both plans to start quality audit.',
          lastUpdated: nowStamp(),
        },
      });

      try {
        const budgetNote = options?.budgetChangeContext
          ? `CRITICAL: User changed budget from ${formatINR(options.budgetChangeContext.previousBudget)} to ${formatINR(options.budgetChangeContext.newBudget)} for ${targetInput.guestCount} guests. Revise strategic scope and catering/venue guidance immediately.`
          : undefined;

        setAgentStates((prev) => ({
          ...prev,
          mastermind: {
            status: 'Working',
            detail: 'Designing your event strategy and step-by-step roadmap...',
            lastUpdated: nowStamp(),
          },
        }));

        const useDemoMode = options?.useDemoMode === true;

        const mmRes = await postAgentApi<MastermindOutput>('/api/agents/mastermind', {
          input: targetInput,
          revisionFeedback: budgetNote,
          previousStrategy: options?.budgetChangeContext ? strategy ?? undefined : undefined,
          useDemoMode,
        });
        setRuntimeMode(mmRes.mode);
        let currentStrategy = mmRes.data;
        setStrategy(currentStrategy);

        const mmMilestoneCount = currentStrategy.strategicTasks?.length ?? 0;
        const mmObjectivesCount = currentStrategy.strategicObjectives?.length ?? 0;
        const mmActivitiesCount = currentStrategy.majorActivities?.length ?? 0;
        const mmCompletedDetail = `Created roadmap with ${mmMilestoneCount} key milestones.`;
        const mmStamp = nowStamp();

        setAgentStates((prev) => ({
          ...prev,
          mastermind: {
            status: 'Completed',
            detail: mmCompletedDetail,
            lastUpdated: mmStamp,
          },
          workhorse: {
            status: 'Thinking',
            detail: 'Reviewing Mastermind’s strategy to build your schedule...',
            lastUpdated: mmStamp,
          },
        }));

        appendExchange({
          cycle: 1,
          from: 'mastermind',
          to: 'workhorse',
          action: 'Strategy Sent to Workhorse',
          summary: `Shared ${mmObjectivesCount} goals, ${mmActivitiesCount} key tracks, and ${mmMilestoneCount} roadmap steps.`,
          payloadPreview: currentStrategy as unknown as Record<string, unknown>,
          mode: mmRes.mode,
        });

        setAgentStates((prev) => ({
          ...prev,
          workhorse: {
            status: 'Working',
            detail: 'Creating schedule, 8-category budget, and task checklist...',
            lastUpdated: nowStamp(),
          },
        }));

        const whRes = await postAgentApi<WorkhorseOutput>('/api/agents/workhorse', {
          input: targetInput,
          strategy: currentStrategy,
          cycleNumber: 1,
          revisionFeedback: budgetNote,
          useDemoMode,
        });
        setRuntimeMode(whRes.mode);
        let currentExecution = whRes.data;
        setExecution(currentExecution);

        const initialBudgetSummary = calculateBudgetSummary(
          targetInput.totalBudget,
          currentExecution.budget ?? [],
          targetInput.guestCount
        );
        const whTimelineCount = currentExecution.timeline?.length ?? 0;
        const whTaskCount = currentExecution.tasks?.length ?? 0;
        const whCompletedDetail = `Built ${whTimelineCount} schedule blocks · Est. ${formatINR(initialBudgetSummary.estimatedExpenses)}.`;
        const whStamp = nowStamp();

        setAgentStates((prev) => ({
          ...prev,
          workhorse: {
            status: 'Completed',
            detail: whCompletedDetail,
            lastUpdated: whStamp,
          },
        }));

        appendExchange({
          cycle: 1,
          from: 'workhorse',
          to: 'devilsAdvocate',
          action: 'Plan Sent for Quality Check',
          summary: `Schedule: ${whTimelineCount} activities · Estimated Cost: ${formatINR(initialBudgetSummary.estimatedExpenses)} of ${formatINR(targetInput.totalBudget)} limit.`,
          payloadPreview: {
            executionSummary: currentExecution.executionSummary,
            budgetTotal: initialBudgetSummary.estimatedExpenses,
            timelineCount: whTimelineCount,
            taskCount: whTaskCount,
          },
          mode: whRes.mode,
        });

        // Devil's Advocate Audit & Revision Loop (capped at 2 revision cycles)
        let cycle = 1;

        while (cycle <= MAX_REVISION_CYCLES + 1) {
          const activeCycle = cycle;
          setCurrentCycle(activeCycle);
          const daReviewDetail = `Audit Round ${activeCycle}: Checking budget, timings, catering, and risks...`;
          const daReviewStamp = nowStamp();
          setAgentStates((prev) => ({
            ...prev,
            devilsAdvocate: {
              status: 'Reviewing',
              detail: daReviewDetail,
              lastUpdated: daReviewStamp,
            },
          }));

          const daRes = await postAgentApi<DevilsAdvocateOutput>(
            '/api/agents/devils-advocate',
            {
              input: targetInput,
              strategy: currentStrategy,
              execution: currentExecution,
              cycleNumber: activeCycle,
              useDemoMode,
            }
          );
          setRuntimeMode(daRes.mode);
          const cycleAudit = daRes.data;
          setAudit(cycleAudit);

          const needsRevision =
            cycleAudit.approvalStatus === 'Revision Required' &&
            activeCycle <= MAX_REVISION_CYCLES;

          if (!needsRevision) {
            const finalStatus =
              cycleAudit.approvalStatus === 'Approved' ? 'Approved' : 'Completed';
            const finalRationale = cycleAudit.decisionRationale || 'Audit complete.';
            const finalStamp = nowStamp();

            setAgentStates((prev) => ({
              ...prev,
              mastermind: { ...prev.mastermind, status: 'Completed' },
              workhorse: { ...prev.workhorse, status: 'Completed' },
              devilsAdvocate: {
                status: finalStatus,
                detail: finalRationale,
                lastUpdated: finalStamp,
              },
            }));

            appendExchange({
              cycle: activeCycle,
              from: 'devilsAdvocate',
              to: 'dashboard',
              action: `Audit Result: ${cycleAudit.approvalStatus}`,
              summary: finalRationale,
              payloadPreview: {
                approvalStatus: cycleAudit.approvalStatus,
                risksCount: cycleAudit.risks?.length ?? 0,
                unresolvedIssues: cycleAudit.unresolvedIssues ?? [],
              },
              mode: daRes.mode,
            });
            break;
          }

          const target =
            cycleAudit.revisionTarget === 'none'
              ? 'workhorse'
              : cycleAudit.revisionTarget;
          const issuesCount = cycleAudit.detectedIssues?.length ?? 0;
          const daRevDetail = `Found ${issuesCount} issue(s). Sending fixes back to ${target}.`;
          const daRevStamp = nowStamp();

          setAgentStates((prev) => ({
            ...prev,
            devilsAdvocate: {
              status: 'Revision Required',
              detail: daRevDetail,
              lastUpdated: daRevStamp,
            },
          }));

          appendExchange({
            cycle: activeCycle,
            from: 'devilsAdvocate',
            to: target === 'mastermind' ? 'mastermind' : 'workhorse',
            action: `Revision ${activeCycle} Requested`,
            summary: cycleAudit.feedbackForAgents,
            payloadPreview: {
              detectedIssues: cycleAudit.detectedIssues,
              feedbackForAgents: cycleAudit.feedbackForAgents,
            },
            mode: daRes.mode,
          });

          const nextCycle = activeCycle + 1;

          if (target === 'mastermind' || target === 'both') {
            const mmRevWorkingDetail = `Updating strategy (Revision ${activeCycle}/${MAX_REVISION_CYCLES})...`;
            setAgentStates((prev) => ({
              ...prev,
              mastermind: {
                status: 'Working',
                detail: mmRevWorkingDetail,
                lastUpdated: nowStamp(),
              },
            }));

            const revMM = await postAgentApi<MastermindOutput>(
              '/api/agents/mastermind',
              {
                input: targetInput,
                revisionFeedback: cycleAudit.feedbackForAgents,
                previousStrategy: currentStrategy,
                useDemoMode,
              }
            );
            currentStrategy = revMM.data;
            setStrategy(currentStrategy);

            const mmRevDoneDetail =
              currentStrategy.revisionNotes || 'Updated strategy per audit.';
            const mmRevStamp = nowStamp();
            setAgentStates((prev) => ({
              ...prev,
              mastermind: {
                status: 'Completed',
                detail: mmRevDoneDetail,
                lastUpdated: mmRevStamp,
              },
            }));

            appendExchange({
              cycle: nextCycle,
              from: 'mastermind',
              to: 'workhorse',
              action: `Revised Strategy (Round ${activeCycle})`,
              summary: mmRevDoneDetail,
              payloadPreview: {
                budgetGuidance: currentStrategy.budgetGuidance,
                revisionNotes: currentStrategy.revisionNotes,
              },
              mode: revMM.mode,
            });
          }

          const whRevWorkingDetail = `Rebalancing schedule & budget (Revision ${activeCycle}/${MAX_REVISION_CYCLES})...`;
          setAgentStates((prev) => ({
            ...prev,
            workhorse: {
              status: 'Working',
              detail: whRevWorkingDetail,
              lastUpdated: nowStamp(),
            },
          }));

          const revWH = await postAgentApi<WorkhorseOutput>(
            '/api/agents/workhorse',
            {
              input: targetInput,
              strategy: currentStrategy,
              revisionFeedback: cycleAudit.feedbackForAgents,
              previousExecution: currentExecution,
              cycleNumber: nextCycle,
              useDemoMode,
            }
          );
          currentExecution = revWH.data;
          setExecution(currentExecution);

          const revBudget = calculateBudgetSummary(
            targetInput.totalBudget,
            currentExecution.budget ?? [],
            targetInput.guestCount
          );
          const whRevDoneDetail = `Revised plan ready · Est. ${formatINR(revBudget.estimatedExpenses)} (${revBudget.budgetStatus}).`;
          const whRevStamp = nowStamp();

          setAgentStates((prev) => ({
            ...prev,
            workhorse: {
              status: 'Completed',
              detail: whRevDoneDetail,
              lastUpdated: whRevStamp,
            },
          }));

          appendExchange({
            cycle: nextCycle,
            from: 'workhorse',
            to: 'devilsAdvocate',
            action: `Revised Plan Sent for Re-Check`,
            summary:
              currentExecution.revisionNotes ||
              `Adjusted spend to ${formatINR(revBudget.estimatedExpenses)} and checked schedule timings.`,
            payloadPreview: {
              estimatedTotal: revBudget.estimatedExpenses,
              budgetStatus: revBudget.budgetStatus,
              revisionNotes: currentExecution.revisionNotes,
            },
            mode: revWH.mode,
          });

          cycle = nextCycle;
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'A network or API error occurred while running the AI agents.';
        setPipelineError(msg);
        setAgentStates((prev) => {
          const next = { ...prev };
          if (
            prev.mastermind.status === 'Thinking' ||
            prev.mastermind.status === 'Working'
          ) {
            next.mastermind = { status: 'Failed', detail: msg, lastUpdated: nowStamp() };
          } else if (
            prev.workhorse.status === 'Thinking' ||
            prev.workhorse.status === 'Working'
          ) {
            next.workhorse = { status: 'Failed', detail: msg, lastUpdated: nowStamp() };
          } else {
            next.devilsAdvocate = {
              status: 'Failed',
              detail: msg,
              lastUpdated: nowStamp(),
            };
          }
          return next;
        });
      } finally {
        setIsRunning(false);
      }
    },
    [appendExchange, runtimeMode, strategy]
  );

  // Re-run only Devil's Advocate after user edits timeline/budget
  const handleReAuditOnly = useCallback(async () => {
    if (!strategy || !execution || isRunning) return;
    setIsRunning(true);
    setPipelineError(null);
    setAgentStates((prev) => ({
      ...prev,
      devilsAdvocate: {
        status: 'Reviewing',
        detail: 'Re-checking your updated budget, schedule, and risks...',
        lastUpdated: nowStamp(),
      },
    }));

    try {
      const daRes = await postAgentApi<DevilsAdvocateOutput>(
        '/api/agents/devils-advocate',
        {
          input: eventInput,
          strategy,
          execution,
          cycleNumber: 3,
          useDemoMode: runtimeMode === 'demo',
        }
      );
      setRuntimeMode(daRes.mode);
      setAudit(daRes.data);
      const daStatus = daRes.data.approvalStatus === 'Approved' ? 'Approved' : 'Completed';
      const daDetail = daRes.data.decisionRationale || 'Quality check completed.';
      const daStamp = nowStamp();
      setAgentStates((prev) => ({
        ...prev,
        devilsAdvocate: {
          status: daStatus,
          detail: daDetail,
          lastUpdated: daStamp,
        },
      }));
      appendExchange({
        cycle: currentCycle,
        from: 'devilsAdvocate',
        to: 'dashboard',
        action: 'Updated Plan Checked',
        summary: daDetail,
        payloadPreview: {
          approvalStatus: daRes.data.approvalStatus,
          unresolvedIssues: daRes.data.unresolvedIssues,
        },
        mode: daRes.mode,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Quality check failed';
      setPipelineError(msg);
      const errStamp = nowStamp();
      setAgentStates((prev) => ({
        ...prev,
        devilsAdvocate: { status: 'Failed', detail: msg, lastUpdated: errStamp },
      }));
    } finally {
      setIsRunning(false);
    }
  }, [appendExchange, currentCycle, eventInput, execution, isRunning, runtimeMode, strategy]);

  // Budget Cut Live Demo (e.g. ₹50,000 -> ₹30,000)
  const handleSimulateBudgetCut = useCallback(
    (newBudget: number) => {
      const clamped = Math.max(1000, Math.round(newBudget));
      const previousBudget = eventInput.totalBudget;
      const updatedInput: EventInput = {
        ...eventInput,
        totalBudget: clamped,
      };
      runMultiAgentWorkflow(updatedInput, {
        jumpToAgents: true,
        budgetChangeContext: { previousBudget, newBudget: clamped },
        useDemoMode: runtimeMode === 'demo',
      });
    },
    [eventInput, runMultiAgentWorkflow, runtimeMode]
  );

  // Local interactive mutations
  const handleUpdateTimeline = (nextTimeline: TimelineItem[]) => {
    setExecution((prev) => (prev ? { ...prev, timeline: nextTimeline } : prev));
  };

  const handleUpdateBudget = (nextBudget: BudgetCategoryItem[]) => {
    setExecution((prev) => (prev ? { ...prev, budget: nextBudget } : prev));
  };

  const handleUpdateTotalBudgetOnly = (nextTotal: number) => {
    setEventInput((prev) => ({ ...prev, totalBudget: nextTotal }));
  };

  const handleUpdateTasks = (nextTasks: TaskChecklistItem[]) => {
    setExecution((prev) => (prev ? { ...prev, tasks: nextTasks } : prev));
  };

  const handleToggleRiskResolved = (riskId: string) => {
    setAudit((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        risks: prev.risks.map((r) =>
          r.id === riskId ? { ...r, resolved: !r.resolved } : r
        ),
      };
    });
  };

  const handleResetWorkspace = () => {
    localStorage.removeItem(STORAGE_KEY);
    setStrategy(null);
    setExecution(null);
    setAudit(null);
    setExchangeLog([]);
    setAgentStates(INITIAL_AGENT_STATES);
    setCurrentCycle(1);
    setHasGeneratedPlan(false);
    setPipelineError(null);
    setEventInput(SAMPLE_TECH_FEST_INPUT);
    setActiveSection('overview');
    setView('home');
  };

  // Exact 7 requested easy-to-understand dashboard sections
  const navItems: {
    id: DashboardSection;
    label: string;
    icon: React.ReactNode;
    alertCount?: number;
  }[] = useMemo(() => {
    const budgetSummary = execution
      ? calculateBudgetSummary(
          eventInput.totalBudget,
          execution.budget,
          eventInput.guestCount
        )
      : null;
    const conflictCount = execution
      ? detectScheduleConflicts(execution.timeline).length
      : 0;
    const activeHighRisks = audit
      ? audit.risks.filter((r) => !r.resolved && r.severity === 'High').length
      : 0;

    return [
      { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'my-event', label: 'My Event', icon: <Sparkles className="w-4 h-4" /> },
      { id: 'agents', label: 'AI Agents', icon: <Bot className="w-4 h-4" /> },
      {
        id: 'schedule',
        label: 'Event Schedule',
        icon: <CalendarClock className="w-4 h-4" />,
        alertCount: conflictCount > 0 ? conflictCount : undefined,
      },
      {
        id: 'budget',
        label: 'Budget Planner',
        icon: <Wallet className="w-4 h-4" />,
        alertCount: budgetSummary?.isOverBudget ? 1 : undefined,
      },
      {
        id: 'risks',
        label: 'Risk Analysis',
        icon: <ShieldCheck className="w-4 h-4" />,
        alertCount: activeHighRisks > 0 ? activeHighRisks : undefined,
      },
      { id: 'report', label: 'Final Report', icon: <FileText className="w-4 h-4" /> },
    ];
  }, [audit, eventInput.guestCount, eventInput.totalBudget, execution]);

  const activeNavLabel =
    navItems.find((n) => n.id === activeSection)?.label || 'Overview';

  // View 1: Welcoming Event-Poster Homepage
  if (view === 'home') {
    return (
      <HomePage
        runtimeMode={serverMode}
        serverModeChecked={serverModeChecked}
        hasExistingPlan={hasGeneratedPlan}
        isRunning={isRunning}
        onStartCreate={() => setView('wizard')}
        onTryDemo={() =>
          runMultiAgentWorkflow(SAMPLE_TECH_FEST_INPUT, { jumpToAgents: true })
        }
        onReturnToDashboard={() => setView('dashboard')}
      />
    );
  }

  // View 2: Guided 5-Step Event Creation Wizard
  if (view === 'wizard') {
    return (
      <StepEventWizard
        initialValue={eventInput}
        isModal={false}
        isRunning={isRunning}
        onCancel={() => setView(hasGeneratedPlan ? 'dashboard' : 'home')}
        onSubmit={(data) => runMultiAgentWorkflow(data, { jumpToAgents: true })}
      />
    );
  }

  // View 3: Easy-to-Understand Event-Poster Dashboard
  return (
    <div className="min-h-screen bg-[#FFF8E8] text-[#30252B] flex">
      {/* Desktop Sidebar — Soft Pink & White */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-[#FCE8F0] border-r border-[#F0D5E0] min-h-screen sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-[#F0D5E0]">
          <button
            type="button"
            onClick={() => setView('home')}
            className="inline-flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#E85D91] to-[#FFD84D] flex items-center justify-center text-white text-sm font-black shadow-xs">
              E
            </span>
            <div>
              <div className="text-base font-extrabold tracking-tight text-[#30252B] group-hover:text-[#E85D91] transition-colors">
                EVENTORA AI
              </div>
              <div className="text-[11px] text-[#695660]">Plan Smarter. Celebrate Better.</div>
            </div>
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#30252B] border border-[#F4A6C1] shadow-xs'
                    : 'text-[#5C4A54] hover:text-[#30252B] hover:bg-white/60 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <span className={active ? 'text-[#E85D91]' : 'text-[#7A636E]'}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
                {item.alertCount !== undefined && (
                  <span className="font-mono tabular-nums text-[11px] font-bold text-[#BE123C] shrink-0">
                    {item.alertCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#F0D5E0] space-y-2">
          <button
            type="button"
            onClick={() => setShowEditWizardModal(true)}
            disabled={isRunning}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-bold text-[#30252B] bg-[#FFD84D] hover:bg-[#F5C726] rounded-xl transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit Event Details
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setView('home')}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-[#5C4A54] hover:text-[#30252B] bg-white/70 hover:bg-white rounded-xl transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              Home
            </button>
            <button
              type="button"
              onClick={handleResetWorkspace}
              disabled={isRunning}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-[#5C4A54] hover:text-[#BE123C] bg-white/70 hover:bg-white rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              New Plan
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#30252B]/45 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#FCE8F0] border-r border-[#F0D5E0] flex flex-col z-10">
            <div className="px-5 py-4 border-b border-[#F0D5E0] flex items-center justify-between">
              <span className="text-base font-extrabold text-[#30252B]">EVENTORA AI</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 text-[#5C4A54] hover:text-[#30252B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-bold rounded-xl ${
                      active
                        ? 'bg-white text-[#30252B] border border-[#F4A6C1]'
                        : 'text-[#5C4A54] hover:text-[#30252B]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      {item.label}
                    </span>
                    {item.alertCount !== undefined && (
                      <span className="font-mono text-xs text-[#BE123C]">
                        {item.alertCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#F0D5E0] space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowEditWizardModal(true);
                }}
                className="w-full py-2.5 text-xs font-bold text-[#30252B] bg-[#FFD84D] rounded-xl cursor-pointer"
              >
                Edit Event Details
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setView('home');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-[#5C4A54] bg-white/80 rounded-xl cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5" />
                  Home
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleResetWorkspace();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-[#5C4A54] bg-white/80 rounded-xl cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  New Plan
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Contextual Top Bar */}
        <header className="sticky top-0 z-30 bg-[#FFF8E8]/92 backdrop-blur-md border-b border-[#EFE2CA] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 text-[#30252B] bg-white border border-[#EFE2CA] rounded-xl shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-[#695660] font-medium whitespace-nowrap shrink-0">
                {activeNavLabel}
              </span>
              <span className="text-[#D4B8C4]" aria-hidden="true">
                /
              </span>
              <span className="font-bold text-[#30252B] truncate">
                {eventInput.eventName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {strategy && execution && audit && (
              <button
                type="button"
                onClick={() =>
                  exportEventReportPDF({
                    eventInput,
                    strategy,
                    execution,
                    audit,
                    exchangeLog,
                    runtimeMode,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#E85D91] hover:bg-[#D54A80] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Download Event Plan PDF</span>
                <span className="sm:hidden">Event PDF</span>
              </button>
            )}
          </div>
        </header>

        {/* Honest Demo Mode Notice */}
        {serverModeChecked && runtimeMode === 'demo' && (
          <div className="mx-4 sm:mx-6 mt-4 flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 rounded-xl bg-[#FCE8F0] border border-[#F4A6C1] text-xs text-[#30252B]">
            <div className="flex items-center gap-2.5">
              <Info className="w-4 h-4 text-[#C83E74] shrink-0" />
              <span>
                {serverMode === 'demo' ? (
                  <>
                    <strong>Demo Mode:</strong> Live Gemini API key is not configured, so the three agents are running with our built-in simulation engine.
                  </>
                ) : (
                  <>
                    <strong>Demo Mode (Simulated):</strong> You are previewing the built-in multi-agent simulation.
                  </>
                )}
              </span>
            </div>
            {serverMode === 'live' && (
              <button
                type="button"
                disabled={isRunning}
                onClick={() => runMultiAgentWorkflow(eventInput, { jumpToAgents: true, useDemoMode: false })}
                className="px-3 py-1 font-bold text-white bg-[#E85D91] hover:bg-[#D54A80] rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                Switch to Live AI
              </button>
            )}
          </div>
        )}

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
          {activeSection === 'overview' && (
            <OverviewSection
              eventInput={eventInput}
              strategy={strategy}
              execution={execution}
              audit={audit}
              agentStates={agentStates}
              isRunning={isRunning}
              onNavigate={setActiveSection}
              onSimulateBudgetCut={handleSimulateBudgetCut}
              onOpenEditModal={() => setShowEditWizardModal(true)}
            />
          )}

          {activeSection === 'my-event' && (
            <MyEventSection
              eventInput={eventInput}
              strategy={strategy}
              execution={execution}
              onOpenWizard={() => setShowEditWizardModal(true)}
              onChangeTasks={handleUpdateTasks}
            />
          )}

          {activeSection === 'agents' && (
            <AgentControlCenter
              eventInput={eventInput}
              agentStates={agentStates}
              strategy={strategy}
              execution={execution}
              audit={audit}
              exchangeLog={exchangeLog}
              currentCycle={currentCycle}
              maxRevisionCycles={MAX_REVISION_CYCLES}
              isRunning={isRunning}
              runtimeMode={runtimeMode}
              pipelineError={pipelineError}
              onRunFullPipeline={() => runMultiAgentWorkflow(eventInput)}
              onRunDemoMode={() =>
                runMultiAgentWorkflow(eventInput, { useDemoMode: true })
              }
              onReAuditOnly={handleReAuditOnly}
              onSimulateBudgetCut={handleSimulateBudgetCut}
              onOpenEditModal={() => setShowEditWizardModal(true)}
            />
          )}

          {activeSection === 'schedule' && (
            <TimelineSection
              timeline={execution?.timeline ?? []}
              onChangeTimeline={handleUpdateTimeline}
            />
          )}

          {activeSection === 'budget' && (
            <BudgetSection
              totalBudget={eventInput.totalBudget}
              guestCount={eventInput.guestCount}
              categories={execution?.budget ?? []}
              isRunning={isRunning}
              onChangeCategories={handleUpdateBudget}
              onChangeTotalBudget={handleUpdateTotalBudgetOnly}
              onReviseWithAgents={handleSimulateBudgetCut}
            />
          )}

          {activeSection === 'risks' && (
            <RisksSection
              totalBudget={eventInput.totalBudget}
              guestCount={eventInput.guestCount}
              budget={execution?.budget ?? []}
              timeline={execution?.timeline ?? []}
              audit={audit}
              isRunning={isRunning}
              pipelineError={pipelineError}
              onToggleRiskResolved={handleToggleRiskResolved}
              onReRunAudit={handleReAuditOnly}
              onRunDemoMode={() =>
                runMultiAgentWorkflow(eventInput, { jumpToAgents: true, useDemoMode: true })
              }
            />
          )}

          {activeSection === 'report' && (
            <FinalReportSection
              eventInput={eventInput}
              strategy={strategy}
              execution={execution}
              audit={audit}
              exchangeLog={exchangeLog}
              runtimeMode={runtimeMode}
            />
          )}
        </main>
      </div>

      {/* 5-Step Edit Wizard Modal */}
      {showEditWizardModal && (
        <StepEventWizard
          initialValue={eventInput}
          isModal={true}
          isRunning={isRunning}
          onCancel={() => setShowEditWizardModal(false)}
          onSubmit={(data) => runMultiAgentWorkflow(data, { jumpToAgents: true })}
        />
      )}
    </div>
  );
}
