"""Real-browser restart touch, rewind, offline reload and cancellation acceptance."""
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
        signature=lambda:page.evaluate("""()=>({board:boardEngine.snapshot(),round:session.snapshot(),gates:[...gateRenderer.records].map(([id,r])=>[id,r.state]),pieces:document.querySelector('#pieces').innerHTML})""")
        fresh=signature()
        touch=context.new_cdp_session(page)
        def point(x,y):
            return page.evaluate("([x,y])=>{const p=new DOMPoint(x*100,y*100).matrixTransform(deck.getScreenCTM());return {x:p.x,y:p.y}}",[x,y])
        def gesture(x,y,dx=0,dy=0):
            touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point(x,y)]})
            for i in range(1,11):
                if dx or dy:touch.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point(x+dx*i/10,y+dy*i/10)]})
            touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        gesture(2.5,1.5,-4,0)
        assert page.evaluate('boardEngine.snapshot().length')==4
        page.locator('#hammer').tap();gesture(.5,4.5)
        assert page.evaluate('boardEngine.snapshot().length')==3
        assert page.locator('#hammer .tool-badge').text_content()=='1'
        saved=page.evaluate("localStorage.getItem('toy-workshop.save')")
        page.locator('#restart').tap()
        assert page.evaluate('boardEngine.snapshot()')==fresh['board']
        assert page.locator('.workshop').get_attribute('data-rewinding')=='true'
        page.clock.run_for(1500)
        assert signature()==fresh
        assert page.evaluate("localStorage.getItem('toy-workshop.save')")==saved
        gesture(2.5,1.5,-4,0);page.locator('#restart').tap();page.locator('#restart').tap()
        assert signature()==fresh
        assert page.locator('.workshop').get_attribute('data-rewinding')=='false'
        page.reload();assert page.locator('#hammer .tool-badge').text_content()=='1'
        assert not errors,errors
        print('Restart browser touch, exact state, repeat, inventory and reload passed; offline:',offline)
        context.close();browser.close()
finally:server.shutdown()
