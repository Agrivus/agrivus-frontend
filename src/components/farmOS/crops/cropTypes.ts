/**
 * Shapes the Crops screens read from the Farm OS API, the bodies they send,
 * and area helpers (the farm's own unit: hectares, acres or m²).
 */
import {
  categoryFor,
  guessCategory,
  type CropCategoryKey,
} from "../../../utils/cropCatalog";

export interface CropPlanRow {
  id: string;
  crop_type: string;
  variety: string | null;
  category?: string | null;
  is_nursery?: boolean | null;
  field_id?: string | null;
  field_name: string | null;
  field_area_ha?: string | number | null;
  planned_area_ha: string | null;
  planting_date: string | null;
  expected_harvest_date: string | null;
  status: string;
  season?: string | null;
  expected_yield_kg: string | null;
  activity_count?: number | string | null;
  spent_usd?: string | number | null;
  harvested_kg?: string | number | null;
  notes?: string | null;
}

export interface CropActivityRow {
  id: string;
  crop_plan_id: string | null;
  field_id?: string | null;
  activity_type: string;
  activity_date: string;
  description: string | null;
  notes?: string | null;
  inputs_used?: string | null;
  quantity?: string | number | null;
  unit?: string | null;
  cost_usd?: string | number | null;
  inventory_id?: string | null;
  inventory_name?: string | null;
  logged_by_name?: string | null;
  created_at?: string | null;
}

export interface CropFieldRow {
  id: string;
  name: string;
  area_ha: string | null;
  status: string;
}

export interface CropWorkerRow {
  id: string;
  full_name: string;
  is_active: boolean;
}

export interface CropStockRow {
  id: string;
  item_type: string;
  name: string;
  quantity: string;
  unit: string | null;
  unit_cost_usd: string | null;
}

export interface CropPlanPayload {
  crop_type?: string;
  category?: string;
  field_id?: string | null;
  planned_area_ha?: number | null;
  planting_date?: string | null;
  expected_harvest_date?: string | null;
  expected_yield_kg?: number | null;
  season?: string | null;
  variety?: string | null;
  is_nursery?: boolean;
  status?: string;
}

export interface CropActivityPayload {
  crop_plan_id: string;
  field_id: string | null;
  activity_type: string;
  activity_date: string;
  area_covered_ha: number | null;
  description: string | null;
  notes: string | null;
  logged_by: string | null;
  quantity: number | null;
  unit: string | null;
  cost_usd: number | null;
  inventory_id: string | null;
  inputs_used: string | null;
}

export type CropsView =
  | { level: "home" }
  | { level: "category"; category: CropCategoryKey }
  | { level: "crop"; category: CropCategoryKey; planId: string };

/** Crops saved before categories (or typed in) go where the crop is listed. */
export const categoryOfPlan = (plan: {
  category?: string | null;
  crop_type: string;
}): CropCategoryKey =>
  categoryFor(plan.category)?.key ?? guessCategory(plan.crop_type) ?? "agronomy";

export const isFinishedPlan = (plan: { status: string }) =>
  plan.status === "harvested" ||
  plan.status === "failed" ||
  plan.status === "cancelled";

/** A number or null, from the strings the API sends. */
export const num = (value: unknown): number | null => {
  const n =
    typeof value === "number" ? value : parseFloat(String(value ?? ""));
  return Number.isFinite(n) ? n : null;
};

// ── Area in the farm's own unit ──────────────────────────────────────────

export type AreaUnit = "ha" | "acre" | "m2";

const AREA_UNITS: Array<{ id: AreaUnit; short: string; toHa: number }> = [
  { id: "ha", short: "ha", toHa: 1 },
  { id: "acre", short: "acres", toHa: 0.40468564224 },
  { id: "m2", short: "m²", toHa: 0.0001 },
];

const unitInfo = (unit: AreaUnit) =>
  AREA_UNITS.find((u) => u.id === unit) ?? AREA_UNITS[0];

export const toAreaUnit = (unit: unknown): AreaUnit =>
  unit === "acre" || unit === "m2" ? unit : "ha";

export const areaUnitShort = (unit: AreaUnit) => unitInfo(unit).short;

export const toHectares = (value: number, unit: AreaUnit) =>
  value * unitInfo(unit).toHa;

export const fromHectares = (ha: number, unit: AreaUnit) =>
  ha / unitInfo(unit).toHa;

export function formatAreaNumber(value: number, unit: AreaUnit): string {
  if (!Number.isFinite(value)) return "";
  const decimals = unit === "m2" ? 0 : 2;
  return String(Number(value.toFixed(decimals)));
}

/** Hectares from the API shown in the farm's unit, e.g. "2.5 ha". */
export function formatArea(
  ha: number | string | null | undefined,
  unit: AreaUnit,
): string | null {
  const value = typeof ha === "number" ? ha : parseFloat(ha ?? "");
  if (!Number.isFinite(value)) return null;
  return `${formatAreaNumber(fromHectares(value, unit), unit)} ${unitInfo(unit).short}`;
}

/** Accepts "2.5", "2,5" and " 3 "; null when it isn't a usable number. */
export function parseAmount(text: string): number | null {
  const cleaned = text.trim().replace(",", ".");
  if (!cleaned || !/^\d*\.?\d+$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}
