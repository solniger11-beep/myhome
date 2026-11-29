"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import { EvaluatedComplex, FavoriteMeta, WorkplacePoint } from "@/lib/types";
import { getMidpoint } from "@/lib/engine/commuteSimulator";

interface Props {
  complexes: EvaluatedComplex[];
  best20Ids: Set<string>;
  favoriteIds: Set<string>;
  favoriteMeta: Record<string, FavoriteMeta>;
  selectedId: string | null;
  activeRegionFilter: string;
  onlyBest20OnMap: boolean;
  onlyFavoritesOnMap: boolean;
  onlyCompareOnMap: boolean;
  focusComplexId: string | null;
  workplaces: { husband: WorkplacePoint; wife: WorkplacePoint };
  onSelect: (complex: EvaluatedComplex) => void;
  onResetMapFilter: () => void;
  onToggleBest20OnMap: () => void;
  onToggleFavoritesOnMap: () => void;
}

export default function MapView({
  complexes,
  best20Ids,
  favoriteIds,
  favoriteMeta,
  selectedId,
  activeRegionFilter,
  onlyBest20OnMap,
  onlyFavoritesOnMap,
  onlyCompareOnMap,
  focusComplexId,
  workplaces,
  onSelect,
  onResetMapFilter,
  onToggleBest20OnMap,
  onToggleFavoritesOnMap,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Map<string, L.Layer>>(new Map());
  const prevViewKeyRef = useRef<string>("");

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const mid = getMidpoint(workplaces.husband, workplaces.wife);
    const map = L.map(containerRef.current, {
      center: [mid.lat, mid.lng],
      zoom: 11,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      markerMapRef.current.clear();
    };
  }, [workplaces.husband, workplaces.wife]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerRef.current;
    if (!map || !group) return;
    group.clearLayers();
    markerMapRef.current.clear();

    const mid = getMidpoint(workplaces.husband, workplaces.wife);

    // Midpoint corridor circle (8.5km)
    L.circle([mid.lat, mid.lng], {
      radius: 8500,
      color: "#6366f1",
      weight: 1.5,
      dashArray: "6 6",
      fillColor: "#6366f1",
      fillOpacity: 0.06,
    })
      .bindTooltip("부부 직선거리 중간지점 (반경 8.5km)", { sticky: true })
      .addTo(group);

    // Straight line connecting workplaces
    L.polyline(
      [
        [workplaces.husband.lat, workplaces.husband.lng],
        [workplaces.wife.lat, workplaces.wife.lng],
      ],
      { color: "#94a3b8", weight: 1.5, dashArray: "4 6" }
    ).addTo(group);

    // Workplace markers
    const makeBadgeIcon = (label: string, bg: string) =>
      L.divIcon({
        className: "",
        html: `<div style="background:${bg};color:#fff;padding:4px 8px;border-radius:999px;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.28);border:2px solid #fff;">${label}</div>`,
        iconSize: [120, 26],
        iconAnchor: [60, 13],
      });

    L.marker([workplaces.husband.lat, workplaces.husband.lng], {
      icon: makeBadgeIcon("남편: 광교 SK VIEW", "#1d4ed8"),
    }).addTo(group);

    L.marker([workplaces.wife.lat, workplaces.wife.lng], {
      icon: makeBadgeIcon("아내: 순천향대병원", "#be123c"),
    }).addTo(group);

    // Render regular complexes first, favorites on top so ★ markers never get buried
    const sortedForRender = [...complexes].sort((a, b) => {
      const fa = favoriteIds.has(a.id) ? 1 : 0;
      const fb = favoriteIds.has(b.id) ? 1 : 0;
      return fa - fb;
    });

    for (const c of sortedForRender) {
      const isBest20 = best20Ids.has(c.id);
      const isFav = favoriteIds.has(c.id);
      const isSelected = c.id === selectedId || c.id === focusComplexId;
      const favMeta = favoriteMeta[c.id];

      let fillColor = "#2563eb"; // 적합(안정)
      if (!c.passesAllFilters) fillColor = "#64748b";
      else if (c.resolvedPrice.budgetFit === "적합(여유)") fillColor = "#059669";
      else if (c.resolvedPrice.budgetFit === "적합(근접)") fillColor = "#d97706";
      else if (c.resolvedPrice.budgetFit === "예산초과") fillColor = "#dc2626";

      const tooltipHtml = `<div style="font-size:12px;line-height:1.45;">
        <strong>${isFav ? "★ " : ""}${c.rank ? `#${c.rank} ` : ""}${c.name}</strong>${
          isFav && favMeta?.status ? ` <span style="color:#b45309;font-weight:700;">[${favMeta.status}]</span>` : ""
        }<br/>
        ${c.regionBucket}<br/>
        ${c.resolvedPrice.representativeEok}억 (${c.resolvedPrice.priceType}) · ${c.exclusiveAreaM2}㎡<br/>
        남편 ${c.husbandCommuteMin}분 / 아내 ${c.wifeCommuteMin}분 · 점수 ${c.scores.total}${
          isFav && favMeta?.memo ? `<br/><span style="color:#475569;">메모: ${favMeta.memo}</span>` : ""
        }${
          !c.passesAllFilters
            ? `<br/><span style="color:#dc2626;font-weight:700;">※ 현재 필터 미달: ${c.failReasons.join(", ")}</span>`
            : ""
        }
      </div>`;

      if (isFav) {
        const starBg = isSelected ? "#0f172a" : "#f59e0b";
        const starBorder = isSelected ? "#f59e0b" : "#ffffff";
        const size = isSelected ? 28 : 24;
        const favIcon = L.divIcon({
          className: "",
          html: `<div style="width:${size}px;height:${size}px;border-radius:999px;background:${starBg};border:2.5px solid ${starBorder};color:#fff;display:flex;align-items:center;justify-content:center;font-size:${isSelected ? 14 : 12}px;font-weight:900;box-shadow:0 2px 8px rgba(0,0,0,0.35);">★</div>`,
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        });
        const marker = L.marker([c.lat, c.lng], {
          icon: favIcon,
          zIndexOffset: isSelected ? 900 : 500,
        });
        marker.bindTooltip(tooltipHtml, { direction: "top", offset: [0, -12] });
        marker.on("click", () => onSelect(c));
        marker.addTo(group);
        markerMapRef.current.set(c.id, marker);
      } else {
        const marker = L.circleMarker([c.lat, c.lng], {
          radius: isSelected ? 11 : isBest20 ? 8.5 : 6.5,
          color: isSelected ? "#0f172a" : isBest20 ? "#f59e0b" : "#ffffff",
          weight: isSelected ? 3.5 : isBest20 ? 2.5 : 1.5,
          fillColor,
          fillOpacity: isSelected ? 1 : isBest20 ? 0.94 : 0.78,
        });
        marker.bindTooltip(tooltipHtml, { direction: "top", offset: [0, -6] });
        marker.on("click", () => onSelect(c));
        marker.addTo(group);
        markerMapRef.current.set(c.id, marker);
      }
    }

    // Auto-zoom when region filter, BEST20 mode, Favorites mode, Compare mode, or focused complex changes
    const viewKey = `${activeRegionFilter}|${onlyBest20OnMap}|${onlyFavoritesOnMap}|${onlyCompareOnMap}|${focusComplexId || ""}|${complexes.length}`;
    if (viewKey !== prevViewKeyRef.current) {
      prevViewKeyRef.current = viewKey;

      if (focusComplexId) {
        const target = complexes.find((x) => x.id === focusComplexId);
        if (target) {
          map.flyTo([target.lat, target.lng], 14, { duration: 0.55 });
          const m = markerMapRef.current.get(target.id);
          if (m && "openTooltip" in m) {
            (m as L.Marker).openTooltip();
          }
          return;
        }
      }

      if (
        (activeRegionFilter || onlyBest20OnMap || onlyFavoritesOnMap || onlyCompareOnMap) &&
        complexes.length > 0
      ) {
        if (complexes.length === 1) {
          map.flyTo([complexes[0].lat, complexes[0].lng], 14, { duration: 0.55 });
        } else {
          const bounds = L.latLngBounds(
            complexes.map((c) => [c.lat, c.lng] as [number, number])
          );
          map.fitBounds(bounds, { padding: [52, 52], maxZoom: 14, animate: true });
        }
      } else if (!activeRegionFilter && !onlyBest20OnMap && !onlyFavoritesOnMap && !onlyCompareOnMap) {
        map.flyTo([mid.lat, mid.lng], 11, { duration: 0.5 });
      }
    }
  }, [
    complexes,
    best20Ids,
    favoriteIds,
    favoriteMeta,
    selectedId,
    activeRegionFilter,
    onlyBest20OnMap,
    onlyFavoritesOnMap,
    onlyCompareOnMap,
    focusComplexId,
    workplaces,
    onSelect,
  ]);

  const activeModeLabel = onlyCompareOnMap
    ? "비교함"
    : onlyFavoritesOnMap
      ? "★ 즐겨찾기"
      : activeRegionFilter || (onlyBest20OnMap ? "BEST 20" : "");

  return (
    <div className="relative w-full h-[480px] rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100">
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-right floating active map filter controls */}
      <div className="absolute top-3 right-3 z-[400] flex flex-wrap items-center justify-end gap-1.5 max-w-[88%]">
        <button
          type="button"
          onClick={onToggleFavoritesOnMap}
          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold shadow border backdrop-blur cursor-pointer transition ${
            onlyFavoritesOnMap
              ? "bg-amber-500 text-white border-amber-600"
              : "bg-white/95 text-amber-800 border-amber-200 hover:bg-amber-50"
          }`}
        >
          {onlyFavoritesOnMap
            ? `★ 즐겨찾기만 표시 중 (${favoriteIds.size})`
            : `★ 즐겨찾기만 (${favoriteIds.size})`}
        </button>

        <button
          type="button"
          onClick={onToggleBest20OnMap}
          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold shadow border backdrop-blur cursor-pointer transition ${
            onlyBest20OnMap
              ? "bg-indigo-600 text-white border-indigo-700"
              : "bg-white/95 text-slate-700 border-slate-200 hover:bg-indigo-50"
          }`}
        >
          {onlyBest20OnMap ? "BEST 20 표시 중" : "BEST 20만 보기"}
        </button>

        {(activeRegionFilter || onlyBest20OnMap || onlyFavoritesOnMap || onlyCompareOnMap) && (
          <div className="bg-slate-900/90 text-white backdrop-blur px-3 py-1.5 rounded-xl shadow text-[11px] flex items-center gap-2">
            <span className="font-semibold truncate max-w-[200px]">
              {activeModeLabel} ({complexes.length}단지)
            </span>
            <button
              type="button"
              onClick={onResetMapFilter}
              className="px-1.5 py-0.5 rounded-md bg-white/20 hover:bg-white/30 text-[10px] font-bold cursor-pointer"
            >
              전체보기
            </button>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="absolute bottom-3 left-3 z-[400] bg-white/95 backdrop-blur px-3 py-2 rounded-xl border border-slate-200 shadow text-[11px] flex flex-wrap gap-3 text-slate-700">
        <span className="flex items-center gap-1">
          <span className="w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-black inline-flex items-center justify-center">
            ★
          </span>{" "}
          즐겨찾기
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" /> 여유(≤11.5억)
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" /> 안정(≤13억)
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" /> 근접(&lt;14억)
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full border-2 border-amber-500 bg-white inline-block" /> BEST 20
        </span>
      </div>
    </div>
  );
}
