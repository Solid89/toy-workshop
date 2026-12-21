const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const t=require('../timer.js'),s=vm.runInNewContext(fs.readFileSync('settings/timer.js','utf8')+'\nworkshopTimerStyle');
const count=(n,start=40,state='playing')=>t.lightState(n,start,s,state).filter(l=>l.lit).length;
test('timer: fitted ring and monotonic light depletion, red reserve, zero and long countdown',()=>{
 a.equal(s.lenses.length,16);a.equal(new Set(s.lenses).size,16);a.equal(count(40),8);a.equal(count(18),3);a.equal(count(10),1);a.equal(count(0),0);
 for(const start of [40,60,300]){let previous=Infinity;for(let n=start;n>=0;n--){const lights=t.lightState(n,start,s);const sum=lights.reduce((v,l)=>v+l.opacity,0);a.ok(sum<=previous+1e-10);previous=sum;a.ok(lights.every(l=>l.opacity>=0&&l.opacity<=1));}}
 a.equal(count(300,300),16);a.equal(count(20,40,'failed'),0);a.equal(count(40,40,'won'),8);a.equal(count(300,40),16);
});
test('timer: fixed numeral positions from minute boundaries through zero; longer values fit',()=>{
 for(const [start,end] of [[40,0],[60,59],[600,599],[3600,0]]){
  const x=t.digitLayout(start,start,s),y=t.digitLayout(end,start,s);
  a.equal(x.transform,y.transform);a.deepEqual(x.slots.map(p=>p.x),y.slots.map(p=>p.x));
 }
 a.equal(t.format(0),'0:00');a.equal(t.format(62),'1:02');a.equal(t.format(-2),'0:00');a.equal(t.format(NaN),'0:00');
 for(const time of [600,6000,600000,Number.MAX_SAFE_INTEGER]){const l=t.digitLayout(time,time,s);a.ok(l.scale*(l.slots.length-1)*s.digitAdvance+l.scale*s.colonAdvance<=s.digitMaxWidth+1e-8);}
});
test('timer: mounted overlays use localized finite gradients and filters; updates reuse digit nodes',()=>{
 const add=(p,tag,attrs={})=>{const node={tag,attrs:{...attrs},children:[],setAttribute(k,v){this.attrs[k]=v;},replaceChildren(){this.children=[];}};if(p)p.children.push(node);return node;};
 const defs=add(null,'defs'),lenses=add(null,'g'),digits=add(null,'g'),view=t.mount({defs,lenses,digits,style:s,initialSeconds:40,add});
 a.equal(lenses.children.length,16);a.equal(defs.children.filter(n=>n.tag==='linearGradient').length,16);
 for(const f of defs.children.filter(n=>n.tag==='filter')){a.equal(f.attrs.filterUnits,'userSpaceOnUse');for(const k of ['x','y','width','height'])a.ok(Number.isFinite(f.attrs[k]));a.ok(f.attrs.width>0&&f.attrs.height>0);}
 view.render({seconds:40,state:'ready'});const nodes=[...digits.children],transform=digits.attrs.transform;
 a.equal(nodes.map(n=>n.attrs['data-character']).join(''),'0:40');
 view.render({seconds:18,state:'playing'});a.deepEqual(nodes,digits.children);a.equal(digits.attrs.transform,transform);
 a.equal(digits.children.map(n=>n.attrs['data-character']).join(''),'0:18');a.equal(lenses.children.filter(n=>n.attrs['data-lit']==='true').length,3);
 view.render({seconds:0,state:'failed'});a.ok(lenses.children.every(n=>n.attrs.opacity===0));a.equal(digits.children.map(n=>n.attrs['data-character']).join(''),'0:00');
});
