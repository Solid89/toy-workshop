/* Timer presentation is a pure view of the authoritative round snapshot.
   It never starts a clock, consumes a tool, edits progress, or changes session time. */
const workshopTimerRenderer=(()=>{
  // Original rounded display lettering. Identical advance for every numeral.
  const glyphs=Object.freeze({
    '0':'M42 20 H58 Q82 20 82 45 V105 Q82 130 58 130 H42 Q18 130 18 105 V45 Q18 20 42 20 Z',
    '1':'M27 42 L50 20 V130 M26 130 H76',
    '2':'M19 42 Q21 20 50 20 Q82 20 82 48 Q82 64 62 83 L18 130 H83',
    '3':'M20 31 Q30 20 52 20 Q82 20 82 48 Q82 73 54 74 H45 M54 74 Q84 74 84 103 Q84 130 51 130 Q30 130 18 118',
    '4':'M67 22 L16 91 H84 M68 20 V130',
    '5':'M81 20 H24 L20 73 Q34 66 50 66 Q82 66 82 98 Q82 130 50 130 Q29 130 18 119',
    '6':'M78 27 Q66 20 50 20 Q18 20 18 55 V101 Q18 130 49 130 Q82 130 82 101 Q82 73 50 73 Q29 73 18 86',
    '7':'M17 20 H84 L39 130',
    '8':'M50 72 Q20 72 20 46 Q20 20 50 20 Q80 20 80 46 Q80 72 50 72 Z M50 72 Q16 72 16 101 Q16 130 50 130 Q84 130 84 101 Q84 72 50 72 Z',
    '9':'M22 123 Q34 130 50 130 Q82 130 82 96 V49 Q82 20 50 20 Q18 20 18 49 Q18 77 50 77 Q71 77 82 64',
    ':':'M24 54 h.2 M24 96 h.2'
  });
  const secondsValue=n=>Number.isFinite(n)?Math.max(0,Math.floor(n)):0;
  function format(seconds){
    const n=secondsValue(seconds);
    return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
  }
  function digitLayout(seconds,initialSeconds,style){
    const text=format(seconds),[minutes,sec]=text.split(':');
    const minuteSlots=Math.max(minutes.length,format(initialSeconds).split(':')[0].length);
    const chars=[...minutes.padStart(minuteSlots,' '),':',...sec];
    const advance=chars.map(c=>c===':'?style.colonAdvance:style.digitAdvance);
    const total=advance.reduce((a,b)=>a+b,0),scale=Math.min(style.digitScale,style.digitMaxWidth/total);
    let x=-total/2;
    const slots=chars.map((char,i)=>{
      const w=advance[i],glyphWidth=char===':'?48:100;
      const entry={char,x:x+(w-glyphWidth)/2};x+=w;return entry;
    });
    return {text,slots,scale,transform:`translate(${style.digitCenter.join(' ')}) scale(${scale}) translate(0 ${-style.glyphHeight/2})`};
  }
  function lightState(seconds,initialSeconds,style,state='playing'){
    const n=state==='failed'?0:secondsValue(seconds),count=style.lenses.length;
    const reserved=Math.max(1,style.criticalSeconds);
    // Longer levels distribute their initial time across the whole ring.
    // Ordinary workshop countdowns keep the same seconds-to-amber cadence.
    const cadence=Math.max(.1,style.amberSecondsPerLens,(Math.max(0,initialSeconds-reserved))/(Math.max(1,count-1)));
    const remaining=Math.max(0,n-reserved)/cadence;
    return Array.from({length:count},(_,i)=>{
      const fraction=i===0?(n>0?1:0):Math.max(0,Math.min(1,remaining-(i-1)));
      return {lit:fraction>0,tone:i===0?'red':'amber',opacity:fraction>0?style.partialMinOpacity+(1-style.partialMinOpacity)*fraction:0};
    });
  }
  function mount({defs,lenses,digits,style,initialSeconds,add}){
    for(const [character,d] of Object.entries(glyphs))add(defs,'path',{id:'timer-glyph-'+(character===':'?'colon':character),d,fill:'none'});
    const lensNodes=style.lenses.map((d,i)=>{
      const tone=i===0?'red':'amber';
      // Use a finite user-space gradient/filter region even for a perfectly
      // horizontal or vertical centerline (zero geometric bbox in one axis).
      const tokens=d.match(/[MLQHV]|-?\d+(?:\.\d+)?/g);
      const points=[];let current=[0,0];
      for(let j=0;j<tokens.length;){
        const command=tokens[j++];
        if(command==='H'){current=[Number(tokens[j++]),current[1]];points.push(current);}
        else if(command==='V'){current=[current[0],Number(tokens[j++])];points.push(current);}
        else if(command==='Q'){points.push([Number(tokens[j++]),Number(tokens[j++])]);current=[Number(tokens[j++]),Number(tokens[j++])];points.push(current);}
        else {current=[Number(tokens[j++]),Number(tokens[j++])];points.push(current);}
      }
      const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
      const half=style.lensStroke/2,vertical=maxY-minY>maxX-minX;
      const gradient='timer-lens-color-'+i,halo='timer-lens-halo-'+i;
      const grad=add(defs,'linearGradient',{id:gradient,gradientUnits:'userSpaceOnUse',
        x1:vertical?minX-half:(minX+maxX)/2,y1:vertical?(minY+maxY)/2:minY-half,
        x2:vertical?maxX+half:(minX+maxX)/2,y2:vertical?(minY+maxY)/2:maxY+half});
      for(const [offset,part] of [[0,'light'],[.55,'mid'],[1,'dark']])add(grad,'stop',{offset,'stop-color':`var(--timer-${tone}-${part})`});
      const margin=style.lensGlowWidth/2+22;
      const filter=add(defs,'filter',{id:halo,filterUnits:'userSpaceOnUse',x:minX-margin,y:minY-margin,width:maxX-minX+2*margin,height:maxY-minY+2*margin,'color-interpolation-filters':'sRGB'});
      add(filter,'feGaussianBlur',{stdDeviation:7});
      const g=add(lenses,'g',{'data-timer-lens':i,'data-tone':tone,'data-lit':'false',opacity:0});
      const common={d,fill:'none','stroke-linecap':'round'};
      add(g,'path',{...common,stroke:`var(--timer-${tone}-glow)`,'stroke-width':style.lensGlowWidth,filter:`url(#${halo})`,opacity:'var(--timer-glow-opacity)'});
      add(g,'path',{...common,stroke:`url(#${gradient})`,'stroke-width':style.lensStroke});
      // A narrow, softly offset reflection reads as a molded lens at phone scale.
      add(g,'path',{...common,stroke:'#fff','stroke-width':style.lensStroke*.18,opacity:'var(--timer-lens-reflection)',transform:'translate(0 -5)'});
      return g;
    });
    let slotNodes=[],last='',lastTransform='',lastCount=0;
    function render(snapshot){
      const {seconds,state}=snapshot,key=seconds+'|'+state;
      if(last===key)return;
      last=key;
      const layout=digitLayout(seconds,initialSeconds,style);
      if(layout.transform!==lastTransform){digits.setAttribute('transform',layout.transform);lastTransform=layout.transform;}
      if(layout.slots.length!==lastCount){
        digits.replaceChildren();slotNodes=[];
        for(const _ of layout.slots){
          const g=add(digits,'g',{'data-timer-digit':'true'});
          const attrs={fill:'none','stroke-linecap':'round','stroke-linejoin':'round'};
          const uses=[
            add(g,'use',{...attrs,stroke:'var(--timer-digit-shadow)','stroke-width':style.digitStroke+3,transform:`translate(2 ${style.digitDepth+3})`}),
            add(g,'use',{...attrs,stroke:'var(--timer-digit-depth)','stroke-width':style.digitStroke+1,transform:`translate(0 ${style.digitDepth})`}),
            add(g,'use',{...attrs,stroke:'url(#timer-digit-face)','stroke-width':style.digitStroke})
          ];
          slotNodes.push({g,uses,char:null});
        }
        lastCount=layout.slots.length;
      }
      layout.slots.forEach((slot,i)=>{
        const node=slotNodes[i];node.g.setAttribute('transform',`translate(${slot.x} 0)`);
        if(node.char===slot.char)return;
        node.char=slot.char;node.g.setAttribute('data-character',slot.char);
        node.g.setAttribute('visibility',slot.char===' '?'hidden':'visible');
        if(slot.char!==' ')for(const use of node.uses)use.setAttribute('href','#timer-glyph-'+(slot.char===':'?'colon':slot.char));
      });
      lightState(seconds,initialSeconds,style,state).forEach((s,i)=>{
        const node=lensNodes[i];node.setAttribute('data-lit',String(s.lit));node.setAttribute('opacity',s.opacity);
      });
      return layout.text;
    }
    return {render};
  }
  return Object.freeze({glyphs,format,digitLayout,lightState,mount});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=workshopTimerRenderer;
