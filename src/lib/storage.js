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
    const request = db
      .transaction("settings")
      .objectStore("settings")
      .get("placements");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function savePlacements(placements) {
  const db = await openDatabase();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction("settings", "readwrite");
    transaction.objectStore("settings").put(placements, "placements");
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () =>
      reject(transaction.error || Error("設定未能儲存"));
  });
}
