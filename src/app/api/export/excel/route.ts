import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { loadLocalOverrides, loadSeedData } from "@/lib/storage";
import { evaluateAllComplexes } from "@/lib/engine/scoring";
import {
  computeDetailedInspectionStats,
  INSPECTION_CATEGORIES,
  INSPECTION_ITEMS,
} from "@/lib/inspectionChecklist";
import { getVisitReviewSummary } from "@/lib/shareSync";
import { DEFAULT_CRITERIA, FilterCriteria, UserOverridesStore, WorkplacePoint } from "@/lib/types";

function styleHeaderRow(row: ExcelJS.Row) {
  row.height = 30;
  row.eachCell((cell) => {
    cell.font = { name: "맑은 고딕", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A5F" } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: "FFCBD5E1" } },
      bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
      left: { style: "thin", color: { argb: "FFCBD5E1" } },
      right: { style: "thin", color: { argb: "FFCBD5E1" } },
    };
  });
}

function styleDataCell(cell: ExcelJS.Cell, align: "left" | "center" | "right" = "left") {
  cell.font = { name: "맑은 고딕", size: 9.5, color: { argb: "FF1E293B" } };
  cell.alignment = { vertical: "middle", horizontal: align, wrapText: true };
  cell.border = {
    top: { style: "thin", color: { argb: "FFE2E8F0" } },
    bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
    left: { style: "thin", color: { argb: "FFE2E8F0" } },
    right: { style: "thin", color: { argb: "FFE2E8F0" } },
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      criteria?: FilterCriteria;
      overrides?: UserOverridesStore;
      workplaces?: { husband: WorkplacePoint; wife: WorkplacePoint };
    };

    const seed = loadSeedData();
    const overrides = body.overrides || loadLocalOverrides();
    const criteria = { ...DEFAULT_CRITERIA, ...(body.criteria || {}) };
    const workplaces = body.workplaces || seed.defaultWorkplaces;

    const allInputComplexes = [
      ...seed.complexes,
      ...(overrides.customComplexes || []),
    ];
    const { all, passed, best20, best5Regions } = evaluateAllComplexes(
      allInputComplexes,
      overrides,
      criteria,
      workplaces
    );

    const wb = new ExcelJS.Workbook();
    wb.creator = "HomeFinder Live";
    wb.created = new Date();

    // ---------------- SHEET 1: BEST 5 지역 ----------------
    const ws1 = wb.addWorksheet("1_최종요약_BEST5지역", {
      views: [{ state: "frozen", ySplit: 4 }],
    });
    ws1.mergeCells("A1:L1");
    ws1.getCell("A1").value = "HomeFinder Live — 최종 추천 지역 BEST 5 및 조건 요약";
    ws1.getCell("A1").font = { name: "맑은 고딕", size: 14, bold: true, color: { argb: "FFFFFFFF" } };
    ws1.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F294A" } };
    ws1.getCell("A1").alignment = { vertical: "middle", indent: 1 };
    ws1.getRow(1).height = 32;

    ws1.mergeCells("A2:L2");
    ws1.getCell("A2").value = `적용 조건: 예산 ${criteria.budgetMaxEok}억 ${
      criteria.budgetStrictUnder ? "미만" : "이하"
    } | 전용 ${criteria.minAreaM2}~${criteria.maxAreaM2}㎡ | 남편 ≤${
      criteria.maxHusbandCommuteMin
    }분 (${criteria.daycareDropoffTime} 등원/${criteria.daycarePickupTime} 하원) | 아내 ≤${
      criteria.maxWifeCommuteMin
    }분 | 통과 ${passed.length}/${all.length}단지`;
    ws1.getCell("A2").font = { name: "맑은 고딕", size: 9.5, color: { argb: "FF1E3A5F" } };
    ws1.getCell("A2").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEFF6FF" } };
    ws1.getCell("A2").alignment = { vertical: "middle", indent: 1 };
    ws1.getRow(2).height = 24;

    const s1Hdr = ws1.getRow(4);
    s1Hdr.values = [
      "순위",
      "지역명",
      "기준역",
      "통과 단지",
      "BEST20 포함",
      "평균가(억)",
      "최저가(억)",
      "남편 평균(분)",
      "아내 평균(분)",
      "종합점수",
      "대표 단지",
      "선정 요약",
    ];
    styleHeaderRow(s1Hdr);

    best5Regions.forEach((r, idx) => {
      const rowNum = 5 + idx;
      const row = ws1.getRow(rowNum);
      row.values = [
        r.rank,
        r.regionBucket,
        r.stationSummary,
        r.totalPassedCount,
        r.best20Count,
        r.avgPriceEok,
        r.minPriceEok,
        r.avgHusbandMin,
        r.avgWifeMin,
        r.avgTotalScore,
        r.topComplexNames.join(", "),
        r.reason,
      ];
      row.height = 34;
      row.eachCell((cell, colNumber) => {
        styleDataCell(cell, colNumber <= 10 && colNumber !== 2 && colNumber !== 3 ? "center" : "left");
        if (idx === 0) {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFBEB" } };
        }
      });
    });

    if (best5Regions.length > 0) {
      const endRow = 4 + best5Regions.length;
      const sumRow = ws1.getRow(endRow + 1);
      sumRow.values = [
        "평균",
        "BEST 5 요약",
        "-",
        { formula: `SUM(D5:D${endRow})` },
        { formula: `SUM(E5:E${endRow})` },
        { formula: `AVERAGE(F5:F${endRow})` },
        { formula: `MIN(G5:G${endRow})` },
        { formula: `AVERAGE(H5:H${endRow})` },
        { formula: `AVERAGE(I5:I${endRow})` },
        { formula: `AVERAGE(J5:J${endRow})` },
        "-",
        "실시간 필터 기준 자동 집계",
      ];
      sumRow.height = 28;
      sumRow.eachCell((cell, c) => {
        styleDataCell(cell, c <= 10 ? "center" : "left");
        cell.font = { name: "맑은 고딕", size: 9.5, bold: true };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2E8F0" } };
        if (c === 6 || c === 7 || c === 10) cell.numFmt = "0.00";
        if (c === 8 || c === 9) cell.numFmt = "0.0";
      });
    }

    ws1.columns = [
      { width: 7 },
      { width: 24 },
      { width: 22 },
      { width: 11 },
      { width: 12 },
      { width: 12 },
      { width: 12 },
      { width: 13 },
      { width: 13 },
      { width: 11 },
      { width: 32 },
      { width: 40 },
    ];

    // ---------------- SHEET 2: BEST 20 아파트 ----------------
    const ws2 = wb.addWorksheet("2_최종선정_BEST20아파트", {
      views: [{ state: "frozen", xSplit: 3, ySplit: 4 }],
    });
    ws2.mergeCells("A1:P1");
    ws2.getCell("A1").value = `최종 추천 아파트 BEST ${best20.length} (현재매물가 우선 · 매물없음 시 최근실거래가 자동표시)`;
    ws2.getCell("A1").font = { name: "맑은 고딕", size: 14, bold: true, color: { argb: "FFFFFFFF" } };
    ws2.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F294A" } };
    ws2.getCell("A1").alignment = { vertical: "middle", indent: 1 };
    ws2.getRow(1).height = 32;

    ws2.mergeCells("A2:P2");
    ws2.getCell("A2").value = `생성일시: ${new Date().toISOString().slice(0, 10)} | 예산 상한: ${
      criteria.budgetMaxEok
    }억 | 3~4인 전용면적: ${criteria.minAreaM2}㎡ 이상`;
    ws2.getCell("A2").font = { name: "맑은 고딕", size: 9.5, color: { argb: "FF1E3A5F" } };
    ws2.getCell("A2").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEFF6FF" } };
    ws2.getCell("A2").alignment = { vertical: "middle", indent: 1 };
    ws2.getRow(2).height = 24;

    const s2Hdr = ws2.getRow(4);
    s2Hdr.values = [
      "순위",
      "지역명",
      "정확한 아파트명",
      "준공/세대수",
      "전용면적",
      "가격기준구분",
      "검증매매가(억)",
      "예산여유(억)",
      "예산적합성",
      "가격 상세(매물/실거래)",
      "남편 출근(분)",
      "등하원 시뮬레이션",
      "아내 출근(분)",
      "어린이집·초교",
      "종합점수",
      "장점 / 유의사항",
    ];
    styleHeaderRow(s2Hdr);

    best20.forEach((c, idx) => {
      const rowNum = 5 + idx;
      const row = ws2.getRow(rowNum);
      row.values = [
        idx + 1,
        c.regionBucket,
        c.name,
        `${c.completionYear || "-"}년 / ${c.households || "-"}세대`,
        c.areaDisplay,
        c.resolvedPrice.priceType,
        c.resolvedPrice.representativeEok,
        { formula: `${criteria.budgetMaxEok}-G${rowNum}` },
        {
          formula: `IF(G${rowNum}<${criteria.budgetMaxEok},IF(H${rowNum}>=2.5,"적합(여유)",IF(H${rowNum}>=1,"적합(안정)","적합(근접)")),"예산초과")`,
        },
        `[${c.resolvedPrice.sourceLabel}] ${c.resolvedPrice.detailText}`,
        c.husbandCommuteMin,
        `[${c.timeline.riskGrade}] ${c.timeline.summary}`,
        c.wifeCommuteMin,
        c.childcareSchool,
        c.scores.total,
        `장점: ${c.pros} / 유의: ${c.cons}`,
      ];
      row.height = 46;
      row.eachCell((cell, col) => {
        const centerCols = [1, 4, 5, 6, 7, 8, 9, 11, 13, 15];
        styleDataCell(cell, centerCols.includes(col) ? "center" : "left");
        if (col === 7 || col === 8) cell.numFmt = "0.00";
        if (col === 3 || col === 7 || col === 15) {
          cell.font = { name: "맑은 고딕", size: 9.5, bold: true };
        }
        if (idx < 3) {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFBEB" } };
        }
      });
    });

    if (best20.length > 0) {
      const endRow = 4 + best20.length;
      const sumRow = ws2.getRow(endRow + 1);
      sumRow.values = [
        "계",
        "BEST 요약",
        { formula: `COUNTA(C5:C${endRow})&"개 단지"` },
        "-",
        "-",
        "-",
        { formula: `AVERAGE(G5:G${endRow})` },
        { formula: `AVERAGE(H5:H${endRow})` },
        { formula: `COUNTIF(G5:G${endRow},"<${criteria.budgetMaxEok}")&"/${best20.length} 적합"` },
        "-",
        { formula: `AVERAGE(K5:K${endRow})` },
        "-",
        { formula: `AVERAGE(M5:M${endRow})` },
        "-",
        { formula: `AVERAGE(O5:O${endRow})` },
        "-",
      ];
      sumRow.height = 28;
      sumRow.eachCell((cell, c) => {
        styleDataCell(cell, "center");
        cell.font = { name: "맑은 고딕", size: 9.5, bold: true };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2E8F0" } };
        if (c === 7 || c === 8) cell.numFmt = "0.00";
        if (c === 11 || c === 13 || c === 15) cell.numFmt = "0.0";
      });
    }

    ws2.columns = [
      { width: 6 },
      { width: 22 },
      { width: 24 },
      { width: 16 },
      { width: 16 },
      { width: 18 },
      { width: 13 },
      { width: 12 },
      { width: 12 },
      { width: 38 },
      { width: 12 },
      { width: 30 },
      { width: 12 },
      { width: 26 },
      { width: 10 },
      { width: 38 },
    ];

    // ---------------- SHEET 3: 전체 통과 목록 ----------------
    const ws3 = wb.addWorksheet("3_적합후보_전체목록", {
      views: [{ state: "frozen", xSplit: 3, ySplit: 4 }],
    });
    ws3.mergeCells("A1:M1");
    ws3.getCell("A1").value = `현재 조건 통과 전체 아파트 목록 (${passed.length}개 단지)`;
    ws3.getCell("A1").font = { name: "맑은 고딕", size: 13, bold: true, color: { argb: "FFFFFFFF" } };
    ws3.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F294A" } };
    ws3.getCell("A1").alignment = { vertical: "middle", indent: 1 };
    ws3.getRow(1).height = 30;

    const s3Hdr = ws3.getRow(4);
    s3Hdr.values = [
      "순위",
      "지역",
      "아파트명",
      "전용면적",
      "가격기준",
      "대표가(억)",
      "예산여유(억)",
      "남편(분)",
      "아내(분)",
      "등하원등급",
      "종합점수",
      "검증일",
      "가격 상세",
    ];
    styleHeaderRow(s3Hdr);

    passed.forEach((c, idx) => {
      const rowNum = 5 + idx;
      const row = ws3.getRow(rowNum);
      row.values = [
        idx + 1,
        c.regionBucket,
        c.name,
        c.areaDisplay,
        c.resolvedPrice.priceType,
        c.resolvedPrice.representativeEok,
        { formula: `${criteria.budgetMaxEok}-F${rowNum}` },
        c.husbandCommuteMin,
        c.wifeCommuteMin,
        c.timeline.riskGrade,
        c.scores.total,
        c.resolvedPrice.verifiedDate,
        c.resolvedPrice.detailText,
      ];
      row.height = 30;
      row.eachCell((cell, col) => {
        styleDataCell(cell, col <= 12 && col !== 2 && col !== 3 ? "center" : "left");
        if (col === 6 || col === 7) cell.numFmt = "0.00";
      });
    });

    ws3.columns = [
      { width: 7 },
      { width: 22 },
      { width: 24 },
      { width: 16 },
      { width: 18 },
      { width: 12 },
      { width: 12 },
      { width: 10 },
      { width: 10 },
      { width: 12 },
      { width: 10 },
      { width: 13 },
      { width: 42 },
    ];

    // ---------------- SHEET 4: 적용조건 및 제외요약 ----------------
    const ws4 = wb.addWorksheet("4_적용조건_및_제외내역", {
      views: [{ state: "frozen", ySplit: 4 }],
    });
    ws4.mergeCells("A1:E1");
    ws4.getCell("A1").value = `전체 ${all.length}개 중 조건 미달 제외 내역 (${all.length - passed.length}개)`;
    ws4.getCell("A1").font = { name: "맑은 고딕", size: 13, bold: true, color: { argb: "FFFFFFFF" } };
    ws4.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F294A" } };
    ws4.getCell("A1").alignment = { vertical: "middle", indent: 1 };
    ws4.getRow(1).height = 30;

    const s4Hdr = ws4.getRow(4);
    s4Hdr.values = ["지역", "아파트명", "전용면적", "대표가(억)", "제외 사유"];
    styleHeaderRow(s4Hdr);

    const excluded = all.filter((x) => !x.passesAllFilters);
    excluded.forEach((c, idx) => {
      const row = ws4.getRow(5 + idx);
      row.values = [
        c.regionBucket,
        c.name,
        c.areaDisplay,
        c.resolvedPrice.representativeEok,
        c.failReasons.join(" / "),
      ];
      row.height = 24;
      row.eachCell((cell, col) => {
        styleDataCell(cell, col === 3 || col === 4 ? "center" : "left");
        if (col === 4) cell.numFmt = "0.00";
      });
    });

    ws4.columns = [
      { width: 24 },
      { width: 26 },
      { width: 16 },
      { width: 12 },
      { width: 55 },
    ];

    // ---------------- SHEET 5: 임장 체크리스트 (방문 기록 + 24항목 현장점검표) ----------------
    const ws5 = wb.addWorksheet("5_임장_체크리스트", {
      views: [{ state: "frozen", ySplit: 4 }],
    });
    ws5.mergeCells("A1:H1");
    ws5.getCell("A1").value = "현장 임장 체크리스트 — 방문 단지 평가 요약 및 24개 필수 점검표";
    ws5.getCell("A1").font = { name: "맑은 고딕", size: 13, bold: true, color: { argb: "FFFFFFFF" } };
    ws5.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F294A" } };
    ws5.getCell("A1").alignment = { vertical: "middle", indent: 1 };
    ws5.getRow(1).height = 30;

    ws5.mergeCells("A2:H2");
    ws5.getCell("A2").value =
      "맞벌이(남편 광교 등하원 · 아내 순천향대병원 3교대 · 3~4인 가족) 맞춤 현장 임장 점검표 | 웹앱 [임장 체크리스트] 탭에서 단지별 체크 후 재다운로드 시 자동 반영";
    ws5.getCell("A2").font = { name: "맑은 고딕", size: 9.5, color: { argb: "FF1E3A5F" } };
    ws5.getCell("A2").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEFF6FF" } };
    ws5.getCell("A2").alignment = { vertical: "middle", indent: 1 };
    ws5.getRow(2).height = 24;

    const visitReviews = overrides.visitReviews || {};
    const complexMap = new Map(all.map((c) => [c.id, c]));
    const visitedEntries = Object.entries(visitReviews)
      .map(([id, rev]) => ({
        complex: complexMap.get(id),
        review: rev,
        stats: computeDetailedInspectionStats(rev),
        legacy: getVisitReviewSummary(rev),
      }))
      .filter((x) => x.complex && x.stats.isStarted);

    let cursorRow = 4;
    if (visitedEntries.length > 0) {
      const vHdr = ws5.getRow(cursorRow);
      vHdr.values = [
        "단지명",
        "지역",
        "임장일",
        "현장실매물가(억)",
        "점검항목",
        "임장점수",
        "부부별점(남/아)",
        "현장 종합 소감",
      ];
      styleHeaderRow(vHdr);
      cursorRow++;

      for (const entry of visitedEntries) {
        const c = entry.complex!;
        const r = entry.review;
        const row = ws5.getRow(cursorRow);
        row.values = [
          c.name,
          c.regionBucket,
          r.visitDate || "-",
          r.fieldPriceEok ?? c.resolvedPrice.representativeEok,
          `${entry.stats.checkedItems}/${entry.stats.totalItems} (양호${entry.stats.goodCount}/주의${entry.stats.warnCount}/아쉬움${entry.stats.badCount})`,
          entry.stats.score ?? "-",
          `남 ${r.husbandRating || "-"} / 아 ${r.wifeRating || "-"} (평균 ${entry.legacy.avgRating ?? "-"})`,
          r.visitMemo || "-",
        ];
        row.height = 28;
        row.eachCell((cell, col) => {
          styleDataCell(cell, col >= 3 && col <= 7 ? "center" : "left");
          if (col === 4 && typeof cell.value === "number") cell.numFmt = "0.00";
        });
        cursorRow++;
      }
      cursorRow += 2;
    }

    // Printable 24-item field inspection template (with first visited complex status if any)
    const tplTitleRow = ws5.getRow(cursorRow);
    ws5.mergeCells(`A${cursorRow}:H${cursorRow}`);
    tplTitleRow.getCell(1).value = "현장 임장 필수 24개 체크리스트 (출력·모바일 지참용)";
    tplTitleRow.getCell(1).font = { name: "맑은 고딕", size: 11, bold: true, color: { argb: "FF0F294A" } };
    tplTitleRow.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2E8F0" } };
    tplTitleRow.height = 26;
    cursorRow++;

    const tplHdr = ws5.getRow(cursorRow);
    tplHdr.values = [
      "번호",
      "카테고리",
      "핵심 점검 항목",
      "현장 확인 포인트 (체크 팁)",
      "양호(✓)",
      "주의(△)",
      "아쉬움(✕)",
      "현장 메모",
    ];
    styleHeaderRow(tplHdr);
    cursorRow++;

    const catMap = new Map(INSPECTION_CATEGORIES.map((c) => [c.id, c.title]));
    INSPECTION_ITEMS.forEach((item, idx) => {
      const row = ws5.getRow(cursorRow);
      row.values = [
        idx + 1,
        catMap.get(item.categoryId) || item.categoryId,
        item.label,
        item.tip,
        "□",
        "□",
        "□",
        "",
      ];
      row.height = 28;
      row.eachCell((cell, col) => {
        styleDataCell(cell, col === 1 || (col >= 5 && col <= 7) ? "center" : "left");
      });
      cursorRow++;
    });

    ws5.columns = [
      { width: 22 },
      { width: 24 },
      { width: 32 },
      { width: 46 },
      { width: 10 },
      { width: 10 },
      { width: 11 },
      { width: 32 },
    ];

    const buffer = await wb.xlsx.writeBuffer();
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const fileName = encodeURIComponent(`HomeFinder_BEST5지역_BEST20아파트_${today}.xlsx`);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename*=UTF-8''${fileName}`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "엑셀 생성 오류" },
      { status: 500 }
    );
  }
}
