/* ───────── Chiến trường: từng người lính riêng lẻ ─────────
   Mỗi bên có nhà ở, doanh trại, lều, bệnh viện quân y. Lính cận chiến (gậy, kiếm) chạy tới đánh giáp lá cà;
   lính có súng nấp ở lều/công trình rồi bắn, đường đạn bay thấy được, trúng thì chết (nằm xuống) hoặc bị thương
   (lùi về ngồi dưỡng thương, có bệnh viện quân y thì hồi phục nhanh rồi quay lại). Xe, pháo, máy bay bắn phá công trình. */
const BT = {};

function btPx(ctx, x, y, col, w, h) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h); }

// vẽ một người lính bằng điểm ảnh; s.st: adv/fight/shoot/kneel/cover/retreat/sit/dead
function btSoldier(ctx, s, t, col, sc) {
  const x = Math.round(s.x), y = Math.round(s.y), f = s.side > 0 ? 1 : -1, skin = s.skin;
  const dark = 'rgba(0,0,0,.28)';
  if (s.st === 'dead') {   // nằm dưới đất, mờ dần
    const a = Math.max(0, Math.min(1, 1 - (t - s.dieT - 9) / 5)); if (a <= 0) return;
    ctx.globalAlpha = a; ctx.fillStyle = dark; ctx.fillRect(x - 7, y, 14, 2);
    btPx(ctx, x - 6 * f, y - 3, '#2a2f3c', 5, 2); btPx(ctx, x - 2 * f, y - 4, col, 7, 3); btPx(ctx, x + 5 * f, y - 4, skin, 3, 3);
    if (s.rng) btPx(ctx, x - 1 * f, y - 6, '#555', 6, 1); else btPx(ctx, x - 1 * f, y - 6, '#8a5a30', 5, 1);
    ctx.fillStyle = '#b3262a'; ctx.fillRect(x + 1, y - 5, 2, 1); ctx.globalAlpha = 1; return;
  }
  ctx.fillStyle = dark; ctx.fillRect(x - 4, y, 9, 2);
  const walk = (s.st === 'adv' || s.st === 'retreat') ? Math.sin(t * 10 + s.seed * 6) : 0;
  if (s.st === 'sit') {   // ngồi dưỡng thương, băng đầu
    btPx(ctx, x - 3, y - 3, '#2a2f3c', 7, 3); btPx(ctx, x - 2, y - 8, col, 5, 5); btPx(ctx, x - 2, y - 12, skin, 4, 4);
    btPx(ctx, x - 2, y - 12, '#fff', 4, 1); btPx(ctx, x, y - 10, '#d33', 1, 1); btPx(ctx, x + 3 * f, y - 6, '#fff', 2, 2);
    if (Math.sin(t * 2 + s.seed * 5) > .6) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x + 4 * f, y - 16 - ((t * 8) % 4), 1, 1); }
    return;
  }
  const kneel = s.st === 'kneel' || s.st === 'cover', lh = kneel ? 2 : 4;
  // chân
  if (kneel) { btPx(ctx, x - 2, y - 2, '#2a2f3c', 3, 2); btPx(ctx, x + 1, y - 3, '#2a2f3c', 2, 3); }
  else { btPx(ctx, x - 2, y - lh - (walk > 0 ? 0 : 1), '#2a2f3c', 2, lh + (walk > 0 ? 0 : 1)); btPx(ctx, x + 1, y - lh - (walk > 0 ? 1 : 0), '#2a2f3c', 2, lh + (walk > 0 ? 1 : 0)); }
  const by = y - lh - 5;   // thân
  btPx(ctx, x - 2, by, col, 5, 5);
  if (s.st === 'retreat') { btPx(ctx, x - 2, by + 1, '#fff', 5, 1); btPx(ctx, x + 1, by - 1, '#d33', 1, 1); }
  btPx(ctx, x - 2, by - 4, skin, 4, 4); btPx(ctx, x - 2, by - 4, s.hair, 4, 1);
  if (s.side < 0) btPx(ctx, x - 2, by - 5, col, 4, 2);   // mũ
  // vũ khí
  if (s.rng) {
    const aim = s.st === 'shoot' || s.st === 'cover' || s.st === 'kneel';
    btPx(ctx, x + (aim ? 2 : 1) * f - (f < 0 ? 6 : 0), by + 1, '#3b3b3b', 7, 1);
    btPx(ctx, x + 1 * f - (f < 0 ? 1 : 0), by + 1, '#7a5230', 2, 1);
    if (s.flash > t) { ctx.fillStyle = 'rgba(255,220,120,.95)'; ctx.fillRect(x + 8 * f - (f < 0 ? 3 : 0), by, 3, 3); }
  } else {
    const sw = s.st === 'fight' ? Math.sin(t * 12 + s.seed * 7) : 0.3;
    ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 2 * f, by + 2); ctx.lineTo(x + (6 + sw * 4) * f, by - 6 - sw * 3); ctx.stroke();
    if (s.st === 'fight' && sw > .75) { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(x + 7 * f, by - 8, 2, 2); }
  }
  btPx(ctx, x - 3 * f, by + 1, col, 1, 3);   // tay
  if (s.hp < 55 && s.st !== 'retreat') btPx(ctx, x - 2, by + 2, '#b3262a', 2, 2);
}

function btMake(key, w, h, sc, c, en, a, ea) {
  const mk = (cty, side, army) => {
    const T = cty.tot || {}, ranged = !!cty.tech.have.qs2, n = Math.max(6, Math.min(34, Math.round(6 + Math.sqrt(Math.max(1, army.inf)) * 3.2)));
    const sd = [];
    const bx = side > 0 ? 0 : w, ax = side > 0 ? 1 : -1;
    // công trình mỗi bên: nhà ở, doanh trại, lều, bệnh viện quân y
    const st = [], base = (side > 0 ? .03 : .97) * w, up = h * .43;
    const houses = Math.min(4, 2 + Math.floor((T.P || 100) / 4000)), bars = Math.min(2, Math.max(1, T.Ba || 1));
    for (let i = 0; i < houses; i++) st.push({ k: 'house', x: base + ax * (i % 2 ? .1 : .035) * w, y: up + (i * .11) * h * .9 + 18 * sc, hp: 100, h: 58 * sc, kind: 'home' });
    for (let i = 0; i < bars; i++) st.push({ k: 'barracks', x: base + ax * (.15 + i * .06) * w, y: up + (.1 + i * .22) * h + 10 * sc, hp: 100, h: 50 * sc, kind: 'bar' });
    if ((T.Mh || 0) > 0) st.push({ k: 'milhosp', x: base + ax * .03 * w, y: h * .86, hp: 100, h: 62 * sc, kind: 'hosp' });
    const tents = []; for (let i = 0; i < 5; i++) tents.push({ x: base + ax * (.24 + (i % 2) * .035) * w, y: h * (.52 + i * .075), hp: 100, taken: 0 });
    for (let i = 0; i < n; i++) {
      const rg = ranged && (i % 5 !== 0 || n < 10), s = { id: i, side, x: base + ax * (.06 + Math.random() * .1) * w, y: h * (.5 + Math.random() * .38), hp: 100, st: 'adv', rng: rg, seed: Math.random(), skin: Math.random() < .5 ? '#f0c8a0' : '#c89468', hair: Math.random() < .5 ? '#2b1d12' : '#7a5230', cd: Math.random() * 2, cover: null, flash: 0, heal: 0, hurt: 0, dieT: 0, lastHit: 0 };
      sd.push(s);
    }
    return { side, T, ranged, st, tents, sd, n, hosp: (T.Mh || 0) > 0, base, army, nextArt: Math.random() * 3 };
  };
  return { key, w, h, A: mk(c, 1, a), B: mk(en, -1, ea), shots: [], fx: [], t0: 0, kills: [0, 0] };
}

function btStep(Bt, dt, t, sc, front, pa, pb) {
  const sides = [Bt.A, Bt.B], w = Bt.w, h = Bt.h;
  // lính đã được gán chỗ nấp (một nửa lính có súng chiếm chỗ ở lều)
  for (const S of sides) for (const s of S.sd) if (s.rng && s.st !== 'dead' && s.cover == null && S.tents.length) { const free = S.tents.find(tn => tn.taken < 2); if (free && Math.random() < .55) { free.taken++; s.cover = free; } else s.cover = false; }
  for (const S of sides) {
    const E = S === Bt.A ? Bt.B : Bt.A, strength = S === Bt.A ? pa : pb;
    for (const s of S.sd) {
      if (s.st === 'dead') { if (t - s.dieT > 14 && S.n > 0) { s.st = 'adv'; s.hp = 100; s.x = S.base + s.side * (.06 + Math.random() * .08) * w; s.y = h * (.5 + Math.random() * .38); s.cover = null; } continue; }
      if (s.st === 'sit') { s.heal += dt * (S.hosp ? 1 : .35); if (s.heal > 6) { s.hp = Math.min(100, s.hp + 45); s.st = 'adv'; s.heal = 0; } continue; }
      if (s.st === 'retreat') { const tx = S.hosp ? S.st.find(q => q.kind === 'hosp').x : S.base + s.side * .1 * w, ty = S.hosp ? S.st.find(q => q.kind === 'hosp').y : s.y; const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy); if (d < 8) { s.st = 'sit'; s.heal = 0; } else { const sp = 30 * sc * dt; s.x += dx / d * sp; s.y += dy / d * sp; } continue; }
      // tìm địch gần nhất còn sống
      let tg = null, td = 1e9; for (const o of E.sd) { if (o.st === 'dead' || o.st === 'sit') continue; const d = Math.hypot(o.x - s.x, (o.y - s.y) * 1.6); if (d < td) { td = d; tg = o; } }
      if (!tg) { s.st = 'adv'; continue; }
      const dirx = Math.sign(tg.x - s.x) || s.side;
      if (s.rng) {
        const rangeMax = 330 * sc, want = 210 * sc;
        if (s.cover) { const tx = s.cover.x + (s.id % 2 ? 8 : -8), ty = s.cover.y + 5, d = Math.hypot(tx - s.x, ty - s.y); if (d > 4) { s.st = 'adv'; const sp = 40 * sc * dt; s.x += (tx - s.x) / d * sp; s.y += (ty - s.y) / d * sp; } else s.st = 'cover'; }
        else if (td > want) { s.st = 'adv'; const sp = 34 * sc * dt; s.x += dirx * sp; s.y += (tg.y - s.y) * .01; } else s.st = 'kneel';
        s.cd -= dt;
        if (s.cd <= 0 && td < rangeMax && (s.st === 'cover' || s.st === 'kneel' || td < want * 1.2)) {
          s.cd = 2.4 + Math.random() * 3; s.flash = t + .08; if (s.st === 'kneel' || s.st === 'cover') s.shoot = t + .3;
          const miss = Math.random() > (.36 * (.7 + .6 * strength) * (tg.cover ? .5 : 1)) ? 1 : 0, off = miss ? (Math.random() - .5) * 60 : 0;
          Bt.shots.push({ x0: s.x + s.side * 8, y0: s.y - 8, x1: tg.x + off, y1: tg.y - 7 + (miss ? off * .3 : 0), t0: t, dur: Math.max(.08, td / 1100), tg: miss ? null : tg, dmg: 22 + Math.random() * 38, from: S === Bt.A ? 0 : 1 });
        }
      } else {
        if (td > 12 * sc) { s.st = 'adv'; const sp = 40 * sc * dt; s.x += dirx * sp; s.y += (tg.y - s.y) * Math.min(1, dt * 1.5); }
        else { s.st = 'fight'; s.cd -= dt; if (s.cd <= 0) { s.cd = .6 + Math.random() * .5; if (Math.random() < .38 * (.7 + .6 * strength)) { tg.hp -= 14 + Math.random() * 24; tg.hurt = t; Bt.fx.push({ k: 'spark', x: tg.x, y: tg.y - 8, t0: t }); btHit(Bt, tg, E, S, t); } } }
      }
      s.cover = s.cover === undefined ? null : s.cover;
    }
  }
  // đường đạn bay tới đích, trúng thì tiêu diệt hoặc làm bị thương
  for (let i = Bt.shots.length - 1; i >= 0; i--) { const b = Bt.shots[i]; if (t - b.t0 >= b.dur) { if (b.tg && b.tg.st !== 'dead') { b.tg.hp -= b.dmg; b.tg.hurt = t; Bt.fx.push({ k: 'spark', x: b.x1, y: b.y1, t0: t }); btHit(Bt, b.tg, b.from === 0 ? Bt.B : Bt.A, b.from === 0 ? Bt.A : Bt.B, t); } else Bt.fx.push({ k: 'dust', x: b.x1, y: b.y1 + 8, t0: t }); Bt.shots.splice(i, 1); } }
  Bt.fx = Bt.fx.filter(f => t - f.t0 < 1.2);
  // xe, pháo, máy bay bắn phá công trình đối phương
  for (const S of sides) {
    const E = S === Bt.A ? Bt.B : Bt.A, a = S.army, heavy = (a.art || 0) + (a.tank || 0) * 1.2 + (a.jet || 0) + (a.air || 0) * .6 + (a.uav || 0) * .5 + (a.msl || 0);
    if (heavy > 0) { S.nextArt -= dt; if (S.nextArt <= 0) { S.nextArt = Math.max(.9, 4.2 - Math.log2(heavy + 1) * .6) * (.7 + Math.random() * .6); const alive = E.st.filter(q => q.hp > 0); if (alive.length) { const q = alive[Math.floor(Math.random() * alive.length)]; q.hp -= 8 + Math.random() * 12; Bt.fx.push({ k: 'blast', x: q.x + (Math.random() - .5) * 20, y: q.y - 14, t0: t }); } } }
  }
}
function btHit(Bt, tg, EN, SELF, t) {
  if (tg.st === 'dead') return;
  if (tg.hp <= 0) { tg.st = 'dead'; tg.dieT = t; (tg.side > 0 ? Bt.kills[0]++ : Bt.kills[1]++); Bt.fx.push({ k: 'blood', x: tg.x, y: tg.y - 4, t0: t }); }
  else if (tg.hp < 45 && tg.st !== 'retreat') { tg.st = 'retreat'; tg.cover = false; }
}

function drawBattleField(ctx, w, h, W, c, en, t, dt, sc, a, ea, flagA, flagB, frontX, pa, pb) {
  const key = c.id + ':' + en.id; let Bt = BT[key];
  if (!Bt || Bt.w !== w || Bt.h !== h) Bt = BT[key] = btMake(key, w, h, sc, c, en, a, ea);
  Bt.A.army = a; Bt.B.army = ea; if (!Bt.t0) Bt.t0 = t;
  btStep(Bt, Math.min(.05, dt), t, sc, frontX, pa, pb);
  // công trình hai bên
  const drawStruct = (S, flag) => {
    for (const q of S.st) {
      const modern = typeof MODERN !== 'undefined' && MODERN, k = q.k === 'house' && modern && BSPR.house2 ? 'house2' : q.k, im = BSPR[q.hp <= 0 ? 'ruin' : k];
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, q.h * .5, q.h * .16, 0, 0, 7); ctx.fill();
      if (im) { const iw = im.naturalWidth * q.h / im.naturalHeight; ctx.drawImage(im, q.x - iw / 2, q.y - q.h, iw, q.h); } else { ctx.fillStyle = q.hp <= 0 ? '#444' : '#8a7a5a'; ctx.fillRect(q.x - q.h * .35, q.y - q.h * .6, q.h * .7, q.h * .6); }
      if (q.hp > 0 && q.hp < 100) { ctx.fillStyle = '#0008'; ctx.fillRect(q.x - 14, q.y - q.h - 6, 28, 3); ctx.fillStyle = q.hp > 40 ? '#4fd1a1' : '#ff6b6b'; ctx.fillRect(q.x - 14, q.y - q.h - 6, 28 * q.hp / 100, 3); }
      if (q.hp <= 0 || q.hp < 35) flamesAt(ctx, q.x, q.y - q.h * .3, t + q.x, q.hp <= 0, q.x);
      if (q.hp > 0 && (q.kind === 'bar' || q.kind === 'hosp')) { ctx.fillStyle = '#6b6f7a'; ctx.fillRect(q.x - .5, q.y - q.h - 14, 1, 12); ctx.fillStyle = flag; ctx.beginPath(); ctx.moveTo(q.x + .5, q.y - q.h - 14); ctx.lineTo(q.x + 9 + Math.sin(t * 3 + q.x) * 1.2, q.y - q.h - 11); ctx.lineTo(q.x + .5, q.y - q.h - 8); ctx.fill(); }
    }
    for (const tn of S.tents) {   // lều che chắn cho lính có súng
      const s = 15 * sc; ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(tn.x, tn.y, s * 1.1, s * .3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#d8cfae'; ctx.beginPath(); ctx.moveTo(tn.x - s, tn.y); ctx.lineTo(tn.x, tn.y - s * 1.1); ctx.lineTo(tn.x + s, tn.y); ctx.fill(); ctx.fillStyle = '#3b3322'; ctx.beginPath(); ctx.moveTo(tn.x - s * .22, tn.y); ctx.lineTo(tn.x, tn.y - s * .55); ctx.lineTo(tn.x + s * .22, tn.y); ctx.fill();
      ctx.strokeStyle = flag; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tn.x - s, tn.y); ctx.lineTo(tn.x, tn.y - s * 1.1); ctx.lineTo(tn.x + s, tn.y); ctx.stroke();
    }
  };
  drawStruct(Bt.A, flagA); drawStruct(Bt.B, flagB);
  // lính xếp theo chiều sâu để người ở sau bị che
  const all = [...Bt.A.sd.map(s => [s, flagA]), ...Bt.B.sd.map(s => [s, flagB])].sort((p, q) => (p[0].st === 'dead' ? -1 : 0) - (q[0].st === 'dead' ? -1 : 0) || p[0].y - q[0].y);
  const kz = Math.max(1.3, 1.6 * sc); for (const [s, col] of all) { ctx.save(); ctx.translate(s.x, s.y); ctx.scale(kz, kz); ctx.translate(-s.x, -s.y); btSoldier(ctx, s, t, col, sc); ctx.restore(); }
  // đường đạn: vệt sáng bay từ nòng súng tới mục tiêu
  for (const b of Bt.shots) { const u = Math.min(1, (t - b.t0) / b.dur), x = b.x0 + (b.x1 - b.x0) * u, y = b.y0 + (b.y1 - b.y0) * u, x2 = b.x0 + (b.x1 - b.x0) * Math.max(0, u - .22), y2 = b.y0 + (b.y1 - b.y0) * Math.max(0, u - .22); ctx.strokeStyle = 'rgba(255,230,140,.95)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x, y); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 2); }
  for (const f of Bt.fx) { const u = (t - f.t0) / 1.2; if (f.k === 'blast') blast(ctx, f.x, f.y, Math.min(1, u * 1.6), 30 * sc); else if (f.k === 'spark') { ctx.fillStyle = `rgba(255,${180 + 60 * u | 0},90,${1 - u * 2.2})`; for (let i = 0; i < 5; i++) ctx.fillRect(f.x + (hr(i, f.t0 * 9, 1) - .5) * 14 * u * 3, f.y + (hr(i, f.t0 * 9, 2) - .5) * 14 * u * 3 - u * 6, 2, 2); } else if (f.k === 'dust') { ctx.fillStyle = `rgba(190,170,130,${.5 - u * .6})`; ctx.beginPath(); ctx.arc(f.x, f.y - u * 6, 3 + u * 6, 0, 7); ctx.fill(); } else if (f.k === 'blood' && u < .5) { ctx.fillStyle = `rgba(180,30,40,${.6 - u})`; ctx.fillRect(f.x - 1, f.y - u * 8, 2, 2); } }
  // bảng thống kê chiến trường
  const cnt = (S) => { let al = 0, wd = 0, dd = 0; for (const s of S.sd) { if (s.st === 'dead') dd++; else if (s.st === 'sit' || s.st === 'retreat') wd++; else al++; } return [al, wd, dd]; };
  const ca = cnt(Bt.A), cb = cnt(Bt.B);
  ctx.font = `${11 * sc}px "Segoe UI"`; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000b'; ctx.lineWidth = 3;
  const la = `Ta: ${ca[0]} chiến đấu · ${ca[1]} bị thương · ${Bt.kills[0]} tử trận`, lb = `${en.name}: ${cb[0]} chiến đấu · ${cb[1]} bị thương · ${Bt.kills[1]} tử trận`;
  ctx.strokeText(la, 14, h - 10); ctx.fillText(la, 14, h - 10); ctx.textAlign = 'right'; ctx.strokeText(lb, w - 14, h - 10); ctx.fillText(lb, w - 14, h - 10); ctx.textAlign = 'left';
}
