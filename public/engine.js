// 《交錯之風》規則引擎：瀏覽器與伺服器共用。所有規則判定都在這裡。
export const ADV={red:'yellow',yellow:'green',green:'blue',blue:'red'};
export const ATTR={red:'紅',yellow:'黃',green:'綠',blue:'藍'};
export const KIND={char:'角色',skill:'技能',counter:'反擊',extra:'額外角色'};
export const RULE={life:30,capMax:20,handMax:8,main:[35,50],extraMax:10,copies:3,extraCopies:2,overNeed:2};
export const KW={shield:'護盾',resist:'抗性',stealth:'潛行',union:'聯合',fight:'格鬥',chase:'追打',quick:'高速',pierce:'貫穿',raid:'奇襲'};
const NUMKW=new Set(['shield','resist','stealth']);
const OPKW={destroy:'破壞',seal:'侵入',bind:'障礙',search:'檢索',visit:'訪問',over:'過載',heal:'檢修',void:'無效',mend:'檢修'};
export const kwText=(k,n)=>KW[k]+(NUMKW.has(k)?' '+n:'');

/* ---------- 卡片文字：由效果資料自動產生，文字與實際效果永遠一致 ---------- */
const TO={self:'此卡',opp:'1 名對手角色',ally:'1 名我方角色',other:'1 名其他我方角色',allOpp:'所有對手角色',allAlly:'所有我方角色',adjAlly:'相鄰的我方角色',colOpp:'同縱列的對手角色',attacker:'攻擊的角色',allBoth:'雙方場上所有角色',any:'場上任意 1 張卡'};
export function filterText(f={}){
  return (f.notField?`「${f.notField}」以外的`:'')+(f.not?`「${f.not}」以外的`:'')+(f.attr?ATTR[f.attr]+'色':'')+(f.field?`「${f.field}」`:'')+(f.race||'')+(f.type||'')+(f.maxCost!=null?`費用 ${f.maxCost} 以下的`:'')+(f.minCost?`費用 ${f.minCost} 以上的`:'')+(f.kw?`持有${KW[f.kw]}的`:'')+(f.minLife?`生命 ${f.minLife} 以上的`:'')+(f.maxHp?`剩餘生命 ${f.maxHp} 以下的`:'')+(f.kind?KIND[f.kind]:'角色')+'卡';
}
function opText(o){
  const w=o.filter&&filterText(o.filter).slice(0,-1),n=o.n,t=w&&o.to==='allBoth'?'雙方場上所有'+w:w&&o.to==='allAlly'?'所有我方'+w:w&&{opp:1,allOpp:1}[o.to]?(o.to==='opp'?' 1 名':'所有')+w.replace(/角色$/,'對手角色'):w&&o.to==='ally'?' 1 名我方'+w:(TO[o.to]||'').replace(/^1/,' 1')+(w&&o.to?`（${w}）`:'');
  switch(o.op){
    case 'dmg':return `對${t}造成 ${n} 點傷害`;
    case 'destroy':return `破壞${n>1?t.replace('1',n):t}`;
    case 'raise':return `將墓地 1 張${filterText(o.filter)}以守備表示召喚到場上，不觸發登場`;
    case 'heal':return `對${t}檢修 ${n}`;
    case 'atk':return `${t}攻擊力 ${n>0?'+':''}${n}`;
    case 'kw':return `賦予${t}「${kwText(o.kw,n)}」`;
    case 'seal':return `對${t}施加侵入 ${n}`;
    case 'bind':return `對${t}施加障礙 ${n}`;
    case 'void':return `使${t}無效`;
    case 'move':return `移動${t}到同區的空格`;
    case 'bounce':return `將${t}送回手牌`;
    case 'return':return `${o.may?'可以':''}將${t}送回牌組並洗牌`;
    case 'recycle':return `將墓地 ${n||1} 張${filterText(o.filter)}送回牌組並洗牌`;
    case 'mend':return `${t}檢修 ${n}，生命已滿的改為獲得護盾 1（最多到 1）`;
    case 'pos':return `變更${t}的表示形式`;
    case 'face':return `對對手玩家造成 ${n} 點傷害`;
    case 'gain':return `回復我方玩家 ${n} 點生命`;
    case 'draw':return `抽 ${n} 張牌`;
    case 'search':return `檢索 1 張${filterText(o.filter)}`;
    case 'visit':return `訪問 ${n}`;
    case 'over':return `過載 ${n}（需 ${RULE.overNeed} 名綠色角色）`;
    case 'cost':return `回復 ${n} 點費用`;
    case 'mill':return `將牌組頂 ${n} 張送入墓地`;
    case 'revive':return `將墓地 1 張${filterText(o.filter)}加入手牌`;
    case 'discard':return `對手隨機捨棄 ${n} 張手牌`;
    case 'neg':return '使該行動無效';
    case 'toDeck':return `${o.may?'可以':''}將此卡送回牌組並洗牌`;
  }return '';
}
const condText=c=>({grave:`我方墓地有 ${c.n} 張以上的卡`,allies:`我方場上有 ${c.n} 名以上的角色`,opps:`對手場上有 ${c.n} 名以上的角色`,field:`我方場上有「${c.field}」角色`,life:`我方生命 ${c.n} 以下`,cap:`我方費用上限 ${c.n} 以上`,layer:'此卡有疊層',summons:`對手本回合已召喚 ${c.n} 名以上的角色`}[c.c]);
const WHEN={summon:'登場',act:'發動',death:'亡語',start:'我方回合開始',end:'我方回合結束'};
const ON={attack:'宣言攻擊',summon:'召喚角色',extra:'進行額外召喚',skill:'使用技能',effect:'發動效果',counter:'發動反擊卡'};
export function cardText(c){
  const L=[];
  if(c.trigger)L.push(`［條件］${c.trigger.by==='self'?'我方':'對手'}${c.trigger.on.length>=5?'進行行動':c.trigger.on.map(x=>ON[x]).join('或').replace(/或(?=.*或)/g,'、')}時。`);
  if(c.cond)L.push('［條件］'+c.cond.map(condText).join('，且')+'。');
  if(c.base)L.push(`［條件］疊在 1 張我方${filterText(c.base)}上。`);
  if(c.pay)L.push('［代價］'+[c.pay.discard&&`捨棄 ${c.pay.discard} 張手牌`,c.pay.life&&`失去 ${c.pay.life} 點生命`,c.pay.cost&&`支付 ${c.pay.cost} 點費用`].filter(Boolean).join('，')+'。');
  for(const e of c.effects||[]){
    const head=(c.turns?`［持續 ${c.turns} 回合］`:'')+(e.when==='play'?'':`［${WHEN[e.when]}${e.once?'・同名卡每回合 1 次':''}］`);
    L.push(head+(e.by==='effect'?'被效果破壞時，':'')+(e.cond?e.cond.map(condText).join('，且')+'時，':'')+(e.layer?'將 1 張疊層送入墓地，':'')+e.ops.map(opText).join('，並')+'。');
  }
  if(c.aura)L.push(`［持續］${c.aura.to==='adjAlly'?'相鄰的我方角色':'其他我方角色'}攻擊力 +${c.aura.n}。`);
  return L;
}
export function traits(c){
  const r=Object.entries(c.kw||{}).map(([k,n])=>kwText(k,n));
  for(const e of c.effects||[]){ if(e.when==='death')r.push('亡語'); for(const o of e.ops)if(OPKW[o.op]){r.push(OPKW[o.op]);if(o.op==='mend')r.push('護盾')} }
  if(c.persist)r.push('持續'); return [...new Set(r)];
}
/* ---------- 牌組檢查 ---------- */
export function checkDeck(db,d){
  if(!d||!Array.isArray(d.main)||!Array.isArray(d.extra)||d.main.length>60||d.extra.length>20)return '牌組格式錯誤';
  const cnt={};
  for(const id of [...d.main,...d.extra]){ if(typeof id!=='string'||!Object.hasOwn(db,id))return '含有不存在的卡片'; cnt[id]=(cnt[id]||0)+1; }
  if(d.main.some(i=>db[i].kind==='extra')||d.extra.some(i=>db[i].kind!=='extra'))return '額外角色卡只能放在額外牌組';
  if(d.main.length<RULE.main[0]||d.main.length>RULE.main[1])return `主牌組須為 ${RULE.main[0]}–${RULE.main[1]} 張（目前 ${d.main.length}）`;
  if(d.extra.length>RULE.extraMax)return `額外牌組最多 ${RULE.extraMax} 張`;
  for(const i in cnt)if(cnt[i]>(db[i].kind==='extra'?RULE.extraCopies:RULE.copies))return `「${db[i].name}」超過張數上限`;
  return null;
}
export const match=(c,f={})=>(!f.notField||!c.name.includes(f.notField))&&(!f.not||c.name!==f.not)&&(!f.attr||c.attr===f.attr)&&(!f.field||c.name.includes(f.field))&&(!f.race||c.race===f.race)&&(!f.type||c.type===f.type)&&(f.maxCost==null||(c.kind!=='extra'&&c.cost<=f.maxCost))&&(!f.minCost||c.cost>=f.minCost)&&(!f.kw||!!(c.kw&&c.kw[f.kw]))&&(!f.minLife||(c.life||0)>=f.minLife)&&(f.kind?c.kind===f.kind:(c.kind==='char'||c.kind==='extra'));
function rngOf(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

export class Game{
  constructor(db,decks,names=['玩家 1','玩家 2'],seed=Math.random()*2**31,rig=null){
    this.rig=rig; // 教學用：固定先攻、牌序與生命，並略過更換手牌
    this.db=db;this.rng=rngOf(seed);this.uid=1;this.ev=[];this.queue=[];this.turn=0;this.winner=null;this.reason='';this.phase='setup';this.log=[];
    this.first=rig?rig.first:this.rng()<.5?0:1;this.active=this.first;
    this.P=decks.map((d,i)=>({name:names[i],life:rig?rig.life[i]:RULE.life,cap:0,cost:0,hand:[],deck:rig?d.main.map(c=>this.mk(c,i)).reverse():this.shuffle(d.main.map(c=>this.mk(c,i))),extra:d.extra.map(c=>this.mk(c,i)),grave:[],chars:Array(6).fill(null),ex:Array(3).fill(null),skills:Array(4).fill(null),exUsed:false}));
    this.pending=null;this.gen=this.run();this.step();
  }
  get over(){return this.winner!==null}
  mk(cid,owner){return{uid:this.uid++,cid,owner}}
  c(u){return this.db[u.cid]}
  shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(this.rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
  emit(t,d={}){this.ev.push({t,...d})}
  say(s){this.log.push(s);if(this.log.length>120)this.log.shift()}
  step(v){const r=this.gen.next(v);this.pending=r.done?null:r.value}
  end(w,why){if(!this.over){this.winner=w;this.reason=why;this.emit('over',{w,why});this.say(why)}}
  surrender(p){this.end(1-p,`${this.P[p].name} 投降`);this.pending=null}
  /* 外部輸入：驗證後才推進 */
  submit(p,a){
    const q=this.pending;if(!q||this.over||q.player!==p)return '現在不是你的操作時機';
    const e=this.bad(q,a);if(e)return e;
    this.step(a);if(this.over)this.pending=null;return null;
  }
  bad(q,a){
    if(q.kind==='mulligan'||q.kind==='choose'){
      if(!Array.isArray(a)||new Set(a).size!==a.length||a.some(x=>!q.options.includes(x)))return '選擇無效';
      return a.length<q.min||a.length>q.max?'選擇數量不符':null;
    }
    if(q.kind==='respond')return a===null||q.options.includes(a)?null:'不能發動這張卡';
    if(!a||typeof a!=='object')return '操作無效';
    const o=q.can;
    if(a.a==='end')return null;
    if(q.kind==='battle'){const x=a.a==='attack'&&o.attack.find(x=>x.uid===a.uid);return x&&x.targets.includes(a.target)?null:'不能這樣攻擊'}
    const P=this.P[p2(q)];
    if(a.a==='battle')return o.battle?null:'現在不能進入戰鬥階段';
    if(a.a==='summon')return o.summon.includes(a.uid)&&Number.isInteger(a.slot)&&P.chars[a.slot]===null&&['atk','def'].includes(a.pos)?null:'不能這樣召喚';
    if(a.a==='skill')return o.skill.includes(a.uid)?null:'不能使用這張技能';
    if(a.a==='act')return o.act.includes(a.uid)?null:'不能發動效果';
    if(a.a==='pos')return o.pos.includes(a.uid)?null:'不能變更表示形式';
    if(a.a==='extra'){const x=o.extra.find(x=>x.uid===a.uid);return x&&x.bases.includes(a.base)&&Number.isInteger(a.slot)&&P.ex[a.slot]===null?null:'不能這樣額外召喚'}
    return '未知操作';
    function p2(q){return q.player}
  }
  timeout(){const q=this.pending;if(!q)return;const a=q.kind==='mulligan'?[]:q.kind==='choose'?q.options.slice(0,q.min):q.kind==='respond'?null:{a:'end'};this.submit(q.player,a)}
  /* ---------- 查詢 ---------- */
  units(p){return[...this.P[p].chars,...this.P[p].ex].filter(Boolean)}
  /* 過載：我方場上要有 2 名以上綠色角色（剛登場的自己也算） */
  overOk(p){return this.units(p).filter(u=>this.c(u).attr==='green').length>=RULE.overNeed}
  find(uid){for(const p of[0,1])for(const z of['chars','ex','skills']){const i=this.P[p][z].findIndex(x=>x&&x.uid===uid);if(i>=0)return{p,z,i,u:this.P[p][z][i]}}return null}
  kw(u,k){return u.void?0:(u.kw?.[k]||0)}
  cell(l){return l.z==='chars'?[l.p?5-l.i:l.i,l.p?0:2]:[l.p?2-l.i:3+l.i,1]}
  adj(a,b){const x=this.cell(a),y=this.cell(b);return Math.abs(x[0]-y[0])+Math.abs(x[1]-y[1])===1}
  atk(u){
    let v=(this.c(u).atk||0)+(u.am||0);const l=this.find(u.uid);
    if(l){for(const s of this.units(l.p)){const r=this.c(s).aura;if(r&&!s.void&&s!==u&&(r.to!=='adjAlly'||this.adj(l,this.find(s.uid))))v+=r.n}
      for(const s of this.P[l.p].skills)if(s&&this.c(s).aura)v+=this.c(s).aura.n}
    return Math.max(0,v)}
  hp(u){return this.c(u).life-(u.dmg||0)}
  targetable(u,by){return this.find(u.uid).p===by||!this.kw(u,'stealth')}
  cond(p,cs){return(cs||[]).every(c=>{const P=this.P[p];return c.c==='grave'?P.grave.length>=c.n:c.c==='allies'?this.units(p).length>=c.n:c.c==='opps'?this.units(1-p).length>=c.n:c.c==='field'?this.units(p).some(u=>this.c(u).name.includes(c.field)):c.c==='life'?P.life<=c.n:c.c==='summons'?(this.P[1-p].summons||0)>=c.n:c.c==='cap'?P.cap>=c.n:true})}
  cands(o,p,src,att){
    const S=src&&this.find(src.uid),ok=u=>!o.filter||match(this.c(u),o.filter)&&(!o.filter.maxHp||this.hp(u)<=o.filter.maxHp);let r=[];
    switch(o.to){
      case 'self':r=S?[S.u]:[];break;
      case 'opp':r=this.units(1-p).filter(u=>this.targetable(u,p));break;
      case 'ally':r=this.units(p);break;
      case 'other':r=this.units(p).filter(u=>u!==src);break;
      case 'allOpp':r=this.units(1-p);break;
      case 'allAlly':r=this.units(p);break;
      case 'any':r=[1-p,p].flatMap(q=>[...this.units(q),...this.P[q].skills.filter(Boolean)]);break;
      case 'allBoth':r=[...this.units(p),...this.units(1-p)];break;
      case 'adjAlly':r=S?this.units(p).filter(u=>this.adj(S,this.find(u.uid))):[];break;
      case 'colOpp':r=S?this.units(1-p).filter(u=>this.cell(S)[0]===this.cell(this.find(u.uid))[0]):[];break;
      case 'attacker':{const l=att&&this.find(att);r=l?[l.u]:[];break}
    }
    r=r.filter(ok);if(o.op==='heal')r=r.filter(u=>u.dmg>0);if(o.op==='move')r=r.filter(u=>{const l=this.find(u.uid);return this.P[l.p][l.z].includes(null)});
    return r}
  usable(p,ops,src,att){ // 至少有一項處理能生效才可發動
    return ops.some(o=>o.to?this.cands(o,p,src,att).length>0:o.op==='search'?this.P[p].deck.some(x=>match(this.c(x),o.filter)):o.op==='revive'||o.op==='recycle'?this.P[p].grave.some(x=>match(this.c(x),o.filter)):o.op==='raise'?this.P[p].chars.includes(null)&&this.P[p].grave.some(x=>match(this.c(x),o.filter)):o.op==='over'?this.P[p].cap<RULE.capMax&&this.overOk(p):['draw','visit','mill'].includes(o.op)?this.P[p].deck.length>0:o.op==='discard'?this.P[1-p].hand.length>0:true)}
  actEff(u){return(this.c(u).effects||[]).find(e=>e.when==='act')}
  canAct(p,u,att){const e=this.actEff(u);return!!e&&!u.void&&!u.seal&&!u.used&&u.pos!=='def'&&(this.c(u).ecost||0)<=this.P[p].cost&&(!e.layer||u.layers.length>0)&&this.cond(p,e.cond)&&this.usable(p,e.ops,u,att)}
  canAttack(u){return u.pos==='atk'&&!u.bind&&u.since!==this.turn}
  faceOpen(p){return!this.units(1-p).some(u=>!this.kw(u,'stealth'))}
  targetsOf(p,u){const t=this.units(1-p).filter(x=>!this.kw(x,'stealth')).map(x=>x.uid);if(this.faceOpen(p)||this.kw(u,'raid'))t.push('face');return t}
  mainCan(p){
    const P=this.P[p],cost=u=>this.c(u).cost<=P.cost;
    return{
      summon:P.chars.includes(null)?P.hand.filter(u=>this.c(u).kind==='char'&&cost(u)).map(u=>u.uid):[],
      skill:P.skills.includes(null)?P.hand.filter(u=>this.c(u).kind==='skill'&&cost(u)&&this.cond(p,this.c(u).cond)&&(this.c(u).persist||this.usable(p,this.c(u).effects.find(e=>e.when==='play').ops,null))).map(u=>u.uid):[],
      act:[...this.units(p),...P.skills.filter(Boolean)].filter(u=>this.canAct(p,u)).map(u=>u.uid),
      pos:this.units(p).filter(u=>u.since!==this.turn&&!u.turned&&!u.hits).map(u=>u.uid),
      extra:P.exUsed||!P.ex.includes(null)?[]:P.extra.map(x=>({uid:x.uid,bases:this.exPay(p,x)?P.chars.filter(b=>b&&b.since!==this.turn&&match(this.c(b),this.c(x).base)).map(b=>b.uid):[]})).filter(x=>x.bases.length),
      battle:this.turn>1&&this.units(p).some(u=>this.canAttack(u)&&this.targetsOf(p,u).length)}}
  exPay(p,x){const a=this.c(x).pay||{},P=this.P[p];return P.hand.length>=(a.discard||0)&&P.life>(a.life||0)&&P.cost>=(a.cost||0)}
  /* ---------- 流程 ---------- */
  *ask(player,kind,d={}){return yield{player,kind,...d}}
  *choose(p,options,min,max,prompt,good=false){if(options.length<min)min=options.length;if(!options.length)return[];if(min===max&&options.length===min)return options;return yield*this.ask(p,'choose',{options,min,max:Math.min(max,options.length),prompt,good})}
  draw(p,n){for(let i=0;i<n&&!this.over;i++){const u=this.P[p].deck.pop();if(!u)return this.end(1-p,`${this.P[p].name} 的牌組已空`);this.P[p].hand.push(u);this.emit('draw',{p,uid:u.uid,cid:u.cid,priv:p})}}
  *run(){
    this.draw(this.first,5);this.draw(1-this.first,6);
    if(!this.rig)for(const p of[this.first,1-this.first]){
      const P=this.P[p],a=yield*this.ask(p,'mulligan',{options:P.hand.map(u=>u.uid),min:0,max:P.hand.length,prompt:'選擇要更換的手牌'});
      if(a.length){P.deck.push(...P.hand.filter(u=>a.includes(u.uid)));P.hand=P.hand.filter(u=>!a.includes(u.uid));this.shuffle(P.deck);this.draw(p,a.length)}
    }
    while(!this.over){yield*this.playTurn(this.active);this.active=1-this.active}
  }
  *playTurn(p){
    const P=this.P[p];this.turn++;this.phase='prep';P.cap=Math.min(RULE.capMax,P.cap+1);P.cost=P.cap;P.exUsed=false;this.P[0].summons=this.P[1].summons=0;
    for(const u of[...this.units(p),...P.skills.filter(Boolean)]){u.hits=0;u.used=false;u.turned=false;u.joined=false}
    for(const u of[...this.units(1-p),...this.P[1-p].skills.filter(Boolean)])u.used=false;
    this.emit('turn',{p,n:this.turn});this.say(`— 第 ${this.turn} 回合：${P.name} —`);
    if(this.turn>1)this.draw(p,1);if(this.over)return;
    this.trigAll(p,'start');yield*this.flush();if(this.over)return;
    P.skills.forEach((u,i)=>{if(u&&u.left&&--u.left===0){P.skills[i]=null;P.grave.push({uid:u.uid,cid:u.cid,owner:u.owner});this.say(`「${this.c(u).name}」的持續回合結束`)}});
    this.phase='main';let go=false;
    while(!this.over){
      const a=yield*this.ask(p,'main',{can:this.mainCan(p)});
      if(a.a==='end')break;if(a.a==='battle'){go=true;break}
      yield*this.doMain(p,a)}
    if(go&&!this.over){this.phase='battle';this.emit('phase',{p,ph:'battle'});
      while(!this.over){
        const at=this.units(p).filter(u=>this.canAttack(u)&&(u.hits||0)<(this.kw(u,'chase')?2:1)).map(u=>({uid:u.uid,targets:this.targetsOf(p,u)})).filter(x=>x.targets.length);
        if(!at.length)break;
        const a=yield*this.ask(p,'battle',{can:{attack:at}});if(a.a==='end')break;
        yield*this.attack(p,this.find(a.uid).u,a.target)}}
    if(this.over)return;
    this.phase='end';this.trigAll(p,'end');yield*this.flush();if(this.over)return;
    if(P.hand.length>RULE.handMax){const n=P.hand.length-RULE.handMax,a=yield*this.choose(p,P.hand.map(u=>u.uid),n,n,`手牌超過 ${RULE.handMax} 張，捨棄 ${n} 張`);this.toss(p,a)}
    for(const u of[...this.units(p),...P.skills.filter(Boolean)]){if(u.seal)u.seal--;if(u.bind)u.bind--}
    for(const u of this.units(1-p))if(u.kw.stealth)u.kw.stealth--;
  }
  toss(p,ids){const P=this.P[p];for(const i of ids){const k=P.hand.findIndex(u=>u.uid===i);if(k>=0)P.grave.push(...P.hand.splice(k,1))}}
  enter(u,pos){Object.assign(u,{dmg:0,am:0,kw:{...(this.c(u).kw||{})},void:false,seal:0,bind:0,pos,since:this.turn,hits:0,used:false,turned:false,joined:false,layers:[],left:this.c(u).turns||0})}
  *doMain(p,a){
    const P=this.P[p];
    const take=()=>{const u=P.hand.splice(P.hand.findIndex(x=>x.uid===a.uid),1)[0];P.cost-=this.c(u).cost;return u};
    if(a.a==='summon'){
      const u=take();this.say(`${P.name} 召喚「${this.c(u).name}」`);
      if(!(yield*this.act('summon',p,{cid:u.cid}))){P.grave.push(u);return}
      this.enter(u,a.pos);const s=P.chars[a.slot]===null?a.slot:P.chars.indexOf(null);P.chars[s]=u;P.summons++;
      this.emit('summon',{p,uid:u.uid,cid:u.cid});this.trig(u,'summon',p);yield*this.flush();
    }else if(a.a==='skill'){
      const u=take(),c=this.c(u),s=P.skills.indexOf(null);this.enter(u,'atk');P.skills[s]=u;
      this.say(`${P.name} 使用技能「${c.name}」`);this.emit('cast',{p,uid:u.uid,cid:u.cid});
      const ok=yield*this.act('skill',p,{cid:u.cid,uid:u.uid});
      if(ok&&!this.over){const e=(c.effects||[]).find(e=>e.when==='play');if(e)yield*this.ops({p,src:u,name:c.name},e.ops)}
      if((!ok||!c.persist)&&P.skills[s]===u){P.skills[s]=null;P.grave.push(u)}
      yield*this.flush();
    }else if(a.a==='act')yield*this.activate(p,this.find(a.uid).u);
    else if(a.a==='pos'){const u=this.find(a.uid).u;u.pos=u.pos==='atk'?'def':'atk';u.turned=true;this.emit('pos',{uid:u.uid})}
    else if(a.a==='extra'){
      const x=P.extra.find(u=>u.uid===a.uid),c=this.c(x),pay=c.pay||{};
      if(pay.discard)this.toss(p,yield*this.choose(p,P.hand.map(u=>u.uid),pay.discard,pay.discard,`捨棄 ${pay.discard} 張手牌作為代價`));
      P.life-=pay.life||0;P.cost-=pay.cost||0;P.exUsed=true;P.extra.splice(P.extra.indexOf(x),1);
      this.say(`${P.name} 額外召喚「${c.name}」`);
      const ok=yield*this.act('extra',p,{cid:x.cid}),b=this.find(a.base);
      if(!ok||!b||P.ex[a.slot]!==null){P.grave.push(x);return}
      this.enter(x,b.u.pos);x.turned=b.u.turned;x.layers=[...b.u.layers,{uid:b.u.uid,cid:b.u.cid,owner:b.u.owner}];
      P.chars[b.i]=null;P.ex[a.slot]=x;P.summons++;this.emit('summon',{p,uid:x.uid,cid:x.cid,ex:true});this.trig(x,'summon',p);yield*this.flush();
    }
  }
  *activate(p,u){
    const c=this.c(u),e=this.actEff(u),P=this.P[p];P.cost-=c.ecost||0;u.used=true;
    if(e.layer)P.grave.push(u.layers.pop());
    this.say(`${P.name} 發動「${c.name}」的效果`);this.emit('effect',{p,uid:u.uid,cid:u.cid});
    if((yield*this.act('effect',p,{uid:u.uid,cid:u.cid}))&&!this.over)yield*this.ops({p,src:u,name:c.name},e.ops);
    yield*this.flush();
  }
  responses(q,ch){
    const P=this.P[q],base=ch[0],last=ch[ch.length-1],r=[];
    for(const h of P.hand){const c=this.c(h);if(c.kind!=='counter'||c.cost>P.cost)continue;const t=c.trigger;
      const hit=t.on.includes('counter')&&last.kind==='counter'&&last.p!==q?last:t.on.includes(base.kind)&&(t.by==='self')===(base.p===q)?base:null;
      if(hit&&this.cond(q,c.cond)&&this.usable(q,c.effects[0].ops,null,base.kind==='attack'?base.uid:null))r.push(h.uid)}
    if(base.p!==q||ch.length>1)for(const u of[...this.units(q),...P.skills.filter(Boolean)])if(this.kw(u,'quick')&&u.uid!==base.uid&&this.canAct(q,u))r.push(u.uid);
    return r}
  *act(kind,p,info){
    const ch=[{kind,p,neg:false,...info}],used=[false,false];let q=1-p,pass=0;
    while(pass<2&&!this.over){
      const o=used[q]?[]:this.responses(q,ch);let a=null;
      if(o.length)a=yield*this.ask(q,'respond',{options:o,about:{kind:ch[ch.length-1].kind,cid:ch[ch.length-1].cid,p:ch[ch.length-1].p}});
      if(a==null)pass++;
      else{pass=0;used[q]=true;const P=this.P[q],i=P.hand.findIndex(u=>u.uid===a),last=ch[ch.length-1];
        if(i>=0){const u=P.hand.splice(i,1)[0],c=this.c(u);P.cost-=c.cost;this.say(`${P.name} 發動反擊「${c.name}」`);this.emit('counter',{p:q,cid:u.cid});
          ch.push({kind:'counter',p:q,neg:false,cid:u.cid,card:u,ops:c.effects[0].ops,vs:c.trigger.on.includes('counter')&&last.kind==='counter'&&last.p!==q?last:ch[0]})}
        else{const u=this.find(a).u,c=this.c(u),e=this.actEff(u);P.cost-=c.ecost||0;u.used=true;if(e.layer)P.grave.push(u.layers.pop());
          this.say(`${P.name} 以高速發動「${c.name}」`);this.emit('effect',{p:q,uid:u.uid,cid:u.cid});ch.push({kind:'effect',p:q,neg:false,cid:u.cid,src:u,ops:e.ops,vs:ch[0]})}}
      q=1-q}
    for(let i=ch.length-1;i>0&&!this.over;i--){const l=ch[i];
      if(!l.neg)yield*this.ops({p:l.p,src:l.src||null,vs:l.vs,att:ch[0].kind==='attack'?ch[0].uid:null,name:this.db[l.cid].name},l.ops);
      if(l.card){this.P[l.p].grave.push(l.card)}}
    if(ch.length>1)yield*this.flush();
    if(ch[0].neg){this.say('該行動被無效');this.emit('negate',{uid:ch[0].uid})}
    return!ch[0].neg&&!this.over}
  /* ---------- 觸發效果 ---------- */
  trig(u,when,p,cause){if(u.void||u.seal)return;for(const e of this.c(u).effects||[])if(e.when===when&&(!e.by||e.by===cause)&&this.cond(p,e.cond)){
    /* once：同名卡的這個效果每回合只觸發 1 次 */
    if(e.once){const k=p+u.cid+when;if(this.onceT!==this.turn){this.onceT=this.turn;this.onceK=new Set}if(this.onceK.has(k))continue;this.onceK.add(k)}
    this.queue.push({p,u,e})}}
  trigAll(p,when){for(const u of[...this.units(p),...this.P[p].skills.filter(Boolean)])this.trig(u,when,p)}
  *flush(){let guard=0;while(this.queue.length&&!this.over&&guard++<200){
    this.queue.sort((a,b)=>(a.p===this.active?0:1)-(b.p===this.active?0:1));const{p,u,e}=this.queue.shift();
    if(!this.usable(p,e.ops,u))continue;
    this.emit('effect',{p,uid:u.uid,cid:u.cid,dead:e.when==='death'});this.say(`「${this.c(u).name}」的${WHEN[e.when]}效果`);yield*this.ops({p,src:u,name:this.c(u).name},e.ops)}}
  kill(u,cause){const l=this.find(u.uid);if(!l)return;this.P[l.p][l.z][l.i]=null;this.P[u.owner].grave.push({uid:u.uid,cid:u.cid,owner:u.owner},...u.layers);
    this.emit('destroy',{uid:u.uid,cid:u.cid});this.say(`「${this.c(u).name}」送入墓地`);this.trig(u,'death',l.p,cause)}
  hurt(u,n,cause){n=Math.max(0,n);u.dmg+=n;this.emit('damage',{uid:u.uid,n});if(this.hp(u)<=0)this.kill(u,cause)}
  faceHit(p,n){this.P[p].life-=n;this.emit('face',{p,n});if(this.P[p].life<=0)this.end(1-p,`${this.P[p].name} 的生命歸零`)}
  /* ---------- 效果處理 ---------- */
  *ops(x,list){
    const{p,src}=x,P=this.P[p];
    for(const o of list){
      if(this.over)return;let T=[];
      if(o.to){T=this.cands(o,p,src,x.att);
        if(['opp','ally','other'].includes(o.to)&&T.length>(o.n>1&&o.op==='destroy'?o.n:1)){const k=o.op==='destroy'&&o.n||1,good=['heal','kw'].includes(o.op)||(o.op==='atk'&&o.n>0);const a=yield*this.choose(p,T.map(u=>u.uid),k,k,`「${x.name}」：${opText(o)}`,good);T=T.filter(u=>a.includes(u.uid))}}
      /* 可以選擇不做的處理：不選就停止這個效果剩下的部分 */
      if(o.to==='any'){const a=yield*this.choose(p,T.map(u=>u.uid),o.may?0:1,1,`「${x.name}」：${opText(o)}`,false);T=T.filter(u=>a.includes(u.uid));if(!T.length)break}
      switch(o.op){
        case 'dmg':for(const u of T){const r=this.kw(u,'resist');this.hurt(u,o.n-r,'effect')}break;
        case 'destroy':for(const u of T){if(this.kw(u,'resist')){u.kw.resist--;this.emit('guard',{uid:u.uid})}else this.kill(u,'effect')}break;
        case 'heal':for(const u of T){u.dmg=Math.max(0,u.dmg-o.n);this.emit('heal',{uid:u.uid,n:o.n})}break;
        case 'atk':for(const u of T){u.am+=o.n;this.emit('buff',{uid:u.uid,n:o.n})}break;
        case 'kw':for(const u of T){u.kw[o.kw]=NUMKW.has(o.kw)?(u.kw[o.kw]||0)+(o.n||1):1;this.emit('buff',{uid:u.uid})}break;
        case 'seal':case 'bind':for(const u of T){u[o.op]=Math.max(u[o.op]||0,o.n);this.emit('debuff',{uid:u.uid})}break;
        case 'void':for(const u of T){u.void=true;this.emit('debuff',{uid:u.uid})}break;
        case 'pos':for(const u of T){u.pos=u.pos==='atk'?'def':'atk';this.emit('pos',{uid:u.uid})}break;
        case 'move':for(const u of T){const l=this.find(u.uid),Z=this.P[l.p][l.z],fr=Z.map((v,i)=>v?null:`${l.p}:${l.z}:${i}`).filter(Boolean);
          const[a]=yield*this.choose(p,fr,1,1,`選擇「${this.c(u).name}」的新位置`,true);if(a){Z[l.i]=null;Z[+a.split(':')[2]]=u;this.emit('move',{uid:u.uid})}}break;
        case 'bounce':for(const u of T){const l=this.find(u.uid);this.P[l.p][l.z][l.i]=null;this.emit('bounce',{uid:u.uid});const O=this.P[u.owner],raw={uid:u.uid,cid:u.cid,owner:u.owner};(this.c(u).kind==='extra'?O.extra:O.hand).push(raw);O.grave.push(...u.layers)}break;
        case 'return':for(const u of T){const l=this.find(u.uid);this.P[l.p][l.z][l.i]=null;this.emit('bounce',{uid:u.uid,deck:true});const O=this.P[u.owner],raw={uid:u.uid,cid:u.cid,owner:u.owner};if(this.c(u).kind==='extra')O.extra.push(raw);else{O.deck.push(raw);this.shuffle(O.deck)}O.grave.push(...u.layers)}break;
        case 'mend':for(const u of T){if(u.dmg>0){u.dmg=Math.max(0,u.dmg-o.n);this.emit('heal',{uid:u.uid,n:o.n})}else if(!u.void&&!(u.kw.shield>=1)){u.kw.shield=1;this.emit('buff',{uid:u.uid})}}break;
        case 'face':this.faceHit(1-p,o.n);break;
        case 'gain':P.life=Math.min(RULE.life,P.life+o.n);this.emit('gain',{p,n:o.n});break;
        case 'draw':this.draw(p,Math.min(o.n,P.deck.length));break;
        case 'over':if(!this.overOk(p)){this.say('過載未生效：綠色角色不足');break}P.cap=Math.min(RULE.capMax,P.cap+o.n);this.emit('over_cap',{p,n:o.n});break;
        case 'cost':P.cost=Math.min(RULE.capMax,P.cap,P.cost+o.n);this.emit('gaincost',{p,n:o.n});break;
        case 'mill':for(let i=0;i<o.n&&P.deck.length;i++)P.grave.push(P.deck.pop());break;
        case 'discard':{const O=this.P[1-p];for(let i=0;i<o.n&&O.hand.length;i++)this.toss(1-p,[O.hand[Math.floor(this.rng()*O.hand.length)].uid]);break}
        case 'neg':if(x.vs)x.vs.neg=true;break;
        case 'toDeck':{const O=this.P[src.owner],i=O.grave.findIndex(u=>u.uid===src.uid);if(i>=0){let ok=true;if(o.may){const a=yield*this.choose(p,['yes'],0,1,`是否將「${x.name}」送回牌組？`,true);ok=a.length>0}if(ok){O.deck.push(...O.grave.splice(i,1));this.shuffle(O.deck)}}break}
        case 'raise':{const pool=P.grave.filter(u=>match(this.c(u),o.filter)),s=P.chars.indexOf(null);if(!pool.length||s<0)break;
          const a=yield*this.ask(p,'choose',{options:pool.map(u=>u.uid),min:1,max:1,prompt:`「${x.name}」：選擇召喚到場上的角色`,good:true,cards:Object.fromEntries(pool.map(u=>[u.uid,u.cid]))}),[u]=P.grave.splice(P.grave.findIndex(u=>u.uid===a[0]),1);
          this.enter(u,'def');P.chars[s]=u;P.summons++;this.emit('summon',{p,uid:u.uid,cid:u.cid});this.say(`「${this.c(u).name}」從墓地回到場上`);break}
        case 'recycle':{const pool=P.grave.filter(u=>match(this.c(u),o.filter));if(!pool.length)break;const k=Math.min(o.n||1,pool.length);
          const a=yield*this.ask(p,'choose',{options:pool.map(u=>u.uid),min:k,max:k,prompt:`「${x.name}」：選擇送回牌組的卡`,good:true,cards:Object.fromEntries(pool.map(u=>[u.uid,u.cid]))});
          for(const id of a){const[u]=P.grave.splice(P.grave.findIndex(u=>u.uid===id),1);P.deck.push({uid:u.uid,cid:u.cid,owner:u.owner});this.say(`${P.name} 將「${this.c(u).name}」送回牌組`)}this.shuffle(P.deck);break}
        case 'search':case 'revive':case 'visit':{
          const Z=o.op==='revive'?P.grave:P.deck,top=o.op==='visit'?Z.splice(-o.n).reverse():null,pool=(top||Z).filter(u=>o.op==='visit'||(match(this.c(u),o.filter)&&this.c(u).kind!=='extra'));
          const seen={};for(const u of pool)seen[u.uid]=u.cid;
          if(pool.length){const a=yield*this.ask(p,'choose',{options:pool.map(u=>u.uid),min:1,max:1,prompt:`「${x.name}」：選擇加入手牌的卡`,good:true,cards:seen});
            const u=pool.find(u=>u.uid===a[0]);(top||Z).splice((top||Z).indexOf(u),1);P.hand.push(u);this.emit('tohand',{p,cid:u.cid,uid:u.uid});this.say(`${P.name} 將「${this.c(u).name}」加入手牌`)}
          if(top)Z.unshift(...top);else if(o.op==='search')this.shuffle(P.deck);break}
      }
    }
  }
  /* ---------- 戰鬥 ---------- */
  calc(a,d,floor=true){ // 屬性克制 → 守備減半 → 護盾 → 最低 1
    const A=this.c(a).attr,D=this.c(d).attr,base=this.atk(a);let v=base+(ADV[A]===D?1:ADV[D]===A?-1:0);
    if(d.pos==='def')v=Math.floor(v/2);v-=this.kw(d,'shield');return Math.max(floor&&base>=1?1:0,v)}
  *strike(p,u,t){
    const L=this.find(u.uid);if(!L)return;const attr=this.c(u).attr;
    if(t==='face'){const n=this.atk(u);this.emit('attack',{uid:u.uid,face:1-p,attr});this.say(`「${this.c(u).name}」直接攻擊，造成 ${n} 點傷害`);this.faceHit(1-p,n)}
    else{const d=this.find(t)?.u;if(!d)return;const n=this.calc(u,d),back=this.kw(d,'fight')?this.calc(d,u,false):0,left=this.hp(d),pierce=this.kw(u,'pierce');
      this.emit('attack',{uid:u.uid,target:t,attr});this.say(`「${this.c(u).name}」攻擊「${this.c(d).name}」，造成 ${n} 點傷害`);
      this.hurt(d,n,'battle');if(back)this.hurt(u,back,'battle');if(pierce&&n>left)this.faceHit(1-p,n-left)}
    if(u.kw.stealth)u.kw.stealth--;}
  *attack(p,u,t){
    u.hits=(u.hits||0)+1;this.emit('declare',{uid:u.uid,target:t});
    const ok=yield*this.act('attack',p,{uid:u.uid,cid:u.cid,target:t});
    if(!ok||!this.find(u.uid)||u.pos!=='atk'){if(u.kw.stealth)u.kw.stealth--;return}
    if(t!=='face'&&!this.find(t))return;
    const union=this.kw(u,'union');yield*this.strike(p,u,t);yield*this.flush();
    if(union&&!this.over&&(t==='face'||this.find(t))){
      const o=this.units(p).filter(x=>x!==u&&this.kw(x,'union')&&this.canAttack(x)&&!x.joined&&(t!=='face'||this.targetsOf(p,x).includes('face'))).map(x=>x.uid);
      const a=o.length?yield*this.ask(p,'choose',{options:o,min:0,max:o.length,prompt:'聯合：選擇追加攻擊的角色',good:true}):[];
      for(const i of a){const x=this.find(i)?.u;if(!x||this.over||(t!=='face'&&!this.find(t)))break;x.joined=true;yield*this.strike(p,x,t);yield*this.flush()}}
  }
  /* ---------- 給玩家看的資料（不含對手隱藏資訊） ---------- */
  view(p){
    const V=(u)=>u&&{uid:u.uid,cid:u.cid,atk:this.atk(u),hp:this.hp(u),pos:u.pos,kw:u.void?{}:u.kw,void:u.void,seal:u.seal,bind:u.bind,layers:u.layers.map(x=>x.cid),used:u.used,left:u.left};
    const side=i=>{const P=this.P[i];return{name:P.name,life:P.life,cap:P.cap,cost:P.cost,deck:P.deck.length,extraN:P.extra.length,extra:i===p?P.extra.map(u=>({uid:u.uid,cid:u.cid})):null,hand:i===p?P.hand.map(u=>({uid:u.uid,cid:u.cid})):null,handN:P.hand.length,grave:P.grave.map(u=>u.cid),chars:P.chars.map(V),ex:P.ex.map(V),skills:P.skills.map(V)}};
    const q=this.pending;
    return{you:p,turn:this.turn,active:this.active,phase:this.phase,me:side(p),op:side(1-p),winner:this.winner,reason:this.reason,log:this.log.slice(-40),pending:q&&(q.player===p?q:{player:q.player,wait:true})}}
  events(list,p){return list.map(e=>e.priv!=null&&e.priv!==p?{t:e.t,p:e.p}:e)}
  take(){const e=this.ev;this.ev=[];return e}
}
/* ---------- 電腦對手 ---------- */
export function aiMove(g,p){
  const q=g.pending,P=g.P[p],C=u=>g.c(u),val=u=>g.atk(u)*1.5+g.hp(u)+Object.keys(u.kw||{}).length,U=id=>g.find(id)?.u;
  if(q.kind==='mulligan')return P.hand.filter(u=>(C(u).cost||0)>=5).map(u=>u.uid);
  if(q.kind==='respond'){const s=q.options.map(i=>P.hand.find(u=>u.uid===i)).filter(Boolean);return g.rng()<.75?(s[0]?.uid??q.options[0]):null}
  if(q.kind==='choose'){
    if(q.options[0]==='yes')return['yes'];
    if(q.cards)return[...q.options].sort((a,b)=>score(g.db[q.cards[b]])-score(g.db[q.cards[a]])).slice(0,Math.max(1,q.min));
    if(q.min===0&&q.max===1&&!q.good){const w=i=>C(U(i)).life?val(U(i)):6;return q.options.filter(i=>g.find(i).p!==p).sort((a,b)=>w(b)-w(a)).slice(0,1)}
    if(q.min===0)return q.options;
    const o=[...q.options];
    if(typeof o[0]==='string')return[o[Math.floor(g.rng()*o.length)]];
    if(U(o[0]))o.sort((a,b)=>{const x=U(a),y=U(b),e=g.find(a).p!==p;return e||q.good?val(y)-val(x):val(x)-val(y)});
    else o.sort((a,b)=>{const c=i=>C(P.hand.find(u=>u.uid===i)).cost;return c(b)-c(a)});
    return o.slice(0,Math.max(1,q.min))}
  const can=q.can;
  if(q.kind==='main'){
    if(can.extra.length){const x=can.extra[0];return{a:'extra',uid:x.uid,base:x.bases.sort((a,b)=>val(U(a))-val(U(b)))[0],slot:P.ex.indexOf(null)}}
    const hand=i=>P.hand.find(u=>u.uid===i);
    const s=can.summon.map(hand).sort((a,b)=>C(b).cost-C(a).cost)[0],k=can.skill.map(hand).sort((a,b)=>C(b).cost-C(a).cost)[0];
    if(k&&(!s||C(k).cost>=C(s).cost||g.units(p).length>=4))return{a:'skill',uid:k.uid};
    if(s){const free=P.chars.map((v,i)=>v?-1:i).filter(i=>i>=0);return{a:'summon',uid:s.uid,slot:free[Math.floor(g.rng()*free.length)],pos:C(s).atk<=1&&C(s).life>=4&&!C(s).ecost?'def':'atk'}}
    if(can.act.length)return{a:'act',uid:can.act[0]};
    const d=can.pos.map(U).find(u=>u.pos==='def'&&g.atk(u)>=2);if(d)return{a:'pos',uid:d.uid};
    return{a:can.battle?'battle':'end'}}
  let best=null;
  for(const x of can.attack){const u=U(x.uid);for(const t of x.targets){let s;
    if(t==='face')s=g.atk(u)>=g.P[1-p].life?999:g.atk(u)*1.6+1;
    else{const d=U(t),n=g.calc(u,d),k=n>=g.hp(d),b=g.kw(d,'fight')?g.calc(d,u,false):0;s=(k?val(d)+3:n*.9)-(b>=g.hp(u)?val(u):b*.6)}
    if(g.atk(u)<1)s=-1;if(!best||s>best.s)best={s,uid:x.uid,t}}}
  return best&&best.s>0?{a:'attack',uid:best.uid,target:best.t}:{a:'end'};
  function score(c){return(c.cost<=P.cap+1?10:0)+c.cost+(c.kind==='char'?2:0)}
}
