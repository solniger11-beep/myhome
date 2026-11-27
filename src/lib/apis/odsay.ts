/**
 * ODsay Lab 대중교통 길찾기 API (개인 Basic 무료 일 1,000건)
 * https://api.odsay.com/v1/api/searchPubTransPathT
 */
export interface OdsayTransitResult {
  ok: boolean;
  bestMin?: number;
  subwayPreferredMin?: number;
  bestRoute?: string;
  subwayRoute?: string;
  error?: string;
}

interface OdsaySubPath {
  trafficType: number; // 1: subway, 2: bus, 3: walk
  sectionTime?: number;
  startName?: string;
  endName?: string;
  lane?: Array<{ name?: string; busNo?: string }>;
}

interface OdsayPath {
  pathType: number; // 1: subway, 2: bus, 3: subway+bus
  info: {
    totalTime: number;
    busTransitCount: number;
    subwayTransitCount: number;
  };
  subPath: OdsaySubPath[];
}

function summarizeSubPath(subPath: OdsaySubPath[]): string {
  const parts: string[] = [];
  for (const s of subPath) {
    if (s.trafficType === 1) {
      const line = s.lane?.[0]?.name || "지하철";
      parts.push(`${line}(${s.startName}→${s.endName}, ${s.sectionTime ?? 0}분)`);
    } else if (s.trafficType === 2) {
      const bus = s.lane?.[0]?.busNo || "버스";
      parts.push(`버스 ${bus}(${s.sectionTime ?? 0}분)`);
    }
  }
  return parts.join(" → ") || "대중교통 경로";
}

export async function fetchOdsayTransit(params: {
  apiKey: string;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
}): Promise<OdsayTransitResult> {
  const { apiKey, sx, sy, ex, ey } = params;
  if (!apiKey) {
    return { ok: false, error: "ODSAY_API_KEY가 설정되지 않았습니다." };
  }

  const url = `https://api.odsay.com/v1/api/searchPubTransPathT?SX=${sx}&SY=${sy}&EX=${ex}&EY=${ey}&apiKey=${encodeURIComponent(
    apiKey
  )}`;

  try {
    const res = await fetch(url, { cache: "no-store" });
    const data = (await res.json()) as {
      result?: { path?: OdsayPath[] };
      error?: { msg?: string; message?: string };
    };
    if (data.error) {
      return {
        ok: false,
        error: `ODsay 오류: ${data.error.msg || data.error.message || "호출 실패"}`,
      };
    }
    const paths = data.result?.path || [];
    if (paths.length === 0) {
      return { ok: false, error: "대중교통 경로를 찾지 못했습니다." };
    }

    const sortedByTime = [...paths].sort((a, b) => a.info.totalTime - b.info.totalTime);
    const best = sortedByTime[0];
    const subwayOnly = sortedByTime.find((p) => p.pathType === 1) || best;

    return {
      ok: true,
      bestMin: best.info.totalTime,
      subwayPreferredMin: subwayOnly.info.totalTime,
      bestRoute: summarizeSubPath(best.subPath),
      subwayRoute: summarizeSubPath(subwayOnly.subPath),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "ODsay API 호출 실패",
    };
  }
}
