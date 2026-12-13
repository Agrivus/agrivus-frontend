import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import api from "../../../services/api";
import {
  CROP_CATEGORIES,
  categoryFor,
  type CropCategoryKey,
} from "../../../utils/cropCatalog";
import { cropStage, estimateCrop, type CropJob } from "../../../utils/cropPlanning";
import {
  categoryOfPlan,
  formatArea,
  isFinishedPlan,
  num,
  type AreaUnit,
  type CropActivityPayload,
  type CropActivityRow,
  type CropFieldRow,
  type CropPlanPayload,
  type CropPlanRow,
  type CropStockRow,
  type CropWorkerRow,
  type CropsView,
} from "./cropTypes";
import { CategoryIcon, GrowthBar, StagePill, btnPrimary } from "./cropUi";
import CropPicker from "./CropPicker";
import PlantCropForm from "./PlantCropForm";
import CropPage from "./CropPage";
import CropJobForm from "./CropJobForm";

interface CropsModuleProps {
  view: CropsView;
  onView: (view: CropsView) => void;
  hasFarm: boolean;
  onSetUpFarm: () => void;
  plans: CropPlanRow[];
  fields: CropFieldRow[];
  workers: CropWorkerRow[];
  stock: CropStockRow[];
  areaUnit: AreaUnit;
  meName: string;
  /** Load again after a change: crops, fields (their current crop), Stock. */
  onReload: (what: { plans?: boolean; fields?: boolean; stock?: boolean }) => Promise<void>;
}

/** The server's message when there is one, else a plain fallback. */
function apiMessage(error: unknown, fallback: string): string {
  const message = (error as { response?: { data?: { message?: unknown } } })?.response
    ?.data?.message;
  return typeof message === "string" && message.trim() ? message : fallback;
}

/** One crop's jobs, newest first. */
async function fetchActivities(planId: string): Promise<CropActivityRow[]> {
  const response = await api.get("/farm-os/crop-activities", {
    params: { crop_plan_id: planId },
  });
  return response.data?.success ? (response.data.data.activities ?? []) : [];
}

/**
 * The Crops tab ("Simplifying the Crops Module", Hazel, Dec 2026):
 * 1 What do you grow? > 2 a category's crops > 3 pick a crop > 4 a few
 * details > 5 the crop page > 6 log a job (or harvest).
 * Same screens as the mobile app (agrivus-mobile/src/components/farmOS/crops).
 */
export default function CropsModule({
  view,
  onView,
  hasFarm,
  onSetUpFarm,
  plans,
  fields,
  workers,
  stock,
  areaUnit,
  meName,
  onReload,
}: CropsModuleProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [plantOpen, setPlantOpen] = useState(false);
  const [plantCrop, setPlantCrop] = useState("");
  const [editing, setEditing] = useState<CropPlanRow | null>(null);
  const [session, setSession] = useState(0);
  const [showFinished, setShowFinished] = useState(false);
  const [job, setJob] = useState<CropJob | null>(null);
  const [saving, setSaving] = useState(false);
  const [activities, setActivities] = useState<{
    planId: string;
    rows: CropActivityRow[];
  } | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  );
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const category = view.level === "home" ? null : view.category;
  const planId = view.level === "crop" ? view.planId : null;
  const plan = planId ? (plans.find((p) => p.id === planId) ?? null) : null;

  const showToast = useCallback((text: string, type: "success" | "error" = "success") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ type, text });
    toastTimer.current = setTimeout(() => setToast(null), type === "error" ? 6000 : 3000);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  // A crop that is gone (removed elsewhere) falls back to its list.
  useEffect(() => {
    if (view.level === "crop" && !plan) {
      onView({ level: "category", category: view.category });
    }
  }, [onView, plan, view]);

  // After a save: load the crop's history again.
  const loadActivities = async (id: string) => {
    try {
      setActivities({ planId: id, rows: await fetchActivities(id) });
    } catch (error) {
      showToast(apiMessage(error, "Couldn't load this crop's history."), "error");
    }
  };

  // Opening a crop page loads its history.
  useEffect(() => {
    if (!planId) return;
    let live = true;
    fetchActivities(planId)
      .then((rows) => {
        if (live) setActivities({ planId, rows });
      })
      .catch((error: unknown) => {
        if (!live) return;
        setActivities({ planId, rows: [] });
        showToast(apiMessage(error, "Couldn't load this crop's history."), "error");
      });
    return () => {
      live = false;
    };
  }, [planId, showToast]);

  const byCategory = useMemo(() => {
    const map = new Map<CropCategoryKey, CropPlanRow[]>();
    for (const item of plans) {
      const key = categoryOfPlan(item);
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return map;
  }, [plans]);

  // ── Saving ─────────────────────────────────────────────────────────────
  const sendPlan = async (
    payload: CropPlanPayload,
    id?: string,
  ): Promise<{ id?: string; error?: string }> => {
    try {
      const response = id
        ? await api.put(`/farm-os/crop-plans/${id}`, payload)
        : await api.post("/farm-os/crop-plans", payload);
      const savedId: string | undefined = response.data?.data?.cropPlan?.id ?? id;
      await onReload({ plans: true, fields: true });
      return { id: savedId };
    } catch (error) {
      return { error: apiMessage(error, "Couldn't save the crop. Please try again.") };
    }
  };

  // ── Adding or changing a crop ──────────────────────────────────────────
  const startAdding = () => {
    setEditing(null);
    setPlantCrop("");
    setSession((n) => n + 1);
    setPickerOpen(true);
  };

  const pickCrop = (name: string) => {
    setPlantCrop(name);
    setPickerOpen(false);
    setPlantOpen(true);
  };

  const closePicker = () => {
    setPickerOpen(false);
    // Closing the list while changing the crop goes back to the details.
    if (plantCrop) setPlantOpen(true);
  };

  const changeCrop = () => {
    setPlantOpen(false);
    setPickerOpen(true);
  };

  const startEditing = () => {
    if (!plan) return;
    setEditing(plan);
    setPlantCrop(plan.crop_type);
    setSession((n) => n + 1);
    setPlantOpen(true);
  };

  const closePlant = () => {
    setPlantOpen(false);
    setPlantCrop("");
    setEditing(null);
  };

  const savePlan = async (payload: CropPlanPayload): Promise<string | null> => {
    if (!category) return "Choose what you grow first.";
    setSaving(true);
    const result = await sendPlan(payload, editing?.id);
    setSaving(false);
    if (result.error) return result.error;
    const wasEditing = !!editing;
    closePlant();
    showToast(wasEditing ? "Changes saved" : "Crop saved");
    const nextCategory = (payload.category as CropCategoryKey | undefined) ?? category;
    onView(
      result.id
        ? { level: "crop", category: nextCategory, planId: result.id }
        : { level: "category", category: nextCategory },
    );
    return null;
  };

  // ── Jobs ───────────────────────────────────────────────────────────────
  const saveJob = async (payload: CropActivityPayload): Promise<string | null> => {
    if (!plan) return "This crop was not found. Please open it again.";
    setSaving(true);
    try {
      await api.post("/farm-os/crop-activities", payload);
    } catch (error) {
      setSaving(false);
      return apiMessage(error, "Couldn't save the job. Please try again.");
    }
    // Planting a crop that was "not yet" planted: work out its harvest day now.
    if (payload.activity_type === "planting" && !plan.planting_date) {
      const estimate = estimateCrop({
        category: categoryOfPlan(plan),
        cropName: plan.crop_type,
        areaHa: num(plan.planned_area_ha),
        plantingDate: payload.activity_date,
      });
      try {
        await api.put(`/farm-os/crop-plans/${plan.id}`, {
          planting_date: payload.activity_date,
          expected_harvest_date: estimate.harvestDate,
          season: estimate.season,
          status: "active",
        });
      } catch {
        // The job is saved; the dates can still be changed under "Change details".
      }
    }
    await Promise.all([
      onReload({ plans: true, stock: !!payload.inventory_id }),
      loadActivities(plan.id),
    ]);
    setSaving(false);
    setJob(null);
    showToast("Saved");
    return null;
  };

  const setStatus = async (status: "harvested" | "failed" | "active") => {
    if (!plan) return false;
    setSaving(true);
    const result = await sendPlan({ status }, plan.id);
    setSaving(false);
    if (result.error) {
      showToast(result.error, "error");
      return false;
    }
    showToast(
      status === "active"
        ? "The crop is open again"
        : status === "harvested"
          ? "Harvest finished"
          : "Marked as failed",
    );
    return true;
  };

  const removePlan = async () => {
    if (!plan) return false;
    try {
      await api.delete(`/farm-os/crop-plans/${plan.id}`);
    } catch (error) {
      showToast(apiMessage(error, "Couldn't remove the crop. Please try again."), "error");
      return false;
    }
    onView({ level: "category", category: category ?? categoryOfPlan(plan) });
    await onReload({ plans: true, fields: true });
    showToast("Removed");
    return true;
  };

  const removeJob = async (activity: CropActivityRow) => {
    try {
      await api.delete(`/farm-os/crop-activities/${activity.id}`);
    } catch (error) {
      showToast(apiMessage(error, "Couldn't remove the job. Please try again."), "error");
      return false;
    }
    await Promise.all([
      onReload({ plans: true, stock: !!activity.inventory_id }),
      plan ? loadActivities(plan.id) : Promise.resolve(),
    ]);
    showToast("Removed");
    return true;
  };

  // ── Screens ────────────────────────────────────────────────────────────
  let screen: ReactNode;

  if (view.level === "crop" && plan) {
    screen = (
      <CropPage
        plan={plan}
        activities={activities?.planId === plan.id ? activities.rows : null}
        areaUnit={areaUnit}
        onBack={() => onView({ level: "category", category: view.category })}
        onJob={setJob}
        onChangeDetails={startEditing}
        onSetStatus={setStatus}
        onRemove={removePlan}
        onRemoveJob={removeJob}
      />
    );
  } else if (category) {
    const info = categoryFor(category)!;
    const mine = byCategory.get(category) ?? [];
    const growing = mine.filter((item) => !isFinishedPlan(item));
    const finished = mine.filter(isFinishedPlan);
    const openCrop = (item: CropPlanRow) =>
      onView({ level: "crop", category, planId: item.id });
    screen = (
      <div className="animate-fade-in max-w-5xl">
        <button
          type="button"
          onClick={() => onView({ level: "home" })}
          className="flex items-center gap-3 min-h-[48px] pr-3 rounded-full hover:bg-white/60"
          aria-label="Back to What do you grow"
        >
          <span className="w-11 h-11 rounded-full flex items-center justify-center">
            <i className="fas fa-chevron-left text-lg text-[#081c15]" aria-hidden="true" />
          </span>
          <h2 className="text-[26px] font-extrabold text-[#081c15]">{info.label}</h2>
        </button>

        <h3 className="mt-5 text-[18px] font-extrabold text-[#081c15]">
          What are you planting?
        </h3>
        <button
          type="button"
          onClick={startAdding}
          className="mt-2 w-full max-w-xl min-h-[56px] px-5 flex items-center justify-between rounded-2xl border-2 border-[#40916c] bg-white text-left hover:bg-[#f1f8f2] transition"
        >
          <span className="text-[17px] text-[#52796f]">Click to choose a crop</span>
          <i className="fas fa-chevron-down text-[#2d6a4f]" aria-hidden="true" />
        </button>

        <h3 className="mt-8 mb-3 text-[18px] font-extrabold text-[#081c15]">
          {`Your ${info.label} crops`}
        </h3>
        {growing.length === 0 ? (
          <div className="farm-glass-card p-6 text-center text-[15px] text-[#52796f]">
            {`No ${info.label.toLowerCase()} crops yet. Click "Click to choose a crop" above to add your first one.`}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {growing.map((item) => (
              <CropCard
                key={item.id}
                plan={item}
                areaUnit={areaUnit}
                onOpen={() => openCrop(item)}
              />
            ))}
          </div>
        )}

        {finished.length ? (
          <>
            <button
              type="button"
              onClick={() => setShowFinished((open) => !open)}
              aria-expanded={showFinished}
              className="mt-5 min-h-[48px] px-4 rounded-full text-[16px] font-bold text-[#2d6a4f] hover:bg-white/60"
            >
              {showFinished ? "Hide finished crops" : `Finished crops (${finished.length})`}
            </button>
            {showFinished ? (
              <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                {finished.map((item) => (
                  <CropCard
                    key={item.id}
                    plan={item}
                    areaUnit={areaUnit}
                    onOpen={() => openCrop(item)}
                  />
                ))}
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    );
  } else {
    screen = (
      <div className="animate-fade-in max-w-5xl">
        <h2 className="text-[26px] font-extrabold text-[#081c15]">What do you grow?</h2>
        <p className="mt-1 mb-5 text-[16px] text-[#52796f]">Click one to see your crops.</p>
        {!hasFarm ? (
          <div className="farm-glass-card p-6 mb-5 text-center">
            <p className="text-[15px] text-[#52796f] mb-4">
              Set up your farm first. It takes a minute, then your crops go here.
            </p>
            <button type="button" className={btnPrimary} onClick={onSetUpFarm}>
              Set up my farm
            </button>
          </div>
        ) : null}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {CROP_CATEGORIES.map((item) => {
            const mine = (byCategory.get(item.key) ?? []).filter((p) => !isFinishedPlan(p));
            const readyNow = mine.filter((p) => cropStage(p).key === "harvest").length;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onView({ level: "category", category: item.key })}
                disabled={!hasFarm}
                className="farm-glass-card p-5 min-h-[104px] flex items-center gap-4 text-left hover:-translate-y-0.5 transition disabled:opacity-60 disabled:hover:translate-y-0"
              >
                <span className="w-14 h-14 shrink-0 rounded-full bg-[#e8f5e9] flex items-center justify-center">
                  <CategoryIcon category={item.key} className="text-[#2d6a4f] text-2xl" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[19px] font-extrabold text-[#081c15]">
                    {item.label}
                  </span>
                  <span className="block mt-0.5 text-[15px] text-[#52796f]">
                    {item.examples}
                  </span>
                  {mine.length ? (
                    <span className="block mt-1 text-[15px] font-bold text-[#2d6a4f]">
                      {`${mine.length} crop${mine.length === 1 ? "" : "s"}${
                        readyNow ? `, ${readyNow} to harvest now` : ""
                      }`}
                    </span>
                  ) : null}
                </span>
                <i className="fas fa-chevron-right text-gray-400" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div>
      {screen}

      {category && pickerOpen ? (
        <CropPicker
          category={category}
          selected={plantCrop || null}
          onPick={pickCrop}
          onClose={closePicker}
        />
      ) : null}
      {category && plantCrop ? (
        <PlantCropForm
          key={session}
          open={plantOpen}
          category={editing ? categoryOfPlan(editing) : category}
          cropName={plantCrop}
          plan={editing}
          fields={fields}
          areaUnit={areaUnit}
          saving={saving}
          onChangeCrop={changeCrop}
          onClose={closePlant}
          onSave={savePlan}
        />
      ) : null}
      {job && plan ? (
        <CropJobForm
          key={`${plan.id}:${job.type}:${job.label}`}
          job={job}
          plan={plan}
          areaUnit={areaUnit}
          workers={workers}
          meName={meName}
          stock={stock}
          saving={saving}
          onClose={() => setJob(null)}
          onSave={saveJob}
        />
      ) : null}

      {toast ? (
        <div
          role="status"
          className={`fixed top-6 left-1/2 -translate-x-1/2 z-[60] max-w-[90vw] px-5 py-3 rounded-full shadow-xl text-[15px] font-semibold flex items-center gap-2 ${
            toast.type === "success" ? "bg-[#1b4332] text-white" : "bg-[#c62828] text-white"
          }`}
        >
          <i
            className={`fas ${toast.type === "success" ? "fa-circle-check" : "fa-circle-exclamation"}`}
            aria-hidden="true"
          />
          {toast.text}
        </div>
      ) : null}
    </div>
  );
}

function CropCard({
  plan,
  areaUnit,
  onOpen,
}: {
  plan: CropPlanRow;
  areaUnit: AreaUnit;
  onOpen: () => void;
}) {
  const stage = cropStage(plan);
  const meta = [plan.field_name, formatArea(plan.planned_area_ha ?? plan.field_area_ha, areaUnit)]
    .filter(Boolean)
    .join("  |  ");
  return (
    <button
      type="button"
      onClick={onOpen}
      className="farm-glass-card p-5 text-left w-full hover:-translate-y-0.5 transition"
    >
      <span className="flex items-center gap-3">
        <span className="w-11 h-11 shrink-0 rounded-full bg-[#e8f5e9] flex items-center justify-center">
          <CategoryIcon category={categoryOfPlan(plan)} className="text-[#2d6a4f] text-lg" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[18px] font-extrabold text-[#081c15] truncate">
            {plan.crop_type}
          </span>
          {meta ? <span className="block text-[14px] text-[#52796f] truncate">{meta}</span> : null}
        </span>
        <StagePill stage={stage} />
      </span>
      <span className="block mt-4">
        <GrowthBar
          progress={stage.key === "planned" || stage.key === "failed" ? null : stage.progress}
        />
      </span>
      <span className="block mt-2 text-[15px] font-semibold text-[#081c15]">{stage.next}</span>
    </button>
  );
}
