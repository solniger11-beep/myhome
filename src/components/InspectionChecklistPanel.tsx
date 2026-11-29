"use client";

import React, { useMemo, useState } from "react";
import {
  EvaluatedComplex,
  FavoriteMeta,
  InspectionStatus,
  VisitReview,
  WorkplacePoint,
} from "@/lib/types";
import {
  computeDetailedInspectionStats,
  INSPECTION_CATEGORIES,
  INSPECTION_ITEMS,
  syncLegacyChecklistFromDetailed,
  TOTAL_DETAILED_ITEMS,
} from "@/lib/inspectionChecklist";
import { EMPTY_CHECKLIST, getVisitReviewSummary } from "@/lib/shareSync";
import { buildPortalLinks } from "@/lib/apis/deeplinks";
import {
  ClipboardCheck,
  Search,
  Star,
  Calendar,
  MapPin,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RotateCcw,
  Printer,
  Scale,
  Building2,
  MessageSquare,
  Check,
  Sparkles,
} from "lucide-react";

type PickerFilter = "visited" | "favorites" | "best20" | "passed" | "all";

interface Props {
  allComplexes: EvaluatedComplex[];
  passedComplexes: EvaluatedComplex[];
  best20Complexes: EvaluatedComplex[];
  favoriteIds: Set<string>;
  favoriteMeta: Record<string, FavoriteMeta>;
  visitReviews: Record<string, VisitReview>;
  compareIds: Set<string>;
  workplaces: { husband: WorkplacePoint; wife: WorkplacePoint };
  initialComplexId?: string | null;
  onSaveVisitReview: (review: VisitReview) => Promise<void>;
  onMarkFavoriteVisited: (complexId: string) => Promise<void>;
  onToggleCompare: (complexId: string) => Promise<void>;
  onOpenDetail: (complex: EvaluatedComplex) => void;
  onShowOnMap: (complex: EvaluatedComplex) => void;
}

export default function InspectionChecklistPanel({
  allComplexes,
  passedComplexes,
  best20Complexes,
  favoriteIds,
  favoriteMeta,
  visitReviews,
  compareIds,
  workplaces,
  initialComplexId,
  onSaveVisitReview,
  onMarkFavoriteVisited,
  onToggleCompare,
  onOpenDetail,
  onShowOnMap,
}: Props) {
  const visitedIds = useMemo(() => {
    const set = new Set<string>();
    for (const [id, rev] of Object.entries(visitReviews)) {
      if (computeDetailedInspectionStats(rev).isStarted) {
        set.add(id);
      }
    }
    return set;
  }, [visitReviews]);

  const defaultSelectedId = useMemo(() => {
    if (initialComplexId && allComplexes.some((c) => c.id === initialComplexId)) {
      return initialComplexId;
    }
    const firstVisited = allComplexes.find((c) => visitedIds.has(c.id));
    if (firstVisited) return firstVisited.id;
    const firstFav = allComplexes.find((c) => favoriteIds.has(c.id));
    if (firstFav) return firstFav.id;
    return best20Complexes[0]?.id || passedComplexes[0]?.id || allComplexes[0]?.id || "";
  }, [initialComplexId, allComplexes, visitedIds, favoriteIds, best20Complexes, passedComplexes]);

  const [selectedId, setSelectedId] = useState<string>(defaultSelectedId);
  const [pickerFilter, setPickerFilter] = useState<PickerFilter>(
    visitedIds.size > 0 ? "visited" : "best20"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyUnchecked, setOnlyUnchecked] = useState(false);
  const [openNoteIds, setOpenNoteIds] = useState<Record<string, boolean>>({});
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Sync if user jumps from DetailDrawer / FavoritesPanel with a specific complexId
  React.useEffect(() => {
    if (initialComplexId && allComplexes.some((c) => c.id === initialComplexId)) {
      setSelectedId(initialComplexId);
    }
  }, [initialComplexId, allComplexes]);

  const complexById = useMemo(
    () => new Map(allComplexes.map((c) => [c.id, c])),
    [allComplexes]
  );

  const selectedComplex = complexById.get(selectedId) || best20Complexes[0] || allComplexes[0] || null;

  const pickerList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let base: EvaluatedComplex[];
    if (q) {
      base = allComplexes.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.regionBucket.toLowerCase().includes(q) ||
          c.station.toLowerCase().includes(q)
      );
    } else if (pickerFilter === "visited") {
      base = allComplexes.filter((c) => visitedIds.has(c.id));
    } else if (pickerFilter === "favorites") {
      base = allComplexes.filter((c) => favoriteIds.has(c.id));
    } else if (pickerFilter === "best20") {
      base = best20Complexes;
    } else if (pickerFilter === "passed") {
      base = passedComplexes;
    } else {
      base = allComplexes;
    }
    return base;
  }, [searchQuery, pickerFilter, allComplexes, visitedIds, favoriteIds, best20Complexes, passedComplexes]);

  const currentReview: VisitReview = useMemo(() => {
    if (!selectedComplex) {
      return {
        complexId: "",
        checklist: { ...EMPTY_CHECKLIST },
        detailedChecks: {},
        itemNotes: {},
        fieldPriceEok: null,
        visitMemo: "",
        husbandRating: 0,
        wifeRating: 0,
        visitDate: "",
        updatedAt: "",
      };
    }
    const existing = visitReviews[selectedComplex.id];
    return {
      complexId: selectedComplex.id,
      checklist: { ...EMPTY_CHECKLIST, ...(existing?.checklist || {}) },
      detailedChecks: { ...(existing?.detailedChecks || {}) },
      itemNotes: { ...(existing?.itemNotes || {}) },
      fieldPriceEok: existing?.fieldPriceEok ?? null,
      visitMemo: existing?.visitMemo || "",
      husbandRating: existing?.husbandRating || 0,
      wifeRating: existing?.wifeRating || 0,
      visitDate: existing?.visitDate || "",
      updatedAt: existing?.updatedAt || "",
    };
  }, [selectedComplex, visitReviews]);

  const stats = useMemo(() => computeDetailedInspectionStats(currentReview), [currentReview]);
  const legacySummary = useMemo(() => getVisitReviewSummary(currentReview), [currentReview]);

  const visitedSummaries = useMemo(() => {
    return Array.from(visitedIds)
      .map((id) => {
        const complex = complexById.get(id);
        const rev = visitReviews[id];
        if (!complex || !rev) return null;
        return {
          complex,
          review: rev,
          stats: computeDetailedInspectionStats(rev),
          legacy: getVisitReviewSummary(rev),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .sort(
        (a, b) =>
          (b.stats.score ?? -1) - (a.stats.score ?? -1) ||
          (b.legacy.avgRating ?? -1) - (a.legacy.avgRating ?? -1)
      );
  }, [visitedIds, complexById, visitReviews]);

  const flashSaved = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast((cur) => (cur === msg ? null : cur)), 2000);
  };

  const persist = async (patch: Partial<VisitReview>, toastText?: string) => {
    if (!selectedComplex) return;
    const nextDetailed = patch.detailedChecks ?? currentReview.detailedChecks ?? {};
    const syncedChecklist = patch.detailedChecks
      ? syncLegacyChecklistFromDetailed(currentReview.checklist, nextDetailed)
      : patch.checklist ?? currentReview.checklist;

    const today = new Date().toISOString().slice(0, 10);
    const next: VisitReview = {
      ...currentReview,
      ...patch,
      complexId: selectedComplex.id,
      checklist: syncedChecklist,
      detailedChecks: nextDetailed,
      visitDate: patch.visitDate !== undefined ? patch.visitDate : currentReview.visitDate || today,
      updatedAt: new Date().toISOString(),
    };
    await onSaveVisitReview(next);
    if (toastText) flashSaved(toastText);
  };

  const setItemStatus = async (itemId: string, status: InspectionStatus) => {
    const cur = currentReview.detailedChecks?.[itemId] || "uncheck";
    const nextVal: InspectionStatus = cur === status ? "uncheck" : status;
    await persist({
      detailedChecks: {
        ...(currentReview.detailedChecks || {}),
        [itemId]: nextVal,
      },
    });
  };

  const setItemNote = async (itemId: string, note: string) => {
    await persist({
      itemNotes: {
        ...(currentReview.itemNotes || {}),
        [itemId]: note,
      },
    });
  };

  const handleResetSelected = async () => {
    if (!selectedComplex) return;
    await persist(
      {
        checklist: { ...EMPTY_CHECKLIST },
        detailedChecks: {},
        itemNotes: {},
        fieldPriceEok: null,
        visitMemo: "",
        husbandRating: 0,
        wifeRating: 0,
        visitDate: "",
      },
      "선택한 단지의 임장 체크리스트를 초기화했습니다."
    );
  };

  const renderStarRow = (
    label: string,
    val: number,
    colorClass: string,
    onPick: (n: number) => void
  ) => (
    <div className="flex items-center gap-1.5">
      <span className="text-xs font-bold text-slate-600 w-9">{label}</span>
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onPick(val === n ? 0 : n)}
            className="p-0.5 cursor-pointer hover:scale-110 transition"
          >
            <Star className={`w-4 h-4 ${n <= val ? `${colorClass} fill-current` : "text-slate-300"}`} />
          </button>
        ))}
      </div>
      <span className="text-xs font-extrabold text-slate-700 w-7">
        {val > 0 ? `${val}.0` : "-"}
      </span>
    </div>
  );

  const links = selectedComplex ? buildPortalLinks(selectedComplex, workplaces) : null;

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-slate-800 text-white rounded-2xl p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base sm:text-lg font-extrabold">
              현장 임장 체크리스트 (맞벌이·육아 24개 핵심 점검표)
            </h2>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            방문한 단지를 선택하고 항목별 <strong>양호(✓) · 주의(△) · 아쉬움(✕)</strong>을 체크하세요.
            자동으로 <strong>임장 점수(100점)</strong>가 계산되며, 브라우저·로컬파일·엑셀(5번째 시트)에 자동 저장됩니다.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 font-bold">
            임장 기록 단지: <strong className="text-emerald-300">{visitedSummaries.length}곳</strong>
          </span>
          <button
            type="button"
            onClick={() => typeof window !== "undefined" && window.print()}
            className="px-3 py-1.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 font-bold inline-flex items-center gap-1.5 cursor-pointer print:hidden"
          >
            <Printer className="w-3.5 h-3.5" />
            임장표 인쇄 / PDF
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-4">
        {/* LEFT: 방문 단지 선택기 */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm flex flex-col gap-3 h-fit lg:sticky lg:top-20 print:hidden">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-indigo-600" />
              방문 단지 선택 ({pickerList.length})
            </h3>
            {saveToast && (
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                {saveToast}
              </span>
            )}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="방문한 단지명·지역·역명 검색..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            {[
              { key: "visited" as PickerFilter, label: `임장기록 (${visitedIds.size})` },
              { key: "favorites" as PickerFilter, label: `★ 관심 (${favoriteIds.size})` },
              { key: "best20" as PickerFilter, label: `BEST 20` },
              { key: "passed" as PickerFilter, label: `통과 (${passedComplexes.length})` },
              { key: "all" as PickerFilter, label: `전체 (${allComplexes.length})` },
            ].map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setPickerFilter(pill.key);
                }}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition ${
                  !searchQuery && pickerFilter === pill.key
                    ? "bg-indigo-700 text-white border-indigo-700"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-indigo-50"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100 pr-1">
            {pickerList.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400 space-y-2">
                <div>표시할 단지가 없습니다.</div>
                <button
                  type="button"
                  onClick={() => setPickerFilter("best20")}
                  className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 font-bold hover:bg-indigo-100 cursor-pointer"
                >
                  BEST 20에서 단지 선택하기
                </button>
              </div>
            ) : (
              pickerList.map((c) => {
                const st = computeDetailedInspectionStats(visitReviews[c.id]);
                const leg = getVisitReviewSummary(visitReviews[c.id]);
                const active = selectedComplex?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    className={`w-full text-left p-2.5 rounded-xl transition cursor-pointer my-0.5 ${
                      active
                        ? "bg-indigo-50 border border-indigo-400 shadow-xs"
                        : "hover:bg-slate-50 border border-transparent"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-slate-900 truncate">
                        {favoriteIds.has(c.id) && "★ "}
                        {c.name}
                      </span>
                      {st.score !== null ? (
                        <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold shrink-0">
                          임장 {st.score}점 ({st.checkedItems}/{st.totalItems})
                        </span>
                      ) : st.isStarted ? (
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold shrink-0">
                          기록중
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {c.resolvedPrice.representativeEok}억
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mt-0.5">
                      <span className="truncate">{c.regionBucket}</span>
                      <span className="shrink-0 ml-2">
                        {leg.avgRating !== null ? `★${leg.avgRating}` : `남${c.husbandCommuteMin}/아${c.wifeCommuteMin}분`}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT: 선택한 단지 24개 항목 실전 임장 점검표 */}
        {selectedComplex && (
          <div className="lg:col-span-8 space-y-4">
            {/* Selected Complex Summary & Meta Header */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    {selectedComplex.rank && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-extrabold">
                        추천 #{selectedComplex.rank}
                      </span>
                    )}
                    <span className="text-xs font-semibold text-slate-500">
                      {selectedComplex.regionBucket}
                    </span>
                    {favoriteMeta[selectedComplex.id]?.status && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-bold">
                        {favoriteMeta[selectedComplex.id].status}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
                    {selectedComplex.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedComplex.completionYear || "-"}년 · {selectedComplex.households || "-"}세대 ·{" "}
                    {selectedComplex.areaDisplay} · 검증가{" "}
                    <strong className="text-slate-800">
                      {selectedComplex.resolvedPrice.representativeEok}억
                    </strong>{" "}
                    · 남편 {selectedComplex.husbandCommuteMin}분 / 아내 {selectedComplex.wifeCommuteMin}분
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 print:hidden">
                  <button
                    type="button"
                    onClick={async () => {
                      await onMarkFavoriteVisited(selectedComplex.id);
                      flashSaved("관심단지 [임장완료] 상태로 등록했습니다!");
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    임장완료 표시
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleCompare(selectedComplex.id)}
                    className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                      compareIds.has(selectedComplex.id)
                        ? "bg-indigo-600 text-white border-indigo-700"
                        : "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100"
                    }`}
                  >
                    <Scale className="w-3.5 h-3.5" />
                    {compareIds.has(selectedComplex.id) ? "비교중" : "+비교"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onShowOnMap(selectedComplex)}
                    className="px-2.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    지도
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenDetail(selectedComplex)}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-bold cursor-pointer"
                  >
                    매물가/상세
                  </button>
                  {links && (
                    <a
                      href={links.portals[0].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 text-xs font-bold inline-flex items-center gap-1"
                    >
                      네이버 <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              {/* Progress + Score Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200">
                  <div className="text-[11px] font-semibold text-indigo-700">임장 종합 점수</div>
                  <div className="text-2xl font-extrabold text-indigo-950 mt-0.5">
                    {stats.score !== null ? `${stats.score}점` : "-"}
                  </div>
                  <div className="text-[10px] text-indigo-600">
                    점검률 {stats.checkedItems} / {TOTAL_DETAILED_ITEMS}개
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-semibold text-slate-600">항목 판정 현황</div>
                  <div className="flex items-center gap-2 mt-1.5 text-xs font-extrabold">
                    <span className="text-emerald-700">✓ {stats.goodCount}</span>
                    <span className="text-amber-600">△ {stats.warnCount}</span>
                    <span className="text-rose-600">✕ {stats.badCount}</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mt-2">
                    <div
                      className="h-full bg-indigo-600 transition-all"
                      style={{ width: `${Math.round((stats.checkedItems / TOTAL_DETAILED_ITEMS) * 100)}%` }}
                    />
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> 임장 방문일
                  </label>
                  <input
                    type="date"
                    value={currentReview.visitDate || ""}
                    onChange={(e) => persist({ visitDate: e.target.value })}
                    className="mt-1 w-full border border-slate-300 rounded-lg px-2 py-1 text-xs bg-white font-semibold"
                  />
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <label className="text-[11px] font-semibold text-slate-600">
                    현장 부동산 실매물가(억)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    placeholder={`예: ${selectedComplex.resolvedPrice.representativeEok}`}
                    value={currentReview.fieldPriceEok ?? ""}
                    onChange={(e) => {
                      const v = e.target.value.trim();
                      persist({ fieldPriceEok: v ? Number(v) : null });
                    }}
                    className="mt-1 w-full border border-slate-300 rounded-lg px-2 py-1 text-xs bg-white font-extrabold text-blue-900"
                  />
                </div>
              </div>

              {/* Couple Ratings & Overall Field Memo */}
              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-amber-950">부부 현장 만족도 별점</span>
                    {legacySummary.avgRating !== null && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-950 text-[11px] font-extrabold">
                        평균 ★ {legacySummary.avgRating}
                      </span>
                    )}
                  </div>
                  {renderStarRow("남편", currentReview.husbandRating, "text-blue-600", (n) =>
                    persist({ husbandRating: n })
                  )}
                  {renderStarRow("아내", currentReview.wifeRating, "text-rose-500", (n) =>
                    persist({ wifeRating: n })
                  )}
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col">
                  <label className="text-xs font-bold text-slate-700 mb-1">
                    현장 종합 소감 · 중개사 코멘트
                  </label>
                  <textarea
                    rows={3}
                    value={currentReview.visitMemo || ""}
                    onChange={(e) => persist({ visitMemo: e.target.value })}
                    placeholder="예: 103동 남향 채광 매우 좋음, 지하주차장 엘리베이터 직결, 급매 12.6억 가능(수리비 약 4천 예상)..."
                    className="w-full flex-1 text-xs border border-slate-200 rounded-lg p-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Checklist Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 print:hidden">
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyUnchecked}
                    onChange={(e) => setOnlyUnchecked(e.target.checked)}
                    className="accent-indigo-600 w-3.5 h-3.5"
                  />
                  미체크 항목만 보기 ({TOTAL_DETAILED_ITEMS - stats.checkedItems}개 남음)
                </label>

                <button
                  type="button"
                  onClick={handleResetSelected}
                  className="text-xs text-slate-500 hover:text-rose-600 font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />이 단지 체크리스트 초기화
                </button>
              </div>
            </div>

            {/* 6 Categories × 4 Items = 24 Field Inspection Items */}
            <div className="space-y-3">
              {INSPECTION_CATEGORIES.map((cat) => {
                const catItems = INSPECTION_ITEMS.filter((it) => it.categoryId === cat.id);
                const visibleItems = onlyUnchecked
                  ? catItems.filter(
                      (it) =>
                        !currentReview.detailedChecks?.[it.id] ||
                        currentReview.detailedChecks[it.id] === "uncheck"
                    )
                  : catItems;
                const catChecked = catItems.filter(
                  (it) =>
                    currentReview.detailedChecks?.[it.id] &&
                    currentReview.detailedChecks[it.id] !== "uncheck"
                ).length;

                if (onlyUnchecked && visibleItems.length === 0) return null;

                return (
                  <div
                    key={cat.id}
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm"
                  >
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                          {cat.emoji} {cat.title}
                        </h4>
                        <p className="text-[11px] text-slate-500">{cat.subtitle}</p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-slate-700 shrink-0">
                        {catChecked} / {catItems.length}
                      </span>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {visibleItems.map((item) => {
                        const status: InspectionStatus =
                          currentReview.detailedChecks?.[item.id] || "uncheck";
                        const note = currentReview.itemNotes?.[item.id] || "";
                        const noteOpen = Boolean(openNoteIds[item.id] || note);

                        return (
                          <div
                            key={item.id}
                            className={`px-4 py-3 transition ${
                              status === "good"
                                ? "bg-emerald-50/35"
                                : status === "warn"
                                  ? "bg-amber-50/40"
                                  : status === "bad"
                                    ? "bg-rose-50/40"
                                    : "bg-white"
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-xs sm:text-[13px] font-bold text-slate-900">
                                  {item.label}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5">
                                  💡 {item.tip}
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setItemStatus(item.id, "good")}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 cursor-pointer transition ${
                                    status === "good"
                                      ? "bg-emerald-600 text-white border-emerald-700 shadow-xs"
                                      : "bg-white text-slate-600 border-slate-200 hover:border-emerald-400 hover:text-emerald-700"
                                  }`}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  양호
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setItemStatus(item.id, "warn")}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 cursor-pointer transition ${
                                    status === "warn"
                                      ? "bg-amber-500 text-white border-amber-600 shadow-xs"
                                      : "bg-white text-slate-600 border-slate-200 hover:border-amber-400 hover:text-amber-700"
                                  }`}
                                >
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                  주의
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setItemStatus(item.id, "bad")}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 cursor-pointer transition ${
                                    status === "bad"
                                      ? "bg-rose-600 text-white border-rose-700 shadow-xs"
                                      : "bg-white text-slate-600 border-slate-200 hover:border-rose-400 hover:text-rose-700"
                                  }`}
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  아쉬움
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenNoteIds((prev) => ({
                                      ...prev,
                                      [item.id]: !prev[item.id],
                                    }))
                                  }
                                  className={`p-1.5 rounded-lg border cursor-pointer print:hidden ${
                                    note
                                      ? "bg-indigo-50 border-indigo-300 text-indigo-700"
                                      : "bg-white border-slate-200 text-slate-400 hover:text-indigo-600"
                                  }`}
                                  title="항목별 현장 메모"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {noteOpen && (
                              <input
                                type="text"
                                value={note}
                                onChange={(e) => setItemNote(item.id, e.target.value)}
                                placeholder="현장 확인 메모 (예: 105동 앞 경사 약간 있음, 지하주차장 직결)"
                                className="mt-2 w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Summary Table: 임장 방문 단지 한눈에 비교 */}
      {visitedSummaries.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-sm font-extrabold">
              <Sparkles className="w-4 h-4 text-amber-400" />
              방문 완료·진행 단지 임장 점수 비교 ({visitedSummaries.length}곳)
            </div>
            <span className="text-[11px] text-slate-300">행 클릭 시 해당 단지 임장표로 이동</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-700 font-bold">
                <tr>
                  <th className="px-3 py-2.5">단지명</th>
                  <th className="px-3 py-2.5">지역</th>
                  <th className="px-3 py-2.5 text-center">임장일</th>
                  <th className="px-3 py-2.5 text-right">검증가 / 현장가</th>
                  <th className="px-3 py-2.5 text-center">점검률</th>
                  <th className="px-3 py-2.5 text-center">✓ / △ / ✕</th>
                  <th className="px-3 py-2.5 text-center">임장점수</th>
                  <th className="px-3 py-2.5 text-center">부부별점</th>
                  <th className="px-3 py-2.5">현장 종합 메모</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visitedSummaries.map(({ complex, review, stats: st, legacy }) => (
                  <tr
                    key={complex.id}
                    onClick={() => setSelectedId(complex.id)}
                    className={`cursor-pointer hover:bg-indigo-50/50 transition ${
                      selectedComplex?.id === complex.id ? "bg-indigo-50/70" : ""
                    }`}
                  >
                    <td className="px-3 py-2.5 font-bold text-slate-900 whitespace-nowrap">
                      {complex.name}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                      {complex.regionBucket}
                    </td>
                    <td className="px-3 py-2.5 text-center text-slate-500 whitespace-nowrap">
                      {review.visitDate || "-"}
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <span className="text-slate-600">{complex.resolvedPrice.representativeEok}억</span>
                      {review.fieldPriceEok ? (
                        <strong className="text-blue-700 ml-1">/ {review.fieldPriceEok}억</strong>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 text-center font-semibold">
                      {st.checkedItems}/{st.totalItems}
                    </td>
                    <td className="px-3 py-2.5 text-center whitespace-nowrap font-bold">
                      <span className="text-emerald-700">{st.goodCount}</span> /{" "}
                      <span className="text-amber-600">{st.warnCount}</span> /{" "}
                      <span className="text-rose-600">{st.badCount}</span>
                    </td>
                    <td className="px-3 py-2.5 text-center font-extrabold text-indigo-800">
                      {st.score !== null ? `${st.score}점` : "-"}
                    </td>
                    <td className="px-3 py-2.5 text-center font-bold text-amber-700 whitespace-nowrap">
                      {legacy.avgRating !== null ? `★ ${legacy.avgRating}` : "-"}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 max-w-xs truncate">
                      {review.visitMemo || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
