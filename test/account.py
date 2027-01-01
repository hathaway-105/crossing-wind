# 需要 DATABASE_URL 指向「測試用」資料庫
import os,subprocess,time,json,urllib.request,urllib.error,random
from PIL import Image
from playwright.sync_api import sync_playwright
P='4574';U='http://localhost:'+P;env={**os.environ,'PORT':P}
def boot():
  s=subprocess.Popen(['node','server.js'],env=env);time.sleep(1.5);return s
sv=boot();err=[];pid='Tester_%d'%random.randint(1000,9999);pw='測試密碼 pass1234'
def post(n,d,h={}):
  try:r=urllib.request.urlopen(urllib.request.Request(U+'/api/'+n,json.dumps(d).encode(),{'Content-Type':'application/json',**h}));return r.status,json.loads(r.read())
  except urllib.error.HTTPError as e:return e.code,json.loads(e.read())
Image.new('RGB',(900,600),(220,60,90)).save('/tmp/face.png')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def page(w,h):
      g=b.new_context(viewport={'width':w,'height':h}).new_page();g.on('pageerror',lambda e:err.append(str(e)));g.goto(U);g.wait_for_selector('#acct button');return g
    a=page(1366,800)
    a.click('#toDeck');a.click('#dNew');a.fill('#dName','遊客牌組');a.press('#dName','Tab');a.click('#dBack')   # 遊客先組一副牌
    a.click('#acct [data-l]');a.click('#modal [data-r]');a.screenshot(path='/tmp/a_reg.png');a.fill('[name=id]',pid);a.fill('[name=name]','<b>風行者</b>');a.fill('[name=password]',pw);a.fill('[name=again]',pw+'x');a.click('#modal [type=submit]');a.wait_for_function("()=>document.querySelector('.er').textContent.includes('不同')")
    a.fill('[name=name]','風行者');a.fill('[name=again]',pw);a.click('#modal [type=submit]');a.wait_for_selector('.key');key=a.inner_text('.key');a.screenshot(path='/tmp/a_key.png');a.click('#modal [data-ok]')
    a.set_input_files('#avF','/tmp/face.png');a.wait_for_selector('[data-pv] img');a.screenshot(path='/tmp/a_prof.png');a.click('#modal [type=submit]');a.wait_for_selector('#acct img');assert '遊客牌組' in a.inner_text('#deckSel')
    a.click('#toDeck');a.click('#dNew');a.fill('#dName','帳號牌組');a.press('#dName','Tab');a.click('#dBack');a.wait_for_timeout(1500)
    sv.kill();sv.wait();sv=boot()                                                     # 伺服器重啟後資料仍在
    m=page(390,800);m.click('#acct [data-l]');m.fill('[name=id]',pid.upper());m.fill('[name=password]','wrong-password');m.click('#modal [type=submit]');m.wait_for_function("()=>document.querySelector('.er').textContent.includes('不正確')")
    m.fill('[name=password]',pw);m.click('#modal [type=submit]');m.wait_for_selector('#acct img');t=m.inner_text('#acct')+m.inner_text('#deckSel');assert all(x in t for x in('風行者',pid,'遊客牌組','帳號牌組')),t;m.wait_for_timeout(500);m.screenshot(path='/tmp/a_mob.png');m.reload();m.wait_for_selector('#acct img');print('手機登入取得名稱、頭像與牌組：通過')
    g=page(1280,760);g.fill('#nick','訪客乙');g.click('#queue');g.wait_for_timeout(500);m.select_option('#deckSel','1');m.click('#queue')
    for x in(g,m):x.wait_for_selector('#duel:not([hidden]) .bar .av')
    g.wait_for_timeout(900);assert '風行者' in g.inner_text('#opBar') and g.query_selector('#opBar img.av') and pid not in g.content();g.screenshot(path='/tmp/a_duel.png');print('對戰顯示名稱與頭像、且不洩漏玩家 ID：通過')
    a.reload();a.wait_for_selector('#acct img');a.click('#acct [data-p]');a.click('#modal [data-out]');a.wait_for_selector('[data-l]');assert '帳號牌組' not in a.inner_text('#deckSel') and '遊客牌組' in a.inner_text('#deckSel');print('登出後回到遊客資料：通過')
    a.click('#acct [data-l]');a.click('#modal [data-f]');a.fill('[name=id]',pid);a.fill('[name=rescue]',key.lower());a.fill('[name=password]','new-password-2');a.click('#modal [type=submit]');a.wait_for_selector('.key');assert a.inner_text('.key')!=key;print('救援碼重設密碼：通過')
    m.reload();m.wait_for_selector('#acct [data-l]',state='attached');m.wait_for_timeout(900);assert m.is_visible('#duel') and '風行者' in m.inner_text('#myBar');print('重設後其他裝置登出，進行中的對戰不中斷：通過');b.close()
  assert post('register',{'id':pid.lower(),'password':'abcdefgh'})[0]==409;assert post('register',{'id':'a b','password':'abcdefgh'})[0]==400;assert post('register',{'id':'okok1','password':'short'})[0]==400
  assert post('profile',{'name':'x'})[0]==401;assert post('login',{'id':pid,'password':'x'},{'Origin':'https://evil.example'})[0]==403;assert post('login',{'id':"' or 1=1--",'password':'x'})[0]==401;assert post('constructor',{})[0]==404
  r=[post('login',{'id':pid,'password':'guess%d'%i})[0] for i in range(12)];assert r[-1]==429,r;print('重複 ID、格式、跨站、注入與猜密碼限制：通過')
  d=subprocess.run(['psql',os.environ['DATABASE_URL'],'-Atc','select pass,rescue from players'],capture_output=True,text=True).stdout;assert pw not in d and 'new-password' not in d and d;print('資料庫只存雜湊：通過')
finally:sv.kill()
print('錯誤：',err or '無')
