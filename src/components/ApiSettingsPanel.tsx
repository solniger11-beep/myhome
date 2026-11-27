"use client";

import React, { useState } from "react";
import { UserOverridesStore } from "@/lib/types";
import { KeyRound, CheckCircle2, AlertTriangle, Download, Upload, RefreshCw } from "lucide-react";

interface Props {
  envInfo: {
    isServerless: boolean;
    hasMolitKey: boolean;
    hasOdsayKey: boolean;
    hasKakaoKey: boolean;
  };
  overrides: UserOverridesStore;
  onImportOverrides: (store: UserOverridesStore) => Promise<void>;
}

export default function ApiSettingsPanel({ envInfo, overrides, onImportOverrides }: Props) {
  const [molitKey, setMolitKey] = useState("");
  const [odsayKey, setOdsayKey] = useState("");
  const [kakaoKey, setKakaoKey] = useState("");
  const [lawdCd, setLawdCd] = useState("41465");
  const [dealYmd, setDealYmd] = useState("202611");
  const [testResult, setTestResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const testApi = async (provider: "molit" | "odsay" | "kakao-place") => {
    setLoading(true);
    setTestResult(null);
    try {
      const payload =
        provider === "molit"
          ? { provider, apiKey: molitKey, lawdCd, dealYmd }
          : provider === "odsay"
            ? {
                provider,
                apiKey: odsayKey,
                sx: 127.0956,
                sy: 37.3382,
                ex: 127.0642,
                ey: 37.2836,
              }
            : { provider, apiKey: kakaoKey, query: "동천자이" };

      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.ok) {
        if (provider === "molit") {
          setTestResult(
            `성공! 국토부 실거래가 ${json.records?.length || 0}건 조회 완료 (법정동 ${lawdCd} / ${dealYmd})`
          );
        } else if (provider === "odsay") {
          setTestResult(
            `성공! ODsay 동천역→광교SK뷰 최적 ${json.bestMin}분 / 지하철 ${json.subwayPreferredMin}분 (${json.bestRoute})`
          );
        } else {
          setTestResult(
            `성공! 카카오 로컬 검색 ${json.places?.length || 0}건 (${json.places?.[0]?.name || ""})`
          );
        }
      } else {
        setTestResult(`연결 실패: ${json.error}`);
      }
    } catch (e) {
      setTestResult(`오류: ${e instanceof Error ? e.message : "요청 실패"}`);
    } finally {
      setLoading(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(overrides, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `homefinder_my_listings_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = JSON.parse(text) as UserOverridesStore;
    await onImportOverrides(parsed);
    setTestResult("백업 JSON 데이터를 성공적으로 불러왔습니다.");
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 font-bold text-slate-900">
          <KeyRound className="w-5 h-5 text-blue-700" />
          <span>100% 무료 공식 API 연동 상태 & 실시간 테스트</span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          API 키를 입력하지 않아도 <strong>173개 통합 시드 단지(2026-11-27 재검증 포함)</strong>와{" "}
          <strong>6대 사이트 원클릭 · Ctrl+V 매물 파서 · 엑셀 내보내기</strong>가 모두 무료로 동작합니다.
          향후 최신 실거래가·대중교통·주변 어린이집 자동 조회를 원하시면 아래 3개 무료 키를{" "}
          <code className="px-1.5 py-0.5 bg-slate-100 rounded">.env.local</code> (또는 Vercel
          Environment Variables)에 넣으시면 됩니다.
        </p>

        <div className="grid md:grid-cols-3 gap-4">
          {/* MOLIT */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-800">1. 국토부 실거래가 API</span>
              {envInfo.hasMolitKey ? (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> 연결됨
                </span>
              ) : (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                  미설정(시드 사용)
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              공공데이터포털(data.go.kr) · 무료 즉시승인 · 매물 없을 때 마지막 실거래가 자동 갱신
            </p>
            <input
              type="password"
              value={molitKey}
              onChange={(e) => setMolitKey(e.target.value)}
              placeholder="테스트용 Decoding 키 입력"
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={lawdCd}
                onChange={(e) => setLawdCd(e.target.value)}
                className="px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="41465">용인 수지구 (41465)</option>
                <option value="41135">성남 분당구 (41135)</option>
                <option value="11620">서울 관악구 (11620)</option>
                <option value="11590">서울 동작구 (11590)</option>
              </select>
              <input
                type="text"
                value={dealYmd}
                onChange={(e) => setDealYmd(e.target.value)}
                className="px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                placeholder="YYYYMM"
              />
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => testApi("molit")}
              className="w-full py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold hover:bg-slate-900 cursor-pointer flex items-center justify-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> 국토부 API 테스트
            </button>
          </div>

          {/* ODSAY */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-800">2. ODsay 대중교통 API</span>
              {envInfo.hasOdsayKey ? (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> 연결됨
                </span>
              ) : (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                  미설정(시드 사용)
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              lab.odsay.com · 개인 Basic 일 1,000건 무료 · 지하철 우선/최적 출퇴근 경로 실시간 조회
            </p>
            <input
              type="password"
              value={odsayKey}
              onChange={(e) => setOdsayKey(e.target.value)}
              placeholder="테스트용 ODsay 키 입력"
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => testApi("odsay")}
              className="w-full py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold hover:bg-slate-900 cursor-pointer flex items-center justify-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> ODsay 경로 테스트
            </button>
          </div>

          {/* KAKAO */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-800">3. 카카오 로컬 API</span>
              {envInfo.hasKakaoKey ? (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> 연결됨
                </span>
              ) : (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                  미설정(시드 사용)
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              developers.kakao.com · 일 10만건 무료 · 주소 좌표 검색 및 반경 내 어린이집·초교 조회
            </p>
            <input
              type="password"
              value={kakaoKey}
              onChange={(e) => setKakaoKey(e.target.value)}
              placeholder="테스트용 REST API 키 입력"
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => testApi("kakao-place")}
              className="w-full py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold hover:bg-slate-900 cursor-pointer flex items-center justify-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> 카카오 로컬 테스트
            </button>
          </div>
        </div>

        {testResult && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs font-medium text-blue-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-blue-700" />
            <span>{testResult}</span>
          </div>
        )}
      </div>

      {/* 데이터 백업/복원 (PC <-> 모바일/Vercel 동기화) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
        <h3 className="font-bold text-sm text-slate-900">
          내 매물 입력/관심단지 백업 & 복원 (로컬 PC ↔ 웹/모바일 공유)
        </h3>
        <p className="text-xs text-slate-500">
          현재 환경: <strong>{envInfo.isServerless ? "클라우드 웹 (브라우저 localStorage 저장)" : "로컬 PC (data/user-overrides.json 파일 자동 저장)"}</strong> ·
          저장된 사용자 매물 수정 {Object.keys(overrides.listings || {}).length}건 / 관심단지{" "}
          {(overrides.favorites || []).length}건
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" /> 내 데이터 JSON 백업
          </button>
          <label className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer border border-blue-200">
            <Upload className="w-4 h-4" /> JSON 백업 불러오기
            <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
          </label>
        </div>
      </div>
    </div>
  );
}
