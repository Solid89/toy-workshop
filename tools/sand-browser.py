"""Real-browser hourglass animation, timing, touch and offline acceptance."""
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
        page.evaluate("""()=>{const s=workshopSaves.defaults();s.inventory.sand=2;s.inventory.freeze=1;localStorage.setItem('toy-workshop.save',JSON.stringify(s));refreshToolInventory()}""")
        btn=page.locator('#sand');assert btn.is_disabled()
        touch=context.new_cdp_session(page)
        def tap(point):
            touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point]})
            touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        p0=page.evaluate("()=>{const p=new DOMPoint(250,150).matrixTransform(deck.getScreenCTM());return {x:p.x,y:p.y}}")
        tap(p0);assert btn.is_enabled()
        bounds=lambda: page.evaluate("()=>['.timer-scene','.board','.tools'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height]})")
        base=bounds()
        page.locator('#freeze').tap();assert page.evaluate('session.snapshot().frozen')
        page.clock.pause_at(page.evaluate('Date.now()')+30)
        before=page.evaluate('session.snapshot().seconds')
        box=btn.bounding_box();p1={'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}
        tap(p1)
        assert page.evaluate('session.snapshot().seconds')==before+10
        assert btn.locator('.tool-badge').text_content()=='1'
        assert btn.is_disabled()
        assert page.locator('#sand-flight').get_attribute('data-active')=='true'
        assert page.locator('#sand-bonus').text_content()=='+10s'
        assert page.locator('#sand-flight').evaluate("e=>getComputedStyle(e).pointerEvents")=='none'
        assert page.locator('#sand-stream').evaluate("e=>getComputedStyle(e).pointerEvents")=='none'
        assert bounds()==base
        tap(p1);assert btn.locator('.tool-badge').text_content()=='1'
        page.clock.run_for(300)
        assert page.locator('#sand-stream circle').count()==25
        assert page.locator('#sand-stream circle').last.evaluate("e=>Number(e.getAttribute('opacity'))>0")
        page.clock.run_for(400)
        assert page.locator('#sand-flight').get_attribute('data-active')=='false'
        assert page.locator('#sand-stream circle').count()==0
        assert page.evaluate('session.snapshot().seconds')==before+10
        assert btn.is_enabled();assert bounds()==base
        page.clock.resume()
        page.locator('#restart').tap();assert page.evaluate('session.snapshot().seconds')==40
        page.reload();assert btn.locator('.tool-badge').text_content()=='1'
        assert not errors,errors
        print('Sand browser touch, freeze compatibility, clock, transfer, inventory, layout and reload passed; offline:',offline)
        context.close();browser.close()
finally:server.shutdown()
