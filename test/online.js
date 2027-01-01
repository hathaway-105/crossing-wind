import{spawn}from'child_process';import WebSocket from'ws';import fs from'fs';
const D=JSON.parse(fs.readFileSync('public/cards/decks.json')),PORT=4567,sv=spawn('node',['server.js'],{env:{...process.env,PORT,GRACE_MS:3000},stdio:'inherit'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(700);const fail=m=>{console.log('失敗：',m);sv.kill();process.exit(1)};setTimeout(()=>fail('逾時'),60000);
const act=v=>{const q=v.pending,c=q.can;if(q.kind==='mulligan')return[];if(q.kind==='respond')return q.options[0];if(q.kind==='choose')return q.options.slice(0,Math.max(q.min,Math.min(1,q.max)));
  if(q.kind==='battle'){const x=c.attack[0];return{a:'attack',uid:x.uid,target:x.targets.at(-1)}}
  if(c.summon.length)return{a:'summon',uid:c.summon[0],slot:v.me.chars.indexOf(null),pos:'atk'};return{a:c.battle?'battle':'end'}};
function bot(name,deck,join,drop){return new Promise(res=>{let tok,n=0,done=0,dropped=0,code;const open=()=>{const w=new WebSocket('ws://localhost:'+PORT);w.on('open',()=>w.send(JSON.stringify({t:'hello',token:tok})));
  w.on('message',b=>{const d=JSON.parse(b);if(d.t==='welcome'){tok=d.token;if(!dropped)join(w,name,deck)}
    if(d.t==='room')bot.code(d.code);if(d.t==='error')fail(d.m);
    if(d.t==='state'){if(d.view.op.hand||d.view.op.extra)fail('洩漏對手資訊');if(d.events.some(e=>e.t==='draw'&&e.p!==d.view.you&&e.cid))fail('洩漏抽牌');if(d.view.winner!==null){res({name,win:d.view.winner===d.view.you,why:d.view.reason});w.close();return}
      if(drop&&++n===12&&!dropped){dropped=1;w.terminate();setTimeout(open,300);return}
      if(d.view.pending&&!d.view.pending.wait)w.send(JSON.stringify({t:'act',a:act(d.view)}))}})};open()})}
const q=(w,name,deck)=>w.send(JSON.stringify({t:'queue',name,deck}));
console.log('配對＋斷線重連',await Promise.all([bot('甲',D.red,q,true),bot('乙',D.blue,q)]));
const code=new Promise(r=>bot.code=r);
console.log('房間對戰',await Promise.all([bot('丙',D.green,(w,name,deck)=>w.send(JSON.stringify({t:'create',name,deck}))),code.then(c=>bot('丁',D.yellow,(w,name,deck)=>w.send(JSON.stringify({t:'join',code:c,name,deck}))))]));
const t=await fetch(`http://localhost:${PORT}/%2e%2e/server.js`);if(t.ok)fail('路徑外洩');console.log('連線測試通過');sv.kill();process.exit(0);
