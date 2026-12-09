import { z } from 'zod';
import { Type } from '@google/genai';
import { BUDGET_CATEGORIES, EVENT_TYPES } from '../types/event.ts';

export const eventInputSchema = z.object({
  eventName: z.string().trim().min(2, 'Event name must be at least 2 characters').max(140),
  eventType: z.enum(EVENT_TYPES as [string, ...string[]]),
  eventDate: z.string().trim().min(4, 'Event date is required').max(40),
  eventLocation: z.string().trim().min(2, 'Event location is required').max(160),
  guestCount: z.coerce.number().int().min(1, 'Guests must be at least 1').max(100000),
  totalBudget: z.coerce.number().min(1000, 'Budget must be at least INR 1,000').max(1000000000),
  eventDuration: z.string().trim().min(2, 'Event duration is required').max(100),
  eventTheme: z.string().trim().max(140).default('Modern & Collaborative'),
  additionalRequirements: z.string().trim().max(1500).default(''),
});

export const mastermindOutputSchema = z.object({
  executiveSummary: z.string().min(1),
  strategicObjectives: z.array(z.string().min(1)).min(1),
  majorActivities: z.array(z.string().min(1)).min(1),
  recommendedArrangements: z.array(z.string().min(1)).min(1),
  strategicTasks: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        phase: z.string().min(1),
        priority: z.enum(['High', 'Medium', 'Low']),
        dependsOn: z.array(z.string()).default([]),
        rationale: z.string().min(1),
      })
    )
    .min(1),
  budgetGuidance: z.string().min(1),
  revisionNotes: z
    .string()
    .nullish()
    .transform((v) => v ?? undefined),
});

export const workhorseOutputSchema = z.object({
  executionSummary: z.string().min(1),
  timeline: z
    .array(
      z.object({
        id: z.string().min(1),
        activity: z.string().min(1),
        startTime: z.string().min(1),
        endTime: z.string().min(1),
        responsibleTeam: z.string().min(1),
        priority: z.enum(['High', 'Medium', 'Low']),
        status: z.enum(['Pending', 'In Progress', 'Completed']),
        notes: z
          .string()
          .nullish()
          .transform((v) => v ?? undefined),
      })
    )
    .min(1),
  budget: z
    .array(
      z.object({
        category: z.enum(BUDGET_CATEGORIES as [string, ...string[]]),
        allocated: z.number().min(0),
        estimated: z.number().min(0),
        notes: z.string().default(''),
      })
    )
    .min(1),
  tasks: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        category: z.string().min(1),
        assignee: z.string().min(1),
        dueLabel: z.string().min(1),
        priority: z.enum(['High', 'Medium', 'Low']),
        status: z.enum(['Pending', 'In Progress', 'Completed']),
        dependsOn: z
          .string()
          .nullish()
          .transform((v) => v ?? undefined),
        estimatedCost: z
          .number()
          .min(0)
          .nullish()
          .transform((v) => v ?? undefined),
      })
    )
    .min(1),
  resourceAllocation: z
    .array(
      z.object({
        role: z.string().min(1),
        headcount: z.number().int().min(1),
        responsibility: z.string().min(1),
      })
    )
    .min(1),
  revisionNotes: z
    .string()
    .nullish()
    .transform((v) => v ?? undefined),
});

export const devilsAdvocateOutputSchema = z.object({
  approvalStatus: z.enum(['Approved', 'Revision Required', 'Approved with Warnings']),
  decisionRationale: z.string().min(1),
  detectedIssues: z.array(
    z.object({
      id: z.string().min(1),
      area: z.enum(['Budget', 'Schedule', 'Tasks', 'Logistics', 'Safety']),
      severity: z.enum(['High', 'Medium', 'Low']),
      description: z.string().min(1),
      requiredFix: z.string().min(1),
      targetAgent: z.enum(['mastermind', 'workhorse', 'both']),
    })
  ),
  risks: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        category: z.string().min(1),
        severity: z.enum(['High', 'Medium', 'Low']),
        explanation: z.string().min(1),
        recommendedSolution: z.string().min(1),
        resolved: z.boolean().optional(),
      })
    )
    .min(1),
  recommendedCorrections: z.array(z.string()),
  revisionTarget: z.enum(['none', 'mastermind', 'workhorse', 'both']),
  feedbackForAgents: z.string(),
  unresolvedIssues: z.array(z.string()),
});

export const mastermindGeminiSchema = {
  type: Type.OBJECT,
  properties: {
    executiveSummary: { type: Type.STRING },
    strategicObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
    majorActivities: { type: Type.ARRAY, items: { type: Type.STRING } },
    recommendedArrangements: { type: Type.ARRAY, items: { type: Type.STRING } },
    strategicTasks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          phase: { type: Type.STRING },
          priority: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
          dependsOn: { type: Type.ARRAY, items: { type: Type.STRING } },
          rationale: { type: Type.STRING },
        },
        required: ['id', 'title', 'phase', 'priority', 'dependsOn', 'rationale'],
      },
    },
    budgetGuidance: { type: Type.STRING },
    revisionNotes: { type: Type.STRING },
  },
  required: [
    'executiveSummary',
    'strategicObjectives',
    'majorActivities',
    'recommendedArrangements',
    'strategicTasks',
    'budgetGuidance',
  ],
};

export const workhorseGeminiSchema = {
  type: Type.OBJECT,
  properties: {
    executionSummary: { type: Type.STRING },
    timeline: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          activity: { type: Type.STRING },
          startTime: { type: Type.STRING, description: '24-hour HH:MM format e.g. 09:00' },
          endTime: { type: Type.STRING, description: '24-hour HH:MM format e.g. 10:30' },
          responsibleTeam: { type: Type.STRING },
          priority: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
          status: { type: Type.STRING, enum: ['Pending', 'In Progress', 'Completed'] },
          notes: { type: Type.STRING },
        },
        required: ['id', 'activity', 'startTime', 'endTime', 'responsibleTeam', 'priority', 'status'],
      },
    },
    budget: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING, enum: BUDGET_CATEGORIES },
          allocated: { type: Type.NUMBER },
          estimated: { type: Type.NUMBER },
          notes: { type: Type.STRING },
        },
        required: ['category', 'allocated', 'estimated', 'notes'],
      },
    },
    tasks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          category: { type: Type.STRING },
          assignee: { type: Type.STRING },
          dueLabel: { type: Type.STRING },
          priority: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
          status: { type: Type.STRING, enum: ['Pending', 'In Progress', 'Completed'] },
          dependsOn: { type: Type.STRING },
          estimatedCost: { type: Type.NUMBER },
        },
        required: ['id', 'title', 'category', 'assignee', 'dueLabel', 'priority', 'status'],
      },
    },
    resourceAllocation: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          role: { type: Type.STRING },
          headcount: { type: Type.INTEGER },
          responsibility: { type: Type.STRING },
        },
        required: ['role', 'headcount', 'responsibility'],
      },
    },
    revisionNotes: { type: Type.STRING },
  },
  required: ['executionSummary', 'timeline', 'budget', 'tasks', 'resourceAllocation'],
};

export const devilsAdvocateGeminiSchema = {
  type: Type.OBJECT,
  properties: {
    approvalStatus: {
      type: Type.STRING,
      enum: ['Approved', 'Revision Required', 'Approved with Warnings'],
    },
    decisionRationale: { type: Type.STRING },
    detectedIssues: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          area: { type: Type.STRING, enum: ['Budget', 'Schedule', 'Tasks', 'Logistics', 'Safety'] },
          severity: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
          description: { type: Type.STRING },
          requiredFix: { type: Type.STRING },
          targetAgent: { type: Type.STRING, enum: ['mastermind', 'workhorse', 'both'] },
        },
        required: ['id', 'area', 'severity', 'description', 'requiredFix', 'targetAgent'],
      },
    },
    risks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          category: { type: Type.STRING },
          severity: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
          explanation: { type: Type.STRING },
          recommendedSolution: { type: Type.STRING },
        },
        required: ['id', 'title', 'category', 'severity', 'explanation', 'recommendedSolution'],
      },
    },
    recommendedCorrections: { type: Type.ARRAY, items: { type: Type.STRING } },
    revisionTarget: { type: Type.STRING, enum: ['none', 'mastermind', 'workhorse', 'both'] },
    feedbackForAgents: { type: Type.STRING },
    unresolvedIssues: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: [
    'approvalStatus',
    'decisionRationale',
    'detectedIssues',
    'risks',
    'recommendedCorrections',
    'revisionTarget',
    'feedbackForAgents',
    'unresolvedIssues',
  ],
};
