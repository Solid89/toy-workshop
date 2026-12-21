const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),sand=require('../sand.js');
test('sand flight: starts and returns to exact toolbar center, finite curved particles and bounded opacity',()=>{
 const from={x:305,y:800,size:60},to={x:140,y:230};
 for(const t of [0,1]){const p=sand.transferFrame(t,from,to);a.equal(p.x,from.x);a.equal(p.y,from.y);a.equal(p.size,from.size);a.equal(p.angle,0);a.equal(p.flow,0);}
 const mid=sand.transferFrame(.5,from,to);a.ok(mid.y<from.y&&mid.size>from.size&&mid.angle>90);a.equal(mid.flow,1);
 for(let i=0;i<=100;i++){const p=sand.transferFrame(i/100,from,to);a.equal(p.grains.length,24);a.ok(p.grains.every(g=>Object.values(g).every(Number.isFinite)&&g.opacity>=0&&g.opacity<=1));}
});
test('sand layers are separate, noninteractive, with original approved PNG embedded exactly once',()=>{
 const css=fs.readFileSync('settings/sand.css','utf8'),html=fs.readFileSync('index.html','utf8');
 a.match(css,/#sand-flight\s*\{[^}]*position:fixed;[^}]*pointer-events:none/);
 a.match(css,/#sand-stream\s*\{[^}]*position:fixed;[^}]*pointer-events:none/);
 a.match(html,/id="sand-stream" aria-hidden="true"/);a.match(html,/id="sand-flight" aria-hidden="true"/);a.match(html,/id="sand-bonus" role="status"/);
 const asset=fs.readFileSync('assets/Sand_Timer.png').toString('base64');
 for(const f of ['dist/index.html','dist/offline/index.html'])a.equal(fs.readFileSync(f,'utf8').split(asset).length,2);
});
