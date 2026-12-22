const {test}=require('node:test'),a=require('node:assert/strict');
const M=require('../app/map.js'),G=require('../app/gears.js');

test('the track only ever climbs, joins every medal to the next, and stays on screen',()=>{
  for(let n=1;n<M.LAST;n++){const c=M.rail(n),s=n%2?1:-1;let last=-1;
    a.ok(M.height(n+1)>M.height(n));a.equal(c[0][0],M.across(n)+s*74);a.equal(c[3][0],M.across(n+1)+s*74);a.equal(c[3][1],M.height(n+1)-M.height(n));
    for(let i=0;i<=40;i++){const [x,y]=M.at(c,i/40);a.ok(y>=last&&x>150&&x<874);last=y;}
    const w=M.walk(c,33),steps=w.ts.map(t=>M.at(c,t)).map((p,i,all)=>i?Math.hypot(p[0]-all[i-1][0],p[1]-all[i-1][1]):0).slice(1);a.ok(Math.max(...steps)-Math.min(...steps)<4);}
});
test('ten districts of ten levels, with the bridge between levels 50 and 51',()=>{
  a.equal(M.DISTRICTS.length,10);a.equal(new Set(M.DISTRICTS.map(d=>d.name)).size,10);
  for(let n=1;n<=100;n++){const d=M.district(n);a.ok(n>=d.first&&n<=d.last);a.equal(d.world,n<=50?1:2);a.equal(M.levelAt(M.height(n)),n);}
  for(let d=1;d<10;d++)a.ok(M.seam(d)>M.height(d*10)&&M.seam(d)<M.height(d*10+1));
  a.ok(M.height(51)-M.height(50)>M.height(50)-M.height(49));
});
test('scenery stands on the open side of the track',()=>{
  for(let n=1;n<100;n++){const p=M.scenery(n);if(n%10===0){a.equal(p,null);continue;}a.ok(p.item);const [x]=M.at(M.rail(n),.5);a.ok((x-512)*p.side<0||Math.abs(x-512)<60,`level ${n}`);}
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
