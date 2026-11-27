import { NextRequest, NextResponse } from "next/server";
import { fetchMolitTrades } from "@/lib/apis/molit";
import { fetchOdsayTransit } from "@/lib/apis/odsay";
import { searchKakaoNearbyChildcare, searchKakaoPlace } from "@/lib/apis/kakao";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      provider: "molit" | "odsay" | "kakao-place" | "kakao-nearby";
      apiKey?: string;
      lawdCd?: string;
      dealYmd?: string;
      sx?: number;
      sy?: number;
      ex?: number;
      ey?: number;
      query?: string;
      lat?: number;
      lng?: number;
    };

    if (body.provider === "molit") {
      const key = body.apiKey?.trim() || process.env.MOLIT_API_KEY || "";
      const res = await fetchMolitTrades({
        serviceKey: key,
        lawdCd: body.lawdCd || "41465",
        dealYmd: body.dealYmd || "202611",
      });
      return NextResponse.json(res);
    }

    if (body.provider === "odsay") {
      const key = body.apiKey?.trim() || process.env.ODSAY_API_KEY || "";
      const res = await fetchOdsayTransit({
        apiKey: key,
        sx: Number(body.sx),
        sy: Number(body.sy),
        ex: Number(body.ex),
        ey: Number(body.ey),
      });
      return NextResponse.json(res);
    }

    if (body.provider === "kakao-place") {
      const key = body.apiKey?.trim() || process.env.KAKAO_REST_API_KEY || "";
      const res = await searchKakaoPlace(key, body.query || "");
      return NextResponse.json(res);
    }

    if (body.provider === "kakao-nearby") {
      const key = body.apiKey?.trim() || process.env.KAKAO_REST_API_KEY || "";
      const res = await searchKakaoNearbyChildcare(key, Number(body.lat), Number(body.lng));
      return NextResponse.json(res);
    }

    return NextResponse.json({ ok: false, error: "지원하지 않는 provider입니다." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "API 연동 오류" },
      { status: 500 }
    );
  }
}
