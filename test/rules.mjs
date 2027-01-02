// 逐條驗證規則書寫的判定與引擎一致
import fs from'fs';import assert from'assert';import{Game,traits}from'../public/engine.js';import{wordOf}from'../public/rules.js';
const base=JSON.parse(fs.readFileSync('public/cards/base.json')),C=(id,o)=>({id,name:id,attr:'red',kind:'char',cost:0,ecost:0,atk:3,life:5,race:'x',type:'y',kw:{},effects:[],...o});
for(const c of base)for(const t of traits(c))assert(wordOf(t),'沒有詞條說明：'+t);
const op=(o,n,to)=>[{when:'act',ops:[{op:o,n,to}]}],db=Object.fromEntries([C('v'),C('y',{attr:'yellow'}),C('act',{effects:op('dmg',1,'opp')}),C('seal',{effects:op('seal',1,'opp')}),C('bind',{effects:op('bind',1,'opp')}),C('void',{effects:op('void',0,'opp')}),C('die',{life:1,effects:[{when:'death',ops:[{op:'face',n:1}]}]}),C('kill',{effects:op('destroy',0,'opp')}),C('res',{kw:{resist:1}}),C('fight',{kw:{fight:1}}),C('pie',{atk:9,kw:{pierce:1}}),C('ste',{kw:{stealth:2}}),C('raid',{kw:{raid:1}}),C('sh',{attr:'yellow',kw:{shield:2}}),C('ch',{kw:{chase:1}}),C('un',{kw:{union:1}}),C('neg',{kind:'counter',cost:1,trigger:{on:['attack'],by:'opp'},effects:[{when:'play',ops:[{op:'neg'}]}]})].map(c=>[c.id,c]));
const mk=(a,b,life=[30,30])=>{const pad=x=>({main:[...x,...Array(20).fill('v')],extra:[]});const g=new Game(db,[pad(a),pad(b)],['A','B'],1,{first:0,life});return g};
const put=(g,p,n,pos='atk')=>{const u=g.P[p].hand.find(u=>u.cid===n);assert(u,n);const e=g.submit(p,{a:'summon',uid:u.uid,slot:g.P[p].chars.indexOf(null),pos});assert(!e,e);return g.P[p].chars.findLast(x=>x)};
const end=(g,p)=>{while(!g.over&&g.pending.player===p){if(g.pending.kind==='choose')g.submit(p,g.pending.options.slice(0,g.pending.min));else if(g.pending.kind==='respond')g.submit(p,null);else g.submit(p,{a:'end'})}};
const atk=(g,p,u,t)=>{if(g.pending.kind==='main')assert(!g.submit(p,{a:'battle'}));return g.submit(p,{a:'attack',uid:u.uid,target:t.uid??t})};
let g,a,b,c;
const duel=(x,y,pos='atk')=>{g=mk([x],[y]);a=put(g,0,x);end(g,0);b=put(g,1,y,pos);end(g,1)};
duel('act','v');g.submit(0,{a:'act',uid:a.uid});assert.equal(b.dmg,1);assert(!g.mainCan(0).act.includes(a.uid));
duel('v','y','def');atk(g,0,a,b);assert.equal(b.dmg,2);duel('v','sh');atk(g,0,a,b);assert.equal(b.dmg,2);duel('v','fight','def');atk(g,0,a,b);assert.equal(a.dmg,3);
duel('pie','y');atk(g,0,a,b);assert.equal(g.P[1].life,25);duel('raid','v');assert(g.targetsOf(0,a).includes('face'));duel('v','v');assert(!g.targetsOf(0,a).includes('face'));
duel('ste','ste');assert.equal(a.kw.stealth,1);assert.deepEqual(g.targetsOf(0,a),['face']);atk(g,0,a,'face');assert.equal(a.kw.stealth,0);
duel('seal','act');g.submit(0,{a:'act',uid:a.uid});assert.equal(b.seal,1);end(g,0);assert(!g.mainCan(1).act.includes(b.uid));assert(g.canAttack(b));end(g,1);assert.equal(b.seal,0);
duel('bind','act');g.submit(0,{a:'act',uid:a.uid});end(g,0);assert(!g.canAttack(b)&&g.mainCan(1).act.includes(b.uid));end(g,1);assert.equal(b.bind,0);
duel('kill','res');g.submit(0,{a:'act',uid:a.uid});assert(g.find(b.uid)&&b.kw.resist===0);duel('kill','die');g.submit(0,{a:'act',uid:a.uid});assert.equal(g.P[0].life,29);duel('void','die');g.submit(0,{a:'act',uid:a.uid});atk(g,0,a,b);assert(!g.find(b.uid));assert.equal(g.P[0].life,30);
duel('ch','v');atk(g,0,a,b);assert(g.pending.can.attack.some(x=>x.uid===a.uid));
g=mk(['un','un'],['pie']);a=put(g,0,'un');c=put(g,0,'un');end(g,0);b=put(g,1,'pie');end(g,1);atk(g,0,a,b);assert.equal(g.pending.kind,'choose');g.submit(0,[c.uid]);assert(!g.find(b.uid));
g=mk(['v'],['neg']);a=put(g,0,'v');end(g,0);end(g,1);atk(g,0,a,'face');assert.equal(g.pending.kind,'respond');assert.equal(g.pending.player,1);g.submit(1,g.pending.options[0]);assert.equal(g.P[1].life,30);assert(g.P[1].grave.some(x=>x.cid==='neg'));assert.equal(a.hits,1);
// 過載：需 2 名綠色角色，登場的自己也算；不足時其他處理照常
{const D=Object.fromEntries(base.map(c=>[c.id,c])),mk2=h=>new Game(D,[{main:[...h,...Array(20).fill('red-019')],extra:[]},{main:Array(25).fill('red-019'),extra:[]}],['A','B'],1,{first:0,life:[20,30]}),sm=(g,i)=>{const P=g.P[0];P.cost=9;g.pending.can=g.mainCan(0);assert(!g.submit(0,{a:'summon',uid:P.hand.find(u=>u.cid===i).uid,slot:P.chars.indexOf(null),pos:'atk'}))};
 g=mk2(['green-005','green-011','green-028','red-019']);sm(g,'red-019');const cap=g.P[0].cap;assert(!g.pending.can.skill.length,'綠色不足不能用代田輪作');sm(g,'green-011');assert.equal(g.P[0].cap,cap);assert.equal(g.P[0].life,20);sm(g,'green-005');assert.equal(g.P[0].cap,cap+1);g.P[0].cost=9;g.pending.can=g.mainCan(0);assert(g.pending.can.skill.length);g.submit(0,{a:'skill',uid:g.pending.can.skill[0]});assert.equal(g.P[0].cap,cap+2)}
console.log('規則書與引擎判定一致');
