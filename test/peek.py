# 對戰全程用真正的操作：攻擊與選對象直接點選或拖曳，手牌與檢索先放大；長按／右鍵查看；另測費用篩選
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
        s0=g.evaluate(ST);loc.evaluate("e=>e.click()") if w<500 else (g.mouse.move(w-4,h//2),g.wait_for_timeout(200),loc.click(force=True,position={'x':12,'y':12}))
        assert g.is_visible('#pop .pv .card') and g.inner_text('#pop h3'),label;s1=g.evaluate(ST)
        assert s0 is None or s1 is None or s0['sig']==s1['sig'],'看卡面時不可執行'
        r=g.evaluate("()=>{const a=document.querySelector('.peek').getBoundingClientRect(),b=document.querySelector('.pa').getBoundingClientRect();return a.top>=0&&a.left>=0&&a.right<=innerWidth+1&&b.bottom<=innerHeight+1}");assert r,'放大卡面超出畫面 '+label
        if label not in seen:seen[label]=0;g.screenshot(path=f'/tmp/k_{w}_{label}.png')
        seen[label]+=1;B=g.locator('#pop .pa button',has_text=want);assert B.count(),(label,want,g.inner_text('#pop .pa'),g.inner_text('#pop h3'),loc.get_attribute('aria-label') if loc.count() else '已不在',s0 and s0['k'],g.evaluate('()=>[__cw.busy,__cw.v.pending?.kind,JSON.stringify(__cw.v.pending?.can?.summon),__cw.v.me.hand.map(x=>x.uid+x.cid).join()]'));B.first.click();g.wait_for_timeout(60)
      def direct(loc,label):loc.evaluate('e=>e.click()');assert not g.is_visible('#pop'),label;seen[label]=seen.get(label,0)+1
      cdp=g.context.new_cdp_session(g);C=lambda l:(lambda r:(r['x']+r['width']/2,r['y']+r['height']/2))(l.bounding_box());n=[0]
      def touch(kind,p=None):cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':p[0],'y':p[1]}] if p else []})
      def drag(a,z,shot=None):
        pts=[(a[0]+(z[0]-a[0])*i/8,a[1]+(z[1]-a[1])*i/8) for i in range(9)]
        if w<500:
          touch('touchStart',a)
          for q_ in pts[1:]:touch('touchMove',q_)
        else:
          g.mouse.move(*a);g.mouse.down()
          for q_ in pts[1:]:g.mouse.move(*q_)
        assert g.locator('#aimLine').count()==1 and g.locator('.ghost').count()==1,'沒有開始拖曳'
        if shot:g.screenshot(path=shot)
        touch('touchEnd') if w<500 else g.mouse.up()
        assert not g.locator('#aimLine,.ghost,.aim').count(),'拖曳殘留'
      def attack(x,U):
        n[0]+=1;a,y=U(x['uid']),x['targets'][0];tgt=g.locator('#opBar') if y=='face' else U(y);sg=lambda:(g.evaluate(ST) or {}).get('sig')
        if n[0]==1:
          s0=sg();p=C(a)
          if w<500:touch('touchStart',p);g.wait_for_timeout(600);assert g.is_visible('#pop'),'長按沒有放大';touch('touchEnd')
          else:a.click(button='right',force=True);assert g.is_visible('#pop'),'右鍵沒有放大'
          g.wait_for_timeout(100);assert g.is_visible('#pop');assert '目前' in g.inner_text('#pop');g.screenshot(path=f'/tmp/k_{w}_長按.png');g.wait_for_timeout(950);g.locator('#pop .pa button').last.click();assert sg()==s0
          drag(p,C(g.locator('#myBar')));assert sg()==s0 and not g.locator('.unit.sel').count(),'拖到無效位置應取消';seen['查看＋取消拖曳']=1
        if n[0]%2:drag(C(a),C(tgt),f'/tmp/k_{w}_拖曳.png' if n[0]==1 else None);k='拖曳攻擊'
        else:
          for l in(a,tgt):
            l.click(force=True,position=None if l is not a else None);assert not g.is_visible('#pop')
          k='點選攻擊'
        g.wait_for_timeout(30);assert g.evaluate("()=>__cw.busy||!__cw.v.pending||__cw.v.pending.wait||__cw.v.pending.kind!=='battle'||1");seen[k+('玩家' if y=='face' else '角色')]=seen.get(k+('玩家' if y=='face' else '角色'),0)+1
        s1=g.evaluate(ST);assert s1 is None or s1['k']!='battle' or s1['sig']!=s0_[0],'攻擊沒有送出'
      s0_=['']
      while time.time()-t<170:
        s=g.evaluate(ST)
        if not s:g.wait_for_timeout(120);continue
        if s['k']=='over':break
        s0_[0]=s['sig'];q=s['q'];k=s['k'];U=lambda u:g.locator(f'#board [data-u="{u}"]');HC=lambda u:g.locator(f'#myHand [data-h="{u}"]')
        if k=='mulligan':
          o=q['options'][0];g.locator(f'#modal [data-o="{o}"]').click();assert not g.is_visible('#pop');assert '更換 1 張' in g.inner_text('[data-ok]');g.click('[data-ok]')
        elif k=='respond':
          o=q['options'][0]
          if HC(o).count():peek(HC(o),'反擊','發動反擊')
          else:g.click('#tip button')
        elif k=='choose':
          o=q['options'][0]
          if g.locator(f'#modal [data-o="{o}"]').count() and g.is_visible('#modal'):
            if not q.get('cards'):
              for x in q['options'][:q['min']]:g.locator(f'#modal [data-o="{x}"]').evaluate('e=>e.click()')
              assert not g.is_visible('#pop');seen['捨棄']=seen.get('捨棄',0)+1;g.click('[data-ok]');continue
            peek(g.locator(f'#modal [data-o="{o}"]'),'選牌','選擇這張')
            if q['max']>1:
              for x in q['options'][1:q['min']]:peek(g.locator(f'#modal [data-o="{x}"]'),'選牌','選擇這張')
              g.click('[data-ok]')
          elif isinstance(o,str):
            if o=='yes':g.click('[data-y]')
            else:g.locator(f'[data-s="{o}"]').evaluate('e=>e.click()')
          else:
            direct(U(o),'選對象')
            if q['max']>1 or q['min']==0:g.locator('#tip button',has_text='確定').click()
        elif k=='battle':
          attack(q['can']['attack'][0],U)
        else:
          c=q['can']
          if c['extra']:
            g.locator('#board [data-k="ex"]').evaluate('e=>e.click()');x=c['extra'][0];peek(g.locator(f'#modal [data-e="{x["uid"]}"]'),'額外','額外召喚');direct(U(x['bases'][0]),'基底');g.locator('.cell.pick').first.evaluate('e=>e.click()')
          elif c['summon']:peek(HC(c['summon'][-1]),'召喚','攻擊表示召喚');g.locator('.cell.pick').first.evaluate('e=>e.click()')
          elif c['skill']:peek(HC(c['skill'][0]),'技能','使用技能')
          elif c['act']:peek(U(c['act'][0]),'發動','發動效果')
          else:g.click('#bBattle' if c['battle'] else '#bEnd')
        g.wait_for_timeout(50)
      print(w,'卡片',allc,'費用3',n3,'費用3+5',n35,'只看角色',nc,'｜結束',(s or {}).get('k'),seen)
    b.close()
finally:sv.kill()
print('錯誤：',set(err) or '無')
