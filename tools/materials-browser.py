"""Inspect rendered material layers and stitch isolation using real Chromium."""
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
            page.wait_for_function("""()=>{
                const c=document.querySelector('#rim-stitches'),r=c.getBoundingClientRect();
                return r.width>0 && c.width===Math.round(r.width*2)
            }""")
            info=page.evaluate("""()=>{
                const c=document.querySelector('#rim-stitches'),d=document.querySelector('#deck');
                const alpha=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
                const r=c.getBoundingClientRect(),deck=d.getBoundingClientRect();let total=0,onDeck=0;
                for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
                  if(alpha[(y*c.width+x)*4+3]){
                    total++;
                    let px=r.x+x*r.width/c.width,py=r.y+y*r.height/c.height;
                    if(px>deck.left+1&&px<deck.right-1&&py>deck.top+1&&py<deck.bottom-1)onDeck++;
                  }
                }
                return {total,onDeck,canvas:getComputedStyle(document.body).backgroundImage,
                leather:getComputedStyle(document.querySelector('.board')).backgroundImage,
                hit:getComputedStyle(c).pointerEvents,
                base:getComputedStyle(document.body).backgroundColor}
            }""")
            assert info['total']>0 and info['onDeck']==0,info
            assert info['hit']=='none' and 'data:image/png' in info['canvas'] and 'data:image/png' in info['leather'],info
            prior=page.evaluate("document.querySelector('#rim-stitches').toDataURL()")
            page.evaluate("document.querySelector('.timer b').textContent='0:09'")
            assert page.evaluate("document.querySelector('#rim-stitches').toDataURL()")==prior
            page.set_viewport_size({'width':w+5,'height':h+10})
            page.wait_for_function("""()=>{const c=document.querySelector('#rim-stitches'),r=c.getBoundingClientRect();return c.width===Math.round(r.width*2)}""")
            assert not errors,errors
            print(f'{w}x{h}: rendered texture layers, stitch pixels outside deck, DPR, resize and inert overlay passed')
            page.close()
        browser.close()
finally:
    server.shutdown()
