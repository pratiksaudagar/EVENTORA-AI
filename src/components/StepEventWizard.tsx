import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Check,
  X,
  AlertCircle,
  Edit2,
} from 'lucide-react';
import type { EventInput, EventType } from '../types/event.ts';
import { EVENT_TYPES, SAMPLE_TECH_FEST_INPUT } from '../types/event.ts';
import { formatINR } from '../utils/eventMetrics.ts';

interface StepEventWizardProps {
  initialValue: EventInput;
  isModal: boolean;
  isRunning: boolean;
  onSubmit: (data: EventInput) => void;
  onCancel?: () => void;
}

const STEPS = [
  { id: 1, title: 'Basic Details', subtitle: 'Name, type, and theme' },
  { id: 2, title: 'Guests & Budget', subtitle: 'Headcount and INR limit' },
  { id: 3, title: 'Date & Venue', subtitle: 'When and where' },
  { id: 4, title: 'Extra Needs', subtitle: 'Special notes or tracks' },
  { id: 5, title: 'Review & Generate', subtitle: 'Check and launch agents' },
];

export function StepEventWizard({
  initialValue,
  isModal,
  isRunning,
  onSubmit,
  onCancel,
}: StepEventWizardProps) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<EventInput>(initialValue);
  const [guestDraft, setGuestDraft] = useState<string>(String(initialValue.guestCount));
  const [budgetDraft, setBudgetDraft] = useState<string>(String(initialValue.totalBudget));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setForm(initialValue);
    setGuestDraft(String(initialValue.guestCount));
    setBudgetDraft(String(initialValue.totalBudget));
  }, [initialValue]);

  const validateStep = (targetStep: number): string | null => {
    if (targetStep === 1) {
      if (!form.eventName.trim() || form.eventName.trim().length < 3) {
        return 'Please enter an event name (at least 3 characters).';
      }
    }
    if (targetStep === 2) {
      if (!Number.isFinite(form.guestCount) || form.guestCount < 1) {
        return 'Please enter at least 1 expected guest.';
      }
      if (form.guestCount > 100000) {
        return 'Guest count must be 100,000 or less.';
      }
      if (!Number.isFinite(form.totalBudget) || form.totalBudget < 1000) {
        return 'Please enter a total budget of at least ₹1,000.';
      }
      if (form.totalBudget > 1000000000) {
        return 'Total budget must be ₹100 Crore (1,000,000,000) or less.';
      }
    }
    if (targetStep === 3) {
      if (!form.eventDate.trim()) {
        return 'Please choose an event date.';
      }
      if (!form.eventLocation.trim() || form.eventLocation.trim().length < 2) {
        return 'Please enter the venue or location.';
      }
      if (!form.eventDuration.trim() || form.eventDuration.trim().length < 2) {
        return 'Please describe the event duration (for example: 1 Day, 10 AM - 6 PM).';
      }
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg(null);
    setStep((s) => Math.min(5, s + 1));
  };

  const handlePrev = () => {
    setErrorMsg(null);
    setStep((s) => Math.max(1, s - 1));
  };

  const handleFinalSubmit = () => {
    for (let s = 1; s <= 3; s++) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setErrorMsg(err);
        return;
      }
    }
    setErrorMsg(null);
    onSubmit({
      ...form,
      eventName: form.eventName.trim(),
      eventLocation: form.eventLocation.trim(),
      eventDuration: form.eventDuration.trim(),
      eventTheme: form.eventTheme.trim() || 'Celebration & Community',
      additionalRequirements: form.additionalRequirements.trim(),
      guestCount: Math.round(Number(form.guestCount)),
      totalBudget: Math.round(Number(form.totalBudget)),
    });
  };

  const fillDemo = () => {
    setForm(SAMPLE_TECH_FEST_INPUT);
    setGuestDraft(String(SAMPLE_TECH_FEST_INPUT.guestCount));
    setBudgetDraft(String(SAMPLE_TECH_FEST_INPUT.totalBudget));
    setErrorMsg(null);
  };

  const perGuest =
    form.guestCount > 0 && form.totalBudget > 0
      ? Math.round(form.totalBudget / form.guestCount)
      : 0;

  const progressPct = Math.round((step / STEPS.length) * 100);

  const card = (
    <div className="w-full max-w-3xl mx-auto rounded-2xl bg-white border border-[#F0D5E0] shadow-xl overflow-hidden">
      {/* Top Header */}
      <div className="px-6 py-5 bg-gradient-to-r from-[#FCE8F0] via-[#FFF8E8] to-[#FFF4CC] border-b border-[#F0D5E0] flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-[#C83E74]">
            Step {step} of {STEPS.length} · {STEPS[step - 1].title}
          </p>
          <h2 className="mt-1 text-xl sm:text-2xl font-extrabold text-[#30252B] tracking-tight">
            {isModal ? 'Update Your Event Details' : 'Create Your Event Plan'}
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-[#695660]">
            {STEPS[step - 1].subtitle} — simple questions, zero jargon.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={fillDemo}
            className="px-3 py-1.5 text-xs font-semibold text-[#30252B] bg-white hover:bg-[#FCE8F0] border border-[#E85D91]/35 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Fill Tech Fest Example
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Close wizard"
              className="p-2 text-[#695660] hover:text-[#30252B] hover:bg-white/80 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Step Progress Indicator */}
      <div className="px-6 pt-5 pb-2">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          {STEPS.map((s) => {
            const done = step > s.id;
            const active = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < step) {
                    setErrorMsg(null);
                    setStep(s.id);
                  }
                }}
                disabled={s.id > step}
                className={`flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'text-[#C83E74]'
                    : done
                    ? 'text-[#30252B] cursor-pointer hover:text-[#E85D91]'
                    : 'text-[#A08E97] cursor-default'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                    active
                      ? 'bg-[#E85D91] text-white'
                      : done
                      ? 'bg-[#FFD84D] text-[#30252B]'
                      : 'bg-[#F5EBF0] text-[#8E7B85]'
                  }`}
                >
                  {done ? <Check className="w-3.5 h-3.5" /> : s.id}
                </span>
                <span className="hidden sm:inline whitespace-nowrap">{s.title}</span>
              </button>
            );
          })}
        </div>
        <div className="w-full h-1.5 rounded-full bg-[#F5EBF0] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#E85D91] to-[#FFD84D] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Step Body */}
      <div className="p-6 space-y-5 min-h-[300px]">
        {errorMsg && (
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-xs font-medium text-[#BE123C]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* STEP 1: Basic Details */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#30252B] mb-1.5">
                What is your event called? <span className="text-[#E85D91]">*</span>
              </label>
              <input
                type="text"
                value={form.eventName}
                onChange={(e) => {
                  setForm({ ...form, eventName: e.target.value });
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="e.g., Technova 2026 College Tech Fest or Priya's 25th Birthday"
                className="w-full px-4 py-3 text-sm bg-[#FFF8E8]/60 border border-[#E6CFD9] rounded-xl text-[#30252B] placeholder-[#9B8791] focus:outline-none focus:ring-2 focus:ring-[#E85D91]/30 focus:border-[#E85D91]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#30252B] mb-2">
                Choose the type of event
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {EVENT_TYPES.map((type) => {
                  const selected = form.eventType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setForm({ ...form, eventType: type as EventType })}
                      className={`px-3 py-2.5 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
                        selected
                          ? 'bg-[#FCE8F0] border-[#E85D91] text-[#30252B]'
                          : 'bg-white border-[#EFE2CA] text-[#695660] hover:bg-[#FFF8E8]'
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#30252B] mb-1.5">
                Event theme or vibe <span className="text-xs font-normal text-[#695660]">(optional)</span>
              </label>
              <input
                type="text"
                value={form.eventTheme}
                onChange={(e) => setForm({ ...form, eventTheme: e.target.value })}
                placeholder="e.g., Future AI & Robotics, Retro Garden Party, Minimalist Summit"
                className="w-full px-4 py-3 text-sm bg-[#FFF8E8]/60 border border-[#E6CFD9] rounded-xl text-[#30252B] placeholder-[#9B8791] focus:outline-none focus:ring-2 focus:ring-[#E85D91]/30 focus:border-[#E85D91]"
              />
            </div>
          </div>
        )}

        {/* STEP 2: Guests & Budget */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold text-[#30252B] mb-1.5">
                  How many guests are you expecting? <span className="text-[#E85D91]">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={guestDraft}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setGuestDraft(raw);
                    setForm({ ...form, guestCount: raw === '' ? 0 : Number(raw) });
                    if (errorMsg) setErrorMsg(null);
                  }}
                  className="w-full px-4 py-3 text-base font-mono tabular-nums bg-[#FFF8E8]/60 border border-[#E6CFD9] rounded-xl text-[#30252B] focus:outline-none focus:ring-2 focus:ring-[#E85D91]/30 focus:border-[#E85D91]"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[50, 150, 300, 500].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setGuestDraft(String(n));
                        setForm({ ...form, guestCount: n });
                        if (errorMsg) setErrorMsg(null);
                      }}
                      className="px-2.5 py-1 text-xs font-mono bg-[#FCE8F0] hover:bg-[#F4A6C1]/50 text-[#30252B] rounded-lg cursor-pointer"
                    >
                      {n} guests
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#30252B] mb-1.5">
                  Total available budget (INR) <span className="text-[#E85D91]">*</span>
                </label>
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  value={budgetDraft}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setBudgetDraft(raw);
                    setForm({ ...form, totalBudget: raw === '' ? 0 : Number(raw) });
                    if (errorMsg) setErrorMsg(null);
                  }}
                  className="w-full px-4 py-3 text-base font-mono tabular-nums bg-[#FFF8E8]/60 border border-[#E6CFD9] rounded-xl text-[#30252B] focus:outline-none focus:ring-2 focus:ring-[#E85D91]/30 focus:border-[#E85D91]"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[30000, 50000, 100000, 250000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setBudgetDraft(String(amt));
                        setForm({ ...form, totalBudget: amt });
                        if (errorMsg) setErrorMsg(null);
                      }}
                      className="px-2.5 py-1 text-xs font-mono bg-[#FFF5CC] hover:bg-[#FFD84D]/70 text-[#30252B] rounded-lg cursor-pointer"
                    >
                      {formatINR(amt)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#FFF8E8] border border-[#EFE2CA] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
              <span className="text-[#695660]">
                Estimated budget available per guest:
              </span>
              <span className="text-lg font-extrabold font-mono tabular-nums text-[#C83E74]">
                {formatINR(perGuest)} / guest
              </span>
            </div>
          </div>
        )}

        {/* STEP 3: Date, Location & Duration */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#30252B] mb-1.5">
                  Event Date <span className="text-[#E85D91]">*</span>
                </label>
                <input
                  type="date"
                  value={form.eventDate}
                  onChange={(e) => {
                    setForm({ ...form, eventDate: e.target.value });
                    if (errorMsg) setErrorMsg(null);
                  }}
                  className="w-full px-4 py-3 text-sm font-mono bg-[#FFF8E8]/60 border border-[#E6CFD9] rounded-xl text-[#30252B] focus:outline-none focus:ring-2 focus:ring-[#E85D91]/30 focus:border-[#E85D91]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#30252B] mb-1.5">
                  Duration <span className="text-[#E85D91]">*</span>
                </label>
                <input
                  type="text"
                  value={form.eventDuration}
                  onChange={(e) => {
                    setForm({ ...form, eventDuration: e.target.value });
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="e.g., 1 Day (09:00 AM - 07:00 PM)"
                  className="w-full px-4 py-3 text-sm bg-[#FFF8E8]/60 border border-[#E6CFD9] rounded-xl text-[#30252B] placeholder-[#9B8791] focus:outline-none focus:ring-2 focus:ring-[#E85D91]/30 focus:border-[#E85D91]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#30252B] mb-1.5">
                Where will it happen? <span className="text-[#E85D91]">*</span>
              </label>
              <input
                type="text"
                value={form.eventLocation}
                onChange={(e) => {
                  setForm({ ...form, eventLocation: e.target.value });
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="e.g., College Campus, Community Hall, Outdoor Lawn, Hotel Ballroom"
                className="w-full px-4 py-3 text-sm bg-[#FFF8E8]/60 border border-[#E6CFD9] rounded-xl text-[#30252B] placeholder-[#9B8791] focus:outline-none focus:ring-2 focus:ring-[#E85D91]/30 focus:border-[#E85D91]"
              />
              <p className="mt-1.5 text-xs text-[#695660]">
                Tip: Mention if your venue is outdoors so Devil&apos;s Advocate automatically checks weather and backup plans.
              </p>
            </div>
          </div>
        )}

        {/* STEP 4: Additional Requirements */}
        {step === 4 && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#30252B] mb-1.5">
                Any special activities, food preferences, or equipment needs?
              </label>
              <textarea
                rows={4}
                value={form.additionalRequirements}
                onChange={(e) =>
                  setForm({ ...form, additionalRequirements: e.target.value })
                }
                placeholder="Example: Keynote talk, coding contest, vegetarian refreshments for all guests, stage projector, and prize distribution..."
                className="w-full px-4 py-3 text-sm bg-[#FFF8E8]/60 border border-[#E6CFD9] rounded-xl text-[#30252B] placeholder-[#9B8791] focus:outline-none focus:ring-2 focus:ring-[#E85D91]/30 focus:border-[#E85D91] resize-none"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#695660]">
                Quick ideas you can click to add:
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  'Vegetarian refreshments for all guests',
                  'Stage sound system & projector',
                  'Live keynote & award ceremony',
                  'Volunteer check-in desk with QR codes',
                ].map((snippet) => (
                  <button
                    key={snippet}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        additionalRequirements: prev.additionalRequirements
                          ? `${prev.additionalRequirements.replace(/\.$/, '')}. ${snippet}.`
                          : `${snippet}.`,
                      }))
                    }
                    className="px-3 py-1.5 text-xs font-medium bg-[#FCE8F0] hover:bg-[#F4A6C1]/50 text-[#30252B] rounded-lg transition-colors cursor-pointer"
                  >
                    + {snippet}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: Review & Generate */}
        {step === 5 && (
          <div className="space-y-4">
            <p className="text-sm text-[#695660]">
              Everything looks ready! Review your details below—click any &quot;Edit&quot; button to make quick changes before launching the three AI agents.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
              <div className="p-4 rounded-xl bg-[#FFF8E8] border border-[#EFE2CA] flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#C83E74]">Basic Details</div>
                  <div className="mt-1 font-bold text-[#30252B]">{form.eventName}</div>
                  <div className="text-xs text-[#695660] mt-0.5">
                    {form.eventType} · {form.eventTheme || 'Standard theme'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#C83E74] hover:underline shrink-0 cursor-pointer"
                >
                  <Edit2 className="w-3 h-3" /> Edit
                </button>
              </div>

              <div className="p-4 rounded-xl bg-[#FFF8E8] border border-[#EFE2CA] flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#C83E74]">Guests & Budget</div>
                  <div className="mt-1 font-bold font-mono tabular-nums text-[#30252B]">
                    {form.guestCount} guests · {formatINR(form.totalBudget)}
                  </div>
                  <div className="text-xs font-mono text-[#695660] mt-0.5">
                    {formatINR(perGuest)} per guest
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#C83E74] hover:underline shrink-0 cursor-pointer"
                >
                  <Edit2 className="w-3 h-3" /> Edit
                </button>
              </div>

              <div className="p-4 rounded-xl bg-[#FFF8E8] border border-[#EFE2CA] flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#C83E74]">Date & Location</div>
                  <div className="mt-1 font-bold text-[#30252B]">{form.eventLocation}</div>
                  <div className="text-xs text-[#695660] mt-0.5">
                    {form.eventDate} · {form.eventDuration}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#C83E74] hover:underline shrink-0 cursor-pointer"
                >
                  <Edit2 className="w-3 h-3" /> Edit
                </button>
              </div>

              <div className="p-4 rounded-xl bg-[#FFF8E8] border border-[#EFE2CA] flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#C83E74]">Extra Requirements</div>
                  <div className="mt-1 text-xs text-[#30252B] line-clamp-2">
                    {form.additionalRequirements || 'No extra requirements specified.'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#C83E74] hover:underline shrink-0 cursor-pointer"
                >
                  <Edit2 className="w-3 h-3" /> Edit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="px-6 py-4 bg-[#FFF8E8]/80 border-t border-[#F0D5E0] flex items-center justify-between gap-3">
        <div>
          {step > 1 ? (
            <button
              type="button"
              onClick={handlePrev}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#30252B] bg-white hover:bg-[#FCE8F0] border border-[#E6CFD9] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </button>
          ) : onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 text-sm font-semibold text-[#695660] hover:text-[#30252B] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Back
            </button>
          ) : (
            <div />
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {step < 5 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-[#30252B] bg-[#FFD84D] hover:bg-[#F5C726] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              Next Step
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isRunning}
              onClick={handleFinalSubmit}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-[#E85D91] to-[#D4467C] hover:from-[#DC4B82] hover:to-[#C2386E] disabled:opacity-50 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <Sparkles className="w-4 h-4 text-[#FFD84D]" />
              {isRunning ? 'Agents Working...' : 'Generate My Event Plan'}
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#30252B]/55 backdrop-blur-sm overflow-y-auto">
        {card}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF8E8] py-8 px-4 flex flex-col justify-center">
      {card}
    </div>
  );
}
