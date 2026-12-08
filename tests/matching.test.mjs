import test from 'node:test';
import assert from 'node:assert/strict';
import {
  eligiblePlacements,
  defaultPlacementId,
  inspection,
} from '../src/lib/matching.js';
import { defaultPlacements, placementTitle } from '../src/lib/defaults.js';

test('same-size candidates remain independent and fullhouse has priority', () => {
  const image = { w: 960, h: 2080 };
  assert.deepEqual(
    eligiblePlacements(image, defaultPlacements).map((p) => placementTitle(p)),
    ['[Full House] Basic', '[Leading] 開場動畫', '[In-Read] FS']
  );
  assert.equal(defaultPlacementId(image, defaultPlacements), 'p0');
  assert.equal(defaultPlacementId({ w: 960, h: 450 }, defaultPlacements), 'p2');
});
test('proportional creatives pass with a warning', () => {
  const result = inspection({ w: 480, h: 1040 }, defaultPlacements[0]);
  assert.match(result.label, /⚠ 等比例符合/);
  assert.equal(result.kind, 'proportional');
});
test('601x501 maps to 600x500 but still fails the size check', () => {
  const placements = [
    { id: 'pcn', name: 'PCN_300x250', w: 600, h: 500, mask: null },
  ];
  assert.equal(defaultPlacementId({ w: 601, h: 501 }, placements), 'pcn');
  assert.match(
    inspection({ w: 601, h: 501 }, placements[0]).label,
    /寬 \+1 px \/ 高 \+1 px/
  );
  assert.equal(eligiblePlacements({ w: 603, h: 501 }, placements).length, 0);
  assert.equal(eligiblePlacements({ w: 598, h: 498 }, placements).length, 1);
});
