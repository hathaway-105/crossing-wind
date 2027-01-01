// 帳號介面：登入、註冊、救援碼、頭像與名稱
export const acct={enabled:false,me:null};
let C,timer=null,wait=null,last='';const $=i=>document.getElementById(i);
async function api(n,d,x={}){
  let r,j;try{r=await fetch('/api/'+n,d?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d),...x}:{});j=await r.json()}catch{throw Error('連不上帳號服務，請稍後再試')}
  if(!r.ok){const e=Error(j.error||'操作失敗');e.code=r.status;throw e}return j}
function set(me,why){acct.me=me;if(me)last=JSON.stringify(me.decks);draw();C.change(why)}
function draw(){const b=$('acct'),m=acct.me;b.hidden=!acct.enabled;if(!acct.enabled)return;
  b.innerHTML=m?`${C.faceHTML(m.avatar,m.name)}<div><strong>${C.esc(m.name)}</strong><small>玩家 ID：${C.esc(m.id)}</small></div><button data-p>編輯</button>`:`${C.faceHTML(null,'?')}<div><strong>遊客</strong><small>登入後可跨裝置使用名稱、頭像和牌組</small></div><button data-l>登入／註冊</button>`;
  b.querySelector('button').onclick=m?profile:()=>login()}
/* 牌組變更後自動上傳 */
export function pushDecks(d){const s=JSON.stringify(d);if(s===last)return;acct.me.decks=d;wait=s;clearTimeout(timer);timer=setTimeout(flush,900)}
async function flush(x){if(!wait||!acct.me)return;clearTimeout(timer);const s=wait;wait=null;try{await api('decks',{decks:JSON.parse(s)},x);last=s}catch(e){if(e.code===401)return set(null);wait??=s;timer=setTimeout(flush,8000)}}
addEventListener('pagehide',()=>flush({keepalive:true}));
function form(html,go){const b=C.modal(html),f=b.querySelector('form'),er=b.querySelector('.er');f.onsubmit=async e=>{e.preventDefault();const s=f.querySelector('[type=submit]');er.textContent='';s.disabled=true;try{await go(Object.fromEntries(new FormData(f)))}catch(x){er.textContent=x.message}s.disabled=false};f.querySelector('input:not([type=file])')?.focus();return b}
const ID='<label>玩家 ID<input name="id" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="16" required></label>',PW=(l,n,a)=>`<label>${l}<input name="${n}" type="password" autocomplete="${a}" maxlength="72" required></label>`;
function login(){
  const b=form(`<h2>登入</h2><form class="form">${ID}${PW('密碼','password','current-password')}<p class="er" role="alert"></p><button class="big" type="submit">登入</button><div class="row"><button type="button" data-r>建立新帳號</button><button type="button" data-f>忘記密碼</button></div></form>`,async d=>{
    const j=await api('login',d);C.hideModal();set(j.me,'login');const g=C.guestDecks();if(!j.me.decks.length&&g.length){pushDecks(g);C.change('login')}});
  b.querySelector('[data-r]').onclick=register;b.querySelector('[data-f]').onclick=forgot}
function register(){
  const g=C.guestDecks(),b=form(`<h2>建立新帳號</h2><form class="form">${ID}<p class="hint">4–16 個英文字母、數字或底線，登入時使用，建立後不能更改。對手看不到你的 ID。</p><label>顯示名稱<input name="name" maxlength="12" autocomplete="nickname"></label>${PW('密碼（至少 8 個字）','password','new-password')}${PW('再輸入一次密碼','again','new-password')}<p class="hint">請不要使用和其他網站相同的密碼。${g.length?`這台裝置上的 ${g.length} 副自組牌組會一起存進帳號。`:''}</p><p class="er" role="alert"></p><button class="big" type="submit">建立帳號</button><button type="button" data-l>已有帳號，去登入</button></form>`,async d=>{
    if(d.password!==d.again)throw Error('兩次輸入的密碼不同');const j=await api('register',{id:d.id,name:d.name,password:d.password,decks:g});set(j.me,'login');key(j.rescue)});
  b.querySelector('[data-l]').onclick=login}
function forgot(){form(`<h2>重設密碼</h2><form class="form"><p class="hint">輸入建立帳號時取得的救援碼。</p>${ID}<label>救援碼<input name="rescue" autocomplete="off" autocapitalize="characters" required></label>${PW('新密碼（至少 8 個字）','password','new-password')}<p class="er" role="alert"></p><button class="big" type="submit">重設並登入</button></form>`,async d=>{const j=await api('reset',d);set(j.me,'login');key(j.rescue)})}
function key(k){const b=C.modal(`<h2>請保存你的救援碼</h2><div class="form"><p class="key">${C.esc(k)}</p><p class="hint">忘記密碼時只能用它找回帳號，之後不會再顯示。請截圖或抄下來，不要給別人。</p><div class="row"><button data-c>複製</button><button class="big" data-ok>我已經保存</button><span role="status"></span></div></div>`,{close:false}),s=b.querySelector('[role=status]');
  b.querySelector('[data-c]').onclick=()=>navigator.clipboard.writeText(k).then(()=>s.textContent='已複製',()=>s.textContent='請手動複製');b.querySelector('[data-ok]').onclick=()=>{C.hideModal();profile()}}
/* 頭像在玩家的裝置上裁成正方形並縮成 128×128，同時去除照片的位置等資訊 */
async function shrink(f){let m;try{m=await createImageBitmap(f)}catch{throw Error('這個圖片無法讀取，請改用 JPG、PNG 或 WebP')}
  const c=document.createElement('canvas'),z=Math.min(m.width,m.height);c.width=c.height=128;const g=c.getContext('2d');g.imageSmoothingEnabled=z>128;g.imageSmoothingQuality='high';g.drawImage(m,(m.width-z)/2,(m.height-z)/2,z,z,0,0,128,128);
  let u=c.toDataURL('image/webp',.86);if(!u.startsWith('data:image/webp'))u=c.toDataURL('image/jpeg',.86);return u}
function profile(){
  const m=acct.me;let pic;const b=form(`<h2>我的帳號</h2><form class="form"><div class="face"><span data-pv>${C.faceHTML(m.avatar,m.name)}</span><div class="row"><input type="file" id="avF" accept="image/png,image/jpeg,image/webp,image/gif" tabindex="-1" aria-label="頭像檔案"><button type="button" data-up>上傳頭像</button><button type="button" data-rm>移除</button></div></div><p class="hint">圖片會自動裁成正方形。對戰時對手看得到你的頭像和名稱。</p><label>顯示名稱<input name="name" maxlength="12" value="${C.esc(m.name)}" required></label><p class="er" role="alert"></p><button class="big" type="submit">儲存</button><hr><div class="row"><button type="button" data-pw>更改密碼</button><button type="button" data-out>登出</button></div></form>`,async d=>{const j=await api('profile',{name:d.name,...(pic!==undefined?{avatar:pic}:{})});C.hideModal();set({...j.me,decks:acct.me.decks},'profile')});
  const er=b.querySelector('.er'),pv=b.querySelector('[data-pv]'),f=b.querySelector('#avF');b.querySelector('[data-up]').onclick=()=>f.click();
  f.onchange=async()=>{if(!f.files[0])return;er.textContent='';try{pic=await shrink(f.files[0]);pv.innerHTML=C.faceHTML(pic,'')}catch(e){er.textContent=e.message}f.value=''};
  b.querySelector('[data-rm]').onclick=()=>{pic=null;pv.innerHTML=C.faceHTML(null,m.name)};
  b.querySelector('[data-pw]').onclick=()=>form(`<h2>更改密碼</h2><form class="form">${PW('目前的密碼','old','current-password')}${PW('新密碼（至少 8 個字）','password','new-password')}<p class="hint">更改後，其他裝置需要重新登入。</p><p class="er" role="alert"></p><button class="big" type="submit">更改</button></form>`,async d=>{await api('password',d);C.hideModal()});
  b.querySelector('[data-out]').onclick=async()=>{try{await flush();await api('logout',{});C.hideModal();set(null,'logout')}catch(e){er.textContent=e.message}}}
export async function initAccount(c){C=c;try{const j=await api('me');acct.enabled=!!j.enabled;if(j.me)set(j.me,'load');else draw()}catch{}}
