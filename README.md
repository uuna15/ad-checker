# 素材快檢 — React + Tailwind CSS

個人使用的素材尺寸檢查與 PNG 遮罩預覽工具。素材僅在瀏覽器內處理，不會上傳。

## 在 VS Code 開始使用

開啟此專案資料夾，在終端機執行：

```bash
npm install
npm run dev
```

在瀏覽器開啟 http://localhost:5500 。儲存原始碼後，Vite 會自動更新畫面，不需反覆執行 build。

請關閉先前佔用 5500 的 Python / Live Server；如果顯示 port 5500 已被使用，在舊終端機按 Control + C。

## 原始碼位置

```text
src/
  App.jsx                         主畫面、匯入素材與狀態管理
  main.jsx                        React 啟動入口
  index.css                       Tailwind CSS 主題與共用樣式
  components/
    CreativeCard.jsx              單張素材、GIF 控制與合成下載
    PlacementSettings.jsx         新增／修改版位、PNG 預覽與備份
    Toast.jsx                     操作通知
  lib/
    defaults.js                   初始版位與遮罩路徑
    matching.js                   尺寸、等比例、2 px 誤差比對
    media.js                      圖片／GIF 解碼與 PNG 合成
    storage.js                    既有 IndexedDB 設定讀寫
    backup.js                     設定備份與驗證
public/assets/                    內建透明 PNG 遮罩
index.html                        網頁入口
vite.config.js                    React / Tailwind / 開發伺服器設定
```

請修改 `src` 與 `public`。`dist` 不保留在開發檔案中，執行 `npm run build` 時會自動產生；測試暫存也會在測試結束時自動清除。

## 指令

```bash
npm run dev       # 啟動開發網站，自動更新畫面
npm run build     # 產生 dist 發佈檔案
npm run preview   # 預覽打包後的網站
npm test          # 規則、React 操作、儲存相容性與 GIF 測試
npm run check     # 檢查圖片處理與規則程式語法
npm run format    # 整理原始碼排版
```

## 設定與資料相容性

沿用原有 IndexedDB：`creative-check` / `settings` / `placements`。在相同網址、相同瀏覽器中，先前自行新增的 PCN 版位與 PNG 都會保留；不會因改成 React 而重設。

線上網站、localhost、127.0.0.1、不同連接埠與不同瀏覽器各自保存資料。若換網址，請從舊網站「版位設定 → 匯出設定備份」，再到新網址匯入。

## 現有功能

- 批次匯入 JPG / PNG / GIF；新一批素材會取代上一批，取消選檔不會清空。
- 每張卡片右上角 X 可單獨刪除素材，亦保留整批清空功能。
- 卡片以版位名稱為標題，旁邊顯示尺寸狀態，檔名列於下一行。
- 每張素材獨立對應版位，960 × 2080 優先 fullhouse。
- 下拉選單列出相同尺寸、等比例及寬高各差 2 px 以內的候選版位；選項僅顯示名稱及狀態提示，尺寸另列於卡片比較區。
- 等比例素材顯示 ⚠；接近尺寸仍提示尺寸不符與差距。
- GIF 支援播放／暫停與選擇畫格，逐張儲存靜態合成 PNG。
- 匯出使用目前透明度，預覽顯示開關不影響輸出包含遮罩。
- 自行新增／修改／刪除版位、PNG 預覽，以及 JSON 備份匯出／匯入。
- 缺少 PNG 的版位可檢查尺寸，補上遮罩後即可儲存合成圖。

單檔限制 30 MB；靜態圖片最多 4000 萬像素；GIF 畫布最多 2500 萬像素，畫布像素乘畫格數最多 1 億。

## 開發依賴備註

目前 npm audit 回報 Vite 使用的 picomatch 有已知 ReDoS 問題，套件來源尚未提供修補版本。開發伺服器綁定 127.0.0.1；此依賴不包含在公開網頁的執行程式中。

## GitHub Pages

GitHub Pages 網址：https://uuna15.github.io/ad-checker/

推送到 `main` 後，GitHub Actions 會安裝依賴、執行測試與打包，再發布到 Pages。GitHub repo 的 Settings → Pages → Source 需設為 GitHub Actions。

開發與 Sites 使用根目錄 `/`，GitHub Actions 打包則使用 `/ad-checker/` 路徑。客戶素材仍只在瀏覽器內處理；各網址的自行新增版位設定不會自動同步，請使用設定備份匯出／匯入。
