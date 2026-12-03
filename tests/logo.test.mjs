import test from "node:test";
import assert from "node:assert/strict";
import { logoGeometry } from "../src/lib/logo.js";
import { pcnPlacements } from "../src/lib/defaults.js";
test("logo uses display dimensions and all four corners", () => {
  const p = pcnPlacements[0];
  assert.deepEqual(logoGeometry({ w: 600, h: 500 }, p), {
    x: 540,
    y: 440,
    width: 36,
    height: 36,
  });
  assert.deepEqual(
    logoGeometry({ w: 600, h: 500 }, p, {
      horizontal: "left",
      vertical: "top",
    }),
    { x: 24, y: 24, width: 36, height: 36 },
  );
  assert.equal(
    logoGeometry({ w: 600, h: 500 }, p, { horizontal: "left" }).x,
    24,
  );
  assert.equal(logoGeometry({ w: 600, h: 500 }, p, { vertical: "top" }).y, 24);
});
test("logo scales at 1.8x and for proportional creatives, preserving legacy IDs", () => {
  const p = pcnPlacements[3];
  const r = logoGeometry(
    { w: 1746, h: 450 },
    { ...p, displayWidth: undefined, displayHeight: undefined },
  );
  assert.equal(r.width, 32.4);
  assert.equal(r.x, 1692);
  assert.deepEqual(logoGeometry({ w: 300, h: 250 }, pcnPlacements[0]), {
    x: 270,
    y: 220,
    width: 18,
    height: 18,
  });
  assert.equal(
    logoGeometry({ w: 600, h: 500 }, { id: "custom", category: "PCN" }),
    null,
  );
});
