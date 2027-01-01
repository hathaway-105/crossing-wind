// 將 source-cards.txt 轉成遊戲讀取的 JSON（基礎卡組用；之後新增卡片可直接寫 JSON）
import fs from 'fs';
const W={S:'summon',A:'act',D:'death',T:'start',E:'end',P:'play'},TGT=['opp','ally','other','allOpp','allAlly','adjAlly','colOpp','attacker','self'];
let attr,field,mode='char',n={},out=[],decks={};
const kws=s=>{const r={};for(const k of s.split(',').filter(Boolean)){const m=k.match(/^([a-z]+)(\d*)$/);r[m[1]]=+(m[2]||1)}return r};
const op=s=>{const a=s.trim().split(' '),o={op:a[0]};
  if(o.op==='search'||o.op==='revive'){o.filter=a[1]==='field'?{field}:a[1]==='any'?{}:{kind:a[1]};if(a[2])o.filter.maxCost=+a[2];return o}
  if(o.op==='kw')return{op:'kw',kw:a[1],n:+a[2],to:a[3]};if(o.op==='toDeck')return{op:'toDeck',may:true};
  for(const x of a.slice(1)){if(TGT.includes(x))o.to=x;else if(/^-?\d+$/.test(x))o.n=+x;else throw Error('語法 '+s)}return o};
const effs=s=>s.split(';').filter(Boolean).map(e=>{const[,w,b,r]=e.match(/^([SADTEP])(!?):(.+)$/);return{when:W[w],...(b?{by:'effect'}:{}),ops:r.split(',').map(op)}});
for(const L of fs.readFileSync('tools/source-cards.txt','utf8').split('\n')){
  if(!L.trim())continue;
  if(L[0]==='@'){[attr,field]=L.slice(1).split(' ');mode='char';n[attr]=0;decks[attr]={name:field,main:[],extra:[]};continue}
  if(L[0]==='*'){mode=L.slice(1);continue}
  const id=`${attr}-${String(++n[attr]).padStart(3,'0')}`,F=L.split('|'),free=F[0][0]==='!',c={id,name:free?F[0].slice(1):`${field}・${F[0]}`,attr,kind:mode};
  if(mode==='char'||mode==='extra'){
    const[a,l]=F[3].split('/');Object.assign(c,{cost:mode==='extra'?0:+F[1],ecost:+F[2],atk:+a,life:+l,race:free?'動物種':'人類種',type:F[4],kw:kws(F[5]),effects:effs(F[6]),art:F[7]});
    if(mode==='extra'){const t=F[9];c.base=t.includes('base field')?{field}:{attr};const m=t.match(/ life(\d) pay/);if(m)c.base.minLife=+m[1];c.base.minCost=+F[1]-1;c.pay={};const p=t.match(/pay (discard|life)(\d)/);c.pay[p[1]]=+p[2]}
  }else{
    c.cost=+F[1];if(F[5]==='persist')c.persist=true;
    if(mode==='counter'){const[a,b]=F[5].split(' ');c.trigger={on:a.split(','),by:b}}
    if(F[6].startsWith('AURA'))c.aura={to:'allAlly',n:+F[6].split(' ')[1]},c.effects=[];else c.effects=effs(F[6]);
    c.art=F[7]}
  out.push(c);decks[attr][mode==='extra'?'extra':'main'].push(id)}
fs.writeFileSync('public/cards/base.json','[\n'+out.map(c=>JSON.stringify(c)).join(',\n')+'\n]\n');
fs.writeFileSync('public/cards/index.json',JSON.stringify({version:'1.0.1',packs:['base.json']},null,1));
fs.writeFileSync('public/cards/decks.json',JSON.stringify(decks));
for(const a in decks)console.log(a,decks[a].main.length,decks[a].extra.length);
