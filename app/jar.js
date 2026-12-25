/* The jar that the event's collectibles land in, beside the clock. */
const workshopJar = (() => {
  // Centred on x, standing on y; `n` of `of` in it, `bump` from 0 to 1 as one drops in.
  function draw(g, D, token, {x, y, w, n, of, bump = 0}) {
    const h = w*1.12, top = y-h;
    g.save(); g.translate(x, y); g.scale(1+bump*.07, 1-bump*.08); g.translate(-x, -y);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y+3, w*.55, w*.1, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(190,235,240,.16)'; D.round(g, x-w/2, top+h*.14, w, h*.86, w*.24); g.fill();
    g.save(); D.round(g, x-w/2, top+h*.14, w, h*.86, w*.24); g.clip();
    const show = Math.min(16, Math.ceil(16*(n%of || (n ? of : 0))/of)); for (let i = 0; i < show; i++) { const row = Math.floor(i/4), col = i%4; token(x-w*.31+col*w*.205+(row%2)*w*.04, y-w*.2-row*w*.17, w*.36); } g.restore();
    g.lineWidth = 3; g.strokeStyle = 'rgba(220,250,255,.75)'; D.round(g, x-w/2, top+h*.14, w, h*.86, w*.24); g.stroke();
    g.lineWidth = w*.05; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(x-w*.36, top+h*.32); g.lineTo(x-w*.36, top+h*.76); g.stroke();
    const lid = g.createLinearGradient(0, top, 0, top+h*.15); lid.addColorStop(0, '#f6d488'); lid.addColorStop(1, '#8d6126'); g.fillStyle = lid; D.round(g, x-w*.4, top+h*.03, w*.8, h*.12, 7); g.fill();
    g.restore();
    g.fillStyle = '#06282c'; D.round(g, x-w*.52, y-12, w*1.04, 36, 18); g.fill(); g.lineWidth = 2; g.strokeStyle = '#c99a48'; g.stroke(); D.text(g, n + '/' + of, x, y+7, 23);
  }
  return {draw};
})();
