from playwright.sync_api import sync_playwright
from pathlib import Path
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(390,844),(820,1180)]:
  page=b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content((root/'dist/index.html').read_text())
  page.screenshot(path=str(root/f'idle-{w}.png'))
  state=page.evaluate('''()=>{for(const p of boardEngine.snapshot())for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(boardEngine.inspect(p.id,dx,dy).ok){const [x,y]=workshopGeometry.occupiedCells(p,data.shapes)[0];const m=document.querySelector('#deck').getScreenCTM();const a=new DOMPoint(x*100+50,y*100+50).matrixTransform(m),z=new DOMPoint((x+dx)*100+50,(y+dy)*100+50).matrixTransform(m);return {id:p.id,x:a.x,y:a.y,tx:z.x,ty:z.y,dx,dy,col:p.column,row:p.row};}}''')
  assert state
  c=page.context.new_cdp_session(page)
  for kind,pts in [('touchStart',[{'x':state['x'],'y':state['y']}]),('touchMove',[{'x':state['tx'],'y':state['ty']}]),('touchEnd',[])]:c.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts})
  page.wait_for_timeout(100)
  pos=page.evaluate('(id)=>boardEngine.snapshot().find(p=>p.id===id)',state['id'])
  assert pos['column']==state['col']+state['dx'] and pos['row']==state['row']+state['dy'],(state,pos)
  assert not errors,errors
  print(f'{w}x{h}: Chromium touch drag and committed position passed')
  page.close()
 b.close()
