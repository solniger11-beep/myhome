"use client";

import React, { useState } from "react";
import { HelpCircle } from "lucide-react";

interface InfoTooltipProps {
  text: string;
  label?: string;
  align?: "left" | "center" | "right";
  className?: string;
}

export const SCORE_CRITERIA_TOOLTIP =
  "출근·등하원, 아내 3교대, 육아·세대수, 예산·평형, 상승여력 5개 항목을 좌측 가중치로 합산한 100점 만점 점수예요.";

export const REGION_SCORE_CRITERIA_TOOLTIP =
  "권역 내 통과 상위 5개 단지의 평균 점수에 통과 단지 수 보너스를 더해 산출한 종합 점수예요.";

export const PRICE_FALLBACK_TOOLTIP =
  "현재 매물가가 있으면 매물가를 쓰고, 매물이 없을 때만 최근 국토부 실거래가로 자동 대체(폴백)해 계산해요.";

export default function InfoTooltip({
  text,
  label = "설명 보기",
  align = "center",
  className = "",
}: InfoTooltipProps) {
  const [open, setOpen] = useState(false);

  const alignClass =
    align === "left"
      ? "left-0"
      : align === "right"
        ? "right-0"
        : "left-1/2 -translate-x-1/2";

  return (
    <span
      className={`relative inline-flex items-center align-middle ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onClick={(e) => {
        e.stopPropagation();
        setOpen((prev) => !prev);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          setOpen((prev) => !prev);
        } else if (e.key === "Escape") {
          setOpen(false);
        }
      }}
    >
      <span
        role="button"
        tabIndex={0}
        aria-label={label}
        aria-expanded={open}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="inline-flex items-center justify-center rounded-full text-slate-400 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 cursor-help transition-colors"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </span>
      {open && (
        <span
          role="tooltip"
          onClick={(e) => e.stopPropagation()}
          className={`pointer-events-none absolute bottom-full mb-2 z-[960] ${alignClass} w-64 sm:w-72 px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[11px] font-medium leading-snug shadow-lg border border-slate-700 dark:border-slate-300 text-left whitespace-normal`}
        >
          {text}
        </span>
      )}
    </span>
  );
}
