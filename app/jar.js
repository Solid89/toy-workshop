/* The jar that the event's collectibles land in, beside the clock. */
const workshopJar = (() => {
  // Centred on x, standing on y; `n` of `of` in it, `bump` from 0 to 1 as one drops in.
  function draw(g, D, token, {x, y, w, n, of, bump = 0}) {
    const h = w*1.12, top = y-h, L = x-w*.66, T = top-10, W = w*1.32, H = h+44;
    D.baked(g, 'jarseat'+[x, y, w], [L-30, T-30, W+70, H+80], q => {
      const pad = (i, r) => { q.beginPath(); q.roundRect(L+i, T+i, W-i*2, H-i*2, r); };
      q.save(); q.shadowColor = 'rgba(0,0,0,.75)'; q.shadowBlur = 22; q.shadowOffsetX = 9; q.shadowOffsetY = 13; pad(0, 46); q.fillStyle = '#0b3337'; q.fill(); q.restore();
      // rolled up out of the floor: light on the upper left shoulder, shade on the lower right
      for (let i = 0; i < 16; i++) { const k = i/15, v = q.createLinearGradient(L, T, L+W, T+H); v.addColorStop(0, `rgba(150,215,200,${.05+.06*k})`); v.addColorStop(.5, 'rgba(20,75,78,.12)'); v.addColorStop(1, `rgba(0,10,12,${.14*(1-k)})`); pad(i, 46-i); q.fillStyle = v; q.fill(); }
      q.setLineDash([10, 7]); q.lineWidth = 3.2; q.strokeStyle = '#d8bd85'; q.shadowColor = 'rgba(0,0,0,.8)'; q.shadowBlur = 2; q.shadowOffsetY = 2; pad(11, 37); q.stroke(); q.setLineDash([]); q.shadowColor = 'transparent';
      const hole = () => { q.beginPath(); q.roundRect(x-w*.53, top+h*.1, w*1.06, h*.93, w*.27); }; hole(); q.fillStyle = '#04191b'; q.fill();
      q.save(); hole(); q.clip(); q.shadowColor = '#000'; q.shadowBlur = 16; q.shadowOffsetX = 5; q.shadowOffsetY = 8; q.lineWidth = 16; q.strokeStyle = '#000'; q.beginPath(); q.roundRect(x-w*.53-8, top+h*.1-8, w*1.06+16, h*.93+16, w*.3); q.stroke(); q.restore();
    });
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
