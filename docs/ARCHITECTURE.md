# 伊凡那之光 Online — 結構說明

給之後要改遊戲、加系統的人（包含 AI 助手）看的地圖。**改東西前先看這份，通常只需要打開 1～2 個檔案**，不必讀整個專案。

## 1. 資料夾

```
index.html            網頁骨架（HTML 標籤 + 依序載入 css / js），沒有遊戲邏輯
css/style.css         全部樣式（HUD、選單、戰鬥畫面、聊天、手機版）
js/*.js               遊戲程式，20 個模組（見下表）
firebase-rules.json   貼到 Firebase Realtime Database 規則的內容
characters.html       種族／職業外觀預覽頁（獨立）
docs/ARCHITECTURE.md  本文件
tests/                測試腳本（第 9 節）
README.md             上線檢查清單
```

## 2. 模組總表（依載入順序）

| 檔案 | 負責什麼 | 主要名稱 |
|---|---|---|
| `sprites.js` | 像素角色繪圖引擎與快取 | `SPR`、`spr()`、`drawSpr()`、`LOOK`（外觀樣式） |
| `icons.js` | 像素圖示 | `IC`、`ico("名稱:#顏色")`、`ITICO`、`itI()`、`skIcon()` |
| `config.js` | **Firebase 設定**、常數、帳號模式判斷 | `CFG`、`TS/W/H`、`$()`、`db/auth`、`MODE`、`SV`、`now()`、`uid` |
| `account.js` | 註冊／登入／登出、存檔上傳、單一連線鎖 | `acctRegister/Login`、`claimName`、`startSession`、`flush`、`logout` |
| `data-world.js` | 屬性、種族、職業基礎、**地圖**、**BOSS**、怪物、隨機數 | `EL`、`RACE`、`CLS`、`SUP`、`MAPS`、`BOSS`、`BRESP`、`REC/OTH`、`eff()` |
| `data-skills.js` | **技能**、職業技能、進階職業、SP 價目、消耗品 | `SK`、`CS`、`ADV`、`SKC`、`ITEM`、`PAT` |
| `data-items.js` | 裝備部位／階級、素材、掉落、附魔 | `SLOTS`、`TN`、`GB/GT`、`DROP`、`EN` |
| `player.js` | 玩家狀態與數值公式 | `me`、`mhp/mmp`、`patk/matk/def/hitr/atbr/spd`、`LVAP/LVSP/need`、`gain()`、`upAt()`、`save()`、`say()` |
| `skills.js` | 學技能、被動加成、SP 計價 | `pv()`、`skl()`、`CSP`、`spc()`、`learnSk/learnPs`、`reqOk()` |
| `network.js` | 多人同步 | `listen()`、`initNet()`、`push()`、`txn()`、`addChat/sendChat/announce` |
| `quests.js` | 冒險手札（任務）、稱號 | `QS`、`chkQ()`、`hint()`、`setTi()` |
| `gear.js` | 裝備、鍛造、附魔、背包操作 | `addItem`、`has/use`、`rcp()`、`equip/unequip`、`forge()`、`ench()` |
| `npc.js` | NPC 清單、商店 | `NPCK`、`NPC`、`npcAt()`、`SHOP`、`buy/sell` |
| `battle.js` | 戰鬥（ATB）、BOSS 戰、結算 | `bt`、`engage()`、`tick()`、`bUpd()`、`bAct()`、`foeHit()`、`bossAct()`、`bFinish()` |
| `world.js` | 大地圖行走、採集、傳送、BOSS 詢問 | `update()`、`mv()`、`gather()`、`askBoss/goBoss`、`warp/toMap/toTown`、`die()` |
| `render.js` | 畫布繪製（地圖、角色、怪物、泡泡） | `draw()`、`ply()`、`drawBoss()` |
| `ui.js` | UI 元件庫、所有選單面板、HUD | `pnl/tbs/sec/chip/pgb/card`、`PANELS`、`PT`、`showPanel/closeP`、`hud()` |
| `input.js` | 滑鼠／觸控／鍵盤、聊天開關 | 畫布 pointerdown、快捷鍵 B/C/Q、Enter、Esc |
| `start.js` | 登入／建立角色畫面、進入遊戲 | `begin()`（含舊存檔遷移）、Google 登入、`onAuthStateChanged` |
| `main.js` | 啟動與主迴圈 | `applyMode()`、`requestAnimationFrame` 迴圈 |

## 3. 載入順序與全域規則（最容易踩雷）

- 這些檔案是**傳統 `<script>`**，全部共用同一個全域範圍：任何檔案的頂層 `const/let/function`，其他檔案和 `onclick="..."` 都看得到。**不需要 import/export。**
- **順序就是相依關係**：後面的檔案可以用前面的名稱；頂層程式在載入時就執行的（例如 `const X = Y.map(...)`），`Y` 必須在更前面的檔案。函式內部才使用的名稱則沒有順序限制。
- **不同檔案不可有同名的頂層 `const/let`**（會直接報錯整個遊戲不啟動）。新增名稱前先 `grep -n "const 名稱\b" js/*.js`。
- 每個檔案開頭有 `"use strict";`。
- 新增檔案：放進正確位置，並在 `index.html` 加一行 `<script src="js/xxx.js?v=1"></script>`。
- 發佈後瀏覽器可能快取舊檔：改完把 `index.html` 裡所有 `?v=1` 一起加 1（例如 `?v=2`）。

## 4. 核心全域狀態

| 名稱 | 意義 |
|---|---|
| `me` | 玩家存檔（等級、屬性、背包、技能……；見第 6 節）。`save()` 存本機並排程上傳 |
| `bt` | 目前戰鬥，無戰鬥時為 `null`。`bt.ph`：`wait/run/end`；`bt.boss` 為 1 代表 BOSS |
| `REC` | 雲端怪物／BOSS 紀錄（`mon/地圖/編號`：剩餘血量、鎖定者、時間） |
| `OTH` | 其他玩家（位置、外觀、是否在 BOSS 戰 `f==2`） |
| `tgt / dest / grace` | 點擊目標、移動終點、遇敵緩衝秒數 |
| `PT` | 各選單目前分頁；`PANELS` 為面板名稱 → 繪製函式 |

## 5. 資料流

- **存檔**：`me` → `save()`（localStorage）→ 約 2.5 秒內／每 60 秒 `flush()` → `chars/{uid}/d`（整個 `me` 序列化成一個 JSON 字串）。新增 `me` 欄位**不需要改 Firebase 規則**。
- **多人**：`push()` 約每 130 ms 寫入 `players/{uid}`（位置、外觀、稱號）；`listen()` 訂閱同地圖玩家填入 `OTH`；聊天在 `chat/`。
- **BOSS 共用血量**：`txn(path, fn)` 用交易扣血，所有人看到同一個 `REC`；擊倒者觸發 `announce`。普通怪用 `lk` 鎖避免兩人同時打。
- **帳號模式**（`MODE`）：`auth`（Firebase Authentication，信箱格式為 `"u"+名稱十六進位+"@evana.game"`；Google 登入）／`simple`（`CFG.apiKey` 清空，密碼雜湊存資料庫，僅測試用）／`local`（沒有網路）。

## 6. 存檔格式與遷移

`me.v` 是存檔版本（目前 2）。`start.js` 的 `begin()` 會對 `!me.v` 的舊存檔做遷移（自動習得原本已有的職業技能、補算 AP／SP）。**改存檔結構時**：版本號 +1，在 `begin()` 加對應遷移，不要改變舊欄位意義。

重要欄位：`lv ap sp`（等級與兩種點數）、`sk`（已學主動技能）、`ps`（已學被動的職業名）、`c`（目前職業）、`cl`（已有的職業清單）、`at`（屬性點）、`bag`（背包：名稱→數量）、`m x y`（地圖與位置）、`xp`、`hp`。

## 7. 常見擴充怎麼做

| 想做的事 | 改哪裡 |
|---|---|
| 新增一般技能 | `data-skills.js` 的 `SK`（倍率、MP、屬性、類型）＋ `SKC` 加 SP 價格；出現在技能導師的列表由 `skills.js`／`ui.js` 的技能面板自動讀取 |
| 新增職業 | `data-world.js` 的 `CLS`（能力係數）、`data-skills.js` 的 `CS`（主動／被動）、必要時 `ADV`（進階條件）；SP 價格 `CSP` 自動計算；外觀在 `sprites.js` 的 `LOOK` |
| 新增裝備／素材 | 部位與階級 `data-items.js`；配方 `gear.js` 的 `rcp()`；掉落 `DROP`；圖示 `icons.js` 的 `ITICO` |
| 新增怪物／地圖 | `data-world.js` 的 `MAPS` 產生處與 `BD`；BOSS 數值 `BOSS`，重生時間 `BRESP` |
| 新增 NPC 與選單 | ① `sprites.js` `LOOK` 需要的外觀 ② `npc.js` 的 `NPCK`、`NPC` 加一筆（`k` 是功能鍵）③ `ui.js` 寫 `xxxH()` 繪製函式並加入 `PANELS`；分頁用 `PT`、`tbs()` ④ `world.js`／`input.js` 靠近 NPC 時會用 `npcAt(k)` 開啟 |
| 新增任務 | `quests.js` 的 `QS` 加一筆（條件函式 + 獎勵）|
| 新增戰鬥指令／效果 | `battle.js` 的 `CMDS`（指令按鈕）、`bAct()`（玩家出招）、`foeHit()`（怪物對玩家傷害）、`mAct()`（怪物行動） |
| 調整平衡 | `LVAP/LVSP/need()`（`player.js`）、`SKC/CSP/spc()`、`hitr()`、`BOSS`、`BRESP`；改完跑 `node tests/sim_boss.js` 看各等級勝率 |
| 新增被動能力 | 在 `CS` 的被動加成中加入新鍵，並在讀取該數值的公式使用 `pv("鍵")` |

## 8. UI 元件庫（`ui.js`）

面板用一組小函式組裝，新增選單盡量照用，外觀才會一致：`pnl(標題, 內容)`、`tbs(分頁)`、`sec(小標)`、`chip()`、`pgb()`（進度條）、`card()`、`none()`（空狀態）。開關面板用 `showPanel/closeP/openP`（會保留捲動位置）。手機版（≤560px）樣式在 `css/style.css` 末端的 media query。

## 9. 測試（`tests/`）

需求：Node.js、Python 3、`pip install playwright` 與 Chromium。找不到瀏覽器時指定：`CHROME_PATH=/usr/bin/google-chrome`。

```
bash tests/run_all.sh        # 全部跑完，最後印「全部通過」或「有測試失敗」
```

| 檔案 | 驗證什麼 |
|---|---|
| `smoke_render.js` | Node 內載入全部模組、繪製所有精靈（3072 影格）、地圖與戰鬥畫面不報錯 |
| `smoke_boss.js` | 引擎層面：升級、技能學習、戰鬥、BOSS 流程、所有面板渲染 |
| `test_defense_floor.js` | 防禦不會把傷害壓到原始傷害 35% 以下 |
| `test_levels.py` | 瀏覽器：Lv1 起始、升級 +3 AP/SP、學技能（距離／職業／SP）、命中率、舊存檔遷移、聊天淡出 |
| `test_multiplayer.py` | 兩個瀏覽器分頁：註冊登入、雲端存檔、互相看見移動、BOSS 共用血量與獎勵、單一連線踢線（簡易／正式／單機三模式） |
| `test_google.py` | Google 登入流程（用模擬） |
| `test_write_shape.py` + `check_rules.py` | 記錄遊戲對資料庫的所有寫入，比對 `firebase-rules.json` 的欄位格式 |
| `sim_boss.js` | 非驗證用：BOSS 平衡模擬，調數值時手動執行 |

重點：
- 測試用**模擬 Firebase**（`tests/lib/mock-firebase.js`）取代網路，在瀏覽器內以 localStorage 實作，所以**沒有碰真正的 Firebase 專案**。真正的 Firebase 規則與 Google 登入視窗要部署後自己點一次。
- 螢幕截圖輸出在 `tests/out/`。
- 戰鬥計時偶爾會因機器忙碌而讓 `test_multiplayer.py` 失敗一次；`run_all.sh` 會自動重試一次，若兩次都失敗才是真問題。
- 新增功能時：在 `test_levels.py` 照既有 `ok(條件, 說明)` 寫法加檢查，或複製成新檔案。

## 10. 部署

把整個資料夾（`index.html`、`css/`、`js/`、`firebase-rules.json` 等）放到 GitHub repo 根目錄。**不能只傳 `index.html`**。`docs/` 與 `tests/` 傳不傳都不影響遊戲。Firebase 控制台的設定步驟見 `README.md`。
