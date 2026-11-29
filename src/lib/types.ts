export type PriceSourceType = "현재매물가" | "최근실거래가(매물없음)";

export type BudgetFitGrade =
  | "적합(여유)"
  | "적합(안정)"
  | "적합(근접)"
  | "예산초과";

export type DaycareRiskGrade = "최상" | "우수" | "주의" | "불가";

export interface WorkplacePoint {
  label: string;
  address: string;
  lat: number;
  lng: number;
}

export interface SeedComplex {
  id: string;
  name: string;
  regionBucket: string;
  regionMajor: string;
  regionDetail: string;
  lawdCd: string;
  station: string;
  lat: number;
  lng: number;
  completionYear: number | null;
  households: number | null;
  exclusiveAreaM2: number;
  areaDisplay: string;
  hasActiveListing: boolean;
  listingPriceEok: number | null;
  listingMinEok: number | null;
  listingMaxEok: number | null;
  listingSource: string | null;
  listingNote: string | null;
  lastTradeEok: number;
  lastTradeDate: string;
  verifiedDate: string;
  husbandCommuteMin: number;
  husbandRoute: string;
  wifeCommuteMin: number;
  wifeCommuteSubwayMin: number;
  wifeRoute: string;
  childcareSchool: string;
  pros: string;
  cons: string;
  isImmediateMoveIn: boolean;
  sourceFiles: string[];
}

export interface ListingOverride {
  complexId: string;
  hasActiveListing: boolean;
  listingPriceEok: number | null;
  listingMinEok: number | null;
  listingMaxEok: number | null;
  listingCount?: number;
  listingSource: string;
  listingNote: string;
  lastTradeEok?: number;
  lastTradeDate?: string;
  updatedAt: string;
}

export interface CommuteOverride {
  complexId: string;
  husbandCommuteMin?: number;
  husbandRoute?: string;
  wifeCommuteMin?: number;
  wifeCommuteSubwayMin?: number;
  wifeRoute?: string;
  updatedAt: string;
}

export type FavoriteStatus = "관심" | "임장예정" | "임장완료" | "1순위후보" | "보류";

export interface FavoriteMeta {
  complexId: string;
  status: FavoriteStatus;
  memo: string;
  addedAt: string;
  updatedAt: string;
}

export type InspectionStatus = "uncheck" | "good" | "warn" | "bad";

export interface VisitChecklist {
  flatTerrain: boolean;
  parkingOk: boolean;
  sunlightQuiet: boolean;
  daycareReady: boolean;
  transitWalkOk: boolean;
}

export interface VisitReview {
  complexId: string;
  checklist: VisitChecklist;
  detailedChecks?: Record<string, InspectionStatus>;
  itemNotes?: Record<string, string>;
  fieldPriceEok?: number | null;
  visitMemo?: string;
  husbandRating: number; // 0..5
  wifeRating: number; // 0..5
  visitDate?: string;
  updatedAt: string;
}

export interface UserOverridesStore {
  listings: Record<string, ListingOverride>;
  commutes: Record<string, CommuteOverride>;
  favorites: string[];
  favoriteMeta?: Record<string, FavoriteMeta>;
  visitReviews?: Record<string, VisitReview>;
  compareIds?: string[];
  customComplexes?: SeedComplex[];
  updatedAt: string;
}

export interface ScoreWeights {
  commuteDaycare: number; // default 30
  wifeShift: number; // default 20
  childcareSchool: number; // default 20
  budgetArea: number; // default 20
  upsidePotential: number; // default 10
}

export interface FilterCriteria {
  budgetMaxEok: number; // default 14 (strict < 14 when budgetStrictUnder is true)
  budgetStrictUnder: boolean; // default true (< 14억)
  minAreaM2: number; // default 58 (3~4인 59㎡급 이상)
  maxAreaM2: number; // default 140
  maxHusbandCommuteMin: number; // default 60
  maxWifeCommuteMin: number; // default 70
  minHouseholds: number; // default 100
  onlyImmediateMoveIn: boolean; // default true
  onlyActiveListing: boolean; // default false (include fallback last trade)
  onlyFavorites: boolean; // default false
  regionFilter: string; // "" for all
  searchQuery: string;
  daycareDropoffTime: string; // "07:30"
  husbandWorkStart: string; // "09:00"
  husbandWorkEnd: string; // "18:00"
  daycarePickupTime: string; // "19:30"
  daycareBufferMin: number; // 15 (등하원 인계·이동 여유)
  weights: ScoreWeights;
}

export interface ResolvedPrice {
  priceType: PriceSourceType;
  representativeEok: number;
  minEok: number | null;
  maxEok: number | null;
  budgetMarginEok: number;
  budgetFit: BudgetFitGrade;
  passesBudget: boolean;
  sourceLabel: string;
  detailText: string;
  verifiedDate: string;
  lastTradeEok: number;
  lastTradeDate: string;
}

export interface DaycareTimeline {
  maxAllowedOneWayMin: number;
  morningArrivalTime: string;
  morningMarginMin: number;
  eveningPickupTime: string;
  eveningMarginMin: number;
  riskGrade: DaycareRiskGrade;
  summary: string;
}

export interface EvaluatedComplex extends SeedComplex {
  resolvedPrice: ResolvedPrice;
  timeline: DaycareTimeline;
  distanceToMidpointKm: number;
  isFavorite: boolean;
  scores: {
    commuteDaycare: number;
    wifeShift: number;
    childcareSchool: number;
    budgetArea: number;
    upsidePotential: number;
    total: number;
  };
  passesAllFilters: boolean;
  failReasons: string[];
  rank?: number;
}

export interface RegionSummary {
  rank: number;
  regionBucket: string;
  stationSummary: string;
  totalPassedCount: number;
  best20Count: number;
  avgPriceEok: number;
  minPriceEok: number;
  avgHusbandMin: number;
  avgWifeMin: number;
  avgTotalScore: number;
  scoreBreakdown: {
    commuteDaycare: number;
    wifeShift: number;
    childcareSchool: number;
    budgetArea: number;
    upsidePotential: number;
  };
  topComplexNames: string[];
  reason: string;
}

export const DEFAULT_CRITERIA: FilterCriteria = {
  budgetMaxEok: 14,
  budgetStrictUnder: true,
  minAreaM2: 58,
  maxAreaM2: 140,
  maxHusbandCommuteMin: 60,
  maxWifeCommuteMin: 70,
  minHouseholds: 100,
  onlyImmediateMoveIn: true,
  onlyActiveListing: false,
  onlyFavorites: false,
  regionFilter: "",
  searchQuery: "",
  daycareDropoffTime: "07:30",
  husbandWorkStart: "09:00",
  husbandWorkEnd: "18:00",
  daycarePickupTime: "19:30",
  daycareBufferMin: 15,
  weights: {
    commuteDaycare: 30,
    wifeShift: 20,
    childcareSchool: 20,
    budgetArea: 20,
    upsidePotential: 10,
  },
};
