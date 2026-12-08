import { formatMB, isVideoCreative } from '../lib/creative-info.js';
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { inspection, resolveCreative } from '../lib/matching.js';
import { exportComposite, imgLoad } from '../lib/media.js';

import { placementTitle } from '../lib/defaults.js';
import { PCN_LOGO, logoGeometry } from '../lib/logo.js';

export default function CreativeCard({
  creative,
  placements,
  showOverlay,
  opacity,
  notify,
  onRemove,
  selection,
  onSelectionChange,
  onLogoPositionChange,
}) {
  const canvasRef = useRef(null);
  const [localSelection, setLocalSelection] = useState({});
  const changeSelection = onSelectionChange || setLocalSelection;
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(creative.frames.length > 1);
  const [maskState, setMaskState] = useState(null);
  const [logoState, setLogoState] = useState(null);
  const logoPosition = creative.logoPosition || {
    horizontal: 'right',
    vertical: 'bottom',
  };
  const [localLogoPosition, setLocalLogoPosition] = useState(logoPosition);
  const activeLogoPosition = creative.logoPosition || localLogoPosition;
  const [saving, setSaving] = useState(false);

  const { placement, options, category, categories, ambiguous } =
    resolveCreative(creative, placements, selection || localSelection);
  const logoRect =
    category === 'PCN'
      ? logoGeometry(creative, placement, activeLogoPosition)
      : null;
  const logoReady = category === 'PCN' && logoRect && logoState?.image;
  const isVideo = isVideoCreative(creative);
  const result = inspection(creative, placement);
  const status = {
    video: { label: '首幀預覽', classes: 'border-line bg-paper text-muted' },
    exact: {
      label: '尺寸符合',
      classes: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    },
    proportional: {
      label: '等比例符合',
      classes: 'border-amber-200 bg-amber-50 text-amber-800',
    },
    mismatch: {
      label: '尺寸不符',
      classes: 'border-red-200 bg-red-50 text-red-800',
    },
    missing: {
      label: '未對應版位',
      classes: 'border-red-200 bg-red-50 text-red-800',
    },
  }[result.kind];
  const isAnimated = creative.frames.length > 1;
  const maskReady = maskState?.placement === placement && maskState?.image;
  const canSave =
    category === 'PCN'
      ? !!logoReady && (!placement?.mask || !!maskReady)
      : !!maskReady;
  const maskError = maskState?.placement === placement ? maskState?.error : '';

  const isProblem =
    result.kind === 'mismatch' ||
    (result.kind === 'missing' && !ambiguous) ||
    !!maskError;
  const problemText =
    result.kind === 'mismatch'
      ? `目前尺寸為 ${creative.w} × ${creative.h} px；對應版位需 ${placement.w} × ${placement.h} px。${result.label.replace('⚠ 尺寸不符 · ', '')}`
      : result.kind === 'missing' && !ambiguous
        ? `目前尺寸為 ${creative.w} × ${creative.h} px，沒有對應的版位。`
        : null;

  useLayoutEffect(() => {
    canvasRef.current
      .getContext('2d')
      .putImageData(creative.frames[frameIndex].image, 0, 0);
  }, [creative, frameIndex]);

  useEffect(() => {
    if (!playing || !isAnimated) return;
    const timer = setTimeout(
      () => setFrameIndex((index) => (index + 1) % creative.frames.length),
      Math.max(20, creative.frames[frameIndex].delay || 100)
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
          throw Error('遮罩尺寸與版位不符');
        if (!cancelled) setMaskState({ placement, image });
      })
      .catch((error) => {
        if (!cancelled) setMaskState({ placement, error: error.message });
      });
    return () => {
      cancelled = true;
    };
  }, [placement]);

  useEffect(() => {
    if (category !== 'PCN') return;
    let cancelled = false;
    imgLoad(PCN_LOGO)
      .then((image) => {
        if (!cancelled) setLogoState({ image });
      })
      .catch(() => {
        if (!cancelled)
          setLogoState({
            error:
              'Logo 原始檔尚未加入或無法讀取，請確認 assets/pcn-logo.webp。',
          });
      });
    return () => {
      cancelled = true;
    };
  }, [category]);

  async function saveImage() {
    if (!canSave || saving) return;
    setPlaying(false);
    setSaving(true);
    const base = creative.file.name.replace(/\.[^.]+$/, '');
    const name = placementTitle(placement).replace(/[\\/:*?"<>|]/g, '_');
    const frame = isAnimated ? `_frame-${frameIndex + 1}` : '';
    try {
      await exportComposite(
        canvasRef.current,
        maskReady ? maskState.image : null,
        opacity,
        `${base}_${name}${frame}_overlay.png`,
        logoReady ? { image: logoState.image, geometry: logoRect } : null
      );
    } catch (error) {
      notify(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <article
      aria-label={`${creative.file.name} 素材卡片`}
      data-problem={isProblem}
      className={`relative flex h-full flex-col overflow-hidden rounded-xl border bg-white ${isProblem ? 'border-red-400 ring-1 ring-red-200' : 'border-line'}`}
    >
      <span
        className="absolute left-2 top-2 z-30 file-label"
        aria-label="檔案類型"
      >
        {creative.file.name.split('.').at(-1).toUpperCase()}
      </span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`刪除素材 ${creative.file.name}`}
          title="刪除素材"
          className="absolute right-2 top-2 z-10 flex size-8 items-center justify-center rounded-full border border-line bg-white/95 text-ink shadow-sm transition hover:bg-green-50 hover:text-green-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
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
      <div className="checkerboard flex h-77.5 shrink-0 items-center justify-center p-4.5">
        <div
          className="relative isolate shrink-0"
          style={{
            width: `min(100%, ${(274 * creative.w) / creative.h}px)`,
            aspectRatio: `${creative.w} / ${creative.h}`,
          }}
        >
          <canvas
            ref={canvasRef}
            width={creative.w}
            height={creative.h}
            aria-label={`${creative.file.name} 素材預覽`}
            className="absolute inset-0 z-0 block h-full w-full"
          />
          {maskReady && showOverlay && (
            <img
              src={placement.mask}
              alt="版位遮罩"
              style={{ opacity }}
              className="pointer-events-none absolute inset-0 z-10 h-full w-full object-fill"
            />
          )}
          {logoReady && (
            <img
              src={PCN_LOGO}
              alt="PCN 公司 Logo"
              className="pointer-events-none absolute z-20 object-contain"
              style={{
                left: `${(logoRect.x / creative.w) * 100}%`,
                top: `${(logoRect.y / creative.h) * 100}%`,
                width: `${(logoRect.width / creative.w) * 100}%`,
                height: `${(logoRect.height / creative.h) * 100}%`,
              }}
            />
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4.5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <h3 className="min-w-0 wrap-break-word text-xl font-semibold text-ink">
            {isVideo
              ? '影片'
              : placement
                ? placementTitle(placement, false)
                : ambiguous
                  ? '請確認素材分類'
                  : '尚未對應版位'}
          </h3>
          {placement?.variant && (
            <span className="rounded bg-paper px-2 py-1 text-xs text-muted">
              {placement.variant}
            </span>
          )}
          <span
            title={result.label}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm font-medium ${ambiguous ? 'border-amber-200 bg-amber-50 text-amber-800' : status.classes}`}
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
              {isVideo ? (
                <>
                  <circle cx="10" cy="10" r="8" />
                  <path d="m8 6 6 4-6 4V6Z" />
                </>
              ) : result.kind === 'exact' ? (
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
            {ambiguous ? '待確認分類' : status.label}
          </span>
        </div>
        <p className="mb-4 break-all text-sm text-muted">
          {creative.file.name}
        </p>
        <p className="mb-4 text-sm font-medium text-ink">
          {formatMB(creative.file.size || 0)}
          {Number.isFinite(creative.duration) &&
            ` · ${creative.duration.toFixed(2)} 秒`}
        </p>
        {isVideo && (
          <p className="mb-4 text-sm text-muted">
            影片尺寸：{creative.w} × {creative.h} px
          </p>
        )}
        {categories.length > 1 && (
          <div role="group" aria-label="選擇素材分類" className="mb-4">
            <p className="mb-2 text-sm text-muted">
              {ambiguous ? '同時符合兩類版位，請先選擇' : '素材分類'}
            </p>
            <div className="flex flex-wrap gap-2">
              {categories.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={category === name}
                  onClick={() => changeSelection({ category: name })}
                  className={category === name ? 'btn-secondary' : 'btn'}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        )}
        {(options.length > 1 || (isVideo && options.length > 0)) && (
          <div role="group" aria-label="切換版位／遮罩" className="mb-4">
            <p className="mb-2 text-sm text-muted">
              {isVideo ? '影片遮罩' : '切換版位／遮罩'}
            </p>
            <div className="flex flex-wrap gap-2">
              {isVideo && (
                <button
                  type="button"
                  aria-pressed={!placement}
                  className={!placement ? 'btn-secondary' : 'btn'}
                  onClick={() =>
                    changeSelection({ category: '影片', placementId: null })
                  }
                >
                  無遮罩
                </button>
              )}
              {options.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={placement?.id === p.id}
                  onClick={() =>
                    changeSelection({ category, placementId: p.id })
                  }
                  className={placement?.id === p.id ? 'btn-secondary' : 'btn'}
                >
                  {placementTitle(p)}
                </button>
              ))}
            </div>
          </div>
        )}
        {category === 'PCN' && (
          <div className="mb-4">
            <p className="mb-2 text-sm text-muted">Logo 位置</p>
            <div className="flex flex-wrap gap-3">
              {[
                {
                  axis: 'horizontal',
                  label: 'Logo 左右位置',
                  values: [
                    ['left', '左'],
                    ['right', '右'],
                  ],
                },
                {
                  axis: 'vertical',
                  label: 'Logo 上下位置',
                  values: [
                    ['top', '上'],
                    ['bottom', '下'],
                  ],
                },
              ].map(({ axis, label, values }) => (
                <Fragment key={axis}>
                  {axis === 'vertical' && (
                    <span aria-hidden="true" className="self-center text-muted">
                      |
                    </span>
                  )}
                  <div role="group" aria-label={label} className="flex gap-2">
                    {values.map(([value, text]) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={activeLogoPosition[axis] === value}
                        className={
                          activeLogoPosition[axis] === value
                            ? 'btn-secondary'
                            : 'btn'
                        }
                        onClick={() => {
                          const next = { ...activeLogoPosition, [axis]: value };
                          setLocalLogoPosition(next);
                          onLogoPositionChange?.(next);
                        }}
                      >
                        {text}
                      </button>
                    ))}
                  </div>
                </Fragment>
              ))}
            </div>
            {!logoRect && (
              <p className="note">
                此版位尚未設定實際顯示尺寸，無法換算 Logo 大小與邊距。
              </p>
            )}
            {logoState?.error && (
              <p role="alert" className="mt-2 text-sm text-red-700">
                {logoState.error}
              </p>
            )}
          </div>
        )}
        {problemText && (
          <p
            role="alert"
            className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-800"
          >
            {problemText}
          </p>
        )}
        {ambiguous && (
          <p className="mb-3 text-sm leading-6 text-muted">
            {categories.length > 1
              ? '選擇 PMP 或 PCN 後，即可預覽對應遮罩。'
              : '對應版位尚未設定分類，請至版位設定選擇 PMP 或 PCN。'}
          </p>
        )}
        {!isVideo && !placement && !ambiguous && (
          <p className="note">請確認素材尺寸，或在版位設定新增對應版位。</p>
        )}
        {placement && !placement.mask && category !== 'PCN' && (
          <p className="note">此版位尚無遮罩，可先檢查尺寸。</p>
        )}
        {maskError && (
          <p
            role="alert"
            className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            遮罩無法使用：{maskError}
          </p>
        )}
        {isAnimated && (
          <div className="mt-3 flex items-center gap-2">
            <button
              className="btn px-3 py-1.5"
              onClick={() => setPlaying((value) => !value)}
              aria-label="播放或暫停動畫"
            >
              {playing ? 'Ⅱ' : '▶'}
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
        {(!isVideo || placement) && (
          <div className="mt-auto pt-4">
            <button
              className="btn-primary w-full"
              disabled={!canSave || saving}
              onClick={saveImage}
            >
              {saving ? '儲存中…' : '↓ 儲存合成 PNG'}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
