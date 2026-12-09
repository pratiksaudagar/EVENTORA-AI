import React, { useMemo, useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  Scissors,
  Sliders,
  RefreshCw,
} from 'lucide-react';
import type { BudgetCategoryItem } from '../types/event.ts';
import {
  calculateBudgetSummary,
  formatINR,
  optimizeBudgetToCap,
} from '../utils/eventMetrics.ts';

interface BudgetSectionProps {
  totalBudget: number;
  guestCount: number;
  categories: BudgetCategoryItem[];
  isRunning: boolean;
  onChangeCategories: (next: BudgetCategoryItem[]) => void;
  onChangeTotalBudget: (nextTotal: number) => void;
  onReviseWithAgents: (newBudget: number) => void;
}

// Event-Poster Pink & Yellow Chart Palette
const POSTER_CHART_COLORS = [
  '#E85D91', // Deep Pink
  '#FFD84D', // Sunshine Yellow
  '#F4A6C1', // Primary Pink
  '#F5B82E', // Warm Gold
  '#C83E74', // Berry Pink
  '#FFE585', // Soft Lemon
  '#D9779B', // Dusty Rose
  '#A67C8E', // Muted Plum
];

export function BudgetSection({
  totalBudget,
  guestCount,
  categories,
  isRunning,
  onChangeCategories,
  onChangeTotalBudget,
  onReviseWithAgents,
}: BudgetSectionProps) {
  const [budgetDraft, setBudgetDraft] = useState(String(totalBudget));

  useEffect(() => {
    setBudgetDraft(String(totalBudget));
  }, [totalBudget]);

  const summary = useMemo(
    () => calculateBudgetSummary(totalBudget, categories, guestCount),
    [totalBudget, categories, guestCount]
  );

  const barData = useMemo(
    () =>
      categories.map((c) => ({
        name:
          c.category === 'Food and Catering'
            ? 'Food'
            : c.category === 'Emergency Reserve'
            ? 'Emergency'
            : c.category === 'Transportation'
            ? 'Transport'
            : c.category === 'Miscellaneous'
            ? 'Misc'
            : c.category,
        Allocated: c.allocated,
        Estimated: c.estimated,
      })),
    [categories]
  );

  const pieData = useMemo(
    () =>
      categories
        .filter((c) => c.estimated > 0)
        .map((c) => ({
          name: c.category,
          value: c.estimated,
        })),
    [categories]
  );

  const handleCategoryChange = (
    idx: number,
    field: 'allocated' | 'estimated',
    rawVal: string
  ) => {
    const num = Math.max(0, Math.round(Number(rawVal) || 0));
    const updated = categories.map((item, i) =>
      i === idx ? { ...item, [field]: num } : item
    );
    onChangeCategories(updated);
  };

  const handleAutoOptimize = () => {
    const optimized = optimizeBudgetToCap(categories, totalBudget);
    onChangeCategories(optimized);
  };

  const applyBudgetUpdate = (triggerAgents: boolean) => {
    const parsed = Math.max(1000, Math.round(Number(budgetDraft) || 0));
    if (triggerAgents) {
      onReviseWithAgents(parsed);
    } else {
      onChangeTotalBudget(parsed);
    }
  };

  if (categories.length === 0) {
    return (
      <div className="p-10 rounded-2xl bg-white border border-[#EFE2CA] text-center space-y-3">
        <Sliders className="w-8 h-8 text-[#E85D91] mx-auto" />
        <h2 className="text-lg font-bold text-[#30252B]">No Budget Breakdown Yet</h2>
        <p className="text-sm text-[#695660] max-w-md mx-auto">
          Run the three AI agents to automatically split your {formatINR(totalBudget)} budget across categories and unlock live charts.
        </p>
        <button
          type="button"
          disabled={isRunning}
          onClick={() => onReviseWithAgents(totalBudget)}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-[#30252B] bg-[#FFD84D] hover:bg-[#F5C726] rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
        >
          Generate Budget Plan
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#EFE2CA]">
        <div>
          <h2 className="text-2xl font-extrabold text-[#30252B] tracking-tight">
            Budget Planner
          </h2>
          <p className="mt-1 text-sm text-[#695660]">
            Adjust your total budget or edit any category below—every chart, total, and balance updates instantly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {totalBudget > 30000 && (
            <button
              type="button"
              disabled={isRunning}
              onClick={() => onReviseWithAgents(30000)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#30252B] bg-[#FFD84D] hover:bg-[#F5C726] rounded-xl transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer shadow-xs"
            >
              <Scissors className="w-3.5 h-3.5" />
              Cut to ₹30,000 & Ask AI Agents
            </button>
          )}
          <button
            type="button"
            onClick={handleAutoOptimize}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#E85D91] hover:bg-[#D54A80] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <Sliders className="w-3.5 h-3.5" />
            Auto-Balance Budget
          </button>
        </div>
      </div>

      {/* Overrun / Balanced Status Banner */}
      {summary.isOverBudget ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-[#FFF1F2] border border-[#FECDD3]">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#BE123C] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-[#9F1239]">
                Over Budget by{' '}
                <span className="font-mono tabular-nums">
                  {formatINR(summary.overrunAmount)}
                </span>
              </h3>
              <p className="mt-1 text-xs text-[#BE123C]">
                Your estimated expenses ({formatINR(summary.estimatedExpenses)}) or allocations ({formatINR(summary.allocatedBudget)}) exceed your total budget of {formatINR(summary.totalBudget)}. Click &quot;Fit to Budget&quot; or ask the AI agents to revise.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleAutoOptimize}
              className="px-3.5 py-2 text-xs font-bold text-white bg-[#BE123C] hover:bg-[#9F1239] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              Fit to {formatINR(totalBudget)}
            </button>
            <button
              type="button"
              disabled={isRunning}
              onClick={() => onReviseWithAgents(totalBudget)}
              className="px-3.5 py-2 text-xs font-bold text-[#30252B] bg-[#FFD84D] hover:bg-[#F5C726] rounded-xl whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
            >
              Ask AI Agents
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#15803D]">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              <strong>{summary.budgetStatus} Budget:</strong> All planned expenses fit comfortably within your {formatINR(summary.totalBudget)} limit.
            </span>
          </div>
          <span className="font-mono tabular-nums font-bold whitespace-nowrap shrink-0">
            {formatINR(summary.costPerGuest)} / guest
          </span>
        </div>
      )}

      {/* 4 Clear Financial Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#FCE8F0]/70 border border-[#F4A6C1]">
          <div className="text-xs font-semibold text-[#C83E74]">Total Budget</div>
          <div className="mt-2 text-2xl font-extrabold font-mono tabular-nums text-[#30252B]">
            {formatINR(summary.totalBudget)}
          </div>
          <div className="mt-3 flex items-center gap-1.5">
            <input
              type="number"
              min={1000}
              step={1000}
              value={budgetDraft}
              onChange={(e) => setBudgetDraft(e.target.value)}
              aria-label="Edit total budget in INR"
              className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-[#E6CFD9] rounded-lg text-[#30252B] focus:outline-none focus:border-[#E85D91]"
            />
            <button
              type="button"
              onClick={() => applyBudgetUpdate(false)}
              className="px-2.5 py-1.5 text-xs font-bold text-[#30252B] bg-white hover:bg-[#FFF8E8] border border-[#E6CFD9] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              Update
            </button>
            <button
              type="button"
              disabled={isRunning}
              onClick={() => applyBudgetUpdate(true)}
              title="Update total budget and re-run AI agents"
              className="p-1.5 text-white bg-[#E85D91] hover:bg-[#D54A80] rounded-lg disabled:opacity-50 cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#EFE2CA]">
          <div className="text-xs font-semibold text-[#695660]">Allocated Amount</div>
          <div
            className={`mt-2 text-2xl font-extrabold font-mono tabular-nums ${
              summary.allocatedBudget > summary.totalBudget
                ? 'text-[#BE123C]'
                : 'text-[#30252B]'
            }`}
          >
            {formatINR(summary.allocatedBudget)}
          </div>
          <div className="mt-2 text-xs font-mono tabular-nums text-[#695660]">
            {summary.totalBudget > 0
              ? `${Math.round((summary.allocatedBudget / summary.totalBudget) * 100)}% of total budget`
              : '0%'}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#FFF6D1]/80 border border-[#FFD84D]">
          <div className="text-xs font-semibold text-[#9A5B00]">Estimated Expenses</div>
          <div
            className={`mt-2 text-2xl font-extrabold font-mono tabular-nums ${
              summary.estimatedExpenses > summary.totalBudget
                ? 'text-[#BE123C]'
                : 'text-[#30252B]'
            }`}
          >
            {formatINR(summary.estimatedExpenses)}
          </div>
          <div className="mt-2 text-xs font-mono tabular-nums text-[#5C4A54]">
            {formatINR(summary.costPerGuest)} per guest ({guestCount} guests)
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#EFE2CA]">
          <div className="text-xs font-semibold text-[#695660]">
            {summary.remainingBalance < 0 ? 'Budget Shortfall' : 'Remaining Balance'}
          </div>
          <div
            className={`mt-2 text-2xl font-extrabold font-mono tabular-nums ${
              summary.remainingBalance < 0
                ? 'text-[#BE123C]'
                : summary.budgetStatus === 'Tight'
                ? 'text-[#B45309]'
                : 'text-[#15803D]'
            }`}
          >
            {formatINR(summary.remainingBalance)}
          </div>
          <div className="mt-2 text-xs text-[#695660]">
            Status: <strong className="text-[#30252B]">{summary.budgetStatus}</strong>
          </div>
        </div>
      </div>

      {/* Pink & Yellow Interactive Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <div className="xl:col-span-3 p-5 rounded-2xl bg-white border border-[#EFE2CA]">
          <h3 className="text-sm font-bold text-[#30252B]">
            Allocated vs. Estimated Spend (INR)
          </h3>
          <p className="text-xs text-[#695660] mt-0.5 mb-4">
            Compare planned allocations (Pink) against estimated costs (Yellow).
          </p>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={barData} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3E9D8" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#695660', fontSize: 11 }}
                  axisLine={{ stroke: '#EFE2CA' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#695660', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#F4A6C1',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#30252B',
                  }}
                  formatter={(value: unknown) => formatINR(Number(value) || 0)}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#30252B' }} />
                <Bar dataKey="Allocated" fill="#E85D91" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Estimated" fill="#FFD84D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-2 p-5 rounded-2xl bg-white border border-[#EFE2CA]">
          <h3 className="text-sm font-bold text-[#30252B]">
            Where Your Budget Goes
          </h3>
          <p className="text-xs text-[#695660] mt-0.5 mb-4">
            Share of estimated expenses across categories.
          </p>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="44%"
                  innerRadius={56}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {pieData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={POSTER_CHART_COLORS[idx % POSTER_CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#F4A6C1',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#30252B',
                  }}
                  formatter={(value: unknown) => formatINR(Number(value) || 0)}
                />
                <Legend
                  wrapperStyle={{ fontSize: '11px', color: '#30252B' }}
                  iconType="circle"
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Easy-to-Understand Editable Expense Breakdown */}
      <div className="rounded-2xl bg-white border border-[#EFE2CA] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFE2CA] bg-[#FFF8E8]/60 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#30252B]">
              Category-by-Category Expense Breakdown
            </h3>
            <p className="text-xs text-[#695660] mt-0.5">
              Click any amount to edit it—totals and charts recalculate immediately.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#695660]">
            {categories.length} categories
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EFE2CA] text-xs text-[#695660] bg-[#FFF8E8]/40">
                <th className="py-3 px-5 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold text-right">Allocated (₹)</th>
                <th className="py-3 px-4 font-semibold text-right">Estimated (₹)</th>
                <th className="py-3 px-4 font-semibold text-right">Difference</th>
                <th className="py-3 px-5 font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3E9D8] text-xs">
              {categories.map((cat, idx) => {
                const diff = cat.allocated - cat.estimated;
                return (
                  <tr key={cat.category} className="hover:bg-[#FFF8E8]/50">
                    <td className="py-3 px-5 font-bold text-[#30252B] whitespace-nowrap">
                      {cat.category}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <input
                        type="number"
                        min={0}
                        step={500}
                        value={cat.allocated}
                        onChange={(e) =>
                          handleCategoryChange(idx, 'allocated', e.target.value)
                        }
                        aria-label={`${cat.category} allocated INR`}
                        className="w-28 text-right px-2.5 py-1.5 font-mono tabular-nums bg-[#FFF8E8]/70 border border-[#E6CFD9] rounded-lg text-[#30252B] focus:outline-none focus:border-[#E85D91]"
                      />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <input
                        type="number"
                        min={0}
                        step={500}
                        value={cat.estimated}
                        onChange={(e) =>
                          handleCategoryChange(idx, 'estimated', e.target.value)
                        }
                        aria-label={`${cat.category} estimated INR`}
                        className="w-28 text-right px-2.5 py-1.5 font-mono tabular-nums bg-[#FFF8E8]/70 border border-[#E6CFD9] rounded-lg text-[#30252B] focus:outline-none focus:border-[#E85D91]"
                      />
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap font-semibold ${
                        diff < 0 ? 'text-[#BE123C]' : 'text-[#15803D]'
                      }`}
                    >
                      {diff < 0 ? formatINR(diff) : `+${formatINR(diff)}`}
                    </td>
                    <td className="py-3 px-5 text-[#695660] min-w-[220px]">
                      {cat.notes}
                    </td>
                  </tr>
                );
              })}
              <tr className="bg-[#FCE8F0]/60 font-bold text-xs border-t border-[#F4A6C1]">
                <td className="py-3.5 px-5 text-[#30252B]">Total</td>
                <td
                  className={`py-3.5 px-4 text-right font-mono tabular-nums ${
                    summary.allocatedBudget > summary.totalBudget
                      ? 'text-[#BE123C]'
                      : 'text-[#30252B]'
                  }`}
                >
                  {formatINR(summary.allocatedBudget)}
                </td>
                <td
                  className={`py-3.5 px-4 text-right font-mono tabular-nums ${
                    summary.estimatedExpenses > summary.totalBudget
                      ? 'text-[#BE123C]'
                      : 'text-[#C83E74]'
                  }`}
                >
                  {formatINR(summary.estimatedExpenses)}
                </td>
                <td
                  className={`py-3.5 px-4 text-right font-mono tabular-nums ${
                    summary.remainingBalance < 0 ? 'text-[#BE123C]' : 'text-[#15803D]'
                  }`}
                >
                  {formatINR(summary.remainingBalance)}
                </td>
                <td className="py-3.5 px-5 text-[#30252B]">
                  Limit: {formatINR(summary.totalBudget)} ·{' '}
                  <span
                    className={
                      summary.isOverBudget ? 'text-[#BE123C]' : 'text-[#15803D]'
                    }
                  >
                    {summary.budgetStatus}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
