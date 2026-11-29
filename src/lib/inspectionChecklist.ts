import { InspectionStatus, VisitChecklist, VisitReview } from "./types";
import { EMPTY_CHECKLIST } from "./shareSync";

export interface InspectionItemDef {
  id: string;
  categoryId: string;
  label: string;
  tip: string;
  legacyKey?: keyof VisitChecklist;
}

export interface InspectionCategoryDef {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
}

export const INSPECTION_CATEGORIES: InspectionCategoryDef[] = [
  {
    id: "commute",
    title: "1. 교통 · 출퇴근 실측",
    subtitle: "남편 광교(등하원) · 아내 순천향대병원 3교대",
    emoji: "🚇",
  },
  {
    id: "childcare",
    title: "2. 어린이집 · 초등학교 · 육아",
    subtitle: "07:30 등원 / 19:30 하원 · 3→4인 가족 동선",
    emoji: "🧸",
  },
  {
    id: "complex",
    title: "3. 단지 컨디션 · 주차 · 지형",
    subtitle: "유모차 평지 · 퇴근 후 주차 · 관리 수준",
    emoji: "🏢",
  },
  {
    id: "interior",
    title: "4. 세대 내부 · 채광 · 하자(구축 필수)",
    subtitle: "일조량 · 누수·결로 · 배관·샷시·수리비",
    emoji: "🏠",
  },
  {
    id: "env",
    title: "5. 생활 인프라 · 소음 · 안전",
    subtitle: "마트·병원·공원 · 도로소음·야간 치안",
    emoji: "🌿",
  },
  {
    id: "deal",
    title: "6. 현장 부동산 · 매물 · 계약 체크",
    subtitle: "실매물가·급매·입주일·권리·분담금",
    emoji: "📋",
  },
];

export const INSPECTION_ITEMS: InspectionItemDef[] = [
  // 1. 교통 · 출퇴근 실측
  {
    id: "commute_walk",
    categoryId: "commute",
    label: "역·정류장 실제 도보시간 & 경사 체감",
    tip: "지도 표기 시간과 달리 신호등·언덕 포함 성인 걸음으로 직접 걸어 측정",
    legacyKey: "transitWalkOk",
  },
  {
    id: "commute_rush",
    categoryId: "commute",
    label: "출근시간(07:30~08:30) 버스 배차·만차·도로정체",
    tip: "광교/강남 방면 출근 버스가 만차 통과하는지, 정체 구간이 있는지 확인",
    legacyKey: "transitWalkOk",
  },
  {
    id: "commute_night",
    categoryId: "commute",
    label: "아내 야간·이브닝 퇴근(22~24시) 귀갓길 안전도",
    tip: "역/정류장에서 단지 현관까지 가로등 밝기·유동인구·어두운 골목 유무",
    legacyKey: "transitWalkOk",
  },
  {
    id: "commute_transfer",
    categoryId: "commute",
    label: "지하철 환승 동선 & 막차/심야 귀가 편의",
    tip: "순천향대병원(한남/이태원/신사) 및 광교중앙역 왕복 환승 난이도",
    legacyKey: "transitWalkOk",
  },

  // 2. 어린이집 · 초등학교 · 육아
  {
    id: "child_daycare",
    categoryId: "childcare",
    label: "단지 내 국공립/인근 어린이집 위치·연장보육(19:30)",
    tip: "07:30 등원·19:30 연장보육 운영 여부, 대기 인원, 현관→어린이집 동선",
    legacyKey: "daycareReady",
  },
  {
    id: "child_school",
    categoryId: "childcare",
    label: "배정 초등학교 통학로 안전 (큰길 횡단·유해시설)",
    tip: "초품아 또는 보행육교·신호등 안전 여부, 통학로 경사 및 학원 차량 동선",
    legacyKey: "daycareReady",
  },
  {
    id: "child_stroller",
    categoryId: "childcare",
    label: "유모차 이동 편의 (경사로·엘리베이터·보도블록)",
    tip: "지상 계단 없이 현관→엘리베이터→상가·공원까지 유모차 이동 가능한지",
    legacyKey: "flatTerrain",
  },
  {
    id: "child_play",
    categoryId: "childcare",
    label: "단지 내 놀이터·소아과·키즈 인프라 접근성",
    tip: "소아과·이비인후과·약국 도보권, 놀이터 청결도 및 또래 아이들 비율",
    legacyKey: "daycareReady",
  },

  // 3. 단지 컨디션 · 주차 · 지형
  {
    id: "cx_terrain",
    categoryId: "complex",
    label: "단지 전체 지형·경사도 및 동별 단차",
    tip: "지도로는 안 보이는 언덕·계단 확인 (비·눈 오는 날 등하원 고려)",
    legacyKey: "flatTerrain",
  },
  {
    id: "cx_parking",
    categoryId: "complex",
    label: "지하주차장 엘리베이터 직결 & 야간(21시+) 주차여유",
    tip: "구축은 지하주차장 미연결 여부와 저녁 이중주차·문콕·전기차 충전기 확인",
    legacyKey: "parkingOk",
  },
  {
    id: "cx_maint",
    categoryId: "complex",
    label: "외벽·복도·엘리베이터·분리수거장 관리 상태",
    tip: "엘리베이터 교체 이력, 외벽 크랙·도색, 분리수거장 냄새·청결도 점검",
  },
  {
    id: "cx_spacing",
    categoryId: "complex",
    label: "동간거리·사생활 간섭 & 지상 차 없는 공원형 여부",
    tip: "앞동과의 거리, 지상 차량 통행 시 아이 안전 위험 여부 확인",
    legacyKey: "sunlightQuiet",
  },

  // 4. 세대 내부 · 채광 · 하자
  {
    id: "int_sun",
    categoryId: "interior",
    label: "채광·일조량(남/남동/남서) 및 앞동 조망 간섭",
    tip: "오전·오후 햇빛 유입, 1~4층 저층의 경우 사생활·나무/앞동 가림 확인",
    legacyKey: "sunlightQuiet",
  },
  {
    id: "int_leak",
    categoryId: "interior",
    label: "결로·곰팡이·천장/창틀/베란다 누수 흔적",
    tip: "붙박이장 뒤, 베란다 모서리, 화장실 천장, 창틀 실리콘 곰팡이·얼룩 점검",
  },
  {
    id: "int_plumb",
    categoryId: "interior",
    label: "수압·배수·녹물 및 보일러/난방 배관 교체 이력",
    tip: "화장실·주방 동시 수압 테스트, 보일러 제조연도, 20년+ 구축 배관 교체 확인",
  },
  {
    id: "int_sash",
    categoryId: "interior",
    label: "샷시(이중창) 단열·방음 & 예상 인테리어 비용",
    tip: "올수리 필요 시 4,000만~7,000만 원 추가 예산(취득세 포함 14억 내외) 계산",
  },

  // 5. 주변 환경 · 생활 인프라 · 소음
  {
    id: "env_noise",
    categoryId: "env",
    label: "도로·철도 소음, 층간소음 및 저층 냄새·분진",
    tip: "창문 열고 닫을 때 대로변·고속도로 소음 차이, 음식점·쓰레기장 냄새 확인",
    legacyKey: "sunlightQuiet",
  },
  {
    id: "env_mart",
    categoryId: "env",
    label: "대형마트·식자재마트·병원·약국·은행 도보권",
    tip: "맞벌이 퇴근 후 장보기·반찬가게·병원 이용 편의성 실측",
  },
  {
    id: "env_academy",
    categoryId: "env",
    label: "학원가·도서관·공원(산책로) 및 동네 분위기",
    tip: "초등~중등 학원 접근성, 주말 가족 산책 공원·하천(탄천/양재천 등) 거리",
  },
  {
    id: "env_hazard",
    categoryId: "env",
    label: "주변 유흥가·혐오시설·고압선 유무 및 야간 치안",
    tip: "단지 주변 모텔·유흥상권·공장·변전소 유무 및 CCTV/보안 관리 확인",
  },

  // 6. 현장 부동산 · 매물 · 계약 체크
  {
    id: "deal_price",
    categoryId: "deal",
    label: "네이버 호가 vs 현장 부동산 실매물가(급매·네고 여지)",
    tip: "최소 2~3곳 부동산 방문해 허위매물 거르고 실제 계약 가능가·급매 확인",
  },
  {
    id: "deal_movein",
    categoryId: "deal",
    label: "입주 가능일(즉시/협의) 및 세입자 명도 조건",
    tip: "세입자 계약갱신청구권 사용 여부 및 이사 일정 조율 가능성 확인",
  },
  {
    id: "deal_fee",
    categoryId: "deal",
    label: "월 평균 관리비·장기수선충당금 & 등기부 권리관계",
    tip: "겨울철 난방비 포함 관리비 수준, 근저당·가압류 등 등기부등본 특이사항",
  },
  {
    id: "deal_future",
    categoryId: "deal",
    label: "향후 호재(철도·역세권) 또는 재건축·리모델링 리스크",
    tip: "이주 임박 여부, 예상 분담금 부담, 입주 물량 및 향후 환금성(매도 용이성)",
  },
];

export const TOTAL_DETAILED_ITEMS = INSPECTION_ITEMS.length; // 24

export interface DetailedInspectionStats {
  totalItems: number;
  checkedItems: number;
  goodCount: number;
  warnCount: number;
  badCount: number;
  score: number | null; // 0..100
  isStarted: boolean;
}

export function computeDetailedInspectionStats(
  review?: VisitReview
): DetailedInspectionStats {
  const map = review?.detailedChecks || {};
  let goodCount = 0;
  let warnCount = 0;
  let badCount = 0;

  for (const item of INSPECTION_ITEMS) {
    const st = map[item.id];
    if (st === "good") goodCount++;
    else if (st === "warn") warnCount++;
    else if (st === "bad") badCount++;
  }

  const checkedItems = goodCount + warnCount + badCount;
  const score =
    checkedItems > 0
      ? Math.round((goodCount * 100 + warnCount * 55 + badCount * 10) / checkedItems)
      : null;

  const hasLegacy = Boolean(
    review &&
      (review.husbandRating > 0 ||
        review.wifeRating > 0 ||
        review.visitDate ||
        review.visitMemo ||
        review.fieldPriceEok ||
        Object.values(review.checklist || {}).some(Boolean))
  );

  return {
    totalItems: TOTAL_DETAILED_ITEMS,
    checkedItems,
    goodCount,
    warnCount,
    badCount,
    score,
    isStarted: checkedItems > 0 || hasLegacy,
  };
}

/**
 * Sync the legacy 5 boolean pills from the 24 detailed checks when detailed items are updated,
 * keeping full compatibility with ComparePanel, FavoritesPanel, and Couple URL shareSync.
 */
export function syncLegacyChecklistFromDetailed(
  currentChecklist: VisitChecklist,
  detailedChecks: Record<string, InspectionStatus>
): VisitChecklist {
  const next: VisitChecklist = { ...EMPTY_CHECKLIST, ...currentChecklist };
  const keys: (keyof VisitChecklist)[] = [
    "flatTerrain",
    "parkingOk",
    "sunlightQuiet",
    "daycareReady",
    "transitWalkOk",
  ];

  for (const key of keys) {
    const related = INSPECTION_ITEMS.filter((it) => it.legacyKey === key);
    const statuses = related.map((it) => detailedChecks[it.id]).filter((s) => s && s !== "uncheck");
    if (statuses.length > 0) {
      // Mark legacy flag true if at least half are "good" and none are "bad"
      const goodCnt = statuses.filter((s) => s === "good").length;
      const badCnt = statuses.filter((s) => s === "bad").length;
      next[key] = goodCnt > 0 && badCnt === 0 && goodCnt >= Math.ceil(statuses.length / 2);
    }
  }
  return next;
}
