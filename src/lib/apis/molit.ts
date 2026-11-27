/**
 * 공공데이터포털 국토교통부 아파트 매매 실거래가 상세 자료 Open API (100% 무료)
 * https://apis.data.go.kr/1613000/RTMSDataSvcAptTradeDev/getRTMSDataSvcAptTradeDev
 */
export interface MolitTradeRecord {
  aptName: string;
  dong: string;
  dealAmountEok: number;
  areaM2: number;
  floor: string;
  dealDate: string; // YYYY-MM-DD
}

function extractTag(xml: string, tag: string): string {
  const m = xml.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "i"));
  return m ? m[1].trim() : "";
}

export async function fetchMolitTrades(params: {
  serviceKey: string;
  lawdCd: string; // 5-digit sigungu code
  dealYmd: string; // YYYYMM
  numOfRows?: number;
}): Promise<{ ok: boolean; records: MolitTradeRecord[]; error?: string }> {
  const { serviceKey, lawdCd, dealYmd, numOfRows = 100 } = params;
  if (!serviceKey) {
    return { ok: false, records: [], error: "MOLIT_API_KEY가 설정되지 않았습니다." };
  }

  const encodedKey = serviceKey.includes("%")
    ? serviceKey
    : encodeURIComponent(serviceKey);
  const url = `https://apis.data.go.kr/1613000/RTMSDataSvcAptTradeDev/getRTMSDataSvcAptTradeDev?serviceKey=${encodedKey}&LAWD_CD=${encodeURIComponent(
    lawdCd
  )}&DEAL_YMD=${encodeURIComponent(dealYmd)}&pageNo=1&numOfRows=${numOfRows}`;

  try {
    const res = await fetch(url, { cache: "no-store" });
    const xml = await res.text();
    if (!res.ok) {
      return { ok: false, records: [], error: `국토부 API 응답 오류 (${res.status})` };
    }
    const resultCode = extractTag(xml, "resultCode");
    if (resultCode && resultCode !== "00" && resultCode !== "000") {
      const msg = extractTag(xml, "resultMsg") || extractTag(xml, "returnAuthMsg");
      return {
        ok: false,
        records: [],
        error: `국토부 API 오류 (${resultCode}): ${msg || "인증키 또는 파라미터 확인 필요"}`,
      };
    }

    const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
    const records: MolitTradeRecord[] = [];
    for (const block of itemMatches) {
      const aptName = extractTag(block, "aptNm") || extractTag(block, "아파트");
      const dong = extractTag(block, "umdNm") || extractTag(block, "법정동");
      const rawAmt = (extractTag(block, "dealAmount") || extractTag(block, "거래금액")).replace(
        /,/g,
        ""
      );
      const area = Number(extractTag(block, "excluUseAr") || extractTag(block, "전용면적") || 0);
      const floor = extractTag(block, "floor") || extractTag(block, "층");
      const year = extractTag(block, "dealYear") || extractTag(block, "년");
      const month = (extractTag(block, "dealMonth") || extractTag(block, "월")).padStart(2, "0");
      const day = (extractTag(block, "dealDay") || extractTag(block, "일")).padStart(2, "0");

      const manWon = Number(rawAmt);
      if (!aptName || Number.isNaN(manWon) || manWon <= 0) continue;

      records.push({
        aptName,
        dong,
        dealAmountEok: Number((manWon / 10000).toFixed(2)),
        areaM2: Number(area.toFixed(2)),
        floor,
        dealDate: `${year}-${month}-${day}`,
      });
    }

    return { ok: true, records };
  } catch (err) {
    return {
      ok: false,
      records: [],
      error: err instanceof Error ? err.message : "국토부 API 호출 실패",
    };
  }
}
