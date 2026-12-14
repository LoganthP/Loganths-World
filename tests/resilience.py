"""Chromium regression for input reset, scene re-entry and network interruptions."""
from playwright.sync_api import sync_playwright
from sys import argv
from time import sleep

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1024,'height':760},has_touch=True)
    page.set_default_timeout(45000)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('console',lambda m: errors.append(m.text[:180]) if 'hydration' in m.text.lower() or 'INVALID_OPERATION' in m.text else None)
    def slow(route):
        sleep(.55)
        route.continue_()
    page.route('**/models/index.json',slow)
    page.route('**/loganth.webp',slow)
    page.goto(argv[1],wait_until='domcontentloaded')
    page.wait_for_selector('main[data-status=ready]')
    page.locator('.explore').click()
    page.wait_for_selector('.actions kbd')
    page.wait_for_timeout(3400)
    page.keyboard.down('Shift')
    page.keyboard.down('w')
    page.wait_for_selector('[data-mode=RUNNING]')
    page.evaluate("window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'))")
    page.wait_for_selector('[data-mode=ON_FOOT]')
    page.keyboard.up('Shift')
    page.keyboard.up('w')
    page.get_by_role('button',name='Ride bike',exact=True).wait_for()
    page.keyboard.press('f')
    page.keyboard.press('e')
    page.keyboard.press('f')
    page.wait_for_selector('[data-mode=RIDING]')
    page.keyboard.press('e')
    assert not page.locator('dialog').count()
    for i in range(4):
        page.mouse.move(172,415)
        page.mouse.down()
        page.mouse.move(434,415,steps=6)
        page.mouse.up()
        page.wait_for_timeout(540)
        page.screenshot(path='docs/screenshots/angle-'+str(i)+'.jpg')
    page.keyboard.press('f')
    page.wait_for_selector('[data-mode=ON_FOOT]')
    def button(name):
        return page.get_by_role('button',name=name,exact=True)
    def guide(name):
        button('World guide').click()
        page.locator('.entry button:first-child').filter(has_text=name).click()
    for i in range(2):
        guide('Tech Stack Lab')
        page.wait_for_selector('.pool canvas')
        button('AI & RAG').click()
        page.wait_for_timeout(1500)
        box=page.locator('.pool canvas').bounding_box()
        for fraction in [(.35,.35),(.24,.5),(.37,.5),(.5,.5),(.65,.35),(.35,.65)]:
            page.touchscreen.tap(box['x']+fraction[0]*box['width'],box['y']+fraction[1]*box['height'])
            page.wait_for_timeout(180)
            if page.locator('.info').count():
                break
        assert page.locator('.info').count()
        button('Back to exhibition').click()
        button('Close').click()
    guide('Project Observatory')
    page.wait_for_selector('.repo',timeout=68000)
    total=page.locator('.repo').count()
    page.get_by_label('Technologies',exact=True).fill('PyTorch')
    assert 0 < page.locator('.repo').count() <= total
    button('Close').click()
    page.route('**/api/projects',lambda route:route.abort())
    guide('Project Observatory')
    page.wait_for_selector('.warning')
    page.wait_for_function("n=>document.querySelectorAll('.repo').length===n",arg=total)
    button('Close').click()
    button('Get in touch').click()
    assert page.locator('a[href="mailto:loganthp55@gmail.com"]').count()
    page.context.grant_permissions(['clipboard-read','clipboard-write'])
    button('Copy email').click()
    button('Copied!').wait_for()
    assert page.evaluate('navigator.clipboard.readText()')=='loganthp55@gmail.com'
    assert not errors,errors
    print('Passed delayed assets, blur, repeated inputs, camera orbit, touch selection, re-entry, technology filter, cached API failure and clipboard')
    browser.close()
