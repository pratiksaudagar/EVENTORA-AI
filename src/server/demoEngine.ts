import type {
  BudgetCategoryItem,
  DevilsAdvocateOutput,
  EventInput,
  MastermindOutput,
  RiskItem,
  WorkhorseOutput,
} from '../types/event.ts';
import {
  calculateBudgetSummary,
  detectScheduleConflicts,
  formatINR,
  normalizeBudgetCategories,
} from '../utils/eventMetrics.ts';

function roundHundred(val: number): number {
  return Math.max(0, Math.round(val / 100) * 100);
}

export function runDemoMastermind(
  input: EventInput,
  revisionFeedback?: string
): MastermindOutput {
  const perGuest = Math.round(input.totalBudget / Math.max(1, input.guestCount));
  const isTightBudget = perGuest < 90;
  const isTechOrFest =
    input.eventType === 'College Fest' ||
    input.eventType === 'Hackathon' ||
    input.eventType === 'Conference' ||
    input.eventType === 'Workshop';

  const activities = isTechOrFest
    ? [
        'Attendee Registration & Digital Badge Check-in',
        `Opening Keynote: ${input.eventTheme || 'Innovation & Impact'}`,
        'Core Competitive Track / Hands-on Build Sprint',
        'Interactive Demo Showcase & Exhibition Stalls',
        'Structured Lunch & Refreshment Distribution',
        'Jury Evaluation, Demos & Award Ceremony',
      ]
    : [
        'Guest Arrival, Welcome Desk & Hospitality',
        `Opening Ceremony & Theme Showcase (${input.eventTheme || 'Signature Experience'})`,
        'Main Program & Interactive Engagement Sessions',
        'Curated Dining & Refreshment Service',
        'Spotlight Performances / Key Milestones',
        'Closing Toast, Feedback & Coordinated Departure',
      ];

  return {
    executiveSummary: `${input.eventName} is designed as a high-impact ${input.eventType.toLowerCase()} for ${input.guestCount} guests at ${input.eventLocation} on ${input.eventDate} within a strict cap of ${formatINR(input.totalBudget)} (${formatINR(perGuest)}/guest). ${
      isTightBudget
        ? 'Because the per-guest budget is highly constrained, the strategy prioritizes zero-fee institutional spaces, bulk snack boxes instead of full buffets, digital marketing, and volunteer-led operations.'
        : 'The strategy balances high attendee engagement, reliable AV/logistics, structured catering throughput, and a protected contingency reserve.'
    }`,
    strategicObjectives: [
      `Deliver seamless crowd flow and registration for ${input.guestCount} attendees within ${input.eventDuration}.`,
      `Keep total expenditure strictly within ${formatINR(input.totalBudget)} while protecting at least 7% emergency reserve.`,
      `Align all stage programming and spatial layout to the "${input.eventTheme || 'Core'}" theme.`,
      'Eliminate vendor single-points-of-failure through pre-event rehearsal and volunteer backups.',
    ],
    majorActivities: activities,
    recommendedArrangements: [
      isTightBudget
        ? `Utilize existing campus/community auditorium at ${input.eventLocation} with waived or minimal facility charges.`
        : `Reserve main hall plus breakout zones at ${input.eventLocation} with clear directional signage.`,
      isTightBudget
        ? 'Switch catering to pre-packed refreshment boxes and hydration stations to prevent queues and food shortfalls.'
        : 'Set up dual-lane buffet/refreshment counters (1 counter per 150 guests) to serve everyone in under 40 minutes.',
      `Deploy ${Math.max(12, Math.ceil(input.guestCount / 25))} trained student/staff volunteers across registration, AV, hospitality, and crowd safety.`,
      'Secure institutional permissions, electrical load clearance, and basic first-aid desk at least 72 hours prior.',
    ],
    strategicTasks: [
      {
        id: 'ST-1',
        title: 'Lock Venue Permits, Power Load & Safety Clearances',
        phase: 'Pre-Event (T-14 Days)',
        priority: 'High',
        dependsOn: [],
        rationale: 'Venue approval and electrical safety are hard blockers for stage and AV setup.',
      },
      {
        id: 'ST-2',
        title: 'Finalize Catering Vendor & Per-Guest Portion Count',
        phase: 'Pre-Event (T-10 Days)',
        priority: 'High',
        dependsOn: ['ST-1'],
        rationale: `Serving ${input.guestCount} guests within ${formatINR(input.totalBudget)} requires binding unit pricing.`,
      },
      {
        id: 'ST-3',
        title: 'Confirm AV Rig, Backup Power & Stage Run-of-Show',
        phase: 'Pre-Event (T-7 Days)',
        priority: 'High',
        dependsOn: ['ST-1'],
        rationale: 'Sound/projector failures derail keynotes and judging tracks.',
      },
      {
        id: 'ST-4',
        title: 'Launch Digital Promotions & Registration Tracking',
        phase: 'Pre-Event (T-10 Days)',
        priority: 'Medium',
        dependsOn: ['ST-1'],
        rationale: 'Accurate RSVP count prevents last-minute catering shortages or overcrowding.',
      },
      {
        id: 'ST-5',
        title: 'Brief Volunteers & Run Full Technical Rehearsal',
        phase: 'Pre-Event (T-1 Day)',
        priority: 'High',
        dependsOn: ['ST-2', 'ST-3', 'ST-4'],
        rationale: 'Eliminates timing bottlenecks and double-booked stage teams on event day.',
      },
    ],
    budgetGuidance: isTightBudget
      ? `At ${formatINR(perGuest)} per guest, allocate maximum weight to Food & Catering (40%) and core Equipment (18%), eliminate print/decor extravagance, and seek in-kind sponsors to supplement catering.`
      : `Prioritize Food & Catering (34%), Equipment & AV (18%), and Venue readiness (14%), maintaining an untouched 8% Emergency Reserve.`,
    revisionNotes: revisionFeedback
      ? `Strategy revised per Devil's Advocate audit: ${revisionFeedback.slice(0, 220)}`
      : undefined,
  };
}

export function runDemoWorkhorse(
  input: EventInput,
  strategy: MastermindOutput,
  revisionFeedback?: string,
  cycleNumber = 1
): WorkhorseOutput {
  const total = input.totalBudget;
  const perGuest = total / Math.max(1, input.guestCount);
  const isRevision = Boolean(revisionFeedback) || cycleNumber > 1;

  // On initial cycle 1 for tight/high-scale events, intentionally make a realistic initial draft
  // that slightly stretches costs or has a subtle parallel overlap so Devil's Advocate genuinely catches & fixes it!
  const budgetWeights =
    perGuest < 75
      ? {
          Venue: 0.08,
          'Food and Catering': 0.44,
          Decoration: 0.05,
          Marketing: 0.05,
          Equipment: 0.2,
          Transportation: 0.05,
          'Emergency Reserve': 0.08,
          Miscellaneous: 0.05,
        }
      : {
          Venue: 0.14,
          'Food and Catering': 0.36,
          Decoration: 0.09,
          Marketing: 0.08,
          Equipment: 0.16,
          Transportation: 0.05,
          'Emergency Reserve': 0.08,
          Miscellaneous: 0.04,
        };

  // On Cycle 1, simulate a realistic first-pass estimate overshoot of ~6% if no revision yet so Devil's Advocate catches and forces Workhorse to optimize
  const estimateMultiplier = isRevision ? 0.98 : 1.06;

  let allocSum = 0;
  const rawBudget: BudgetCategoryItem[] = (
    Object.entries(budgetWeights) as [keyof typeof budgetWeights, number][]
  ).map(([category, weight], idx, arr) => {
    const isLast = idx === arr.length - 1;
    const allocated = isLast
      ? Math.max(0, total - allocSum)
      : roundHundred(total * weight);
    allocSum += allocated;
    const estimated = isRevision
      ? allocated
      : roundHundred(allocated * estimateMultiplier);

    const noteMap: Record<string, string> = {
      Venue:
        perGuest < 75
          ? `Subsidized institutional space at ${input.eventLocation} + basic seating setup`
          : `Hall booking, seating layout, and utility fees at ${input.eventLocation}`,
      'Food and Catering':
        perGuest < 75
          ? `Economical snack packs + water dispensers for ${input.guestCount} guests (${formatINR(Math.round(estimated / Math.max(1, input.guestCount)))}/guest)`
          : `Refreshments & meal boxes for ${input.guestCount} guests (${formatINR(Math.round(estimated / Math.max(1, input.guestCount)))}/guest)`,
      Decoration:
        perGuest < 75
          ? 'Minimal reusable stage backdrop and digital standees'
          : `Theme stage backdrop, directional signage & lighting (${input.eventTheme || 'Event Theme'})`,
      Marketing: 'Zero-print social media campaign, QR posters, and campus digital screens',
      Equipment: 'PA sound system, wireless mics, projector, power strips & extension lines',
      Transportation: 'Equipment loading van and guest speaker local pickup',
      'Emergency Reserve': 'Protected contingency buffer for urgent vendor or medical needs',
      Miscellaneous: 'Badges, stationery, volunteer ID cards, and cleaning supplies',
    };

    return {
      category,
      allocated,
      estimated,
      notes: noteMap[category] || 'Operational line item',
    };
  });

  // Ensure revised budget strictly stays <= totalBudget
  const budget = normalizeBudgetCategories(rawBudget);
  if (isRevision) {
    const sumEst = budget.reduce((s, b) => s + b.estimated, 0);
    if (sumEst > total) {
      const diff = sumEst - total;
      const foodIdx = budget.findIndex((b) => b.category === 'Decoration');
      const idx = foodIdx >= 0 && budget[foodIdx].estimated >= diff ? foodIdx : 0;
      budget[idx].estimated = Math.max(0, budget[idx].estimated - diff);
      budget[idx].allocated = Math.min(budget[idx].allocated, budget[idx].estimated);
    }
  }

  const timeline = [
    {
      id: 'TL-1',
      activity: 'Venue Handover, AV Sound Check & Safety Inspection',
      startTime: '08:00',
      endTime: '09:00',
      responsibleTeam: 'Technical & AV Crew',
      priority: 'High' as const,
      status: 'Pending' as const,
      notes: 'Verify backup microphones, power load, and projector HDMI feeds.',
    },
    {
      id: 'TL-2',
      activity: `Attendee Check-In & Badge Distribution (${input.guestCount} guests)`,
      startTime: '09:00',
      endTime: '10:00',
      responsibleTeam: 'Registration Desk Team',
      priority: 'High' as const,
      status: 'Pending' as const,
      notes: 'Run 4 QR check-in lanes to clear 500 guests within 45 minutes.',
    },
    {
      id: 'TL-3',
      activity: `Opening Keynote & ${input.eventName} Kickoff`,
      startTime: '10:00',
      endTime: '11:00',
      responsibleTeam: 'Stage & Program Team',
      priority: 'High' as const,
      status: 'Pending' as const,
      notes: strategy.majorActivities[1] || 'Welcome address and event briefing.',
    },
    {
      id: 'TL-4',
      activity: strategy.majorActivities[2] || 'Main Core Track & Workshop Session',
      startTime: '11:00',
      endTime: '13:30',
      responsibleTeam: 'Operations & Track Leads',
      priority: 'High' as const,
      status: 'Pending' as const,
      notes: 'Dedicated mentors and floor volunteers assigned per zone.',
    },
    {
      id: 'TL-5',
      activity: 'Catering Distribution & Networking Break',
      // On cycle 1, slight overlap with TL-4 if not yet revised; fixed cleanly on revision!
      startTime: isRevision ? '13:30' : '13:15',
      endTime: '14:30',
      responsibleTeam: isRevision ? 'Hospitality & Catering Team' : 'Operations & Track Leads',
      priority: 'High' as const,
      status: 'Pending' as const,
      notes: 'Dual-lane distribution with water refill points.',
    },
    {
      id: 'TL-6',
      activity: strategy.majorActivities[3] || 'Showcase Demos & Final Round',
      startTime: '14:30',
      endTime: '16:45',
      responsibleTeam: 'Operations & Track Leads',
      priority: 'Medium' as const,
      status: 'Pending' as const,
      notes: 'Jury scoring sheets collected digitally.',
    },
    {
      id: 'TL-7',
      activity: 'Closing Awards, Vote of Thanks & Teardown',
      startTime: '16:45',
      endTime: '18:00',
      responsibleTeam: 'Stage & Program Team',
      priority: 'High' as const,
      status: 'Pending' as const,
      notes: 'Collect equipment inventory and clear venue by 18:30.',
    },
  ];

  const volunteerCount = Math.max(12, Math.ceil(input.guestCount / 25));

  return {
    executionSummary: isRevision
      ? `Revised execution plan for ${input.eventName} aligned strictly to ${formatINR(total)} with de-conflicted timelines and rebalanced catering/AV allocations.`
      : `Initial execution blueprint converting Mastermind strategy into a 7-block schedule, 8-category budget, and ${volunteerCount + 8}-person staffing plan.`,
    timeline,
    budget,
    tasks: [
      {
        id: 'TK-1',
        title: `Obtain written venue & electrical clearance for ${input.eventLocation}`,
        category: 'Permits & Venue',
        assignee: 'Admin Lead',
        dueLabel: '7 days before event',
        priority: 'High',
        status: 'Pending',
        dependsOn: 'ST-1',
        estimatedCost: budget.find((b) => b.category === 'Venue')?.estimated || 0,
      },
      {
        id: 'TK-2',
        title: `Sign fixed-price catering order for ${input.guestCount} guests`,
        category: 'Food and Catering',
        assignee: 'Hospitality Lead',
        dueLabel: '5 days before event',
        priority: 'High',
        status: 'Pending',
        dependsOn: 'TK-1',
        estimatedCost: budget.find((b) => b.category === 'Food and Catering')?.estimated || 0,
      },
      {
        id: 'TK-3',
        title: 'Book PA system, backup inverter/UPS, and 2 wireless mics',
        category: 'Equipment',
        assignee: 'AV Coordinator',
        dueLabel: '5 days before event',
        priority: 'High',
        status: 'Pending',
        dependsOn: 'TK-1',
        estimatedCost: budget.find((b) => b.category === 'Equipment')?.estimated || 0,
      },
      {
        id: 'TK-4',
        title: 'Launch digital registration form with QR check-in codes',
        category: 'Marketing',
        assignee: 'Outreach Lead',
        dueLabel: '10 days before event',
        priority: 'Medium',
        status: 'In Progress',
        estimatedCost: budget.find((b) => b.category === 'Marketing')?.estimated || 0,
      },
      {
        id: 'TK-5',
        title: `Recruit and schedule ${volunteerCount} event-day volunteers with shift roster`,
        category: 'Operations',
        assignee: 'Volunteer Coordinator',
        dueLabel: '4 days before event',
        priority: 'High',
        status: 'Pending',
        dependsOn: 'TK-4',
        estimatedCost: 0,
      },
      {
        id: 'TK-6',
        title: 'Prepare first-aid kit, drinking water stations, and emergency exit signage',
        category: 'Safety',
        assignee: 'Safety Officer',
        dueLabel: '2 days before event',
        priority: 'High',
        status: 'Pending',
        dependsOn: 'TK-1',
        estimatedCost: budget.find((b) => b.category === 'Miscellaneous')?.estimated || 0,
      },
      {
        id: 'TK-7',
        title: 'Complete stage backdrop setup and full AV rehearsal',
        category: 'Decoration',
        assignee: 'Stage Manager',
        dueLabel: '1 day before event',
        priority: 'Medium',
        status: 'Pending',
        dependsOn: 'TK-3',
        estimatedCost: budget.find((b) => b.category === 'Decoration')?.estimated || 0,
      },
    ],
    resourceAllocation: [
      {
        role: 'Registration & Crowd Flow Volunteers',
        headcount: Math.max(4, Math.ceil(volunteerCount * 0.3)),
        responsibility: 'QR check-in lanes, badge distribution, and hall entry guidance',
      },
      {
        role: 'Technical & AV Support Crew',
        headcount: 4,
        responsibility: 'Audio mixing, projector switching, Wi-Fi and backup power monitoring',
      },
      {
        role: 'Hospitality & Catering Stewards',
        headcount: Math.max(4, Math.ceil(volunteerCount * 0.35)),
        responsibility: 'Meal box distribution, hydration refills, and VIP speaker care',
      },
      {
        role: 'Track Coordinators & Safety Marshals',
        headcount: Math.max(4, Math.ceil(volunteerCount * 0.35)),
        responsibility: 'Schedule adherence, jury logistics, first-aid readiness, and exits',
      },
    ],
    revisionNotes: revisionFeedback
      ? `Updated budget cap compliance, reassigned overlapping catering team, and aligned schedule per Devil's Advocate feedback.`
      : undefined,
  };
}

export function runDemoDevilsAdvocate(
  input: EventInput,
  _strategy: MastermindOutput,
  execution: WorkhorseOutput,
  cycleNumber: number
): DevilsAdvocateOutput {
  const budgetSummary = calculateBudgetSummary(
    input.totalBudget,
    execution.budget,
    input.guestCount
  );
  const conflicts = detectScheduleConflicts(execution.timeline);
  const foodItem = execution.budget.find((b) => b.category === 'Food and Catering');
  const foodPerGuest = Math.round(
    (foodItem?.estimated || 0) / Math.max(1, input.guestCount)
  );
  const emergencyItem = execution.budget.find((b) => b.category === 'Emergency Reserve');
  const emergencyPct =
    input.totalBudget > 0 ? ((emergencyItem?.estimated || 0) / input.totalBudget) * 100 : 0;

  const detectedIssues: DevilsAdvocateOutput['detectedIssues'] = [];
  const risks: RiskItem[] = [];
  const unresolvedIssues: string[] = [];

  if (budgetSummary.isOverBudget) {
    detectedIssues.push({
      id: 'ISS-BUDGET-1',
      area: 'Budget',
      severity: 'High',
      description: `Estimated expenses (${formatINR(budgetSummary.estimatedExpenses)}) exceed available budget (${formatINR(input.totalBudget)}) by ${formatINR(budgetSummary.overrunAmount)}.`,
      requiredFix: `Workhorse must reduce non-essential spending by at least ${formatINR(budgetSummary.overrunAmount)} while preserving Emergency Reserve.`,
      targetAgent: 'workhorse',
    });
    risks.push({
      id: 'RISK-BUDGET-OVERRUN',
      title: 'Budget Overrun Detected',
      category: 'Budget Overrun',
      severity: 'High',
      explanation: `Planned expenses exceed total budget by ${formatINR(budgetSummary.overrunAmount)}, leaving a negative balance.`,
      recommendedSolution:
        'Trim decoration/marketing print expenses, leverage institutional AV equipment, or bring in micro-sponsors.',
    });
  }

  for (const conflict of conflicts) {
    detectedIssues.push({
      id: `ISS-SCHED-${conflict.id}`,
      area: 'Schedule',
      severity: conflict.severity,
      description: `Schedule clash between "${conflict.activityA}" and "${conflict.activityB}" during ${conflict.overlapWindow}. ${conflict.reason}`,
      requiredFix: 'Shift start/end times to remove overlap or assign a separate independent team.',
      targetAgent: 'workhorse',
    });
    risks.push({
      id: `RISK-SCHED-${conflict.id}`,
      title: 'Schedule Overlap & Team Collision',
      category: 'Schedule Conflicts',
      severity: conflict.severity,
      explanation: `${conflict.activityA} and ${conflict.activityB} overlap (${conflict.overlapWindow}). ${conflict.reason}`,
      recommendedSolution:
        'Stagger transitions with a 15-minute buffer and assign dedicated Hospitality staff separate from Operations.',
    });
  }

  if (foodPerGuest < 45) {
    const msg = `Food & Catering allocation is only ${formatINR(foodPerGuest)} per guest for ${input.guestCount} guests — high risk of insufficient food or poor quality.`;
    risks.push({
      id: 'RISK-FOOD-LOW',
      title: 'Insufficient Catering Budget Per Guest',
      category: 'Food & Catering',
      severity: 'High',
      explanation: msg,
      recommendedSolution:
        'Switch to bulk light refreshments (samosa/sandwich + water dispensers), secure food sponsors, or cap RSVP count.',
    });
    unresolvedIssues.push(msg);
  } else if (foodPerGuest < 80) {
    risks.push({
      id: 'RISK-FOOD-TIGHT',
      title: 'Tight Catering Margin for High Guest Volume',
      category: 'Food & Catering',
      severity: 'Medium',
      explanation: `At ${formatINR(foodPerGuest)}/guest for ${input.guestCount} guests, any vendor price surge or 10% extra walk-ins will deplete supplies.`,
      recommendedSolution:
        'Enforce strict QR meal tokens tied to pre-registration and lock wholesale rates 5 days ahead.',
    });
  }

  if (emergencyPct < 5) {
    risks.push({
      id: 'RISK-RESERVE-LOW',
      title: 'Thin Emergency Reserve Buffer',
      category: 'Financial Contingency',
      severity: 'Medium',
      explanation: `Emergency reserve is ${emergencyPct.toFixed(1)}% of total budget (recommended minimum: 7–10%).`,
      recommendedSolution: 'Reallocate 2–3% from Decoration or Miscellaneous into Emergency Reserve.',
    });
  }

  // Always check operational realities
  risks.push({
    id: 'RISK-EQUIP-AV',
    title: 'AV / Power Outage During Keynote & Demos',
    category: 'Equipment Failure',
    severity: 'Medium',
    explanation: `High electrical draw for ${input.guestCount}-person sound system and demo zones can trip campus breakers.`,
    recommendedSolution:
      'Test peak load during T-1 day rehearsal and keep a backup UPS + handheld battery megaphone ready.',
  });

  if (
    input.eventLocation.toLowerCase().includes('campus') ||
    input.eventLocation.toLowerCase().includes('ground') ||
    input.eventLocation.toLowerCase().includes('outdoor') ||
    input.eventLocation.toLowerCase().includes('garden')
  ) {
    risks.push({
      id: 'RISK-WEATHER-PERMITS',
      title: 'Outdoor Weather Exposure & Institutional Permissions',
      category: 'Weather & Permits',
      severity: input.guestCount >= 300 ? 'Medium' : 'Low',
      explanation: `Events at ${input.eventLocation} with ${input.guestCount} attendees require security/fire NOC and contingency cover for sudden rain or heat.`,
      recommendedSolution:
        'Confirm indoor backup auditorium clearance 72 hours before event day and file campus security notice early.',
    });
  }

  const totalStaff = execution.resourceAllocation.reduce((s, r) => s + r.headcount, 0);
  if (totalStaff < Math.ceil(input.guestCount / 35)) {
    risks.push({
      id: 'RISK-VOLUNTEERS',
      title: 'Insufficient Volunteer-to-Guest Ratio',
      category: 'Staffing',
      severity: 'Medium',
      explanation: `Only ${totalStaff} staff/volunteers assigned for ${input.guestCount} guests (ratio 1:${Math.round(input.guestCount / Math.max(1, totalStaff))}).`,
      recommendedSolution:
        'Add at least 6–8 standby volunteers for registration peaks and refreshment queues.',
    });
  }

  const hasFixableIssues = detectedIssues.length > 0;
  const maxCyclesReached = cycleNumber >= 3; // initial + 2 revision cycles

  let approvalStatus: DevilsAdvocateOutput['approvalStatus'] = 'Approved';
  let revisionTarget: DevilsAdvocateOutput['revisionTarget'] = 'none';
  let decisionRationale = '';

  if (hasFixableIssues && !maxCyclesReached) {
    approvalStatus = 'Revision Required';
    revisionTarget = 'workhorse';
    decisionRationale = `Plan rejected in Audit Cycle ${cycleNumber}: detected ${detectedIssues.length} actionable issue(s) (${detectedIssues.map((i) => i.area).join(', ')}) that must be corrected before approval.`;
  } else if (budgetSummary.isOverBudget || unresolvedIssues.length > 0 || conflicts.length > 0) {
    approvalStatus = 'Approved with Warnings';
    revisionTarget = 'none';
    if (budgetSummary.isOverBudget) {
      unresolvedIssues.push(
        `Budget still exceeds cap by ${formatINR(budgetSummary.overrunAmount)} after maximum revision cycles.`
      );
    }
    decisionRationale = `Maximum revision cycles reached or structural budget constraint detected (${formatINR(Math.round(input.totalBudget / Math.max(1, input.guestCount)))}/guest). Schedule and budget structure are optimized, but ${unresolvedIssues.length} unresolved risk(s) require organizer sign-off or external sponsorship.`;
  } else {
    approvalStatus = 'Approved';
    revisionTarget = 'none';
    decisionRationale = `Plan verified and approved: total estimated cost (${formatINR(budgetSummary.estimatedExpenses)}) is within the ${formatINR(input.totalBudget)} cap, zero schedule conflicts exist, and all core operational risks have documented mitigations.`;
  }

  return {
    approvalStatus,
    decisionRationale,
    detectedIssues,
    risks,
    recommendedCorrections:
      detectedIssues.length > 0
        ? detectedIssues.map((i) => i.requiredFix)
        : [
            'Lock vendor quotes in writing 5 days prior to prevent price escalation.',
            'Conduct a 45-minute volunteer dry run the evening before the event.',
            'Track RSVP attendance against meal coupons to protect catering stock.',
          ],
    revisionTarget,
    feedbackForAgents:
      detectedIssues.length > 0
        ? detectedIssues.map((i) => `[${i.area} - ${i.severity}] ${i.description} Required fix: ${i.requiredFix}`).join(' ')
        : 'All hard budget and schedule constraints passed verification.',
    unresolvedIssues,
  };
}
