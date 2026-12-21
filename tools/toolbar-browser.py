"""Real browser acceptance test of toolbar controls, badge layout and stored counts."""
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
        page.evaluate("Promise.all([...document.images].map(i=>i.decode()))")
        btn=page.locator('.tool-button')
        assert btn.count()==4
        boxes=[btn.nth(i).bounding_box() for i in range(4)]
        for i,box in enumerate(boxes):
            assert box['width']>=44 and box['height']>=44,(w,h,box)
            assert box['x']>=0 and box['x']+box['width']<=w+.5
            if i<3:
                assert btn.nth(i).is_disabled()
                badge=btn.nth(i).locator('.tool-badge').bounding_box()
                assert badge['x']>=0 and badge['x']+badge['width']<=w+.5
                assert badge['x']+badge['width']<=boxes[i+1]['x']+.5
        assert page.get_by_role('button',name='Restart',exact=True).is_enabled()
        board=page.locator('.board').bounding_box()
        page.evaluate("""()=>{const state=workshopSaves.defaults();state.inventory={freeze:6,hammer:8,sand:123};localStorage.setItem('toy-workshop.save',JSON.stringify(state));refreshToolInventory()}""")
        assert page.locator('.tool-badge').all_text_contents()==['6','8','99+']
        assert page.locator('#tool-description-sand').text_content().startswith('123 available')
        assert [btn.nth(i).bounding_box() for i in range(4)]==boxes
        assert page.locator('.board').bounding_box()==board
        page.get_by_role('button',name='Restart',exact=True).tap()
        assert page.locator('.tool-badge').all_text_contents()==['6','8','99+']
        page.close()
    browser.close()
print('Toolbar browser checks passed: icon decoding, 44px targets, separated badges, accessible disabled/active controls and stable layout.')
