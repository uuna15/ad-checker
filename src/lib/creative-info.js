export const isVideoCreative = (creative) =>
  creative.kind === "video" ||
  creative.file?.type?.startsWith("video/") ||
  /\.mp4$/i.test(creative.file?.name || "");

export function formatMB(bytes = 0) {
  return `${(bytes / (1024 * 1024)).toLocaleString("zh-TW", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MB`;
}
export function totalBytes(creatives) {
  return creatives.reduce(
    (sum, creative) =>
      sum + (Number.isFinite(creative.file?.size) ? creative.file.size : 0),
    0,
  );
}
