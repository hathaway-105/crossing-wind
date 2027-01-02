// 依設計標準計算每張卡的點數，列出和預算的差距。用法：node tools/score.js [容許誤差，預設 2]
import fs from'fs';
const D='public/cards/',at=(t,n)=>n<t.length?t[n]:t.at(-1);
/* 傷害與回復不是線性：低數值幾乎沒有作用，達到門檻後才快速上升 */
const DMG=[0,.5,1.5,2.5,3.5,4,5],HEAL=[0,.3,.8,1.5,2],FACE=n=>n*(n+1)/6,FACET=[0,2.5,6,11,17],GAIN=n=>n*(n+1)/12;
const KW={union:()=>2,pierce:()=>2,fight:()=>1.5,quick:()=>1.5,raid:()=>3,chase:()=>4,shield:n=>1.5*n,resist:n=>n,stealth:n=>n,regen:n=>n/2};
const TO={allOpp:2.5,allAlly:2,allBoth:2,any:1,adjAlly:1.3,self:.5,attacker:.8};
function op(o,when){const n=o.n||1,f=o.filter||{};let v={
 dmg:()=>at(DMG,n),heal:()=>at(HEAL,n),mend:()=>at(HEAL,n)+.5,face:()=>FACE(n),gain:()=>GAIN(n),atk:()=>1.5*n,kw:()=>KW[o.kw](n),seal:()=>1.5*n,bind:()=>2*n,void:()=>5,bounce:()=>3,return:()=>5,
 destroy:()=>(f.maxHp?at(DMG,f.maxHp):f.maxCost?f.maxCost<=3?3.5:4.5:5)*n,draw:()=>2.5*n,search:()=>f.maxCost?2:3,visit:()=>n<=2?1.5:n===3?2:2.5,over:()=>4*n,cost:()=>n,neg:()=>4,move:()=>.5,pos:()=>1,mill:()=>.5*n,revive:()=>2.5,recycle:()=>.5,raise:()=>6,discard:()=>2.5*n,toDeck:()=>.5}[o.op]();
 if(o.op==='destroy'&&o.to==='ally')v=-2;
 return v*(TO[o.to]||1)}
export function score(c){let s=(c.atk||0)+(c.life||0);for(const[k,n]of Object.entries(c.kw||{}))s+=KW[k](n)+(['chase','raid','pierce'].includes(k)&&c.atk>=5?1:0);if(c.aura)s+=4*c.aura.n;
 for(const e of c.effects||[])for(const o of e.ops){const face=o.op==='face'&&(e.when==='start'||e.when==='end');let v=face?at(FACET,o.n):op(o)*({act:1.8,death:.8,start:2.5,end:2.5}[e.when]||1);if(c.turns)v*=.6;s+=v}
 for(const e of c.effects||[])if(e.when==='act')s-=c.ecost||0;return Math.round(s*10)/10}
export function budget(c){if(c.kind==='extra')return c.base.minCost>=5?20:c.base.minCost>=3?18:15;const T={char:[0,4,6,8,11,13,16,19],skill:[0,2,3,5,7,9,11,13],counter:[0,3,4,6,8,10]}[c.kind],n=c.cost;return n<T.length?T[n]:T.at(-1)+(n-T.length+1)*(c.kind==='char'?3:2)}
if(process.argv[1].endsWith('score.js')){const lim=+process.argv[2]||2;let k=0,N=0;for(const p of JSON.parse(fs.readFileSync(D+'index.json')).packs)for(const c of JSON.parse(fs.readFileSync(D+p))){N++;const s=score(c),b=budget(c),d=Math.round((s-b)*10)/10;if(Math.abs(d)>lim){k++;console.log(d>0?'偏強':'偏弱',c.id,c.name,`${s}／${b}`,(d>0?'+':'')+d)}}console.log(`共 ${N} 張，誤差超過 ${lim} 點的有 ${k} 張`)}
