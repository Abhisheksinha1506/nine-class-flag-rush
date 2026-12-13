// Nine Class Flag Rush — canvas renderer. Arena CTF: textured floor
// zones, animated water trench, raised capture pads, waving flags on
// poles, class-colored soldier sprites, turret sentries, grenades,
// particles and a styled class-select screen.
const NCFR_RENDER = (() => {
  const D = (typeof window !== 'undefined' ? window : globalThis).NCFR_DATA;
  const T = D.TILE;
  let TT = 0;

  const TEAM_COL = { blue: '#3a7bd5', red: '#d53a3a' };
  const CLS_COL = {
    scout: '#7ec850', sniper: '#c8c8c8', soldier: '#e8e8e8', bombardier: '#8a6a4a',
    medic: '#f0e050', gunner: '#b03a3a', burner: '#e07020', spy: '#5a8a5a', engineer: '#b08a3a',
  };

  function hash2(x, y, seed) {
    let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    h = (h ^ (h >> 13)) * 1274126177;
    return ((h ^ (h >> 16)) >>> 0) / 4294967296;
  }

  function draw(s, cv, mouse) {
    TT += 1 / 60;
    const ctx = cv.getContext('2d');
    const W = cv.clientWidth || cv.width, H = cv.clientHeight || cv.height;
    if (s.scene === 'classselect') { drawSelect(s, ctx, W, H, mouse); return; }
    if (s.scene === 'over') { drawWorld(s, ctx, W, H); drawBanner(ctx, W, H, s.winner === 'blue' ? 'BLUE VICTORY' : s.winner === 'red' ? 'RED VICTORY' : 'DRAW', s.winner === 'blue' ? '#6aa8ff' : '#ff6a6a', 'ENTER for class select'); return; }
    drawWorld(s, ctx, W, H);
  }

  // ---------- world ----------
  function drawWorld(s, ctx, W, H) {
    const p = s.player;
    const MW = D.MAP[0].length * T, MH = D.MAP.length * T;
    let camX = 0, camY = 0;
    if (p && p.alive) { camX = Math.max(0, Math.min(MW - W, p.x - W / 2)); camY = Math.max(0, Math.min(MH - H, p.y - H / 2)); }

    ctx.fillStyle = '#0e1118'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(-camX, -camY);

    const tx0 = Math.max(0, Math.floor(camX / T) - 1), tx1 = Math.min(D.MAP[0].length - 1, Math.ceil((camX + W) / T) + 1);
    const ty0 = Math.max(0, Math.floor(camY / T) - 1), ty1 = Math.min(D.MAP.length - 1, Math.ceil((camY + H) / T) + 1);

    // tiles
    for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
      const ch = D.MAP[y][x];
      const px = x * T, py = y * T;
      const h = hash2(x, y, 5);
      let c;
      if (ch === '#') c = h < 0.5 ? '#3d4454' : '#454c5e';
      else if (ch === 'o') c = '#6a5a3a';
      else if (ch === '~') c = '#1e4a6a';
      else if (ch === 'B' || ch === 'b' || ch === 'c') c = h < 0.5 ? '#2c3650' : '#313b58';
      else if (ch === 'R' || ch === 'r' || ch === 'C') c = h < 0.5 ? '#4a2c38' : '#54303e';
      else c = h < 0.5 ? '#262b36' : '#2b303d';
      ctx.fillStyle = c; ctx.fillRect(px, py, T, T);
      // tile texture
      if (ch === '.') {
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        if (h < 0.3) ctx.fillRect(px + 4 + h * 20, py + 6, 3, 2);
        else if (h < 0.5) ctx.fillRect(px + 8, py + 14 + h * 10, 4, 1);
      } else if (ch === 'B' || ch === 'b' || ch === 'c') {
        // blue base floor — team tint + border
        ctx.fillStyle = 'rgba(58,123,213,0.16)'; ctx.fillRect(px, py, T, T);
        ctx.strokeStyle = 'rgba(58,123,213,0.18)'; ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
      } else if (ch === 'R' || ch === 'r' || ch === 'C') {
        ctx.fillStyle = 'rgba(213,58,58,0.16)'; ctx.fillRect(px, py, T, T);
        ctx.strokeStyle = 'rgba(213,58,58,0.18)';
        ctx.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
      }
      if (ch === '#') {
        // wall — top bevel + brick seams
        ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(px, py, T, 4);
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(px, py + T - 4, T, 4);
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(px + T / 2, py); ctx.lineTo(px + T / 2, py + T / 2);
        ctx.moveTo(px, py + T / 2); ctx.lineTo(px + T / 2, py + T / 2); ctx.stroke();
      }
      if (ch === '~') {
        // animated water
        const wob = Math.sin(TT * 2.4 + x * 0.9 + y * 0.4) * 2;
        ctx.fillStyle = '#1e4a6a'; ctx.fillRect(px, py, T, T);
        ctx.fillStyle = 'rgba(80,160,220,0.5)';
        ctx.beginPath(); ctx.moveTo(px + 5, py + 10 + wob); ctx.quadraticCurveTo(px + 16, py + 7 + wob, px + 27, py + 10 + wob); ctx.stroke();
        ctx.strokeStyle = 'rgba(120,200,255,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
        if (h < 0.25) { // sparkle
          ctx.fillStyle = `rgba(200,235,255,${0.3 + 0.3 * Math.sin(TT * 3 + h * 20)})`;
          ctx.fillRect(px + 8 + h * 12, py + 18, 3, 1.5);
        }
      }
      if (ch === 'o') {
        // cover crate — wood box with frame
        ctx.fillStyle = '#6a5a3a'; ctx.fillRect(px, py, T, T);
        ctx.fillStyle = '#7a6a48'; ctx.fillRect(px + 3, py + 3, T - 6, T - 6);
        ctx.strokeStyle = '#4a3f28'; ctx.lineWidth = 2;
        ctx.strokeRect(px + 4, py + 4, T - 8, T - 8);
        ctx.beginPath(); ctx.moveTo(px + 5, py + 5); ctx.lineTo(px + T - 5, py + T - 5);
        ctx.moveTo(px + T - 5, py + 5); ctx.lineTo(px + 5, py + T - 5); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(px + 3, py + 3, T - 6, 3);
      }
    }

    // base zone tints (wide bands)
    ctx.fillStyle = 'rgba(58,123,213,0.07)'; ctx.fillRect(0, 0, 8 * T, MH);
    ctx.fillStyle = 'rgba(213,58,58,0.07)'; ctx.fillRect(24 * T, 0, 8 * T, MH);

    // capture pads — raised dais with rotating ring
    for (const t of ['blue', 'red']) {
      const c = D.CAPS[t];
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.ellipse(c.x, c.y + 26, 34, 10, 0, 0, 7); ctx.fill();
      const pg = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, 36);
      pg.addColorStop(0, TEAM_COL[t] + '33'); pg.addColorStop(1, TEAM_COL[t] + '08');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(c.x, c.y, 36, 0, 7); ctx.fill();
      ctx.strokeStyle = TEAM_COL[t]; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(c.x, c.y, 30, 0, 7); ctx.stroke();
      // rotating dashes
      ctx.strokeStyle = TEAM_COL[t] + 'aa'; ctx.lineWidth = 2; ctx.setLineDash([8, 10]);
      ctx.lineDashOffset = -TT * 30;
      ctx.beginPath(); ctx.arc(c.x, c.y, 24, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      // letter
      ctx.fillStyle = TEAM_COL[t]; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
      ctx.fillText(t[0].toUpperCase(), c.x, c.y + 4);
      ctx.fillStyle = TEAM_COL[t] + 'cc'; ctx.font = 'bold 10px monospace';
      ctx.fillText(t.toUpperCase() + ' CAP', c.x, c.y - 40);
    }

    // flags on poles — waving cloth
    for (const t of ['blue', 'red']) {
      const f = s.flags[t];
      const fx = f.state === 'carried' && f.carrier ? f.carrier.x : f.x;
      const fy = f.state === 'carried' && f.carrier ? f.carrier.y - 22 : f.y;
      const dropped = f.state === 'dropped';
      // pole
      ctx.strokeStyle = '#888'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(fx, fy + 8); ctx.lineTo(fx, fy - 22); ctx.stroke();
      ctx.fillStyle = '#666'; ctx.beginPath(); ctx.arc(fx, fy - 24, 3, 0, 7); ctx.fill();
      // waving flag
      const wave = Math.sin(TT * 6 + fx * 0.05) * 3;
      const fw = 26, fh = 16;
      const fg = ctx.createLinearGradient(fx, fy - 22, fx + fw, fy - 22 + fh);
      fg.addColorStop(0, TEAM_COL[t]); fg.addColorStop(1, shade(TEAM_COL[t], -50));
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(fx, fy - 22);
      ctx.quadraticCurveTo(fx + fw * 0.5, fy - 24 + wave, fx + fw, fy - 18 + wave);
      ctx.lineTo(fx + fw - 4, fy - 8 + wave);
      ctx.quadraticCurveTo(fx + fw * 0.5, fy - 12 + wave, fx, fy - 6);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1; ctx.stroke();
      // team letter
      ctx.fillStyle = '#fff'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
      ctx.fillText(t[0].toUpperCase(), fx + fw * 0.45, fy - 12 + wave * 0.5);
      if (dropped) {
        const pulse = 0.6 + Math.sin(TT * 8) * 0.4;
        ctx.fillStyle = `rgba(255,204,68,${pulse})`; ctx.font = 'bold 10px monospace';
        ctx.fillText('DROP ' + Math.ceil(f.dropT) + 's', fx, fy + 24);
      }
      if (f.state === 'carried' && f.carrier) {
        ctx.fillStyle = TEAM_COL[t]; ctx.font = 'bold 13px monospace';
        ctx.fillText('⚑', fx, fy - 30 + wave);
      }
    }

    // zones — animated effect circles
    for (const z of s.zones) {
      const col = z.fire ? '#ff6622' : z.gtype === 'caltrop' ? '#aaaaaa' : z.gtype === 'concussion' ? '#88ddff' : z.gtype === 'hallugrenade' ? '#cc88ff' : z.gtype === 'emp' ? '#66ffee' : '#ff8844';
      const pulse = 0.7 + Math.sin(TT * 5 + z.x) * 0.3;
      ctx.fillStyle = col + Math.round(0x30 * pulse).toString(16).padStart(2, '0');
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 7); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -TT * 25;
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      if (z.fire) { // flames
        ctx.fillStyle = 'rgba(255,160,40,0.7)';
        for (let i = 0; i < 5; i++) {
          const a = i * 1.26 + TT * 3, rr = z.r * (0.4 + 0.4 * Math.abs(Math.sin(TT * 6 + i)));
          ctx.beginPath(); ctx.arc(z.x + Math.cos(a) * rr, z.y + Math.sin(a) * rr * 0.7, 4 + Math.sin(TT * 8 + i) * 2, 0, 7); ctx.fill();
        }
      }
    }

    // sentries — tripod turrets
    for (const st of s.sentries) {
      ctx.save(); ctx.translate(st.x, st.y);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, 8, 14, 5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#3a3f4a';
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.fill();
      ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.stroke();
      ctx.rotate(st.dir);
      ctx.fillStyle = st.team === 'blue' ? '#5a8ac8' : '#c85a5a';
      ctx.fillRect(4, -3, 20, 6);
      ctx.fillStyle = '#222'; ctx.fillRect(20, -2, 5, 4);
      ctx.restore();
      // hp bar
      ctx.fillStyle = '#1a1a1a'; ctx.fillRect(st.x - 15, st.y - 24, 30, 4);
      ctx.fillStyle = '#6f6'; ctx.fillRect(st.x - 15, st.y - 24, 30 * (st.hp / st.hpMax), 4);
      ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
      ctx.fillText('S' + st.level, st.x, st.y + 16);
    }

    // dispensers — supply crates
    for (const dp of s.dispensers) {
      ctx.fillStyle = '#3a3a3a'; ctx.fillRect(dp.x - 11, dp.y - 11, 22, 22);
      ctx.fillStyle = '#4a4a4a'; ctx.fillRect(dp.x - 9, dp.y - 9, 18, 18);
      ctx.strokeStyle = TEAM_COL[dp.team]; ctx.lineWidth = 2; ctx.strokeRect(dp.x - 11, dp.y - 11, 22, 22);
      ctx.fillStyle = TEAM_COL[dp.team];
      ctx.beginPath(); ctx.arc(dp.x, dp.y, 5, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
      ctx.fillText('+', dp.x, dp.y + 3);
    }

    // projectiles — tracers
    for (const pr of s.projs) {
      const col = pr.team === 'blue' ? '#77bbff' : '#ff7777';
      if (pr.kind === 'nade' || pr.kind === 'rocket') {
        ctx.fillStyle = pr.kind === 'nade' ? '#ffcc44' : '#ff6622';
        ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r || 5, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1; ctx.stroke();
      } else {
        // bullet tracer
        ctx.strokeStyle = col; ctx.lineWidth = pr.r > 5 ? 3 : 2;
        ctx.beginPath(); ctx.moveTo(pr.x - Math.cos(pr.dir || 0) * 10, pr.y - Math.sin(pr.dir || 0) * 10); ctx.lineTo(pr.x, pr.y); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(pr.x, pr.y, 1.8, 0, 7); ctx.fill();
      }
    }

    // entities — soldiers
    for (const e of s.ents) {
      if (!e.alive) { ctx.fillStyle = '#555'; ctx.font = '10px monospace'; ctx.textAlign = 'center'; ctx.fillText('✕', e.x, e.y); continue; }
      const isP = e.isPlayer;
      let teamCol = TEAM_COL[e.team];
      let clsKey = e.cls;
      if (e.disguise && !e.revealed) {
        const dt = e.disguise.team === 'both' ? e.team : e.disguise.team;
        teamCol = TEAM_COL[dt]; clsKey = e.disguise.cls;
      }
      const r = D.PLAYER.r;
      // shadow
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath(); ctx.ellipse(e.x, e.y + r * 0.75, r * 1.05, r * 0.45, 0, 0, 7); ctx.fill();
      // body — class-colored torso
      ctx.fillStyle = teamCol;
      ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, 7); ctx.fill();
      // torso shading
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.arc(e.x + r * 0.2, e.y + r * 0.25, r * 0.8, 0, 7); ctx.fill();
      // class trim ring
      ctx.strokeStyle = CLS_COL[clsKey] || '#fff'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(e.x, e.y, r - 1, 0, 7); ctx.stroke();
      ctx.strokeStyle = isP ? '#fff' : 'rgba(0,0,0,0.5)'; ctx.lineWidth = isP ? 2.5 : 1.2; ctx.stroke();
      // direction tick — gun barrel
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.dir);
      ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(r * 0.4, 0); ctx.lineTo(r + 5, 0); ctx.stroke();
      ctx.restore();
      // class initial
      ctx.fillStyle = '#fff'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
      ctx.fillText(D.CLASSES[clsKey].name[0], e.x, e.y + 3);
      if (e.carrying) { ctx.fillStyle = TEAM_COL[e.carrying]; ctx.font = 'bold 13px monospace'; ctx.fillText('⚑', e.x, e.y - r - 6); }
      // status icons
      let iy = e.y - r - 10;
      if (e.burnT > 0) { ctx.fillStyle = '#ff6622'; ctx.font = '11px monospace'; ctx.fillText('🔥', e.x - 9, iy); }
      if (e.infectT > 0) { ctx.fillStyle = '#66ff66'; ctx.fillText('☣', e.x + 9, iy); }
      if (e.slowT > 0) { ctx.fillStyle = '#88ddff'; ctx.fillText('❄', e.x, iy - 9); }
      if (e.blindT > 0) { ctx.fillStyle = '#bb88ff'; ctx.fillText('💫', e.x, iy - 18); }
      if (e.disguise && !e.revealed) { ctx.fillStyle = '#eee'; ctx.font = '8px monospace'; ctx.fillText('DIS', e.x, e.y + r + 11); }
      // hp/armor bars for damaged or player
      if (isP || e.hp < e.hpMax || e.armor < e.armorMax) {
        const bw = 28;
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(e.x - bw / 2 - 1, e.y + r + 3, bw + 2, 3);
        ctx.fillStyle = '#6f6'; ctx.fillRect(e.x - bw / 2, e.y + r + 4, bw * Math.max(0, e.hp / e.hpMax), 2);
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(e.x - bw / 2 - 1, e.y + r + 8, bw + 2, 2);
        ctx.fillStyle = '#3a7bd5'; ctx.fillRect(e.x - bw / 2, e.y + r + 9, bw * (e.armor / e.armorMax), 1);
      }
      // name for bots
      if (!isP && e.name) { ctx.fillStyle = 'rgba(170,187,204,0.85)'; ctx.font = '8px monospace'; ctx.fillText(e.name.split('-').pop(), e.x, e.y - r - 13); }
    }
    // particles — sparks/debris
    for (const pt of s.parts) {
      const a = Math.min(1, pt.life * 2.5);
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.5 * a + 1, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // player aim line
    if (p && p.alive && p.aimX != null) {
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p.x - camX, p.y - camY); ctx.lineTo(p.aimX - camX, p.aimY - camY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.arc(p.aimX - camX, p.aimY - camY, 3, 0, 7); ctx.fill();
    }
    drawHUD(s, ctx, W, H);
  }

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.max(0, (n >> 16) + amt)), g = Math.min(255, Math.max(0, ((n >> 8) & 255) + amt)), b = Math.min(255, Math.max(0, (n & 255) + amt));
    return `rgb(${r},${g},${b})`;
  }

  function drawHUD(s, ctx, W, H) {
    const p = s.player;
    // top score bar
    ctx.fillStyle = 'rgba(8,10,16,0.8)'; ctx.fillRect(0, 0, W, 34);
    ctx.fillStyle = 'rgba(120,180,255,0.2)'; ctx.fillRect(0, 33, W, 1);
    ctx.fillStyle = TEAM_COL.blue; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'left';
    ctx.fillText('BLUE ' + s.score.blue, 12, 22);
    ctx.fillStyle = '#889'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
    ctx.fillText('— FLAG RUSH —', W / 2, 21);
    ctx.fillStyle = TEAM_COL.red; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'right';
    ctx.fillText(s.score.red + ' RED', W - 12, 22);
    const t = Math.max(0, s.timeLimit - s.time);
    ctx.fillStyle = t < 30 ? '#ff8866' : '#aabbcc'; ctx.font = 'bold 13px monospace';
    ctx.fillText(Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), W / 2, 44);
    ctx.fillStyle = '#778'; ctx.font = '10px monospace'; ctx.textAlign = 'left';
    ctx.fillText('First to ' + s.capsToWin, 12, 56);
    // player vitals panel
    if (p) {
      ctx.fillStyle = 'rgba(8,10,16,0.8)'; ctx.fillRect(10, H - 84, 300, 74);
      ctx.strokeStyle = 'rgba(120,180,255,0.25)'; ctx.strokeRect(10.5, H - 83.5, 299, 73);
      const bw = 200;
      ctx.fillStyle = '#2a2a2a'; ctx.fillRect(20, H - 72, bw, 11);
      const hpg = ctx.createLinearGradient(20, 0, 220, 0);
      hpg.addColorStop(0, '#6f6'); hpg.addColorStop(1, '#a0e890');
      ctx.fillStyle = hpg; ctx.fillRect(20, H - 72, bw * Math.max(0, p.hp / p.hpMax), 11);
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.strokeRect(20.5, H - 71.5, bw - 1, 10);
      ctx.fillStyle = '#3a7bd5'; ctx.fillRect(20, H - 56, bw * (p.armor / p.armorMax), 6);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13px monospace';
      ctx.fillText(D.CLASSES[p.cls].name + (p.disguise ? ' (disguised)' : ''), 20, H - 86);
      // weapon + ammo
      const cls = D.CLASSES[p.cls];
      const wkey = cls.weapons[p.weaponIdx % cls.weapons.length];
      const w = D.WEAPONS[wkey];
      ctx.fillStyle = '#cde'; ctx.font = '11px monospace';
      const ammoTxt = w.ammo === Infinity ? '∞' : (p.ammo[wkey] !== undefined ? p.ammo[wkey] : w.ammo);
      const gkeys = cls.grenades; const gk = gkeys[(p.gIdx || 0) % gkeys.length];
      ctx.fillText('[' + (p.weaponIdx % cls.weapons.length + 1) + '] ' + w.name + '  ammo ' + ammoTxt + '   [G] ' + D.GRENADES[gk].name, 20, H - 34);
      // charge bar
      if (p.charging) {
        ctx.fillStyle = '#1a1a1a'; ctx.fillRect(20, H - 28, 130, 6);
        ctx.fillStyle = '#ffcc44'; ctx.fillRect(21, H - 27, 128 * (p.chargeT / 2.5), 4);
      }
      if (p.cls === 'engineer') { ctx.fillStyle = '#b08a3a'; ctx.font = '11px monospace'; ctx.fillText('metal ' + p.metal, 20, H - 14); }
      if (p.cls === 'bombardier') { ctx.fillStyle = '#cde'; ctx.fillText('RMB detonate pipebombs', 170, H - 34); }
    }
    // class skill hint bottom-right
    ctx.fillStyle = '#778'; ctx.font = '10px monospace'; ctx.textAlign = 'right';
    if (p) ctx.fillText(D.CLASSES[p.cls].skill, W - 12, H - 12);
    // message banner
    if (s.msg && s.msgT > 0) {
      ctx.fillStyle = 'rgba(8,10,16,0.85)';
      ctx.fillRect(W / 2 - 250, 40, 500, 32);
      ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 1.5; ctx.strokeRect(W / 2 - 250.5, 39.5, 501, 33);
      ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
      ctx.fillText(s.msg, W / 2, 61);
    }
    // controls
    ctx.fillStyle = 'rgba(100,110,130,0.7)'; ctx.font = '10px monospace'; ctx.textAlign = 'right';
    ctx.fillText('WASD move · mouse aim · LMB fire · RMB special · 1-4 weapons · G grenade · X spy disguise', W - 12, H - 30);
    ctx.textAlign = 'left';
  }

  function drawSelect(s, ctx, W, H, mouse) {
    // backdrop — arena vista
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0d1220'); g.addColorStop(1, '#141a2c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // stars
    for (let i = 0; i < 80; i++) {
      const sx = (i * 167) % W, sy = (i * 89) % (H * 0.5);
      ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(TT * 2 + i));
      ctx.fillStyle = '#cfe0ff'; ctx.fillRect(sx, sy, i % 6 === 0 ? 2 : 1, i % 6 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
    // arena floor silhouette
    ctx.fillStyle = '#1a2133'; ctx.fillRect(W / 2 - 300, H - 140, 600, 80);
    ctx.strokeStyle = 'rgba(120,180,255,0.2)'; ctx.strokeRect(W / 2 - 300.5, H - 140.5, 601, 81);
    ctx.fillStyle = TEAM_COL.blue; ctx.fillRect(W / 2 - 290, H - 130, 40, 60);
    ctx.fillStyle = TEAM_COL.red; ctx.fillRect(W / 2 + 250, H - 130, 40, 60);
    // flags
    ctx.fillStyle = TEAM_COL.blue;
    ctx.beginPath(); ctx.moveTo(W / 2 - 270, H - 150); ctx.lineTo(W / 2 - 250, H - 146); ctx.lineTo(W / 2 - 270, H - 140); ctx.closePath(); ctx.fill();
    ctx.fillStyle = TEAM_COL.red;
    ctx.beginPath(); ctx.moveTo(W / 2 + 290, H - 150); ctx.lineTo(W / 2 + 270, H - 146); ctx.lineTo(W / 2 + 290, H - 140); ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 32px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('NINE CLASS FLAG RUSH', W / 2, 56);
    ctx.fillStyle = '#8899aa'; ctx.font = '13px monospace';
    ctx.fillText('Choose your class — two-base Capture the Flag vs bots', W / 2, 82);
    const cols = 3, cw = 220, ch = 110, gx = 20, gy = 30;
    const startX = (W - (cols * cw + (cols - 1) * gx)) / 2, startY = 120;
    D.CLASS_ORDER.forEach((c, i) => {
      const cx = startX + (i % cols) * (cw + gx), cy = startY + Math.floor(i / cols) * (ch + gy);
      const cd = D.CLASSES[c];
      const hov = mouse && mouse.x >= cx && mouse.x <= cx + cw && mouse.y >= cy && mouse.y <= cy + ch;
      // card
      ctx.fillStyle = hov ? 'rgba(42,52,80,0.95)' : 'rgba(26,33,51,0.9)';
      ctx.fillRect(cx, cy, cw, ch);
      ctx.strokeStyle = hov ? '#ffd76a' : CLS_COL[c] + '88'; ctx.lineWidth = hov ? 2.5 : 1.5; ctx.strokeRect(cx + 0.5, cy + 0.5, cw - 1, ch - 1);
      // class icon — colored diamond with letter
      ctx.fillStyle = CLS_COL[c];
      ctx.beginPath();
      ctx.moveTo(cx + 24, cy + 14); ctx.lineTo(cx + 38, cy + 26); ctx.lineTo(cx + 24, cy + 38); ctx.lineTo(cx + 10, cy + 26);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
      ctx.fillText(cd.name[0], cx + 24, cy + 30);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'left';
      ctx.fillText(cd.name, cx + 48, cy + 24);
      ctx.fillStyle = '#99a'; ctx.font = '10px monospace';
      const words = cd.desc.split(' '); let line = '', ly = cy + 44;
      for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > cw - 60 && line) { ctx.fillText(line, cx + 14, ly); line = w; ly += 13; } else line = t; }
      ctx.fillText(line, cx + 14, ly);
      ctx.fillStyle = '#cde'; ctx.font = '10px monospace';
      ctx.fillText('SPD ' + cd.speed + ' · ARM ' + cd.armorMax + ' · ' + cd.skill, cx + 14, cy + ch - 12);
      ctx.fillStyle = '#667'; ctx.font = '10px monospace'; ctx.textAlign = 'right';
      ctx.fillText('[' + (i + 1) + ']', cx + cw - 10, cy + 18);
    });
    ctx.fillStyle = '#aab'; ctx.font = '12px monospace'; ctx.textAlign = 'center';
    ctx.fillText('Click a class or press 1-9', W / 2, H - 30);
  }

  function drawBanner(ctx, W, H, title, color, sub) {
    ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(0, H / 2 - 70, W, 140);
    ctx.strokeStyle = color + '66'; ctx.lineWidth = 1;
    ctx.strokeRect(1, H / 2 - 69, W - 2, 138);
    ctx.fillStyle = color; ctx.font = 'bold 34px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(title, W / 2, H / 2 - 10);
    ctx.fillStyle = '#ccc'; ctx.font = '14px monospace';
    ctx.fillText(sub, W / 2, H / 2 + 28);
  }

  return { draw };
})();
if (typeof window !== 'undefined') window.NCFR_RENDER = NCFR_RENDER;
if (typeof module !== 'undefined') module.exports = NCFR_RENDER;
