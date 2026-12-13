import { useEffect, useRef, useState } from "react";
import { cropGrowth } from "../../../utils/cropCatalog";
import {
  MAIN_JOBS,
  MORE_JOBS,
  cropStage,
  extraJobGroups,
  formatKg,
  formatMoney,
  historyLabel,
  relativeDay,
  type CropJob,
} from "../../../utils/cropPlanning";
import {
  formatArea,
  isFinishedPlan,
  num,
  type AreaUnit,
  type CropActivityRow,
  type CropPlanRow,
} from "./cropTypes";
import {
  ConfirmDialog,
  CropDialog,
  GrowthBar,
  JobIconView,
  StageLine,
  btnSecondary,
} from "./cropUi";

type PlanStatus = "harvested" | "failed" | "active";

interface CropPageProps {
  plan: CropPlanRow;
  /** This crop's jobs, newest first; null while loading. */
  activities: CropActivityRow[] | null;
  areaUnit: AreaUnit;
  onBack: () => void;
  onJob: (job: CropJob) => void;
  onChangeDetails: () => void;
  onSetStatus: (status: PlanStatus) => Promise<boolean>;
  onRemove: () => Promise<boolean>;
  onRemoveJob: (activity: CropActivityRow) => Promise<boolean>;
}

type Confirm =
  | { kind: "job"; activity: CropActivityRow }
  | { kind: "remove" }
  | { kind: "finish" };

/**
 * Screen 5, the crop page: one folder per crop. Stage and next step,
 * expected harvest and money spent, one-click jobs, and the crop's history.
 */
export default function CropPage({
  plan,
  activities,
  areaUnit,
  onBack,
  onJob,
  onChangeDetails,
  onSetStatus,
  onRemove,
  onRemoveJob,
}: CropPageProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [busy, setBusy] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // The "..." menu closes on a click elsewhere or Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const stage = cropStage(plan);
  const growth = cropGrowth(plan.category, plan.crop_type);
  const area = formatArea(plan.planned_area_ha ?? plan.field_area_ha, areaUnit);
  const meta = [plan.field_name, area, plan.season ? `${plan.season} season` : null]
    .filter(Boolean)
    .join("  |  ");
  const expected = num(plan.expected_yield_kg) ?? 0;
  const harvested = num(plan.harvested_kg) ?? 0;
  const finished = isFinishedPlan(plan);
  const extras = extraJobGroups(plan);

  const runConfirm = async () => {
    if (!confirm) return;
    setBusy(true);
    const ok =
      confirm.kind === "job"
        ? await onRemoveJob(confirm.activity)
        : confirm.kind === "remove"
          ? await onRemove()
          : await onSetStatus("harvested");
    setBusy(false);
    if (ok) setConfirm(null);
  };

  const menuItem = (label: string, action: () => void, red?: boolean) => (
    <button
      type="button"
      role="menuitem"
      onClick={() => {
        setMenuOpen(false);
        action();
      }}
      className={`w-full text-left px-4 min-h-[48px] text-[15px] font-semibold hover:bg-[#f8f9fa] ${
        red ? "text-[#c62828]" : "text-[#081c15]"
      }`}
    >
      {label}
    </button>
  );

  const confirmText =
    confirm?.kind === "job"
      ? {
          title: "Remove this job?",
          message: `${historyLabel(confirm.activity)}, ${relativeDay(
            confirm.activity.activity_date,
          ).toLowerCase()}.${
            (num(confirm.activity.cost_usd) ?? 0) > 0
              ? ` Its cost (${formatMoney(confirm.activity.cost_usd)}) comes off your Finance.`
              : ""
          }${confirm.activity.inventory_id ? " What it used goes back into Stock." : ""}`,
          confirmLabel: "Remove",
          cancelLabel: "Keep it",
          danger: true,
        }
      : confirm?.kind === "remove"
        ? {
            title: `Remove ${plan.crop_type}?`,
            message:
              "The crop, its jobs and the costs its jobs added to Finance are removed. This can't be undone.",
            confirmLabel: "Remove",
            cancelLabel: "Keep it",
            danger: true,
          }
        : {
            title: "Harvest finished?",
            message: `This closes ${plan.crop_type}: ${formatKg(harvested)} harvested.`,
            confirmLabel: "Yes, finished",
            cancelLabel: "Not yet",
            danger: false,
          };

  return (
    <div className="animate-fade-in">
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to your crops"
          className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-[#081c15] hover:bg-white/70"
        >
          <i className="fas fa-chevron-left text-lg" aria-hidden="true" />
        </button>
        <div className="flex-1 min-w-0 pt-1">
          <h2 className="text-[26px] font-extrabold text-[#081c15] leading-tight break-words">
            {plan.crop_type}
            {plan.variety ? (
              <span className="ml-2 text-[16px] font-semibold text-[#52796f]">
                {plan.variety}
              </span>
            ) : null}
          </h2>
          {meta ? <p className="mt-1 text-[15px] text-[#52796f]">{meta}</p> : null}
        </div>
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="More for this crop"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="w-11 h-11 rounded-full flex items-center justify-center text-[#081c15] hover:bg-white/70"
          >
            <i className="fas fa-ellipsis text-lg" aria-hidden="true" />
          </button>
          {menuOpen ? (
            <div
              role="menu"
              className="absolute right-0 mt-1 w-64 z-30 bg-white rounded-2xl shadow-xl border border-black/5 py-2 overflow-hidden"
            >
              {menuItem("Change details", onChangeDetails)}
              {finished ? (
                menuItem("Open this crop again", () => void onSetStatus("active"))
              ) : (
                <>
                  {menuItem("Harvest is finished", () => void onSetStatus("harvested"))}
                  {menuItem("The crop failed", () => void onSetStatus("failed"))}
                </>
              )}
              <div className="my-1 border-t border-black/5" />
              {menuItem("Remove this crop", () => setConfirm({ kind: "remove" }), true)}
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
        <div className="space-y-5">
          <div className="farm-glass-card p-5 sm:p-6">
            <StageLine stage={stage} />
            <p className="mt-5 text-[20px] font-extrabold text-[#081c15]" aria-live="polite">
              {stage.next}
            </p>
            <div className="mt-3">
              <GrowthBar
                progress={
                  stage.key === "planned" || stage.key === "failed" ? null : stage.progress
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="farm-glass-card p-5">
              <div className="text-[14px] font-semibold text-[#52796f]">
                {harvested > 0 ? "Harvested so far" : "Expected harvest"}
              </div>
              <div className="mt-1 text-[20px] sm:text-[24px] font-extrabold text-[#081c15] leading-tight break-words">
                {harvested > 0
                  ? formatKg(harvested)
                  : expected > 0
                    ? formatKg(expected)
                    : growth.yieldKgHa
                      ? "-"
                      : "Not counted"}
              </div>
              {harvested > 0 && expected > 0 ? (
                <div className="text-[14px] text-[#52796f]">{`of about ${formatKg(expected)}`}</div>
              ) : null}
            </div>
            <div className="farm-glass-card p-5">
              <div className="text-[14px] font-semibold text-[#52796f]">Spent so far</div>
              <div className="mt-1 text-[20px] sm:text-[24px] font-extrabold text-[#081c15] leading-tight break-words">
                {formatMoney(plan.spent_usd)}
              </div>
            </div>
          </div>

          {stage.key === "harvest" && harvested > 0 && !growth.repeat && !finished ? (
            <button
              type="button"
              className={`${btnSecondary} w-full`}
              onClick={() => setConfirm({ kind: "finish" })}
            >
              <i className="fas fa-flag-checkered" aria-hidden="true" />
              Harvest is finished
            </button>
          ) : null}

          {finished ? (
            <div className="farm-glass-card p-5 text-center text-[15px] text-[#52796f]">
              {plan.status === "harvested"
                ? "This crop is finished. Its history is kept here."
                : "This crop was stopped. Its history is kept here."}
            </div>
          ) : (
            <div>
              <h3 className="text-[18px] font-extrabold text-[#081c15] mb-3">
                What did you do today?
              </h3>
              <div className="grid grid-cols-3 gap-3">
                {MAIN_JOBS.map((job) => (
                  <button
                    key={job.type}
                    type="button"
                    onClick={() => onJob(job)}
                    className="farm-glass-card min-h-[104px] p-3 flex flex-col items-center justify-center gap-2 hover:-translate-y-0.5 hover:border-[#40916c] transition"
                  >
                    <span className="w-12 h-12 rounded-full bg-[#e8f5e9] flex items-center justify-center">
                      <JobIconView icon={job.icon} className="text-[#2d6a4f] text-xl" />
                    </span>
                    <span className="text-[16px] font-bold text-[#081c15]">{job.label}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                className="mt-3 w-full min-h-[48px] rounded-[60px] text-[16px] font-bold text-[#2d6a4f] hover:bg-white/70 flex items-center justify-center gap-2"
              >
                More jobs <i className="fas fa-chevron-right text-sm" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <div className="farm-glass-card p-5 sm:p-6">
          <h3 className="text-[18px] font-extrabold text-[#081c15] mb-2">History</h3>
          {activities === null ? (
            <p className="py-6 text-center text-[15px] text-[#52796f]">
              <i className="fas fa-spinner fa-spin mr-2" aria-hidden="true" />
              Loading
            </p>
          ) : activities.length === 0 ? (
            <p className="py-6 text-center text-[15px] text-[#52796f]">
              No jobs yet. Click a job to log it.
            </p>
          ) : (
            <ul className="divide-y divide-black/5">
              {activities.map((activity) => {
                const cost = num(activity.cost_usd) ?? 0;
                const quantity = num(activity.quantity);
                const detail = [
                  activity.inventory_name || activity.inputs_used,
                  quantity && activity.activity_type !== "harvesting"
                    ? `${quantity} ${activity.unit ?? ""}`.trim()
                    : null,
                  cost > 0 ? formatMoney(cost) : null,
                ]
                  .filter(Boolean)
                  .join("  |  ");
                return (
                  <li key={activity.id} className="flex items-center gap-3 py-3">
                    <div className="flex-1 min-w-0">
                      <div className="text-[16px] font-bold text-[#081c15] break-words">
                        {historyLabel(activity)}
                      </div>
                      {detail ? (
                        <div className="text-[14px] text-[#52796f] truncate">{detail}</div>
                      ) : null}
                      {activity.notes ? (
                        <div className="text-[14px] text-[#52796f] italic break-words">
                          {activity.notes}
                        </div>
                      ) : null}
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[14px] font-semibold text-[#081c15]">
                        {relativeDay(activity.activity_date)}
                      </div>
                      <div className="text-[13px] text-[#52796f] max-w-[120px] truncate">
                        {activity.logged_by_name || "You"}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirm({ kind: "job", activity })}
                      aria-label={`Remove ${historyLabel(activity)}`}
                      title="Remove"
                      className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-gray-400 hover:text-[#c62828] hover:bg-[#ffebee]"
                    >
                      <i className="fas fa-trash-can" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <CropDialog
        open={moreOpen}
        title="More jobs"
        onClose={() => setMoreOpen(false)}
        closeOnBackdrop
      >
        {[{ title: null as string | null, jobs: MORE_JOBS }, ...extras].map((group) => (
          <div key={group.title ?? "more"} className="mb-4">
            {group.title ? (
              <h3 className="mb-1 text-[13px] font-bold uppercase tracking-wide text-[#52796f]">
                {group.title}
              </h3>
            ) : null}
            <ul>
              {group.jobs.map((job) => (
                <li key={`${job.type}:${job.label}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onJob(job);
                    }}
                    className="w-full min-h-[48px] flex items-center justify-between px-3 rounded-xl text-left text-[16px] text-[#081c15] border-b border-black/5 hover:bg-[#f8f9fa]"
                  >
                    {job.label}
                    <i className="fas fa-chevron-right text-sm text-gray-400" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <button
          type="button"
          onClick={() => {
            setMoreOpen(false);
            onJob({ type: "other", label: "Other job", done: "Other job" });
          }}
          className="w-full min-h-[48px] flex items-center justify-between px-3 rounded-xl text-left text-[16px] font-bold text-[#2d6a4f] hover:bg-[#e8f5e9]"
        >
          Other (type it)
          <i className="fas fa-chevron-right text-sm" aria-hidden="true" />
        </button>
      </CropDialog>

      <ConfirmDialog
        open={confirm !== null}
        title={confirmText.title}
        message={confirmText.message}
        confirmLabel={confirmText.confirmLabel}
        cancelLabel={confirmText.cancelLabel}
        danger={confirmText.danger}
        busy={busy}
        onConfirm={() => void runConfirm()}
        onCancel={() => (busy ? undefined : setConfirm(null))}
      />
    </div>
  );
}
