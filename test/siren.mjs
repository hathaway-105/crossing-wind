import fs from'fs';import assert from'assert';import{Game,cardText,traits}from'../public/engine.js';
const rd=f=>JSON.parse(fs.readFileSync('public/cards/'+f)),V=rd('siren.json'),db=Object.fromEntries([...rd('base.json'),...rd('noah.json'),...rd('void.json'),...V].map(c=>[c.id,c])),n=i=>'siren-'+String(i).padStart(3,'0');
const mk=(a,b,ex=[])=>new Game(db,[{main:[...a,...Array(25).fill('red-019')],extra:ex},{main:[...b,...Array(25).fill('red-019')],extra:[]}],['A','B'],1,{first:0,life:[30,30]});
const act=(g,p,a)=>{const e=g.submit(p,a);assert(!e,e)},hand=(g,p,c)=>g.P[p].hand.find(u=>u.cid===c),re=g=>{g.P.forEach(P=>{P.cap=P.cost=15});if(g.pending.kind==='main')g.pending.can=g.mainCan(g.pending.player)},on=(g,u)=>!!g.find(u.uid);
const put=(g,p,c)=>{re(g);const u=hand(g,p,c);assert(u,c);act(g,p,{a:'summon',uid:u.uid,slot:g.P[p].chars.indexOf(null),pos:'atk'});return u},L=(g,p)=>g.P[p].life;let g,a,b;
// 同名每回合 1 次：2 張溫蒂妮＋1 張摩根 = 3 點，不是 4 點
g=mk([n(4),n(4),n(7)],[]);put(g,0,n(4));put(g,0,n(4));put(g,0,n(7));act(g,0,{a:'end'});assert.equal(L(g,1),30);act(g,1,{a:'end'});assert.equal(L(g,1),27);if(g.pending.kind==='battle')0;act(g,0,{a:'end'});act(g,1,{a:'end'});assert.equal(L(g,1),24,'下個回合重新計算');
// 亡語、登場燒血；檢索
g=mk([n(1),n(2),n(5),...Array(8).fill('red-019'),n(3)],[]);a=put(g,0,n(1));put(g,0,n(2));assert.equal(L(g,1),28);g.kill(a,'battle');put(g,0,n(5));while(g.pending.kind==='choose')act(g,0,[g.pending.options[0]]);assert.equal(L(g,1),26);assert(hand(g,0,n(3)));
// 盧莎卡障礙、斯庫拉發動
g=mk([n(6),n(8)],['red-019','blue-001']);act(g,0,{a:'end'});b=put(g,1,'blue-001');act(g,1,{a:'end'});put(g,0,n(6));assert.equal(b.bind,1);a=put(g,0,n(8));re(g);act(g,0,{a:'act',uid:a.uid});assert.equal(L(g,1),27);
// 額外：卡律布狄斯侵入全體；利維坦每回合 2 點
for(const k of[9,10]){g=mk([n(5),n(1)],['blue-001','red-019'],[n(k)]);put(g,0,n(5));while(g.pending.kind==='choose')act(g,0,g.pending.options.slice(0,g.pending.min));act(g,0,{a:'end'});b=put(g,1,'blue-001');while(g.pending.kind==='choose')act(g,1,g.pending.options.slice(0,1));act(g,1,{a:'end'});const x=g.pending.can.extra[0];assert(x);act(g,0,{a:'extra',uid:x.uid,base:x.bases[0],slot:0});act(g,0,[g.pending.options[0]]);if(k===9)assert.equal(b.seal,1);else{const l=L(g,1);act(g,0,{a:'end'});act(g,1,{a:'end'});assert.equal(L(g,1),l-2)}}
// 反擊：悲歌（攻擊）、幻影（抗性）、妨礙（召喚）
g=mk([n(11),n(12),n(3)],['red-001','red-019']);a=put(g,0,n(3));act(g,0,{a:'end'});b=put(g,1,'red-001');act(g,1,{a:'end'});act(g,0,{a:'end'});
const atk=()=>{re(g);act(g,1,{a:'battle'});act(g,1,{a:'attack',uid:b.uid,target:a.uid});assert.equal(g.pending.kind,'respond')};atk();act(g,0,hand(g,0,n(12)).uid);assert.equal(a.kw.resist,2);assert.equal(L(g,1),27);
while(g.pending.player===0&&g.pending.kind==='respond'){act(g,0,hand(g,0,n(11)).uid)}
g=mk([n(13)],['red-001']);act(g,0,{a:'end'});re(g);g.P[0].cost=5;const u=hand(g,1,'red-001');act(g,1,{a:'summon',uid:u.uid,slot:0,pos:'atk'});assert.equal(g.pending.kind,'respond');act(g,0,g.pending.options[0]);assert(!on(g,u));
g=mk([n(11),n(3)],['red-001','red-019']);a=put(g,0,n(3));act(g,0,{a:'end'});b=put(g,1,'red-001');act(g,1,{a:'end'});act(g,0,{a:'end'});atk();act(g,0,hand(g,0,n(11)).uid);assert.equal(a.dmg,0);assert.equal(L(g,1),27);
// 技能
g=mk([n(14),n(15),n(3),...Array(8).fill('red-019'),n(6)],['blue-001']);a=put(g,0,n(3));re(g);act(g,0,{a:'skill',uid:hand(g,0,n(15)).uid});while(g.pending.kind==='choose')act(g,0,[g.pending.options[0]]);assert.equal(a.kw.resist,2);assert(hand(g,0,n(6)));act(g,0,{a:'end'});b=put(g,1,'blue-001');act(g,1,{a:'end'});re(g);act(g,0,{a:'skill',uid:hand(g,0,n(14)).uid});assert.equal(L(g,1),26);assert.equal(b.seal,1);
console.log('侵入海妖效果驗證通過');
