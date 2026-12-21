"""Real Chromium checks of layered plastic rendering. Requires Playwright Chromium."""
import functools, http.server, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root/'dist')))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        binary=os.environ.get('WORKSHOP_CHROMIUM')
        if not binary and Path('/usr/lib/chromium/chromium').is_file():binary='/usr/lib/chromium/chromium'
        browser=p.chromium.launch(args=['--no-sandbox'],**({'executable_path':binary} if binary else {}))
        for w,h in [(320,568),(390,844),(820,1180)]:
            page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True)
            errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
            page.goto(f'http://127.0.0.1:{server.server_port}/index.html')
            page.wait_for_selector('#pieces [data-piece-face]')
            assert page.locator('#pieces [data-piece-face]').count()==5
            assert page.locator('#pieces [data-piece-stud]').count()==44
            report=page.evaluate("""()=>{
                const face=document.querySelector('[data-piece="yellow-bar"] [data-piece-face]');
                const stud=document.querySelector('[data-piece="yellow-bar"] [data-piece-stud]');
                const body=document.querySelector('[data-piece="yellow-bar"] [data-layer="side-base"]');
                const stop=document.querySelector('#plastic-bevel-shade stop');
                const f=face.getBBox(),b=body.getBBox(),s=stud.getBBox();
                return {fill:getComputedStyle(face).fill,color:getComputedStyle(stud).color,
                  stopOpacity:parseFloat(getComputedStyle(stop).stopOpacity),
                  faceAspect:f.width/f.height,faceWidth:f.width,bodyWidth:b.width,studWidth:s.width,
                  layerCount:face.parentElement.querySelectorAll('path').length,
                  transform:document.querySelector('#deck').getScreenCTM().a};
            }""")
            assert report['fill']==report['color'] and report['stopOpacity']>.35,report
            assert report['faceWidth']<report['bodyWidth'] and report['faceAspect']>1.5 and report['studWidth']>25,report
            assert report['layerCount']==8 and report['transform']>0,report
            assert not errors,errors
            print(f'{w}x{h}: resolved face/stud colors, gradient opacity, raised layers, reusable stud rendering passed')
            page.close()
        browser.close()
finally:
    server.shutdown()
