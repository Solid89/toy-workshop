"""Real-browser screen and motion review. Requires a working Playwright Chromium."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    binary=os.environ.get('WORKSHOP_CHROMIUM')
    browser=p.chromium.launch(args=['--no-sandbox'],**({'executable_path':binary} if binary else {}))
    for w,h in [(390,844),(512,768),(820,1180)]:
        page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto((root/'dist/index.html').as_uri())
        page.evaluate("Promise.all(Array.from(document.images,img=>img.decode()))")
        page.screenshot(path=str(root/f'review-browser-{w}.png'))
        page.evaluate("""()=>{window.review={frames:[],writes:0,clips:0};let prior=performance.now();
        function frame(t){review.frames.push(t-prior);prior=t;requestAnimationFrame(frame)}requestAnimationFrame(frame);
        new MutationObserver(records=>{for(const r of records)if(r.attributeName==='transform')review.writes++;else review.clips++}).observe(document.querySelector('#pieces'),{subtree:true,attributes:true,attributeFilter:['transform','clip-path']});}""")
        box=page.locator('.board').bounding_box()
        point=lambda x,y: page.evaluate("([x,y])=>{const p=new DOMPoint(x*100,y*100).matrixTransform(document.querySelector('#deck').getScreenCTM());return [p.x,p.y]}",[x,y])
        def measure(label):
            page.wait_for_timeout(240)
            m=page.evaluate("""()=>{const n=review.frames.sort((a,b)=>a-b);const v={frames:n.length,p95Ms:n[Math.floor(n.length*.95)],transformWrites:review.writes,clipWrites:review.clips};review.frames=[];review.writes=review.clips=0;return v;}""")
            assert page.locator('.board').bounding_box()==box,(label,box)
            print(json.dumps({'viewport':[w,h],'phase':label,**m}))
            return m
        assert measure('idle')['transformWrites']==0
        page.mouse.move(*point(2.5,1.5));page.mouse.down()
        page.mouse.move(*point(1.5,1.5),steps=20);measure('drag')
        page.mouse.move(*point(3.5,1.5),steps=20);measure('collision')
        assert measure('blocked stationary')['transformWrites']==0
        page.mouse.move(*point(-.02,1.5),steps=20);page.mouse.up();measure('departure')
        assert page.evaluate('boardEngine.snapshot().length')==4
        assert not errors,errors
        page.close()
    browser.close()
