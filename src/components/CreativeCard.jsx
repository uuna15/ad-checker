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
    <article className="overflow-hidden rounded-xl border border-line bg-white">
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
        <h3 className="mb-3 break-all text-sm font-semibold">
          {creative.file.name}
        </h3>
        <label className="field-label mb-3 text-muted">
          版位／遮罩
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
        {placement && (
          <p className="mb-2 text-xs text-muted">
            標準尺寸：{placement.w} × {placement.h} px
          </p>
        )}
        <p
          className={`text-xs ${result.kind === "exact" ? "text-[#56773a]" : result.kind === "proportional" ? "text-[#98671d]" : "text-[#a45a32]"}`}
        >
          {result.label}
        </p>
        <p className="my-2 text-xs text-muted">
          {creative.w} × {creative.h} px ·{" "}
          {creative.file.type.split("/")[1].toUpperCase()}
        </p>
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
