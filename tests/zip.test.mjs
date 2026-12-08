import test from "node:test";
import assert from "node:assert/strict";
import { readZip } from "../src/lib/zip.js";
const archive = Buffer.from(
  "UEsDBBQAAAAAAM5giF2tazbgCwAAAAsAAAARAAAAZm9sZGVyL3NhbXBsZS5qcGdpbWFnZS1ieXRlc1BLAwQUAAAACADOYIhdpuYReA0AAAALAAAAEAAAAGZvbGRlci9tb3ZpZS5tcDQry0xJzddNqixJLQYAUEsDBBQAAAAAAM5giF12imnYCAAAAAgAAAAKAAAAbm90ZXMueGxzeGRvY3VtZW50UEsDBBQAAAAAAM5giF0UNBRPCAAAAAgAAAAVAAAAX19NQUNPU1gvLl9zYW1wbGUuanBnbWV0YWRhdGFQSwMEFAAAAAAAzmCIXRQ0FE8IAAAACAAAAAkAAAAuRFNfU3RvcmVtZXRhZGF0YVBLAQIUAxQAAAAAAM5giF2tazbgCwAAAAsAAAARAAAAAAAAAAAAAACAAQAAAABmb2xkZXIvc2FtcGxlLmpwZ1BLAQIUAxQAAAAIAM5giF2m5hF4DQAAAAsAAAAQAAAAAAAAAAAAAACAAToAAABmb2xkZXIvbW92aWUubXA0UEsBAhQDFAAAAAAAzmCIXXaKadgIAAAACAAAAAoAAAAAAAAAAAAAAIABdQAAAG5vdGVzLnhsc3hQSwECFAMUAAAAAADOYIhdFDQUTwgAAAAIAAAAFQAAAAAAAAAAAAAAgAGlAAAAX19NQUNPU1gvLl9zYW1wbGUuanBnUEsBAhQDFAAAAAAAzmCIXRQ0FE8IAAAACAAAAAkAAAAAAAAAAAAAAIAB4AAAAC5EU19TdG9yZVBLBQYAAAAABQAFAC8BAAAPAQAAAAA=",
  "base64",
);
async function collect(file) {
  const entries = [];
  for await (const entry of readZip(file)) entries.push(entry);
  return entries;
}
test("ZIP imports stored and compressed assets, lists documents and skips Mac metadata", async () => {
  const entries = await collect(new File([archive], "assets.zip"));
  assert.equal(entries.length, 3);
  assert.equal(entries[0].path, "folder/sample.jpg");
  assert.equal(entries[0].file.type, "image/jpeg");
  assert.equal(await entries[0].file.text(), "image-bytes");
  assert.equal(entries[1].file.type, "video/mp4");
  assert.equal(await entries[1].file.text(), "video-bytes");
  assert.equal(entries[2].message, "隨附文件");
});
test("ZIP rejects damaged archives", async () => {
  await assert.rejects(
    collect(new File(["broken"], "broken.zip")),
    /無法辨識 ZIP/,
  );
});
test("one encrypted entry reports an error while remaining ZIP entries still import", async () => {
  const broken = Buffer.from(archive);
  const directory = broken.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
  broken.writeUInt16LE(1, directory + 8);
  const entries = await collect(new File([broken], "protected.zip"));
  assert.match(entries[0].message, /需要密碼/);
  assert.equal(await entries[1].file.text(), "video-bytes");
});

test("ZIP videos above 30 MB import without a fixed archive size cap; images retain limits", async () => {
  const { deflateRawSync } = await import("node:zlib");
  const content = Buffer.alloc(31 * 1024 * 1024);
  function singleZip(name) {
    const bytes = Buffer.from(name),
      packed = deflateRawSync(content);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(content.length, 22);
    local.writeUInt16LE(bytes.length, 26);
    const directory = Buffer.alloc(46);
    directory.writeUInt32LE(0x02014b50);
    directory.writeUInt16LE(8, 10);
    directory.writeUInt32LE(packed.length, 20);
    directory.writeUInt32LE(content.length, 24);
    directory.writeUInt16LE(bytes.length, 28);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50);
    end.writeUInt16LE(1, 8);
    end.writeUInt16LE(1, 10);
    end.writeUInt32LE(directory.length + bytes.length, 12);
    end.writeUInt32LE(local.length + bytes.length + packed.length, 16);
    return Buffer.concat([local, bytes, packed, directory, bytes, end]);
  }
  const zip = singleZip("large.mp4");
  const file = {
    size: 500 * 1024 * 1024,
    arrayBuffer: async () =>
      zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength),
  };
  const entries = await collect(file);
  assert.equal(entries[0].file.size, content.length);
  const images = await collect(
    new File([singleZip("large.jpg")], "images.zip"),
  );
  assert.match(images[0].message, /大小上限/);
});
