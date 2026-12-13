import { useMemo, useState } from "react";
import {
  categoryFor,
  cropChoices,
  popularChoices,
  searchCrops,
  type CropCategoryKey,
  type CropChoice,
} from "../../../utils/cropCatalog";
import { CropDialog, btnPrimary, inputBig, labelCls, linkBtn } from "./cropUi";

interface CropPickerProps {
  category: CropCategoryKey;
  /** The crop already chosen (ticked in the list). */
  selected?: string | null;
  onPick: (cropName: string) => void;
  onClose: () => void;
}

const POPULAR = "popular";

/**
 * Screen 3, "What are you planting?": Popular first, group chips filter,
 * search finds any crop, and a crop that isn't listed can be typed.
 * Shown only while open, so each opening starts with Popular and no search.
 */
export default function CropPicker({
  category,
  selected,
  onPick,
  onClose,
}: CropPickerProps) {
  const [chip, setChip] = useState(POPULAR);
  const [query, setQuery] = useState("");
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");

  const groups = categoryFor(category)?.groups ?? [];
  const chips = [
    { key: POPULAR, label: "Popular" },
    ...(groups.length > 1
      ? groups.map((group) => ({ key: group.key, label: group.label }))
      : []),
  ];

  // Search > chosen group (split into its parts) > Popular.
  const sections = useMemo(() => {
    if (query.trim()) {
      return [{ title: null as string | null, data: searchCrops(category, query) }];
    }
    if (chip === POPULAR) {
      const popular = popularChoices(category);
      // One-group categories (Plantation) show everything under the popular few.
      if (groups.length === 1) {
        const rest = cropChoices(category).filter(
          (choice) => !popular.some((p) => p.name === choice.name),
        );
        return [
          { title: null as string | null, data: popular },
          ...(rest.length ? [{ title: "More" as string | null, data: rest }] : []),
        ];
      }
      return [{ title: null as string | null, data: popular }];
    }
    const bySection: Array<{ title: string | null; data: CropChoice[] }> = [];
    for (const choice of cropChoices(category, chip)) {
      const title = choice.sectionLabel;
      const last = bySection[bySection.length - 1];
      if (last && last.title === title) last.data.push(choice);
      else bySection.push({ title, data: [choice] });
    }
    return bySection;
  }, [category, chip, groups.length, query]);

  const noMatches = query.trim() !== "" && sections[0]?.data.length === 0;

  const pickTyped = () => {
    const name = typed.trim();
    if (name) onPick(name);
  };

  return (
    <CropDialog
      open
      title="What are you planting?"
      onClose={onClose}
      onBack={typing ? () => setTyping(false) : undefined}
      closeOnBackdrop
      footer={
        typing ? (
          <button
            type="button"
            className={`${btnPrimary} w-full`}
            disabled={!typed.trim()}
            onClick={pickTyped}
          >
            Use this crop
          </button>
        ) : (
          <button
            type="button"
            className="w-full min-h-[48px] rounded-[60px] border-2 border-dashed border-[#40916c] text-[#2d6a4f] font-bold text-[15px] hover:bg-[#e8f5e9]"
            onClick={() => {
              setTyped(query.trim());
              setTyping(true);
            }}
          >
            Not in the list? Type its name.
          </button>
        )
      }
    >
      {typing ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            pickTyped();
          }}
        >
          <label className={labelCls} htmlFor="crop-typed-name">
            Type the crop's name
          </label>
          <input
            id="crop-typed-name"
            className={inputBig}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder="e.g. Tobacco"
            maxLength={100}
            autoFocus
          />
          <button type="button" className={`${linkBtn} mt-3`} onClick={() => setTyping(false)}>
            Back to the list
          </button>
        </form>
      ) : (
        <>
          <div className="relative">
            <i
              className="fas fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
            <input
              className={`${inputBig} pl-11 pr-11`}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Type to search"
              aria-label="Search crops"
              autoFocus
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full text-gray-400 hover:bg-gray-100"
              >
                <i className="fas fa-xmark" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {!query.trim() && chips.length > 1 ? (
            <div className="flex flex-wrap gap-2 mt-3">
              {chips.map((item) => {
                const on = item.key === chip;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setChip(item.key)}
                    aria-pressed={on}
                    className={`min-h-[40px] px-4 rounded-full border-2 text-[14px] font-semibold transition ${
                      on
                        ? "bg-[#2d6a4f] border-[#2d6a4f] text-white"
                        : "bg-white border-[#dad7cd] text-[#2d3e40] hover:border-[#40916c]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          ) : null}

          {noMatches ? (
            <p className="mt-6 text-center text-[15px] text-[#52796f]">
              {`No crop called "${query.trim()}" in this list. You can type it below.`}
            </p>
          ) : (
            <div className="mt-3">
              {sections.map((section, index) => (
                <div key={`${section.title ?? "list"}-${index}`}>
                  {section.title ? (
                    <h3 className="mt-4 mb-1 text-[13px] font-bold uppercase tracking-wide text-[#52796f]">
                      {section.title}
                    </h3>
                  ) : null}
                  <ul>
                    {section.data.map((item) => {
                      const on =
                        !!selected && item.name.toLowerCase() === selected.toLowerCase();
                      return (
                        <li key={`${item.groupKey}:${item.name}`}>
                          <button
                            type="button"
                            onClick={() => onPick(item.name)}
                            aria-pressed={on}
                            className={`w-full min-h-[48px] flex items-center justify-between gap-3 px-3 rounded-xl text-left border-b border-black/5 transition ${
                              on ? "bg-[#e8f5e9]" : "hover:bg-[#f8f9fa]"
                            }`}
                          >
                            <span className="text-[16px] text-[#081c15]">
                              {item.name}
                              {item.hint ? (
                                <span className="text-[#52796f]">{`  (${item.hint})`}</span>
                              ) : null}
                            </span>
                            {on ? (
                              <i className="fas fa-check text-[#2d6a4f]" aria-hidden="true" />
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </CropDialog>
  );
}
