import { z } from 'zod';

export const MAX_MESSAGE_CHARS = 800;
export const MAX_MESSAGES_PER_REQUEST = 24;

export const EventTypeSchema = z.enum([
  'haldi',
  'mehendi',
  'sangeet',
  'wedding',
  'engagement',
  'puja',
  'birthday',
]);

export const EventBriefSchema = z.object({
  eventType: EventTypeSchema,
  title: z.string().min(1).max(120),
  date: z.string().min(1).max(40),
  city: z.string().min(1).max(80),
  guests: z.number().int().min(1).max(10000),
  budgetInr: z.number().min(1000).max(100000000),
  perPlateLimitInr: z.number().min(100).max(25000),
  dietaryStyle: z.enum(['Pure Veg', 'Veg + Jain', 'Mixed']),
});

export const ChatMessageInputSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(MAX_MESSAGE_CHARS),
});

export const ChatRequestSchema = z.object({
  messages: z.array(ChatMessageInputSchema).min(1).max(MAX_MESSAGES_PER_REQUEST),
  context: EventBriefSchema.partial().optional(),
});

export const TimelineItemSchema = z.object({
  id: z.string().min(1),
  time: z.string().min(1),
  title: z.string().min(1),
  owner: z.string().min(1),
  notes: z.string(),
});

export const BudgetCategorySchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  allocatedInr: z.number().min(0),
  percent: z.number().min(0).max(100),
  notes: z.string(),
});

export const UtsavPlanSchema = z.object({
  brief: EventBriefSchema,
  summary: z.string().min(1),
  timeline: z.array(TimelineItemSchema).min(1),
  budgetBreakdown: z.array(BudgetCategorySchema).min(1),
  checklist: z.array(z.string().min(1)).min(1),
  menuIdeas: z.array(z.string().min(1)).min(1),
});

export const GuestEntrySchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(80),
  side: z.enum(['Bride', 'Groom', 'Family & Friends']),
  dietary: z.enum(['Veg', 'Jain', 'Non-Veg']),
  rsvp: z.enum(['confirmed', 'pending', 'declined']),
  plusOnes: z.number().int().min(0).max(20),
});

export const InviteConfigSchema = z.object({
  hostNames: z.string().trim().min(1).max(120),
  eventTitle: z.string().trim().min(1).max(120),
  date: z.string().trim().min(1).max(60),
  venue: z.string().trim().min(1).max(140),
  dressCode: z.string().trim().max(100),
  rsvpContact: z.string().trim().max(80),
});

export const StreamEventSchema = z.object({
  type: z.enum(['token', 'plan', 'done', 'error']),
  text: z.string().optional(),
  plan: UtsavPlanSchema.optional(),
  message: z.string().optional(),
});

export type ValidatedChatRequest = z.infer<typeof ChatRequestSchema>;
