"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  DEFAULT_CRITERIA,
  EvaluatedComplex,
  FavoriteMeta,
  FilterCriteria,
  ListingOverride,
  SeedComplex,
  UserOverridesStore,
  VisitReview,
  WorkplacePoint,
} from "@/lib/types";
import { evaluateAllComplexes } from "@/lib/engine/scoring";
import {
  decodeSharePayload,
  encodeSharePayload,
  mergeSharedIntoStore,
  SharedCouplePayload,
} from "@/lib/shareSync";
import FilterSidebar, { countActiveFilters } from "./FilterSidebar";
import DetailDrawer from "./DetailDrawer";
import ApiSettingsPanel from "./ApiSettingsPanel";
import AddComplexModal from "./AddComplexModal";
import FavoritesPanel from "./FavoritesPanel";
import ComparePanel from "./ComparePanel";
import InspectionChecklistPanel from "./InspectionChecklistPanel";
import InfoTooltip, {
  PRICE_FALLBACK_TOOLTIP,
  REGION_SCORE_CRITERIA_TOOLTIP,
  SCORE_CRITERIA_TOOLTIP,
} from "./InfoTooltip";
import { computeDetailedInspectionStats } from "@/lib/inspectionChecklist";
import {
  Building2,
  Download,
  MapPin,
  Trophy,
  Award,
  ListFilter,
  Settings,
  Star,
  Clock,
  CheckCircle2,
  Sparkles,
  PlusCircle,
  Scale,
  Share2,
  Check,
  ClipboardCheck,
  ArrowUpDown,
  History,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Sun,
  Moon,
} from "lucide-react";

const MapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[460px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
      무료 지도(OpenStreetMap) 불러오는 중...
    </div>
  ),
});

type TabKey =
  | "explore"
  | "inspection"
  | "favorites"
  | "compare"
  | "best5"
  | "best20"
  | "all"
  | "settings";

type SortKey =
  | "score"
  | "price_asc"
  | "margin_desc"
  | "husband_asc"
  | "wife_asc"
  | "newest";

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "score", label: "총점순" },
  { value: "price_asc", label: "싼 순" },
  { value: "margin_desc", label: "예산여유 큰 순" },
  { value: "husband_asc", label: "남편 출근 짧은 순" },
  { value: "wife_asc", label: "아내 출근 짧은 순" },
  { value: "newest", label: "신축 순" },
];

const LS_KEY = "homefinder_live_overrides_v1";
const LS_SORT_KEY = "homefinder_sort_key_v1";
const LS_RECENT_KEY = "homefinder_recent_viewed_v1";
const LS_SIDEBAR_COLLAPSED_KEY = "homefinder_sidebar_collapsed_v1";
const LS_THEME_KEY = "homefinder_theme_v1";

function isValidSortKey(value: string): value is SortKey {
  return SORT_OPTIONS.some((opt) => opt.value === value);
}

function sortComplexes(list: EvaluatedComplex[], sortKey: SortKey): EvaluatedComplex[] {
  const arr = [...list];
  arr.sort((a, b) => {
    switch (sortKey) {
      case "price_asc":
        return (
          a.resolvedPrice.representativeEok - b.resolvedPrice.representativeEok ||
          b.scores.total - a.scores.total
        );
      case "margin_desc":
        return (
          b.resolvedPrice.budgetMarginEok - a.resolvedPrice.budgetMarginEok ||
          b.scores.total - a.scores.total
        );
      case "husband_asc":
        return (
          a.husbandCommuteMin - b.husbandCommuteMin ||
          a.wifeCommuteMin - b.wifeCommuteMin ||
          b.scores.total - a.scores.total
        );
      case "wife_asc":
        return (
          a.wifeCommuteMin - b.wifeCommuteMin ||
          a.husbandCommuteMin - b.husbandCommuteMin ||
          b.scores.total - a.scores.total
        );
      case "newest":
        return (
          (b.completionYear ?? -1) - (a.completionYear ?? -1) ||
          b.scores.total - a.scores.total
        );
      case "score":
      default:
        return b.scores.total - a.scores.total || (a.rank ?? 9999) - (b.rank ?? 9999);
    }
  });
  return arr;
}

interface BootstrapResponse {
  seed: {
    generatedAt: string;
    sourceSummary: string;
    defaultWorkplaces: { husband: WorkplacePoint; wife: WorkplacePoint };
    complexes: SeedComplex[];
  };
  overrides: UserOverridesStore;
  environment: {
    isServerless: boolean;
    hasMolitKey: boolean;
    hasOdsayKey: boolean;
    hasKakaoKey: boolean;
  };
}

export default function HomeFinderApp() {
  const [loading, setLoading] = useState(true);
  const [complexes, setComplexes] = useState<SeedComplex[]>([]);
  const [sourceSummary, setSourceSummary] = useState("");
  const [workplaces, setWorkplaces] = useState<{
    husband: WorkplacePoint;
    wife: WorkplacePoint;
  }>({
    husband: {
      label: "광교 SK VIEW 레이크타워",
      address: "경기도 수원시 영통구 법조로 25",
      lat: 37.2836,
      lng: 127.0642,
    },
    wife: {
      label: "순천향대학교 서울병원",
      address: "서울특별시 용산구 대사관로 59",
      lat: 37.5338,
      lng: 127.0044,
    },
  });
  const [overrides, setOverrides] = useState<UserOverridesStore>({
    listings: {},
    commutes: {},
    favorites: [],
    favoriteMeta: {},
    visitReviews: {},
    compareIds: [],
    updatedAt: "",
  });
  const [envInfo, setEnvInfo] = useState({
    isServerless: false,
    hasMolitKey: false,
    hasOdsayKey: false,
    hasKakaoKey: false,
  });

  const [criteria, setCriteria] = useState<FilterCriteria>(DEFAULT_CRITERIA);
  const [tab, setTab] = useState<TabKey>("explore");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inspectionComplexId, setInspectionComplexId] = useState<string | null>(null);
  const [focusComplexId, setFocusComplexId] = useState<string | null>(null);
  const [onlyBest20OnMap, setOnlyBest20OnMap] = useState(false);
  const [onlyFavoritesOnMap, setOnlyFavoritesOnMap] = useState(false);
  const [onlyCompareOnMap, setOnlyCompareOnMap] = useState(false);
  const [incomingShare, setIncomingShare] = useState<SharedCouplePayload | null>(null);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [recentViewedIds, setRecentViewedIds] = useState<string[]>([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 2600);
  };

  useEffect(() => {
    try {
      const htmlHasDark = document.documentElement.classList.contains("dark");
      const savedTheme = window.localStorage.getItem(LS_THEME_KEY);
      if (savedTheme === "dark") {
        document.documentElement.classList.add("dark");
        setIsDarkMode(true);
      } else if (savedTheme === "light") {
        document.documentElement.classList.remove("dark");
        setIsDarkMode(false);
      } else {
        setIsDarkMode(htmlHasDark);
      }

      const savedSort = window.localStorage.getItem(LS_SORT_KEY);
      if (savedSort && isValidSortKey(savedSort)) {
        setSortKey(savedSort);
      }
      const savedRecent = window.localStorage.getItem(LS_RECENT_KEY);
      if (savedRecent) {
        const parsed = JSON.parse(savedRecent);
        if (Array.isArray(parsed)) {
          setRecentViewedIds(
            parsed.filter((x): x is string => typeof x === "string").slice(0, 10)
          );
        }
      }
      const savedCollapsed = window.localStorage.getItem(LS_SIDEBAR_COLLAPSED_KEY);
      if (savedCollapsed === "true") {
        setSidebarCollapsed(true);
      }
    } catch {
      // ignore localStorage read errors
    }
  }, []);

  const handleChangeSortKey = (next: SortKey) => {
    setSortKey(next);
    try {
      window.localStorage.setItem(LS_SORT_KEY, next);
    } catch {
      // ignore storage quota
    }
  };

  const handleToggleDarkMode = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      try {
        window.localStorage.setItem(LS_THEME_KEY, next ? "dark" : "light");
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const handleToggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(LS_SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const handleSelectComplex = (complexId: string) => {
    setSelectedId(complexId);
    setRecentViewedIds((prev) => {
      const next = [complexId, ...prev.filter((id) => id !== complexId)].slice(0, 10);
      try {
        window.localStorage.setItem(LS_RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const handleRemoveRecentViewed = (complexId: string) => {
    setRecentViewedIds((prev) => {
      const next = prev.filter((id) => id !== complexId);
      try {
        window.localStorage.setItem(LS_RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const handleClearRecentViewed = () => {
    setRecentViewedIds([]);
    try {
      window.localStorage.removeItem(LS_RECENT_KEY);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/bootstrap");
        const data = (await res.json()) as BootstrapResponse;
        setComplexes(data.seed.complexes);
        setSourceSummary(data.seed.sourceSummary);
        setWorkplaces(data.seed.defaultWorkplaces);
        setEnvInfo(data.environment);

        // Merge localStorage when running on serverless or if browser has newer edits
        let merged = data.overrides;
        try {
          const saved = window.localStorage.getItem(LS_KEY);
          if (saved) {
            const lsParsed = JSON.parse(saved) as UserOverridesStore;
            if (data.environment.isServerless || !merged.updatedAt) {
              merged = lsParsed;
            }
          }
        } catch {
          // ignore localStorage parse errors
        }
        setOverrides(merged);

        // Detect ?share=... couple sync link in URL
        try {
          const params = new URLSearchParams(window.location.search);
          const token = params.get("share");
          if (token) {
            const decoded = decodeSharePayload(token);
            if (decoded) {
              setIncomingShare(decoded);
            }
          }
        } catch {
          // ignore malformed share param
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const persistOverrides = async (
    next: UserOverridesStore,
    payload: Record<string, unknown>
  ) => {
    setOverrides(next);
    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
    await fetch("/api/overrides", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  };

  const handleSaveListing = async (listing: ListingOverride) => {
    const next: UserOverridesStore = {
      ...overrides,
      listings: { ...overrides.listings, [listing.complexId]: listing },
      updatedAt: new Date().toISOString(),
    };
    await persistOverrides(next, { action: "upsertListing", listing });
  };

  const handleResetListing = async (complexId: string) => {
    const nextListings = { ...overrides.listings };
    delete nextListings[complexId];
    const next: UserOverridesStore = {
      ...overrides,
      listings: nextListings,
      updatedAt: new Date().toISOString(),
    };
    await persistOverrides(next, { action: "deleteListing", complexId });
  };

  const handleToggleFavorite = async (complexId: string) => {
    const set = new Set(overrides.favorites || []);
    const nextMeta = { ...(overrides.favoriteMeta || {}) };
    const now = new Date().toISOString();
    if (set.has(complexId)) {
      set.delete(complexId);
      delete nextMeta[complexId];
    } else {
      set.add(complexId);
      if (!nextMeta[complexId]) {
        nextMeta[complexId] = {
          complexId,
          status: "관심",
          memo: "",
          addedAt: now,
          updatedAt: now,
        };
      }
    }
    const next: UserOverridesStore = {
      ...overrides,
      favorites: Array.from(set),
      favoriteMeta: nextMeta,
      updatedAt: now,
    };
    await persistOverrides(next, { action: "toggleFavorite", complexId });
  };

  const handleUpdateFavoriteMeta = async (meta: FavoriteMeta) => {
    const set = new Set(overrides.favorites || []);
    set.add(meta.complexId);
    const next: UserOverridesStore = {
      ...overrides,
      favorites: Array.from(set),
      favoriteMeta: {
        ...(overrides.favoriteMeta || {}),
        [meta.complexId]: meta,
      },
      updatedAt: new Date().toISOString(),
    };
    await persistOverrides(next, { action: "upsertFavoriteMeta", favoriteMeta: meta });
  };

  const handleRemoveFavorites = async (complexIds: string[]) => {
    const rmSet = new Set(complexIds);
    const nextMeta = { ...(overrides.favoriteMeta || {}) };
    for (const id of rmSet) delete nextMeta[id];
    const next: UserOverridesStore = {
      ...overrides,
      favorites: (overrides.favorites || []).filter((id) => !rmSet.has(id)),
      favoriteMeta: nextMeta,
      updatedAt: new Date().toISOString(),
    };
    await persistOverrides(next, { action: "removeFavorites", complexIds });
  };

  const handleSaveVisitReview = async (visitReview: VisitReview) => {
    const next: UserOverridesStore = {
      ...overrides,
      visitReviews: {
        ...(overrides.visitReviews || {}),
        [visitReview.complexId]: visitReview,
      },
      updatedAt: new Date().toISOString(),
    };
    await persistOverrides(next, { action: "upsertVisitReview", visitReview });
  };

  const handleSetCompareIds = async (ids: string[]) => {
    const unique = Array.from(new Set(ids)).slice(0, 5);
    const next: UserOverridesStore = {
      ...overrides,
      compareIds: unique,
      updatedAt: new Date().toISOString(),
    };
    await persistOverrides(next, { action: "setCompareIds", complexIds: unique });
  };

  const handleToggleCompare = async (complexId: string) => {
    const cur = overrides.compareIds || [];
    if (cur.includes(complexId)) {
      await handleSetCompareIds(cur.filter((id) => id !== complexId));
      return;
    }
    if (cur.length >= 5) {
      showToast("비교함은 최대 5개 단지까지 담을 수 있습니다. 비교함 탭에서 기존 단지를 비워주세요.");
      return;
    }
    await handleSetCompareIds([...cur, complexId]);
    showToast(`비교함에 추가됨 (${cur.length + 1}/5)`);
  };

  const handleCopyShareUrl = async () => {
    if (typeof window === "undefined") return;
    const token = encodeSharePayload(overrides);
    const shareUrl = `${window.location.origin}${window.location.pathname}?share=${token}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShareLink(true);
      showToast("부부 동기화 링크가 복사되었습니다! 카톡으로 보내면 그대로 불러옵니다.");
      setTimeout(() => setCopiedShareLink(false), 2500);
    } catch {
      window.prompt("아래 부부 동기화 링크를 복사해서 카톡으로 공유하세요:", shareUrl);
    }
  };

  const clearShareParamFromUrl = () => {
    if (typeof window !== "undefined") {
      const cleanUrl = `${window.location.origin}${window.location.pathname}`;
      window.history.replaceState({}, "", cleanUrl);
    }
  };

  const handleApplyIncomingShare = async (mode: "merge" | "replace") => {
    if (!incomingShare) return;
    const next = mergeSharedIntoStore(overrides, incomingShare, mode);
    await persistOverrides(next, { action: "replaceAll", store: next });
    setIncomingShare(null);
    clearShareParamFromUrl();
    setTab(next.favorites.length > 0 ? "favorites" : "compare");
    showToast(
      mode === "merge"
        ? "배우자 공유 데이터를 내 목록과 합쳤습니다!"
        : "배우자 공유 데이터로 덮어쓰기 완료!"
    );
  };

  const handleImportOverrides = async (store: UserOverridesStore) => {
    await persistOverrides(store, { action: "replaceAll", store });
  };

  const handleAddComplex = async (complex: SeedComplex) => {
    const next: UserOverridesStore = {
      ...overrides,
      customComplexes: [...(overrides.customComplexes || []), complex],
      updatedAt: new Date().toISOString(),
    };
    await persistOverrides(next, { action: "addComplex", complex });
  };

  const mergedComplexes = useMemo(
    () => [...complexes, ...(overrides.customComplexes || [])],
    [complexes, overrides.customComplexes]
  );

  const { all, passed, best20 } = useMemo(
    () => evaluateAllComplexes(mergedComplexes, overrides, criteria, workplaces),
    [mergedComplexes, overrides, criteria, workplaces]
  );

  const unfilteredEval = useMemo(
    () =>
      evaluateAllComplexes(
        mergedComplexes,
        overrides,
        { ...criteria, regionFilter: "" },
        workplaces
      ),
    [mergedComplexes, overrides, criteria, workplaces]
  );
  const allUnfilteredByRegion = unfilteredEval.all;
  const overallBest5Regions = unfilteredEval.best5Regions;
  const overallBest20Ids = useMemo(
    () => new Set(unfilteredEval.best20.map((x) => x.id)),
    [unfilteredEval.best20]
  );
  const favoriteIds = useMemo(() => new Set(overrides.favorites || []), [overrides.favorites]);
  const compareIdsSet = useMemo(() => new Set(overrides.compareIds || []), [overrides.compareIds]);
  const visitedComplexCount = useMemo(
    () =>
      Object.values(overrides.visitReviews || {}).filter(
        (rev) => computeDetailedInspectionStats(rev).isStarted
      ).length,
    [overrides.visitReviews]
  );

  const handleOpenFullChecklist = (complexId: string) => {
    setSelectedId(null);
    setInspectionComplexId(complexId);
    setTab("inspection");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleMarkFavoriteVisited = async (complexId: string) => {
    const existing = overrides.favoriteMeta?.[complexId];
    const now = new Date().toISOString();
    await handleUpdateFavoriteMeta({
      complexId,
      status: "임장완료",
      memo: existing?.memo || "",
      addedAt: existing?.addedAt || now,
      updatedAt: now,
    });
  };
  const favoriteComplexes = useMemo(
    () => allUnfilteredByRegion.filter((x) => favoriteIds.has(x.id)),
    [allUnfilteredByRegion, favoriteIds]
  );
  const comparedComplexes = useMemo(() => {
    const byId = new Map(allUnfilteredByRegion.map((c) => [c.id, c]));
    return (overrides.compareIds || [])
      .map((id) => byId.get(id))
      .filter((x): x is EvaluatedComplex => Boolean(x));
  }, [allUnfilteredByRegion, overrides.compareIds]);

  const mapComplexes = useMemo(() => {
    if (onlyCompareOnMap) return comparedComplexes;
    if (onlyFavoritesOnMap) {
      return criteria.regionFilter
        ? favoriteComplexes.filter((x) => x.regionBucket === criteria.regionFilter)
        : favoriteComplexes;
    }
    if (onlyBest20OnMap) return passed.filter((x) => overallBest20Ids.has(x.id));
    return passed;
  }, [
    passed,
    onlyBest20OnMap,
    onlyFavoritesOnMap,
    onlyCompareOnMap,
    overallBest20Ids,
    favoriteComplexes,
    comparedComplexes,
    criteria.regionFilter,
  ]);

  const handleShowRegionOnMap = (regionBucket: string, best20Only = false) => {
    setCriteria((prev) => ({ ...prev, regionFilter: regionBucket }));
    setOnlyBest20OnMap(best20Only);
    setOnlyFavoritesOnMap(false);
    setOnlyCompareOnMap(false);
    setFocusComplexId(null);
    setTab("explore");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleShowFavoritesOnMap = (focusComplex?: EvaluatedComplex) => {
    setCriteria((prev) => ({ ...prev, regionFilter: "" }));
    setOnlyBest20OnMap(false);
    setOnlyCompareOnMap(false);
    setOnlyFavoritesOnMap(true);
    setFocusComplexId(focusComplex ? focusComplex.id : null);
    setSelectedId(null);
    setTab("explore");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleShowComparedOnMap = (focusComplex?: EvaluatedComplex) => {
    setCriteria((prev) => ({ ...prev, regionFilter: "" }));
    setOnlyBest20OnMap(false);
    setOnlyFavoritesOnMap(false);
    setOnlyCompareOnMap(true);
    setFocusComplexId(focusComplex ? focusComplex.id : null);
    setSelectedId(null);
    setTab("explore");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleShowComplexOnMap = (complex: EvaluatedComplex) => {
    setSelectedId(null);
    setOnlyBest20OnMap(false);
    setOnlyFavoritesOnMap(false);
    setOnlyCompareOnMap(false);
    setCriteria((prev) => ({ ...prev, regionFilter: complex.regionBucket }));
    setFocusComplexId(complex.id);
    setTab("explore");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleResetMapFilter = () => {
    setCriteria((prev) => ({ ...prev, regionFilter: "" }));
    setOnlyBest20OnMap(false);
    setOnlyFavoritesOnMap(false);
    setOnlyCompareOnMap(false);
    setFocusComplexId(null);
  };
  const allRegions = useMemo(() => {
    const map = new Map<string, { passedCount: number; totalCount: number }>();
    for (const c of allUnfilteredByRegion) {
      const cur = map.get(c.regionBucket) || { passedCount: 0, totalCount: 0 };
      cur.totalCount += 1;
      if (c.passesAllFilters) cur.passedCount += 1;
      map.set(c.regionBucket, cur);
    }
    return Array.from(map.entries())
      .map(([name, counts]) => ({ name, ...counts }))
      .sort((a, b) => b.passedCount - a.passedCount || a.name.localeCompare(b.name));
  }, [allUnfilteredByRegion]);
  const activeFilterCount = useMemo(() => countActiveFilters(criteria), [criteria]);

  const recentViewedComplexes = useMemo(() => {
    const byId = new Map(allUnfilteredByRegion.map((c) => [c.id, c]));
    return recentViewedIds
      .map((id) => byId.get(id))
      .filter((x): x is EvaluatedComplex => Boolean(x));
  }, [allUnfilteredByRegion, recentViewedIds]);

  const sortedMapComplexes = useMemo(
    () => sortComplexes(mapComplexes, sortKey),
    [mapComplexes, sortKey]
  );

  const sortedTableComplexes = useMemo(
    () => sortComplexes(tab === "best20" ? best20 : passed, sortKey),
    [tab, best20, passed, sortKey]
  );

  const selectedComplex: EvaluatedComplex | null = useMemo(
    () =>
      selectedId
        ? all.find((x) => x.id === selectedId) ||
          allUnfilteredByRegion.find((x) => x.id === selectedId) ||
          null
        : null,
    [selectedId, all, allUnfilteredByRegion]
  );

  const activeListingCount = passed.filter(
    (x) => x.resolvedPrice.priceType === "현재매물가"
  ).length;
  const avgPassedPrice =
    passed.length > 0
      ? (
          passed.reduce((acc, cur) => acc + cur.resolvedPrice.representativeEok, 0) /
          passed.length
        ).toFixed(2)
      : "-";

  const handleExportExcel = async (onlyFav = false) => {
    setExporting(true);
    try {
      const exportCriteria: FilterCriteria = onlyFav
        ? { ...criteria, onlyFavorites: true, regionFilter: "" }
        : criteria;
      const res = await fetch("/api/export/excel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ criteria: exportCriteria, overrides, workplaces }),
      });
      if (!res.ok) throw new Error("엑셀 생성 실패");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const prefix = onlyFav ? "HomeFinder_즐겨찾기정리" : "HomeFinder_BEST5지역_BEST20아파트";
      a.download = `${prefix}_${new Date()
        .toISOString()
        .slice(0, 10)
        .replace(/-/g, "")}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300">
        통합 단지 데이터를 불러오는 중...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-slate-900 dark:bg-slate-950 text-white border-b border-slate-800 shadow-sm">
        <div className="max-w-[1440px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shadow">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-base tracking-tight">HomeFinder Live</h1>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                  100% 무료 · 2026-12-13 신규 적합단지 보강
                </span>
              </div>
              <p className="text-[11px] text-slate-300">{sourceSummary}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleDarkMode}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer transition-colors"
              title={isDarkMode ? "라이트 모드로 전환" : "다크 모드로 전환"}
              aria-label={isDarkMode ? "라이트 모드로 전환" : "다크 모드로 전환"}
              aria-pressed={isDarkMode}
            >
              {isDarkMode ? (
                <>
                  <Sun className="w-4 h-4 text-amber-300" />
                  <span>라이트</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-sky-300" />
                  <span>다크</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleCopyShareUrl}
              className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer"
              title="내 즐겨찾기·메모·임장기록·비교함을 링크로 복사해 배우자 폰과 동기화"
            >
              {copiedShareLink ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  링크 복사됨!
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  부부 공유 링크
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />새 단지 추가
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => handleExportExcel(false)}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {exporting ? "엑셀 생성 중..." : "현재 조건 엑셀 다운로드"}
            </button>
          </div>
        </div>
      </header>

      {/* Couple Sync Incoming Banner */}
      {incomingShare && (
        <div className="bg-indigo-600 text-white border-b border-indigo-700">
          <div className="max-w-[1440px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm">
              <strong className="font-extrabold">배우자 공유 데이터가 도착했습니다!</strong>{" "}
              <span className="opacity-90">
                (즐겨찾기 {incomingShare.favorites.length}개 · 임장기록{" "}
                {Object.keys(incomingShare.visitReviews).length}개 · 비교함{" "}
                {incomingShare.compareIds.length}개 · 공유일 {incomingShare.exportedAt})
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleApplyIncomingShare("merge")}
                className="px-3 py-1.5 rounded-xl bg-white text-indigo-800 hover:bg-indigo-50 text-xs font-extrabold cursor-pointer shadow-xs"
              >
                내 목록과 합치기 (추천)
              </button>
              <button
                type="button"
                onClick={() => handleApplyIncomingShare("replace")}
                className="px-3 py-1.5 rounded-xl bg-indigo-800 hover:bg-indigo-900 text-white text-xs font-bold cursor-pointer"
              >
                공유 목록으로 덮어쓰기
              </button>
              <button
                type="button"
                onClick={() => {
                  setIncomingShare(null);
                  clearShareParamFromUrl();
                }}
                className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-[950] bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-bold border border-slate-700">
          {toastMsg}
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-[1440px] w-full mx-auto px-4 py-5 flex flex-col lg:flex-row gap-5 flex-1">
        {!sidebarCollapsed && (
          <FilterSidebar
            criteria={criteria}
            regions={allRegions}
            activeFilterCount={activeFilterCount}
            onToggleCollapse={handleToggleSidebar}
            onChange={(next) => {
              setCriteria(next);
              if (next.regionFilter !== criteria.regionFilter) {
                setFocusComplexId(null);
                if (next.regionFilter === "") setOnlyBest20OnMap(false);
              }
            }}
          />
        )}

        <section className="flex-1 min-w-0 space-y-4">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-sm">
              <div className="text-xs text-slate-500 dark:text-slate-400">조건 통과 단지</div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
                {passed.length}
                <span className="text-sm font-normal text-slate-400 dark:text-slate-500"> / {all.length}</span>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-sm">
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <span>가격 기준 현황</span>
                <InfoTooltip
                  text={PRICE_FALLBACK_TOOLTIP}
                  label="실거래가 폴백 기준 설명"
                  align="left"
                />
              </div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1.5">
                <span className="text-emerald-700 dark:text-emerald-400">현재매물 {activeListingCount}</span> ·{" "}
                <span className="text-slate-500 dark:text-slate-400">
                  실거래폴백 {passed.length - activeListingCount}
                </span>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-sm">
              <div className="text-xs text-slate-500 dark:text-slate-400">통과 평균 매매가</div>
              <div className="text-2xl font-extrabold text-blue-800 dark:text-blue-400 mt-0.5">{avgPassedPrice}억</div>
            </div>
            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                if (overallBest5Regions[0]) {
                  handleShowRegionOnMap(overallBest5Regions[0].regionBucket);
                }
              }}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && overallBest5Regions[0]) {
                  e.preventDefault();
                  handleShowRegionOnMap(overallBest5Regions[0].regionBucket);
                }
              }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30 rounded-2xl p-3.5 shadow-sm text-left transition cursor-pointer"
              title="클릭 시 BEST 1위 지역을 지도에 필터링해서 표시"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1">
                  <span>BEST 1위 지역</span>
                  <InfoTooltip
                    text={REGION_SCORE_CRITERIA_TOOLTIP}
                    label="지역 점수 산출 기준 설명"
                    align="right"
                  />
                </span>
                <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">지도보기 →</span>
              </div>
              <div className="text-sm font-extrabold text-indigo-900 dark:text-indigo-300 mt-1.5 truncate">
                {overallBest5Regions[0]?.regionBucket || "조건 완화 필요"}
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-wrap gap-2">
              {[
                { key: "explore", label: "지도 · 실시간 탐색", icon: MapPin },
                {
                  key: "inspection",
                  label: `임장 체크리스트 (${visitedComplexCount})`,
                  icon: ClipboardCheck,
                },
                { key: "favorites", label: `★ 즐겨찾기 정리 (${favoriteComplexes.length})`, icon: Star },
                { key: "compare", label: `5개 비교함 (${comparedComplexes.length}/5)`, icon: Scale },
                { key: "best5", label: `BEST 5 지역 (${overallBest5Regions.length})`, icon: Trophy },
                { key: "best20", label: `BEST 20 아파트 (${best20.length})`, icon: Award },
                { key: "all", label: `전체 통과 목록 (${passed.length})`, icon: ListFilter },
                { key: "settings", label: "무료 API · 백업", icon: Settings },
              ].map((t) => {
                const Icon = t.icon;
                const active = tab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTab(t.key as TabKey)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                      active
                        ? "bg-slate-900 dark:bg-blue-600 text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleToggleSidebar}
              className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition cursor-pointer shrink-0 ${
                sidebarCollapsed
                  ? "bg-blue-600 hover:bg-blue-500 text-white border-blue-600 shadow-sm"
                  : "bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
              }`}
              title={
                sidebarCollapsed
                  ? "좌측 필터 사이드바 펼치기"
                  : "좌측 필터 사이드바 접고 지도 넓게 보기"
              }
            >
              {sidebarCollapsed ? (
                <>
                  <PanelLeftOpen className="w-3.5 h-3.5" />
                  <span>필터 펼치기</span>
                </>
              ) : (
                <>
                  <PanelLeftClose className="w-3.5 h-3.5" />
                  <span>지도 넓게 보기</span>
                </>
              )}
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  sidebarCollapsed
                    ? "bg-white/20 text-white"
                    : activeFilterCount > 0
                      ? "bg-blue-600 text-white"
                      : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                }`}
              >
                조건 {activeFilterCount}
              </span>
            </button>
          </div>

          {/* Quick BEST 5 & Region Map Filter Bar */}
          <div className="space-y-2 bg-white dark:bg-slate-900 px-3 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            {/* Row 1: BEST 5 Regions + BEST 20 one-click map filters */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-extrabold text-amber-700 dark:text-amber-400 mr-1 inline-flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5" />
                BEST 지도 필터:
              </span>
              <button
                type="button"
                onClick={() => handleShowRegionOnMap("", false)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer border ${
                  criteria.regionFilter === "" && !onlyBest20OnMap && !onlyFavoritesOnMap
                    ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100 shadow-sm"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                전체 ({allUnfilteredByRegion.filter((x) => x.passesAllFilters).length})
              </button>
              <button
                type="button"
                onClick={() => handleShowFavoritesOnMap()}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer border ${
                  onlyFavoritesOnMap
                    ? "bg-amber-500 text-white border-amber-600 shadow-sm"
                    : "bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60"
                }`}
              >
                ★ 즐겨찾기만 ({favoriteComplexes.length})
              </button>
              <button
                type="button"
                onClick={() => handleShowRegionOnMap("", true)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer border ${
                  onlyBest20OnMap && criteria.regionFilter === "" && !onlyFavoritesOnMap
                    ? "bg-indigo-600 text-white border-indigo-700 shadow-sm"
                    : "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
                }`}
              >
                BEST 20만 ({unfilteredEval.best20.length})
              </button>
              {overallBest5Regions.map((r) => {
                const active = criteria.regionFilter === r.regionBucket;
                return (
                  <button
                    key={r.regionBucket}
                    type="button"
                    onClick={() => handleShowRegionOnMap(r.regionBucket, false)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer border ${
                      active
                        ? "bg-indigo-700 text-white border-indigo-700 shadow-sm"
                        : "bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
                    }`}
                  >
                    #{r.rank} {r.regionBucket} ({r.totalPassedCount})
                  </button>
                );
              })}
            </div>

            {/* Row 2: Other major regions quick map filter */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1">주요 권역 지도보기:</span>
              {[
                { label: "판교 대장", region: "성남 판교 대장지구" },
                { label: "분당구", region: "성남 분당구 (구미·서현·야탑)" },
                { label: "수정구(판교밸리)", region: "성남 수정구 고등동 (판교밸리)" },
                { label: "수정구(신촌·금토)", region: "성남 수정구 (신촌·금토지구)" },
                { label: "수지 풍덕천·죽전", region: "용인 수지 풍덕천·죽전동" },
                { label: "기흥 보정·마북", region: "용인 기흥구 (보정·마북)" },
                { label: "의왕 포일·백운", region: "의왕 (포일·청계·백운밸리)" },
                { label: "안양 평촌", region: "안양 동안구 (인덕원·평촌·관양)" },
                { label: "서울 동작·관악", region: "서울 동작·관악권 (사당·상도·봉천)" },
                { label: "서울 광진", region: "서울 광진구 (자양·구의동)" },
                { label: "서울 서초·양재", region: "서울 서초·양재권" },
                { label: "서울 강남", region: "서울 강남구 (자곡·세곡·역삼)" },
                { label: "서울 송파", region: "서울 송파구 (거여·마천·풍납)" },
              ].map((chip) => {
                const matched = allRegions.find((r) => r.name === chip.region);
                const count = matched?.passedCount ?? 0;
                const active = criteria.regionFilter === chip.region;
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => handleShowRegionOnMap(chip.region, false)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer border ${
                      active
                        ? "bg-blue-700 text-white border-blue-700 shadow-sm"
                        : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:border-blue-300 dark:hover:border-blue-700"
                    }`}
                  >
                    {chip.label} <span className="opacity-75">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recently Viewed Complexes Strip */}
          {(tab === "explore" || tab === "best20" || tab === "all") && (
            <div className="bg-white dark:bg-slate-900 px-3 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 mr-1 inline-flex items-center gap-1 shrink-0">
                  <History className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  최근 본 단지 ({recentViewedComplexes.length})
                </span>
                {recentViewedComplexes.length === 0 ? (
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    지도 마커나 추천/BEST 목록에서 단지를 클릭하면 여기에 자동 저장됩니다.
                  </span>
                ) : (
                  recentViewedComplexes.map((c) => (
                    <span
                      key={c.id}
                      className={`inline-flex items-center rounded-full border text-[11px] transition ${
                        selectedId === c.id
                          ? "bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-500"
                          : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:border-blue-300 dark:hover:border-blue-700"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectComplex(c.id)}
                        className="pl-2.5 pr-1.5 py-1 font-bold inline-flex items-center gap-1 cursor-pointer"
                        title={`${c.name} 상세 다시 보기 (${c.regionBucket})`}
                      >
                        <span className="max-w-[140px] truncate">{c.name}</span>
                        <span
                          className={`text-[10px] font-semibold ${
                            selectedId === c.id ? "text-blue-200" : "text-blue-700 dark:text-blue-400"
                          }`}
                        >
                          {c.resolvedPrice.representativeEok}억
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveRecentViewed(c.id)}
                        className={`pr-1.5 py-1 cursor-pointer ${
                          selectedId === c.id
                            ? "text-slate-300 hover:text-white"
                            : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        }`}
                        title="최근 본 단지에서 제거"
                        aria-label={`${c.name} 제거`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>
              {recentViewedComplexes.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearRecentViewed}
                  className="text-[11px] font-semibold text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer shrink-0"
                >
                  기록 비우기
                </button>
              )}
            </div>
          )}

          {/* TAB 1: MAP + TOP CARDS */}
          {tab === "explore" && (
            <div className="space-y-4">
              <MapView
                complexes={mapComplexes}
                best20Ids={overallBest20Ids}
                favoriteIds={favoriteIds}
                favoriteMeta={overrides.favoriteMeta || {}}
                selectedId={selectedId}
                activeRegionFilter={criteria.regionFilter}
                onlyBest20OnMap={onlyBest20OnMap}
                onlyFavoritesOnMap={onlyFavoritesOnMap}
                onlyCompareOnMap={onlyCompareOnMap}
                focusComplexId={focusComplexId}
                workplaces={workplaces}
                onSelect={(c) => {
                  setFocusComplexId(c.id);
                  handleSelectComplex(c.id);
                }}
                onResetMapFilter={handleResetMapFilter}
                onToggleBest20OnMap={() => {
                  setOnlyFavoritesOnMap(false);
                  setOnlyCompareOnMap(false);
                  setOnlyBest20OnMap((v) => !v);
                }}
                onToggleFavoritesOnMap={() => {
                  setOnlyBest20OnMap(false);
                  setOnlyCompareOnMap(false);
                  setOnlyFavoritesOnMap((v) => !v);
                }}
              />

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    {onlyCompareOnMap
                      ? `비교함 단지 지도 보기 (${mapComplexes.length}개)`
                      : onlyFavoritesOnMap
                        ? `★ 즐겨찾기 단지 지도 보기 (${mapComplexes.length}개)`
                        : criteria.regionFilter
                          ? `${criteria.regionFilter} 추천 순위`
                          : onlyBest20OnMap
                            ? "BEST 20 아파트 집중 보기"
                            : "실시간 추천 순위 (클릭 시 6대 사이트 링크 & Ctrl+V 매물가 반영)"}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1">
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                      <span className="font-semibold text-slate-500 dark:text-slate-400">정렬</span>
                      <select
                        value={sortKey}
                        onChange={(e) => handleChangeSortKey(e.target.value as SortKey)}
                        className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
                        aria-label="추천 목록 정렬 기준"
                      >
                        {SORT_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value} className="dark:bg-slate-900 dark:text-slate-100">
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                      상위 {Math.min(sortedMapComplexes.length, 24)}개 표시 (지도 {mapComplexes.length}단지)
                    </span>
                  </div>
                </div>
                {sortedMapComplexes.length === 0 ? (
                  <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    {onlyFavoritesOnMap
                      ? "아직 즐겨찾기(★)한 단지가 없습니다. 전체보기에서 카드나 표의 별(★) 버튼을 눌러 후보를 담아주세요."
                      : "현재 조건에 맞는 단지가 없습니다. 좌측 예산·면적·출근시간 슬라이더를 조금 넓혀보세요."}
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {sortedMapComplexes.slice(0, 24).map((c) => (
                      <div
                        key={c.id}
                        onClick={() => handleSelectComplex(c.id)}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md transition cursor-pointer bg-white dark:bg-slate-900/80 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="px-1.5 py-0.5 rounded-md bg-slate-900 dark:bg-blue-600 text-white text-[11px] font-bold shrink-0">
                                #{c.rank}
                              </span>
                              <span className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                                {c.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleCompare(c.id);
                                }}
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer transition ${
                                  compareIdsSet.has(c.id)
                                    ? "bg-indigo-600 text-white border-indigo-700"
                                    : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300"
                                }`}
                                title="최대 5개 비교함에 담기"
                              >
                                {compareIdsSet.has(c.id) ? "비교✓" : "+비교"}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleFavorite(c.id);
                                }}
                                className="text-slate-300 dark:text-slate-600 hover:text-amber-500 cursor-pointer"
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    c.isFavorite ? "fill-amber-400 text-amber-400" : ""
                                  }`}
                                />
                              </button>
                            </div>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {c.regionBucket} · {c.areaDisplay}
                          </div>
                        </div>

                        <div className="flex items-end justify-between border-t border-slate-100 dark:border-slate-800 pt-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                                {c.resolvedPrice.representativeEok}억
                              </span>
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                                  c.resolvedPrice.priceType === "현재매물가"
                                    ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300"
                                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                                }`}
                              >
                                {c.resolvedPrice.priceType === "현재매물가" ? "현재매물" : "실거래폴백"}
                              </span>
                              <InfoTooltip
                                text={PRICE_FALLBACK_TOOLTIP}
                                label="실거래가 폴백 기준 설명"
                                align="left"
                              />
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3" />
                              남편 {c.husbandCommuteMin}분 / 아내 {c.wifeCommuteMin}분
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xs font-bold text-blue-700 dark:text-blue-400 inline-flex items-center justify-end gap-1">
                              <span>{c.scores.total}점</span>
                              <InfoTooltip
                                text={SCORE_CRITERIA_TOOLTIP}
                                label="점수 산출 기준 설명"
                                align="right"
                              />
                            </div>
                            <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                              여유 +{c.resolvedPrice.budgetMarginEok}억
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: INSPECTION CHECKLIST */}
          {tab === "inspection" && (
            <InspectionChecklistPanel
              allComplexes={allUnfilteredByRegion}
              passedComplexes={unfilteredEval.passed}
              best20Complexes={unfilteredEval.best20}
              favoriteIds={favoriteIds}
              favoriteMeta={overrides.favoriteMeta || {}}
              visitReviews={overrides.visitReviews || {}}
              compareIds={compareIdsSet}
              workplaces={workplaces}
              initialComplexId={inspectionComplexId}
              onSaveVisitReview={handleSaveVisitReview}
              onMarkFavoriteVisited={handleMarkFavoriteVisited}
              onToggleCompare={handleToggleCompare}
              onOpenDetail={(c) => handleSelectComplex(c.id)}
              onShowOnMap={handleShowComplexOnMap}
            />
          )}

          {/* TAB: FAVORITES ORGANIZER */}
          {tab === "favorites" && (
            <FavoritesPanel
              favoriteComplexes={favoriteComplexes}
              favoriteMeta={overrides.favoriteMeta || {}}
              visitReviews={overrides.visitReviews || {}}
              compareIds={compareIdsSet}
              copiedShareLink={copiedShareLink}
              exporting={exporting}
              onUpdateMeta={handleUpdateFavoriteMeta}
              onSaveVisitReview={handleSaveVisitReview}
              onToggleCompare={handleToggleCompare}
              onRemoveFavorites={handleRemoveFavorites}
              onSelectComplex={(c) => handleSelectComplex(c.id)}
              onShowOnMap={(c) => handleShowFavoritesOnMap(c)}
              onExportFavoritesExcel={() => handleExportExcel(true)}
              onCopyShareUrl={handleCopyShareUrl}
            />
          )}

          {/* TAB: 5-COMPLEX COMPARE */}
          {tab === "compare" && (
            <ComparePanel
              comparedComplexes={comparedComplexes}
              favoriteComplexes={favoriteComplexes}
              best5Complexes={unfilteredEval.best20.slice(0, 5)}
              favoriteMeta={overrides.favoriteMeta || {}}
              visitReviews={overrides.visitReviews || {}}
              copiedShareLink={copiedShareLink}
              onRemoveFromCompare={handleToggleCompare}
              onSetCompareIds={handleSetCompareIds}
              onToggleFavorite={handleToggleFavorite}
              onSelectComplex={(c) => handleSelectComplex(c.id)}
              onShowComparedOnMap={(c) => handleShowComparedOnMap(c)}
              onCopyShareUrl={handleCopyShareUrl}
            />
          )}

          {/* TAB 2: BEST 5 REGIONS */}
          {tab === "best5" && (
            <div className="space-y-3">
              {overallBest5Regions.map((r) => {
                const isSelectedRegion = criteria.regionFilter === r.regionBucket;
                return (
                  <div
                    key={r.regionBucket}
                    onClick={() => handleShowRegionOnMap(r.regionBucket, false)}
                    className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer transition hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md ${
                      isSelectedRegion
                        ? "border-blue-600 ring-2 ring-blue-100 dark:ring-blue-900/50"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 font-extrabold text-xs">
                          BEST {r.rank}위
                        </span>
                        <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">{r.regionBucket}</h3>
                        <span className="text-xs text-slate-500 dark:text-slate-400">{r.stationSummary}</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{r.reason}</p>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        대표 단지: <strong className="text-slate-800 dark:text-slate-200">{r.topComplexNames.join(" · ")}</strong>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right text-xs text-slate-600 dark:text-slate-300">
                        <div>평균 {r.avgPriceEok}억 (최저 {r.minPriceEok}억)</div>
                        <div>남편 {r.avgHusbandMin}분 / 아내 {r.avgWifeMin}분</div>
                        <div>통과 {r.totalPassedCount}개 · BEST20 {r.best20Count}개</div>
                      </div>
                      <div className="w-16 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 flex flex-col items-center justify-center">
                        <span className="text-[10px] text-blue-700 dark:text-blue-300 font-semibold inline-flex items-center gap-0.5">
                          <span>점수</span>
                          <InfoTooltip
                            text={REGION_SCORE_CRITERIA_TOOLTIP}
                            label="지역 점수 산출 기준 설명"
                            align="right"
                          />
                        </span>
                        <span className="text-lg font-extrabold text-blue-900 dark:text-blue-200">{r.avgTotalScore}</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleShowRegionOnMap(r.regionBucket, false);
                        }}
                        className="px-3 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1 shadow-sm cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        지도 보기
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 3: BEST 20 TABLE */}
          {(tab === "best20" || tab === "all") && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  단지 행 클릭: 상세/매물 수정 ·{" "}
                  <strong className="text-blue-700 dark:text-blue-400">지역명</strong> 또는{" "}
                  <strong className="text-blue-700 dark:text-blue-400">지도 버튼</strong> 클릭: 해당 지역/단지 지도로 바로 이동
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5">
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span className="font-semibold text-slate-500 dark:text-slate-400">정렬</span>
                    <select
                      value={sortKey}
                      onChange={(e) => handleChangeSortKey(e.target.value as SortKey)}
                      className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
                      aria-label="BEST 목록 정렬 기준"
                    >
                      {SORT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value} className="dark:bg-slate-900 dark:text-slate-100">
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleShowRegionOnMap(criteria.regionFilter, tab === "best20")}
                    className="px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    {tab === "best20" ? "BEST 20 지도에서 보기" : "현재 목록 지도에서 보기"}
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-900 dark:bg-slate-950 text-white">
                    <tr>
                      <th className="px-3 py-3 text-center">★</th>
                      <th className="px-3 py-3 text-center">순위</th>
                      <th className="px-3 py-3">지역</th>
                      <th className="px-3 py-3">정확한 아파트명</th>
                      <th className="px-3 py-3 text-center">전용면적</th>
                      <th className="px-3 py-3 text-center">
                        <span className="inline-flex items-center gap-1">
                          <span>가격기준</span>
                          <InfoTooltip
                            text={PRICE_FALLBACK_TOOLTIP}
                            label="실거래가 폴백 기준 설명"
                            align="center"
                          />
                        </span>
                      </th>
                      <th className="px-3 py-3 text-right">대표가</th>
                      <th className="px-3 py-3 text-right">예산여유</th>
                      <th className="px-3 py-3 text-center">남편/아내</th>
                      <th className="px-3 py-3 text-center">등하원</th>
                      <th className="px-3 py-3 text-center">
                        <span className="inline-flex items-center gap-1">
                          <span>점수</span>
                          <InfoTooltip
                            text={SCORE_CRITERIA_TOOLTIP}
                            label="점수 산출 기준 설명"
                            align="right"
                          />
                        </span>
                      </th>
                      <th className="px-3 py-3 text-center">지도</th>
                      <th className="px-3 py-3">어린이집·초교</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {sortedTableComplexes.map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => handleSelectComplex(c.id)}
                        className="hover:bg-blue-50/50 dark:hover:bg-slate-800/60 cursor-pointer transition"
                      >
                        <td className="px-2 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleFavorite(c.id);
                            }}
                            className="p-1 text-slate-300 dark:text-slate-600 hover:text-amber-500 cursor-pointer"
                            title={c.isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                c.isFavorite ? "fill-amber-400 text-amber-400" : ""
                              }`}
                            />
                          </button>
                        </td>
                        <td className="px-3 py-2.5 text-center font-bold text-slate-800 dark:text-slate-200">
                          {c.rank}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleShowRegionOnMap(c.regionBucket, false);
                            }}
                            className="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:underline cursor-pointer text-left"
                            title={`${c.regionBucket}만 지도에 필터링`}
                          >
                            {c.regionBucket}
                          </button>
                        </td>
                        <td className="px-3 py-2.5 font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {c.isFavorite && "★ "}
                          {c.name}
                        </td>
                        <td className="px-3 py-2.5 text-center whitespace-nowrap">
                          {c.exclusiveAreaM2}㎡
                        </td>
                        <td className="px-3 py-2.5 text-center whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              c.resolvedPrice.priceType === "현재매물가"
                                ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                            }`}
                          >
                            {c.resolvedPrice.priceType === "현재매물가"
                              ? "현재매물가"
                              : "실거래(매물없음)"}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-extrabold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {c.resolvedPrice.representativeEok}억
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                          +{c.resolvedPrice.budgetMarginEok}억
                        </td>
                        <td className="px-3 py-2.5 text-center whitespace-nowrap">
                          {c.husbandCommuteMin}분 / {c.wifeCommuteMin}분
                        </td>
                        <td className="px-3 py-2.5 text-center whitespace-nowrap">
                          <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            {c.timeline.riskGrade}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-center font-extrabold text-blue-800 dark:text-blue-400">
                          {c.scores.total}
                        </td>
                        <td className="px-3 py-2.5 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleCompare(c.id);
                              }}
                              className={`px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                                compareIdsSet.has(c.id)
                                  ? "bg-indigo-600 text-white border-indigo-700"
                                  : "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200"
                              }`}
                              title="비교함에 담기 (최대 5개)"
                            >
                              {compareIdsSet.has(c.id) ? "비교✓" : "+비교"}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleShowComplexOnMap(c);
                              }}
                              className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                              title="지도에서 위치 바로 보기"
                            >
                              <MapPin className="w-3 h-3" />
                              위치
                            </button>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-slate-600 max-w-xs truncate">
                          {c.childcareSchool}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: FREE API SETTINGS */}
          {tab === "settings" && (
            <ApiSettingsPanel
              envInfo={envInfo}
              overrides={overrides}
              onImportOverrides={handleImportOverrides}
            />
          )}
        </section>
      </main>

      {/* Add Custom Complex Modal */}
      {showAddModal && (
        <AddComplexModal
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddComplex}
        />
      )}

      {/* Detail Slide-Over */}
      {selectedComplex && (
        <DetailDrawer
          key={selectedComplex.id}
          complex={selectedComplex}
          workplaces={workplaces}
          isCompared={compareIdsSet.has(selectedComplex.id)}
          visitReview={overrides.visitReviews?.[selectedComplex.id]}
          onClose={() => setSelectedId(null)}
          onSaveListing={handleSaveListing}
          onResetListing={handleResetListing}
          onToggleFavorite={handleToggleFavorite}
          onToggleCompare={handleToggleCompare}
          onSaveVisitReview={handleSaveVisitReview}
          onOpenFullChecklist={handleOpenFullChecklist}
          onFocusOnMap={handleShowComplexOnMap}
        />
      )}
    </div>
  );
}
