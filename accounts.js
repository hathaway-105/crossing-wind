// 帳號系統：註冊、登入、頭像、名稱與牌組同步。資料存在 DATABASE_URL 指定的 Postgres。
// 密碼與救援碼只存 scrypt 雜湊；登入憑證只存 SHA-256；沒有設定資料庫時自動停用，遊客仍可遊玩。
import crypto from'crypto';import{promisify}from'util';import pg from'pg';
const scrypt=promisify(crypto.scrypt),DAY=864e5,KEEP=30*DAY,COOKIE='cw_login';
const pool=process.env.DATABASE_URL?new pg.Pool({connectionString:process.env.DATABASE_URL,max:5,idleTimeoutMillis:20000,connectionTimeoutMillis:15000}):null;
pool?.on('error',e=>console.error('[帳號] 資料庫連線中斷：'+e.message));
export const enabled=!!pool;
let ready=null;
const init=()=>ready??=pool.query(`create table if not exists players(key text primary key,pid text not null,pub text unique not null,name text not null,pass text not null,rescue text not null,avatar bytea,avatar_type text,avatar_v bigint not null default 0,decks jsonb not null default '[]',created timestamptz not null default now());
 create table if not exists logins(token text primary key,key text not null references players(key) on delete cascade,expires timestamptz not null);create index if not exists logins_key on logins(key);delete from logins where expires<now();`).catch(e=>{ready=null;throw e});
const q=async(s,v)=>{await init();return(await pool.query(s,v)).rows};
if(pool)init().then(()=>console.log('[帳號] 資料庫已連線'),e=>console.error('[帳號] 資料庫連線失敗：'+e.message));
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
let busy=0;
async function hash(p,salt=crypto.randomBytes(16)){if(busy>=6)throw new Bad(503,'伺服器忙碌，請稍後再試');busy++;try{return salt.toString('hex')+':'+(await scrypt(p.normalize('NFKC'),salt,32,{N:16384,r:8,p:1})).toString('hex')}finally{busy--}}
const same=async(p,h)=>crypto.timingSafeEqual(Buffer.from((await hash(p,Buffer.from(h.split(':')[0],'hex'))).split(':')[1],'hex'),Buffer.from(h.split(':')[1],'hex'));
const DUMMY='00'.repeat(16)+':'+'00'.repeat(32);
class Bad extends Error{constructor(c,m){super(m);this.code=c}}
/* 次數限制：同一來源與同一 ID 分開計算 */
const hits=new Map;setInterval(()=>{const t=Date.now();for(const[k,v]of hits)if(v.t<t)hits.delete(k)},6e4).unref();
function limit(k,max,ms){const t=Date.now();let h=hits.get(k);if(!h||h.t<t)hits.set(k,h={n:0,t:t+ms});if(++h.n>max)throw new Bad(429,`嘗試次數過多，請 ${Math.ceil((h.t-t)/6e4)} 分鐘後再試`)}
const ipOf=r=>r.headers['cf-connecting-ip']||String(r.headers['x-forwarded-for']||'').split(',')[0].trim()||r.socket.remoteAddress;
const text=(v,n)=>typeof v==='string'&&v.length<=n?v:'';
const idOf=v=>{const s=text(v,40).trim();if(!/^[A-Za-z0-9_]{4,16}$/.test(s))throw new Bad(400,'玩家 ID 需為 4–16 個英文字母、數字或底線');return s};
const passOf=v=>{const s=text(v,200);if([...s].length<8||s.length>72)throw new Bad(400,'密碼需為 8–72 個字');return s};
export const cleanName=v=>[...text(v,200).replace(/[\p{C}\p{Zl}\p{Zp}]/gu,'').trim()].slice(0,12).join('');
function decksOf(v){
  if(!Array.isArray(v)||v.length>12)throw new Bad(400,'牌組資料格式錯誤');
  const L=(a,n)=>{if(!Array.isArray(a)||a.length>n||a.some(x=>typeof x!=='string'||!/^[a-z0-9-]{1,40}$/.test(x)))throw new Bad(400,'牌組資料格式錯誤');return a};
  return v.map(d=>({name:[...text(d?.name,64)].slice(0,16).join('')||'未命名',main:L(d?.main,50),extra:L(d?.extra,10)}))}
function imageOf(v){
  const m=text(v,90000).match(/^data:image\/(webp|png|jpeg);base64,([A-Za-z0-9+/=]+)$/);if(!m)throw new Bad(400,'頭像格式不支援');
  const b=Buffer.from(m[2],'base64'),h=b.subarray(0,12),ok={png:h.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')),jpeg:h[0]===255&&h[1]===216&&h[2]===255,webp:h.toString('latin1',0,4)==='RIFF'&&h.toString('latin1',8,12)==='WEBP'}[m[1]];
  if(!ok||b.length>65000)throw new Bad(400,'頭像檔案無法使用');return[b,'image/'+m[1]]}
const face=u=>u.avatar_v>0?`/api/avatar/${u.pub}?v=${u.avatar_v}`:null;
const out=u=>({id:u.pid,name:u.name,avatar:face(u),decks:u.decks});
const COL='p.key,p.pid,p.pub,p.name,p.avatar_v,p.decks';
const tokenOf=r=>(r.headers.cookie||'').split(/;\s*/).find(c=>c.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
async function who(r){const t=tokenOf(r);if(!t)return null;return(await q(`select ${COL} from logins l join players p on p.key=l.key where l.token=$1 and l.expires>now()`,[sha(t)]))[0]||null}
/* 對戰連線使用：回傳公開資料，不含玩家 ID */
export async function playerOf(r){if(!pool)return null;try{const u=await who(r);return u&&{pub:u.pub,name:u.name,avatar:face(u)}}catch(e){console.error('[帳號] '+e.message);return null}}
const cookie=(r,t,age)=>`${COOKIE}=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${r.headers['x-forwarded-proto']==='https'?'; Secure':''}`;
async function open(r,u){const t=crypto.randomBytes(32).toString('hex');await q('insert into logins values($1,$2,$3)',[sha(t),u.key,new Date(Date.now()+KEEP)]);return{set:cookie(r,t,KEEP/1000),body:{me:out(u)}}}
const rescue=()=>crypto.randomBytes(10).toString('hex').toUpperCase().match(/.{5}/g).join('-');
const code=v=>text(v,60).toUpperCase().replace(/[^0-9A-F]/g,'');
const need=async r=>await who(r)||(()=>{throw new Bad(401,'請重新登入')})();
const API={
  async me(r){const u=await who(r);return{body:{enabled:true,me:u&&out(u)}}},
  async register(r,d){
    const pid=idOf(d.id),p=passOf(d.password),name=cleanName(d.name)||pid;limit('reg:'+ipOf(r),8,36e5);
    const k=rescue(),[h,c]=[await hash(p),await hash(code(k))];
    const u=(await q(`insert into players as p(key,pid,pub,name,pass,rescue,decks) values($1,$2,$3,$4,$5,$6,$7) on conflict do nothing returning ${COL}`,[pid.toLowerCase(),pid,crypto.randomBytes(12).toString('hex'),name,h,c,JSON.stringify(decksOf(d.decks||[]))]))[0];
    if(!u)throw new Bad(409,'這個玩家 ID 已經有人使用');const o=await open(r,u);o.body.rescue=k;return o},
  async login(r,d){
    const key=text(d.id,40).trim().toLowerCase();limit('ip:'+ipOf(r),30,9e5);limit('id:'+key,10,9e5);
    const u=(await q(`select ${COL},p.pass from players p where key=$1`,[key]))[0],ok=await same(text(d.password,200),u?.pass||DUMMY);
    if(!u||!ok)throw new Bad(401,'玩家 ID 或密碼不正確');hits.delete('id:'+key);return open(r,u)},
  async reset(r,d){
    const key=text(d.id,40).trim().toLowerCase(),p=passOf(d.password);limit('ip:'+ipOf(r),30,9e5);limit('rs:'+key,10,9e5);
    const u=(await q(`select ${COL},p.rescue from players p where key=$1`,[key]))[0],ok=await same(code(d.rescue),u?.rescue||DUMMY);
    if(!u||!ok)throw new Bad(401,'玩家 ID 或救援碼不正確');const k=rescue();
    await q('update players set pass=$2,rescue=$3 where key=$1',[key,await hash(p),await hash(code(k))]);await q('delete from logins where key=$1',[key]);const o=await open(r,u);o.body.rescue=k;return o},
  async logout(r){const t=tokenOf(r);if(t)await q('delete from logins where token=$1',[sha(t)]);return{set:cookie(r,'',0),body:{}}},
  async profile(r,d){
    const u=await need(r);limit('pf:'+u.key,40,36e5);
    if(d.name!==undefined){const n=cleanName(d.name);if(!n)throw new Bad(400,'請輸入名稱');await q('update players set name=$2 where key=$1',[u.key,n])}
    if(d.avatar===null)await q('update players set avatar=null,avatar_type=null,avatar_v=0 where key=$1',[u.key]);
    else if(d.avatar!==undefined){const[b,t]=imageOf(d.avatar);await q('update players set avatar=$2,avatar_type=$3,avatar_v=$4 where key=$1',[u.key,b,t,Date.now()])}
    return{body:{me:out(await need(r))}}},
  async password(r,d){
    const u=await need(r),p=passOf(d.password);limit('pw:'+u.key,10,9e5);const h=(await q('select pass from players where key=$1',[u.key]))[0].pass;
    if(!await same(text(d.old,200),h))throw new Bad(401,'目前的密碼不正確');await q('update players set pass=$2 where key=$1',[u.key,await hash(p)]);await q('delete from logins where key=$1',[u.key]);return open(r,u)},
  async decks(r,d){const u=await need(r);limit('dk:'+u.key,600,36e5);await q('update players set decks=$2 where key=$1',[u.key,JSON.stringify(decksOf(d.decks))]);return{body:{}}}};
const body=r=>new Promise((ok,no)=>{let n=0;const B=[];r.on('data',b=>{n+=b.length;if(n>120000){no(new Bad(413,'資料太大'));r.destroy()}else B.push(b)});r.on('end',()=>{try{const d=JSON.parse(Buffer.concat(B));if(!d||typeof d!=='object')throw 0;ok(d)}catch{no(new Bad(400,'資料格式錯誤'))}});r.on('error',no)});
export async function handle(r,s,path){
  const send=(c,o,h={})=>s.writeHead(c,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...h}).end(JSON.stringify(o)),name=path.slice(5);
  try{
    if(!pool)return send(200,{enabled:false});
    if(r.method==='GET'&&name.startsWith('avatar/')){
      const k=name.slice(7),u=/^[0-9a-f]{24}$/.test(k)&&(await q('select avatar,avatar_type from players where pub=$1 and avatar is not null',[k]))[0];
      return u?s.writeHead(200,{'Content-Type':u.avatar_type,'Cache-Control':'public, max-age=604800','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}).end(u.avatar):send(404,{})}
    if(!Object.hasOwn(API,name))return send(404,{error:'找不到'});
    if(name==='me'){const o=await API.me(r);return send(200,o.body)}
    // 只接受同源網頁送出的 JSON，避免其他網站冒用登入狀態
    if(r.method!=='POST'||!String(r.headers['content-type']).startsWith('application/json')||(r.headers.origin&&new URL(r.headers.origin).host!==r.headers.host))return send(403,{error:'拒絕存取'});
    const o=await API[name](r,await body(r));send(200,o.body,o.set?{'Set-Cookie':o.set}:{});
  }catch(e){if(!(e instanceof Bad))console.error('[帳號] '+name+'：'+e.message);if(!s.headersSent&&!s.destroyed)send(e.code>=400&&e instanceof Bad?e.code:503,{error:e instanceof Bad?e.message:'帳號服務暫時無法使用，請稍後再試'})}}
