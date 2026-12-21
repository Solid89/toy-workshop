"""Real-browser hammer touch, animation, offline reload and cancellation acceptance."""
import functools, http.server, os, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
offline='--offline' in sys.argv
handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root/'dist'/'offline' if offline else root/'dist'))
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        binary=os.environ.get('WORKSHOP_CHROMIUM')
        if not binary and Path('/usr/lib/chromium/chromium').is_file():binary='/usr/lib/chromium/chromium'
        browser=p.chromium.launch(args=['--no-sandbox'],**({'executable_path':binary} if binary else {}))
        context=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
        page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.clock.install();page.goto(f'http://127.0.0.1:{server.server_port}/index.html')
        if offline:
            page.wait_for_function("document.querySelector('#offline-status').textContent === 'Offline package ready.'")
            context.set_offline(True);page.reload()
        page.evaluate("""()=>{const s=workshopSaves.defaults();s.inventory.hammer=2;localStorage.setItem('toy-workshop.save',JSON.stringify(s));refreshToolInventory()}""")
        btn=page.locator('#hammer');assert btn.is_disabled()
        touch=context.new_cdp_session(page)
        def point(x,y):
            return page.evaluate("([x,y])=>{const p=new DOMPoint(x*100,y*100).matrixTransform(deck.getScreenCTM());return {x:p.x,y:p.y}}",[x,y])
        def tap(x,y):
            touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point(x,y)]})
            touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        tap(2.5,1.5);assert btn.is_enabled()
        bounds=lambda: page.evaluate("()=>['.timer-scene','.board','.tools'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height]})")
        base=bounds()
        btn.tap();assert btn.get_attribute('aria-pressed')=='true'
        tap(.5,.5);assert btn.locator('.tool-badge').text_content()=='2'
        btn.tap();assert btn.get_attribute('aria-pressed')=='false'
        btn.tap()
        # Stop clock delivery while sending the touch so the animation can be sampled deterministically.
        page.clock.pause_at(page.evaluate('Date.now()')+30)
        tap(.5,4.5)
        assert page.evaluate('boardEngine.snapshot().length')==4
        assert btn.locator('.tool-badge').text_content()=='1'
        assert page.evaluate('departures.size')==0
        assert page.locator('#hammer-flight').get_attribute('data-active')=='true'
        assert page.locator('#hammer-flight').evaluate("e=>getComputedStyle(e).pointerEvents")=='none'
        assert bounds()==base
        page.clock.run_for(440)
        assert page.locator('[data-hammer-chip]').count()>0
        assert page.locator('#hammer-flight').get_attribute('data-active')=='false'
        page.clock.run_for(300)
        assert page.locator('[data-hammer-chip]').count()==0
        assert page.locator('#pieces > g').count()==4
        assert bounds()==base
        assert page.evaluate("gateRenderer.records.get('red-top').state")=='complete'
        page.clock.resume()
        page.locator('#restart').tap();assert page.evaluate('boardEngine.snapshot().length')==5
        page.reload();assert btn.locator('.tool-badge').text_content()=='1'
        assert not errors,errors
        print('Hammer browser touch, flight, impact, clearance, inventory and reload passed; offline:',offline)
        context.close();browser.close()
finally:server.shutdown()
