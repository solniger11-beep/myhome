import { NextRequest, NextResponse } from "next/server";
import { loadLocalOverrides, saveLocalOverrides } from "@/lib/storage";
import { ListingOverride, SeedComplex, UserOverridesStore } from "@/lib/types";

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
        | "addComplex"
        | "deleteComplex"
        | "replaceAll";
      listing?: ListingOverride;
      complex?: SeedComplex;
      complexId?: string;
      store?: UserOverridesStore;
    };

    const current = loadLocalOverrides();
    current.customComplexes = current.customComplexes || [];

    if (body.action === "upsertListing" && body.listing) {
      current.listings[body.listing.complexId] = {
        ...body.listing,
        updatedAt: new Date().toISOString(),
      };
    } else if (body.action === "deleteListing" && body.complexId) {
      delete current.listings[body.complexId];
    } else if (body.action === "toggleFavorite" && body.complexId) {
      const set = new Set(current.favorites);
      if (set.has(body.complexId)) set.delete(body.complexId);
      else set.add(body.complexId);
      current.favorites = Array.from(set);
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
