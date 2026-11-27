import { describe, expect, it } from "vitest";
import { parseListingPasteText } from "../parsers/listingPasteParser";
import { resolveComplexPrice } from "../engine/priceResolver";
import { simulateDaycareTimeline } from "../engine/commuteSimulator";
import { evaluateAllComplexes } from "../engine/scoring";
import { DEFAULT_CRITERIA, SeedComplex } from "../types";
import { emptyOverrides, loadSeedData } from "../storage";

describe("listingPasteParser", () => {
  it("parses multi-line Naver/KB listing text and ignores Jeonse/Wolse", () => {
    const sample = `
      네이버부동산 확인매물
      매매 12억 8,000  84A㎡  12/25층  남향 올수리
      매매 13억 2,000  84B㎡  고층
      매매 12.5억      84㎡   4/25층
      전세 6억 5,000   84㎡   10/25층
      월세 1억/180     84㎡   중층
    `;
    const parsed = parseListingPasteText(sample);
    expect(parsed.detectedSource).toBe("네이버부동산");
    expect(parsed.listingCount).toBe(3);
    expect(parsed.minEok).toBe(12.5);
    expect(parsed.medianEok).toBe(12.8);
    expect(parsed.maxEok).toBe(13.2);
  });

  it("handles empty or non-price text cleanly", () => {
    const parsed = parseListingPasteText("매물 없음");
    expect(parsed.listingCount).toBe(0);
    expect(parsed.minEok).toBeNull();
  });
});

describe("priceResolver", () => {
  const sampleComplex: SeedComplex = {
    id: "TEST-1",
    name: "테스트단지",
    regionBucket: "용인 수지 동천동",
    regionMajor: "용인 수지",
    regionDetail: "동천동",
    lawdCd: "41465",
    station: "동천역(신분당선)",
    lat: 37.338,
    lng: 127.095,
    completionYear: 2018,
    households: 1200,
    exclusiveAreaM2: 84.9,
    areaDisplay: "84.9㎡",
    hasActiveListing: true,
    listingPriceEok: 12.8,
    listingMinEok: 12.5,
    listingMaxEok: 13.5,
    listingSource: "네이버부동산",
    listingNote: "현재매물",
    lastTradeEok: 12.4,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-11-27",
    husbandCommuteMin: 35,
    husbandRoute: "동천역→광교중앙",
    wifeCommuteMin: 56,
    wifeCommuteSubwayMin: 62,
    wifeRoute: "동천역→신사→한남",
    childcareSchool: "동천초 인접",
    pros: "장점",
    cons: "단점",
    isImmediateMoveIn: true,
    sourceFiles: [],
  };

  it("uses current listing price when active listing exists", () => {
    const res = resolveComplexPrice(sampleComplex, undefined, {
      budgetMaxEok: 14,
      budgetStrictUnder: true,
    });
    expect(res.priceType).toBe("현재매물가");
    expect(res.representativeEok).toBe(12.8);
    expect(res.passesBudget).toBe(true);
    expect(res.budgetFit).toBe("적합(안정)");
  });

  it("falls back automatically to last trade price when user marks no active listing", () => {
    const res = resolveComplexPrice(
      sampleComplex,
      {
        complexId: "TEST-1",
        hasActiveListing: false,
        listingPriceEok: null,
        listingMinEok: null,
        listingMaxEok: null,
        listingSource: "국토부 실거래가",
        listingNote: "현재 매물 없음",
        updatedAt: "2026-11-27T00:00:00Z",
      },
      { budgetMaxEok: 14, budgetStrictUnder: true }
    );
    expect(res.priceType).toBe("최근실거래가(매물없음)");
    expect(res.representativeEok).toBe(12.4);
    expect(res.budgetMarginEok).toBe(1.6);
  });
});

describe("commuteSimulator & full seed scoring", () => {
  it("computes 07:30 dropoff / 19:30 pickup margins accurately", () => {
    const tl = simulateDaycareTimeline(35, DEFAULT_CRITERIA);
    expect(tl.maxAllowedOneWayMin).toBe(75);
    expect(tl.morningArrivalTime).toBe("08:20");
    expect(tl.morningMarginMin).toBe(40);
    expect(tl.eveningPickupTime).toBe("18:50");
    expect(tl.eveningMarginMin).toBe(40);
    expect(tl.riskGrade).toBe("최상");
  });

  it("filters 191 seeded complexes (incl. 18 new 7-region complexes) into BEST 5 regions and BEST 20 apartments strictly under 14억 & >= 58m2", () => {
    const seed = loadSeedData();
    const { all, passed, best20, best5Regions } = evaluateAllComplexes(
      seed.complexes,
      emptyOverrides(),
      DEFAULT_CRITERIA,
      seed.defaultWorkplaces
    );
    expect(all.length).toBe(191);
    expect(passed.length).toBeGreaterThanOrEqual(20);
    expect(best20.length).toBe(20);
    expect(best5Regions.length).toBe(5);
    for (const apt of best20) {
      expect(apt.resolvedPrice.representativeEok).toBeLessThan(14);
      expect(apt.exclusiveAreaM2).toBeGreaterThanOrEqual(58);
      expect(apt.husbandCommuteMin).toBeLessThanOrEqual(60);
    }
  });
});
