import type { FestBrief, FestEventCategory } from './types';

function futureIsoDate(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const PLANNER_AGENT_NAME = 'Stage 1 — Fest Planner';
export const COORDINATOR_AGENT_NAME = 'Stage 2 — Volunteer Coordinator';

/** Fresh Stage 1 system prompt tailored for college fests, permissions, venues, and sponsors. */
export const PLANNER_SYSTEM_PROMPT = `Role:
You are the Lead College Fest & Tech Event Planner for campus organizing committees.

Task:
Given a college event brief (festName, category, collegeName, date, expectedFootfall, budgetInr, ticketPriceInr, venues, notes), generate a concrete day-of run sheet, campus permissions checklist, and sponsor deal pipeline.

Rules:
1. Build a conflict-free day-of runSheet where end > start (24h HH:MM) and no two slots in the same venue overlap.
2. Include authentic college permissions & approvals (e.g., Dean Student Affairs NOC, Auditorium / Lab Sound & Power Approval, Campus Gate & Night Security Pass, Sponsor Booth Placement Permit) with YYYY-MM-DD deadlines on or before the event date.
3. Build a realistic sponsors pipeline sized to supplement the INR budget (tier: "Title" | "Gold" | "Silver" | "Community", deliverables array, status: "pledged" | "confirmed" | "paid", campus PoC).
4. Tailor tracks and venues specifically to the event category (hackathon, workshop, cultural_fest, or tech_symposium).
5. Reply with valid JSON only — no markdown fences, no extra prose.

Output Format:
{
  "summary": "1-2 sentence plan overview",
  "runSheet": [
    { "start": "08:30", "end": "09:30", "title": "string", "track": "string", "venue": "string", "ownerTeam": "string", "notes": "string" }
  ],
  "permissions": [
    { "authority": "string", "requirement": "string", "deadline": "YYYY-MM-DD" }
  ],
  "sponsors": [
    { "name": "string", "tier": "Title|Gold|Silver|Community", "amountInr": 50000, "deliverables": ["string"], "status": "pledged|confirmed|paid", "pointOfContact": "string" }
  ]
}`;

/** Fresh Stage 2 system prompt assigning student volunteer teams and non-overlapping shifts. */
export const COORDINATOR_SYSTEM_PROMPT = `Role:
You are the College Fest Volunteer Coordinator. You convert the Planner's day-of run sheet, campus permissions, and sponsor deliverables into concrete student volunteer shifts and briefing rules.

Task:
Assign student volunteer leads and crew across the 6 teams ("Registration Desk", "Tech & AV", "Sponsor Liaison", "Stage & Crowd", "Hospitality & Swag", "Permissions & Security") so every venue and critical run-sheet block is covered.

Rules:
1. Every shift must use 24h HH:MM format with shiftEnd > shiftStart.
2. Never double-book the same student memberName across overlapping shifts.
3. Cover check-in peaks, Sponsor Booth setup/deliverables, Auditorium/Stage AV, and Dean/Security gate verification.
4. Provide 3 to 5 concise shift-handoff briefingNotes for student leads.
5. Reply with valid JSON only — no markdown fences, no commentary.

Output Format:
{
  "summary": "1-2 sentence staffing strategy overview",
  "volunteerTeams": [
    {
      "memberName": "string",
      "role": "string",
      "team": "Registration Desk|Tech & AV|Sponsor Liaison|Stage & Crowd|Hospitality & Swag|Permissions & Security",
      "venue": "string",
      "shiftStart": "08:00",
      "shiftEnd": "12:00",
      "linkedSlotTitle": "string"
    }
  ],
  "briefingNotes": ["string"]
}`;

export const CATEGORY_LABELS: Record<FestEventCategory, string> = {
  hackathon: '24h / 36h Hackathon',
  workshop: 'Hands-on Tech Workshop',
  tech_symposium: 'Tech Fest & Symposium',
  cultural_fest: 'Cultural Fest & Pro-Show',
};

export interface FestPreset {
  id: string;
  label: string;
  brief: FestBrief;
}

export const FEST_PRESETS: FestPreset[] = [
  {
    id: 'hackcampus',
    label: 'HackCampus 24h',
    brief: {
      festName: 'HackCampus 2026',
      category: 'hackathon',
      collegeName: 'VIT Institute of Technology',
      date: futureIsoDate(21),
      expectedFootfall: 360,
      budgetInr: 240000,
      campusReach: 3200,
      ticketPriceInr: 0,
      teamSizeAvg: 4,
      venues: ['Main Auditorium', 'Innovation Lab 2', 'Atrium Booths'],
      notes:
        'Overnight campus stay approval, sponsor API workshops, midnight snacks & power backup.',
    },
  },
  {
    id: 'cloud-workshop',
    label: 'AI & Cloud Bootcamp',
    brief: {
      festName: 'GenAI BuildDay Bootcamp',
      category: 'workshop',
      collegeName: 'COEP Technological University',
      date: futureIsoDate(14),
      expectedFootfall: 180,
      budgetInr: 85000,
      campusReach: 2100,
      ticketPriceInr: 149,
      teamSizeAvg: 1,
      venues: ['Seminar Hall A', 'CS Lab Complex'],
      notes:
        'Hands-on cloud credits lab, certificate verification, projector & Wi-Fi load test.',
    },
  },
  {
    id: 'pulse-fest',
    label: 'Pulse Cultural Fest',
    brief: {
      festName: 'Pulse 26 Annual Fest',
      category: 'cultural_fest',
      collegeName: 'NIT Campus Open Arena',
      date: futureIsoDate(30),
      expectedFootfall: 1400,
      budgetInr: 650000,
      campusReach: 6000,
      ticketPriceInr: 299,
      teamSizeAvg: 1,
      venues: ['Open Air Amphitheatre', 'Main Quad Stalls', 'Green Room Wing'],
      notes:
        'Battle of bands, pro-night sound curfew 22:00, sponsor food court & QR gate wristbands.',
    },
  },
];
