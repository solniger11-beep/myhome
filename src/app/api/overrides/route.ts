import { NextRequest, NextResponse } from "next/server";
import { loadLocalOverrides, saveLocalOverrides } from "@/lib/storage";
import {
  FavoriteMeta,
  ListingOverride,
  SeedComplex,
  UserOverridesStore,
  VisitReview,
} from "@/lib/types";

export async function GET() {
  return NextResponse.json(loadLocalOverrides());
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?:
        | "upsertListing"
        | "deleteListing"
        | "toggleFavorite"
        | "upsertFavoriteMeta"
        | "removeFavorites"
        | "upsertVisitReview"
        | "setCompareIds"
        | "addComplex"
        | "deleteComplex"
        | "replaceAll";
      listing?: ListingOverride;
      favoriteMeta?: FavoriteMeta;
      visitReview?: VisitReview;
      complex?: SeedComplex;
      complexId?: string;
      complexIds?: string[];
      store?: UserOverridesStore;
    };

    const current = loadLocalOverrides();
    current.customComplexes = current.customComplexes || [];
    current.favoriteMeta = current.favoriteMeta || {};
    current.visitReviews = current.visitReviews || {};
    current.compareIds = current.compareIds || [];

    if (body.action === "upsertListing" && body.listing) {
      current.listings[body.listing.complexId] = {
        ...body.listing,
        updatedAt: new Date().toISOString(),
      };
    } else if (body.action === "deleteListing" && body.complexId) {
      delete current.listings[body.complexId];
    } else if (body.action === "toggleFavorite" && body.complexId) {
      const set = new Set(current.favorites);
      if (set.has(body.complexId)) {
        set.delete(body.complexId);
        delete current.favoriteMeta[body.complexId];
      } else {
        set.add(body.complexId);
        const now = new Date().toISOString();
        if (!current.favoriteMeta[body.complexId]) {
          current.favoriteMeta[body.complexId] = {
            complexId: body.complexId,
            status: "관심",
            memo: "",
            addedAt: now,
            updatedAt: now,
          };
        }
      }
      current.favorites = Array.from(set);
    } else if (body.action === "upsertFavoriteMeta" && body.favoriteMeta) {
      const id = body.favoriteMeta.complexId;
      const set = new Set(current.favorites);
      set.add(id);
      current.favorites = Array.from(set);
      current.favoriteMeta[id] = {
        ...body.favoriteMeta,
        updatedAt: new Date().toISOString(),
      };
    } else if (body.action === "removeFavorites" && Array.isArray(body.complexIds)) {
      const rmSet = new Set(body.complexIds);
      current.favorites = current.favorites.filter((id) => !rmSet.has(id));
      for (const id of rmSet) delete current.favoriteMeta[id];
    } else if (body.action === "upsertVisitReview" && body.visitReview) {
      current.visitReviews[body.visitReview.complexId] = {
        ...body.visitReview,
        updatedAt: new Date().toISOString(),
      };
    } else if (body.action === "setCompareIds" && Array.isArray(body.complexIds)) {
      current.compareIds = Array.from(new Set(body.complexIds)).slice(0, 5);
    } else if (body.action === "addComplex" && body.complex) {
      current.customComplexes = [
        ...current.customComplexes.filter((x) => x.id !== body.complex!.id),
        body.complex,
      ];
    } else if (body.action === "deleteComplex" && body.complexId) {
      current.customComplexes = current.customComplexes.filter(
        (x) => x.id !== body.complexId
      );
      delete current.listings[body.complexId];
      current.favorites = current.favorites.filter((id) => id !== body.complexId);
      delete current.favoriteMeta[body.complexId];
      delete current.visitReviews[body.complexId];
      current.compareIds = current.compareIds.filter((id) => id !== body.complexId);
    } else if (body.action === "replaceAll" && body.store) {
      const result = saveLocalOverrides(body.store);
      return NextResponse.json({ ok: true, ...result, store: body.store });
    }

    const result = saveLocalOverrides(current);
    return NextResponse.json({ ok: true, ...result, store: current });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "저장 실패" },
      { status: 400 }
    );
  }
}
