import { readDataSafe, writeData } from "./data";
import { generateId, now } from "./utils";
import type { Brand, BrandsData, BrandColors, BrandFonts } from "@/types/brand";

const FILE = "brands.json";

const DEFAULT_COLORS: BrandColors = {
  background: "#1a1a2e",
  title: "#ffffff",
  body: "#ffffff",
  accent: "#7f22fe",
  backgroundExtra: "#16213e",
  titleExtra: "#ffffff",
  bodyExtra: "#e0e0e0",
  backgroundExtraAlt: "#e8e8e8",
  titleExtraAlt: "#1a1a2e",
  bodyExtraAlt: "#1a1a2e",
  accesoriesOrDecorations: "#16213e",
  glowOrShadows: "#7f22fe",
};

const DEFAULT_FONTS: BrandFonts = {
  heading: "Inter",
  body: "Inter",
};

// Backfills brand color palettes read from disk that predate a later field being added
// to BrandColors (e.g. brands created before backgroundExtra/titleExtraAlt/etc. existed).
// Without this, a missing key surfaces downstream as `undefined.toLowerCase()` deep in
// slide-html.ts's color substitution — this is the single point where brand data enters
// the app, so it's the right place to guarantee every BrandColors field is populated.
function normalizeColors(colors: BrandColors | undefined): BrandColors | undefined {
  if (!colors) return undefined;
  return { ...DEFAULT_COLORS, ...colors };
}

function normalizeBrand(brand: Brand): Brand {
  return {
    ...brand,
    colors: normalizeColors(brand.colors) ?? { ...DEFAULT_COLORS },
    colorsDark: normalizeColors(brand.colorsDark),
    colorsLight: normalizeColors(brand.colorsLight),
  };
}

async function load(): Promise<BrandsData> {
  const data = await readDataSafe<BrandsData>(FILE, { brands: [] });
  return { ...data, brands: data.brands.map(normalizeBrand) };
}

async function save(data: BrandsData): Promise<void> {
  await writeData(FILE, data);
}

export async function listBrands(): Promise<Brand[]> {
  const data = await load();
  return data.brands;
}

export async function getBrand(id: string): Promise<Brand | null> {
  const data = await load();
  return data.brands.find((b) => b.id === id) ?? null;
}

export async function createBrand(
  input: Partial<Omit<Brand, "id" | "createdAt" | "updatedAt">> & { name: string }
): Promise<Brand> {
  const data = await load();
  const brand: Brand = {
    id: generateId(),
    name: input.name,
    colors: input.colors ?? { ...DEFAULT_COLORS },
    fonts: input.fonts ?? { ...DEFAULT_FONTS },
    logoPath: input.logoPath ?? null,
    styleKeywords: input.styleKeywords ?? [],
    createdAt: now(),
    updatedAt: now(),
  };
  data.brands.push(brand);
  await save(data);
  return brand;
}

export async function updateBrand(
  id: string,
  updates: Partial<Omit<Brand, "id" | "createdAt" | "updatedAt">>
): Promise<Brand | null> {
  const data = await load();
  const idx = data.brands.findIndex((b) => b.id === id);
  if (idx === -1) return null;
  const brand = data.brands[idx];
  Object.assign(brand, {
    ...updates,
    colors: updates.colors ? { ...brand.colors, ...updates.colors } : brand.colors,
    fonts: updates.fonts ? { ...brand.fonts, ...updates.fonts } : brand.fonts,
    updatedAt: now(),
  });
  await save(data);
  return brand;
}

export async function deleteBrand(id: string): Promise<boolean> {
  const data = await load();
  const idx = data.brands.findIndex((b) => b.id === id);
  if (idx === -1) return false;
  data.brands.splice(idx, 1);
  await save(data);
  return true;
}
