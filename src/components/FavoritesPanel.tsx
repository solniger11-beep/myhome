"use client";

import React, { useMemo, useState } from "react";
import { EvaluatedComplex, FavoriteMeta, FavoriteStatus, VisitReview } from "@/lib/types";
import { getVisitReviewSummary } from "@/lib/shareSync";
import VisitReviewCard from "./VisitReviewCard";
import {
  Star,
  MapPin,
  Download,
  Trash2,
  Copy,
  Check,
  Clock,
  AlertTriangle,
  CheckCircle2,
  SlidersHorizontal,
  StickyNote,
  ExternalLink,
  Scale,
  ClipboardCheck,
  Share2,
} from "lucide-react";

const STATUS_OPTIONS: FavoriteStatus[] = ["1순위후보", "임장예정", "임장완료", "관심", "보류"];

const STATUS_STYLES: Record<FavoriteStatus, string> = {
  "1순위후보": "bg-rose-100 text-rose-800 border-rose-200",
  임장예정: "bg-blue-100 text-blue-800 border-blue-200",
  임장완료: "bg-emerald-100 text-emerald-800 border-emerald-200",
  관심: "bg-amber-100 text-amber-800 border-amber-200",
  보류: "bg-slate-100 text-slate-600 border-slate-200",
};

const STATUS_ORDER: Record<FavoriteStatus, number> = {
  "1순위후보": 0,
  임장예정: 1,
  임장완료: 2,
  관심: 3,
  보류: 4,
};

type SortKey = "score" | "price" | "husband" | "wife" | "status" | "recent";

interface Props {
  favoriteComplexes: EvaluatedComplex[];
  favoriteMeta: Record<string, FavoriteMeta>;
  visitReviews: Record<string, VisitReview>;
  compareIds: Set<string>;
  copiedShareLink: boolean;
  exporting: boolean;
  onUpdateMeta: (meta: FavoriteMeta) => Promise<void>;
  onSaveVisitReview: (review: VisitReview) => Promise<void>;
  onToggleCompare: (id: string) => Promise<void>;
  onRemoveFavorites: (ids: string[]) => Promise<void>;
  onSelectComplex: (complex: EvaluatedComplex) => void;
  onShowOnMap: (complex?: EvaluatedComplex) => void;
  onExportFavoritesExcel: () => Promise<void>;
  onCopyShareUrl: () => Promise<void>;
}

export default function FavoritesPanel({
  favoriteComplexes,
  favoriteMeta,
  visitReviews,
  compareIds,
  copiedShareLink,
  exporting,
  onUpdateMeta,
  onSaveVisitReview,
  onToggleCompare,
  onRemoveFavorites,
  onSelectComplex,
  onShowOnMap,
  onExportFavoritesExcel,
  onCopyShareUrl,
}: Props) {
  const [statusFilter, setStatusFilter] = useState<FavoriteStatus | "ALL">("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [memoDrafts, setMemoDrafts] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [openChecklistIds, setOpenChecklistIds] = useState<Set<string>>(new Set());
  const [copiedToast, setCopiedToast] = useState(false);

  const toggleChecklistOpen = (id: string) => {
    setOpenChecklistIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const getMeta = (id: string): FavoriteMeta =>
    favoriteMeta[id] || {
      complexId: id,
      status: "관심",
      memo: "",
      addedAt: "",
      updatedAt: "",
    };

  const statusCounts = useMemo(() => {
    const counts: Record<FavoriteStatus, number> = {
      "1순위후보": 0,
      임장예정: 0,
      임장완료: 0,
      관심: 0,
      보류: 0,
    };
    for (const c of favoriteComplexes) {
      const st = getMeta(c.id).status;
      counts[st] = (counts[st] || 0) + 1;
    }
    return counts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favoriteComplexes, favoriteMeta]);

  const filteredAndSorted = useMemo(() => {
    const base =
      statusFilter === "ALL"
        ? favoriteComplexes
        : favoriteComplexes.filter((c) => getMeta(c.id).status === statusFilter);

    return [...base].sort((a, b) => {
      if (sortKey === "price") {
        return a.resolvedPrice.representativeEok - b.resolvedPrice.representativeEok;
      }
      if (sortKey === "husband") return a.husbandCommuteMin - b.husbandCommuteMin;
      if (sortKey === "wife") return a.wifeCommuteMin - b.wifeCommuteMin;
      if (sortKey === "status") {
        const diff = STATUS_ORDER[getMeta(a.id).status] - STATUS_ORDER[getMeta(b.id).status];
        return diff !== 0 ? diff : b.scores.total - a.scores.total;
      }
      if (sortKey === "recent") {
        const ta = getMeta(a.id).addedAt || "";
        const tb = getMeta(b.id).addedAt || "";
        return tb.localeCompare(ta);
      }
      return b.scores.total - a.scores.total;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favoriteComplexes, favoriteMeta, statusFilter, sortKey]);

  const avgPrice =
    favoriteComplexes.length > 0
      ? (
          favoriteComplexes.reduce(
            (acc, cur) => acc + cur.resolvedPrice.representativeEok,
            0
          ) / favoriteComplexes.length
        ).toFixed(2)
      : "-";
  const avgHusband =
    favoriteComplexes.length > 0
      ? Math.round(
          favoriteComplexes.reduce((acc, cur) => acc + cur.husbandCommuteMin, 0) /
            favoriteComplexes.length
        )
      : 0;
  const avgWife =
    favoriteComplexes.length > 0
      ? Math.round(
          favoriteComplexes.reduce((acc, cur) => acc + cur.wifeCommuteMin, 0) /
            favoriteComplexes.length
        )
      : 0;

  const failedFavIds = favoriteComplexes
    .filter((c) => !c.passesAllFilters)
    .map((c) => c.id);
  const holdFavIds = favoriteComplexes
    .filter((c) => getMeta(c.id).status === "보류")
    .map((c) => c.id);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSaveStatus = async (id: string, status: FavoriteStatus) => {
    const cur = getMeta(id);
    await onUpdateMeta({
      ...cur,
      complexId: id,
      status,
      memo: memoDrafts[id] ?? cur.memo,
      addedAt: cur.addedAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveMemo = async (id: string) => {
    const cur = getMeta(id);
    const nextMemo = (memoDrafts[id] ?? cur.memo).trim();
    if (nextMemo === cur.memo) return;
    await onUpdateMeta({
      ...cur,
      complexId: id,
      memo: nextMemo,
      addedAt: cur.addedAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleCopyShareSummary = async () => {
    const lines = [
      `[HomeFinder 즐겨찾기 정리 — 총 ${favoriteComplexes.length}개 단지]`,
      `평균 매매가 ${avgPrice}억 · 남편 평균 ${avgHusband}분 / 아내 평균 ${avgWife}분`,
      "",
      ...filteredAndSorted.map((c, idx) => {
        const m = getMeta(c.id);
        const memoPart = m.memo ? ` | 메모: ${m.memo}` : "";
        return `${idx + 1}. [${m.status}] ${c.name} (${c.regionBucket}) — ${c.resolvedPrice.representativeEok}억 / ${c.exclusiveAreaM2}㎡ / 남${c.husbandCommuteMin}분·여${c.wifeCommuteMin}분 / ${c.scores.total}점${memoPart}`;
      }),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleBulkRemove = async (ids: string[], label: string) => {
    if (ids.length === 0) return;
    if (typeof window !== "undefined" && !window.confirm(`${label} (${ids.length}개 단지)를 즐겨찾기에서 정리(삭제)할까요?`)) {
      return;
    }
    await onRemoveFavorites(ids);
    setSelectedIds(new Set());
  };

  if (favoriteComplexes.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-500 flex items-center justify-center mx-auto">
          <Star className="w-6 h-6" />
        </div>
        <h3 className="text-base font-extrabold text-slate-900">
          아직 즐겨찾기(★)해 둔 단지가 없습니다
        </h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
          지도 탐색 카드, BEST 20 표, 전체 통과 목록 또는 상세 패널에서{" "}
          <strong className="text-amber-600">별(★) 버튼</strong>을 눌러 후보 단지를 담아두면
          이곳에서 <strong>임장 상태 분류 · 부부 메모 · 즐겨찾기 전용 지도 · 즐겨찾기 엑셀</strong>로
          한 번에 정리할 수 있습니다.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Action & Summary Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
              즐겨찾기 후보 정리함 ({favoriteComplexes.length}개 단지)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              평균 매매가 <strong className="text-slate-800">{avgPrice}억</strong> · 남편 평균{" "}
              <strong className="text-slate-800">{avgHusband}분</strong> / 아내 평균{" "}
              <strong className="text-slate-800">{avgWife}분</strong> · 1순위 후보{" "}
              <strong className="text-rose-700">{statusCounts["1순위후보"]}곳</strong> · 임장예정{" "}
              <strong className="text-blue-700">{statusCounts["임장예정"]}곳</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onShowOnMap()}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              즐겨찾기 지도에 보기 ({favoriteComplexes.length})
            </button>
            <button
              type="button"
              onClick={onCopyShareUrl}
              className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              {copiedShareLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  부부 동기화 링크 복사됨!
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  부부 동기화 링크
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleCopyShareSummary}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedToast ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  카톡 공유용 복사됨!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  카톡 공유 요약 복사
                </>
              )}
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={onExportFavoritesExcel}
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              즐겨찾기 엑셀
            </button>
          </div>
        </div>

        {/* Status Filter Chips + Sort + Cleanup Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter("ALL")}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                statusFilter === "ALL"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
            >
              전체 ({favoriteComplexes.length})
            </button>
            {STATUS_OPTIONS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                  statusFilter === st
                    ? "bg-blue-700 text-white border-blue-700"
                    : `${STATUS_STYLES[st]} opacity-85 hover:opacity-100`
                }`}
              >
                {st} ({statusCounts[st]})
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <select
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white text-slate-800"
              >
                <option value="score">종합점수 높은순</option>
                <option value="status">임장상태 우선순</option>
                <option value="price">매매가 낮은순</option>
                <option value="husband">남편 출근 짧은순</option>
                <option value="wife">아내 출근 짧은순</option>
                <option value="recent">최근 담은순</option>
              </select>
            </label>
          </div>
        </div>

        {/* Cleanup Utilities Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/70 text-[11px]">
          <span className="font-semibold text-slate-600">즐겨찾기 일괄 정리:</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedIds.size > 0 && (
              <button
                type="button"
                onClick={() =>
                  handleBulkRemove(Array.from(selectedIds), "선택한 즐겨찾기 항목")
                }
                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                선택 삭제 ({selectedIds.size})
              </button>
            )}
            {holdFavIds.length > 0 && (
              <button
                type="button"
                onClick={() => handleBulkRemove(holdFavIds, "'보류' 상태 항목")}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold cursor-pointer"
              >
                보류 항목 비우기 ({holdFavIds.length})
              </button>
            )}
            {failedFavIds.length > 0 && (
              <button
                type="button"
                onClick={() => handleBulkRemove(failedFavIds, "현재 필터 조건 미달 항목")}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-semibold cursor-pointer"
              >
                조건 미달 정리 ({failedFavIds.length})
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                handleBulkRemove(
                  favoriteComplexes.map((x) => x.id),
                  "전체 즐겨찾기 목록"
                )
              }
              className="px-2.5 py-1 rounded-lg bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-700 border border-slate-200 font-semibold cursor-pointer"
            >
              전체 비우기
            </button>
          </div>
        </div>
      </div>

      {/* Favorite Cards List */}
      {filteredAndSorted.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
          선택한 상태({statusFilter})에 해당하는 즐겨찾기 단지가 없습니다.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAndSorted.map((c) => {
            const meta = getMeta(c.id);
            const rev = visitReviews[c.id];
            const { checkedCount, avgRating } = getVisitReviewSummary(rev);
            const isCompared = compareIds.has(c.id);
            const checklistOpen = openChecklistIds.has(c.id);
            const draftMemo = memoDrafts[c.id] ?? meta.memo;
            const checked = selectedIds.has(c.id);
            return (
              <div
                key={c.id}
                className={`bg-white border rounded-2xl p-4 shadow-sm transition ${
                  checked ? "border-rose-400 ring-2 ring-rose-100" : "border-slate-200"
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  {/* Left: Checkbox + Complex Identity */}
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(c.id)}
                      className="mt-1 w-4 h-4 accent-rose-600 cursor-pointer shrink-0"
                      title="일괄 정리용 선택"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {c.rank && (
                          <span className="px-1.5 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold">
                            #{c.rank}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            STATUS_STYLES[meta.status]
                          }`}
                        >
                          {meta.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectComplex(c)}
                          className="font-extrabold text-sm text-slate-900 hover:text-blue-700 cursor-pointer text-left"
                        >
                          {c.name}
                        </button>
                        <span className="text-[11px] text-slate-500">
                          {c.regionBucket} · {c.areaDisplay}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <span className="font-extrabold text-slate-900 text-sm">
                          {c.resolvedPrice.representativeEok}억
                          <span className="text-[11px] font-semibold text-emerald-700 ml-1">
                            (여유 {c.resolvedPrice.budgetMarginEok >= 0 ? "+" : ""}
                            {c.resolvedPrice.budgetMarginEok}억)
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          남편 <strong>{c.husbandCommuteMin}분</strong> / 아내{" "}
                          <strong>{c.wifeCommuteMin}분</strong>
                        </span>
                        <span className="font-bold text-blue-700">{c.scores.total}점</span>
                        {c.passesAllFilters ? (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-emerald-700 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            현재 조건 통과
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-rose-700 font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            조건 미달 ({c.failReasons.join(", ")})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Status selector + Quick action buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0 pl-7 lg:pl-0">
                    <select
                      value={meta.status}
                      onChange={(e) =>
                        handleSaveStatus(c.id, e.target.value as FavoriteStatus)
                      }
                      className="border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold bg-slate-50 text-slate-800 cursor-pointer"
                      title="임장/진행 상태 변경"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          상태: {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onToggleCompare(c.id)}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                        isCompared
                          ? "bg-indigo-600 text-white border-indigo-700"
                          : "bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200"
                      }`}
                    >
                      <Scale className="w-3.5 h-3.5" />
                      {isCompared ? "비교중" : "+비교"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleChecklistOpen(c.id)}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                        checklistOpen || checkedCount > 0 || avgRating !== null
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                      title="현장 임장 체크리스트 & 부부 별점 열기/접기"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      임장 {checkedCount}/5{avgRating !== null ? ` · ★${avgRating}` : ""}
                    </button>
                    <button
                      type="button"
                      onClick={() => onShowOnMap(c)}
                      className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      지도
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectComplex(c)}
                      className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      상세
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveFavorites([c.id])}
                      className="p-1.5 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 cursor-pointer"
                      title="즐겨찾기에서 제거"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Inline Memo Row */}
                <div className="mt-3 pl-7 flex items-center gap-2">
                  <StickyNote className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={draftMemo}
                    onChange={(e) =>
                      setMemoDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                    }
                    onBlur={() => handleSaveMemo(c.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.currentTarget.blur();
                      }
                    }}
                    placeholder="부부 임장 메모 입력 (예: 남향 10층 급매 확인, 어린이집 도보 3분 · 입력 후 Enter)"
                    className="flex-1 text-xs px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  {(memoDrafts[c.id] ?? meta.memo) !== meta.memo && (
                    <button
                      type="button"
                      onClick={() => handleSaveMemo(c.id)}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] font-bold cursor-pointer shrink-0"
                    >
                      저장
                    </button>
                  )}
                </div>

                {/* Expandable Visit Checklist & Couple Rating */}
                {checklistOpen && (
                  <div className="mt-3 pl-7">
                    <VisitReviewCard
                      complexId={c.id}
                      review={rev}
                      compact
                      onSave={onSaveVisitReview}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
