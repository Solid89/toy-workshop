"""Real browser gate layer, touch animation and completion checks."""
import functools,http.server,os,threading,json
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
moves=json.loads((root/'content/solutions/workshop-003.json').read_text())['moves']
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root/'dist')))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        binary=os.environ.get('WORKSHOP_CHROMIUM')
        if not binary and Path('/usr/lib/chromium/chromium').is_file():binary='/usr/lib/chromium/chromium'
        browser=p.chromium.launch(args=['--no-sandbox'],**({'executable_path':binary} if binary else {}))
        for w,h in [(320,568),(390,844),(820,1180)]:
            ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,reduced_motion='no-preference')
            page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.clock.install()
            page.goto(f'http://127.0.0.1:{server.server_port}/index.html')
            c=ctx.new_cdp_session(page)
            def gesture(m,hold=False):
                x,y,tx,ty=page.evaluate("""m=>{
                  const p=boardEngine.snapshot().find(p=>p.id===m.pieceId),[col,row]=workshopGeometry.occupiedCells(p,data.shapes)[0];
                  const x=col+.5,y=row+.5,matrix=deck.getScreenCTM();
                  let tx=x+m.dx,ty=y+m.dy;
                  if(m.action==='exit'){if(m.dx<0)tx=-.02;if(m.dx>0)tx=boardEngine.columns+.02;if(m.dy<0)ty=-.02;if(m.dy>0)ty=boardEngine.rows+.02;}
                  const a=new DOMPoint(x*100,y*100).matrixTransform(matrix),b=new DOMPoint(tx*100,ty*100).matrixTransform(matrix);
                  return [a.x,a.y,b.x,b.y];
                }""",m)
                for kind,pts in [('touchStart',[{'x':x,'y':y}]),('touchMove',[{'x':tx,'y':ty}])]:
                    c.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts})
                if not hold:c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            # Gate ramp and lip lie in the leather rim, actual board and CTM stay unchanged.
            assert page.evaluate("""()=>{
              const board=document.querySelector('.board').getBoundingClientRect();
              return [...document.querySelectorAll('[data-part="lip"]')].every(n=>{
                const b=n.getBoundingClientRect();return b.left>=board.left-1&&b.right<=board.right+1&&b.top>=board.top-1&&b.bottom<=board.bottom+1;})
            }""")
            gesture(moves[0],hold=True)
            assert page.locator('[data-piece="yellow-left"]').get_attribute('clip-path')==page.evaluate("gateRenderer.clipFor('yellow-left-exit')")
            c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            assert page.evaluate("!boardEngine.snapshot().some(p=>p.id==='yellow-left')")
            page.clock.fast_forward(350)
            assert page.locator('[data-piece="yellow-left"]').count()==0
            for m in moves[1:]:gesture(m)
            page.clock.fast_forward(350)
            assert page.locator('#pieces [data-piece-face]').count()==0
            assert page.locator('[data-part="lip"][data-state="complete"]').count()==3
            assert page.locator('.gate-check[data-state="complete"]').count()==3
            assert page.locator('#round-status').inner_text()=='LEVEL COMPLETE · SAVED'
            page.locator('#restart').tap()
            assert page.locator('[data-part="lip"][data-state="active"]').count()==3
            assert page.locator('#pieces [data-piece-face]').count()==5
            assert not errors,errors
            print(f'{w}x{h}: flush gate geometry, matching passage, exit animation, charcoal completion and restart passed')
            ctx.close()
        browser.close()
finally:server.shutdown()
