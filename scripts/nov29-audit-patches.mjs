// 2026-11-29 최종 백데이터 전수검증 매물가·평형·매매가능여부 정밀 보정 (33개 단지)
// 네이버부동산·KB시세·국토부 실거래가 교차검증 기준 (현재 매물 호가 우선 원칙)
export const NOV29_AUDIT_PATCHES = {
  // === 1. 실제 매물 호가 >= 14억 또는 매매제한으로 통과 -> 제외 정정 (11개 단지) ===
  "APT-200": {
    // 자양우성 1차: 주력 평형 전용 79.4㎡(29평), 실거래 17~17.5억, 호가 17.0~18.8억 (기존 59㎡ 11억 오류 수정)
    exclusiveAreaM2: 79.4,
    areaDisplay: "79.4㎡ (약 29평형)",
    hasActiveListing: true,
    listingPriceEok: 17.8,
    listingMinEok: 17.0,
    listingMaxEok: 18.8,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 17.3,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 수정: 주력 평형 전용 79㎡(29평형) 매물 호가 17.0~18.8억(대표 17.8억), 실거래 17~17.5억 → 14억 미만 예산초과 제외",
  },
  "APT-197": {
    // 판교 퍼스트힐 푸르지오 84㎡: 실거래 13.85억, 현재 매물 호가 14.0~14.5억
    hasActiveListing: true,
    listingPriceEok: 14.2,
    listingMinEok: 14.0,
    listingMaxEok: 14.5,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 13.85,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 수정: 26-11 실거래 13.85억이나 현재 매물 호가 14.0~14.5억(대표 14.2억, KB 13.5~14.0억) → 호가 기준 14억 미만 초과",
  },
  "APT-198": {
    // 판교 더샵 포레스트 84㎡: KB 일반가 14.0억, 실거래 13.7~14.5억, 현재 매물 호가 14.0~14.8억
    hasActiveListing: true,
    listingPriceEok: 14.4,
    listingMinEok: 14.0,
    listingMaxEok: 14.8,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 13.7,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 수정: KB 일반가 14.0억·실거래 13.7~14.5억, 현재 매물 호가 14.0~14.8억(대표 14.4억) → 호가 기준 14억 미만 초과",
  },
  "APT-039": {
    // 수지파크푸르지오 59㎡: 26-11 실거래 13.8억(15층), 현재 매물 호가 13.8~14.2억 (대표 14.0억)
    hasActiveListing: true,
    listingPriceEok: 14.0,
    listingMinEok: 13.8,
    listingMaxEok: 14.2,
    listingSource: "네이버부동산·당근·리치고",
    lastTradeEok: 13.8,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 수정: 26-11 15층 실거래 13.8억, 현재 매물 호가 13.8~14.2억(대표 14.0억) → 14억 미만 경계 초과(저층 급매 시 재검토)",
  },
  "APT-175": {
    // 판교밸리 제일풍경채 84㎡: 26-11 실거래 13.88억, 현재 매물 호가 14.3~14.8억
    hasActiveListing: true,
    listingPriceEok: 14.5,
    listingMinEok: 14.3,
    listingMaxEok: 14.8,
    listingSource: "네이버부동산·리치고·당근",
    lastTradeEok: 13.88,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 수정: 26-11 실거래 13.88억, 현재 매물 호가 14.3~14.8억(대표 14.5억) → 호가 기준 14억 미만 초과",
  },
  "APT-178": {
    // 서초네이처힐 59㎡: 6단지 중위 실거래 16억대, 저층 일부 13.5억대 혼재 -> 대표 호가 14.5억
    hasActiveListing: true,
    listingPriceEok: 14.5,
    listingMinEok: 13.5,
    listingMaxEok: 16.0,
    listingSource: "네이버부동산·실거래가",
    lastTradeEok: 14.5,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 수정: 6단지 중위 16억대·저층 일부 13억 중반 혼재, 대표 호가 14.5억(13.5~16.0억) → 14억 미만 기준 초과(급매 한정 검토)",
  },
  "APT-180": {
    // 거여 4단지 59㎡: KB 일반가 13.5억, 실거래 13.75억, 현재 호가 14.0~15.0억
    hasActiveListing: true,
    listingPriceEok: 14.3,
    listingMinEok: 14.0,
    listingMaxEok: 15.0,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 13.75,
    lastTradeDate: "2026-06",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 수정: KB 일반 13.5억·실거래 13.75억 대비 현재 매물 호가 14.0~15.0억(대표 14.3억) → 14억 미만 초과",
  },
  "APT-182": {
    // 풍납 현대리버빌 2차 59㎡: 26-10 실거래 13.9억, 현재 호가 13.9~14.2억 (토지거래허가구역)
    hasActiveListing: true,
    listingPriceEok: 14.0,
    listingMinEok: 13.9,
    listingMaxEok: 14.2,
    listingSource: "네이버부동산·실거래가",
    lastTradeEok: 13.9,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 수정: 26-10 59㎡ 실거래 13.9억 급등, 현재 호가 13.9~14.2억(대표 14.0억, 토허제 실거주) → 14억 미만 초과",
  },
  "APT-201": {
    // 구의현대 7단지 59㎡: KB 일반 13.5억, 현재 호가 14.0~14.8억
    hasActiveListing: true,
    listingPriceEok: 14.3,
    listingMinEok: 14.0,
    listingMaxEok: 14.8,
    listingSource: "네이버부동산·KB부동산·리치고",
    lastTradeEok: 13.8,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 수정: KB 일반가 13.5억 대비 현재 매물 호가 14.0~14.8억(대표 14.3억) → 14억 미만 초과",
  },
  "APT-190": {
    // 무지개마을 4단지 주공 58~59㎡: 26중순 실거래 12.5억, 리모델링 진행 중 현재 호가 평균 14.0억대
    hasActiveListing: true,
    listingPriceEok: 14.0,
    listingMinEok: 13.8,
    listingMaxEok: 14.3,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 12.5,
    lastTradeDate: "2026-07",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 수정: 포스코이앤씨 리모델링 기대감으로 매물 평균 호가 14.0억대(13.8~14.3억) 상승 → 14억 미만 경계 초과",
  },
  "APT-223": {
    // 엘리프 성남신촌 59㎡: 2026-05 입주 공공분양, 분양가상한제 전매제한 3년 + 실거주의무 5년 적용 -> 일반 즉시매매 불가
    isImmediateMoveIn: false,
    hasActiveListing: false,
    listingPriceEok: null,
    listingMinEok: null,
    listingMaxEok: null,
    listingSource: "공공분양 규제확인",
    lastTradeEok: 7.8,
    lastTradeDate: "2026-05",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 수정: 2026-05 입주 공공분양(분양가 6.9~7.9억), 전매제한 3년 및 거주의무 5년 적용으로 일반 매매 불가 → 즉시 실거주 제외",
    cons: "공공분양 거주의무 5년·전매제한 3년 적용 단지로 일반 시장 매매 매물 출현 제한",
  },

  // === 2. 통과 단지 최신 매물가 정밀 보정 (하향 6건 / 상향 16건 = 총 22개 단지) ===
  "APT-027": {
    // 성복역 KCC스위첸 84㎡: 기존 11.2억 과대 -> 실거래 9.45억(2층), KB 9.6억, 현재 호가 9.6~10.5억 (대표 9.8억)
    hasActiveListing: true,
    listingPriceEok: 9.8,
    listingMinEok: 9.6,
    listingMaxEok: 10.5,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 9.45,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 하향보정: 26-10 2층 실거래 9.45억·KB 일반 9.6억, 실제 호가 9.6~10.5억(대표 9.8억, 기존 11.2억 과대 수정)",
  },
  "APT-045": {
    // 목련마을 SK 59㎡: 기존 9.8억 과대 -> 26-09 실거래 7.8억, 현재 호가 8.0~9.0억 (대표 8.5억)
    hasActiveListing: true,
    listingPriceEok: 8.5,
    listingMinEok: 8.0,
    listingMaxEok: 9.0,
    listingSource: "네이버부동산·리치고",
    lastTradeEok: 7.8,
    lastTradeDate: "2026-09",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 하향보정: 26-09 실거래 7.8억, 현재 시세·호가 8.0~9.0억(대표 8.5억, 분당 최저가권 유지)",
  },
  "APT-055": {
    // 더샵 보정애비뉴 133㎡: 기존 13.5억 -> 최근 실거래 12.6억, 호가 12.5~13.5억 (대표 12.9억)
    hasActiveListing: true,
    listingPriceEok: 12.9,
    listingMinEok: 12.5,
    listingMaxEok: 13.5,
    listingSource: "네이버부동산·당근",
    lastTradeEok: 12.6,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 하향보정: 1단지 133㎡ 최근 실거래 12.6억, 현재 매물 호가 12.5~13.5억(대표 12.9억)",
  },
  "APT-016": {
    // 무지개마을 12단지 주공뜨란채 59㎡: 기존 12.2억 -> 26-09~10 실거래 10.67~10.9억, KB 일반 11.65억, 호가 11.4~12.5억 (대표 11.8억)
    hasActiveListing: true,
    listingPriceEok: 11.8,
    listingMinEok: 11.4,
    listingMaxEok: 12.5,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 10.9,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 하향보정: 26-10 실거래 10.67~10.9억·KB 일반 11.65억, 현재 호가 11.4~12.5억(대표 11.8억)",
  },
  "APT-021": {
    // 광교더포레스트 84㎡: 기존 10.7억 -> 26-10 15층 실거래 10.3억, 호가 10.3~10.8억 (대표 10.5억)
    hasActiveListing: true,
    listingPriceEok: 10.5,
    listingMinEok: 10.3,
    listingMaxEok: 10.8,
    listingSource: "네이버부동산·리치고",
    lastTradeEok: 10.3,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 보정: 26-10 15층 실거래 10.3억, 현재 매물 호가 10.3~10.8억(대표 10.5억)",
  },
  "APT-007": {
    // 동천역 센트럴아이파크 113㎡: 기존 13.2억 -> 실거래 12.0~12.6억, KB 일반 12.7억·상위 13.2억, 대표 13.0억
    hasActiveListing: true,
    listingPriceEok: 13.0,
    listingMinEok: 12.6,
    listingMaxEok: 13.5,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 12.6,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 보정: 26-11 실거래 12.6억·KB 일반 12.7억/상위 13.2억, 현재 매물 호가 12.6~13.5억(대표 13.0억)",
  },
  "APT-024": {
    // 포레나광교상현 84㎡: 기존 11.8억 -> 26-11 8층 실거래 11.85억, 현재 호가 11.8~12.3억 (대표 12.0억)
    hasActiveListing: true,
    listingPriceEok: 12.0,
    listingMinEok: 11.8,
    listingMaxEok: 12.3,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 11.85,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 상향보정: 26-11 8층 실거래 11.85억 반영, 현재 현장 호가 11.8~12.3억(대표 12.0억)",
  },
  "APT-192": {
    // 광교 호반베르디움 84㎡: 기존 11.0억 -> 호가 10.8~12.0억 (대표 11.4억)
    hasActiveListing: true,
    listingPriceEok: 11.4,
    listingMinEok: 10.8,
    listingMaxEok: 12.0,
    listingSource: "네이버부동산·리치고",
    lastTradeEok: 11.0,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 상향보정: 84㎡ 최근 실거래 10.8~11.9억 분포, 현재 매물 호가 10.8~12.0억(대표 11.4억)",
  },
  "APT-193": {
    // 광교 e편한세상 2차 84㎡: 기존 11.2억 -> 26-10 실거래 11.0~12.0억, 현재 호가 11.5~12.2억 (대표 11.8억)
    hasActiveListing: true,
    listingPriceEok: 11.8,
    listingMinEok: 11.5,
    listingMaxEok: 12.2,
    listingSource: "네이버부동산·리치고·당근",
    lastTradeEok: 11.5,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 상향보정: 26-10 실거래 11.0(4층)~12.0억(6층), 현재 매물 호가 11.5~12.2억(대표 11.8억)",
  },
  "APT-195": {
    // 광교 해모로 84㎡: 기존 8.3억 -> 26-10~11 실거래 8.1~8.4억, 현재 매물 호가 8.5~9.4억 (대표 8.8억)
    hasActiveListing: true,
    listingPriceEok: 8.8,
    listingMinEok: 8.5,
    listingMaxEok: 9.4,
    listingSource: "네이버부동산·KB부동산·당근",
    lastTradeEok: 8.4,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 상향보정: 26-11 실거래 8.1~8.4억, 현재 매물 호가 8.5~9.4억(대표 8.8억)",
  },
  "APT-196": {
    // 광교역 참누리포레스트 59㎡: 26-11 실거래 7.98억, KB 일반 8.15억/상위 8.55억 -> 호가 8.0~8.6억 (대표 8.2억)
    hasActiveListing: true,
    listingPriceEok: 8.2,
    listingMinEok: 8.0,
    listingMaxEok: 8.6,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 7.98,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 보정: 26-11 4층 실거래 7.98억·KB 일반 8.15억, 현재 매물 호가 8.0~8.6억(대표 8.2억)",
  },
  "APT-204": {
    // 흥덕마을 7단지 힐스테이트 84㎡: 기존 9.8억 -> 최고가 10.7억·하반기 10.0억, 현재 호가 10.5~12.0억 (대표 10.8억)
    hasActiveListing: true,
    listingPriceEok: 10.8,
    listingMinEok: 10.5,
    listingMaxEok: 12.0,
    listingSource: "네이버부동산·당근·리치고",
    lastTradeEok: 10.1,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 상향보정: 26년 최고가 10.7억·최근 10억대, 현재 매물 호가 10.5~12.0억(대표 10.8억, 흥덕역 기대감 반영)",
  },
  "APT-205": {
    // 흥덕마을 9단지: 실제 단지명 동원로얄듀크(720세대, 2010년식), 26-10~11 실거래 7.8~8.85억, KB 8.45억, 호가 8.5~9.2억 (대표 8.8억)
    name: "흥덕마을 9단지 동원로얄듀크",
    households: 720,
    completionYear: 2010,
    hasActiveListing: true,
    listingPriceEok: 8.8,
    listingMinEok: 8.5,
    listingMaxEok: 9.2,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 8.85,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 수정: 단지명(동원로얄듀크 720세대) 정정 및 26-11 실거래 7.8~8.85억·KB 8.45억 반영, 호가 8.5~9.2억(대표 8.8억)",
  },
  "APT-208": {
    // 신봉마을 자이 2차 84㎡: 기존 8.0억 -> 실제 거래·호가 8.8~9.4억 (대표 9.1억)
    hasActiveListing: true,
    listingPriceEok: 9.1,
    listingMinEok: 8.8,
    listingMaxEok: 9.4,
    listingSource: "네이버부동산·실거래가",
    lastTradeEok: 9.0,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 상향보정: 1,626세대 대단지 최근 실거래 9.0억 전후, 현재 호가 8.8~9.4억(대표 9.1억)",
  },
  "APT-216": {
    // 의왕 포일숲속마을 4단지 74㎡: 기존 12.0억 -> KB 일반가 12.5억, 매물 호가 11.9~13.2억 (대표 12.6억)
    hasActiveListing: true,
    listingPriceEok: 12.6,
    listingMinEok: 11.9,
    listingMaxEok: 13.2,
    listingSource: "네이버부동산·KB부동산·당근",
    lastTradeEok: 12.4,
    lastTradeDate: "2026-09",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 상향보정: KB 일반가 12.5억 반영, 현재 매물 호가 11.9~13.2억(대표 12.6억)",
  },
  "APT-217": {
    // 의왕 포일숲속마을 5단지 101㎡: 기존 12.5억 -> KB 12.4억, 매물 최저가 12.7억~, 대표 12.9억
    hasActiveListing: true,
    listingPriceEok: 12.9,
    listingMinEok: 12.7,
    listingMaxEok: 13.4,
    listingSource: "네이버부동산·KB부동산·리치고",
    lastTradeEok: 12.49,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 상향보정: 중고층 실거래 12.49억·KB 12.4억, 현재 매물 최저 12.7억~(대표 12.9억)",
  },
  "APT-220": {
    // 평촌 더샵 아이파크 59㎡: 기존 11.3억 -> 26-10 실거래 11.38억, 호가 11.4~12.0억 (대표 11.6억)
    hasActiveListing: true,
    listingPriceEok: 11.6,
    listingMinEok: 11.4,
    listingMaxEok: 12.0,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 11.38,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 상향보정: 26-10 59㎡ 실거래 11.38억, 현재 매물 호가 11.4~12.0억(대표 11.6억)",
  },
  "APT-221": {
    // 관양 현대아파트 84㎡: KB 일반 10.1억, 실거래 9.5~12.0억, 호가 10.3~11.5억 (대표 10.6억), 재건축 진행 유의
    hasActiveListing: true,
    listingPriceEok: 10.6,
    listingMinEok: 10.3,
    listingMaxEok: 11.5,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 10.5,
    lastTradeDate: "2026-10",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 보정: KB 일반 10.1억·실거래 9.5~12.0억, 호가 10.3~11.5억(대표 10.6억, 재건축 사업시행인가 진행 중)",
  },
  "APT-174": {
    // 판교밸리 호반써밋 84㎡: 26-11 실거래 12.5억, KB 일반 13.1억, 현재 호가 13.3~14.0억 (대표 13.6억)
    hasActiveListing: true,
    listingPriceEok: 13.6,
    listingMinEok: 13.3,
    listingMaxEok: 14.0,
    listingSource: "네이버부동산·KB부동산",
    lastTradeEok: 12.5,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 보정: 26-11 실거래 12.5억·KB 일반 13.1억, 현재 매물 호가 13.3~14.0억(대표 13.6억)",
  },
  "APT-176": {
    // 판교밸리 포레자이 59㎡: 26-11 실거래 11.35~11.9억, 현재 호가 11.5~12.0억 (대표 11.7억)
    hasActiveListing: true,
    listingPriceEok: 11.7,
    listingMinEok: 11.5,
    listingMaxEok: 12.0,
    listingSource: "네이버부동산·당근",
    lastTradeEok: 11.6,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 보정: 26-11 실거래 11.35~11.9억, 현재 매물 호가 11.5~12.0억(대표 11.7억)",
  },
  "APT-183": {
    // 사당 경남아너스빌 1차 84㎡: 실거래 13억대, 호가 13.3~13.8억 (대표 13.5억)
    hasActiveListing: true,
    listingPriceEok: 13.5,
    listingMinEok: 13.3,
    listingMaxEok: 13.8,
    listingSource: "네이버부동산·실거래가",
    lastTradeEok: 13.0,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 상향보정: 84㎡ 실거래 13억대, 현재 매물 호가 13.3~13.8억(대표 13.5억)",
  },
  "APT-188": {
    // 상도 삼호아파트 84㎡: 26-11 실거래 12.2억, 현재 매물 호가 12.5~13.0억 (대표 12.7억)
    hasActiveListing: true,
    listingPriceEok: 12.7,
    listingMinEok: 12.5,
    listingMaxEok: 13.0,
    listingSource: "네이버부동산·리치고",
    lastTradeEok: 12.2,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 상향보정: 26-11 84㎡ 실거래 12.2억, 현재 매물 호가 12.5~13.0억(대표 12.7억)",
  },
  "APT-186": {
    // 신대방 우성 1차 66㎡(27평): 26-11 실거래 12.35~13.15억, 현재 호가 12.8~13.5억 (대표 13.1억)
    areaDisplay: "66.0㎡ (약 27평형)",
    hasActiveListing: true,
    listingPriceEok: 13.1,
    listingMinEok: 12.8,
    listingMaxEok: 13.5,
    listingSource: "네이버부동산·집품",
    lastTradeEok: 13.15,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 보정: 26-11 66㎡(27평) 실거래 12.35~13.15억, 현재 매물 호가 12.8~13.5억(대표 13.1억)",
  },
  "APT-189": {
    // 대방 현대홈타운 2차 59㎡: 9층 13.75억 신고가, 현재 호가 13.7~14.2억 (대표 13.9억)
    hasActiveListing: true,
    listingPriceEok: 13.9,
    listingMinEok: 13.7,
    listingMaxEok: 14.2,
    listingSource: "네이버부동산·매경·당근",
    lastTradeEok: 13.75,
    lastTradeDate: "2026-11",
    verifiedDate: "2026-11-29",
    listingNote:
      "2026-11-29 전수검증 보정: 9층 13.75억 신고가 반영, 현재 매물 호가 13.7~14.2억(대표 13.9억, 14억 근접)",
  },
};
