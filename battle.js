/* ───────── Chiến trường: từng người lính riêng lẻ ─────────
   Mỗi bên có nhà ở, doanh trại, lều, bệnh viện quân y. Lính cận chiến (gậy, kiếm) chạy tới đánh giáp lá cà;
   lính có súng nấp ở lều/công trình rồi bắn, đường đạn bay thấy được, trúng thì chết (nằm xuống) hoặc bị thương
   (lùi về ngồi dưỡng thương, có bệnh viện quân y thì hồi phục nhanh rồi quay lại). Xe, pháo, máy bay bắn phá công trình. */
const BT = {};
const LS = {}; if (typeof Image !== 'undefined') for (const n of ['ls-chay', 'ls-ban', 'ls-quy', 'ls-thuong', 'ls-chet', 'leu', 'leu-chihuy', 'y-te', 'ls-sung-1', 'ls-sung-2', 'ls-sung-3', 'ls-sung-4', 'ls-gay-1', 'ls-gay-2', 'ls-gay-3', 'ls-gay-4']) { const im = new Image(); im.onload = () => { LS[n] = im; }; im.src = 'sprites/' + n + '.png?v=1'; }
const LSW = { 'ls-chay': 26, 'ls-sung-2': 30, 'ls-ban': 32, 'ls-quy': 33, 'ls-thuong': 31, 'ls-chet': 37 };   // bề rộng vẽ (điểm ảnh) để các tư thế cùng tỉ lệ
// nền đất chiến trường: đất bùn, cỏ úa, hố bom, vết bánh xe — vẽ một lần rồi dùng lại
let GROUND = null;
function btGround(ctx, w, h, sc, peace) {
  const top = Math.round(h * .4);
  if (!GROUND || GROUND.w !== w || GROUND.h !== h || GROUND.peace !== !!peace) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), R = (i, j) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
    const gr = g.createLinearGradient(0, top, 0, h); gr.addColorStop(0, '#7b7448'); gr.addColorStop(.5, '#6a5f3c'); gr.addColorStop(1, '#4f4430'); g.fillStyle = gr; g.fillRect(0, top, w, h - top);
    for (let i = 0; i < w * (h - top) / 90; i++) { const x = R(i, 1) * w, y = top + R(i, 2) * (h - top), d = (y - top) / (h - top), v = R(i, 3), r = (1.5 + R(i, 4) * 4) * (.6 + d); g.fillStyle = v < .35 ? `rgba(40,30,15,${.12 + R(i, 5) * .15})` : v < .7 ? `rgba(120,140,60,${.1 + R(i, 5) * .14})` : `rgba(170,150,100,${.08 + R(i, 5) * .12})`; g.beginPath(); g.ellipse(x, y, r * 2.2, r, 0, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(30,22,12,.28)'; g.lineWidth = 3 * sc; for (let k = 0; k < (peace ? 0 : 3); k++) { const y0 = top + (h - top) * (.3 + k * .28); for (const off of [0, 7 * sc]) { g.beginPath(); for (let x = 0; x <= w; x += 20) g.lineTo(x, y0 + off + Math.sin(x * .012 + k * 2) * 10 * sc); g.stroke(); } }   // vết bánh xe
    for (let k = 0; k < (peace ? 0 : 7); k++) { const x = R(k, 9) * w, y = top + (.25 + R(k, 8) * .7) * (h - top), r = (14 + R(k, 7) * 18) * sc; const cg = g.createRadialGradient(x, y, r * .2, x, y, r); cg.addColorStop(0, 'rgba(20,15,10,.7)'); cg.addColorStop(.7, 'rgba(45,35,20,.45)'); cg.addColorStop(1, 'rgba(45,35,20,0)'); g.fillStyle = cg; g.beginPath(); g.ellipse(x, y, r * 1.6, r * .6, 0, 0, 7); g.fill(); }   // hố bom
    for (let k = 0; k < 90; k++) { const x = R(k, 21) * w, y = top + 6 + R(k, 22) * (h - top - 6), s2 = (3 + R(k, 23) * 5) * sc * (.6 + (y - top) / (h - top)); g.strokeStyle = `rgba(${90 + R(k, 24) * 40 | 0},${110 + R(k, 25) * 40 | 0},50,.8)`; g.lineWidth = 1; g.beginPath(); for (let q = -1; q <= 1; q++) { g.moveTo(x, y); g.lineTo(x + q * s2 * .5, y - s2); } g.stroke(); }   // cỏ
    for (let k = 0; k < 40; k++) { const x = R(k, 31) * w, y = top + 8 + R(k, 32) * (h - top - 8), s2 = (2 + R(k, 33) * 4) * sc; g.fillStyle = '#8a8478'; g.beginPath(); g.ellipse(x, y, s2 * 1.3, s2, 0, 0, 7); g.fill(); g.fillStyle = '#b4ad9c'; g.fillRect(x - s2 * .6, y - s2 * .7, s2 * .8, s2 * .35); }   // đá
    if (peace) {   // sân bãi doanh trại: đường sỏi, bãi tập thẳng hàng, cỏ cắt gọn
      g.fillStyle = 'rgba(160,150,120,.55)'; g.fillRect(0, top + (h - top) * .56, w, 22 * sc); g.fillRect(0, top + (h - top) * .9, w, 14 * sc);
      g.fillStyle = 'rgba(200,190,160,.35)'; for (let x = 0; x < w; x += 46 * sc) g.fillRect(x, top + (h - top) * .56 + 9 * sc, 24 * sc, 3 * sc);
      g.strokeStyle = 'rgba(235,235,220,.5)'; g.lineWidth = 2; g.strokeRect(w * .12, top + (h - top) * .66, w * .76, (h - top) * .2);
    }
    GROUND = { c, w, h, peace: !!peace };
  }
  ctx.drawImage(GROUND.c, 0, top, w, h - top, 0, top, w, h - top);
}

function btPx(ctx, x, y, col, w, h) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h); }

// vẽ một người lính bằng điểm ảnh; s.st: adv/fight/shoot/kneel/cover/retreat/sit/dead
function btSoldier(ctx, s, t, col, sc) {
  const key = s.st === 'dead' ? 'ls-chet' : s.st === 'sit' ? 'ls-thuong' : (s.st === 'kneel' || s.st === 'cover') && s.rng ? 'ls-quy' : s.rng && s.flash + .5 > t && s.st !== 'retreat' ? 'ls-ban' : 'ls-sung-2', run = (key === 'ls-sung-2' || key === 'ls-ban') && (s.st === 'adv' || s.st === 'retreat' || s.st === 'fight') && LS['ls-sung-1'] && LS['ls-gay-1'], fk = run ? 'ls-' + 'sung' + '-' + (1 + Math.floor(t * 9 + s.seed * 4) % 4) : key, im = LS[fk];
  if (im) {
    const x = s.x, y = s.y, wd = run ? im.naturalWidth * 34 / im.naturalHeight : LSW[key], hg = im.naturalHeight * wd / im.naturalWidth, face = s.st === 'retreat' ? -s.side : s.side;
    let a = 1; if (s.st === 'dead') { a = Math.max(0, Math.min(1, 1 - (t - s.dieT - 9) / 5)); if (a <= 0) return; }
    ctx.globalAlpha = a;
    ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y, wd * .3, wd * .1, 0, 0, 7); ctx.stroke();   // vòng màu phe dưới chân
    const bob = (s.st === 'adv' || s.st === 'retreat' || s.st === 'fight') ? Math.abs(Math.sin(t * 10 + s.seed * 6)) * 1.8 : 0, lunge = s.st === 'fight' ? Math.sin(t * 12 + s.seed * 7) * 2 : 0;
    ctx.save(); ctx.translate(x + lunge * s.side, y - bob); if (face < 0) ctx.scale(-1, 1); ctx.drawImage(im, -wd / 2, -hg + 2, wd, hg); ctx.restore();
    if (s.st !== 'dead') { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 2.5, y - hg - 5 - bob); ctx.lineTo(x + 2.5, y - hg - 5 - bob); ctx.lineTo(x, y - hg - 1 - bob); ctx.fill(); }
    if (s.st === 'retreat') { ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - hg - 10, 3, 1); ctx.fillStyle = '#d33'; ctx.fillRect(x, y - hg - 11, 1, 3); }
    if (s.rng && s.flash > t) { ctx.fillStyle = 'rgba(255,225,130,.95)'; ctx.beginPath(); ctx.arc(x + s.side * wd * .62, y - hg * .62, 3.2, 0, 7); ctx.fill(); }
    if (s.st === 'sit' && Math.sin(t * 2 + s.seed * 5) > .6) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x + 6, y - hg - 4 - ((t * 8) % 4), 1, 1); }
    ctx.globalAlpha = 1; return;
  }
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
    const T = cty.tot || {}, ranged = true,   // ai cũng cầm súng từ đầu
      D0 = Math.max(1, Math.round((army.inf || 0) + (army.cav || 0))), V = 35, n = Math.min(D0, V), wt = 1, ks = Math.max(.05, D0 / Math.max(1, cty.troops));   // mỗi hình là một người lính thật; chỉ hiện một nhóm ra trận, chết bớt thì lính dự bị ra thay
    const sd = [];
    const bx = side > 0 ? 0 : w, ax = side > 0 ? 1 : -1;
    // công trình mỗi bên: nhà ở, doanh trại, lều, bệnh viện quân y
    const st = [], base = (side > 0 ? .03 : .97) * w, up = h * .43;
    const houses = Math.min(4, 2 + Math.floor((T.P || 100) / 4000)), bars = Math.min(2, Math.max(1, T.Ba || 1));
    for (let i = 0; i < houses; i++) st.push({ k: 'house', x: base + ax * (i % 2 ? .1 : .035) * w, y: up + (i * .11) * h * .9 + 18 * sc, hp: 100, h: 58 * sc, kind: 'home' });
    for (let i = 0; i < bars; i++) st.push({ k: 'barracks', x: base + ax * (.15 + i * .06) * w, y: up + (.1 + i * .22) * h + 10 * sc, hp: 100, h: 50 * sc, kind: 'bar' });
    if ((T.Mh || 0) > 0) st.push({ k: 'milhosp', x: base + ax * .03 * w, y: h * .86, hp: 100, h: 62 * sc, kind: 'hosp' });
    const tents = []; for (let i = 0; i < 5; i++) tents.push({ big: i === 2, x: base + ax * (.24 + (i % 2) * .035) * w, y: h * (.52 + i * .075), hp: 100, taken: 0 });
    const newS = i => {
      const rg = true, s = { id: i, side, x: base + ax * (.05 + Math.random() * .22) * w, y: h * (.47 + ((i + Math.random()) / n) * .43), hp: 100,   // xuất phát rải rộng, không dồn một chỗ
      st: 'adv', rng: rg, seed: Math.random(), skin: Math.random() < .5 ? '#f0c8a0' : '#c89468', hair: Math.random() < .5 ? '#2b1d12' : '#7a5230', cd: Math.random() * 2, cover: null, flash: 0, heal: 0, hurt: 0, dieT: 0, lastHit: 0 };
      return s;
    };
    for (let i = 0; i < n; i++) sd.push(newS(i));
    return { side, T, ranged, st, tents, sd, n, V, spT: 0, newS, wt, ks, D0, cty, lastT: cty.troops, acc: 0, hosp: (T.Mh || 0) > 0, base, army, nextArt: Math.random() * 3 };
  };
  return { key, w, h, A: mk(c, 1, a), B: mk(en, -1, ea), shots: [], proj: [], down: [], fx: [], t0: 0, kills: [0, 0], cs: [c, en], W: typeof CURWORLD !== 'undefined' ? CURWORLD : null, st2: [{ bomb: 0, msl: 0, down: 0 }, { bomb: 0, msl: 0, down: 0 }] };
}

function btStep(Bt, dt, t, sc, front, pa, pb) {
  const sides = [Bt.A, Bt.B], w = Bt.w, h = Bt.h;
  for (const S of sides) {   // quân số thật quyết định số lính: hiện một nhóm ra trận, chết bớt thì lính dự bị ra thay
    const tot = Math.round(S.cty.troops * S.ks), al = S.sd.filter(q => q.st !== 'dead');
    if (al.length > tot) { for (let k = al.length - tot; k > 0 && al.length; k--) { const v = al.splice(Math.floor(Math.random() * al.length), 1)[0]; v.hp = 0; v.st = 'dead'; v.dieT = t; Bt.fx.push({ k: 'blood', x: v.x, y: v.y, t0: t }); } }   // quân hao hụt ngoài chiến tuyến
    else if (al.length < Math.min(20, tot) && t - S.spT > 1.5) {   // còn dưới 20 người thì cả đợt lính dự bị ra cùng lúc cho đủ 35, không ra lẻ tẻ từng người
      S.spT = t; const k = Math.min(S.V, tot) - al.length; for (let q = 0; q < k; q++) { const ns = S.newS(S.sd.length + q + Math.floor(Math.random() * 99)); ns.x = S.base + S.side * (.02 + Math.random() * .1) * w; ns.y = h * (.47 + ((q + Math.random()) / k) * .43); S.sd.push(ns); } }
    S.res = Math.max(0, tot - al.length);
    for (let k = S.sd.length - 1; k >= 0; k--) if (S.sd[k].st === 'dead' && t - S.sd[k].dieT > 16) S.sd.splice(k, 1);   // dọn xác cũ
  }
  if (!Bt.over && Bt.W && t - (Bt.rt || 0) > 1) { Bt.rt = t; for (const S of sides) if (!S.sd.some(q => q.st !== 'dead') && !(S.res > 0)) {   // hết lính: chỉ thua khi cũng hết vũ khí
    const wr = Engine.warOf(Bt.W, Bt.cs[0].id, Bt.cs[1].id); if (!wr || Engine.routCheck(Bt.W, wr)) { Bt.over = S === Bt.A ? 'A' : 'B'; Bt.overT = t; } } }
  for (const S of [Bt.A, Bt.B]) { const L = S.sd.filter(q => q.st !== 'dead' && q.st !== 'sit'), R0 = 34 * sc;   // lính giãn cách nhau, không dồn thành đống một chỗ (một quả bom khỏi giết cả cụm)
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const p = L[i], q = L[j], dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || .01; if (d < R0) { const f = (R0 - d) / R0 * 110 * sc * dt, ux = dx / d, uy = dy / d; p.x += ux * f; p.y += uy * f; q.x -= ux * f; q.y -= uy * f; } }
    for (const q of L) q.y = Math.max(h * .45, Math.min(h * .93, q.y)); }   // chỉ đứng trên mặt đất phía dưới, không lên trời/đồi
  // lính đã được gán chỗ nấp (một nửa lính có súng chiếm chỗ ở lều)
  for (const S of sides) for (const s of S.sd) if (s.rng && s.st !== 'dead' && s.cover == null && S.tents.length) { const free = S.tents.find(tn => tn.taken < 2); if (free && Math.random() < .55) { free.taken++; s.cover = free; } else s.cover = false; }
  for (const S of sides) {
    const E = S === Bt.A ? Bt.B : Bt.A, strength = S === Bt.A ? pa : pb;
    for (const s of S.sd) {
      if (s.st === 'dead') continue;   // tử trận là mất hẳn, không hồi sinh
      if (s.st === 'sit') { s.heal += dt * (S.hosp ? 1 : .35); if (s.heal > 6) { s.hp = Math.min(100, s.hp + 45); s.st = 'adv'; s.heal = 0; } continue; }
      if (s.st === 'retreat') { const tx = S.hosp ? S.st.find(q => q.kind === 'hosp').x : S.base + s.side * .1 * w, ty = S.hosp ? S.st.find(q => q.kind === 'hosp').y : s.y; const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy); if (d < 8) { s.st = 'sit'; s.heal = 0; } else { const sp = 30 * sc * dt; s.x += dx / d * sp; s.y += dy / d * sp; } continue; }
      // tìm địch gần nhất còn sống
      let tg = null, td = 1e9; for (const o of E.sd) { if (o.st === 'dead' || o.st === 'sit') continue; const d = Math.hypot(o.x - s.x, (o.y - s.y) * 1.6); if (d < td) { td = d; tg = o; } }
      if (!tg) { s.st = 'adv'; continue; }
      const dirx = Math.sign(tg.x - s.x) || s.side;
      if (s.rng) {
        const rangeMax = 560 * sc, want = 420 * sc;
        if (s.cover) { const tx = s.cover.x + (s.id % 2 ? 8 : -8), ty = s.cover.y + 5, d = Math.hypot(tx - s.x, ty - s.y); if (d > 4) { s.st = 'adv'; const sp = 40 * sc * dt; s.x += (tx - s.x) / d * sp; s.y += (ty - s.y) / d * sp; } else s.st = 'cover'; }
        else if (td > want) { s.st = 'adv'; const sp = 34 * sc * dt; s.x += dirx * sp; s.y += (tg.y - s.y) * .01; } else s.st = 'kneel';
        s.cd -= dt;
        let bq = null, bd = 1e9; for (const q of E.st) { if (q.hp <= 0) continue; const d = Math.hypot(q.x - s.x, (q.y - s.y) * 1.6); if (d < bd) { bd = d; bq = q; } }
        const useB = bq && bd < rangeMax && (td >= rangeMax || Math.random() < .3) && (s.st === 'cover' || s.st === 'kneel' || bd < want * 1.2);
        if (s.cd <= 0 && useB && !(td < rangeMax && Math.random() < .6)) {   // bắn vào công trình địch
          s.cd = 1.6 + Math.random() * 2.4; s.flash = t + .08; s.shoot = t + .3;
          Bt.shots.push({ x0: s.x + s.side * 8, y0: s.y - 8, x1: bq.x + (Math.random() - .5) * bq.h * .5, y1: bq.y - bq.h * (.2 + Math.random() * .5), t0: t, dur: Math.max(.08, bd / 1100), tg: null, bld: bq, dmg: 3 + Math.random() * 5, from: S === Bt.A ? 0 : 1 });
        } else
        if (s.cd <= 0 && td < rangeMax && (s.st === 'cover' || s.st === 'kneel' || td < want * 1.2)) {
          s.cd = 2.4 + Math.random() * 3; s.flash = t + .08; if (s.st === 'kneel' || s.st === 'cover') s.shoot = t + .3;
          const aim = Math.min(.9, .55 * (.8 + .4 * strength) * (s.st === 'kneel' || s.st === 'cover' ? 1.15 : .85)), dodge = tg.cover ? .35 : tg.st === 'adv' || tg.st === 'retreat' ? .22 : .12;   // lính được huấn luyện: ngắm chuẩn nhưng mục tiêu cũng biết né, nép sau lều
          const miss = Math.random() > aim * (1 - dodge) ? 1 : 0, off = miss ? (Math.random() - .5) * 60 : 0;
          Bt.shots.push({ x0: s.x + s.side * 8, y0: s.y - 8, x1: tg.x + off, y1: tg.y - 7 + (miss ? off * .3 : 0), t0: t, dur: Math.max(.08, td / 1100), tg: miss ? null : tg, dmg: 30 + Math.random() * 90, from: S === Bt.A ? 0 : 1 });
        }
      } else {
        if (td > 12 * sc) { s.st = 'adv'; const sp = 40 * sc * dt; s.x += dirx * sp; s.y += (tg.y - s.y) * Math.min(1, dt * (td > 120 * sc ? .12 : 1.5)); }   // còn xa thì giữ nguyên hàng, gần mới dồn vào đối thủ
        else { s.st = 'fight'; s.cd -= dt; if (s.cd <= 0) { s.cd = .6 + Math.random() * .5; if (Math.random() < .38 * (.7 + .6 * strength)) { tg.hp -= 14 + Math.random() * 24; tg.hurt = t; btHit(Bt, tg, E, S, t); } } }
      }
      s.cover = s.cover === undefined ? null : s.cover;
    }
  }
  // đường đạn bay tới đích, trúng thì tiêu diệt hoặc làm bị thương
  for (let i = Bt.shots.length - 1; i >= 0; i--) { const b = Bt.shots[i]; if (t - b.t0 >= b.dur) { if (b.bld && b.bld.hp > 0) { b.bld.hp -= b.dmg; b.bld.hitT = t; Bt.fx.push({ k: 'spark', x: b.x1, y: b.y1, t0: t }); } else if (b.tg && b.tg.st !== 'dead') { b.tg.hp -= b.dmg; b.tg.hurt = t; Bt.fx.push({ k: 'spark', x: b.x1, y: b.y1, t0: t }); btHit(Bt, b.tg, b.from === 0 ? Bt.B : Bt.A, b.from === 0 ? Bt.A : Bt.B, t); } else Bt.fx.push({ k: 'dust', x: b.x1, y: b.y1 + 8, t0: t }); Bt.shots.splice(i, 1); } }
  Bt.fx = Bt.fx.filter(f => t - f.t0 < 1.2);
  // vũ khí hạng nặng: mỗi loại bắn đạn riêng bay theo đường cong, nổ to nhỏ theo sát thương
  const WPN = [['art', 'shell', 46, 3.4], ['tank', 'tankshell', 30, 2.6], ['msl', 'missile', 95, 6.5], ['jet', 'bomb', 62, 4.6], ['air', 'bomb', 48, 5.2], ['uav', 'laser', 26, 3.2]];
  for (const S of sides) {
    const E = S === Bt.A ? Bt.B : Bt.A, a = S.army; S.cdw = S.cdw || {};
    for (const [k, kind, dmg0, gap] of WPN) {
      const n = a[k] || 0; if (n <= 0) continue;
      S.cdw[k] = (S.cdw[k] == null ? Math.random() * gap : S.cdw[k]) - dt;
      if (S.cdw[k] > 0) continue; S.cdw[k] = Math.max(.8, gap - Math.log2(n + 1) * .5) * (.7 + Math.random() * .6);
      const si = S === Bt.A ? 0 : 1; if (kind === 'bomb') Bt.st2[si].bomb++; if (kind === 'missile') Bt.st2[si].msl++;
      const dmg = dmg0 * (.8 + Math.random() * .5) * (1 + Math.log2(n + 1) * .12), side = S.side, w = Bt.w, h = Bt.h;
      // đích: công trình còn sống hoặc một nhóm lính
      const alive = E.st.filter(q => q.hp > 0), foes = E.sd.filter(o => o.st !== 'dead' && o.st !== 'sit'), onB = alive.length && Math.random() < .5;
      let tx, ty, tq = null; if (onB) { tq = alive[Math.floor(Math.random() * alive.length)]; tx = tq.x + (Math.random() - .5) * 20; ty = tq.y - 10; } else if (foes.length) { const f = foes[Math.floor(Math.random() * foes.length)]; tx = f.x + (Math.random() - .5) * 30; ty = f.y; } else continue;
      const ox = k === 'jet' || k === 'air' || k === 'uav' ? (side > 0 ? -30 : w + 30) : S.base + side * (.07 + Math.random() * .06) * w, oy = k === 'jet' || k === 'air' ? h * .12 : k === 'uav' ? h * .2 : k === 'msl' ? h * .8 : h * (.55 + Math.random() * .3);
      const dist = Math.hypot(tx - ox, ty - oy), dur = k === 'laser' ? .18 : k === 'tankshell' ? Math.max(.25, dist / 900) : k === 'missile' ? Math.max(.7, dist / 420) : k === 'bomb' ? 1.0 : Math.max(.7, dist / 520);
      Bt.proj.push({ kind, x0: ox, y0: oy, x1: tx, y1: ty, t0: t, dur, dmg, tq, side, arc: kind === 'shell' ? dist * .28 : kind === 'missile' ? h * .55 : 0 });
      const ea2 = E.army || {}, pDown = E.ranged ? Math.min(.55, .2 + .04 * Math.sqrt((ea2.art || 0) + (ea2.air || 0) + (ea2.jet || 0) + (ea2.msl || 0))) : 0;   // chưa có thuốc súng (còn gậy gộc) thì không bắn nổi máy bay
      if (kind === 'bomb' && Math.random() < pDown) { Bt.proj.pop(); Bt.st2[S === Bt.A ? 0 : 1].down++; Bt.down.push({ x: side > 0 ? w * (.35 + Math.random() * .3) : w * (.35 + Math.random() * .3), y: h * .12, vx: side > 0 ? 70 : -70, vy: 20, t0: t, side, rot: 0 }); Bt.fx.push({ k: 'blast', x: side > 0 ? w * .5 : w * .5, y: h * .1, t0: t, R: 26 * sc }); }
      if (kind === 'shell' || kind === 'tankshell') Bt.fx.push({ k: 'muzzle', x: ox, y: oy - 6, t0: t });
    }
  }
  for (let i = Bt.down.length - 1; i >= 0; i--) {
    const d = Bt.down[i]; d.vy += 260 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot = Math.min(1.1, d.rot + dt * 1.1); d.vx *= .995;
    if (Math.random() < dt * 14) Bt.fx.push({ k: 'smoke', x: d.x, y: d.y, t0: t });
    if (d.y > h * (.6 + (Math.sin(d.x) + 1) * .1)) { Bt.down.splice(i, 1); Bt.fx.push({ k: 'blast', x: d.x, y: d.y, t0: t, R: 52 * sc, big: true }, { k: 'dust', x: d.x, y: d.y + 10, t0: t }); const E = d.side > 0 ? Bt.A : Bt.B; for (const o of [...Bt.A.sd, ...Bt.B.sd]) { if (o.st === 'dead') continue; const dd = Math.hypot(o.x - d.x, (o.y - d.y) * 1.5); if (dd < 60 * sc) { o.hp -= 90 * (1 - dd / (60 * sc)); btHit(Bt, o, E, E, t); } } }
  }
  for (let i = Bt.proj.length - 1; i >= 0; i--) {
    const p = Bt.proj[i]; if (t - p.t0 < p.dur) continue; Bt.proj.splice(i, 1);
    const R = Math.min(70 * sc, (10 + p.dmg * .55) * sc), E = p.side > 0 ? Bt.B : Bt.A, SELF = p.side > 0 ? Bt.A : Bt.B;
    Bt.fx.push({ k: 'blast', x: p.x1, y: p.y1, t0: t, R, big: p.dmg > 60 });
    if (p.dmg > 40) Bt.fx.push({ k: 'dust', x: p.x1, y: p.y1 + 10, t0: t });
    for (const q of E.st) if (q.hp > 0 && Math.hypot(q.x - p.x1, (q.y - 10 - p.y1) * 1.4) < R * 1.4) { q.hp -= p.dmg * .8 * (1 - Math.hypot(q.x - p.x1, q.y - p.y1) / (R * 2.2)); q.hitT = t; }
    for (const o of E.sd) { if (o.st === 'dead') continue; const d = Math.hypot(o.x - p.x1, (o.y - p.y1) * 1.5); if (d < R * 1.3) { o.hp -= p.dmg * (1 - d / (R * 1.3)) * 1.6; o.hurt = t; btHit(Bt, o, E, SELF, t); } }
  }
}
function btHit(Bt, tg, EN, SELF, t) {
  if (tg.st === 'dead') return;
  if (tg.hp <= 0) { const Sx = tg.side > 0 ? Bt.A : Bt.B; { const am = Math.min(Sx.cty.troops, Sx.wt / Sx.ks); Sx.cty.troops -= am; Sx.lastT -= am; if (Bt.W) Engine.casualty(Bt.W, Sx.cty, am); } tg.st = 'dead'; tg.dieT = t; (tg.side > 0 ? Bt.kills[0]++ : Bt.kills[1]++); Bt.fx.push({ k: 'blood', x: tg.x, y: tg.y - 4, t0: t }); }
  else if (tg.hp < 45 && tg.st !== 'retreat') { tg.st = 'retreat'; tg.cover = false; }
}

function drawBattleField(ctx, w, h, W, c, en, t, dt, sc, a, ea, flagA, flagB, frontX, pa, pb) {
  const key = c.id + ':' + en.id; let Bt = BT[key];
  if (!Bt || Bt.w !== w || Bt.h !== h) Bt = BT[key] = btMake(key, w, h, sc, c, en, a, ea);
  Bt.W = W;
  Bt.A.army = a; Bt.B.army = ea; if (!Bt.t0) Bt.t0 = t;
  btStep(Bt, Math.min(.05, dt), t, sc, frontX, pa, pb);
  // công trình hai bên
  const drawStruct = (S, flag) => {
    for (const q of S.st) {
      if (q.hp <= 0 && !q.fell) { q.fell = t; for (let k = 0; k < 5; k++) Bt.fx.push({ k: 'blast', x: q.x + (Math.random() - .5) * q.h * .6, y: q.y - q.h * (.1 + Math.random() * .5), t0: t - k * .05, R: (26 + Math.random() * 22) * sc, big: true }); Bt.fx.push({ k: 'dust', x: q.x, y: q.y, t0: t }, { k: 'dust', x: q.x - 14, y: q.y + 4, t0: t }); q.deb = Array.from({ length: 9 }, () => ({ a: Math.random() * 6.28, v: 40 + Math.random() * 70, s: 2 + Math.random() * 3 })); }
      if (q.fell && t - q.fell < 1.4) for (const d of q.deb) { const u = t - q.fell, dx = Math.cos(d.a) * d.v * u, dy = -Math.abs(Math.sin(d.a)) * d.v * u + 140 * u * u; ctx.fillStyle = '#5a4a3a'; ctx.fillRect(q.x + dx, Math.min(q.y, q.y - q.h * .4 + dy), d.s, d.s); }
      if (q.hp > 0 && q.hp < 70) { const n = q.hp < 35 ? 3 : 2; for (let k = 0; k < n; k++) { const ph = (t * .7 + k / n + q.x * .01) % 1; ctx.fillStyle = `rgba(60,60,60,${.5 * (1 - ph)})`; ctx.beginPath(); ctx.arc(q.x + (k - 1) * 8 + Math.sin(ph * 6 + k) * 5, q.y - q.h * .6 - ph * 46 * sc, (4 + ph * 9) * sc, 0, 7); ctx.fill(); } }
      const modern = typeof MODERN !== 'undefined' && MODERN, k = q.k === 'house' && modern && BSPR.house2 ? 'house2' : q.k, im = BSPR[q.hp <= 0 ? 'ruin' : k];
      if (im) { const iw = im.naturalWidth * q.h / im.naturalHeight; ctx.drawImage(im, q.x - iw / 2, q.y - q.h + q.h * .1, iw, q.h); } else { ctx.fillStyle = q.hp <= 0 ? '#444' : '#8a7a5a'; ctx.fillRect(q.x - q.h * .35, q.y - q.h * .6, q.h * .7, q.h * .6); }
      if (q.hp > 0 && q.hp < 100) { ctx.fillStyle = '#0008'; ctx.fillRect(q.x - 14, q.y - q.h - 6, 28, 3); ctx.fillStyle = q.hp > 40 ? '#4fd1a1' : '#ff6b6b'; ctx.fillRect(q.x - 14, q.y - q.h - 6, 28 * q.hp / 100, 3); }
      if (q.hp <= 0 || q.hp < 35) flamesAt(ctx, q.x, q.y - q.h * .3, t + q.x, q.hp <= 0, q.x);
      if (q.hp > 0 && (q.kind === 'bar' || q.kind === 'hosp')) { ctx.fillStyle = '#6b6f7a'; ctx.fillRect(q.x - .5, q.y - q.h - 14, 1, 12); ctx.fillStyle = flag; ctx.beginPath(); ctx.moveTo(q.x + .5, q.y - q.h - 14); ctx.lineTo(q.x + 9 + Math.sin(t * 3 + q.x) * 1.2, q.y - q.h - 11); ctx.lineTo(q.x + .5, q.y - q.h - 8); ctx.fill(); }
    }
    for (const tn of S.tents) {   // lều che chắn cho lính có súng
      const s = 15 * sc; const tim = LS[tn.big ? 'leu-chihuy' : 'leu']; if (tim) { const tw = (tn.big ? 64 : 54) * sc, th = tim.naturalHeight * tw / tim.naturalWidth; ctx.drawImage(tim, tn.x - tw / 2, tn.y - th + th * .08, tw, th); ctx.strokeStyle = flag; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(tn.x, tn.y, tw * .36, tw * .08, 0, 0, 7); ctx.stroke(); continue; }
      ctx.fillStyle = '#d8cfae'; ctx.beginPath(); ctx.moveTo(tn.x - s, tn.y); ctx.lineTo(tn.x, tn.y - s * 1.1); ctx.lineTo(tn.x + s, tn.y); ctx.fill(); ctx.fillStyle = '#3b3322'; ctx.beginPath(); ctx.moveTo(tn.x - s * .22, tn.y); ctx.lineTo(tn.x, tn.y - s * .55); ctx.lineTo(tn.x + s * .22, tn.y); ctx.fill();
      ctx.strokeStyle = flag; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tn.x - s, tn.y); ctx.lineTo(tn.x, tn.y - s * 1.1); ctx.lineTo(tn.x + s, tn.y); ctx.stroke();
    }
  };
  drawStruct(Bt.A, flagA); drawStruct(Bt.B, flagB);
  // lính xếp theo chiều sâu để người ở sau bị che
  const all = [...Bt.A.sd.map(s => [s, flagA]), ...Bt.B.sd.map(s => [s, flagB])].sort((p, q) => (p[0].st === 'dead' ? -1 : 0) - (q[0].st === 'dead' ? -1 : 0) || p[0].y - q[0].y);
  const kz = LS['ls-chay'] ? Math.max(1, sc) : Math.max(1.3, 1.6 * sc); for (const [s, col] of all) { ctx.save(); ctx.translate(s.x, s.y); ctx.scale(kz, kz); ctx.translate(-s.x, -s.y); btSoldier(ctx, s, t, col, sc); ctx.restore(); }
  // đường đạn: vệt sáng bay từ nòng súng tới mục tiêu
  for (const b of Bt.shots) { const u = Math.min(1, (t - b.t0) / b.dur), x = b.x0 + (b.x1 - b.x0) * u, y = b.y0 + (b.y1 - b.y0) * u, x2 = b.x0 + (b.x1 - b.x0) * Math.max(0, u - .22), y2 = b.y0 + (b.y1 - b.y0) * Math.max(0, u - .22); ctx.strokeStyle = 'rgba(255,230,140,.95)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x, y); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 2); }
  for (const p of Bt.proj) {
    const u = Math.min(1, (t - p.t0) / p.dur), x = p.x0 + (p.x1 - p.x0) * u, y = p.y0 + (p.y1 - p.y0) * u - Math.sin(u * Math.PI) * p.arc;
    const bx = p.x0 + (p.x1 - p.x0) * Math.max(0, u - .12), by = p.y0 + (p.y1 - p.y0) * Math.max(0, u - .12) - Math.sin(Math.max(0, u - .12) * Math.PI) * p.arc;
    if (p.kind === 'laser') { ctx.strokeStyle = 'rgba(255,70,70,.95)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x0, p.y0); ctx.lineTo(x, y); ctx.stroke(); }
    else if (p.kind === 'bomb') {   // máy bay lướt ngang, thả bom rơi xuống
      const jx = p.x0 + (p.x1 - p.x0) * u / .55, jy = p.y0; { const jm = typeof SPR !== 'undefined' ? SPR.jet : null, fl = p.x1 < p.x0; if (jm) { const wd = 46 * sc, hg = jm.naturalHeight * wd / jm.naturalWidth; ctx.save(); ctx.translate(jx, jy); if (fl) ctx.scale(-1, 1); ctx.drawImage(jm, -wd / 2, -hg / 2, wd, hg); ctx.restore(); } else { ctx.fillStyle = '#9aa3b2'; ctx.fillRect(jx - 12, jy - 3, 24, 5); ctx.fillRect(jx - 4, jy - 8, 8, 14); } ctx.fillStyle = p.side > 0 ? 'rgba(80,200,120,.9)' : 'rgba(230,80,80,.9)'; ctx.fillRect(jx - 3, jy - 12, 6, 2); }
      if (u > .55) { const f2 = (u - .55) / .45, by2 = p.y0 + (p.y1 - p.y0) * f2 * f2; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x1, p.y0); ctx.lineTo(p.x1, by2); ctx.stroke();
      ctx.fillStyle = '#222'; ctx.fillRect(p.x1 - 2, by2 - 3, 4, 7); ctx.fillStyle = '#d33'; ctx.fillRect(p.x1 - 2, by2 + 2, 4, 2); }
    } else {
      const tr = p.kind === 'missile' ? 'rgba(255,255,255,.7)' : 'rgba(255,210,120,.85)'; ctx.strokeStyle = tr; ctx.lineWidth = p.kind === 'missile' ? 3 : 2; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = p.kind === 'missile' ? '#e8e8ea' : '#2a2a2a'; ctx.beginPath(); ctx.arc(x, y, p.kind === 'missile' ? 3 : 2.5, 0, 7); ctx.fill();
      if (p.kind === 'missile') { ctx.fillStyle = 'rgba(255,150,60,.9)'; ctx.beginPath(); ctx.arc(bx, by, 3, 0, 7); ctx.fill(); }
    }
  }
  for (const d of Bt.down) {
    const im = typeof SPR !== 'undefined' ? SPR.jet : null; ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot * (d.vx > 0 ? 1 : -1)); if (d.vx < 0) ctx.scale(-1, 1);
    if (im) { const wd = 44 * sc, hg = im.naturalHeight * wd / im.naturalWidth; ctx.drawImage(im, -wd / 2, -hg / 2, wd, hg); } else { ctx.fillStyle = '#9aa3b2'; ctx.fillRect(-14, -3, 28, 6); ctx.fillRect(-4, -9, 8, 18); }
    ctx.restore(); flamesAt(ctx, d.x - Math.sign(d.vx) * 8, d.y, t * 2 + d.x, true, d.x);
  }
  for (const f of Bt.fx) { const u = (t - f.t0) / 1.2; if (f.k === 'blast') { const R = f.R || 30 * sc; blast(ctx, f.x, f.y, Math.min(1, u * 1.6), R); if (u < .25) { ctx.fillStyle = `rgba(255,240,200,${.7 - u * 2.8})`; ctx.beginPath(); ctx.arc(f.x, f.y, R * (.5 + u * 3), 0, 7); ctx.fill(); } if (f.big && u < .5) { ctx.strokeStyle = `rgba(255,255,255,${.6 - u * 1.2})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(f.x, f.y, R * (.6 + u * 4), 0, 7); ctx.stroke(); } } else if (f.k === 'smoke') { ctx.fillStyle = `rgba(40,40,44,${.55 - u * .55})`; ctx.beginPath(); ctx.arc(f.x, f.y - u * 14, 4 + u * 11, 0, 7); ctx.fill(); } else if (f.k === 'muzzle') { ctx.fillStyle = `rgba(255,220,120,${.9 - u * 4})`; ctx.beginPath(); ctx.arc(f.x, f.y, Math.max(.1, 7 * sc * (1 - u * 2)), 0, 7); ctx.fill(); } else if (f.k === 'spark') { ctx.fillStyle = `rgba(255,${180 + 60 * u | 0},90,${1 - u * 2.2})`; for (let i = 0; i < 5; i++) ctx.fillRect(f.x + (hr(i, f.t0 * 9, 1) - .5) * 14 * u * 3, f.y + (hr(i, f.t0 * 9, 2) - .5) * 14 * u * 3 - u * 6, 2, 2); } else if (f.k === 'dust') { ctx.fillStyle = `rgba(190,170,130,${.5 - u * .6})`; ctx.beginPath(); ctx.arc(f.x, f.y - u * 6, 3 + u * 6, 0, 7); ctx.fill(); } else if (f.k === 'blood' && u < .5) { ctx.fillStyle = `rgba(180,30,40,${.6 - u})`; ctx.fillRect(f.x - 1, f.y - u * 8, 2, 2); } }
  // bảng thống kê chiến trường
  const cnt = (S) => { let al = 0, wd = 0, dd = 0; for (const s of S.sd) { if (s.st === 'dead') dd++; else if (s.st === 'sit' || s.st === 'retreat') wd++; else al++; } return [al, wd, dd]; };
  const ca = cnt(Bt.A), cb = cnt(Bt.B);
  ctx.font = `${11 * sc}px "Segoe UI"`; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000b'; ctx.lineWidth = 3;
  const la = `Ta: ${ca[0]} chiến đấu · ${ca[1]} bị thương · ${Bt.kills[0]} tử trận · ${Bt.A.res || 0} dự bị`, lb = `${en.name}: ${cb[0]} chiến đấu · ${cb[1]} bị thương · ${Bt.kills[1]} tử trận · ${Bt.B.res || 0} dự bị`;
  const ar = (S, i) => { const q = S.army || {}; return `✈ ${(q.jet || 0) + (q.air || 0)} máy bay (${Bt.st2[i].bomb} lượt ném bom, ${Bt.st2[i].down} bị bắn rơi) · 🚀 ${q.msl || 0} tên lửa (${Bt.st2[i].msl} đã phóng) · UAV ${q.uav || 0}`; };
  const la2 = ar(Bt.A, 0), lb2 = ar(Bt.B, 1); ctx.font = `${10 * sc}px "Segoe UI"`; ctx.textAlign = 'left'; ctx.strokeText(la2, 14, h - 24); ctx.fillText(la2, 14, h - 24); ctx.textAlign = 'right'; ctx.strokeText(lb2, w - 14, h - 24); ctx.fillText(lb2, w - 14, h - 24); ctx.font = `${11 * sc}px "Segoe UI"`; ctx.textAlign = 'left';
  ctx.strokeText(la, 14, h - 10); ctx.fillText(la, 14, h - 10); ctx.textAlign = 'right'; ctx.strokeText(lb, w - 14, h - 10); ctx.fillText(lb, w - 14, h - 10); ctx.textAlign = 'left';
  if (Bt.over) { const lose = Bt.over === 'A' ? c.name : en.name, wn = Bt.over === 'A' ? en.name : c.name; ctx.save(); ctx.textAlign = 'center'; ctx.font = `800 ${26 * sc}px "Segoe UI"`; ctx.lineWidth = 5; ctx.strokeStyle = '#000c'; ctx.fillStyle = Bt.over === 'A' ? '#ff6b6b' : '#4fd1a1'; const m1 = Bt.over === 'A' ? `💀 ${lose} HẾT LÍNH, HẾT VŨ KHÍ — THUA TRẬN` : `🏆 ${wn} THẮNG — ${lose} hết lính và vũ khí`; ctx.strokeText(m1, w / 2, h * .3); ctx.fillText(m1, w / 2, h * .3); ctx.restore(); }
}
