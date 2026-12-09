import type {
  BudgetCategoryItem,
  BudgetCategoryName,
  BudgetSummary,
  RiskItem,
  ScheduleConflict,
  TimelineItem,
} from '../types/event.ts';
import { BUDGET_CATEGORIES } from '../types/event.ts';

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatINRPlain(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Math.abs(safe));
  return safe < 0 ? `-INR ${formatted}` : `INR ${formatted}`;
}

export function normalizeBudgetCategories(
  items: BudgetCategoryItem[]
): BudgetCategoryItem[] {
  const map = new Map<BudgetCategoryName, BudgetCategoryItem>();
  for (const item of items) {
    if (BUDGET_CATEGORIES.includes(item.category)) {
      map.set(item.category, {
        category: item.category,
        allocated: Math.max(0, Math.round(Number(item.allocated) || 0)),
        estimated: Math.max(0, Math.round(Number(item.estimated) || 0)),
        notes: item.notes || 'Standard event allocation',
      });
    }
  }
  return BUDGET_CATEGORIES.map((cat) => {
    return (
      map.get(cat) ?? {
        category: cat,
        allocated: 0,
        estimated: 0,
        notes: 'No allocation assigned yet',
      }
    );
  });
}

export function calculateBudgetSummary(
  totalBudget: number,
  categories: BudgetCategoryItem[],
  guestCount: number
): BudgetSummary {
  const safeTotal = Math.max(0, Math.round(Number(totalBudget) || 0));
  const allocatedBudget = categories.reduce(
    (sum, c) => sum + Math.max(0, Math.round(Number(c.allocated) || 0)),
    0
  );
  const estimatedExpenses = categories.reduce(
    (sum, c) => sum + Math.max(0, Math.round(Number(c.estimated) || 0)),
    0
  );
  const remainingBalance = safeTotal - estimatedExpenses;
  const unallocatedBudget = safeTotal - allocatedBudget;

  // Strict rule: never report a balanced budget if expenses OR allocations exceed available budget
  const isOverBudget =
    estimatedExpenses > safeTotal || allocatedBudget > safeTotal;
  const overrunAmount = isOverBudget
    ? Math.max(estimatedExpenses - safeTotal, allocatedBudget - safeTotal, 0)
    : 0;

  let budgetStatus: 'Balanced' | 'Tight' | 'Overrun' = 'Balanced';
  if (isOverBudget) {
    budgetStatus = 'Overrun';
  } else if (safeTotal > 0 && remainingBalance < safeTotal * 0.05) {
    budgetStatus = 'Tight';
  }

  const costPerGuest =
    guestCount > 0 ? Math.round(estimatedExpenses / guestCount) : 0;

  return {
    totalBudget: safeTotal,
    allocatedBudget,
    estimatedExpenses,
    remainingBalance,
    unallocatedBudget,
    isOverBudget,
    overrunAmount,
    costPerGuest,
    budgetStatus,
  };
}

export function parseTimeToMinutes(timeStr: string): number | null {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const trimmed = timeStr.trim().toUpperCase();

  // Handle 12-hour format like "09:30 AM" or "2:15 PM"
  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const mins = parseInt(match12[2], 10);
    const period = match12[3];
    if (hours < 1 || hours > 12 || mins < 0 || mins > 59) return null;
    if (period === 'AM' && hours === 12) hours = 0;
    if (period === 'PM' && hours !== 12) hours += 12;
    return hours * 60 + mins;
  }

  // Handle 24-hour format like "09:30" or "14:45"
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hours = parseInt(match24[1], 10);
    const mins = parseInt(match24[2], 10);
    if (hours < 0 || hours > 23 || mins < 0 || mins > 59) return null;
    return hours * 60 + mins;
  }

  return null;
}

export function formatMinutesToTime(minutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatDisplayTime(timeStr: string): string {
  const mins = parseTimeToMinutes(timeStr);
  if (mins === null) return timeStr;
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

export function detectScheduleConflicts(
  timeline: TimelineItem[]
): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];
  const parsed = timeline.map((item) => ({
    item,
    start: parseTimeToMinutes(item.startTime),
    end: parseTimeToMinutes(item.endTime),
  }));

  // Check invalid time ranges first
  for (const entry of parsed) {
    if (entry.start !== null && entry.end !== null && entry.end <= entry.start) {
      conflicts.push({
        id: `invalid-${entry.item.id}`,
        activityAId: entry.item.id,
        activityBId: entry.item.id,
        activityA: entry.item.activity,
        activityB: entry.item.activity,
        overlapWindow: `${formatDisplayTime(entry.item.startTime)} - ${formatDisplayTime(entry.item.endTime)}`,
        sameTeam: true,
        teamName: entry.item.responsibleTeam,
        severity: 'High',
        reason: `End time (${entry.item.endTime}) is earlier than or equal to start time (${entry.item.startTime}).`,
      });
    }
  }

  for (let i = 0; i < parsed.length; i++) {
    for (let j = i + 1; j < parsed.length; j++) {
      const a = parsed[i];
      const b = parsed[j];
      if (
        a.start === null ||
        a.end === null ||
        b.start === null ||
        b.end === null
      ) {
        continue;
      }
      if (a.end <= a.start || b.end <= b.start) continue;

      if (a.start < b.end && b.start < a.end) {
        const overlapStart = Math.max(a.start, b.start);
        const overlapEnd = Math.min(a.end, b.end);
        const sameTeam =
          a.item.responsibleTeam.trim().toLowerCase() ===
          b.item.responsibleTeam.trim().toLowerCase();
        conflicts.push({
          id: `conflict-${a.item.id}-${b.item.id}`,
          activityAId: a.item.id,
          activityBId: b.item.id,
          activityA: a.item.activity,
          activityB: b.item.activity,
          overlapWindow: `${formatDisplayTime(formatMinutesToTime(overlapStart))} – ${formatDisplayTime(formatMinutesToTime(overlapEnd))}`,
          sameTeam,
          teamName: sameTeam ? a.item.responsibleTeam : undefined,
          severity: sameTeam ? 'High' : 'Medium',
          reason: sameTeam
            ? `${a.item.responsibleTeam} is double-booked across both activities during this window.`
            : `Both activities run simultaneously; verify separate halls/AV and volunteer coverage.`,
        });
      }
    }
  }

  return conflicts;
}

export function optimizeBudgetToCap(
  categories: BudgetCategoryItem[],
  totalBudget: number
): BudgetCategoryItem[] {
  const safeTotal = Math.max(1000, Math.round(totalBudget));
  const normalized = normalizeBudgetCategories(categories);

  // Target weights preserving Emergency Reserve >= 8% and Food/Equipment balance
  const currentEstTotal = normalized.reduce((s, c) => s + c.estimated, 0);

  if (currentEstTotal <= 0) {
    const defaultWeights: Record<BudgetCategoryName, number> = {
      Venue: 0.16,
      'Food and Catering': 0.34,
      Decoration: 0.08,
      Marketing: 0.08,
      Equipment: 0.16,
      Transportation: 0.05,
      'Emergency Reserve': 0.08,
      Miscellaneous: 0.05,
    };
    let running = 0;
    const baseResult = normalized.map((item, idx) => {
      const isLast = idx === normalized.length - 1;
      const value = isLast
        ? Math.max(0, safeTotal - running)
        : Math.max(0, Math.floor((safeTotal * defaultWeights[item.category]) / 100) * 100);
      running += value;
      return {
        ...item,
        allocated: value,
        estimated: value,
        notes: `${item.notes} (Auto-optimized to fit ${formatINR(safeTotal)})`,
      };
    });
    const baseDiff = safeTotal - running;
    if (baseDiff !== 0) {
      const adjustIdx = baseResult.reduce(
        (maxI, item, i, arr) => (item.estimated > arr[maxI].estimated ? i : maxI),
        0
      );
      baseResult[adjustIdx] = {
        ...baseResult[adjustIdx],
        allocated: Math.max(0, baseResult[adjustIdx].allocated + baseDiff),
        estimated: Math.max(0, baseResult[adjustIdx].estimated + baseDiff),
      };
    }
    return baseResult;
  }

  // Ensure Emergency Reserve gets at least 7% if totalBudget allows
  const minReserve = Math.round((safeTotal * 0.07) / 100) * 100;
  const nonReserveBudget = safeTotal - minReserve;
  const nonReserveCurrent = normalized
    .filter((c) => c.category !== 'Emergency Reserve')
    .reduce((s, c) => s + c.estimated, 0);

  const scale =
    nonReserveCurrent > 0 ? nonReserveBudget / nonReserveCurrent : 1;

  let allocatedSum = 0;
  const result = normalized.map((item) => {
    if (item.category === 'Emergency Reserve') {
      allocatedSum += minReserve;
      return {
        ...item,
        allocated: minReserve,
        estimated: minReserve,
        notes: 'Protected 7% contingency buffer after budget optimization',
      };
    }
    const scaled = Math.max(0, Math.round((item.estimated * scale) / 100) * 100);
    allocatedSum += scaled;
    return {
      ...item,
      allocated: scaled,
      estimated: scaled,
    };
  });

  // Reconcile rounding difference into Miscellaneous or largest category so total NEVER exceeds safeTotal
  const diff = safeTotal - allocatedSum;
  if (diff !== 0) {
    const miscIdx = result.findIndex((r) => r.category === 'Miscellaneous');
    const targetIdx =
      miscIdx >= 0 && result[miscIdx].estimated + diff >= 0
        ? miscIdx
        : result.reduce(
            (maxI, item, i, arr) =>
              item.estimated > arr[maxI].estimated ? i : maxI,
            0
          );
    result[targetIdx] = {
      ...result[targetIdx],
      allocated: Math.max(0, result[targetIdx].allocated + diff),
      estimated: Math.max(0, result[targetIdx].estimated + diff),
    };
  }

  return result;
}

export function computeRiskMetrics(
  risks: RiskItem[],
  budgetSummary: BudgetSummary,
  conflicts: ScheduleConflict[]
): {
  score: number;
  band: 'Low Risk' | 'Moderate Risk' | 'High Risk' | 'Critical Risk';
  activeHigh: number;
  activeMedium: number;
  activeLow: number;
} {
  const activeRisks = risks.filter((r) => !r.resolved);
  const activeHigh = activeRisks.filter((r) => r.severity === 'High').length;
  const activeMedium = activeRisks.filter((r) => r.severity === 'Medium').length;
  const activeLow = activeRisks.filter((r) => r.severity === 'Low').length;

  let score = activeHigh * 22 + activeMedium * 10 + activeLow * 4;
  if (budgetSummary.isOverBudget) {
    score += 25;
  }
  score += conflicts.filter((c) => c.severity === 'High').length * 14;
  score += conflicts.filter((c) => c.severity === 'Medium').length * 6;

  score = Math.min(100, Math.max(0, score));

  let band: 'Low Risk' | 'Moderate Risk' | 'High Risk' | 'Critical Risk' =
    'Low Risk';
  if (score >= 70) band = 'Critical Risk';
  else if (score >= 45) band = 'High Risk';
  else if (score >= 22) band = 'Moderate Risk';

  return { score, band, activeHigh, activeMedium, activeLow };
}
