// 2026-12-12 정기 매물가·실거래가 업데이트 (2026-11-29 대비 13일 경과분 22개 핵심·경계 단지 갱신)
// 네이버부동산·KB시세·국토부 11월 말~12월 초 실거래가 교차검증 기준 (현재 매물 호가 우선 원칙)
export const DEC12_PRICE_UPDATES = {
  "APT-192": {
    expectedName: "광교 호반베르디움",
    // 원천동 가람마을 광교호반베르디움: 84㎡는 15.0~15.5억(예산초과), 14억 미만 해당 평형은 전용 59㎡(24평형)
    // 2026-11 59㎡ 실거래 12.3~13.02억, 현재 매물 호가 12.5~13.7억 (대표 13.0억)
    exclusiveAreaM2: 59.9,
    areaDisplay: "59.9㎡ (약 24평형)",
    hasActiveListing: true,
    listingPriceEok: 13.0,
    listingMinEok: 12.5,
    listingMaxEok: 13.7,
    listingSource: "네이버부동산·실거래가",
    lastTradeEok: 13.02,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 84㎡는 15억+ 예산초과 → 14억 미만 해당 평형 59㎡(24평형) 기준 정정 (26-11 실거래 12.3~13.02억, 현재 호가 12.5~13.7억·대표 13.0억)",
  },
  "APT-193": {
    expectedName: "광교 e편한세상 2차",
    // 웰빙타운 광교2차e편한세상 84㎡: KB 일반 11.75억, 12월 현재 네이버 매물 호가 12.0~13.5억 (대표 12.4억)
    hasActiveListing: true,
    listingPriceEok: 12.4,
    listingMinEok: 12.0,
    listingMaxEok: 13.5,
    listingSource: "네이버부동산·KB부동산·리치고",
    lastTradeEok: 11.9,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 84㎡ KB 일반가 11.75억·실거래 11.0~11.9억, 12월 매물 호가 12.0~13.5억 상승 반영(대표 12.4억)",
  },
  "APT-194": {
    expectedName: "광교 한양수자인",
    // 웰빙타운 광교한양수자인 84㎡: 10월 말 5층 실거래 11.2억, 12월 최저 매물 호가 11.5억~ (대표 11.7억)
    hasActiveListing: true,
    listingPriceEok: 11.7,
    listingMinEok: 11.5,
    listingMaxEok: 12.2,
    listingSource: "네이버부동산·KB부동산·리치고",
    lastTradeEok: 11.2,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 26-10-29 5층 실거래 11.2억, 12월 최저 호가 11.5억~12.2억(대표 11.7억)",
  },
  "APT-195": {
    expectedName: "광교 해모로",
    // 웰빙타운 LH해모로 84㎡: 26-11 최고 9.0억 실거래 갱신, 저층 급매 8.2억~로열 9.2억 (대표 8.7억)
    hasActiveListing: true,
    listingPriceEok: 8.7,
    listingMinEok: 8.2,
    listingMaxEok: 9.2,
    listingSource: "네이버부동산·리치고·R114",
    lastTradeEok: 9.0,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 26-11 하순 실거래 최고 9.0억(8.1~9.0억), 12월 최저 호가 8.2억~로열 9.2억(대표 8.7억)",
  },
  "APT-012": {
    expectedName: "광교더포레스트",
    // 광교더포레스트 84㎡: 최근 실거래 9.9~10.4억, 12월 호가 10.2~11.0억 (대표 10.5억 유지, 기준일 갱신)
    hasActiveListing: true,
    listingPriceEok: 10.5,
    listingMinEok: 10.2,
    listingMaxEok: 11.0,
    listingSource: "네이버부동산·당근",
    lastTradeEok: 10.4,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 재확인: 84㎡ 최근 실거래 9.9~10.4억, 12월 현재 호가 10.2~11.0억(대표 10.5억 안정 유지)",
  },
  "APT-011": {
    expectedName: "포레나광교상현",
    // 포레나광교상현 84㎡: 직전 실거래 12.2억 신고가, 12월 호가 11.8~12.6억 (대표 12.2억)
    hasActiveListing: true,
    listingPriceEok: 12.2,
    listingMinEok: 11.8,
    listingMaxEok: 12.6,
    listingSource: "네이버부동산·리치고·당근",
    lastTradeEok: 12.2,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 84㎡ 직전 실거래 12.2억 강세 반영, 12월 현재 호가 11.8~12.6억(대표 12.2억)",
  },
  "APT-010": {
    expectedName: "만현마을 1단지 롯데캐슬",
    // 만현마을 1단지 롯데캐슬 84㎡: 실거래 10.5억, 12월 호가 10.5~11.8억 (대표 11.0억)
    hasActiveListing: true,
    listingPriceEok: 11.0,
    listingMinEok: 10.5,
    listingMaxEok: 11.8,
    listingSource: "네이버부동산·당근·R114",
    lastTradeEok: 10.5,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 84㎡ 최근 실거래 10.5억, 12월 현재 호가 10.5~11.8억(대표 11.0억)",
  },
  "APT-021": {
    expectedName: "상현마을 현대성우 1차",
    // 상현마을 현대성우 1차 84㎡: 26-11 3층 실거래 10.4억 상승, 12월 호가 10.4~11.0억 (대표 10.6억)
    hasActiveListing: true,
    listingPriceEok: 10.6,
    listingMinEok: 10.4,
    listingMaxEok: 11.0,
    listingSource: "네이버부동산·R114·당근",
    lastTradeEok: 10.4,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 26-11 3층 실거래 10.4억 상승, 12월 현재 호가 10.4~11.0억(대표 10.6억)",
  },
  "APT-009": {
    expectedName: "성복역아이파크",
    // 성복역아이파크 84㎡: 최근 실거래 11.2억 전후, 12월 호가 11.2~12.0억 (대표 11.5억)
    hasActiveListing: true,
    listingPriceEok: 11.5,
    listingMinEok: 11.2,
    listingMaxEok: 12.0,
    listingSource: "네이버부동산·당근",
    lastTradeEok: 11.2,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 84㎡ 최근 실거래 11.2억 전후, 12월 현재 호가 11.2~12.0억(대표 11.5억)",
  },
  "APT-026": {
    expectedName: "성복역 서희스타힐스",
    // 성복역 서희스타힐스 84㎡: 26-11 실거래 9.45억 신고가, 12월 호가 9.3~10.0억 (대표 9.6억)
    hasActiveListing: true,
    listingPriceEok: 9.6,
    listingMinEok: 9.3,
    listingMaxEok: 10.0,
    listingSource: "네이버부동산·실거래가",
    lastTradeEok: 9.45,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 26-11 84㎡ 실거래 9.45억 신고가 반영, 12월 호가 9.3~10.0억(대표 9.6억)",
  },
  "APT-002": {
    expectedName: "동천디이스트",
    // 동천디이스트 84㎡: 26-11-28 18층 실거래 13.25억, 12월 호가 12.5~13.5억 (대표 13.2억)
    hasActiveListing: true,
    listingPriceEok: 13.2,
    listingMinEok: 12.5,
    listingMaxEok: 13.5,
    listingSource: "네이버부동산·R114·리치고",
    lastTradeEok: 13.25,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 26-11-28 18층 실거래 13.25억 반영, 12월 호가 12.5~13.5억(대표 13.2억)",
  },
  "APT-003": {
    expectedName: "래미안이스트팰리스 3단지",
    // 래미안이스트팰리스 3단지 84㎡: 26-12-05 6층 실거래 13.3억, 12월 KB/매물평균 13.3~13.8억 (대표 13.5억)
    hasActiveListing: true,
    listingPriceEok: 13.5,
    listingMinEok: 13.3,
    listingMaxEok: 13.8,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 13.3,
    lastTradeDate: "2026-12",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 26-12-05 6층 실거래 13.3억, 12월 매물 호가 13.3~13.8억(대표 13.5억)",
  },
  "APT-004": {
    expectedName: "동천마을 현대홈타운 2차",
    // 동천마을 현대홈타운 2차 84㎡: 26-11-24 4층 실거래 11.8억, KB 일반 12.0억·매물평균 12.6억 (대표 12.4억)
    hasActiveListing: true,
    listingPriceEok: 12.4,
    listingMinEok: 12.0,
    listingMaxEok: 12.8,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 11.8,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 26-11-24 4층 실거래 11.8억·KB 일반 12.0억·매물평균 12.6억, 대표 호가 12.4억(12.0~12.8억)",
  },
  "APT-037": {
    expectedName: "신정마을 9단지",
    // 신정마을 9단지 59㎡: 최근 실거래 11.0~12.9억, KB 일반 11.1억, 로열 호가 12억대+ (대표 12.5억)
    hasActiveListing: true,
    listingPriceEok: 12.5,
    listingMinEok: 11.5,
    listingMaxEok: 13.0,
    listingSource: "네이버부동산·KB부동산·R114",
    lastTradeEok: 12.5,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 59㎡ 최근 실거래 11.0~12.9억·KB 일반 11.1억, 12월 호가 11.5~13.0억(대표 12.5억)",
  },
  "APT-019": {
    expectedName: "새터마을 죽전힐스테이트",
    // 새터마을 죽전힐스테이트 84㎡: 11월 말~12월 초 실거래 9.0~9.5억, KB 일반 9.1억 (대표 9.3억)
    hasActiveListing: true,
    listingPriceEok: 9.3,
    listingMinEok: 9.0,
    listingMaxEok: 9.6,
    listingSource: "네이버부동산·KB부동산·R114",
    lastTradeEok: 9.3,
    lastTradeDate: "2026-12",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 11월 말~12월 초 84㎡ 실거래 9.0~9.5억·KB 일반 9.1억, 12월 호가 9.0~9.6억(대표 9.3억)",
  },
  "APT-209": {
    expectedName: "신봉마을 LG자이 1차",
    // 신봉마을 LG자이 1차: 주력 전용 83㎡(33평형) 26-11 중순 10.1억 / 12월 초 9.7억 실거래, KB 일반 9.45억, 호가 9.6~10.5억
    exclusiveAreaM2: 83.9,
    areaDisplay: "83.9㎡ (약 33평형)",
    hasActiveListing: true,
    listingPriceEok: 9.9,
    listingMinEok: 9.6,
    listingMaxEok: 10.5,
    listingSource: "네이버부동산·KB부동산·당근",
    lastTradeEok: 9.7,
    lastTradeDate: "2026-12",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 주력 전용 83㎡(33평형) 기준 26-11 10.1억·26-12 초 9.7억 실거래, KB 일반 9.45억, 12월 호가 9.6~10.5억(대표 9.9억)",
  },
  "APT-204": {
    expectedName: "흥덕마을 7단지 힐스테이트",
    // 흥덕마을 7단지 힐스테이트 84㎡: 10월 실거래 10.06억, KB 일반 10.0~10.2억, 12월 호가 10.2~11.2억 (대표 10.5억)
    hasActiveListing: true,
    listingPriceEok: 10.5,
    listingMinEok: 10.2,
    listingMaxEok: 11.2,
    listingSource: "네이버부동산·KB부동산·당근",
    lastTradeEok: 10.06,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 84㎡ 실거래 10.06억·KB 일반 10.0~10.2억, 12월 매물 호가 10.2~11.2억(대표 10.5억)",
  },
  "APT-205": {
    expectedName: "동원로얄듀크",
    // 공식 단지명: 흥덕마을 10단지 동원로얄듀크 (720세대, 2010년식), 26-11 실거래 8.85억, KB 8.45억
    name: "흥덕마을 10단지 동원로얄듀크",
    hasActiveListing: true,
    listingPriceEok: 8.8,
    listingMinEok: 8.5,
    listingMaxEok: 9.1,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 8.85,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 공식 단지명(10단지 동원로얄듀크 720세대) 정정, 26-11 실거래 8.85억·KB 8.45억, 12월 호가 8.5~9.1억(대표 8.8억)",
  },
  "APT-177": {
    expectedName: "판교밸리 자이",
    // 판교밸리 자이 (1~3단지) 전용 60㎡: 하반기 실거래 12.4억, KB 일반 11.85억, 12월 호가 12.0~12.8억 (대표 12.4억)
    hasActiveListing: true,
    listingPriceEok: 12.4,
    listingMinEok: 12.0,
    listingMaxEok: 12.8,
    listingSource: "네이버부동산·KB부동산·R114",
    lastTradeEok: 12.4,
    lastTradeDate: "2026-09",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 전용 60㎡(26평) 하반기 실거래 12.4억·KB 일반 11.85억 반영, 12월 호가 12.0~12.8억(대표 12.4억)",
  },
  "APT-158": {
    expectedName: "관악드림타운",
    // 관악드림타운 84㎡: 26-11 3층 실거래 13.4억 신고가, 하반기 중간값 12.99억, 12월 호가 12.3~13.8억 (대표 13.3억)
    hasActiveListing: true,
    listingPriceEok: 13.3,
    listingMinEok: 12.3,
    listingMaxEok: 13.8,
    listingSource: "네이버부동산·리치고·당근",
    lastTradeEok: 13.4,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 26-11 3층 실거래 13.4억 신고가 반영, 12월 저층 최저 12.3억~로열 13.8억(대표 13.3억)",
  },
  "APT-159": {
    expectedName: "성현동아",
    // 성현동아 84㎡: 26-11-10 9층 실거래 12.3억, KB 일반 12.3억·상위 12.8억, 12월 호가 12.3~13.2억 (대표 12.7억)
    hasActiveListing: true,
    listingPriceEok: 12.7,
    listingMinEok: 12.3,
    listingMaxEok: 13.2,
    listingSource: "네이버부동산·KB부동산·R114",
    lastTradeEok: 12.3,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 26-11-10 9층 실거래 12.3억·KB 일반 12.3억/상위 12.8억, 12월 호가 12.3~13.2억(대표 12.7억)",
  },
  "APT-161": {
    expectedName: "관악푸르지오",
    // 관악푸르지오 84㎡: 59㎡ 26-11 12.3억, 84㎡ 12월 호가 13.2~14.0억 (대표 13.6억)
    hasActiveListing: true,
    listingPriceEok: 13.6,
    listingMinEok: 13.2,
    listingMaxEok: 14.0,
    listingSource: "네이버부동산·리치고",
    lastTradeEok: 13.4,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-12",
    listingNote:
      "2026-12-12 갱신: 59㎡ 11월 12.3억 거래, 84㎡ 12월 현재 호가 13.2~14.0억(대표 13.6억)",
  },
  "APT-160": {
    expectedName: "관악벽산블루밍 1차",
    // 봉천동 2,105세대 대단지: 84㎡ 26-11 17층 실거래 13.0억, 저층 11.2억~중고층 13.0억 (대표 12.8억), 강남순환로 광교 60분 보정
    exclusiveAreaM2: 84.99,
    areaDisplay: "84.9㎡ (약 33평형)",
    hasActiveListing: true,
    listingPriceEok: 12.8,
    listingMinEok: 11.2,
    listingMaxEok: 13.2,
    listingSource: "네이버부동산·KB부동산·리치고",
    lastTradeEok: 13.0,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-13",
    husbandCommuteMin: 60,
    listingNote:
      "2026-12-13 서울보강: 2,105세대 대단지 84㎡ 26-11 17층 실거래 13.0억, 저층 11.2억~중고층 13.2억(대표 12.8억, 강남순환로 광교 60분)",
  },
  "APT-168": {
    expectedName: "거여1단지",
    // 송파구 거여동 1,004세대: 59㎡ 12월 호가 12.8~13.6억 (대표 13.3억), 남편 광교 60분 턱걸이(송파IC·용서고속)
    hasActiveListing: true,
    listingPriceEok: 13.3,
    listingMinEok: 12.8,
    listingMaxEok: 13.6,
    listingSource: "네이버부동산·실거래가",
    lastTradeEok: 13.1,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-12-13",
    husbandCommuteMin: 60,
    wifeCommuteMin: 48,
    listingNote:
      "2026-12-13 서울동쪽보강: 송파구 1,004세대 59㎡ 12월 호가 12.8~13.6억(대표 13.3억), 송파IC·용서고속 광교 60분 경계",
  },
};
