import React, { useMemo, useState } from 'react';
import {
  Calendar,
  MapPin,
  Users,
  IndianRupee,
  Clock,
  Edit3,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  ArrowUpDown,
  X,
} from 'lucide-react';
import type {
  EventInput,
  MastermindOutput,
  PriorityLevel,
  TaskChecklistItem,
  TaskStatus,
  WorkhorseOutput,
} from '../types/event.ts';
import { formatINR } from '../utils/eventMetrics.ts';

interface MyEventSectionProps {
  eventInput: EventInput;
  strategy: MastermindOutput | null;
  execution: WorkhorseOutput | null;
  onOpenWizard: () => void;
  onChangeTasks: (next: TaskChecklistItem[]) => void;
}

const PRIORITY_WEIGHT: Record<PriorityLevel, number> = {
  High: 3,
  Medium: 2,
  Low: 1,
};

export function MyEventSection({
  eventInput,
  strategy,
  execution,
  onOpenWizard,
  onChangeTasks,
}: MyEventSectionProps) {
  const tasks = execution?.tasks ?? [];
  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>('All');
  const [smartSort, setSmartSort] = useState(true);
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    category: 'Logistics',
    assignee: 'Coordinator',
    dueLabel: '3 days before event',
    priority: 'High' as PriorityLevel,
  });

  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const pct = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const displayedTasks = useMemo(() => {
    const filtered = tasks.filter((t) =>
      statusFilter === 'All' ? true : t.status === statusFilter
    );
    if (!smartSort) return filtered;
    return [...filtered].sort((a, b) => {
      const doneA = a.status === 'Completed' ? 1 : 0;
      const doneB = b.status === 'Completed' ? 1 : 0;
      if (doneA !== doneB) return doneA - doneB;
      return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
    });
  }, [tasks, statusFilter, smartSort]);

  const toggleTask = (id: string) => {
    onChangeTasks(
      tasks.map((t) =>
        t.id === id
          ? { ...t, status: t.status === 'Completed' ? 'Pending' : 'Completed' }
          : t
      )
    );
  };

  const updateTaskStatus = (id: string, status: TaskStatus) => {
    onChangeTasks(tasks.map((t) => (t.id === id ? { ...t, status } : t)));
  };

  const deleteTask = (id: string) => {
    onChangeTasks(tasks.filter((t) => t.id !== id));
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    const created: TaskChecklistItem = {
      id: `TK-${Date.now().toString().slice(-4)}`,
      title: newTask.title.trim(),
      category: newTask.category.trim() || 'Logistics',
      assignee: newTask.assignee.trim() || 'Coordinator',
      dueLabel: newTask.dueLabel.trim() || 'Before event',
      priority: newTask.priority,
      status: 'Pending',
    };
    onChangeTasks([created, ...tasks]);
    setNewTask({
      title: '',
      category: 'Logistics',
      assignee: 'Coordinator',
      dueLabel: '3 days before event',
      priority: 'High',
    });
    setShowAddTask(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EFE2CA]">
        <div>
          <h2 className="text-2xl font-extrabold text-[#30252B] tracking-tight">
            My Event & Checklist
          </h2>
          <p className="mt-1 text-sm text-[#695660]">
            Your event profile, Mastermind&apos;s roadmap, team roles, and interactive task checklist in one place.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenWizard}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-[#30252B] bg-[#FFD84D] hover:bg-[#F5C726] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
        >
          <Edit3 className="w-3.5 h-3.5" />
          Edit Event Details
        </button>
      </div>

      {/* Event Details Summary Card */}
      <div className="p-6 rounded-2xl bg-white border border-[#F0D5E0]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-[#C83E74]">{eventInput.eventType}</p>
            <h3 className="mt-1 text-xl font-extrabold text-[#30252B]">
              {eventInput.eventName}
            </h3>
            <p className="mt-1 text-sm text-[#695660]">
              Theme: <span className="font-medium text-[#30252B]">{eventInput.eventTheme || 'Standard'}</span>
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#695660]">Total Budget</div>
            <div className="text-xl font-extrabold font-mono tabular-nums text-[#E85D91]">
              {formatINR(eventInput.totalBudget)}
            </div>
          </div>
        </div>

        <div className="mt-5 pt-5 border-t border-[#F3E9D8] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="flex items-center gap-2.5 text-[#30252B]">
            <Calendar className="w-4 h-4 text-[#E85D91] shrink-0" />
            <div>
              <div className="text-[#695660]">Date</div>
              <div className="font-semibold font-mono">{eventInput.eventDate}</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 text-[#30252B]">
            <Clock className="w-4 h-4 text-[#E85D91] shrink-0" />
            <div>
              <div className="text-[#695660]">Duration</div>
              <div className="font-semibold">{eventInput.eventDuration}</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 text-[#30252B]">
            <MapPin className="w-4 h-4 text-[#E85D91] shrink-0" />
            <div>
              <div className="text-[#695660]">Location</div>
              <div className="font-semibold">{eventInput.eventLocation}</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 text-[#30252B]">
            <Users className="w-4 h-4 text-[#E85D91] shrink-0" />
            <div>
              <div className="text-[#695660]">Expected Guests</div>
              <div className="font-semibold font-mono tabular-nums">
                {eventInput.guestCount.toLocaleString('en-IN')} ({formatINR(Math.round(eventInput.totalBudget / Math.max(1, eventInput.guestCount)))}/guest)
              </div>
            </div>
          </div>
        </div>

        {eventInput.additionalRequirements && (
          <div className="mt-4 pt-4 border-t border-[#F3E9D8] text-xs text-[#5C4A54]">
            <strong className="text-[#30252B]">Special Requirements: </strong>
            {eventInput.additionalRequirements}
          </div>
        )}
      </div>

      {/* Interactive Task Checklist */}
      <div className="rounded-2xl bg-white border border-[#EFE2CA] overflow-hidden">
        <div className="p-5 border-b border-[#EFE2CA] bg-[#FFF8E8]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#30252B]">
              Event Task Checklist
            </h3>
            <p className="text-xs text-[#695660] mt-0.5">
              <span className="font-mono tabular-nums font-semibold text-[#30252B]">
                {completedTasks}/{tasks.length}
              </span>{' '}
              tasks completed (<span className="font-mono">{pct}%</span>)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSmartSort((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                smartSort
                  ? 'bg-[#FCE8F0] border-[#F4A6C1] text-[#30252B]'
                  : 'bg-white border-[#EFE2CA] text-[#695660]'
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#E85D91]" />
              Priority Sort: {smartSort ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={() => setShowAddTask((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-[#E85D91] hover:bg-[#D54A80] rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Task
            </button>
          </div>
        </div>

        {/* Progress Strip */}
        <div className="px-5 py-3 bg-white border-b border-[#F3E9D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#FFF8E8] border border-[#EFE2CA] rounded-lg w-fit">
            {(['All', 'Pending', 'In Progress', 'Completed'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-white text-[#30252B] shadow-xs'
                    : 'text-[#695660] hover:text-[#30252B]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="w-full sm:w-52 h-2 rounded-full bg-[#FCE8F0] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#E85D91] to-[#FFD84D] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Add Task Form */}
        {showAddTask && (
          <form
            onSubmit={handleAddTask}
            className="p-5 bg-[#FCE8F0]/50 border-b border-[#F0D5E0] space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#30252B]">New Task</span>
              <button
                type="button"
                onClick={() => setShowAddTask(false)}
                className="text-[#695660] hover:text-[#30252B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input
                type="text"
                placeholder="What needs to be done?"
                value={newTask.title}
                onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                className="sm:col-span-2 px-3 py-2 text-xs bg-white border border-[#E6CFD9] rounded-lg text-[#30252B] focus:outline-none focus:border-[#E85D91]"
              />
              <input
                type="text"
                placeholder="Assigned to"
                value={newTask.assignee}
                onChange={(e) => setNewTask({ ...newTask, assignee: e.target.value })}
                className="px-3 py-2 text-xs bg-white border border-[#E6CFD9] rounded-lg text-[#30252B]"
              />
              <select
                value={newTask.priority}
                onChange={(e) =>
                  setNewTask({ ...newTask, priority: e.target.value as PriorityLevel })
                }
                className="px-3 py-2 text-xs bg-white border border-[#E6CFD9] rounded-lg text-[#30252B]"
              >
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold text-[#30252B] bg-[#FFD84D] hover:bg-[#F5C726] rounded-lg cursor-pointer"
              >
                Save Task
              </button>
            </div>
          </form>
        )}

        {/* Checklist Rows */}
        {displayedTasks.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#695660]">
            No tasks match this filter yet.
          </div>
        ) : (
          <div className="divide-y divide-[#F3E9D8]">
            {displayedTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#FFF8E8]/50 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    aria-label={`Toggle ${task.title}`}
                    className="mt-0.5 text-[#8A7580] hover:text-[#15803D] cursor-pointer shrink-0"
                  >
                    {task.status === 'Completed' ? (
                      <CheckCircle2 className="w-5 h-5 text-[#15803D]" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-semibold ${
                        task.status === 'Completed'
                          ? 'line-through text-[#8A7580]'
                          : 'text-[#30252B]'
                      }`}
                    >
                      {task.title}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#695660]">
                      <span>{task.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>Owner: {task.assignee}</span>
                      <span aria-hidden="true">·</span>
                      <span>{task.dueLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          task.priority === 'High'
                            ? 'text-[#BE123C] font-semibold'
                            : task.priority === 'Medium'
                            ? 'text-[#B45309] font-medium'
                            : 'text-[#695660]'
                        }
                      >
                        {task.priority} Priority
                      </span>
                      {typeof task.estimatedCost === 'number' && task.estimatedCost > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-[#C83E74]">
                            {formatINR(task.estimatedCost)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <select
                    value={task.status}
                    onChange={(e) =>
                      updateTaskStatus(task.id, e.target.value as TaskStatus)
                    }
                    className="px-2.5 py-1.5 text-xs bg-[#FFF8E8] border border-[#EFE2CA] rounded-lg text-[#30252B]"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => deleteTask(task.id)}
                    aria-label={`Delete ${task.title}`}
                    className="p-1.5 text-[#8A7580] hover:text-[#BE123C] hover:bg-[#FFF1F2] rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mastermind Roadmap & Team Roles */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {strategy && (
          <div className="p-6 rounded-2xl bg-[#FCE8F0]/60 border border-[#F4A6C1] space-y-4">
            <h3 className="text-base font-bold text-[#30252B]">
              Mastermind Strategic Roadmap
            </h3>
            <p className="text-xs text-[#5C4A54] leading-relaxed">
              {strategy.executiveSummary}
            </p>
            <div className="space-y-2.5">
              {strategy.strategicTasks.map((st, idx) => (
                <div
                  key={st.id}
                  className="p-3 rounded-xl bg-white border border-[#F0D5E0] text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#30252B]">
                      0{idx + 1}. {st.title}
                    </span>
                    <span className="text-[#C83E74] font-semibold whitespace-nowrap shrink-0">
                      {st.phase}
                    </span>
                  </div>
                  <p className="mt-1 text-[#695660]">{st.rationale}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {execution && (
          <div className="p-6 rounded-2xl bg-[#FFF6D1]/75 border border-[#FFD84D] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#30252B]">
                Suggested Team & Volunteers
              </h3>
              <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[#30252B]">
                <IndianRupee className="w-3.5 h-3.5 text-[#B45309]" />
                {execution.resourceAllocation.reduce((s, r) => s + r.headcount, 0)} people total
              </span>
            </div>
            <div className="space-y-2.5">
              {execution.resourceAllocation.map((res, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-white border border-[#EFE2CA] flex items-start justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#30252B]">{res.role}</div>
                    <p className="mt-0.5 text-[#695660]">{res.responsibility}</p>
                  </div>
                  <span className="font-mono tabular-nums font-bold text-[#C83E74] whitespace-nowrap shrink-0">
                    {res.headcount} ppl
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
