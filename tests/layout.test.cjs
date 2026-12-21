const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const css=fs.readFileSync('workshop.css','utf8'),theme=fs.readFileSync('settings/theme.css','utf8');
const val=name=>Number(theme.match(new RegExp('--'+name+':\\s*([\\d.]+)'))[1]);
const rim=val('rim-fraction');
test('layout: proportional frame equation fits all supported rectangular dimensions',()=>{
  // Evaluate the CSS sizing equation using its actual configured rim fraction.
  assert.ok(css.includes('calc(2 * var(--rim-fraction) + (1 - 2 * var(--rim-fraction)) * var(--board-row-ratio, 1))'));
  assert.ok(css.includes('min(100cqw, calc(100cqh / var(--board-height-factor)))'));
  for(const [availableWidth,availableHeight] of [[260,240],[354,480],[588,620],[400,280]]){
    for(let cols=1;cols<=9;cols++)for(let rows=1;rows<=9;rows++){
      const factor=2*rim+(1-2*rim)*rows/cols;
      const width=Math.min(availableWidth,availableHeight/factor),height=width*factor,pad=width*rim;
      assert.ok(width<=availableWidth+1e-8 && height<=availableHeight+1e-8);
      assert.ok(Math.abs((width-2*pad)/cols-(height-2*pad)/rows)<1e-8);
      assert.ok(width>2*pad && height>2*pad);
    }
  }
});
test('layout: safe insets, reserved exit/badge space, stable viewport, accessible fallback',()=>{
  for(const side of ['top','right','bottom','left'])assert.match(css,new RegExp('env\\(safe-area-inset-'+side+', 0px\\)'));
  assert.equal(val('header-control-size'),44);
  assert.ok(val('gate-clearance-block')>=12 && val('gate-clearance-inline')>=6 && val('badge-clearance')>=12);
  assert.match(css,/padding:var\(--gate-clearance-block\) var\(--gate-clearance-inline\)/);
  assert.match(css,/margin-top: var\(--badge-clearance\)/);
  assert.match(css,/100svh - var\(--safe-top\) - var\(--safe-bottom\)/);
  assert.match(css,/@media \(max-height: 520px\)/);
  assert.match(css,/container-type:normal/);
  assert.doesNotMatch(css,/body\s*\{[^}]*overflow:\s*hidden/);
});
test('layout: built standalone and offline markup contain board slot and intrinsic timer dimensions',()=>{
  for(const filename of ['dist/index.html','dist/offline/index.html']){
    const html=fs.readFileSync(filename,'utf8');
    assert.match(html,/<div class="board-slot">\s*<section class="board">/);
    assert.match(html,/<img id="placard" width="1897" height="829"/);
    assert.match(html,/style.setProperty\('--board-row-ratio', String\(level.rows \/ level.columns\)\)/);
    assert.match(html,/getScreenCTM\(\)\.inverse\(\)/);
  }
});
