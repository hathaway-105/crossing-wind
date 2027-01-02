import fs from'fs';import assert from'assert';import{Game,aiMove,checkDeck,cardText,traits}from'../public/engine.js';
const rd=f=>JSON.parse(fs.readFileSync('public/cards/'+f)),L=[...rd('base.json'),...rd('noah.json')],db=Object.fromEntries(L.map(c=>[c.id,c])),n=i=>'noah-00'+i;
for(const c of rd('noah.json'))console.log(c.name+'｜'+traits(c).join('・')+'｜'+cardText(c).join(''));
const mk=(a,b,ex=[])=>new Game(db,[{main:[...a,...Array(25).fill('red-019')],extra:ex},{main:[...b,...Array(25).fill('red-019')],extra:[]}],['A','B'],1,{first:0,life:[30,30]});
const rich=g=>{g.P.forEach(P=>{P.cap=P.cost=15})},hand=(g,p,c)=>g.P[p].hand.find(u=>u.cid===c);
const act=(g,p,a)=>{const e=g.submit(p,a);assert(!e,e)},redo=g=>{g.pending.can=g.mainCan(g.pending.player)};
const put=(g,p,c)=>{rich(g);redo(g);const u=hand(g,p,c);act(g,p,{a:'summon',uid:u.uid,slot:g.P[p].chars.indexOf(null),pos:'atk'});return g.P[p].chars.find(x=>x?.uid===u.uid)};
const names=a=>a.map(u=>u.cid);let g,a,b;
// 諾亞：亡語檢索 2 費以下的藍色角色
g=mk([n(1),'red-019','red-019','red-019','red-019','red-019',n(3),n(4),n(2),'blue-013','blue-002'],[]);a=put(g,0,n(1));g.kill(a,'battle');act(g,0,{a:'end'});
assert.equal(g.pending.kind,'choose');assert.deepEqual(Object.values(g.pending.cards).sort(),['blue-002',n(2)],'只找 2 費以下的藍色角色');act(g,0,[g.pending.options[0]]);
// 末日訪問者：墓地 2 張「諾亞」以外的角色回牌組並抽 1；不足 2 張時有幾張洗幾張
for(const ex of[['blue-002','red-019','blue-003'],['blue-002']]){g=mk([n(2)],[]);g.P[0].grave.push(g.mk(n(3),0),g.mk('blue-028',0),...ex.map(c=>g.mk(c,0)));a=put(g,0,n(2));const H=g.P[0].hand.length,K=g.P[0].deck.length;g.kill(a,'battle');act(g,0,{a:'end'});const k=Math.min(2,ex.length);assert.equal(g.pending.min,k);assert.equal(g.pending.max,k);assert.deepEqual(Object.values(g.pending.cards).sort(),[...ex].sort());act(g,0,g.pending.options.slice(0,k));assert.equal(g.P[0].deck.length,K+k-1);assert.equal(g.P[0].hand.length,H+1);assert(names(g.P[0].grave).includes(n(3)))}
// 救世者：支付 3 費發動，使對手角色無效；方舟：疊放、代價、發動、亡語
g=mk(['red-019',n(4),n(1),'red-019','red-019'],['blue-001',n(1)],[n(5)]);act(g,0,{a:'end'});b=put(g,1,n(1));act(g,1,{a:'end'});a=put(g,0,n(4));assert(!b.void);redo(g);{const c=g.P[0].cost;act(g,0,{a:'act',uid:a.uid});assert(b.void);assert.equal(g.P[0].cost,c-3)}
redo(g);assert(!g.pending.can.extra.length,'本回合上場的角色不能當基底');a.since--;redo(g);let x=g.pending.can.extra[0];assert(x);act(g,0,{a:'extra',uid:x.uid,base:a.uid,slot:1});assert.equal(g.pending.kind,'choose');const d=hand(g,0,n(1));act(g,0,[d.uid]);const ark=g.P[0].ex[1];assert.equal(ark.cid,n(5));assert(!g.canAttack(ark),'召喚當回合不能攻擊');g.turn++;assert(g.canAttack(ark));g.turn--;assert.equal(g.P[0].summons,2);
redo(g);act(g,0,{a:'act',uid:ark.uid});act(g,0,[d.uid]);assert(names(g.P[0].deck).includes(n(1)));const before=g.P[1].deck.length;const sk={...g.mk('red-033',1),used:false,kw:{},layers:[],seal:0,bind:0};g.P[1].skills[0]=sk;g.kill(ark,'battle');act(g,0,{a:'end'});assert.equal(g.pending.min,0);assert(g.pending.options.includes(sk.uid)&&g.pending.options.includes(b.uid));const h1=g.P[0].hand.length;act(g,0,[b.uid]);assert.equal(g.P[0].hand.length,h1+1);assert(!g.find(b.uid));assert(g.P[1].deck.length>=before);assert(!g.P[1].grave.some(u=>u.uid===b.uid));
// 方舟亡語：選技能卡、或選擇不做（不做就不抽牌）
for(const pick of[1,0]){g=mk([],[]);const k={...g.mk(n(5),0),am:0,dmg:0,kw:{},layers:[],pos:'atk'};g.P[0].ex[0]=k;const t={...g.mk('red-033',1),kw:{},layers:[]};g.P[1].skills[2]=t;const h=g.P[0].hand.length,d1=g.P[1].deck.length;g.kill(k,'battle');act(g,0,{a:'end'});assert.deepEqual(g.pending.options,[t.uid]);act(g,0,pick?[t.uid]:[]);assert.equal(!!g.find(t.uid),!pick);assert.equal(g.P[0].hand.length,h+pick);if(pick)assert(names(g.P[1].deck).includes('red-033')||names(g.P[1].hand).includes('red-033'))}
// 電腦：只有我方卡可選時不選；有對手卡時選對手的
{const set=(p,c)=>{const u={...g.mk(c,p),am:0,dmg:0,kw:{},layers:[],pos:'atk'};g.P[p].chars[g.P[p].chars.indexOf(null)]=u;return u};for(const opp of[0,1]){g=mk([],[]);const k={...g.mk(n(5),0),am:0,dmg:0,kw:{},layers:[],pos:'atk'};g.P[0].ex[0]=k;set(0,n(1));set(0,n(2));const t=opp&&set(1,n(3));g.kill(k,'battle');act(g,0,{a:'end'});assert.deepEqual(aiMove(g,0),opp?[t.uid]:[])}}
// 大洪水：對手召喚 2 名後，下一次行動可發動；雙方 4 費以下回手牌
g=mk([n(6),n(1)],[n(1),n(2),'red-024',n(3)]);rich(g);a=put(g,0,n(1));act(g,0,{a:'end'});put(g,1,n(1));g.P[0].cost=4;assert.equal(g.pending.kind,'main');b=put(g,1,'red-024');
while(g.pending.kind==='choose')act(g,1,g.pending.options.slice(0,1));assert(!(g.P[1].summons<2));g.P[0].cost=4;
const u2=hand(g,1,n(2));redo(g);act(g,1,{a:'summon',uid:u2.uid,slot:5,pos:'atk'});assert.equal(g.pending.kind,'respond');assert.equal(g.pending.player,0);act(g,0,g.pending.options[0]);
assert(!hand(g,0,n(6)));assert(hand(g,1,n(1)));assert(g.find(b.uid),'7 費應留場');assert(g.find(u2.uid),'召喚中的角色稍後才上場');assert(!g.units(0).length);
// Reset之心：3 次後送墓；受傷檢修、滿血給護盾且不累加；只作用藍色
g=mk([n(7),n(2),n(1),'red-001'],[]);rich(g);redo(g);act(g,0,{a:'skill',uid:hand(g,0,n(7)).uid});const s=g.P[0].skills[0];a=put(g,0,n(2));b=put(g,0,n(1));const r=put(g,0,'red-001');a.dmg=2;const rd2=()=>{act(g,0,{a:'end'});while(g.pending.player===0)act(g,0,g.pending.kind==='choose'?g.pending.options.slice(0,g.pending.min):null);while(g.pending.player===1)act(g,1,g.pending.kind==='choose'?g.pending.options.slice(0,g.pending.min):{a:'end'})};
rd2();assert.equal(a.dmg,0);assert.equal(b.kw.shield,1);assert(!r.kw.shield);assert.equal(s.left,2);rd2();assert.equal(b.kw.shield,1);rd2();assert.equal(a.kw.shield,1);assert(!g.P[0].skills[0]);assert(names(g.P[0].grave).includes(n(7)));
console.log('諾亞卡片效果驗證通過');
// 與四副基礎牌組自動對戰
const S=rd('decks.json'),N={main:[1,2,3,4,6,7].flatMap(i=>Array(3).fill(n(i))).concat(S.blue.main.filter(i=>!['blue-025','blue-026','blue-030'].includes(i)).slice(0,20)),extra:[n(5),n(5),...S.blue.extra.slice(0,2)]};assert.equal(checkDeck(db,N),null);
let T=0,W=0;const used=new Set;for(const k in S){let w=0;for(let i=0;i<150;i++){const f=i%2,G=new Game(db,f?[S[k],N]:[N,S[k]],['x','y'],i*71+9);let c=0;while(!G.over&&c++<4000){const p=G.pending.player,e=G.submit(p,aiMove(G,p));if(e)throw Error(e);for(const v of G.take())if(v.cid)used.add(v.cid);const P=G.P,t=P.reduce((t,q,j)=>t+q.hand.length+q.deck.length+q.extra.length+q.grave.length+q.skills.filter(Boolean).length+G.units(j).reduce((z,u)=>z+1+u.layers.length,0),0);if(G.pending?.kind==='main'&&t!==82)throw Error('卡片總數 '+t)}if(!G.over)throw Error('未結束');if(G.winner===f)w++}console.log('諾亞混藍 對',S[k].name,(w/1.5).toFixed(0)+'%');W+=w;T+=150}
console.log('總勝率',(W/T*100).toFixed(0)+'%；實戰用過的諾亞卡',[1,2,3,4,5,6,7].filter(i=>used.has(n(i))).length,'/ 7');
