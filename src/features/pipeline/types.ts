/**
 * Core domain contracts shared across FestFlow's 2-stage AI pipeline and feature modules.
 */

export type FestEventCategory =
  'hackathon' | 'workshop' | 'cultural_fest' | 'tech_symposium';

export type EngineMode = 'server_live' | 'demo_backup';

export type NavSectionId =
  'overview' | 'run_sheet' | 'volunteers' | 'sponsors' | 'estimator' | 'prompts';

export interface FestBrief {
  festName: string;
  category: FestEventCategory;
  collegeName: string;
  date: string; // YYYY-MM-DD
  expectedFootfall: number;
  budgetInr: number;
  campusReach: number;
  ticketPriceInr: number;
  teamSizeAvg: number;
  venues: string[];
  notes: string;
}

export type RunSlotStatus = 'upcoming' | 'live' | 'done';

export interface RunSheetSlot {
  id: string;
  start: string; // HH:MM (24h)
  end: string; // HH:MM (24h)
  title: string;
  track: string;
  venue: string;
  ownerTeam: string;
  status: RunSlotStatus;
  notes: string;
}

export type PermissionStatus = 'pending' | 'submitted' | 'approved';

export interface PermissionApproval {
  id: string;
  authority: string;
  requirement: string;
  deadline: string; // YYYY-MM-DD
  status: PermissionStatus;
}

export type SponsorTier = 'Title' | 'Gold' | 'Silver' | 'Community';
export type SponsorStatus = 'pledged' | 'confirmed' | 'paid';

export interface SponsorDeal {
  id: string;
  name: string;
  tier: SponsorTier;
  amountInr: number;
  deliverables: string[];
  status: SponsorStatus;
  pointOfContact: string;
}

export type VolunteerTeamName =
  | 'Registration Desk'
  | 'Tech & AV'
  | 'Sponsor Liaison'
  | 'Stage & Crowd'
  | 'Hospitality & Swag'
  | 'Permissions & Security';

export type VolunteerStatus = 'assigned' | 'active' | 'completed';

export interface VolunteerAssignment {
  id: string;
  memberName: string;
  role: string;
  team: VolunteerTeamName;
  venue: string;
  shiftStart: string; // HH:MM
  shiftEnd: string; // HH:MM
  linkedSlotTitle: string;
  status: VolunteerStatus;
}

export interface PlannerAgentOutput {
  summary: string;
  runSheet: Array<Omit<RunSheetSlot, 'id' | 'status'>>;
  permissions: Array<Omit<PermissionApproval, 'id' | 'status'>>;
  sponsors: Array<Omit<SponsorDeal, 'id'>>;
}

export interface CoordinatorAgentOutput {
  summary: string;
  volunteerTeams: Array<Omit<VolunteerAssignment, 'id' | 'status'>>;
  briefingNotes: string[];
}

export interface PipelineConfig {
  mode: EngineMode;
  provider: 'gemini' | 'openai';
  model: string;
}

export type PipelineStageId = 'planner' | 'coordinator' | 'critic';
export type PipelineStageStatus = 'idle' | 'running' | 'done' | 'error';

export interface PipelineEvent {
  stage: PipelineStageId;
  status: PipelineStageStatus;
  message: string;
  time: string;
}

export interface AgentReviewFix {
  id: string;
  stage: 'planner' | 'coordinator';
  severity: 'critical' | 'major' | 'minor';
  critique: string;
  beforeSummary: string;
  afterSummary: string;
  resolved: boolean;
}

export interface FestPlanState {
  brief: FestBrief;
  plannerSummary: string;
  coordinatorSummary: string;
  runSheet: RunSheetSlot[];
  permissions: PermissionApproval[];
  sponsors: SponsorDeal[];
  volunteerTeams: VolunteerAssignment[];
  briefingNotes: string[];
  reviews: AgentReviewFix[];
  healthScore: number;
  lastChangeNote?: string;
  usedDemoFallback: boolean;
}

export interface ValidationAlert {
  id: string;
  area: 'run_sheet' | 'volunteers' | 'sponsors';
  severity: 'error' | 'warning';
  message: string;
}
