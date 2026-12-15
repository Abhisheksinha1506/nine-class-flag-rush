// Nine Class Flag Rush — canvas renderer.
// A top-down industrial arena: steel deck plating, concrete walls with lit
// edges, wooden supply crates, a flowing water trench, and the blue and red
// bunkers with their flag stands and capture rings. Fighters are top-down
// soldiers in team armour with a class-coloured helmet and a weapon that
// follows their aim; sentries, dispensers, grenades, rockets and effect
// zones are drawn as shaded props with glow. The class menu shows a card
// with a portrait and stat bars for each class. The HUD has the score
// board, clock, flag status, vitals, the current weapon and grenade, and
// messages. Reads the state and draws it; it never changes the rules.
//
// The canvas keeps the size and pixel scale game.js gives it (CSS size times
// device pixel ratio); layout uses the CSS size. The camera
// and the class cards match game.js exactly, so mouse aim and clicks land.
const NCFR_RENDER = (() => {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const D = G.NCFR_DATA;
  const T = D.TILE, MW = D.MAP[0].length * T, MH = D.MAP.length * T;
  const FONT = "'Trebuchet MS','Segoe UI',system-ui,sans-serif";
  const INK = '#090b10';
  const TEAM_COL = { blue: '#3a7bd5', red: '#d53a3a' };
  const TEAM_LIGHT = { blue: '#90c2ff', red: '#ff9a9a' };
  const CLS_COL = {
    scout: '#7ec850', sniper: '#c8c8c8', soldier: '#e8e8e8', bombardier: '#8a6a4a',
    medic: '#f0e050', gunner: '#b03a3a', burner: '#e07020', spy: '#5a8a5a', engineer: '#b08a3a',
  };
  const ZONE_COL = { caltrop: '#b0bec5', concussion: '#88ddff', hallugrenade: '#cc88ff', emp: '#66ffee' };
  const CARD = { cols: 3, w: 220, h: 110, gx: 20, gy: 30, top: 120 };   // same grid as game.js pickClass()
  const calmQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const look = { last: 0, map: null };
  let ctx = null;

  function begin(cv) {
    ctx = cv.getContext('2d');
    const v = FX.view, now = performance.now() / 1000;
    v.dt = Math.min(0.05, look.last ? now - look.last : 0); look.last = now; v.t += v.dt; v.calm = calmQuery.matches;
    const W = cv.clientWidth || cv.width, H = cv.clientHeight || cv.height, ratio = cv.width / W;
    v.k = ratio; v.x = 0; v.y = 0; v.w = W; v.h = H;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.globalAlpha = 1; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    return { W, H, t: v.t };
  }
  const fill = (c, lw) => FX.ink(ctx, c, lw == null ? 2 : lw, INK);
  const pulse = t => FX.view.calm ? 1 : 0.65 + Math.sin(t * 3) * 0.35;
  const tile = (x, y) => (y >= 0 && y < D.MAP.length && x >= 0 && x < D.MAP[0].length) ? D.MAP[y][x] : '#';

  // ---------- arena (cached) ----------
  function arena() {
    if (look.map) return look.map;
    const c = document.createElement('canvas'); c.width = MW; c.height = MH;
    const g = c.getContext('2d'), prev = ctx; ctx = g;
    for (let y = 0; y < D.MAP.length; y++) for (let x = 0; x < D.MAP[0].length; x++) {
      const ch = D.MAP[y][x], px = x * T, py = y * T;
      if (ch === '#') continue;
      const blueSide = x < 8, redSide = x > 23;
      g.fillStyle = (x + y) % 2 ? '#2c313c' : '#30353f'; g.fillRect(px, py, T, T);
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
      g.fillStyle = 'rgba(255,255,255,.05)'; for (const [dx, dy] of [[4, 4], [T - 6, 4], [4, T - 6], [T - 6, T - 6]]) g.fillRect(px + dx, py + dy, 2, 2);
      if (blueSide) { g.fillStyle = 'rgba(58,123,213,.10)'; g.fillRect(px, py, T, T); }
      if (redSide) { g.fillStyle = 'rgba(213,58,58,.10)'; g.fillRect(px, py, T, T); }
      if (ch === 'b' || ch === 'r' || ch === 'c' || ch === 'C') { g.fillStyle = ch === 'b' || (ch === 'c' && x < 16) ? 'rgba(58,123,213,.18)' : 'rgba(213,58,58,.18)'; g.fillRect(px, py, T, T); }
      if (ch === '~') { g.fillStyle = FX.fade(g, px, py, px + T, py + T, ['#123a58', '#1e5a86']); g.fillRect(px, py, T, T); }
    }
    // hazard stripes on the bunker mouths
    for (const x0 of [5, 25]) { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#111' : '#f4c20d'; g.fillRect(x0 * T + i * 16, 24 * T - 6, 16, 6); } }
    // walls
    for (let y = 0; y < D.MAP.length; y++) for (let x = 0; x < D.MAP[0].length; x++) {
      if (D.MAP[y][x] !== '#') continue;
      const px = x * T, py = y * T;
      g.fillStyle = y < 12 ? '#454c5c' : '#3a404e'; g.fillRect(px, py, T, T);
      g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(px + 2, py + 2, T - 4, T - 4);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(px, py + T / 2, T, 1);
      if (tile(x, y + 1) !== '#') { g.fillStyle = '#1d2029'; g.fillRect(px, py + T - 6, T, 6); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(px, py + T, T, 6); }
      if (tile(x, y - 1) !== '#') { g.fillStyle = 'rgba(160,190,230,.25)'; g.fillRect(px, py, T, 2); }
      if (tile(x - 1, y) !== '#') { g.fillStyle = 'rgba(160,190,230,.15)'; g.fillRect(px, py, 2, T); }
    }
    // crates
    for (let y = 0; y < D.MAP.length; y++) for (let x = 0; x < D.MAP[0].length; x++) {
      if (D.MAP[y][x] !== 'o') continue;
      const px = x * T, py = y * T;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(px + 4, py + 6, T - 2, T - 2);
      FX.box(g, px + 2, py + 2, T - 4, T - 4, 3); FX.ink(g, FX.fade(g, px, py, px + T, py + T, ['#a07a46', '#7a5a32']), 2, INK);
      g.strokeStyle = 'rgba(40,25,10,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(px + 5, py + 5); g.lineTo(px + T - 5, py + T - 5); g.moveTo(px + T - 5, py + 5); g.lineTo(px + 5, py + T - 5); g.stroke();
    }
    // centre emblem and team letters
    g.globalAlpha = 0.18; g.strokeStyle = '#cfd8dc'; g.lineWidth = 4; g.beginPath(); g.arc(MW / 2, 14 * T, 70, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
    g.font = `900 40px ${FONT}`; g.textAlign = 'center'; g.fillStyle = 'rgba(58,123,213,.25)'; g.fillText('BLUE', 4 * T, 8 * T); g.fillStyle = 'rgba(213,58,58,.25)'; g.fillText('RED', 28 * T, 8 * T);
    ctx = prev;
    return (look.map = c);
  }

  // ---------- fighters ----------
  function fighter(e, t) {
    const isP = e.isPlayer;
    let team = e.team, cls = e.cls;
    if (e.disguise && !e.revealed) { team = e.disguise.team === 'both' ? e.team : e.disguise.team; cls = e.disguise.cls; }
    const r = D.PLAYER.r;
    FX.disc(ctx, e.x + 2, e.y + 3, r + 2); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
    if (isP) { ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.lineDashOffset = FX.view.calm ? 0 : -t * 20; FX.disc(ctx, e.x, e.y, r + 7); ctx.stroke(); ctx.setLineDash([]); }
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.dir);
    const big = cls === 'gunner' ? 22 : cls === 'sniper' ? 24 : 16;
    FX.box(ctx, 2, -3, big, 6, 2); fill('#30343c', 1.5);                                      // weapon
    if (cls === 'burner') { FX.disc(ctx, big + 2, 0, 3); ctx.fillStyle = '#ff7043'; ctx.fill(); }
    if (cls === 'medic') { FX.box(ctx, 6, -5, 10, 10, 2); fill('#fafafa', 1.2); ctx.fillStyle = '#e53935'; ctx.fillRect(9.5, -3, 3, 6); ctx.fillRect(8, -1.5, 6, 3); }
    for (const s of [-1, 1]) { FX.disc(ctx, 4, s * 9, 3.4); fill(TEAM_COL[team], 1.2); }     // hands/shoulders
    FX.disc(ctx, 0, 0, r, r - 1); fill(FX.fade(ctx, -r, 0, r, 0, [TEAM_COL[team], TEAM_LIGHT[team], TEAM_COL[team]]), 2);
    FX.disc(ctx, -1, 0, r * 0.55); fill(CLS_COL[cls], 1.5);                                   // helmet
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(1, -3, 3, 6);                                 // visor
    ctx.restore();
    if (e.carrying) {
      const fc = TEAM_COL[e.carrying];
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x - 6, e.y); ctx.lineTo(e.x - 6, e.y - 26); ctx.stroke();
      FX.poly(ctx, [e.x - 6, e.y - 26, e.x + 10, e.y - 21 + (FX.view.calm ? 0 : Math.sin(t * 8) * 2), e.x - 6, e.y - 16]); fill(fc, 1.5);
      FX.glow(ctx, e.x, e.y, 26, fc, 0.35);
    }
    let ix = e.x - 12;
    const icon = (txt, col) => { FX.text(ctx, txt, ix, e.y - r - 10, { size: 10, weight: 900, font: FONT, color: col, line: INK, width: 2 }); ix += 9; };
    if (e.burnT > 0) icon('▲', '#ff7043');
    if (e.infectT > 0) icon('+', '#69f0ae');
    if (e.slowT > 0) icon('*', '#88ddff');
    if (e.blindT > 0) icon('?', '#bb88ff');
    if (e.burnT > 0 && !FX.view.calm) FX.glow(ctx, e.x, e.y, 18, '#ff7043', 0.4);
    if (e.disguise && !e.revealed && (isP || e.team === 'blue')) FX.text(ctx, 'DISGUISED', e.x, e.y + r + 22, { size: 8, weight: 800, font: FONT, color: '#ffe082', line: INK, width: 2 });
    if (isP || e.hp < e.hpMax || e.armor < e.armorMax) {
      FX.box(ctx, e.x - 14, e.y + r + 4, 28, 4, 2); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fill();
      FX.box(ctx, e.x - 14, e.y + r + 4, 28 * Math.max(0, e.hp / e.hpMax), 4, 2); ctx.fillStyle = e.hp / e.hpMax > 0.35 ? '#69f0ae' : '#ff5252'; ctx.fill();
      if (e.armorMax) { FX.box(ctx, e.x - 14, e.y + r + 9, 28 * Math.max(0, e.armor / e.armorMax), 2, 1); ctx.fillStyle = '#64b5f6'; ctx.fill(); }
    }
    if (!isP && e.name) FX.text(ctx, e.name.split('-').pop(), e.x, e.y - r - (e.carrying ? 30 : 20), { size: 9, weight: 700, font: FONT, color: TEAM_LIGHT[e.team], line: INK, width: 2 });
  }
  function flagStand(team, f, t) {
    const home = D.FLAGS[team], col = TEAM_COL[team];
    FX.disc(ctx, home.x, home.y + 8, 16, 7); fill('#4a505c', 1.5);
    if (f.state === 'carried') return;
    const x = f.x, y = f.y, wave = FX.view.calm ? 0 : Math.sin(t * 6) * 3;
    FX.glow(ctx, x, y - 8, 30, col, 0.45);
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(x - 6, y + 8); ctx.lineTo(x - 6, y - 26); ctx.stroke();
    ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 6, y - 26); ctx.quadraticCurveTo(x + 6, y - 30 + wave, x + 16, y - 20 + wave); ctx.quadraticCurveTo(x + 6, y - 14 - wave, x - 6, y - 12); ctx.closePath(); fill(col, 1.8);
    if (f.state === 'dropped') FX.text(ctx, `DROPPED ${Math.ceil(f.dropT)}s`, x, y + 24, { size: 10, weight: 900, font: FONT, color: '#ffd54f', line: INK, width: 3 });
  }
  function capRing(team, t) {
    const c = D.CAPS[team], col = TEAM_COL[team];
    FX.disc(ctx, c.x, c.y, 30); ctx.fillStyle = col + '2a'; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.lineDashOffset = FX.view.calm ? 0 : -t * 12; ctx.stroke(); ctx.setLineDash([]);
    FX.text(ctx, `${team.toUpperCase()} CAP`, c.x, c.y - 38, { size: 11, weight: 900, font: FONT, color: TEAM_LIGHT[team], line: INK, width: 3 });
  }

  // ---------- world ----------
  function world(s, W, H, t) {
    const p = s.player;
    let camX = 0, camY = 0;                                   // same camera as game.js toWorld()
    if (p && p.alive) { camX = Math.max(0, Math.min(MW - W, p.x - W / 2)); camY = Math.max(0, Math.min(MH - H, p.y - H / 2)); }
    ctx.fillStyle = '#14161c'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(-camX, -camY);
    ctx.drawImage(arena(), 0, 0);
    if (!FX.view.calm) { ctx.strokeStyle = 'rgba(160,210,255,.25)'; ctx.lineWidth = 1.5; for (let i = 0; i < 8; i++) { const y = 19 * T + ((t * 30 + i * 16) % (4 * T)); ctx.beginPath(); ctx.moveTo(14 * T + 4, y); ctx.quadraticCurveTo(15 * T, y - 4, 16 * T - 4, y); ctx.stroke(); } }
    for (const tm of ['blue', 'red']) capRing(tm, t);
    for (const tm of ['blue', 'red']) flagStand(tm, s.flags[tm], t);
    for (const z of s.zones) {
      const col = z.fire ? '#ff6622' : ZONE_COL[z.gtype] || '#ff8844';
      const g = ctx.createRadialGradient(z.x, z.y, 0, z.x, z.y, z.r); g.addColorStop(0, col + '66'); g.addColorStop(1, col + '11');
      ctx.fillStyle = g; FX.disc(ctx, z.x, z.y, z.r); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
      if (z.fire && !FX.view.calm) for (let i = 0; i < 6; i++) { const a = i + t * 2; FX.poly(ctx, [z.x + Math.cos(a) * z.r * 0.5 - 4, z.y + Math.sin(a) * z.r * 0.5, z.x + Math.cos(a) * z.r * 0.5, z.y + Math.sin(a) * z.r * 0.5 - 12 - Math.sin(t * 9 + i) * 4, z.x + Math.cos(a) * z.r * 0.5 + 4, z.y + Math.sin(a) * z.r * 0.5]); ctx.fillStyle = '#ffab40'; ctx.fill(); }
    }
    for (const dp of s.dispensers) {
      FX.box(ctx, dp.x - 11, dp.y - 11, 22, 22, 4); fill('#3a3f4a', 2);
      ctx.strokeStyle = TEAM_COL[dp.team]; ctx.lineWidth = 2; FX.box(ctx, dp.x - 8, dp.y - 8, 16, 16, 3); ctx.stroke();
      FX.glow(ctx, dp.x, dp.y, 14, TEAM_COL[dp.team], 0.5 + (FX.view.calm ? 0 : Math.sin(t * 4) * 0.2)); FX.disc(ctx, dp.x, dp.y, 4); ctx.fillStyle = TEAM_LIGHT[dp.team]; ctx.fill();
    }
    for (const st of s.sentries) {
      FX.disc(ctx, st.x + 2, st.y + 3, 14); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
      for (let i = 0; i < 3; i++) { const a = i * 2.1; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(st.x, st.y); ctx.lineTo(st.x + Math.cos(a) * 14, st.y + Math.sin(a) * 14); ctx.stroke(); }
      FX.disc(ctx, st.x, st.y, 10); fill(st.team === 'blue' ? '#607d8b' : '#8d5a5a', 2);
      ctx.save(); ctx.translate(st.x, st.y); ctx.rotate(st.dir); FX.box(ctx, 2, -3, 18, 6, 2); fill('#263238', 1.5); if (st.level > 1) { FX.box(ctx, 2, 3, 14, 4, 2); fill('#263238', 1.2); } ctx.restore();
      FX.disc(ctx, st.x, st.y, 4); ctx.fillStyle = TEAM_LIGHT[st.team]; ctx.fill();
      FX.bar(ctx, st.x - 14, st.y - 22, 28, 4, st.hp / st.hpMax, ['#b9f6ca', '#00c853']);
      FX.text(ctx, `L${st.level}`, st.x + 18, st.y - 16, { size: 9, weight: 900, font: FONT, color: '#ffd76a', line: INK, width: 2 });
    }
    for (const pr of s.projs) {
      const col = pr.kind === 'nade' ? '#ffcc44' : pr.kind === 'rocket' ? '#ff6622' : pr.team === 'blue' ? '#77bbff' : '#ff7777';
      FX.glow(ctx, pr.x, pr.y, (pr.r || 4) * 3, col, 0.6);
      FX.disc(ctx, pr.x, pr.y, pr.r || 4); fill(col, 1.2);
    }
    for (const e of s.ents) if (!e.alive) { ctx.strokeStyle = 'rgba(200,200,200,.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x - 6, e.y - 6); ctx.lineTo(e.x + 6, e.y + 6); ctx.moveTo(e.x + 6, e.y - 6); ctx.lineTo(e.x - 6, e.y + 6); ctx.stroke(); }
    for (const e of s.ents) if (e.alive && !e.isPlayer) fighter(e, t);
    if (p && p.alive) fighter(p, t);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const pt of s.parts) { ctx.globalAlpha = Math.min(1, pt.life * 2); FX.disc(ctx, pt.x, pt.y, 2.5); ctx.fillStyle = pt.color; ctx.fill(); }
    ctx.restore(); ctx.globalAlpha = 1;
    ctx.restore();
    if (p && p.alive && p.aimX != null) {
      const ax = p.aimX - camX, ay = p.aimY - camY;
      ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.setLineDash([3, 6]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x - camX, p.y - camY); ctx.lineTo(ax, ay); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; FX.disc(ctx, ax, ay, 8); ctx.stroke();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.beginPath(); ctx.moveTo(ax + dx * 5, ay + dy * 5); ctx.lineTo(ax + dx * 12, ay + dy * 12); ctx.stroke(); }
    }
    FX.vignette(ctx, 0.35);
    hud(s, W, H, t);
  }

  // ---------- HUD ----------
  function hud(s, W, H, t) {
    const p = s.player;
    const sw = 260, sx = W / 2 - sw / 2;
    FX.box(ctx, sx, 8, sw, 40, 10); fill('rgba(9,11,16,.85)', 2);
    FX.box(ctx, sx + 4, 12, 70, 32, 7); fill(TEAM_COL.blue, 1.5);
    FX.box(ctx, sx + sw - 74, 12, 70, 32, 7); fill(TEAM_COL.red, 1.5);
    FX.text(ctx, String(s.score.blue), sx + 39, 37, { size: 22, weight: 900, font: FONT, color: '#fff' });
    FX.text(ctx, String(s.score.red), sx + sw - 39, 37, { size: 22, weight: 900, font: FONT, color: '#fff' });
    const left = Math.max(0, s.timeLimit - s.time);
    FX.text(ctx, `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, W / 2, 31, { size: 17, weight: 800, font: "'Courier New',monospace", color: left < 30 ? '#ff8a65' : '#e3e8ef' });
    FX.text(ctx, `First to ${s.capsToWin}`, W / 2, 44, { size: 9, weight: 700, font: FONT, color: '#90a4ae' });
    ['blue', 'red'].forEach((tm, i) => {
      const f = s.flags[tm], x = i ? sx + sw + 16 : sx - 16, st = f.state === 'home' ? 'HOME' : f.state === 'carried' ? 'TAKEN' : 'DROPPED';
      FX.text(ctx, `⚑ ${st}`, x, 33, { size: 11, weight: 900, font: FONT, color: f.state === 'home' ? TEAM_LIGHT[tm] : '#ffd54f', align: i ? 'left' : 'right', line: INK, width: 3 });
    });
    if (p) {
      const cls = D.CLASSES[p.cls], wkey = cls.weapons[p.weaponIdx % cls.weapons.length], w = D.WEAPONS[wkey];
      const bx = 10, by = H - 92;
      FX.box(ctx, bx, by, 270, 82, 10); fill('rgba(9,11,16,.85)', 2);
      FX.disc(ctx, bx + 26, by + 26, 16); fill(CLS_COL[p.cls], 2);
      FX.text(ctx, cls.name[0], bx + 26, by + 31, { size: 14, weight: 900, font: FONT, color: INK });
      FX.text(ctx, cls.name + (p.disguise ? ' (disguised)' : ''), bx + 50, by + 22, { size: 13, weight: 800, font: FONT, color: '#fff', align: 'left' });
      FX.bar(ctx, bx + 50, by + 30, 160, 10, Math.max(0, p.hp / p.hpMax), p.hp / p.hpMax > 0.35 ? ['#b9f6ca', '#00c853'] : ['#ff8a80', '#d50000']);
      FX.text(ctx, String(Math.max(0, Math.ceil(p.hp))), bx + 220, by + 39, { size: 11, weight: 800, font: FONT, color: '#e3e8ef', align: 'left' });
      FX.bar(ctx, bx + 50, by + 44, 160, 6, p.armorMax ? p.armor / p.armorMax : 0, ['#90caf9', '#1e88e5']);
      const ammo = w.ammo === Infinity ? '∞' : (p.ammo[wkey] !== undefined ? p.ammo[wkey] : w.ammo);
      const gk = cls.grenades[(p.gIdx || 0) % cls.grenades.length];
      FX.text(ctx, `[${p.weaponIdx % cls.weapons.length + 1}] ${w.name}  ·  ${ammo}`, bx + 12, by + 66, { size: 12, weight: 700, font: FONT, color: '#cfe3ff', align: 'left', fit: 250 });
      FX.text(ctx, `[G] ${D.GRENADES[gk].name}`, bx + 12, by + 78, { size: 10, weight: 400, font: FONT, color: '#90a4ae', align: 'left' });
      if (p.charging) FX.bar(ctx, bx + 150, by + 72, 110, 6, Math.min(1, p.chargeT / 2.5), ['#ffe082', '#ff8f00']);
      if (p.cls === 'engineer') FX.text(ctx, `metal ${p.metal}`, bx + 210, by + 22, { size: 11, weight: 800, font: FONT, color: '#ffcc80', align: 'left' });
      if (p.cls === 'bombardier') FX.text(ctx, 'RMB detonate', bx + 196, by + 78, { size: 10, weight: 700, font: FONT, color: '#ffcc80', align: 'left' });
      if (!p.alive) FX.text(ctx, 'RESPAWNING…', W / 2, H / 2, { size: 26, weight: 900, font: FONT, color: '#ff8a80', line: INK, width: 5 });
      FX.text(ctx, cls.skill, W - 12, H - 28, { size: 11, weight: 700, font: FONT, color: '#b0bec5', align: 'right' });
    }
    if (s.msg && s.msgT > 0) {
      ctx.globalAlpha = Math.min(1, s.msgT * 2);
      const mw = Math.min(W - 20, 480);
      FX.box(ctx, W / 2 - mw / 2, 56, mw, 30, 15); fill('rgba(9,11,16,.88)', 2); ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 1.5; ctx.stroke();
      FX.text(ctx, s.msg, W / 2, 76, { size: 13, weight: 700, font: FONT, color: '#ffe9a8', fit: mw - 20 });
      ctx.globalAlpha = 1;
    }
    FX.text(ctx, 'WASD move · mouse aim · LMB fire · RMB special · 1-4 weapons · G grenade · X disguise', W - 12, H - 10, { size: 10, weight: 400, font: FONT, color: '#6b7a90', align: 'right', fit: W - 300 });
  }

  // ---------- menus ----------
  function select(s, W, H, mouse, t) {
    ctx.fillStyle = FX.fade(ctx, 0, 0, 0, H, ['#0c1220', '#151b2a', '#0c1018']); ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.25; ctx.drawImage(arena(), (W - MW) / 2, (H - MH) / 2 + 80); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(12,16,26,.65)'; ctx.fillRect(0, 0, W, H);
    FX.text(ctx, 'NINE CLASS FLAG RUSH', W / 2, 62, { size: Math.min(38, W / 18), weight: 900, font: FONT, color: '#ffd76a', line: INK, width: 6 });
    FX.text(ctx, 'Choose your class — two-base Capture the Flag vs bots', W / 2, 92, { size: 14, weight: 700, font: FONT, color: '#9fb4cf' });
    const { cols, w: cw, h: ch, gx, gy, top } = CARD, startX = (W - (cols * cw + (cols - 1) * gx)) / 2;
    const maxSpd = Math.max(...D.CLASS_ORDER.map(c => D.CLASSES[c].speed)), maxArm = Math.max(...D.CLASS_ORDER.map(c => D.CLASSES[c].armorMax));
    D.CLASS_ORDER.forEach((c, i) => {
      const x = startX + (i % cols) * (cw + gx), y = top + Math.floor(i / cols) * (ch + gy), cd = D.CLASSES[c];
      const hov = mouse && mouse.x >= x && mouse.x <= x + cw && mouse.y >= y && mouse.y <= y + ch;
      if (hov) FX.glow(ctx, x + cw / 2, y + ch / 2, cw * 0.6, '#ffd76a', 0.2);
      FX.box(ctx, x, y, cw, ch, 10); fill(hov ? 'rgba(42,52,80,.95)' : 'rgba(22,28,44,.95)', hov ? 2.5 : 1.5);
      if (hov) { ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.save(); ctx.translate(x + 30, y + 34); ctx.scale(1.5, 1.5);
      fighter({ x: 0, y: 0, dir: hov && !FX.view.calm ? Math.sin(t * 2) * 0.6 : -0.4, team: 'blue', cls: c, alive: true, hp: 1, hpMax: 1, armor: 1, armorMax: 1 }, t);
      ctx.restore();
      FX.text(ctx, cd.name, x + 62, y + 24, { size: 15, weight: 900, font: FONT, color: '#fff', align: 'left' });
      FX.text(ctx, `[${i + 1}]`, x + cw - 12, y + 22, { size: 11, weight: 700, font: FONT, color: '#7f8ba0', align: 'right' });
      ctx.font = `11px ${FONT}`; ctx.fillStyle = '#b0bec5'; ctx.textAlign = 'left';
      const words = cd.desc.split(' '); let line = '', ly = y + 42;
      for (const wd of words) { const tt = line ? line + ' ' + wd : wd; if (ctx.measureText(tt).width > cw - 76 && line) { ctx.fillText(line, x + 62, ly); line = wd; ly += 13; } else line = tt; }
      ctx.fillText(line, x + 62, ly);
      FX.text(ctx, 'SPD', x + 12, y + ch - 24, { size: 9, weight: 800, font: FONT, color: '#7f8ba0', align: 'left' });
      FX.bar(ctx, x + 36, y + ch - 31, 70, 6, cd.speed / maxSpd, ['#b9f6ca', '#00c853']);
      FX.text(ctx, 'ARM', x + 114, y + ch - 24, { size: 9, weight: 800, font: FONT, color: '#7f8ba0', align: 'left' });
      FX.bar(ctx, x + 138, y + ch - 31, 70, 6, cd.armorMax / maxArm, ['#90caf9', '#1e88e5']);
      FX.text(ctx, cd.skill, x + 12, y + ch - 9, { size: 10, weight: 700, font: FONT, color: '#ffcc80', align: 'left', fit: cw - 24 });
    });
    ctx.globalAlpha = pulse(t); FX.text(ctx, 'Click a class or press 1-9', W / 2, H - 26, { size: 14, weight: 800, font: FONT, color: '#e3e8ef' }); ctx.globalAlpha = 1;
  }
  function banner(W, H, title, color, sub, t) {
    const w = Math.min(520, W - 24), x = W / 2 - w / 2, y = H / 2 - 80;
    FX.box(ctx, x, y, w, 160, 16); fill('rgba(9,11,16,.94)', 3);
    FX.text(ctx, title, W / 2, y + 66, { size: Math.min(42, w / 10), weight: 900, font: FONT, color, line: INK, width: 6 });
    ctx.globalAlpha = pulse(t); FX.text(ctx, sub, W / 2, y + 118, { size: 15, weight: 700, font: FONT, color: '#e3e8ef', fit: w - 30 }); ctx.globalAlpha = 1;
  }

  function draw(s, cv, mouse) {
    const { W, H, t } = begin(cv);
    if (s.scene === 'classselect') { select(s, W, H, mouse, t); return; }
    world(s, W, H, t);
    if (s.scene === 'over') {
      const win = s.winner;
      banner(W, H, win === 'blue' ? 'BLUE VICTORY' : win === 'red' ? 'RED VICTORY' : 'DRAW', win === 'blue' ? '#6aa8ff' : win === 'red' ? '#ff6a6a' : '#e3e8ef', `Blue ${s.score.blue} — ${s.score.red} Red · ENTER to choose a class`, t);
    }
  }

  return { draw };
})();
if (typeof window !== 'undefined') window.NCFR_RENDER = NCFR_RENDER;
if (typeof module !== 'undefined') module.exports = NCFR_RENDER;
