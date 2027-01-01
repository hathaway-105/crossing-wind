# 只點教學框出的位置，確認能從頭走到完成
import subprocess,time,os
from playwright.sync_api import sync_playwright
sv=subprocess.Popen(['node','server.js'],env={**os.environ,'PORT':'4572'});time.sleep(1);err=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for w,h in((1366,768),(390,780)):
      g=b.new_page(viewport={'width':w,'height':h});g.on('pageerror',lambda e:err.append(str(e)));g.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
      g.goto('http://localhost:4572');g.wait_for_selector('#heroCards .card');g.click('#tutor');seen=[];t=time.time();wrong=0
      while time.time()-t<150:
        g.wait_for_timeout(260)
        if g.query_selector('[data-play]'):break
        if g.evaluate("()=>__cw.busy||document.getElementById('coach').hidden"):continue
        s=g.inner_text('#coach h2')
        if s not in seen:
          seen.append(s);g.wait_for_timeout(200);g.screenshot(path=f'/tmp/t{w}_{len(seen):02d}.png')
          if s=='結束回合' and not wrong:wrong=1
          over=g.evaluate("()=>{const a=document.getElementById('ring'),c=document.getElementById('coach').getBoundingClientRect();if(a.hidden)return 0;const r=a.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return x>c.left&&x<c.right&&y>c.top&&y<c.bottom}")
          if over:print('  提示框蓋住目標：',w,s)
        n=g.query_selector('[data-next]')
        if n:n.click();continue
        r=g.evaluate("()=>{const a=document.getElementById('ring');if(a.hidden)return null;const r=a.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]}")
        if r:g.mouse.click(*r)
      ok=bool(g.query_selector('[data-play]'));g.screenshot(path=f'/tmp/t{w}_end.png');print(w,'完成' if ok else '卡住',len(seen),'步；用時',int(time.time()-t),'秒',seen[-1]);assert ok
      g.click('[data-play]');g.wait_for_selector('[data-ok]');assert g.evaluate("()=>document.getElementById('coach').hidden")
    b.close()
finally:sv.kill()
print('錯誤：',set(err) or '無')
