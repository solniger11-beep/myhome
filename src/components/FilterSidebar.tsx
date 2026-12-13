"use client";

import React from "react";
import { FilterCriteria, DEFAULT_CRITERIA } from "@/lib/types";
import {
  RotateCcw,
  SlidersHorizontal,
  Clock,
  Home,
  Search,
  PanelLeftClose,
} from "lucide-react";
import InfoTooltip, { SCORE_CRITERIA_TOOLTIP } from "./InfoTooltip";

export interface RegionOptionSummary {
  name: string;
  passedCount: number;
  totalCount: number;
}

export function countActiveFilters(criteria: FilterCriteria): number {
  let count = 0;
  if (criteria.searchQuery.trim() !== "") count += 1;
  if (criteria.regionFilter !== DEFAULT_CRITERIA.regionFilter) count += 1;
  if (
    criteria.budgetMaxEok !== DEFAULT_CRITERIA.budgetMaxEok ||
    criteria.budgetStrictUnder !== DEFAULT_CRITERIA.budgetStrictUnder
  ) {
    count += 1;
  }
  if (criteria.minAreaM2 !== DEFAULT_CRITERIA.minAreaM2) count += 1;
  if (criteria.minHouseholds !== DEFAULT_CRITERIA.minHouseholds) count += 1;
  if (criteria.maxHusbandCommuteMin !== DEFAULT_CRITERIA.maxHusbandCommuteMin) count += 1;
  if (criteria.maxWifeCommuteMin !== DEFAULT_CRITERIA.maxWifeCommuteMin) count += 1;
  if (
    criteria.daycareDropoffTime !== DEFAULT_CRITERIA.daycareDropoffTime ||
    criteria.husbandWorkStart !== DEFAULT_CRITERIA.husbandWorkStart ||
    criteria.husbandWorkEnd !== DEFAULT_CRITERIA.husbandWorkEnd ||
    criteria.daycarePickupTime !== DEFAULT_CRITERIA.daycarePickupTime
  ) {
    count += 1;
  }
  if (criteria.onlyImmediateMoveIn !== DEFAULT_CRITERIA.onlyImmediateMoveIn) count += 1;
  if (criteria.onlyActiveListing !== DEFAULT_CRITERIA.onlyActiveListing) count += 1;
  if (criteria.onlyFavorites !== DEFAULT_CRITERIA.onlyFavorites) count += 1;
  const weightsChanged = (
    Object.keys(DEFAULT_CRITERIA.weights) as Array<keyof FilterCriteria["weights"]>
  ).some((k) => criteria.weights[k] !== DEFAULT_CRITERIA.weights[k]);
  if (weightsChanged) count += 1;
  return count;
}

interface Props {
  criteria: FilterCriteria;
  regions: RegionOptionSummary[];
  onChange: (next: FilterCriteria) => void;
  activeFilterCount?: number;
  onToggleCollapse?: () => void;
}

export default function FilterSidebar({
  criteria,
  regions,
  onChange,
  activeFilterCount,
  onToggleCollapse,
}: Props) {
  const filterCount = activeFilterCount ?? countActiveFilters(criteria);

  const update = <K extends keyof FilterCriteria>(key: K, value: FilterCriteria[K]) => {
    onChange({ ...criteria, [key]: value });
  };

  const updateWeight = (key: keyof FilterCriteria["weights"], value: number) => {
    onChange({
      ...criteria,
      weights: { ...criteria.weights, [key]: value },
    });
  };

  return (
    <aside className="w-full lg:w-80 shrink-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-5 h-fit transition-colors">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100 min-w-0">
          <SlidersHorizontal className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
          <span className="truncate">실시간 조건 필터</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold shrink-0 border ${
              filterCount > 0
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
            }`}
          >
            조건 {filterCount}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onChange(DEFAULT_CRITERIA)}
            className="text-xs flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer px-1.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            title="필터 조건을 기본값으로 초기화"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            초기화
          </button>
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="text-xs flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-2 py-1 rounded-lg font-semibold cursor-pointer transition"
              title="필터 접기 (지도 넓게 보기)"
            >
              <PanelLeftClose className="w-3.5 h-3.5" />
              접기
            </button>
          )}
        </div>
      </div>

      {/* 검색 & 권역 */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={criteria.searchQuery}
            onChange={(e) => update("searchQuery", e.target.value)}
            placeholder="단지명·역명·초등학교 검색..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={criteria.regionFilter}
          onChange={(e) => update("regionFilter", e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">전체 권역 보기 ({regions.length}개 권역)</option>
          {regions.map((r) => (
            <option key={r.name} value={r.name}>
              {r.name} (통과 {r.passedCount}/{r.totalCount})
            </option>
          ))}
        </select>
      </div>

      {/* 예산 & 면적 */}
      <div className="space-y-3.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
          <Home className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>예산 · 3~4인 전용면적</span>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-slate-600 dark:text-slate-300">예산 상한</span>
            <span className="font-bold text-blue-800 dark:text-blue-400">
              {criteria.budgetMaxEok.toFixed(1)}억 {criteria.budgetStrictUnder ? "미만" : "이하"}
            </span>
          </div>
          <input
            type="range"
            min={8}
            max={20}
            step={0.5}
            value={criteria.budgetMaxEok}
            onChange={(e) => update("budgetMaxEok", Number(e.target.value))}
            className="w-full accent-blue-700"
          />
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>8억</span>
            <span>14억</span>
            <span>20억</span>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-slate-600 dark:text-slate-300">최소 전용면적 (3~4인)</span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400">
              {criteria.minAreaM2}㎡ 이상
            </span>
          </div>
          <input
            type="range"
            min={40}
            max={100}
            step={1}
            value={criteria.minAreaM2}
            onChange={(e) => update("minAreaM2", Number(e.target.value))}
            className="w-full accent-emerald-600"
          />
          <div className="flex gap-1.5 mt-1.5">
            {[
              { label: "59㎡급+", val: 58 },
              { label: "74㎡+", val: 72 },
              { label: "84㎡ 국평+", val: 82 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => update("minAreaM2", preset.val)}
                className={`text-[11px] px-2 py-1 rounded-lg border cursor-pointer ${
                  criteria.minAreaM2 === preset.val
                    ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-300 font-semibold"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-slate-600 dark:text-slate-300">최소 세대수</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{criteria.minHouseholds}세대+</span>
          </div>
          <input
            type="range"
            min={0}
            max={1000}
            step={50}
            value={criteria.minHouseholds}
            onChange={(e) => update("minHouseholds", Number(e.target.value))}
            className="w-full accent-slate-700"
          />
        </div>
      </div>

      {/* 출퇴근 & 등하원 */}
      <div className="space-y-3.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
          <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          <span>출퇴근 · 어린이집 등하원</span>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-slate-600 dark:text-slate-300">남편 최대 편도 (광교SK뷰)</span>
            <span className="font-bold text-indigo-700 dark:text-indigo-400">{criteria.maxHusbandCommuteMin}분 이하</span>
          </div>
          <input
            type="range"
            min={25}
            max={75}
            step={5}
            value={criteria.maxHusbandCommuteMin}
            onChange={(e) => update("maxHusbandCommuteMin", Number(e.target.value))}
            className="w-full accent-indigo-600"
          />
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-slate-600 dark:text-slate-300">아내 최대 편도 (순천향대)</span>
            <span className="font-bold text-rose-700 dark:text-rose-400">{criteria.maxWifeCommuteMin}분 이하</span>
          </div>
          <input
            type="range"
            min={40}
            max={90}
            step={5}
            value={criteria.maxWifeCommuteMin}
            onChange={(e) => update("maxWifeCommuteMin", Number(e.target.value))}
            className="w-full accent-rose-600"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-slate-800/70 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700">
          <label className="flex flex-col gap-1">
            <span className="text-slate-500 dark:text-slate-400">어린이집 등원</span>
            <input
              type="time"
              value={criteria.daycareDropoffTime}
              onChange={(e) => update("daycareDropoffTime", e.target.value)}
              className="border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-slate-500 dark:text-slate-400">남편 출근 마감</span>
            <input
              type="time"
              value={criteria.husbandWorkStart}
              onChange={(e) => update("husbandWorkStart", e.target.value)}
              className="border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-slate-500 dark:text-slate-400">남편 퇴근</span>
            <input
              type="time"
              value={criteria.husbandWorkEnd}
              onChange={(e) => update("husbandWorkEnd", e.target.value)}
              className="border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-slate-500 dark:text-slate-400">어린이집 하원</span>
            <input
              type="time"
              value={criteria.daycarePickupTime}
              onChange={(e) => update("daycarePickupTime", e.target.value)}
              className="border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
            />
          </label>
        </div>
      </div>

      {/* 빠른 토글 */}
      <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-sm">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-slate-700 dark:text-slate-300">즉시 실거주 가능만 (이주제외)</span>
          <input
            type="checkbox"
            checked={criteria.onlyImmediateMoveIn}
            onChange={(e) => update("onlyImmediateMoveIn", e.target.checked)}
            className="w-4 h-4 accent-blue-700"
          />
        </label>
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-slate-700 dark:text-slate-300">현재 매물 확인 단지만</span>
          <input
            type="checkbox"
            checked={criteria.onlyActiveListing}
            onChange={(e) => update("onlyActiveListing", e.target.checked)}
            className="w-4 h-4 accent-blue-700"
          />
        </label>
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-slate-700 dark:text-slate-300">관심단지(★)만 보기</span>
          <input
            type="checkbox"
            checked={criteria.onlyFavorites}
            onChange={(e) => update("onlyFavorites", e.target.checked)}
            className="w-4 h-4 accent-amber-500"
          />
        </label>
      </div>

      {/* 5대 가중치 */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1">
          <span>BEST 순위 가중치 조절</span>
          <InfoTooltip
            text={SCORE_CRITERIA_TOOLTIP}
            label="점수 산출 기준 설명"
            align="left"
          />
        </div>
        {[
          { key: "commuteDaycare", label: "남편 등하원·중간지점" },
          { key: "wifeShift", label: "아내 3교대 접근성" },
          { key: "childcareSchool", label: "육아·초교·세대규모" },
          { key: "budgetArea", label: "예산여유·84㎡ 평형" },
          { key: "upsidePotential", label: "개발·상승여력" },
        ].map((item) => {
          const k = item.key as keyof FilterCriteria["weights"];
          return (
            <div key={k} className="text-xs">
              <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-0.5">
                <span>{item.label}</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{criteria.weights[k]}</span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                step={5}
                value={criteria.weights[k]}
                onChange={(e) => updateWeight(k, Number(e.target.value))}
                className="w-full h-1.5 accent-slate-700"
              />
            </div>
          );
        })}
      </div>
    </aside>
  );
}
