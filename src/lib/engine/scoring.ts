import {
  EvaluatedComplex,
  FilterCriteria,
  RegionSummary,
  SeedComplex,
  UserOverridesStore,
  WorkplacePoint,
} from "../types";
import { getMidpoint, haversineKm, simulateDaycareTimeline } from "./commuteSimulator";
import { resolveComplexPrice } from "./priceResolver";

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function computeRawSubscores(
  complex: SeedComplex,
  resolvedPriceEok: number,
  budgetMaxEok: number,
  husbandMin: number,
  wifeMin: number,
  distToMidKm: number
) {
  // 1) 출근·등하원 (0~100 normalized)
  const hScore = clamp(100 - Math.max(0, husbandMin - 20) * 1.4, 25, 100);
  const midBonus = clamp(100 - distToMidKm * 3.5, 40, 100);
  const commuteDaycare = hScore * 0.78 + midBonus * 0.22;

  // 2) 아내 3교대 접근성 (0~100)
  const wScore = clamp(100 - Math.max(0, wifeMin - 35) * 1.6, 20, 100);
  const hasSubwayDirect = /신분당|4호선|3호선|2호선|7호선/.test(complex.station) ? 10 : 0;
  const wifeShift = clamp(wScore + hasSubwayDirect * 0.4, 20, 100);

  // 3) 육아·학군·세대규모 (0~100)
  const hh = complex.households ?? 400;
  const scalePts = hh >= 1500 ? 96 : hh >= 1000 ? 90 : hh >= 600 ? 82 : hh >= 300 ? 74 : 62;
  const schoolBonus = /초품아|인접|도보\s*[1-6]분|어린이집/.test(complex.childcareSchool) ? 6 : 0;
  const childcareSchool = clamp(scalePts + schoolBonus, 50, 100);

  // 4) 예산·4인 평형 효율 (0~100)
  const margin = budgetMaxEok - resolvedPriceEok;
  const budgetPts = clamp(65 + margin * 10, 35, 100);
  const areaPts =
    complex.exclusiveAreaM2 >= 80
      ? 98
      : complex.exclusiveAreaM2 >= 72
        ? 88
        : complex.exclusiveAreaM2 >= 58
          ? 74
          : 45;
  const budgetArea = budgetPts * 0.48 + areaPts * 0.52;

  // 5) 개발·상승여력 (0~100)
  const regionHay = `${complex.regionBucket} ${complex.station} ${complex.pros}`;
  let upside = 72;
  if (/분당|판교|재건축|리모델링/.test(regionHay)) upside += 16;
  else if (/동천|신분당|GTX|플랫폼/.test(regionHay)) upside += 14;
  else if (/서울|사당|관악|동작/.test(regionHay)) upside += 12;
  else if (/수지|성복|상현|풍덕천/.test(regionHay)) upside += 10;
  if ((complex.completionYear ?? 2000) >= 2016) upside += 5;
  const upsidePotential = clamp(upside, 55, 100);

  return {
    commuteDaycare,
    wifeShift,
    childcareSchool,
    budgetArea,
    upsidePotential,
  };
}

export function evaluateAllComplexes(
  complexes: SeedComplex[],
  overrides: UserOverridesStore,
  criteria: FilterCriteria,
  workplaces: { husband: WorkplacePoint; wife: WorkplacePoint }
): {
  all: EvaluatedComplex[];
  passed: EvaluatedComplex[];
  best20: EvaluatedComplex[];
  best5Regions: RegionSummary[];
} {
  const mid = getMidpoint(workplaces.husband, workplaces.wife);
  const wSum =
    criteria.weights.commuteDaycare +
      criteria.weights.wifeShift +
      criteria.weights.childcareSchool +
      criteria.weights.budgetArea +
      criteria.weights.upsidePotential || 100;

  const favSet = new Set(overrides.favorites || []);
  const q = criteria.searchQuery.trim().toLowerCase();

  const evaluated: EvaluatedComplex[] = complexes.map((c) => {
    const lOv = overrides.listings?.[c.id];
    const cOv = overrides.commutes?.[c.id];

    const husbandCommuteMin = cOv?.husbandCommuteMin ?? c.husbandCommuteMin;
    const wifeCommuteMin = cOv?.wifeCommuteMin ?? c.wifeCommuteMin;
    const wifeCommuteSubwayMin = cOv?.wifeCommuteSubwayMin ?? c.wifeCommuteSubwayMin;
    const husbandRoute = cOv?.husbandRoute ?? c.husbandRoute;
    const wifeRoute = cOv?.wifeRoute ?? c.wifeRoute;

    const resolvedPrice = resolveComplexPrice(c, lOv, criteria);
    const timeline = simulateDaycareTimeline(husbandCommuteMin, criteria);
    const distanceToMidpointKm = haversineKm(c.lat, c.lng, mid.lat, mid.lng);
    const isFavorite = favSet.has(c.id);

    const failReasons: string[] = [];
    if (!resolvedPrice.passesBudget) {
      failReasons.push(
        `예산초과 (${resolvedPrice.representativeEok}억 ≥ ${criteria.budgetMaxEok}억)`
      );
    }
    if (c.exclusiveAreaM2 < criteria.minAreaM2) {
      failReasons.push(`소형면적 제외 (${c.exclusiveAreaM2}㎡ < ${criteria.minAreaM2}㎡)`);
    }
    if (c.exclusiveAreaM2 > criteria.maxAreaM2) {
      failReasons.push(`면적 상한 초과 (${c.exclusiveAreaM2}㎡ > ${criteria.maxAreaM2}㎡)`);
    }
    if (husbandCommuteMin > criteria.maxHusbandCommuteMin) {
      failReasons.push(`남편 출근 초과 (${husbandCommuteMin}분 > ${criteria.maxHusbandCommuteMin}분)`);
    }
    if (wifeCommuteMin > criteria.maxWifeCommuteMin) {
      failReasons.push(`아내 출근 초과 (${wifeCommuteMin}분 > ${criteria.maxWifeCommuteMin}분)`);
    }
    if ((c.households ?? 999) < criteria.minHouseholds) {
      failReasons.push(`소규모 단지 (${c.households}세대 < ${criteria.minHouseholds}세대)`);
    }
    if (criteria.onlyImmediateMoveIn && !c.isImmediateMoveIn) {
      failReasons.push("즉시 실거주 불가(이주/입주예정)");
    }
    if (criteria.onlyActiveListing && resolvedPrice.priceType !== "현재매물가") {
      failReasons.push("현재 매물 없음");
    }
    if (criteria.onlyFavorites && !isFavorite) {
      failReasons.push("관심단지 미지정");
    }
    if (criteria.regionFilter && c.regionBucket !== criteria.regionFilter) {
      failReasons.push("선택 권역 외");
    }
    if (
      q &&
      !`${c.name} ${c.regionBucket} ${c.regionDetail} ${c.station} ${c.childcareSchool}`
        .toLowerCase()
        .includes(q)
    ) {
      failReasons.push("검색어 미일치");
    }

    const raw = computeRawSubscores(
      c,
      resolvedPrice.representativeEok,
      criteria.budgetMaxEok,
      husbandCommuteMin,
      wifeCommuteMin,
      distanceToMidpointKm
    );

    const sCommute = Number(((raw.commuteDaycare * criteria.weights.commuteDaycare) / wSum).toFixed(1));
    const sWife = Number(((raw.wifeShift * criteria.weights.wifeShift) / wSum).toFixed(1));
    const sChild = Number(((raw.childcareSchool * criteria.weights.childcareSchool) / wSum).toFixed(1));
    const sBudget = Number(((raw.budgetArea * criteria.weights.budgetArea) / wSum).toFixed(1));
    const sUpside = Number(((raw.upsidePotential * criteria.weights.upsidePotential) / wSum).toFixed(1));
    const total = Number((sCommute + sWife + sChild + sBudget + sUpside).toFixed(1));

    return {
      ...c,
      husbandCommuteMin,
      husbandRoute,
      wifeCommuteMin,
      wifeCommuteSubwayMin,
      wifeRoute,
      resolvedPrice,
      timeline,
      distanceToMidpointKm,
      isFavorite,
      scores: {
        commuteDaycare: sCommute,
        wifeShift: sWife,
        childcareSchool: sChild,
        budgetArea: sBudget,
        upsidePotential: sUpside,
        total,
      },
      passesAllFilters: failReasons.length === 0,
      failReasons,
    };
  });

  const passed = evaluated
    .filter((x) => x.passesAllFilters)
    .sort((a, b) => {
      if (b.scores.total !== a.scores.total) return b.scores.total - a.scores.total;
      return a.resolvedPrice.representativeEok - b.resolvedPrice.representativeEok;
    });

  passed.forEach((item, idx) => {
    item.rank = idx + 1;
  });

  const best20 = passed.slice(0, 20);
  const best20Ids = new Set(best20.map((x) => x.id));

  // Aggregate BEST 5 regions from passed pool
  const regionMap = new Map<string, EvaluatedComplex[]>();
  for (const item of passed) {
    const arr = regionMap.get(item.regionBucket) || [];
    arr.push(item);
    regionMap.set(item.regionBucket, arr);
  }

  const regionSummaries: RegionSummary[] = [];
  for (const [regionBucket, items] of regionMap.entries()) {
    const topSlice = items.slice(0, 5);
    const avg = (fn: (x: EvaluatedComplex) => number) =>
      Number((topSlice.reduce((acc, cur) => acc + fn(cur), 0) / topSlice.length).toFixed(1));

    const avgPriceEok = Number(
      (items.reduce((acc, cur) => acc + cur.resolvedPrice.representativeEok, 0) / items.length).toFixed(2)
    );
    const minPriceEok = Math.min(...items.map((x) => x.resolvedPrice.representativeEok));
    const best20Count = items.filter((x) => best20Ids.has(x.id)).length;
    const avgTotalScore = avg((x) => x.scores.total);
    // Slight bonus for regions with richer depth (multiple passing complexes)
    const depthAdjusted = Number((avgTotalScore + Math.min(items.length, 6) * 0.4).toFixed(1));

    const stations = Array.from(new Set(items.map((x) => x.station))).slice(0, 2).join(" · ");

    regionSummaries.push({
      rank: 0,
      regionBucket,
      stationSummary: stations,
      totalPassedCount: items.length,
      best20Count,
      avgPriceEok,
      minPriceEok,
      avgHusbandMin: Math.round(avg((x) => x.husbandCommuteMin)),
      avgWifeMin: Math.round(avg((x) => x.wifeCommuteMin)),
      avgTotalScore: depthAdjusted,
      scoreBreakdown: {
        commuteDaycare: avg((x) => x.scores.commuteDaycare),
        wifeShift: avg((x) => x.scores.wifeShift),
        childcareSchool: avg((x) => x.scores.childcareSchool),
        budgetArea: avg((x) => x.scores.budgetArea),
        upsidePotential: avg((x) => x.scores.upsidePotential),
      },
      topComplexNames: items.slice(0, 3).map((x) => x.name),
      reason: `통과 ${items.length}개 단지(BEST20 ${best20Count}곳), 평균 ${avgPriceEok}억 · 남편 ${Math.round(
        avg((x) => x.husbandCommuteMin)
      )}분 / 아내 ${Math.round(avg((x) => x.wifeCommuteMin))}분`,
    });
  }

  regionSummaries.sort((a, b) => {
    if (b.avgTotalScore !== a.avgTotalScore) return b.avgTotalScore - a.avgTotalScore;
    return b.best20Count - a.best20Count;
  });

  const best5Regions = regionSummaries.slice(0, 5).map((r, i) => ({
    ...r,
    rank: i + 1,
  }));

  return {
    all: evaluated,
    passed,
    best20,
    best5Regions,
  };
}
