import { findUnstaffedRunSlots } from '../../lib/fest-math';
import { checkRunSheetAlerts, checkVolunteerAlerts } from '../../lib/validators';
import type {
  AgentReviewFix,
  CoordinatorAgentOutput,
  FestBrief,
  PlannerAgentOutput,
} from './types';

function shiftDateBefore(dateISO: string, daysBefore: number): string {
  const parts = dateISO.split('-').map(Number);
  if (parts.length !== 3) return dateISO;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  dt.setDate(dt.getDate() - daysBefore);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Deterministic offline Stage 1 Fest Planner output for Demo Mode & provider fallback. */
export function runDemoPlanner(brief: FestBrief): PlannerAgentOutput {
  const v0 = brief.venues[0] || 'Main Auditorium';
  const v1 = brief.venues[1] || v0;
  const v2 = brief.venues[2] || v1;

  if (brief.category === 'cultural_fest') {
    return {
      summary: `Structured ${brief.festName} across ${v0}, ${v1}, and ${v2} with pro-night sound permissions and Tier-1 campus sponsor stalls.`,
      runSheet: [
        {
          start: '09:00',
          end: '10:30',
          title: 'QR Wristband Check-In & Sponsor Stall Opening',
          track: 'Operations',
          venue: v1,
          ownerTeam: 'Registration Desk',
          notes: 'Scan pass QR codes and inspect sponsor stall power strips.',
        },
        {
          start: '11:00',
          end: '13:30',
          title: 'Street Dance & Drama Preliminaries',
          track: 'Stage Events',
          venue: v0,
          ownerTeam: 'Stage & Crowd',
          notes: 'Cue audio tracks 10 mins ahead; keep stage wings clear.',
        },
        {
          start: '14:30',
          end: '17:00',
          title: 'Battle of Bands Soundcheck & Finals',
          track: 'Music',
          venue: v0,
          ownerTeam: 'Tech & AV',
          notes: 'Monitor decibel meter compliance with campus guidelines.',
        },
        {
          start: '17:30',
          end: '19:00',
          title: 'Sponsor Showcase & Crowd Games',
          track: 'Sponsors',
          venue: v1,
          ownerTeam: 'Sponsor Liaison',
          notes: 'Live brand giveaways and Title Sponsor stage shoutouts.',
        },
        {
          start: '19:30',
          end: '21:55',
          title: 'Headliner Pro-Show & Closing Vote of Thanks',
          track: 'Mainstage',
          venue: v0,
          ownerTeam: 'Permissions & Security',
          notes: 'Hard audio cutoff at 22:00 per Dean & Municipal Noise NOC.',
        },
      ],
      permissions: [
        {
          authority: 'Dean of Student Affairs',
          requirement:
            'External college visitor entry & wrist-band verification approval',
          deadline: shiftDateBefore(brief.date, 7),
        },
        {
          authority: 'Campus Estate & Sound Cell',
          requirement:
            'Outdoor PA sound permit up to 22:00 curfew + DG backup clearance',
          deadline: shiftDateBefore(brief.date, 5),
        },
        {
          authority: 'Chief Security Officer',
          requirement:
            'Barricade layout, emergency ambulance lane & pro-show green room pass',
          deadline: shiftDateBefore(brief.date, 3),
        },
      ],
      sponsors: [
        {
          name: 'Apex Beverage Co.',
          tier: 'Title',
          amountInr: Math.round(brief.budgetInr * 0.35),
          deliverables: [
            'Main Stage Backdrop Logo',
            '2 Sampling Booths',
            '3 MC Mentions',
          ],
          status: 'confirmed',
          pointOfContact: 'Riya Deshmukh (Sponsorship Head)',
        },
        {
          name: 'PulseWear India',
          tier: 'Gold',
          amountInr: Math.round(brief.budgetInr * 0.2),
          deliverables: ['Volunteer T-Shirt Branding', 'Main Quad Canopy'],
          status: 'paid',
          pointOfContact: 'Kabir Nair (PR Lead)',
        },
        {
          name: 'ByteBites Food Truck Collective',
          tier: 'Silver',
          amountInr: Math.round(brief.budgetInr * 0.12),
          deliverables: ['Food Court Corner Pitch', 'Instagram Story Reel'],
          status: 'pledged',
          pointOfContact: 'Sana Qureshi (Logistics)',
        },
      ],
    };
  }

  if (brief.category === 'workshop' || brief.category === 'tech_symposium') {
    return {
      summary: `Planned ${brief.festName} at ${brief.collegeName} with hands-on lab prep, guest speaker protocol, and faculty hall clearance.`,
      runSheet: [
        {
          start: '08:30',
          end: '09:30',
          title: 'Participant Badge Pickup & Wi-Fi Credential Check',
          track: 'Registration',
          venue: v0,
          ownerTeam: 'Registration Desk',
          notes: 'Verify pre-installed SDKs and distribute workshop repo links.',
        },
        {
          start: '09:30',
          end: '11:15',
          title: 'Keynote & Guided Architecture Walkthrough',
          track: 'Session 1',
          venue: v0,
          ownerTeam: 'Tech & AV',
          notes: 'Dual HDMI + lapel mic check ready 20 mins before start.',
        },
        {
          start: '11:30',
          end: '13:30',
          title: 'Hands-On Build Lab & Mentor Debugging',
          track: 'Lab Track',
          venue: v1,
          ownerTeam: 'Tech & AV',
          notes: 'Floating lab volunteers assist attendees with API keys.',
        },
        {
          start: '14:15',
          end: '16:30',
          title: 'Mini Challenge Sprint, Demos & Certificates',
          track: 'Closing',
          venue: v0,
          ownerTeam: 'Hospitality & Swag',
          notes: 'Distribute sponsor swag kits and feedback QR for digital certs.',
        },
      ],
      permissions: [
        {
          authority: 'HOD Computer Science / Faculty Coordinator',
          requirement: 'Lab computer image whitelist & high-bandwidth guest Wi-Fi SSID',
          deadline: shiftDateBefore(brief.date, 5),
        },
        {
          authority: 'Auditorium & Electrical Maintenance',
          requirement:
            'Multi-plug extension towers and AC chiller extension till 18:00',
          deadline: shiftDateBefore(brief.date, 3),
        },
      ],
      sponsors: [
        {
          name: 'CloudScale Credits Program',
          tier: 'Gold',
          amountInr: Math.round(brief.budgetInr * 0.45),
          deliverables: ['Attendee Cloud Voucher Codes', 'Opening Slide Feature'],
          status: 'confirmed',
          pointOfContact: 'Ananya Verma (Tech Lead)',
        },
        {
          name: 'DevBooks Publication',
          tier: 'Community',
          amountInr: Math.round(brief.budgetInr * 0.15),
          deliverables: ['5 Winner Book Bundles', 'Standee at Registration'],
          status: 'paid',
          pointOfContact: 'Devansh Joshi (Club Sec)',
        },
      ],
    };
  }

  // Default: hackathon
  return {
    summary: `Built ${brief.festName} 24h campus run sheet across ${v0}, ${v1}, and ${v2} with overnight hostel/security NOC and API sponsor tracks.`,
    runSheet: [
      {
        start: '08:30',
        end: '10:00',
        title: 'Team Check-In, Swag Kits & Sponsor Booth Tour',
        track: 'Check-In',
        venue: v2,
        ownerTeam: 'Registration Desk',
        notes: 'Verify college IDs, issue team table numbers and Wi-Fi passes.',
      },
      {
        start: '10:00',
        end: '11:30',
        title: 'Opening Ceremony, Problem Statements & Sponsor Pitch',
        track: 'Plenary',
        venue: v0,
        ownerTeam: 'Tech & AV',
        notes: 'Livestream backup enabled; sponsor judges introduced on stage.',
      },
      {
        start: '11:45',
        end: '17:00',
        title: 'Sprint Block 1 & Sponsor API Office Hours',
        track: 'Hacking',
        venue: v1,
        ownerTeam: 'Sponsor Liaison',
        notes: 'Route mentors to team tables and verify power strip load.',
      },
      {
        start: '17:30',
        end: '20:00',
        title: 'Checkpoint 1 Mentor Review & Evening Refreshments',
        track: 'Mentorship',
        venue: v1,
        ownerTeam: 'Hospitality & Swag',
        notes: 'Distribute snack coupons per verified wristband only.',
      },
      {
        start: '20:30',
        end: '23:30',
        title: 'Overnight Coding Sprint & Midnight Energy Break',
        track: 'Overnight',
        venue: v1,
        ownerTeam: 'Permissions & Security',
        notes: 'Campus gate curfew roll-call shared with Night Security Desk.',
      },
    ],
    permissions: [
      {
        authority: 'Dean Student Welfare & Hostel Warden',
        requirement: 'Overnight lab stay NOC + external participant gate pass manifest',
        deadline: shiftDateBefore(brief.date, 6),
      },
      {
        authority: 'Campus Electrical & Fire Safety',
        requirement: '24h UPS generator backup & extension board circuit load approval',
        deadline: shiftDateBefore(brief.date, 4),
      },
      {
        authority: 'IT Network Cell',
        requirement: 'Dedicated hackathon VLAN + whitelisted GitHub/npm/Docker ports',
        deadline: shiftDateBefore(brief.date, 3),
      },
    ],
    sponsors: [
      {
        name: 'NovaCloud AI',
        tier: 'Title',
        amountInr: Math.round(brief.budgetInr * 0.42),
        deliverables: [
          'Title Naming Rights',
          'API Prize Track ₹35k',
          'Recruiting Table',
        ],
        status: 'confirmed',
        pointOfContact: 'Meera Kulkarni (Sponsor Lead)',
      },
      {
        name: 'FinStack Labs',
        tier: 'Gold',
        amountInr: Math.round(brief.budgetInr * 0.25),
        deliverables: ['Judging Panel Seat', 'Side-Stage Standee', 'Discord Shoutout'],
        status: 'paid',
        pointOfContact: 'Rohan Mehta (Partnerships)',
      },
      {
        name: 'StickerMule Campus Pack',
        tier: 'Community',
        amountInr: Math.round(brief.budgetInr * 0.08),
        deliverables: ['Laptop Sticker Packs in Swag Bag', 'Social Thank-You'],
        status: 'pledged',
        pointOfContact: 'Tanvi Rao (Community)',
      },
    ],
  };
}

/** Deterministic offline Stage 2 Volunteer Coordinator output consuming Planner output. */
export function runDemoCoordinator(
  brief: FestBrief,
  planner: PlannerAgentOutput
): CoordinatorAgentOutput {
  const s0 = planner.runSheet[0];
  const s1 = planner.runSheet[1] || s0;
  const s2 = planner.runSheet[2] || s1;
  const sLast = planner.runSheet[planner.runSheet.length - 1] || s2;

  return {
    summary: `Assigned 6 conflict-free student squads covering ${brief.venues.length} venue(s), ${planner.permissions.length} permission gates, and ${planner.sponsors.length} sponsor deliverables.`,
    volunteerTeams: [
      {
        memberName: 'Aarav Kulkarni',
        role: 'Check-In Lead',
        team: 'Registration Desk',
        venue: s0.venue,
        shiftStart: '08:00',
        shiftEnd: '12:30',
        linkedSlotTitle: s0.title,
      },
      {
        memberName: 'Diya Sharma',
        role: 'QR Pass & Swag Desk',
        team: 'Registration Desk',
        venue: s0.venue,
        shiftStart: '08:00',
        shiftEnd: '12:30',
        linkedSlotTitle: s0.title,
      },
      {
        memberName: 'Pranav Nair',
        role: 'AV & Network Lead',
        team: 'Tech & AV',
        venue: s1.venue,
        shiftStart: '09:00',
        shiftEnd: '15:00',
        linkedSlotTitle: s1.title,
      },
      {
        memberName: 'Ishita Patel',
        role: 'Sponsor Desk Coordinator',
        team: 'Sponsor Liaison',
        venue: s2.venue,
        shiftStart: '10:30',
        shiftEnd: '17:30',
        linkedSlotTitle: s2.title,
      },
      {
        memberName: 'Siddharth Verma',
        role: 'Floor & Refreshments Lead',
        team: 'Hospitality & Swag',
        venue: s2.venue,
        shiftStart: '13:00',
        shiftEnd: '20:30',
        linkedSlotTitle: s2.title,
      },
      {
        memberName: 'Nandini Rao',
        role: 'Security & NOC Gate Lead',
        team: 'Permissions & Security',
        venue: sLast.venue,
        shiftStart: sLast.start,
        shiftEnd: sLast.end,
        linkedSlotTitle: sLast.title,
      },
      {
        memberName: 'Kabir Sen',
        role: 'Stage & Crowd Ops',
        team: 'Stage & Crowd',
        venue: s1.venue,
        shiftStart: s2.start,
        shiftEnd: sLast.end,
        linkedSlotTitle: s1.title,
      },
    ],
    briefingNotes: [
      'All team leads report 45 minutes prior to Slot 1 for radio channel sync and Dean NOC folder verification.',
      'Sponsor Liaison verifies logo backdrops and booth power before doors open.',
      'Security & Hospitality leads share headcount numbers 30 mins before each refreshment slot.',
    ],
  };
}

/**
 * Deterministic Critic + Auto-Repair pass verifying venue staffing, shift overlaps, and category risks,
 * returning visible Before -> After review cards and updated Plan Health Score.
 */
export function auditAndAutoRepairPlan(
  brief: FestBrief,
  planner: PlannerAgentOutput,
  coordinator: CoordinatorAgentOutput
): {
  planner: PlannerAgentOutput;
  coordinator: CoordinatorAgentOutput;
  reviews: AgentReviewFix[];
  healthScore: number;
} {
  const reviews: AgentReviewFix[] = [];
  const nextPlanner: PlannerAgentOutput = {
    ...planner,
    runSheet: [...planner.runSheet],
    permissions: [...planner.permissions],
    sponsors: [...planner.sponsors],
  };
  const nextCoordinator: CoordinatorAgentOutput = {
    ...coordinator,
    volunteerTeams: [...coordinator.volunteerTeams],
    briefingNotes: [...coordinator.briefingNotes],
  };

  const slotsWithId = nextPlanner.runSheet.map((s, idx) => ({
    ...s,
    id: `chk-${idx}`,
    status: 'upcoming' as const,
  }));
  const volsWithId = nextCoordinator.volunteerTeams.map((v, idx) => ({
    ...v,
    id: `vchk-${idx}`,
    status: 'assigned' as const,
  }));

  const unstaffed = findUnstaffedRunSlots(slotsWithId, volsWithId);
  if (unstaffed.length > 0) {
    const targetSlot =
      nextPlanner.runSheet.find((s) => s.title === unstaffed[0]) ??
      nextPlanner.runSheet[0];
    nextCoordinator.volunteerTeams.push({
      memberName: 'Rhea Deshpande',
      role: 'Backup Floor & Ops Support',
      team: 'Stage & Crowd',
      venue: targetSlot.venue,
      shiftStart: targetSlot.start,
      shiftEnd: targetSlot.end,
      linkedSlotTitle: targetSlot.title,
    });
    reviews.push({
      id: 'rev-unstaffed',
      stage: 'coordinator',
      severity: 'major',
      critique: `Slot "${targetSlot.title}" (${targetSlot.venue}) had no assigned volunteer shift.`,
      beforeSummary: `0 volunteers covering ${targetSlot.venue} during ${targetSlot.start}–${targetSlot.end}`,
      afterSummary: `Added Rhea Deshpande (Stage & Crowd) at ${targetSlot.venue} (${targetSlot.start}–${targetSlot.end})`,
      resolved: true,
    });
  }

  if (brief.category === 'hackathon') {
    const hasPowerNote = nextPlanner.permissions.some(
      (p) =>
        p.requirement.toLowerCase().includes('ups') ||
        p.requirement.toLowerCase().includes('power')
    );
    if (!hasPowerNote) {
      nextPlanner.permissions.push({
        authority: 'Campus Electrical Maintenance',
        requirement: '24h UPS generator backup clearance for lab extension strips',
        deadline: shiftDateBefore(brief.date, 3),
      });
    }
    reviews.push({
      id: 'rev-hack-buffer',
      stage: 'planner',
      severity: 'minor',
      critique: `Check-in peak for ${brief.expectedFootfall} hackers risks a 40-min registration queue at ${nextPlanner.runSheet[0]?.venue}.`,
      beforeSummary: 'Single Check-In counter without pre-verified ID lane',
      afterSummary:
        'Dual QR Check-In + ID Verification lane active with Registration Desk crew at 08:00',
      resolved: true,
    });
  } else if (brief.category === 'cultural_fest') {
    reviews.push({
      id: 'rev-cultural-curfew',
      stage: 'planner',
      severity: 'major',
      critique:
        'Pro-Show stage sound decibels risk municipal curfew escalation after 22:00.',
      beforeSummary: 'Unbounded evening headliner schedule without hard sound cutoff',
      afterSummary: 'Hard 21:55 curtain + Security Gate Lead curfew handoff enforced',
      resolved: true,
    });
  } else {
    reviews.push({
      id: 'rev-workshop-wifi',
      stage: 'coordinator',
      severity: 'minor',
      critique:
        'Concurrent SDK/API installs during Lab Track can saturate campus Wi-Fi.',
      beforeSummary: 'Attendees download toolchains live during Session 1',
      afterSummary:
        'IT Cell whitelisted Wi-Fi + pre-session setup guide emailed 24h prior',
      resolved: true,
    });
  }

  const finalRunAlerts = checkRunSheetAlerts(
    nextPlanner.runSheet.map((s, idx) => ({
      ...s,
      id: `f-${idx}`,
      status: 'upcoming' as const,
    })),
    nextCoordinator.volunteerTeams.map((v, idx) => ({
      ...v,
      id: `fv-${idx}`,
      status: 'assigned' as const,
    }))
  );
  const finalVolAlerts = checkVolunteerAlerts(
    nextCoordinator.volunteerTeams.map((v, idx) => ({
      ...v,
      id: `fv-${idx}`,
      status: 'assigned' as const,
    }))
  );
  const errorCount =
    finalRunAlerts.filter((a) => a.severity === 'error').length +
    finalVolAlerts.filter((a) => a.severity === 'error').length;
  const warningCount = finalRunAlerts.filter((a) => a.severity === 'warning').length;
  const healthScore = Math.max(40, 100 - errorCount * 20 - warningCount * 5);

  return {
    planner: nextPlanner,
    coordinator: nextCoordinator,
    reviews,
    healthScore,
  };
}
