import fs from "node:fs";
import path from "node:path";
import { SeedComplex, UserOverridesStore, WorkplacePoint } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const SEED_PATH = path.join(DATA_DIR, "seed-complexes.json");
const OVERRIDE_PATH = path.join(DATA_DIR, "user-overrides.json");

export interface SeedPayload {
  generatedAt: string;
  sourceSummary: string;
  defaultWorkplaces: {
    husband: WorkplacePoint;
    wife: WorkplacePoint;
  };
  complexes: SeedComplex[];
}

export function loadSeedData(): SeedPayload {
  const raw = fs.readFileSync(SEED_PATH, "utf8");
  return JSON.parse(raw) as SeedPayload;
}

export function emptyOverrides(): UserOverridesStore {
  return {
    listings: {},
    commutes: {},
    favorites: [],
    favoriteMeta: {},
    visitReviews: {},
    compareIds: [],
    customComplexes: [],
    updatedAt: new Date().toISOString(),
  };
}

export function isServerlessReadOnly(): boolean {
  return Boolean(process.env.VERCEL);
}

export function loadLocalOverrides(): UserOverridesStore {
  if (isServerlessReadOnly()) return emptyOverrides();
  try {
    if (!fs.existsSync(OVERRIDE_PATH)) return emptyOverrides();
    const raw = fs.readFileSync(OVERRIDE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<UserOverridesStore>;
    return {
      listings: parsed.listings || {},
      commutes: parsed.commutes || {},
      favorites: parsed.favorites || [],
      favoriteMeta: parsed.favoriteMeta || {},
      visitReviews: parsed.visitReviews || {},
      compareIds: parsed.compareIds || [],
      customComplexes: parsed.customComplexes || [],
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return emptyOverrides();
  }
}

export function saveLocalOverrides(store: UserOverridesStore): {
  persistedToFile: boolean;
  message: string;
} {
  if (isServerlessReadOnly()) {
    return {
      persistedToFile: false,
      message: "클라우드(Vercel) 환경에서는 브라우저 localStorage에 저장됩니다.",
    };
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const next: UserOverridesStore = {
    ...store,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(OVERRIDE_PATH, JSON.stringify(next, null, 2), "utf8");
  return {
    persistedToFile: true,
    message: "로컬 PC 파일(data/user-overrides.json)에 저장되었습니다.",
  };
}
