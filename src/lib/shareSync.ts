import {
  FavoriteMeta,
  FavoriteStatus,
  UserOverridesStore,
  VisitChecklist,
  VisitReview,
} from "./types";

export const EMPTY_CHECKLIST: VisitChecklist = {
  flatTerrain: false,
  parkingOk: false,
  sunlightQuiet: false,
  daycareReady: false,
  transitWalkOk: false,
};

export interface SharedCouplePayload {
  v: 1;
  favorites: string[];
  favoriteMeta: Record<string, FavoriteMeta>;
  visitReviews: Record<string, VisitReview>;
  compareIds: string[];
  exportedAt: string;
}

// Compact encoding for URL query param (?share=...)
interface CompactPayload {
  v: 1;
  f: string[]; // favorites
  m?: Record<string, [FavoriteStatus, string]>; // status, memo
  r?: Record<string, [number, number, number, string?]>; // checklist bitmask, husband, wife, visitDate
  c?: string[]; // compareIds (max 5)
  t?: string;
}

function checklistToMask(cl: VisitChecklist): number {
  let mask = 0;
  if (cl.flatTerrain) mask |= 1;
  if (cl.parkingOk) mask |= 2;
  if (cl.sunlightQuiet) mask |= 4;
  if (cl.daycareReady) mask |= 8;
  if (cl.transitWalkOk) mask |= 16;
  return mask;
}

function maskToChecklist(mask: number): VisitChecklist {
  return {
    flatTerrain: Boolean(mask & 1),
    parkingOk: Boolean(mask & 2),
    sunlightQuiet: Boolean(mask & 4),
    daycareReady: Boolean(mask & 8),
    transitWalkOk: Boolean(mask & 16),
  };
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === "function"
      ? btoa(binary)
      : Buffer.from(bytes).toString("base64");
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(token: string): string {
  const padded = token.replace(/-/g, "+").replace(/_/g, "/") + "==".slice(0, (4 - (token.length % 4)) % 4);
  if (typeof atob === "function") {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(padded, "base64").toString("utf8");
}

export function encodeSharePayload(store: UserOverridesStore): string {
  const compact: CompactPayload = {
    v: 1,
    f: Array.from(new Set(store.favorites || [])),
    t: new Date().toISOString().slice(0, 10),
  };

  const metaEntries = Object.entries(store.favoriteMeta || {});
  if (metaEntries.length > 0) {
    compact.m = {};
    for (const [id, meta] of metaEntries) {
      if (meta.status !== "관심" || meta.memo) {
        compact.m[id] = [meta.status, meta.memo || ""];
      }
    }
    if (Object.keys(compact.m).length === 0) delete compact.m;
  }

  const reviewEntries = Object.entries(store.visitReviews || {});
  if (reviewEntries.length > 0) {
    compact.r = {};
    for (const [id, rev] of reviewEntries) {
      const mask = checklistToMask(rev.checklist);
      if (mask > 0 || rev.husbandRating > 0 || rev.wifeRating > 0) {
        compact.r[id] = rev.visitDate
          ? [mask, rev.husbandRating, rev.wifeRating, rev.visitDate]
          : [mask, rev.husbandRating, rev.wifeRating];
      }
    }
    if (Object.keys(compact.r).length === 0) delete compact.r;
  }

  if (store.compareIds && store.compareIds.length > 0) {
    compact.c = Array.from(new Set(store.compareIds)).slice(0, 5);
  }

  return toBase64Url(JSON.stringify(compact));
}

export function decodeSharePayload(token: string): SharedCouplePayload | null {
  try {
    if (!token || token.length > 16000) return null;
    const raw = JSON.parse(fromBase64Url(token)) as Partial<CompactPayload>;
    if (raw.v !== 1 || !Array.isArray(raw.f)) return null;

    const now = new Date().toISOString();
    const favorites = Array.from(new Set(raw.f.filter((x) => typeof x === "string")));
    const favoriteMeta: Record<string, FavoriteMeta> = {};

    for (const id of favorites) {
      favoriteMeta[id] = {
        complexId: id,
        status: "관심",
        memo: "",
        addedAt: now,
        updatedAt: now,
      };
    }

    if (raw.m && typeof raw.m === "object") {
      for (const [id, tuple] of Object.entries(raw.m)) {
        if (Array.isArray(tuple) && typeof tuple[0] === "string") {
          favoriteMeta[id] = {
            complexId: id,
            status: tuple[0] as FavoriteStatus,
            memo: typeof tuple[1] === "string" ? tuple[1] : "",
            addedAt: now,
            updatedAt: now,
          };
          if (!favorites.includes(id)) favorites.push(id);
        }
      }
    }

    const visitReviews: Record<string, VisitReview> = {};
    if (raw.r && typeof raw.r === "object") {
      for (const [id, tuple] of Object.entries(raw.r)) {
        if (Array.isArray(tuple) && typeof tuple[0] === "number") {
          visitReviews[id] = {
            complexId: id,
            checklist: maskToChecklist(tuple[0]),
            husbandRating: Math.max(0, Math.min(5, Number(tuple[1]) || 0)),
            wifeRating: Math.max(0, Math.min(5, Number(tuple[2]) || 0)),
            visitDate: typeof tuple[3] === "string" ? tuple[3] : undefined,
            updatedAt: now,
          };
        }
      }
    }

    const compareIds = Array.isArray(raw.c)
      ? Array.from(new Set(raw.c.filter((x) => typeof x === "string"))).slice(0, 5)
      : [];

    return {
      v: 1,
      favorites,
      favoriteMeta,
      visitReviews,
      compareIds,
      exportedAt: raw.t || now.slice(0, 10),
    };
  } catch {
    return null;
  }
}

export function mergeSharedIntoStore(
  current: UserOverridesStore,
  shared: SharedCouplePayload,
  mode: "merge" | "replace"
): UserOverridesStore {
  const now = new Date().toISOString();
  if (mode === "replace") {
    return {
      ...current,
      favorites: shared.favorites,
      favoriteMeta: shared.favoriteMeta,
      visitReviews: shared.visitReviews,
      compareIds: shared.compareIds,
      updatedAt: now,
    };
  }
  const mergedFavs = Array.from(new Set([...(current.favorites || []), ...shared.favorites]));
  const mergedMeta: Record<string, FavoriteMeta> = {
    ...(current.favoriteMeta || {}),
    ...shared.favoriteMeta,
  };
  const mergedReviews: Record<string, VisitReview> = {
    ...(current.visitReviews || {}),
    ...shared.visitReviews,
  };
  const mergedCompare = Array.from(
    new Set([...(current.compareIds || []), ...shared.compareIds])
  ).slice(0, 5);

  return {
    ...current,
    favorites: mergedFavs,
    favoriteMeta: mergedMeta,
    visitReviews: mergedReviews,
    compareIds: mergedCompare,
    updatedAt: now,
  };
}

export function getVisitReviewSummary(review?: VisitReview): {
  checkedCount: number;
  avgRating: number | null;
} {
  if (!review) return { checkedCount: 0, avgRating: null };
  const cl = review.checklist;
  const checkedCount = [
    cl.flatTerrain,
    cl.parkingOk,
    cl.sunlightQuiet,
    cl.daycareReady,
    cl.transitWalkOk,
  ].filter(Boolean).length;
  const ratings = [review.husbandRating, review.wifeRating].filter((x) => x > 0);
  const avgRating =
    ratings.length > 0
      ? Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1))
      : null;
  return { checkedCount, avgRating };
}
