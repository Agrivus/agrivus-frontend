import { useEffect, useRef, type ReactNode } from "react";
import {
  STAGE_STEPS,
  type CropStage,
  type JobIcon,
} from "../../../utils/cropPlanning";

// Shared looks for the Crops screens (same colours as the rest of Farm OS).
export const btnPrimary =
  "inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-[60px] bg-[#2d6a4f] text-white font-bold text-[15px] shadow-md transition hover:bg-[#40916c] disabled:opacity-60 disabled:cursor-not-allowed";
export const btnSecondary =
  "inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-[60px] border-2 border-[#2d6a4f] bg-white text-[#2d6a4f] font-bold text-[15px] transition hover:bg-[#e8f5e9] disabled:opacity-60 disabled:cursor-not-allowed";
export const btnDanger =
  "inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-[60px] bg-[#e63946] text-white font-bold text-[15px] shadow-md transition hover:bg-[#c62828] disabled:opacity-60 disabled:cursor-not-allowed";
export const linkBtn =
  "text-[15px] font-bold text-[#2d6a4f] hover:underline px-1 py-1";
export const inputBig =
  "w-full min-h-[48px] rounded-xl border border-[#dad7cd] bg-white px-4 text-[16px] text-[#081c15] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#40916c]/30 focus:border-[#40916c]";
export const labelCls = "block text-[15px] font-bold text-[#081c15] mb-2";

const CATEGORY_ICONS: Record<string, string> = {
  agronomy: "fa-wheat-awn",
  horticulture: "fa-apple-whole",
  plantation: "fa-tree",
  pasture: "fa-leaf",
};

/** The picture beside each category (and on its crops). */
export function CategoryIcon({
  category,
  className = "",
}: {
  category?: string | null;
  className?: string;
}) {
  return (
    <i
      className={`fas ${CATEGORY_ICONS[category ?? ""] ?? "fa-apple-whole"} ${className}`}
      aria-hidden="true"
    />
  );
}

const JOB_ICONS: Record<JobIcon, string> = {
  plant: "fa-seedling",
  fertilise: "fa-bucket",
  spray: "fa-spray-can",
  water: "fa-droplet",
  weed: "fa-trowel",
  harvest: "fa-basket-shopping",
};

export function JobIconView({
  icon,
  className = "",
}: {
  icon?: JobIcon;
  className?: string;
}) {
  return (
    <i
      className={`fas ${icon ? JOB_ICONS[icon] : "fa-list-check"} ${className}`}
      aria-hidden="true"
    />
  );
}

/** "Growing", "Harvest now"... (strong when the crop needs the farmer). */
export function StagePill({ stage }: { stage: CropStage }) {
  const strong = stage.key === "harvest";
  const muted = stage.key === "done" || stage.key === "failed";
  const cls = strong
    ? "bg-[#2d6a4f] text-white"
    : muted
      ? "bg-gray-100 text-gray-600"
      : "bg-[#e8f5e9] text-[#1b4332]";
  return (
    <span
      className={`shrink-0 rounded-full px-3 py-1 text-[13px] font-bold whitespace-nowrap ${cls}`}
    >
      {stage.pill}
    </span>
  );
}

/** Planned - Planted - Growing - Harvest, with the current step big. */
export function StageLine({ stage }: { stage: CropStage }) {
  const current = stage.key === "failed" ? -1 : stage.step;
  const reached = (index: number) => stage.key === "done" || index <= current;
  const last = STAGE_STEPS.length - 1;
  return (
    <ol className="flex w-full" aria-label={`Stage: ${stage.pill}`}>
      {STAGE_STEPS.map((step, index) => {
        const done = index < current || stage.key === "done";
        const isNow = index === current && stage.key !== "done";
        return (
          <li
            key={step.key}
            className="flex-1 flex flex-col items-center"
            aria-current={isNow ? "step" : undefined}
          >
            {/* Same row height for every step, so the line stays straight. */}
            <div className="flex items-center w-full h-8">
              <div
                className={`h-1 flex-1 ${
                  index === 0
                    ? "invisible"
                    : reached(index)
                      ? "bg-[#2d6a4f]"
                      : "bg-[#dad7cd]"
                }`}
              />
              <div
                className={`flex items-center justify-center rounded-full border-2 shrink-0 ${
                  isNow
                    ? "w-8 h-8 border-[#2d6a4f] bg-white ring-4 ring-[#d8f3dc]"
                    : done
                      ? "w-6 h-6 border-[#2d6a4f] bg-[#2d6a4f] text-white"
                      : "w-6 h-6 border-[#dad7cd] bg-white"
                }`}
              >
                {done ? (
                  <i className="fas fa-check text-[11px]" aria-hidden="true" />
                ) : isNow ? (
                  <span className="w-3 h-3 rounded-full bg-[#2d6a4f]" />
                ) : null}
              </div>
              <div
                className={`h-1 flex-1 ${
                  index === last
                    ? "invisible"
                    : reached(index + 1)
                      ? "bg-[#2d6a4f]"
                      : "bg-[#dad7cd]"
                }`}
              />
            </div>
            <span
              className={`mt-1.5 text-[13px] ${
                isNow ? "font-extrabold text-[#081c15]" : "text-[#52796f]"
              }`}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Thin bar showing how far the crop is from planting to harvest. */
export function GrowthBar({ progress }: { progress: number | null }) {
  if (progress === null) return null;
  const pct = Math.round(progress * 100);
  // Spans, so it can sit inside a button (a crop card).
  return (
    <span
      className="block h-2 rounded-full bg-[#e9ecef] overflow-hidden"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
    >
      <span
        className="block h-full rounded-full bg-gradient-to-r from-[#2d6a4f] to-[#40916c]"
        style={{ width: `${pct}%` }}
      />
    </span>
  );
}

/** One-tap choices ("Today", "Pick a date", a field...). */
export function Chips({
  options,
  value,
  onChange,
  label,
  allowClear,
}: {
  options: Array<{ id: string; label: string }>;
  value: string;
  onChange: (id: string) => void;
  label: string;
  allowClear?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const on = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(allowClear && on ? "" : option.id)}
            className={`min-h-[44px] px-4 rounded-full border-2 text-[15px] font-semibold transition ${
              on
                ? "bg-[#2d6a4f] border-[#2d6a4f] text-white"
                : "bg-white border-[#dad7cd] text-[#2d3e40] hover:border-[#40916c]"
            }`}
          >
            {on ? (
              <i className="fas fa-check mr-1.5 text-xs" aria-hidden="true" />
            ) : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** A window over the page; on a phone-sized screen it sits at the bottom. */
export function CropDialog({
  open,
  title,
  onClose,
  onBack,
  footer,
  closeOnBackdrop,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onBack?: () => void;
  footer?: ReactNode;
  closeOnBackdrop?: boolean;
  children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    // Keyboard starts inside the window (unless a box already took focus).
    if (!panel.current?.contains(document.activeElement)) panel.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 sm:px-4"
      onMouseDown={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="bg-white w-full sm:max-w-lg max-h-[92vh] flex flex-col rounded-t-[28px] sm:rounded-[28px] shadow-2xl outline-none"
      >
        <div className="flex items-center gap-2 px-5 sm:px-6 pt-5 pb-3 border-b border-black/5">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-[#081c15] hover:bg-gray-100"
            >
              <i className="fas fa-chevron-left" aria-hidden="true" />
            </button>
          ) : null}
          <h2 className="flex-1 text-xl font-extrabold text-[#081c15] leading-tight">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 text-2xl leading-none"
          >
            ×
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5">{children}</div>
        {footer ? (
          <div className="px-5 sm:px-6 py-4 border-t border-black/5">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}

/** "Remove this job?" with Keep / Remove. */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = "Keep it",
  danger,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <CropDialog
      open={open}
      title={title}
      onClose={onCancel}
      closeOnBackdrop
      footer={
        <div className="flex gap-3">
          <button type="button" className={`${btnSecondary} flex-1`} onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`${danger ? btnDanger : btnPrimary} flex-1`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? <i className="fas fa-spinner fa-spin" aria-hidden="true" /> : null}
            {confirmLabel}
          </button>
        </div>
      }
    >
      <p className="text-[16px] text-[#2d3e40] leading-relaxed">{message}</p>
    </CropDialog>
  );
}

/** A short problem shown above the Save button. */
export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="mb-3 px-4 py-3 rounded-xl bg-[#ffebee] border border-[#ffcdd2] text-[#c62828] text-[15px] font-medium flex gap-2"
    >
      <i className="fas fa-circle-exclamation mt-0.5" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
