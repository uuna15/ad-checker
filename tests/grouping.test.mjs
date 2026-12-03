import test from "node:test";
import assert from "node:assert/strict";
import { resolveCreative } from "../src/lib/matching.js";
import {
  defaultPlacements,
  normalizePlacementCategories,
} from "../src/lib/defaults.js";

test("exact native dimensions take priority over proportional matches across categories", () => {
  assert.equal(
    resolveCreative({ w: 800, h: 1200 }, defaultPlacements).category,
    "PMP",
  );
  assert.equal(
    resolveCreative({ w: 640, h: 960 }, defaultPlacements).category,
    "PCN",
  );
  assert.equal(
    resolveCreative({ w: 960, h: 2080 }, defaultPlacements).placement.id,
    "p0",
  );
});
test("cross-category proportional matches wait for a manual category", () => {
  const creative = { w: 400, h: 600 };
  assert.equal(resolveCreative(creative, defaultPlacements).category, null);
  assert.equal(resolveCreative(creative, defaultPlacements).placement, null);
  const pcn = resolveCreative(creative, defaultPlacements, { category: "PCN" });
  assert.equal(pcn.category, "PCN");
  assert.equal(pcn.placement.id, "pcn-320x480");
  assert.ok(pcn.options.every((p) => p.category === "PCN"));
});
test("near sizes are classified but remain mismatches; unknown sizes wait", () => {
  assert.equal(
    resolveCreative({ w: 601, h: 501 }, defaultPlacements).category,
    "PCN",
  );
  assert.equal(
    resolveCreative({ w: 777, h: 321 }, defaultPlacements).placement,
    null,
  );
});
test("legacy IDs and PCN names acquire categories without overwriting explicit choices", () => {
  const items = normalizePlacementCategories([
    { id: "p4", name: "renamed" },
    { id: "custom", name: "PCN_300x250" },
    { id: "unknown", name: "新格式" },
    { id: "p0", name: "override", category: "PCN" },
  ]);
  assert.equal(items[1].name, "300x250");
  assert.equal(items[3].name, "override");
  assert.deepEqual(
    items.map((p) => p.category),
    ["PMP", "PCN", null, "PCN"],
  );
});
