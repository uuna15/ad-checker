import { formatMB, totalBytes } from './lib/creative-info.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import CreativeCard from './components/CreativeCard.jsx';
import PlacementSettings from './components/PlacementSettings.jsx';
import Toast from './components/Toast.jsx';
import { defaultPlacements } from './lib/defaults.js';
import { readZip } from './lib/zip.js';
import { readCreative } from './lib/media.js';
import { resolveCreative } from './lib/matching.js';
import { loadPlacements, savePlacements } from './lib/storage.js';

export default function App() {
  const [placements, setPlacements] = useState(defaultPlacements);
  const [creatives, setCreatives] = useState([]);
  const [ticket, setTicket] = useState('');
  const [importNotes, setImportNotes] = useState([]);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [showOverlay, setShowOverlay] = useState(true);
  const [opacity, setOpacity] = useState(1);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState('');
  const inputRef = useRef(null);
  const uploadLock = useRef(false);
  const toastTimer = useRef(null);

  const notify = useCallback((message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 5000);
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadPlacements()
      .then((saved) => {
        if (!cancelled && saved) setPlacements(saved);
      })
      .catch(() => {
        if (!cancelled) notify('無法讀取瀏覽器儲存空間，設定將無法保留');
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
    if (uploadLock.current) return notify('素材處理中，請稍候');
    uploadLock.current = true;
    setCreatives([]);
    setLoading(true);
    setImportNotes([]);
    const note = (name, message) =>
      setImportNotes((current) => [...current, { name, message }]);
    async function importCreative(file, name) {
      if (/\.xlsx?$/i.test(file.name)) {
        note(name, '隨附文件');
        return;
      }
      try {
        const creative = await readCreative(file);
        setCreatives((current) => [...current, creative]);
      } catch (error) {
        note(name, error.message);
      }
    }
    try {
      for (const file of files) {
        if (!/\.zip$/i.test(file.name)) {
          await importCreative(file, file.name);
          continue;
        }
        try {
          let hasEntries = false;
          for await (const entry of readZip(file)) {
            hasEntries = true;
            const name = `${file.name} / ${entry.path}`;
            if (entry.file) await importCreative(entry.file, name);
            else note(name, entry.message);
          }
          if (!hasEntries) note(file.name, 'ZIP 內沒有可匯入的檔案');
        } catch (error) {
          note(file.name, error.message);
        }
      }
    } finally {
      uploadLock.current = false;
      setLoading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function updatePlacements(next) {
    await savePlacements(next);
    setPlacements(next);
  }

  const sections = ['待確認', 'PMP', 'PCN', '影片'].map((name) => ({
    name,
    items: creatives.filter(
      (creative) =>
        (resolveCreative(creative, placements, creative.selection).category ||
          '待確認') === name
    ),
  }));

  return (
    <>
      <main className="mx-auto max-w-312.5 px-4.5 py-6 md:px-9.5 md:py-12">
        <header className="mb-9 flex items-center justify-between gap-4">
          <div>
            <small className="text-[11px] tracking-widest text-muted">
              CREATIVE CHECK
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
            <strong className="text-[15px]">直接匯入素材，自動對應版位</strong>
            <small className="text-[11px] text-muted">
              素材僅在你的瀏覽器處理
            </small>
          </div>
          <label className="flex flex-col gap-1 text-xs text-muted md:ml-auto">
            Ragic 工單號或連結（選填）
            <input
              className="rounded-lg border border-line px-3 py-2 text-sm"
              value={ticket}
              onChange={(event) => setTicket(event.target.value)}
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-muted">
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
              className="max-w-37.5"
            />
          </label>
        </section>

        <label
          tabIndex={0}
          aria-label="匯入素材"
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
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
          className={`mt-5 flex cursor-pointer flex-col items-center gap-2.5 rounded-2xl border-2 border-dashed border-[#a5c3bd] px-5 py-9 text-center transition hover:bg-[#d7e7e3] ${dragging ? 'bg-[#e1e9d6]' : 'bg-[#e6f1e8]'}`}
        >
          <span className="flex size-11 items-center justify-center rounded-xl bg-white text-2xl">
            ＋
          </span>
          <strong>
            {!ready
              ? '正在讀取版位設定…'
              : loading
                ? '正在讀取素材…'
                : '將素材拖到這裡'}
          </strong>
          <span className="text-xs text-[#7a8770]">
            或點擊選擇檔案 · ZIP / JPG / PNG / GIF / MP4 · 可一次多檔
          </span>
          <input
            ref={inputRef}
            type="file"
            accept=".zip,.jpg,.jpeg,.png,.gif,.mp4,.xls,.xlsx"
            multiple
            hidden
            disabled={!ready || loading}
            onChange={(event) => upload([...event.target.files])}
          />
        </label>

        <div className="mt-8 flex items-center justify-between">
          <h2 className="text-2xl font-semibold">
            素材預覽{' '}
            <span className="ml-1 rounded-full bg-[#e3e9db] px-2.5 py-1 text-xs">
              {creatives.length}
            </span>
          </h2>
          <button
            className="btn"
            disabled={loading}
            onClick={() => {
              setCreatives([]);
              setImportNotes([]);
            }}
          >
            清空素材
          </button>
        </div>
        {importNotes.length > 0 && (
          <section
            aria-label="匯入明細"
            className="mt-5 rounded-xl border border-line bg-white p-4"
          >
            <h3 className="font-semibold">匯入明細</h3>
            <ul className="mt-2 max-h-56 space-y-1 overflow-auto text-sm text-muted">
              {importNotes.map(({ name, message }, index) => (
                <li className="break-all" key={index}>
                  {name}：{message}
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="mt-6 space-y-10">
          {sections
            .filter((section) => section.items.length > 0)
            .map((section) => (
              <section key={section.name} aria-label={section.name}>
                <div className="mb-4 flex items-center gap-3 border-b border-line pb-3">
                  <h2 className="text-xl font-semibold">{section.name}</h2>
                  <span className="rounded-full bg-white px-2.5 py-1 text-sm text-muted">
                    {section.items.length}{' '}
                    {section.name === '影片' ? '支' : '張'}
                  </span>
                  <span
                    className="text-sm font-medium text-muted"
                    aria-label={`${section.name}總檔案大小`}
                  >
                    {formatMB(totalBytes(section.items))}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-5 min-[500px]:grid-cols-2 min-[800px]:grid-cols-3">
                  {section.items.map((creative) => (
                    <CreativeCard
                      key={creative.id}
                      creative={creative}
                      onLogoPositionChange={(logoPosition) =>
                        setCreatives((current) =>
                          current.map((item) =>
                            item.id === creative.id
                              ? { ...item, logoPosition }
                              : item
                          )
                        )
                      }
                      selection={creative.selection}
                      onSelectionChange={(selection) =>
                        setCreatives((current) =>
                          current.map((item) =>
                            item.id === creative.id
                              ? { ...item, selection }
                              : item
                          )
                        )
                      }
                      onRemove={() =>
                        setCreatives((current) =>
                          current.filter((item) => item.id !== creative.id)
                        )
                      }
                      placements={placements}
                      showOverlay={showOverlay}
                      opacity={opacity}
                      notify={notify}
                    />
                  ))}
                </div>
              </section>
            ))}
        </div>
        {!creatives.length && (
          <p className="py-16 text-center text-sm text-[#8a9484]">
            尚未匯入素材，拖入 ZIP 或多個素材即可開始。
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
