"""Validate real SVG layering, sprite loading, and stable responsive layout with Playwright."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

url=(Path(__file__).resolve().parents[1]/'dist'/'index.html').as_uri()
with sync_playwright() as p:
    binary=os.environ.get('WORKSHOP_CHROMIUM')
    if not binary and Path('/usr/lib/chromium/chromium').is_file():
        binary='/usr/lib/chromium/chromium'
    browser=p.chromium.launch(args=['--no-sandbox'],**({'executable_path':binary} if binary else {}))
    for w,h in [(320,568),(390,844),(430,932),(820,1180),(844,390)]:
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
        page.goto(url)
        page.evaluate("""Promise.all([...document.querySelectorAll('[data-robot-part] image')].map(s=>{const i=new Image();i.src=s.getAttribute('href');return i.decode()}))""")
        rect=lambda selector: page.locator(selector).bounding_box()
        original={s:rect(s) for s in ['header','.timer-scene','.timer','#robot-back','#robot-front','.board','.tools']}
        assert original['header']['y']+original['header']['height']<=original['.timer-scene']['y']+.5
        assert original['.timer-scene']['x']>=0 and original['.timer-scene']['x']+original['.timer-scene']['width']<=w+.5
        assert original['.timer-scene']['y']+original['.timer-scene']['height']<=original['.board']['y']+.5
        for key in ['#robot-back','#robot-front']:
            assert original[key]==original['.timer-scene']
            assert page.locator(key).evaluate("(e)=>getComputedStyle(e).pointerEvents")=='none'
        assert page.locator('#robot-back').evaluate("(e)=>+getComputedStyle(e).zIndex")<page.locator('.timer').evaluate("(e)=>+getComputedStyle(e).zIndex")<page.locator('#robot-front').evaluate("(e)=>+getComputedStyle(e).zIndex")
        page.evaluate("robotView.setPose({body:{y:30,angle:3},eyeLeft:{scaleY:.2},browRight:{y:-12},topGrip:{angle:5}})")
        assert all(rect(s)==box for s,box in original.items())
        page.evaluate("robotView.reset()")
        assert all(rect(s)==box for s,box in original.items())
        page.close()
    browser.close()
print('Robot browser: assets, layering, responsive reserve, pointer transparency and pose stability passed.')
