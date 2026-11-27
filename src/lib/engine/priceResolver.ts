import {
  BudgetFitGrade,
  FilterCriteria,
  ListingOverride,
  ResolvedPrice,
  SeedComplex,
} from "../types";

/**
 * Resolves the authoritative price for a complex:
 * 1) Active current listing price (from user paste/input or verified listing)
 * 2) Automatic fallback to most recent real transaction price when no active listing exists
 */
export function resolveComplexPrice(
  complex: SeedComplex,
  override: ListingOverride | undefined,
  criteria: Pick<FilterCriteria, "budgetMaxEok" | "budgetStrictUnder">
): ResolvedPrice {
  const hasListing = override ? override.hasActiveListing : complex.hasActiveListing;
  const listingVal = override ? override.listingPriceEok : complex.listingPriceEok;
  const lastTradeEok = override?.lastTradeEok ?? complex.lastTradeEok;
  const lastTradeDate = override?.lastTradeDate ?? complex.lastTradeDate;

  const useListing = hasListing && typeof listingVal === "number" && listingVal > 0;

  const representativeEok = Number(
    (useListing ? (listingVal as number) : lastTradeEok).toFixed(2)
  );
  const minEok = useListing
    ? (override?.listingMinEok ?? complex.listingMinEok ?? representativeEok)
    : lastTradeEok;
  const maxEok = useListing
    ? (override?.listingMaxEok ?? complex.listingMaxEok ?? representativeEok)
    : lastTradeEok;

  const budgetMarginEok = Number(
    (criteria.budgetMaxEok - representativeEok).toFixed(2)
  );
  const passesBudget = criteria.budgetStrictUnder
    ? representativeEok < criteria.budgetMaxEok
    : representativeEok <= criteria.budgetMaxEok;

  let budgetFit: BudgetFitGrade = "예산초과";
  if (passesBudget) {
    if (budgetMarginEok >= 2.5) budgetFit = "적합(여유)";
    else if (budgetMarginEok >= 1.0) budgetFit = "적합(안정)";
    else budgetFit = "적합(근접)";
  }

  const priceType = useListing ? "현재매물가" : "최근실거래가(매물없음)";
  const sourceLabel = useListing
    ? (override?.listingSource || complex.listingSource || "네이버부동산 등")
    : `국토부 실거래가 (${lastTradeDate})`;
  const detailText = useListing
    ? (override?.listingNote ||
        complex.listingNote ||
        `현재 매물 ${minEok}~${maxEok}억 (대표 ${representativeEok}억)`)
    : (override?.listingNote ||
        complex.listingNote ||
        `현재 매물 미확인 → 마지막 실거래가 ${lastTradeEok}억 (${lastTradeDate}) 표시`);

  return {
    priceType,
    representativeEok,
    minEok,
    maxEok,
    budgetMarginEok,
    budgetFit,
    passesBudget,
    sourceLabel,
    detailText,
    verifiedDate: override?.updatedAt?.slice(0, 10) || complex.verifiedDate,
    lastTradeEok,
    lastTradeDate,
  };
}
