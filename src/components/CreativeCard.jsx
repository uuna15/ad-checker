import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  defaultPlacementId,
  eligiblePlacements,
  inspection,
  placementLabel,
} from "../lib/matching.js";
import { exportComposite, imgLoad } from "../lib/media.js";

export default function CreativeCard({
  creative,
  placements,
  showOverlay,
  opacity,
  notify,
  onRemove,
}) {
  const canvasRef = useRef(null);
  const [selectedId, setSelectedId] = useState(() =>
    defaultPlacementId(creative, placements),
  );
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(creative.frames.length > 1);
  const [maskState, setMaskState] = useState(null);
  const [saving, setSaving] = useState(false);

  const options = eligiblePlacements(creative, placements);
  const placementId = options.some((p) => p.id === selectedId)
    ? selectedId
    : defaultPlacementId(creative, placements);
  const placement = options.find((p) => p.id === placementId);
  const result = inspection(creative, placement);
  const status = {
    exact: {
      label: "尺寸符合",
      classes: "border-emerald-200 bg-emerald-50 text-emerald-800",
    },
    proportional: {
      label: "等比例符合",
      classes: "border-amber-200 bg-amber-50 text-amber-800",
    },
    mismatch: {
      label: "尺寸不符",
      classes: "border-red-200 bg-red-50 text-red-800",
    },
    missing: {
      label: "未對應版位",
      classes: "border-slate-200 bg-slate-50 text-slate-700",
    },
  }[result.kind];
  const isAnimated = creative.frames.length > 1;
  const maskReady = maskState?.placement === placement && maskState?.image;
  const maskError = maskState?.placement === placement ? maskState?.error : "";

  useLayoutEffect(() => {
    canvasRef.current
      .getContext("2d")
      .putImageData(creative.frames[frameIndex].image, 0, 0);
  }, [creative, frameIndex]);

  useEffect(() => {
    if (!playing || !isAnimated) return;
    const timer = setTimeout(
      () => setFrameIndex((index) => (index + 1) % creative.frames.length),
      Math.max(20, creative.frames[frameIndex].delay || 100),
    );
    return () => clearTimeout(timer);
  }, [playing, isAnimated, frameIndex, creative]);

  useEffect(() => {
    let cancelled = false;
    if (!placement?.mask) {
      setMaskState(null);
      return;
    }
    imgLoad(placement.mask)
      .then((image) => {
        if (
          image.naturalWidth !== placement.w ||
          image.naturalHeight !== placement.h
        )
          throw Error("遮罩尺寸與版位不符");
        if (!cancelled) setMaskState({ placement, image });
      })
      .catch((error) => {
        if (!cancelled) setMaskState({ placement, error: error.message });
      });
    return () => {
      cancelled = true;
    };
  }, [placement]);

  async function saveImage() {
    if (!maskReady || saving) return;
    setPlaying(false);
    setSaving(true);
    const base = creative.file.name.replace(/\.[^.]+$/, "");
    const name = placement.name.replace(/[\\/:*?"<>|]/g, "_");
    const frame = isAnimated ? `_frame-${frameIndex + 1}` : "";
    try {
      await exportComposite(
        canvasRef.current,
        maskState.image,
        opacity,
        `${base}_${name}${frame}_overlay.png`,
      );
    } catch (error) {
      notify(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="relative overflow-hidden rounded-xl border border-line bg-white">
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`刪除素材 ${creative.file.name}`}
          title="刪除素材"
          className="absolute right-2 top-2 z-10 flex size-8 items-center justify-center rounded-full border border-line bg-white/95 text-ink shadow-sm transition hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="size-4"
          >
            <path d="m5 5 10 10M15 5 5 15" />
          </svg>
        </button>
      )}
      <div className="checkerboard flex h-[310px] items-center justify-center p-[18px]">
        <div className="relative flex max-h-full max-w-full items-center justify-center">
          <canvas
            ref={canvasRef}
            width={creative.w}
            height={creative.h}
            aria-label={`${creative.file.name} 素材預覽`}
            className="block max-h-[274px] max-w-full object-contain"
          />
          {maskReady && showOverlay && (
            <img
              src={placement.mask}
              alt="版位遮罩"
              style={{ opacity }}
              className="pointer-events-none absolute inset-0 h-full w-full object-fill"
            />
          )}
        </div>
      </div>
      <div className="p-[18px]">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <h3 className="min-w-0 break-words text-xl font-semibold text-ink">
            {placement?.name || "尚未對應版位"}
          </h3>
          <span
            title={result.label}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm font-medium ${status.classes}`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="size-4 shrink-0"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {result.kind === "exact" ? (
                <>
                  <circle cx="10" cy="10" r="8" />
                  <path d="m6 10 2.5 2.5L14 7" />
                </>
              ) : (
                <>
                  <path d="m10 2 8.5 15H1.5L10 2Z" />
                  <path d="M10 7v4m0 3v.2" />
                </>
              )}
            </svg>
            {status.label}
          </span>
        </div>
        <p className="mb-4 break-all text-sm text-muted">
          {creative.file.name}
        </p>
        <label className="field-label mb-3 text-muted">
          切換版位／遮罩
          <select
            value={placementId || ""}
            onChange={(event) => setSelectedId(event.target.value)}
            disabled={!options.length}
            className="field"
          >
            {options.length ? (
              options.map((p) => (
                <option key={p.id} value={p.id}>
                  {placementLabel(creative, p)}
                </option>
              ))
            ) : (
              <option value="">無相同、等比例或接近尺寸的版位</option>
            )}
          </select>
        </label>
        <dl className="mb-3 grid grid-cols-2 gap-3 rounded-lg bg-paper p-3 text-sm">
          <div>
            <dt className="mb-1 text-muted">素材尺寸</dt>
            <dd className="font-medium">
              {creative.w} × {creative.h} px
            </dd>
            <dd className="mt-1 text-xs text-muted">
              {creative.file.type.split("/")[1].toUpperCase()}
            </dd>
          </div>
          <div>
            <dt className="mb-1 text-muted">標準尺寸</dt>
            <dd className="font-medium">
              {placement ? `${placement.w} × ${placement.h} px` : "—"}
            </dd>
          </div>
        </dl>
        {result.kind === "mismatch" && (
          <p className="mb-2 text-sm text-red-800">{result.label}</p>
        )}
        {result.note && <p className="note">{result.note}</p>}
        {placement && !placement.mask && (
          <p className="note">尚未設定遮罩，暫無法儲存合成圖。</p>
        )}
        {maskError && <p className="note">遮罩無法使用：{maskError}</p>}
        {isAnimated && (
          <div className="mt-3 flex items-center gap-2">
            <button
              className="btn px-3 py-1.5"
              onClick={() => setPlaying((value) => !value)}
              aria-label="播放或暫停動畫"
            >
              {playing ? "Ⅱ" : "▶"}
            </button>
            <input
              aria-label="選擇 GIF 畫格"
              type="range"
              min="0"
              max={creative.frames.length - 1}
              value={frameIndex}
              onChange={(event) => {
                setPlaying(false);
                setFrameIndex(Number(event.target.value));
              }}
              className="min-w-0 flex-1"
            />
            <span className="whitespace-nowrap text-[11px] text-muted">
              {frameIndex + 1} / {creative.frames.length}
            </span>
          </div>
        )}
        <button
          className="btn-primary mt-4 w-full"
          disabled={!maskReady || saving}
          onClick={saveImage}
        >
          {saving ? "儲存中…" : "↓ 儲存合成 PNG"}
        </button>
      </div>
    </article>
  );
}
