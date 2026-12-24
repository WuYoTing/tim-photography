# Tim Photography

攝影師 Tim 的雙語作品集網站。使用 [Astro](https://astro.build) 建置，部署到 GitHub Pages：
<https://wuyoting.github.io/tim-photography/>

> 網站程式碼可以參考，但 `src/assets/` 裡的照片版權屬於 Tim，未經同意請勿使用。

## 本機開發

需要 Node.js 22.22 以上。

```bash
npm install
npm run dev       # http://localhost:4321/tim-photography/
npm run check     # 檢查型別，以及兩種語言的翻譯是否齊全
npm run build     # 產出到 dist/
npm run preview   # 預覽 build 產出
```

第一次建置要轉換所有照片，大約一分鐘。之後只處理有變動的照片，十幾秒就完成。

## 新增一張作品

1. 執行：

   ```bash
   npm run photo -- "D:\輸出\DSC01234.jpg" live/brushes-on-snare
   ```

   第二個參數是 `<分類>/<英文短名>`。英文短名會成為網址，所以請描述照片內容，不要用 `DSC01234`。

2. 打開新產生的 `src/content/photos/live/brushes-on-snare.md`，把 `TODO` 換成標題、替代文字和說明。還有 `TODO` 時，網站會拒絕建置。

   ```yaml
   ---
   title:
     en: "Brushes on Snare"
     zh-TW: "鼓刷"
   slug: "brushes-on-snare"
   category: "live"
   image: "../../../assets/photos/live/brushes-on-snare.jpg"
   alt:                    # 描述畫面，給螢幕閱讀器和搜尋引擎
     en: "A drummer playing the snare with brushes"
     zh-TW: "鼓手用鼓刷演奏小鼓"
   caption:                # 選填：場地、活動、年份
     en: "Blue Note Taipei, 2026"
     zh-TW: "Blue Note Taipei・2026"
   date: 2026-12-24        # 選填
   order: 10               # 數字越小排越前面
   featured: true          # 選填：出現在首頁精選
   ---
   ```

**請一定用這個指令加照片，不要直接複製原始檔。** 這個 repo 是公開的，放進來的檔案任何人都能下載。指令會把照片縮到長邊 2560px、清除相機資訊（包含 GPS）、寫入版權，再存到 `src/assets/photos/<分類>/`。

## 常見修改

| 想改什麼 | 改哪裡 |
| --- | --- |
| 首頁大圖、分享預覽圖、社群連結、拍攝場地清單 | `src/config/site.ts` |
| 分類的名稱、說明與封面，新增分類 | `src/config/categories.ts`（在陣列加一筆即可，不用改版型） |
| 頁面上的文字 | `src/i18n/zh-tw.json` 與 `src/i18n/en.json`，兩邊的 key 要一致 |
| 顏色、字型、間距 | `src/styles/global.css` |
| 個人照 | `src/assets/profile.jpg` |

## 聯絡表單

表單透過 [Formspree](https://formspree.io) 寄到信箱。要換信箱時，在 Formspree 建立新表單，把它的網址（格式是 `https://formspree.io/f/xxxxxxx`）填到 `src/config/site.ts` 的 `contactFormEndpoint`。

## 部署

推送到 `master` 後，GitHub Actions 會自動檢查、建置並部署，最後對線上網站跑一次 Lighthouse。

### 換成自己的網域

1. 在 GitHub repo 的 Settings → Pages 填入網域，並到網域商設定 DNS（依 [GitHub 官方說明](https://docs.github.com/pages/configuring-a-custom-domain-for-your-github-pages-site)）。
2. 把 `astro.config.mjs` 的 `site` 改成新網域，`base` 改成 `"/"`。

## 已知限制

- **照片保護**：網站停用了右鍵與拖曳，公開的最大尺寸是 2048px，但無法阻止螢幕截圖。
- **語言**：預設是英文，不會依瀏覽器語言自動跳轉。訪客自己切換過語言後，下次造訪會維持他的選擇。
