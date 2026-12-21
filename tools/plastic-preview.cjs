// Produce a board-only render of the actual presentation code for static inspection.
// The output resolves CSS paint tokens explicitly for non-browser SVG rasterizers.
// This does not simulate browser layout, gates, touch or the full game UI.
const fs=require('node:fs'),vm=require('node:vm'),plastic=require('../plastic.js');
const level=require('../content/levels/003.json'),catalog=require('../content/catalog.json');
const shapes=Object.fromEntries(catalog.shapes.map(s=>[s.id,s.rows.flatMap((row,y)=>[...row].flatMap((c,x)=>c==='X'?[[x,y]]:[]))]));
const colors=Object.fromEntries(catalog.colors.map(c=>[c.id,c]));
const config=vm.runInNewContext(fs.readFileSync('settings/plastic.js','utf8')+'\nworkshopPlastic');
const css=fs.readFileSync('settings/theme.css','utf8'),values=Object.fromEntries([...css.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m=>[m[1],m[2].trim()]));
const defs=fs.readFileSync('index.html','utf8').match(/<defs id="deck-defs">[\s\S]+?<\/defs>/)[0];
const width=level.columns*100,height=level.rows*100;
let markup=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${defs}<rect width="${width}" height="${height}" fill="url(#pegs)"/>`;
for(const part of level.pieces){
 const name=part.variant?colors[part.color].variants[part.variant]:colors[part.color].paint;
 const cells=shapes[part.shape].map(([x,y])=>[x+part.column,y+part.row]);
 markup+='<g>';
 plastic.draw(null,cells,'var('+name+')',config,(_,tag,attrs)=>{markup+='<'+tag+' '+Object.entries(attrs).map(([k,v])=>`${k}="${v}"`).join(' ')+'/>'});
 markup+='</g>';
}
markup+='</svg>';
console.log(markup.replace(/var\((--[\w-]+)\)/g,(_,k)=>{if(!values[k])throw Error('Missing theme value '+k);return values[k];}).replace(/\bhref=/g,'xlink:href='));
