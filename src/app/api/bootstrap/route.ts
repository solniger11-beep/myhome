import { NextResponse } from "next/server";
import { isServerlessReadOnly, loadLocalOverrides, loadSeedData } from "@/lib/storage";

export async function GET() {
  const seed = loadSeedData();
  const overrides = loadLocalOverrides();

  return NextResponse.json({
    seed,
    overrides,
    environment: {
      isServerless: isServerlessReadOnly(),
      hasMolitKey: Boolean(process.env.MOLIT_API_KEY),
      hasOdsayKey: Boolean(process.env.ODSAY_API_KEY),
      hasKakaoKey: Boolean(process.env.KAKAO_REST_API_KEY),
    },
  });
}
