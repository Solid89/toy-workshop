const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const {mount}=require('../freeze.js');
function harness(reduced=false){
 const events=[],root={dataset:{},style:{setProperty:(k,v)=>events.push([k,v])}},pose={body:{y:8}};
 const view=mount({root,robot:{setPose:p=>events.push(['pose',p]),reset:()=>events.push(['reset'])},style:{coldPose:pose},motion:{freezeFrostInMs:350,freezeThawMs:480},duration:ms=>reduced?0:ms});
 return {root,events,pose,render:view.render};
}
test('winter renderer: only authoritative state transitions change the artwork; suspended freeze retains pose',()=>{
 const h=harness();h.render({state:'ready',frozen:false});a.equal(h.root.dataset.winter,'false');h.events.length=0;
 h.render({state:'playing',frozen:true});a.deepEqual(h.events,[['--freeze-transition-ms','350ms'],['pose',h.pose]]);
 a.equal(h.root.dataset.winter,'true');h.events.length=0;
 for(let i=0;i<100;i++)h.render({state:'playing',frozen:true,suspended:!!i,seconds:18});
 a.deepEqual(h.events,[]);h.render({state:'playing',frozen:false});
 a.deepEqual(h.events,[['--freeze-transition-ms','480ms'],['reset']]);a.equal(h.root.dataset.winter,'false');
});
test('winter renderer: terminal and ready states clear frost; reduced motion changes presentation only',()=>{
 for(const state of ['ready','won','failed']){
  const h=harness(true);h.render({state:'playing',frozen:true});h.render({state,frozen:true});
  a.deepEqual(h.events,[['--freeze-transition-ms','0ms'],['pose',h.pose],['--freeze-transition-ms','0ms'],['reset']]);
  a.equal(h.root.dataset.winter,'false');
 }
});
test('winter assets: transparent PNGs embedded once in both builds; artwork layers are inaccessible to touches and screen readers',()=>{
 const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('settings/freeze.css','utf8');
 for(const name of ['freeze-environment','freeze-timer-frost','freeze-timer-ice'])a.match(html,new RegExp(name+'" aria-hidden="true"'));
 a.match(css,/#freeze-environment\s*\{[^}]*position:fixed;[^}]*pointer-events:none/);
 a.match(css,/\.freeze-timer-frost,\.freeze-timer-ice\s*\{[^}]*pointer-events:none/);
 a.match(css,/\.board::after\s*\{[^}]*pointer-events:none/);
 a.match(css,/#freeze::after\s*\{[^}]*pointer-events:none/);
 a.doesNotMatch(css,/#pieces|#deck|data-piece-face|data-gate|filter\s*:/);
 a.match(css,/data-winter="true"[^\n]*data-tone="amber"[^\n]*opacity:1/);
 for(const name of ['Freeze_Frost_Edge','Freeze_Icicles']){
  const data=fs.readFileSync('assets/'+name+'.png');a.equal(data[25],6);
  for(const file of ['dist/index.html','dist/offline/index.html']){
   const built=fs.readFileSync(file,'utf8'),uri='data:image/png;base64,'+data.toString('base64');
   a.equal(built.split(uri).length,2);a.ok(!built.includes('../assets/'+name+'.png'));
  }
 }
});
