"""Acceptance using actual fixture DOM, SVG transforms and mobile touch.
Run normally and with --offline on a Chromium-enabled host."""
import functools, http.server, json, os, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
offline='--offline' in sys.argv
handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root/'dist'/('offline' if offline else '')))
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/index.html'
try:
    with sync_playwright() as p:
        binary=os.environ.get('WORKSHOP_CHROMIUM')
        if not binary and Path('/usr/lib/chromium/chromium').is_file():binary='/usr/lib/chromium/chromium'
        browser=p.chromium.launch(args=['--no-sandbox'],**({'executable_path':binary} if binary else {}))
        for width,height,insets in [(320,568,[12,12,12,12]),(390,844,[44,12,34,12]),(820,1180,[24,20,20,20]),(844,390,[12,44,12,44])]:
            context=browser.new_context(viewport={'width':width,'height':height},has_touch=True,is_mobile=True,reduced_motion='reduce')
            page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(url)
            if offline:
                page.wait_for_function("document.querySelector('#offline-status').textContent === 'Offline package ready.'")
                context.set_offline(True)
            for cols,rows in [(6,6),(7,8),(9,9)]:
                id=f'fixture-{cols}x{rows}'
                # Same document via fragment; controller reloads the app from cached index.
                page.evaluate("(id)=>location.hash=id",id)
                page.wait_for_function("(id)=>typeof level!=='undefined' && level.id===id",arg=id)
                page.evaluate("v=>{for(const [i,s] of ['top','right','bottom','left'].entries())document.body.style.setProperty('--safe-'+s,v[i]+'px')}",insets)
                page.evaluate("Promise.all(Array.from(document.images,img=>img.decode()))")
                page.locator('#deck').scroll_into_view_if_needed()
                metrics=page.evaluate("""()=>{const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom}};
                  const m=deck.getScreenCTM();return {board:r('.board'),deck:r('#deck'),toolbar:r('.tools'),restart:r('#restart'),timer:r('.timer-scene'),
                    scrollWidth:document.documentElement.scrollWidth,a:m.a,d:m.d,ratio:level.rows/level.columns}}""")
                r=metrics['deck'];assert abs(r['w']/cols-r['h']/rows)<.15,metrics
                assert abs(metrics['a']-metrics['d'])<.0001,metrics
                assert r['w']/cols>=28-.15,metrics
                assert metrics['scrollWidth']<=width+1,metrics
                assert metrics['board']['x']>=insets[3]-1 and metrics['board']['right']<=width-insets[1]+1,metrics
                assert metrics['timer']['bottom']<=metrics['board']['y'],metrics
                assert metrics['board']['bottom']<metrics['toolbar']['y'],metrics
                assert metrics['restart']['w']>=44 and metrics['restart']['h']>=44,metrics
                # Run a complete real touch route at normal phone width on each board.
                if width==390:
                    replay=json.loads((root/'content/fixture-solutions'/f'{id}.json').read_text())['moves']
                    touch=context.new_cdp_session(page)
                    def point(x,y):
                        return page.evaluate("([x,y])=>{const p=new DOMPoint(x*100,y*100).matrixTransform(deck.getScreenCTM());return {x:p.x,y:p.y}}",[x,y])
                    for move in replay:
                        x,y=page.evaluate("(id)=>workshopGeometry.occupiedCells(boardEngine.snapshot().find(p=>p.id===id),data.shapes)[0]",move['pieceId'])
                        x+=.5;y+=.5;dx=move['dx'];dy=move['dy']
                        if move['action']=='exit':
                            if dx<0:dx=-.02-x
                            if dx>0:dx=cols+.02-x
                            if dy<0:dy=-.02-y
                            if dy>0:dy=rows+.02-y
                        touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point(x,y)]})
                        for i in range(1,7):
                            touch.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point(x+dx*i/6,y+dy*i/6)]})
                        touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                    assert page.evaluate('session.snapshot().state')=='won'
                    assert page.evaluate('session.snapshot().moves')==len(replay)
                    page.locator('#restart').tap();assert page.evaluate('JSON.stringify(boardEngine.snapshot())===JSON.stringify(level.pieces)')
                    assert page.evaluate('session.snapshot().state')=='ready'
                    touch.detach()
                assert not errors,errors
                print(f'{width}×{height} {id}: {r["w"]/cols:.1f}px cells; aspect, safe width and controls passed; route tested: {width==390}',flush=True)
            context.close()
        browser.close()
finally:server.shutdown()
