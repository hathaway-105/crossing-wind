# 交錯之風

原創的賽博像素風卡牌對戰遊戲。198 張卡、電腦對手、線上配對、房間與牌組編輯。

## 在自己的電腦執行
1. 安裝 Node.js 20 以上版本。
2. 在這個資料夾執行 `npm install`，再執行 `npm start`。
3. 開啟 http://localhost:3000 。開兩個瀏覽器視窗就能自己測試線上對戰。

## 免費架設（Render）
1. 把整個資料夾上傳到你的 GitHub 儲存庫（不用上傳 node_modules）。
2. 在 https://render.com 用 GitHub 登入，選 New → Blueprint，選這個儲存庫。設定已寫在 `render.yaml`，方案是 free。
   也可以選 New → Web Service：Build Command 填 `npm install`，Start Command 填 `npm start`。
3. 完成後會得到一個 https 網址，把它傳給朋友就能對戰。

免費方案的限制：15 分鐘沒有人連線會休眠，下一位玩家要等約 1 分鐘喚醒；每個工作區每月 750 小時。
伺服器重新啟動時，進行中的對戰會消失。牌組存在玩家自己的瀏覽器，不受影響。
網頁和伺服器分開放時，把伺服器網址填進 `public/config.json` 的 `server`。

## 帳號系統
需要 Postgres 資料庫。在 Render 服務的 Environment 新增 `DATABASE_URL`，值是資料庫的連線字串；資料表會自動建立。沒有設定時帳號功能會隱藏，遊客仍可遊玩。
Render 的免費資料庫 30 天後到期，建議使用 Neon 的免費方案。**連線字串等同資料庫密碼，不要放進 GitHub。**
測試：`DATABASE_URL=... python3 test/account.py`

## 新增卡片
1. 在 `public/cards/` 新增一個 JSON 檔，格式參考 `examples/my-pack.json`。
2. 把檔名加進 `public/cards/index.json` 的 `packs`，並提高 `version`。玩家會看到重新整理的提示。
3. 卡圖放到 `public/art/<id>.png`，建議 270×219 像素。沒有卡圖也能玩。`node tools/score.js` 可依設計標準檢查每張卡的點數和費用。`tools/hero.py` 可重畫基礎卡組與諾亞的像素圖（姿勢、服裝、道具都在檔案內設定），`tools/siren_art.py` 是侵入海妖。更新卡圖時要提高版本號，玩家才會立刻看到新圖。
4. 執行 `npm run check` 檢查格式，再上傳到 GitHub，Render 會自動更新。

卡面文字由效果資料自動產生，不用另外寫。已推出的卡片請不要改 `id`，玩家的牌組靠它辨識。
基礎卡組來自 `tools/source-cards.txt`；改完執行 `node tools/build-cards.js`，它會覆寫 `base.json`。

| 欄位 | 內容 |
| --- | --- |
| attr | red、yellow、green、blue |
| kind | char 角色、skill 技能、counter 反擊、extra 額外角色 |
| kw | shield 護盾、resist 抗性、stealth 潛行、union 聯合、fight 格鬥、chase 追打、quick 高速、pierce 貫穿、raid 奇襲 |
| when | summon 登場、act 主動發動、death 亡語、start／end 回合開始／結束、play 技能與反擊 |
| op | dmg、destroy、heal、atk、kw、seal 侵入、bind 障礙、void 無效、move、bounce、pos、face、gain、draw、search、visit、over 過載（需 2 名綠色角色）、cost、mill、revive、discard、neg、toDeck、return 場上角色回牌組、recycle 墓地回牌組、mend 檢修或護盾、raise 從墓地以守備表示召喚（不觸發登場） |
| to | self、opp、ally、other、allOpp、allAlly、adjAlly、colOpp、attacker、allBoth、any 場上任意卡 |
| filter | attr、field、race、type、kind、kw、minCost、maxCost、minLife |
| trigger | 反擊卡用：`{"on":["attack"],"by":"opp"}`，on 可用 attack、summon、extra、skill、effect、counter |
| base、pay | 額外角色用：疊放條件與代價（discard、life、cost） |

新的效果種類要在 `public/engine.js` 的 `ops` 與 `opText` 各加一項。

## 新手教學
流程與文案都在 `public/tutorial.js`。教學使用基礎卡組的卡片，改動這些卡的數值後，請重新執行 `python3 test/tutorial.py`。

## 規則書
遊戲內的規則與詞條說明在 `public/rules.js`。修改 `engine.js` 的判定時請一併更新。

## 測試
`npm test` 會跑自動對戰與雙人連線測試。
