import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Brain,
  Wrench,
  ShieldCheck,
  CalendarClock,
  Wallet,
  Users,
  FileText,
  Clock,
  TrendingDown,
  AlertTriangle,
  LayoutGrid,
  Menu,
  X,
  Info,
  Sparkles,
} from 'lucide-react';
import heroCollaborationImg from '../assets/images/hero_agents_collaboration_1796795057769.jpg';
import whyEventoraCelebrationImg from '../assets/images/why_eventora_celebration_1796795058531.jpg';

interface HomePageProps {
  runtimeMode: 'live' | 'demo';
  serverModeChecked: boolean;
  hasExistingPlan: boolean;
  isRunning: boolean;
  onStartCreate: () => void;
  onTryDemo: () => void;
  onReturnToDashboard: () => void;
}

const HERO_ILLUSTRATION_SRC = heroCollaborationImg;
const CELEBRATION_ILLUSTRATION_SRC = whyEventoraCelebrationImg;

function EventoraLogoMark() {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="10" fill="#FFD84D" />
      <circle
        cx="18"
        cy="18"
        r="11.5"
        stroke="#E85D91"
        strokeWidth="1.6"
        strokeOpacity="0.65"
      />
      <path
        d="M18 9.5L10.8 22.8H25.2L18 9.5Z"
        stroke="#30252B"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="9.5" r="3" fill="#E85D91" />
      <circle cx="10.8" cy="22.8" r="3" fill="#30252B" />
      <circle cx="25.2" cy="22.8" r="3" fill="#C83E74" />
      <path
        d="M18 14.2L19.1 17.3L22.2 18.4L19.1 19.5L18 22.6L16.9 19.5L13.8 18.4L16.9 17.3L18 14.2Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function FestiveBuntingAccent() {
  return (
    <svg
      viewBox="0 0 420 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="w-full max-w-md h-auto mx-auto"
    >
      <path
        d="M8 6 Q 210 34 412 6"
        stroke="#30252B"
        strokeWidth="1.5"
        strokeOpacity="0.35"
        fill="none"
      />
      <polygon points="36,11 64,15 47,36" fill="#E85D91" />
      <polygon points="84,17 112,20 96,41" fill="#FFD84D" />
      <polygon points="134,21 162,23 147,43" fill="#F4A6C1" />
      <polygon points="184,23 212,23 198,43" fill="#FFFFFF" />
      <polygon points="234,23 262,21 249,43" fill="#FFD84D" />
      <polygon points="284,20 312,17 299,41" fill="#E85D91" />
      <polygon points="334,15 362,11 350,36" fill="#F4A6C1" />
    </svg>
  );
}

const FEATURES = [
  {
    index: '01',
    title: 'AI Event Planning',
    description:
      'Mastermind reads your guest count, venue, and theme to map out a tailored event strategy and key activities.',
    icon: Brain,
    iconBg: 'bg-[#FCE8F0]',
    iconColor: 'text-[#E85D91]',
  },
  {
    index: '02',
    title: 'Smart Budget Management',
    description:
      'Splits your funds across eight realistic categories with clear per-guest costs and immediate overrun alerts.',
    icon: Wallet,
    iconBg: 'bg-[#FFF4CC]',
    iconColor: 'text-[#9A5B00]',
  },
  {
    index: '03',
    title: 'Event Scheduling',
    description:
      'Generates an hour-by-hour run of show and automatically checks every session for overlapping timings.',
    icon: CalendarClock,
    iconBg: 'bg-[#FCE8F0]',
    iconColor: 'text-[#E85D91]',
  },
  {
    index: '04',
    title: 'Risk Detection',
    description:
      "Devil's Advocate independently reviews your plan to flag supply gaps, tight turnarounds, and missing permits.",
    icon: ShieldCheck,
    iconBg: 'bg-[#FFF4CC]',
    iconColor: 'text-[#9A5B00]',
  },
  {
    index: '05',
    title: 'Team Management',
    description:
      'Turns strategy into an organized checklist with owners, due dates, and priority levels everyone can follow.',
    icon: Users,
    iconBg: 'bg-[#FCE8F0]',
    iconColor: 'text-[#E85D91]',
  },
  {
    index: '06',
    title: 'AI Event Reports',
    description:
      'Export a polished multi-page PDF with a custom front cover, budget chart, full schedule, and recommendations.',
    icon: FileText,
    iconBg: 'bg-[#FFF4CC]',
    iconColor: 'text-[#9A5B00]',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Enter your event details.',
    description:
      'Share your event name, type, date, location, expected guests, and total budget in a quick guided setup.',
    accent: 'bg-[#FCE8F0] text-[#E85D91]',
  },
  {
    step: '02',
    title: 'Let three AI agents collaborate.',
    description:
      "Mastermind plans the vision, Workhorse builds the schedule and budget, and Devil's Advocate audits and improves the work.",
    accent: 'bg-[#FFD84D] text-[#30252B]',
  },
  {
    step: '03',
    title: 'Get your complete event plan.',
    description:
      'Explore your interactive dashboard, refine any timing or cost live, and download your presentation-ready Event Plan PDF.',
    accent: 'bg-[#30252B] text-[#FFD84D]',
  },
];

const WHY_POINTS = [
  {
    title: 'Saves time',
    description:
      'Move from a blank page to a structured roadmap, schedule, budget, and task checklist in under a minute.',
    icon: Clock,
  },
  {
    title: 'Controls expenses',
    description:
      'Every rupee is accounted for with honest overrun warnings and automatic rebalancing when your budget shifts.',
    icon: TrendingDown,
  },
  {
    title: 'Detects potential problems',
    description:
      'Catch double-booked teams, catering shortfalls, and venue bottlenecks long before event day arrives.',
    icon: AlertTriangle,
  },
  {
    title: 'Simplifies event management',
    description:
      'Keep your strategy, timeline, finances, risks, and printable report together in one cheerful workspace.',
    icon: LayoutGrid,
  },
];

export function HomePage({
  runtimeMode,
  serverModeChecked,
  hasExistingPlan,
  isRunning,
  onStartCreate,
  onTryDemo,
  onReturnToDashboard,
}: HomePageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [celebrationImgFailed, setCelebrationImgFailed] = useState(false);

  const handleGetStarted = () => {
    setMobileMenuOpen(false);
    if (hasExistingPlan) {
      onReturnToDashboard();
    } else {
      onStartCreate();
    }
  };

  const scrollToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8E8] text-[#30252B] flex flex-col">
      {/* Navigation Bar — Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FFF8E8]/95 backdrop-blur-md border-b border-[#EFE2CA]">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('home');
            }}
            className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#30252B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E85D91] rounded-lg"
          >
            <EventoraLogoMark />
            <span>EVENTORA AI</span>
          </a>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C4A54]"
          >
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('home');
              }}
              className="py-1 hover:text-[#E85D91] border-b-2 border-transparent hover:border-[#E85D91] transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </a>
            <a
              href="#features"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('features');
              }}
              className="py-1 hover:text-[#E85D91] border-b-2 border-transparent hover:border-[#E85D91] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('how-it-works');
              }}
              className="py-1 hover:text-[#E85D91] border-b-2 border-transparent hover:border-[#E85D91] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#about-us"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('about-us');
              }}
              className="py-1 hover:text-[#E85D91] border-b-2 border-transparent hover:border-[#E85D91] transition-colors whitespace-nowrap shrink-0"
            >
              About Us
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action + Mobile Menu Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleGetStarted}
              className="px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-[#30252B] bg-[#FFD84D] hover:bg-[#F5C726] rounded-xl transition-colors whitespace-nowrap shrink-0 shadow-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85D91]"
            >
              Get Started
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#EFE2CA] bg-white text-[#30252B] hover:bg-[#FCE8F0] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Panel */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-[#EFE2CA] px-6 py-4 space-y-1">
            {[
              { id: 'home', label: 'Home' },
              { id: 'features', label: 'Features' },
              { id: 'how-it-works', label: 'How It Works' },
              { id: 'about-us', label: 'About Us' },
            ].map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(item.id);
                }}
                className="block py-2.5 text-sm font-semibold text-[#30252B] hover:text-[#E85D91] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </div>
        )}
      </header>

      <main id="home" className="flex-1">
        {/* Hero Section — Vibrant Pink & Sunshine Yellow Gradient */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#F4A6C1]/45 via-[#FFF8E8] to-[#FFD84D]/45 border-b border-[#EFE2CA]">
          {/* Soft ambient poster glow shapes (pointer-events-none) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#F4A6C1]/35 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 right-0 w-96 h-96 rounded-full bg-[#FFD84D]/35 blur-3xl"
          />

          <div className="relative max-w-6xl mx-auto px-5 sm:px-6 pt-8 pb-16 lg:pt-14 lg:pb-20">
            {serverModeChecked && runtimeMode === 'demo' && (
              <div className="mb-8 flex items-start gap-3 px-4 py-3 rounded-xl bg-white/90 border border-[#F4A6C1] text-xs text-[#30252B]">
                <Info className="w-4 h-4 text-[#E85D91] shrink-0 mt-0.5" />
                <span>
                  <strong>Demo Mode Active:</strong> No live Gemini API key is configured on the server, so the three agents run with our built-in simulation engine.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Left Copy Column */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6 flex flex-col justify-center space-y-6"
              >
                <p className="text-sm font-semibold text-[#C83E74]">
                  Multi-Agent AI Event Planner
                </p>

                <h1 className="text-[clamp(2.4rem,4.6vw,3.75rem)] font-extrabold tracking-tight text-[#30252B] leading-[1.06]">
                  Plan Smarter.{' '}
                  <span className="relative inline-block text-[#E85D91]">
                    Celebrate Better.
                    <svg
                      viewBox="0 0 260 14"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                      className="w-full h-3 -mt-1"
                    >
                      <path
                        d="M3 10.5C68 3.5 186 2.5 257 9.5"
                        stroke="#FFD84D"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-[#4E3E47] leading-relaxed max-w-xl">
                  Your intelligent event planning partner. Three AI agents working together to make every event successful.
                </p>

                {/* Primary & Secondary Hero Buttons */}
                <div className="flex flex-wrap items-center gap-3.5 pt-1">
                  <button
                    type="button"
                    onClick={onStartCreate}
                    className="inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base font-bold text-[#30252B] bg-[#FFD84D] hover:bg-[#F5C726] rounded-xl transition-all duration-150 hover:-translate-y-0.5 shadow-sm whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85D91]"
                  >
                    Create Your Event
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToSection('features')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-[#30252B] bg-white hover:bg-[#FCE8F0] border border-[#E85D91]/35 rounded-xl transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85D91]"
                  >
                    Explore Features
                  </button>
                </div>

                {/* Quiet unboxed quick actions & trust line (Zero-Pill discipline) */}
                <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm text-[#5C4A54]">
                  <button
                    type="button"
                    onClick={onTryDemo}
                    disabled={isRunning}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#C83E74] hover:text-[#E85D91] underline underline-offset-4 decoration-[#F4A6C1] hover:decoration-[#E85D91] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {isRunning ? 'Launching Sample Event...' : 'Try a Live Sample Event'}
                  </button>
                  <span aria-hidden="true">·</span>
                  {hasExistingPlan ? (
                    <button
                      type="button"
                      onClick={onReturnToDashboard}
                      className="font-semibold text-[#30252B] hover:text-[#E85D91] underline underline-offset-4 transition-colors cursor-pointer"
                    >
                      Open My Current Event Dashboard
                    </button>
                  ) : (
                    <span>Strategy, schedule, budget, risks &amp; PDF in one workspace</span>
                  )}
                </div>
              </motion.div>

              {/* Right Illustration Column */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6 flex flex-col justify-between"
              >
                <div className="flex-1 rounded-3xl bg-white border border-[#F4A6C1]/70 p-3 sm:p-4 shadow-md flex flex-col">
                  <div className="relative overflow-hidden rounded-2xl bg-[#FFF8E8] aspect-[4/3] w-full flex-1">
                    {!heroImgFailed ? (
                      <img
                        src={HERO_ILLUSTRATION_SRC}
                        alt="Three collaborating AI agents organizing an event roadmap, schedule, budget, and quality checklist together"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#FCE8F0] via-[#FFF8E8] to-[#FFF4CC]">
                        <EventoraLogoMark />
                        <p className="mt-4 text-base font-bold text-[#30252B]">
                          Three AI Agents Collaborating Live
                        </p>
                        <p className="mt-1 text-xs text-[#695660] max-w-xs">
                          Mastermind plans the strategy, Workhorse builds the schedule and budget, and Devil&apos;s Advocate checks every detail.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Clean unboxed 3-agent collaboration caption below illustration */}
                  <div className="pt-3.5 px-2 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div className="text-xs font-bold text-[#E85D91]">Mastermind</div>
                      <div className="text-[11px] text-[#695660]">Event Strategy</div>
                    </div>
                    <div className="border-x border-[#EFE2CA]">
                      <div className="text-xs font-bold text-[#9A5B00]">Workhorse</div>
                      <div className="text-[11px] text-[#695660]">Schedule &amp; Budget</div>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#30252B]">Devil&apos;s Advocate</div>
                      <div className="text-[11px] text-[#695660]">Risk Audit</div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Features Section — Crisp White Surface */}
        <section id="features" className="bg-white py-18 sm:py-22 border-b border-[#EFE2CA]">
          <div className="max-w-6xl mx-auto px-5 sm:px-6 space-y-12">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-sm font-semibold text-[#C83E74]">Features</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#30252B] tracking-tight leading-tight">
                Everything You Need to Organize an Unforgettable Event
              </h2>
              <p className="text-base text-[#5C4A54] leading-relaxed">
                From the first big idea to the final printable report, every stage of planning works seamlessly together.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {FEATURES.map((feature, idx) => {
                const Icon = feature.icon;
                return (
                  <motion.article
                    key={feature.title}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.4,
                      delay: idx * 0.05,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="group rounded-2xl bg-[#FFF8E8]/65 hover:bg-white border border-[#EFE2CA] hover:border-[#F4A6C1] p-6 transition-all duration-200 hover:-translate-y-1 shadow-xs hover:shadow-md flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div
                          className={`w-11 h-11 rounded-xl ${feature.iconBg} ${feature.iconColor} flex items-center justify-center`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="font-mono tabular-nums text-xs font-semibold text-[#A38E98]">
                          {feature.index}
                        </span>
                      </div>

                      <h3 className="mt-5 text-lg font-bold text-[#30252B] group-hover:text-[#E85D91] transition-colors">
                        {feature.title}
                      </h3>

                      <p className="mt-2 text-sm text-[#5C4A54] leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section — Soft Cream Canvas */}
        <section id="how-it-works" className="bg-[#FFF8E8] py-18 sm:py-22 border-b border-[#EFE2CA]">
          <div className="max-w-6xl mx-auto px-5 sm:px-6 space-y-12">
            <div className="max-w-2xl mx-auto text-center space-y-2.5">
              <p className="text-sm font-semibold text-[#C83E74]">How It Works</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#30252B] tracking-tight leading-tight">
                Three Simple Steps to a Verified Event Plan
              </h2>
              <p className="text-base text-[#5C4A54] leading-relaxed">
                No complex spreadsheets or guesswork. Share your vision once and watch your AI planning team build and double-check every detail.
              </p>
            </div>

            {/* 3-Step Flow Cards */}
            <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Connecting dashed line on desktop */}
              <div
                aria-hidden="true"
                className="hidden md:block absolute top-12 left-[16%] right-[16%] h-0.5 border-t-2 border-dashed border-[#F4A6C1]"
              />

              {STEPS.map((item, idx) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{
                    duration: 0.4,
                    delay: idx * 0.08,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="relative rounded-2xl bg-white border border-[#EFE2CA] p-7 shadow-xs flex flex-col items-start"
                >
                  <div
                    className={`w-12 h-12 rounded-2xl ${item.accent} font-mono tabular-nums text-base font-extrabold flex items-center justify-center shadow-xs`}
                  >
                    {item.step}
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-[#30252B]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#5C4A54] leading-relaxed">
                    {item.description}
                  </p>
                </motion.div>
              ))}
            </div>

            {/* Meet the Three Collaborating Agents Strip */}
            <div className="rounded-3xl bg-white border border-[#F4A6C1]/65 p-6 sm:p-8 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#EFE2CA]">
                <div>
                  <p className="text-xs font-bold text-[#C83E74]">
                    Inside Step 2 · Multi-Agent Collaboration
                  </p>
                  <h3 className="mt-1 text-xl sm:text-2xl font-extrabold text-[#30252B]">
                    Three Specialized Agents Checking Each Other&apos;s Work
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onTryDemo}
                  disabled={isRunning}
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#E85D91] hover:text-[#C83E74] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {isRunning ? 'Running Demo...' : 'Watch them collaborate on a sample event'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#FCE8F0] text-[#E85D91] flex items-center justify-center shrink-0">
                    <Brain className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#30252B]">
                      Mastermind · Strategic Planner
                    </div>
                    <p className="mt-1 text-xs sm:text-sm text-[#5C4A54] leading-relaxed">
                      Shapes the overall roadmap, priority milestones, and guest experience around your theme and goals.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#FFF4CC] text-[#9A5B00] flex items-center justify-center shrink-0">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#30252B]">
                      Workhorse · Execution Manager
                    </div>
                    <p className="mt-1 text-xs sm:text-sm text-[#5C4A54] leading-relaxed">
                      Converts strategy into a realistic schedule, eight-category budget split, and team task checklist.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#30252B] text-[#FFD84D] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#30252B]">
                      Devil&apos;s Advocate · Risk Auditor
                    </div>
                    <p className="mt-1 text-xs sm:text-sm text-[#5C4A54] leading-relaxed">
                      Independently audits costs, timings, and logistics—requesting revisions until your plan is rock solid.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Why EVENTORA AI? & About Us Section — Crisp White Surface */}
        <section id="about-us" className="bg-white py-18 sm:py-22 border-b border-[#EFE2CA]">
          <div className="max-w-6xl mx-auto px-5 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Left Editorial Illustration Column */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-5 flex flex-col"
              >
                <div className="flex-1 rounded-3xl bg-[#FFF8E8] border border-[#EFE2CA] p-3.5 flex flex-col justify-between shadow-xs">
                  <div className="relative overflow-hidden rounded-2xl aspect-[4/3] lg:aspect-auto lg:flex-1 bg-[#FCE8F0]">
                    {!celebrationImgFailed ? (
                      <img
                        src={CELEBRATION_ILLUSTRATION_SRC}
                        alt="A warmly lit celebration hall with festive pink and yellow bunting, organized banquet tables, and smiling guests"
                        referrerPolicy="no-referrer"
                        onError={() => setCelebrationImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full min-h-[260px] flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#FCE8F0] to-[#FFF4CC]">
                        <FestiveBuntingAccent />
                        <p className="mt-4 text-base font-bold text-[#30252B]">
                          Designed for Stress-Free Celebrations
                        </p>
                      </div>
                    )}
                  </div>
                  <p className="pt-3.5 px-2 text-xs text-[#695660] leading-relaxed">
                    Built for college fests, corporate summits, workshops, weddings, and milestone celebrations of every size.
                  </p>
                </div>
              </motion.div>

              {/* Right Why EVENTORA AI Content Column */}
              <div className="lg:col-span-7 flex flex-col justify-center space-y-8">
                <div className="space-y-2.5">
                  <p className="text-sm font-semibold text-[#C83E74]">
                    About Us · Why EVENTORA AI?
                  </p>
                  <h2 className="text-3xl sm:text-4xl font-extrabold text-[#30252B] tracking-tight leading-tight">
                    Why EVENTORA AI?
                  </h2>
                  <p className="text-base text-[#5C4A54] leading-relaxed">
                    Planning an event usually means juggling scattered notes, fragile spreadsheets, and last-minute surprises. EVENTORA AI brings the discipline of a full event-production team to anyone organizing a celebration.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {WHY_POINTS.map((point, idx) => {
                    const Icon = point.icon;
                    return (
                      <motion.div
                        key={point.title}
                        initial={{ opacity: 0, y: 12 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{
                          duration: 0.35,
                          delay: idx * 0.06,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="rounded-2xl bg-[#FFF8E8] border border-[#EFE2CA] p-5"
                      >
                        <div className="w-9 h-9 rounded-lg bg-white border border-[#F4A6C1]/60 text-[#E85D91] flex items-center justify-center">
                          <Icon className="w-4 h-4" />
                        </div>
                        <h3 className="mt-3.5 text-base font-bold text-[#30252B]">
                          {point.title}
                        </h3>
                        <p className="mt-1.5 text-sm text-[#5C4A54] leading-relaxed">
                          {point.description}
                        </p>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Final Call to Action Section */}
        <section className="bg-[#FFF8E8] py-18 sm:py-22">
          <div className="max-w-5xl mx-auto px-5 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#FCE8F0] via-[#FFF8E8] to-[#FFD84D]/55 border border-[#F4A6C1] px-6 py-12 sm:px-12 sm:py-16 text-center shadow-sm"
            >
              <div className="mb-5">
                <FestiveBuntingAccent />
              </div>

              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#30252B] tracking-tight max-w-2xl mx-auto leading-tight">
                Ready to Plan Your Next Amazing Event?
              </h2>

              <p className="mt-3.5 text-base text-[#4E3E47] max-w-xl mx-auto leading-relaxed">
                Enter your event details in minutes and let Mastermind, Workhorse, and Devil&apos;s Advocate build a complete, risk-checked plan.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={onStartCreate}
                  className="inline-flex items-center gap-2 px-7 py-4 text-sm sm:text-base font-bold text-white bg-[#E85D91] hover:bg-[#D54A80] rounded-xl transition-all duration-150 hover:-translate-y-0.5 shadow-sm whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#30252B]"
                >
                  Start Planning Now
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      {/* Quiet Clean Footer */}
      <footer className="bg-white border-t border-[#EFE2CA] py-8">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-[#695660]">
          <div className="flex items-center gap-2.5">
            <EventoraLogoMark />
            <span className="font-extrabold text-[#30252B]">EVENTORA AI</span>
            <span aria-hidden="true">·</span>
            <span>Plan Smarter. Celebrate Better.</span>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5">
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('home');
              }}
              className="hover:text-[#E85D91] transition-colors"
            >
              Home
            </a>
            <a
              href="#features"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('features');
              }}
              className="hover:text-[#E85D91] transition-colors"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('how-it-works');
              }}
              className="hover:text-[#E85D91] transition-colors"
            >
              How It Works
            </a>
            <a
              href="#about-us"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('about-us');
              }}
              className="hover:text-[#E85D91] transition-colors"
            >
              About Us
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
