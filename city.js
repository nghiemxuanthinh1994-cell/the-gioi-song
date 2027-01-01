/* city.js — cảnh thành phố đẳng cự (isometric) và khu quân sự */
'use strict';
let CN = 27, CC = 13;
const TW = 64, TH = 32;
const hr = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + (c || 0) * 74.7) * 43758.5453; return s - Math.floor(s); };
const isRoad = (x, y) => x % 5 === 3 || y % 5 === 3;
const isoP = (gx, gy) => [(gx - gy) * TW / 2, (gx + gy) * TH / 2];
const BH = { house: 14, farm: 3, mine: 12, factory: 22, market: 13, school: 22, hospital: 22, lab: 18, infra: 9, barracks: 12, milhosp: 16, arsenal: 18, range: 6, matlab: 16, stadium: 16, airport: 10 };
const lay = {};

function layoutFor(id) {
  const key = id + ':' + CN; if (lay[key]) return lay[key];
  const cr = 4 + (CN - 27) * .2;   // bán kính khu lõi (nhà ở, chợ, trường, viện...) nở theo kích cỡ lưới
  const L = { house: [], farm: [], mine: [], factory: [], barracks: [], milhosp: [], market: [], school: [], hospital: [], lab: [], infra: [], arsenal: [], range: [], matlab: [], stadium: [], airport: [] }, core = [];
  for (let y = 0; y < CN; y++) for (let x = 0; x < CN; x++) {
    if (isRoad(x, y)) continue;
    const dx = x - CC, dy = y - CC, d = Math.hypot(dx, dy), a = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, j = hr(x, y, id) * 1.6;
    let ty = null;
    if (d >= cr - .5 && (a >= 300 || a < 60)) ty = 'farm';
    else if (d >= cr + 1.5 && a >= 150 && a < 240) ty = 'mine';
    else if (d >= cr + .5 && a >= 60 && a < 130) ty = 'factory';
    else if (d >= cr + 4.5 && a >= 240 && a < 300) ty = a < 262 ? 'arsenal' : a < 280 ? 'range' : 'matlab';
    else if (d >= cr + 1 && a >= 285 && a < 300) ty = 'milhosp';
    else if (d >= cr + 1 && a >= 240 && a < 300) ty = 'barracks';
    else if (d >= cr + 3 && a >= 130 && a < 150) ty = 'airport';
    if (ty) L[ty].push([x, y, d + j]); else core.push([x, y, d + j]);
  }
  const pat = ['house', 'house', 'market', 'house', 'school', 'house', 'infra', 'house', 'hospital', 'house', 'market', 'house', 'lab', 'house', 'house', 'stadium'];
  core.sort((p, q) => p[2] - q[2]);
  core.forEach((t, i) => L[pat[i % pat.length]].push(t));
  for (const k in L) L[k].sort((p, q) => p[2] - q[2]);
  const occupiedAll = new Set(); for (const k in L) for (const t of L[k]) occupiedAll.add(t[0] + t[1] * CN);
  return lay[key] = { L, all: occupiedAll };
}
const slot = (lo, ty, i) => { const l = lo.L[ty]; if (!l.length) return null; const t = l[i % l.length]; return { gx: t[0], gy: t[1], lv: Math.floor(i / l.length) }; };

function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function shade(h, f) { const c = hexRgb(h); return `rgb(${Math.min(255, c[0] * f) | 0},${Math.min(255, c[1] * f) | 0},${Math.min(255, c[2] * f) | 0})`; }
function poly(ctx, pts, fill, stroke) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}
const up = (p, h) => [p[0], p[1] - h];
function corners(gx, gy, ins) { return [isoP(gx + ins, gy + ins), isoP(gx + 1 - ins, gy + ins), isoP(gx + 1 - ins, gy + 1 - ins), isoP(gx + ins, gy + 1 - ins)]; }
function box(ctx, gx, gy, h, base, ins, z0) {
  ins = ins == null ? .12 : ins; z0 = z0 || 0;
  const [a, b, c, d] = corners(gx, gy, ins);
  poly(ctx, [up(d, z0), up(c, z0), up(c, z0 + h), up(d, z0 + h)], shade(base, .78));
  poly(ctx, [up(c, z0), up(b, z0), up(b, z0 + h), up(c, z0 + h)], shade(base, .6));
  poly(ctx, [up(a, z0 + h), up(b, z0 + h), up(c, z0 + h), up(d, z0 + h)], shade(base, 1.05));
  return { a, b, c, d, top: z0 + h };
}
function roof(ctx, bx, rh, col, gable) {
  const A = up(bx.a, bx.top), B = up(bx.b, bx.top), C = up(bx.c, bx.top), D = up(bx.d, bx.top);
  const R1 = [(A[0] + D[0]) / 2, (A[1] + D[1]) / 2 - rh], R2 = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2 - rh];
  poly(ctx, [A, B, R2, R1], shade(col, .7)); poly(ctx, [D, C, R2, R1], shade(col, 1)); poly(ctx, [B, C, R2], gable || shade(col, .8));
}
// Đường hẹp hơn ô nhà: chỉ chiếm giữa ô (bề ngang 0,4 ô), dọc theo hướng đường
function roadStrip(ctx, x, y, col) {
  const rx = x % 5 === 3, ry = y % 5 === 3, a = .3, b = .7;
  if (rx) poly(ctx, [isoP(x + a, y), isoP(x + b, y), isoP(x + b, y + 1), isoP(x + a, y + 1)], col);
  if (ry) poly(ctx, [isoP(x, y + a), isoP(x + 1, y + a), isoP(x + 1, y + b), isoP(x, y + b)], col);
}
function diamond(ctx, gx, gy, fill, ins) { poly(ctx, corners(gx, gy, ins || 0), fill); }
const eraOf = c => { const n = Object.keys(c.tech.have).length; return n >= 12 ? 2 : n >= 6 ? 1 : 0; };

/* ───── vẽ từng loại công trình ───── */
// Ảnh công trình vẽ bằng Gemini (sprites/<loại>.png, nền trong suốt, đáy ảnh = góc dưới của ô đất)
const BSPR = {}, BSPR_LIST = ['house', 'farm', 'mine', 'factory', 'market', 'school', 'hospital', 'lab', 'infra', 'barracks', 'milhosp', 'arsenal', 'range', 'matlab', 'stadium', 'airport', 'palace', 'park', 'port', 'site1', 'site2', 'site3', 'ruin', 'fire', 'lot', 'house2', 'farm2', 'mine2', 'factory2', 'market2', 'school2'];
const RSPR = {};   // cơ sở bãi thử (Gemini), đặt thẳng trên mặt đất
if (typeof Image !== 'undefined') for (const k of ['bai-ham', 'bai-giandai', 'bai-radar', 'bai-thap', 'bai-nha', 'bai-bon', 'muc-nha1', 'muc-nha2', 'muc-dung', 'muc-ho', 'muc-xe', 'muc-bia']) { const im = new Image(); im.onload = () => { RSPR[k] = im; }; im.src = 'sprites/' + k + '.png?v=1'; }
function rspr(ctx, k, x, y, h, a) {   // vẽ ảnh đặt chân tại (x,y)
  const im = RSPR[k]; if (!im) return false; const w = im.naturalWidth * h / im.naturalHeight; if (a != null) ctx.globalAlpha = a; ctx.drawImage(im, x - w / 2, y - h, w, h); ctx.globalAlpha = 1; return true;
}
let MODERN = false;   // từ năm 15 trở đi dùng ảnh công trình hiện đại
if (typeof Image !== 'undefined') for (const k of BSPR_LIST) { const im = new Image(); im.onload = () => { BSPR[k] = im; }; im.src = 'sprites/' + k + '.png?v=5'; }
function drawBSprite(ctx, it, key) {
  const kk = key || it.ty, im = (MODERN && !key && BSPR[kk + '2']) || BSPR[kk]; if (!im) return false;
  const w = TW * .98 * (1 + .07 * Math.min(it.lv, 3)), h = im.height * w / im.width, p = isoP(it.gx + .5, it.gy + .5), by = isoP(it.gx + 1, it.gy + 1)[1] + 5;
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, p[0] - w / 2, by - h, w, h); return true;
}
function drawBuilding(ctx, it, st) {
  const { gx, gy, ty, lv } = it, era = st.era, tm = st.t, f = 1 + .55 * lv;
  if (it.ruin && BSPR[it.ruin]) { drawBSprite(ctx, it, it.ruin); return; }
  if (drawBSprite(ctx, it)) return;
  switch (ty) {
    case 'house': {
      const pal = [['#d9c7a0', '#b08a3e'], ['#f0e7d3', '#b5483a'], ['#c9ced6', '#6d7683']][era], h = (era === 2 ? 20 : 12) * f;
      const bx = box(ctx, gx, gy, h, pal[0], .14);
      if (era < 2) roof(ctx, bx, 8, pal[1]); else { poly(ctx, [up(bx.a, h + 1), up(bx.b, h + 1), up(bx.c, h + 1), up(bx.d, h + 1)], pal[1]); }
      const m = up([(bx.c[0] + bx.b[0]) / 2, (bx.c[1] + bx.b[1]) / 2], h * .45); ctx.fillStyle = '#3a4a63'; ctx.fillRect(m[0] - 2, m[1] - 3, 4, 5);
      break;
    }
    case 'farm': {
      diamond(ctx, gx, gy, '#7e5e34', .03);
      for (let i = 0; i < 4; i++) { const p = isoP(gx + .15, gy + .2 + i * .2), q = isoP(gx + .85, gy + .2 + i * .2); ctx.strokeStyle = ['#5fa23a', '#74b843'][i & 1]; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
      if (era > 0) { const p = isoP(gx + .5, gy + .5); ctx.fillStyle = '#d9d2c0'; ctx.fillRect(p[0] - 3, p[1] - 4, 7, 3); }
      if (lv > 0) { const bx = box(ctx, gx, gy, 10, '#a3412f', .3); roof(ctx, bx, 5, '#6b2b20'); }
      break;
    }
    case 'mine': {
      const [a, b, c, d] = corners(gx, gy, .05), pk = up(isoP(gx + .5, gy + .5), 16 * f);
      poly(ctx, [a, b, pk], '#6e675b'); poly(ctx, [a, d, pk], '#857c6c'); poly(ctx, [d, c, pk], '#5a5448'); poly(ctx, [c, b, pk], '#4c473d');
      const m = isoP(gx + .5, gy + .85); poly(ctx, [[m[0] - 6, m[1]], [m[0] + 6, m[1]], [m[0] + 5, m[1] - 8], [m[0] - 5, m[1] - 8]], '#1b1710');
      if (era > 0) box(ctx, gx - .22, gy + .1, 26, '#7d6a4a', .38);
      break;
    }
    case 'factory': {
      const bx = box(ctx, gx, gy, 20 * f, era === 2 ? '#8aa1b8' : '#a0715a', .08);
      box(ctx, gx + .3, gy - .3, 22 * f, '#6a6a72', .36, 20 * f - 2);
      const top = 20 * f + 22 * f, p = isoP(gx + .8, gy + .2);
      for (let k = 0; k < 3; k++) { const u = (tm * .5 + k / 3) % 1; ctx.fillStyle = `rgba(230,230,235,${.55 * (1 - u)})`; ctx.beginPath(); ctx.arc(p[0] + u * 10, p[1] - top - u * 30, 3 + u * 6, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#ffe9a0'; const w = up([(bx.c[0] + bx.b[0]) / 2, (bx.c[1] + bx.b[1]) / 2], 8 * f); ctx.fillRect(w[0] - 3, w[1], 6, 3);
      break;
    }
    case 'market': {
      const h = 11 * f, bx = box(ctx, gx, gy, h, '#e9dcc0', .1);
      for (let i = 0; i < 5; i++) {
        const t0 = i / 5, t1 = (i + 1) / 5, P = (t) => [bx.c[0] + (bx.b[0] - bx.c[0]) * t, bx.c[1] + (bx.b[1] - bx.c[1]) * t];
        const p0 = P(t0), p1 = P(t1);
        poly(ctx, [up(p0, h * .55), up(p1, h * .55), up(p1, h * .98), up(p0, h * .98)], i % 2 ? '#f5f1e6' : '#d04b3b');
      }
      break;
    }
    case 'school': {
      const h = 20 * f, bx = box(ctx, gx, gy, h, '#e8c15a', .1); roof(ctx, bx, 5, '#9c3d2e');
      const p = up(isoP(gx + .5, gy + .5), h + 8); ctx.strokeStyle = '#333'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] - 14); ctx.stroke();
      ctx.fillStyle = st.flag; ctx.fillRect(p[0], p[1] - 14, 9 + Math.sin(tm * 4) * 1.2, 5);
      break;
    }
    case 'hospital': {
      const h = 21 * f, bx = box(ctx, gx, gy, h, '#f2f4f7', .1);
      const m = up([(bx.c[0] + bx.b[0]) / 2, (bx.c[1] + bx.b[1]) / 2], h * .55); ctx.fillStyle = '#d93a3a'; ctx.fillRect(m[0] - 5, m[1] - 1.5, 10, 3); ctx.fillRect(m[0] - 1.5, m[1] - 5, 3, 10);
      break;
    }
    case 'lab': {
      const h = 14 * f, bx = box(ctx, gx, gy, h, '#b8c3d6', .1), p = up(isoP(gx + .5, gy + .5), h);
      const g = ctx.createRadialGradient(p[0] - 3, p[1] - 8, 1, p[0], p[1] - 5, 14); g.addColorStop(0, '#d8f0ff'); g.addColorStop(1, '#4a90d9');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p[0], p[1] - 3, 13, 9, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = `rgba(120,220,255,${.4 + .3 * Math.sin(tm * 3)})`; ctx.beginPath(); ctx.ellipse(p[0], p[1] - 3, 15, 11, 0, Math.PI, 0); ctx.stroke();
      break;
    }
    case 'infra': {
      const bx = box(ctx, gx, gy, 8 * f, '#b08a58', .07); roof(ctx, bx, 3, '#7a5a38');
      const u = (tm * .3 + gx * .13) % 1, p = isoP(gx + .5 + (u - .5) * .6, gy + 1.1); ctx.fillStyle = '#d6d6d6'; ctx.fillRect(p[0] - 4, p[1] - 4, 8, 4); ctx.fillStyle = '#2a6fb5'; ctx.fillRect(p[0] + 1, p[1] - 6, 4, 2);
      break;
    }
    case 'arsenal': {
      const h = 14 * f, bx = box(ctx, gx, gy, h, '#7d7f86', .08); roof(ctx, bx, 3, '#4b4d52');
      const p = up(isoP(gx + .7, gy + .3), h + 4); ctx.fillStyle = '#333'; ctx.fillRect(p[0] - 2, p[1] - 12, 4, 12);
      ctx.fillStyle = `rgba(210,210,215,${.5 + .3 * Math.sin(tm * 2 + gx)})`; ctx.beginPath(); ctx.arc(p[0] + Math.sin(tm + gy) * 2, p[1] - 15 - (tm * 8 % 8), 3.5, 0, 7); ctx.fill();
      break;
    }
    case 'range': {
      const c0 = isoP(gx + .5, gy + .5); ctx.fillStyle = '#9a7b4c'; ctx.beginPath(); ctx.ellipse(c0[0], c0[1], 24, 12, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#d9d1c0'; ctx.lineWidth = 1.5; for (const r of [8, 15]) { ctx.beginPath(); ctx.ellipse(c0[0], c0[1], r * 1.5, r * .75, 0, 0, 7); ctx.stroke(); }
      ctx.fillStyle = '#c0392b'; ctx.fillRect(c0[0] - 2, c0[1] - 9, 4, 9); ctx.fillStyle = '#fff'; ctx.fillRect(c0[0] - 2, c0[1] - 5, 4, 2);
      break;
    }
    case 'matlab': {
      const h = 12 * f, bx = box(ctx, gx, gy, h, '#6a8a6a', .1), p = up(isoP(gx + .5, gy + .5), h);
      ctx.fillStyle = '#8fe86d'; ctx.beginPath(); ctx.arc(p[0], p[1] - 4, 6, 0, 7); ctx.fill();
      ctx.strokeStyle = `rgba(150,255,120,${.4 + .4 * Math.sin(tm * 4)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1] - 4, 10, 0, 7); ctx.stroke();
      break;
    }
    case 'milhosp': {
      const h = 14 * f, bx = box(ctx, gx, gy, h, '#7d8f5a', .1); roof(ctx, bx, 5, '#e8ece0'); const p = up(isoP(gx + .5, gy + .5), h);
      ctx.fillStyle = '#d33'; ctx.fillRect(p[0] - 1.5, p[1] - 9, 3, 9); ctx.fillRect(p[0] - 4.5, p[1] - 6, 9, 3);
      break;
    }
    case 'barracks': {
      const h = 10 * f, bx = box(ctx, gx, gy, h, '#6b7a3a', .1); roof(ctx, bx, 5, '#4d5a28');
      const p = up(isoP(gx + .5, gy + .5), h + 6); ctx.strokeStyle = '#333'; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] - 14); ctx.stroke();
      ctx.fillStyle = st.flag; ctx.fillRect(p[0], p[1] - 14, 9 + Math.sin(tm * 4 + gx) * 1.2, 5);
      break;
    }
  }
}
// Hiệu ứng lửa, khói, nổ (t = giờ animation)
function flames(ctx, gx, gy, t, big) { const p = isoP(gx + .5, gy + .5); flamesAt(ctx, p[0], p[1], t, big, gx * 7 + gy); }
function flamesAt(ctx, px, py, t, big, sd) {
  const p = [px, py], gx = sd, gy = 1, n = big ? 7 : 4;
  for (let i = 0; i < n; i++) {
    const ph = (t * (1.6 + i * .25) + i * .37) % 1, x = p[0] + (hr(gx, gy, i + 3) - .5) * 38, y = p[1] - 6 - ph * (big ? 38 : 24), r = (big ? 9 : 6) * (1 - ph * .7);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,240,150,${.95 - ph * .6})`); g.addColorStop(.5, `rgba(255,120,30,${.8 - ph * .6})`); g.addColorStop(1, 'rgba(200,30,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  for (let i = 0; i < 3; i++) { const ph = (t * .5 + i * .33 + hr(gx, gy, 9)) % 1, x = p[0] + Math.sin(t + i) * 6, y = p[1] - 24 - ph * 46; ctx.fillStyle = `rgba(40,40,45,${.5 * (1 - ph)})`; ctx.beginPath(); ctx.arc(x, y, 6 + ph * 12, 0, 7); ctx.fill(); }
}
function blast(ctx, x, y, ph, R) {   // ph 0..1
  if (ph < 0 || ph > 1) return; const r = R * (.25 + ph * .9), a = 1 - ph;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,220,${a})`); g.addColorStop(.3, `rgba(255,190,60,${a * .95})`); g.addColorStop(.7, `rgba(230,70,20,${a * .7})`); g.addColorStop(1, 'rgba(60,20,10,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = `rgba(255,230,170,${a * .8})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r * 1.25, 0, 7); ctx.stroke();
  for (let k = 0; k < 8; k++) { const ang = k * .785 + ph, d = r * (.8 + ph * 1.1); ctx.fillStyle = `rgba(255,200,90,${a})`; ctx.fillRect(x + Math.cos(ang) * d, y + Math.sin(ang) * d - ph * 10, 2.5, 2.5); }
}
function siteBar(ctx, it) {   // thanh tiến độ gọn cho màn hình nhỏ: thanh mảnh + một dòng chữ
  const p = isoP(it.gx + .5, it.gy + .5), w = 30, x = p[0] - w / 2, y = p[1] - 40, pr = Math.max(0, Math.min(1, it.prog)), col = it.urg ? '#ffb347' : '#4fd1a1';
  ctx.fillStyle = '#000c'; ctx.fillRect(x - 1, y - 1, w + 2, 5); ctx.fillStyle = col; ctx.fillRect(x, y, w * pr, 3);
  ctx.textAlign = 'center'; ctx.font = '700 6px "Segoe UI"'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.6; ctx.fillStyle = '#fff';
  const s = Math.round(pr * 100) + '% · ' + (it.left != null ? it.left + 'n' : '') + (it.crew ? ' 👷' + it.crew : ''); ctx.strokeText(s, p[0], y - 2); ctx.fillText(s, p[0], y - 2);
}
function siteWorkers(ctx, it, st) {   // thợ xây pixel đi lại, đóng búa, khuân vật liệu quanh công trường
  const n = Math.max(3, Math.min(12, (it.crew || 3) + 2)), t = st.t;
  for (let i = 0; i < n; i++) {
    const sd = hr(it.gx * 7 + i, it.gy * 3, 21), ph = t * (.5 + sd * .5) + sd * 20, ang = ph + i * 2.4, rad = .28 + .42 * (.5 + .5 * Math.sin(ph * .7 + i));
    const wx = it.gx + .5 + Math.cos(ang) * rad, wy = it.gy + .5 + Math.sin(ang) * rad * .9, p = isoP(wx, wy), hit = Math.sin(t * 8 + i * 3) > .3, work = i % 3 === 0;
    const x = Math.round(p[0]), y = Math.round(p[1]);
    ctx.fillStyle = '#0005'; ctx.fillRect(x - 2, y, 5, 1);
    ctx.fillStyle = '#2a2f3c'; ctx.fillRect(x - 1, y - 3, 1, 3); ctx.fillRect(x + 1, y - 3, 1, 3 - (hit ? 0 : 1));
    ctx.fillStyle = i % 2 ? '#e8742a' : '#2f6fd6'; ctx.fillRect(x - 1, y - 7, 3, 4);                      // áo thợ
    ctx.fillStyle = '#f0c8a0'; ctx.fillRect(x - 1, y - 10, 3, 3);
    ctx.fillStyle = '#ffd23a'; ctx.fillRect(x - 2, y - 11, 5, 2);                                         // mũ bảo hộ vàng
    if (work) { ctx.fillStyle = '#7a5230'; ctx.fillRect(x + 2, y - (hit ? 9 : 6), 1, 4); ctx.fillStyle = '#aaa'; ctx.fillRect(x + 1, y - (hit ? 10 : 7), 3, 1); if (hit) { ctx.fillStyle = '#ffe9a0'; ctx.fillRect(x + 4, y - 5, 1, 1); } }
    else { ctx.fillStyle = '#b08850'; ctx.fillRect(x - 3, y - 6, 2, 2); }                                  // ôm vật liệu
  }
  // xe cẩu nhỏ / thùng vật liệu và bụi khi đang thi công
  const p = isoP(it.gx + .5, it.gy + .5); ctx.fillStyle = 'rgba(200,180,140,' + (.18 + .1 * Math.sin(t * 5)) + ')'; ctx.beginPath(); ctx.arc(p[0] + Math.sin(t * 2) * 6, p[1] - 3 - (t * 6 % 8), 4, 0, 7); ctx.fill();
}
function drawSite(ctx, it, st) {
  { const k = it.prog < .34 ? 'site1' : it.prog < .67 ? 'site2' : 'site3'; if (BSPR[k]) { drawBSprite(ctx, { gx: it.gx, gy: it.gy, lv: 0 }, k); siteWorkers(ctx, it, st); siteBar(ctx, it); return; } }
  const { gx, gy, ty } = it, H = (BH[ty] || 12) + 6, prog = Math.max(.04, Math.min(1, it.prog));
  diamond(ctx, gx, gy, '#a69072', .04);
  if (ty !== 'farm') {
    ctx.globalAlpha = .9; box(ctx, gx, gy, Math.max(2, H * prog), '#d8c9a0', .16); ctx.globalAlpha = 1;
    const [a, b, c, d] = corners(gx, gy, .08); ctx.strokeStyle = '#c9902a'; ctx.lineWidth = 1.3;
    for (const p of [b, c, d]) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] - H); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(d[0], d[1] - H); ctx.lineTo(c[0], c[1] - H); ctx.lineTo(b[0], b[1] - H); ctx.stroke();
  } else { const p = isoP(gx + .5, gy + .5); ctx.strokeStyle = '#5a3f1e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p[0] - 14, p[1]); ctx.lineTo(p[0] + 14, p[1]); ctx.stroke(); }
  siteWorkers(ctx, it, st); siteBar(ctx, it);
}
function drawTree(ctx, gx, gy, k) {
  const p = isoP(gx + .3 + hr(gx, gy, 5) * .4, gy + .3 + hr(gx, gy, 6) * .4), s = .8 + k * .6;
  ctx.fillStyle = '#5b3d22'; ctx.fillRect(p[0] - 1.2, p[1] - 6 * s, 2.4, 6 * s);
  ctx.fillStyle = k > .5 ? '#2f7a3a' : '#3d9248'; ctx.beginPath(); ctx.arc(p[0], p[1] - 9 * s, 6 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffffff18'; ctx.beginPath(); ctx.arc(p[0] - 2 * s, p[1] - 11 * s, 3 * s, 0, 7); ctx.fill();
}

/* ───── cảnh thành phố ───── */
const agentsMap = {}, sizeCache = {};
// Lưới đất của thành phố nở dần theo số công trình, không giới hạn cứng (27 → 107 ô mỗi cạnh, quá nữa thì công trình nâng tầng)
function setSize(city) {
  const nb = Object.values(city.b).reduce((s, v) => s + v, 0) + city.q.length, sc = sizeCache[city.id];
  if (sc && sc.nb === nb) { CN = sc.N; CC = (CN - 1) / 2; return; }
  const prev = sc ? sc.N : 0; let N = 27;
  for (; N <= 107; N += 10) {
    CN = N; CC = (N - 1) / 2; const lo = layoutFor(city.id); let ok = true;
    for (const ty in lo.L) { const n = (city.b[ty] || 0) + city.q.filter(q => q.ty === ty).length; if (n > Math.max(1, lo.L[ty].length) * 3) { ok = false; break; } }
    if (ok) break;
  }
  N = Math.min(N, 107); CN = N; CC = (N - 1) / 2; sizeCache[city.id] = { nb, N };
  if (prev && prev !== N) delete agentsMap[city.id];
}
function cityExtent(city) {
  setSize(city);
  const lo = layoutFor(city.id); let maxD = 3, total = 0;
  const upd = (ty, n) => { for (let i = 0; i < n; i++) { const s = slot(lo, ty, i); if (s) { maxD = Math.max(maxD, Math.hypot(s.gx - CC, s.gy - CC)); } total++; } };
  for (const ty in city.b) upd(ty, Math.min(city.b[ty], 1500));
  for (const q of city.q) { const s = slot(lo, q.ty, city.b[q.ty] + 0); if (s) maxD = Math.max(maxD, Math.hypot(s.gx - CC, s.gy - CC)); }
  return { maxD, total };
}
function fitCam(city, w, h, dpr) {
  const ex = cityExtent(city), r = Math.max(3.6, ex.maxD + 2.2), c0 = isoP(CC + .5, CC + .5);
  const bw = 2 * r * TW + 60, bh = 2 * r * TH + 110;
  return { x: c0[0], y: c0[1] - 12, z: Math.max(.05, Math.min(3.2, Math.min(w / bw, h / bh))) };
}
// ── người pixel, xe cộ, tàu điện, đèn đường, hiệu ứng công trình quốc gia ──
const vehMap = {};
const TRM = {}; if (typeof Image !== 'undefined') for (const n of ['td-a', 'td-b', 'td2-a', 'td2-b', 'tdco-a', 'tdco-b', 'ga-cho', 'ga-ngam']) { const im = new Image(); im.onload = () => { TRM[n] = im; }; im.src = 'sprites/' + n + '.png?v=1'; }
function pixPerson(ctx, x, y, c, t, sd, sp) {   // người vẽ bằng từng điểm ảnh, tay chân đung đưa khi đi
  const ph = Math.sin(t * 9 * sp + sd * 6), hue = c * 360, col = `hsl(${hue},55%,52%)`, col2 = `hsl(${hue},45%,32%)`, skin = hr(sd, 1, 5) < .5 ? '#f0c8a0' : '#c89468';
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = '#0005'; ctx.fillRect(x - 2, y, 5, 1);
  ctx.fillStyle = '#2a2f3c'; ctx.fillRect(x - 1, y - 3, 1, 3 + (ph > 0 ? 0 : -1)); ctx.fillRect(x + 1, y - 3, 1, 3 + (ph > 0 ? -1 : 0));   // chân
  ctx.fillStyle = col; ctx.fillRect(x - 1, y - 7, 3, 4);                                                                               // thân
  ctx.fillStyle = col2; ctx.fillRect(x - 2, y - 6 + (ph > 0 ? 1 : 0), 1, 3); ctx.fillRect(x + 2, y - 6 + (ph > 0 ? 0 : 1), 1, 3);      // tay
  ctx.fillStyle = skin; ctx.fillRect(x - 1, y - 10, 3, 3); ctx.fillStyle = hr(sd, 2, 6) < .5 ? '#2b1d12' : '#7a5230'; ctx.fillRect(x - 1, y - 10, 3, 1);
}
function stepVehicles(city, dt, rv, W) {
  let vs = vehMap[city.id]; if (!vs) vs = vehMap[city.id] = { cars: [], tram: null, key: '' };
  const inf = city.b.infra || 0, want = inf < 2 ? 0 : Math.min(26, 2 + Math.floor(inf * 1.5) + Math.floor(Math.sqrt(city.pop) / 4)), lat = []; for (let v = 3; v < CN - 2; v += 5) lat.push(v);
  const lanes = lat.filter(v => Math.abs(v - CC) <= rv - .5);
  while (vs.cars.length < want && lanes.length) { const k = vs.cars.length, ax = k % 2, lane = lanes[Math.floor(hr(k, city.id, 8) * lanes.length)]; vs.cars.push({ ax, lane, pos: CC - rv + hr(k, 4, 4) * rv * 2, dir: hr(k, 5, 5) < .5 ? 1 : -1, sp: 1.6 + hr(k, 6, 6) * 1.6, kind: ['do', 'xanh', 'taxi'][k % 3], col: ['#d8453b', '#3b82d8', '#e8c13a', '#e8e8ea', '#2a2f3c', '#4fb46a'][k % 6], truck: hr(k, 7, 7) < .2 && (city.b.factory || 0) > 0, off: hr(k, 9, 9) < .5 ? -.18 : .18 }); }
  while (vs.cars.length > want) vs.cars.pop();
  const lo = CC - rv - 1, hi = CC + rv + 1;
  for (const c of vs.cars) { c.pos += c.dir * c.sp * dt * (W.speed > 30 ? 3 : 1); if (c.pos > hi) c.pos = lo; if (c.pos < lo) c.pos = hi; }
  // tàu điện: có khi hạ tầng đủ cao, chạy hai chiều trên đường ngang gần trung tâm
  if (inf >= 5 && lanes.length) { const ln = lanes.reduce((p, q) => Math.abs(q - CC) < Math.abs(p - CC) ? q : p, lanes[0]); if (!vs.tram) vs.tram = { lane: ln + 1, pos: lo, dir: 1, n: inf >= 12 ? 4 : 3 }; const tr = vs.tram; tr.n = inf >= 12 ? 4 : 3; tr.pos += tr.dir * 2.2 * dt * (W.speed > 30 ? 3 : 1); if (tr.pos > hi + tr.n) tr.dir = -1; if (tr.pos < lo - tr.n) tr.dir = 1; } else vs.tram = null;
}
const CARIMG = {}; if (typeof Image !== 'undefined') for (const n of ['do', 'xanh', 'taxi', 'tai']) for (const v of ['a', 'b']) { const im = new Image(); im.onload = () => { CARIMG[n + v] = im; }; im.src = 'sprites/xe-' + n + '-' + v + '.png?v=1'; }
for (const n of ['ch', 'cs']) for (const v of ['a', 'b']) if (typeof Image !== 'undefined') { const im = new Image(); im.onload = () => { CARIMG[n + v] = im; }; im.src = 'sprites/' + n + '-' + v + '.png?v=1'; }
function stepEmergency(city, dt, rv, W, t, alarm, sev) {   // xe cứu hỏa chạy tới đám cháy, xe công an tuần tra khi có báo động
  const vs = vehMap[city.id]; if (!vs) return; const em = vs.em || (vs.em = []), A = atkMap[city.id], lat = []; for (let v = 3; v < CN - 2; v += 5) lat.push(v);
  const lanes = lat.filter(v => Math.abs(v - CC) <= rv - .5); if (!lanes.length) return; const lo = CC - rv - 1, hi = CC + rv + 1, sp = W.speed > 30 ? 3 : 1;
  const fires = A && A.hit ? Object.entries(A.hit).filter(([, v]) => t - v < 22).map(([k]) => k.split(',').map(Number)) : [];
  const nf = Math.min(3, fires.length), np = alarm ? Math.min(5, 2 + Math.floor(sev * 12)) : 0;
  for (const e of em) if (e.em === 'fire' && e.tgt && !fires.some(f => f[0] === e.tgt[0] && f[1] === e.tgt[1])) { e.tgt = null; e.leave = true; }
  const have = em.filter(e => e.em === 'fire' && !e.leave).length;
  for (let i = have; i < nf && em.filter(e => e.em === 'fire').length < 5; i++) { const f = fires.find(f => !em.some(e => e.tgt && e.tgt[0] === f[0] && e.tgt[1] === f[1])); if (!f) break; const lane = lanes.reduce((p, q) => Math.abs(q - f[1]) < Math.abs(p - f[1]) ? q : p, lanes[0]); em.push({ em: 'fire', ax: 0, lane, pos: lo, dir: 1, sp: 5, tgt: f, off: .18, id: Math.random(), col: '#d8453b' }); }
  const pc = em.filter(e => e.em === 'police' && !e.leave).length;
  for (let i = pc; i < np; i++) em.push({ em: 'police', ax: i % 2, lane: lanes[Math.floor(Math.random() * lanes.length)], pos: lo, dir: 1, sp: 4 + Math.random() * 1.5, off: i % 2 ? -.18 : .18, id: Math.random(), col: '#2a4a9a' });
  if (!alarm) for (const e of em) if (e.em === 'police') e.leave = true;
  for (let i = em.length - 1; i >= 0; i--) { const e = em[i];
    if (e.em === 'fire' && e.tgt && !e.leave) { const d = e.tgt[0] - e.pos; if (Math.abs(d) < .7) { e.park = true; } else { e.park = false; e.dir = Math.sign(d) || 1; e.pos += e.dir * e.sp * dt * sp; } }
    else { e.pos += e.dir * e.sp * dt * sp; if (e.leave && (e.pos > hi + 1 || e.pos < lo - 1)) { em.splice(i, 1); continue; } if (!e.leave && e.pos > hi) { e.pos = lo; e.lane = lanes[Math.floor(Math.random() * lanes.length)]; } if (e.leave && e.dir < 0 === false && e.pos < hi) e.dir = 1; } }
}
function drawCar(ctx, c, t) {
  const kind = c.em ? (c.em === 'fire' ? 'ch' : 'cs') : c.truck ? 'tai' : c.kind;
  // trục x: dir+ = xuống-phải (a), dir- = lên-trái (b lật); trục y: dir+ = xuống-trái (a lật), dir- = lên-phải (b)
  const vf = c.ax === 0 ? (c.dir > 0 ? ['a', 0] : ['b', 1]) : (c.dir > 0 ? ['a', 1] : ['b', 0]), im = CARIMG[kind + vf[0]];
  if (im) {
    const gx = c.ax === 0 ? c.pos : c.lane + c.off, gy = c.ax === 0 ? c.lane + c.off : c.pos, p = isoP(gx + .5, gy + .5), wd = c.em === 'fire' ? 38 : c.truck ? 30 : 24, hg = im.naturalHeight * wd / im.naturalWidth;
    ctx.fillStyle = '#0005'; ctx.beginPath(); ctx.ellipse(p[0], p[1], wd * .38, wd * .16, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(p[0], p[1] + 2); if (vf[1]) ctx.scale(-1, 1); ctx.drawImage(im, -wd / 2, -hg + 3, wd, hg); ctx.restore();
    if (c.em) { const ph = Math.floor(t * 6) % 2, g = ctx.createRadialGradient(p[0], p[1] - hg + 6, 0, p[0], p[1] - hg + 6, 16); const col = ph ? '255,40,40' : (c.em === 'fire' ? '255,200,60' : '60,120,255'); g.addColorStop(0, `rgba(${col},.75)`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(p[0] - 16, p[1] - hg - 10, 32, 32); }
    if (c.em === 'fire' && c.park && c.tgt) { const q = isoP(c.tgt[0] + .5, c.tgt[1] + .5); ctx.fillStyle = 'rgba(150,210,255,.85)'; for (let k = 0; k < 9; k++) { const u = ((t * 2.5 + k / 9) % 1); ctx.fillRect(p[0] + (q[0] - p[0]) * u - 1, p[1] - hg * .6 + (q[1] - 14 - p[1] + hg * .6) * u - Math.sin(u * Math.PI) * 18 - 1, 2.4, 2.4); } }
    return;
  }
  const gx = c.ax === 0 ? c.pos : c.lane + .5 + c.off - .5, gy = c.ax === 0 ? c.lane + .5 + c.off - .5 : c.pos, L = c.truck ? .62 : .42;
  const p = isoP(gx + .5, gy + .5); ctx.fillStyle = '#0005'; ctx.beginPath(); ctx.ellipse(p[0], p[1], 6, 2.5, 0, 0, 7); ctx.fill();
  const body = c.truck ? '#c99a3a' : c.col;
  box(ctx, gx, gy, c.truck ? 5 : 3.5, body, c.ax === 0 ? .3 : .3); box(ctx, gx, gy, 1.6, '#cfe8ff', .36, c.truck ? 5 : 3.5);
  const hx = p[0] + (c.ax === 0 ? 1 : -1) * c.dir * 4, hy = p[1] - 2 + c.dir * (c.ax === 0 ? 2 : 2); ctx.fillStyle = 'rgba(255,240,170,.9)'; ctx.fillRect(hx - 1, hy - 1, 2, 2);   // đèn pha
}
function drawTram(ctx, tr, t, flag) {
  for (let i = 0; i < tr.n; i++) {
    const gx = tr.pos - i * tr.dir * .98, gy = tr.lane - .5 + .5 - .5; const p = isoP(gx + .5, gy + .5);
    box(ctx, gx, gy, 6, i === 0 ? '#e8e8ea' : '#dfe3e8', .16); box(ctx, gx, gy, 1.6, '#ffe58a', .2, 3.2);
    const q = isoP(gx + .5, gy + .5); ctx.fillStyle = flag; ctx.fillRect(q[0] - 3, q[1] - 6, 6, 1.2);
  }
  const hp = isoP(tr.pos + .5 + tr.dir * .5, tr.lane); ctx.fillStyle = 'rgba(255,245,180,.35)'; ctx.beginPath(); ctx.arc(hp[0], hp[1] - 3, 7, 0, 7); ctx.fill();
}
const NATIONAL = { stadium: 1, airport: 1, school: 1, hospital: 1, lab: 1, infra: 1, barracks: 1, arsenal: 1, range: 1, matlab: 1, milhosp: 1 };
function nationalFx(ctx, it, t, flag, st) {   // công trình quốc gia: quầng sáng, cờ, đèn hiệu riêng từng loại
  const p = isoP(it.gx + .5, it.gy + .5), ty = it.ty, ph = t * 2 + hr(it.gx, it.gy, 1) * 6, hgt = ty === 'airport' ? 18 : ty === 'stadium' ? 26 : 24;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(p[0], p[1] - 6, 2, p[0], p[1] - 6, 26); g.addColorStop(0, ty === 'stadium' ? 'rgba(255,240,170,.16)' : ty === 'lab' || ty === 'matlab' ? 'rgba(120,220,255,.14)' : ty === 'hospital' || ty === 'milhosp' ? 'rgba(255,150,150,.10)' : 'rgba(255,230,160,.08)'); g.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1] - 6, 26, 0, 7); ctx.fill();
  if (ty === 'airport') { const a = ph * 1.5; ctx.strokeStyle = 'rgba(120,255,160,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p[0], p[1] - hgt); ctx.lineTo(p[0] + Math.cos(a) * 16, p[1] - hgt + Math.sin(a) * 6); ctx.stroke(); }
  if (ty === 'stadium') { for (const dx of [-12, 12]) { ctx.fillStyle = 'rgba(255,250,200,.9)'; ctx.fillRect(p[0] + dx - 1, p[1] - 26, 2, 2); ctx.fillStyle = 'rgba(255,250,200,.12)'; ctx.beginPath(); ctx.moveTo(p[0] + dx, p[1] - 25); ctx.lineTo(p[0] + dx - 9, p[1] + 2); ctx.lineTo(p[0] + dx + 9, p[1] + 2); ctx.fill(); } }
  if ((ty === 'lab' || ty === 'matlab') && Math.sin(ph * 2) > .3) { ctx.fillStyle = 'rgba(140,230,255,.95)'; ctx.beginPath(); ctx.arc(p[0], p[1] - hgt - 2, 2.4, 0, 7); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#6b6f7a'; ctx.fillRect(p[0] - .5, p[1] - hgt - 6, 1, 8); const wv = Math.sin(ph) * 1.2; ctx.fillStyle = flag; ctx.beginPath(); ctx.moveTo(p[0] + .5, p[1] - hgt - 6); ctx.lineTo(p[0] + 7 + wv, p[1] - hgt - 4); ctx.lineTo(p[0] + .5, p[1] - hgt - 2); ctx.fill();   // cờ
}
function drawLamp(ctx, gx, gy, t) {
  const p = isoP(gx + .5, gy + .5); ctx.fillStyle = '#4a4f5a'; ctx.fillRect(p[0] - .5, p[1] - 9, 1, 9);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(p[0], p[1] - 9, 1, p[0], p[1] - 9, 11); g.addColorStop(0, 'rgba(255,225,140,.6)'); g.addColorStop(1, 'rgba(255,225,140,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1] - 9, 11, 0, 7); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#fff3b0'; ctx.fillRect(p[0] - 1, p[1] - 10, 2, 2);
}
// ── không kích thành phố: máy bay ném bom, tên lửa, pháo kích, cháy nổ, báo động, dân chạy tán loạn ──
const atkMap = {};
function defOf(W, city) {   // sức phòng thủ trên không của nước chủ thành phố: pháo phòng không và vũ khí đánh chặn
  const c = W.countries[city.cid], ar = Engine.army(c), st = Engine.A(c).stock || {};
  return { aa: Math.min(8, Math.ceil(Math.sqrt((ar.art || 0) + (ar.air || 0) + (ar.jet || 0) + (ar.tank || 0) * .5))), ic: Math.min(5, Math.ceil(Math.sqrt((ar.msl || 0) + 2 * (st.w9 || 0)))), shield: (st.w9 || 0) > 0 };
}
function drawDefense(ctx, city, D, t, A) {   // ổ pháo phòng không, bệ phóng đánh chặn, ra-đa quanh thành phố
  if (!D.aa && !D.ic) return;
  const ex = cityExtent(city), rv = Math.max(4.5, ex.maxD + 1.6);
  for (let k = 0; k < D.aa + D.ic; k++) {
    const isIc = k >= D.aa, ang = (k / Math.max(1, D.aa + D.ic)) * 6.283 + city.id, gx = CC + Math.cos(ang) * (rv - 1.2), gy = CC + Math.sin(ang) * (rv - 1.2), p = isoP(gx + .5, gy + .5);
    D.pos = D.pos || []; D.pos[k] = { x: p[0], y: p[1] - 8, ic: isIc };
    ctx.fillStyle = '#6a5a3a'; ctx.beginPath(); ctx.ellipse(p[0], p[1], 9, 4, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#8b7a52'; ctx.beginPath(); ctx.ellipse(p[0], p[1] - 1.5, 7, 3, 0, 0, 7); ctx.fill();   // bao cát
    if (!isIc) { let a = -.9; if (A && A.aim && A.aim[k] != null) a = A.aim[k]; ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(p[0], p[1] - 4); ctx.lineTo(p[0] + Math.cos(a) * 11, p[1] - 4 + Math.sin(a) * 11); ctx.stroke(); ctx.fillStyle = '#555c6a'; ctx.fillRect(p[0] - 3, p[1] - 6, 6, 4); }
    else { ctx.fillStyle = '#4a5160'; ctx.fillRect(p[0] - 4, p[1] - 7, 8, 5); ctx.strokeStyle = '#c9ced8'; ctx.lineWidth = 2; for (const o of [-2, 2]) { ctx.beginPath(); ctx.moveTo(p[0] + o, p[1] - 6); ctx.lineTo(p[0] + o + 3, p[1] - 14); ctx.stroke(); } if (D.shield && k === D.aa) { ctx.strokeStyle = '#8fa0b4'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p[0], p[1] - 14, 5, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#e44'; ctx.fillRect(p[0] - 1, p[1] - 15 - (Math.sin(t * 4) > 0 ? 0 : 1), 2, 2); } }
  }
}
function cityAttack(ctx, city, items, t, dt, flagCol, W) {
  let A = atkMap[city.id]; if (!A) return;
  const D = A.D || (A.D = defOf(W, city)); if (A.Dt == null || t - A.Dt > 5) { A.Dt = t; const nd = defOf(W, city); nd.pos = D.pos; A.D = Object.assign(D, nd); }
  drawDefense(ctx, city, D, t, A);
  if (t > A.until) return;
  if (!A.zone || A.zoneT !== A.until) { const all = items.filter(i => i.k === 'b'); if (all.length) { const z = all[Math.floor(Math.random() * all.length)]; A.zone = { gx: z.gx, gy: z.gy, r: 2.2 + A.sev * 9 }; A.zoneT = A.until; } }   // mỗi đợt tập kích chỉ nhắm vào một khu vực
  const bs = items.filter(i => i.k === 'b' && !i.ruin && (!A.zone || Math.hypot(i.gx - A.zone.gx, i.gy - A.zone.gy) <= A.zone.r)); if (!bs.length) return;
  const pInt = Math.min(.85, (D.aa * .07 + D.ic * .12) * (D.shield ? 1.4 : 1)); A.aim = A.aim || [];
  A.acc += dt * (.9 + A.sev * 14); const kinds = A.kinds && A.kinds.length ? A.kinds : ['jet'];
  while (A.acc > 1) {
    A.acc--; const k = kinds[Math.floor(Math.random() * kinds.length)], b = bs[Math.floor(Math.random() * bs.length)], p = isoP(b.gx + .5, b.gy + .5), L = Math.random() < .5 ? -1 : 1, it = Math.random() < pInt;
    if (k === 'jet' || k === 'air' || k === 'uav') A.fx.push({ key: b.gx + ',' + b.gy, k: 'plane', x0: p[0] - L * 380, y0: p[1] - 230 - Math.random() * 50, x1: p[0], y1: p[1], dir: L, t0: t, dur: 2.8, dropped: false, uav: k === 'uav', int: it });
    else if (k === 'msl') A.fx.push({ key: b.gx + ',' + b.gy, k: 'msl', x0: p[0] + L * 140, y0: p[1] - 520, x1: p[0], y1: p[1] - 4, t0: t, dur: 1.2, int: it });
    else A.fx.push({ key: b.gx + ',' + b.gy, k: 'shell', x0: p[0] - L * 520, y0: p[1] - 60, x1: p[0], y1: p[1] - 4, t0: t, dur: 1.4, L, int: it && D.ic > 0 });
  }
  const sizeOf = f => (f.k === 'msl' ? 34 : f.k === 'bomb' ? 26 : 18) * (1 + A.sev * 3);
  const posOf = (f, u) => f.k === 'plane' ? [f.x0 + (f.x1 + f.dir * 380 - f.x0) * u, f.y0 + Math.sin(u * 3) * 4] : [f.x0 + (f.x1 - f.x0) * u, f.y0 + (f.y1 - f.y0) * u - (f.k === 'shell' ? Math.sin(u * Math.PI) * 120 : 0)];
  const fire = (gi, tx, ty) => { const g = D.pos && D.pos[gi]; if (!g) return; A.fx.push({ k: 'tracer', x0: g.x, y0: g.y, x1: tx, y1: ty, t0: t, dur: .18 }); A.aim[gi] = Math.atan2(ty - g.y, tx - g.x); };
  for (let i = A.fx.length - 1; i >= 0; i--) {
    const f = A.fx[i], u = (t - f.t0) / f.dur;
    if (f.k === 'plane') {
      const [px, y0] = posOf(f, u); let y = y0, burn = false;
      if (f.int && u > .38) { burn = true; y += Math.pow((u - .38) * 5, 2) * 28; }
      if (!f.dropped && !f.int && px * f.dir >= f.x1 * f.dir) { f.dropped = true; A.fx.push({ key: f.key, k: 'bomb', x0: px, y0: y, x1: f.x1, y1: f.y1, t0: t, dur: .9 }); }
      if (f.int && !f.shot && u > .3) { f.shot = true; for (let g = 0; g < D.aa; g++) setTimeout(() => 0, 0); }
      if (D.aa && u > .15 && u < .38 && Math.random() < dt * 14) fire(Math.floor(Math.random() * D.aa), px, y0);
      const im = typeof SPR !== 'undefined' ? SPR.jet : null; ctx.save(); ctx.translate(px, y); if (burn) ctx.rotate(Math.min(.9, (u - .38) * 3) * f.dir); if (f.dir < 0) ctx.scale(-1, 1);
      if (im) { const wd = 52, hg = im.naturalHeight * wd / im.naturalWidth; ctx.drawImage(im, -wd / 2, -hg / 2, wd, hg); } else { ctx.fillStyle = '#9aa3b2'; ctx.fillRect(-14, -3, 28, 6); } ctx.restore();
      if (burn) { flamesAt(ctx, px - f.dir * 8, y, t * 2, true, px); if (Math.random() < dt * 12) A.fx.push({ k: 'smk', x: px, y, t0: t }); }
      if (f.int && y > f.y1 - 6 || (!f.int && u > 1.2)) { A.fx.splice(i, 1); if (f.int) A.fx.push({ k: 'boom', x: px, y: f.y1 - 2, t0: t, R: 36 }, { k: 'fire', x: px, y: f.y1 - 2, t0: t, dur: 8 }); }
    } else if (f.k === 'bomb' || f.k === 'msl' || f.k === 'shell') {
      if (f.int && f.k !== 'bomb' && u > .55) { const [ix, iy] = posOf(f, .55); A.fx.splice(i, 1); A.fx.push({ k: 'boom', x: ix, y: iy, t0: t, R: 26 }); if (D.ic) { const g = Math.floor(D.aa + Math.random() * D.ic); fire(g, ix, iy); } continue; }
      if (f.int && f.k === 'msl' && !f.l && u > .25 && D.ic) { f.l = true; const gi = Math.floor(D.aa + Math.random() * D.ic), g = D.pos && D.pos[gi]; if (g) { const [ix, iy] = posOf(f, .55); A.fx.push({ k: 'imsl', x0: g.x, y0: g.y - 8, x1: ix, y1: iy, t0: t, dur: Math.max(.2, f.dur * .3) }); } }
      if (u >= 1) { A.fx.splice(i, 1); A.fx.push({ k: 'boom', x: f.x1, y: f.y1, t0: t, R: sizeOf(f) }); if (f.key) { A.hit = A.hit || {}; A.hit[f.key] = t; } continue; }   // chỉ chỗ trúng đạn mới cháy
      const x = f.x0 + (f.x1 - f.x0) * u, arc = f.k === 'shell' ? Math.sin(u * Math.PI) * 120 : 0, y = f.y0 + (f.y1 - f.y0) * (f.k === 'bomb' ? u * u : u) - arc, bx = f.x0 + (f.x1 - f.x0) * Math.max(0, u - .1), by = f.y0 + (f.y1 - f.y0) * (f.k === 'bomb' ? Math.max(0, u - .1) ** 2 : Math.max(0, u - .1)) - (f.k === 'shell' ? Math.sin(Math.max(0, u - .1) * Math.PI) * 120 : 0);
      ctx.strokeStyle = f.k === 'msl' ? 'rgba(255,255,255,.8)' : 'rgba(255,200,120,.8)'; ctx.lineWidth = f.k === 'msl' ? 3 : 2; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = f.k === 'bomb' ? '#222' : '#ddd'; ctx.beginPath(); ctx.arc(x, y, f.k === 'msl' ? 3.2 : 2.5, 0, 7); ctx.fill(); if (f.k === 'msl') { ctx.fillStyle = 'rgba(255,150,60,.9)'; ctx.beginPath(); ctx.arc(bx, by, 3.5, 0, 7); ctx.fill(); }
      if (D.aa && f.k !== 'bomb' && u > .2 && u < .55 && Math.random() < dt * 10) fire(Math.floor(Math.random() * D.aa), x, y);
    } else if (f.k === 'imsl') {   // tên lửa đánh chặn bay lên
      if (u >= 1) { A.fx.splice(i, 1); continue; } const x = f.x0 + (f.x1 - f.x0) * u, y = f.y0 + (f.y1 - f.y0) * u, bx = f.x0 + (f.x1 - f.x0) * Math.max(0, u - .25), by = f.y0 + (f.y1 - f.y0) * Math.max(0, u - .25);
      ctx.strokeStyle = 'rgba(160,220,255,.9)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(x, y); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill();
    } else if (f.k === 'tracer') {
      if (u >= 1) { A.fx.splice(i, 1); continue; } ctx.strokeStyle = `rgba(255,240,120,${1 - u})`; ctx.lineWidth = 1.6; const a = f.x0 + (f.x1 - f.x0) * Math.min(1, u + .25), b2 = f.y0 + (f.y1 - f.y0) * Math.min(1, u + .25); ctx.beginPath(); ctx.moveTo(f.x0 + (f.x1 - f.x0) * u, f.y0 + (f.y1 - f.y0) * u); ctx.lineTo(a, b2); ctx.stroke();
    } else if (f.k === 'smk') {
      if (u > 1.2 * 1) { } const ph = (t - f.t0) / 1.2; if (ph > 1) { A.fx.splice(i, 1); continue; } ctx.fillStyle = `rgba(40,40,44,${.5 - ph * .5})`; ctx.beginPath(); ctx.arc(f.x, f.y - ph * 10, 3 + ph * 6, 0, 7); ctx.fill();
    } else if (f.k === 'boom') {
      const ph = (t - f.t0) / .9; if (ph >= 1) { A.fx.splice(i, 1); continue; } blast(ctx, f.x, f.y, ph, f.R); ctx.fillStyle = `rgba(255,240,200,${.6 - ph})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.R * (.4 + ph * 2), 0, 7); ctx.fill();
    } else if (f.k === 'fire') {
      const ph = (t - f.t0) / f.dur; if (ph > 1) { A.fx.splice(i, 1); continue; } flamesAt(ctx, f.x, f.y, t, ph < .7, f.x);
      if (Math.random() < dt * 5) { ctx.fillStyle = 'rgba(40,40,44,.35)'; ctx.beginPath(); ctx.arc(f.x + Math.sin(t * 2 + f.x) * 5, f.y - 26 - ((t - f.t0) * 18 % 40), 5 + ph * 4, 0, 7); ctx.fill(); }
    }
  }
}
function drawAlarm(ctx, w, h, city, t) {
  const A = atkMap[city.id]; if (!A || t > A.until) return;
  const pul = .5 + .5 * Math.sin(t * 7), g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.max(w, h) * .75); g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, `rgba(255,30,30,${.18 + .25 * pul})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = `rgba(190,20,20,${.78 + .2 * pul})`; ctx.fillRect(0, 48, w, 22); ctx.fillStyle = '#fff'; ctx.font = '700 13px "Segoe UI"'; ctx.textAlign = 'center';
  const kinds = (A.kinds || []).map(k => ({ msl: 'TÊN LỬA', jet: 'MÁY BAY', air: 'KHÔNG KÍCH', uav: 'UAV', art: 'PHÁO KÍCH', ship: 'HẢI PHÁO', inf: 'BỘ BINH TẤN CÔNG' }[k] || k));
  ctx.fillText('🚨 BÁO ĐỘNG TOÀN THÀNH PHỐ — ' + (kinds.join(' · ') || 'TẤN CÔNG'), w / 2, 63);
  ctx.textAlign = 'left';
}
function drawCity(ctx, w, h, W, city, t, cam, dt) {
  MODERN = W.day >= 5475;
  setSize(city);
  const own = W.countries[city.cid], lo = layoutFor(city.id), era = eraOf(own);
  const flag = `rgb(${own.color.map(Math.round)})`, st = { t, era, flag };
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#18314f'); g.addColorStop(1, '#0e1d33'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
  const ex = cityExtent(city), rv = Math.max(4.5, ex.maxD + 1.6);
  // nền đất
  const edge = [isoP(-.6, -.6), isoP(CN + .6, -.6), isoP(CN + .6, CN + .6), isoP(-.6, CN + .6)];
  poly(ctx, edge, '#244a2a', '#0006');
  for (let y = 0; y < CN; y++) for (let x = 0; x < CN; x++) {
    const j = hr(x, y, 1), d = Math.hypot(x - CC, y - CC);
    if (isRoad(x, y)) {
      if (d > rv) { diamond(ctx, x, y, `rgb(${58 + j * 8 | 0},${112 + j * 14 | 0},${60 + j * 6 | 0})`); continue; }
      diamond(ctx, x, y, `rgb(${58 + j * 8 | 0},${112 + j * 14 | 0},${60 + j * 6 | 0})`); roadStrip(ctx, x, y, city.b.infra >= 2 ? '#5b606c' : '#8d7b5a');
      if (city.b.infra >= 2 && x % 5 === 3 && (y % 2 === 0)) { const p = isoP(x + .5, y + .5); ctx.fillStyle = '#e8d88a'; ctx.fillRect(p[0] - 2, p[1] - 1, 4, 2); }
    } else diamond(ctx, x, y, `rgb(${62 + j * 18 | 0},${122 + j * 22 | 0},${66 + j * 10 | 0})`);
  }
  { const vt = vehMap[city.id]; if (vt && vt.tram) { const ln = vt.tram.lane - 1; ctx.strokeStyle = '#9aa0ab'; ctx.lineWidth = 1.2; for (const o of [.35, .65]) { const a0 = isoP(CC - rv - 1, ln + o), a1 = isoP(CC + rv + 1, ln + o); ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(a1[0], a1[1]); ctx.stroke(); } ctx.strokeStyle = 'rgba(80,60,40,.5)'; ctx.lineWidth = 1; for (let x = CC - rv - 1; x <= CC + rv + 1; x += .25) { const a0 = isoP(x, ln + .28), a1 = isoP(x, ln + .72); ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(a1[0], a1[1]); ctx.stroke(); } } }
  // danh sách vật thể
  let cval = 0; for (const k in city.b) cval += (city.b[k] || 0) * (Engine.B[k] ? Engine.B[k].cost : 50);
  const dmgR = city.dmg > 0 ? Math.min(.6, city.dmg / Math.max(1, cval) * 4) : 0;
  const items = [], occ = new Set(), zx = CC + (hr(city.id, 1, 7) - .5) * rv * 1.3, zy = CC + (hr(city.id, 2, 7) - .5) * rv * 1.3;
  for (const ty in city.b) {
    const n = Math.min(city.b[ty], 1500);
    for (let i = 0; i < n; i++) { const s = slot(lo, ty, i); if (s) { const rr = dmgR > 0 ? hr(s.gx, s.gy, 33) : 9, dz = Math.hypot(s.gx - zx, s.gy - zy); items.push({ k: 'b', ty, gx: s.gx, gy: s.gy, lv: s.lv, ruin: rr < dmgR && dz < rv * (.3 + dmgR * 1.6) ? 'ruin' : null }); occ.add(s.gx + s.gy * CN); } }
    let kq = 0;
    for (const q of city.q) if (q.ty === ty) { const s = slot(lo, ty, city.b[ty] + kq++); if (s) { items.push({ k: 's', ty, gx: s.gx, gy: s.gy, prog: (W.day - q.from) / Math.max(1, q.fin - q.from), urg: q.urg, crew: q.crew, nm: Engine.B[ty] ? Engine.B[ty].n : ty, left: Math.max(0, Math.ceil(q.fin - W.day)) }); occ.add(s.gx + s.gy * CN); } }
  }
  for (let y = 0; y < CN; y++) for (let x = 0; x < CN; x++) {
    if (isRoad(x, y) || occ.has(x + y * CN)) continue; const r = hr(x, y, 9);
    if (r < .3 && (Math.hypot(x - CC, y - CC) > rv - 1 || r < .08)) items.push({ k: 't', gx: x, gy: y, v: hr(x, y, 4) });
  }
  // người đi trên đường
  { let A = atkMap[city.id]; if (!A) A = atkMap[city.id] = { until: 0, acc: 0, fx: [], sev: 0, kinds: [], last: (city.alarm != null && W.day - city.alarm <= 20) ? -1 : city.alarm };
    if (city.alarm != null && city.alarm !== A.last) { A.last = city.alarm; A.until = t + 14; A.sev = city.hitS || .05; A.kinds = city.hitK || ['jet']; } }
  { const A2 = atkMap[city.id];   // thành phố là mục tiêu của một mặt trận đang đánh thì luôn có pháo kích, báo động
    for (const wr of W.wars) { const f = (wr.fr || []).find(q => q.tid === city.id); if (!f) continue; const X = W.countries[f.att === 'a' ? wr.a : wr.b]; if (!X || X.id === city.cid) continue;
      const ar = Engine.army(X), ks = ['msl', 'jet', 'air', 'uav', 'art', 'ship'].filter(k => (ar[k] || 0) > 0); A2.until = Math.max(A2.until, t + 3); A2.sev = Math.max(A2.sev, .04); A2.kinds = ks.length ? ks : ['inf']; } }
  const flee = atkMap[city.id] && t < atkMap[city.id].until;
  stepEmergency(city, dt, rv, W, t, !!flee, flee ? atkMap[city.id].sev : 0);
  let ag = agentsMap[city.id]; if (!ag) ag = agentsMap[city.id] = [];
  const want = city.pop <= 12 ? Math.round(city.pop) : Math.min(90, Math.round(12 + Math.sqrt(city.pop - 12) * 3));
  while (ag.length < want) ag.push({ x: CC + .5, y: CC + .5, tx: CC + .5, ty: CC + .5, c: hr(ag.length, city.id, 2), sp: .7 + hr(ag.length, 3, 3) * .7 });
  while (ag.length > want) ag.pop();
  const lat = []; for (let v = 3; v < CN - 2; v += 5) lat.push(v);
  for (const a of ag) {
    const ddx = a.tx - a.x, ddy = a.ty - a.y, dist = Math.hypot(ddx, ddy);
    if (dist < .05) {
      const ix = Math.round(a.x - .5), iy = Math.round(a.y - .5), opts = [];
      for (const [dx, dy] of [[5, 0], [-5, 0], [0, 5], [0, -5]]) { const nx = ix + dx, ny = iy + dy; if (lat.includes(nx) && lat.includes(ny) && Math.hypot(nx - CC, ny - CC) <= rv + .5) opts.push([nx, ny]); }
      const o = opts.length ? opts[Math.floor(Math.random() * opts.length)] : [CC, CC]; a.tx = o[0] + .5; a.ty = o[1] + .5;
    } else { const s = Math.min(dist, a.sp * dt * (W.speed > 30 ? 3 : 1) * (flee ? 3 : 1)); a.x += ddx / dist * s; a.y += ddy / dist * s; }
    items.push({ k: 'a', gx: a.x - .5, gy: a.y - .5, a });
  }
  stepVehicles(city, dt, rv, W); const vs = vehMap[city.id];
  for (const c of (vs.em || [])) items.push({ k: 'v', gx: c.ax === 0 ? c.pos : c.lane + c.off, gy: c.ax === 0 ? c.lane + c.off : c.pos, c });
  for (const c of vs.cars) items.push({ k: 'v', gx: c.ax === 0 ? c.pos : c.lane + c.off, gy: c.ax === 0 ? c.lane + c.off : c.pos, c });
  if (vs.tram) {
    items.push({ k: 'tr', gx: vs.tram.pos, gy: vs.tram.lane - 1 });
    for (const dx of [-4, 4]) items.push({ k: 'stn', gx: CC + dx, gy: vs.tram.lane, ty: 'ga-cho' });
    if ((city.b.infra || 0) >= 8) items.push({ k: 'stn', gx: CC + 1, gy: vs.tram.lane - 2, ty: 'ga-ngam' });
  }
  items.sort((p, q) => (p.gx + p.gy) - (q.gx + q.gy));
  for (const it of items) {
    if (it.k === 'v') { drawCar(ctx, it.c, t); continue; }
    if (it.k === 'l') { drawLamp(ctx, it.gx, it.gy, t); continue; }
    if (it.k === 'stn') { const im = TRM[it.ty]; if (im) { const p = isoP(it.gx + .5, it.gy + .5), wd = it.ty === 'ga-cho' ? 34 : 30, hg = im.naturalHeight * wd / im.naturalWidth; ctx.drawImage(im, p[0] - wd / 2, p[1] - hg + 6, wd, hg); } continue; }
    if (it.k === 'tr') { const tr = vs.tram, vint = !MODERN && W.day < 3650, key = vint ? 'tdco' : (tr.n >= 4 ? 'td2' : 'td'), im = TRM[key + (tr.dir > 0 ? '-a' : '-b')]; const p = isoP(it.gx + .5, it.gy + .5);
      if (im) { const wd = key === 'td2' ? 78 : key === 'tdco' ? 50 : 52, hg = im.naturalHeight * wd / im.naturalWidth; ctx.save(); ctx.translate(p[0], p[1] + 5); if (tr.dir < 0) ctx.scale(-1, 1); ctx.drawImage(im, -wd / 2, -hg + 4, wd, hg); ctx.restore(); }
      else { box(ctx, it.gx, it.gy, 6, '#e6e9ee', .16); } continue; }
    if (it.k === 'b') {
      const AH = atkMap[city.id], hk = AH && AH.hit ? AH.hit[it.gx + ',' + it.gy] : null; let hot = false;
      if (hk != null) { if (t - hk < 22) { it.ruin = 'fire'; hot = true; } else it.ruin = 'ruin'; }   // trúng bom thì cháy khoảng 20 giây rồi thành phế tích chờ sửa chữa
      drawBuilding(ctx, it, st); if (NATIONAL[it.ty] && !it.ruin) nationalFx(ctx, it, t, flag, st);
      if (hot) { flames(ctx, it.gx, it.gy, t, true); const pb = (t * .6 + hr(it.gx, it.gy, 5) * 4) % 3, q2 = isoP(it.gx + .5, it.gy + .5); if (pb < .7) blast(ctx, q2[0] + (hr(it.gx, it.gy, 6) - .5) * 20, q2[1] - 16, pb / .7, 26); }
    } else if (it.k === 's') drawSite(ctx, it, st); else if (it.k === 't') drawTree(ctx, it.gx, it.gy, it.v);
    else { const p = isoP(it.gx + .5, it.gy + .5); pixPerson(ctx, p[0], p[1], it.a.c, t, it.a.c * 9, it.a.sp * (flee ? 2.2 : 1)); }
  }
  cityAttack(ctx, city, items, t, dt, flag, W);
  ctx.restore();
  drawAlarm(ctx, w, h, city, t);
}

/* ───── khu quân sự: các chủng binh di chuyển ───── */
// Ảnh chủng binh vẽ bằng Gemini: sprites/<loại>.png = dải ngang n khung (quay mặt sang phải); thiếu ảnh thì vẽ tạm bằng hình khối.
const SPRITE_DEF = { inf: { n: 4, h: 50 }, cav: { n: 4, h: 54 }, art: { n: 4, h: 42 }, tank: { n: 4, h: 40 }, air: { n: 4, h: 36 }, msl: { n: 4, h: 44 }, ship: { n: 1, h: 38, f: 'tau-chien' }, sub: { n: 1, h: 22, f: 'tau-ngam' }, jet: { n: 1, h: 24, f: 'may-bay' }, uav: { n: 1, h: 22, f: 'uav' } };
const SPR = {};
if (typeof Image !== 'undefined') for (const k in SPRITE_DEF) { const im = new Image(); im.onload = () => { SPR[k] = im; }; im.src = 'sprites/' + (SPRITE_DEF[k].f || k) + '.png?v=3'; }
const UNIT_NAME = { inf: 'Bộ binh', cav: 'Kỵ binh', art: 'Pháo binh', tank: 'Xe tăng', air: 'Không quân', msl: 'Tên lửa', ship: 'Tàu chiến', sub: 'Tàu ngầm', jet: 'Máy bay chiến đấu', uav: 'UAV' };
const armyState = {};
function drawSpr(ctx, k, frame, x, y, h, flip, tint) {
  const im = SPR[k], d = SPRITE_DEF[k]; if (!im) return false;
  const fw = im.width / d.n, fh = im.height, s = h / fh, dw = fw * s;
  ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1); if (tint) ctx.filter = `hue-rotate(${tint}deg) saturate(1.1)`;
  ctx.drawImage(im, Math.floor(frame % d.n) * fw, 0, fw, fh, -dw / 2, -h, dw, h); ctx.restore(); return true;
}
function fallbackUnit(ctx, k, x, y, sc, ph, col, flip) {
  const s = flip ? -1 : 1; ctx.save(); ctx.translate(x, y); ctx.scale(s, 1);
  ctx.fillStyle = '#0003'; ctx.beginPath(); ctx.ellipse(0, 1, 9 * sc, 3 * sc, 0, 0, 7); ctx.fill();
  if (k === 'inf') { const b = Math.abs(Math.sin(ph)) * 2 * sc; ctx.fillStyle = col; ctx.fillRect(-3 * sc, -17 * sc - b, 6 * sc, 12 * sc); ctx.fillStyle = '#f2d2b0'; ctx.beginPath(); ctx.arc(0, -20 * sc - b, 3 * sc, 0, 7); ctx.fill(); ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(5 * sc, -2 * sc); ctx.lineTo(5 * sc, -24 * sc - b); ctx.stroke(); ctx.fillStyle = '#222'; ctx.fillRect(-2 * sc + Math.sin(ph) * 2 * sc, -5 * sc - b, 3 * sc, 6 * sc); }
  else if (k === 'cav') { const b = Math.abs(Math.sin(ph)) * 3 * sc; ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-12 * sc, -16 * sc - b, 24 * sc, 9 * sc); ctx.fillRect(8 * sc, -24 * sc - b, 5 * sc, 10 * sc); ctx.fillRect(-10 * sc + Math.sin(ph) * 3 * sc, -8 * sc - b, 3 * sc, 9 * sc); ctx.fillRect(7 * sc - Math.sin(ph) * 3 * sc, -8 * sc - b, 3 * sc, 9 * sc); ctx.fillStyle = col; ctx.fillRect(-3 * sc, -27 * sc - b, 6 * sc, 11 * sc); ctx.fillStyle = '#f2d2b0'; ctx.beginPath(); ctx.arc(0, -29 * sc - b, 3 * sc, 0, 7); ctx.fill(); }
  else if (k === 'art') { ctx.fillStyle = '#444'; ctx.beginPath(); ctx.arc(-5 * sc, -5 * sc, 5 * sc, 0, 7); ctx.fill(); ctx.fillStyle = '#5a5f66'; ctx.save(); ctx.translate(0, -9 * sc); ctx.rotate(-.35); ctx.fillRect(-4 * sc, -3 * sc, 24 * sc, 6 * sc); ctx.restore(); }
  else if (k === 'tank') { ctx.fillStyle = '#333'; ctx.fillRect(-16 * sc, -6 * sc, 32 * sc, 7 * sc); ctx.fillStyle = col; ctx.fillRect(-13 * sc, -13 * sc, 26 * sc, 8 * sc); ctx.fillStyle = '#4b5a30'; ctx.fillRect(-6 * sc, -19 * sc, 13 * sc, 7 * sc); ctx.fillStyle = '#222'; ctx.fillRect(6 * sc, -17 * sc, 18 * sc, 3 * sc); }
  else if (k === 'air') { ctx.fillStyle = '#b8bec8'; ctx.beginPath(); ctx.moveTo(-16 * sc, -4 * sc); ctx.lineTo(16 * sc, -4 * sc); ctx.lineTo(8 * sc, 0); ctx.lineTo(-12 * sc, 0); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-3 * sc, -3 * sc); ctx.lineTo(4 * sc, -3 * sc); ctx.lineTo(-6 * sc, -14 * sc); ctx.fill(); ctx.fillRect(-18 * sc, -12 * sc, 5 * sc, 8 * sc); }
  else if (k === 'msl') { ctx.fillStyle = '#555'; ctx.fillRect(-10 * sc, -6 * sc, 20 * sc, 6 * sc); ctx.save(); ctx.translate(0, -8 * sc); ctx.rotate(-1.2); ctx.fillStyle = '#e8e8e8'; ctx.fillRect(-2 * sc, -3 * sc, 26 * sc, 6 * sc); ctx.fillStyle = col; ctx.fillRect(18 * sc, -3 * sc, 8 * sc, 6 * sc); ctx.restore(); }
  else if (k === 'ship') { ctx.fillStyle = '#5b6770'; ctx.beginPath(); ctx.moveTo(-34 * sc, -8 * sc); ctx.lineTo(36 * sc, -8 * sc); ctx.lineTo(28 * sc, 0); ctx.lineTo(-28 * sc, 0); ctx.fill(); ctx.fillStyle = '#8d99a3'; ctx.fillRect(-12 * sc, -18 * sc, 22 * sc, 10 * sc); ctx.fillRect(-4 * sc, -26 * sc, 8 * sc, 8 * sc); ctx.fillStyle = '#333'; ctx.fillRect(14 * sc, -13 * sc, 16 * sc, 3 * sc); ctx.fillRect(-30 * sc, -12 * sc, 12 * sc, 3 * sc); ctx.fillStyle = col; ctx.fillRect(-4 * sc, -30 * sc, 6 * sc, 4 * sc); }
  else if (k === 'sub') { ctx.fillStyle = '#2f3b46'; ctx.beginPath(); ctx.ellipse(0, -5 * sc, 30 * sc, 6 * sc, 0, 0, 7); ctx.fill(); ctx.fillRect(-6 * sc, -17 * sc, 10 * sc, 9 * sc); ctx.fillRect(0, -22 * sc, 2 * sc, 6 * sc); ctx.fillStyle = col; ctx.fillRect(-4 * sc, -14 * sc, 5 * sc, 3 * sc); }
  else if (k === 'jet') { ctx.fillStyle = '#9aa5b1'; ctx.beginPath(); ctx.moveTo(-22 * sc, -3 * sc); ctx.lineTo(14 * sc, -5 * sc); ctx.lineTo(30 * sc, -2 * sc); ctx.lineTo(10 * sc, 0); ctx.lineTo(-22 * sc, 0); ctx.fill(); ctx.fillStyle = '#6f7a85'; ctx.beginPath(); ctx.moveTo(-4 * sc, -3 * sc); ctx.lineTo(-14 * sc, 9 * sc); ctx.lineTo(4 * sc, -1 * sc); ctx.fill(); ctx.beginPath(); ctx.moveTo(-18 * sc, -4 * sc); ctx.lineTo(-24 * sc, -12 * sc); ctx.lineTo(-12 * sc, -4 * sc); ctx.fill(); ctx.fillStyle = col; ctx.fillRect(-2 * sc, -5 * sc, 5 * sc, 2 * sc); }
  else if (k === 'uav') { ctx.fillStyle = '#c9ced4'; ctx.beginPath(); ctx.ellipse(0, -6 * sc, 14 * sc, 3 * sc, 0, 0, 7); ctx.fill(); ctx.fillRect(-20 * sc, -8 * sc, 40 * sc, 2 * sc); ctx.fillStyle = '#555'; ctx.fillRect(-14 * sc, -12 * sc, 2 * sc, 5 * sc); ctx.fillStyle = col; ctx.fillRect(-2 * sc, -8 * sc, 4 * sc, 2 * sc); }
  ctx.restore();
}
function armyLayout(a, w, sc) {
  // mỗi chủng binh có làn riêng (tỉ lệ theo chiều cao khung) và tối đa số hình hiển thị
  return [['art', .50, 12], ['msl', .50, 4], ['inf', .66, 48], ['tank', .76, 10], ['air', .22, 8], ['ship', .90, 5], ['sub', .955, 4], ['jet', .17, 8], ['uav', .3, 6]].filter(l => a[l[0]] > 0).map(([k, ly, mx]) => ({ k, ly, n: Math.min(mx, Math.max(1, Math.ceil(Math.log2(a[k] + 1) * (k === 'inf' ? 5 : 2)))) }));
}
let armyEnemy = -1;
const multi0 = (W, c, en) => en && Engine.warsOf(W, c).length > 1 ? Math.round(c.troops * Engine.kindShare(W, c, en, 'inf')) : 0;
function setArmyEnemy(id) { armyEnemy = id; }
function drawArmy(ctx, w, h, W, c, t, hide) {
  if (hide) {   // chưa có tình báo: chỉ thấy màn sương
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#26364d'); g.addColorStop(1, '#171f2c'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = `rgba(190,200,215,${.05 + .03 * Math.sin(t * .6 + i)})`; ctx.beginPath(); ctx.ellipse(w * (.1 + i * .17) + Math.sin(t * .2 + i) * 20, h * (.35 + (i % 3) * .15), w * .22, h * .08, 0, 0, 7); ctx.fill(); }
    const sc0 = Math.min(1.5, Math.max(.75, w / 900)); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000b'; ctx.lineWidth = 4;
    ctx.font = `700 ${22 * sc0}px "Segoe UI"`; ctx.strokeText(`❓ Quân đội ${c.name}`, w / 2, h * .42); ctx.fillText(`❓ Quân đội ${c.name}`, w / 2, h * .42);
    ctx.font = `${14 * sc0}px "Segoe UI"`; ctx.lineWidth = 3; const m = 'Ta chưa nắm được quân số, vũ khí và bãi thử của nước này.', m2 = 'Cử tình báo ở tab Ngoại giao để xem trong 1 năm.';
    ctx.strokeText(m, w / 2, h * .5); ctx.fillText(m, w / 2, h * .5); ctx.strokeText(m2, w / 2, h * .56); ctx.fillText(m2, w / 2, h * .56); return;
  }
  const E = Engine, T = c.tot, flag = `rgb(${c.color.map(Math.round)})`, sc = Math.min(1.5, Math.max(.75, w / 900));
  const wl = E.warsOf(W, c), war = wl.find(x => (x.a === c.id ? x.b : x.a) === armyEnemy) || wl[0], en = war ? W.countries[war.a === c.id ? war.b : war.a] : null, a = en ? E.armyVs(W, c, en) : E.army(c);
  // nền
  const sky = ctx.createLinearGradient(0, 0, 0, h * .45); sky.addColorStop(0, '#2d4a6e'); sky.addColorStop(1, en ? '#a3735a' : '#c9b78a'); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  const gr = ctx.createLinearGradient(0, h * .4, 0, h); gr.addColorStop(0, '#6f7a45'); gr.addColorStop(1, '#4a5530'); ctx.fillStyle = gr; ctx.fillRect(0, h * .4, w, h * .6); if (typeof btGround === 'function') btGround(ctx, w, h, sc, !en);
  ctx.fillStyle = '#4f5d3a'; ctx.beginPath(); ctx.moveTo(0, h * .4); for (let x = 0; x <= w; x += 30) ctx.lineTo(x, h * .4 - 14 - Math.sin(x * .02) * 10 - Math.sin(x * .05) * 5); ctx.lineTo(w, h * .4); ctx.fill();
  // khu doanh trại: tất cả doanh trại xếp gọn trong một khu có hàng rào (góc trái), binh lính tập trung ở sân bên dưới
  const nb = en ? 0 : Math.min(10, T.Ba + 1), bim = BSPR.barracks, per = Math.min(5, Math.max(1, nb)), bw0 = 78 * sc, bh = 50 * sc, rows0 = Math.ceil(nb / per);
  const cg = { x0: w * .03, y0: h * .42, x1: w * .03 + per * bw0 + 16 * sc, y1: h * .41 + rows0 * (bh * .72) + bh * .5 };
  if (nb > 0) {
    ctx.fillStyle = 'rgba(120,105,75,.35)'; ctx.fillRect(cg.x0, cg.y0, cg.x1 - cg.x0, cg.y1 - cg.y0);
    for (let i = 0; i < nb; i++) {
      const row = Math.floor(i / per), col = i % per, x = cg.x0 + 8 * sc + (col + .5) * bw0, y = cg.y0 + bh * .95 + row * bh * .72, built = i < T.Ba;
      if (bim) { const bhh = bh, bw = bim.naturalWidth * bhh / bim.naturalHeight; if (!built) ctx.globalAlpha = .45; ctx.drawImage(bim, x - bw / 2, y - bhh + bhh * .08, bw, bhh); ctx.globalAlpha = 1; }
      else { const s2 = 16 * sc; ctx.fillStyle = '#d8cfae'; ctx.beginPath(); ctx.moveTo(x - s2, y + s2 * .6); ctx.lineTo(x, y - s2 * .6); ctx.lineTo(x + s2, y + s2 * .6); ctx.fill(); }
    }
    ctx.strokeStyle = '#3a2f20'; ctx.lineWidth = 2.5; ctx.strokeRect(cg.x0, cg.y0, cg.x1 - cg.x0, cg.y1 - cg.y0);   // hàng rào
    ctx.strokeStyle = '#c9b88a'; ctx.lineWidth = 1; ctx.setLineDash([2, 4]); ctx.strokeRect(cg.x0, cg.y0, cg.x1 - cg.x0, cg.y1 - cg.y0); ctx.setLineDash([]);
    const fx = cg.x1 - 4 * sc, fy = cg.y0 - 30 * sc; ctx.fillStyle = '#6b6f7a'; ctx.fillRect(fx, fy, 1.6, 32 * sc); ctx.fillStyle = flag; ctx.beginPath(); ctx.moveTo(fx + 1.6, fy); ctx.lineTo(fx + 22 * sc + Math.sin(t * 4) * 2, fy + 6 * sc); ctx.lineTo(fx + 1.6, fy + 12 * sc); ctx.fill();
  }
  // lều chỉ huy và quân y cạnh khu doanh trại
  if (!en && typeof LS !== 'undefined') {
    const tn = LS.leu, tc = LS['leu-chihuy'], k = Math.min(4, 1 + Math.floor(T.Ba / 2));
    for (let i = 0; i < k; i++) { const im = i === 0 ? tc : tn; if (!im) continue; const tw = (i === 0 ? 66 : 52) * sc, th = im.naturalHeight * tw / im.naturalWidth, x = cg.x1 + 40 * sc + (i >> 1) * 60 * sc, y = h * (.47 + (i & 1) * .1); ctx.drawImage(im, x - tw / 2, y - th, tw, th); }
    if ((T.Mh || 0) > 0 && BSPR.milhosp) { const hm = BSPR.milhosp, hh = 60 * sc, hw = hm.naturalWidth * hh / hm.naturalHeight; ctx.drawImage(hm, w * .47 - hw / 2, h * .66 - hh + 8 * sc, hw, hh); }
  }
  // trạng thái chuyển động theo từng nước
  let S = armyState[c.id]; if (!S) S = armyState[c.id] = { adv: 0, last: t, shots: [] };
  const dt = Math.min(.1, Math.max(0, t - S.last)); S.last = t; S.eng = en ? Math.min(1, (S.eng || 0) + dt * .25) : 0;   // tiến vào mặt trận dần dần
  const bt0 = en && typeof BT !== 'undefined' ? BT[c.id + ':' + en.id] : null, kb = bt0 ? Math.max(-.2, Math.min(.2, (bt0.kills[1] - bt0.kills[0]) * .02)) : 0, target = en ? .5 + Math.max(-.5, Math.min(.5, (war.a === c.id ? war.score : -war.score) * .16 + kb)) : 0;   // thắng thì ép địch sát mép màn hình // đường tiến tới (tỉ lệ chiều rộng)
  S.adv += (target - S.adv) * Math.min(1, dt * .8);
  const frontX = en ? w * (.04 + S.adv * .92) : 0;
  const seaOn = a.ship || a.sub || (en && (E.army(en).ship || E.army(en).sub));
  if (seaOn) { const sg = ctx.createLinearGradient(0, h * .8, 0, h); sg.addColorStop(0, '#2d6a8f'); sg.addColorStop(1, '#123a56'); ctx.fillStyle = sg; ctx.fillRect(0, h * .8, w, h * .2); ctx.strokeStyle = '#ffffff55'; ctx.lineWidth = 1.5; for (let i = 0; i < 14; i++) { const wx = ((i * 97 + t * 14) % (w + 60)) - 30, wy = h * (.82 + (i % 5) * .035); ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 8, wy - 3, wx + 16, wy); ctx.stroke(); } }
  const isNav = u => (u.ship + u.sub) > 0 && (u.ship + u.sub) * 2 >= (u.art + u.tank + u.cav + u.inf / 10);   // lực lượng chủ yếu là hải quân: đánh trên biển
  const draw = (arr, side, col, tint, units) => {
    const nav = en && isNav(units);
    if (nav) {   // phe đánh dưới biển: nền biển cho nửa của mình
      const x0 = side > 0 ? 0 : frontX, x1 = side > 0 ? frontX : w, sg2 = ctx.createLinearGradient(0, h * .4, 0, h); sg2.addColorStop(0, '#3f86ad'); sg2.addColorStop(1, '#0f3350');
      ctx.fillStyle = sg2; ctx.fillRect(x0, h * .4, x1 - x0, h * .6); ctx.strokeStyle = '#ffffff55'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 16; i++) { const wx = x0 + ((i * 83 + t * 16) % Math.max(60, x1 - x0)), wy = h * (.46 + (i % 7) * .07); ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 9, wy - 3, wx + 18, wy); ctx.stroke(); }
    }
    const ZN = { art: [.56, .76, .50, .68, 'Bãi pháo binh'], tank: [.78, .98, .50, .68, 'Bãi xe tăng'], msl: [.78, .98, .76, .93, 'Bãi tên lửa'], inf: [.03, .50, .76, .97, 'Sân tập trung quân'] };
    if (!en && side > 0) {   // thời bình: mỗi loại quân có một khu riêng, có nền và biển tên
      ctx.save(); ctx.textAlign = 'center'; ctx.font = `600 ${11 * sc}px "Segoe UI"`;
      for (const k of ['art', 'tank', 'msl', 'inf']) { if (!(units[k] > 0)) continue; const [a0, a1, b0, b1, nm] = ZN[k], zx = w * a0, zy = h * b0, zw = w * (a1 - a0), zh = h * (b1 - b0);
        ctx.fillStyle = k === 'inf' ? 'rgba(150,130,90,.38)' : 'rgba(95,90,80,.42)'; ctx.fillRect(zx, zy, zw, zh); ctx.strokeStyle = '#f5e6a8aa'; ctx.setLineDash([7, 5]); ctx.lineWidth = 1.5; ctx.strokeRect(zx, zy, zw, zh); ctx.setLineDash([]);
        ctx.fillStyle = '#0009'; ctx.fillRect(zx + zw / 2 - 48 * sc, zy - 14 * sc, 96 * sc, 14 * sc); ctx.fillStyle = '#fff'; ctx.fillText(`${nm}: ${Math.round(units[k])}`, zx + zw / 2, zy - 3 * sc); }
      ctx.restore();
    }
    for (const L of armyLayout(units, w, sc)) {
      if (!en && ZN[L.k] && side > 0) {   // vẽ trong khu riêng
        const [a0, a1, b0, b1] = ZN[L.k], zx = w * a0 + 12 * sc, zw = w * (a1 - a0) - 24 * sc, zy = h * b0, zh = h * (b1 - b0);
        if (L.k === 'inf') {
          const fr = q => typeof LS !== 'undefined' ? LS['ls-sung-' + (q.mv ? 1 + Math.floor(q.ph * .7) % 4 : 2)] : null, P0 = S.peace = S.peace || { sd: [], gd: [] };
          while (P0.sd.length < L.n) P0.sd.push({ x: zx + Math.random() * zw, y: zy + zh * (.15 + Math.random() * .8), tx: 0, ty: 0, wait: Math.random() * 3, v: 16 + Math.random() * 10, ph: Math.random() * 9, f: 1, mv: false });
          P0.sd.length = L.n;
          for (const q of P0.sd) {   // đi bộ tự nhiên: chọn điểm đến, đi tới, dừng nghỉ, rồi đi tiếp
            if (q.wait > 0) { q.wait -= dt; q.mv = false; if (q.wait <= 0) { q.tx = zx + Math.random() * zw; q.ty = zy + zh * (.12 + Math.random() * .85); q.mv = true; } }
            else { const dx = q.tx - q.x, dy = q.ty - q.y, d = Math.hypot(dx, dy); if (d < 4) { q.wait = 1.5 + Math.random() * 5; q.mv = false; } else { const sp = q.v * sc * dt; /* bước chậm */ q.x += dx / d * Math.min(sp, d); q.y += dy / d * Math.min(sp, d) * .6; if (Math.abs(dx) > 3) q.f = dx > 0 ? 1 : -1; q.ph += dt * q.v * .5; q.mv = true; } }
          }
          const order = P0.sd.slice().sort((p, q) => p.y - q.y), hg = 40 * sc;
          for (const q of order) {
            const im = fr(q); if (!im) { fallbackUnit(ctx, 'inf', q.x, q.y, sc * 1.1, q.ph, '#4b6b3a', q.f < 0); continue; }
            const wd = im.naturalWidth * hg / im.naturalHeight, bob = q.mv ? Math.abs(Math.sin(q.ph * .7 * Math.PI)) * 1.4 * sc : 0, lean = 0;
            ctx.fillStyle = '#0003'; ctx.beginPath(); ctx.ellipse(q.x, q.y, wd * .3, 3 * sc, 0, 0, 7); ctx.fill();
            ctx.save(); ctx.translate(q.x, q.y - bob); ctx.rotate(lean); if (q.f < 0) ctx.scale(-1, 1); ctx.drawImage(im, -wd / 2, -hg, wd, hg); ctx.restore();
          }
          const im = fr({ mv: true, ph: t * 5 });
          if (nb > 0) {   // lính gác đi tuần quanh hàng rào khu doanh trại
            const ng = Math.min(4, 1 + Math.floor(nb / 3)), rw = cg.x1 - cg.x0 + 14 * sc, rh = cg.y1 - cg.y0 + 14 * sc, perim = 2 * (rw + rh), hg2 = 40 * sc;
            for (let g = 0; g < ng; g++) {
              let u = ((t * 15 * sc + g * perim / ng) % perim), px, py, fdir;
              if (u < rw) { px = u; py = 0; fdir = 1; } else if (u < rw + rh) { px = rw; py = u - rw; fdir = 1; } else if (u < 2 * rw + rh) { px = rw - (u - rw - rh); py = rh; fdir = -1; } else { px = 0; py = rh - (u - 2 * rw - rh); fdir = -1; }
              const gx = cg.x0 - 7 * sc + px, gy = cg.y0 - 7 * sc + py, bob = Math.abs(Math.sin(t * 6 + g * 2)) * 2 * sc;
              if (im) { const wd = im.naturalWidth * hg2 / im.naturalHeight; ctx.fillStyle = '#0003'; ctx.beginPath(); ctx.ellipse(gx, gy, wd * .3, 3 * sc, 0, 0, 7); ctx.fill(); ctx.save(); ctx.translate(gx, gy - bob); if (fdir < 0) ctx.scale(-1, 1); ctx.drawImage(im, -wd / 2, -hg2, wd, hg2); ctx.restore(); ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(gx, gy - hg2 - 4 * sc - bob, 2.2 * sc, 0, 7); ctx.fill(); }
              else fallbackUnit(ctx, 'inf', gx, gy, sc * 1.1, t * 6, '#4b6b3a', fdir < 0);
            }
          }
        } else {
          const def = SPRITE_DEF[L.k], hh = def.h * sc * .8, im0 = SPR[L.k], aw = im0 ? (im0.width / def.n) * hh / im0.height : hh * 1.6, cols = Math.max(1, Math.floor(zw / (aw * 1.05))), rows = Math.ceil(L.n / cols), rstep = rows > 1 ? Math.min(hh * .62, (zh - hh - 4 * sc) / (rows - 1)) : 0;
          for (let i = 0; i < L.n; i++) {   // mọi khí tài xếp thẳng hàng, quay mũi ra ngoài (phía mép phải, xa doanh trại)
            const r = Math.floor(i / cols), cI = i % cols, x = zx + (cI + .5) * (zw / cols), y = zy + hh + 3 * sc + r * rstep;
            if (!drawSpr(ctx, L.k, 0, x, y, hh, false, 0)) fallbackUnit(ctx, L.k, x, y, sc * 1.1, 0, flag, false);
          }
        }
        continue;
      }
      if (nav && ['inf', 'cav', 'art', 'tank'].includes(L.k)) continue;
      if (en && (L.k === 'inf' || L.k === 'cav' || L.k === 'jet')) continue;   // máy bay do chiến trường vẽ để bay và thả bom đúng phía địch   // bộ binh do chiến trường vẽ riêng từng người
      const def = SPRITE_DEF[L.k], hh = (def.h * sc) * (L.k === 'air' ? 1.1 : 1);
      for (let i = 0; i < L.n; i++) {
        const row = i % 3, col2 = Math.floor(i / 3), seed = i * 1.7 + L.k.length;
        let x, y = h * L.ly + row * 14 * sc * (L.k === 'inf' ? 1 : .6), moving = true, ph = t * (L.k === 'cav' ? 9 : L.k === 'tank' ? 3 : 6) + seed;
        if (L.k === 'air') { const per = 14 + i; const u = ((t / per + i * .13) % 1); x = side > 0 ? -60 + u * (w + 120) : w + 60 - u * (w + 120); y = h * (.14 + .06 * (i % 3)) + Math.sin(t + i) * 6; }
        else if (L.k === 'jet') { const per = 6 + i * .7, u = ((t / per + i * .21) % 1); x = side > 0 ? -60 + u * (w + 120) : w + 60 - u * (w + 120); y = h * (.1 + .05 * (i % 4)) + Math.sin(t * 2 + i) * 4; moving = true; }
        else if (L.k === 'uav') { x = side > 0 ? w * (.22 + (i % 6) * .06) + Math.sin(t * .6 + i) * 24 : w - (w * (.22 + (i % 6) * .06) + Math.sin(t * .6 + i) * 24); y = h * (.22 + .03 * (i % 3)) + Math.sin(t * 1.3 + i) * 5; moving = false; }
        else if (L.k === 'ship') { x = side > 0 ? w * .1 + i * 78 * sc + Math.sin(t * .7 + i) * 6 : w - (w * .1 + i * 78 * sc + Math.sin(t * .7 + i) * 6); y = (nav ? h * (.66 + (i % 3) * .06) : h * .88 + (i % 2) * 14 * sc) + Math.sin(t * 1.6 + i) * 2; moving = false; }
        else if (L.k === 'sub') { x = side > 0 ? w * .16 + i * 90 * sc + Math.sin(t * .5 + i) * 10 : w - (w * .16 + i * 90 * sc + Math.sin(t * .5 + i) * 10); y = (nav ? h * (.84 + (i % 2) * .05) : h * .955) + Math.sin(t + i) * 2; moving = false; }
        else if (L.k === 'msl') { x = side > 0 ? w * .08 + i * 44 * sc : w - (w * .08 + i * 44 * sc); moving = false; }
        else if (L.k === 'art') { x = side > 0 ? w * .12 + col2 * 40 * sc + row * 8 : w - (w * .12 + col2 * 40 * sc); moving = !!en && Math.abs(S.adv - target) > .02; }
        else if (en) { // chiến tranh: tiến sát mặt trận rồi dao động giao chiến
          const depth = 16 * sc * col2 + row * 7 * sc, home = side > 0 ? 40 * sc + col2 * 14 * sc : w - 40 * sc - col2 * 14 * sc, base = side > 0 ? frontX - 22 * sc - depth : frontX + 22 * sc + depth;
          const lunge = Math.abs(Math.sin(t * 1.6 + seed)) * 20 * sc * S.eng;   // lao vào đối phương rồi lùi lại, hai bên đối đầu
          x = home + (base - home) * S.eng + (side > 0 ? lunge : -lunge); moving = true;
        } else { // thời bình: diễu hành qua lại trong khu của mình
          const span = w * .55, u = (t * (L.k === 'cav' ? 22 : L.k === 'tank' ? 16 : 14) * sc + seed * 30 + col2 * 30) % (2 * span), px = u < span ? u : 2 * span - u, dirR = u < span; x = 30 * sc + px; if (!dirR && side > 0) { /* quay đầu */ } if (side < 0) x = w - x; }
        const faceR = en ? side > 0 : (L.k === 'air' ? side > 0 : (() => { const span = w * .55, u = (t * (L.k === 'cav' ? 22 : L.k === 'tank' ? 16 : 14) * sc + seed * 30 + col2 * 30) % (2 * span); return u < span; })());
        const flip = L.k === 'jet' ? side < 0 : en ? side < 0 : (side > 0 ? !faceR : faceR);   // máy bay bay sang phải thì giữ nguyên ảnh (mũi hướng phải), bay sang trái thì lật; còn lại khi giao tranh hai bên quay mặt vào nhau
        if (L.k === 'sub') { ctx.save(); ctx.globalAlpha = .75; }
        if (!drawSpr(ctx, L.k, Math.floor(ph * .8), x, y, hh, flip, tint)) fallbackUnit(ctx, L.k, x, y, sc * 1.1, ph, col, flip);
        if (L.k === 'sub') ctx.restore();
        if (en && (L.k === 'ship' || L.k === 'sub')) {   // pháo hạm bắn đạn đạo, tàu ngầm phóng ngư lôi
          const dirv = side > 0 ? 1 : -1, per = L.k === 'ship' ? 2.6 : 4.2, ph2 = ((t + i * .9) % per) / per, tx = side > 0 ? frontX + 40 * sc : w - frontX - 40 * sc;
          if (L.k === 'ship') {
            if (ph2 < .1) { ctx.fillStyle = 'rgba(255,220,120,.9)'; ctx.beginPath(); ctx.arc(x + dirv * 30 * sc, y - 12 * sc, (9 - ph2 * 60) * sc, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(230,230,230,.5)'; ctx.beginPath(); ctx.arc(x + dirv * 38 * sc, y - 18 * sc - ph2 * 80, 8 * sc, 0, 7); ctx.fill(); }
            if (ph2 < .55) { const u = ph2 / .55, bx = x + (tx - x) * u, by = y - 14 * sc - Math.sin(u * Math.PI) * h * .32 + (h * .55 - y + 14 * sc) * u * .6; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, 3 * sc, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,200,120,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx - dirv * 14 * sc, by + 4 * sc); ctx.lineTo(bx, by); ctx.stroke(); }
            else if (ph2 < .8) blast(ctx, tx + Math.sin(i * 5 + Math.floor((t + i * .9) / per)) * 80 * sc, h * .58 + (i % 3) * 18 * sc, (ph2 - .55) / .25, 34 * sc);
          } else {
            if (ph2 < .5) { const u = ph2 / .5, bx = x + dirv * (30 * sc + u * (Math.abs(tx - x) - 30 * sc)); ctx.strokeStyle = 'rgba(220,240,255,.55)'; ctx.lineWidth = 2.5 * sc; ctx.beginPath(); ctx.moveTo(x + dirv * 28 * sc, y - 3 * sc); ctx.lineTo(bx * (side > 0 ? 1 : 1) + (side > 0 ? 0 : 0), y - 3 * sc + u * -h * .05); ctx.stroke(); ctx.fillStyle = '#ffd36a'; ctx.beginPath(); ctx.arc(bx, y - 3 * sc - u * h * .05, 3.5 * sc, 0, 7); ctx.fill(); for (let q = 0; q < 6; q++) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(bx - dirv * q * 9 * sc, y - 6 * sc - q * 2 - Math.abs(Math.sin(t * 6 + q)) * 3, 2 * sc, 0, 7); ctx.fill(); } }
            else if (ph2 < .72) blast(ctx, tx, y - h * .05 - 4 * sc, (ph2 - .5) / .22, 30 * sc);
          }
        }
        if (en && (L.k === 'jet' || L.k === 'uav')) {   // oanh tạc: thả bom / bắn tên lửa xuống mặt trận
          const per = L.k === 'jet' ? 3.2 : 3.8, ph2 = ((t + i * .7) % per) / per, dirv = side > 0 ? 1 : -1, gx = frontX + dirv * (-40 + (i % 3) * 36) * sc * (side > 0 ? 1 : -1) * -1;
          if (L.k === 'jet' && ph2 < .6) { const bx = x, by = y + 4 * sc + ph2 / .6 * (h * .6 - y); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.ellipse(bx, by, 2.5 * sc, 5 * sc, 0, 0, 7); ctx.fill(); }
          if (L.k === 'jet' && ph2 >= .6 && ph2 < .85) blast(ctx, x, h * (.6 + (i % 3) * .06), (ph2 - .6) / .25, 36 * sc);
          if (L.k === 'uav' && ph2 < .3) { const u = ph2 / .3, bx = x + (gx - x) * u, by = y + (h * .62 - y) * u; ctx.strokeStyle = 'rgba(255,90,70,.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(gx, h * .62); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, 3 * sc, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,180,90,.7)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(bx - (gx - x) * .04, by - (h * .62 - y) * .04); ctx.lineTo(bx, by); ctx.stroke(); }
          if (L.k === 'uav' && ph2 >= .3 && ph2 < .52) blast(ctx, gx, h * .62, (ph2 - .3) / .22, 32 * sc);
        }
        if (en && L.k === 'art' && ((t * 0.7 + i * .4) % 3) < .12) { ctx.fillStyle = '#ffd35a'; ctx.beginPath(); ctx.arc(x + (side > 0 ? 28 : -28) * sc, y - 18 * sc, 7 * sc, 0, 7); ctx.fill(); }
        if (L.k === 'msl' && en && ((t * .25 + i * .3) % 1) < .06) { ctx.fillStyle = 'rgba(255,200,90,.7)'; ctx.beginPath(); ctx.arc(x, y - 22 * sc - ((t * .25 + i * .3) % 1) * 900, 8 * sc, 0, 7); ctx.fill(); }
      }
    }
  };
  draw(null, 1, flag, 0, a);
  if (en) {
    const ea = E.armyVs(W, en, c); draw(null, -1, `rgb(${en.color.map(Math.round)})`, 150, ea);
    { const pa0 = E.power(c, false), pb0 = E.power(en, true); drawBattleField(ctx, w, h, W, c, en, t, dt, sc, a, ea, flag, `rgb(${en.color.map(Math.round)})`, frontX, pa0 / (pa0 + pb0 + 1e-9) , pb0 / (pa0 + pb0 + 1e-9)); }
    ctx.strokeStyle = '#ff5a4a99'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(frontX, h * .42); ctx.lineTo(frontX, h - 14); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = `700 ${16 * sc}px "Segoe UI"`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000b'; ctx.lineWidth = 4;
    const lab = `⚔️ Chiến tranh với ${en.name}`; ctx.strokeText(lab, w / 2, 56 * sc); ctx.fillText(lab, w / 2, 56 * sc);
    const sc2 = war.a === c.id ? war.score : -war.score, bw = 200 * sc, bx = w / 2 - bw / 2;
    ctx.fillStyle = '#0008'; ctx.fillRect(bx, 66 * sc, bw, 10 * sc); ctx.fillStyle = sc2 >= 0 ? '#4fd1a1' : '#ff6b6b'; ctx.fillRect(bx + bw / 2, 66 * sc, sc2 / 2 * bw / 2, 10 * sc); ctx.fillStyle = '#fff'; ctx.fillRect(bx + bw / 2 - 1, 64 * sc, 2, 14 * sc);
  } else { ctx.font = `${13 * sc}px "Segoe UI"`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffffcc'; ctx.fillText('🕊️ Đang hòa bình — quân đội diễu hành, huấn luyện', w / 2, 56 * sc); }
  // chú thích biên chế
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000b'; ctx.lineWidth = 4; ctx.font = `700 ${15 * sc}px "Segoe UI"`;
  const l1 = `⚔️ ${c.name}: ${Math.round(c.troops)} quân${multi0(W, c, en) ? ' (' + multi0(W, c, en) + ' ở trận này)' : ''} · ${T.Ba} doanh trại · sức mạnh ${Math.round(E.power(c, false))}`;
  ctx.strokeText(l1, 14, 76 * sc); ctx.fillText(l1, 14, 76 * sc);
  ctx.font = `${12 * sc}px "Segoe UI"`; ctx.lineWidth = 3; const multi = en && E.warsOf(W, c).length > 1, parts = (multi ? '🎯 Giao cho trận này: ' : '') + (Object.keys(UNIT_NAME).filter(k => Math.round(a[k]) > 0).map(k => `${UNIT_NAME[k]} ${Math.round(a[k])}`).join(' · ') || 'Chưa có quân');
  ctx.strokeText(parts, 14, 94 * sc); ctx.fillText(parts, 14, 94 * sc);
}

/* ───────── Bãi thử vũ khí ───────── */
function drawRange(ctx, w, h, W, c, now, anim) {
  const A = Engine.A(c), last = A.last, sc = w / 800 > .7 ? w / 800 : .7, hz = h * .46, cxm = w * .5, cym = h * .66;
  const g = ctx.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#2b4c7e'); g.addColorStop(1, '#e8c89a'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, hz);
  const g2 = ctx.createLinearGradient(0, hz, 0, h); g2.addColorStop(0, '#c9a572'); g2.addColorStop(1, '#8b6b3e'); ctx.fillStyle = g2; ctx.fillRect(0, hz, w, h - hz);
  ctx.fillStyle = '#6b5a45'; ctx.beginPath(); ctx.moveTo(0, hz); for (let x = 0; x <= w; x += 30) ctx.lineTo(x, hz - 14 * sc - 10 * sc * Math.sin(x * .013 + 1)); ctx.lineTo(w, hz); ctx.fill();
  const R = last ? Math.max(.06, last.rad) : .2, maxR = Math.min(w * .42, 330 * sc), rr = R * maxR * 1.0;
  const e = anim ? now - anim.t0 : 99, nuke = last && last.dmg >= .25;
  // thị trấn mục tiêu
  const homes = []; for (let i = 0; i < 34; i++) { const a = i * 2.399, d = Math.sqrt(i / 34) * maxR * 1.05; homes.push([cxm + Math.cos(a) * d, cym + Math.sin(a) * d * .45, d]); }
  homes.sort((p, q) => p[1] - q[1]);
  const reach = e < 99 ? Math.min(1, Math.max(0, (e - .5) / 1.6)) * rr : (last ? rr : 0);
  for (const [x, y, d] of homes) {
    const dead = last && d <= reach, s = 11 * sc, hi = Math.round(d * 7 + x) % 3 === 0 ? 'muc-nha2' : 'muc-nha1', sz = (hi === 'muc-nha2' ? 34 : 26) * sc * (.8 + y / h * .5);
    if (dead) { if (rspr(ctx, 'muc-dung', x, y, 24 * sc * (.8 + y / h * .5))) continue; ctx.fillStyle = '#2b2520'; ctx.fillRect(x - s * .6, y - 2, s * 1.2, 3 * sc); ctx.fillStyle = '#4a3f33'; ctx.fillRect(x - s * .3, y - 4, s * .5, 3); continue; }
    if (rspr(ctx, hi, x, y, sz)) continue;
    ctx.fillStyle = '#d8c9b0'; ctx.fillRect(x - s / 2, y - s, s, s); ctx.fillStyle = '#b5523b'; ctx.beginPath(); ctx.moveTo(x - s * .6, y - s); ctx.lineTo(x, y - s * 1.5); ctx.lineTo(x + s * .6, y - s); ctx.fill();
  }
  if (last) { rspr(ctx, 'muc-ho', cxm, cym + 6 * sc, Math.min(70 * sc, 30 + rr * .12), Math.min(1, .35 + (e < 99 ? Math.min(1, e / 3) : 1))); }
  rspr(ctx, 'muc-bia', w * .66, h * .93, 44 * sc); rspr(ctx, 'muc-xe', w * .34, h * .9, 40 * sc, last && last.dmg >= .12 ? 1 : .0);
  // cơ sở bãi thử đặt trên mặt đất, mỗi cơ sở xây thêm sẽ xuất hiện thêm
  { const Tt = c.tot || {}, rg = Math.max(1, Tt.Rg || 1), grd = h * .88;
    const place = [['bai-thap', w * .06, h * .66, 96], ['bai-radar', w * .93, h * .62, 70], ['bai-bon', w * .88, h * .86, 54], ['bai-nha', w * .2, h * .88, 56], ['bai-giandai', w * .78, h * .6, 112]];
    const nShow = Math.min(place.length, 1 + rg * 2 + (Tt.Mt ? 1 : 0));
    for (let i = nShow - 1; i >= 0; i--) { const [k, px, py, hh] = place[i]; if (!rspr(ctx, k, px, py, hh * sc)) { ctx.fillStyle = '#555'; ctx.fillRect(px - 30 * sc, py - 26 * sc, 60 * sc, 26 * sc); } }
    if (!rspr(ctx, 'bai-ham', w * .1, h * .84, 74 * sc)) { ctx.fillStyle = '#555'; ctx.fillRect(w * .08, h * .82, 70 * sc, 26 * sc); ctx.fillStyle = '#222'; ctx.fillRect(w * .08 + 8 * sc, h * .82 + 6 * sc, 54 * sc, 8 * sc); } }
  if (anim && e < 6) {
    const fl = Math.max(0, 1 - e / .35); if (fl > 0) { ctx.fillStyle = `rgba(255,255,230,${fl * .85})`; ctx.fillRect(0, 0, w, h); }
    if (e >= 0) {
      const k = Math.min(1, e / 1.8), fr = rr * (nuke ? .55 : .35) * (1 - Math.exp(-4 * k)) + 4, a2 = Math.max(0, 1 - e / 5);
      const gr = ctx.createRadialGradient(cxm, cym - fr * .25, 2, cxm, cym - fr * .25, fr); gr.addColorStop(0, `rgba(255,250,200,${a2})`); gr.addColorStop(.5, `rgba(255,150,40,${a2 * .9})`); gr.addColorStop(1, 'rgba(120,40,10,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cxm, cym - fr * .25, fr, fr * .8, 0, 0, 7); ctx.fill();
      if (nuke && e > .6) { const st = Math.min(1, (e - .6) / 2.5), sh = rr * 1.2 * st; ctx.fillStyle = `rgba(70,55,50,${a2})`; ctx.fillRect(cxm - 14 * sc, cym - sh, 28 * sc, sh); ctx.beginPath(); ctx.ellipse(cxm, cym - sh, 60 * sc * st + 10, 30 * sc * st + 6, 0, 0, 7); ctx.fill(); }
      ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, .7 - e / 2.5)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cxm, cym, reach * 1.05 + 5, (reach * 1.05 + 5) * .45, 0, 0, 7); ctx.stroke();
    }
  }
  const k = w / (ctx.canvas.getBoundingClientRect().width || w); ctx.textAlign = 'left'; ctx.lineWidth = 4 * k; ctx.strokeStyle = '#000b'; ctx.fillStyle = '#fff';
  const W2 = Engine.WP, l1 = 'Bãi thử vũ khí — ' + c.name, l2 = !c.tot || c.tot.Rg < 1 ? 'Chưa có bãi thử. Hãy xây "Bãi thử vũ khí" ở tab 💣 Vũ khí.' : last ? `Lần thử ${last.n}: ${W2[last.id].n} · sát thương ${(last.dmg * 100).toFixed(0)}% dân · phá hủy ${(last.rad * 100).toFixed(0)}% công trình (vòng ngoài = phạm vi phá hủy)` : 'Chưa thử nghiệm. Vào tab 💣 Vũ khí, bấm "💥 Thử" ở một loại vũ khí.';
  ctx.font = `700 ${15 * k}px "Segoe UI",sans-serif`; ctx.strokeText(l1, 12 * k, h - 40 * k); ctx.fillText(l1, 12 * k, h - 40 * k);
  ctx.font = `${12.5 * k}px "Segoe UI",sans-serif`; ctx.lineWidth = 3 * k; ctx.strokeText(l2, 12 * k, h - 20 * k); ctx.fillText(l2, 12 * k, h - 20 * k);
}
