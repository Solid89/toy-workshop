"""Real-browser robot expression, touch, freeze, terminal, reduced motion and offline acceptance."""
import functools, http.server, os, sys, threading, json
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
        scene=page.locator('.timer-scene'); mood=lambda:scene.get_attribute('data-robot-mood')
        eye=page.locator('[data-robot-part="eyeLeft"]');neutral=eye.get_attribute('transform')
        bounds=lambda:page.evaluate("()=>['.timer-scene','.timer','.board','.tools'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height]})")
        base=bounds();page.clock.run_for(3750);assert eye.get_attribute('transform')!=neutral
        page.clock.run_for(350);assert mood()=='idle'
        page.evaluate("""()=>{const s=workshopSaves.defaults();s.inventory.freeze=1;localStorage.setItem('toy-workshop.save',JSON.stringify(s));refreshToolInventory()}""")
        touch=context.new_cdp_session(page)
        def point(x,y):
            return page.evaluate("([x,y])=>{const p=new DOMPoint(x*100,y*100).matrixTransform(deck.getScreenCTM());return {x:p.x,y:p.y}}",[x,y])
        def gesture(x,y,dx=0,dy=0):
            touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point(x,y)]})
            for i in range(1,11):
                if dx or dy:touch.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point(x+dx*i/10,y+dy*i/10)]})
            touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point(2.5,1.5)]})
        assert mood()=='watching';start=eye.get_attribute('transform')
        touch.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point(1.5,1.5)]})
        page.clock.run_for(200);assert eye.get_attribute('transform')!=start
        touch.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
        page.clock.run_for(26000);assert mood()=='worried'
        page.locator('#freeze').tap();assert mood()=='cold'
        page.clock.run_for(5000);assert mood()=='worried'
        page.clock.run_for(10000);assert mood()=='urgent'
        page.clock.run_for(10000);assert mood()=='failed'
        page.clock.run_for(1000)
        assert page.locator('[data-robot-body="rear"]').get_attribute('opacity')=='0'
        assert page.locator('[data-robot-body="front"]').get_attribute('opacity')=='0'
        assert bounds()==base
        page.locator('#restart').tap();assert mood()=='idle'
        assert page.locator('[data-robot-body="rear"]').get_attribute('opacity')=='1'
        for m in json.loads((root/'content/solutions/workshop-003.json').read_text())['moves']:
            x,y=page.evaluate("(id)=>workshopGeometry.occupiedCells(boardEngine.snapshot().find(p=>p.id===id),data.shapes)[0]",m['pieceId'])
            gesture(x+.5,y+.5,m['dx'],m['dy'])
        assert mood()=='won';page.clock.run_for(1600)
        page.locator('#restart').tap();page.clock.run_for(1500);assert mood()=='idle'
        page.emulate_media(reduced_motion='reduce');page.clock.run_for(4000)
        assert scene.evaluate("e=>getComputedStyle(e).getPropertyValue('--robot-pose-transition').trim()")=='0ms'
        assert bounds()==base and not errors,errors
        print('Robot motion browser touch, gaze, timer, freeze, terminal, restart, reduced motion and layout passed; offline:',offline)
        context.close();browser.close()
finally:server.shutdown()
