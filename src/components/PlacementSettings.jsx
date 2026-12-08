import { useEffect, useRef, useState } from "react";
import { dataURL, download, imgLoad } from "../lib/media.js";
import { createBackup, readBackup } from "../lib/backup.js";
import Toast from "./Toast.jsx";

import { placementTitle, pmpFamilies } from "../lib/defaults.js";

const emptyForm = {
  id: "",
  name: "",
  w: "",
  h: "",
  mask: null,
  category: "PMP",
  family: "",
  variant: "",
};

export default function PlacementSettings({
  placements,
  onSave,
  onClose,
  notify,
  toast,
}) {
  const dialogRef = useRef(null);
  const fileRef = useRef(null);
  const nameRef = useRef(null);
  const [form, setForm] = useState(() =>
    placements[0]
      ? { ...placements[0], category: placements[0].category || "" }
      : emptyForm,
  );
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const editing = placements.some((p) => p.id === form.id);

  useEffect(() => {
    dialogRef.current.showModal();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setPreview(null);
    if (form.mask)
      imgLoad(form.mask)
        .then((image) => {
          if (!cancelled)
            setPreview({
              width: image.naturalWidth,
              height: image.naturalHeight,
            });
        })
        .catch(() => {
          if (!cancelled)
            setPreview({ error: "遮罩無法載入，請重新上傳 PNG 或 WebP" });
        });
    return () => {
      cancelled = true;
    };
  }, [form.mask]);

  function selectPlacement(id) {
    const item = placements.find((p) => p.id === id) || emptyForm;
    setForm({ ...item, category: item.category || "" });
    if (fileRef.current) fileRef.current.value = "";
  }

  async function chooseMask(event) {
    const file = event.target.files[0];
    if (!file) return;
    setBusy(true);
    try {
      if (!["image/png", "image/webp"].includes(file.type))
        throw Error("遮罩請使用 PNG 或 WebP");
      const mask = await dataURL(file);
      setForm((current) => ({ ...current, mask }));
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function save(event) {
    event.preventDefault();
    const item = {
      ...form,
      id: form.id || crypto.randomUUID(),
      name: form.name.trim(),
      w: Number(form.w),
      h: Number(form.h),
    };
    if (
      !["PMP", "PCN"].includes(item.category) ||
      !item.name ||
      !Number.isInteger(item.w) ||
      !Number.isInteger(item.h) ||
      item.w < 1 ||
      item.h < 1 ||
      item.w > 20000 ||
      item.h > 20000
    )
      return notify("請輸入有效名稱及整數尺寸");
    setBusy(true);
    try {
      if (item.mask) {
        const image = await imgLoad(item.mask);
        if (image.naturalWidth !== item.w || image.naturalHeight !== item.h)
          throw Error(
            `遮罩為 ${image.naturalWidth} × ${image.naturalHeight}，與版位尺寸不符`,
          );
      }
      await onSave(
        editing
          ? placements.map((p) => (p.id === item.id ? item : p))
          : [...placements, item],
      );
      setForm(item);
      notify(
        editing ? `已更新 ${item.name} 版位` : `新增 ${item.name} 版位成功`,
      );
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!editing || !confirm("確定刪除此版位？")) return;
    setBusy(true);
    try {
      await onSave(placements.filter((p) => p.id !== form.id));
      selectPlacement("");
      notify("已刪除");
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function backup() {
    setBusy(true);
    try {
      download(await createBackup(placements), "creative-check-backup.json");
    } catch (error) {
      notify("備份失敗：" + error.message);
    } finally {
      setBusy(false);
    }
  }

  async function restore(event) {
    const file = event.target.files[0];
    if (!file) return;
    setBusy(true);
    try {
      const restored = await readBackup(file);
      if (!confirm("匯入會取代目前所有版位設定，確定繼續？")) return;
      await onSave(restored);
      setForm({
        ...(restored[0] || emptyForm),
        category: restored[0]?.category || "PMP",
      });
      if (fileRef.current) fileRef.current.value = "";
      notify("設定已匯入");
    } catch (error) {
      notify("匯入失敗：" + error.message);
    } finally {
      event.target.value = "";
      setBusy(false);
    }
  }

  const update = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));
  const mismatch =
    preview &&
    !preview.error &&
    (preview.width !== Number(form.w) || preview.height !== Number(form.h));

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="settings-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90vh] w-[460px] max-w-[95vw] overflow-y-auto rounded-2xl border border-line bg-white p-7 text-ink shadow-xl"
    >
      <form onSubmit={save}>
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 id="settings-title" className="text-lg font-semibold">
            版位設定
          </h2>
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={onClose}
            aria-label="關閉版位設定"
          >
            ✕
          </button>
        </div>
        <fieldset disabled={busy} className="space-y-4 disabled:opacity-60">
          <div className="flex items-end gap-3">
            <label className="field-label flex-1">
              選擇版位
              <select
                className="field"
                value={form.id}
                onChange={(event) => selectPlacement(event.target.value)}
              >
                <option value="">請選擇既有版位</option>
                {[
                  ...pmpFamilies.map((family) => ({
                    label: `PMP／${family}`,
                    items: placements.filter(
                      (p) => p.category === "PMP" && p.family === family,
                    ),
                  })),
                  {
                    label: "PMP／未分類",
                    items: placements.filter(
                      (p) =>
                        p.category === "PMP" && !pmpFamilies.includes(p.family),
                    ),
                  },
                  {
                    label: "PCN",
                    items: placements.filter((p) => p.category === "PCN"),
                  },
                  {
                    label: "待分類",
                    items: placements.filter(
                      (p) => !["PMP", "PCN"].includes(p.category),
                    ),
                  },
                ]
                  .filter((group) => group.items.length)
                  .map((group) => (
                    <optgroup key={group.label} label={group.label}>
                      {group.items.map((p) => (
                        <option key={p.id} value={p.id}>
                          {placementTitle(p)}
                        </option>
                      ))}
                    </optgroup>
                  ))}
              </select>
            </label>
            <button
              type="button"
              className="btn whitespace-nowrap"
              onClick={() => {
                selectPlacement("");
                nameRef.current.focus();
              }}
            >
              ＋ 新增版位
            </button>
          </div>
          <label className="field-label">
            版位分類
            <select
              required
              className="field"
              value={form.category || ""}
              onChange={(event) => update("category", event.target.value)}
            >
              <option value="" disabled>
                請選擇分類
              </option>
              <option value="PMP">PMP</option>
              <option value="PCN">PCN</option>
            </select>
          </label>
          {form.category === "PMP" && (
            <>
              <label className="field-label">
                PMP 系列
                <select
                  className="field"
                  value={form.family || ""}
                  onChange={(event) => update("family", event.target.value)}
                >
                  <option value="">未分類</option>
                  {form.family && !pmpFamilies.includes(form.family) && (
                    <option value={form.family}>{form.family}</option>
                  )}
                  {pmpFamilies.map((family) => (
                    <option key={family} value={family}>
                      {family}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                版型（選填）
                <input
                  className="field"
                  maxLength="80"
                  value={form.variant || ""}
                  placeholder="例如 Banner、彩蛋"
                  onChange={(event) => update("variant", event.target.value)}
                />
              </label>
            </>
          )}
          <label className="field-label">
            版位名稱
            <input
              ref={nameRef}
              className="field"
              required
              maxLength="80"
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
            />
          </label>
          <div className="flex gap-3">
            <label className="field-label flex-1">
              寬度 px
              <input
                type="number"
                className="field"
                min="1"
                max="20000"
                required
                value={form.w}
                onChange={(event) => update("w", event.target.value)}
              />
            </label>
            <label className="field-label flex-1">
              高度 px
              <input
                type="number"
                className="field"
                min="1"
                max="20000"
                required
                value={form.h}
                onChange={(event) => update("h", event.target.value)}
              />
            </label>
          </div>
          <label className="field-label">
            替換／新增透明 PNG／WebP
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/webp"
              onChange={chooseMask}
              className="text-xs file:mr-3 file:rounded-md file:border file:border-line file:bg-paper file:px-3 file:py-2"
            />
          </label>
          <p className="note">
            {form.mask
              ? "已有遮罩；未選新檔案會保留原遮罩。"
              : "尚未設定遮罩，可之後補上。"}
          </p>
          <figure className="overflow-hidden rounded-lg border border-line">
            <div className="checkerboard flex min-h-[90px] items-center justify-center p-3">
              {form.mask && !preview?.error ? (
                <img
                  src={form.mask}
                  alt="遮罩預覽"
                  className="max-h-[165px] max-w-full object-contain"
                />
              ) : (
                <span className="text-xs text-muted">
                  {preview?.error || "尚未設定遮罩"}
                </span>
              )}
            </div>
            <figcaption className="p-3 text-xs text-muted">
              {preview?.error ||
                (preview
                  ? `遮罩：${preview.width} × ${preview.height} px${mismatch ? " · ⚠ 與版位尺寸不符" : ""}`
                  : form.mask
                    ? "讀取遮罩…"
                    : "尚未設定遮罩")}
            </figcaption>
          </figure>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">
              {busy ? "處理中…" : editing ? "儲存修改" : "新增版位"}
            </button>
            <button
              type="button"
              className="btn"
              onClick={remove}
              disabled={!editing}
            >
              刪除此版位
            </button>
          </div>
          <hr className="my-6 border-line" />
          <p className="note">設定儲存在此瀏覽器，請定期備份。</p>
          <div className="flex gap-3">
            <button type="button" className="btn" onClick={backup}>
              匯出設定備份
            </button>
            <label className="btn cursor-pointer">
              匯入設定
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={restore}
              />
            </label>
          </div>
        </fieldset>
      </form>
      <Toast message={toast} />
    </dialog>
  );
}
