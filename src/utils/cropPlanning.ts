/**
 * Sums the app does for the farmer on the Crops tab ("Simplifying the Crops
 * Module", Hazel, Dec 2026): season, harvest date, expected harvest, stage,
 * and the jobs on the crop page. No React here, so it can be tested alone.
 *
 * Dates are calendar days as "YYYY-MM-DD" in the device's own time.
 * The same file is in agrivus-mobile/src/utils: change both together.
 */
import { cropGrowth, cropKind, type CropCategoryKey } from "./cropCatalog";

// ── Dates ─────────────────────────────────────────────────────────────────

const pad = (n: number) => String(n).padStart(2, "0");
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const ymdOf = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const todayYmd = () => ymdOf(new Date());

/** "2026-12-05" or "2026-12-05T00:00:00.000Z" -> "2026-12-05"; else null. */
export function toYmd(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : null;
}

const dayNumber = (ymd: string) => {
  const [y, m, d] = ymd.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
};

export function addDays(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** Whole days from a to b (b later is positive). */
export const daysBetween = (a: string, b: string) => dayNumber(b) - dayNumber(a);

/** "20 Mar 2027". */
export function formatDay(ymd: string | null | undefined): string {
  const clean = toYmd(ymd);
  if (!clean) return "";
  const [y, m, d] = clean.split("-").map(Number);
  return `${d} ${MONTHS_SHORT[m - 1]} ${y}`;
}

/** History dates: "Today", "Yesterday", "3 Dec", or "3 Dec 2025". */
export function relativeDay(ymd: string | null | undefined, today = todayYmd()): string {
  const clean = toYmd(ymd);
  if (!clean) return "";
  const diff = daysBetween(clean, today);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  const [y, m, d] = clean.split("-").map(Number);
  return y === Number(today.slice(0, 4)) ? `${d} ${MONTHS_SHORT[m - 1]}` : `${d} ${MONTHS_SHORT[m - 1]} ${y}`;
}

// ── Worked out for the farmer ─────────────────────────────────────────────

/** Farming season, July to June: planting in Dec 2026 is "2026/27". */
export function seasonFor(ymd: string): string {
  const [y, m] = ymd.split("-").map(Number);
  const start = m >= 7 ? y : y - 1;
  return `${start}/${pad((start + 1) % 100)}`;
}

/** Round to a figure people say: 24,600 -> 25,000; 1,234 -> 1,200. */
export function roundKg(kg: number): number {
  if (!Number.isFinite(kg) || kg <= 0) return 0;
  const step = kg >= 100000 ? 1000 : kg >= 1000 ? 100 : 10;
  return Math.max(step, Math.round(kg / step) * step);
}

export interface CropEstimate {
  harvestDate: string | null;
  expectedKg: number | null;
  season: string;
}

/** Harvest date, expected kg and season for a crop planted on a day. */
export function estimateCrop(input: {
  category: string | null | undefined;
  cropName: string;
  areaHa: number | null;
  plantingDate: string | null;
  today?: string;
}): CropEstimate {
  const growth = cropGrowth(input.category, input.cropName);
  const harvestDate =
    input.plantingDate && growth.days ? addDays(input.plantingDate, growth.days) : null;
  const expectedKg =
    input.areaHa && input.areaHa > 0 && growth.yieldKgHa
      ? roundKg(input.areaHa * growth.yieldKgHa)
      : null;
  return {
    harvestDate,
    expectedKg,
    season: seasonFor(input.plantingDate ?? input.today ?? todayYmd()),
  };
}

// ── Stage ─────────────────────────────────────────────────────────────────

export type CropStageKey = "planned" | "planted" | "growing" | "harvest" | "done" | "failed";

export const STAGE_STEPS: Array<{ key: CropStageKey; label: string }> = [
  { key: "planned", label: "Planned" },
  { key: "planted", label: "Planted" },
  { key: "growing", label: "Growing" },
  { key: "harvest", label: "Harvest" },
];

export interface CropStage {
  key: CropStageKey;
  /** Index on the 4-step line (Planned .. Harvest). */
  step: number;
  /** Short word for the pill, e.g. "Growing", "Harvest now". */
  pill: string;
  /** The next thing to know, e.g. "Harvest in about 34 days". */
  next: string;
  /** 0..1 for the bar on the crop card; null when there is no date. */
  progress: number | null;
}

export interface StagePlan {
  status?: string | null;
  planting_date?: string | null;
  expected_harvest_date?: string | null;
  harvested_kg?: number | string | null;
  category?: string | null;
  crop_type: string;
}

/** Where the crop is now and what comes next. Moves by itself with the dates. */
export function cropStage(plan: StagePlan, today = todayYmd()): CropStage {
  const status = plan.status ?? "planned";
  const planted = toYmd(plan.planting_date);
  const harvestDate = toYmd(plan.expected_harvest_date);
  const harvestedKg = Number(plan.harvested_kg ?? 0) || 0;
  const growth = cropGrowth(plan.category, plan.crop_type);

  if (status === "harvested") {
    return { key: "done", step: 3, pill: "Harvested", next: "Harvest finished", progress: 1 };
  }
  if (status === "failed" || status === "cancelled") {
    return {
      key: "failed",
      step: 0,
      pill: status === "failed" ? "Failed" : "Stopped",
      next: status === "failed" ? "This crop failed" : "This crop was stopped",
      progress: null,
    };
  }
  if (!planted || daysBetween(today, planted) > 0) {
    const inDays = planted ? daysBetween(today, planted) : null;
    return {
      key: "planned",
      step: 0,
      pill: "Planned",
      next:
        inDays === null
          ? "Not planted yet"
          : inDays === 1
            ? "Planting tomorrow"
            : `Planting in ${inDays} days`,
      progress: 0,
    };
  }

  const sincePlanting = daysBetween(planted, today);
  const total = harvestDate ? Math.max(1, daysBetween(planted, harvestDate)) : null;
  const left = harvestDate ? daysBetween(today, harvestDate) : null;
  const progress = total ? Math.min(1, Math.max(0, sincePlanting / total)) : null;

  if (harvestedKg > 0 || (left !== null && left <= 7)) {
    return {
      key: "harvest",
      step: 3,
      pill: "Harvest now",
      next: growth.repeat
        ? "Harvest when ready"
        : harvestedKg > 0
          ? "Harvesting"
          : left !== null && left > 0
            ? "Harvest this week"
            : "Ready to harvest",
      progress: 1,
    };
  }

  // Just planted: the first two weeks, or the first fifth of a short crop.
  const plantedDays = total ? Math.min(14, Math.max(3, Math.round(total * 0.2))) : 14;
  const next =
    left !== null
      ? `Harvest in about ${left} days`
      : sincePlanting === 0
        ? "Planted today"
        : `Planted ${sincePlanting} day${sincePlanting === 1 ? "" : "s"} ago`;
  if (sincePlanting < plantedDays) {
    return { key: "planted", step: 1, pill: "Planted", next, progress };
  }
  return { key: "growing", step: 2, pill: "Growing", next, progress };
}

// ── Jobs ──────────────────────────────────────────────────────────────────

export type JobIcon = "plant" | "fertilise" | "spray" | "water" | "weed" | "harvest";

export interface CropJob {
  /** activity_type sent to the server. */
  type: string;
  label: string;
  /** Shown in History, e.g. "Sprayed". */
  done: string;
  /** "What did you use?" with an amount. */
  asksProduct?: boolean;
  /** Stock item types offered under "What did you use?". */
  stockTypes?: string[];
  units?: string[];
  icon?: JobIcon;
  /** Extra jobs are saved as "other" with this name. */
  name?: string;
}

/** The six buttons on the crop page (always the same). */
export const MAIN_JOBS: CropJob[] = [
  {
    type: "planting", label: "Plant", done: "Planted", icon: "plant", asksProduct: true,
    stockTypes: ["seed"], units: ["kg", "seedlings", "packets"],
  },
  {
    type: "fertilising", label: "Fertilise", done: "Fertilised", icon: "fertilise", asksProduct: true,
    stockTypes: ["fertiliser"], units: ["kg", "bags", "litres"],
  },
  {
    type: "spraying", label: "Spray", done: "Sprayed", icon: "spray", asksProduct: true,
    stockTypes: ["chemical"], units: ["litres", "ml", "kg", "g"],
  },
  { type: "irrigation", label: "Water", done: "Watered", icon: "water" },
  { type: "weeding", label: "Weed", done: "Weeded", icon: "weed" },
  { type: "harvesting", label: "Harvest", done: "Harvested", icon: "harvest" },
];

/** "More jobs" for every crop. */
export const MORE_JOBS: CropJob[] = [
  { type: "land_preparation", label: "Land preparation", done: "Land prepared" },
  { type: "pruning", label: "Pruning", done: "Pruned" },
  { type: "mulching", label: "Mulching", done: "Mulched" },
  { type: "thinning", label: "Thinning", done: "Thinned" },
  { type: "staking", label: "Staking", done: "Staked" },
  { type: "inspection", label: "Pest and disease check", done: "Checked for pests" },
];

const GARDEN_JOBS = [
  "Landscape design and planning", "Site clearing and preparation",
  "Soil preparation and improvement", "Lawn establishment", "Flower-bed establishment",
  "Hedge establishment", "Shrub and tree planting", "Rock garden construction",
  "Water-feature installation", "Irrigation system installation", "Mulching",
  "Pruning and trimming", "Lawn mowing", "Weed control", "Pest and disease management",
  "Fertiliser application", "Garden renovation", "Landscape maintenance",
];
const TREE_JOBS = [
  "Tree planting and establishment", "Tree identification", "Tree pruning", "Crown thinning",
  "Crown reduction", "Tree shaping", "Tree removal", "Stump removal", "Tree health assessment",
  "Pest and disease management", "Tree fertilisation", "Root management",
  "Tree risk assessment", "Tree preservation and conservation",
];
const NURSERY_JOBS = [
  "Seed collection and selection", "Seed testing and viability assessment",
  "Seed treatment and preparation", "Seed sowing", "Germination management",
  "Preparation of growing media", "Filling seedling trays and containers",
  "Pricking out and transplanting", "Watering and irrigation", "Fertiliser application",
  "Weed management", "Pest and disease management", "Hardening off seedlings",
  "Grafting and budding", "Cutting propagation", "Layering", "Division and separation",
  "Potting and repotting", "Seedling grading and sorting", "Packaging and transportation",
  "Nursery record keeping", "Marketing and selling planting materials",
];

const named = (name: string): CropJob => ({ type: "other", label: name, done: name, name });

/** Extra job lists for tree, garden and nursery crops (the six buttons stay). */
export function extraJobGroups(plan: {
  category?: string | null;
  crop_type: string;
  is_nursery?: boolean | null;
}): Array<{ title: string; jobs: CropJob[] }> {
  const kind = cropKind(plan.category, plan.crop_type);
  const groups: Array<{ title: string; jobs: CropJob[] }> = [];
  if (kind === "tree") groups.push({ title: "Tree jobs", jobs: TREE_JOBS.map(named) });
  if (kind === "garden") {
    groups.push({ title: "Garden and landscape jobs", jobs: GARDEN_JOBS.map(named) });
  }
  if (plan.is_nursery) groups.push({ title: "Nursery jobs", jobs: NURSERY_JOBS.map(named) });
  return groups;
}

const ALL_JOBS = [...MAIN_JOBS, ...MORE_JOBS];

export const jobFor = (type: string): CropJob | undefined =>
  ALL_JOBS.find((job) => job.type === type);

/** One line in History: "Sprayed", "Harvested 850 kg", "Crown thinning". */
export function historyLabel(activity: {
  activity_type: string;
  description?: string | null;
  quantity?: number | string | null;
  unit?: string | null;
}): string {
  if (activity.activity_type === "other") return activity.description || "Other job";
  const job = jobFor(activity.activity_type);
  const base = job?.done ?? activity.activity_type.replace(/_/g, " ");
  if (activity.activity_type === "harvesting") {
    const kg = Number(activity.quantity);
    if (Number.isFinite(kg) && kg > 0) {
      return `${base} ${kg.toLocaleString("en-US", { maximumFractionDigits: 1 })} ${activity.unit || "kg"}`;
    }
  }
  return base;
}

export const CATEGORY_KEYS: CropCategoryKey[] = ["agronomy", "horticulture", "plantation", "pasture"];

/** "$1,234" or "$12.50". */
export function formatMoney(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "$0";
  return `$${n.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/** "25,000 kg". */
export function formatKg(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "0 kg";
  return `${n.toLocaleString("en-US", { maximumFractionDigits: 1 })} kg`;
}
