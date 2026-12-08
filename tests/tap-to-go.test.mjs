import test from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import {
  defaultPlacements,
  addMissingTapToGoPlacements,
} from "../src/lib/defaults.js";
import { resolveCreative } from "../src/lib/matching.js";

test("Tap to Go matches each actual mask size in PMP", async () => {
  for (const [w, h, name, mask] of [
    [960, 1267, "[In-Read] Tap to Go Banner", "tap to go 2.0_banner.webp"],
    [960, 1564, "[In-Read] Tap to Go Bounce", "tap to go 2.0_bonuce.webp"],
  ]) {
    const result = resolveCreative({ w, h }, defaultPlacements);
    assert.equal(result.category, "PMP");
    assert.equal(result.placement.name, "Tap to Go 2.0");
    assert.equal(result.placement.variant, h === 1267 ? "Banner" : "彩蛋");
    assert.equal(result.placement.mask, "assets/" + mask);
    await access(
      new URL("../public/" + result.placement.mask, import.meta.url),
    );
  }
});
test("Tap to Go migration preserves edited entries and avoids duplicates", () => {
  const existing = {
    ...defaultPlacements.find((p) => p.id === "pmp-inread-tap-to-go-banner"),
    name: "自訂名稱",
    mask: "custom.webp",
  };
  const result = addMissingTapToGoPlacements([existing]);
  assert.equal(result.length, 2);
  assert.equal(result[0], existing);
  assert.deepEqual(addMissingTapToGoPlacements(result), result);
});

test("Tap to Go without 2.0 keeps independent sizes and its own mask", () => {
  for (const [h, variant, mask] of [
    [1600, "Banner", null],
    [1949, "彩蛋", "assets/tap to go_bonuce.webp"],
  ]) {
    const result = resolveCreative({ w: 900, h }, defaultPlacements);
    assert.equal(result.category, "PMP");
    assert.equal(result.placement.name, "Tap to Go");
    assert.equal(result.placement.variant, variant);
    assert.equal(result.placement.mask, mask);
  }
});

test("classic presets migrate independently of 2.0 and preserve their mask", async () => {
  const { addMissingClassicTapToGoPlacements, normalizePlacementCategories } =
    await import("../src/lib/defaults.js");
  const old = defaultPlacements.filter((p) => p.name !== "Tap to Go");
  const migrated = addMissingClassicTapToGoPlacements(old);
  assert.equal(migrated.length, old.length + 2);
  assert.deepEqual(addMissingClassicTapToGoPlacements(migrated), migrated);
  const classic = normalizePlacementCategories(migrated).filter(
    (p) => p.name === "Tap to Go",
  );
  assert.equal(classic.length, 2);
  assert.equal(classic[0].mask, null);
  assert.equal(classic[1].mask, "assets/tap to go_bonuce.webp");
  await access(new URL("../public/" + classic[1].mask, import.meta.url));
});
