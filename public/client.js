import{Game,aiMove,checkDeck,cardText,traits,KW,KIND,ATTR,RULE,kwText}from'./engine.js';
import*as FX from'./fx.js';
import{STEPS,DONE,setup}from'./tutorial.js';
import{acct,initAccount,pushDecks}from'./account.js';
import{rulesHTML,bindRules,wordOf}from'./rules.js';
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),store={get(k,d){try{return JSON.parse(localStorage['cw_'+k])??d}catch{return d}},set(k,v){try{localStorage['cw_'+k]=JSON.stringify(v)}catch{}}};
const load=f=>fetch('cards/'+f).then(r=>{if(!r.ok)throw Error(f);return r.json()});
const index=await load('index.json'),db=Object.fromEntries((await Promise.all(index.packs.map(load))).flat().map(c=>[c.id,c])),starters=await load('decks.json');
const conf=await fetch('config.json').then(r=>r.json()).catch(()=>({}));
/* 單檔素材包（試玩版用）：把圖片集中在一個檔案，其餘情況直接讀 art/ 與 frames/ */
const pack={};if(conf.assets){const j=await fetch(conf.assets).then(r=>r.json());for(const k in j){const b=Uint8Array.from(atob(j[k]),c=>c.charCodeAt(0));pack[k]=URL.createObjectURL(new Blob([b],{type:k.endsWith('png')?'image/png':'image/webp'}))}}
const src=p=>pack[p]||p+'?v='+index.version; // 版本號讓更新後的卡圖立刻生效
let token=null;try{token=sessionStorage.cw_token||null}catch{}const keep=t=>{token=t;try{sessionStorage.cw_token=t}catch{}};
/* ---------- 卡片 ---------- */
const short=c=>c.name.split('・').pop();
const art=c=>src('art/'+encodeURIComponent(c.image||c.id+'.png'));
const noimg='this.onerror=null;this.removeAttribute("src")';
function cardHTML(c,i=0){
  const unit=c.kind==='char'||c.kind==='extra',T=traits(c).slice(0,3).join('・')||'–',n=Math.min(6.4,78/c.name.length);
  const txt=cardText(c).map(esc).join('<br>');
  const b=(x,y,s,z='')=>`<b style="left:${x}%;top:${y}%;${z}">${esc(s)}</b>`;
  return`<div class="card ${c.attr}" style="--i:${i};--n:${n}cqw"><img class="a" src="${art(c)}" alt="" onerror='${noimg}'><img class="f" src="${src(`frames/${c.attr}-${c.kind}.webp`)}" alt="">${b(14.2,10,c.kind==='extra'?'–':c.cost)}${b(14.2,20.1,c.ecost||(c.effects||[]).some(e=>e.when==='act')?c.ecost:'–','font-size:6cqw')}<b class="nm" style="left:50%;top:60.9%">${esc(c.name)}</b><div class="tx"><i>${unit?esc(c.race+'／'+c.type):KIND[c.kind]+'卡'}</i>${txt}</div>${b(15.5,92.4,unit?c.atk:'–')}<b class="tr" style="left:50%;top:92.4%">${esc(T)}</b>${b(84.5,92.4,unit?c.life:'–')}</div>`}
const wordsOf=c=>{const w=traits(c).map(t=>[t,wordOf(t)]).filter(x=>x[1]);return w.length?`<div class="wd">${w.map(([t,x])=>`<p><strong>${esc(t)}</strong>　${esc(x[2])}</p>`).join('')}</div>`:''};
const fullHTML=c=>`${cardHTML(c)}<div class="full"><h3>${esc(c.name)}</h3><div class="meta">${ATTR[c.attr]}色${KIND[c.kind]}${c.race?'｜'+esc(c.race+'／'+c.type):''}${c.kind==='extra'?'':'｜費用 '+c.cost}${c.atk!=null?`｜攻擊 ${c.atk}／生命 ${c.life}`:''}</div>${cardText(c).map(t=>`<p>${esc(t)}</p>`).join('')}${wordsOf(c)}${c.flavor?`<p class="fl">${esc(c.flavor)}</p>`:''}</div>`;
/* ---------- 對話框 ---------- */
let modalClose=null;
function modal(html,{close=true}={}){const m=$('modal'),b=m.firstElementChild;b.className='';b.innerHTML=html+(close?'<div class="row" style="justify-content:flex-end;margin-top:12px"><button data-x>關閉</button></div>':'');m.hidden=false;modalClose=close?()=>{m.hidden=true;modalClose=null}:null;b.querySelector('[data-x]')?.addEventListener('click',()=>modalClose?.());b.querySelector('button')?.focus();return b}
const hideModal=()=>{$('modal').hidden=true;modalClose=null};
$('modal').addEventListener('click',e=>{if(e.target===$('modal'))modalClose?.()});addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('pop').hidden)$('pop').hidden=true;else modalClose?.()}});
const inspect=c=>modal(`<div style="max-width:340px">${fullHTML(c)}</div>`);
/* ---------- 牌組 ---------- */
let decks=store.get('decks',[]).filter(d=>d&&d.name&&!checkShape(d));
function checkShape(d){return!Array.isArray(d.main)||!Array.isArray(d.extra)}
const base=Object.values(starters).map(d=>({...d,name:d.name+'（基礎）',lock:true})),all=()=>[...base,...decks],getDeck=i=>all()[i]||base[0];
const save=()=>acct.me?pushDecks(decks):store.set('decks',decks);
const nick=()=>acct.me?.name||$('nick').value.trim()||'旅人';
function fillSelects(){for(const s of[$('deckSel'),$('aiSel')]){const v=s.value;s.innerHTML=(s.id==='aiSel'?'<option value="r">隨機</option>':'')+all().map((d,i)=>`<option value="${i}">${esc(d.name)}</option>`).join('');s.value=v||(s.id==='aiSel'?'r':String(store.get('deck',1)));if(!s.value)s.selectedIndex=0}}
const show=id=>{for(const s of document.querySelectorAll('.screen'))s.hidden=s.id!==id;$('pop').hidden=true};
/* ---------- 主畫面 ---------- */
$('nick').value=store.get('nick','旅人');$('nick').onchange=e=>store.set('nick',e.target.value);$('deckSel').onchange=e=>store.set('deck',+e.target.value);fillSelects();
$('heroCards').innerHTML=['red-024','blue-001','green-019','yellow-024'].map((i,k)=>db[i]?cardHTML(db[i],k):'').join('');
function sndLabel(){for(const b of document.querySelectorAll('.snd'))b.textContent='音效：'+(FX.soundOn()?'開':'關')}sndLabel();for(const b of document.querySelectorAll('.snd'))b.onclick=()=>{FX.toggleSound();sndLabel();FX.sound('click')};
function openRules(k){const b=modal(rulesHTML()),R=bindRules(b);b.classList.add('wide');if(k)R.go(k)}
for(const i of['toRule','dRule'])$(i).onclick=()=>openRules();
/* ---------- 對戰來源：本機或伺服器 ---------- */
let faces={};const faceHTML=(u,n)=>u?`<img class="av" src="${esc(u)}" alt="">`:`<i class="av" aria-hidden="true">${esc([...n][0]||'?')}</i>`;
let V=null,send=null,mode=null,busy=false,Q=[],sel=null,picks=[],deadline=0,span=1;
function begin(){idlers=[];V=null;Q=[];busy=false;sel=null;picks=[];epoch++;$('log').textContent='';$('board').textContent='';$('myHand').textContent='';$('opHand').textContent='';$('timer').style.visibility=mode==='net'?'':'hidden';$('detail').innerHTML='<p class="meta">把游標移到卡片上，可以查看完整效果。</p>';hideModal();show('duel')}
let epoch=0;
$('solo').onclick=()=>{
  const d=getDeck(+$('deckSel').value),e=checkDeck(db,d);if(e)return modal(`<h2>這副牌組還不能使用</h2><p>${esc(e)}</p>`);
  mode='solo';faces={me:acct.me?.avatar,op:null};begin();const k=$('aiSel').value,o=k==='r'?base[Math.random()*base.length|0]:getDeck(+k),my=epoch;
  const ok=!checkDeck(db,o)?o:base[0],G=new Game(db,[d,ok],[nick(),'電腦・'+ok.name.replace('（基礎）','')]);
  const pump=()=>{if(my!==epoch)return;const ev=G.take();recv(G.view(0),G.events(ev,0));if(!G.over&&G.pending.player===1)idle(()=>{if(my!==epoch||G.over)return;setTimeout(()=>{if(my!==epoch||G.over||G.pending?.player!==1)return;let a=aiMove(G,1);if(G.submit(1,a))G.timeout();pump()},G.pending.kind==='mulligan'?100:420)})};
  send=m=>{if(m.t==='surrender')G.surrender(0);else{const e=G.submit(0,m.a);if(e)return toast(e)}pump()};pump()};
/* ---------- 新手教學 ---------- */
let tut=null;const tutLabel=()=>$('tutor').textContent=store.get('tut',0)?'新手教學':'第一次玩？從新手教學開始';tutLabel();
function endTut(){tut=null;$('coach').hidden=true;$('log').hidden=false;$('ring').hidden=true;$('bQuit').textContent='投降';$('duel').classList.remove('tut')}
$('tutor').onclick=()=>{
  mode='tut';faces={me:acct.me?.avatar,op:null};begin();const my=epoch,T=setup(db),G=new Game(db,T.decks,T.names,1,T.rig),named=(a,n)=>a.find(u=>u&&db[u.cid].name.includes(n))?.uid;
  const X=p=>({hand:n=>named(G.P[p].hand,n),my:n=>named(G.units(p),n),op:n=>named(G.units(1-p),n),extra:n=>named(G.P[p].extra,n)}),me=X(0);
  const pump=()=>{if(my===epoch)recv(G.view(0),G.events(G.take(),0))};
  tut={i:0,x:me,step:()=>STEPS[tut.i],ok:a=>!!tut.step()?.want?.(a,me)};$('bQuit').textContent='離開教學';$('log').hidden=true;$('duel').classList.add('tut');
  const go=()=>{if(my!==epoch||!tut)return;const s=tut.step(),c=$('coach');if(!s)return;
    if(s.opp){c.hidden=true;let k=0;const play=()=>{if(my!==epoch)return;if(k>=s.opp.length){tut.i++;return idle(go)}const e=G.submit(1,s.opp[k++](X(1)));if(e)console.error('教學流程錯誤',tut.i,e);pump();idle(()=>setTimeout(play,350))};return play()}
    const all=STEPS.filter(x=>!x.opp);c.hidden=false;c.innerHTML=`<small>${all.indexOf(s)+1}／${all.length}</small><h2>${esc(s.t)}</h2><p>${esc(s.p)}</p>${s.next?'<button class="big" data-next>下一步</button>':''}`;c.scrollTop=0;
    c.querySelector('[data-next]')?.addEventListener('click',()=>{FX.sound('click');tut.i++;go()})};
  send=m=>{if(m.t==='surrender')return;const e=G.submit(0,m.a);if(e)return toast(e);tut.i++;$('coach').hidden=true;pump();idle(go)};pump();idle(go)};
/* 依照目前操作進度，框出下一個要點的位置 */
setInterval(()=>{
  const R=$('ring'),s=tut?.step();let e=null;
  if(s&&!busy&&!$('coach').hidden&&!$('duel').hidden){
    const r=s.ring||{},H=n=>$('myHand').querySelector(`[data-h="${tut.x.hand(n)}"]`),U=u=>u&&el(u),md=!$('modal').hidden;
    if(r.el)e=$(r.el.slice(1));
    else if(sel?.step==='slot')e=$('board').querySelector('.cell.pick');
    else if(r.hand)e=H(r.hand);else if(r.my)e=U(tut.x.my(r.my));else if(r.op)e=U(tut.x.op(r.op));
    else if(r.attack)e=sel?(r.target==='face'?$('opBar'):U(tut.x.op(r.target))):U(tut.x.my(r.attack));
    else if(r.extra)e=sel?.step==='base'?U(tut.x.my(r.base)):md?$('modal').querySelector(`[data-e="${tut.x.extra(r.extra)}"]`):$('board').querySelector('[data-k="ex"]');
    else if(r.pick){const b=$('modal').querySelector(`[data-o="${tut.x.hand(r.pick)}"]`);e=b?.classList.contains('on')?$('modal').querySelector('[data-ok]'):b}
    else if(r.union)e=picks.length?[...$('tip').querySelectorAll('button')].find(b=>b.textContent==='確定'):U(tut.x.my(r.union));
    /* 卡面放大時：開對了框出動作按鈕，開錯了框出返回 */
    if(!$('pop').hidden){const d=e?.dataset||{},B=[...$('pop').querySelectorAll('.pa button')];e=(d.h||d.u||d.e||d.o)===popId?B.find(b=>b.textContent===r.pop)||B[0]:B.at(-1)}}
  const q=e?.getBoundingClientRect();R.hidden=!q||!q.width;if(q)Object.assign(R.style,{left:q.left-5+'px',top:q.top-5+'px',width:q.width+10+'px',height:q.height+10+'px'})},120);
let idlers=[];function idle(f){if(!busy&&!Q.length)f();else idlers.push(f)}
/* 線上 */
let ws=null,tries=0;const net=s=>$('net').textContent=s;
function url(){const s=conf.server||new URLSearchParams(location.search).get('server');if(s)return s.replace(/^http/,'ws');return location.protocol.startsWith('http')?location.origin.replace(/^http/,'ws'):null}
function connect(then){
  if(conf.solo)return net('這是單機試玩版。線上配對要用架設在伺服器上的網址。');
  if(ws?.readyState===1)return then();const u=url();if(!u)return net('這個版本沒有連接伺服器，請依說明架設後再配對。');
  net('連線中。免費伺服器休眠時，喚醒約需 1 分鐘。');let w;try{w=new WebSocket(u)}catch{return net('這個預覽版不能連線，請使用架設在伺服器上的網址。')}ws=w;let ok=false;
  const beat=setInterval(()=>w.readyState===1&&w.send('{"t":"ping"}'),25000);
  w.onopen=()=>w.send(JSON.stringify({t:'hello',token}));
  w.onmessage=e=>{const d=JSON.parse(e.data);
    if(d.t==='welcome'){ok=true;tries=0;keep(d.token);if(d.version!==index.version)net('卡片有更新，請重新整理頁面。');else then?.()}
    else if(d.t==='waiting'){net('正在尋找對手…');cancelBtn(true)}else if(d.t==='room'){net(`房號 ${d.code}，把它告訴朋友，等待加入…`);cancelBtn(true)}
    else if(d.t==='cancelled'){net('已取消');cancelBtn(false)}
    else if(d.t==='start'){mode='net';faces=d.avatars||{};cancelBtn(false);net('');begin();send=m=>w.readyState===1&&w.send(JSON.stringify(m))}
    else if(d.t==='state'){deadline=Date.now()+d.ms;span=75000;recv(d.view,d.events)}
    else if(d.t==='peer')toast(d.on?'對手已重新連線':'對手斷線，等待重新連線…',d.on?2000:8000)
    else if(d.t==='error'){if($('duel').hidden)net(d.m);else{toast(d.m);if(d.view)recv(d.view,[])}}};
  w.onclose=e=>{clearInterval(beat);if(ws===w)ws=null;cancelBtn(false);if(e.code===4000)return;if(mode==='net'&&V&&V.winner===null&&tries<12){tries++;toast('連線中斷，重新連線中…',4000);setTimeout(()=>connect(()=>{}),1500*Math.min(tries,4))}else if(!ok)net('連不上伺服器。這個頁面如果不是從遊戲伺服器開啟，就只能和電腦對戰。')}}
function cancelBtn(on){$('queue').textContent=on?'取消等待':'線上配對';$('queue').dataset.c=on?'1':''}
const ask=(t,x={})=>{const d=getDeck(+$('deckSel').value),e=checkDeck(db,d);if(e)return net('牌組不合規則：'+e);connect(()=>ws.send(JSON.stringify({t,name:nick(),deck:{main:d.main,extra:d.extra},...x})))};
$('queue').onclick=()=>$('queue').dataset.c?ws?.send('{"t":"cancel"}'):ask('queue');$('mkroom').onclick=()=>ask('create');$('joinroom').onclick=()=>{const c=$('code').value.trim();/^\d{6}$/.test(c)?ask('join',{code:c}):net('房號是 6 位數字')};
/* ---------- 接收狀態：先播攻擊與破壞，再更新場面，最後播登場 ---------- */
function recv(v,ev){Q.push([v,ev]);if(!busy)drain()}
const el=u=>$('board').querySelector(`[data-u="${u}"]`),rc=e=>e?.getBoundingClientRect(),bar=p=>$(p===V.you?'myBar':'opBar'),attrOf=e=>e?.dataset.at||'blue';
async function drain(){
  busy=true;const my=epoch;
  while(Q.length&&my===epoch){const[v,ev]=Q.shift();
    try{if(V){for(const e of ev){if(my!==epoch)return;await pre(e)}V=v;render();for(const e of ev){if(my!==epoch)return;await post(e)}}else{V=v;render();FX.sound('draw')}}catch(x){console.error(x);V=v;render()}}
  if(my!==epoch)return;busy=false;render();const f=idlers;idlers=[];f.forEach(x=>x());if(V.winner!==null)over()}
async function pre(e){
  const u=el(e.uid),r=rc(u),a=attrOf(u);
  if(e.t==='turn'){FX.sound('turn');banner(e.p===V.you?'我方回合':'對手回合');await FX.wait(700)}
  if(e.t==='phase'&&e.ph==='battle'){banner('戰鬥階段');await FX.wait(450)}
  if(e.t==='attack'&&u){const t=e.face!=null?bar(e.face):el(e.target);if(t)await FX.attackFx(r,rc(t),e.attr)}
  if(e.t==='damage'&&u){FX.textFx(r,'-'+e.n,'#ffffff');if(e.n)u.classList.add('hit');await FX.wait(160)}
  if(e.t==='face'){const b=bar(e.p);b.classList.add('hit');FX.textFx(rc(b),'-'+e.n,'#ff9fdd');FX.sound('hit');await FX.wait(330);b.classList.remove('hit')}
  if(e.t==='destroy'&&u){u.style.visibility='hidden';await FX.destroyFx(r,a)}
  if(e.t==='effect'){const c=db[e.cid];if(u)await FX.effectFx(r,a);else FX.sound('effect');cutin(c,e.p,'效果發動');await FX.wait(480)}
  if(e.t==='counter'){FX.sound('counter');cutin(db[e.cid],e.p,'反擊發動');await FX.wait(850)}
  if(e.t==='bounce'&&u){FX.textFx(r,e.deck?'回到牌組':'回到手牌','#7df3ff');u.style.visibility='hidden';FX.sound('draw');await FX.wait(200)}
  if(e.t==='negate'){FX.sound('negate');banner('無效');await FX.wait(500)}
  if(e.t==='heal'&&u){FX.sound('heal');FX.textFx(r,'+'+e.n,'#a8ff7a');await FX.wait(200)}
  if(e.t==='gain'){FX.sound('heal');FX.textFx(rc(bar(e.p)),'+'+e.n,'#a8ff7a');await FX.wait(200)}
  if(['buff','debuff','guard'].includes(e.t)&&u){FX.textFx(r,e.t==='buff'?(e.n?`攻擊 ${e.n>0?'+':''}${e.n}`:'強化'):e.t==='guard'?'抗性':'弱化',e.t==='debuff'?'#ff9aa6':'#fff08a');await FX.wait(180)}}
async function post(e){
  if(e.t==='draw'||e.t==='tohand'){FX.sound('draw');const h=e.p===V.you?$('myHand').querySelector(`[data-h="${e.uid}"]`):$('opHand').lastElementChild;h?.animate([{transform:'translate(20vw,-20vh) scale(.5)',opacity:0},{transform:'none',opacity:1}],{duration:240,easing:'ease-out'});await FX.wait(110)}
  if(e.t==='summon'||e.t==='cast'){const u=el(e.uid);if(!u){if(e.t==='cast'){cutin(db[e.cid],e.p,'技能發動');FX.sound('effect');await FX.wait(700)}return}u.animate([{opacity:0,filter:'brightness(5)'},{opacity:1,filter:'brightness(1)'}],{duration:500});e.t==='summon'?await FX.summonFx(rc(u),attrOf(u),e.ex):await FX.effectFx(rc(u),attrOf(u))}}
function banner(s){const b=$('banner');b.textContent=s;b.classList.remove('show');void b.offsetWidth;b.classList.add('show')}
function cutin(c,p,s){if(!c)return;const d=document.createElement('div');d.innerHTML=cardHTML(c);Object.assign(d.style,{position:'fixed',zIndex:45,width:'min(230px,34vw)',top:'20vh',[p===V.you?'left':'right']:'24vw',pointerEvents:'none'});const t=document.createElement('p');t.textContent=s;t.style.cssText='margin:0;text-align:center;background:#d93fa6;font-weight:700';d.append(t);document.body.append(d);d.animate([{opacity:0,translate:(p===V.you?-60:60)+'px 0'},{opacity:1,translate:'0 0',offset:.2},{opacity:1,offset:.8},{opacity:0}],{duration:950}).onfinish=()=>d.remove()}
let tt;function toast(s,ms=2200){clearTimeout(tt);$('tip').textContent=s;tt=setTimeout(()=>{if(V&&!$('duel').hidden)prompt()},ms)}
function over(){const w=V.winner===V.you;
  if(tut){endTut();store.set('tut',1);tutLabel();FX.sound('win');const b=modal(DONE+'<div class="row"><button class="big" data-play>和電腦對戰</button><button data-again>再看一次教學</button><button data-home>回主畫面</button></div>',{close:false}),out=f=>()=>{hideModal();mode=null;V=null;epoch++;fillSelects();show('home');f?.click()};b.querySelector('[data-play]').onclick=out($('solo'));b.querySelector('[data-again]').onclick=out($('tutor'));b.querySelector('[data-home]').onclick=out();return}
  FX.sound(w?'win':'lose');const b=modal(`<h2>${w?'勝利':'落敗'}</h2><p>${esc(V.reason)}</p><div class="row"><button class="big" id="again">回到主畫面</button></div>`,{close:false});b.querySelector('#again').onclick=()=>{hideModal();mode=null;V=null;epoch++;fillSelects();show('home')}}
/* ---------- 畫面 ---------- */
const mine=()=>!busy&&V&&V.winner===null&&V.pending&&!V.pending.wait?V.pending:null;
function unitHTML(u,p){const c=db[u.cid],unit=c.kind==='char'||c.kind==='extra',k=Object.entries(u.kw).filter(([,n])=>n).map(([k,n])=>kwText(k,n));if(u.void)k.push('無效');if(u.seal)k.push('侵入 '+u.seal);if(u.bind)k.push('障礙 '+u.bind);if(u.left)k.push('剩 '+u.left+' 回合');if(u.layers.length)k.push('疊層 '+u.layers.length);
  return`<button class="unit ${c.attr} ${u.pos==='def'?'def':''} ${u.kw.stealth?'stealth':''} ${u.void||u.seal?'sealed':''}" data-u="${u.uid}" data-c="${esc(u.cid)}" data-at="${c.attr}" data-p="${p}" aria-label="${esc(c.name)}${unit?` 攻擊 ${u.atk} 生命 ${u.hp}${u.pos==='def'?' 守備':''}`:''}"><img src="${art(c)}" alt="" onerror='${noimg}'>${k.length?`<span class="kw">${k.join(' ')}</span>`:''}${unit?`<span class="s at">${u.atk}</span><span class="s hp ${u.hp<c.life?'hurt':''}">${u.hp}</span>`:''}</button>`}
function render(){
  if(!V)return;dragEnd();const q=mine();if(q&&q!==popQ)$('pop').hidden=true;const me=V.me,op=V.op,narrow=innerWidth<=900,a=V.you,b=1-a;
  const cell=(r,c,cls,lab,u,p,z,i)=>`<div class="cell ${cls}" ${narrow&&cls.includes('gv')?'':`style="grid-area:${r}/${narrow?c-1:c}"`} ${z?`data-s="${p}:${z}:${i}"`:''}>${u?unitHTML(u,p):lab}</div>`;
  let h='';for(let i=0;i<6;i++)h+=cell(2,7-i,'op','',op.chars[i],b,'chars',i)+cell(4,2+i,'mine','',me.chars[i],a,'chars',i);
  for(let i=0;i<3;i++)h+=cell(3,4-i,'op','額外',op.ex[i],b,'ex',i)+cell(3,5+i,'mine','額外',me.ex[i],a,'ex',i);
  for(let i=0;i<4;i++)h+=cell(1,6-i,'op skill','技能',op.skills[i],b,'skills',i)+cell(5,3+i,'mine skill','技能',me.skills[i],a,'skills',i);
  const pile=(r,c,cls,l,n,k)=>`<div class="cell pile ${cls}" ${narrow&&cls.includes('gv')?'':`style="grid-area:${r}/${narrow?c-1:c}"`} data-k="${k}" ${k?'role="button" tabindex="0"':''}><span>${l}<strong>${n}</strong></span></div>`;
  h+=pile(3,1,'op gv','墓地',op.grave.length,'og')+pile(3,8,'mine gv','墓地',me.grave.length,'mg')+pile(1,2,'op','牌組',op.deck,'')+pile(1,7,'op','額外',op.extraN,'')+pile(5,7,'mine','牌組',me.deck,'')+pile(5,2,'mine'+(q?.kind==='main'&&q.can.extra.length?' glow':''),'額外牌組',me.extraN,'ex');
  $('board').innerHTML=h;
  const stat=(id,s,p)=>{$(id).innerHTML=`<span class="who">${faceHTML(p===a?faces.me:faces.op,s.name)}${esc(s.name)}</span><span class="life" data-face="${p}">生命 ${Math.max(0,s.life)}</span><span class="row" style="flex-wrap:nowrap">費用 ${s.cost}／${s.cap}<span class="pip">${Array.from({length:20},(_,i)=>`<i class="${i<s.cost?'on':i<s.cap?'cap':''}"></i>`).join('')}</span></span><span>手牌 ${s.handN}</span>`};
  stat('opBar',op,b);stat('myBar',me,a);$('opBar').classList.remove('target');
  $('opHand').innerHTML='<div class="back"></div>'.repeat(op.handN);
  const can=new Set(q?.kind==='main'?[...q.can.summon,...q.can.skill]:q?.kind==='respond'?q.options:[]);
  $('myHand').innerHTML=me.hand.map(u=>`<button class="hc ${can.has(u.uid)?'can':''} ${sel?.uid===u.uid?'sel':''}" data-h="${u.uid}" data-c="${esc(u.cid)}" aria-label="${esc(db[u.cid].name)}">${cardHTML(db[u.cid])}</button>`).join('');
  $('turnBox').textContent=`第 ${V.turn} 回合｜${V.active===a?'我方':'對手'}`;$('bBattle').disabled=!(q?.kind==='main'&&q.can.battle);$('bEnd').disabled=!(q&&['main','battle'].includes(q.kind));$('bEnd').textContent=q?.kind==='battle'?'結束戰鬥':'結束回合';
  $('log').innerHTML=V.log.map(l=>`<p class="${l[0]==='—'?'t':''}">${esc(l)}</p>`).join('');$('log').scrollTop=1e6;marks(q);prompt()}
function marks(q){if(!q)return;const on=(u,c)=>el(u)?.classList.add(c);
  if(q.kind==='main'&&!sel)for(const u of[...q.can.act])on(u,'can');
  if(q.kind==='battle'){if(sel){on(sel.uid,'sel');for(const t of q.can.attack.find(x=>x.uid===sel.uid)?.targets||[])t==='face'?$('opBar').classList.add('target'):on(t,'pick')}else for(const x of q.can.attack)on(x.uid,'can');for(const x of q.can.attack)on(x.uid,'drag')}
  if(q.kind==='respond')for(const u of q.options)on(u,'can');
  if(q.kind==='choose'&&!q.cards)for(const o of q.options){if(typeof o==='string')$('board').querySelector(`[data-s="${o}"]`)?.classList.add('pick');else{on(o,picks.includes(o)?'sel':'pick')}}
  if(sel?.step==='base')for(const x of sel.bases)on(x,'pick');
  if(sel?.step==='slot')for(const[i,u]of V.me[sel.zone].entries())if(!u)$('board').querySelector(`[data-s="${V.you}:${sel.zone}:${i}"]`).classList.add('pick')}
function prompt(){
  const t=$('tip'),q=mine();clearTimeout(tt);t.textContent='';const btn=(s,f)=>{const b=document.createElement('button');b.textContent=s;b.onclick=e=>{e.stopPropagation();f()};t.append(b)};
  if(!q){if(V&&V.winner===null&&!busy&&V.pending?.wait)t.textContent='等待對手…';if($('modal').dataset.q){delete $('modal').dataset.q;hideModal()}return}
  if(sel?.step){t.textContent=sel.step==='base'?'選擇要疊放的角色':'選擇要放置的格子';btn('取消',()=>{sel=null;render()});return}
  if(q.kind==='battle'){t.textContent=sel?'點選攻擊目標':'點選角色，或把角色拖到目標上攻擊';if(sel)btn('取消',()=>{sel=null;render()});return}
  if(q.kind==='respond'){t.textContent=`${q.about.p===V.you?'我方':'對手'}${{attack:'宣言攻擊',summon:'召喚',extra:'額外召喚',skill:'使用技能',effect:'發動效果',counter:'發動反擊'}[q.about.kind]}「${short(db[q.about.cid])}」。要回應嗎？點亮起的卡`;btn('不發動',()=>act(null));return}
  if(q.kind==='mulligan'||q.kind==='choose'){
    const onBoard=!q.cards&&q.kind==='choose'&&q.options.every(o=>typeof o==='string'?o!=='yes':el(o));
    if(onBoard){t.textContent=q.prompt+(q.max>1?`（已選 ${picks.length}）`:'');if(q.max>1||q.min===0)btn(picks.length||q.min?'確定':'不選擇',()=>picks.length>=q.min?act(picks):toast(`至少選 ${q.min} 個`));return}
    if($('modal').dataset.q)return;$('modal').dataset.q='1';
    if(q.options[0]==='yes'){const b=modal(`<h2>${esc(q.prompt)}</h2><div class="row"><button class="big" data-y>送回</button><button data-n>不要</button></div>`,{close:false});b.querySelector('[data-y]').onclick=()=>act(['yes']);b.querySelector('[data-n]').onclick=()=>act([]);return}
    const one=q.cards&&q.min===1&&q.max===1,cid=o=>q.cards?.[o]||V.me.hand.find(u=>u.uid===o)?.cid,S=new Set,b=modal(`<h2>${esc(q.prompt)}</h2><div class="pickset">${q.options.map(o=>`<button data-o="${o}" data-c="${esc(cid(o))}" aria-pressed="false">${cardHTML(db[cid(o)])}</button>`).join('')}</div><div class="row" ${one?'hidden':''}><button class="big" data-ok>${q.kind==='mulligan'?'保留全部':'確定'}</button></div>`,{close:false}),ok=b.querySelector('[data-ok]'),upd=()=>{ok.disabled=S.size<q.min;if(q.kind==='mulligan')ok.textContent=S.size?`更換 ${S.size} 張`:'保留全部'};upd();
    for(const x of b.querySelectorAll('[data-o]')){const tog=()=>{const o=+x.dataset.o;if(one)return act([o]);if(S.has(o))S.delete(o);else{if(S.size>=q.max){if(q.max>1)return;S.clear();b.querySelectorAll('.on').forEach(y=>{y.classList.remove('on');y.setAttribute('aria-pressed',false)})}S.add(o)}x.classList.toggle('on',S.has(o));x.setAttribute('aria-pressed',S.has(o));upd()};
      /* 檢索、訪問等從牌組或墓地選卡時先放大；手牌（更換、捨棄）直接點選 */
      x.onclick=e=>{if(!q.cards)return tog();const o=+x.dataset.o,on=S.has(o),full=!on&&S.size>=q.max&&q.max>1;pop(e,db[cid(o)],full?[]:[[on?'取消選擇':'選擇這張',tog]],o)}}
    ok.onclick=()=>act([...S]);return}
  t.textContent='';}
function act(a){if(!mine())return;if(tut&&!tut.ok(a)){sel=null;picks=[];$('pop').hidden=true;render();return toast('先照著教學提示操作，亮框是下一個要點的位置')}sel=null;picks=[];if($('modal').dataset.q){delete $('modal').dataset.q;hideModal()}$('pop').hidden=true;FX.sound('click');V.pending={wait:true,player:V.you};send({t:'act',a});if(!busy)render()}
/* ---------- 操作 ---------- */
/* 放大卡面：先看清楚卡名與效果，再決定要不要執行。items 是 [按鈕文字, 動作]，空陣列就只能查看 */
let popQ=null,popId='',popAt=0;
function stateHTML(uid){const u=[V.me,V.op].flatMap(s=>[...s.chars,...s.ex,...s.skills]).find(x=>x?.uid===uid);if(!u)return'';const c=db[u.cid],k=Object.entries(u.kw).filter(([,n])=>n).map(([k,n])=>kwText(k,n));if(u.void)k.push('無效');if(u.seal)k.push('侵入 '+u.seal);if(u.bind)k.push('障礙 '+u.bind);if(u.left)k.push('剩 '+u.left+' 回合');if(u.layers.length)k.push('疊層 '+u.layers.length);
  return`<p class="now"><strong>目前</strong>　${[c.life?`攻擊 ${u.atk}／生命 ${u.hp}`:'',c.life?(u.pos==='def'?'守備表示':'攻擊表示'):'',...k].filter(Boolean).map(esc).join('・')||'使用中'}</p>`}
function pop(ev,c,items,uid){ev?.stopPropagation?.();const p=$('pop');popQ=mine();popId=String(uid??'');popAt=Date.now();
  p.innerHTML=`<div class="peek" role="dialog" aria-modal="true" aria-label="${esc(c.name)}"><div class="pv">${fullHTML(c)}</div><div class="pa"></div></div>`;if(uid!=null)p.querySelector('.meta').insertAdjacentHTML('afterend',stateHTML(uid));
  for(const[s,f]of[...items,[items.length?'返回':'關閉',null]]){const b=document.createElement('button');b.textContent=s;if(f)b.className='big';b.onclick=e=>{e.stopPropagation();p.hidden=true;if(f){if(popQ!==mine())return toast('時機已經過了');f()}};p.querySelector('.pa').append(b)}
  p.hidden=false;p.querySelector('.pa button').focus({preventScroll:true})}
$('pop').addEventListener('click',e=>{if(e.target===$('pop')&&Date.now()-popAt>350)$('pop').hidden=true});
$('myHand').addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(!b||!V)return;const u=+b.dataset.h,c=db[b.dataset.c],q=mine(),I=[];sel=null;
  if(q?.kind==='main'){if(q.can.summon.includes(u))for(const[p,s]of[['atk','攻擊表示召喚'],['def','守備表示召喚']])I.push([s,()=>{sel={uid:u,step:'slot',zone:'chars',go:i=>({a:'summon',uid:u,slot:i,pos:p})};render()}]);if(q.can.skill.includes(u))I.push(['使用技能',()=>act({a:'skill',uid:u})])}
  if(q?.kind==='respond'&&q.options.includes(u))I.push(['發動反擊',()=>act(u)]);pop(e,c,I,u)});
function boardClick(e){
  const q=mine(),b=e.target.closest('.unit'),s=e.target.closest('[data-s]'),k=e.target.closest('[data-k]');
  if(k?.dataset.k){if(k.dataset.k==='ex')return openExtra();const g=k.dataset.k==='mg'?V.me.grave:V.op.grave;const m=modal(`<h2>${k.dataset.k==='mg'?'我方':'對手'}墓地（${g.length}）</h2><div class="pickset">${g.map((c,i)=>`<button data-g="${i}" data-c="${esc(c)}">${cardHTML(db[c])}</button>`).reverse().join('')||'目前沒有卡片'}</div>`);m.querySelectorAll('[data-g]').forEach(x=>x.onclick=e=>pop(e,db[g[x.dataset.g]],[]));return}
  const u=b&&+b.dataset.u,C=b&&db[b.dataset.c];
  if(q&&sel?.step==='slot'&&s?.classList.contains('pick'))return act(sel.go(+s.dataset.s.split(':')[2]));
  if(q&&sel?.step==='base'){if(b&&sel.bases.includes(u)){const x=sel;sel={uid:x.uid,step:'slot',zone:'ex',go:i=>({a:'extra',uid:x.uid,base:u,slot:i})};render()}return}
  if(q?.kind==='choose'&&!q.cards){const o=u&&q.options.includes(u)?u:s&&q.options.includes(s.dataset.s)?s.dataset.s:null;if(o!==null){if(q.max===1&&q.min===1)return act([o]);picks=picks.includes(o)?picks.filter(x=>x!==o):picks.length<q.max?[...picks,o]:q.max===1?[o]:picks;return render()}}
  if(q?.kind==='battle'){const at=q.can.attack;if(sel&&at.find(x=>x.uid===sel.uid)?.targets.includes(u))return act({a:'attack',uid:sel.uid,target:u});if(at.some(x=>x.uid===u)){sel=sel?.uid===u?null:{uid:u};FX.sound('click');return render()}}
  if(!b)return;const I=[];
  if(q?.kind==='main'){if(q.can.act.includes(u))I.push([`發動效果（費用 ${db[b.dataset.c].ecost||0}）`,()=>act({a:'act',uid:u})]);if(q.can.pos.includes(u))I.push([b.classList.contains('def')?'改為攻擊表示':'改為守備表示',()=>act({a:'pos',uid:u})])}
  if(q?.kind==='respond'&&q.options.includes(u))I.push(['以高速發動',()=>act(u)]);pop(e,C,I,u)}
$('board').addEventListener('click',boardClick);$('board').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.k)boardClick(e)});
$('opBar').addEventListener('click',()=>{const q=mine();if(q?.kind==='battle'&&sel&&$('opBar').classList.contains('target'))act({a:'attack',uid:sel.uid,target:'face'})});
function openExtra(){const q=mine(),C=q?.kind==='main'?q.can.extra:[],m=modal(`<h2>額外牌組</h2><p class="meta">亮起的卡現在可以額外召喚。基底必須在之前的回合就在場上，召喚的當回合不能攻擊。</p><div class="pickset">${V.me.extra.map(u=>`<button data-e="${u.uid}" data-c="${esc(u.cid)}" class="${C.some(x=>x.uid===u.uid)?'on':''}">${cardHTML(db[u.cid])}</button>`).join('')||'沒有剩餘的卡'}</div>`);
  m.querySelectorAll('[data-e]').forEach(x=>x.onclick=e=>{const id=+x.dataset.e,y=C.find(z=>z.uid===id);pop(e,db[V.me.extra.find(u=>u.uid===id).cid],y?[['額外召喚',()=>{hideModal();sel={uid:y.uid,step:'base',bases:y.bases};render()}]]:[],id)})}
document.addEventListener('click',e=>{if(!e.target.closest('#pop'))$('pop').hidden=true});
/* 長按或按右鍵：隨時放大查看卡面，不影響目前的操作 */
const peekAt=t=>{const b=t.closest?.('#board [data-c],#myHand [data-c],#modal [data-c]');if(!b||!V||$('duel').hidden)return false;const d=b.dataset;pop(null,db[d.c],[],+(d.u??d.h??d.o??d.e??-1));return true};
document.addEventListener('contextmenu',e=>{if(e.target.closest?.('#duel,#modal')&&(!$('pop').hidden||peekAt(e.target)))e.preventDefault()});
let hold=0,mute=0;addEventListener('click',e=>{if(Date.now()<mute){mute=0;e.stopPropagation();e.preventDefault()}},true);
/* 拖曳攻擊：按住可以攻擊的角色，拖到目標上放開 */
let D=null;
function dragEnd(){if(!D)return;D.ghost?.remove();D.line?.remove();document.querySelectorAll('.aim').forEach(x=>x.classList.remove('aim'));D=null}
function aim(x,y){const t=document.elementFromPoint(x,y),T=D.targets,u=t?.closest('.unit');if(u)return T.includes(+u.dataset.u)?[+u.dataset.u,u]:null;return T.includes('face')&&t?.closest('#opBar,#opHand,.cell.op')?['face',$('opBar')]:null}
addEventListener('pointerdown',e=>{clearTimeout(hold);dragEnd();if(!e.isPrimary||e.button||!V||$('duel').hidden||!$('pop').hidden)return;const x=e.clientX,y=e.clientY,t=e.target;
  if(e.pointerType!=='mouse')hold=setTimeout(()=>{dragEnd();if($('pop').hidden&&t.isConnected&&peekAt(t))mute=Date.now()+900},450);
  const b=t.closest?.('#board .unit.drag'),q=mine(),a=b&&q?.kind==='battle'&&q.can.attack.find(z=>z.uid===+b.dataset.u);D={x,y,id:e.pointerId,b:a?b:null,uid:a?.uid,targets:a?.targets}});
addEventListener('pointermove',e=>{if(!D||e.pointerId!==D.id)return;const{clientX:x,clientY:y}=e;
  if(!D.on){if(Math.hypot(x-D.x,y-D.y)<9)return;clearTimeout(hold);if(!D.b)return D=null;
    const d=D;D=null;sel={uid:d.uid};render();D=d;D.on=true;const src=el(D.uid),r=src.getBoundingClientRect();D.cx=r.left+r.width/2;D.cy=r.top+r.height/2;
    D.line=document.createElementNS('http://www.w3.org/2000/svg','svg');D.line.id='aimLine';D.line.innerHTML='<line/><circle r="9"/>';
    D.ghost=src.cloneNode(true);D.ghost.className='unit ghost';D.ghost.removeAttribute('data-u');D.ghost.style.cssText=src.style.cssText+`;width:${src.offsetWidth}px;height:${src.offsetHeight}px;--c:${$('board').querySelector('.cell').offsetWidth}px`;document.body.append(D.line,D.ghost);FX.sound('click')}
  const h=aim(x,y);document.querySelectorAll('.aim').forEach(z=>z.classList.remove('aim'));h?.[1].classList.add('aim');D.line.classList.toggle('hit',!!h);
  const[l,c]=D.line.children;for(const[k,v]of Object.entries({x1:D.cx,y1:D.cy,x2:x,y2:y}))l.setAttribute(k,v);c.setAttribute('cx',x);c.setAttribute('cy',y);D.ghost.style.left=x+'px';D.ghost.style.top=y+'px'});
addEventListener('pointerup',e=>{clearTimeout(hold);if(!D||e.pointerId!==D.id)return;const d=D;if(!d.on)return dragEnd();mute=Date.now()+60;const h=aim(e.clientX,e.clientY);dragEnd();if(h)act({a:'attack',uid:d.uid,target:h[0]});else{sel=null;render()}});
addEventListener('pointercancel',()=>{clearTimeout(hold);if(D?.on){dragEnd();sel=null;render()}else dragEnd()});
let hov;const hover=e=>{const b=e.target.closest?.('[data-c]');if(b&&b.dataset.c!==hov&&!$('duel').hidden){hov=b.dataset.c;$('detail').innerHTML=fullHTML(db[hov])}};document.addEventListener('pointerover',hover);document.addEventListener('focusin',hover);
$('bBattle').onclick=()=>act({a:'battle'});$('bEnd').onclick=()=>act({a:'end'});
$('bQuit').onclick=()=>{if(tut){endTut();hideModal();mode=null;V=null;epoch++;show('home');return}const b=modal('<h2>要投降嗎？</h2><div class="row"><button class="big" data-y>投降</button></div>');b.querySelector('[data-y]').onclick=()=>{hideModal();send({t:'surrender'})}};
setInterval(()=>{if(mode==='net'&&V)$('timer').firstChild.style.transform=`scaleX(${Math.max(0,Math.min(1,(deadline-Date.now())/span))})`},250);
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(V&&!busy&&!$('duel').hidden)render()},150)});
/* ---------- 牌組編輯 ---------- */
let F={attr:'',kind:'',q:'',cost:new Set},cur=0,open=null;
$('filters').innerHTML=`<select id="fA" aria-label="屬性"><option value="">全部屬性</option>${Object.entries(ATTR).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><select id="fK" aria-label="種類"><option value="">全部種類</option>${Object.entries(KIND).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><input id="fQ" placeholder="搜尋卡名、效果或詞條" aria-label="搜尋"><div class="fc" role="group" aria-label="依費用篩選，可以選多個"><span>費用</span>${[...new Set(Object.values(db).filter(c=>c.kind!=='extra').map(c=>c.cost))].sort((a,b)=>a-b).map(n=>`<button data-n="${n}" aria-pressed="false">${n}</button>`).join('')}</div><span id="fN" role="status"></span>`;
$('filters').onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;const n=+b.dataset.n,on=!F.cost.has(n);on?F.cost.add(n):F.cost.delete(n);b.setAttribute('aria-pressed',on);pool();$('pool').scrollTop=0};
$('fA').onchange=e=>{F.attr=e.target.value;pool()};$('fK').onchange=e=>{F.kind=e.target.value;pool()};$('fQ').oninput=e=>{F.q=e.target.value.trim();pool()};
const cnt=(d,i)=>[...d.main,...d.extra].filter(x=>x===i).length;
function pool(){const d=getDeck(cur),L=Object.values(db).filter(c=>(!F.attr||c.attr===F.attr)&&(!F.kind||c.kind===F.kind)&&(!F.cost.size||c.kind!=='extra'&&F.cost.has(c.cost))&&(!F.q||(c.name+cardText(c).join('')+traits(c).join('')+(c.race||'')+(c.type||'')+(c.flavor||'')).includes(F.q)));
  $('fN').textContent=`${L.length} 張`;$('pool').innerHTML=L.map(c=>`<div class="pc" data-id="${esc(c.id)}"><button class="face" aria-label="查看 ${esc(c.name)}">${cardHTML(c)}</button><div class="qw">${qtyHTML(d,c)}</div></div>`).join('')||'<p>沒有符合的卡片</p>'}
function list(){const d=getDeck(cur),e=checkDeck(db,d),sec=(t,a)=>{const m=new Map;for(const i of a)m.set(i,(m.get(i)||0)+1);return`<h3>${t}（${a.length}）</h3>`+[...m].filter(([i])=>db[i]).sort((x,y)=>db[x[0]].cost-db[y[0]].cost).map(([i,n])=>`<button class="${db[i].attr}" data-r="${esc(i)}"><span>${db[i].kind==='extra'?'–':db[i].cost}　${esc(db[i].name)}</span><span>×${n}</span></button>`).join('')};
  $('dList').innerHTML=sec('主牌組 35–50',d.main)+sec('額外牌組 0–10',d.extra);$('dState').textContent=d.lock?'基礎牌組不能修改，請先複製':e||'可以使用';$('dState').className=e?'bad':'';$('dName').value=d.name;$('dName').disabled=!!d.lock;$('dDel').disabled=!!d.lock;
  $('dSel').innerHTML=all().map((x,i)=>`<option value="${i}" ${i===cur?'selected':''}>${esc(x.name)}</option>`).join('')}
const edit=()=>{open=null;pool();list();save()};
$('toDeck').onclick=()=>{cur=+$('deckSel').value||0;show('deck');edit()};$('dBack').onclick=()=>{fillSelects();$('deckSel').value=cur;store.set('deck',cur);show('home')};
$('dSel').onchange=e=>{cur=+e.target.value;edit()};$('dName').onchange=e=>{const d=getDeck(cur);if(!d.lock){d.name=e.target.value.trim()||'未命名';edit()}};
$('dNew').onclick=()=>{if(decks.length>=12)return modal('<h2>最多保存 12 副牌組</h2>');const d=getDeck(cur);decks.push({name:(d.name.replace('（基礎）','')+' 改').slice(0,16),main:[...d.main],extra:[...d.extra]});cur=all().length-1;edit()};
$('dDel').onclick=()=>{const b=modal(`<h2>刪除「${esc(getDeck(cur).name)}」？</h2><div class="row"><button class="big" data-y>刪除</button></div>`);b.querySelector('[data-y]').onclick=()=>{decks.splice(cur-base.length,1);cur=0;hideModal();edit()}};
$('dCode').onclick=()=>{const d=getDeck(cur),b=modal(`<h2>牌組代碼</h2><p>複製這段文字分享給朋友，或貼上別人的代碼再匯入。</p><textarea id="codeT" aria-label="牌組代碼">${esc(JSON.stringify({name:d.name,main:d.main,extra:d.extra}))}</textarea><div class="row"><button data-c>複製</button><button class="big" data-i>匯入成新牌組</button><span id="cs" role="status"></span></div>`);
  b.querySelector('[data-c]').onclick=()=>navigator.clipboard.writeText($('codeT').value).then(()=>$('cs').textContent='已複製',()=>{$('codeT').select();$('cs').textContent='請手動複製'});
  b.querySelector('[data-i]').onclick=()=>{try{const x=JSON.parse($('codeT').value),k={name:String(x.name||'匯入牌組').slice(0,16),main:x.main.filter(i=>Object.hasOwn(db,i)).slice(0,50),extra:x.extra.filter(i=>Object.hasOwn(db,i)).slice(0,10)};if(decks.length>=12)throw 0;decks.push(k);cur=all().length-1;hideModal();edit()}catch{$('cs').textContent='代碼無法讀取，或牌組已滿 12 副'}}};
/* 點卡面查看卡片；點右上角數字打開＋－ */
const lim=c=>c.kind==='extra'?{k:'extra',copies:RULE.extraCopies,max:RULE.extraMax,n:'額外牌組'}:{k:'main',copies:RULE.copies,max:RULE.main[1],n:'主牌組'};
const addErr=(d,c)=>{const l=lim(c);return d.lock?'基礎牌組不能修改，請先按「複製成新牌組」':cnt(d,c.id)>=l.copies?`同名卡最多放 ${l.copies} 張`:d[l.k].length>=l.max?`${l.n}最多 ${l.max} 張`:''};
const note=m=>{$('dState').textContent=m;$('dState').className='bad'};
const qtyHTML=(d,c)=>{const n=cnt(d,c.id);return c.id===open?`<div class="step" role="group" aria-label="${esc(c.name)} 的張數"><button data-d="-1" aria-label="移出牌組" aria-disabled="${!n}">－</button><output aria-live="polite">${n}</output><button data-d="1" aria-label="加入牌組" aria-disabled="${!!addErr(d,c)}">＋</button></div>`:`<button class="qty${n?'':' zero'}" data-q aria-label="${esc(c.name)}：牌組內 ${n} 張，調整張數">${n}</button>`};
const cell=i=>[...$('pool').children].find(x=>x.dataset.id===i);
const qty=i=>{const b=cell(i);if(b)b.querySelector('.qw').innerHTML=qtyHTML(getDeck(cur),db[i])};
const setOpen=i=>{const o=open;open=i;if(o&&o!==i)qty(o);if(i)qty(i)};
$('pool').onclick=e=>{const b=e.target.closest('[data-id]');if(!b)return;const c=db[b.dataset.id],d=getDeck(cur),s=e.target.closest('[data-d]');
  if(s){const v=+s.dataset.d,a=d[lim(c).k],m=v>0?addErr(d,c):cnt(d,c.id)?'':'牌組裡沒有這張卡';if(m)return note(m);if(v>0)a.push(c.id);else a.splice(a.lastIndexOf(c.id),1);FX.sound('draw');qty(c.id);list();save();b.querySelector(`[data-d="${v}"]`).focus();return}
  if(e.target.closest('[data-q]')){if(d.lock)return note(addErr(d,c));setOpen(c.id);b.querySelector('[data-d="1"]').focus();return}
  if(e.target.closest('.qw'))return;setOpen(null);inspect(c)};
document.addEventListener('click',e=>{if(open&&e.target.isConnected&&!e.target.closest('.qw'))setOpen(null)});
$('pool').addEventListener('keydown',e=>{if(e.key==='Escape'&&open){const i=open;setOpen(null);cell(i)?.querySelector('[data-q]').focus()}});
$('pool').oncontextmenu=e=>{const b=e.target.closest('[data-id]');if(b){e.preventDefault();inspect(db[b.dataset.id])}};
$('dList').onclick=e=>{const b=e.target.closest('[data-r]');if(!b)return;const d=getDeck(cur),c=db[b.dataset.r];if(d.lock)return inspect(c);const a=d[c.kind==='extra'?'extra':'main'];a.splice(a.indexOf(c.id),1);const y=$('pool').scrollTop;edit();$('pool').scrollTop=y};
/* 帳號：登入後改用帳號的名稱、頭像與牌組；遊客資料保留在這台裝置 */
const guest=()=>store.get('decks',[]).filter(d=>d&&d.name&&!checkShape(d));
if(!conf.solo)await initAccount({modal,hideModal,esc,faceHTML,guestDecks:guest,sound:FX.sound,change(why){
  decks=acct.me?acct.me.decks.filter(d=>d&&d.name&&!checkShape(d)).map(d=>({...d,main:d.main.filter(i=>Object.hasOwn(db,i)),extra:d.extra.filter(i=>Object.hasOwn(db,i))})):guest();
  $('nickL').hidden=!!acct.me;if(why!=='profile'){$('deckSel').value='';fillSelects()}if(why!=='load'&&ws&&!V){const w=ws;ws=null;w.onclose=null;w.close();cancelBtn(false)}}});
if(!conf.solo&&token&&url())connect(()=>{if(mode!=='net')net('')});
window.__cw={get v(){return V},get busy(){return busy},act,render};
