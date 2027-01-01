import fs from 'fs';import{Game,aiMove,checkDeck}from'../public/engine.js';
const cards=JSON.parse(fs.readFileSync('public/cards/base.json')),db=Object.fromEntries(cards.map(c=>[c.id,c])),D=JSON.parse(fs.readFileSync('public/cards/decks.json')),K=Object.keys(D);
const win={},play={},why={};let games=0,turns=0,firstW=0;for(const k of K){win[k]=[0,0];const e=checkDeck(db,D[k]);if(e)throw Error(k+e)}
const N=+process.argv[2]||25,used=new Set;
for(let s=0;s<N;s++)for(const a of K)for(const b of K){
  const g=new Game(db,[D[a],D[b]],[a,b],s*977+games);let n=0;
  const total=()=>[0,1].reduce((t,p)=>{const P=g.P[p];return t+P.hand.length+P.deck.length+P.extra.length+P.grave.length+P.skills.filter(Boolean).length+g.units(p).reduce((x,u)=>x+1+u.layers.length,0)},0);
  while(!g.over&&n++<4000){const p=g.pending.player,m=aiMove(g,p),e=g.submit(p,m);if(e)throw Error(`${a}/${b} ${e} ${JSON.stringify(m)} ${JSON.stringify(g.pending)}`);
    for(const P of g.P)if(P.cost<0||P.cap>20||P.cost>20)throw Error('費用異常');
    for(const x of g.take())if(x.cid)used.add(x.cid);
    if(g.pending&&['main','battle'].includes(g.pending.kind)&&total()!==80)throw Error('卡片總數異常 '+total()+g.log.slice(-5))
    const v=JSON.stringify(g.view(0));if(JSON.parse(v).op.hand)throw Error('洩漏手牌')}
  if(!g.over)throw Error('未結束');games++;turns+=g.turn;win[a][1]++;win[b][1]++;win[[a,b][g.winner]][0]++;if(g.winner===g.first)firstW++;const w=g.reason.split(' ').pop();why[w]=(why[w]||0)+1}
console.log(games,'場；平均回合',(turns/games).toFixed(1),'；先攻勝率',(firstW/games*100).toFixed(0)+'%',why);
for(const k of K)console.log(k,(win[k][0]/win[k][1]*100).toFixed(0)+'%');
console.log('未出現過的卡：',cards.filter(c=>!used.has(c.id)).map(c=>c.name).join('、')||'無');
