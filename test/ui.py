import subprocess,time,sys
from playwright.sync_api import sync_playwright
sv=subprocess.Popen(['node','server.js'],env={**__import__('os').environ,'PORT':'4571'})
time.sleep(1);err=[]
AUTO='''()=>{const w=window.__cw,v=w.v;if(!v||w.busy||v.winner!==null||!v.pending||v.pending.wait)return v&&v.winner!==null?'over':'';const q=v.pending,c=q.can;let a;
if(q.kind==='mulligan')a=[];else if(q.kind==='respond')a=q.options[0];else if(q.kind==='choose')a=q.options.slice(0,Math.max(q.min,1));else if(q.kind==='battle'){const x=c.attack[0];a={a:'attack',uid:x.uid,target:x.targets[0]}}
else if(c.extra.length)a={a:'extra',uid:c.extra[0].uid,base:c.extra[0].bases[0],slot:v.me.ex.indexOf(null)};else if(c.summon.length)a={a:'summon',uid:c.summon.at(-1),slot:v.me.chars.indexOf(null),pos:v.turn%5?'atk':'def'};else if(c.skill.length)a={a:'skill',uid:c.skill[0]};else a={a:c.battle?'battle':'end'};w.act(a);return q.kind}'''
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);
    def page(w,h):
        g=b.new_context(viewport={'width':w,'height':h},locale='zh-TW').new_page();g.on('pageerror',lambda e:err.append(str(e)));g.on('console',lambda m:err.append(m.text) if m.type=='error' else None);g.goto('http://localhost:4571');g.wait_for_selector('#heroCards .card');g.wait_for_timeout(600);return g
    a=page(1440,810);a.screenshot(path='/tmp/u_home.png');a.click('#toDeck');a.wait_for_timeout(700);a.screenshot(path='/tmp/u_deck.png');a.click('#dNew');q=a.locator('#pool .pc >> nth=3');n=int(q.locator('.qty').inner_text());q.locator('.qty').click();q.locator('[data-d="-1"]' if n else '[data-d="1"]').click();assert int(q.locator('output').inner_text())==(n-1 if n else n+1);a.click('#dBack')
    # 真人操作路徑：點手牌→召喚→點格子
    a.select_option('#deckSel','0');a.click('#solo');a.wait_for_selector('[data-ok]');a.screenshot(path='/tmp/u_mul.png');a.click('[data-ok]')
    for _ in range(200):
        a.wait_for_timeout(300);k=a.evaluate('()=>__cw.busy?"":__cw.v.pending?.wait?"":__cw.v.pending?.kind')
        if k=='main' and a.evaluate('()=>__cw.v.pending.can.summon.length'):break
        if k=='main':a.click('#bEnd')
        elif k:a.evaluate(AUTO)
    a.locator('.hc.can').first.click(position={'x':20,'y':20});a.click('#pop button >> nth=0');a.wait_for_timeout(150);print('提示：',a.inner_text('#tip'));
    if a.query_selector('.cell.pick'):a.click('.cell.pick >> nth=2')
    a.wait_for_timeout(330);a.screenshot(path='/tmp/u_sum.png')
    t=time.time();shot=0
    while time.time()-t<150:
        r=a.evaluate(AUTO);a.wait_for_timeout(130)
        if r=='battle' and shot<4:a.wait_for_timeout(120);a.screenshot(path=f'/tmp/u_atk{shot}.png');shot+=1
        if r=='over':break
    a.wait_for_timeout(600);a.screenshot(path='/tmp/u_end.png');print('單機',r,a.evaluate('()=>__cw.v.reason'))
    x,y=page(1280,720),page(390,780);x.select_option('#deckSel','1');y.select_option('#deckSel','3');x.click('#queue');x.wait_for_timeout(400);y.click('#queue');y.wait_for_timeout(900)
    t=time.time()
    while time.time()-t<60:
        for g in(x,y):r=g.evaluate(AUTO)
        x.wait_for_timeout(120)
        if r=='over':break
    x.screenshot(path='/tmp/u_net.png');y.screenshot(path='/tmp/u_mob.png');print('線上 回合',x.evaluate('()=>__cw.v.turn'),y.evaluate('()=>__cw.v.turn'));b.close()
finally:sv.kill()
print('錯誤：',set(err) or '無')
