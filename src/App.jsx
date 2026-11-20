import { useCallback, useEffect, useRef, useState } from "react";
import CreativeCard from "./components/CreativeCard.jsx";
import PlacementSettings from "./components/PlacementSettings.jsx";
import Toast from "./components/Toast.jsx";
import { defaultPlacements } from "./lib/defaults.js";
import { readCreative } from "./lib/media.js";
import { loadPlacements, savePlacements } from "./lib/storage.js";

export default function App() {
  const [placements, setPlacements] = useState(defaultPlacements);
  const [creatives, setCreatives] = useState([]);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [showOverlay, setShowOverlay] = useState(true);
  const [opacity, setOpacity] = useState(1);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState("");
  const inputRef = useRef(null);
  const uploadLock = useRef(false);
  const toastTimer = useRef(null);

  const notify = useCallback((message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 5000);
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadPlacements()
      .then((saved) => {
        if (!cancelled && saved) setPlacements(saved);
      })
      .catch(() => {
        if (!cancelled) notify("無法讀取瀏覽器儲存空間，設定將無法保留");
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
      clearTimeout(toastTimer.current);
    };
  }, [notify]);

  async function upload(files) {
    if (!ready || files.length === 0) return;
    if (uploadLock.current) return notify("素材處理中，請稍候");
    uploadLock.current = true;
    setCreatives([]);
    setLoading(true);
    try {
      for (const file of files) {
        try {
          const creative = await readCreative(file);
          setCreatives((current) => [...current, creative]);
        } catch (error) {
          notify(`${file.name}：${error.message}`);
        }
      }
    } finally {
      uploadLock.current = false;
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function updatePlacements(next) {
    await savePlacements(next);
    setPlacements(next);
  }

  return (
    <>
      <main className="mx-auto max-w-[1250px] px-[18px] py-6 md:px-[38px] md:py-12">
        <header className="mb-9 flex items-center justify-between gap-4">
          <div>
            <small className="text-[11px] tracking-widest text-muted">
              CREATIVE CHECK / 個人工作台
            </small>
            <h1 className="my-3 text-[32px] font-semibold tracking-[-1.8px] md:text-[40px]">
              素材版位檢查工具
            </h1>
          </div>
          <button
            className="btn whitespace-nowrap"
            disabled={!ready}
            onClick={() => setSettingsOpen(true)}
          >
            版位設定
          </button>
        </header>

        <section className="flex flex-wrap items-center gap-5 rounded-2xl border border-line bg-white p-6 md:gap-8">
          <div className="flex flex-col gap-2">
            <strong className="text-[15px]">先匯入素材，自動對應尺寸</strong>
            <small className="text-[11px] text-muted">
              每張素材都能獨立切換版位與遮罩
            </small>
          </div>
          <label className="flex items-center gap-2 text-xs text-muted md:ml-auto">
            <input
              type="checkbox"
              checked={showOverlay}
              onChange={(event) => setShowOverlay(event.target.checked)}
            />
            顯示遮罩
          </label>
          <label className="flex flex-col gap-2 text-xs text-muted">
            遮罩透明度
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={opacity}
              onChange={(event) => setOpacity(Number(event.target.value))}
              className="max-w-[150px]"
            />
          </label>
        </section>

        <label
          tabIndex={0}
          aria-label="匯入素材"
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              inputRef.current.click();
            }
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            upload([...event.dataTransfer.files]);
          }}
          className={`mt-5 flex cursor-pointer flex-col items-center gap-2.5 rounded-2xl border-2 border-dashed border-[#b4c3a5] px-5 py-9 text-center transition hover:bg-[#e1e9d6] ${dragging ? "bg-[#e1e9d6]" : "bg-[#edf1e6]"}`}
        >
          <span className="flex size-11 items-center justify-center rounded-xl bg-white text-2xl">
            ＋
          </span>
          <strong>
            {!ready
              ? "正在讀取版位設定…"
              : loading
                ? "正在讀取素材…"
                : "將素材拖到這裡"}
          </strong>
          <span className="text-xs text-[#7a8770]">
            或點擊選擇檔案 · JPG / PNG / GIF · 可一次多張
          </span>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif"
            multiple
            hidden
            disabled={!ready || loading}
            onChange={(event) => upload([...event.target.files])}
          />
        </label>

        <div className="mt-8 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            素材預覽{" "}
            <span className="ml-1 rounded-full bg-[#e3e9db] px-2.5 py-1 text-xs">
              {creatives.length}
            </span>
          </h2>
          <button
            className="btn"
            disabled={loading}
            onClick={() => setCreatives([])}
          >
            清空素材
          </button>
        </div>
        <p className="note my-4">
          素材僅在你的瀏覽器處理。等比例素材會標示 ⚠；寬高各差 2 px
          以內也會列出候選版位，但仍提示尺寸不符。
        </p>
        <div className="grid grid-cols-1 gap-5 min-[500px]:grid-cols-2 min-[800px]:grid-cols-3">
          {creatives.map((creative) => (
            <CreativeCard
              key={creative.id}
              creative={creative}
              onRemove={() =>
                setCreatives((current) =>
                  current.filter((item) => item.id !== creative.id),
                )
              }
              placements={placements}
              showOverlay={showOverlay}
              opacity={opacity}
              notify={notify}
            />
          ))}
        </div>
        {!creatives.length && (
          <p className="py-16 text-center text-sm text-[#8a9484]">
            還沒有素材，直接拖入多張圖片即可開始。
          </p>
        )}
      </main>
      {settingsOpen ? (
        <PlacementSettings
          placements={placements}
          onSave={updatePlacements}
          onClose={() => setSettingsOpen(false)}
          notify={notify}
          toast={toast}
        />
      ) : (
        <Toast message={toast} />
      )}
    </>
  );
}
