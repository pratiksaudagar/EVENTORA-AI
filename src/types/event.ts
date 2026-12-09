export type EventType =
  | 'College Fest'
  | 'Hackathon'
  | 'Birthday'
  | 'Wedding'
  | 'Conference'
  | 'Workshop'
  | 'Corporate Event'
  | 'Other';

export const EVENT_TYPES: EventType[] = [
  'College Fest',
  'Hackathon',
  'Birthday',
  'Wedding',
  'Conference',
  'Workshop',
  'Corporate Event',
  'Other',
];

export type BudgetCategoryName =
  | 'Venue'
  | 'Food and Catering'
  | 'Decoration'
  | 'Marketing'
  | 'Equipment'
  | 'Transportation'
  | 'Emergency Reserve'
  | 'Miscellaneous';

export const BUDGET_CATEGORIES: BudgetCategoryName[] = [
  'Venue',
  'Food and Catering',
  'Decoration',
  'Marketing',
  'Equipment',
  'Transportation',
  'Emergency Reserve',
  'Miscellaneous',
];

export type AgentId = 'mastermind' | 'workhorse' | 'devilsAdvocate';

export type AgentStatus =
  | 'Waiting'
  | 'Thinking'
  | 'Working'
  | 'Reviewing'
  | 'Revision Required'
  | 'Approved'
  | 'Completed'
  | 'Failed';

export type PriorityLevel = 'High' | 'Medium' | 'Low';
export type SeverityLevel = 'High' | 'Medium' | 'Low';
export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';

export type DashboardSection =
  | 'overview'
  | 'my-event'
  | 'agents'
  | 'schedule'
  | 'budget'
  | 'risks'
  | 'report';

export interface EventInput {
  eventName: string;
  eventType: EventType;
  eventDate: string;
  eventLocation: string;
  guestCount: number;
  totalBudget: number;
  eventDuration: string;
  eventTheme: string;
  additionalRequirements: string;
}

export interface StrategicTaskItem {
  id: string;
  title: string;
  phase: string;
  priority: PriorityLevel;
  dependsOn: string[];
  rationale: string;
}

export interface MastermindOutput {
  executiveSummary: string;
  strategicObjectives: string[];
  majorActivities: string[];
  recommendedArrangements: string[];
  strategicTasks: StrategicTaskItem[];
  budgetGuidance: string;
  revisionNotes?: string;
}

export interface TimelineItem {
  id: string;
  activity: string;
  startTime: string; // HH:MM 24-hour format
  endTime: string;   // HH:MM 24-hour format
  responsibleTeam: string;
  priority: PriorityLevel;
  status: TaskStatus;
  notes?: string;
}

export interface BudgetCategoryItem {
  category: BudgetCategoryName;
  allocated: number;
  estimated: number;
  notes: string;
}

export interface TaskChecklistItem {
  id: string;
  title: string;
  category: string;
  assignee: string;
  dueLabel: string;
  priority: PriorityLevel;
  status: TaskStatus;
  dependsOn?: string;
  estimatedCost?: number;
}

export interface ResourceAllocationItem {
  role: string;
  headcount: number;
  responsibility: string;
}

export interface WorkhorseOutput {
  executionSummary: string;
  timeline: TimelineItem[];
  budget: BudgetCategoryItem[];
  tasks: TaskChecklistItem[];
  resourceAllocation: ResourceAllocationItem[];
  revisionNotes?: string;
}

export interface RiskItem {
  id: string;
  title: string;
  category: string;
  severity: SeverityLevel;
  explanation: string;
  recommendedSolution: string;
  resolved?: boolean;
}

export interface AuditIssue {
  id: string;
  area: 'Budget' | 'Schedule' | 'Tasks' | 'Logistics' | 'Safety';
  severity: SeverityLevel;
  description: string;
  requiredFix: string;
  targetAgent: 'mastermind' | 'workhorse' | 'both';
}

export interface DevilsAdvocateOutput {
  approvalStatus: 'Approved' | 'Revision Required' | 'Approved with Warnings';
  decisionRationale: string;
  detectedIssues: AuditIssue[];
  risks: RiskItem[];
  recommendedCorrections: string[];
  revisionTarget: 'none' | 'mastermind' | 'workhorse' | 'both';
  feedbackForAgents: string;
  unresolvedIssues: string[];
}

export interface AgentExchangeRecord {
  id: string;
  timestamp: string;
  cycle: number;
  from: AgentId | 'user';
  to: AgentId | 'dashboard';
  action: string;
  summary: string;
  payloadPreview: Record<string, unknown>;
  mode: 'live' | 'demo';
}

export interface ScheduleConflict {
  id: string;
  activityAId: string;
  activityBId: string;
  activityA: string;
  activityB: string;
  overlapWindow: string;
  sameTeam: boolean;
  teamName?: string;
  severity: 'High' | 'Medium';
  reason: string;
}

export interface BudgetSummary {
  totalBudget: number;
  allocatedBudget: number;
  estimatedExpenses: number;
  remainingBalance: number;
  unallocatedBudget: number;
  isOverBudget: boolean;
  overrunAmount: number;
  costPerGuest: number;
  budgetStatus: 'Balanced' | 'Tight' | 'Overrun';
}

export interface AgentStateMap {
  mastermind: {
    status: AgentStatus;
    detail: string;
    lastUpdated: string | null;
  };
  workhorse: {
    status: AgentStatus;
    detail: string;
    lastUpdated: string | null;
  };
  devilsAdvocate: {
    status: AgentStatus;
    detail: string;
    lastUpdated: string | null;
  };
}

export const SAMPLE_TECH_FEST_INPUT: EventInput = {
  eventName: 'Technova 2026 — Annual College Tech Fest',
  eventType: 'College Fest',
  eventDate: '2026-12-20',
  eventLocation: 'College Campus',
  guestCount: 500,
  totalBudget: 50000,
  eventDuration: '1 Day (09:00 AM - 07:00 PM)',
  eventTheme: 'Future Systems & Autonomous AI',
  additionalRequirements:
    'Include keynote session, 6-hour coding sprint, robotics demo zone, lunch/refreshments for 500 attendees, stage sound system, and prize distribution.',
};
