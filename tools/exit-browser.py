from playwright.sync_api import sync_playwright
from pathlib import Path
import os
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 binary=os.environ.get('WORKSHOP_CHROMIUM')
 if not binary and Path('/usr/lib/chromium/chromium').is_file():binary='/usr/lib/chromium/chromium'
 b=p.chromium.launch(args=['--no-sandbox'],**({'executable_path':binary} if binary else {}))
 for w,h in [(390,844),(820,1180)]:
  page=b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content((root/'dist/index.html').read_text())
  # Yellow left elbow has an unobstructed leftward exit from its initial location.
  coords=page.evaluate('''()=>{const p=boardEngine.snapshot().find(p=>p.id==='yellow-left');const path=boardEngine.exitPath(p.id,-1,0);if(!path)throw Error('no path');const m=deck.getScreenCTM();const a=new DOMPoint(250,150).matrixTransform(m),z=new DOMPoint(-2,150).matrixTransform(m);return [a.x,a.y,z.x,z.y];}''')
  c=page.context.new_cdp_session(page)
  x,y,tx,ty=coords
  for kind,pts in [('touchStart',[{'x':x,'y':y}]),('touchMove',[{'x':tx,'y':ty}]),('touchEnd',[])]:c.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts})
  page.wait_for_function("()=>!document.querySelector('[data-piece=yellow-left]')")
  assert page.evaluate("()=>!boardEngine.snapshot().some(p=>p.id==='yellow-left')&&!document.querySelector('[data-piece=yellow-left]')"),coords
  assert not errors,errors
  print(f'{w}x{h}: touch exit and DOM removal passed')
  page.close()
 b.close()
