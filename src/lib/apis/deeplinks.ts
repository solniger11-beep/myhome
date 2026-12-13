import { SeedComplex, WorkplacePoint } from "../types";

export interface PortalLink {
  id: string;
  name: string;
  badge: string;
  url: string;
  description: string;
}

export function buildPortalLinks(
  complex: Pick<SeedComplex, "name" | "regionDetail" | "regionMajor" | "lat" | "lng">,
  workplaces: { husband: WorkplacePoint; wife: WorkplacePoint }
): {
  portals: PortalLink[];
  maps: {
    naverHusband: string;
    naverWife: string;
    kakaoMap: string;
  };
} {
  const cleanName = complex.name.replace(/\([^)]*\)/g, "").trim();
  const fullQuery = `${complex.regionDetail || complex.regionMajor} ${cleanName}`.trim();
  const encFull = encodeURIComponent(fullQuery);
  const encName = encodeURIComponent(cleanName);

  const portals: PortalLink[] = [
    {
      id: "naver",
      name: "네이버부동산",
      badge: "최다 실매물",
      url: `https://new.land.naver.com/search?sk=${encFull}`,
      description: "실시간 호가·확인매물 조회",
    },
    {
      id: "kb",
      name: "KB부동산",
      badge: "KB시세·대출",
      url: `https://kbland.kr/map?search=${encName}`,
      description: "주담대 기준 KB시세·매물",
    },
    {
      id: "asil",
      name: "아실",
      badge: "매물증감·최저가",
      url: `https://asil.kr/asil/index.jsp?search=${encName}`,
      description: "매물 수 변화·입주물량 분석",
    },
    {
      id: "hogang",
      name: "호갱노노",
      badge: "리뷰·실거래",
      url: `https://hogangnono.com/search?q=${encFull}`,
      description: "입주민 리뷰·실거래 그래프",
    },
    {
      id: "hanbang",
      name: "한방",
      badge: "중개사협회",
      url: `https://www.karhanbang.com/main/search?keyword=${encName}`,
      description: "개업 공인중개사 실가동 매물",
    },
    {
      id: "bdsplanet",
      name: "부동산플래닛",
      badge: "AI 추정가",
      url: `https://www.bdsplanet.com/map/realprice_map.ytp?search=${encFull}`,
      description: "AI 추정가·건물정보",
    },
    {
      id: "realtxid",
      name: "실거래지도(txid)",
      badge: "좌표 직행",
      url: `https://real.txid.uk/#15.5/${complex.lat}/${complex.lng}`,
      description: "해당 단지 좌표 직행 실거래·시세 지도",
    },
  ];

  const naverHusband = `https://map.naver.com/p/directions/-/${encodeURIComponent(
    workplaces.husband.address
  )}/-/transit?c=13.00,0,0,0,dh&search=${encFull}`;

  const naverWife = `https://map.naver.com/p/directions/-/${encodeURIComponent(
    workplaces.wife.address
  )}/-/transit?c=13.00,0,0,0,dh&search=${encFull}`;

  const kakaoMap = `https://map.kakao.com/link/map/${encName},${complex.lat},${complex.lng}`;

  return {
    portals,
    maps: {
      naverHusband,
      naverWife,
      kakaoMap,
    },
  };
}
