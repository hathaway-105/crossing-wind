# 牌組編輯：數字開啟＋－、上下限、點卡面不加入、基礎牌組鎖定
import subprocess,time,os
from playwright.sync_api import sync_playwright
sv=subprocess.Popen(['node','server.js'],env={**os.environ,'PORT':'4576'},stdout=subprocess.DEVNULL);time.sleep(1);err=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for w,h in((1366,768),(390,844)):
      g=b.new_context(viewport={'width':w,'height':h},has_touch=w<500).new_page();g.on('pageerror',lambda e:err.append(str(e)))
      tot=lambda:g.evaluate("(JSON.parse(localStorage.cw_decks||'[]').at(-1)||{main:[],extra:[]})")
      g.goto('http://localhost:4576');g.wait_for_selector('#heroCards .card');g.click('#toDeck')
      c=g.locator('#pool .pc').nth(3);c.locator('.qty').click();assert '複製' in g.inner_text('#dState') and not g.locator('.step').count()
      g.click('#dNew');m=len(tot()['main'])
      c.locator('.face').click(position={'x':40,'y':90});assert len(tot()['main'])==m;assert g.is_visible('#modal');g.keyboard.press('Escape');g.wait_for_timeout(200)
      if g.is_visible('#modal'):g.locator('#modal button').last.click()
      g.fill('#fQ','諾亞');g.wait_for_timeout(200);c=g.locator('#pool .pc').nth(1);assert c.locator('.qty').inner_text()=='0'
      c.locator('.qty').click();assert len(tot()['main'])==m,'開啟時不可加入'
      minus,plus,out=c.locator('[data-d="-1"]'),c.locator('[data-d="1"]'),c.locator('output')
      minus.click(force=True);assert out.inner_text()=='0'
      for i in(1,2,3):plus.click();assert out.inner_text()==str(i)
      plus.click(force=True);assert out.inner_text()=='3' and '最多' in g.inner_text('#dState');assert len(tot()['main'])==m+3
      g.screenshot(path=f'/tmp/d_{w}.png')
      minus.click();assert out.inner_text()=='2' and len(tot()['main'])==m+2
      c2=g.locator('#pool .pc').nth(4);c2.locator('.qty').click();assert g.locator('.step').count()==1;c2.locator('[data-d="1"]').click();assert 'noah-005' in tot()['extra']
      g.click('#dList h3 >> nth=0');assert g.locator('.step').count()==0;assert c.locator('.qty').inner_text()=='2'
      g.locator('#dList [data-r="noah-002"]').click();assert c.locator('.qty').inner_text()=='1'
      g.reload();g.wait_for_selector('#heroCards .card');assert tot()['main'].count('noah-002')==1;print(w,'通過')
    b.close()
finally:sv.kill()
print('錯誤',err or '無')
