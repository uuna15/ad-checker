import { pcnPlacements } from "./defaults.js";

export const PCN_LOGO = "assets/pcn-logo.webp";
// Values are in displayed ad pixels; keep separate for a future padding editor.
export const logoDefaults = { size: 18, padding: 12 };

export function logoGeometry(creative, placement, position = {}) {
  const preset =
    pcnPlacements.find((p) => p.id === placement?.id) ||
    pcnPlacements.find(
      (p) =>
        p.name === placement?.name?.replace(/^PCN_/i, "") &&
        p.w === placement.w &&
        p.h === placement.h,
    );
  const displayWidth = placement?.displayWidth ?? preset?.displayWidth;
  const displayHeight = placement?.displayHeight ?? preset?.displayHeight;
  if (!(displayWidth > 0 && displayHeight > 0)) return null;
  const scale = Math.min(creative.w / displayWidth, creative.h / displayHeight);
  const width = logoDefaults.size * scale;
  const padding = logoDefaults.padding * scale;
  return {
    x: position.horizontal === "left" ? padding : creative.w - padding - width,
    y: position.vertical === "top" ? padding : creative.h - padding - width,
    width,
    height: width,
  };
}
