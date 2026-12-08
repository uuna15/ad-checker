import test from "node:test";
import assert from "node:assert/strict";
import {
  defaultPlacements,
  normalizePlacementCategories,
  placementTitle,
} from "../src/lib/defaults.js";
test("PMP families and Tap to Go variants remain separate from names", () => {
  assert.equal(
    placementTitle(defaultPlacements.find((p) => p.id === "p0")),
    "[Full House] Basic",
  );
  assert.equal(defaultPlacements.find((p) => p.id === "p1").family, "Leading");
  const tap = defaultPlacements.filter((p) => p.name === "Tap to Go 2.0");
  assert.equal(tap.length, 2);
  assert.deepEqual(
    tap.map((p) => p.variant),
    ["Banner", "彩蛋"],
  );
  assert.notEqual(placementTitle(tap[0]), placementTitle(tap[1]));
});
test("legacy names migrate without overwriting custom dimensions masks or names", () => {
  const migrated = normalizePlacementCategories([
    { id: "p0", name: "fullhouse", w: 999, h: 888, mask: "custom.webp" },
    { id: "p1", name: "Leading" },
    { id: "pmp-inread-tap-to-go-bounce", name: "[In-Read] Tap to Go Bounce" },
    { id: "p4", name: "我的版本" },
  ]);
  assert.equal(migrated[0].name, "Basic");
  assert.equal(migrated[0].w, 999);
  assert.equal(migrated[0].mask, "custom.webp");
  assert.equal(migrated[1].family, "Leading");
  assert.equal(migrated[2].name, "Tap to Go 2.0");
  assert.equal(migrated[2].variant, "彩蛋");
  assert.equal(migrated[3].name, "我的版本");
  assert.deepEqual(normalizePlacementCategories(migrated), migrated);
});

test("stored in-read_FS displays as FS and keeps the real asset filename", () => {
  const [placement] = normalizePlacementCategories([
    {
      id: "p5",
      category: "PMP",
      family: "In-Read",
      name: "in-read_FS",
      mask: "assets/FS.webp",
    },
  ]);
  assert.equal(placementTitle(placement), "[In-Read] FS");
  assert.equal(placement.mask, "assets/in-read_FS.webp");
});

test("matching family prefixes are removed across all PMP series", () => {
  const cases = [
    ["PC", "PC_Billboard", "Billboard"],
    ["PC", "[PC] PC_Native", "Native"],
    ["In-Read", "in-read_basic", "basic"],
    ["In-Read", "[In-Read] in-read_FS", "FS"],
    ["Full House", "fullhouse_Basic", "Basic"],
    ["Leading", "Leading_開場動畫", "開場動畫"],
    ["150H", "150H_Basic", "Basic"],
    ["320H", "[320H] 320H_Basic", "Basic"],
  ];
  for (const [family, name, expected] of cases) {
    const [result] = normalizePlacementCategories([
      {
        id: "custom",
        category: "PMP",
        family,
        name,
        mask: "custom.webp",
        w: 100,
        h: 200,
      },
    ]);
    assert.equal(result.name, expected);
    assert.equal(placementTitle(result), `[${family}] ${expected}`);
    assert.equal(result.mask, "custom.webp");
    assert.equal(result.w, 100);
    assert.deepEqual(normalizePlacementCategories([result]), [result]);
  }
  const [custom] = normalizePlacementCategories([
    { id: "custom", category: "PMP", family: "In-Read", name: "PC_活動專案" },
  ]);
  assert.equal(custom.name, "PC_活動專案");
});


test('Tap to Go 2.0 migrates old names and renamed assets while preserving variants', () => {
 for (const [suffix, variant] of [['banner','Banner'],['bonuce','彩蛋']]) {
  const id = suffix === 'banner' ? 'pmp-inread-tap-to-go-banner' : 'pmp-inread-tap-to-go-bounce';
  const [result] = normalizePlacementCategories([{ id, name: 'Tap to Go', category:'PMP', family:'In-Read', variant, mask: `assets/tap to go_${suffix}.webp`, w:960,h:1267 }]);
  assert.equal(result.name,'Tap to Go 2.0');
  assert.equal(result.variant,variant);
  assert.equal(result.mask,`assets/tap to go 2.0_${suffix}.webp`);
  assert.deepEqual(normalizePlacementCategories([result]),[result]);
 }
});
