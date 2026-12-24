const {test}=require('node:test'),a=require('node:assert/strict');
const M=require('../app/map.js'),G=require('../app/gears.js');

test('the track only ever climbs, joins every medal to the next, and leaves room for the icons at the sides',()=>{
  for(let n=1;n<M.LAST;n++){const r=M.rail(n),s=n%2?1:-1;let last=-1;
    a.ok(M.height(n+1)>M.height(n));a.equal(M.at(r,0)[0],M.across(n)+s*74);a.equal(M.at(r,1)[0],M.across(n+1)+s*74);a.equal(M.at(r,1)[1],M.height(n+1)-M.height(n));
    for(let i=0;i<=60;i++){const [x,y]=M.at(r,i/60);a.ok(y>=last-1e-9&&x>176&&x<848,`level ${n}: ${x}`);last=y;}
    const w=M.walk(r,33),steps=w.ts.map(t=>M.at(r,t)).map((p,i,all)=>i?Math.hypot(p[0]-all[i-1][0],p[1]-all[i-1][1]):0).slice(1);a.ok(Math.max(...steps)-Math.min(...steps)<4);}
});
test('the cart leaves and arrives level, turning smoothly on the way, and stops where the next one starts from',()=>{
  for(let n=1;n<M.LAST;n++){const r=M.rail(n),s=n%2?1:-1,w=M.walk(r,33);let last=null;
    const near=(t,x,y)=>{const p=M.at(r,t);a.ok(Math.abs(p[0]-x)<1&&Math.abs(p[1]-y)<1,`level ${n}`);};
    near(w.find(M.STOP-74),M.across(n)+s*M.STOP,0);near(w.find(w.len-(M.STOP-74)),M.across(n+1)+s*M.STOP,M.height(n+1)-M.height(n));
    a.ok(Math.abs(M.slope(r,.05)[0]-s)<1e-9&&Math.abs(M.slope(r,.95)[0]+s)<1e-9);
    for(let d=0;d<=w.len;d+=4){const [x,y]=M.slope(r,w.find(d)),h=Math.atan2(y,x)*180/Math.PI;a.ok(h>=-1e-6&&h<=180+1e-6);if(last!==null)a.ok(Math.abs(h-last)<9,`level ${n}: turns ${Math.abs(h-last)} in 4 units`);last=h;}}
});
test('a hundred neighbourhoods of ten levels in twenty worlds, with room for a tunnel between two worlds',()=>{
  a.equal(M.DISTRICTS.length,100);a.equal(new Set(M.DISTRICTS.map(d=>d.name)).size,100);a.equal(new Set(M.DISTRICTS.map(d=>d.world)).size,20);
  for(let n=1;n<=M.LAST;n++){const d=M.district(n);a.ok(n>=d.first&&n<=d.last);a.equal(d.world,Math.ceil(n/50));a.equal(M.levelAt(M.height(n)),n);}
  for(let d=1;d<100;d++)a.ok(M.seam(d)>M.height(d*10)&&M.seam(d)<M.height(d*10+1));
  for(let w=1;w<20;w++)a.ok(M.height(w*50+1)-M.height(w*50)>M.height(w*50)-M.height(w*50-1));
});
test('every world has its own look: name, colors, toys beside the track and a picture',()=>{
  const W=require('../app/worlds.js'),worlds=Array.from({length:20},(_,i)=>W.world(i*50+1));a.equal(new Set(worlds.map(w=>w.name)).size,20);a.deepEqual(worlds.map(w=>w.n),worlds.map((_,i)=>i+1));
  const looks=new Set();for(let w=0;w<20;w++){const seen=[];for(let n=w*50+1;n<=w*50+49;n++){const p=M.scenery(n);if(p)seen.push(p.item);}looks.add([...new Set(seen)].sort().join());}a.equal(looks.size,20);
});
test('scenery stands on the open side of the track',()=>{
  for(let n=1;n<M.LAST;n++){const p=M.scenery(n);if(n%10===0){a.equal(p,null);continue;}a.ok(p.item);const [x]=M.at(M.rail(n),.5);a.ok((x-512)*p.side<0||Math.abs(x-512)<60,`level ${n}`);}
});
test('gears rest, then turn whole teeth, and no two start together',()=>{
  let seed=5;const random=()=>(seed=(seed*16807)%2147483647)/2147483647,teeth=[15,16,16,34,6,16],c=G.create(teeth,random);
  const was=teeth.map(()=>0),starts=[],moved=new Set();let most=0,quiet=0,N=0;
  for(let t=0;t<180000;t+=16,N++){c.update(t);c.list.forEach((g,i)=>{if(g.dur&&!was[i]){starts.push(t);moved.add(i);const n=g.by/(2*Math.PI/teeth[i]);a.ok(Math.abs(n-Math.round(n))<1e-6&&Math.abs(n)>=2);}was[i]=g.dur;});most=Math.max(most,c.moving);quiet+=c.moving===0;}
  a.equal(moved.size,6);a.ok(most<6);a.ok(quiet/N>.1,'there are still moments');a.ok(starts.slice(1).every((t,i)=>t-starts[i]>=200),'starts are staggered');
});
test('gears hold still while the clock is frozen or motion is reduced',()=>{
  const c=G.create([15,16]);c.update(0);const at=c.list.map(g=>g.angle);for(let t=0;t<60000;t+=16)c.update(t,true);a.deepEqual(c.list.map(g=>g.angle),at);
});
test('a station between two neighbourhoods: the old car ends before the buffer, the new one starts from the platform and arrives where every cart does',()=>{
  const seen=[];for(let n=1;n<M.LAST;n++)if(M.station(n))seen.push(n);a.deepEqual(seen,Array.from({length:M.CARS-1},(_,i)=>(i+1)*10));for(const n of seen){const y=M.yard(n);a.equal(M.carOf(n)+1,M.carOf(n+1));a.deepEqual(y.last.from,[M.across(n)-M.STOP,0]);a.deepEqual(y.last.to,[480,230]);a.deepEqual(y.first.from,[480,400]);a.deepEqual(y.first.to,[M.across(n+1)-M.STOP,M.height(n+1)-M.height(n)]);
    for(const l of Object.values(y))for(let i=1;i<=400;i++){const d=Math.hypot(l.poly[i][0]-l.poly[i-1][0],l.poly[i][1]-l.poly[i-1][1]);a.ok(d>0&&d<l.len/400*1.05+.01,`${n} ${i} ${d}`);a.ok(l.poly[i][0]>176&&l.poly[i][0]<848);}}
  a.equal(M.carOf(1),1);a.equal(M.carOf(1000),M.CARS);for(let k=2;k<=M.CARS;k++)for(const f of ['car','station'])a.ok(require('node:fs').existsSync(`${__dirname}/../app/cars/${f}${k}.webp`));const F=require('../app/art/frames.json');for(let k=1;k<=M.CARS;k++)a.equal(F['car'+k].length,28);
});
