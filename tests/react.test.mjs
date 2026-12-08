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
const drawnImages = [];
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
    drawImage(...args) {
      drawnImages.push(args);
    },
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
    if (value.includes("cross") || value.includes("unknown")) {
      this.naturalWidth = value.includes("cross") ? 400 : 777;
      this.naturalHeight = value.includes("cross") ? 600 : 321;
      queueMicrotask(() => this.onload());
      return;
    }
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
    ...defaultPlacements.filter((p) => p.category !== "PCN"),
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
  const cards = ["full.jpg", "150.png", "near.jpg", "half.jpg"].map((name) =>
    screen.getByRole("article", { name: `${name} 素材卡片` }),
  );
  assert.equal(
    within(cards[0]).getByRole("heading").textContent,
    "[Full House] Basic",
  );
  assert.equal(
    within(cards[1]).getByRole("heading").textContent,
    "[150H] Basic",
  );
  assert.equal(within(cards[2]).getByRole("heading").textContent, "300x250");
  assert.ok(cards[2].textContent.includes("寬 +1 px / 高 +1 px"));
  assert.match(cards[3].textContent, /等比例符合/);
  assert.equal(
    within(cards[0])
      .getByRole("group", { name: "切換版位／遮罩" })
      .querySelectorAll("button").length,
    3,
  );
  assert.equal(
    within(cards[1]).queryByRole("group", { name: "切換版位／遮罩" }),
    null,
  );
  fireEvent.click(
    within(cards[0]).getByRole("button", {
      name: "[Leading] 開場動畫",
      exact: true,
    }),
  );
  await waitFor(() =>
    assert.equal(
      within(cards[0]).getByRole("button", { name: /儲存合成/ }).disabled,
      false,
    ),
  );
  assert.equal(
    within(cards[1]).getByRole("heading").textContent,
    "[150H] Basic",
  );
  fireEvent.click(within(cards[0]).getByRole("button", { name: /儲存合成/ }));
  await waitFor(() =>
    assert.equal(downloads.at(-1), "full_[Leading] 開場動畫_overlay.png"),
  );
  assert.equal(
    within(cards[2]).getByRole("button", { name: /儲存合成/ }).disabled,
    false,
  );
  fireEvent.click(screen.getByLabelText("顯示遮罩"));
  assert.equal(
    view.container.querySelectorAll('article img[alt="版位遮罩"]').length,
    0,
  );
  fireEvent.click(screen.getByRole("button", { name: "版位設定" }));
  assert.ok(screen.getByRole("option", { name: "300x250" }));
  assert.equal(
    screen.getByAltText("遮罩預覽").getAttribute("src"),
    "assets/fullhouse.webp",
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
        {
          id: "square",
          name: "方形",
          category: "PMP",
          w: 1,
          h: 1,
          mask: "assets/square.png",
        },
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
  assert.deepEqual(await readBackup(file([item])), [
    { ...item, category: "PCN" },
  ]);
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
  fireEvent.click(
    within(cards[1]).getByRole("button", {
      name: "[Leading] 開場動畫",
      exact: true,
    }),
  );
  fireEvent.click(
    within(cards[0]).getByRole("button", { name: "刪除素材 same.jpg" }),
  );
  const remaining = view.container.querySelectorAll("article");
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0], cards[1]);
  assert.equal(
    within(remaining[0]).getByRole("heading").textContent,
    "[Leading] 開場動畫",
  );
  assert.match(
    screen.getByRole("heading", { name: /素材預覽/ }).textContent,
    /1/,
  );
  fireEvent.click(
    within(remaining[0]).getByRole("button", { name: "刪除素材 same.jpg" }),
  );
  assert.equal(view.container.querySelectorAll("article").length, 0);
  assert.ok(screen.getByText("尚未匯入素材，拖入 ZIP 或多個素材即可開始。"));
  assert.match(
    screen.getByRole("heading", { name: /素材預覽/ }).textContent,
    /0/,
  );
  cleanup();
});

test("preview groups creatives, resolves category choices and marks unknown sizes red", async () => {
  await savePlacements(defaultPlacements);
  const view = render(React.createElement(App));
  await waitFor(() =>
    assert.equal(
      screen.getByRole("button", { name: "版位設定" }).disabled,
      false,
    ),
  );
  fireEvent.change(view.container.querySelector('input[type="file"]'), {
    target: {
      files: [
        new File(["a"], "full.jpg", { type: "image/jpeg" }),
        new File(["b"], "cross.jpg", { type: "image/jpeg" }),
        new File(["c"], "unknown.jpg", { type: "image/jpeg" }),
        new File(["d"], "near.jpg", { type: "image/jpeg" }),
      ],
    },
  });
  await waitFor(() =>
    assert.equal(view.container.querySelectorAll("article").length, 4),
  );
  assert.ok(
    within(screen.getByRole("region", { name: "PMP" })).getByRole("article", {
      name: "full.jpg 素材卡片",
    }),
  );
  const pending = screen.getByRole("region", { name: "待確認" });
  const unknown = within(pending).getByRole("article", {
    name: "unknown.jpg 素材卡片",
  });
  assert.equal(unknown.dataset.problem, "true");
  assert.match(unknown.textContent, /777 × 321 px，沒有對應的版位/);
  assert.equal(
    within(screen.getByRole("region", { name: "PCN" })).getByRole("article", {
      name: "near.jpg 素材卡片",
    }).dataset.problem,
    "true",
  );
  const cross = within(pending).getByRole("article", {
    name: "cross.jpg 素材卡片",
  });
  fireEvent.click(
    within(cross).getByRole("button", { name: "PCN", exact: true }),
  );
  const moved = within(screen.getByRole("region", { name: "PCN" })).getByRole(
    "article",
    { name: "cross.jpg 素材卡片" },
  );
  assert.equal(moved.dataset.problem, "false");
  assert.ok(within(moved).getByRole("heading", { name: "320x480" }));
  assert.equal(
    within(moved).queryByRole("group", { name: "切換版位／遮罩" }),
    null,
  );
  cleanup();
});

test("PCN logos move independently and export the same geometry without a mask", async () => {
  const { default: CreativeCard } =
    await import("../.test-cache/components/CreativeCard.mjs");
  const props = {
    placements: defaultPlacements,
    showOverlay: false,
    opacity: 0.2,
    notify: assert.fail,
  };
  const creative = (name) => ({
    id: name,
    file: { name, type: "image/jpeg" },
    w: 600,
    h: 500,
    frames: [
      { image: new ImageData(new Uint8ClampedArray(600 * 500 * 4), 600, 500) },
    ],
  });
  render(
    React.createElement(
      React.Fragment,
      null,
      React.createElement(CreativeCard, {
        ...props,
        creative: creative("first.jpg"),
      }),
      React.createElement(CreativeCard, {
        ...props,
        creative: creative("second.jpg"),
      }),
    ),
  );
  const first = screen.getByRole("article", { name: "first.jpg 素材卡片" });
  const second = screen.getByRole("article", { name: "second.jpg 素材卡片" });
  await waitFor(() => assert.ok(within(first).getByAltText("PCN 公司 Logo")));
  assert.equal(within(first).getByAltText("PCN 公司 Logo").style.left, "90%");
  fireEvent.click(
    within(first).getByRole("button", { name: "左", exact: true }),
  );
  fireEvent.click(
    within(first).getByRole("button", { name: "上", exact: true }),
  );
  const logo = within(first).getByAltText("PCN 公司 Logo");
  assert.equal(logo.style.left, "4%");
  assert.equal(logo.style.top, "4.8%");
  assert.equal(within(second).getByAltText("PCN 公司 Logo").style.left, "90%");
  fireEvent.click(within(first).getByRole("button", { name: /儲存合成/ }));
  await waitFor(() =>
    assert.equal(downloads.at(-1), "first_300x250_overlay.png"),
  );
  assert.deepEqual(drawnImages.at(-1).slice(1), [24, 24, 36, 36]);
  cleanup();
});

test("animated previews share fixed bounds and explicit layer order", async () => {
  const { default: CreativeCard } =
    await import("../.test-cache/components/CreativeCard.mjs");
  const makeCreative = (name, w, h) => ({
    id: name,
    file: { name, type: "image/gif" },
    w,
    h,
    frames: [0, 1].map(() => ({
      image: new ImageData(new Uint8ClampedArray(w * h * 4), w, h),
      delay: 10000,
    })),
  });
  render(
    React.createElement(
      React.Fragment,
      null,
      React.createElement(CreativeCard, {
        creative: makeCreative("pmp.gif", 960, 2080),
        placements: defaultPlacements,
        showOverlay: true,
        opacity: 1,
        notify: assert.fail,
      }),
      React.createElement(CreativeCard, {
        creative: makeCreative("pcn.gif", 600, 500),
        placements: defaultPlacements,
        showOverlay: true,
        opacity: 1,
        notify: assert.fail,
      }),
    ),
  );
  const pmp = screen.getByRole("article", { name: "pmp.gif 素材卡片" });
  const pcn = screen.getByRole("article", { name: "pcn.gif 素材卡片" });
  await waitFor(() => assert.ok(within(pmp).getByAltText("版位遮罩")));
  await waitFor(() => assert.ok(within(pcn).getByAltText("PCN 公司 Logo")));
  const canvas = pmp.querySelector("canvas");
  assert.equal(canvas.parentElement.style.aspectRatio, "960 / 2080");
  assert.ok(canvas.classList.contains("z-0"));
  assert.ok(within(pmp).getByAltText("版位遮罩").classList.contains("z-10"));
  assert.ok(
    within(pcn).getByAltText("PCN 公司 Logo").classList.contains("z-20"),
  );
  for (const card of [pmp, pcn])
    fireEvent.change(within(card).getByLabelText("選擇 GIF 畫格"), {
      target: { value: "1" },
    });
  assert.ok(within(pmp).getByAltText("版位遮罩"));
  assert.ok(within(pcn).getByAltText("PCN 公司 Logo"));
  fireEvent.click(within(pcn).getByRole("button", { name: /儲存合成/ }));
  await waitFor(() =>
    assert.equal(downloads.at(-1), "pcn_300x250_frame-2_overlay.png"),
  );
  cleanup();
});

test("PMP settings group families and preserve Tap to Go variant fields", async () => {
  await savePlacements(defaultPlacements);
  render(React.createElement(App));
  await waitFor(() =>
    assert.equal(
      screen.getByRole("button", { name: "版位設定" }).disabled,
      false,
    ),
  );
  fireEvent.click(screen.getByRole("button", { name: "版位設定" }));
  assert.ok(screen.getByRole("group", { name: "PMP／Leading" }));
  assert.ok(screen.getByRole("group", { name: "PMP／In-Read" }));
  assert.ok(
    screen.getByRole("option", { name: "[In-Read] Tap to Go 2.0 · Banner" }),
  );
  assert.ok(
    screen.getByRole("option", { name: "[In-Read] Tap to Go 2.0 · 彩蛋" }),
  );
  fireEvent.change(screen.getByLabelText("選擇版位"), {
    target: { value: "pmp-inread-tap-to-go-banner" },
  });
  assert.equal(screen.getByLabelText("版位名稱").value, "Tap to Go 2.0");
  assert.equal(screen.getByLabelText("PMP 系列").value, "In-Read");
  assert.equal(screen.getByLabelText("版型（選填）").value, "Banner");
  cleanup();
  const { default: CreativeCard } =
    await import("../.test-cache/components/CreativeCard.mjs");
  const frames = [
    { image: new ImageData(new Uint8ClampedArray(960 * 1267 * 4), 960, 1267) },
  ];
  render(
    React.createElement(CreativeCard, {
      creative: {
        id: "tap",
        file: { name: "tap.jpg" },
        w: 960,
        h: 1267,
        frames,
      },
      placements: defaultPlacements.map((p) => ({ ...p, mask: null })),
      showOverlay: true,
      opacity: 1,
      notify: assert.fail,
    }),
  );
  assert.equal(
    screen.getByRole("heading").textContent,
    "[In-Read] Tap to Go 2.0",
  );
  assert.ok(screen.getByText("Banner"));
  cleanup();
});

test("video group shows original dimensions, MB size, duration and updates group totals after deletion", async () => {
  await savePlacements(defaultPlacements);
  const originalCreate = document.createElement.bind(document);
  document.createElement = function (kind, ...args) {
    const element = originalCreate(kind, ...args);
    if (kind === "video") {
      Object.defineProperties(element, {
        videoWidth: { value: 640 },
        videoHeight: { value: 960 },
        duration: { value: 6.5 },
        src: {
          set() {
            queueMicrotask(() => this.onloadeddata?.());
          },
        },
      });
      element.load = () => {};
    }
    return element;
  };
  try {
    const view = render(React.createElement(App));
    await waitFor(() =>
      assert.equal(
        screen.getByRole("button", { name: "版位設定" }).disabled,
        false,
      ),
    );
    const video = new File(["v"], "video.mp4", { type: "video/mp4" });
    const image = new File(["i"], "full.jpg", { type: "image/jpeg" });
    Object.defineProperty(video, "size", { value: 50 * 1024 * 1024 });
    Object.defineProperty(image, "size", { value: 2 * 1024 * 1024 });
    fireEvent.change(view.container.querySelector('input[type="file"]'), {
      target: { files: [image, video] },
    });
    await waitFor(() =>
      assert.equal(view.container.querySelectorAll("article").length, 2),
    );
    const region = screen.getByRole("region", { name: "影片" });
    const card = within(region).getByRole("article");
    assert.equal(card.dataset.problem, "false");
    assert.equal(within(card).getByLabelText("檔案類型").textContent, "MP4");
    assert.ok(within(card).getByText("50.00 MB · 6.50 秒"));
    assert.ok(within(card).getByText("影片尺寸：640 × 960 px"));
    assert.equal(
      screen.getByLabelText("影片總檔案大小").textContent,
      "50.00 MB",
    );
    assert.equal(screen.getByLabelText("PMP總檔案大小").textContent, "2.00 MB");
    assert.equal(within(card).queryByRole("alert"), null);
    fireEvent.click(
      within(card).getByRole("button", { name: "刪除素材 video.mp4" }),
    );
    assert.equal(screen.queryByRole("region", { name: "影片" }), null);
    assert.equal(screen.getByLabelText("PMP總檔案大小").textContent, "2.00 MB");
  } finally {
    document.createElement = originalCreate;
    cleanup();
  }
});

test("960x2080 video masks can be switched, exported as a static PNG, and removed", async () => {
  const { default: CreativeCard } =
    await import("../.test-cache/components/CreativeCard.mjs");
  const creative = {
    id: "video-mask",
    file: { name: "video-mask.mp4", type: "video/mp4", size: 1024 },
    w: 960,
    h: 2080,
    duration: 12,
    frames: [
      {
        image: new ImageData(new Uint8ClampedArray(960 * 2080 * 4), 960, 2080),
      },
    ],
  };
  render(
    React.createElement(CreativeCard, {
      creative,
      placements: defaultPlacements,
      showOverlay: true,
      opacity: 1,
      notify: assert.fail,
    }),
  );
  assert.equal(screen.queryByAltText("版位遮罩"), null);
  assert.equal(
    screen.getByRole("button", { name: "無遮罩" }).getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(screen.queryByRole("button", { name: "[In-Read] FS" }), null);
  fireEvent.click(
    screen.getByRole("button", { name: "[Leading] 開場動畫", exact: true }),
  );
  await waitFor(() =>
    assert.equal(
      screen.getByAltText("版位遮罩").getAttribute("src"),
      "assets/Leading.webp",
    ),
  );
  assert.equal(screen.getByRole("heading").textContent, "影片");
  assert.equal(screen.getByRole("article").dataset.problem, "false");
  fireEvent.click(screen.getByRole("button", { name: /儲存合成/ }));
  await waitFor(() =>
    assert.equal(downloads.at(-1), "video-mask_[Leading] 開場動畫_overlay.png"),
  );
  fireEvent.click(
    screen.getByRole("button", { name: "[Full House] Basic", exact: true }),
  );
  await waitFor(() =>
    assert.equal(
      screen.getByAltText("版位遮罩").getAttribute("src"),
      "assets/fullhouse.webp",
    ),
  );
  fireEvent.click(screen.getByRole("button", { name: "無遮罩" }));
  assert.equal(screen.queryByAltText("版位遮罩"), null);
  assert.equal(screen.queryByRole("button", { name: /儲存合成/ }), null);
  cleanup();
});
