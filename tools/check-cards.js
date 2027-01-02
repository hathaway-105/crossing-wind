// 新增或修改卡片後執行：npm run check
import fs from 'fs';import{KW,KIND,ATTR,cardText}from'../public/engine.js';
const ix=JSON.parse(fs.readFileSync('public/cards/index.json')),ids=new Set,er=[],warn=[];let n=0;
const OPS='dmg destroy heal atk kw seal bind void move bounce pos face gain draw search visit over cost mill revive discard neg toDeck return recycle mend raise'.split(' '),WH=['summon','act','death','start','end','play'],ONS=['attack','summon','extra','skill','effect','counter'];
const TO='self opp ally other allOpp allAlly adjAlly colOpp attacker allBoth any'.split(' '),NEED='dmg destroy heal atk kw seal bind void move bounce pos return mend'.split(' '),NUM='dmg heal atk seal bind face gain draw visit over cost mill discard mend'.split(' ');
for(const f of ix.packs)for(const c of JSON.parse(fs.readFileSync('public/cards/'+f))){n++;const e=m=>er.push(`${f} ${c.id||'?'} ${c.name||''}：${m}`);
  if(!/^[a-z0-9-]+$/.test(c.id||''))e('id 只能用小寫英數與 -');if(ids.has(c.id))e('id 重複');ids.add(c.id);
  if(!c.name)e('缺少 name');if(!ATTR[c.attr])e('attr 錯誤');if(!KIND[c.kind])e('kind 錯誤');if(!Number.isInteger(c.cost)||c.cost<0||c.cost>20)e('cost 須為 0–20');
  if(['char','extra'].includes(c.kind)){if(!Number.isInteger(c.atk)||c.atk<0||!(c.life>0))e('atk／life 錯誤');if(!c.race||!c.type)e('缺少種族或型')}
  if(c.kind==='extra'&&(!c.base||!c.pay))e('額外角色需要 base 與 pay');if(c.kind==='counter'&&!(c.trigger&&['self','opp'].includes(c.trigger.by)&&c.trigger.on?.every(x=>ONS.includes(x))))e('反擊卡需要正確的 trigger');
  if(['skill','counter'].includes(c.kind)&&!c.persist&&!(c.effects||[]).some(x=>x.when==='play'))e('需要 when 為 play 的效果');
  for(const k in c.kw||{})if(!KW[k])e('未知詞條 '+k);
  for(const x of c.effects||[]){if(!WH.includes(x.when))e('未知時機 '+x.when);if(!x.ops?.length)e('效果沒有 ops');for(const o of x.ops||[]){if(!OPS.includes(o.op))e('未知處理 '+o.op);if(o.to&&!TO.includes(o.to))e('未知對象 '+o.to);if(NEED.includes(o.op)&&!o.to)e(o.op+' 缺少 to');if(NUM.includes(o.op)&&!Number.isInteger(o.n))e(o.op+' 缺少數值 n');if(o.op==='kw'&&!KW[o.kw])e('kw 錯誤');if(['search','revive','recycle','raise'].includes(o.op)&&!o.filter)e(o.op+' 缺少 filter')}}
  try{cardText(c)}catch{e('無法產生效果文字')}
  if(!fs.existsSync(`public/art/${c.id}.png`))warn.push(c.id)}
if(warn.length)console.log(`提醒：${warn.length} 張沒有卡圖，遊戲會用預設圖（${warn.slice(0,5).join('、')}…）`);
if(er.length){console.log(er.join('\n'));process.exit(1)}console.log(`檢查通過，共 ${n} 張`);
