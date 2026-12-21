/* Character presentation only. No session logic, animation clock or input handlers.
   Late checkpoints can call setPose() without touching the board or timer. */
const workshopRobotRenderer=(()=>{
  const number=(n,fallback)=>Number.isFinite(n)?n:fallback;
  function transform(pose={},pivot=[0,0]){
    const x=number(pose.x,0),y=number(pose.y,0),angle=number(pose.angle,0),
      sx=Math.max(0,number(pose.scaleX,number(pose.scale,1))),
      sy=Math.max(0,number(pose.scaleY,number(pose.scale,1)));
    return `translate(${x} ${y}) translate(${pivot.join(' ')}) rotate(${angle}) scale(${sx} ${sy}) translate(${-pivot[0]} ${-pivot[1]})`;
  }
  function mount({scene,back,front,style,artwork,add}){
    const {x,y,width,height}=style.scene;
    const viewBox=[x,y,width,height].join(' ');
    back.setAttribute('viewBox',viewBox);front.setAttribute('viewBox',viewBox);
    scene.style.setProperty('--robot-scene-ratio',width+'/'+height);
    scene.style.setProperty('--robot-scene-factor',String(width/style.housing.width));
    scene.style.setProperty('--robot-housing-left',(-x/width*100)+'%');
    scene.style.setProperty('--robot-housing-width',(style.housing.width/width*100)+'%');
    // All facial sprites inherit body movement. Foreground grips share that
    // body transform across the placard, but stay independently controllable.
    const rearBody=add(back,'g',{'data-robot-body':'rear'});
    const frontBody=add(front,'g',{'data-robot-body':'front'});
    const nodes=new Map();
    for(const [id,sprite] of Object.entries(style.parts)){
      const {rect,art,layer}=sprite;
      const g=add(layer==='front'?frontBody:rearBody,'g',{'data-robot-part':id});
      const [x,y,width,height]=rect;
      add(g,'image',{href:artwork(art),x,y,width,height,preserveAspectRatio:'xMidYMid meet'});
      nodes.set(id,g);
    }
    const attributes=new WeakMap();
    function write(node,key,value){
      let cached=attributes.get(node);if(!cached){cached={};attributes.set(node,cached);}
      if(cached[key]!==value){node.setAttribute(key,value);cached[key]=value;}
    }
    function setPose(pose={}){
      const body={...style.neutral.body,...pose.body};
      const bodyTransform=transform(body,style.bodyPivot);
      for(const group of [rearBody,frontBody]){
        write(group,'transform',bodyTransform);
        write(group,'opacity',Math.max(0,Math.min(1,number(body.opacity,1))));
      }
      for(const [id,node] of nodes){
        const defaults=style.neutral[id]||{},p={...defaults,...pose[id]};
        const {rect,pivot}=style.parts[id];
        write(node,'transform',transform(p,pivot||[rect[0]+rect[2]/2,rect[1]+rect[3]/2]));
        write(node,'opacity',Math.max(0,Math.min(1,number(p.opacity,1))));
      }
    }
    setPose();
    return Object.freeze({setPose,reset:()=>setPose()});
  }
  return Object.freeze({transform,mount});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=workshopRobotRenderer;
