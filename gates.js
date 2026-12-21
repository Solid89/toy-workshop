/* Gate presentation in deck coordinates. No changes to gate eligibility or movement rules. */
const workshopGateRenderer=(()=>{
  const unit=100;
  function layout(gate,columns,rows,rimFraction=.055){
    const w=columns*unit,h=rows*unit,span=gate.span*unit,start=gate.start*unit;
    if(!['top','bottom','left','right'].includes(gate.side)||!Number.isInteger(gate.start)||!Number.isInteger(gate.span)||gate.span<1||gate.start<0||gate.start+gate.span>(['top','bottom'].includes(gate.side)?columns:rows))throw Error('Invalid gate presentation geometry');
    const fraction=Number.isFinite(rimFraction)&&rimFraction>0&&rimFraction<.2?rimFraction:.055;
    const depth=w*fraction/(1-2*fraction);
    const matrix={top:[1,0,0,-1,start,0],bottom:[1,0,0,1,start,h],left:[0,1,-1,0,0,start],right:[0,1,1,0,w,start]}[gate.side];
    const point=(x,y)=>[matrix[0]*x+matrix[2]*y+matrix[4],matrix[1]*x+matrix[3]*y+matrix[5]];
    return {w,h,span,depth,transform:'matrix('+matrix.join(' ')+')',point};
  }
  function mount({level,colors,rimFraction,rimRadius=.07,defs,ramps,lips,pieces,add}){
    const records=new Map(),w=level.columns*unit,h=level.rows*unit;
    const make=(parent,tag,attrs={})=>add(parent,tag,attrs);
    const rect=(parent,x,y,width,height,fill,rx=0)=>make(parent,'rect',{x,y,width,height,rx,fill});
    const boardClip=make(defs,'clipPath',{id:'piece-board-clip',clipPathUnits:'userSpaceOnUse'});
    const boardRect=parent=>make(parent,'rect',{x:0,y:0,width:w,height:h,rx:Math.min(12,w*.03),ry:Math.min(12,h*.03)});
    boardRect(boardClip);
    const depth=layout({side:'top',start:0,span:1},level.columns,level.rows,rimFraction).depth;
    const frame=make(defs,'clipPath',{id:'gate-frame-clip',clipPathUnits:'userSpaceOnUse'});
    const radius=Number.isFinite(rimRadius)?Math.max(0,Math.min(.5,rimRadius)):.07;
    make(frame,'rect',{x:-depth,y:-depth,width:w+2*depth,height:h+2*depth,rx:(w+2*depth)*radius,ry:(h+2*depth)*radius});
    for(const layer of [ramps,lips,pieces])layer?.setAttribute('clip-path','url(#gate-frame-clip)');
    level.gates.forEach((gate,index)=>{
      const g=layout(gate,level.columns,level.rows,rimFraction);
      const id='piece-gate-clip-'+index,clip=make(defs,'clipPath',{id,clipPathUnits:'userSpaceOnUse'});
      boardRect(clip);
      make(clip,'rect',{x:0,y:-.1,width:g.span,height:g.depth+.1,transform:g.transform});
      const paint=`var(${colors[gate.color].paint})`;
      const ramp=make(ramps,'g',{'data-gate':gate.id,'data-part':'ramp','data-state':'active',transform:g.transform,style:'color:'+paint});
      const lip=make(lips,'g',{'data-gate':gate.id,'data-part':'lip','data-state':'active',transform:g.transform,style:'color:'+paint});
      // The opening itself is the full span. A narrow seam remains inside each
      // gate's own allocation so adjacent differently colored gates never overlap.
      const seam=Math.min(1.5,g.depth*.10),length=g.span-2*seam,outer=g.depth*.67;
      rect(ramp,seam,0,length,g.depth,'currentColor',Math.min(3,g.depth*.12));
      rect(ramp,seam,0,length,g.depth,'url(#gate-ramp-shade)',Math.min(3,g.depth*.12));
      const arrows=make(ramp,'g',{'class':'gate-arrows',fill:'none',stroke:'var(--gate-arrow-color)','stroke-linecap':'round','stroke-linejoin':'round'});
      const arrowSize=Math.min(g.depth*.22,12),cy=g.depth*.28;
      for(let i=0;i<gate.span;i++){
        const cx=(i+.5)*unit;
        make(arrows,'path',{d:`M${cx-arrowSize} ${cy-arrowSize*.45} L${cx} ${cy+arrowSize*.55} L${cx+arrowSize} ${cy-arrowSize*.45}`,'stroke-width':Math.max(.75,arrowSize*.30)});
      }
      // Outer cap is flush with leather rim, never on the playable cells.
      rect(lip,seam,outer,length,g.depth-outer,'currentColor',Math.min(4,g.depth*.10));
      rect(lip,seam,outer,length,g.depth-outer,'url(#gate-lip-shade)',Math.min(4,g.depth*.10));
      const [cx,cyCheck]=g.point(g.span/2,g.depth*.33),size=Math.min(g.depth*.2,10);
      const check=make(ramps,'g',{'class':'gate-check','data-gate-check':gate.id,'data-state':'active',transform:`translate(${cx} ${cyCheck})`});
      make(check,'path',{d:`M${-size} 0 L${-size*.25} ${size*.65} L${size} ${-size*.7}`,fill:'none',stroke:'var(--gate-check-color)','stroke-width':Math.max(.75,size*.33),'stroke-linecap':'round','stroke-linejoin':'round'});
      records.set(gate.id,{gate,g,ramp,lip,check,clip:id,paint,state:'active'});
    });
    function sync(snapshot,departingColors=[]){
      const remaining=new Set([...snapshot.map(p=>p.color),...departingColors]);
      for(const item of records.values()){
        const state=remaining.has(item.gate.color)?'active':'complete';
        if(state===item.state)continue;
        item.state=state;
        for(const part of [item.ramp,item.lip,item.check])part.setAttribute('data-state',state);
        for(const part of [item.ramp,item.lip])part.setAttribute('style','color:'+(state==='complete'?'var(--gate-complete-color)':item.paint));
      }
    }
    return {sync,clipFor:id=>'url(#'+(records.get(id)?.clip||'piece-board-clip')+')',depthFor:id=>records.get(id)?.g.depth||0,records};
  }
  // Animate only already-approved engine exits. Explicit completion is idempotent.
  function animate({from,to,duration,draw,done,raf,caf,now}){
    let frame=null,finished=false;
    function finish(){if(finished)return;finished=true;if(frame!==null)caf?.(frame);draw(to);done();}
    if(!(duration>0)||!raf||!now){finish();return finish;}
    const start=now();
    function tick(time){
      if(finished)return;
      const t=Math.min(1,Math.max(0,(time-start)/duration)),ease=1-(1-t)**2;
      if(t>=1){finish();return;}
      draw(from.map((v,i)=>v+(to[i]-v)*ease));frame=raf(tick);
    }
    frame=raf(tick);
    return finish;
  }
  return {layout,mount,animate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=workshopGateRenderer;
