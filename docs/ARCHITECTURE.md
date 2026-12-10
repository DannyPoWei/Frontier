# Frontier World — 結構說明

給之後要改遊戲、加系統的人（包含 AI 助手）看的地圖。**改東西前先看這份，通常只需要打開 1～2 個檔案**，不必讀整個專案。

## 1. 資料夾

```
index.html            網頁骨架（HTML 標籤 + 依序載入 css / js），沒有遊戲邏輯
css/style.css         全部樣式（HUD、選單、戰鬥畫面、聊天、手機版）
js/*.js               遊戲程式，24 個模組（見下表）
firebase-rules.json   貼到 Firebase Realtime Database 規則的內容
characters.html       種族／職業外觀預覽頁（獨立）
docs/ARCHITECTURE.md  本文件
tests/                測試腳本（第 9 節）
README.md             上線檢查清單
```

## 2. 模組總表（依載入順序）

| 檔案 | 負責什麼 | 主要名稱 |
|---|---|---|
| `sprites.js` | 像素角色繪圖引擎與快取（8 個朝向） | `SPR`、`spr()`、`drawSpr()`、`LOOK`（外觀樣式）、`dir8(dx,dy)` |
| `icons.js` | 像素圖示 | `IC`、`ico("名稱:#顏色")`、`ITICO`、`itI()`、`skIcon()` |
| `config.js` | **Firebase 設定**、**遊戲名稱與版本 `GAME`**、常數、帳號模式判斷 | `CFG`、`GAME`、`TS/W/H`、`$()`、`db/auth`、`MODE`、`SV`、`now()`、`uid` |
| `account.js` | 註冊／登入／登出、存檔上傳、單一連線鎖 | `acctRegister/Login`、`claimName`、`startSession`、`flush`、`logout` |
| `data-world.js` | 屬性、種族、職業基礎、**BOSS**、怪物、隨機數 | `EL`、`RACE`、`CLS`、`SUP`、`ZONES`（四屬性怪物表）、`BOSS`、`BRESP`、`REC/OTH`、`eff()` |
| `data-map.js` | **世界格網**（11×9）、四大聖城、BOSS 巢穴、海／河、場景產生、城鎮建築清單 | `WGW/WGH`、`CITIES`、`BOSSAT`、`SEAS`、`RIVERS`、`BLD`、`makeScene/scn/SC()`、`cellInfo`、`nearCity`、`cdis`、`cName`、`natSet/isCap` |
| `data-skills.js` | **技能**、職業技能、進階職業、SP 價目、消耗品 | `SK`、`CS`、`ADV`、`SKC`、`ITEM`、`PAT` |
| `data-items.js` | 裝備部位（9 個）／款式 `VR`／階級、套裝 `SETB`、素材、掉落、附魔 | `SLOTS`、`VR`、`PF`、`TN`、`GT`、`SETB`、`KW`、`DROP`、`EN` |
| `player.js` | 玩家狀態與數值公式 | `me`、`mhp/mmp`、`patk/matk/def/mdef/hitr/atbr/critR/evaR/dpb/spd`、`LVAP/LVSP/need`、`gain()`、`upAt()`、`save()`、`say()` |
| `skills.js` | 學技能、被動加成、SP 計價 | `pv()`、`skl()`、`CSP`、`spc()`、`learnSk/learnPs`、`reqOk()` |
| `network.js` | 多人同步 | `listen()`、`initNet()`、`push()`、`txn()`、`addChat/sendChat/announce` |
| `quests.js` | 冒險手札（任務）、稱號 | `QS`、`chkQ()`、`hint()`、`setTi()` |
| `gear.js` | 裝備、款式／套裝計算、鍛造、附魔、背包操作 | `gst()`、`gv()`（含套裝）、`gn/gnm/gico`、`setN/setSt`、`addItem`、`has/use`、`rcp()`、`equip/unequip`、`forge()`（`fg.v` 款式）、`ench()` |
| `npc.js` | 城內 NPC（依場景）、商店 | `NPCK`、`npcsOf(scene)`、`npcAt(k)`、`SHOP`、`shopSp()`（每日特價）、`buy/sell` |
| `life.js` | **生活系統**：每日事件／工作、洗澡、自宅、傳送 | `GDAY()`、`EVT`、`JOBS`、`boardOf(cell)`、`doJob`、`takeBath`、`homeHrs()`、`buyHome/upHome/goHome`、`bLv(k)` |
| `nation.js` | **國家（SLG）**：建國、建設、稅收、擴張 | `foundCheck/foundNation`、`myNat()`、`upBld`、`taxCollect`、`donate`、`expandNation`、`initNations()` |
| `guild.js` | **冒險循環**：公會每日委託、功勳與爵位、訓練場、探索寶箱、國力與國家等級 | `RANKS/rankI/addMerit`、`dcDay/dcAdd`（每日進度 `me.dc`）、`bountyOf/claimBty`、`doTrain`、`openChest`、`natPow/natLv/natRank` |
| `battle.js` | 戰鬥（ATB）、BOSS 戰、結算 | `bt`、`engage()`、`tick()`、`bUpd()`、`bAct()`、`foeHit()`、`bossAct()`、`bFinish()` |
| `world.js` | 自由行走、跨格切換、小船、採集、BOSS 詢問 | `update()`、`tile/blocked/mv()`、`crossEdge()`、`onBoat`、`hdg`（羅盤方向）、`gather()`、`askBoss/goBoss`、`warp(cell,x,y)`、`die()` |
| `render.js` | 畫布繪製（地圖、角色、怪物、泡泡） | `draw()`、`ply()`、`drawBoss()` |
| `ui.js` | UI 元件庫、角色／背包／商店等面板、HUD、羅盤 | `pnl/tbs/sec/chip/pgb/card`、`PANELS`、`PT`、`showPanel/closeP`、`hud()`、`drawCmp()` |
| `ui-world.js` | 世界地圖、澡堂、自宅、工頭、傳送師、地產商、政務官、公會、訓練場面板 | `PANELS.wm/bath/hm/jobs/tele/land/gov/gld/trn`、`wmMode/wmSet/wmName`、`tickPanel()` |
| `input.js` | 滑鼠／觸控／鍵盤、聊天開關 | 畫布 pointerdown、快捷鍵 B/C/Q、Enter、Esc |
| `start.js` | 登入／建立角色畫面（含版本號、出生聖城）、進入遊戲 | `begin()`（含舊存檔遷移）、Google 登入、`onAuthStateChanged`、`setCity` |
| `main.js` | 啟動與主迴圈 | `applyMode()`、`requestAnimationFrame` 迴圈 |

## 3. 載入順序與全域規則（最容易踩雷）

- 這些檔案是**傳統 `<script>`**，全部共用同一個全域範圍：任何檔案的頂層 `const/let/function`，其他檔案和 `onclick="..."` 都看得到。**不需要 import/export。**
- **順序就是相依關係**：後面的檔案可以用前面的名稱；頂層程式在載入時就執行的（例如 `const X = Y.map(...)`），`Y` 必須在更前面的檔案。函式內部才使用的名稱則沒有順序限制。
- **不同檔案不可有同名的頂層 `const/let`**（會直接報錯整個遊戲不啟動）。新增名稱前先 `grep -n "const 名稱\b" js/*.js`。
- 每個檔案開頭有 `"use strict";`。
- 新增檔案：放進正確位置，並在 `index.html` 加一行 `<script src="js/xxx.js?v=1"></script>`。
- 發佈後瀏覽器可能快取舊檔：改完把 `index.html` 裡所有 `?v=N` 一起加 1（例如 `?v=4`）。

## 4. 核心全域狀態

| 名稱 | 意義 |
|---|---|
| `me` | 玩家存檔（等級、屬性、背包、技能……；見第 6 節）。`save()` 存本機並排程上傳 |
| `bt` | 目前戰鬥，無戰鬥時為 `null`。`bt.ph`：`wait/run/end`；`bt.boss` 為 1 代表 BOSS |
| `REC` | 雲端怪物／BOSS 紀錄（`mon/地圖/編號`：剩餘血量、鎖定者、時間） |
| `OTH` | 其他玩家（位置、外觀、是否在 BOSS 戰 `f==2`） |
| `tgt / dest / grace` | 點擊目標、移動終點、遇敵緩衝秒數 |
| `SC()` | 目前所在格的場景（`{kind,g,mons,res,bi…}`）；`scn(i)` 取任一格（確定性產生、有快取） |
| `NAT / CNID / natSet` | 雲端國家資料、格→國家對照、國家領地格集合 |
| `PT` | 各選單目前分頁；`PANELS` 為面板名稱 → 繪製函式 |

## 5. 資料流

- **存檔**：`me` → `save()`（localStorage）→ 約 2.5 秒內／每 60 秒 `flush()` → `chars/{uid}/d`（整個 `me` 序列化成一個 JSON 字串）。新增 `me` 欄位**不需要改 Firebase 規則**。
- **多人**：`push()` 約每 130 ms 寫入 `players/{uid}`（位置、外觀、稱號）；`listen()` 訂閱同地圖玩家填入 `OTH`；聊天在 `chat/`。
- **BOSS 共用血量**：`txn(path, fn)` 用交易扣血，所有人看到同一個 `REC`；擊倒者觸發 `announce`。普通怪用 `lk` 鎖避免兩人同時打。
- **帳號模式**（`MODE`）：`auth`（Firebase Authentication，信箱格式為 `"u"+名稱十六進位+"@evana.game"`；Google 登入）／`simple`（`CFG.apiKey` 清空，密碼雜湊存資料庫，僅測試用）／`local`（沒有網路）。

## 6. 存檔格式與遷移

`me.v` 是存檔版本（目前 **4**）。`start.js` 的 `begin()` 依版本做遷移：`!me.v`（自動習得原本已有的職業技能、補算 AP／SP）；`v<3`（舊的 4 張小地圖索引作廢 → 搬到種族對應的聖城、精力飲換成 30 G、補 `q/bt/home` 預設值）；`v<4`（屬性改版：魅力／毅力／悟性移除、新增幸運 → **所有配點歸還成 AP** 讓玩家重新分配，舊裝備沒有 `v`〈款式〉欄位時視為款式 0）。**改存檔結構時**：版本號 +1，在 `begin()` 加對應遷移，不要改變舊欄位意義。

重要欄位：`lv ap sp`（等級與兩種點數）、`sk`（已學主動技能）、`ps`（已學被動的職業名）、`c`（目前職業）、`cl`（已有的職業清單）、`at`（六項屬性：`str end agi rea wis luk`）、`bag`（背包：名稱→數量；同材料同格疊加）、`gear`（裝備實體，各佔 1 格）、`m`（**世界格索引** `y*11+x`）、`x y`（該格內像素座標）、`xp`、`hp`、`ep`（精力）、`bt`（上次洗澡的伺服器毫秒）、`home`（`{c:格,l:1~6}`）、`jd`（今日工作次數）、`q`（生活任務計數）。

## 7. 常見擴充怎麼做

| 想做的事 | 改哪裡 |
|---|---|
| 新增一般技能 | `data-skills.js` 的 `SK`（倍率、MP、屬性、類型）＋ `SKC` 加 SP 價格；出現在技能導師的列表由 `skills.js`／`ui.js` 的技能面板自動讀取 |
| 新增職業 | `data-world.js` 的 `CLS`（能力係數）、`data-skills.js` 的 `CS`（主動／被動）、必要時 `ADV`（進階條件）；SP 價格 `CSP` 自動計算；外觀在 `sprites.js` 的 `LOOK` |
| 新增裝備／素材 | 部位與階級 `data-items.js`；配方 `gear.js` 的 `rcp()`；掉落 `DROP`；圖示 `icons.js` 的 `ITICO` |
| 新增怪物／調整地形 | 怪物表 `data-world.js` 的 `ZONES`、`BD`；格網配置、河流、海、場景產生 `data-map.js`；BOSS 數值 `BOSS`，重生時間 `BRESP` |
| 新增城內建築／NPC | `data-map.js` 的 `BLD`（鍵、位置、3 或 5 格寬）→ `npc.js` 的 `NPCK` → `ui-world.js` 加面板 → `sprites.js` 的 `LOOK` |
| 新增每日事件／工作 | `life.js` 的 `EVT`、`JOBS`（EP 消耗、工資、素材機率）；每日內容由 `GDAY()`＋城市格 hash 決定，所有玩家看到相同結果 |
| 調整 EP／洗澡／背包 | `player.js` 的 `MEP/BAG0/BAGMAX/epOk`、`life.js` 的 `BATH_PUB/homeHrs()`、採集 3 EP、鍛造 `forgeEP()`、賦魔 6 EP |
| 調整戰鬥節奏 | `battle.js` 的 `BSPD`（ATB 速度倍率，預設 1.5） |
| 調整國家規則 | `nation.js` 的 `NFOUND`（建國費）、`NEXP`（擴張）、`NUP`（可升級建築）、稅率；規則在 `firebase-rules.json` 的 `nations/$id` 與 `cellmap/$c` |
| 新增 NPC 與選單（舊寫法摘要） | ① `sprites.js` `LOOK` 需要的外觀 ② `npc.js` 的 `NPCK`／`npcsOf`③ `ui.js` 寫 `xxxH()` 繪製函式並加入 `PANELS`；分頁用 `PT`、`tbs()` ④ `world.js`／`input.js` 靠近 NPC 時會用 `npcAt(k)` 開啟 |
| 新增任務 | `quests.js` 的 `QS` 加一筆（條件函式 + 獎勵）|
| 新增戰鬥指令／效果 | `battle.js` 的 `CMDS`（指令按鈕）、`bAct()`（玩家出招）、`foeHit()`（怪物對玩家傷害）、`mAct()`（怪物行動） |
| 調整平衡 | `LVAP/LVSP/need()`（`player.js`）、`SKC/CSP/spc()`、`hitr()`、`BOSS`、`BRESP`；改完跑 `node tests/sim_boss.js` 看各等級勝率 |
| 新增被動能力 | 在 `CS` 的被動加成中加入新鍵，並在讀取該數值的公式使用 `pv("鍵")` |

## 7a. 屬性、傷害、裝備（v0.4.0）

- **六項屬性**（`ATN`）：力量→物攻；耐力→物防（×0.8）與 HP（×2）；敏捷→時間條速度與閃避；反應→命中；智慧→魔攻、魔防、MP；幸運→暴擊（基礎 3%）與掉寶。公式都在 `player.js` 最上方，改平衡只動那幾行。高階職業的屬性門檻在 `data-skills.js` 的 `ADV`。
- **傷害隨機**：`battle.js` 的 `DV`（預設 0.2）與 `rv()`，每一擊（玩家與怪物）乘上 0.8～1.2。
- **八方向**：`dir8(dx,dy)` 回傳 0下 1上 2左 3右 4東南 5西南 6西北 7東北；斜向精靈是由正面／背面圖把頭與上半身朝行進方向偏 1～2 像素合成（`sprites.js` 的 `render()`）。其他玩家的方向由位置變化推算，不經過網路。
- **裝備**：9 個部位 × 4 個系列 × 每部位 3～6 款（`VR`：款式名、基礎數值、圖示）。裝備存成 `{s,e,t,v,en}`（部位、系列、品階、款式、賦魔）。名稱＝品階＋（款式 0 用 `NM` 專屬名，其餘用 `PF` 前綴＋款式名）。**套裝**：同系列穿 3／5／7 件追加 `SETB` 的加成，由 `gv()` 統一計入，所有公式自動吃到。新增款式只要在 `VR` 加一行（圖示必須是 `icons.js` 內有的名稱）。
- **主題色**：UI 色票集中在 `css/style.css`（藍色面板、橘色主要按鈕），場景地面色在 `data-world.js` 的 `ZONES`（`c/c2/dc`）與 `data-map.js`（城鎮、海）。

## 7c. 冒險 × 建國的循環（v0.5.0）

```
冒險（打怪／採集／寶箱）→ 公會委託（金幣＋功勳；在國家裡國庫 +50% 報酬）
   → 國庫升級建築（訓練場／公會／工作所…）→ 國家等級↑（工作薪水、領地稅）→ 公會與訓練場更強 → 冒險更有效率
```
- **公會**（NPC `gld`）：每城每天 3 件委託（討伐／採集／繳交），`bountyOf(城市)` 以「日期＋城市」雜湊決定，全服相同。進度存在 `me.dc`（每天自動歸零：`k` 討伐數、`g` 採集數、`ku/gu` 已兌換量、`c` 已領、`t` 訓練次數、`o` 已開寶箱）。討伐在 `battle.js` 勝利時 `dcAdd("k",屬性)`，採集在 `world.js` 的 `gather()`。
- **功勳與爵位**：`me.mr`（功勳）→ 8 階爵位 `RANKS`；每階商店買價 −2%、經驗 +1%（`rankDisc/rankExp`）。晉升時自動加入稱號。
- **訓練場**（NPC `trn`）：8 EP → 經驗（升級所需的 5%，每級 +15%），每天 6 次，是 EP 的另一個去處。
- **探索寶箱**：每個野外格 2 個（`makeScene` 的 `s.chests`），每人每天各開 1 次，走近自動打開；內容由 `hsh(日期,格,編號)` 決定（金幣／素材／藥水／功勳／少數精良裝備）。
- **國家等級**：`natPow = 領地×20 + 建築等級總和×15 + 國庫/100`，`natLv = 1+⌊國力/120⌋`（上限 10）。每級：該國工作薪水 +2%、領地稅 +5 G/格/天。政廳顯示「天下國力榜」。國家建築可升級項目增為 6 個：道具商店、鍛造所、賦魔所、工作所、**訓練場**、**冒險者公會**（皆存在 `nations/{id}/b`，規則已涵蓋）。
- 新增 NPC 的做法不變：`BLD` 加一筆 → `NPCK` → `PANELS` → `sprites.js` 的 `LOOK`。

## 7b. 世界與生活系統（Frontier World 新增）

- **格網**：`WGW×WGH = 11×9`，每格是一個 48×36 圖塊的場景。走出邊緣 `crossEdge()` 自動切到鄰格並重新 `listen()`；世界邊緣有牆。座標顯示：`X = 格x*48+圖塊x`。
- **格種類**：`sea`（海，無怪）、`town`（聖城或國家首都，有全部 NPC）、`terr`（國家領地，無怪）、`wild`（野外，12 隻怪＋10 個資源）。四大聖城各 1 格；BOSS 巢穴在四個外圍格；河流在第 2、8 欄。
- **小船**：站在水格（圖塊 3）時 `onBoat`，速度 ×0.8、不遇敵，`render.js` 的 `boat()` 繪製；其他玩家同步看見。
- **沒有回城技能**：死亡回到自宅所在城市（沒有自宅則最近的聖城）；平時要找傳送師（`teleCost()` = 40 + 25×格距）。
- **EP**：不會自然恢復；只能用澡堂（公共 24 小時一次，`me.bt` 用伺服器時間；自宅 `max(6, 24−3×等級)` 小時）。
- **背包**：`bagCap()` = 30 + 一轉精通 ×1 + 二轉精通 ×2 + 終極職業 ×2，上限 65。`addItem()` 回傳是否成功，滿了戰鬥掉落不拿（`loot()` 會提示），任務獎勵不受限。
- **國家**：`nations/{id}`（名稱、領地格 `cs`、建築等級 `b`、國庫 `tr`）＋ `cellmap/{格}`（領地宣告，建國時先佔格再建節點，失敗回滾）。工作工資的 40% 進入所在國家國庫。
- **每日內容**：`GDAY()` 以 UTC+8 換日；`boardOf(cell)` 每城每日 6 份工作、`EVT` 每日事件、商店每日特價。

## 8. UI 元件庫（`ui.js`）

面板用一組小函式組裝，新增選單盡量照用，外觀才會一致：`pnl(標題, 內容)`、`tbs(分頁)`、`sec(小標)`、`chip()`、`pgb()`（進度條）、`card()`、`none()`（空狀態）。開關面板用 `showPanel/closeP/openP`（會保留捲動位置）。手機版（≤560px）樣式在 `css/style.css` 末端的 media query。

## 9. 測試（`tests/`）

需求：Node.js、Python 3、`pip install playwright` 與 Chromium。找不到瀏覽器時指定：`CHROME_PATH=/usr/bin/google-chrome`。

```
bash tests/run_all.sh        # 全部跑完，最後印「全部通過」或「有測試失敗」
```

| 檔案 | 驗證什麼 |
|---|---|
| `smoke_render.js` | Node 內載入全部模組、繪製所有精靈（約 3500 影格）、地圖與戰鬥畫面不報錯 |
| `smoke_boss.js` | 引擎層面：升級、技能學習、戰鬥、BOSS 流程、所有面板渲染 |
| `test_world_grid.js` | 世界格網：99 格產生、四聖城與 NPC、BOSS 巢穴、河流接縫、跨格移動、小船、背包容量規則、洗澡間隔、每日工作表、建國檢查 |
| `test_life.py` | 瀏覽器：登入版本號、斜走四個方向（精靈＋羅盤）、開著地圖走路座標與紅點即時更新、鍛造款式介面、9 部位穿滿與套裝顯示、公會委託／功勳／爵位晉升、訓練場每日上限、寶箱自動開啟與每日限一次、所有 NPC 面板、EP 不回復、工作 2 次／日、洗澡 24 小時、自宅 Lv 與間隔、傳送回家、死亡回自宅、背包滿掉落、鍵盤跨格＋羅盤、小船、世界地圖標記 |
| `test_stats.js` | 傷害隨機範圍、八方向對應、六項屬性公式、34 種款式皆有名稱與數值、套裝累積、鍛造款式、委託固定性、爵位門檻、國力與國家等級 |
| `test_defense_floor.js` | 防禦不會把傷害壓到原始傷害 35% 以下 |
| `test_levels.py` | 瀏覽器：Lv1 起始、升級 +3 AP/SP、學技能（距離／職業／SP）、命中率、舊存檔遷移、聊天淡出 |
| `test_multiplayer.py` | 兩個瀏覽器分頁：註冊登入、雲端存檔、互相看見移動、BOSS 共用血量與獎勵、單一連線踢線（簡易／正式／單機三模式） |
| `test_google.py` | Google 登入流程（用模擬） |
| `test_write_shape.py` + `check_rules.py` | 記錄遊戲對資料庫的所有寫入（含建國、捐獻、工作稅、升級、擴張），比對 `firebase-rules.json` 的欄位格式；這是自製檢查器，**不等於** Firebase 真正的規則引擎 |
| `sim_boss.js` | 非驗證用：BOSS 平衡模擬，調數值時手動執行 |

重點：
- 測試用**模擬 Firebase**（`tests/lib/mock-firebase.js`）取代網路，在瀏覽器內以 localStorage 實作，所以**沒有碰真正的 Firebase 專案**。真正的 Firebase 規則與 Google 登入視窗要部署後自己點一次。
- 螢幕截圖輸出在 `tests/out/`。
- 戰鬥計時偶爾會因機器忙碌而讓 `test_multiplayer.py` 失敗一次；`run_all.sh` 會自動重試一次，若兩次都失敗才是真問題。
- 新增功能時：在 `test_life.py`／`test_levels.py` 照既有 `ok(條件, 說明)` 寫法加檢查，或複製成新檔案。

## 10. 部署

把整個資料夾（`index.html`、`css/`、`js/`、`firebase-rules.json` 等）放到 GitHub repo 根目錄。**不能只傳 `index.html`**。`docs/` 與 `tests/` 傳不傳都不影響遊戲。Firebase 控制台的設定步驟見 `README.md`。
