"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import { EvaluatedComplex, WorkplacePoint } from "@/lib/types";
import { getMidpoint } from "@/lib/engine/commuteSimulator";

interface Props {
  complexes: EvaluatedComplex[];
  best20Ids: Set<string>;
  selectedId: string | null;
  workplaces: { husband: WorkplacePoint; wife: WorkplacePoint };
  onSelect: (complex: EvaluatedComplex) => void;
}

export default function MapView({
  complexes,
  best20Ids,
  selectedId,
  workplaces,
  onSelect,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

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
    };
  }, [workplaces.husband, workplaces.wife]);

  useEffect(() => {
    const group = layerRef.current;
    if (!group) return;
    group.clearLayers();

    const mid = getMidpoint(workplaces.husband, workplaces.wife);

    // Midpoint corridor circle (8km)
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

    // Apartment markers
    for (const c of complexes) {
      const isBest20 = best20Ids.has(c.id);
      const isSelected = c.id === selectedId;

      let fillColor = "#2563eb"; // 적합(안정)
      if (c.resolvedPrice.budgetFit === "적합(여유)") fillColor = "#059669";
      else if (c.resolvedPrice.budgetFit === "적합(근접)") fillColor = "#d97706";
      else if (c.resolvedPrice.budgetFit === "예산초과") fillColor = "#dc2626";

      const marker = L.circleMarker([c.lat, c.lng], {
        radius: isSelected ? 10 : isBest20 ? 8 : 6,
        color: isSelected ? "#0f172a" : isBest20 ? "#f59e0b" : "#ffffff",
        weight: isSelected ? 3 : isBest20 ? 2.5 : 1.5,
        fillColor,
        fillOpacity: isBest20 ? 0.92 : 0.72,
      });

      marker.bindTooltip(
        `<div style="font-size:12px;line-height:1.4;">
          <strong>${c.rank ? `#${c.rank} ` : ""}${c.name}</strong><br/>
          ${c.resolvedPrice.representativeEok}억 (${c.resolvedPrice.priceType}) · ${c.exclusiveAreaM2}㎡<br/>
          남편 ${c.husbandCommuteMin}분 / 아내 ${c.wifeCommuteMin}분 · 점수 ${c.scores.total}
        </div>`,
        { direction: "top", offset: [0, -6] }
      );

      marker.on("click", () => onSelect(c));
      marker.addTo(group);
    }
  }, [complexes, best20Ids, selectedId, workplaces, onSelect]);

  return (
    <div className="relative w-full h-[460px] rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100">
      <div ref={containerRef} className="w-full h-full" />
      <div className="absolute bottom-3 left-3 z-[400] bg-white/95 backdrop-blur px-3 py-2 rounded-xl border border-slate-200 shadow text-[11px] flex flex-wrap gap-3 text-slate-700">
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
