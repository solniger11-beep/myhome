export interface ParsedListingItem {
  priceEok: number;
  areaM2: number | null;
  floorText: string | null;
  rawLine: string;
}

export interface ParsedListingSummary {
  detectedSource: string;
  listingCount: number;
  minEok: number | null;
  medianEok: number | null;
  maxEok: number | null;
  items: ParsedListingItem[];
  summaryNote: string;
}

function detectSource(text: string): string {
  if (/네이버|Npay|집주인인증|확인매물/i.test(text)) return "네이버부동산";
  if (/KB시세|KB부동산|리브온/i.test(text)) return "KB부동산";
  if (/아실|매물증감/i.test(text)) return "아실";
  if (/한방|공인중개사협회/i.test(text)) return "한방";
  if (/호갱노노/i.test(text)) return "호갱노노";
  if (/부동산플래닛/i.test(text)) return "부동산플래닛";
  return "직접입력(매물파싱)";
}

/**
 * Parses Korean real estate price notations like:
 * - "매매 12억 8,000" -> 12.8
 * - "13억 500" -> 13.05
 * - "12억5000" -> 12.5
 * - "12.8억" -> 12.8
 * - "9억" -> 9.0
 * Filters out deposit/rent-only noise when "월세" or "전세" precedes the price on the same snippet.
 */
export function extractPriceEokFromSnippet(snippet: string): number[] {
  const cleaned = snippet.replace(/,/g, "");
  // Skip pure Jeonse / Wolse lines if 매매 is not mentioned on the same line
  if (/(전세|월세)/.test(cleaned) && !/매매/.test(cleaned)) {
    return [];
  }

  const results: number[] = [];

  // Pattern 1: "12억 8000" or "12억 500" or "12억"
  const eokManRegex = /(\d{1,2})\s*억(?:\s*(\d{1,4})\s*만?)?/g;
  // Pattern 2: "12.8억" or "13.35억"
  const decimalEokRegex = /(\d{1,2}\.\d{1,2})\s*억/g;

  const matchedRanges: Array<[number, number]> = [];

  for (const m of cleaned.matchAll(decimalEokRegex)) {
    const val = Number(m[1]);
    if (val >= 2 && val <= 60) {
      results.push(Number(val.toFixed(2)));
      matchedRanges.push([m.index ?? 0, (m.index ?? 0) + m[0].length]);
    }
  }

  for (const m of cleaned.matchAll(eokManRegex)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    const overlapsDecimal = matchedRanges.some(
      ([s, e]) => start >= s && start < e
    );
    if (overlapsDecimal) continue;

    // Also skip if immediately preceded by a dot (decimal part already matched)
    if (start > 0 && cleaned[start - 1] === ".") continue;

    const eok = Number(m[1]);
    const man = m[2] ? Number(m[2]) : 0;
    const total = eok + man / 10000;
    if (total >= 2 && total <= 60) {
      results.push(Number(total.toFixed(2)));
    }
  }

  return results;
}

export function parseListingPasteText(rawText: string): ParsedListingSummary {
  const detectedSource = detectSource(rawText);
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const items: ParsedListingItem[] = [];

  for (const line of lines) {
    const prices = extractPriceEokFromSnippet(line);
    if (prices.length === 0) continue;

    const areaMatch = line.match(/(\d{2,3}(?:\.\d{1,2})?)\s*[㎡m²]/i);
    const floorMatch = line.match(/(\d{1,2}\/\d{1,2}층|저층|중층|고층|\d{1,2}층)/);

    for (const p of prices) {
      items.push({
        priceEok: p,
        areaM2: areaMatch ? Number(areaMatch[1]) : null,
        floorText: floorMatch ? floorMatch[1] : null,
        rawLine: line.slice(0, 100),
      });
    }
  }

  if (items.length === 0) {
    return {
      detectedSource,
      listingCount: 0,
      minEok: null,
      medianEok: null,
      maxEok: null,
      items: [],
      summaryNote: "인식된 매매 호가가 없습니다. '매매 12억 8,000' 형식으로 붙여넣거나 직접 입력하세요.",
    };
  }

  const sorted = items.map((i) => i.priceEok).sort((a, b) => a - b);
  const minEok = sorted[0];
  const maxEok = sorted[sorted.length - 1];
  const mid = Math.floor(sorted.length / 2);
  const medianEok =
    sorted.length % 2 === 0
      ? Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2))
      : sorted[mid];

  const today = new Date().toISOString().slice(0, 10);
  const summaryNote = `${detectedSource} 매물 ${sorted.length}건 파싱 (${today}): 최저 ${minEok}억 / 중위 ${medianEok}억 / 최고 ${maxEok}억`;

  return {
    detectedSource,
    listingCount: sorted.length,
    minEok,
    medianEok,
    maxEok,
    items,
    summaryNote,
  };
}
