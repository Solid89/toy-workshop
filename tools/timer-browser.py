"""Real browser check for overlay alignment, stable bounds and progressive lamps."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

url=(Path(__file__).resolve().parents[1]/'dist'/'index.html').as_uri()
with sync_playwright() as p:
    binary=os.environ.get('WORKSHOP_CHROMIUM')
    if not binary and Path('/usr/lib/chromium/chromium').is_file():
        binary='/usr/lib/chromium/chromium'
    browser=p.chromium.launch(args=['--no-sandbox'],**({'executable_path':binary} if binary else {}))
    for w,h in [(320,568),(390,844),(820,1180),(844,390)]:
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
        page.goto(url)
        page.evaluate("Promise.all(Array.from(document.images,img=>img.decode()))")
        metrics=lambda: page.evaluate("""()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height]};return ['.timer','.timer img','#timer-overlay','.board','.tools'].map(rect)}""")
        original=metrics()
        assert all(abs(x-y)<.5 for x,y in zip(original[1],original[2]))
        assert page.locator('#timer-overlay').evaluate("(e)=>getComputedStyle(e).pointerEvents")=='none'
        for seconds,lit in [(40,8),(18,3),(10,1),(0,0)]:
            page.evaluate("(seconds)=>timerView.render({seconds,state:seconds?'playing':'failed'})",seconds)
            assert page.locator('[data-timer-lens][data-lit=true]').count()==lit
            assert ''.join(page.locator('[data-timer-digit]').evaluate_all("(nodes)=>nodes.map(n=>n.getAttribute('data-character'))"))==f'0:{seconds:02}'
            assert metrics()==original
        page.close()
    browser.close()
print('Timer browser alignment and countdown fixtures passed.')
