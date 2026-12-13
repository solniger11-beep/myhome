"use client";

import React, { useState } from "react";
import { EvaluatedComplex, ListingOverride, VisitReview, WorkplacePoint } from "@/lib/types";
import { buildPortalLinks } from "@/lib/apis/deeplinks";
import { parseListingPasteText, ParsedListingSummary } from "@/lib/parsers/listingPasteParser";
import VisitReviewCard from "./VisitReviewCard";
import InfoTooltip, {
  PRICE_FALLBACK_TOOLTIP,
  SCORE_CRITERIA_TOOLTIP,
} from "./InfoTooltip";
import {
  X,
  ExternalLink,
  Star,
  Clock,
  GraduationCap,
  ClipboardPaste,
  CheckCircle2,
  AlertCircle,
  Navigation,
  RotateCcw,
  Scale,
  Calculator,
  TrendingUp,
  MapPin,
  ClipboardCheck,
  Globe,
} from "lucide-react";

type DrawerTab = "price" | "commute" | "visit" | "verify";

function estimateAcquisitionTaxRatePct(priceEok: number, exclusiveAreaM2: number): number {
  if (priceEok <= 0) return 0;
  let baseRate: number;
  if (priceEok <= 6) {
    baseRate = 1.0;
  } else if (priceEok <= 9) {
    baseRate = (priceEok * 2) / 3 - 3;
  } else {
    baseRate = 3.0;
  }
  const localEduRate = baseRate * 0.1;
  const ruralSpecialRate = exclusiveAreaM2 > 85 ? 0.2 : 0;
  return Number((baseRate + localEduRate + ruralSpecialRate).toFixed(2));
}

function estimateBrokerageRatePct(priceEok: number): number {
  if (priceEok <= 0) return 0;
  if (priceEok < 2) return 0.5;
  if (priceEok < 9) return 0.4;
  if (priceEok < 12) return 0.5;
  if (priceEok < 15) return 0.6;
  return 0.7;
}

function formatManwon(man: number): string {
  const rounded = Math.round(man);
  if (Math.abs(rounded) >= 10000) {
    const eok = (rounded / 10000).toFixed(2);
    return `${rounded.toLocaleString()}만원 (${eok}억)`;
  }
  return `${rounded.toLocaleString()}만원`;
}

interface Props {
  complex: EvaluatedComplex | null;
  workplaces: { husband: WorkplacePoint; wife: WorkplacePoint };
  isCompared?: boolean;
  visitReview?: VisitReview;
  onClose: () => void;
  onSaveListing: (override: ListingOverride) => Promise<void>;
  onResetListing: (complexId: string) => Promise<void>;
  onToggleFavorite: (complexId: string) => Promise<void>;
  onToggleCompare?: (complexId: string) => Promise<void>;
  onSaveVisitReview?: (review: VisitReview) => Promise<void>;
  onOpenFullChecklist?: (complexId: string) => void;
  onFocusOnMap?: (complex: EvaluatedComplex) => void;
}

export default function DetailDrawer({
  complex,
  workplaces,
  isCompared = false,
  visitReview,
  onClose,
  onSaveListing,
  onResetListing,
  onToggleFavorite,
  onToggleCompare,
  onSaveVisitReview,
  onOpenFullChecklist,
  onFocusOnMap,
}: Props) {
  const [activeTab, setActiveTab] = useState<DrawerTab>("price");
  const [targetPriceInput, setTargetPriceInput] = useState<string>(
    complex ? String(complex.resolvedPrice.representativeEok) : ""
  );
  const [pasteText, setPasteText] = useState("");
  const [parsed, setParsed] = useState<ParsedListingSummary | null>(null);
  const [hasListing, setHasListing] = useState<boolean>(
    complex ? complex.resolvedPrice.priceType === "현재매물가" : true
  );
  const [priceInput, setPriceInput] = useState<string>(
    complex ? String(complex.resolvedPrice.representativeEok) : ""
  );
  const [minInput, setMinInput] = useState<string>(
    complex?.resolvedPrice.minEok ? String(complex.resolvedPrice.minEok) : ""
  );
  const [maxInput, setMaxInput] = useState<string>(
    complex?.resolvedPrice.maxEok ? String(complex.resolvedPrice.maxEok) : ""
  );
  const [sourceInput, setSourceInput] = useState<string>(
    complex?.resolvedPrice.sourceLabel || "네이버부동산"
  );
  const [noteInput, setNoteInput] = useState<string>(complex?.resolvedPrice.detailText || "");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  if (!complex) return null;

  const { portals, maps } = buildPortalLinks(complex, workplaces);

  // 지표 카드 계산: 평당가 & 최근실거래 대비 호가 차이(%)
  const repEok = complex.resolvedPrice.representativeEok;
  const exclusivePyeong = complex.exclusiveAreaM2 > 0 ? complex.exclusiveAreaM2 / 3.305785 : 0;
  const pricePerExclusivePyeongMan =
    exclusivePyeong > 0 ? Math.round((repEok * 10000) / exclusivePyeong) : 0;
  const supplyEstimatedPyeong = exclusivePyeong > 0 ? exclusivePyeong * 1.32 : 0;
  const pricePerSupplyPyeongMan =
    supplyEstimatedPyeong > 0 ? Math.round((repEok * 10000) / supplyEstimatedPyeong) : 0;

  const tradeDiffEok = Number((repEok - complex.lastTradeEok).toFixed(2));
  const tradeDiffPct =
    complex.lastTradeEok > 0
      ? Number((((repEok - complex.lastTradeEok) / complex.lastTradeEok) * 100).toFixed(1))
      : 0;

  // "이 가격이면?" 미니 시뮬레이터 계산
  const inferredBudgetEok = Number(
    (complex.resolvedPrice.representativeEok + complex.resolvedPrice.budgetMarginEok).toFixed(2)
  );
  const parsedTargetEok = Number(targetPriceInput);
  const isValidTarget = !Number.isNaN(parsedTargetEok) && parsedTargetEok > 0;
  const simMarginEok = isValidTarget
    ? Number((inferredBudgetEok - parsedTargetEok).toFixed(2))
    : 0;
  const acqTaxRatePct = isValidTarget
    ? estimateAcquisitionTaxRatePct(parsedTargetEok, complex.exclusiveAreaM2)
    : 0;
  const acqTaxMan = isValidTarget
    ? Math.round(parsedTargetEok * 10000 * (acqTaxRatePct / 100))
    : 0;
  const brokerageRatePct = isValidTarget ? estimateBrokerageRatePct(parsedTargetEok) : 0;
  const rawBrokerageMan = isValidTarget
    ? Math.round(parsedTargetEok * 10000 * (brokerageRatePct / 100))
    : 0;
  const brokerageMan =
    isValidTarget && parsedTargetEok < 2 ? Math.min(rawBrokerageMan, 80) : rawBrokerageMan;
  const totalExtraMan = acqTaxMan + brokerageMan;
  const totalRequiredEok = isValidTarget
    ? Number((parsedTargetEok + totalExtraMan / 10000).toFixed(2))
    : 0;

  const tabs: { id: DrawerTab; label: string; icon: React.ReactNode }[] = [
    { id: "price", label: "가격·매물", icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { id: "commute", label: "출퇴근·단지", icon: <MapPin className="w-3.5 h-3.5" /> },
    { id: "visit", label: "임장·메모", icon: <ClipboardCheck className="w-3.5 h-3.5" /> },
    { id: "verify", label: "외부검증", icon: <Globe className="w-3.5 h-3.5" /> },
  ];

  const handleParse = (text: string) => {
    setPasteText(text);
    if (!text.trim()) {
      setParsed(null);
      return;
    }
    const res = parseListingPasteText(text);
    setParsed(res);
    if (res.listingCount > 0 && res.medianEok !== null) {
      setHasListing(true);
      setPriceInput(String(res.medianEok));
      setMinInput(String(res.minEok ?? res.medianEok));
      setMaxInput(String(res.maxEok ?? res.medianEok));
      setSourceInput(res.detectedSource);
      setNoteInput(res.summaryNote);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setToast(null);
    try {
      const numericPrice = hasListing ? Number(priceInput) : null;
      if (hasListing && (!numericPrice || Number.isNaN(numericPrice))) {
        setToast("현재 매물가를 올바른 숫자(억 단위, 예: 12.8)로 입력해 주세요.");
        setSaving(false);
        return;
      }
      await onSaveListing({
        complexId: complex.id,
        hasActiveListing: hasListing,
        listingPriceEok: numericPrice,
        listingMinEok: hasListing ? Number(minInput || numericPrice) : null,
        listingMaxEok: hasListing ? Number(maxInput || numericPrice) : null,
        listingCount: parsed?.listingCount,
        listingSource: hasListing ? sourceInput || "직접입력" : "국토부 실거래가",
        listingNote: hasListing
          ? noteInput || `현재 매물 ${numericPrice}억 입력`
          : `매물없음 체크 → 마지막 실거래가 ${complex.lastTradeEok}억 (${complex.lastTradeDate}) 표시`,
        lastTradeEok: complex.lastTradeEok,
        lastTradeDate: complex.lastTradeDate,
        updatedAt: new Date().toISOString(),
      });
      setToast("저장 완료! 실시간 필터와 BEST 순위가 즉시 갱신되었습니다.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[900] flex justify-end bg-slate-900/40 dark:bg-slate-950/70 backdrop-blur-[1px]">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 h-full overflow-y-auto shadow-2xl p-6 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              {complex.rank && (
                <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300">
                  BEST #{complex.rank}
                </span>
              )}
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{complex.regionBucket}</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{complex.name}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {complex.completionYear || "-"}년 준공 · {complex.households || "-"}세대 ·{" "}
              {complex.areaDisplay} · {complex.station}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {onToggleCompare && (
              <button
                type="button"
                onClick={() => onToggleCompare(complex.id)}
                className={`px-2.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                  isCompared
                    ? "bg-indigo-600 border-indigo-700 text-white"
                    : "border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700"
                }`}
                title="최대 5개 단지 비교함에 추가/해제"
              >
                <Scale className="w-3.5 h-3.5" />
                {isCompared ? "비교중" : "비교"}
              </button>
            )}
            {onFocusOnMap && (
              <button
                type="button"
                onClick={() => onFocusOnMap(complex)}
                className="px-2.5 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                title="지도에서 이 단지 위치 바로 보기"
              >
                <Navigation className="w-3.5 h-3.5" />
                지도
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleFavorite(complex.id)}
              className={`p-2 rounded-xl border cursor-pointer ${
                complex.isFavorite
                  ? "bg-amber-50 border-amber-300 text-amber-500"
                  : "border-slate-200 text-slate-400 hover:text-amber-500"
              }`}
              title="관심단지 즐겨찾기"
            >
              <Star className={`w-5 h-5 ${complex.isFavorite ? "fill-amber-400" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 4개 탭 네비게이션 */}
        <div
          role="tablist"
          aria-label="단지 상세 정보 탭"
          className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition cursor-pointer ${
                  isActive
                    ? "bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm border border-indigo-100 dark:border-indigo-800"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: 가격·매물 (CSS hidden 방식) */}
        <div role="tabpanel" className={activeTab === "price" ? "space-y-4" : "hidden"}>
          {/* Price Summary Box */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between text-xs mb-1 gap-1">
                <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                  <span>적용 가격 기준</span>
                  <InfoTooltip
                    text={PRICE_FALLBACK_TOOLTIP}
                    label="실거래가 폴백 기준 설명"
                    align="left"
                  />
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full font-semibold ${
                    complex.resolvedPrice.priceType === "현재매물가"
                      ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300"
                      : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                  }`}
                >
                  {complex.resolvedPrice.priceType}
                </span>
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                {complex.resolvedPrice.representativeEok}억
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                예산 여유{" "}
                <strong
                  className={
                    complex.resolvedPrice.budgetMarginEok > 0
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }
                >
                  {complex.resolvedPrice.budgetMarginEok >= 0 ? "+" : ""}
                  {complex.resolvedPrice.budgetMarginEok}억
                </strong>{" "}
                · 최근실거래 {complex.lastTradeEok}억 ({complex.lastTradeDate})
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
              <div className="text-xs text-blue-700 dark:text-blue-300 font-semibold mb-1 inline-flex items-center gap-1">
                <span>종합 점수 (100점)</span>
                <InfoTooltip
                  text={SCORE_CRITERIA_TOOLTIP}
                  label="점수 산출 기준 설명"
                  align="right"
                />
              </div>
              <div className="text-2xl font-extrabold text-blue-900 dark:text-blue-200">{complex.scores.total}점</div>
              <div className="text-[11px] text-blue-800 dark:text-blue-300 mt-1 leading-relaxed">
                등하원 {complex.scores.commuteDaycare} · 3교대 {complex.scores.wifeShift} · 육아{" "}
                {complex.scores.childcareSchool} · 예산 {complex.scores.budgetArea} · 상승{" "}
                {complex.scores.upsidePotential}
              </div>
            </div>
          </div>

          {/* 평당가 & 최근실거래 대비 호가 차이(%) 지표 카드 */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-indigo-50/50 border border-indigo-200/80">
              <div className="flex items-center justify-between text-xs text-indigo-700 font-semibold mb-1">
                <span>전용 평당가</span>
                <span className="text-[10px] font-medium text-indigo-500">
                  전용 {exclusivePyeong.toFixed(1)}평 ({complex.exclusiveAreaM2}㎡)
                </span>
              </div>
              <div className="text-xl font-extrabold text-indigo-950">
                {pricePerExclusivePyeongMan > 0
                  ? `${pricePerExclusivePyeongMan.toLocaleString()}만원`
                  : "-"}
                <span className="text-xs font-semibold text-indigo-600 ml-0.5">/평</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                공급환산(×1.32) 약{" "}
                <strong className="text-slate-700">
                  {pricePerSupplyPyeongMan > 0
                    ? `${pricePerSupplyPyeongMan.toLocaleString()}만원`
                    : "-"}
                </strong>
                /평
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between text-xs text-slate-600 font-semibold mb-1">
                <span>최근실거래 대비 호가</span>
                <span className="text-[10px] font-medium text-slate-400">
                  기준 {complex.lastTradeEok}억
                </span>
              </div>
              <div
                className={`text-xl font-extrabold ${
                  tradeDiffPct <= 0
                    ? "text-emerald-700"
                    : tradeDiffPct <= 5
                      ? "text-amber-700"
                      : "text-rose-600"
                }`}
              >
                {tradeDiffPct > 0 ? "+" : ""}
                {tradeDiffPct}%
                <span className="text-xs font-bold ml-1.5">
                  ({tradeDiffEok > 0 ? "+" : ""}
                  {tradeDiffEok}억)
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {complex.resolvedPrice.priceType === "현재매물가"
                  ? tradeDiffPct <= 0
                    ? "최근 실거래가 이하 급매·적정 호가"
                    : tradeDiffPct <= 5
                      ? "실거래 대비 소폭 프리미엄 구간"
                      : "실거래 대비 호가 괴리 주의 · 네고 필요"
                  : "매물 없음 → 마지막 실거래가 동일 적용"}
              </div>
            </div>
          </div>

          {/* "이 가격이면?" 미니 시뮬레이터 */}
          <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-bold text-sm text-emerald-950">
                <Calculator className="w-4 h-4 text-emerald-700" />
                <span>&quot;이 가격이면?&quot; 목표 매수가 시뮬레이터</span>
              </div>
              <span className="text-[11px] font-medium text-emerald-700">
                예산 상한 {inferredBudgetEok}억 기준
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 flex-1 min-w-[150px]">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={targetPriceInput}
                  onChange={(e) => setTargetPriceInput(e.target.value)}
                  placeholder="목표 매수가 (억)"
                  className="w-full px-3 py-1.5 text-sm font-bold rounded-xl border border-emerald-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <span className="text-xs font-bold text-slate-600 shrink-0">억원</span>
              </div>
              <div className="flex items-center gap-1 text-[11px]">
                {[-0.5, -0.3, -0.1].map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() =>
                      setTargetPriceInput(
                        String(Math.max(0.5, Number((repEok + delta).toFixed(2))))
                      )
                    }
                    className="px-2 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-800 font-semibold hover:bg-emerald-100 cursor-pointer"
                  >
                    {delta}억
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setTargetPriceInput(String(complex.lastTradeEok))}
                  className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  실거래가
                </button>
              </div>
            </div>

            {isValidTarget ? (
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-white border border-emerald-100">
                  <div className="text-[11px] text-slate-500">예산 대비 여유금</div>
                  <div
                    className={`text-sm font-extrabold mt-0.5 ${
                      simMarginEok >= 0 ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {simMarginEok >= 0 ? "+" : ""}
                    {simMarginEok}억
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {simMarginEok >= 0 ? "예산 범위 내" : "예산 초과"}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-emerald-100">
                  <div className="text-[11px] text-slate-500">
                    취득세 추정 ({acqTaxRatePct}%)
                  </div>
                  <div className="text-sm font-extrabold text-slate-900 mt-0.5">
                    {formatManwon(acqTaxMan)}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    1주택{complex.exclusiveAreaM2 > 85 ? "·85㎡초과" : "·85㎡이하"}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-emerald-100">
                  <div className="text-[11px] text-slate-500">
                    중개보수 상한 ({brokerageRatePct}%)
                  </div>
                  <div className="text-sm font-extrabold text-slate-900 mt-0.5">
                    {formatManwon(brokerageMan)}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">부가세 별도</div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 bg-white rounded-xl p-2.5 border border-emerald-100">
                목표 매수가를 억 단위 숫자(예: 12.5)로 입력하면 여유금과 부대비용이 계산됩니다.
              </div>
            )}

            {isValidTarget && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-900 bg-white/80 px-3 py-2 rounded-xl border border-emerald-100">
                <span>
                  예상 부대비용 합계{" "}
                  <strong>{formatManwon(totalExtraMan)}</strong> (취득세+중개보수)
                </span>
                <span>
                  총 소요자금 추정 <strong>{totalRequiredEok}억</strong>
                </span>
              </div>
            )}
          </div>

          {/* 스마트 매물 Ctrl+V 자동 파서 & 수동 입력 */}
          <div className="p-4 rounded-2xl border-2 border-indigo-100 bg-indigo-50/30 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-sm text-indigo-950">
                <ClipboardPaste className="w-4 h-4 text-indigo-600" />
                <span>현재 매물가 빠른 반영 (Ctrl+V 자동 파서)</span>
              </div>
              <button
                type="button"
                onClick={() => onResetListing(complex.id)}
                className="text-[11px] text-slate-500 hover:text-rose-600 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> 시드값 복원
              </button>
            </div>

            <textarea
              rows={3}
              value={pasteText}
              onChange={(e) => handleParse(e.target.value)}
              placeholder="네이버부동산·KB부동산·아실·한방 매물 목록을 드래그 복사(Ctrl+C) 후 여기에 붙여넣기(Ctrl+V) 하세요. (예: 매매 12억 8,000 84㎡ 12/25층)"
              className="w-full p-2.5 text-xs rounded-xl border border-indigo-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            {parsed && (
              <div
                className={`text-xs px-3 py-2 rounded-xl flex items-center gap-2 ${
                  parsed.listingCount > 0
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-amber-50 text-amber-800 border border-amber-200"
                }`}
              >
                {parsed.listingCount > 0 ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{parsed.summaryNote}</span>
              </div>
            )}

            <div className="flex items-center gap-4 text-xs pt-1">
              <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-800">
                <input
                  type="radio"
                  checked={hasListing}
                  onChange={() => setHasListing(true)}
                  className="accent-indigo-600"
                />
                현재 매물 있음 (호가 적용)
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                <input
                  type="radio"
                  checked={!hasListing}
                  onChange={() => setHasListing(false)}
                  className="accent-slate-600"
                />
                매물 없음 (마지막 실거래가 {complex.lastTradeEok}억 표시)
              </label>
            </div>

            {hasListing && (
              <div className="grid grid-cols-3 gap-2 text-xs">
                <label className="flex flex-col gap-1">
                  <span className="text-slate-600">대표 호가(억)</span>
                  <input
                    type="number"
                    step="0.05"
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-bold"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-slate-600">최저가(억)</span>
                  <input
                    type="number"
                    step="0.05"
                    value={minInput}
                    onChange={(e) => setMinInput(e.target.value)}
                    className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-slate-600">최고가(억)</span>
                  <input
                    type="number"
                    step="0.05"
                    value={maxInput}
                    onChange={(e) => setMaxInput(e.target.value)}
                    className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                  />
                </label>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 text-xs">
              <input
                type="text"
                value={sourceInput}
                onChange={(e) => setSourceInput(e.target.value)}
                placeholder="출처(예: 네이버부동산)"
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
              />
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="메모(층수·수리상태 등)"
                className="col-span-2 px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="w-full py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-sm cursor-pointer disabled:opacity-50"
            >
              {saving ? "저장 중..." : "현재 매물/실거래 상태 저장 및 실시간 순위 재계산"}
            </button>

            {toast && <p className="text-xs font-medium text-emerald-700">{toast}</p>}
          </div>
        </div>

        {/* TAB 2: 출퇴근·단지 (CSS hidden 방식) */}
        <div role="tabpanel" className={activeTab === "commute" ? "space-y-4" : "hidden"}>
          {/* 등하원 & 출퇴근 경로 */}
          <div className="p-4 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-sm text-slate-800">
                <Clock className="w-4 h-4 text-blue-700" />
                <span>등하원 타임라인 · 출퇴근 경로</span>
              </div>
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                  complex.timeline.riskGrade === "최상"
                    ? "bg-emerald-100 text-emerald-800"
                    : complex.timeline.riskGrade === "우수"
                      ? "bg-blue-100 text-blue-800"
                      : "bg-amber-100 text-amber-800"
                }`}
              >
                등하원 {complex.timeline.riskGrade}
              </span>
            </div>

            <div className="text-xs bg-slate-50 p-3 rounded-xl text-slate-700 space-y-1">
              <div>
                <strong>시뮬레이션:</strong> {complex.timeline.summary}
              </div>
              <div>
                <strong>남편 ({complex.husbandCommuteMin}분):</strong> {complex.husbandRoute}
              </div>
              <div>
                <strong>
                  아내 ({complex.wifeCommuteMin}분 / 지하철단독 {complex.wifeCommuteSubwayMin}분):
                </strong>{" "}
                {complex.wifeRoute}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={maps.naverHusband}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs px-3 py-1.5 rounded-lg bg-blue-50 text-blue-800 font-semibold border border-blue-200 hover:bg-blue-100 inline-flex items-center gap-1"
              >
                <Navigation className="w-3.5 h-3.5" /> 네이버지도 남편 경로
              </a>
              <a
                href={maps.naverWife}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs px-3 py-1.5 rounded-lg bg-rose-50 text-rose-800 font-semibold border border-rose-200 hover:bg-rose-100 inline-flex items-center gap-1"
              >
                <Navigation className="w-3.5 h-3.5" /> 네이버지도 아내 경로
              </a>
              <a
                href={maps.kakaoMap}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 font-semibold border border-amber-200 hover:bg-amber-100 inline-flex items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" /> 카카오맵 위치
              </a>
            </div>
          </div>

          {/* 육아 · 장단점 */}
          <div className="p-4 rounded-2xl border border-slate-200 space-y-2.5 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-sm text-slate-800">
              <GraduationCap className="w-4 h-4 text-emerald-700" />
              <span>육아·학군 및 종합 평가</span>
            </div>
            <p className="text-slate-700">
              <strong>어린이집·초교:</strong> {complex.childcareSchool}
            </p>
            <p className="text-emerald-800 bg-emerald-50 p-2.5 rounded-xl">
              <strong>매리트:</strong> {complex.pros}
            </p>
            <p className="text-amber-900 bg-amber-50 p-2.5 rounded-xl">
              <strong>유의사항:</strong> {complex.cons}
            </p>
            <p className="text-[11px] text-slate-400">
              검증 기준일: {complex.resolvedPrice.verifiedDate} · 원본 엑셀 출처{" "}
              {complex.sourceFiles.length}건
            </p>
          </div>
        </div>

        {/* TAB 3: 임장·메모 (CSS hidden 방식) */}
        <div role="tabpanel" className={activeTab === "visit" ? "space-y-4" : "hidden"}>
          {onSaveVisitReview ? (
            <VisitReviewCard
              complexId={complex.id}
              review={visitReview}
              onSave={onSaveVisitReview}
              onOpenFullChecklist={onOpenFullChecklist}
            />
          ) : (
            <div className="p-4 rounded-2xl border border-slate-200 text-xs text-slate-500">
              임장 체크리스트 저장 핸들러가 연결되어 있지 않습니다.
            </div>
          )}
        </div>

        {/* TAB 4: 외부검증 (CSS hidden 방식) */}
        <div role="tabpanel" className={activeTab === "verify" ? "space-y-4" : "hidden"}>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">
                {portals.length}대 무료 부동산 사이트 원클릭 실매물 교차검증
              </h3>
              <span className="text-[11px] text-slate-400">새 창에서 바로 확인</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {portals.map((p) => (
                <a
                  key={p.id}
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex flex-col p-2.5 rounded-xl border transition ${
                    p.id === "realtxid"
                      ? "border-emerald-300 bg-emerald-50/50 hover:border-emerald-500 hover:bg-emerald-50"
                      : "border-slate-200 hover:border-blue-400 hover:bg-blue-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-slate-800">{p.name}</span>
                    <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                  </div>
                  <span
                    className={`text-[10px] font-medium mt-0.5 ${
                      p.id === "realtxid" ? "text-emerald-700" : "text-blue-700"
                    }`}
                  >
                    {p.badge}
                  </span>
                  <span className="text-[10px] text-slate-500 mt-1 line-clamp-1">
                    {p.description}
                  </span>
                </a>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">지도·경로 외부 바로가기</span>
              <span className="text-[11px] text-slate-400 font-mono">
                {complex.lat.toFixed(5)}, {complex.lng.toFixed(5)}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={maps.naverHusband}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs px-3 py-1.5 rounded-lg bg-blue-50 text-blue-800 font-semibold border border-blue-200 hover:bg-blue-100 inline-flex items-center gap-1"
              >
                <Navigation className="w-3.5 h-3.5" /> 네이버지도 남편 경로
              </a>
              <a
                href={maps.naverWife}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs px-3 py-1.5 rounded-lg bg-rose-50 text-rose-800 font-semibold border border-rose-200 hover:bg-rose-100 inline-flex items-center gap-1"
              >
                <Navigation className="w-3.5 h-3.5" /> 네이버지도 아내 경로
              </a>
              <a
                href={maps.kakaoMap}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 font-semibold border border-amber-200 hover:bg-amber-100 inline-flex items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" /> 카카오맵 위치
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
