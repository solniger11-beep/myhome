"use client";

import React from "react";
import { FilterCriteria, DEFAULT_CRITERIA } from "@/lib/types";
import { RotateCcw, SlidersHorizontal, Clock, Home, Search } from "lucide-react";

export interface RegionOptionSummary {
  name: string;
  passedCount: number;
  totalCount: number;
}

interface Props {
  criteria: FilterCriteria;
  regions: RegionOptionSummary[];
  onChange: (next: FilterCriteria) => void;
}

export default function FilterSidebar({ criteria, regions, onChange }: Props) {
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
    <aside className="w-full lg:w-80 shrink-0 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-5 h-fit">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2 font-bold text-slate-800">
          <SlidersHorizontal className="w-4 h-4 text-blue-700" />
          <span>실시간 조건 필터</span>
        </div>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_CRITERIA)}
          className="text-xs flex items-center gap-1 text-slate-500 hover:text-blue-700 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          초기화
        </button>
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
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={criteria.regionFilter}
          onChange={(e) => update("regionFilter", e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
      <div className="space-y-3.5 pt-2 border-t border-slate-100">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 uppercase tracking-wide">
          <Home className="w-3.5 h-3.5 text-emerald-600" />
          <span>예산 · 3~4인 전용면적</span>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-slate-600">예산 상한</span>
            <span className="font-bold text-blue-800">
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
            <span className="text-slate-600">최소 전용면적 (3~4인)</span>
            <span className="font-bold text-emerald-700">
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
                    ? "bg-emerald-50 border-emerald-500 text-emerald-800 font-semibold"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-slate-600">최소 세대수</span>
            <span className="font-semibold text-slate-800">{criteria.minHouseholds}세대+</span>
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
      <div className="space-y-3.5 pt-2 border-t border-slate-100">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 uppercase tracking-wide">
          <Clock className="w-3.5 h-3.5 text-indigo-600" />
          <span>출퇴근 · 어린이집 등하원</span>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-slate-600">남편 최대 편도 (광교SK뷰)</span>
            <span className="font-bold text-indigo-700">{criteria.maxHusbandCommuteMin}분 이하</span>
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
            <span className="text-slate-600">아내 최대 편도 (순천향대)</span>
            <span className="font-bold text-rose-700">{criteria.maxWifeCommuteMin}분 이하</span>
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

        <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100">
          <label className="flex flex-col gap-1">
            <span className="text-slate-500">어린이집 등원</span>
            <input
              type="time"
              value={criteria.daycareDropoffTime}
              onChange={(e) => update("daycareDropoffTime", e.target.value)}
              className="border border-slate-200 rounded-lg px-2 py-1 bg-white text-slate-800"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-slate-500">남편 출근 마감</span>
            <input
              type="time"
              value={criteria.husbandWorkStart}
              onChange={(e) => update("husbandWorkStart", e.target.value)}
              className="border border-slate-200 rounded-lg px-2 py-1 bg-white text-slate-800"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-slate-500">남편 퇴근</span>
            <input
              type="time"
              value={criteria.husbandWorkEnd}
              onChange={(e) => update("husbandWorkEnd", e.target.value)}
              className="border border-slate-200 rounded-lg px-2 py-1 bg-white text-slate-800"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-slate-500">어린이집 하원</span>
            <input
              type="time"
              value={criteria.daycarePickupTime}
              onChange={(e) => update("daycarePickupTime", e.target.value)}
              className="border border-slate-200 rounded-lg px-2 py-1 bg-white text-slate-800"
            />
          </label>
        </div>
      </div>

      {/* 빠른 토글 */}
      <div className="space-y-2 pt-2 border-t border-slate-100 text-sm">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-slate-700">즉시 실거주 가능만 (이주제외)</span>
          <input
            type="checkbox"
            checked={criteria.onlyImmediateMoveIn}
            onChange={(e) => update("onlyImmediateMoveIn", e.target.checked)}
            className="w-4 h-4 accent-blue-700"
          />
        </label>
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-slate-700">현재 매물 확인 단지만</span>
          <input
            type="checkbox"
            checked={criteria.onlyActiveListing}
            onChange={(e) => update("onlyActiveListing", e.target.checked)}
            className="w-4 h-4 accent-blue-700"
          />
        </label>
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-slate-700">관심단지(★)만 보기</span>
          <input
            type="checkbox"
            checked={criteria.onlyFavorites}
            onChange={(e) => update("onlyFavorites", e.target.checked)}
            className="w-4 h-4 accent-amber-500"
          />
        </label>
      </div>

      {/* 5대 가중치 */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100">
        <div className="text-xs font-semibold text-slate-600">BEST 순위 가중치 조절</div>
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
              <div className="flex justify-between text-slate-600 mb-0.5">
                <span>{item.label}</span>
                <span className="font-semibold text-slate-800">{criteria.weights[k]}</span>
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
