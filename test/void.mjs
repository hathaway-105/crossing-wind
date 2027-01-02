import fs from'fs';import assert from'assert';import{Game,cardText,traits}from'../public/engine.js';
const rd=f=>JSON.parse(fs.readFileSync('public/cards/'+f)),V=rd('void.json'),db=Object.fromEntries([...rd('base.json'),...rd('noah.json'),...V].map(c=>[c.id,c])),n=i=>'void-'+String(i).padStart(3,'0');
const mk=(a,b,ex=[])=>new Game(db,[{main:[...a,...Array(25).fill('red-019')],extra:ex},{main:[...b,...Array(25).fill('red-019')],extra:[]}],['A','B'],1,{first:0,life:[30,30]});
const act=(g,p,a)=>{const e=g.submit(p,a);assert(!e,e)},hand=(g,p,c)=>g.P[p].hand.find(u=>u.cid===c),re=g=>{g.P.forEach(P=>{P.cap=P.cost=15});if(g.pending.kind==='main')g.pending.can=g.mainCan(g.pending.player)};
const put=(g,p,c)=>{re(g);const u=hand(g,p,c);act(g,p,{a:'summon',uid:u.uid,slot:g.P[p].chars.indexOf(null),pos:'atk'});return u};const on=(g,u)=>!!g.find(u.uid);
// 剩餘生命 1 以下：滿血 2 血不受影響，受傷後可破壞
let g=mk([n(6),n(2),n(2),n(1)],['noah-002','noah-001']);act(g,0,{a:'end'});let a=put(g,1,'noah-002'),b=put(g,1,'noah-001');a.kw={};b.kw={};act(g,1,{a:'end'});put(g,0,n(2));assert(on(g,a)&&on(g,b));b.dmg=1;put(g,0,n(2));assert(!on(g,b)&&on(g,a));
put(g,0,n(6));assert(!on(g,a));
// 十六進位制：清掉所有 3 費以下，4 費以上留下
g=mk([n(8)],['red-019',n(1),n(3),n(5)]);act(g,0,{a:'end'});const L=[n(1),n(3),n(5)].map(c=>put(g,1,c));while(g.pending.player===1&&g.pending.kind==='choose')act(g,1,[g.pending.options[0]]);act(g,1,{a:'end'});put(g,0,n(8));while(g.pending.kind==='choose')act(g,g.pending.player,g.pending.options.slice(0,1));assert(!on(g,L[0])&&!on(g,L[1])&&on(g,L[2]));
// 之禍：犧牲 1、破壞 2（選 2 名）；犧牲亡語觸發
g=mk([n(16),n(3),n(1),...Array(8).fill('red-019'),n(4)],[n(5),n(5),n(5)]);act(g,0,{a:'end'});const O=[0,1,2].map(()=>put(g,1,n(5)));act(g,1,{a:'end'});const s=put(g,0,n(3));re(g);act(g,0,{a:'skill',uid:hand(g,0,n(16)).uid});assert.equal(g.pending.kind,'choose');assert.equal(g.pending.min,2);act(g,0,g.pending.options.slice(0,2));assert.equal(O.filter(u=>on(g,u)).length,1);assert(!on(g,s));assert.equal(g.pending.kind,'choose','三進位制亡語檢索');act(g,0,g.pending.options.slice(0,1));
// 沒有虛海軍團角色時不能用之禍
g=mk([n(16)],[n(5)]);act(g,0,{a:'end'});put(g,1,n(5));act(g,1,{a:'end'});re(g);assert(!g.pending.can.skill.length);
// 死局、再起（對手攻擊時）
for(const k of[12,13]){g=mk([n(k),n(4)],[n(5)]);put(g,0,n(4));const d=g.units(0)[0];act(g,0,{a:'end'});const e=put(g,1,n(5));while(g.pending.kind==='choose')act(g,1,g.pending.options.slice(0,1));
 if(!on(g,d))assert(g.P[0].grave.some(u=>u.cid===n(4)));act(g,1,{a:'end'});act(g,0,{a:'end'});re(g);act(g,1,{a:'battle'});act(g,1,{a:'attack',uid:e.uid,target:'face'});assert.equal(g.pending.kind,'respond');act(g,0,g.pending.options[0]);if(k===13){assert.equal(g.pending.kind,'choose');act(g,0,[g.pending.options[0]])}
 if(k===12){assert(!on(g,e));assert.equal(g.P[0].life,30)}else{assert.equal(g.units(0)[0].cid,n(4));assert.equal(g.units(0)[0].pos,'def');assert.equal(g.P[0].life,25)}}
// 抗衡：無效對手的反擊卡
g=mk([n(14),n(15),n(1),...Array(8).fill('red-019'),n(4)],['red-019','red-038']);put(g,0,n(1));re(g);act(g,0,{a:'skill',uid:hand(g,0,n(15)).uid});assert.equal(g.pending.player,1);act(g,1,g.pending.options[0]);assert.equal(g.pending.player,0);act(g,0,g.pending.options.find(x=>x===hand(g,0,n(14)).uid));assert.equal(g.pending.kind,'choose','開闢仍成功檢索');
act(g,0,g.pending.options.slice(0,1));assert(hand(g,0,n(4)));assert(g.P[1].grave.some(u=>u.cid==='red-038'));console.log('虛海軍團效果驗證通過');
