import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type {
  DevilsAdvocateOutput,
  EventInput,
  MastermindOutput,
  WorkhorseOutput,
} from '../types/event.ts';
import {
  calculateBudgetSummary,
  detectScheduleConflicts,
  formatINR,
  normalizeBudgetCategories,
} from '../utils/eventMetrics.ts';
import {
  devilsAdvocateGeminiSchema,
  devilsAdvocateOutputSchema,
  mastermindGeminiSchema,
  mastermindOutputSchema,
  workhorseGeminiSchema,
  workhorseOutputSchema,
} from './schemas.ts';
import {
  runDemoDevilsAdvocate,
  runDemoMastermind,
  runDemoWorkhorse,
} from './demoEngine.ts';

const GEMINI_MODEL = 'gemini-4-hydrogen';

export class AgentHttpError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 502, code = 'AGENT_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function hasConfiguredGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key.length > 10 && key !== 'MY_GEMINI_API_KEY');
}

function createGeminiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function classifyGeminiError(err: unknown): AgentHttpError {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (
    raw.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota')
  ) {
    return new AgentHttpError(
      'Gemini API rate limit or quota exceeded (429). Wait a moment and retry, check your billing/quota in Settings > Secrets, or switch to Demo Mode to test the workflow right away.',
      429,
      'RESOURCE_EXHAUSTED'
    );
  }

  if (
    raw.includes('403') ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid')
  ) {
    return new AgentHttpError(
      'Gemini API key was rejected or lacks permission. Please verify your GEMINI_API_KEY in Settings > Secrets, or run in Demo Mode.',
      403,
      'API_KEY_INVALID'
    );
  }

  return new AgentHttpError(
    `Gemini API request failed: ${raw.slice(0, 220)}`,
    502,
    'UPSTREAM_ERROR'
  );
}

async function callGeminiStructured<T>(params: {
  systemInstruction: string;
  prompt: string;
  responseSchema: Record<string, unknown>;
  parse: (raw: unknown) => T;
}): Promise<T> {
  const ai = createGeminiClient();
  let lastError: unknown;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: params.prompt,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: params.responseSchema,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('Empty response returned by Gemini API');
      }

      const parsedJson = JSON.parse(rawText);
      return params.parse(parsedJson);
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      // Do not waste retries on quota/permission errors
      if (
        msg.includes('429') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('403') ||
        msg.includes('API_KEY_INVALID')
      ) {
        break;
      }
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 700 * attempt));
      }
    }
  }

  throw classifyGeminiError(lastError);
}

export async function invokeMastermindAgent(params: {
  input: EventInput;
  revisionFeedback?: string;
  previousStrategy?: MastermindOutput;
  useDemoMode?: boolean;
}): Promise<{ data: MastermindOutput; mode: 'live' | 'demo' }> {
  if (params.useDemoMode || !hasConfiguredGeminiKey()) {
    await new Promise((r) => setTimeout(r, 450));
    return {
      data: runDemoMastermind(params.input, params.revisionFeedback),
      mode: 'demo',
    };
  }

  const systemInstruction = `You are AGENT 1: THE MASTERMIND — Strategic Event Planner inside EVENTORA AI.
Your job is to analyze user event requirements (type, date, location, guest count, INR budget, duration, theme, extra needs) and produce a sharp, realistic, actionable strategic blueprint with prioritized tasks and dependencies.
All monetary references must use Indian Rupees (INR). Be realistic about per-guest cost constraints in India.
Keep descriptions concise, concrete, and high-signal.`;

  const prompt = `Create a structured strategic event plan for:
${JSON.stringify(params.input, null, 2)}
${
  params.revisionFeedback
    ? `\nCRITICAL REVISION FEEDBACK FROM DEVIL'S ADVOCATE AGENT:\n${params.revisionFeedback}\n\nPREVIOUS STRATEGY:\n${JSON.stringify(params.previousStrategy, null, 2)}\nUpdate the strategy directly to resolve the feedback and set revisionNotes explaining what changed.`
    : ''
}
Return strict JSON matching the schema.`;

  const data = await callGeminiStructured({
    systemInstruction,
    prompt,
    responseSchema: mastermindGeminiSchema,
    parse: (raw) => mastermindOutputSchema.parse(raw) as MastermindOutput,
  });

  return { data, mode: 'live' };
}

export async function invokeWorkhorseAgent(params: {
  input: EventInput;
  strategy: MastermindOutput;
  revisionFeedback?: string;
  previousExecution?: WorkhorseOutput;
  cycleNumber?: number;
  useDemoMode?: boolean;
}): Promise<{ data: WorkhorseOutput; mode: 'live' | 'demo' }> {
  if (params.useDemoMode || !hasConfiguredGeminiKey()) {
    await new Promise((r) => setTimeout(r, 550));
    return {
      data: runDemoWorkhorse(
        params.input,
        params.strategy,
        params.revisionFeedback,
        params.cycleNumber ?? 1
      ),
      mode: 'demo',
    };
  }

  const systemInstruction = `You are AGENT 2: THE WORKHORSE — Execution Manager inside EVENTORA AI.
You convert THE MASTERMIND's strategic plan into a concrete execution plan:
1. A detailed chronological timeline using 24-hour HH:MM startTime and endTime with NO accidental double-booking of the same team.
2. An 8-category budget in INR covering EXACTLY these 8 categories:
   "Venue", "Food and Catering", "Decoration", "Marketing", "Equipment", "Transportation", "Emergency Reserve", "Miscellaneous".
   The sum of "allocated" and the sum of "estimated" MUST stay within totalBudget (${params.input.totalBudget} INR) unless mathematically impossible without violating basic minimums.
3. A practical task checklist (6 to 9 actionable tasks) with assignees, due labels, priorities, and dependencies.
4. Realistic resource/volunteer allocation headcounts scaled to ${params.input.guestCount} guests.`;

  const prompt = `EVENT INPUT:
${JSON.stringify(params.input, null, 2)}

MASTERMIND STRATEGIC PLAN:
${JSON.stringify(params.strategy, null, 2)}
${
  params.revisionFeedback
    ? `\nMANDATORY REVISION FEEDBACK FROM DEVIL'S ADVOCATE:\n${params.revisionFeedback}\n\nPREVIOUS EXECUTION PLAN:\n${JSON.stringify(params.previousExecution, null, 2)}\nFix EVERY issue raised (especially budget cap of ${params.input.totalBudget} INR and any schedule overlaps). Document your fixes in revisionNotes.`
    : ''
}
Return strict JSON matching the schema with all 8 budget categories.`;

  const rawData = await callGeminiStructured({
    systemInstruction,
    prompt,
    responseSchema: workhorseGeminiSchema,
    parse: (raw) => workhorseOutputSchema.parse(raw) as WorkhorseOutput,
  });

  // Always normalize to guarantee all 8 categories exist cleanly
  const normalized: WorkhorseOutput = {
    ...rawData,
    budget: normalizeBudgetCategories(rawData.budget),
  };

  return { data: normalized, mode: 'live' };
}

export async function invokeDevilsAdvocateAgent(params: {
  input: EventInput;
  strategy: MastermindOutput;
  execution: WorkhorseOutput;
  cycleNumber: number;
  useDemoMode?: boolean;
}): Promise<{ data: DevilsAdvocateOutput; mode: 'live' | 'demo' }> {
  // Deterministic programmatic audit that runs regardless of live/demo to guarantee 100% mathematical integrity
  const budgetSummary = calculateBudgetSummary(
    params.input.totalBudget,
    params.execution.budget,
    params.input.guestCount
  );
  const scheduleConflicts = detectScheduleConflicts(params.execution.timeline);
  const foodEst =
    params.execution.budget.find((b) => b.category === 'Food and Catering')
      ?.estimated ?? 0;
  const foodPerGuest = Math.round(foodEst / Math.max(1, params.input.guestCount));

  if (params.useDemoMode || !hasConfiguredGeminiKey()) {
    await new Promise((r) => setTimeout(r, 500));
    return {
      data: runDemoDevilsAdvocate(
        params.input,
        params.strategy,
        params.execution,
        params.cycleNumber
      ),
      mode: 'demo',
    };
  }

  const programmaticFacts = {
    cycleNumber: params.cycleNumber,
    maxRevisionCyclesAllowed: 2,
    totalBudgetINR: params.input.totalBudget,
    allocatedSumINR: budgetSummary.allocatedBudget,
    estimatedExpensesSumINR: budgetSummary.estimatedExpenses,
    remainingBalanceINR: budgetSummary.remainingBalance,
    isOverBudget: budgetSummary.isOverBudget,
    overrunAmountINR: budgetSummary.overrunAmount,
    foodCostPerGuestINR: foodPerGuest,
    detectedScheduleConflicts: scheduleConflicts,
  };

  const systemInstruction = `You are AGENT 3: THE DEVIL'S ADVOCATE — Independent Quality & Risk Auditor inside EVENTORA AI.
Your mandate is to ruthlessly audit both THE MASTERMIND's strategy and THE WORKHORSE's execution plan.
CRITICAL AUDIT RULES:
1. NEVER approve a plan as "Approved" if isOverBudget is true or if High-severity schedule conflicts exist.
2. If actionable issues exist AND cycleNumber < 3 (cycles 1 and 2 allow revision), set approvalStatus = "Revision Required", specify revisionTarget ("workhorse", "mastermind", or "both"), and give concrete quantitative fixes in feedbackForAgents.
3. If cycleNumber >= 3 (maximum 2 revision cycles reached), do NOT request another revision loop (set revisionTarget = "none"). Set approvalStatus = "Approved with Warnings" if any risks/constraints remain, and list every unresolved issue clearly in unresolvedIssues.
4. Always identify concrete risks across Budget, Catering/Food per guest, Permits, Schedule, Equipment Failure, Volunteers, and Weather (for campus/outdoor venues).
5. Explain clearly in decisionRationale WHY you approved, warned, or rejected the plan.`;

  const prompt = `EVENT REQUIREMENTS:
${JSON.stringify(params.input, null, 2)}

VERIFIED PROGRAMMATIC AUDIT METRICS (GROUND TRUTH):
${JSON.stringify(programmaticFacts, null, 2)}

MASTERMIND STRATEGY:
${JSON.stringify(params.strategy, null, 2)}

WORKHORSE EXECUTION PLAN:
${JSON.stringify(params.execution, null, 2)}

Perform a thorough independent audit and return strict JSON matching the schema.`;

  const audit = await callGeminiStructured({
    systemInstruction,
    prompt,
    responseSchema: devilsAdvocateGeminiSchema,
    parse: (raw) => devilsAdvocateOutputSchema.parse(raw) as DevilsAdvocateOutput,
  });

  // Hard safety guardrails: never allow AI to hallucinate "Approved" if programmatic math proves an overrun or schedule conflict
  const hardened: DevilsAdvocateOutput = { ...audit };
  const canStillRevise = params.cycleNumber < 3;

  if (budgetSummary.isOverBudget) {
    const hasOverrunRisk = hardened.risks.some(
      (r) =>
        r.category.toLowerCase().includes('budget') ||
        r.title.toLowerCase().includes('overrun')
    );
    if (!hasOverrunRisk) {
      hardened.risks.unshift({
        id: 'RISK-GUARD-BUDGET',
        title: 'Verified Budget Overrun',
        category: 'Budget Overrun',
        severity: 'High',
        explanation: `Estimated expenses (${formatINR(budgetSummary.estimatedExpenses)}) exceed available budget (${formatINR(params.input.totalBudget)}) by ${formatINR(budgetSummary.overrunAmount)}.`,
        recommendedSolution: `Trim allocations by ${formatINR(budgetSummary.overrunAmount)} or secure additional sponsorship.`,
      });
    }

    if (canStillRevise) {
      hardened.approvalStatus = 'Revision Required';
      hardened.revisionTarget =
        hardened.revisionTarget === 'none' ? 'workhorse' : hardened.revisionTarget;
      hardened.feedbackForAgents = `HARD BUDGET OVERRUN: Total estimated expenses (${formatINR(budgetSummary.estimatedExpenses)}) exceed cap (${formatINR(params.input.totalBudget)}) by ${formatINR(budgetSummary.overrunAmount)}. ${hardened.feedbackForAgents}`;
    } else {
      hardened.approvalStatus = 'Approved with Warnings';
      hardened.revisionTarget = 'none';
      const overrunNote = `Unresolved budget overrun of ${formatINR(budgetSummary.overrunAmount)} (Expenses ${formatINR(budgetSummary.estimatedExpenses)} vs Budget ${formatINR(params.input.totalBudget)}).`;
      if (!hardened.unresolvedIssues.includes(overrunNote)) {
        hardened.unresolvedIssues.push(overrunNote);
      }
    }
  }

  if (scheduleConflicts.some((c) => c.severity === 'High')) {
    if (canStillRevise) {
      hardened.approvalStatus = 'Revision Required';
      hardened.revisionTarget =
        hardened.revisionTarget === 'none' ? 'workhorse' : hardened.revisionTarget;
    } else if (hardened.approvalStatus === 'Approved') {
      hardened.approvalStatus = 'Approved with Warnings';
      hardened.revisionTarget = 'none';
      hardened.unresolvedIssues.push(
        `${scheduleConflicts.length} scheduling conflict(s) remain in timeline.`
      );
    }
  }

  // Enforce max 2 revision cycles strictly
  if (!canStillRevise && hardened.approvalStatus === 'Revision Required') {
    hardened.approvalStatus = 'Approved with Warnings';
    hardened.revisionTarget = 'none';
  }

  return { data: hardened, mode: 'live' };
}
