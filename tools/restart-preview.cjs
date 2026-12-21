// Static frame inspection using the real gate/plastic renderer and reverse timeline.
// Not a screenshot or a measured animation.
const cp=require('node:child_process');
const board=(phase,x)=>cp.execFileSync(process.execPath,['tools/gate-preview.cjs','--actual','--transparent','--rewind-phase='+phase],{encoding:'utf8'}).trim().replace(/<svg /,`<svg x="${x}" y="30" `);
console.log(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="655" viewBox="0 0 1200 655"><rect width="1200" height="655" fill="#0a262c"/><g fill="#f2e3bd" font-family="DejaVu Sans" font-weight="bold" font-size="18" text-anchor="middle"><text x="300" y="24">Re-entering through the original gate</text><text x="900" y="24">Exact initial arrangement restored</text></g>${board(.85,7)}${board(1,607)}</svg>`);
