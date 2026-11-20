import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdir, rm } from "node:fs/promises";
import { build } from "esbuild";
import { JSDOM } from "jsdom";
import { indexedDB } from "fake-indexeddb";
import React from "react";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost:5500",
});
for (const key of [
  "window",
  "document",
  "HTMLElement",
  "HTMLDialogElement",
  "HTMLCanvasElement",
  "FileReader",
  "File",
  "Event",
])
  globalThis[key] =
    key === "window"
      ? dom.window
      : key === "document"
        ? dom.window.document
        : dom.window[key];
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.indexedDB = indexedDB;
globalThis.confirm = () => true;
const downloads = [];
const originalTimeout = globalThis.setTimeout;
globalThis.setTimeout = (fn, delay, ...args) => {
  const timer = originalTimeout(fn, delay, ...args);
  if (delay >= 60000) timer.unref();
  return timer;
};
globalThis.URL.createObjectURL = (file) => `blob:${file.name || "result"}`;
globalThis.URL.revokeObjectURL = () => {};
dom.window.HTMLAnchorElement.prototype.click = function () {
  downloads.push(this.download);
};
dom.window.HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
dom.window.HTMLCanvasElement.prototype.getContext = function () {
  return {
    drawImage() {},
    clearRect() {},
    putImageData() {},
    getImageData: (x, y, width, height) => ({
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4),
    }),
  };
};
dom.window.HTMLCanvasElement.prototype.toBlob = function (callback) {
  callback(new Blob(["PNG"]));
};
globalThis.ImageData = class {
  constructor(data, width, height) {
    Object.assign(this, { data, width, height });
  }
};
globalThis.Image = class {
  set src(value) {
    this.naturalWidth = value.includes("square")
      ? 1
      : value.includes("near")
        ? 601
        : value.includes("half")
          ? 480
          : 960;
    this.naturalHeight = value.includes("square")
      ? 1
      : value.includes("near")
        ? 501
        : value.includes("half")
          ? 1040
          : value.includes("150")
            ? 450
            : 2080;
    queueMicrotask(() => this.onload());
  }
};
const { render, screen, fireEvent, waitFor, within, cleanup } =
  await import("@testing-library/react");
after(async () => {
  cleanup();
  dom.window.close();
  await rm(".test-cache", { recursive: true, force: true });
});

await mkdir(".test-cache", { recursive: true });
await build({
  entryPoints: ["src/App.jsx", "src/components/CreativeCard.jsx"],
  outdir: ".test-cache",
  outExtension: { ".js": ".mjs" },
  bundle: true,
  format: "esm",
  platform: "node",
  packages: "external",
  jsx: "automatic",
});
const { default: App } = await import("../.test-cache/App.mjs");
const { defaultPlacements } = await import("../src/lib/defaults.js");
const { loadPlacements, savePlacements } =
  await import("../src/lib/storage.js");

test("React preserves saved PCN settings and independent matching, warnings, GIF and exports", async () => {
  const stored = [
    ...defaultPlacements.filter((p) => !p.name.startsWith("PCN_")),
    { id: "saved-pcn", name: "PCN_300x250", w: 600, h: 500, mask: null },
  ];
  await new Promise((resolve, reject) => {
    const request = indexedDB.open("creative-check", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("settings");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction("settings", "readwrite");
      transaction.objectStore("settings").put(stored, "placements");
      transaction.oncomplete = () => {
        db.close();
        resolve();
      };
      transaction.onerror = () => reject(transaction.error);
    };
  });
  const view = render(React.createElement(App));
  await waitFor(() =>
    assert.equal(
      screen.getByRole("button", { name: "版位設定" }).disabled,
      false,
    ),
  );
  const files = ["full.jpg", "150.png", "near.jpg", "half.jpg"].map(
    (name) =>
      new File(["test"], name, {
        type: name.endsWith(".png") ? "image/png" : "image/jpeg",
      }),
  );
  fireEvent.change(view.container.querySelector('input[type="file"]'), {
    target: { files },
  });
  await waitFor(() =>
    assert.equal(view.container.querySelectorAll("article").length, 4),
  );
  const cards = [...view.container.querySelectorAll("article")];
  assert.equal(within(cards[0]).getByRole("combobox").value, "p0");
  assert.equal(within(cards[1]).getByRole("combobox").value, "p2");
  assert.equal(within(cards[2]).getByRole("combobox").value, "saved-pcn");
  assert.match(cards[2].textContent, /寬 \+1 px \/ 高 \+1 px/);
  assert.match(cards[3].textContent, /等比例符合/);
  assert.deepEqual(
    [...within(cards[0]).getByRole("combobox").options].map((o) => o.value),
    ["p0", "p1", "p5"],
  );
  fireEvent.change(within(cards[0]).getByRole("combobox"), {
    target: { value: "p1" },
  });
  await waitFor(() =>
    assert.equal(
      within(cards[0]).getByRole("button", { name: /儲存合成/ }).disabled,
      false,
    ),
  );
  assert.equal(within(cards[1]).getByRole("combobox").value, "p2");
  fireEvent.click(within(cards[0]).getByRole("button", { name: /儲存合成/ }));
  await waitFor(() =>
    assert.equal(downloads.at(-1), "full_Leading_overlay.png"),
  );
  assert.equal(
    within(cards[2]).getByRole("button", { name: /儲存合成/ }).disabled,
    true,
  );
  fireEvent.click(screen.getByLabelText("顯示遮罩"));
  assert.equal(view.container.querySelectorAll("article img").length, 0);
  fireEvent.click(screen.getByRole("button", { name: "版位設定" }));
  assert.ok(screen.getByRole("option", { name: "PCN_300x250" }));
  assert.equal(
    screen.getByAltText("PNG 遮罩預覽").getAttribute("src"),
    "assets/fullhouse.png",
  );
  fireEvent.click(screen.getByRole("button", { name: "＋ 新增版位" }));
  fireEvent.change(screen.getByLabelText("版位名稱"), {
    target: { value: "新 React 版位" },
  });
  fireEvent.change(screen.getByLabelText("寬度 px"), {
    target: { value: "300" },
  });
  fireEvent.change(screen.getByLabelText("高度 px"), {
    target: { value: "600" },
  });
  fireEvent.submit(
    screen.getByRole("button", { name: "新增版位" }).closest("form"),
  );
  await waitFor(() =>
    assert.equal(
      screen.getByRole("status").textContent,
      "新增 新 React 版位 版位成功",
    ),
  );
  const saved = await loadPlacements();
  assert.ok(saved.some((p) => p.id === "saved-pcn"));
  assert.ok(
    saved.some((p) => p.name === "新 React 版位" && p.w === 300 && p.h === 600),
  );
  cleanup();
});

test("GIF decoding keeps multiple frames for static frame export", async () => {
  const { decodeGIF } = await import("../src/lib/media.js");
  const original = new Uint8Array(
    Buffer.from(
      "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
      "base64",
    ),
  );
  const start = original.indexOf(33);
  const gif = new Uint8Array([
    ...original.slice(0, start),
    ...original.slice(start, -1),
    ...original.slice(start, -1),
    59,
  ]);
  const result = await decodeGIF(gif.buffer);
  assert.equal(result.frames.length, 2);
  assert.equal(result.w, 1);
  assert.equal(result.h, 1);
});

test("React GIF frame selection saves the selected static frame", async () => {
  const { default: CreativeCard } =
    await import("../.test-cache/components/CreativeCard.mjs");
  const frames = [0, 1].map(() => ({
    image: { width: 1, height: 1, data: new Uint8ClampedArray(4) },
    delay: 5000,
  }));
  const creative = {
    id: "gif-test",
    file: { name: "animation.gif", type: "image/gif" },
    w: 1,
    h: 1,
    frames,
  };
  render(
    React.createElement(CreativeCard, {
      creative,
      placements: [
        { id: "square", name: "方形", w: 1, h: 1, mask: "assets/square.png" },
      ],
      showOverlay: true,
      opacity: 1,
      notify: assert.fail,
    }),
  );
  await waitFor(() =>
    assert.equal(
      screen.getByRole("button", { name: /儲存合成/ }).disabled,
      false,
    ),
  );
  fireEvent.change(screen.getByLabelText("選擇 GIF 畫格"), {
    target: { value: "1" },
  });
  assert.equal(
    screen.getByRole("button", { name: "播放或暫停動畫" }).textContent,
    "▶",
  );
  fireEvent.click(screen.getByRole("button", { name: /儲存合成/ }));
  await waitFor(() =>
    assert.equal(downloads.at(-1), "animation_方形_frame-2_overlay.png"),
  );
  cleanup();
});

test("existing backup format remains readable and rejects duplicate IDs", async () => {
  const { readBackup } = await import("../src/lib/backup.js");
  const item = { id: "legacy", name: "PCN", w: 600, h: 500, mask: null };
  const file = (items) => ({
    size: 100,
    text: async () => JSON.stringify({ version: 1, placements: items }),
  });
  assert.deepEqual(await readBackup(file([item])), [item]);
  await assert.rejects(readBackup(file([item, item])), /版位資料不正確/);
});

test("a new upload batch replaces previous creatives, while an empty selection keeps them", async () => {
  const view = render(React.createElement(App));
  await waitFor(() =>
    assert.equal(
      screen.getByRole("button", { name: "版位設定" }).disabled,
      false,
    ),
  );
  const input = view.container.querySelector('input[type="file"]');
  fireEvent.change(input, {
    target: {
      files: [
        new File(["a"], "full.jpg", { type: "image/jpeg" }),
        new File(["b"], "150.png", { type: "image/png" }),
      ],
    },
  });
  await waitFor(() =>
    assert.equal(view.container.querySelectorAll("article").length, 2),
  );
  await waitFor(() => assert.equal(input.disabled, false));
  fireEvent.change(input, {
    target: {
      files: [new File(["c"], "replacement.jpg", { type: "image/jpeg" })],
    },
  });
  await waitFor(() => {
    assert.equal(view.container.querySelectorAll("article").length, 1);
    assert.ok(
      view.container
        .querySelector("article")
        .textContent.includes("replacement.jpg"),
    );
  });
  await waitFor(() => assert.equal(input.disabled, false));
  fireEvent.change(input, { target: { files: [] } });
  assert.equal(view.container.querySelectorAll("article").length, 1);
  assert.ok(
    view.container
      .querySelector("article")
      .textContent.includes("replacement.jpg"),
  );
  cleanup();
});

test("individual deletion removes only that card, preserves other selections, and handles the last card", async () => {
  const view = render(React.createElement(App));
  await waitFor(() =>
    assert.equal(
      screen.getByRole("button", { name: "版位設定" }).disabled,
      false,
    ),
  );
  const input = view.container.querySelector('input[type="file"]');
  fireEvent.change(input, {
    target: {
      files: [
        new File(["a"], "same.jpg", { type: "image/jpeg" }),
        new File(["b"], "same.jpg", { type: "image/jpeg" }),
      ],
    },
  });
  await waitFor(() =>
    assert.equal(view.container.querySelectorAll("article").length, 2),
  );
  const cards = [...view.container.querySelectorAll("article")];
  fireEvent.change(within(cards[1]).getByRole("combobox"), {
    target: { value: "p1" },
  });
  fireEvent.click(
    within(cards[0]).getByRole("button", { name: "刪除素材 same.jpg" }),
  );
  const remaining = view.container.querySelectorAll("article");
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0], cards[1]);
  assert.equal(within(remaining[0]).getByRole("combobox").value, "p1");
  assert.match(
    screen.getByRole("heading", { name: /素材預覽/ }).textContent,
    /1/,
  );
  fireEvent.click(
    within(remaining[0]).getByRole("button", { name: "刪除素材 same.jpg" }),
  );
  assert.equal(view.container.querySelectorAll("article").length, 0);
  assert.ok(screen.getByText("還沒有素材，直接拖入多張圖片即可開始。"));
  assert.match(
    screen.getByRole("heading", { name: /素材預覽/ }).textContent,
    /0/,
  );
  cleanup();
});
