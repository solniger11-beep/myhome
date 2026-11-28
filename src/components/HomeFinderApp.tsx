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
  WorkplacePoint,
} from "@/lib/types";
import { evaluateAllComplexes } from "@/lib/engine/scoring";
import FilterSidebar from "./FilterSidebar";
import DetailDrawer from "./DetailDrawer";
import ApiSettingsPanel from "./ApiSettingsPanel";
import AddComplexModal from "./AddComplexModal";
import FavoritesPanel from "./FavoritesPanel";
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
} from "lucide-react";

const MapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[460px] rounded-2xl border border-slate-200 bg-slate-100 flex items-center justify-center text-sm text-slate-500">
      무료 지도(OpenStreetMap) 불러오는 중...
    </div>
  ),
});

type TabKey = "explore" | "favorites" | "best5" | "best20" | "all" | "settings";

const LS_KEY = "homefinder_live_overrides_v1";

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
  const [focusComplexId, setFocusComplexId] = useState<string | null>(null);
  const [onlyBest20OnMap, setOnlyBest20OnMap] = useState(false);
  const [onlyFavoritesOnMap, setOnlyFavoritesOnMap] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [exporting, setExporting] = useState(false);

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
  const favoriteComplexes = useMemo(
    () => allUnfilteredByRegion.filter((x) => favoriteIds.has(x.id)),
    [allUnfilteredByRegion, favoriteIds]
  );
  const mapComplexes = useMemo(() => {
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
    overallBest20Ids,
    favoriteComplexes,
    criteria.regionFilter,
  ]);

  const handleShowRegionOnMap = (regionBucket: string, best20Only = false) => {
    setCriteria((prev) => ({ ...prev, regionFilter: regionBucket }));
    setOnlyBest20OnMap(best20Only);
    setOnlyFavoritesOnMap(false);
    setFocusComplexId(null);
    setTab("explore");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleShowFavoritesOnMap = (focusComplex?: EvaluatedComplex) => {
    setCriteria((prev) => ({ ...prev, regionFilter: "" }));
    setOnlyBest20OnMap(false);
    setOnlyFavoritesOnMap(true);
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
  const selectedComplex: EvaluatedComplex | null = useMemo(
    () => (selectedId ? all.find((x) => x.id === selectedId) || null : null),
    [selectedId, all]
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
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600">
        통합 단지 데이터를 불러오는 중...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-slate-900 text-white border-b border-slate-800 shadow-sm">
        <div className="max-w-[1440px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shadow">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-base tracking-tight">HomeFinder Live</h1>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                  100% 무료 · 2026-11-28 수도권 전권역 보강
                </span>
              </div>
              <p className="text-[11px] text-slate-300">{sourceSummary}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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

      {/* Main Content */}
      <main className="max-w-[1440px] w-full mx-auto px-4 py-5 flex flex-col lg:flex-row gap-5 flex-1">
        <FilterSidebar
          criteria={criteria}
          regions={allRegions}
          onChange={(next) => {
            setCriteria(next);
            if (next.regionFilter !== criteria.regionFilter) {
              setFocusComplexId(null);
              if (next.regionFilter === "") setOnlyBest20OnMap(false);
            }
          }}
        />

        <section className="flex-1 min-w-0 space-y-4">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm">
              <div className="text-xs text-slate-500">조건 통과 단지</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
                {passed.length}
                <span className="text-sm font-normal text-slate-400"> / {all.length}</span>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm">
              <div className="text-xs text-slate-500">가격 기준 현황</div>
              <div className="text-sm font-bold text-slate-800 mt-1.5">
                <span className="text-emerald-700">현재매물 {activeListingCount}</span> ·{" "}
                <span className="text-slate-500">
                  실거래폴백 {passed.length - activeListingCount}
                </span>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm">
              <div className="text-xs text-slate-500">통과 평균 매매가</div>
              <div className="text-2xl font-extrabold text-blue-800 mt-0.5">{avgPassedPrice}억</div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (overallBest5Regions[0]) {
                  handleShowRegionOnMap(overallBest5Regions[0].regionBucket);
                }
              }}
              className="bg-white border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 rounded-2xl p-3.5 shadow-sm text-left transition cursor-pointer"
              title="클릭 시 BEST 1위 지역을 지도에 필터링해서 표시"
            >
              <div className="text-xs text-slate-500 flex items-center justify-between">
                <span>BEST 1위 지역</span>
                <span className="text-[10px] text-indigo-600 font-bold">지도보기 →</span>
              </div>
              <div className="text-sm font-extrabold text-indigo-900 mt-1.5 truncate">
                {overallBest5Regions[0]?.regionBucket || "조건 완화 필요"}
              </div>
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
            {[
              { key: "explore", label: "지도 · 실시간 탐색", icon: MapPin },
              { key: "favorites", label: `★ 즐겨찾기 정리 (${favoriteComplexes.length})`, icon: Star },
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
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Quick BEST 5 & Region Map Filter Bar */}
          <div className="space-y-2 bg-white px-3 py-2.5 rounded-2xl border border-slate-200 shadow-sm">
            {/* Row 1: BEST 5 Regions + BEST 20 one-click map filters */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-extrabold text-amber-700 mr-1 inline-flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5" />
                BEST 지도 필터:
              </span>
              <button
                type="button"
                onClick={() => handleShowRegionOnMap("", false)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer border ${
                  criteria.regionFilter === "" && !onlyBest20OnMap && !onlyFavoritesOnMap
                    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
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
                    : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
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
                    : "bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100"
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
                        : "bg-indigo-50/70 text-indigo-800 border-indigo-200 hover:bg-indigo-100"
                    }`}
                  >
                    #{r.rank} {r.regionBucket} ({r.totalPassedCount})
                  </button>
                );
              })}
            </div>

            {/* Row 2: Other major regions quick map filter */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-100">
              <span className="text-[11px] font-bold text-slate-500 mr-1">주요 권역 지도보기:</span>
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
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50 hover:border-blue-300"
                    }`}
                  >
                    {chip.label} <span className="opacity-75">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>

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
                focusComplexId={focusComplexId}
                workplaces={workplaces}
                onSelect={(c) => {
                  setFocusComplexId(c.id);
                  setSelectedId(c.id);
                }}
                onResetMapFilter={handleResetMapFilter}
                onToggleBest20OnMap={() => {
                  setOnlyFavoritesOnMap(false);
                  setOnlyBest20OnMap((v) => !v);
                }}
                onToggleFavoritesOnMap={() => {
                  setOnlyBest20OnMap(false);
                  setOnlyFavoritesOnMap((v) => !v);
                }}
              />

              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    {onlyFavoritesOnMap
                      ? `★ 즐겨찾기 단지 지도 보기 (${mapComplexes.length}개)`
                      : criteria.regionFilter
                        ? `${criteria.regionFilter} 추천 순위`
                        : onlyBest20OnMap
                          ? "BEST 20 아파트 집중 보기"
                          : "실시간 추천 순위 (클릭 시 6대 사이트 링크 & Ctrl+V 매물가 반영)"}
                  </h2>
                  <span className="text-xs text-slate-400">
                    상위 {Math.min(mapComplexes.length, 24)}개 표시 (지도 {mapComplexes.length}단지)
                  </span>
                </div>
                {mapComplexes.length === 0 ? (
                  <div className="py-12 text-center text-sm text-slate-500">
                    {onlyFavoritesOnMap
                      ? "아직 즐겨찾기(★)한 단지가 없습니다. 전체보기에서 카드나 표의 별(★) 버튼을 눌러 후보를 담아주세요."
                      : "현재 조건에 맞는 단지가 없습니다. 좌측 예산·면적·출근시간 슬라이더를 조금 넓혀보세요."}
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {mapComplexes.slice(0, 24).map((c) => (
                      <div
                        key={c.id}
                        onClick={() => setSelectedId(c.id)}
                        className="p-3.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition cursor-pointer bg-white flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="px-1.5 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-bold shrink-0">
                                #{c.rank}
                              </span>
                              <span className="font-bold text-sm text-slate-900 truncate">
                                {c.name}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleFavorite(c.id);
                              }}
                              className="text-slate-300 hover:text-amber-500 cursor-pointer"
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  c.isFavorite ? "fill-amber-400 text-amber-400" : ""
                                }`}
                              />
                            </button>
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {c.regionBucket} · {c.areaDisplay}
                          </div>
                        </div>

                        <div className="flex items-end justify-between border-t border-slate-100 pt-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-lg font-extrabold text-slate-900">
                                {c.resolvedPrice.representativeEok}억
                              </span>
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                                  c.resolvedPrice.priceType === "현재매물가"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {c.resolvedPrice.priceType === "현재매물가" ? "현재매물" : "실거래폴백"}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3" />
                              남편 {c.husbandCommuteMin}분 / 아내 {c.wifeCommuteMin}분
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xs font-bold text-blue-700">{c.scores.total}점</div>
                            <div className="text-[10px] text-emerald-700 font-semibold">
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

          {/* TAB: FAVORITES ORGANIZER */}
          {tab === "favorites" && (
            <FavoritesPanel
              favoriteComplexes={favoriteComplexes}
              favoriteMeta={overrides.favoriteMeta || {}}
              exporting={exporting}
              onUpdateMeta={handleUpdateFavoriteMeta}
              onRemoveFavorites={handleRemoveFavorites}
              onSelectComplex={(c) => setSelectedId(c.id)}
              onShowOnMap={(c) => handleShowFavoritesOnMap(c)}
              onExportFavoritesExcel={() => handleExportExcel(true)}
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
                    className={`bg-white border rounded-2xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer transition hover:border-blue-400 hover:shadow-md ${
                      isSelectedRegion ? "border-blue-600 ring-2 ring-blue-100" : "border-slate-200"
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-extrabold text-xs">
                          BEST {r.rank}위
                        </span>
                        <h3 className="text-lg font-extrabold text-slate-900">{r.regionBucket}</h3>
                        <span className="text-xs text-slate-500">{r.stationSummary}</span>
                      </div>
                      <p className="text-xs text-slate-600">{r.reason}</p>
                      <div className="text-xs text-slate-500">
                        대표 단지: <strong className="text-slate-800">{r.topComplexNames.join(" · ")}</strong>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right text-xs text-slate-600">
                        <div>평균 {r.avgPriceEok}억 (최저 {r.minPriceEok}억)</div>
                        <div>남편 {r.avgHusbandMin}분 / 아내 {r.avgWifeMin}분</div>
                        <div>통과 {r.totalPassedCount}개 · BEST20 {r.best20Count}개</div>
                      </div>
                      <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200 flex flex-col items-center justify-center">
                        <span className="text-[10px] text-blue-700 font-semibold">점수</span>
                        <span className="text-lg font-extrabold text-blue-900">{r.avgTotalScore}</span>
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
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-600">
                  단지 행 클릭: 상세/매물 수정 ·{" "}
                  <strong className="text-blue-700">지역명</strong> 또는{" "}
                  <strong className="text-blue-700">지도 버튼</strong> 클릭: 해당 지역/단지 지도로 바로 이동
                </div>
                <button
                  type="button"
                  onClick={() => handleShowRegionOnMap(criteria.regionFilter, tab === "best20")}
                  className="px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  {tab === "best20" ? "BEST 20 지도에서 보기" : "현재 목록 지도에서 보기"}
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-900 text-white">
                    <tr>
                      <th className="px-3 py-3 text-center">★</th>
                      <th className="px-3 py-3 text-center">순위</th>
                      <th className="px-3 py-3">지역</th>
                      <th className="px-3 py-3">정확한 아파트명</th>
                      <th className="px-3 py-3 text-center">전용면적</th>
                      <th className="px-3 py-3 text-center">가격기준</th>
                      <th className="px-3 py-3 text-right">대표가</th>
                      <th className="px-3 py-3 text-right">예산여유</th>
                      <th className="px-3 py-3 text-center">남편/아내</th>
                      <th className="px-3 py-3 text-center">등하원</th>
                      <th className="px-3 py-3 text-center">점수</th>
                      <th className="px-3 py-3 text-center">지도</th>
                      <th className="px-3 py-3">어린이집·초교</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(tab === "best20" ? best20 : passed).map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedId(c.id)}
                        className="hover:bg-blue-50/50 cursor-pointer transition"
                      >
                        <td className="px-2 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleFavorite(c.id);
                            }}
                            className="p-1 text-slate-300 hover:text-amber-500 cursor-pointer"
                            title={c.isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                c.isFavorite ? "fill-amber-400 text-amber-400" : ""
                              }`}
                            />
                          </button>
                        </td>
                        <td className="px-3 py-2.5 text-center font-bold text-slate-800">
                          {c.rank}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleShowRegionOnMap(c.regionBucket, false);
                            }}
                            className="text-slate-600 hover:text-blue-700 hover:underline cursor-pointer text-left"
                            title={`${c.regionBucket}만 지도에 필터링`}
                          >
                            {c.regionBucket}
                          </button>
                        </td>
                        <td className="px-3 py-2.5 font-bold text-slate-900 whitespace-nowrap">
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
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {c.resolvedPrice.priceType === "현재매물가"
                              ? "현재매물가"
                              : "실거래(매물없음)"}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-extrabold text-slate-900 whitespace-nowrap">
                          {c.resolvedPrice.representativeEok}억
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-emerald-700 whitespace-nowrap">
                          +{c.resolvedPrice.budgetMarginEok}억
                        </td>
                        <td className="px-3 py-2.5 text-center whitespace-nowrap">
                          {c.husbandCommuteMin}분 / {c.wifeCommuteMin}분
                        </td>
                        <td className="px-3 py-2.5 text-center whitespace-nowrap">
                          <span className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            {c.timeline.riskGrade}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-center font-extrabold text-blue-800">
                          {c.scores.total}
                        </td>
                        <td className="px-3 py-2.5 text-center whitespace-nowrap">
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
          onClose={() => setSelectedId(null)}
          onSaveListing={handleSaveListing}
          onResetListing={handleResetListing}
          onToggleFavorite={handleToggleFavorite}
          onFocusOnMap={handleShowComplexOnMap}
        />
      )}
    </div>
  );
}
