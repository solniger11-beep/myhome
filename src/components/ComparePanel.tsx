"use client";

import React from "react";
import { EvaluatedComplex, FavoriteMeta, VisitReview } from "@/lib/types";
import { getVisitReviewSummary } from "@/lib/shareSync";
import {
  Scale,
  MapPin,
  Star,
  X,
  Sparkles,
  Trash2,
  Share2,
  Check,
  ExternalLink,
  Plus,
} from "lucide-react";

interface Props {
  comparedComplexes: EvaluatedComplex[];
  favoriteComplexes: EvaluatedComplex[];
  best5Complexes: EvaluatedComplex[];
  favoriteMeta: Record<string, FavoriteMeta>;
  visitReviews: Record<string, VisitReview>;
  copiedShareLink: boolean;
  onRemoveFromCompare: (id: string) => Promise<void>;
  onSetCompareIds: (ids: string[]) => Promise<void>;
  onToggleFavorite: (id: string) => Promise<void>;
  onSelectComplex: (c: EvaluatedComplex) => void;
  onShowComparedOnMap: (focusComplex?: EvaluatedComplex) => void;
  onCopyShareUrl: () => Promise<void>;
}

export default function ComparePanel({
  comparedComplexes,
  favoriteComplexes,
  best5Complexes,
  favoriteMeta,
  visitReviews,
  copiedShareLink,
  onRemoveFromCompare,
  onSetCompareIds,
  onToggleFavorite,
  onSelectComplex,
  onShowComparedOnMap,
  onCopyShareUrl,
}: Props) {
  const bestScore = comparedComplexes.length
    ? Math.max(...comparedComplexes.map((c) => c.scores.total))
    : 0;
  const minPrice = comparedComplexes.length
    ? Math.min(...comparedComplexes.map((c) => c.resolvedPrice.representativeEok))
    : 0;
  const maxArea = comparedComplexes.length
    ? Math.max(...comparedComplexes.map((c) => c.exclusiveAreaM2))
    : 0;
  const minHusb = comparedComplexes.length
    ? Math.min(...comparedComplexes.map((c) => c.husbandCommuteMin))
    : 0;
  const minWife = comparedComplexes.length
    ? Math.min(...comparedComplexes.map((c) => c.wifeCommuteMin))
    : 0;
  const minSum = comparedComplexes.length
    ? Math.min(...comparedComplexes.map((c) => c.husbandCommuteMin + c.wifeCommuteMin))
    : 0;
  const minDist = comparedComplexes.length
    ? Math.min(...comparedComplexes.map((c) => c.distanceToMidpointKm))
    : 0;
  const maxYear = comparedComplexes.length
    ? Math.max(...comparedComplexes.map((c) => c.completionYear || 0))
    : 0;
  const maxUnits = comparedComplexes.length
    ? Math.max(...comparedComplexes.map((c) => c.households || 0))
    : 0;

  const winCls = "bg-emerald-50 text-emerald-900 font-extrabold";

  const quickPickCandidates = favoriteComplexes
    .filter((x) => !comparedComplexes.some((c) => c.id === x.id))
    .slice(0, 6);

  return (
    <div className="space-y-4">
      {/* Header & Quick Load Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Scale className="w-5 h-5 text-indigo-600" />
              최종 후보 나란히 비교표 ({comparedComplexes.length} / 5개 단지)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              최대 5개 단지를 한 화면에 세워 가격·통근·등하원·임장 체크·부부 별점을 항목별 자동 우승 강조로 비교합니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onSetCompareIds(favoriteComplexes.slice(0, 5).map((x) => x.id))
              }
              disabled={favoriteComplexes.length === 0}
              className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer disabled:opacity-40"
            >
              ★ 즐겨찾기 상위 5개 채우기
            </button>
            <button
              type="button"
              onClick={() => onSetCompareIds(best5Complexes.slice(0, 5).map((x) => x.id))}
              disabled={best5Complexes.length === 0}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold cursor-pointer disabled:opacity-40"
            >
              <Sparkles className="w-3.5 h-3.5 inline mr-1" />
              BEST 5 채우기
            </button>
            {comparedComplexes.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => onShowComparedOnMap()}
                  className="px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shadow-xs"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  비교 단지 지도에 보기
                </button>
                <button
                  type="button"
                  onClick={onCopyShareUrl}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedShareLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      공유 링크 복사됨!
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      부부 공유 링크
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onSetCompareIds([])}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  비우기
                </button>
              </>
            )}
          </div>
        </div>

        {/* Quick add from favorites if < 5 */}
        {comparedComplexes.length < 5 && quickPickCandidates.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-slate-100">
            <span className="text-[11px] font-bold text-slate-500 mr-1">
              즐겨찾기에서 바로 추가:
            </span>
            {quickPickCandidates.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() =>
                  onSetCompareIds([...comparedComplexes.map((x) => x.id), c.id].slice(0, 5))
                }
                className="px-2 py-1 rounded-full bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-800 border border-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                {c.name} ({c.resolvedPrice.representativeEok}억)
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Empty State */}
      {comparedComplexes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center mx-auto">
            <Scale className="w-6 h-6" />
          </div>
          <h3 className="text-base font-extrabold text-slate-900">
            비교함에 담긴 단지가 없습니다 (최대 5개)
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            탐색 카드·BEST 20·즐겨찾기에서 <strong className="text-indigo-700">+비교</strong> 버튼을
            누르거나, 위 <strong className="text-indigo-700">BEST 5 채우기</strong> /{" "}
            <strong className="text-amber-700">★ 즐겨찾기 상위 5개 채우기</strong> 버튼으로 바로
            나란히 비교해 보세요.
          </p>
        </div>
      ) : (
        /* Side-by-Side 5-Column Comparison Matrix */
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse min-w-[720px]">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="p-3 text-left w-32 sticky left-0 z-10 bg-slate-900 border-r border-slate-700">
                    비교 항목
                  </th>
                  {comparedComplexes.map((c, idx) => (
                    <th
                      key={c.id}
                      className="p-3 text-left align-top border-r border-slate-800 last:border-r-0 min-w-[170px]"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 mb-1">
                            <span className="px-1.5 py-0.5 rounded bg-indigo-500 text-white text-[10px] font-bold">
                              후보 {idx + 1}
                            </span>
                            {c.rank && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                                전체 #{c.rank}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectComplex(c)}
                            className="font-extrabold text-sm text-white hover:text-amber-300 text-left cursor-pointer line-clamp-2"
                          >
                            {c.name}
                          </button>
                          <div className="text-[11px] text-slate-300 mt-0.5 truncate">
                            {c.regionBucket}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveFromCompare(c.id)}
                          className="p-1 rounded-lg hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer shrink-0"
                          title="비교함에서 제거"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {/* 1. 종합점수 */}
                <tr>
                  <td className="p-3 font-bold text-slate-700 bg-slate-50 sticky left-0 border-r border-slate-200">
                    종합점수
                  </td>
                  {comparedComplexes.map((c) => (
                    <td
                      key={c.id}
                      className={`p-3 border-r border-slate-100 ${
                        c.scores.total === bestScore ? winCls : "text-slate-800"
                      }`}
                    >
                      <span className="text-base font-extrabold">{c.scores.total}점</span>
                      {c.scores.total === bestScore && (
                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-600 text-white">
                          최고점
                        </span>
                      )}
                    </td>
                  ))}
                </tr>

                {/* 2. 대표 매매가 & 예산여유 */}
                <tr>
                  <td className="p-3 font-bold text-slate-700 bg-slate-50 sticky left-0 border-r border-slate-200">
                    대표가 / 여유
                  </td>
                  {comparedComplexes.map((c) => {
                    const pyeongPrice = Math.round(
                      (c.resolvedPrice.representativeEok * 10000) / (c.exclusiveAreaM2 / 3.3058)
                    );
                    const isWin = c.resolvedPrice.representativeEok === minPrice;
                    return (
                      <td
                        key={c.id}
                        className={`p-3 border-r border-slate-100 ${
                          isWin ? winCls : "text-slate-800"
                        }`}
                      >
                        <div className="text-sm font-extrabold">
                          {c.resolvedPrice.representativeEok}억
                          {isWin && (
                            <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-600 text-white">
                              최저가
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                          여유 {c.resolvedPrice.budgetMarginEok >= 0 ? "+" : ""}
                          {c.resolvedPrice.budgetMarginEok}억 · 전용 평당 {pyeongPrice.toLocaleString()}만
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {c.resolvedPrice.priceType}
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* 3. 전용면적 */}
                <tr>
                  <td className="p-3 font-bold text-slate-700 bg-slate-50 sticky left-0 border-r border-slate-200">
                    전용면적
                  </td>
                  {comparedComplexes.map((c) => {
                    const isWin = c.exclusiveAreaM2 === maxArea;
                    return (
                      <td
                        key={c.id}
                        className={`p-3 border-r border-slate-100 ${
                          isWin ? winCls : "text-slate-800"
                        }`}
                      >
                        {c.areaDisplay}
                        {isWin && (
                          <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-600 text-white">
                            최대
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* 4. 준공 / 세대수 */}
                <tr>
                  <td className="p-3 font-bold text-slate-700 bg-slate-50 sticky left-0 border-r border-slate-200">
                    준공 / 세대수
                  </td>
                  {comparedComplexes.map((c) => (
                    <td key={c.id} className="p-3 border-r border-slate-100 text-slate-800">
                      <span
                        className={
                          (c.completionYear || 0) === maxYear && maxYear > 0
                            ? "font-extrabold text-emerald-700"
                            : ""
                        }
                      >
                        {c.completionYear || "-"}년
                      </span>{" "}
                      /{" "}
                      <span
                        className={
                          (c.households || 0) === maxUnits && maxUnits > 0
                            ? "font-extrabold text-emerald-700"
                            : ""
                        }
                      >
                        {c.households ? `${c.households.toLocaleString()}세대` : "-"}
                      </span>
                    </td>
                  ))}
                </tr>

                {/* 5. 남편 출근 + 등하원 */}
                <tr>
                  <td className="p-3 font-bold text-slate-700 bg-slate-50 sticky left-0 border-r border-slate-200">
                    남편 출근 / 등하원
                  </td>
                  {comparedComplexes.map((c) => {
                    const isWin = c.husbandCommuteMin === minHusb;
                    return (
                      <td
                        key={c.id}
                        className={`p-3 border-r border-slate-100 ${
                          isWin ? winCls : "text-slate-800"
                        }`}
                      >
                        <div className="font-extrabold">
                          {c.husbandCommuteMin}분{" "}
                          <span className="text-[11px] font-semibold text-indigo-700">
                            ({c.timeline.riskGrade})
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          등원여유 +{c.timeline.morningMarginMin}분 · 하원 {c.timeline.eveningPickupTime}
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* 6. 아내 출근 (3교대) */}
                <tr>
                  <td className="p-3 font-bold text-slate-700 bg-slate-50 sticky left-0 border-r border-slate-200">
                    아내 출근 (3교대)
                  </td>
                  {comparedComplexes.map((c) => {
                    const isWin = c.wifeCommuteMin === minWife;
                    return (
                      <td
                        key={c.id}
                        className={`p-3 border-r border-slate-100 ${
                          isWin ? winCls : "text-slate-800"
                        }`}
                      >
                        <span className="font-extrabold">{c.wifeCommuteMin}분</span>
                        <span className="text-[10px] text-slate-500 ml-1">
                          (철도 {c.wifeCommuteSubwayMin}분)
                        </span>
                      </td>
                    );
                  })}
                </tr>

                {/* 7. 부부 통근합 & 중간점 거리 */}
                <tr>
                  <td className="p-3 font-bold text-slate-700 bg-slate-50 sticky left-0 border-r border-slate-200">
                    부부 합계 / 중간점
                  </td>
                  {comparedComplexes.map((c) => {
                    const sum = c.husbandCommuteMin + c.wifeCommuteMin;
                    const isWin = sum === minSum;
                    return (
                      <td
                        key={c.id}
                        className={`p-3 border-r border-slate-100 ${
                          isWin ? winCls : "text-slate-800"
                        }`}
                      >
                        <div>
                          합 <strong>{sum}분</strong>
                        </div>
                        <div
                          className={`text-[10px] mt-0.5 ${
                            c.distanceToMidpointKm === minDist
                              ? "text-emerald-700 font-bold"
                              : "text-slate-500"
                          }`}
                        >
                          중간점 {c.distanceToMidpointKm}km · {c.station}
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* 8. 현장 임장 체크 & 부부 별점 */}
                <tr className="bg-indigo-50/30">
                  <td className="p-3 font-bold text-indigo-900 bg-indigo-50 sticky left-0 border-r border-indigo-200">
                    임장체크 · 부부별점
                  </td>
                  {comparedComplexes.map((c) => {
                    const rev = visitReviews[c.id];
                    const { checkedCount, avgRating } = getVisitReviewSummary(rev);
                    return (
                      <td key={c.id} className="p-3 border-r border-slate-100">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-white border border-indigo-200 text-indigo-800 font-bold text-[11px]">
                            체크 {checkedCount}/5
                          </span>
                          {avgRating !== null ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 font-extrabold text-[11px]">
                              ★ {avgRating}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">별점 미입력</span>
                          )}
                        </div>
                        {rev && (rev.husbandRating > 0 || rev.wifeRating > 0) && (
                          <div className="text-[10px] text-slate-600 mt-1">
                            남편 ★{rev.husbandRating || "-"} / 아내 ★{rev.wifeRating || "-"}
                            {rev.visitDate ? ` (${rev.visitDate})` : ""}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* 9. 즐겨찾기 상태 & 부부 메모 */}
                <tr>
                  <td className="p-3 font-bold text-slate-700 bg-slate-50 sticky left-0 border-r border-slate-200">
                    상태 / 부부 메모
                  </td>
                  {comparedComplexes.map((c) => {
                    const meta = favoriteMeta[c.id];
                    return (
                      <td key={c.id} className="p-3 border-r border-slate-100 text-slate-700">
                        {meta ? (
                          <>
                            <span className="inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px] mb-1">
                              ★ {meta.status}
                            </span>
                            <div className="text-[11px] text-slate-600 leading-relaxed">
                              {meta.memo || <span className="text-slate-400">메모 없음</span>}
                            </div>
                          </>
                        ) : (
                          <span className="text-[11px] text-slate-400">미등록</span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* 10. 어린이집·초교 */}
                <tr>
                  <td className="p-3 font-bold text-slate-700 bg-slate-50 sticky left-0 border-r border-slate-200">
                    어린이집 · 초교
                  </td>
                  {comparedComplexes.map((c) => (
                    <td
                      key={c.id}
                      className="p-3 border-r border-slate-100 text-[11px] text-slate-700 leading-relaxed align-top"
                    >
                      {c.childcareSchool}
                    </td>
                  ))}
                </tr>

                {/* 11. 핵심 장점 */}
                <tr>
                  <td className="p-3 font-bold text-emerald-800 bg-emerald-50/50 sticky left-0 border-r border-slate-200">
                    핵심 장점
                  </td>
                  {comparedComplexes.map((c) => (
                    <td
                      key={c.id}
                      className="p-3 border-r border-slate-100 text-[11px] text-slate-700 leading-relaxed align-top"
                    >
                      {c.pros}
                    </td>
                  ))}
                </tr>

                {/* 12. 유의사항 */}
                <tr>
                  <td className="p-3 font-bold text-rose-800 bg-rose-50/50 sticky left-0 border-r border-slate-200">
                    유의사항
                  </td>
                  {comparedComplexes.map((c) => (
                    <td
                      key={c.id}
                      className="p-3 border-r border-slate-100 text-[11px] text-slate-700 leading-relaxed align-top"
                    >
                      {c.cons}
                    </td>
                  ))}
                </tr>

                {/* 13. 빠른 실행 */}
                <tr className="bg-slate-50">
                  <td className="p-3 font-bold text-slate-700 bg-slate-50 sticky left-0 border-r border-slate-200">
                    빠른 실행
                  </td>
                  {comparedComplexes.map((c) => (
                    <td key={c.id} className="p-3 border-r border-slate-100">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(c.id)}
                          className={`px-2 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                            c.isFavorite
                              ? "bg-amber-100 border-amber-300 text-amber-800"
                              : "bg-white border-slate-200 text-slate-600 hover:bg-amber-50"
                          }`}
                        >
                          <Star
                            className={`w-3 h-3 ${
                              c.isFavorite ? "fill-amber-400 text-amber-500" : ""
                            }`}
                          />
                          {c.isFavorite ? "즐겨찾기됨" : "즐겨찾기"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onShowComparedOnMap(c)}
                          className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <MapPin className="w-3 h-3" />
                          지도
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectComplex(c)}
                          className="px-2 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3" />
                          상세/임장
                        </button>
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
