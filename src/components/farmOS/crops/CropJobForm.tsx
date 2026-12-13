import { useState } from "react";
import {
  addDays,
  formatKg,
  todayYmd,
  toYmd,
  type CropJob,
} from "../../../utils/cropPlanning";
import {
  areaUnitShort,
  formatArea,
  num,
  parseAmount,
  toHectares,
  type AreaUnit,
  type CropActivityPayload,
  type CropPlanRow,
  type CropStockRow,
  type CropWorkerRow,
} from "./cropTypes";
import {
  Chips,
  CropDialog,
  FormError,
  btnPrimary,
  inputBig,
  labelCls,
  linkBtn,
} from "./cropUi";

interface CropJobFormProps {
  job: CropJob;
  plan: CropPlanRow;
  areaUnit: AreaUnit;
  workers: CropWorkerRow[];
  /** The person signed in, for "By: you (Tendai)". */
  meName: string;
  stock: CropStockRow[];
  saving: boolean;
  onClose: () => void;
  /** Resolves to a problem to show, or null when saved. */
  onSave: (payload: CropActivityPayload) => Promise<string | null>;
}

type When = "today" | "yesterday" | "date";
const ME = "me";
const TYPED = "__typed";

const stockLabel = (item: CropStockRow) => {
  const left = num(item.quantity);
  return left !== null
    ? `${item.name} (${Number(left.toFixed(2))} ${item.unit ?? ""} left)`.replace(" )", ")")
    : item.name;
};

/**
 * Screen 6, "Log the job" (and Harvest: "How much?"). Opens from the crop, so
 * crop, field, date (today), area (whole field) and person (you) are filled.
 * Shown only while open (one per job), so each opening starts fresh.
 */
export default function CropJobForm({
  job,
  plan,
  areaUnit,
  workers,
  meName,
  stock,
  saving,
  onClose,
  onSave,
}: CropJobFormProps) {
  const unitShort = areaUnitShort(areaUnit);
  const isHarvest = job.type === "harvesting";
  const needsName = job.type === "other" && !job.name;

  const [when, setWhen] = useState<When>("today");
  const [pickedDate, setPickedDate] = useState("");
  const [wholeField, setWholeField] = useState(true);
  const [partArea, setPartArea] = useState("");
  const [jobName, setJobName] = useState("");
  const [productId, setProductId] = useState("");
  const [productText, setProductText] = useState("");
  const [amount, setAmount] = useState("");
  const [unit, setUnit] = useState(job.units?.[0] ?? "");
  const [cost, setCost] = useState("");
  const [costTouched, setCostTouched] = useState(false);
  const [note, setNote] = useState("");
  const [by, setBy] = useState(ME);
  const [changingBy, setChangingBy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stockTypes = job.stockTypes ?? [];
  const products = stock.filter((item) => stockTypes.includes(item.item_type));
  const stockItem = products.find((item) => item.id === productId) ?? null;
  const typingProduct = productId === TYPED || products.length === 0;
  const shownUnit = stockItem?.unit || unit;

  // "The app does the sums": cost from the Stock price until the farmer types one.
  const amountValue = parseAmount(amount);
  const unitCost = num(stockItem?.unit_cost_usd);
  const autoCost =
    stockItem && unitCost !== null && amountValue !== null
      ? Number((unitCost * amountValue).toFixed(2))
      : null;
  const costText = costTouched ? cost : autoCost !== null ? String(autoCost) : cost;

  const planHa = num(plan.planned_area_ha) ?? num(plan.field_area_ha);
  const plantedOn = toYmd(plan.planting_date);
  const meta = [plan.field_name, formatArea(planHa, areaUnit)]
    .filter(Boolean)
    .join("  |  ");
  const activeWorkers = workers.filter((worker) => worker.is_active !== false);
  const byName = by === ME ? null : activeWorkers.find((w) => w.id === by)?.full_name;
  const expected = num(plan.expected_yield_kg);
  const soFar = num(plan.harvested_kg) ?? 0;
  const today = todayYmd();

  const save = async () => {
    setError(null);
    const date =
      when === "today" ? today : when === "yesterday" ? addDays(today, -1) : toYmd(pickedDate);
    if (!date) {
      setError("Pick the day, or tap Today or Yesterday.");
      return;
    }
    if (date > today) {
      setError("The date can't be in the future.");
      return;
    }
    if (needsName && !jobName.trim()) {
      setError("Type the job you did, e.g. Fencing.");
      return;
    }
    if (isHarvest && !(amountValue && amountValue > 0)) {
      setError("Type how many kilograms you harvested, e.g. 850.");
      return;
    }
    if (!isHarvest && amount.trim() && amountValue === null) {
      setError("Type the amount as a number, e.g. 5.");
      return;
    }
    const costValue = costText.trim() ? parseAmount(costText) : null;
    if (costText.trim() && costValue === null) {
      setError("Type the cost as a number of dollars, e.g. 20.");
      return;
    }
    const partValue = parseAmount(partArea);
    let areaHa = planHa;
    if (planHa !== null && !wholeField) {
      if (partValue === null || partValue <= 0) {
        setError(`Type how much of the field in ${unitShort}, or tap Whole field.`);
        return;
      }
      areaHa = toHectares(partValue, areaUnit);
      if (areaHa > planHa * 1.0001) {
        setError("That is bigger than the crop. Type a smaller size, or tap Whole field.");
        return;
      }
    }

    const payload: CropActivityPayload = {
      crop_plan_id: plan.id,
      field_id: plan.field_id ?? null,
      activity_type: job.type,
      activity_date: date,
      area_covered_ha: areaHa !== null ? Number(areaHa.toFixed(4)) : null,
      description: job.type === "other" ? (job.name ?? jobName.trim()) : null,
      notes: note.trim() || null,
      logged_by: by === ME ? null : by,
      quantity: amountValue,
      unit: isHarvest ? "kg" : amountValue !== null ? shownUnit || null : null,
      cost_usd: costValue && costValue > 0 ? costValue : null,
      inventory_id: stockItem?.id ?? null,
      inputs_used: stockItem ? null : productText.trim() || null,
    };
    setError(await onSave(payload));
  };

  return (
    <CropDialog
      open
      title={`${job.label}: ${plan.crop_type}`}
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
            Save
          </button>
        </>
      }
    >
      <div className="space-y-6">
        {meta ? <p className="text-[15px] text-[#52796f] -mt-1">{meta}</p> : null}

        {needsName ? (
          <div>
            <label className={labelCls} htmlFor="crop-job-name">
              What job did you do?
            </label>
            <input
              id="crop-job-name"
              className={inputBig}
              value={jobName}
              onChange={(event) => setJobName(event.target.value)}
              placeholder="e.g. Fencing"
              maxLength={100}
              autoFocus
            />
          </div>
        ) : null}

        <div>
          <span className={labelCls}>When?</span>
          <Chips
            options={[
              { id: "today", label: "Today" },
              { id: "yesterday", label: "Yesterday" },
              { id: "date", label: "Pick a date" },
            ]}
            value={when}
            onChange={(id) => setWhen(id as When)}
            label="When?"
          />
          {when === "date" ? (
            <input
              type="date"
              className={`${inputBig} mt-3 max-w-[240px]`}
              value={pickedDate}
              max={today}
              onChange={(event) => setPickedDate(event.target.value)}
              aria-label="Day of the job"
            />
          ) : null}
        </div>

        {isHarvest ? (
          <div>
            <label className={labelCls} htmlFor="crop-harvest-kg">
              How much did you harvest?
            </label>
            <div className="flex items-center gap-3">
              <input
                id="crop-harvest-kg"
                className="w-full max-w-[220px] min-h-[64px] rounded-2xl border-2 border-[#40916c] bg-white px-4 text-[28px] font-extrabold text-[#081c15] focus:outline-none focus:ring-4 focus:ring-[#40916c]/20"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                inputMode="decimal"
                placeholder="0"
                autoFocus
              />
              <span className="text-[22px] font-bold text-[#52796f]">kg</span>
            </div>
            <p className="mt-2 text-[14px] text-[#52796f]">
              {[expected ? `Expected ${formatKg(expected)}` : null, `So far ${formatKg(soFar)}`]
                .filter(Boolean)
                .join("  |  ")}
            </p>
          </div>
        ) : null}

        {planHa !== null ? (
          <div>
            <span className={labelCls}>Where?</span>
            <Chips
              options={[
                { id: "whole", label: `Whole field (${formatArea(planHa, areaUnit)})` },
                { id: "part", label: "Part of it" },
              ]}
              value={wholeField ? "whole" : "part"}
              onChange={(id) => setWholeField(id === "whole")}
              label="Where?"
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

        {job.asksProduct ? (
          <div className="space-y-4">
            <div>
              <label className={labelCls} htmlFor="crop-job-product">
                What did you use?
              </label>
              {products.length ? (
                <select
                  id="crop-job-product"
                  className={inputBig}
                  value={productId}
                  onChange={(event) => setProductId(event.target.value)}
                >
                  <option value="">Choose product</option>
                  <optgroup label="From your Stock">
                    {products.map((item) => (
                      <option key={item.id} value={item.id}>
                        {stockLabel(item)}
                      </option>
                    ))}
                  </optgroup>
                  <option value={TYPED}>Not in Stock? Type its name</option>
                </select>
              ) : (
                <p className="text-[14px] text-[#52796f] mb-2">
                  Nothing in Stock yet. Type its name.
                </p>
              )}
              {typingProduct ? (
                <input
                  id={products.length ? undefined : "crop-job-product"}
                  className={`${inputBig} ${products.length ? "mt-3" : ""}`}
                  value={productText}
                  onChange={(event) => setProductText(event.target.value)}
                  placeholder="Product name"
                  aria-label="Product name"
                  maxLength={200}
                />
              ) : null}
            </div>
            <div>
              <label className={labelCls} htmlFor="crop-job-amount">
                How much?
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="crop-job-amount"
                  className={`${inputBig} max-w-[180px]`}
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  inputMode="decimal"
                  placeholder="e.g. 5"
                />
                {stockItem?.unit ? (
                  <span className="text-[16px] font-semibold text-[#52796f]">
                    {stockItem.unit}
                  </span>
                ) : job.units?.length ? (
                  <select
                    className={`${inputBig} max-w-[160px]`}
                    value={unit}
                    onChange={(event) => setUnit(event.target.value)}
                    aria-label="Unit"
                  >
                    {job.units.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        <div>
          <label className={labelCls} htmlFor="crop-job-cost">
            Cost (optional)
          </label>
          <div className="flex items-center gap-2">
            <span className="text-[18px] font-bold text-[#52796f]">$</span>
            <input
              id="crop-job-cost"
              className={`${inputBig} max-w-[200px]`}
              value={costText}
              onChange={(event) => {
                setCostTouched(true);
                setCost(event.target.value);
              }}
              inputMode="decimal"
              placeholder="0"
            />
          </div>
          {autoCost !== null && !costTouched ? (
            <p className="mt-2 text-[14px] text-[#52796f]">
              Worked out from the Stock price. Change it if needed.
            </p>
          ) : null}
        </div>

        <div>
          <label className={labelCls} htmlFor="crop-job-note">
            Note (optional)
          </label>
          <textarea
            id="crop-job-note"
            className={`${inputBig} py-3 min-h-[88px] resize-y`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Anything to remember"
            maxLength={2000}
          />
        </div>

        <div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[15px] text-[#081c15]">
              {by === ME
                ? `By: you${meName ? ` (${meName})` : ""}`
                : `By: ${byName ?? "a worker"}`}
            </span>
            {activeWorkers.length ? (
              <button
                type="button"
                className={linkBtn}
                onClick={() => setChangingBy((value) => !value)}
                aria-expanded={changingBy}
              >
                {changingBy ? "Done" : "Change"}
              </button>
            ) : null}
          </div>
          {changingBy ? (
            <div className="mt-3">
              <Chips
                options={[
                  { id: ME, label: "Me" },
                  ...activeWorkers.map((worker) => ({
                    id: worker.id,
                    label: worker.full_name,
                  })),
                ]}
                value={by}
                onChange={(id) => {
                  setBy(id || ME);
                  setChangingBy(false);
                }}
                label="Who did the job?"
              />
            </div>
          ) : null}
        </div>

        {plantedOn === null && job.type === "planting" ? (
          <p className="text-[14px] text-[#52796f]">
            Saving this sets the crop's planting day.
          </p>
        ) : null}
      </div>
    </CropDialog>
  );
}
