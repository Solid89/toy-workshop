"""Real browser freeze acceptance; optional --offline exercises installed cache."""
import functools, http.server, os, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
offline='--offline' in sys.argv
handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root/'dist'/'offline' if offline else root/'dist'))
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/index.html'
try:
    with sync_playwright() as p:
        binary=os.environ.get('WORKSHOP_CHROMIUM')
        if not binary and Path('/usr/lib/chromium/chromium').is_file():binary='/usr/lib/chromium/chromium'
        browser=p.chromium.launch(args=['--no-sandbox'],**({'executable_path':binary} if binary else {}))
        context=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
        page=context.new_page();page.clock.install();page.goto(url)
        if offline:
            page.wait_for_function("document.querySelector('#offline-status').textContent === 'Offline package ready.'")
            context.set_offline(True);page.reload()
        # Seed an isolated test profile only; no grants are added to production.
        page.evaluate("""()=>{const s=workshopSaves.defaults();s.inventory.freeze=2;localStorage.setItem('toy-workshop.save',JSON.stringify(s));refreshToolInventory()}""")
        freeze=page.locator('#freeze');assert freeze.is_disabled()
        root_el=page.locator('.workshop')
        bounds=lambda: page.evaluate("()=>['.timer-scene','.board','.tools'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height]})")
        base_bounds=bounds()
        base_fill=page.locator('[data-piece-face]').last.evaluate("e=>getComputedStyle(e).fill")
        assert root_el.get_attribute('data-winter')=='false'
        touch=context.new_cdp_session(page)
        def gesture(xs,ys,xe,ye):
            points=page.evaluate("""([xs,ys,xe,ye])=>{const m=deck.getScreenCTM();return [[xs,ys],[xe,ye]].map(([x,y])=>{const p=new DOMPoint(x*100,y*100).matrixTransform(m);return {x:p.x,y:p.y}})}""",[xs,ys,xe,ye])
            for kind,pts in [('touchStart',[points[0]]),('touchMove',[points[1]]),('touchEnd',[])]:touch.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts})
        gesture(2.5,1.5,3.5,1.5) # blocked grab starts round
        assert freeze.is_enabled()
        freeze.tap();assert freeze.is_disabled()
        assert page.locator('#round-status').text_content()=='TIMER FROZEN'
        assert page.locator('#freeze .tool-badge').text_content()=='1'
        assert root_el.get_attribute('data-winter')=='true'
        assert bounds()==base_bounds
        assert page.locator('[data-piece-face]').last.evaluate("e=>getComputedStyle(e).fill")==base_fill
        for selector in ['#freeze-environment','.freeze-timer-frost','.freeze-timer-ice']:
            assert page.locator(selector).evaluate("e=>getComputedStyle(e).pointerEvents")=='none'
        page.wait_for_function("getComputedStyle(document.querySelector('#freeze-environment')).opacity === '1'")
        assert page.locator('#timer-lenses [data-tone=amber]').first.evaluate("e=>getComputedStyle(e).opacity")=='1'
        time=page.evaluate('session.snapshot().seconds')
        gesture(2.5,1.5,-.02,1.5)
        assert page.evaluate('boardEngine.snapshot().length')==4
        page.clock.fast_forward(3000)
        assert page.evaluate('session.snapshot().seconds')==time
        assert page.evaluate('session.snapshot().frozen')
        page.clock.fast_forward(2500)
        assert not page.evaluate('session.snapshot().frozen')
        assert root_el.get_attribute('data-winter')=='false'
        assert bounds()==base_bounds
        page.wait_for_function("getComputedStyle(document.querySelector('#freeze-environment')).opacity === '0'")
        assert freeze.is_enabled()
        freeze.tap();assert page.locator('#freeze .tool-badge').text_content()=='0'
        page.locator('#restart').tap();assert not page.evaluate('session.snapshot().frozen')
        assert root_el.get_attribute('data-winter')=='false'
        page.reload();assert page.locator('#freeze .tool-badge').text_content()=='0'
        assert root_el.get_attribute('data-winter')=='false'
        assert freeze.is_disabled()
        print('Browser touch, freeze timing, movement, consumption, restart and persisted inventory passed; offline:',offline)
        context.close();browser.close()
finally:server.shutdown()
