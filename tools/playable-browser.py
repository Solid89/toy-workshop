"""Portrait browser acceptance test. Requires Playwright and a working Chromium."""
import functools
import sys
import http.server
import json
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
moves = json.loads((root / 'content/solutions/workshop-003.json').read_text())['moves']
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(root / 'dist' / 'offline' if '--offline' in sys.argv else root / 'dist'))
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/index.html'
try:
    with sync_playwright() as p:
        binary = os.environ.get('WORKSHOP_CHROMIUM')
        if not binary and Path('/usr/lib/chromium/chromium').is_file():
            binary = '/usr/lib/chromium/chromium'
        options = {'executable_path': binary} if binary else {}
        browser = p.chromium.launch(args=['--no-sandbox'], **options)
        for w,h in [(390,844),(820,1180)]:
            context=browser.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
            page=context.new_page()
            errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
            page.clock.install()
            page.goto(url)
            if '--offline' in sys.argv:
                page.wait_for_function("document.querySelector('#offline-status').textContent === 'Offline package ready.'")
                context.set_offline(True)
                page.close()
                page=context.new_page()
                page.on('pageerror',lambda e: errors.append(str(e)))
                page.clock.install()
                page.goto(url.rsplit('/',1)[0]+'/')
                page.wait_for_function("document.querySelector('#offline-status').textContent === 'Offline package ready.'")
            c=context.new_cdp_session(page)
            def gesture(move):
                coords=page.evaluate('''m=>{
                  const piece=boardEngine.snapshot().find(p=>p.id===m.pieceId);
                  const [x,y]=workshopGeometry.occupiedCells(piece,data.shapes)[0];
                  const sx=x+.5,sy=y+.5;
                  let tx=sx+m.dx,ty=sy+m.dy;
                  if(m.action==='exit'){
                    if(m.dx<0)tx=-.02;if(m.dx>0)tx=boardEngine.columns+.02;
                    if(m.dy<0)ty=-.02;if(m.dy>0)ty=boardEngine.rows+.02;
                  }
                  const matrix=deck.getScreenCTM(),a=new DOMPoint(sx*100,sy*100).matrixTransform(matrix),
                    b=new DOMPoint(tx*100,ty*100).matrixTransform(matrix);
                  return [a.x,a.y,b.x,b.y];
                }''',move)
                x,y,tx,ty=coords
                assert 0<=x<=w and 0<=tx<=w and 0<=y<=h and 0<=ty<=h,coords
                for kind,pts in [('touchStart',[{'x':x,'y':y}]),('touchMove',[{'x':tx,'y':ty}]),('touchEnd',[])]:
                    c.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight'), 'portrait overflow'
            gesture({'pieceId':'yellow-left','dx':1,'dy':0,'action':'move'})
            assert page.locator('#moves').inner_text()=='Moves 0'
            for m in moves:gesture(m)
            assert page.locator('#round-status').inner_text()=='LEVEL COMPLETE · SAVED'
            assert page.locator('#moves').inner_text()=='Moves 9'
            assert page.evaluate("JSON.parse(localStorage.getItem('toy-workshop.save')).practiceBestMoves['workshop-003']")==9
            if '--offline' in sys.argv:
                page.close()
                page=context.new_page()
                page.on('pageerror',lambda e: errors.append(str(e)))
                page.clock.install()
                page.goto(url)
                c=context.new_cdp_session(page)
            else:
                page.reload()
            assert page.locator('#pieces [data-piece-face]').count()==5
            assert page.locator('#save-status').text_content()=='Saved practice best: 9 moves.'
            gesture({'pieceId':'yellow-left','dx':1,'dy':0,'action':'move'})
            page.clock.fast_forward(41000)
            assert page.locator('#round-status').inner_text()=='TIME UP'
            page.locator('#restart').tap()
            assert page.locator('#pieces [data-piece-face]').count()==5
            assert page.locator('#moves').inner_text()=='Moves 0'
            assert not errors,errors
            print(f'{w}x{h}: portrait fit, real touch, collision, victory, reload, timeout, restart and local save passed; offline mode: {"--offline" in sys.argv}')
            context.close()
        browser.close()
finally:
    server.shutdown()
