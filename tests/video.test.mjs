import test from "node:test";
import assert from "node:assert/strict";
import { readCreative } from "../src/lib/media.js";

function mockVideo(t, fail = false) {
  const originalDocument = globalThis.document;
  const originalCreate = URL.createObjectURL,
    originalRevoke = URL.revokeObjectURL;
  const state = { revoked: false, unloaded: false, drawn: false };
  const video = {
    videoWidth: 640,
    videoHeight: 960,
    duration: 3.5,
    set src(value) {
      queueMicrotask(() => (fail ? this.onerror() : this.onloadeddata()));
    },
    removeAttribute() {
      state.unloaded = true;
    },
    load() {},
  };
  globalThis.document = {
    createElement(kind) {
      if (kind === "video") return video;
      if (kind === "canvas")
        return {
          getContext: () => ({
            drawImage(source) {
              assert.equal(source, video);
              state.drawn = true;
            },
            getImageData: (x, y, w, h) => ({ width: w, height: h }),
          }),
        };
      throw Error(kind);
    },
  };
  URL.createObjectURL = () => "blob:video";
  URL.revokeObjectURL = () => {
    state.revoked = true;
  };
  t.after(() => {
    globalThis.document = originalDocument;
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  });
  return state;
}
test("MP4 reads dimensions, duration and a static first frame, including empty MIME", async (t) => {
  const state = mockVideo(t);
  const result = await readCreative(new File(["video"], "sample.MP4"));
  assert.deepEqual(
    [result.w, result.h, result.duration, result.frames.length],
    [640, 960, 3.5, 1],
  );
  assert.ok(state.drawn && state.revoked && state.unloaded);
});
test("unsupported MP4 reports decode failure and releases its object URL", async (t) => {
  const state = mockVideo(t, true);
  await assert.rejects(
    readCreative(new File(["video"], "bad.mp4", { type: "video/mp4" })),
    /MP4 無法讀取/,
  );
  assert.ok(state.revoked && state.unloaded);
});

test("videos above 30 MB are accepted while the image limit remains", async (t) => {
  mockVideo(t);
  const result = await readCreative({
    name: "large.mp4",
    type: "video/mp4",
    size: 500 * 1024 * 1024,
  });
  assert.equal(result.w, 640);
  await assert.rejects(
    readCreative({
      name: "large.jpg",
      type: "image/jpeg",
      size: 31 * 1024 * 1024,
    }),
    /30 MB/,
  );
});
