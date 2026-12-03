// Portais personalizados do Fly: desenho dos portais num <canvas>.
// Usado pelo pouso (overlay.html) e pelas prévias da aba Configurações (gallery.html).
(function () {
  const STYLES = {
    vortex: { name: 'Vórtice verde', desc: 'Redemoinho verde que gira e respinga', spark: '#c6ff6b' },
    gold: { name: 'Anel dourado', desc: 'O brilho clássico do Fly', spark: '#fff3c9' },
    rift: { name: 'Fenda', desc: 'Um rasgo roxo no meio da tela', spark: '#d8c2ff' },
    duo: { name: 'Anéis azul e laranja', desc: 'Entra no azul, sai no laranja', spark: '#ffb35a' },
    none: { name: 'Discreto', desc: 'Sem portal: a foto só sobe e pousa', spark: '#ffe9a0' }
  };
  const SIDES = ['top', 'right', 'left', 'bottom', 'custom'];
  const OPP = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

  // Onde fica o portal (e o par dele, do lado oposto, usado pelos anéis azul e laranja).
  function geo(side, A, R, cx, cy) {
    const g = geo1(side, A, R, cx, cy);
    g.opp = side === 'custom' ? geo1('custom', A, R * .7, 1 - (cx == null ? .5 : cx), 1 - (cy == null ? .3 : cy)) : geo1(OPP[side] || 'bottom', A, R * .7);
    return g;
  }
  // A = área útil {x,y,w,h}; R = raio base; cx,cy = ponto escolhido (0 a 1) no modo "custom".
  function geo1(side, A, R, cx, cy) {
    const L = R * 1.35, T = R * .42;
    if (side === 'bottom') return { x: A.x + A.w / 2, y: A.y + A.h - 8, rx: L, ry: T, dx: 0, dy: -1, horiz: true };
    if (side === 'left') return { x: A.x + 8, y: A.y + A.h / 2, rx: T, ry: L, dx: 1, dy: 0, horiz: false };
    if (side === 'right') return { x: A.x + A.w - 8, y: A.y + A.h / 2, rx: T, ry: L, dx: -1, dy: 0, horiz: false };
    if (side === 'custom') {
      const x = A.x + (cx == null ? .5 : cx) * A.w, y = A.y + (cy == null ? .3 : cy) * A.h;
      let dx = A.x + A.w / 2 - x, dy = A.y + A.h / 2 - y; const n = Math.hypot(dx, dy);
      if (n < 1) { dx = 0; dy = 1; } else { dx /= n; dy /= n; }
      return { x, y, rx: R * .8, ry: R * 1.1, dx, dy, horiz: false, free: true };
    }
    return { x: A.x + A.w / 2, y: A.y + 8, rx: L, ry: T, dx: 0, dy: 1, horiz: true };
  }

  function blob(c, r, t, amp) {
    c.beginPath();
    for (let i = 0; i <= 72; i++) {
      const a = i / 72 * Math.PI * 2, rr = r * (1 + amp * (Math.sin(a * 7 + t * 3.1) * .6 + Math.sin(a * 12 - t * 4.3) * .4));
      i ? c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath();
  }
  function vortex(c, g, k, t) {
    c.save(); c.translate(g.x, g.y); c.scale(g.rx * k / 60, g.ry * k / 60); const r = 60;
    c.shadowColor = '#8dff3c'; c.shadowBlur = 34; blob(c, r * 1.08, t, .05); c.fillStyle = '#1c6b10'; c.fill(); c.shadowBlur = 0;
    blob(c, r, t * 1.3, .045);
    const gr = c.createRadialGradient(0, 0, 2, 0, 0, r);
    gr.addColorStop(0, '#fbffe0'); gr.addColorStop(.18, '#e2ff8a'); gr.addColorStop(.45, '#8fe03a'); gr.addColorStop(.78, '#3fae22'); gr.addColorStop(1, '#1f7a14');
    c.fillStyle = gr; c.fill();
    c.save(); blob(c, r, t * 1.3, .045); c.clip();
    const cols = ['rgba(235,255,170,.85)', 'rgba(40,130,25,.75)', 'rgba(170,240,80,.8)', 'rgba(25,95,15,.7)'];
    for (let a = 0; a < 12; a++) {
      c.beginPath(); const base = a * Math.PI * 2 / 12 + t * 2.6;
      for (let i = 0; i <= 40; i++) {
        const q = i / 40, rr = r * 1.02 * (1 - q * .95), th = base + q * 5.2 + Math.sin(q * 6 + t * 2) * .15;
        const X = Math.cos(th) * rr, Y = Math.sin(th) * rr; i ? c.lineTo(X, Y) : c.moveTo(X, Y);
      }
      c.strokeStyle = cols[a % 4]; c.lineWidth = a % 2 ? 5 : 3; c.lineCap = 'round'; c.stroke();
    }
    const cg = c.createRadialGradient(0, 0, 0, 0, 0, r * .32);
    cg.addColorStop(0, 'rgba(255,255,235,.95)'); cg.addColorStop(1, 'rgba(230,255,150,0)');
    c.fillStyle = cg; c.beginPath(); c.arc(0, 0, r * .32, 0, 7); c.fill();
    c.restore();
    blob(c, r, t * 1.3, .045); c.strokeStyle = '#d6ff74'; c.lineWidth = 2.5; c.stroke();
    c.restore();
  }
  function gold(c, g, k, t) {
    c.save(); c.translate(g.x, g.y);
    c.shadowColor = '#e8c36a'; c.shadowBlur = 22; c.strokeStyle = '#e8c36a'; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(0, 0, g.rx * k, g.ry * k, 0, 0, 7); c.fillStyle = 'rgba(232,195,106,.18)'; c.fill(); c.stroke(); c.shadowBlur = 0;
    const reach = Math.max(g.rx, g.ry) * .9;
    for (let i = 0; i < 12; i++) {
      const ph = (t * 1.3 + i / 12) % 1, o = Math.sin(i * 2.3) * .6;
      const px = g.horiz ? o * g.rx * k : (g.free ? o * g.rx * k : 0) + g.dx * ph * reach * k;
      const py = g.horiz ? g.dy * ph * reach * k : (g.free ? 0 : o * g.ry * k) + g.dy * ph * reach * k;
      c.globalAlpha = (1 - ph) * k; c.fillStyle = '#fff3c9'; c.beginPath(); c.arc(px, py, 2, 0, 7); c.fill();
    }
    c.restore();
  }
  function rift(c, g, k, t) {
    c.save(); c.translate(g.x, g.y); if (g.horiz) c.rotate(Math.PI / 2);
    const h = (g.horiz ? g.rx : g.ry) * 1.05, w = (g.horiz ? g.ry : g.rx) * (g.free ? .55 : 1.3) * k;
    c.shadowColor = '#b48cff'; c.shadowBlur = 26; c.fillStyle = '#1b0f2e'; c.beginPath(); c.moveTo(0, -h);
    for (let i = 0; i <= 10; i++) { const yy = -h + i * h * .2; c.lineTo(w * Math.sin(Math.PI * i / 10) + w * .3 * Math.sin(i * 1.7 + t * 6), yy); }
    for (let i = 10; i >= 0; i--) { const yy = -h + i * h * .2; c.lineTo(-w * Math.sin(Math.PI * i / 10) + w * .3 * Math.cos(i * 1.3 + t * 5), yy); }
    c.fill(); c.strokeStyle = '#d8c2ff'; c.lineWidth = 2; c.stroke(); c.restore();
  }
  // Anel de fogo: borda que tremula, miolo quase transparente. pal = [escuro, médio, claro]
  const BLUE = ['#0b4fd8', '#2f8cff', '#bfe3ff'], ORANGE = ['#d9480f', '#ff8a1f', '#ffe2a8'];
  function fireRing(c, g, k, t, pal, seed) {
    const rx = g.rx * k, ry = g.ry * k; if (rx < 1 || ry < 1) return;
    c.save(); c.translate(g.x, g.y);
    // miolo: um véu da cor do anel, mais forte na borda
    const inner = c.createRadialGradient(0, 0, 0, 0, 0, Math.max(rx, ry));
    inner.addColorStop(0, 'rgba(255,255,255,0)'); inner.addColorStop(.7, pal[1] + '14'); inner.addColorStop(1, pal[1] + '55');
    c.fillStyle = inner; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.fill();
    // faixa de fogo: várias voltas tortas que tremulam, umas por cima das outras, com brilho
    const band = Math.min(rx, ry) * .2 + 5, M = 120;
    const wob = (a, p) => Math.sin(a * (11 + p * 4) + t * (6 + p * 2.3) + seed + p) * .5 + Math.sin(a * (19 + p * 3) - t * (9 + p) + seed * 1.7) * .3 + Math.sin(a * 5 + t * 2.1 + p) * .2;
    const loop = (p, off, amp) => {
      c.beginPath();
      for (let i = 0; i <= M; i++) {
        const a = i / M * Math.PI * 2, o = off + wob(a, p) * amp;
        const X = Math.cos(a) * (rx + o), Y = Math.sin(a) * (ry + o);
        i ? c.lineTo(X, Y) : c.moveTo(X, Y);
      }
      c.closePath();
    };
    c.shadowColor = pal[1]; c.lineJoin = 'round';
    c.shadowBlur = 30; c.globalAlpha = .55; c.strokeStyle = pal[0]; c.lineWidth = band * 1.5; loop(0, 0, band * .25); c.stroke();
    c.shadowBlur = 14;
    for (let p = 1; p <= 4; p++) {
      c.globalAlpha = .5; c.strokeStyle = p % 2 ? pal[1] : pal[0]; c.lineWidth = band * (.55 - p * .07);
      loop(p, (p % 2 ? 1 : -1) * band * .18, band * .55); c.stroke();
    }
    c.shadowBlur = 8; c.globalAlpha = .9; c.strokeStyle = pal[2]; c.lineWidth = Math.max(1.5, band * .22); loop(5, 0, band * .12); c.stroke();
    // poucas labaredas soltas saindo da borda
    c.shadowBlur = 0; c.lineCap = 'round';
    for (let i = 0; i < 28; i++) {
      const life = (t * 1.6 + i * .618) % 1, a = i * 2.39996 + Math.floor(t * 1.6 + i * .618) * .9;
      const ca = Math.cos(a), sa = Math.sin(a), nx = ca * ry, ny = sa * rx, nn = Math.hypot(nx, ny) || 1;
      const r0 = band * (.3 + life * 1.3), x0 = ca * rx + nx / nn * r0, y0 = sa * ry + ny / nn * r0;
      c.globalAlpha = (1 - life) * .7; c.strokeStyle = life < .4 ? pal[2] : pal[1]; c.lineWidth = 2 * (1 - life) + .6;
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + nx / nn * band * .5, y0 + ny / nn * band * .5); c.stroke();
    }
    c.globalAlpha = 1;
    c.restore();
  }
  // g.swap troca as cores: a foto sai pelo azul e o laranja vira a entrada (sorteado a cada abertura)
  function duo(c, g, k, t) {
    if (g.opp) fireRing(c, g.opp, k * .95, t, g.swap ? ORANGE : BLUE, 1.7);
    fireRing(c, g, k, t, g.swap ? BLUE : ORANGE, 0);
  }
  function draw(c, style, g, k, t) {
    if (k <= 0.001) return;
    if (style === 'vortex') vortex(c, g, k, t); else if (style === 'gold') gold(c, g, k, t); else if (style === 'rift') rift(c, g, k, t);
    else if (style === 'duo') duo(c, g, k, t);
  }
  // Faíscas sem estado: cada uma nasce na borda do portal e voa pra dentro da tela, calculada pelo tempo.
  function sparks(c, style, g, k, t, n) {
    if (k < .4 || style === 'none') return;
    c.fillStyle = style === 'duo' && g.swap ? '#8cc8ff' : STYLES[style].spark;
    for (let i = 0; i < n; i++) {
      const life = (t * .9 + i * .618) % 1, a = i * 2.39996 + Math.floor(t * .9 + i * .618) * 1.3;
      const sx = g.x + Math.cos(a) * g.rx * .9 * k, sy = g.y + Math.sin(a) * g.ry * .9 * k;
      const sp = Math.max(g.rx, g.ry) * 1.1;
      c.globalAlpha = (1 - life) * k;
      c.fillRect(sx + (g.dx + Math.cos(a) * .5) * life * sp, sy + (g.dy + Math.sin(a) * .5) * life * sp, 2.5, 2.5);
    }
    c.globalAlpha = 1;
  }

  // ---------- prévias (aba Configurações): uma tela de mentira que repete o ciclo sozinha, sem guardar estado ----------
  const PAL = [['#7ec8e3', '#3d6b4a'], ['#f4b183', '#6b4a3d'], ['#b7a6f0', '#4a3d6b']];
  function photo(c, x, y, s, hue, a) {
    if (s <= .01) return; c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(s, s);
    c.fillStyle = '#f6f4ee'; c.fillRect(-46, -36, 92, 72);
    const p = PAL[hue % 3]; c.fillStyle = p[0]; c.fillRect(-41, -31, 82, 52);
    c.fillStyle = p[1]; c.beginPath(); c.moveTo(-41, 21); c.lineTo(-12, -6); c.lineTo(6, 10); c.lineTo(20, -2); c.lineTo(41, 21); c.fill();
    c.fillStyle = '#fff3c9'; c.beginPath(); c.arc(22, -18, 6, 0, 7); c.fill(); c.restore();
  }
  const easeOut = q => 1 - Math.pow(1 - q, 3);
  const backOut = q => { const s = 1.6; return 1 + (s + 1) * Math.pow(q - 1, 3) + s * Math.pow(q - 1, 2); };
  // o = { style, side, x, y, size, speed, sparks }; W,H = tamanho do canvas em pixels; t = segundos
  function scene(c, W, H, o, t, mini) {
    const TB = Math.round(H * .07);
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#10131a'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#181d27'; c.fillRect(W * .06, H * .1, W * .36, H * .42); c.fillRect(W * .52, H * .22, W * .42, H * .48);
    c.fillStyle = '#212837'; c.fillRect(W * .06, H * .1, W * .36, H * .05); c.fillRect(W * .52, H * .22, W * .42, H * .05);
    c.fillStyle = '#0b0d12'; c.fillRect(0, H - TB, W, TB);
    const A = { x: 0, y: 0, w: W, h: H - TB }, R = H * (mini ? .19 : .13) * (o.size || 1), sp = o.speed || 1;
    const g = geo(o.side, A, R, o.x, o.y), T = (t * sp) % 3.2, ps = H / 360 * (mini ? 1.45 : .8);
    g.swap = Math.floor(t * sp / 3.2) % 2 === 1;   // na prévia, as cores se alternam a cada volta
    let k = T < .45 ? backOut(T / .45) : T < 2.3 ? 1 : T < 2.7 ? 1 - (T - 2.3) / .4 : 0;
    k = Math.min(1.2, Math.max(0, k));
    const n = Math.min(3, Math.floor(Math.max(0, T - .45) / .55) + (T > .45 ? 1 : 0));
    const slot = i => [A.w / 2 + (i - (n - 1) / 2) * 92 * ps, A.h / 2 + 6];
    const ovr = [];
    for (let i = 0; i < n; i++) {
      const q = Math.min(1, (T - .45 - i * .55) / .7), e = easeOut(Math.max(0, q)), d = slot(i);
      const sx = g.x + g.dx * 6, sy = g.y + g.dy * 6, x = sx + (d[0] - sx) * e, y = sy + (d[1] - sy) * e;
      const s = o.style === 'none' ? .72 * ps * e : .72 * ps * Math.min(1, .15 + q * 2.2);
      const fade = T > 2.7 ? Math.max(0, 1 - (T - 2.7) / .3) : 1;
      const item = () => photo(c, x, y, s, i, (o.style === 'none' ? e : 1) * fade);
      if (q < .35) item(); else ovr.push(item);   // saindo do portal: fica por baixo dele; já fora: por cima
    }
    draw(c, o.style, g, k, t);
    if (o.sparks !== false) sparks(c, o.style, g, k, t, mini ? 10 : 18);
    ovr.forEach(f => f());
    return g;
  }

  window.FlyPortais = { STYLES, SIDES, geo, draw, sparks, scene };
})();
