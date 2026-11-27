/**
 * 카카오 디벨로퍼스 로컬 API (일 10만건 무료)
 * - 주소/키워드 좌표 검색 + 반경 내 어린이집(PS3)·학교(SC4)·지하철역(SW8) 조회
 */
export interface KakaoPlace {
  name: string;
  address: string;
  lat: number;
  lng: number;
  distanceM?: number;
}

export async function searchKakaoPlace(
  apiKey: string,
  query: string
): Promise<{ ok: boolean; places: KakaoPlace[]; error?: string }> {
  if (!apiKey) {
    return { ok: false, places: [], error: "KAKAO_REST_API_KEY가 설정되지 않았습니다." };
  }
  const url = `https://dapi.kakao.com/v2/local/search/keyword.json?query=${encodeURIComponent(
    query
  )}&size=5`;
  try {
    const res = await fetch(url, {
      headers: { Authorization: `KakaoAK ${apiKey}` },
      cache: "no-store",
    });
    if (!res.ok) {
      return { ok: false, places: [], error: `카카오 API 오류 (${res.status})` };
    }
    const json = (await res.json()) as {
      documents?: Array<{
        place_name: string;
        road_address_name: string;
        address_name: string;
        y: string;
        x: string;
      }>;
    };
    const places = (json.documents || []).map((d) => ({
      name: d.place_name,
      address: d.road_address_name || d.address_name,
      lat: Number(d.y),
      lng: Number(d.x),
    }));
    return { ok: true, places };
  } catch (err) {
    return {
      ok: false,
      places: [],
      error: err instanceof Error ? err.message : "카카오 로컬 API 호출 실패",
    };
  }
}

export async function searchKakaoNearbyChildcare(
  apiKey: string,
  lat: number,
  lng: number,
  radiusM = 800
): Promise<{
  ok: boolean;
  daycares: KakaoPlace[];
  schools: KakaoPlace[];
  stations: KakaoPlace[];
  error?: string;
}> {
  if (!apiKey) {
    return {
      ok: false,
      daycares: [],
      schools: [],
      stations: [],
      error: "KAKAO_REST_API_KEY가 설정되지 않았습니다.",
    };
  }

  async function byCategory(code: string) {
    const url = `https://dapi.kakao.com/v2/local/search/category.json?category_group_code=${code}&x=${lng}&y=${lat}&radius=${radiusM}&sort=distance&size=5`;
    const res = await fetch(url, {
      headers: { Authorization: `KakaoAK ${apiKey}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      documents?: Array<{
        place_name: string;
        road_address_name: string;
        address_name: string;
        y: string;
        x: string;
        distance: string;
      }>;
    };
    return (json.documents || []).map((d) => ({
      name: d.place_name,
      address: d.road_address_name || d.address_name,
      lat: Number(d.y),
      lng: Number(d.x),
      distanceM: Number(d.distance),
    }));
  }

  try {
    const [daycares, schools, stations] = await Promise.all([
      byCategory("PS3"),
      byCategory("SC4"),
      byCategory("SW8"),
    ]);
    return { ok: true, daycares, schools, stations };
  } catch (err) {
    return {
      ok: false,
      daycares: [],
      schools: [],
      stations: [],
      error: err instanceof Error ? err.message : "카카오 주변시설 조회 실패",
    };
  }
}
