import test from "node:test";
import assert from "node:assert/strict";
import { indexedDB } from "fake-indexeddb";
import { loadPlacements, savePlacements } from "../src/lib/storage.js";
globalThis.indexedDB = indexedDB;

test("legacy settings gain missing PCNs once, keeping edits and later deletions", async () => {
  const custom = {
    id: "mine",
    name: "PCN_300x250",
    w: 601,
    h: 501,
    mask: null,
  };
  const legacy = [
    custom,
    { id: "other", name: "我的版位", w: 700, h: 900, mask: null },
  ];
  await new Promise((resolve, reject) => {
    const request = indexedDB.open("creative-check", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("settings");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("settings", "readwrite");
      tx.objectStore("settings").put(legacy, "placements");
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
    };
  });
  const migrated = await loadPlacements();
  assert.equal(migrated.length, 5);
  assert.deepEqual(
    migrated.find((p) => p.id === "mine"),
    { ...custom, name: "300x250", category: "PCN" },
  );
  assert.ok(migrated.some((p) => p.id === "other"));
  assert.equal(migrated.filter((p) => p.name === "300x250").length, 1);
  assert.deepEqual(await loadPlacements(), migrated);
  const removed = migrated.filter((p) => p.name !== "320x480");
  await savePlacements(removed);
  assert.deepEqual(await loadPlacements(), removed);
});
