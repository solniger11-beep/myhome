import { DaycareRiskGrade, DaycareTimeline, FilterCriteria, WorkplacePoint } from "../types";

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

function formatMinutesToHHMM(totalMin: number): string {
  const wrapped = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function simulateDaycareTimeline(
  husbandOneWayMin: number,
  criteria: Pick<
    FilterCriteria,
    | "daycareDropoffTime"
    | "husbandWorkStart"
    | "husbandWorkEnd"
    | "daycarePickupTime"
    | "daycareBufferMin"
  >
): DaycareTimeline {
  const dropoff = parseTimeToMinutes(criteria.daycareDropoffTime);
  const workStart = parseTimeToMinutes(criteria.husbandWorkStart);
  const workEnd = parseTimeToMinutes(criteria.husbandWorkEnd);
  const pickup = parseTimeToMinutes(criteria.daycarePickupTime);
  const buffer = criteria.daycareBufferMin;

  const morningWindow = Math.max(0, workStart - (dropoff + buffer));
  const eveningWindow = Math.max(0, pickup - (workEnd + buffer));
  const maxAllowedOneWayMin = Math.min(morningWindow, eveningWindow);

  const morningArrivalMin = dropoff + buffer + husbandOneWayMin;
  const morningMarginMin = workStart - morningArrivalMin;

  const eveningPickupMin = workEnd + buffer + husbandOneWayMin;
  const eveningMarginMin = pickup - eveningPickupMin;

  const minMargin = Math.min(morningMarginMin, eveningMarginMin);

  let riskGrade: DaycareRiskGrade = "불가";
  if (minMargin >= 25) riskGrade = "최상";
  else if (minMargin >= 12) riskGrade = "우수";
  else if (minMargin >= 0) riskGrade = "주의";
  else riskGrade = "불가";

  const morningArrivalTime = formatMinutesToHHMM(morningArrivalMin);
  const eveningPickupTime = formatMinutesToHHMM(eveningPickupMin);

  const summary = `오전 ${morningArrivalTime} 회사도착(여유 ${morningMarginMin}분) / 오후 ${eveningPickupTime} 하원(여유 ${eveningMarginMin}분)`;

  return {
    maxAllowedOneWayMin,
    morningArrivalTime,
    morningMarginMin,
    eveningPickupTime,
    eveningMarginMin,
    riskGrade,
    summary,
  };
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

export function getMidpoint(a: WorkplacePoint, b: WorkplacePoint): { lat: number; lng: number } {
  return {
    lat: Number(((a.lat + b.lat) / 2).toFixed(5)),
    lng: Number(((a.lng + b.lng) / 2).toFixed(5)),
  };
}
