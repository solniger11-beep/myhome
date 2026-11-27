"use client";

import React, { useState } from "react";
import { SeedComplex } from "@/lib/types";
import { parseListingPasteText } from "@/lib/parsers/listingPasteParser";
import { X, PlusCircle, ClipboardPaste } from "lucide-react";

interface Props {
  onClose: () => void;
  onAdd: (complex: SeedComplex) => Promise<void>;
}

const REGION_PRESETS = [
  { bucket: "성남 분당구 구미·서현·야탑", major: "성남 분당구", lat: 37.365, lng: 127.115, lawdCd: "41135" },
  { bucket: "성남 수정·고등권 (판교밸리)", major: "성남 수정구", lat: 37.43, lng: 127.097, lawdCd: "41131" },
  { bucket: "서울 서초·양재권", major: "서울 서초구", lat: 37.472, lng: 127.031, lawdCd: "11650" },
  { bucket: "서울 강남권 (자곡·세곡)", major: "서울 강남구", lat: 37.474, lng: 127.101, lawdCd: "11680" },
  { bucket: "서울 송파구 (거여·마천·풍납)", major: "서울 송파구", lat: 37.498, lng: 127.141, lawdCd: "11710" },
  { bucket: "서울 동작·관악권 (사당·상도·봉천)", major: "서울 동작구", lat: 37.491, lng: 126.956, lawdCd: "11590" },
  { bucket: "용인 수지 동천동", major: "용인 수지구", lat: 37.338, lng: 127.095, lawdCd: "41465" },
  { bucket: "용인 수지 성복·상현동", major: "용인 수지구", lat: 37.306, lng: 127.074, lawdCd: "41465" },
  { bucket: "용인 수지 풍덕천·죽전동", major: "용인 수지구", lat: 37.323, lng: 127.101, lawdCd: "41465" },
  { bucket: "용인 기흥 구성·보정권", major: "용인 기흥구", lat: 37.305, lng: 127.107, lawdCd: "41463" },
];

export default function AddComplexModal({ onClose, onAdd }: Props) {
  const [name, setName] = useState("");
  const [regionIdx, setRegionIdx] = useState(0);
  const [regionDetail, setRegionDetail] = useState("");
  const [station, setStation] = useState("");
  const [areaM2, setAreaM2] = useState("84.9");
  const [households, setHouseholds] = useState("600");
  const [completionYear, setCompletionYear] = useState("2015");
  const [hasListing, setHasListing] = useState(true);
  const [priceEok, setPriceEok] = useState("12.8");
  const [lastTradeEok, setLastTradeEok] = useState("12.5");
  const [husbandMin, setHusbandMin] = useState("45");
  const [wifeMin, setWifeMin] = useState("45");
  const [childcareSchool, setChildcareSchool] = useState("");
  const [pros, setPros] = useState("");
  const [cons, setCons] = useState("");
  const [pasteBox, setPasteBox] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePaste = (txt: string) => {
    setPasteBox(txt);
    const parsed = parseListingPasteText(txt);
    if (parsed.listingCount > 0 && parsed.medianEok) {
      setHasListing(true);
      setPriceEok(String(parsed.medianEok));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("아파트명을 입력해 주세요.");
      return;
    }
    const areaNum = Number(areaM2);
    const pNum = Number(priceEok);
    const ltNum = Number(lastTradeEok || priceEok);
    if (!areaNum || areaNum <= 0 || (hasListing && (!pNum || pNum <= 0))) {
      setError("전용면적과 가격을 올바른 숫자로 입력해 주세요.");
      return;
    }

    setSaving(true);
    try {
      const preset = REGION_PRESETS[regionIdx];
      const jitterLat = (Math.random() - 0.5) * 0.008;
      const jitterLng = (Math.random() - 0.5) * 0.01;
      const today = new Date().toISOString().slice(0, 10);

      const newComplex: SeedComplex = {
        id: `CUSTOM-${Date.now()}`,
        name: name.trim(),
        regionBucket: preset.bucket,
        regionMajor: preset.major,
        regionDetail: regionDetail.trim() || preset.major,
        lawdCd: preset.lawdCd,
        station: station.trim() || "인근 지하철역",
        lat: Number((preset.lat + jitterLat).toFixed(5)),
        lng: Number((preset.lng + jitterLng).toFixed(5)),
        completionYear: Number(completionYear) || null,
        households: Number(households) || null,
        exclusiveAreaM2: Number(areaNum.toFixed(2)),
        areaDisplay: `${Number(areaNum.toFixed(1))}㎡ (약 ${Math.round(areaNum / 2.48)}평형)`,
        hasActiveListing: hasListing,
        listingPriceEok: hasListing ? Number(pNum.toFixed(2)) : null,
        listingMinEok: hasListing ? Number(pNum.toFixed(2)) : null,
        listingMaxEok: hasListing ? Number(pNum.toFixed(2)) : null,
        listingSource: hasListing ? "직접등록(현재매물)" : "국토부 실거래가",
        listingNote: hasListing
          ? `${today} 사용자 직접 등록 매물 (${pNum}억)`
          : `${today} 매물없음 → 마지막 실거래가 ${ltNum}억 기준`,
        lastTradeEok: Number(ltNum.toFixed(2)),
        lastTradeDate: today.slice(0, 7),
        verifiedDate: today,
        husbandCommuteMin: Number(husbandMin) || 45,
        husbandRoute: `${station.trim() || "인근역"} → 광교 SK VIEW 레이크타워`,
        wifeCommuteMin: Number(wifeMin) || 45,
        wifeCommuteSubwayMin: (Number(wifeMin) || 45) + 5,
        wifeRoute: `${station.trim() || "인근역"} → 순천향대학교 서울병원`,
        childcareSchool: childcareSchool.trim() || "인근 초등학교·어린이집 확인 필요",
        pros: pros.trim() || "사용자 직접 추가 후보 단지",
        cons: cons.trim() || "현장 임장 및 실매물 교차 확인 권장",
        isImmediateMoveIn: true,
        sourceFiles: ["사용자 직접 추가"],
      };

      await onAdd(newComplex);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[950] flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2 font-extrabold text-slate-900 text-base">
            <PlusCircle className="w-5 h-5 text-blue-700" />
            <span>새 아파트 단지 추가</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 col-span-2 sm:col-span-1">
              <span className="font-semibold text-slate-700">정확한 아파트명 *</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="예: 판교밸리 호반써밋"
                className="px-3 py-2 border border-slate-300 rounded-xl"
                required
              />
            </label>
            <label className="flex flex-col gap-1 col-span-2 sm:col-span-1">
              <span className="font-semibold text-slate-700">권역 선택 *</span>
              <select
                value={regionIdx}
                onChange={(e) => setRegionIdx(Number(e.target.value))}
                className="px-3 py-2 border border-slate-300 rounded-xl bg-white"
              >
                {REGION_PRESETS.map((r, i) => (
                  <option key={r.bucket} value={i}>
                    {r.bucket}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-slate-700">세부 동/지역</span>
              <input
                type="text"
                value={regionDetail}
                onChange={(e) => setRegionDetail(e.target.value)}
                placeholder="예: 성남 수정 고등동"
                className="px-3 py-2 border border-slate-300 rounded-xl"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-slate-700">기준 지하철역</span>
              <input
                type="text"
                value={station}
                onChange={(e) => setStation(e.target.value)}
                placeholder="예: 양재역(신분당선)"
                className="px-3 py-2 border border-slate-300 rounded-xl"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-slate-700">전용면적(㎡) *</span>
              <input
                type="number"
                step="0.1"
                value={areaM2}
                onChange={(e) => setAreaM2(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-xl"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-slate-700">세대수</span>
              <input
                type="number"
                value={households}
                onChange={(e) => setHouseholds(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-xl"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-slate-700">준공연도</span>
              <input
                type="number"
                value={completionYear}
                onChange={(e) => setCompletionYear(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-xl"
              />
            </label>
          </div>

          <div className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-100 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-indigo-900">
              <ClipboardPaste className="w-3.5 h-3.5" />
              <span>매물 텍스트 붙여넣기 (선택 — 호가 자동 인식)</span>
            </div>
            <input
              type="text"
              value={pasteBox}
              onChange={(e) => handlePaste(e.target.value)}
              placeholder="예: 매매 13억 2,000 84㎡ 10/20층"
              className="w-full px-3 py-1.5 border border-indigo-200 rounded-lg bg-white"
            />
            <div className="flex items-center gap-4 pt-1">
              <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="radio"
                  checked={hasListing}
                  onChange={() => setHasListing(true)}
                />
                현재 매물가
              </label>
              <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="radio"
                  checked={!hasListing}
                  onChange={() => setHasListing(false)}
                />
                매물 없음 (최근 실거래가 적용)
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex flex-col gap-1">
                <span className="text-slate-600">현재 매물가(억)</span>
                <input
                  type="number"
                  step="0.05"
                  disabled={!hasListing}
                  value={priceEok}
                  onChange={(e) => setPriceEok(e.target.value)}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white disabled:bg-slate-100 font-bold"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-slate-600">최근 실거래가(억)</span>
                <input
                  type="number"
                  step="0.05"
                  value={lastTradeEok}
                  onChange={(e) => setLastTradeEok(e.target.value)}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-slate-700">남편 편도(분 · 광교SK뷰)</span>
              <input
                type="number"
                value={husbandMin}
                onChange={(e) => setHusbandMin(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-xl"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-slate-700">아내 편도(분 · 순천향대)</span>
              <input
                type="number"
                value={wifeMin}
                onChange={(e) => setWifeMin(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-xl"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-semibold text-slate-700">어린이집 · 초등학교</span>
            <input
              type="text"
              value={childcareSchool}
              onChange={(e) => setChildcareSchool(e.target.value)}
              placeholder="예: 왕남초 도보 5분, 단지 내 국공립어린이집"
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={pros}
              onChange={(e) => setPros(e.target.value)}
              placeholder="장점(매리트)"
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
            <input
              type="text"
              value={cons}
              onChange={(e) => setCons(e.target.value)}
              placeholder="유의사항(디매리트)"
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          {error && <p className="text-rose-600 font-semibold">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 font-semibold cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold cursor-pointer disabled:opacity-50"
            >
              {saving ? "저장 중..." : "단지 추가 및 실시간 반영"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
