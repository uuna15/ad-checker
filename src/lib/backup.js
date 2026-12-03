import { normalizePlacementCategories } from "./defaults.js";
import { dataURL, imgLoad } from "./media.js";

export async function createBackup(placements) {
  const items = await Promise.all(
    placements.map(async (p) => {
      if (!p.mask || p.mask.startsWith("data:")) return p;
      const response = await fetch(p.mask);
      if (!response.ok) throw Error(`無法讀取 ${p.name} 的遮罩`);
      return { ...p, mask: await dataURL(await response.blob()) };
    }),
  );
  return new Blob(
    [JSON.stringify({ version: 1, placements: items }, null, 2)],
    { type: "application/json" },
  );
}

export async function readBackup(file) {
  if (file.size > 50 * 1024 * 1024) throw Error("備份檔過大");
  const data = JSON.parse(await file.text());
  if (
    data.version !== 1 ||
    !Array.isArray(data.placements) ||
    data.placements.length > 100
  )
    throw Error("備份格式不正確");
  const ids = new Set();
  for (const p of data.placements) {
    if (
      typeof p.id !== "string" ||
      ids.has(p.id) ||
      typeof p.name !== "string" ||
      !p.name.trim() ||
      !Number.isInteger(p.w) ||
      !Number.isInteger(p.h) ||
      p.w < 1 ||
      p.h < 1 ||
      p.w > 20000 ||
      p.h > 20000 ||
      (p.category != null && !["PMP", "PCN"].includes(p.category))
    )
      throw Error("版位資料不正確");
    ids.add(p.id);
    if (p.mask) {
      if (
        typeof p.mask !== "string" ||
        !/^data:image\/(?:png|webp);base64,/.test(p.mask)
      )
        throw Error("遮罩格式不正確");
      const image = await imgLoad(p.mask);
      if (image.naturalWidth !== p.w || image.naturalHeight !== p.h)
        throw Error("備份遮罩尺寸不符");
    }
  }
  return normalizePlacementCategories(data.placements);
}
