import { isVideoCreative } from "./creative-info.js";
import { placementCategory, placementTitle } from "./defaults.js";

// A nearby size is a candidate, never an automatic pass.
export const sameRatio = (creative, placement) =>
  creative.w * placement.h === creative.h * placement.w;

export function matchRank(creative, placement) {
  if (creative.w === placement.w && creative.h === placement.h) return 0;
  if (sameRatio(creative, placement)) return 1;
  if (
    Math.abs(creative.w - placement.w) <= 2 &&
    Math.abs(creative.h - placement.h) <= 2
  )
    return 2;
  return 3;
}

export function eligiblePlacements(creative, placements) {
  const distance = (p) =>
    Math.abs(creative.w - p.w) + Math.abs(creative.h - p.h);
  return placements
    .filter((p) => matchRank(creative, p) < 3)
    .sort(
      (a, b) =>
        matchRank(creative, a) - matchRank(creative, b) ||
        distance(a) - distance(b),
    );
}

export function defaultPlacementId(creative, placements) {
  const matches = eligiblePlacements(creative, placements);
  if (!matches.length) return null;
  const preferred = matches.filter(
    (p) => matchRank(creative, p) === matchRank(creative, matches[0]),
  );
  return (
    preferred.find(
      (p) => p.id === "p0" || p.name.toLowerCase() === "fullhouse",
    ) || preferred[0]
  ).id;
}

export function inspection(creative, placement) {
  if (isVideoCreative(creative))
    return { kind: "video", label: "影片無尺寸規範", note: "" };
  if (!placement)
    return {
      kind: "missing",
      label: "未找到相同、等比例或接近尺寸的版位",
      note: "請至版位設定新增對應版位，或確認素材尺寸。",
    };
  const rank = matchRank(creative, placement);
  if (rank === 0) return { kind: "exact", label: "✓ 尺寸符合", note: "" };
  if (rank === 1)
    return {
      kind: "proportional",
      label: "⚠ 等比例符合（像素尺寸不同）",
      note: `素材 ${creative.w} × ${creative.h} px，標準 ${placement.w} × ${placement.h} px；等比例符合，遮罩依素材尺寸縮放。`,
    };
  const signed = (n) => (n > 0 ? `+${n}` : String(n));
  return {
    kind: "mismatch",
    label: `⚠ 尺寸不符 · 寬 ${signed(creative.w - placement.w)} px / 高 ${signed(creative.h - placement.h)} px`,
    note: "尺寸不符，遮罩以原圖比例縮放，僅供參考。",
  };
}

export function placementLabel(creative, placement) {
  const rank = matchRank(creative, placement);
  return `${placementTitle(placement)}${rank === 1 ? "（⚠ 等比例）" : rank === 2 ? "（⚠ 接近尺寸）" : ""}`;
}

export function resolveCreative(creative, placements, selection = {}) {
  if (isVideoCreative(creative)) {
    const options =
      creative.w === 960 && creative.h === 2080
        ? placements.filter(
            (p) =>
              ["p0", "p1"].includes(p.id) &&
              placementCategory(p) === "PMP" &&
              p.w === 960 &&
              p.h === 2080 &&
              p.mask,
          )
        : [];
    return {
      category: "影片",
      placement:
        !selection.category || selection.category === "影片"
          ? options.find((p) => p.id === selection.placementId) || null
          : null,
      options,
      categories: [],
      ambiguous: false,
    };
  }
  const candidates = eligiblePlacements(creative, placements);
  const categories = [
    ...new Set(candidates.map(placementCategory).filter(Boolean)),
  ];
  const selected = candidates.find(
    (p) =>
      p.id === selection.placementId &&
      (!selection.category || placementCategory(p) === selection.category),
  );
  let category = selected ? placementCategory(selected) : null;
  if (
    !selected &&
    selection.category &&
    categories.includes(selection.category)
  )
    category = selection.category;
  if (!selected && !category && candidates.length) {
    const bestRank = matchRank(creative, candidates[0]);
    const bestCategories = [
      ...new Set(
        candidates
          .filter((p) => matchRank(creative, p) === bestRank)
          .map(placementCategory),
      ),
    ];
    if (bestCategories.length === 1) category = bestCategories[0];
  }
  const options = category
    ? candidates.filter((p) => placementCategory(p) === category)
    : [];
  const placement =
    selected && category
      ? selected
      : options.find((p) => p.id === defaultPlacementId(creative, options)) ||
        null;
  return {
    category,
    placement,
    options,
    categories,
    ambiguous: !category && candidates.length > 0,
  };
}
