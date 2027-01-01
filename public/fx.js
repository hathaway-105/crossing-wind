// 特效與音效：全部以程式即時產生，沒有外部素材
const cv=document.getElementById('fx'),g=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let P=[],L=[],run=false;const COL={red:['#ff4d5e','#ffb25c','#fff0c0'],blue:['#25c8ff','#7df3ff','#e8fdff'],green:['#35f09a','#a8ff7a','#eaffd8'],yellow:['#ffc928','#fff08a','#ffffff']};
const size=()=>{cv.width=innerWidth;cv.height=innerHeight};addEventListener('resize',size);size();
const mid=r=>[r.left+r.width/2,r.top+r.height/2],R=(a,b)=>a+Math.random()*(b-a),any=a=>a[Math.random()*a.length|0];
function add(x,y,o){P.push({x,y,vx:0,vy:0,g:0,s:4,l:30,m:30,c:'#fff',...o,m:o.l||30})}
function shape(d,f){L.push({t:0,d,f});go()}
function go(){if(!run){run=true;requestAnimationFrame(tick)}}
let last=0;function tick(t){const k=Math.min(3,(t-last)/16.7||1);last=t;g.clearRect(0,0,cv.width,cv.height);
  L=L.filter(a=>{a.t+=k*16.7;g.save();a.f(Math.min(1,a.t/a.d));g.restore();return a.t<a.d});
  P=P.filter(p=>{p.x+=p.vx*k;p.y+=p.vy*k;p.vy+=p.g*k;p.l-=k;g.globalAlpha=Math.max(0,p.l/p.m);g.fillStyle=p.c;const s=p.s;g.fillRect((p.x/3|0)*3-s/2,(p.y/3|0)*3-s/2,s,s);return p.l>0});g.globalAlpha=1;
  if(P.length||L.length)requestAnimationFrame(tick);else{run=false;g.clearRect(0,0,cv.width,cv.height)}}
const burst=(x,y,c,n=26,v=6)=>{for(let i=0;i<n;i++){const a=R(0,6.3),s=R(1,v);add(x,y,{vx:Math.cos(a)*s,vy:Math.sin(a)*s,s:any([3,6,9]),c:any(c),l:R(16,38)})}go()};
export const wait=ms=>new Promise(r=>setTimeout(r,calm?ms*.35:ms));
export async function summonFx(r,attr,big){const[x,y]=mid(r),c=COL[attr],w=r.width*(big?1.5:1);sound(big?'extra':'summon');if(calm)return wait(300);
  shape(big?900:600,k=>{const q=Math.sin(k*Math.PI);g.globalAlpha=q*.75;g.fillStyle=c[0];g.fillRect(x-w/2*q,0,w*q,y+r.height/2);g.fillStyle=c[2];g.fillRect(x-w*.13*q,0,w*.26*q,y+r.height/2);
    g.globalAlpha=q;g.strokeStyle=c[1];g.lineWidth=4;for(let i=0;i<(big?3:1);i++){g.beginPath();for(let j=0;j<7;j++){const a=j*Math.PI/3+k*3*(i%2?-1:1),z=w*(.6+k*.6+i*.28);g.lineTo(x+Math.cos(a)*z,y+r.height*.4+Math.sin(a)*z*.36)}g.stroke()}});
  for(let i=0;i<(big?70:34);i++)add(x+R(-w/2,w/2),y+r.height/2,{vy:-R(2,10),s:any([3,6]),c:any(c),l:R(20,50)});go();await wait(big?700:420)}
export async function attackFx(a,b,attr){const[x,y]=mid(a),[X,Y]=mid(b),c=COL[attr],dx=X-x,dy=Y-y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;sound('atk_'+attr);if(calm)return wait(250);
  const D=380;
  if(attr==='red')shape(D,k=>{const e=k*k;for(let i=0;i<5;i++)add(x+dx*e+R(-9,9),y+dy*e+R(-9,9),{vx:-dx/len*2,vy:-dy/len*2-1,s:any([6,9,12]),c:any([...c,'#ff7a2c']),l:R(12,26)})});
  if(attr==='blue')shape(D,k=>{for(const s of[-1,1]){g.beginPath();g.strokeStyle=c[s>0?0:1];g.lineWidth=7;for(let t=Math.max(0,k-.45);t<=k;t+=.03){const w=Math.sin(t*16)*26*s;g.lineTo(x+dx*t+nx*w,y+dy*t+ny*w)}g.stroke()}add(x+dx*k,y+dy*k,{vx:R(-2,2),vy:R(-3,0),g:.2,c:c[2],s:6,l:24})});
  if(attr==='green')shape(D,k=>{for(let i=0;i<7;i++){const t=Math.max(0,k-i*.05),w=Math.sin(t*12+i*2)*34*(1-t),px=x+dx*t+nx*w,py=y+dy*t+ny*w;g.save();g.translate(px,py);g.rotate(t*14+i);g.fillStyle=c[i%3];g.beginPath();g.moveTo(-13,0);g.quadraticCurveTo(0,-11,13,0);g.quadraticCurveTo(0,11,-13,0);g.fill();g.restore()}});
  if(attr==='yellow')shape(D*.8,k=>{for(let j=0;j<3;j++){g.beginPath();g.moveTo(x,y);for(let i=1;i<9;i++){const t=i/9*Math.min(1,k*2.4),w=R(-26,26);g.lineTo(x+dx*t+nx*w,y+dy*t+ny*w)}if(k>.4)g.lineTo(X,Y);g.strokeStyle=c[j];g.lineWidth=[8,4,2][j];g.globalAlpha=1-k*.5;g.stroke()}});
  await wait(attr==='yellow'?240:D);burst(X,Y,c,34,9);shape(260,k=>{g.globalAlpha=1-k;g.strokeStyle=c[2];g.lineWidth=8*(1-k)+1;g.beginPath();g.arc(X,Y,14+k*70,0,7);g.stroke()});sound('hit');document.getElementById('board')?.animate([{translate:'0 0'},{translate:'7px -5px'},{translate:'-6px 4px'},{translate:'0 0'}],180);await wait(160)}
export async function effectFx(r,attr){const[x,y]=mid(r),c=COL[attr];sound('effect');if(!calm){shape(480,k=>{g.globalAlpha=1-k;g.strokeStyle=c[0];g.lineWidth=5;for(const q of[1,.65]){const z=(20+k*90)*q;g.strokeRect(x-z,y-z,z*2,z*2)}});burst(x,y,c,16,4)}await wait(330)}
export function destroyFx(r,attr){const c=COL[attr];sound('break');for(let i=0;i<60;i++)add(r.left+R(0,r.width),r.top+R(0,r.height),{vx:R(-3,3),vy:R(-5,1),g:.12,s:any([6,9,12]),c:any([...c,'#3b2f8f']),l:R(24,50)});go();return wait(280)}
export function textFx(r,s,c){const[x,y]=mid(r);shape(900,k=>{g.globalAlpha=1-k*k;g.font='900 34px sans-serif';g.textAlign='center';g.lineWidth=7;g.strokeStyle='#0c0a1c';g.strokeText(s,x,y-k*46);g.fillStyle=c;g.fillText(s,x,y-k*46)})}
/* ---------- 音效 ---------- */
let ac,out,on=true;try{on=localStorage.cw_sound!=='0'}catch{}
export const soundOn=()=>on;export function toggleSound(){on=!on;try{localStorage.cw_sound=on?'1':'0'}catch{}return on}
addEventListener('pointerdown',()=>{if(!ac){try{ac=new(window.AudioContext||webkitAudioContext);out=ac.createGain();out.gain.value=.32;const c=ac.createDynamicsCompressor();out.connect(c).connect(ac.destination)}catch{}}ac?.resume?.()},true);
function tone(f,t,d,{to=f,type='square',v=.3}={}){const o=ac.createOscillator(),a=ac.createGain(),s=ac.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,s);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),s+d);a.gain.setValueAtTime(0,s);a.gain.linearRampToValueAtTime(v,s+.008);a.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(a).connect(out);o.start(s);o.stop(s+d+.02)}
function noise(t,d,{f=1200,to=f,q=1,v=.4,type='bandpass'}={}){const n=ac.sampleRate*d|0,b=ac.createBuffer(1,n,ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=Math.random()*2-1;const s=ac.createBufferSource(),l=ac.createBiquadFilter(),a=ac.createGain(),w=ac.currentTime+t;s.buffer=b;l.type=type;l.Q.value=q;l.frequency.setValueAtTime(f,w);l.frequency.exponentialRampToValueAtTime(Math.max(30,to),w+d);a.gain.setValueAtTime(v,w);a.gain.exponentialRampToValueAtTime(.001,w+d);s.connect(l).connect(a).connect(out);s.start(w)}
const S={draw(){noise(0,.09,{f:2600,to:5200,v:.35});tone(880,.03,.07,{to:1320,type:'triangle',v:.16})},
 summon(){tone(110,0,.4,{to:440,type:'sawtooth',v:.22});noise(0,.35,{f:300,to:3600,v:.28});[523,784,1047].forEach((f,i)=>tone(f,.18+i*.06,.22,{type:'square',v:.13}))},
 extra(){tone(70,0,.7,{to:560,type:'sawtooth',v:.28});noise(0,.6,{f:200,to:6000,v:.35});[392,523,659,784,1175].forEach((f,i)=>tone(f,.3+i*.07,.4,{v:.14}));tone(58,.55,.5,{to:38,type:'sine',v:.6})},
 effect(){tone(1319,0,.12,{type:'triangle',v:.28});tone(1760,.08,.25,{type:'triangle',v:.25});tone(2637,.14,.3,{type:'sine',v:.1})},
 counter(){tone(988,0,.08,{v:.2});tone(740,.08,.08,{v:.2});tone(1480,.16,.28,{v:.2})},negate(){tone(620,0,.35,{to:90,type:'sawtooth',v:.25});noise(.05,.2,{f:900,to:200})},
 atk_red(){noise(0,.42,{f:400,to:2200,q:.6,v:.55});tone(140,0,.35,{to:60,type:'sawtooth',v:.2})},atk_blue(){noise(0,.4,{f:2400,to:420,q:3,v:.5});tone(330,0,.34,{to:880,type:'sine',v:.25})},
 atk_green(){for(let i=0;i<5;i++)noise(i*.06,.07,{f:3200+i*400,v:.35,q:2});tone(440,0,.3,{to:660,type:'triangle',v:.2})},atk_yellow(){for(let i=0;i<6;i++)tone(R(900,2600),i*.035,.04,{type:'sawtooth',v:.2});noise(0,.25,{f:5200,to:1400,v:.4})},
 hit(){tone(170,0,.18,{to:42,type:'sine',v:.8});noise(0,.14,{f:900,to:180,v:.5,type:'lowpass'})},break(){noise(0,.4,{f:4200,to:260,v:.45});[740,554,415,277].forEach((f,i)=>tone(f,i*.05,.09,{v:.14}))},
 heal(){[659,831,988].forEach((f,i)=>tone(f,i*.07,.2,{type:'triangle',v:.2}))},turn(){tone(392,0,.14,{type:'triangle',v:.3});tone(587,.12,.3,{type:'triangle',v:.3})},click(){tone(1200,0,.03,{v:.1})},
 win(){[523,659,784,1047,784,1047].forEach((f,i)=>tone(f,i*.13,.3,{v:.18}))},lose(){[440,392,330,220].forEach((f,i)=>tone(f,i*.2,.4,{type:'triangle',v:.25}))}};
export function sound(n){if(on&&ac&&ac.state==='running')try{S[n]?.()}catch{}}
