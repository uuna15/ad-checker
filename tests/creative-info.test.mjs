import test from "node:test";
import assert from "node:assert/strict";
import { formatMB, totalBytes } from "../src/lib/creative-info.js";
import { resolveCreative, inspection } from "../src/lib/matching.js";
import { defaultPlacements } from "../src/lib/defaults.js";
test("videos bypass placement checks even at exact PMP or PCN sizes", () => {
  for (const [w, h] of [
    [640, 960],
    [960, 2080],
    [1920, 1080],
  ]) {
    const creative = { w, h, file: { name: "video.MP4", type: "" } };
    const result = resolveCreative(creative, defaultPlacements, {
      category: "PMP",
      placementId: "p0",
    });
    assert.equal(result.category, "影片");
    assert.equal(result.placement, null);
    assert.equal(inspection(creative, null).kind, "video");
  }
});
test("MB totals use original bytes and handle empty or missing sizes", () => {
  assert.equal(formatMB(1024 * 1024), "1.00 MB");
  assert.equal(
    totalBytes([
      { file: { size: 1024 * 1024 } },
      { file: { size: 2 * 1024 * 1024 } },
    ]),
    3 * 1024 * 1024,
  );
  assert.equal(totalBytes([{ file: {} }]), 0);
});

test("only exact 960x2080 videos offer Full House Basic and Leading masks", () => {
  const file = { name: "video.mp4", type: "video/mp4" };
  const creative = { w: 960, h: 2080, file };
  const initial = resolveCreative(creative, defaultPlacements);
  assert.deepEqual(
    initial.options.map((p) => p.id),
    ["p0", "p1"],
  );
  assert.equal(initial.placement, null);
  const selected = resolveCreative(creative, defaultPlacements, {
    placementId: "p1",
  });
  assert.equal(selected.placement.id, "p1");
  assert.equal(selected.category, "影片");
  assert.equal(
    resolveCreative(creative, defaultPlacements, { placementId: "p5" })
      .placement,
    null,
  );
  for (const [w, h] of [
    [480, 1040],
    [960, 2079],
    [1920, 1080],
  ])
    assert.equal(
      resolveCreative({ w, h, file }, defaultPlacements).options.length,
      0,
    );
});
