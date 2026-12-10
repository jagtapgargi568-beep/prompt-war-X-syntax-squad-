import type {
  BudgetCategory,
  EventBrief,
  GuestEntry,
  InviteConfig,
  UtsavEventType,
  UtsavPlan,
} from '../features/chat/types';

export const EVENT_LABELS: Record<UtsavEventType, string> = {
  haldi: 'Haldi Ceremony',
  mehendi: 'Mehendi Afternoon',
  sangeet: 'Sangeet Night',
  wedding: 'Wedding Ceremony',
  engagement: 'Engagement / Roka',
  puja: 'Griha Pravesh / Puja',
  birthday: 'Family Milestone Birthday',
};

const DEFAULT_BRIEF: EventBrief = {
  eventType: 'haldi',
  title: 'Shubh Haldi Celebration',
  date: '2026-12-20',
  city: 'Jaipur',
  guests: 120,
  budgetInr: 150000,
  perPlateLimitInr: 500,
  dietaryStyle: 'Pure Veg',
};

/** Parses natural-language user messages into partial EventBrief fields. */
export function extractContextFromText(
  text: string,
  prev: Partial<EventBrief>
): Partial<EventBrief> {
  const lower = text.toLowerCase();
  const next: Partial<EventBrief> = { ...prev };

  const typePairs: Array<[RegExp, UtsavEventType]> = [
    [/\bhaldi\b/, 'haldi'],
    [/\bmehendi|mehndi\b/, 'mehendi'],
    [/\bsangeet\b/, 'sangeet'],
    [/\bwedding|shaadi|vivah\b/, 'wedding'],
    [/\bengagement|roka|ring\b/, 'engagement'],
    [/\bpuja|pooja|griha|housewarming\b/, 'puja'],
    [/\bbirthday|anniversary\b/, 'birthday'],
  ];
  for (const [pattern, evType] of typePairs) {
    if (pattern.test(lower)) {
      next.eventType = evType;
      next.title = EVENT_LABELS[evType];
      break;
    }
  }

  const guestMatch =
    lower.match(/\b(\d{2,4})\s*(?:guests|people|pax|persons|invites)\b/) ??
    (!lower.includes('₹') && !lower.includes('/plate')
      ? lower.match(/\b(\d{2,4})\b/)
      : null);
  if (guestMatch) {
    const count = Number(guestMatch[1]);
    if (count >= 10 && count <= 5000) {
      next.guests = count;
    }
  }

  const plateMatch = lower.match(/₹?\s*(\d{3,4})\s*(?:\/|\s*per\s*)plate/);
  if (plateMatch) {
    next.perPlateLimitInr = Number(plateMatch[1]);
  }

  const lakhMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|l)\b/);
  const kMatch = lower.match(/₹?\s*(\d{2,4})\s*k\b/);
  const rawBudgetMatch = lower.match(/budget[^\d]{0,12}(\d{4,8})/);
  if (lakhMatch) {
    next.budgetInr = Math.round(Number(lakhMatch[1]) * 100000);
  } else if (kMatch) {
    next.budgetInr = Number(kMatch[1]) * 1000;
  } else if (rawBudgetMatch) {
    next.budgetInr = Number(rawBudgetMatch[1]);
  }

  if (/\bjain\b/.test(lower)) next.dietaryStyle = 'Veg + Jain';
  else if (/\bveg\b/.test(lower)) next.dietaryStyle = 'Pure Veg';

  const dateMatch = text.match(
    /\b(\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]{3,9}(?:\s+\d{4})?)\b/
  );
  if (dateMatch) {
    next.date = dateMatch[1];
  }

  const cityMatch = text.match(/\bin\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/);
  if (cityMatch) {
    next.city = cityMatch[1];
  }

  return next;
}

/** Returns the next friendly follow-up question when key event details are missing. */
export function getNextFollowUpQuestion(ctx: Partial<EventBrief>): string | null {
  if (!ctx.eventType) {
    return 'Which celebration are we planning — Haldi, Mehendi, Sangeet, Wedding, Engagement, or a Puja?';
  }
  if (!ctx.city || !ctx.date) {
    return `Lovely! Which city and tentative date are you thinking for your ${EVENT_LABELS[ctx.eventType]}?`;
  }
  if (!ctx.guests || !ctx.budgetInr) {
    return `Got it (${ctx.city}, ${ctx.date}). Roughly how many guests and what total budget (in ₹) should we plan around?`;
  }
  return null;
}

/** Generates a complete deterministic Shubh Utsav plan from partial or full EventBrief inputs. */
export function buildDefaultPlan(partial: Partial<EventBrief>): UtsavPlan {
  const brief: EventBrief = {
    ...DEFAULT_BRIEF,
    ...partial,
    title:
      partial.title ||
      (partial.eventType ? EVENT_LABELS[partial.eventType] : DEFAULT_BRIEF.title),
  };

  const cateringInr = Math.min(
    Math.round(brief.budgetInr * 0.45),
    brief.guests * brief.perPlateLimitInr
  );
  const remaining = Math.max(0, brief.budgetInr - cateringInr);

  const weights = [
    {
      id: 'cat-venue',
      label: 'Venue & Pandal / Lawn',
      pct: 0.34,
      notes: 'Lawn, seating, stage backdrop, and generator backup',
    },
    {
      id: 'cat-decor',
      label: 'Floral Decor & Marigold',
      pct: 0.24,
      notes: 'Genda phool garlands, entrance toran, and photo corner',
    },
    {
      id: 'cat-photo',
      label: 'Photography & Reels',
      pct: 0.16,
      notes: 'Candid stills and family portrait coverage',
    },
    {
      id: 'cat-music',
      label: 'Dhol, Folk & Sound',
      pct: 0.12,
      notes: 'Acoustic sound setup and traditional dhol welcome',
    },
    {
      id: 'cat-gifts',
      label: 'Invites & Return Favors',
      pct: 0.08,
      notes: 'Mithai boxes, kumkum hampers, and digital cards',
    },
    {
      id: 'cat-buffer',
      label: 'Contingency Reserve',
      pct: 0.06,
      notes: 'Last-minute extra plates, transport, and tips',
    },
  ];

  const cateringPct = Math.round((cateringInr / Math.max(1, brief.budgetInr)) * 100);
  const budgetBreakdown: BudgetCategory[] = [
    {
      id: 'cat-catering',
      label: `Catering (${brief.guests} × ₹${brief.perPlateLimitInr})`,
      allocatedInr: cateringInr,
      percent: cateringPct,
      notes: `${brief.dietaryStyle} live chaat, welcome drinks, and thali/buffet`,
    },
    ...weights.map((w) => {
      const amount = Math.round(remaining * w.pct);
      return {
        id: w.id,
        label: w.label,
        allocatedInr: amount,
        percent: Math.round((amount / Math.max(1, brief.budgetInr)) * 100),
        notes: w.notes,
      };
    }),
  ];

  const timeline = [
    {
      id: 'tl-1',
      time: '09:30',
      title: 'Decor & Floral Setup Check',
      owner: 'Decor Lead',
      notes: 'Inspect marigold torans, seating cushions, and brass urlis.',
    },
    {
      id: 'tl-2',
      time: '10:30',
      title: 'Family Welcome & Chaas / Thandai Counter',
      owner: 'Hospitality Lead',
      notes: 'Greet elders with tilak and chilled welcome drinks.',
    },
    {
      id: 'tl-3',
      time: '11:15',
      title: `Main ${EVENT_LABELS[brief.eventType]} Rituals`,
      owner: 'Family Elders & Priest',
      notes: 'Arrange puja thali, organic haldi/mehendi bowls, and folk playlist.',
    },
    {
      id: 'tl-4',
      time: '13:00',
      title: `${brief.dietaryStyle} Feast & Mithai Service`,
      owner: 'Catering Lead',
      notes: `Target ₹${brief.perPlateLimitInr}/plate with separate Jain counter.`,
    },
    {
      id: 'tl-5',
      time: '14:30',
      title: 'Family Portraits & Return Gift Distribution',
      owner: 'Photo & Gift Lead',
      notes: 'Group photos by family branch and hand out favor hampers.',
    },
  ];

  const menuIdeas =
    brief.dietaryStyle === 'Mixed'
      ? [
          'Welcome: Masala Chaas, Rose Thandai & Aam Panna',
          'Starters: Paneer Tikka, Hara Bhara Kebab, Tandoori Skewers',
          'Main: Dal Makhani, Seasonal Sabzi, Jeera Pulao, Assorted Naan',
          'Desserts: Hot Jalebi with Rabri & Kesar Rasmalai',
        ]
      : [
          'Welcome: Kesar Thandai, Masala Chaas & Fresh Lime Mint',
          'Live Counters: Banarasi Chaat, Mini Kachori & Dhokla',
          `Main (${brief.dietaryStyle}): Dal Tadka, Paneer Lababdar, Aloo Gobhi, Pulao & Phulkas`,
          'Desserts: Moong Dal Halwa & Pistachio Kulfi',
        ];

  const checklist = [
    `Confirm ${brief.city} venue availability for ${brief.date}`,
    `Lock ${brief.dietaryStyle} caterer at ₹${brief.perPlateLimitInr}/plate for ${brief.guests} guests`,
    'Send WhatsApp Save-the-Date & collect dietary/Jain counts',
    'Order marigold garlands, brass diyas, and return-gift hampers 7 days prior',
    'Assign 1 family coordinator each for elders, parking, and photography',
  ];

  return {
    brief,
    summary: `Tailored ${EVENT_LABELS[brief.eventType]} in ${brief.city} on ${brief.date} for ${brief.guests} guests within ₹${brief.budgetInr.toLocaleString('en-IN')}.`,
    timeline,
    budgetBreakdown,
    checklist,
    menuIdeas,
  };
}

export interface BudgetMetrics {
  totalAllocatedInr: number;
  remainingInr: number;
  cateringTotalInr: number;
  isOverBudget: boolean;
}

/** Computes total allocated ₹, remaining buffer, and over-budget flag. */
export function computeBudgetMetrics(
  totalBudgetInr: number,
  guests: number,
  perPlateInr: number,
  items: BudgetCategory[]
): BudgetMetrics {
  const totalAllocatedInr = items.reduce((sum, item) => sum + item.allocatedInr, 0);
  const remainingInr = totalBudgetInr - totalAllocatedInr;
  return {
    totalAllocatedInr,
    remainingInr,
    cateringTotalInr: Math.max(0, guests) * Math.max(0, perPlateInr),
    isOverBudget: totalAllocatedInr > totalBudgetInr,
  };
}

export interface GuestStats {
  totalHeadcount: number;
  confirmedHeadcount: number;
  pendingCount: number;
  vegCount: number;
  jainCount: number;
  nonVegCount: number;
}

/** Computes guest list RSVP and dietary headcounts including plus-ones. */
export function computeGuestStats(guests: GuestEntry[]): GuestStats {
  let totalHeadcount = 0;
  let confirmedHeadcount = 0;
  let pendingCount = 0;
  let vegCount = 0;
  let jainCount = 0;
  let nonVegCount = 0;

  for (const g of guests) {
    const seats = 1 + Math.max(0, g.plusOnes);
    if (g.rsvp !== 'declined') {
      totalHeadcount += seats;
    }
    if (g.rsvp === 'confirmed') {
      confirmedHeadcount += seats;
    } else if (g.rsvp === 'pending') {
      pendingCount += 1;
    }
    if (g.rsvp !== 'declined') {
      if (g.dietary === 'Veg') vegCount += seats;
      else if (g.dietary === 'Jain') jainCount += seats;
      else nonVegCount += seats;
    }
  }

  return {
    totalHeadcount,
    confirmedHeadcount,
    pendingCount,
    vegCount,
    jainCount,
    nonVegCount,
  };
}

/** Formats a warm Indian family invitation message ready for WhatsApp or print. */
export function buildInviteText(invite: InviteConfig): string {
  const lines = [
    `✨ Shubh Utsav Invitation ✨`,
    ``,
    `With the blessings of our elders, ${invite.hostNames} joyfully invite you to`,
    `*${invite.eventTitle}*`,
    ``,
    `📅 Date: ${invite.date}`,
    `📍 Venue: ${invite.venue}`,
  ];
  if (invite.dressCode.trim()) {
    lines.push(`👗 Dress Code: ${invite.dressCode.trim()}`);
  }
  if (invite.rsvpContact.trim()) {
    lines.push(`📞 RSVP: ${invite.rsvpContact.trim()}`);
  }
  lines.push(``, `Your presence and blessings mean the world to our family!`);
  return lines.join('\n');
}
