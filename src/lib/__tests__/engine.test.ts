import { describe, expect, it } from "vitest";
import { parseListingPasteText } from "../parsers/listingPasteParser";
import { resolveComplexPrice } from "../engine/priceResolver";
import { simulateDaycareTimeline } from "../engine/commuteSimulator";
import { evaluateAllComplexes } from "../engine/scoring";
import { DEFAULT_CRITERIA, SeedComplex } from "../types";
import { emptyOverrides, loadSeedData } from "../storage";
import {
  decodeSharePayload,
  encodeSharePayload,
  getVisitReviewSummary,
  mergeSharedIntoStore,
} from "../shareSync";
import {
  computeDetailedInspectionStats,
  INSPECTION_ITEMS,
  syncLegacyChecklistFromDetailed,
} from "../inspectionChecklist";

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

  it("filters 263 seeded complexes with zero duplicate IDs/names and valid canonical regions into BEST 5 regions and BEST 20 apartments strictly under 14억 & >= 58m2", () => {
    const seed = loadSeedData();
    const { all, passed, best20, best5Regions } = evaluateAllComplexes(
      seed.complexes,
      emptyOverrides(),
      DEFAULT_CRITERIA,
      seed.defaultWorkplaces
    );
    expect(all.length).toBe(263);

    // Zero duplicate IDs or normalized complex names
    const idSet = new Set<string>();
    const nameSet = new Set<string>();
    for (const c of seed.complexes) {
      expect(idSet.has(c.id)).toBe(false);
      idSet.add(c.id);
      const normName = c.name.replace(/\s+/g, "").replace(/아파트$/g, "").toLowerCase();
      expect(nameSet.has(normName)).toBe(false);
      nameSet.add(normName);
      expect(c.lat).toBeGreaterThan(36.8);
      expect(c.lat).toBeLessThan(37.8);
      expect(c.lng).toBeGreaterThan(126.5);
      expect(c.lng).toBeLessThan(127.6);
      expect(c.regionBucket).not.toBe("수원 영통·광교권");
      expect(c.regionBucket).not.toBe("성남 분당구 구미·서현·야탑");
      expect(c.regionBucket).not.toBe("성남 수정·고등권 (판교밸리)");
      expect(c.regionBucket).not.toBe("서울 강남권 (자곡·세곡)");
    }

    // Verify requested new regions are present and excluded regions (과천) are absent
    const buckets = new Set(seed.complexes.map((x) => x.regionBucket));
    expect(buckets.has("수원 광교 (이의·웰빙타운)")).toBe(true);
    expect(buckets.has("성남 판교 대장지구")).toBe(true);
    expect(buckets.has("서울 광진구 (자양·구의동)")).toBe(true);
    expect(buckets.has("용인 기흥구 (흥덕·영덕동)")).toBe(true);
    expect(buckets.has("용인 수지 신봉동")).toBe(true);
    expect(buckets.has("위례신도시 (성남 창곡·하남 학암)")).toBe(true);
    expect(buckets.has("의왕 (포일·청계·백운밸리)")).toBe(true);
    expect(buckets.has("안양 동안구 (인덕원·평촌·관양)")).toBe(true);
    expect(buckets.has("성남 수정구 (신촌·금토지구)")).toBe(true);
    expect(buckets.has("서울 강동·마포·영등포·구로·금천권")).toBe(true);
    expect(buckets.has("수원 권선·장안·호매실")).toBe(true);
    expect(buckets.has("화성 동탄신도시")).toBe(true);
    expect(buckets.has("용인 처인구 (역북·고림)")).toBe(true);
    expect(Array.from(buckets).some((b) => b.includes("과천"))).toBe(false);

    expect(passed.length).toBeGreaterThanOrEqual(20);
    expect(best20.length).toBe(20);
    expect(best5Regions.length).toBe(5);
    for (const apt of best20) {
      expect(apt.resolvedPrice.representativeEok).toBeLessThan(14);
      expect(apt.exclusiveAreaM2).toBeGreaterThanOrEqual(58);
      expect(apt.husbandCommuteMin).toBeLessThanOrEqual(60);
      expect(apt.wifeCommuteMin).toBeLessThanOrEqual(70);
    }
  });
});

describe("couple URL shareSync & visit review summary", () => {
  it("encodes and decodes Korean memos, visit checklists, couple ratings, and 5-complex compare list cleanly", () => {
    const store = emptyOverrides();
    store.favorites = ["APT-012", "APT-192"];
    store.favoriteMeta = {
      "APT-012": {
        complexId: "APT-012",
        status: "1순위후보",
        memo: "남향 12층 올수리 확인, 어린이집 도보 2분",
        addedAt: "2026-11-29T00:00:00Z",
        updatedAt: "2026-11-29T00:00:00Z",
      },
    };
    store.visitReviews = {
      "APT-012": {
        complexId: "APT-012",
        checklist: {
          flatTerrain: true,
          parkingOk: true,
          sunlightQuiet: true,
          daycareReady: true,
          transitWalkOk: false,
        },
        husbandRating: 5,
        wifeRating: 4,
        visitDate: "2026-11-29",
        updatedAt: "2026-11-29T00:00:00Z",
      },
    };
    store.compareIds = ["APT-012", "APT-192", "APT-010", "APT-022", "APT-209", "APT-999"];

    const token = encodeSharePayload(store);
    const decoded = decodeSharePayload(token);
    expect(decoded).not.toBeNull();
    expect(decoded!.favorites).toEqual(["APT-012", "APT-192"]);
    expect(decoded!.favoriteMeta["APT-012"].status).toBe("1순위후보");
    expect(decoded!.favoriteMeta["APT-012"].memo).toBe("남향 12층 올수리 확인, 어린이집 도보 2분");
    expect(decoded!.compareIds).toHaveLength(5);

    const summary = getVisitReviewSummary(decoded!.visitReviews["APT-012"]);
    expect(summary.checkedCount).toBe(4);
    expect(summary.avgRating).toBe(4.5);

    const merged = mergeSharedIntoStore(
      { ...emptyOverrides(), favorites: ["APT-001"], compareIds: ["APT-001"] },
      decoded!,
      "merge"
    );
    expect(merged.favorites).toContain("APT-001");
    expect(merged.favorites).toContain("APT-012");
    expect(merged.compareIds).toHaveLength(5);
    expect(decodeSharePayload("invalid!!!")).toBeNull();
  });

  it("computes 24-item field inspection score and syncs legacy 5-item checklist flags", () => {
    expect(INSPECTION_ITEMS).toHaveLength(24);
    const detailed = {
      commute_walk: "good" as const,
      commute_rush: "good" as const,
      child_daycare: "good" as const,
      cx_parking: "bad" as const,
      int_sun: "warn" as const,
    };
    const synced = syncLegacyChecklistFromDetailed(
      {
        flatTerrain: false,
        parkingOk: false,
        sunlightQuiet: false,
        daycareReady: false,
        transitWalkOk: false,
      },
      detailed
    );
    expect(synced.transitWalkOk).toBe(true);
    expect(synced.daycareReady).toBe(true);
    expect(synced.parkingOk).toBe(false);

    const stats = computeDetailedInspectionStats({
      complexId: "APT-021",
      checklist: synced,
      detailedChecks: detailed,
      husbandRating: 5,
      wifeRating: 4,
      updatedAt: "2026-11-29T00:00:00Z",
    });
    expect(stats.checkedItems).toBe(5);
    expect(stats.goodCount).toBe(3);
    expect(stats.warnCount).toBe(1);
    expect(stats.badCount).toBe(1);
    // (3*100 + 1*55 + 1*10) / 5 = 365 / 5 = 73
    expect(stats.score).toBe(73);
    expect(stats.isStarted).toBe(true);
  });

  it("reflects 2026-12-13 latest audited prices and 18 newly added qualifying complexes in seed-complexes.json", () => {
    const seed = loadSeedData();
    expect(seed.generatedAt).toBe("2026-12-13");
    const byId = new Map(seed.complexes.map((c) => [c.id, c]));
    // 자양우성 1차 corrected to 79.4m2 / 17.8억 (excluded >= 14억)
    expect(byId.get("APT-200")?.exclusiveAreaM2).toBe(79.4);
    expect(byId.get("APT-200")?.listingPriceEok).toBe(17.8);
    // 판교 퍼스트힐 푸르지오 corrected to asking price 14.2억 (excluded >= 14억)
    expect(byId.get("APT-197")?.listingPriceEok).toBe(14.2);
    // 성복역 KCC스위첸 corrected down to 9.8억
    expect(byId.get("APT-027")?.listingPriceEok).toBe(9.8);
    // 2026-12-12 & 2026-12-13 verified updates & additions
    expect(byId.get("APT-012")?.name).toContain("광교더포레스트");
    expect(byId.get("APT-012")?.listingPriceEok).toBe(10.5);
    expect(byId.get("APT-011")?.name).toContain("포레나광교상현");
    expect(byId.get("APT-011")?.listingPriceEok).toBe(12.2);
    expect(byId.get("APT-192")?.name).toContain("광교 호반베르디움");
    expect(byId.get("APT-192")?.exclusiveAreaM2).toBe(59.9);
    expect(byId.get("APT-192")?.listingPriceEok).toBe(13.0);
    expect(byId.get("APT-238")?.name).toContain("만현마을 9단지 LG자이");
    expect(byId.get("APT-238")?.listingPriceEok).toBe(9.2);
    expect(byId.get("APT-242")?.name).toContain("동천파크자이");
    expect(byId.get("APT-242")?.listingPriceEok).toBe(10.3);
    expect(byId.get("APT-246")?.name).toContain("광교호반베르디움 웰빙타운");
    expect(byId.get("APT-247")?.name).toContain("광교호반마을 21단지");
    expect(byId.get("APT-254")?.name).toContain("평촌 어바인퍼스트");
    expect(byId.get("APT-254")?.households).toBe(3850);
    // 2026-12-13 Seoul south & east additions + updates
    expect(byId.get("APT-256")?.name).toContain("신림푸르지오 1차");
    expect(byId.get("APT-256")?.listingPriceEok).toBe(11.9);
    expect(byId.get("APT-260")?.name).toContain("송파파크데일 1단지");
    expect(byId.get("APT-261")?.name).toContain("천호 e편한세상");
    expect(byId.get("APT-160")?.exclusiveAreaM2).toBe(84.99);
    expect(byId.get("APT-160")?.listingPriceEok).toBe(12.8);
    expect(byId.get("APT-168")?.listingPriceEok).toBe(13.3);
    // 엘리프 성남신촌 marked non-immediate move-in due to 5yr residency obligation
    expect(byId.get("APT-223")?.isImmediateMoveIn).toBe(false);
  });
});
