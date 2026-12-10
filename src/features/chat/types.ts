export type UtsavEventType =
  'haldi' | 'mehendi' | 'sangeet' | 'wedding' | 'engagement' | 'puja' | 'birthday';

export type DietaryPreference = 'Veg' | 'Jain' | 'Non-Veg';
export type RsvpStatus = 'confirmed' | 'pending' | 'declined';
export type FamilySide = 'Bride' | 'Groom' | 'Family & Friends';

export interface EventBrief {
  eventType: UtsavEventType;
  title: string;
  date: string;
  city: string;
  guests: number;
  budgetInr: number;
  perPlateLimitInr: number;
  dietaryStyle: 'Pure Veg' | 'Veg + Jain' | 'Mixed';
}

export interface TimelineItem {
  id: string;
  time: string;
  title: string;
  owner: string;
  notes: string;
}

export interface BudgetCategory {
  id: string;
  label: string;
  allocatedInr: number;
  percent: number;
  notes: string;
}

export interface GuestEntry {
  id: string;
  name: string;
  side: FamilySide;
  dietary: DietaryPreference;
  rsvp: RsvpStatus;
  plusOnes: number;
}

export interface InviteConfig {
  hostNames: string;
  eventTitle: string;
  date: string;
  venue: string;
  dressCode: string;
  rsvpContact: string;
}

export interface UtsavPlan {
  brief: EventBrief;
  summary: string;
  timeline: TimelineItem[];
  budgetBreakdown: BudgetCategory[];
  checklist: string[];
  menuIdeas: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  planSnapshot?: UtsavPlan;
}

export interface StreamEvent {
  type: 'token' | 'plan' | 'done' | 'error';
  text?: string;
  plan?: UtsavPlan;
  message?: string;
}
