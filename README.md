# Frontier World — 上線檢查清單

遊戲已拆成 `index.html` + `css/` + `js/`（共 23 個模組；Firebase 專案 `mmorpg-3448d` 的設定在 `js/config.js`）。程式結構見 `docs/ARCHITECTURE.md`，測試見 `tests/`（`bash tests/run_all.sh`）。放上 GitHub Pages 之前，請先在 Firebase 控制台做完下面 4 件事，不然網頁打得開、但登入會失敗。

## A. Firebase 控制台（一次性）
1. **Realtime Database**：確認已建立資料庫（位置 asia-southeast1，網址與 `js/config.js` 裡的 `databaseURL` 相同）。
2. **規則**：Realtime Database → 規則 → 把 `firebase-rules.json` 的**全部內容**貼上 → 發布。（這個專案只給這個遊戲用，可以整份取代。）**從舊版升級者必做**：新版多了 `nations`（國家）與 `cellmap`（領地）兩個節點，沒更新規則的話建國會失敗。發布後建議在規則編輯器的「Rules Playground」模擬測試一次寫入。
3. **登入方式**：Authentication → 開始使用 → Sign-in method → 啟用「電子郵件/密碼」；要用 Google 登入再啟用「Google」（需要選一個專案支援電子郵件）。
4. **已授權網域**：Authentication → Settings → 已授權網域 → 新增 `你的帳號.github.io`（沒加的話 Google 登入視窗會說網域未授權）。

## B. 放上 GitHub Pages
1. 在 GitHub 建一個 repo，把整個資料夾放在根目錄：`index.html`、`css/`、`js/`（缺一不可）。之後更新遊戲時，記得把 `index.html` 裡所有 `?v=N` 加 1（目前是 `?v=4`），避免玩家看到舊的快取。
2. Settings → Pages → Source 選 `Deploy from a branch` → Branch 選 `main`、資料夾 `/ (root)` → Save。
3. 幾分鐘後用 `https://你的帳號.github.io/repo名稱/` 開啟。

## B2. 版本號
登入畫面小字顯示的版本在 `js/config.js` 的 `GAME={name,ver}`（目前 `0.5.0`）。每次發佈前改一下，同時把 `index.html` 的 `?v=` 加 1。

## C. 運作方式
- 玩家用「角色名稱＋密碼」或「Google 帳號」登入；角色名稱 2～10 字、不可重複，一個帳號一個角色。
- 角色資料存在 `evana/chars/{uid}`，只有本人讀得到、寫得到；位置、聊天、怪物與 BOSS 血量放在 `evana/players`、`evana/chat`、`evana/mon`，所有登入玩家共用；國家在 `evana/nations/{id}`、領地宣告在 `evana/cellmap/{格}`（建國者本人可改，任何登入玩家可捐獻／繳工作稅進國庫）。
- 同一帳號只能有一個連線，後登入的會把前一個踢下線。
- 重要變動約 2.5 秒內上傳雲端，平常每 60 秒自動上傳一次；本機另存一份備份。
- 網頁裡的 `apiKey` 本來就是公開的，真正的保護是資料庫規則；想再加一層，可以到 Google Cloud 控制台把這把 API 金鑰限制為只接受來自 `你的帳號.github.io` 的請求。

## D. 已知限制
- 公會委託、寶箱、訓練次數的「每日進度」存在玩家存檔裡（瀏覽器端判斷），規則無法驗證，和其他數值一樣屬於信任客戶端。
- 單機（local）模式沒有資料庫，**不能建國**；其他功能正常。
- 任務獎勵不受背包容量限制（避免獎勵消失）；只有戰鬥掉落、採集、鍛造等受限。
- 洗澡用伺服器時間判斷，但存檔仍在瀏覽器端，懂開發者工具的玩家可以改 `bt`／EP。
- 舊存檔第一次登入會把所有屬性點歸還（0.4.0 屬性改版：移除魅力／毅力／悟性、新增幸運），請按 C 重新分配。
- 舊存檔（v2）第一次登入會被搬到種族對應的聖城，精力飲折成 30 G；已學技能與裝備保留。
- 角色數值、掉寶都在瀏覽器端計算，會用開發者工具的玩家可以改自己的存檔。要防作弊得把結算搬到伺服器端（Cloud Functions），之後再做。
- 規則已限制欄位格式與長度、聊天不可修改，但任何登入玩家仍能改動共用的怪物／BOSS 血量。
- 免費方案有連線數與流量上限；人多時可以把 `push()` 的更新間隔（130ms）調大。
- Google 登入用彈出視窗；手機或 Safari 若被擋，改用電子郵件登入即可。

## E. 想調整遊戲內容
- BOSS 血量／攻擊：`BOSS` 表；重生時間 `BRESP`（預設 5 分鐘）；稀有怪：`data-map.js` 的 `makeScene`。
- 傳說裝備配方：`rcp()` 裡 `t>3` 那一行。冒險手札內容：`QS` 表。
- 如果把 `js/config.js` 裡 `CFG.apiKey` 清空，會退回「簡易帳號」模式（密碼雜湊後存資料庫、不需 Authentication），安全性很低，只適合測試，而且需要開放寫入的規則。
- 等級制：每升一級給 AP（自由加屬性）與 SP（學技能），數值在 `LVAP`／`LVSP`；升級所需經驗 `need()`。
- 技能導師：一般技能的 SP 費用在 `SKC`；職業技能的 SP 費用依強度自動計算（`CSP`，主動≈MP 消耗×0.6，被動依加成總和）；悟性降低 SP 消耗的比例在 `spc()`。
- 公會委託報酬、爵位門檻：`guild.js`（`bountyOf`、`RANKS`）；訓練場：`TRN`；國力公式：`natPow/natLv`。
- 傷害浮動：`battle.js` 的 `DV`（0.2＝±20%）。屬性公式：`player.js` 最上方。裝備款式／套裝：`data-items.js` 的 `VR`／`SETB`。
- 戰鬥節奏：`battle.js` 的 `BSPD`（預設 1.5，越大越快）。
- 建國費用／擴張／建築升級：`nation.js`；工作、每日事件：`life.js`；背包／EP：`player.js`。
- 命中率公式：`hitr()`（基礎 85%，反應高於怪物等級時再加）。
