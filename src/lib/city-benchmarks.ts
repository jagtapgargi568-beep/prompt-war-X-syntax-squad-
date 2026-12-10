import type { FestBrief, FestEventCategory } from '../features/pipeline/types';

export type CampusCityId = 'pune' | 'bengaluru' | 'mumbai' | 'delhi_ncr' | 'hyderabad';

export interface CityCostBenchmark {
  id: CampusCityId;
  label: string;
  auditoriumBaseInr: number;
  cateringPerHeadInr: number;
  avStageInr: number;
  securityPerGuardInr: number;
}

export const CITY_BENCHMARKS: Record<CampusCityId, CityCostBenchmark> = {
  pune: {
    id: 'pune',
    label: 'Pune (COEP / VIT / MIT)',
    auditoriumBaseInr: 25000,
    cateringPerHeadInr: 240,
    avStageInr: 32000,
    securityPerGuardInr: 1400,
  },
  bengaluru: {
    id: 'bengaluru',
    label: 'Bengaluru (RVCE / PES / IIIT)',
    auditoriumBaseInr: 38000,
    cateringPerHeadInr: 310,
    avStageInr: 45000,
    securityPerGuardInr: 1800,
  },
  mumbai: {
    id: 'mumbai',
    label: 'Mumbai (VJTI / DJ / IITB)',
    auditoriumBaseInr: 45000,
    cateringPerHeadInr: 340,
    avStageInr: 50000,
    securityPerGuardInr: 1900,
  },
  delhi_ncr: {
    id: 'delhi_ncr',
    label: 'Delhi NCR (DTU / NSUT / IIITD)',
    auditoriumBaseInr: 35000,
    cateringPerHeadInr: 290,
    avStageInr: 42000,
    securityPerGuardInr: 1700,
  },
  hyderabad: {
    id: 'hyderabad',
    label: 'Hyderabad / Chennai',
    auditoriumBaseInr: 28000,
    cateringPerHeadInr: 250,
    avStageInr: 35000,
    securityPerGuardInr: 1500,
  },
};

const CATEGORY_MULT: Record<FestEventCategory, { av: number; meals: number }> = {
  hackathon: { av: 1.0, meals: 2.2 }, // 24h meals + midnight snacks
  workshop: { av: 0.7, meals: 0.8 },
  tech_symposium: { av: 1.15, meals: 1.1 },
  cultural_fest: { av: 2.1, meals: 0.6 }, // pro-night PA + lighting rig
};

export interface CityBudgetAssessment {
  city: CityCostBenchmark;
  venueCostInr: number;
  cateringCostInr: number;
  avCostInr: number;
  securityCostInr: number;
  estimatedBaselineInr: number;
  isUnderfunded: boolean;
  gapInr: number;
}

/** Computes realistic city-grounded INR cost breakdown for a college fest brief. */
export function assessCityBudget(
  cityId: CampusCityId,
  brief: FestBrief
): CityBudgetAssessment {
  const city = CITY_BENCHMARKS[cityId];
  const mult = CATEGORY_MULT[brief.category];
  const venueCostInr = Math.round(
    city.auditoriumBaseInr * Math.max(1, brief.venues.length * 0.65)
  );
  const cateringCostInr = Math.round(
    brief.expectedFootfall * city.cateringPerHeadInr * mult.meals
  );
  const avCostInr = Math.round(city.avStageInr * mult.av);
  const guardCount = Math.max(3, Math.ceil(brief.expectedFootfall / 180));
  const securityCostInr = guardCount * city.securityPerGuardInr;
  const estimatedBaselineInr =
    venueCostInr + cateringCostInr + avCostInr + securityCostInr;
  const gapInr = Math.max(0, estimatedBaselineInr - brief.budgetInr);

  return {
    city,
    venueCostInr,
    cateringCostInr,
    avCostInr,
    securityCostInr,
    estimatedBaselineInr,
    isUnderfunded: brief.budgetInr < estimatedBaselineInr,
    gapInr,
  };
}
