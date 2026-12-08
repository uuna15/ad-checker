const MAX_FILE = 30 * 1024 * 1024;
const MAX_ARCHIVE = 120 * 1024 * 1024;
const types = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  mp4: "video/mp4",
};

export async function* readZip(file) {
  const buffer = await file.arrayBuffer();
  const view = new DataView(buffer);
  const u16 = (offset) => view.getUint16(offset, true);
  const u32 = (offset) => view.getUint32(offset, true);
  const end = findDirectoryEnd(view);
  if (end === -1) {
    const signature = buffer.byteLength >= 4 ? u32(0) : 0;
    if (signature === 0x21726152) throw Error("這是 RAR，請解壓後匯入素材");
    if (signature === 0xafbc7a37) throw Error("這是 7z，請解壓後匯入素材");
    if (signature === 0x04034b50)
      throw Error("ZIP 缺少完整目錄，請重新下載或重新壓縮");
    throw Error("無法辨識 ZIP 格式，請確認檔案可正常解壓");
  }
  const count = u16(end + 10);
  const directoryStart = u32(end + 16);
  const directoryEnd = directoryStart + u32(end + 12);
  if (
    u16(end + 4) ||
    u16(end + 6) ||
    count !== u16(end + 8) ||
    count > 500 ||
    directoryEnd > end
  )
    throw Error("ZIP 格式不支援或檔案超過 500 個");

  let offset = directoryStart;
  let total = 0;
  for (let index = 0; index < count; index++) {
    if (offset + 46 > directoryEnd || u32(offset) !== 0x02014b50)
      throw Error("ZIP 目錄損毀");
    const nameLength = u16(offset + 28);
    const next = offset + 46 + nameLength + u16(offset + 30) + u16(offset + 32);
    if (next > directoryEnd) throw Error("ZIP 目錄損毀");
    const path = new TextDecoder().decode(
      new Uint8Array(buffer, offset + 46, nameLength),
    );
    const flags = u16(offset + 8);
    const method = u16(offset + 10);
    const compressedSize = u32(offset + 20);
    const size = u32(offset + 24);
    const local = u32(offset + 42);
    offset = next;
    const parts = path.split(/[\\/]/);
    const name = parts.at(-1);
    if (!name || parts.includes("__MACOSX") || name.startsWith(".")) continue;
    const type = types[name.split(".").at(-1).toLowerCase()];
    if (!type) {
      const document = /\.xlsx?$/i.test(name);
      yield { path, message: document ? "隨附文件" : "此格式未納入檢查" };
      continue;
    }

    try {
      if (flags & 1) throw Error("ZIP 內的檔案需要密碼");
      if (
        type !== "video/mp4" &&
        (size > MAX_FILE || total + size > MAX_ARCHIVE)
      )
        throw Error("解壓後超過大小上限");
      if (local + 30 > directoryStart || u32(local) !== 0x04034b50)
        throw Error("ZIP 檔案標頭損毀");
      const start = local + 30 + u16(local + 26) + u16(local + 28);
      if (start + compressedSize > directoryStart)
        throw Error("ZIP 檔案資料不完整");
      const bytes = new Uint8Array(buffer, start, compressedSize);
      let content = bytes;
      if (method === 8) content = await inflate(bytes, size);
      else if (method !== 0) throw Error("不支援此 ZIP 壓縮方式");
      if (content.byteLength !== size) throw Error("ZIP 檔案大小不符");
      if (type !== "video/mp4") total += size;
      yield { path, file: new File([content], name, { type }) };
    } catch (error) {
      yield { path, message: error.message };
    }
  }
}

function findDirectoryEnd(view) {
  const length = view.byteLength;
  const first = Math.max(0, length - 22 - 2 * 65535);
  let withTrailingBytes = -1;
  for (let offset = length - 22; offset >= first; offset--) {
    if (view.getUint32(offset, true) !== 0x06054b50) continue;
    const commentEnd = offset + 22 + view.getUint16(offset + 20, true);
    if (commentEnd === length) return offset;
    if (commentEnd > length || length - commentEnd > 65535) continue;

    const count = view.getUint16(offset + 10, true);
    const size = view.getUint32(offset + 12, true);
    const start = view.getUint32(offset + 16, true);
    if (start + size !== offset) continue;
    const validDirectory =
      count === 0
        ? size === 0 && start === 0
        : size >= 46 && view.getUint32(start, true) === 0x02014b50;
    if (validDirectory && withTrailingBytes === -1) withTrailingBytes = offset;
  }
  return withTrailingBytes;
}

async function inflate(bytes, size) {
  const reader = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"))
    .getReader();
  const output = new Uint8Array(size);
  let offset = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (offset + value.length > size) throw Error("ZIP 檔案大小不符");
      output.set(value, offset);
      offset += value.length;
    }
    if (offset !== size) throw Error("ZIP 檔案大小不符");
    return output;
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
