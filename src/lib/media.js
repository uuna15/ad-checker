import { parseGIF, decompressFrames } from "gifuct-js";

export async function decodeGIF(buffer) {
  let gif = parseGIF(buffer),
    w = gif.lsd.width,
    h = gif.lsd.height;
  if (!w || !h || w * h > 25000000) throw Error("GIF 畫布過大");
  let frames = decompressFrames(gif, true);
  if (frames.length * w * h > 100000000)
    throw Error("GIF 畫格總量過大，請縮短動畫後再試");
  if (!frames.length) throw Error("GIF 沒有可讀取畫格");
  let canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  let ctx = canvas.getContext("2d"),
    patch = document.createElement("canvas"),
    previous = null,
    prev = null,
    result = [];
  for (let f of frames) {
    if (prev?.disposalType === 2)
      ctx.clearRect(
        prev.dims.left,
        prev.dims.top,
        prev.dims.width,
        prev.dims.height,
      );
    else if (prev?.disposalType === 3 && previous)
      ctx.putImageData(previous, 0, 0);
    previous = f.disposalType === 3 ? ctx.getImageData(0, 0, w, h) : null;
    patch.width = f.dims.width;
    patch.height = f.dims.height;
    patch
      .getContext("2d")
      .putImageData(new ImageData(f.patch, f.dims.width, f.dims.height), 0, 0);
    ctx.drawImage(patch, f.dims.left, f.dims.top);
    result.push({ image: ctx.getImageData(0, 0, w, h), delay: f.delay });
    prev = f;
  }
  return { w, h, frames: result };
}
export const imgLoad = (src) =>
  new Promise((res, rej) => {
    let i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(Error("圖片無法讀取"));
    i.src = src;
  });
export const dataURL = (file) =>
  new Promise((res, rej) => {
    let r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(file);
  });

export async function readCreative(file) {
  if (!["image/jpeg", "image/png", "image/gif"].includes(file.type))
    throw Error("僅支援 JPG、PNG、GIF");
  if (file.size > 30 * 1024 * 1024) throw Error("檔案超過 30 MB");
  if (file.type === "image/gif")
    return {
      id: crypto.randomUUID(),
      file,
      ...(await decodeGIF(await file.arrayBuffer())),
    };
  const url = URL.createObjectURL(file);
  try {
    const image = await imgLoad(url);
    const w = image.naturalWidth,
      h = image.naturalHeight;
    if (w * h > 40000000) throw Error("圖片像素過大");
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    return {
      id: crypto.randomUUID(),
      file,
      w,
      h,
      frames: [{ image: context.getImageData(0, 0, w, h) }],
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export async function exportComposite(canvas, mask, opacity, filename, logo) {
  const output = document.createElement("canvas");
  output.width = canvas.width;
  output.height = canvas.height;
  const context = output.getContext("2d");
  context.drawImage(canvas, 0, 0);
  if (mask) {
    context.globalAlpha = opacity;
    context.drawImage(mask, 0, 0, output.width, output.height);
  }
  context.globalAlpha = 1;
  if (logo) {
    const { x, y, width, height } = logo.geometry;
    context.drawImage(logo.image, x, y, width, height);
  }
  const blob = await new Promise((resolve) =>
    output.toBlob(resolve, "image/png"),
  );
  if (!blob) throw Error("儲存失敗");
  download(blob, filename);
}
