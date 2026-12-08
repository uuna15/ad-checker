import {
  defaultPlacements,
  addMissingPCNPlacements,
  addMissingTapToGoPlacements,
  addMissingClassicTapToGoPlacements,
  normalizePlacementCategories,
} from "./defaults.js";

// Keep this database, store and key unchanged so existing PCN settings survive.
let database;
function openDatabase() {
  if (!database)
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open("creative-check", 1);
      request.onupgradeneeded = () =>
        request.result.createObjectStore("settings");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        database = null;
        reject(request.error);
      };
    });
  return database;
}

export async function loadPlacements() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    // A one-time migration preserves manual edits and later deletions.
    const transaction = db.transaction("settings", "readwrite");
    const store = transaction.objectStore("settings");
    const migration = store.get("pcn-presets-v1");
    const tapMigration = store.get("tap-to-go-presets-v1");
    const classicTapMigration = store.get("tap-to-go-classic-presets-v1");
    const request = store.get("placements");
    let result;
    request.onsuccess = () => {
      result = request.result;
      if (migration.result !== true) {
        result = addMissingPCNPlacements(result ?? defaultPlacements);
        store.put(result, "placements");
        store.put(true, "pcn-presets-v1");
      }
    };
    const originalSuccess = request.onsuccess;
    request.onsuccess = () => {
      originalSuccess();
      if (tapMigration.result !== true) {
        result = addMissingTapToGoPlacements(result ?? defaultPlacements);
        store.put(result, "placements");
        store.put(true, "tap-to-go-presets-v1");
      }
      let categorized = normalizePlacementCategories(
        result ?? defaultPlacements,
      );
      if (classicTapMigration.result !== true) {
        categorized = addMissingClassicTapToGoPlacements(categorized);
        store.put(true, "tap-to-go-classic-presets-v1");
      }
      if (JSON.stringify(categorized) !== JSON.stringify(result))
        store.put(categorized, "placements");
      result = categorized;
    };
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () =>
      reject(transaction.error || Error("設定未能讀取"));
  });
}

export async function savePlacements(placements) {
  const db = await openDatabase();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction("settings", "readwrite");
    transaction
      .objectStore("settings")
      .put(normalizePlacementCategories(placements), "placements");
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () =>
      reject(transaction.error || Error("設定未能儲存"));
  });
}
