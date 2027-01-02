# 對戰全程用真正的點擊操作：每次點卡都要先看到放大卡面，按下動作鈕才會執行；另測費用篩選
import subprocess,time,os,re
from playwright.sync_api import sync_playwright
sv=subprocess.Popen(['node','server.js'],env={**os.environ,'PORT':'4579'},stdout=subprocess.DEVNULL);time.sleep(1);err=[]
ST="()=>{const w=__cw,v=w.v;if(!v||w.busy)return null;if(v.winner!==null)return{k:'over'};const q=v.pending;if(!q||q.wait)return null;return{k:q.kind,q:JSON.parse(JSON.stringify(q)),sig:JSON.stringify([v.me.cost,v.me.hand.length,v.me.chars,v.me.ex,v.op.chars,v.op.ex,v.op.life])}}"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for w,h in((1366,768),(390,780)):
      g=b.new_context(viewport={'width':w,'height':h},has_touch=w<500).new_page();g.on('pageerror',lambda e:err.append(str(e)));g.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
      g.goto('http://localhost:4579');g.wait_for_selector('#heroCards .card');g.click('#toDeck')
      N=lambda:int(re.match(r'\d+',g.inner_text('#fN'))[0]);allc=N();g.click('.fc [data-n="3"]');n3=N();g.click('.fc [data-n="5"]');n35=N();g.select_option('#fK','char');nc=N();g.screenshot(path=f'/tmp/k_deck{w}.png')
      assert 0<n3<n35<allc and nc<n35;cs=g.evaluate("()=>[...document.querySelectorAll('#pool .pc .card b:first-of-type')].map(x=>x.textContent)");assert set(cs)=={'3','5'},set(cs)
      g.click('.fc [data-n="3"]');g.click('.fc [data-n="5"]');g.select_option('#fK','');assert N()==allc;g.click('#dBack')
      g.select_option('#deckSel','0');g.select_option('#aiSel','1');g.click('#solo');seen={};t=time.time();tries=0
      def peek(loc,label,want):
        s0=g.evaluate(ST);loc.evaluate("e=>e.click()") if w<500 else loc.click(force=True,position={'x':12,'y':12})
        assert g.is_visible('#pop .pv .card') and g.inner_text('#pop h3'),label;s1=g.evaluate(ST)
        assert s0 is None or s1 is None or s0['sig']==s1['sig'],'看卡面時不可執行'
        r=g.evaluate("()=>{const a=document.querySelector('.peek').getBoundingClientRect(),b=document.querySelector('.pa').getBoundingClientRect();return a.top>=0&&a.left>=0&&a.right<=innerWidth+1&&b.bottom<=innerHeight+1}");assert r,'放大卡面超出畫面 '+label
        if label not in seen:seen[label]=0;g.screenshot(path=f'/tmp/k_{w}_{label}.png')
        seen[label]+=1;B=g.locator('#pop .pa button',has_text=want);assert B.count(),(label,want,g.inner_text('#pop .pa'));B.first.click();g.wait_for_timeout(60)
      while time.time()-t<170:
        s=g.evaluate(ST)
        if not s:g.wait_for_timeout(120);continue
        if s['k']=='over':break
        q=s['q'];k=s['k'];U=lambda u:g.locator(f'#board [data-u="{u}"]');HC=lambda u:g.locator(f'#myHand [data-h="{u}"]')
        if k=='mulligan':
          o=q['options'][0];peek(g.locator(f'#modal [data-o="{o}"]'),'更換手牌','更換這張');assert '更換 1 張' in g.inner_text('[data-ok]');g.click('[data-ok]')
        elif k=='respond':
          o=q['options'][0]
          if HC(o).count():peek(HC(o),'反擊','發動反擊')
          else:g.click('#tip button')
        elif k=='choose':
          o=q['options'][0]
          if g.locator(f'#modal [data-o="{o}"]').count() and g.is_visible('#modal'):
            peek(g.locator(f'#modal [data-o="{o}"]'),'選牌','選擇這張')
            if q['max']>1:
              for x in q['options'][1:q['min']]:peek(g.locator(f'#modal [data-o="{x}"]'),'選牌','選擇這張')
              g.click('[data-ok]')
          elif isinstance(o,str):
            if o=='yes':g.click('[data-y]')
            else:g.locator(f'[data-s="{o}"]').evaluate('e=>e.click()')
          else:
            peek(U(o),'選對象','選擇這名角色')
            if q['max']>1 or q['min']==0:g.locator('#tip button',has_text='確定').click()
        elif k=='battle':
          x=q['can']['attack'][0];peek(U(x['uid']),'攻擊者','用這名角色攻擊');y=x['targets'][0]
          if y=='face':g.evaluate("()=>document.getElementById('opBar').click()")
          else:peek(U(y),'攻擊目標','攻擊這名角色')
        else:
          c=q['can']
          if c['extra']:
            g.locator('#board [data-k="ex"]').evaluate('e=>e.click()');x=c['extra'][0];peek(g.locator(f'#modal [data-e="{x["uid"]}"]'),'額外','額外召喚');peek(U(x['bases'][0]),'基底','疊放在這張卡上');g.locator('.cell.pick').first.evaluate('e=>e.click()')
          elif c['summon']:peek(HC(c['summon'][-1]),'召喚','攻擊表示召喚');g.locator('.cell.pick').first.evaluate('e=>e.click()')
          elif c['skill']:peek(HC(c['skill'][0]),'技能','使用技能')
          elif c['act']:peek(U(c['act'][0]),'發動','發動效果')
          else:g.click('#bBattle' if c['battle'] else '#bEnd')
        g.wait_for_timeout(50)
      print(w,'卡片',allc,'費用3',n3,'費用3+5',n35,'只看角色',nc,'｜結束',(s or {}).get('k'),seen)
    b.close()
finally:sv.kill()
print('錯誤：',set(err) or '無')
