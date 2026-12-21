const {test}=require('node:test'),a=require('node:assert/strict'),g=require('../geometry.js'),d=require('../drag.js');
function setup(){const b=g.create({columns:9,rows:6,pieces:[{id:'a',shape:'s',column:1,row:1},{id:'b',shape:'s',column:4,row:1}]},{s:{cells:[[0,0]]}});return [b,d.create(b)];}
test('grab offset, fractional movement and snap',()=>{const [b,c]=setup();c.begin('a',1.7,1.2);a.deepEqual(c.update(1.7,1.2),{id:'a',dx:0,dy:0});a.ok(Math.abs(c.update(2.4,1.2).dx-.7)<1e-8);c.finish();a.equal(b.at(2,1),'a');});
test('stable collision clamp and reversal',()=>{const [b,c]=setup();c.begin('a',1,1);for(let i=0;i<100;i++)a.equal(c.update(8+i/100,1).dx,2);a.equal(c.update(2,1).dx,1);c.finish();a.equal(b.at(2,1),'a');});
test('cancel and second pointer guard',()=>{const [b,c]=setup();c.begin('a',1,1);a.equal(c.begin('b',4,1),false);c.update(3,1);c.finish(false);a.equal(b.at(1,1),'a');});
test('axis stays fixed and negative snap is symmetric',()=>{const [b,c]=setup();c.begin('a',1,1);c.update(.4,1);a.equal(c.update(.4,5).dy,0);c.finish();a.equal(b.at(0,1),'a');});
