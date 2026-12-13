import { useMemo, useState } from "react";
import { cropGrowth, type CropCategoryKey } from "../../../utils/cropCatalog";
import {
  addDays,
  daysBetween,
  estimateCrop,
  formatDay,
  formatKg,
  todayYmd,
  toYmd,
} from "../../../utils/cropPlanning";
import {
  areaUnitShort,
  formatArea,
  formatAreaNumber,
  fromHectares,
  num,
  parseAmount,
  toHectares,
  type AreaUnit,
  type CropFieldRow,
  type CropPlanPayload,
  type CropPlanRow,
} from "./cropTypes";
import {
  CategoryIcon,
  Chips,
  CropDialog,
  FormError,
  btnPrimary,
  inputBig,
  labelCls,
  linkBtn,
} from "./cropUi";

interface PlantCropFormProps {
  /** Hidden (answers kept) while the crop list is open to change the crop. */
  open: boolean;
  category: CropCategoryKey;
  cropName: string;
  /** Set when changing a crop that is already saved. */
  plan?: CropPlanRow | null;
  fields: CropFieldRow[];
  areaUnit: AreaUnit;
  saving: boolean;
  onChangeCrop: () => void;
  onClose: () => void;
  /** Resolves to a problem to show, or null when saved. */
  onSave: (payload: CropPlanPayload) => Promise<string | null>;
}

type When = "today" | "date" | "later";

/** The answers a new crop starts with, or the saved ones when changing one. */
function firstAnswers({
  plan,
  fields,
  activeFields,
  category,
  areaUnit,
}: {
  plan?: CropPlanRow | null;
  fields: CropFieldRow[];
  activeFields: CropFieldRow[];
  category: CropCategoryKey;
  areaUnit: AreaUnit;
}) {
  if (!plan) {
    return {
      fieldId: activeFields.length === 1 ? activeFields[0].id : "",
      when: "today" as When,
      pickedDate: "",
      wholeField: true,
      partArea: "",
      noFieldArea: "",
      harvestOverride: null as string | null,
      expectedOverride: null as string | null,
      variety: "",
      nursery: false,
    };
  }
  const today = todayYmd();
  const planted = toYmd(plan.planting_date);
  const field = fields.find((f) => f.id === plan.field_id);
  const fieldHa = num(field?.area_ha);
  const planHa = num(plan.planned_area_ha);
  const whole =
    !field || planHa === null || fieldHa === null || Math.abs(planHa - fieldHa) < 0.0001;
  const sizeText =
    planHa !== null ? formatAreaNumber(fromHectares(planHa, areaUnit), areaUnit) : "";
  // Keep what was saved when it differs from what the app would work out.
  const auto = estimateCrop({
    category,
    cropName: plan.crop_type,
    areaHa: planHa,
    plantingDate: planted,
  });
  const savedHarvest = toYmd(plan.expected_harvest_date);
  const savedKg = num(plan.expected_yield_kg);
  return {
    fieldId: plan.field_id ?? "",
    when: (planted ? (planted === today ? "today" : "date") : "later") as When,
    pickedDate: planted && planted !== today ? planted : "",
    wholeField: whole,
    partArea: !whole ? sizeText : "",
    noFieldArea: !field ? sizeText : "",
    harvestOverride:
      savedHarvest && savedHarvest !== auto.harvestDate ? savedHarvest : null,
    expectedOverride:
      savedKg !== null && savedKg !== auto.expectedKg ? String(savedKg) : null,
    variety: plan.variety ?? "",
    nursery: !!plan.is_nursery,
  };
}

/**
 * Screen 4, "Plant a crop": which field and when. The app works out the
 * area (whole field), harvest date, expected harvest and season; "Change"
 * lets the farmer correct them.
 */
export default function PlantCropForm({
  open,
  category,
  cropName,
  plan,
  fields,
  areaUnit,
  saving,
  onChangeCrop,
  onClose,
  onSave,
}: PlantCropFormProps) {
  const unitShort = areaUnitShort(areaUnit);
  const activeFields = useMemo(
    () =>
      fields.filter(
        (field) => field.status !== "inactive" || field.id === plan?.field_id,
      ),
    [fields, plan?.field_id],
  );

  // Answers start from the saved crop (when changing one) or the usual
  // choices. The parent gives each new crop a new key, so these start again.
  const [start] = useState(() =>
    firstAnswers({ plan, fields, activeFields, category, areaUnit }),
  );
  const [fieldId, setFieldId] = useState(start.fieldId);
  const [when, setWhen] = useState<When>(start.when);
  const [pickedDate, setPickedDate] = useState(start.pickedDate);
  const [wholeField, setWholeField] = useState(start.wholeField);
  const [partArea, setPartArea] = useState(start.partArea);
  const [noFieldArea, setNoFieldArea] = useState(start.noFieldArea);
  const [showChange, setShowChange] = useState(false);
  const [harvestOverride, setHarvestOverride] = useState(start.harvestOverride);
  const [expectedOverride, setExpectedOverride] = useState(start.expectedOverride);
  const [variety, setVariety] = useState(start.variety);
  const [nursery, setNursery] = useState(start.nursery);
  const [error, setError] = useState<string | null>(null);

  const field = activeFields.find((f) => f.id === fieldId) ?? null;
  const fieldHa = num(field?.area_ha);
  const plantingDate =
    when === "today" ? todayYmd() : when === "date" ? toYmd(pickedDate) : null;

  const typedArea = parseAmount(field ? partArea : noFieldArea);
  const areaHa = field
    ? wholeField
      ? fieldHa
      : typedArea !== null
        ? toHectares(typedArea, areaUnit)
        : null
    : typedArea !== null
      ? toHectares(typedArea, areaUnit)
      : null;

  const estimate = estimateCrop({ category, cropName, areaHa, plantingDate });
  const growth = cropGrowth(category, cropName);
  const harvestDate = harvestOverride ?? estimate.harvestDate;
  const expectedKg =
    expectedOverride !== null ? parseAmount(expectedOverride) : estimate.expectedKg;

  const areaText = field
    ? wholeField
      ? `Whole field${fieldHa !== null ? `, ${formatArea(fieldHa, areaUnit)}` : ""}`
      : areaHa !== null
        ? `Part of the field, ${formatArea(areaHa, areaUnit)}`
        : "Part of the field"
    : areaHa !== null
      ? (formatArea(areaHa, areaUnit) ?? "")
      : "Not set";
  const harvestText = harvestDate
    ? `About ${formatDay(harvestDate)}`
    : plantingDate
      ? growth.days
        ? "Not worked out"
        : "No harvest date for this crop"
      : "Once you plant";
  const expectedText =
    expectedKg !== null && expectedKg > 0
      ? formatKg(expectedKg)
      : growth.yieldKgHa
        ? "Add the size to work it out"
        : "Add it if you know";

  const fieldOptions = activeFields.map((f) => {
    const size = formatArea(f.area_ha, areaUnit);
    return { id: f.id, label: size ? `${f.name} (${size})` : f.name };
  });
  const whenOptions = [
    { id: "today", label: "Today" },
    { id: "date", label: "Pick a date" },
    // A crop already in the ground can't go back to "not yet".
    ...(plan?.planting_date ? [] : [{ id: "later", label: "Not yet" }]),
  ];

  const save = async () => {
    setError(null);
    if (when === "date" && !plantingDate) {
      setError("Pick the planting date, or tap Today or Not yet.");
      return;
    }
    if (field && !wholeField) {
      if (typedArea === null || typedArea <= 0) {
        setShowChange(true);
        setError(`Type how much of the field in ${unitShort}, or tap Whole field.`);
        return;
      }
      if (fieldHa !== null && areaHa !== null && areaHa > fieldHa * 1.0001) {
        setShowChange(true);
        setError(
          `${field.name} is ${formatArea(fieldHa, areaUnit)}. Type a smaller size, or tap Whole field.`,
        );
        return;
      }
    }
    if (!field && noFieldArea.trim() && (typedArea === null || typedArea <= 0)) {
      setError(`Type the size as a number, e.g. 2.5 (${unitShort}).`);
      return;
    }
    if (
      expectedOverride !== null &&
      expectedOverride.trim() &&
      parseAmount(expectedOverride) === null
    ) {
      setShowChange(true);
      setError("Type the expected harvest in kilograms as a number, e.g. 25000.");
      return;
    }
    if (harvestDate && plantingDate && daysBetween(plantingDate, harvestDate) <= 0) {
      setShowChange(true);
      setError("The harvest date must be after the planting date.");
      return;
    }

    const payload: CropPlanPayload = {
      crop_type: cropName,
      category,
      field_id: field?.id ?? null,
      planned_area_ha: areaHa !== null ? Number(areaHa.toFixed(4)) : null,
      planting_date: plantingDate,
      expected_harvest_date: harvestDate,
      expected_yield_kg: expectedKg !== null && expectedKg > 0 ? expectedKg : null,
      season: estimate.season,
      variety: variety.trim() || null,
      is_nursery: nursery,
    };
    setError(await onSave(payload));
  };

  return (
    <CropDialog
      open={open}
      title={plan ? "Change crop details" : "Plant a crop"}
      onClose={onClose}
      footer={
        <>
          <FormError message={error} />
          <button
            type="button"
            className={`${btnPrimary} w-full`}
            onClick={save}
            disabled={saving}
          >
            {saving ? <i className="fas fa-spinner fa-spin" aria-hidden="true" /> : null}
            {plan ? "Save changes" : "Save crop"}
          </button>
        </>
      }
    >
      <div className="space-y-6">
        <div>
          <span className={labelCls}>Crop</span>
          <div className="flex items-center gap-3 min-h-[56px] px-4 rounded-xl bg-[#f1f8f2] border border-[#d8f3dc]">
            <CategoryIcon category={category} className="text-[#2d6a4f] text-lg" />
            <span className="flex-1 text-[17px] font-bold text-[#081c15]">{cropName}</span>
            <button type="button" className={linkBtn} onClick={onChangeCrop}>
              Change
            </button>
          </div>
        </div>

        <div>
          <span className={labelCls}>Which field?</span>
          {activeFields.length === 0 ? (
            <>
              <p className="text-[14px] text-[#52796f] mb-2">
                No fields yet. Type the size here, or add your fields under
                Fields so you never type it again.
              </p>
              <div className="flex items-center gap-3">
                <input
                  className={`${inputBig} max-w-[180px]`}
                  value={noFieldArea}
                  onChange={(event) => setNoFieldArea(event.target.value)}
                  inputMode="decimal"
                  placeholder="Size"
                  aria-label={`Size in ${unitShort}`}
                />
                <span className="text-[16px] font-semibold text-[#52796f]">{unitShort}</span>
              </div>
            </>
          ) : activeFields.length <= 6 ? (
            <Chips
              options={fieldOptions}
              value={fieldId}
              onChange={setFieldId}
              label="Which field?"
              allowClear
            />
          ) : (
            <select
              className={inputBig}
              value={fieldId}
              onChange={(event) => setFieldId(event.target.value)}
              aria-label="Which field?"
            >
              <option value="">Choose the field</option>
              {fieldOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          )}
        </div>

        <div>
          <span className={labelCls}>When do you plant?</span>
          <Chips
            options={whenOptions}
            value={when}
            onChange={(id) => setWhen(id as When)}
            label="When do you plant?"
          />
          {when === "date" ? (
            <input
              type="date"
              className={`${inputBig} mt-3 max-w-[240px]`}
              value={pickedDate}
              onChange={(event) => setPickedDate(event.target.value)}
              aria-label="Planting day"
            />
          ) : null}
        </div>

        <div className="rounded-2xl bg-[#f8f9fa] border border-black/5 p-4">
          <div className="flex items-center justify-between gap-3 mb-2">
            <span className="text-[15px] font-bold text-[#081c15]">
              We worked this out for you:
            </span>
            <button
              type="button"
              className={linkBtn}
              onClick={() => setShowChange((s) => !s)}
              aria-expanded={showChange}
            >
              {showChange ? "Done" : "Change"}
            </button>
          </div>
          <dl className="divide-y divide-black/5">
            {[
              ["Area", areaText],
              ["Harvest", harvestText],
              ["Expected", expectedText],
              ["Season", estimate.season],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-2">
                <dt className="text-[15px] text-[#52796f]">{label}</dt>
                <dd className="text-[15px] font-semibold text-[#081c15] text-right">{value}</dd>
              </div>
            ))}
          </dl>

          {showChange ? (
            <div className="mt-3 pt-4 border-t border-black/10 space-y-5">
              {field ? (
                <div>
                  <span className={labelCls}>How much of the field?</span>
                  <Chips
                    options={[
                      {
                        id: "whole",
                        label: `Whole field${fieldHa !== null ? ` (${formatArea(fieldHa, areaUnit)})` : ""}`,
                      },
                      { id: "part", label: "Part of it" },
                    ]}
                    value={wholeField ? "whole" : "part"}
                    onChange={(id) => setWholeField(id === "whole")}
                    label="How much of the field?"
                  />
                  {!wholeField ? (
                    <div className="flex items-center gap-3 mt-3">
                      <input
                        className={`${inputBig} max-w-[180px]`}
                        value={partArea}
                        onChange={(event) => setPartArea(event.target.value)}
                        inputMode="decimal"
                        placeholder="Size"
                        aria-label={`Size in ${unitShort}`}
                      />
                      <span className="text-[16px] font-semibold text-[#52796f]">{unitShort}</span>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {plantingDate ? (
                <div>
                  <label className={labelCls} htmlFor="crop-harvest-date">
                    Harvest date
                  </label>
                  <input
                    id="crop-harvest-date"
                    type="date"
                    className={`${inputBig} max-w-[240px]`}
                    value={harvestDate ?? ""}
                    min={addDays(plantingDate, 1)}
                    onChange={(event) => setHarvestOverride(event.target.value || null)}
                  />
                </div>
              ) : null}

              <div>
                <label className={labelCls} htmlFor="crop-expected-kg">
                  Expected harvest (kg)
                </label>
                <input
                  id="crop-expected-kg"
                  className={`${inputBig} max-w-[240px]`}
                  value={
                    expectedOverride ??
                    (estimate.expectedKg ? String(estimate.expectedKg) : "")
                  }
                  onChange={(event) => setExpectedOverride(event.target.value)}
                  inputMode="decimal"
                  placeholder="e.g. 25000"
                />
              </div>

              <div>
                <label className={labelCls} htmlFor="crop-variety">
                  Variety (optional)
                </label>
                <input
                  id="crop-variety"
                  className={inputBig}
                  value={variety}
                  onChange={(event) => setVariety(event.target.value)}
                  placeholder="e.g. Star 9037"
                  maxLength={100}
                />
              </div>

              <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
                <input
                  type="checkbox"
                  className="w-5 h-5 accent-[#2d6a4f]"
                  checked={nursery}
                  onChange={(event) => setNursery(event.target.checked)}
                />
                <span className="text-[15px] text-[#081c15]">
                  Growing seedlings to sell (nursery)
                </span>
              </label>
            </div>
          ) : null}
        </div>
      </div>
    </CropDialog>
  );
}
