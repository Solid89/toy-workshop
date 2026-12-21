const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const toolbar=require('../toolbar.js');
const content=JSON.parse(fs.readFileSync('content/catalog.json'));
const tools=Object.fromEntries(content.tools.map(t=>[t.id,t]));
const art=Object.fromEntries(content.artwork.map(a=>[a.id,a.file]));
function fixture(){
 const create=tag=>({tag,attrs:{},children:[],textContent:'',append(n){this.children.push(n);},setAttribute(k,v){this.attrs[k]=v;}});
 const root=create('div'),view=toolbar.mount({root,tools,artwork:id=>art[id],create});
 return {root,view};
}
test('toolbar: approved icon order, native buttons, accessible names, preview controls disabled, restart unbadged',()=>{
 const {root}=fixture();a.deepEqual(root.children.map(n=>n.id),['freeze','hammer','sand','restart']);
 for(const button of root.children){
  a.equal(button.tag,'button');a.equal(button.type,'button');a.equal(button.attrs['aria-label'],tools[button.id].label);
  a.equal(button.children[0].alt,'');a.equal(button.children[0].src,art[tools[button.id].art]);
  if(button.id==='restart'){a.ok(!button.disabled);a.equal(button.children.length,1);}
  else {a.equal(button.disabled,true);a.equal(button.children[1].attrs['aria-hidden'],'true');a.equal(button.attrs['aria-describedby'],button.children[2].id);}
 }
});
test('toolbar: live badges use real counts, capped visual text but precise accessible count; unknown state not mistaken for zero',()=>{
 const {root,view}=fixture(),inventory=Object.freeze({freeze:6,hammer:8,sand:103}),nodes=[...root.children];
 view.setInventory(inventory);
 a.deepEqual(root.children.slice(0,3).map(n=>n.children[1].textContent),['6','8','99+']);
 a.match(root.children[2].children[2].textContent,/103 available/);a.equal(root.children[2].children[1].attrs['data-compact'],'true');
 view.setInventory({freeze:0,hammer:-1,sand:NaN});
 a.deepEqual(root.children.slice(0,3).map(n=>n.children[1].textContent),['0','—','—']);
 view.setInventory(null);a.deepEqual(root.children.slice(0,3).map(n=>n.children[1].textContent),['—','—','—']);
 a.deepEqual(root.children,nodes);a.deepEqual(inventory,{freeze:6,hammer:8,sand:103});
});
test('toolbar: stable target sizing and material styles; exactly the approved PNGs embedded in both builds',()=>{
 const css=fs.readFileSync('workshop.css','utf8'),theme=fs.readFileSync('settings/theme.css','utf8'),materials=fs.readFileSync('settings/materials.css','utf8');
 a.match(css,/grid-template-columns:repeat\(auto-fit,minmax\(var\(--tool-target-min\),1fr\)\)/);
 a.match(css,/\.tool-button \{[^}]*min-height:var\(--tool-target-min\)/);
 a.match(css,/\.tool-badge \{[^}]*pointer-events:none/);
 a.match(css,/\.tool-icon \{[^}]*position:absolute/);
 a.match(materials,/\.tool-button \{[^}]*Leather_Grain\.png/);
 const val=n=>Number(theme.match(new RegExp('--'+n+':\\s*([\\d.]+)'))[1]);
 const min=val('toolbar-min-width'),padding=2*val('badge-overhang'),gap=val('tool-gap')/100;
 a.ok((min-padding)*(1-3*gap)/4>=val('tool-target-min'));a.ok(val('tool-target-min')>=44);
 for(const path of ['dist/index.html','dist/offline/index.html']){
  const h=fs.readFileSync(path,'utf8');for(const t of Object.values(tools))a.ok(h.includes(fs.readFileSync('assets/'+art[t.art]).toString('base64')));
  a.match(h,/<div class="tools" role="group" aria-label="Puzzle tools">/);
 }
});
