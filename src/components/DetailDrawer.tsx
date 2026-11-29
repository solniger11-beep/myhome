"use client";

import React, { useState } from "react";
import { EvaluatedComplex, ListingOverride, VisitReview, WorkplacePoint } from "@/lib/types";
import { buildPortalLinks } from "@/lib/apis/deeplinks";
import { parseListingPasteText, ParsedListingSummary } from "@/lib/parsers/listingPasteParser";
import VisitReviewCard from "./VisitReviewCard";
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
} from "lucide-react";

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
    <div className="fixed inset-0 z-[900] flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div className="w-full max-w-xl bg-white h-full overflow-y-auto shadow-2xl p-6 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              {complex.rank && (
                <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-amber-100 text-amber-800">
                  BEST #{complex.rank}
                </span>
              )}
              <span className="text-xs font-medium text-slate-500">{complex.regionBucket}</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900">{complex.name}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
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

        {/* Price Summary Box */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-slate-500">적용 가격 기준</span>
              <span
                className={`px-2 py-0.5 rounded-full font-semibold ${
                  complex.resolvedPrice.priceType === "현재매물가"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {complex.resolvedPrice.priceType}
              </span>
            </div>
            <div className="text-2xl font-extrabold text-slate-900">
              {complex.resolvedPrice.representativeEok}억
            </div>
            <div className="text-xs text-slate-500 mt-1">
              예산 여유{" "}
              <strong
                className={
                  complex.resolvedPrice.budgetMarginEok > 0 ? "text-emerald-700" : "text-rose-600"
                }
              >
                {complex.resolvedPrice.budgetMarginEok >= 0 ? "+" : ""}
                {complex.resolvedPrice.budgetMarginEok}억
              </strong>{" "}
              · 최근실거래 {complex.lastTradeEok}억 ({complex.lastTradeDate})
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200">
            <div className="text-xs text-blue-700 font-semibold mb-1">종합 점수 (100점)</div>
            <div className="text-2xl font-extrabold text-blue-900">{complex.scores.total}점</div>
            <div className="text-[11px] text-blue-800 mt-1 leading-relaxed">
              등하원 {complex.scores.commuteDaycare} · 3교대 {complex.scores.wifeShift} · 육아{" "}
              {complex.scores.childcareSchool} · 예산 {complex.scores.budgetArea} · 상승{" "}
              {complex.scores.upsidePotential}
            </div>
          </div>
        </div>

        {/* 6개 무료 부동산 사이트 원클릭 교차검증 */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">
              6대 무료 부동산 사이트 원클릭 실매물 교차검증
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
                className="flex flex-col p-2.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">{p.name}</span>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </div>
                <span className="text-[10px] text-blue-700 font-medium mt-0.5">{p.badge}</span>
              </a>
            ))}
          </div>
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

        {/* 현장 임장 체크리스트 & 부부 별점 */}
        {onSaveVisitReview && (
          <VisitReviewCard
            complexId={complex.id}
            review={visitReview}
            onSave={onSaveVisitReview}
            onOpenFullChecklist={onOpenFullChecklist}
          />
        )}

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
    </div>
  );
}
