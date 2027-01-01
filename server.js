// 《交錯之風》伺服器：提供網頁、配對、房間，並由伺服器裁定所有對戰
import http from'http';import fs from'fs';import path from'path';import crypto from'crypto';import{fileURLToPath}from'url';import WebSocket,{WebSocketServer}from'ws';
import{Game,checkDeck}from'./public/engine.js';import{handle,playerOf,cleanName}from'./accounts.js';
const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),'public'),PORT=process.env.PORT||3000;
const TURN_MS=+process.env.TURN_MS||75000,GRACE_MS=+process.env.GRACE_MS||60000;
const json=f=>JSON.parse(fs.readFileSync(path.join(ROOT,'cards',f),'utf8'));
const index=json('index.json'),db=Object.fromEntries(index.packs.flatMap(json).map(c=>[c.id,c]));
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((q,r)=>{
  let u;try{u=decodeURIComponent(new URL(q.url,'http://x').pathname)}catch{r.writeHead(400).end();return}
  if(u==='/health'){r.writeHead(200).end('ok');return}
  if(u.startsWith('/api/')){handle(q,r,u);return}
  const f=path.join(ROOT,u==='/'?'index.html':u);
  if(!f.startsWith(ROOT+path.sep)){r.writeHead(403).end();return}
  fs.readFile(f,(e,b)=>{if(e){r.writeHead(404).end('Not found');return}
    r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':/\.(png|webp)$/.test(f)?'public, max-age=86400':'no-cache','X-Content-Type-Options':'nosniff'}).end(b)})});
const wss=new WebSocketServer({server,maxPayload:16384});
const sessions=new Map,rooms=new Map;let queue=[];
const send=(s,o)=>{if(s.ws?.readyState===1)s.ws.send(JSON.stringify(o))};
const unqueue=s=>{queue=queue.filter(x=>x!==s);if(s.code){rooms.delete(s.code);s.code=null}};
function start(a,b){
  unqueue(a);unqueue(b);const g=new Game(db,[a.deck,b.deck],[a.name,b.name],crypto.randomInt(2**31)),m={g,S:[a,b],timer:null};
  a.match=b.match=m;a.seat=0;b.seat=1;m.S.forEach(s=>send(s,started(s)));push(m)}
const started=s=>({t:'start',avatars:{me:s.face||null,op:s.match.S[1-s.seat].face||null}});
function push(m){
  const ev=m.g.take();clearTimeout(m.timer);m.deadline=m.g.over?0:Date.now()+TURN_MS;
  m.S.forEach((s,i)=>send(s,{t:'state',view:m.g.view(i),events:m.g.events(ev,i),ms:TURN_MS}));
  if(m.g.over)m.S.forEach(s=>{if(s.match===m)s.match=null;clearTimeout(s.grace)});
  else m.timer=setTimeout(()=>{m.g.timeout();push(m)},TURN_MS)}
function on(s,d){
  const g=s.match?.g;
  if(d.t==='queue'||d.t==='create'||d.t==='join'){
    if(s.match)return send(s,{t:'error',m:'你還在對戰中'});
    const e=checkDeck(db,d.deck);if(e)return send(s,{t:'error',m:e});
    unqueue(s);s.deck={main:[...d.deck.main],extra:[...d.deck.extra]};s.name=s.acct?.name||cleanName(d.name)||'旅人';s.face=s.acct?.avatar;
    if(d.t==='queue'){const o=queue.find(x=>x!==s&&x.ws?.readyState===1);if(o)start(o,s);else{queue.push(s);send(s,{t:'waiting'})}}
    else if(d.t==='create'){let c;do c=String(crypto.randomInt(100000,1000000));while(rooms.has(c));rooms.set(c,s);s.code=c;send(s,{t:'room',code:c})}
    else{const h=rooms.get(String(d.code));if(!h||h===s||h.ws?.readyState!==1)return send(s,{t:'error',m:'找不到這個房間'});start(h,s)}
  }else if(d.t==='cancel'){unqueue(s);send(s,{t:'cancelled'})}
  else if(d.t==='act'&&g){const e=g.submit(s.seat,d.a);if(e)send(s,{t:'error',m:e,view:g.view(s.seat)});else push(s.match)}
  else if(d.t==='surrender'&&g){g.surrender(s.seat);push(s.match)}
}
wss.on('connection',(ws,req)=>{const acct=playerOf(req);
  let s=null,n=0;const tick=setInterval(()=>{n=0;if(ws.alive===false)return ws.terminate();ws.alive=false;ws.ping()},20000);ws.alive=true;ws.on('pong',()=>ws.alive=true);ws.on('error',()=>{});
  ws.on('message',async b=>{
    if(++n>300)return ws.close(1008,'too many messages');let d;try{d=JSON.parse(b)}catch{return}if(!d||typeof d!=='object')return;
    if(d.t==='ping')return;
    if(!s){if(d.t!=='hello'||ws.hello)return;ws.hello=true;const who=await acct;if(ws.readyState!==1)return;
      s=typeof d.token==='string'&&sessions.get(d.token);if(s){clearTimeout(s.grace);const old=s.ws;s.ws=ws;if(old&&old!==ws)old.close(4000,'replaced')}else{const token=crypto.randomUUID();s={token,ws};sessions.set(token,s)}
      s.acct=who;
      send(s,{t:'welcome',token:s.token,version:index.version,online:sessions.size});
      if(s.match){send(s,started(s));send(s,{t:'state',view:s.match.g.view(s.seat),events:[],ms:Math.max(0,s.match.deadline-Date.now())});send(s.match.S[1-s.seat],{t:'peer',on:true})}
      return}
    try{on(s,d)}catch(e){console.error(e);send(s,{t:'error',m:'伺服器處理失敗'})}});
  ws.on('close',()=>{clearInterval(tick);if(!s||s.ws!==ws)return;unqueue(s);const m=s.match;
    if(m)send(m.S[1-s.seat],{t:'peer',on:false});
    s.grace=setTimeout(()=>{if(s.match){s.match.g.surrender(s.seat);push(s.match)}sessions.delete(s.token)},GRACE_MS)})});
server.listen(PORT,()=>console.log(`交錯之風 ${index.version}：http://localhost:${PORT}（${Object.keys(db).length} 張卡）`));
/* 架設後自檢：啟動 60 秒後，從公開網址以兩個測試玩家開房間，確認即時連線可用。結果寫在紀錄裡。 */
if(process.env.RENDER_EXTERNAL_URL)setTimeout(()=>{
  const url=process.env.RENDER_EXTERNAL_URL.replace(/^http/,'ws'),deck=Object.values(json('decks.json'))[0],S=[];let done=false;
  const finish=m=>{if(done)return;done=true;clearTimeout(limit);console.log('[自檢] '+m);S.forEach(w=>w.close())},limit=setTimeout(()=>finish('失敗：20 秒內沒有完成'),20000);
  const open=f=>{const w=new WebSocket(url);S.push(w);w.on('error',e=>finish('失敗：'+e.message));w.on('open',()=>w.send('{"t":"hello"}'));w.on('message',b=>f(w,JSON.parse(b)))};
  let started=0;const state=d=>{if(d.t==='error')finish('失敗：'+d.m);if(d.t==='state'&&d.view.me.hand.length>=5&&++started===2)finish('公開網址的即時連線、房間與開局都正常')};
  open((w,d)=>{if(d.t==='welcome')w.send(JSON.stringify({t:'create',name:'自檢一',deck}));
    if(d.t==='room')open((x,e)=>{if(e.t==='welcome')x.send(JSON.stringify({t:'join',code:d.code,name:'自檢二',deck}));state(e)});state(d)});
},+process.env.SELFTEST_MS||60000).unref();
