"""Check actual CSS layout in phone/tablet viewports; requires Playwright Chromium.
Synthetic rectangle fixtures change display geometry only, not campaign levels.
"""
import functools
import http.server
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root/'dist'))
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/index.html'
try:
    with sync_playwright() as p:
        binary=os.environ.get('WORKSHOP_CHROMIUM')
        if not binary and Path('/usr/lib/chromium/chromium').is_file():
            binary='/usr/lib/chromium/chromium'
        browser=p.chromium.launch(args=['--no-sandbox'],**({'executable_path':binary} if binary else {}))
        for w,h,insets in [(320,568,[12,12,12,12]),(390,844,[44,12,34,12]),(430,932,[59,12,34,12]),(820,1180,[24,20,20,20]),(844,390,[12,44,12,44])]:
            context=browser.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
            page=context.new_page()
            page.goto(url)
            page.evaluate("""v=>{for(const [i,s] of ['top','right','bottom','left'].entries())document.body.style.setProperty('--safe-'+s,v[i]+'px')}""",insets)
            page.evaluate("Promise.all(Array.from(document.images,img=>img.decode()))")
            for cols,rows in [(5,5),(6,6),(9,9),(6,9),(9,6),(1,9),(9,1)]:
                metrics=page.evaluate("""([cols,rows])=>{
                  const board=document.querySelector('.board'),svg=document.querySelector('#deck');
                  board.style.setProperty('--board-row-ratio',String(rows/cols));
                  svg.setAttribute('viewBox','0 0 '+cols*100+' '+rows*100);
                  // Synthetic sizing fixtures are not real levels; hide actual sample gate/piece coordinates.
                  for(const id of ['gate-ramps','pieces','gate-lips'])document.getElementById(id).style.display='none';
                  const rect=s=>{const b=document.querySelector(s).getBoundingClientRect();return {x:b.x,y:b.y,right:b.right,bottom:b.bottom,w:b.width,h:b.height}};
                  const matrix=svg.getScreenCTM();
                  return {head:rect('header'),title:rect('.titleplate'),info:rect('.info'),timer:rect('.timer'),board:rect('.board'),
                    deck:rect('#deck'),tools:rect('.tools'),restart:rect('#restart'),scrollWidth:document.documentElement.scrollWidth,
                    scrollHeight:document.documentElement.scrollHeight,scaleX:matrix.a,scaleY:matrix.d}
                }""",[cols,rows])
                m=metrics
                assert m['scrollWidth']<=w+1,m
                if h>520: assert m['scrollHeight']<=h+1,m
                for key in ['head','timer','board','tools']:
                    r=m[key];assert r['x']>=insets[3]-1 and r['right']<=w-insets[1]+1,(key,m)
                    assert r['y']>=insets[0]-1,(key,m)
                    if h>520: assert r['bottom']<=h-insets[2]+1,(key,m)
                assert m['title']['right']<=m['info']['x']+1,m
                assert m['head']['bottom']<=m['timer']['y']+1,m
                assert m['timer']['bottom']+11<=m['board']['y'],m
                assert m['board']['bottom']+23<=m['tools']['y'],m
                assert m['restart']['w']>=44 and m['restart']['h']>=44,m
                assert abs(m['deck']['w']/cols-m['deck']['h']/rows)<.1,m
                assert abs(m['scaleX']-m['scaleY'])<.0001,m
            # Actual sample: countdown/terminal status must not cause a reflow.
            page.reload()
            page.evaluate("Promise.all(Array.from(document.images,img=>img.decode()))")
            before=page.locator('.board').bounding_box()
            page.evaluate("document.querySelector('.timer b').textContent='0:01';document.querySelector('#round-status').textContent='LEVEL COMPLETE · NOT SAVED';document.querySelector('#moves').textContent='Moves 99'")
            assert page.locator('.board').bounding_box()==before
            print(f'{w}x{h}: safe area, proportional fixtures, clearance, controls, stable readouts passed')
            context.close()
        browser.close()
finally:
    server.shutdown()
