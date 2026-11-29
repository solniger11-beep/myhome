"use client";

import React from "react";
import { VisitChecklist, VisitReview } from "@/lib/types";
import { EMPTY_CHECKLIST, getVisitReviewSummary } from "@/lib/shareSync";
import { computeDetailedInspectionStats } from "@/lib/inspectionChecklist";
import { ClipboardCheck, Star, Calendar, ArrowUpRight } from "lucide-react";

const CHECKLIST_ITEMS: { key: keyof VisitChecklist; label: string; hint: string }[] = [
  { key: "flatTerrain", label: "평지/경사 양호", hint: "유모차·등하원 도보 무리 없음" },
  { key: "parkingOk", label: "주차 여건 양호", hint: "지하주차·퇴근 후 주차 여유" },
  { key: "sunlightQuiet", label: "일조·소음 양호", hint: "채광·도로소음·동간거리 만족" },
  { key: "daycareReady", label: "어린이집·초교", hint: "등하원 동선·대기 여건 확인" },
  { key: "transitWalkOk", label: "역·정류장 도보", hint: "실제 출근 동선·배차 확인" },
];

interface Props {
  complexId: string;
  review?: VisitReview;
  compact?: boolean;
  onSave: (review: VisitReview) => Promise<void>;
  onOpenFullChecklist?: (complexId: string) => void;
}

export default function VisitReviewCard({
  complexId,
  review,
  compact = false,
  onSave,
  onOpenFullChecklist,
}: Props) {
  const current: VisitReview = review || {
    complexId,
    checklist: { ...EMPTY_CHECKLIST },
    husbandRating: 0,
    wifeRating: 0,
    visitDate: "",
    updatedAt: "",
  };

  const { checkedCount, avgRating } = getVisitReviewSummary(current);
  const detailedStats = computeDetailedInspectionStats(current);

  const saveNext = async (patch: Partial<VisitReview>) => {
    await onSave({
      ...current,
      ...patch,
      complexId,
      updatedAt: new Date().toISOString(),
    });
  };

  const toggleItem = async (key: keyof VisitChecklist) => {
    await saveNext({
      checklist: {
        ...current.checklist,
        [key]: !current.checklist[key],
      },
    });
  };

  const renderStars = (
    label: string,
    value: number,
    colorClass: string,
    onChange: (n: number) => void
  ) => (
    <div className="flex items-center gap-1.5">
      <span className="text-[11px] font-bold text-slate-600 w-9 shrink-0">{label}</span>
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(value === n ? 0 : n)}
            className="p-0.5 cursor-pointer hover:scale-110 transition"
            title={`${label} ${n}점 (다시 누르면 해제)`}
          >
            <Star
              className={`w-4 h-4 ${
                n <= value ? `${colorClass} fill-current` : "text-slate-300"
              }`}
            />
          </button>
        ))}
      </div>
      <span className="text-[11px] font-bold text-slate-700 w-7">
        {value > 0 ? `${value}.0` : "-"}
      </span>
    </div>
  );

  return (
    <div
      className={`rounded-2xl border border-indigo-200/80 bg-indigo-50/40 ${
        compact ? "p-3 space-y-2.5" : "p-4 space-y-3"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-950">
          <ClipboardCheck className="w-4 h-4 text-indigo-600" />
          <span>현장 임장 체크리스트 & 부부 별점</span>
          <span className="px-2 py-0.5 rounded-full bg-white border border-indigo-200 text-indigo-700 text-[10px]">
            체크 {checkedCount}/5
          </span>
          {avgRating !== null && (
            <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-extrabold">
              부부 평균 ★ {avgRating}
            </span>
          )}
        </div>

        <label className="inline-flex items-center gap-1 text-[11px] text-slate-600">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span>임장일</span>
          <input
            type="date"
            value={current.visitDate || ""}
            onChange={(e) => saveNext({ visitDate: e.target.value })}
            className="border border-slate-200 rounded-lg px-1.5 py-0.5 text-[11px] bg-white text-slate-700"
          />
        </label>
      </div>

      {/* 5 Checklist Pills */}
      <div className="flex flex-wrap gap-1.5">
        {CHECKLIST_ITEMS.map((item) => {
          const checked = current.checklist[item.key];
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => toggleItem(item.key)}
              title={item.hint}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                checked
                  ? "bg-emerald-600 text-white border-emerald-700 shadow-xs"
                  : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/60"
              }`}
            >
              {checked ? "✓ " : "○ "}
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Couple Star Ratings & Full 24-Item Checklist Link */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-1.5 border-t border-indigo-100">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          {renderStars("남편", current.husbandRating, "text-blue-500", (n) =>
            saveNext({ husbandRating: n })
          )}
          {renderStars("아내", current.wifeRating, "text-rose-500", (n) =>
            saveNext({ wifeRating: n })
          )}
        </div>
        {onOpenFullChecklist && (
          <button
            type="button"
            onClick={() => onOpenFullChecklist(complexId)}
            className="px-2.5 py-1 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs"
          >
            <span>
              24항목 임장표{" "}
              {detailedStats.checkedItems > 0
                ? `(${detailedStats.checkedItems}/24 · ${detailedStats.score}점)`
                : "열기"}
            </span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}
