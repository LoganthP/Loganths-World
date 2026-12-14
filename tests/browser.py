"""Run with python tests/browser.py [URL] [chrome|msedge|firefox|webkit] [desktop|ios|android|fallback|smoke]"""
from playwright.sync_api import sync_playwright
import sys, pathlib
url,channel,mode=(sys.argv[1:]+['']*3)[:3]
url=url or 'http://localhost:4300'
channel=channel or 'chrome'
mode=mode or 'desktop'
out=pathlib.Path('docs/screenshots')
with sync_playwright() as pw:
    engine=getattr(pw,channel,None)
    browser=engine.launch() if engine else pw.chromium.launch(channel=channel,args=['--enable-unsafe-swiftshader'])
    mobile=mode in ['ios','android']
    page=browser.new_page(viewport=dict(width=390 if mobile else 1280,height=844 if mobile else 800),has_touch=mobile,is_mobile=mobile and channel!='firefox')
    page.set_default_timeout(40000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:print(m.type,m.text[:210],flush=True) if m.type in ['warning','error'] else None)
    def snap(name):
        page.screenshot(path=str(out/(mode+'-'+name+'.jpg')),quality=88,timeout=12000)
    def button(name):
        return page.get_by_role('button',name=name,exact=True)
    def state(name):
        page.wait_for_selector('main[data-mode="'+name+'"]')
    def key(k):
        page.keyboard.press(k)
    if mode=='fallback':
        page.add_init_script("HTMLCanvasElement.prototype.getContext = () => null")
    if mode=='android':
        page.route('**/models/index.json',lambda route:route.abort())
    try:
        page.goto(url,wait_until='domcontentloaded')
        page.wait_for_selector('main[data-status=lost]' if mode=='fallback' else 'main[data-status=ready]',timeout=60000)
        print(channel,mode,page.locator('.explore').inner_text(),flush=True)
        page.wait_for_timeout(700)
        snap('world')
        page.locator('.explore').click()
        if mode=='fallback' or page.locator('dialog').count():
            print('Lightweight view',flush=True)
            page.locator('.entry button:first-child').filter(has_text='Tech Stack Lab').click()
            page.wait_for_selector('.techList button')
            assert page.locator('.techList button').count()==30
        else:
            page.wait_for_selector('.actions kbd')
            page.wait_for_timeout(3800)
            print(page.locator('.actions').inner_text(),flush=True)
            snap('avatar')
            button('Ride bike').wait_for()
            if mode=='desktop':
                button('World guide').click()
                page.locator('.entry button:first-child').filter(has_text='About me').click()
                state('INSIDE_BUILDING')
                page.wait_for_timeout(1300)
                snap('about')
                key('Escape')
                state('ON_FOOT')
                button('Ride bike').wait_for()
            if mobile:button('Ride bike').tap()
            else:key('f')
            state('RIDING')
            snap('ride')
            if mode=='desktop':
                page.keyboard.down('w')
                page.wait_for_timeout(550)
                page.keyboard.up('w')
                page.keyboard.down('Space')
                page.wait_for_timeout(900)
                page.keyboard.up('Space')
            if mobile:button('Dismount').tap()
            else:key('f')
            state('ON_FOOT')
            print('ride ok',flush=True)
            if mode=='desktop':
                key('f');state('RIDING');key('f');state('ON_FOOT')
            button('World guide').click()
            button('Visit Tech Stack Lab').click()
            page.wait_for_timeout(1100)
            snap('entrance')
            button('Enter Tech Stack Lab').click()
            page.wait_for_selector('.pool canvas')
            page.wait_for_timeout(1600)
            snap('lab')
            button('AI & RAG').click()
            page.wait_for_timeout(950)
            box=page.locator('.pool canvas').bounding_box()
            x=box['x']+box['width']/2
            y=box['y']+box['height']/2
            page.mouse.move(x,y)
            page.mouse.down()
            page.mouse.move(x+80,y+30,steps=4)
            page.mouse.up()
            button('Reset').click()
            button('List view').click()
            assert page.locator('.techList button').count()==4
            button('FAISS').click()
            page.wait_for_selector('.info')
            key('Escape')
            button('All').click()
            assert page.locator('.techList button').count()==30
            page.wait_for_function("Array.from(document.querySelectorAll('.techList img')).every(i=>i.naturalWidth>0)")
            key('Escape')
            state('ON_FOOT')
            print('lab ok',flush=True)
            button('World guide').click()
            button('Visit Project Observatory').click()
            page.wait_for_timeout(1100)
            key('e')
            page.wait_for_selector('.repo',timeout=68000)
            print('repos',page.locator('.repo').count(),flush=True)
            page.wait_for_timeout(2200)
            snap('gallery')
            search=page.get_by_placeholder('Search projects')
            search.press_sequentially('NexMind')
            assert page.locator('[data-project=NexMind]').count()==1
            page.locator('.metrics button').first.click()
            page.wait_for_selector('.projectSheet')
            key('Escape')
            button('Clear search').click()
            button('Latest releases').click()
            page.wait_for_selector('.repo')
            button('All projects').click()
            page.get_by_label('Sort',exact=True).select_option(label='Oldest first')
            page.get_by_label('Languages',exact=True).select_option(index=1)
            key('Escape')
            state('ON_FOOT')
            if mode=='desktop':
                page.reload(wait_until='domcontentloaded')
                page.wait_for_selector('main[data-status=ready]')
                page.locator('.explore:enabled').click()
                page.wait_for_selector('.actions kbd')
                page.evaluate("window.ext=document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context');window.ext?.loseContext()")
                if page.evaluate("!!window.ext"):
                    button('Retry 3D world').wait_for()
                    page.evaluate('window.ext.restoreContext()')
                    page.wait_for_selector('main[data-status=ready] .actions kbd')
                    print('context restored')
        assert not errors,errors
        print('PASS',channel,mode)
    except Exception:
        print('ERRORS',errors,page.locator('body').inner_text()[:400],flush=True)
        snap('failure')
        raise
    finally:
        browser.close()
