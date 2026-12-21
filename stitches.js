// Dedicated presentation module. There are no per-frame draws or game-state writes.
const workshopStitches = (() => {
  function geometry(width,height,rim,radiusX,radiusY,config) {
    if (![width,height,rim,radiusX,radiusY,config.inset,config.thickness,config.length,config.gap].every(Number.isFinite)
        || width<=0 || height<=0 || rim<=0 || config.length<=0 || config.gap<=0 || config.thickness<=0) return null;
    const thickness=Math.min(config.thickness,rim*.28);
    const inset=Math.min(Math.max(rim*config.inset,thickness),rim-thickness,width/2-thickness,height/2-thickness);
    if(inset<=0 || thickness<=0) return null;
    const w=width-2*inset,h=height-2*inset;
    const rx=Math.min(w/2,Math.max(.1,radiusX-inset)),ry=Math.min(h/2,Math.max(.1,radiusY-inset));
    // Ramanujan's ellipse perimeter is accurate for the circular/elliptical corners.
    const q=((rx-ry)/(rx+ry))**2;
    const circumference=Math.PI*(rx+ry)*(1+3*q/(10+Math.sqrt(4-3*q)));
    const perimeter=2*(w-2*rx)+2*(h-2*ry)+circumference;
    // Fit a whole number of short stitches, preserving gap proportion all around.
    const spacing=config.length+config.gap;
    const count=Math.max(1,Math.round(perimeter/spacing));
    const scale=perimeter/(count*spacing);
    return {inset,w,h,rx,ry,thickness,perimeter,count,length:config.length*scale,gap:config.gap*scale};
  }
  function trace(ctx,g) {
    const {inset:x,w,h,rx,ry}=g,y=x,right=x+w,bottom=y+h;
    ctx.beginPath();
    ctx.moveTo(x+rx,y);
    ctx.lineTo(right-rx,y);
    ctx.ellipse(right-rx,y+ry,rx,ry,0,-Math.PI/2,0);
    ctx.lineTo(right,bottom-ry);
    ctx.ellipse(right-rx,bottom-ry,rx,ry,0,0,Math.PI/2);
    ctx.lineTo(x+rx,bottom);
    ctx.ellipse(x+rx,bottom-ry,rx,ry,0,Math.PI/2,Math.PI);
    ctx.lineTo(x,y+ry);
    ctx.ellipse(x+rx,y+ry,rx,ry,0,Math.PI,Math.PI*1.5);
    ctx.closePath();
  }
  function gateMasks(width,height,rim,columns,rows,gates,pad=0){
    if(!columns||!rows)return [];
    const xCell=(width-2*rim)/columns,yCell=(height-2*rim)/rows;
    return gates.map(g=>{
      const horizontal=g.side==='top'||g.side==='bottom',unit=horizontal?xCell:yCell;
      const start=rim+g.start*unit-pad,length=g.span*unit+2*pad;
      if(horizontal)return [start,g.side==='top'?0:height-rim,length,rim];
      return [g.side==='left'?0:width-rim,start,rim,length];
    });
  }
  function mount(board,canvas,gateData={}) {
    if(!board?.getBoundingClientRect || !canvas?.getContext)return;
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    let prior='';
    function render(){
      const {width:w,height:h}=board.getBoundingClientRect();
      const style=getComputedStyle(board),read=(key,fallback)=>style.getPropertyValue(key).trim()||fallback;
      const rim=parseFloat(style.paddingLeft),radii=style.borderTopLeftRadius.split(/\s+/);
      function radius(value,dimension){return parseFloat(value)*(value.endsWith('%')?dimension/100:1);}
      const dpr=Math.min(3,Math.max(1,globalThis.devicePixelRatio||1));
      const g=geometry(w,h,rim,radius(radii[0],w),radius(radii[1]||radii[0],h),{
        inset:Number(read('--stitch-inset-fraction','.47')),thickness:parseFloat(read('--stitch-width','1.65')),
        length:parseFloat(read('--stitch-length','5.5')),gap:parseFloat(read('--stitch-gap','2.8'))
      });
      if(!g)return;
      const colors=[read('--stitch-shadow','#062023'),read('--stitch-color','#e0cba7'),read('--stitch-highlight','#fff0d6')];
      const masks=gateMasks(w,h,rim,gateData.columns,gateData.rows,gateData.gates||[],g.length/2+g.thickness);
      const key=JSON.stringify([w,h,dpr,g,colors,masks]);
      if(key===prior)return;
      prior=key;
      canvas.width=Math.max(1,Math.round(w*dpr));
      canvas.height=Math.max(1,Math.round(h*dpr));
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      ctx.lineCap='round'; ctx.lineJoin='round';
      ctx.setLineDash([g.length,g.gap]);ctx.lineDashOffset=-g.gap/2;
      // Thread contact shadow, cream body, restrained top-edge reflection.
      for(const [color,lineWidth,y] of [[colors[0],g.thickness*1.30,g.thickness*.28],[colors[1],g.thickness,0],[colors[2],g.thickness*.30,-g.thickness*.23]]){
        ctx.save();ctx.translate(0,y);trace(ctx,g);ctx.strokeStyle=color;ctx.lineWidth=lineWidth;ctx.stroke();ctx.restore();
      }
      // Erase only the thread layer over the exit span on the leather rim.
      // Extra half-stitch clearance prevents chopped-off stitch ends at gates.
      for(const mask of masks)ctx.clearRect(...mask);
    }
    render();
    if(typeof ResizeObserver==='function')new ResizeObserver(render).observe(board);
    // Also handles device pixel ratio changes without polling.
    globalThis.addEventListener?.('resize',render,{passive:true});
    return render;
  }
  return {geometry,trace,gateMasks,mount};
})();
if(typeof document!=='undefined')workshopStitches.mount(document.querySelector('.board'),document.getElementById('rim-stitches'),typeof level==='undefined'?{}:level);
if(typeof module!=='undefined'&&module.exports)module.exports=workshopStitches;
