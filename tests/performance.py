"""Run python tests/performance.py PORT RUN_NAME with Chrome installed."""
from playwright.sync_api import sync_playwright
import json,sys
from pathlib import Path
out=Path("docs/pavilion");out.mkdir(exist_ok=True,parents=True)
url='http://localhost:'+sys.argv[1]
with sync_playwright() as w:
 b=w.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 print(b.version)
 p=b.new_page(viewport=dict(width=1024,height=720),color_scheme='light')
 p.goto(url,wait_until="domcontentloaded")
 p.locator(".viewProfile").click()
 p.locator(".documents").wait_for()
 stats={"profile":round(p.evaluate("performance.now()"))}
 p.close()
 p=b.new_page(viewport=dict(width=1024,height=720),color_scheme='light')
 p.on("pageerror",lambda e:print("error",e))
 p.add_init_script("""new MutationObserver(()=>{if(!window.readyTime&&document.querySelector("[data-status=ready]"))window.readyTime=performance.now()}).observe(document,{subtree:true,attributes:true,attributeFilter:["data-status"]});window.observed=[];window.__THREE_DEVTOOLS__=new EventTarget();__THREE_DEVTOOLS__.addEventListener('observe',e=>observed.push(e.detail));""")
 p.goto(url,wait_until='domcontentloaded')
 p.wait_for_selector('[data-status=ready]')
 stats['ready']=round(p.evaluate('readyTime'))
 p.wait_for_timeout(950)
 stats['bytes']=p.evaluate('performance.getEntriesByType("navigation").concat(performance.getEntriesByType("resource")).reduce((s,r)=>s+r.transferSize,0)')
 print(stats)
 p.locator('.explore').click()
 p.locator('.hint').wait_for();p.locator('.hint').click()
 p.wait_for_timeout(600)
 def measure(name,key=None,n=34):
  if key:p.keyboard.down(key)
  a=p.evaluate("""async n=>{const times=[];for(let i=0;i<=n;i++)times.push(await new Promise(requestAnimationFrame));return times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)}""",n)
  if key:p.keyboard.up(key)
  stats[name]=[round(a[j],1) for j in [n//2,int(.95*n),-1]]
  print(name,stats[name])
 measure("walk","s",18)
 measure("return","w",18)
 p.wait_for_timeout(400)
 print(p.locator('.actions').inner_text())
 p.keyboard.press('f')
 measure("mount",n=22)
 p.wait_for_selector('[data-mode=RIDING]')
 measure("ride","w",32)
 p.keyboard.down('Space');p.wait_for_timeout(1000);p.keyboard.up('Space')
 p.locator('header select').select_option("Dark")
 measure("theme",n=20)
 p.get_by_role('button',name='World guide').click()
 p.locator('.entry button:first-child').nth(3).click()
 measure("fourth",n=22)
 (out/(sys.argv[2]+'.json')).write_text(json.dumps(stats,indent=2))
 b.close()
