import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  Plus,
  Search,
  Trash2,
  Check,
  X,
} from 'lucide-react';
import type { PriorityLevel, TaskStatus, TimelineItem } from '../types/event.ts';
import {
  detectScheduleConflicts,
  formatDisplayTime,
  parseTimeToMinutes,
} from '../utils/eventMetrics.ts';

interface TimelineSectionProps {
  timeline: TimelineItem[];
  onChangeTimeline: (next: TimelineItem[]) => void;
}

export function TimelineSection({
  timeline,
  onChangeTimeline,
}: TimelineSectionProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>('All');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<TimelineItem | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState<Omit<TimelineItem, 'id'>>({
    activity: '',
    startTime: '14:00',
    endTime: '15:00',
    responsibleTeam: 'Event Team',
    priority: 'Medium',
    status: 'Pending',
    notes: '',
  });
  const [addError, setAddError] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const conflicts = useMemo(() => detectScheduleConflicts(timeline), [timeline]);
  const conflictingIds = useMemo(() => {
    const set = new Set<string>();
    conflicts.forEach((c) => {
      set.add(c.activityAId);
      set.add(c.activityBId);
    });
    return set;
  }, [conflicts]);

  const sortedAndFiltered = useMemo(() => {
    return [...timeline]
      .sort((a, b) => {
        const minA = parseTimeToMinutes(a.startTime) ?? 0;
        const minB = parseTimeToMinutes(b.startTime) ?? 0;
        return minA - minB;
      })
      .filter((item) => {
        if (statusFilter !== 'All' && item.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            item.activity.toLowerCase().includes(q) ||
            item.responsibleTeam.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [timeline, statusFilter, search]);

  const toggleComplete = (id: string) => {
    onChangeTimeline(
      timeline.map((item) =>
        item.id === id
          ? {
              ...item,
              status: item.status === 'Completed' ? 'Pending' : 'Completed',
            }
          : item
      )
    );
  };

  const startEdit = (item: TimelineItem) => {
    setEditingId(item.id);
    setEditError(null);
    setDraft({ ...item });
  };

  const saveEdit = () => {
    if (!draft) return;
    if (!draft.activity.trim()) {
      setEditError('Please enter an activity name.');
      return;
    }
    const startMins = parseTimeToMinutes(draft.startTime);
    const endMins = parseTimeToMinutes(draft.endTime);
    if (startMins === null || endMins === null || endMins <= startMins) {
      setEditError('End time must be later than start time.');
      return;
    }
    setEditError(null);
    onChangeTimeline(
      timeline.map((item) =>
        item.id === draft.id
          ? {
              ...draft,
              activity: draft.activity.trim(),
              responsibleTeam: draft.responsibleTeam.trim() || 'Event Team',
            }
          : item
      )
    );
    setEditingId(null);
    setDraft(null);
  };

  const deleteItem = (id: string) => {
    onChangeTimeline(timeline.filter((item) => item.id !== id));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.activity.trim()) {
      setAddError('Please enter an activity name.');
      return;
    }
    if (!newItem.startTime || !newItem.endTime) {
      setAddError('Please choose start and end times.');
      return;
    }
    const startMins = parseTimeToMinutes(newItem.startTime);
    const endMins = parseTimeToMinutes(newItem.endTime);
    if (startMins === null || endMins === null || endMins <= startMins) {
      setAddError('End time must be later than start time.');
      return;
    }
    setAddError(null);
    const created: TimelineItem = {
      ...newItem,
      id: `TL-${Date.now().toString().slice(-4)}`,
      activity: newItem.activity.trim(),
      responsibleTeam: newItem.responsibleTeam.trim() || 'Event Team',
    };
    onChangeTimeline([...timeline, created]);
    setNewItem({
      activity: '',
      startTime: '15:00',
      endTime: '16:00',
      responsibleTeam: 'Event Team',
      priority: 'Medium',
      status: 'Pending',
      notes: '',
    });
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EFE2CA]">
        <div>
          <h2 className="text-2xl font-extrabold text-[#30252B] tracking-tight">
            Event Schedule
          </h2>
          <p className="mt-1 text-sm text-[#695660]">
            <span className="font-mono tabular-nums font-semibold text-[#30252B]">
              {timeline.length}
            </span>{' '}
            activities planned ·{' '}
            {conflicts.length === 0 ? (
              <span className="text-[#15803D] font-semibold">
                No overlapping timings
              </span>
            ) : (
              <span className="text-[#BE123C] font-semibold">
                {conflicts.length} timing clash(es) found
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-[#30252B] bg-[#FFD84D] hover:bg-[#F5C726] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Activity
        </button>
      </div>

      {/* Live Conflict Detection Alert */}
      {conflicts.length > 0 && (
        <div className="p-4 rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#BE123C]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Timing Clashes Detected ({conflicts.length})
          </div>
          <div className="space-y-2">
            {conflicts.map((c) => (
              <div
                key={c.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-white border border-[#FECDD3] rounded-xl px-3.5 py-2.5"
              >
                <div className="text-[#30252B]">
                  <strong>{c.activityA}</strong>
                  {c.activityAId !== c.activityBId && (
                    <>
                      {' '}
                      overlaps with <strong>{c.activityB}</strong>
                    </>
                  )}{' '}
                  <span className="text-[#695660]">— {c.reason}</span>
                </div>
                <div className="flex items-center gap-2 font-mono tabular-nums whitespace-nowrap shrink-0">
                  <span className="text-[#BE123C] font-semibold">{c.overlapWindow}</span>
                  <span className="text-[#D4B8C4]">·</span>
                  <span
                    className={
                      c.severity === 'High'
                        ? 'text-[#BE123C] font-bold'
                        : 'text-[#B45309] font-semibold'
                    }
                  >
                    {c.severity} Priority
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Activity Panel */}
      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="p-5 rounded-2xl bg-[#FCE8F0]/65 border border-[#F4A6C1] space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#30252B]">Add New Schedule Activity</h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-[#695660] hover:text-[#30252B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <input
              type="text"
              placeholder="Activity name (e.g., Welcome Speech)"
              value={newItem.activity}
              onChange={(e) => setNewItem({ ...newItem, activity: e.target.value })}
              className="md:col-span-2 px-3.5 py-2 text-xs bg-white border border-[#E6CFD9] rounded-xl text-[#30252B] placeholder-[#9B8791] focus:outline-none focus:border-[#E85D91]"
            />
            <input
              type="time"
              value={newItem.startTime}
              onChange={(e) => setNewItem({ ...newItem, startTime: e.target.value })}
              aria-label="Start time"
              className="px-3 py-2 text-xs font-mono bg-white border border-[#E6CFD9] rounded-xl text-[#30252B]"
            />
            <input
              type="time"
              value={newItem.endTime}
              onChange={(e) => setNewItem({ ...newItem, endTime: e.target.value })}
              aria-label="End time"
              className="px-3 py-2 text-xs font-mono bg-white border border-[#E6CFD9] rounded-xl text-[#30252B]"
            />
            <input
              type="text"
              placeholder="Responsible team"
              value={newItem.responsibleTeam}
              onChange={(e) =>
                setNewItem({ ...newItem, responsibleTeam: e.target.value })
              }
              className="px-3 py-2 text-xs bg-white border border-[#E6CFD9] rounded-xl text-[#30252B]"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <select
                value={newItem.priority}
                onChange={(e) =>
                  setNewItem({ ...newItem, priority: e.target.value as PriorityLevel })
                }
                className="px-3 py-1.5 text-xs bg-white border border-[#E6CFD9] rounded-xl text-[#30252B]"
              >
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
              {addError && <span className="text-xs font-medium text-[#BE123C]">{addError}</span>}
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-[#E85D91] hover:bg-[#D54A80] rounded-xl cursor-pointer"
            >
              Add to Schedule
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-white border border-[#EFE2CA] rounded-xl w-fit">
          {(['All', 'Pending', 'In Progress', 'Completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab
                  ? 'bg-[#FCE8F0] text-[#30252B]'
                  : 'text-[#695660] hover:text-[#30252B]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[#8A7580] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search activity or team..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#EFE2CA] rounded-xl text-[#30252B] placeholder-[#9B8791] focus:outline-none focus:border-[#E85D91]"
          />
        </div>
      </div>

      {/* Schedule List */}
      <div className="rounded-2xl bg-white border border-[#EFE2CA] overflow-hidden">
        {sortedAndFiltered.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#695660]">
            No activities match your current filter.
          </div>
        ) : (
          <div className="divide-y divide-[#F3E9D8]">
            {sortedAndFiltered.map((item) => {
              const isConflict = conflictingIds.has(item.id);
              const isEditing = editingId === item.id && draft;

              if (isEditing) {
                return (
                  <div key={item.id} className="p-4 bg-[#FFF8E8] space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-6 gap-2.5">
                      <input
                        type="text"
                        value={draft.activity}
                        onChange={(e) => setDraft({ ...draft, activity: e.target.value })}
                        className="md:col-span-2 px-3 py-1.5 text-xs bg-white border border-[#E6CFD9] rounded-lg text-[#30252B]"
                      />
                      <input
                        type="time"
                        value={draft.startTime}
                        onChange={(e) => setDraft({ ...draft, startTime: e.target.value })}
                        className="px-2.5 py-1.5 text-xs font-mono bg-white border border-[#E6CFD9] rounded-lg text-[#30252B]"
                      />
                      <input
                        type="time"
                        value={draft.endTime}
                        onChange={(e) => setDraft({ ...draft, endTime: e.target.value })}
                        className="px-2.5 py-1.5 text-xs font-mono bg-white border border-[#E6CFD9] rounded-lg text-[#30252B]"
                      />
                      <input
                        type="text"
                        value={draft.responsibleTeam}
                        onChange={(e) =>
                          setDraft({ ...draft, responsibleTeam: e.target.value })
                        }
                        className="px-3 py-1.5 text-xs bg-white border border-[#E6CFD9] rounded-lg text-[#30252B]"
                      />
                      <select
                        value={draft.priority}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            priority: e.target.value as PriorityLevel,
                          })
                        }
                        className="px-2.5 py-1.5 text-xs bg-white border border-[#E6CFD9] rounded-lg text-[#30252B]"
                      >
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                      </select>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        {editError && (
                          <span className="text-xs font-medium text-[#BE123C]">
                            {editError}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditError(null);
                            setDraft(null);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#695660] bg-white border border-[#EFE2CA] rounded-lg cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={saveEdit}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className={`flex flex-col md:flex-row md:items-center justify-between gap-3 px-5 py-4 transition-colors ${
                    isConflict
                      ? 'bg-[#FFF1F2]/70 hover:bg-[#FFF1F2]'
                      : 'hover:bg-[#FFF8E8]/60'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleComplete(item.id)}
                      aria-label={`Mark ${item.activity} as ${
                        item.status === 'Completed' ? 'pending' : 'completed'
                      }`}
                      className="mt-0.5 text-[#8A7580] hover:text-[#15803D] transition-colors cursor-pointer shrink-0"
                    >
                      {item.status === 'Completed' ? (
                        <CheckCircle2 className="w-5 h-5 text-[#15803D]" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-bold ${
                            item.status === 'Completed'
                              ? 'line-through text-[#8A7580]'
                              : 'text-[#30252B]'
                          }`}
                        >
                          {item.activity}
                        </span>
                        {isConflict && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#BE123C]">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Overlap
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#695660]">
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#C83E74]">
                          <Clock className="w-3 h-3" />
                          {formatDisplayTime(item.startTime)} – {formatDisplayTime(item.endTime)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#30252B]">{item.responsibleTeam}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            item.priority === 'High'
                              ? 'text-[#BE123C] font-semibold'
                              : item.priority === 'Medium'
                              ? 'text-[#B45309] font-medium'
                              : 'text-[#695660]'
                          }
                        >
                          {item.priority} Priority
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.status}</span>
                      </div>

                      {item.notes && (
                        <p className="mt-1 text-xs text-[#695660]">{item.notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 self-end md:self-center shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      aria-label={`Edit ${item.activity}`}
                      className="p-2 text-[#695660] hover:text-[#30252B] hover:bg-[#FCE8F0] rounded-lg transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteItem(item.id)}
                      aria-label={`Delete ${item.activity}`}
                      className="p-2 text-[#695660] hover:text-[#BE123C] hover:bg-[#FFF1F2] rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
