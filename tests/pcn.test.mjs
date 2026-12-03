import test from "node:test";
import assert from "node:assert/strict";
import {
  defaultPlacements,
  addMissingPCNPlacements,
} from "../src/lib/defaults.js";

test("four PCN defaults have the supplied creative sizes and no masks", () => {
  const expected = [
    ["PCN_300x250", 600, 500],
    ["PCN_320x480", 640, 960],
    ["PCN_300x600", 600, 1200],
    ["PCN_970x250", 1746, 450],
  ];
  for (const [name, w, h] of expected) {
    const placement = defaultPlacements.find(
      (p) => p.id === "pcn-" + name.replace("PCN_", ""),
    );
    assert.ok(placement, name);
    assert.deepEqual([placement.w, placement.h, placement.mask], [w, h, null]);
  }
});

test("migration adds missing PCN presets without duplicating or changing custom entries", () => {
  const existing = {
    id: "custom-pcn",
    name: "PCN_300x250",
    w: 601,
    h: 501,
    mask: "custom.png",
  };
  const result = addMissingPCNPlacements([existing]);
  assert.equal(result.length, 4);
  assert.equal(result[0], existing);
  assert.deepEqual(addMissingPCNPlacements(result), result);
});

test("renamed placement labels still point to existing WebP files", async () => {
  const { access } = await import("node:fs/promises");
  for (const placement of defaultPlacements.filter((p) => p.mask)) {
    await access(new URL("../public/" + placement.mask, import.meta.url));
  }
});


test("legacy built-in PNG paths migrate to WebP without changing custom masks", async () => {
  const { normalizePlacementCategories } = await import("../src/lib/defaults.js");
  const masks = ["assets/fullhouse.png", "assets/Leading.png", "custom.png", "data:image/png;base64,abc", null];
  const migrated = normalizePlacementCategories(masks.map((mask, i) => ({ id: "custom" + i, name: "test", category: "PMP", mask })));
  assert.deepEqual(migrated.map(p => p.mask), ["assets/fullhouse.webp", "assets/Leading.webp", ...masks.slice(2)]);
  const { access } = await import("node:fs/promises");
  const { PCN_LOGO } = await import("../src/lib/logo.js");
  await access(new URL("../public/" + PCN_LOGO, import.meta.url));
});
