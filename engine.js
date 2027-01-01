/* engine.js — lõi mô phỏng "Thế Giới Sống"
   Chạy được cả trong trình duyệt (window.Engine) lẫn Node (module.exports) để kiểm tra số liệu.
   Mọi con số là tự đặt cho bản dựng thử, không lấy từ nguồn nào. */
(function (root) {
'use strict';

const GW = 150, GH = 84, SEA = 65535;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function R(W) { // số ngẫu nhiên của thế giới (lưu được trạng thái)
  const a = (W.rs = (W.rs + 0x6D2B79F5) | 0);
  let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}

/* ───────── Danh mục ───────── */
const B = {
  house:    { n: 'Nhà ở',            cost: 30,  dur: 10,  priv: true },
  farm:     { n: 'Trang trại',       cost: 40,  dur: 15,  priv: true },
  mine:     { n: 'Mỏ khoáng sản',    cost: 60,  dur: 25,  priv: true },
  factory:  { n: 'Nhà máy',          cost: 150, dur: 45,  priv: true },
  market:   { n: 'Chợ & thương mại', cost: 80,  dur: 20,  priv: true },
  school:   { n: 'Trường học',       cost: 250, dur: 30 },
  hospital: { n: 'Bệnh viện',        cost: 300, dur: 40 },
  infra:    { n: 'Đường & cảng',     cost: 300, dur: 50 },
  barracks: { n: 'Doanh trại',       cost: 200, dur: 25 },
  milhosp:  { n: 'Bệnh viện quân y', cost: 500, dur: 50 },
  lab:      { n: 'Viện nghiên cứu',  cost: 600, dur: 75 },
  arsenal:  { n: 'Xưởng vũ khí',     cost: 700, dur: 70 },
  range:    { n: 'Bãi thử vũ khí',   cost: 600, dur: 60 },
  matlab:   { n: 'Cơ sở vật liệu đặc biệt', cost: 1200, dur: 90 },
  stadium:  { n: 'Sân vận động',     cost: 1500, dur: 90 },
  airport:  { n: 'Sân bay',          cost: 2000, dur: 120 },
};
const BKEYS = Object.keys(B);
const PRIV = BKEYS.filter(k => B[k].priv);

const MINS = {
  nong:      { n: 'Bộ Nông nghiệp', ic: '🌾', b: ['farm'], ms: [
    ['Tự cung lương thực', { foodKeep: 30 }], ['Xuất khẩu nông sản', { foodKeep: -12, trade: .08 }], ['Cải tạo đồng ruộng', { farm: .12 }]] },
  congthuong:{ n: 'Bộ Công thương', ic: '🏭', b: ['mine', 'factory', 'market'], ms: [
    ['Công nghiệp hóa', { factory: .1, mine: .05 }], ['Thương mại hóa', { trade: .15 }], ['Cải cách thuế quan', { taxEff: .08 }]] },
  giaoduc:   { n: 'Bộ Giáo dục', ic: '🎓', b: ['school'], ms: [
    ['Phổ cập giáo dục', { edu: 8 }], ['Đào tạo kỹ sư', { sci: .1 }], ['Giáo dục nghề', { factory: .05, farm: .05 }]] },
  yte:       { n: 'Bộ Y tế', ic: '🏥', b: ['hospital'], ms: [
    ['Y tế dự phòng', { health: 8 }], ['Khuyến sinh', { popGrow: .3 }], ['Y tế quân đội', { mil: .05, health: 3 }]] },
  xaydung:   { n: 'Bộ Xây dựng & Giao thông', ic: '🛣️', b: ['infra', 'house', 'stadium', 'airport'], ms: [
    ['Mạng lưới đường', { trade: .1, build: .1 }], ['Nhà ở xã hội', { popCap: .15 }], ['Công trường tốc độ', { build: .2 }]] },
  quocphong: { n: 'Bộ Quốc phòng', ic: '🛡️', b: ['barracks', 'milhosp'], ms: [
    ['Phòng thủ vững chắc', { mil: .1, stab: 3 }], ['Tinh binh', { mil: .2 }], ['Dân quân', { troopCost: .3 }]] },
  khoahoc:   { n: 'Bộ Khoa học', ic: '🔬', b: ['lab'], ms: [
    ['Nghiên cứu cơ bản', { sci: .15 }], ['Ứng dụng công nghiệp', { factory: .08, farm: .05 }], ['Hợp tác quốc tế', { sci: .08, trade: .05 }]] },
  ngoaigiao: { n: 'Bộ Ngoại giao', ic: '🤝', b: [], ms: [
    ['Hòa hiếu', { relGain: 1.5 }], ['Ngoại giao kinh tế', { trade: .12 }], ['Cứng rắn', { mil: .08, relGain: -1 }]] },
};
const MKEYS = Object.keys(MINS);

const TECHS = [
  { id: 'nong1', n: 'Cày sắt', br: 'Nông nghiệp', cost: 4800, req: [], fx: { farm: .10 } },
  { id: 'nong2', n: 'Thủy lợi', br: 'Nông nghiệp', cost: 12000, req: ['nong1'], fx: { farm: .15 } },
  { id: 'nong3', n: 'Cơ giới nông nghiệp', br: 'Nông nghiệp', cost: 38400, req: ['nong2', 'cong2'], fx: { farm: .25 } },
  { id: 'cong1', n: 'Luyện kim', br: 'Công nghiệp', cost: 7200, req: [], fx: { mine: .15 } },
  { id: 'cong2', n: 'Máy hơi nước', br: 'Công nghiệp', cost: 19200, req: ['cong1'], fx: { factory: .20, mine: .10 } },
  { id: 'cong3', n: 'Điện khí hóa', br: 'Công nghiệp', cost: 48000, req: ['cong2'], fx: { factory: .25, build: .10 } },
  { id: 'gd1', n: 'Chữ viết phổ cập', br: 'Giáo dục', cost: 6000, req: [], fx: { edu: 8 } },
  { id: 'gd2', n: 'In ấn', br: 'Giáo dục', cost: 14400, req: ['gd1'], fx: { sci: .10 } },
  { id: 'gd3', n: 'Đại học', br: 'Giáo dục', cost: 33600, req: ['gd2'], fx: { sci: .20, edu: 10 } },
  { id: 'yt1', n: 'Vệ sinh công cộng', br: 'Y tế', cost: 8400, req: [], fx: { health: 8 } },
  { id: 'yt2', n: 'Kháng sinh', br: 'Y tế', cost: 36000, req: ['yt1', 'gd2'], fx: { health: 15, popGrow: .15 } },
  { id: 'tm1', n: 'Đường sắt', br: 'Thương mại', cost: 16800, req: ['cong1'], fx: { trade: .20, build: .10 } },
  { id: 'tm2', n: 'Ngân hàng', br: 'Thương mại', cost: 21600, req: ['gd1'], fx: { taxEff: .10 } },
  { id: 'tm3', n: 'Vận tải viễn dương', br: 'Thương mại', cost: 43200, req: ['tm1'], fx: { trade: .30 } },
  { id: 'qs1', n: 'Luyện thép', br: 'Quân sự', cost: 12000, req: ['cong1'], fx: { mil: .15 } },
  { id: 'qs2', n: 'Thuốc súng', br: 'Quân sự', cost: 28800, req: ['qs1'], fx: { mil: .25 } },
  { id: 'vk1', n: 'Thuốc nổ công nghiệp', br: 'Vũ khí', cost: 30000, req: ['qs2'], fx: { mil: .05 } },
  { id: 'vk2', n: 'Hàng không', br: 'Vũ khí', cost: 60000, req: ['qs2', 'cong3'], fx: { mil: .05 } },
  { id: 'vk3', n: 'Tên lửa', br: 'Vũ khí', cost: 90000, req: ['vk2', 'gd3'], fx: { mil: .05 } },
  { id: 'vk4', n: 'Vật lý hạt nhân', br: 'Vũ khí', cost: 150000, req: ['gd3', 'cong3'], fx: { sci: .05 } },
  { id: 'vk5', n: 'Nhiệt hạch', br: 'Vũ khí', cost: 320000, req: ['vk4', 'vk3'], fx: { sci: .05 } },
  { id: 'hq1', n: 'Hải quân hiện đại', br: 'Quân sự', cost: 55000, req: ['tm3', 'qs2'], fx: { mil: .05 } },
  { id: 'hq2', n: 'Tàu ngầm', br: 'Quân sự', cost: 85000, req: ['hq1', 'cong3'], fx: { mil: .05 } },
  { id: 'qs3', n: 'Cơ giới quân sự', br: 'Quân sự', cost: 62400, req: ['qs2', 'cong3'], fx: { mil: .40 } },
];
const TECH = {}; TECHS.forEach(t => TECH[t.id] = t);

const GOODS = ['food', 'mats', 'goods'];
const PRICE = { food: 1.6, mats: 2.2, goods: 5.5 };
const GNAME = { food: 'Lương thực', mats: 'Nguyên liệu', goods: 'Hàng hóa' };
const CONT = ['Châu Á', 'Châu Âu', 'Châu Phi', 'Bắc Mỹ', 'Nam Mỹ', 'Châu Đại Dương'];

const PRE = ['Ar', 'Bel', 'Cal', 'Dor', 'El', 'Fen', 'Gal', 'Hel', 'Isk', 'Jor', 'Kal', 'Lor', 'Mar', 'Nor', 'Or', 'Pel', 'Qir', 'Ras', 'Sel', 'Tar', 'Ul', 'Val', 'Wen', 'Xan', 'Yor', 'Zar', 'Am', 'Bor', 'Cer', 'Dal', 'Eri', 'Fal', 'Gor', 'Hav', 'Ivo', 'Kes', 'Lum', 'Mir', 'Nav', 'Ost'];
const SUF = ['dia', 'land', 'mark', 'via', 'nia', 'stan', 'ora', 'ria', 'ton', 'gard', 'os', 'heim', 'mere', 'ova'];
const CSUF = ['ville', 'port', 'burg', 'ton', 'ford', 'haven', 'by', 'wick', 'cester', 'dale', 'polis', 'grad'];
const FN = ['An', 'Bình', 'Cường', 'Dũng', 'Hà', 'Khoa', 'Lan', 'Minh', 'Nam', 'Phong', 'Quang', 'Sơn', 'Thảo', 'Việt', 'Yến', 'Alex', 'Maria', 'Chen', 'Ivan', 'Omar', 'Sofia', 'Kenji', 'Priya', 'Lucas', 'Amara', 'Hugo', 'Elena', 'Tariq'];
const LN = ['Nguyễn', 'Trần', 'Lê', 'Smith', 'Garcia', 'Wang', 'Kim', 'Ivanov', 'Santos', 'Müller', 'Okafor', 'Rossi', 'Tanaka', 'Singh', 'Dubois', 'Haddad'];

function pick(W, arr) { return arr[Math.floor(R(W) * arr.length)]; }
function pname(W) { return pick(W, FN) + ' ' + pick(W, LN); }
function hsl2rgb(h, s, l) {
  s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}

/* ───────── Địa hình ───────── */
function makeNoise(seed) {
  const r = mulberry32(seed), N = 64, lat = new Float32Array(N * N);
  for (let i = 0; i < lat.length; i++) lat[i] = r();
  const sm = t => t * t * (3 - 2 * t);
  function vn(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
    const a = lat[(yi & 63) * N + (xi & 63)], b = lat[(yi & 63) * N + ((xi + 1) & 63)];
    const c = lat[((yi + 1) & 63) * N + (xi & 63)], d = lat[((yi + 1) & 63) * N + ((xi + 1) & 63)];
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  }
  return (x, y) => { let s = 0, a = .5, f = 1, tot = 0; for (let o = 0; o < 4; o++) { s += a * vn(x * f, y * f); tot += a; a *= .5; f *= 2.1; } return s / tot; };
}
function genTerrain(seed) {
  const n = makeNoise(seed ^ 0x51ed), r = mulberry32(seed ^ 0x77);
  const C = [[24, 28, 21], [60, 22, 20], [75, 57, 22], [106, 26, 24], [132, 55, 19], [33, 61, 20]]
    .map(([x, y, rr]) => [x + (r() - .5) * 6, y + (r() - .5) * 6, rr * (0.92 + r() * .2)]);
  const elev = new Float32Array(GW * GH), cont = new Int8Array(GW * GH).fill(-1);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    let d1 = 1e9, d2 = 1e9, i1 = -1;
    for (let k = 0; k < C.length; k++) {
      const d = Math.hypot(x - C[k][0], y - C[k][1]);
      if (d < d1) { d2 = d1; d1 = d; i1 = k; } else if (d < d2) d2 = d;
    }
    const h = 1 - d1 / C[i1][2] + (n(x / 8, y / 8) - .5) * .95;
    const i = y * GW + x; elev[i] = h;
    if (h > .18 && d2 - d1 > 3.5) cont[i] = i1;
  }
  // chỉ giữ mảnh liền lớn nhất của mỗi châu lục
  const seen = new Uint8Array(GW * GH);
  for (let k = 0; k < 6; k++) {
    let best = null;
    for (let s = 0; s < GW * GH; s++) {
      if (cont[s] !== k || seen[s]) continue;
      const comp = [s], st = [s]; seen[s] = 1;
      while (st.length) {
        const i = st.pop(), x = i % GW, y = (i / GW) | 0;
        for (const j of [x > 0 ? i - 1 : -1, x < GW - 1 ? i + 1 : -1, y > 0 ? i - GW : -1, y < GH - 1 ? i + GW : -1]) {
          if (j >= 0 && cont[j] === k && !seen[j]) { seen[j] = 1; comp.push(j); st.push(j); }
        }
      }
      if (!best || comp.length > best.length) best = comp;
    }
    for (let s = 0; s < GW * GH; s++) if (cont[s] === k) cont[s] = -2;
    if (best) for (const i of best) cont[i] = k;
  }
  for (let s = 0; s < GW * GH; s++) if (cont[s] === -2) cont[s] = -1;
  return { elev, cont };
}

function assignCells(W) {
  const T = W.terr, cell = new Uint16Array(GW * GH).fill(SEA);
  const byCont = [[], [], [], [], [], []];
  for (const t of W.cities) { t.area = 0; byCont[t.cont].push(t); }
  for (let i = 0; i < GW * GH; i++) {
    const k = T.cont[i]; if (k < 0) continue;
    const x = i % GW, y = (i / GW) | 0; let bd = 1e9, bi = SEA;
    for (const t of byCont[k]) { const d = (x - t.x) * (x - t.x) + (y - t.y) * (y - t.y); if (d < bd) { bd = d; bi = t.id; } }
    cell[i] = bi; if (bi !== SEA) W.cities[bi].area++;
  }
  W.cell = cell;
}
function rebuild(W) {
  W.byC = W.countries.map(() => []);
  for (const t of W.cities) if (t.on) W.byC[t.cid].push(t);
  calcAdj(W);
}
function calcAdj(W) {
  const adj = {}; W.countries.forEach(c => adj[c.id] = {});
  const cell = W.cell, own = i => cell[i] === SEA ? -1 : W.cities[cell[i]].cid;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x, a = own(i); if (a < 0) continue;
    if (x < GW - 1) { const b = own(i + 1); if (b >= 0 && b !== a) { adj[a][b] = adj[b][a] = true; } }
    if (y < GH - 1) { const b = own(i + GW); if (b >= 0 && b !== a) { adj[a][b] = adj[b][a] = true; } }
  }
  W.adj = adj;
}

/* ───────── Tạo thế giới ───────── */
function emptyBuildings() { const b = {}; BKEYS.forEach(k => b[k] = 0); return b; }
function calcFx(c) {
  const fx = {};
  for (const k of MKEYS) { const m = MINS[k].ms[c.mins[k].mission][1]; for (const e in m) fx[e] = (fx[e] || 0) + m[e]; }
  for (const id in c.tech.have) { const f = TECH[id].fx; for (const e in f) fx[e] = (fx[e] || 0) + f[e]; }
  c.fx = fx;
}
const eff = (c, k) => c.fx[k] || 0;

function newWorld(seed) {
  purgeSecrets();
  seed = seed | 0 || 12345;
  const W = { v: 1, seed, rs: (seed * 2654435761) ^ 0x1234567, day: 0, t0: Date.now(), cities: [], countries: [], wars: [], log: [], sug: [], sid: 0, player: -1, speed: 1, techFirst: {}, lid: 0 };
  W.terr = genTerrain(seed);
  const r = mulberry32(seed ^ 0xface), T = W.terr;
  const usedC = new Set(), usedT = new Set();
  const uname = (pool, used, W2) => { for (let k = 0; k < 200; k++) { const s = pick(W2, PRE) + pick(W2, pool); if (!used.has(s)) { used.add(s); return s; } } return pick(W2, PRE) + pick(W2, pool) + Math.floor(R(W2) * 99); };
  let cid = 0;
  for (let k = 0; k < 6; k++) {
    const L = []; for (let i = 0; i < GW * GH; i++) if (T.cont[i] === k) L.push(i);
    if (L.length < 60) throw new Error('Lục địa ' + k + ' quá nhỏ (' + L.length + ') với seed ' + seed);
    const cen = [L[Math.floor(r() * L.length)]];
    while (cen.length < 4) {
      let best = -1, bd = -1;
      for (let s = 0; s < L.length; s += 3) {
        const i = L[s], x = i % GW, y = (i / GW) | 0; let md = 1e9;
        for (const c of cen) { const d = Math.hypot(x - c % GW, y - ((c / GW) | 0)); if (d < md) md = d; }
        if (md > bd) { bd = md; best = i; }
      }
      cen.push(best);
    }
    for (const ci of cen) {
      const cx = ci % GW, cy = (ci / GW) | 0;
      const co = mkCountry(W, cid, uname(SUF, usedC, W), k);
      W.countries.push(co);
      const seeds = [ci];
      for (let n = 0; n < 3; n++) {
        let pk = -1;
        for (let tr = 0; tr < 80 && pk < 0; tr++) {
          const i = L[Math.floor(r() * L.length)], x = i % GW, y = (i / GW) | 0;
          if (Math.hypot(x - cx, y - cy) > 11) continue;
          if (seeds.every(s => Math.hypot(x - s % GW, y - ((s / GW) | 0)) > 4)) pk = i;
        }
        seeds.push(pk >= 0 ? pk : L[Math.floor(r() * L.length)]);
      }
      seeds.forEach((s, n) => {
        const t = { id: W.cities.length, cid, cont: k, x: s % GW, y: (s / GW) | 0, name: uname(CSUF, usedT, W), on: n === 0, pop: n === 0 ? 10 : 0, wealth: n === 0 ? 200 : 0, b: emptyBuildings(), q: [], area: 0 };
        if (n === 0) Object.assign(t.b, { house: 1, farm: 1 });
        W.cities.push(t); if (n === 0) co.cap = t.id;
      });
      cid++;
    }
  }
  assignCells(W); rebuild(W);
  W.countries.forEach(c => calcFx(c));
  W.countries.forEach(c => stepProbe(W, c));
  W.countries.forEach(c => { for (const o of W.countries) if (o.id !== c.id) c.rel[o.id] = 0; });
  logEv(W, 'Thế giới được khai sinh: 6 châu lục, 24 quốc gia, mỗi nước chỉ có 10 dân.');
  return W;
}

function mkCountry(W, id, name, cont) {
  const c = {
    id, name, cont, hue: (id * 137.5) % 360, cap: -1, dead: false,
    leader: { name: pname(W), iq: Math.round(45 + R(W) * 45), amb: +R(W).toFixed(2), age0: 42 + Math.floor(R(W) * 14), since: 0 },
    treasury: 1000, food: 60, mats: 30, goods: 20,
    tax: { inc: .25, corp: .20, tariff: .10 },
    stat: { happy: 60, edu: 30, health: 50, infra: 5, stab: 60 },
    troops: 0, tech: { have: {}, cur: null, prog: 0 },
    mins: {}, rel: {}, trade: {}, nw: 0, fx: {}, hist: [], tot: null, r: null,
    gdp: 0, rev: 0, upkeep: 0, exp: 0, imp: 0, mexp: 0, mimp: 0, vol: {}, mvol: {}, accRev: 0, accSpend: 0,
  };
  const bud = { nong: .10, congthuong: .08, giaoduc: .08, yte: .08, xaydung: .10, quocphong: .06, khoahoc: .05, ngoaigiao: .03 };
  for (const k of MKEYS) c.mins[k] = { minister: { name: pname(W), skill: 60, since: 0 }, budget: bud[k], prio: 1, mission: 0, fund: 0 };
  c.color = hsl2rgb(c.hue, 58, 52);
  return c;
}

function logEv(W, text, cid, imp) { W.log.push({ i: ++W.lid, d: W.day, t: text, c: cid == null ? -1 : cid, imp: !!imp }); if (W.log.length > 500) W.log.splice(0, 100); }
const isP = (W, c) => c.id === W.player && !W.god;
// 4 cấp độ bot máy: hệ số thu nhập, tốc độ nghiên cứu, sản xuất vũ khí, hiếu chiến, ngày bắt đầu gây chiến, ý muốn chế vũ khí hạt nhân
const LEVELS = [
  { n: 'Tập trận', ico: '🎯', d: 'Bot chậm, hiền, ít đánh nhau, chưa vội vũ khí hạt nhân.', inc: .95, rd: 1.1, arms: 1, war: .45, start: 2800, nuke: 0, gen: .15 },
  { n: 'Chiến binh', ico: '⚔️', d: 'Bot phát triển nhanh, hiếu chiến vừa phải, thuê tướng giỏi.', inc: 1.05, rd: 1.9, arms: 1.7, war: 1.5, start: 1200, nuke: .25, gen: .35 },
  { n: 'Tinh nhuệ', ico: '🎖️', d: 'Bot nhanh và tham vọng, sớm có pháo, tên lửa, máy bay.', inc: 1.15, rd: 2.7, arms: 2.4, war: 2.5, start: 800, nuke: .45, gen: .55 },
  { n: 'Đại tướng', ico: '🛡️', d: 'Bot mạnh, hiếu chiến, chạy đua vũ khí hạt nhân, mua tướng phẩm cao.', inc: 1.25, rd: 3.6, arms: 3.3, war: 3.5, start: 450, nuke: .7, gen: .75 },
  { n: 'Siêu sao', ico: '🌟', d: 'Bot cực mạnh, rất hiếu chiến, lao nhanh tới vũ khí hạt nhân, săn tướng huyền thoại.', inc: 1.38, rd: 4.8, arms: 4.3, war: 4.6, start: 240, nuke: .92, gen: .95 }];
const NEUT = { inc: 1, rd: 1, arms: 1, war: 1, start: 1825, nuke: 0, gen: 0 };
const botM = (W, c) => isP(W, c) ? NEUT : LEVELS[W.lvl == null ? 1 : W.lvl];

/* ───────── Mô phỏng một ngày ───────── */
const hcap = (c, t) => (12 + 20 * t.b.house) * (1 + eff(c, 'popCap'));
function qn(t, ty) { let n = 0; for (const q of t.q) if (q.ty === ty) n++; return n; }
// Giá công trình nhà nước tăng theo quy mô quốc gia (đất nước càng lớn, công trình càng đồ sộ và đắt)
// Giá chung cho mọi nước (cùng một mức giá thế giới, tăng theo trung vị doanh thu các nước); nước nào kiếm được nhiều tiền là nhờ người đứng đầu
const priceIdx = () => {
  const W = CURW; if (!W) return 1; const k = Math.floor(W.day / 30); if (W._pk === k) return W._pv;
  const r = W.countries.filter(x => !x.dead && x.rev).map(x => x.rev).sort((p, q) => p - q), m = r.length ? r[Math.floor(r.length / 2)] : 0;
  W._pk = k; W._pv = Math.max(1, Math.min(400, m * 365 / 8000)); return W._pv;
};
const bcost = (t, ty) => ty === 'arsenal' && CURW ? arsCost(CURW.countries[t.cid], (CURW.countries[t.cid].tot || {}).Ars || 0) : B[ty].cost * (1 + 0.07 * t.b[ty]) * (B[ty].priv || !CURW ? 1 : priceIdx(CURW.countries[t.cid]));

let CURW = null;
function W_EV(c) { const ev = CURW && CURW.ev; if (!ev) return null; return { soon: ev.host == null && CURW.day >= ev.next - 1825 && CURW.day < ev.next + 30 }; }
function need(c, t, ty) {
  const b = t.b, r = c.r, q = qn(t, ty), cq = c.qc[ty] || 0, pop = t.pop, P = c.tot.P; let s = 0;
  switch (ty) {
    case 'house': s = (pop / (hcap(c, t) + q * 20) - 0.7) * 8; break;
    case 'farm': s = (1.25 - (r.food + cq * r.farmU)) * 6 + 0.1; break;
    case 'mine': s = (c.tot.Fa + (c.qc.factory || 0) > 0) ? (1.1 - (r.matsR + cq * r.mineU)) * 4 + 0.1 : 0; break;
    case 'factory': s = P < 60 ? 0 : (1.2 - (r.goods + cq * r.factU)) * 5 + (r.matsR > 1.3 ? 0.8 : 0) + (c.tot.Fa <= 0 ? 1 : 0); break;
    case 'market': s = pop < 40 ? 0 : (pop / 120 - (b.market + q)) * 2 + 0.1; break;
    case 'school': s = (pop / 200 - (b.school + q)) * 3; break;
    case 'hospital': s = (pop / 300 - (b.hospital + q)) * 3; break;
    case 'infra': s = (pop / 300 + (pop > 150 ? 1 : 0) - (b.infra + q)) * 1.5; break;
    case 'barracks': s = pop < 100 ? 0 : ((c.troops >= (P * 0.03 + c.tot.Ba * 15) * 0.9 ? 1.6 : 0.1) * (0.2 + c.leader.amb) - q - (b.barracks >= 1 + pop / 600 ? 1 : 0)); break;
    case 'stadium': { const ev = W_EV(c); s = ev && ev.soon && P > 150 && !(c.tot.St + (c.qc.stadium || 0)) ? 3.2 : (P > 3000 ? (P / 25000 - (c.tot.St + q)) * 0.8 : 0); if (pop < 100) s = 0; break; }
    case 'airport': { const ev = W_EV(c); if (ev && ev.soon && P > 150 && c.stat.infra >= 25 && !(c.tot.Ap + (c.qc.airport || 0))) { s = 3; break; } } s = c.stat.infra < 30 || P < 600 ? 0 : (P / 30000 + 0.3 - (c.tot.Ap + (c.qc.airport || 0))) * 1.2; break;
    case 'lab': s = (pop / 800 + (pop > 300 ? 0.5 : 0) - (b.lab + q)) * 3; break;
  }
  return s;
}
const noise = (W, c) => (100 - c.leader.iq) / 100 * 2.2 * R(W);

let URG = false;
let SRC = '';
const boostMul = (W, c) => 1 + (c.evBoost && c.evBoost.until > W.day ? c.evBoost.v : 0) + (c.boosts || []).reduce((s, b) => s + (b.until > W.day ? b.v : 0), 0);
function startBuild(W, c, t, ty, pub, durMul) {
  if (URG) durMul = (durMul || 1) * 0.5;
  const dur = Math.max(2, Math.ceil(B[ty].dur / (1 + eff(c, 'build')) * (durMul || 1)));
  const q = { ty, fin: W.day + dur, pub: !!pub, from: W.day, urg: URG ? 1 : 0 }; t.q.push(q);
  if (pub) {   // sổ theo dõi công việc nhà nước đã giao
    q.id = W.qid = (W.qid || 0) + 1; const js = c.jobs || (c.jobs = []);
    js.push({ id: q.id, ty, cid: t.id, cn: t.name, from: W.day, src: SRC || (URG ? 'Lệnh trực tiếp' : 'Bộ tự khởi công'), done: 0, owner: c.vp ? c.vp.name : '' });
    while (js.length > 40) { const i = js.findIndex(j => j.done); js.splice(i < 0 ? 0 : i, 1); }
  }
}

function stepCountry(W, c) {
  const cs = W.byC[c.id]; if (!cs.length) return;
  const gov = 0.4 + c.leader.iq / 90, st = c.stat;
  const T = { P: 0, F: 0, M: 0, Fa: 0, Mk: 0, S: 0, Ho: 0, I: 0, Ba: 0, Mh: 0, L: 0, H: 0, Ars: 0, Rg: 0, Mt: 0, St: 0, Ap: 0, nc: cs.length };
  c.qc = {};
  for (const t of cs) {
    const b = t.b; T.P += t.pop; T.F += b.farm; T.M += b.mine; T.Fa += b.factory; T.Mk += b.market; T.S += b.school; T.Ho += b.hospital; T.I += b.infra; T.Ba += b.barracks; T.Mh += b.milhosp || 0; T.L += b.lab; T.H += b.house; T.St += b.stadium || 0; T.Ap += b.airport || 0; T.Ars += b.arsenal || 0; T.Rg += b.range || 0; T.Mt += b.matlab || 0;
    for (const q of t.q) c.qc[q.ty] = (c.qc[q.ty] || 0) + 1;
  }
  c.tot = T; const P = T.P;
  const eduF = 0.8 + st.edu / 250, stabF = 0.6 + 0.4 * st.stab / 100, unr = st.happy < 25 ? 0.8 : 1;
  const k = gov * eduF * stabF * unr;
  const foodP = T.F * 14 * (1 + eff(c, 'farm')) * k;
  const matsP = T.M * 12 * (1 + eff(c, 'mine')) * k;
  const mh = c.mats + matsP, cap = T.Fa * 10, use = Math.min(cap, mh);
  const fy = 1.4 * (1 + eff(c, 'factory')) * k;
  const goodsP = use * fy; c.mats = mh - use;
  const foodNeed = P * 0.12, goodsNeed = P * 0.05;
  c.food += foodP - foodNeed; c.goods += goodsP - goodsNeed;
  const starve = c.food < 0, short = c.goods < 0;
  if (starve) c.food = 0; if (short) c.goods = 0;
  c.food = Math.min(c.food, foodNeed * 150); c.goods = Math.min(c.goods, goodsNeed * 150); c.mats = Math.min(c.mats, 2000 + cap * 60);
  c.starve = starve; c.short = short;
  c.r = {
    food: foodP / foodNeed, farmU: 14 * (1 + eff(c, 'farm')) * k / foodNeed,
    goods: cap * fy / goodsNeed, factU: 10 * fy / goodsNeed,
    matsR: matsP / Math.max(10, cap), mineU: 12 * (1 + eff(c, 'mine')) * k / Math.max(10, cap),
  };
  c.fp = foodP; c.mp = matsP; c.gp = goodsP;

  // dân số
  for (const t of cs) {
    const cp = hcap(c, t);
    let g = 0.0035 * gov * (0.6 + st.health / 100) * (1 + eff(c, 'popGrow')) * t.pop * (1 - t.pop / cp);
    if (starve) g = -t.pop * 0.002; else if (g < 0) g = Math.max(g, -t.pop * 0.0005);
    t.pop = Math.max(2, t.pop + g);
  }

  // kinh tế & thuế
  const service = P * 0.6 * (1 + 0.1 * Math.min(T.Mk, T.nc * 3)) * gov;
  const gdp = (Math.min(foodP, foodNeed * 2) * 1.5 + matsP * 2 + Math.min(goodsP, goodsNeed * 2) * 5 + service) * boostMul(W, c);
  const rate = c.tax.inc * .55 + c.tax.corp * .45;
  let para = 0; { const cs = W.byC[c.id] || [], P0 = Math.max(1, c.tot ? c.tot.P : 1); for (const tt of cs) if (tt.para > 0) para += tt.para * tt.pop / P0; }
  const rev = gdp * rate * (1 + eff(c, 'taxEff')) * (0.7 + 0.3 * st.stab / 100) * (1 - .6 * Math.min(1, para));   // công trình tê liệt vì bị tàn phá làm kinh tế giảm
  const net = gdp * (1 - rate) * (1 - c.tax.corp * 0.2);
  for (const t of cs) t.wealth += net * 0.45 * (t.pop / P);
  const upkeep = c.troops * 0.04 * (1 - eff(c, 'troopCost')) + T.nc * 1 + P * 0.01;
  let bs = 0; for (const key of MKEYS) bs += c.mins[key].budget;
  const bscale = bs > 0.95 ? 0.95 / bs : 1; bs = Math.min(bs, 0.95);
  if (c.treasury >= 0) for (const key of MKEYS) c.mins[key].fund += rev * c.mins[key].budget * bscale;
  c.treasury += rev * (c.treasury >= 0 ? (1 - bs) : 1) - upkeep;
  if (c.treasury < -60000) c.treasury = -60000;
  c.gdp = gdp; c.rev = rev; c.upkeep = upkeep; c.accRev += rev; c.accSpend += upkeep;
  { const bm = botM(W, c); if (bm.inc !== 1) c.treasury += rev * (bm.inc - 1); }

  // chỉ số xã hội
  const covS = T.S * 200 / P, covH = T.Ho * 300 / P;
  const eduT = clamp(15 + 60 * Math.min(1.3, covS) + eff(c, 'edu'), 0, 100);
  const hT = clamp(25 + 45 * Math.min(1.3, covH) + (starve ? -25 : Math.min(10, (c.r.food - 1) * 20)) + eff(c, 'health'), 0, 100);
  const taxPen = c.tax.inc * 60 + c.tax.corp * 25 + c.tax.tariff * 10;
  const hapT = clamp(72 - taxPen + (st.health - 50) * .25 + (st.edu - 50) * .1 + (starve ? -25 : 3) + (short ? -5 : 3) - c.nw * 8 + (c.treasury < 0 ? -8 : 0) + eff(c, 'stab'), 0, 100);
  st.edu += (eduT - st.edu) * 0.02; st.health += (hT - st.health) * 0.02; st.happy += (hapT - st.happy) * 0.03; st.stab += (st.happy - st.stab) * 0.02;
  st.infra = clamp(5 + T.I / T.nc * 14, 0, 100);

  // công trình hoàn thành
  for (const t of cs) {
    if (!t.q.length) continue;
    const rest = [];
    for (const q of t.q) {
      if (q.fin <= W.day) { t.b[q.ty]++; if (q.id && c.jobs) { const ji = c.jobs.findIndex(j => j.id === q.id); if (ji >= 0) c.jobs.splice(ji, 1); } if (isP(W, c) && ['factory', 'hospital', 'school', 'lab', 'infra', 'barracks'].includes(q.ty)) logEv(W, `${t.name}: hoàn thành ${B[q.ty].n}.`, c.id); }
      else rest.push(q);
    }
    t.q = rest;
  }

  // tư nhân & doanh nghiệp tự xây
  for (const t of cs) {
    if ((W.day + t.id) % 3) continue;
    const slots = 2 + Math.floor(t.b.market / 3); let np = 0; for (const q of t.q) if (!q.pub) np++;
    if (np >= slots) continue;
    let bt = null, bs2 = 0.5;
    for (const ty of PRIV) { const s = need(c, t, ty) + noise(W, c); if (s > bs2) { bs2 = s; bt = ty; } }
    if (bt) { const cost = bcost(t, bt) * (1 + c.tax.corp * 0.5); if (t.wealth >= cost) { t.wealth -= cost; startBuild(W, c, t, bt, false); } }
  }

  // các bộ
  const PC = [1, 1, 1.12, 1.3], PD = [1, 1, .8, .65];
  for (const key of MKEYS) {
    const m = c.mins[key], def = MINS[key], me = 0.7 + m.minister.skill / 150;
    if (m.prio === 0) continue;
    if (def.b.length && m.fund >= 30) {
      let bt = null, bc = null, bsc = 0.5;
      for (const t of cs) {
        let pq = 0; for (const q of t.q) if (q.pub) pq++;
        if (pq >= 2) continue;
        for (const ty of def.b) { const s = need(c, t, ty) + noise(W, c) * (1.1 - m.minister.skill / 100); if (s > bsc) { bsc = s; bt = ty; bc = t; } }
      }
      if (bt) {
        const cost = bcost(bc, bt) / me * PC[m.prio];
        if (m.fund >= cost) { m.fund -= cost; startBuild(W, c, bc, bt, true, PD[m.prio]); m.note = `Khởi công ${B[bt].n} tại ${bc.name}`; }
      }
    }
    if (key === 'quocphong') {   // người chơi phải tự tuyển thêm quân, ngân sách không tự bổ sung lính
      const tcap = (P * 0.03 + T.Ba * 15) * (c.draft == null ? 1 : c.draft), tc = 5 * (1 - eff(c, 'troopCost'));
      if (c.troops < tcap && m.fund >= tc * 4 && !(isP(W, c) && !c.auto)) { const n = Math.min(m.fund / tc, tcap - c.troops, 20); c.troops += n; m.fund -= n * tc; }
      else if (c.troops > tcap) c.troops -= (c.troops - tcap) * (c.draft != null && c.draft < 1 ? 0.04 : 0.01);
    } else if (key === 'khoahoc') {
      if (m.fund >= 10) { const sp = Math.min(m.fund, 20); c.tech.prog += sp * 1.0 * me * botM(W, c).rd; m.fund -= sp; }
    } else if (key === 'ngoaigiao') {
      if (m.fund >= 20) {
        const os = W.countries.filter(o => !o.dead && o.id !== c.id && c.rel[o.id] < 40 && !c.trade[o.id]);
        if (os.length) { const o = os[Math.floor(R(W) * os.length)]; addRel(c, o, 2 * me); m.fund -= 20; }
      }
    }
    if (m.fund > 400) { const ex = (m.fund - 400) * 0.02; m.fund -= ex; c.treasury += ex; }
  }

  // khoa học
  const sciRate = (T.L * 2 + Math.sqrt(P) * 0.3 + st.edu / 50) * (1 + eff(c, 'sci')) * gov;
  c.sciRate = sciRate; c.tech.prog += sciRate * botM(W, c).rd;
  const cur = c.tech.cur && TECH[c.tech.cur];
  if (cur && c.tech.prog >= cur.cost) {
    c.tech.prog -= cur.cost; c.tech.have[cur.id] = 1; c.tech.cur = null; calcFx(c);
    if (!W.techFirst[cur.id]) { W.techFirst[cur.id] = c.id; logEv(W, `${c.name} là nước đầu tiên đạt công nghệ "${cur.n}".`, c.id, false); }
    else if (isP(W, c)) logEv(W, `Nghiên cứu xong "${cur.n}".`, c.id, false);
  }
}

function addRel(a, b, d) {
  a.rel[b.id] = clamp((a.rel[b.id] || 0) + d, -100, 100);
  b.rel[a.id] = clamp((b.rel[a.id] || 0) + d, -100, 100);
}
const atWar = (W, a, b) => W.wars.some(w => (w.a === a && w.b === b) || (w.a === b && w.b === a));
const power = (c, def) => (c.troops * (1 + eff(c, 'mil')) * genMul(c) + armsPow(c)) * (0.6 + 0.4 * c.stat.stab / 100) * (def ? 1.15 : 1);
const maxPartners = c => 2 + Math.floor(c.stat.infra / 25);
const partners = c => Object.keys(c.trade).length;

/* ───────── Thương mại hằng tuần ───────── */
function target(c, g) {
  const T = c.tot; if (!T) return 0;
  if (g === 'food') return T.P * 0.12 * (40 + eff(c, 'foodKeep'));
  if (g === 'goods') return T.P * 0.05 * 40;
  return T.Fa * 10 * 20;
}
function tradeWeek(W) {
  for (const c of W.countries) if (!c.dead) c.nvol = {};
  for (const a of W.countries) {
    if (a.dead) continue;
    for (const bid of Object.keys(a.trade)) {
      const b = W.countries[+bid];
      if (!b || b.dead || !b.trade[a.id] || atWar(W, a.id, b.id)) { delete a.trade[bid]; if (b) delete b.trade[a.id]; continue; }
      if (a.id > b.id) continue;
      const capm = Math.min(a.stat.infra, b.stat.infra) / 100 * 60 * (1 + eff(a, 'trade') + eff(b, 'trade') + .06 * Math.min(3, (a.tot.Ap || 0) + (b.tot.Ap || 0))) + 6;
      const ca = W.cities[a.cap], cb = W.cities[b.cap];
      const dist = Math.hypot(ca.x - cb.x, ca.y - cb.y), land = W.adj[a.id][b.id];
      const mk = 1 + dist * (land ? 0.004 : 0.012);
      let total = 0;
      for (const g of GOODS) {
        const ta = target(a, g), tb = target(b, g);
        let ex = null, im = null, amt = 0;
        const sa = a[g] - ta * 1.3, db = tb - b[g], sb = b[g] - tb * 1.3, da = ta - a[g];
        if (sa > 0 && db > 0) { ex = a; im = b; amt = Math.min(sa, db, capm); }
        else if (sb > 0 && da > 0) { ex = b; im = a; amt = Math.min(sb, da, capm); }
        if (!ex) continue;
        amt *= Math.max(0.2, 1 - im.tax.tariff * 1.2);
        const price = PRICE[g] * mk;
        if (im.treasury < amt * price) amt = Math.max(0, im.treasury) / price;
        if (amt < 0.3) continue;
        const cost = amt * price;
        ex[g] -= amt; im[g] += amt; ex.treasury += cost; im.treasury += cost * im.tax.tariff - cost;
        ex.exp += cost; im.imp += cost; total += cost;
      }
      if (total > 0) { a.nvol[b.id] = (a.nvol[b.id] || 0) + total; b.nvol[a.id] = (b.nvol[a.id] || 0) + total; addRel(a, b, 0.25); }
    }
  }
  for (const c of W.countries) if (!c.dead) { for (const k in c.nvol) c.vol[k] = (c.vol[k] || 0) * .6 + c.nvol[k] * .4; for (const k in c.vol) if (!(k in c.nvol)) c.vol[k] *= .6; }
}

/* ───────── Chiến tranh ───────── */
function borderCities(W, b, a) {
  const set = new Set(), cell = W.cell;
  const own = i => cell[i] === SEA ? -1 : W.cities[cell[i]].cid;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x; if (own(i) !== b) continue;
    for (const j of [x > 0 ? i - 1 : -1, x < GW - 1 ? i + 1 : -1, y > 0 ? i - GW : -1, y < GH - 1 ? i + GW : -1]) if (j >= 0 && own(j) === a) set.add(cell[i]);
  }
  return [...set].map(id => W.cities[id]);
}
function declareWar(W, a, b) {
  if (atWar(W, a.id, b.id)) return 'Đã đang có chiến tranh.';
  if (!W.adj[a.id][b.id]) return 'Chỉ tuyên chiến được với nước có chung biên giới đất liền.';
  W.wars.push({ a: a.id, b: b.id, start: W.day, score: 0, ta: a.troops, tb: b.troops });
  delete a.trade[b.id]; delete b.trade[a.id];
  addRel(a, b, -40); updateWarCount(W);
  logEv(W, `⚔️ CHIẾN TRANH: ${a.name} tuyên chiến với ${b.name}!`, a.id, true);
  return 'ok';
}
function updateWarCount(W) { W.countries.forEach(c => c.nw = 0); for (const w of W.wars) { W.countries[w.a].nw++; W.countries[w.b].nw++; } }
// Hết lính và hết vũ khí là thua: bên nào không còn quân thì bị đối phương chiếm trọn; cả hai hết quân thì đình chiến
function routCheck(W, w) {
  if (!W.wars.includes(w)) return true;
  const a = W.countries[w.a], b = W.countries[w.b], zA = a.troops < Math.max(1, (w.ta || 0) * .02) && armsPow(a) < 1, zB = b.troops < Math.max(1, (w.tb || 0) * .02) && armsPow(b) < 1;   // thua khi vừa hết lính vừa hết vũ khí
  if (!zA && !zB) return false;
  if (zA && zB) endWar(W, w, 'cả hai bên hết quân'); else if (zB) conquerAll(W, a, b); else conquerAll(W, b, a);
  return true;
}
function endWar(W, w, why) {
  W.wars.splice(W.wars.indexOf(w), 1); updateWarCount(W);
  const a = W.countries[w.a], b = W.countries[w.b];
  addRel(a, b, 15);
  logEv(W, `🕊️ ${a.name} và ${b.name} ký hòa ước${why ? ' (' + why + ')' : ''}.`, a.id, isP(W, a) || isP(W, b));
}
// Giá trị công trình của một thành phố (để tính thiệt hại và tiền sửa chữa)
const cityValue = t => { let v = 0; for (const k of BKEYS) v += (t.b[k] || 0) * B[k].cost; return v; };
// Tài nguyên bị tiêu diệt hoặc phá hủy là mất hẳn, không có sửa chữa: muốn có lại phải xây mới / tuyển mới / chế tạo mới.
// Chỉ có tê liệt kinh tế của thành phố là dịu dần theo thời gian (dân tự xoay xở), công trình đã sập thì vẫn mất.
function repairMonth(W) {
  for (const c of W.countries) {
    if (c.dead) continue;
    for (const t of (W.byC[c.id] || [])) if (t.para > 0) t.para = Math.max(0, t.para * .96 - .004);
    c.repairOwed = 0;
  }
}
function conquerAll(W, a, b) {
  logEv(W, `🏴 ${b.name} thua trận quyết định, ${a.name} chiếm trọn đất nước.`, a.id, true);
  let guard = 80; while (!b.dead && W.byC[b.id].length && guard--) capture(W, a, b, W.byC[b.id].slice().sort((x, y) => y.pop - x.pop)[0]);
}
function capture(W, a, b, t) {
  const old = t.cid; t.cid = a.id; t.pop *= 0.85; t.q = []; t.dmg = (t.dmg || 0) + cityValue(t) * .25;
  for (const k of BKEYS) t.b[k] = Math.floor(t.b[k] * 0.8);
  t.b.house = Math.max(1, t.b.house); t.b.farm = Math.max(1, t.b.farm);
  rebuild(W); W.mapDirty = true;
  logEv(W, `🏴 ${a.name} chiếm thành phố ${t.name} của ${b.name}.`, a.id, isP(W, a) || isP(W, b));
  if (b.cap === t.id) { const rest = W.byC[b.id]; if (rest.length) b.cap = rest.sort((x, y) => y.pop - x.pop)[0].id; }
  if (!W.byC[b.id].length) {
    for (const p of W.cities) if (p.cid === b.id) { p.cid = a.id; }
    rebuild(W);
    b.dead = true; a.treasury += Math.max(0, b.treasury) * .5;
    for (const w of [...W.wars]) if (w.a === b.id || w.b === b.id) endWar(W, w, 'một bên bị diệt vong');
    for (const o of W.countries) { delete o.trade[b.id]; }
    b.trade = {};
    logEv(W, `💀 ${b.name} bị xóa sổ khỏi bản đồ.`, b.id, isP(W, a) || isP(W, b));
  }
}
/* ───────── Chiến tranh nhiều mặt trận ─────────
   Mỗi cuộc chiến có nhiều mặt trận (mỗi mặt trận là một thành phố biên giới bị tấn công). Mỗi 10 ngày diễn ra một trận ở từng mặt trận:
   quân dã chiến (theo chiến lược) chia đều cho các mặt trận, quân đồn trú giữ thành phố, vũ khí mang theo bị hỏng/phá hủy thật,
   đạn dược tiêu thụ ngân khố. Thành phố chỉ mất khi tiến độ chiếm đủ 100%. */
const STRAT = {
  tancong:  { n: 'Tổng tấn công', ico: '🗡️', atk: 1.2, def: .85, loss: 1.3, field: .8, d: 'Dồn 80% quân ra mặt trận, đánh mạnh nhưng thương vong cao, thành phố ít quân giữ.' },
  canbang:  { n: 'Cân bằng',      ico: '⚖️', atk: 1,  def: 1,   loss: 1,   field: .6, d: '60% quân dã chiến, 40% đồn trú các thành phố.' },
  phongthu: { n: 'Phòng thủ',     ico: '🛡️', atk: .8, def: 1.25, loss: .8, field: .4, d: 'Giữ thành phố, không mở mặt trận mới, thương vong thấp.' },
};
const stratOf = c => STRAT[c.wstrat] || STRAT[c.leader.amb > .65 ? 'tancong' : c.leader.amb < .35 ? 'phongthu' : 'canbang'];
const fieldShare = c => c.wstrat ? stratOf(c).field : (c.nw ? stratOf(c).field : .5);
// Quân đồn trú tại một thành phố: phần quân không ra mặt trận, chia theo dân số
function garrison(W, c, t) { const P = c.tot ? c.tot.P : 1; return c.troops * (1 - fieldShare(c)) * t.pop / Math.max(1, P); }
function warOf(W, a, b) { return W.wars.find(w => (w.a === a && w.b === b) || (w.a === b && w.b === a)); }
function warInit(w) { if (!w.fr) { w.fr = []; w.rep = []; w.cool = {}; w.loss = { a: { tr: 0, wp: {} }, b: { tr: 0, wp: {} } }; } }
function warRep(W, w, txt, big) { w.rep.unshift({ d: W.day, t: txt }); if (w.rep.length > 14) w.rep.pop(); if (big) { const a = W.countries[w.a], b = W.countries[w.b]; logEv(W, txt, w.a, isP(W, a) || isP(W, b)); } }
const NAVAL = ['w10', 'w11'];   // chỉ vũ khí đánh dưới nước/trên biển tham gia mặt trận biển
const navPow = c => { const a = A(c); let p = 0; for (const id of NAVAL) if (a.stock[id]) p += WP[id].pow * a.stock[id] * (.5 + .5 * wRel(c, id)); return p; };
const landArms = c => Math.max(0, armsPow(c) - navPow(c) * .5);   // vũ khí dùng cho mặt trận đất liền (không gồm hạm đội)
function weaponLoss(W, c, share, rate, lossMod, rec, only) {
  const a = A(c), parts = [];
  for (const w of WEAPONS) {
    if (!w.pow || w.nuke || w.shield) continue; if (only ? !only.includes(w.id) : NAVAL.includes(w.id)) continue; const n = a.stock[w.id] || 0; if (n <= 0) continue;
    const x = n * share * (rate + .004) * lossMod; let k = Math.floor(x); if (R(W) < x - k) k++;
    k = Math.min(n, k); if (k > 0) { a.stock[w.id] -= k; rec.wp[w.id] = (rec.wp[w.id] || 0) + k; parts.push(`${k} ${w.n}`); }
  }
  return parts;
}
// Phó Tổng thống chỉ huy chiến thuật: đánh giá tương quan và đổi chiến lược; càng giỏi càng ít sai
function vpCommand(W, c, w, o) {
  if (W.day - (c.vpCmdAt || -99) < 30) return; c.vpCmdAt = W.day; const v = vpOf(c);
  const pa = power(c, false), pb = power(o, true), r = pa / (pa + pb + 1e-9), thin = c.treasury < c.troops * .5 && c.treasury < 2000;
  let k = r > .58 ? 'tancong' : r < .42 || thin ? 'phongthu' : 'canbang';
  if (R(W) > v.skill / 100 + .25) k = ['tancong', 'canbang', 'phongthu'][Math.floor(R(W) * 3)];
  if (c.wstrat !== k) {
    c.wstrat = k; const why = thin ? 'ngân khố cạn, cần giữ sức' : r > .58 ? `ta mạnh hơn ${o.name} (${Math.round(r * 100)}%)` : r < .42 ? `${o.name} mạnh hơn ta (${Math.round(r * 100)}%)` : 'hai bên cân sức';
    const txt = `🧭 ${v.name} đổi chiến lược sang "${STRAT[k].n}": ${why}.`; w.rep.unshift({ d: W.day, t: txt }); if (w.rep.length > 14) w.rep.pop(); logEv(W, txt, c.id, true);
  }
  // bù vũ khí đã mất
  const a = A(c); c.wpeak = c.wpeak || {};
  for (const wp of WEAPONS) { const n = a.stock[wp.id] || 0; if (!wp.pow || wp.nuke || !a.have[wp.id]) continue; c.wpeak[wp.id] = Math.max(c.wpeak[wp.id] || 0, n);
    if (n < c.wpeak[wp.id] * .5 && !(c.plans || []).some(p => p.id === wp.id && !p.done)) { const lack = Math.ceil((c.wpeak[wp.id] - n) / 2); vpPlan(W, c, wp.id, lack, a.have[wp.id]); logEv(W, `🏭 ${v.name} tự đặt chế tạo bù ${lack} ${wp.n} đã mất ngoài mặt trận.`, c.id, true); } }
}
// Không kích, pháo kích, tên lửa vào thành phố: phá công trình, giết dân, làm tê liệt kinh tế, gây hỏa hoạn và báo động
const BLD = { inf: .06, uav: .35, art: .55, ship: .6, air: .9, jet: 1, msl: 1.7 };   // mức phá công trình: súng gậy gần như không hại nhà, bom và tên lửa phá nặng
const STRIKE = { msl: ['🚀 tên lửa', 6.5, .016], jet: ['✈️ máy bay chiến đấu', 3.6, .010], air: ['🛩️ không quân', 2.6, .008], uav: ['🛸 UAV', 1.2, .004], art: ['💥 pháo binh', 1.7, .005], ship: ['🚢 hạm đội', 2.1, .006], inf: ['🔫 bộ binh', .9, .002] };
function cityStrike(W, X, Y, t, depth) {
  const ax = armyVs(W, X, Y), ay = armyVs(W, Y, X); let pw = 0; const kinds = [];
  for (const k in STRIKE) { if (k === 'inf') continue; const n = ax[k] || 0; if (n <= 0) continue; if (depth && (k === 'art' || k === 'ship') && R(W) < .6) continue; pw += STRIKE[k][1] * Math.sqrt(n) * (depth ? .7 : 1); kinds.push(k); }
  const xt = X.troops * kindShare(W, X, Y, 'inf');
  if (!kinds.length && xt > 5) { kinds.push('inf'); pw += STRIKE.inf[1] * Math.sqrt(xt / 6) * (depth ? .4 : 1); }   // không có vũ khí tầm xa thì bộ binh vẫn đánh vào thành phố
  if (!kinds.length) return null;
  let pwT = 0, bw = 0, lw = 0; for (const k of kinds) { const wgt = (STRIKE[k][1]) * (k === 'inf' ? Math.sqrt(xt / 6) : Math.sqrt(ax[k] || 1)); pwT += wgt; bw += wgt * BLD[k]; lw += wgt * (k === 'inf' ? .45 : k === 'art' ? .8 : 1); }
  const bld = pwT ? bw / pwT : .1, leth = pwT ? lw / pwT : .5;   // trung bình theo tỉ trọng từng loại vũ khí
  const def = 1 + .22 * ((ay.air || 0) + (ay.jet || 0)) + .15 * (ay.msl || 0) + (ay.uav || 0) * .05 + .7 * Math.sqrt(A(Y).stock.w9 || 0) + .05 * (ay.art || 0);
  const sev = Math.min(.32, pw * .011 / Math.sqrt(def) * (.6 + .8 * R(W))); if (sev < .004) return null;
  const val = cityValue(t), pop0 = t.pop, lethal = (kinds.includes('msl') ? 1.6 : kinds.includes('jet') ? 1.2 : 1) * leth;
  t.dmg = (t.dmg || 0) + val * sev * (.15 + .85 * Math.min(1, bld)); t.pop = Math.max(5, t.pop - pop0 * sev * .14 * lethal);
  let lost = 0; for (const k of BKEYS) { const n = t.b[k] || 0; if (n <= 0) continue; const l = Math.min(n, Math.floor(n * sev * .22 * bld + (R(W) < bld * .6 ? R(W) : 0))); if (l > 0 && k !== 'house') { t.b[k] = n - l; lost += l; } else if (l > 0) { t.b[k] = n - Math.ceil(l * .5); lost += Math.ceil(l * .5); } }
  t.q = (t.q || []).filter(() => R(W) > sev * bld);   // công trường đang xây bị phá một phần
  t.para = Math.min(.9, (t.para || 0) + sev * 1.8 * (.2 + .8 * Math.min(1, bld))); t.alarm = W.day; t.hitK = kinds; t.hitS = sev;
  const killed = Math.round(pop0 - t.pop);
  logEv(W, `🚨 ${X.name} đánh ${t.name} ${kinds.map(k => STRIKE[k][0].split(' ')[0]).join('')}: −${killed} dân, −${lost} công trình, tê liệt ${Math.round(t.para * 100)}%`, Y.id, isP(W, Y) || isP(W, X));
  return { sev, killed, lost, kinds };
}
/* ───────── Phân bổ lực lượng khi một nước đánh nhiều nước cùng lúc ───────── */
const KIND_N = { inf: '🪖 bộ binh', art: '💥 pháo binh', tank: '🛡️ xe tăng', air: '🛩️ không quân', msl: '🚀 tên lửa', jet: '✈️ máy bay chiến đấu', uav: '🛸 UAV', ship: '🚢 tàu chiến', sub: '🌊 tàu ngầm' };
const WKIND = { w1: 'inf', w2: 'inf', w3: 'art', w4: 'tank', w5: 'air', w6: 'msl', w7: 'msl', w8: 'msl', w10: 'ship', w11: 'sub', w12: 'jet', w13: 'uav' };
const warsOf = (W, c) => W.wars.filter(w => w.a === c.id || w.b === c.id);
// tỉ lệ lực lượng loại k của nước c dùng để đánh nước en: lệnh Chủ tịch (qua Phó Tổng thống) trước, phần còn lại chia theo mức đe dọa của từng đối thủ
function kindShare(W, c, en, k) {
  if (k === 'cav') k = 'inf';
  const ws = warsOf(W, c); if (ws.length <= 1) return 1;
  const ens = ws.map(w => w.a === c.id ? w.b : w.a); if (!ens.includes(en.id)) return 1;
  let raw = 0, mine = 0; for (const o of (c.alloc || [])) if ((o.k === k || o.k === 'all') && ens.includes(o.en)) { raw += o.pct / 100; if (o.en === en.id) mine += o.pct / 100; }
  if (raw > 1) { mine /= raw; raw = 1; }
  let tot = 0, me = 0; for (const x of ens) { const th = Math.max(1, power(W.countries[x], true)); tot += th; if (x === en.id) me = th; }
  return Math.max(0, Math.min(1, mine + (1 - raw) * me / tot));
}
function armShare(W, c, en) {
  const a = A(c); let s = 0, t = 0; for (const w of WEAPONS) { if (!w.pow || w.nuke || w.shield || NAVAL.includes(w.id)) continue; const v = w.pow * (a.stock[w.id] || 0); if (!v) continue; t += v; s += v * kindShare(W, c, en, WKIND[w.id] || 'art'); }
  return t ? s / t : 1;
}
function armyVs(W, c, en) { const a = army(c); if (!en) return a; for (const k in a) a[k] = a[k] * kindShare(W, c, en, k); return a; }
function warTick(W) {
  for (const w of [...W.wars]) {
    const a = W.countries[w.a], b = W.countries[w.b]; warInit(w);
    if (a.dead || b.dead) { endWar(W, w); continue; }
    for (const pc of [a, b]) if (isP(W, pc) && !pc.auto && pc.vpCmd && !pc.vpVac) vpCommand(W, pc, w, pc === a ? b : a);
    const sides = [[a, b, 'a'], [b, a, 'b']];
    // mở / dọn mặt trận
    w.fr = w.fr.filter(f => { const t = W.cities[f.tid]; return t && t.cid === (f.att === 'a' ? w.b : w.a); });
    for (const [x, y, k] of sides) {
      const mine = w.fr.filter(f => f.att === k), strat = stratOf(x), lim = Math.min(3, 1 + Math.floor(x.troops / 120));
      if (strat === STRAT.phongthu || mine.length >= lim || (w.cool[k] || 0) > W.day) continue;
      const have = new Set(mine.map(f => f.tid));
      const cand = borderCities(W, y.id, x.id).filter(t => !have.has(t.id)).sort((p, q) => garrison(W, y, p) - garrison(W, y, q));
      if (cand.length) { w.fr.push({ tid: cand[0].id, att: k, prog: 0 }); warRep(W, w, `🚩 ${x.name} mở mặt trận đánh ${cand[0].name} (${y.name}).`, isP(W, x) || isP(W, y)); }
    }
    const nf = { a: 0, b: 0 }; for (const f of w.fr) { nf.a++; nf.b++; }
    // mặt trận biển: chỉ tàu chiến và tàu ngầm giao chiến, không có bộ binh hay vũ khí đất liền
    const na = navPow(a), nb = navPow(b);
    if (na + nb > 0) {
      if (!w.sea) w.sea = { p: 0 };
      const sa = na * (.85 + .3 * R(W)), sb = nb * (.85 + .3 * R(W)), r = sa / (sa + sb + 1e-9);
      const ca = na * .02 * (1 - eff(a, 'troopCost')), cb = nb * .02 * (1 - eff(b, 'troopCost')); a.treasury = Math.max(0, a.treasury - ca * 10); b.treasury = Math.max(0, b.treasury - cb * 10);
      const wa = nb > 0 ? weaponLoss(W, a, 1, .012 + .05 * (1 - r), 1, w.loss.a, NAVAL) : [], wb = na > 0 ? weaponLoss(W, b, 1, .012 + .05 * r, 1, w.loss.b, NAVAL) : [];
      w.sea.p = Math.max(-1, Math.min(1, w.sea.p + (r - .5) * .6));
      if (wa.length + wb.length) warRep(W, w, `🌊 Hải chiến: ${a.name} ${r > .5 ? 'thắng thế' : 'yếu thế'} (${Math.round(r * 100)}%). ${a.name} mất ${wa.join(', ') || 'không'}; ${b.name} mất ${wb.join(', ') || 'không'}.`, false);
    }
    let score = 0;
    for (const f of [...w.fr]) {
      const X = f.att === 'a' ? a : b, Y = f.att === 'a' ? b : a, kx = f.att, ky = kx === 'a' ? 'b' : 'a', t = W.cities[f.tid];
      const nX = Math.max(1, w.fr.length), iX = kindShare(W, X, Y, 'inf'), iY = kindShare(W, Y, X, 'inf'), aX = armShare(W, X, Y), aY = armShare(W, Y, X), cX = X.troops * fieldShare(X) / nX * iX, cY = Y.troops * fieldShare(Y) / nX * iY, gY = garrison(W, Y, t);
      const sx = stratOf(X), sy = stratOf(Y);
      // đạn dược / hậu cần
      const tcost = x => 5 * (1 - eff(x, 'troopCost')) * .03;
      const needX = cX * tcost(X) * 3, needY = (cY + gY) * tcost(Y) * 3;
      let supX = 1, supY = 1;
      if (X.treasury >= needX) X.treasury -= needX; else { supX = .65; X.treasury = Math.max(0, X.treasury - needX * .5); }
      if (Y.treasury >= needY) Y.treasury -= needY; else { supY = .65; Y.treasury = Math.max(0, Y.treasury - needY * .5); }
      X.mats = Math.max(0, X.mats - cX * .02); Y.mats = Math.max(0, Y.mats - (cY + gY) * .02);
      if (supX < 1 && W.day - (X.supWarn || -99) > 60) { X.supWarn = W.day; logEv(W, `⚠️ ${X.name} thiếu ngân sách tiếp tế đạn dược ở mặt trận ${t.name}!`, X.id, isP(W, X)); }
      const mx = (1 + eff(X, 'mil')) * genMul(X), my = (1 + eff(Y, 'mil')) * genMul(Y), stX = .6 + .4 * X.stat.stab / 100, stY = .6 + .4 * Y.stat.stab / 100;
      const ctl = p => Math.max(0, w.sea ? (p === 'a' ? w.sea.p : -w.sea.p) : 0);   // làm chủ biển cộng sức mạnh trên bờ
      const armX = landArms(X) * aX * fieldShare(X) / nX * (1 + .12 * ctl(kx)), armY = landArms(Y) * aY * (fieldShare(Y) / nX + .15 * (1 - fieldShare(Y))) * (1 + .08 * ctl(ky));
      const SX = (cX * mx + armX) * stX * sx.atk * supX * (.85 + .3 * R(W));
      const SY = ((cY + gY) * my + armY) * stY * sy.def * supY * 1.15 * (.85 + .3 * R(W));
      const r = SX / (SX + SY + 1e-9);
      const comX = cX, comY = cY + gY;
      const lX = Math.min(X.troops * .5, comX * (.015 + .05 * (1 - r)) * sx.loss * (.7 + R(W) * .6)), lY = Math.min(Y.troops * .5, comY * (.015 + .05 * r) * sy.loss * (.7 + R(W) * .6));
      const hX = Math.min(.55, .12 * ((X.tot && X.tot.Mh) || 0)) * lX, hY = Math.min(.55, .12 * ((Y.tot && Y.tot.Mh) || 0)) * lY;   // bệnh viện quân y cứu thương binh
      X.troops = Math.max(0, X.troops - lX + hX); Y.troops = Math.max(0, Y.troops - lY + hY); w.loss[kx].tr += lX - hX; w.loss[ky].tr += lY - hY; casualty(W, X, lX - hX); casualty(W, Y, lY - hY);
      for (const [c, l] of [[X, lX], [Y, lY]]) { const cs = W.byC[c.id] || [], P0 = c.tot ? c.tot.P : 1; for (const tt of cs) tt.pop = Math.max(5, tt.pop - l * .35 * tt.pop / P0); }
      const wlX = weaponLoss(W, X, aX / nX, .012 + .035 * (1 - r), sx.loss, w.loss[kx]), wlY = weaponLoss(W, Y, aY / nX, .012 + .035 * r, sy.loss, w.loss[ky]);
      f.prog = Math.max(-.3, f.prog + (r - .5) * .9); f.r = r; f.lx = lX; f.ly = lY;
      t.dmg = (t.dmg || 0) + cityValue(t) * (.004 + .014 * r);
      cityStrike(W, X, Y, t, false);
      { const deep = (W.byC[Y.id] || []).filter(q => q !== t); if (deep.length && R(W) < .5) cityStrike(W, X, Y, deep[Math.floor(R(W) * deep.length)], true); }   // đòn đánh sâu vào hậu phương
      score += f.att === 'a' ? f.prog : -f.prog;
      const rep = `🪖 Trận ${t.name}: ${X.name} ${r > .5 ? 'chiếm ưu thế' : 'bị cầm chân'} (${Math.round(r * 100)}%). ${X.name} mất ${Math.round(lX)} quân${wlX.length ? ', ' + wlX.join(', ') : ''}; ${Y.name} mất ${Math.round(lY)} quân${wlY.length ? ', ' + wlY.join(', ') : ''}${hX + hY >= 1 ? `. Quân y cứu ${Math.round(hX + hY)} thương binh` : ''}.`;
      warRep(W, w, rep, false);
      if (f.prog >= 1) { capture(W, X, Y, t); w.fr.splice(w.fr.indexOf(f), 1); warRep(W, w, `🏴 ${X.name} chiếm ${t.name} sau chuỗi trận đánh.`, false); }
      else if (f.prog <= -.25) { w.fr.splice(w.fr.indexOf(f), 1); w.cool[kx] = W.day + 40; warRep(W, w, `🛡️ ${Y.name} đẩy lùi cuộc tấn công vào ${t.name}.`, true); }
      if (a.dead || b.dead) break;
    }
    if (!W.wars.includes(w) || a.dead || b.dead) continue;
    w.score = Math.max(-2, Math.min(2, score * 1.2));
    const months = (W.day - w.start) / 30, ratio = power(a, false) / (power(a, false) + power(b, true) + 1e-9);
    if (routCheck(W, w)) continue;
    const exA = a.troops < w.ta * 0.25, exB = b.troops < w.tb * 0.25;
    if (exB && !exA && a.troops > w.ta * .3) conquerAll(W, a, b);
    else if (exA && !exB && b.troops > w.tb * .3) conquerAll(W, b, a);
    else if (exA || exB || (months > 4 && Math.abs(ratio - .5) < .15 && R(W) < 0.03)) endWar(W, w, exA || exB ? 'hai bên kiệt sức' : '');
  }
}

/* ───────── Tháng ───────── */
const WC_LEAD = 1095;
// World Cup: các nước đủ điều kiện đấu thầu đăng cai (trả tiền thầu), nước nào điểm cao nhất thắng; thua thì được hoàn tiền.
const wcOK = c => !!(c.tot && c.tot.St >= 1 && c.tot.Ap >= 1 && c.stat.infra >= 35);
const wcScore = (c, bid) => bid + c.tot.St * 400 + c.tot.Ap * 300 + c.stat.infra * 40 + Math.min(2000, c.tot.P / 100);
function wcReq(c) { return [['Có ít nhất 1 sân vận động', (c.tot.St || 0) >= 1], ['Có ít nhất 1 sân bay đón khách', (c.tot.Ap || 0) >= 1], [`Hạ tầng từ 35 (hiện ${Math.round(c.stat.infra)})`, c.stat.infra >= 35]]; }
function bidWC(W, c, amt) {
  const ev = W.ev; if (!ev || !ev.open) return 'Chưa đến kỳ đấu thầu (mở từ 3 năm trước giải, đóng 1 năm trước).';
  if (!wcOK(c)) return 'Chưa đủ điều kiện: cần sân vận động, sân bay và hạ tầng từ 35.';
  amt = Math.round(amt); if (!(amt >= 100)) return 'Giá thầu tối thiểu là 100.';
  if (ev.bids[c.id]) { c.treasury += ev.bids[c.id]; delete ev.bids[c.id]; }
  if (c.treasury < amt) return 'Ngân khố không đủ để đặt cọc giá thầu.';
  c.treasury -= amt; ev.bids[c.id] = amt; logEv(W, `📨 ${c.name} nộp hồ sơ đấu thầu đăng cai World Cup.`, c.id, isP(W, c)); return 'ok';
}
function worldEvents(W) {
  const ev = W.ev || (W.ev = { next: 2920, host: null, hist: [], told: 0, held: 0 });
  if (!ev.bids) { ev.bids = {}; ev.open = false; }
  const alive = W.countries.filter(c => !c.dead), yr = Math.floor(W.day / 365) + 1;
  if (!ev.told && W.day >= ev.next - WC_LEAD) { ev.told = 1; ev.open = true; logEv(W, `🏆 Mở đấu thầu đăng cai World Cup năm ${Math.floor(ev.next / 365) + 1}. Nước nào có sân vận động, sân bay và hạ tầng từ 35 được nộp giá thầu; giá thầu cao và cơ sở vật chất tốt sẽ thắng.`, -1, true); }
  if (ev.open) for (const c of alive) {   // máy tự đấu thầu
    if (isP(W, c) && !c.auto) continue; if (ev.bids[c.id] || !wcOK(c) || R(W) > .3) continue;
    bidWC(W, c, Math.max(100, c.treasury * (.01 + .05 * c.leader.amb + .03 * R(W))));
  }
  if (ev.open && ev.host == null && W.day >= ev.next - 365) {
    ev.open = false; const ids = Object.keys(ev.bids).map(Number);
    if (!ids.length) { ev.next += 730; ev.told = 0; logEv(W, '🏆 Không nước nào nộp hồ sơ đủ điều kiện, World Cup hoãn thêm 2 năm.', -1, true); }
    else {
      const rank = ids.map(id => ({ id, bid: ev.bids[id], s: wcScore(W.countries[id], ev.bids[id]) })).sort((a, b) => b.s - a.s), win = rank[0];
      for (const r of rank.slice(1)) W.countries[r.id].treasury += r.bid;   // hoàn tiền nước thua
      ev.host = win.id; ev.hostBid = win.bid; ev.last = { rank: rank.map(r => ({ id: r.id, bid: r.bid, s: Math.round(r.s) })), host: win.id };
      ev.bids = {};
      logEv(W, `🏆 ${W.countries[win.id].name} thắng thầu đăng cai World Cup với giá ${Math.round(win.bid)} (${rank.length} hồ sơ).${rank.length > 1 ? ' Các nước thua được hoàn tiền.' : ''}`, win.id, true);
    }
  }
  if (ev.host != null && W.day >= ev.next) {
    const h = W.countries[ev.host]; if (h.dead) { ev.host = null; ev.next += 365; return; }
    const w8 = alive.map(c => Math.max(.1, Math.sqrt(c.tot.P) + c.stat.edu / 4 + (c.id === h.id ? 15 : 0))), tot = w8.reduce((s, x) => s + x, 0);
    let r = R(W) * tot, win = alive[0]; for (let i = 0; i < alive.length; i++) { r -= w8[i]; if (r <= 0) { win = alive[i]; break; } }
    const gain = Math.round(400 + Math.min(4000, h.tot.P / 30) + Math.min(10, h.tot.Ap || 0) * 150); h.treasury += gain;
    h.evBoost = { until: W.day + 365, v: .1 };
    for (const c of alive) if (c.id !== h.id) addRel(h, c, 4);
    ev.hist.push({ y: yr, host: h.id, win: win.id, bid: ev.hostBid || 0, gain }); ev.held++; ev.host = null; ev.next += 1460; ev.told = 0;
    logEv(W, `⚽ World Cup tại ${h.name} khép lại: ${win.name} vô địch. ${h.name} thu ${gain} từ du khách và truyền thông (đã bỏ ${Math.round(ev.hostBid || 0)} tiền thầu) và GDP tăng 10% trong 1 năm, quan hệ với các nước tăng.`, h.id, true);
  }
}
function generalMonth(W, c) {
  const pi = priceIdx(c);
  if (c.general) { c.treasury -= Math.round(c.general.skill * 1.2 * pi); c.train = Math.min(1, (c.train || 0) + .012 + .03 * genBonus(c)); }
  else c.train = Math.min(.15, (c.train || 0) + .004);
  if (!isP(W, c) || c.auto) {   // nước máy tự mua tướng giỏi ở chợ đen
    const bm = botM(W, c), G = c.general;
    if (!isP(W, c) && R(W) < .3 * (.4 + bm.gen) && c.tot && c.tot.P > 300) {
      const ms = blackMarket(W, c).filter(m => (!G || m.skill > G.skill + 6) && m.price < c.treasury * (.1 + .25 * bm.gen)).sort((a, b) => b.skill - a.skill);
      if (ms[0]) buyGeneral(W, c, ms[0].i);
    }
  }
}
function monthly(W) {
  worldEvents(W); repairMonth(W);
  const alive = W.countries.filter(c => !c.dead);
  for (const c of alive) { armsMonth(W, c); if (!isP(W, c) || c.auto) aiArms(W, c); }
  for (const c of alive) generalMonth(W, c);
  for (const c of alive) {
    c.hist.push({ d: W.day, gdp: c.gdp, pop: c.tot ? c.tot.P : 0, tr: c.troops });
    if (c.hist.length > 240) c.hist.shift();
    c.mexp = c.exp; c.mimp = c.imp; c.exp = 0; c.imp = 0; c.maccRev = c.accRev; c.maccSpend = c.accSpend; c.accRev = 0; c.accSpend = 0;
  }
  // quan hệ
  for (let i = 0; i < alive.length; i++) for (let j = i + 1; j < alive.length; j++) {
    const a = alive[i], b = alive[j]; let d = -(a.rel[b.id] || 0) * 0.03;
    if (W.adj[a.id] && W.adj[a.id][b.id]) d -= (a.leader.amb + b.leader.amb - 0.7) * 1.2;
    if (a.trade[b.id]) d += 1.2;
    if (atWar(W, a.id, b.id)) d -= 6;
    d += (eff(a, 'relGain') + eff(b, 'relGain')) * 0.3;
    addRel(a, b, d);
  }
  for (const c of alive) {
    if (c.dead) continue;
    // lãnh đạo già đi
    const age = c.leader.age0 + (W.day - c.leader.since) / 365;
    if (!isP(W, c) && age > 62 && R(W) < (age - 62) / 25) {
      const old = c.leader.name;
      c.leader = { name: pname(W), iq: Math.round(clamp(25 + c.stat.edu * 0.3 + R(W) * 42, 30, 100)), amb: +R(W).toFixed(2), age0: 40 + Math.floor(R(W) * 15), since: W.day };
      logEv(W, `${c.name}: ${old} rời chức, ${c.leader.name} lên lãnh đạo (trí tuệ ${c.leader.iq}).`, c.id);
    }
    for (const k of MKEYS) { const m = c.mins[k]; if (W.day - m.minister.since > 1800 && R(W) < 0.03) { m.minister = { name: pname(W), skill: Math.round(clamp(30 + c.leader.iq * 0.5 + R(W) * 16, 25, 98)), since: W.day }; } }
    if (!isP(W, c) || c.auto) { aiPolicy(W, c); const off = W.cities.filter(t => t.cid === c.id && !t.on); if (off.length && canFound(W, c) === 'ok' && R(W) < 0.3 + c.leader.iq / 200) foundCity(W, c, off[0]); }
    if (isP(W, c) && !c.auto) { autoResearch(W, c); makeSuggestions(W, c); vpPlans(W, c); if (!c.vpVac && c.vpAuto !== false) aiPolicy(W, c, true); }
    if (c.starve) logEv(W, `${c.name}: nạn đói!`, c.id, isP(W, c));
  }
  // AI tuyên chiến
  for (const a of alive) {
    if (a.dead || isP(W, a) && false) continue;
    if (isP(W, a) || a.nw > 1 || a.leader.amb < 0.4) continue;
    const pa = power(a, false);
    for (const bid in W.adj[a.id]) {
      const b = W.countries[+bid]; if (b.dead || atWar(W, a.id, b.id)) continue;
      const rel = a.rel[b.id] || 0, thr = a.leader.amb > 0.85 ? 25 : a.leader.amb > .6 ? 8 : -4;
      const mad = hasStrat(b) ? (hasStrat(a) ? .0 : .15) : 1;
      { const bm = botM(W, a); if (W.day > bm.start && a.troops > 30 && pa > 1.25 * power(b, true) && R(W) < 0.045 * bm.war * mad * Math.max(0, a.leader.amb - .45) * Math.max(.3, 1.3 - rel / 50)) { declareWar(W, a, b); break; } }
    }
  }
  // AI ký thương mại
  for (const a of alive) {
    if (a.dead || isP(W, a)) continue;
    if (partners(a) >= maxPartners(a)) continue;
    let best = null, bs = 0;
    for (const b of alive) {
      if (b.id === a.id || a.trade[b.id] || atWar(W, a.id, b.id) || (a.rel[b.id] || 0) < 5) continue;
      if (partners(b) >= maxPartners(b)) continue;
      let sc = 0;
      for (const g of GOODS) { const ta = target(a, g), tb = target(b, g); sc += Math.abs((a[g] - ta) / Math.max(1, ta) - (b[g] - tb) / Math.max(1, tb)); }
      sc += (a.rel[b.id] || 0) / 50; if (sc > bs) { bs = sc; best = b; }
    }
    if (best && R(W) < 0.5 + a.leader.iq / 200) {
      if (isP(W, best)) mkSug(W, 'ngoaigiao', best, `${a.name} đề nghị ký hiệp định thương mại với nước ta.`, { t: 'trade', o: a.id });
      else { a.trade[best.id] = 1; best.trade[a.id] = 1; logEv(W, `Hiệp định thương mại ${a.name} – ${best.name}.`, a.id); }
    }
  }
  // hết hạn góp ý
  W.sug = W.sug.filter(s => W.day - s.d < 120);
}

function aiPolicy(W, c, lite) {   // lite: Phó Tổng thống tự cân đối ngân sách bộ ngành cho Chủ tịch (không đụng thuế và công nghệ)
  const iq = c.leader.iq, sk = lite ? Math.max(.3, vpOf(c).skill / 100) : iq / 100, T = c.tot, st = c.stat; if (!T) return;
  const up = c.upkeep * 30;
  if (!lite) { if (c.treasury < up * 2 || (c.treasury < up * 6 && c.rev < c.upkeep * 1.2)) c.tax.inc = Math.min(.38, c.tax.inc + .01);
  else if (st.happy < 45 && c.treasury > up * 6) c.tax.inc = Math.max(.08, c.tax.inc - .01);
  else if (c.treasury > up * 10 && st.happy > 55) c.tax.inc = Math.max(.12, c.tax.inc - .004);
  const ct = .30 - .16 * sk; c.tax.corp += clamp(ct - c.tax.corp, -.01, .01);
  const tt = .25 - .2 * sk; c.tax.tariff += clamp(tt - c.tax.tariff, -.01, .01); }
  const r = c.r;
  const w = {
    nong: 0.6 + clamp((1.15 - r.food) * 3, 0, 2), congthuong: 0.7 + clamp((1.15 - r.goods) * 2, 0, 1.5),
    giaoduc: 0.5 + (60 - st.edu) / 40, yte: 0.5 + (60 - st.health) / 40,
    xaydung: 0.6 + (50 - st.infra) / 50, quocphong: 0.2 + c.leader.amb * 0.8 + (W.adj[c.id] && Object.keys(W.adj[c.id]).some(o => power(W.countries[+o], false) > power(c, false) * 1.3) ? .5 : 0),
    khoahoc: 0.5 + sk * 0.7, ngoaigiao: 0.2 + (partners(c) < maxPartners(c) ? 0.3 : 0),
  };
  let sum = 0; for (const k of MKEYS) { w[k] = Math.max(.1, w[k] + (1 - sk) * R(W) * 0.8); sum += w[k]; }
  const S = 0.55 + 0.2 * sk;
  for (const k of MKEYS) { const m = c.mins[k]; m.budget += (w[k] / sum * S - m.budget) * 0.3; }
  if (!lite) {   // nước máy biết đầu tư phần ngân khố dư vào các bộ như người điều khiển thật
    const sur = c.treasury - c.rev * 365 * .4;
    if (sur > 0) { const inj = sur * (.04 + .04 * sk); c.treasury -= inj; for (const k of MKEYS) c.mins[k].fund = (c.mins[k].fund || 0) + inj * w[k] / sum; }
  }
  if (R(W) < 0.15) for (const k of MKEYS) { const m = c.mins[k]; m.mission = R(W) < sk ? bestMission(c, k) : Math.floor(R(W) * 3); }
  calcFx(c);
  if (!lite && !c.tech.cur) {
    const av = TECHS.filter(t => !c.tech.have[t.id] && t.req.every(q => c.tech.have[q]));
    if (av.length) { let bt = null, bs = -1e9; for (const t of av) { const s = -t.cost / 400 + R(W) * (2.5 - 2 * sk) + (t.br === 'Nông nghiệp' && r.food < 1.1 ? 1.5 : 0) + (t.br === 'Quân sự' ? c.leader.amb * 1.2 : 0); if (s > bs) { bs = s; bt = t; } } c.tech.cur = bt.id; }
    const bm = botM(W, c), nk = WEAPONS.find(w => w.nuke);
    if (!lite && bm.nuke && nk && c.tech.cur && !c.tech.have[nk.tech] && c.leader.amb > .3 && R(W) < bm.nuke) { const mt = missingTech(c, nk.tech); if (mt && TECH[mt] && TECH[mt].req.every(q => c.tech.have[q])) c.tech.cur = mt; }   // bot cấp cao hướng thẳng tới công nghệ hạt nhân
  }
}
function bestMission(c, k) {
  const r = c.r || { food: 1, goods: 1 };
  switch (k) {
    case 'nong': return r.food < 1.05 ? 0 : (r.food > 1.5 ? 1 : 2);
    case 'congthuong': return r.goods < 1 ? 0 : 1;
    case 'giaoduc': return c.stat.edu < 50 ? 0 : 1;
    case 'yte': return c.stat.health < 55 ? 0 : 1;
    case 'xaydung': return 0;
    case 'quocphong': return c.nw ? 1 : 0;
    case 'khoahoc': return 0;
    case 'ngoaigiao': return c.leader.amb > 0.6 ? 2 : 1;
  }
  return 0;
}

/* ───────── Góp ý của các bộ cho người chơi ───────── */
function mkSug(W, min, c, text, act) {
  const who = min === 'vp' ? `Phó Tổng thống — ${vpOf(c).name}` : MINS[min] ? `${MINS[min].n} — ${c.mins[min].minister.name}` : 'Cố vấn kinh tế';
  const key = min + JSON.stringify(act), ex = W.sug.find(s => s.key === key);
  if (ex) { ex.text = text; return; }
  W.sug.push({ id: ++W.sid, d: W.day, min, who, text, act, key });
  if (W.sug.length > 12) W.sug.shift();
}
function makeSuggestions(W, c) {
  const r = c.r, st = c.stat, T = c.tot; if (!r) return;
  const pct = x => Math.round(x * 100) + '%';
  const offc = W.cities.filter(t => t.cid === c.id && !t.on)[0];
  if (offc && canFound(W, c) === 'ok') mkSug(W, 'xaydung', c, `Dân số đã đủ đông. Đề xuất lập thành phố mới ${offc.name} (150 ngân khố, chia 10% dân thành phố lớn nhất sang).`, { t: 'found', id: offc.id });
  if (r.food < 1) mkSug(W, 'nong', c, `Sản lượng lương thực chỉ đáp ứng ${pct(r.food)} nhu cầu. Đề xuất tăng ngân sách thêm 3% và chuyển nhiệm vụ sang "Tự cung lương thực".`, { t: 'multi', a: [{ t: 'budget', m: 'nong', d: .03 }, { t: 'mission', m: 'nong', i: 0 }] });
  if (r.goods < 1) mkSug(W, 'congthuong', c, `Năng lực nhà máy chỉ đạt ${pct(r.goods)} nhu cầu hàng hóa. Đề xuất đặt nhiệm vụ "Công nghiệp hóa" và ưu tiên cao.`, { t: 'multi', a: [{ t: 'mission', m: 'congthuong', i: 0 }, { t: 'prio', m: 'congthuong', v: 2 }] });
  if (st.edu < 45) mkSug(W, 'giaoduc', c, `Dân trí đang ở mức ${Math.round(st.edu)}/100. Đề xuất tăng ngân sách giáo dục thêm 3%.`, { t: 'budget', m: 'giaoduc', d: .03 });
  if (st.health < 45) mkSug(W, 'yte', c, `Sức khỏe cộng đồng chỉ ${Math.round(st.health)}/100. Đề xuất tăng ngân sách y tế thêm 3% và nhiệm vụ "Y tế dự phòng".`, { t: 'multi', a: [{ t: 'budget', m: 'yte', d: .03 }, { t: 'mission', m: 'yte', i: 0 }] });
  if (st.infra < 25) mkSug(W, 'xaydung', c, `Hạ tầng giao thông chỉ ${Math.round(st.infra)}/100, giới hạn xuất nhập khẩu. Đề xuất tăng ngân sách thêm 3% và nhiệm vụ "Mạng lưới đường".`, { t: 'multi', a: [{ t: 'budget', m: 'xaydung', d: .03 }, { t: 'mission', m: 'xaydung', i: 0 }] });
  if (st.happy < 40) mkSug(W, 'cv', c, `Mức hài lòng của dân chỉ ${Math.round(st.happy)}/100. Đề xuất giảm thuế thu nhập 3 điểm phần trăm.`, { t: 'tax', k: 'inc', d: -.03 });
  if (T && c.treasury < c.upkeep * 60) mkSug(W, 'cv', c, `Ngân khố chỉ đủ chi trả khoảng ${Math.max(0, Math.round(c.treasury / Math.max(1, c.upkeep)))} ngày. Đề xuất tăng thuế doanh nghiệp 2 điểm.`, { t: 'tax', k: 'corp', d: .02 });
  let strongest = null;
  for (const o in W.adj[c.id]) { const n = W.countries[+o]; if (!n.dead && (!strongest || power(n, false) > power(strongest, false))) strongest = n; }
  if (strongest && power(strongest, false) > power(c, false) * 1.3) mkSug(W, 'quocphong', c, `Láng giềng ${strongest.name} có lực lượng mạnh hơn ta ${pct(power(strongest, false) / power(c, false) - 1)}. Đề xuất tăng ngân sách quốc phòng thêm 3%.`, { t: 'budget', m: 'quocphong', d: .03 });
}
function autoResearch(W, c) { // Bộ Khoa học tự chọn hướng rẻ nhất khi người chơi chưa chỉ định
  if (c.tech.cur) return;
  const av = TECHS.filter(t => !c.tech.have[t.id] && t.req.every(q => c.tech.have[q])).sort((a, b) => a.cost - b.cost)[0];
  if (av) { c.tech.cur = av.id; logEv(W, `Bộ Khoa học tự chọn nghiên cứu "${av.n}" (bạn có thể đổi trong tab Khoa học).`, c.id, false); }
}

/* ───────── Lập thành phố mới ───────── */
function canFound(W, c) {
  const cs = W.byC[c.id]; if (!cs.length) return 'Không còn thành phố.';
  const big = cs.reduce((m, t) => t.pop > m.pop ? t : m, cs[0]);
  if (big.pop < 150) return 'Cần một thành phố có từ 150 dân trở lên để chia dân lập thành phố mới.';
  if (c.treasury < 150) return 'Ngân khố cần 150.';
  return 'ok';
}
function foundCity(W, c, t) {
  if (t.cid !== c.id || t.on) return 'Không lập được ở đây.';
  const r = canFound(W, c); if (r !== 'ok') return r;
  const cs = W.byC[c.id], big = cs.reduce((m, x) => x.pop > m.pop ? x : m, cs[0]);
  const mv = Math.max(10, Math.round(big.pop * 0.1)); big.pop -= mv;
  c.treasury -= 150; t.on = true; t.pop = mv; t.wealth = 100; t.b.house = 1; t.b.farm = 1;
  rebuild(W); W.mapDirty = true;
  logEv(W, `🏙️ ${c.name} lập thành phố mới: ${t.name}.`, c.id, isP(W, c));
  return 'ok';
}

/* ───────── Hành động của người chơi ───────── */
// Chọn nơi xây hợp lý và nêu lý do
function siteFor(W, c, ty) {
  const cs = (W.byC[c.id] || []).slice().sort((x, y) => y.pop - x.pop), sc = t => t.pop / (1 + (t.b[ty] || 0) + qn(t, ty)) + (ty === 'airport' && t.id === c.cap ? -t.pop * .3 : 0);
  const city = cs.slice().sort((x, y) => sc(y) - sc(x))[0] || cs[0];
  const why = { stadium: 'đông dân nhất nên có nhiều khán giả và đường vào rộng', airport: 'nơi đông dân, nên tách khỏi thủ đô để thông thoáng và nối nhiều vùng', infra: 'nơi buôn bán sầm uất', house: 'nơi dân cư đang chật' }[ty] || 'nơi cần nhất';
  return { city, why };
}
const KEYB = ['infra', 'school', 'hospital', 'lab', 'barracks', 'stadium', 'airport'];
function buildCost(W, c, ty) { const s = siteFor(W, c, ty); if (!s.city) return null; return { cost: Math.round(bcost(s.city, ty)), city: s.city, why: s.why && s.why[ty] || '' }; }
function applyAct(W, c, a) {
  URG = true; try { return applyAct0(W, c, a); } finally { URG = false; }
}
const INITS = [
  { id: 'nongnghiep', n: 'Chiến dịch khuyến nông, mở rộng thủy lợi', d: 'Tăng sản lượng lương thực, nông dân thêm thu nhập.' },
  { id: 'khucn', n: 'Khu công nghiệp thí điểm, ưu đãi doanh nghiệp', d: 'Doanh nghiệp mở rộng sản xuất, thêm việc làm.' },
  { id: 'dulich', n: 'Chương trình du lịch và dịch vụ quốc gia', d: 'Du khách mang ngoại tệ, dịch vụ phát triển.' },
  { id: 'hocbong', n: 'Quỹ học bổng và đào tạo nghề', d: 'Lao động có tay nghề, năng suất tăng.' },
  { id: 'cairach', n: 'Cải cách hành chính một cửa', d: 'Giảm thủ tục, doanh nghiệp tiết kiệm chi phí.' },
  { id: 'xuatkhau', n: 'Xúc tiến thương mại và xuất khẩu', d: 'Mở thêm thị trường cho hàng hóa trong nước.' },
  { id: 'dienluc', n: 'Chương trình điện khí hóa nông thôn', d: 'Vùng xa có điện, sản xuất và đời sống cải thiện.' },
  { id: 'khoinghiep', n: 'Quỹ khởi nghiệp cho người trẻ', d: 'Doanh nghiệp nhỏ mọc lên, kinh tế sôi động hơn.' },
];
function applyAct0(W, c, a) {
  if (a.t === 'init') {
    if (c.initAt && c.initAt[a.id] > W.day) return 'Sáng kiến này vừa làm rồi.'; const cost = Math.min(a.cost, Math.round(c.treasury)); if (c.treasury < a.cost) return `Ngân khố không đủ ${a.cost}.`;
    c.treasury -= a.cost; (c.boosts = c.boosts || []).push({ id: a.id, until: W.day + 365, v: a.v }); (c.initAt = c.initAt || {})[a.id] = W.day + 365;
    c.boosts = c.boosts.filter(b => b.until > W.day); logEv(W, `💡 ${c.name} triển khai sáng kiến: ${INITS.find(x => x.id === a.id).n} (GDP +${Math.round(a.v * 100)}% một năm).`, c.id, isP(W, c)); return 'ok';
  }
  if (a.t === 'multi') return a.a.forEach(x => applyAct(W, c, x));
  if (a.t === 'budget') setBudget(c, a.m, c.mins[a.m].budget + a.d);
  else if (a.t === 'mission') { c.mins[a.m].mission = a.i; calcFx(c); }
  else if (a.t === 'prio') c.mins[a.m].prio = a.v;
  else if (a.t === 'tax') c.tax[a.k] = clamp(c.tax[a.k] + a.d, 0, .5);
  else if (a.t === 'tech') c.tech.cur = a.id;
  else if (a.t === 'trade') signTrade(W, c, W.countries[a.o]);
  else if (a.t === 'found') foundCity(W, c, W.cities[a.id]);
  else if (a.t === 'orderb') { const t = (a.cid != null && W.cities[a.cid] && W.cities[a.cid].cid === c.id) ? W.cities[a.cid] : siteFor(W, c, a.ty).city; if (t) orderBuild(W, c, t, a.ty); }
  else if (a.t === 'rd') startRD(W, c, a.id, a.d);
  else if (a.t === 'wcbid') bidWC(W, c, a.amt);
  else if (a.t === 'retry') decree(W, c, a.min, a.text, true);
}
function setBudget(c, k, v) {
  v = clamp(v, 0, .35); c.mins[k].budget = v;
  let s = 0; for (const x of MKEYS) s += c.mins[x].budget;
  if (s > 0.95) { const f = (0.95 - v) / (s - v); for (const x of MKEYS) if (x !== k) c.mins[x].budget *= f; }
}
function doAdvice(W, c, i) {
  if (c.vpVac) return 'Chưa có Phó Tổng thống.';
  const L = vpAdvise(W, c, 'preview'), x = L[i]; if (!x) return 'Việc này không còn nữa.';
  applyAct(W, c, x.act); { const rc = vpRec(c); rc.given++; rc.done++; } (c.mail = c.mail || []).push({ d: W.day, min: 'vp', text: '💡 Giao việc: ' + x.text.split('. Đề xuất')[0], reply: 'Quân sư ' + vpOf(c).name + ': Tuân lệnh chủ công. Việc này là hỏa tốc, thần cho làm gấp, công trình xong nhanh gấp đôi.', ok: true }); if (c.mail.length > 30) c.mail.shift(); return 'ok';
}
function answerSug(W, id, yes) {
  const i = W.sug.findIndex(s => s.id === id); if (i < 0) return;
  const s = W.sug[i]; W.sug.splice(i, 1);
  if (yes) applyAct(W, W.countries[W.player], s.act);
}
// Bản đọc trước hiệp định thương mại: cần gì, được gì, mất gì
function tradeBrief(W, a, b) {
  const need = [], gain = [], loss = [], ok = (t, y) => need.push({ t, ok: y });
  const war = atWar(W, a.id, b.id), pa = partners(a), pb = partners(b), ma = maxPartners(a), mb = maxPartners(b), rel = Math.round(a.rel[b.id] || 0);
  ok(`Hai nước không có chiến tranh${war ? ' (đang có chiến tranh!)' : ''}`, !war);
  ok(`Quan hệ với ${b.name} từ 0 trở lên (hiện ${rel})`, (a.rel[b.id] || 0) >= 0);
  ok(`${a.name} còn chỗ đối tác (${pa}/${ma})${pa >= ma ? ' — nâng hạ tầng để mở thêm' : ''}`, pa < ma);
  ok(`${b.name} còn chỗ đối tác (${pb}/${mb})`, pb < mb);
  const capm = Math.min(a.stat.infra, b.stat.infra) / 100 * 60 * (1 + eff(a, 'trade') + eff(b, 'trade')) + 6;
  const ca = W.cities[a.cap], cb = W.cities[b.cap], dist = Math.hypot(ca.x - cb.x, ca.y - cb.y), land = !!W.adj[a.id][b.id], mk = 1 + dist * (land ? 0.004 : 0.012);
  let sell = 0, buy = 0;
  for (const g of GOODS) {
    const ta = target(a, g), tb = target(b, g), sa = a[g] - ta * 1.3, db = tb - b[g], sb = b[g] - tb * 1.3, da = ta - a[g];
    if (sa > 0 && db > 0) { const amt = Math.min(sa, db, capm) * Math.max(.2, 1 - b.tax.tariff * 1.2), v = amt * PRICE[g] * mk; sell += v; gain.push(`Bán ${GNAME[g].toLowerCase()} cho ${b.name}: khoảng ${Math.round(amt)} đơn vị mỗi tuần, thu khoảng ${Math.round(v)} vào ngân khố.`); }
    else if (sb > 0 && da > 0) { const amt = Math.min(sb, da, capm) * Math.max(.2, 1 - a.tax.tariff * 1.2), v = amt * PRICE[g] * mk; buy += v; gain.push(`Mua ${GNAME[g].toLowerCase()} từ ${b.name}: khoảng ${Math.round(amt)} đơn vị mỗi tuần, lấp chỗ thiếu của ta (tốn khoảng ${Math.round(v)}, thuế nhập về lại ${Math.round(v * a.tax.tariff)}).`); }
  }
  if (!gain.length) gain.push('Hiện hai nước chưa có mặt hàng nào bù cho nhau, nên mới đầu gần như chưa buôn bán được. Hiệp định vẫn mở đường khi sản xuất thay đổi.');
  gain.push(`Quan hệ với ${b.name} +3 ngay, rồi tăng dần mỗi tuần có buôn bán (+0,25).`);
  gain.push(`Công suất tuyến buôn tối đa khoảng ${Math.round(capm)} đơn vị mỗi mặt hàng mỗi tuần, tính theo hạ tầng thấp hơn trong hai nước.`);
  loss.push(`Chiếm 1 trong ${ma} chỗ đối tác của ta; hết chỗ thì không ký thêm được nước khác.`);
  loss.push(`Phí vận chuyển đội giá hàng khoảng ${Math.round((mk - 1) * 100)}% (${land ? 'đường bộ liền kề' : 'đường biển, đắt hơn'}).`);
  if (buy > 0) loss.push(`Ta phải chi tiền mua hàng nhập, nhưng thuế nhập khẩu ${Math.round(a.tax.tariff * 100)}% thu lại một phần.`);
  loss.push(`Nếu sau này hủy hiệp định, quan hệ với ${b.name} giảm 5. Khi hai nước đánh nhau hiệp định tự hủy.`);
  if (power(b, false) > power(a, true) * 1.5) loss.push(`${b.name} mạnh hơn ta nhiều, ta dễ lệ thuộc vào họ nếu họ đổi ý.`);
  return { need, gain, loss, can: need.every(x => x.ok) };
}
// Tình báo: nước khác chỉ lộ thành phố; quân sự và tiềm lực kinh tế phải có tình báo (hoặc đang đánh nhau / có buôn bán)
const SPY_COST = 150;
const intelOk = (W, a, o) => !!(W.god || a.id === o.id || (a.intel && a.intel[o.id] > W.day) || atWar(W, a.id, o.id));
const ecoOk = (W, a, o) => intelOk(W, a, o) || !!a.trade[o.id];
function vagueMil(W, a, o) {
  const noise = .85 + .3 * ((Math.sin(o.id * 12.9898 + Math.floor(W.day / 365) * 78.233) * 43758.5453) % 1 + 1) % 1, r = power(o, false) / Math.max(1, power(a, false)) * noise;
  return r < .5 ? 'có vẻ yếu hơn ta nhiều' : r < .9 ? 'có vẻ yếu hơn ta' : r < 1.2 ? 'có vẻ ngang ta' : r < 2 ? 'có vẻ mạnh hơn ta' : 'có vẻ mạnh hơn ta rất nhiều';
}
function spy(W, a, o) {
  if (a.dead || o.dead) return 'Quốc gia đã diệt vong.';
  if (a.intel && a.intel[o.id] > W.day) return `Đã có tình báo về ${o.name} đến năm ${Math.floor(a.intel[o.id] / 365) + 1}.`;
  if (a.treasury < SPY_COST) return `Cần ${SPY_COST} ngân khố để cử tình báo.`;
  a.treasury -= SPY_COST;
  if (R(W) < .12 + o.leader.iq / 700) { addRel(a, o, -12); logEv(W, `🕵️ Mạng lưới tình báo của ${a.name} bị ${o.name} phát hiện, quan hệ xấu đi.`, a.id, isP(W, a) || isP(W, o)); return `Điệp viên bị bắt ở ${o.name}, mất ${SPY_COST} và quan hệ giảm 12.`; }
  (a.intel = a.intel || {})[o.id] = W.day + 365; logEv(W, `🕵️ ${a.name} nắm được tình hình quân sự và kinh tế của ${o.name} trong 1 năm.`, a.id, isP(W, a));
  return 'ok';
}
function signTrade(W, a, b) {
  if (a.dead || b.dead) return 'Quốc gia đã diệt vong.';
  if (a.trade[b.id]) return 'Đã có hiệp định.';
  if (atWar(W, a.id, b.id)) return 'Đang có chiến tranh.';
  if (partners(a) >= maxPartners(a)) return `Chúng ta đã đạt giới hạn ${maxPartners(a)} đối tác (nâng hạ tầng để mở thêm).`;
  if (partners(b) >= maxPartners(b)) return `${b.name} đã đạt giới hạn đối tác.`;
  if ((a.rel[b.id] || 0) < 0) return `${b.name} từ chối: quan hệ chưa đủ tốt (cần ≥ 0).`;
  a.trade[b.id] = 1; b.trade[a.id] = 1; addRel(a, b, 3);
  logEv(W, `Hiệp định thương mại ${a.name} – ${b.name}.`, a.id, isP(W, a) || isP(W, b));
  return 'ok';
}
function cancelTrade(W, a, b) { delete a.trade[b.id]; delete b.trade[a.id]; addRel(a, b, -5); }
function proposePeace(W, a, b) {
  const w = W.wars.find(w => (w.a === a.id && w.b === b.id) || (w.a === b.id && w.b === a.id));
  if (!w) return 'Không có chiến tranh.';
  const months = (W.day - w.start) / 30, weak = b.troops < (b.id === w.a ? w.ta : w.tb) * 0.5;
  if (weak || months >= 3 || R(W) < 0.3) { endWar(W, w, 'đàm phán'); return 'ok'; }
  return `${b.name} từ chối hòa đàm lúc này.`;
}
function gift(W, a, b) { if (a.treasury < 100) return 'Ngân khố không đủ 100.'; a.treasury -= 100; b.treasury += 100; addRel(a, b, 10); return 'ok'; }
function orderBuild(W, c, t, ty) {
  if (t.cid !== c.id) return 'Không phải thành phố của bạn.';
  let pq = 0; for (const q of t.q) if (q.pub) pq++;
  if (pq >= (URG ? 6 : 3)) return 'Thành phố đang có quá nhiều công trình nhà nước.';
  const cost = Math.round(bcost(t, ty));
  if (c.treasury < cost) return `Ngân khố không đủ ${cost}.`;
  c.treasury -= cost; startBuild(W, c, t, ty, true); return 'ok';
}
function orderBuildNow(W, c, t, ty) { URG = true; if (!SRC) SRC = 'Lệnh trực tiếp'; try { return orderBuild(W, c, t, ty); } finally { URG = false; SRC = ''; } }
function jobList(W, c) {
  return (c.jobs || []).filter(j => !j.done).slice().reverse().map(j => { const t = W.cities[j.cid], q = t && t.q.find(x => x.id === j.id); const tot = q ? Math.max(1, q.fin - q.from) : 1, left = q ? Math.max(0, q.fin - W.day) : 0; return { ...j, name: B[j.ty].n, owner: j.owner || '', pct: j.done ? 100 : q ? Math.round((tot - left) / tot * 100) : 100, left: Math.ceil(left), crew: q ? q.crew || 0 : 0, lost: !q }; }).filter(j => !j.lost);
}
function setResearch(c, id) { if (TECH[id] && !c.tech.have[id] && TECH[id].req.every(q => c.tech.have[q])) { c.tech.cur = id; return 'ok'; } return 'Chưa đủ điều kiện.'; }

/* ───────── Vũ khí: công thức trừu tượng kiểu game, không phải kỹ thuật thật ───────── */
// cost: g = hàng hóa, m = nguyên liệu, s = vật liệu đặc biệt, t = ngân khố, cho mỗi đơn vị (lô) chế tạo
const WEAPONS = [
  { id: 'w1', n: 'Nỏ liên châu',     ico: '🏹', tier: 1, tech: null,  rd: 80,    days: 40,  cost: { g: 2,  m: 1,  s: 0,  t: 10 },   pow: 1,  strat: null },
  { id: 'w2', n: 'Súng hỏa mai',     ico: '🔫', tier: 2, tech: 'qs2', rd: 500,   days: 70,  cost: { g: 3,  m: 2,  s: 0,  t: 40 },   pow: 2.5, strat: null },
  { id: 'w3', n: 'Pháo binh',        ico: '💣', tier: 3, tech: 'vk1', rd: 25000,   days: 100, cost: { g: 5,  m: 4,  s: 0,  t: 600 },   pow: 6,  strat: { dmg: .04, rad: .08, stab: 3 } },
  { id: 'w4', n: 'Xe tăng',          ico: '🛡️', tier: 3, tech: 'qs3', rd: 60000,  days: 120, cost: { g: 8,  m: 6,  s: 0,  t: 1500 },  pow: 12, strat: null },
  { id: 'w5', n: 'Máy bay ném bom',  ico: '✈️', tier: 4, tech: 'vk2', rd: 200000,  days: 150, cost: { g: 10, m: 6,  s: 1,  t: 4000 },  pow: 10, strat: { dmg: .09, rad: .20, stab: 6 } },
  { id: 'w6', n: 'Tên lửa tầm xa',   ico: '🚀', tier: 5, tech: 'vk3', rd: 3000000,  days: 220, cost: { g: 14, m: 8,  s: 3,  t: 80000 },  pow: 6,  strat: { dmg: .16, rad: .35, stab: 10 } },
  { id: 'w7', n: 'Bom nguyên tử',    ico: '☢️', tier: 6, tech: 'vk4', rd: 40000000, days: 360, cost: { g: 20, m: 12, s: 40, t: 4000000 },  pow: 0,  strat: { dmg: .38, rad: .65, stab: 30 }, nuke: true, needMt: 1 },
  { id: 'w8', n: 'Bom nhiệt hạch',   ico: '🌋', tier: 7, tech: 'vk5', rd: 600000000, days: 540, cost: { g: 30, m: 20, s: 150, t: 60000000 }, pow: 0,  strat: { dmg: .72, rad: .92, stab: 50 }, nuke: true, needMt: 2 },
  { id: 'w10', n: 'Tàu chiến',        ico: '🚢', tier: 4, tech: 'hq1', rd: 120000,  days: 140, cost: { g: 12, m: 10, s: 0, t: 3000 },  pow: 9,  strat: null },
  { id: 'w11', n: 'Tàu ngầm',         ico: '🌊', tier: 5, tech: 'hq2', rd: 600000,  days: 200, cost: { g: 14, m: 12, s: 2, t: 20000 }, pow: 12, strat: null },
  { id: 'w12', n: 'Máy bay chiến đấu', ico: '🛩️', tier: 5, tech: 'vk3', rd: 800000,  days: 180, cost: { g: 14, m: 8,  s: 1, t: 15000 }, pow: 14, strat: null },
  { id: 'w13', n: 'Máy bay không người lái', ico: '🛸', tier: 6, tech: 'vk3', rd: 1500000, days: 200, cost: { g: 10, m: 6,  s: 2, t: 12000 }, pow: 10, strat: null },
  { id: 'w9', n: 'Lá chắn đánh chặn', ico: '📡', tier: 5, tech: 'vk3', rd: 1000000,  days: 200, cost: { g: 10, m: 6,  s: 4,  t: 30000 },  pow: 0,  strat: null, shield: true },
];
const WP = {}; WEAPONS.forEach(w => WP[w.id] = w);
// hướng thiết kế: đánh đổi giữa sức phá, độ lan, độ chính xác và giá
const DESIGNS = {
  pow:  { n: 'Sức phá tối đa', dmg: 1.30, rad: 1.25, acc: .80, cost: 1.25, d: 'Phá hủy lớn, lan rộng, kém chính xác, đắt.' },
  acc:  { n: 'Chính xác',      dmg: .85,  rad: .70,  acc: 1.00, cost: 1.20, d: 'Ít lan, trúng mục tiêu, ít bị đánh chặn.' },
  mass: { n: 'Rẻ, số lượng',   dmg: .70,  rad: .90,  acc: .85,  cost: .60,  d: 'Yếu hơn nhưng làm được nhiều.' },
};
const A = c => { if (!c.arms) c.arms = { have: {}, prog: null, stock: {}, prod: null, pacc: 0, test: {}, last: null, pub: 0, hits: 0, made: 0 }; if (c.spec == null) c.spec = 0; return c.arms; };
const wOK = (c, w) => (w.owner == null || w.owner === c.id);   // không cần học công nghệ: chỉ cần xây đủ cơ sở sản xuất
const wNeed = w => w.owner != null ? 1 : w.tier <= 1 ? 0 : Math.max(1, w.tier - 1);   // số xưởng vũ khí cần có để chế tạo loại này
const arsCost = (c, n) => Math.round(B.arsenal.cost * (1 + 2.2 * n * n) * (CURW ? priceIdx(c) : 1));   // xưởng thứ n+1 đắt dần rất nhanh
function facOK(c, w) {
  const T = c.tot || {}, need = wNeed(w);
  if ((T.Ars || 0) < need) return `Cần ${need} xưởng vũ khí (hiện ${T.Ars || 0}); xưởng càng về sau càng đắt (xưởng kế tiếp khoảng ${arsCost(c, T.Ars || 0)}).`;
  if (w.needMt && (T.Mt || 0) < w.needMt) return `Cần ${w.needMt} cơ sở vật liệu đặc biệt.`;
  return 'ok';
}
const wRel = (c, id) => { const t = A(c).test[id]; return t ? t.rel : 0.5; };
const hasStrat = c => !c.dead && WEAPONS.some(w => w.strat && w.nuke && (A(c).stock[w.id] || 0) > 0);
const armsPow = c => { const a = A(c); let p = 0; for (const w of WEAPONS) if (w.pow && a.stock[w.id]) p += w.pow * a.stock[w.id] * (0.5 + 0.5 * wRel(c, w.id)) * (a.have[w.id] === 'mass' ? .8 : 1); return p * 0.5; };
const unitCost = (c, w) => { const d = DESIGNS[A(c).have[w.id] || 'mass'], m = d.cost; return { g: w.cost.g * m, m: w.cost.m * m, s: w.cost.s * m, t: w.cost.t * m }; };

// Biên chế các chủng binh: bộ binh/kỵ binh từ quân số, còn lại từ kho vũ khí
function army(c) {
  const a = A(c), s = a.stock, tr = Math.round(c.troops), cav = c.tech.have.qs1 && tr >= 40 ? Math.floor(tr * .15) : 0;
  return { inf: Math.max(0, tr - cav), cav, art: s.w3 || 0, tank: s.w4 || 0, air: s.w5 || 0, msl: (s.w6 || 0) + (s.w7 || 0) + (s.w8 || 0), ship: s.w10 || 0, sub: s.w11 || 0, jet: s.w12 || 0, uav: s.w13 || 0 };
}
const MAXDRAFT = c => (c.tot ? c.tot.P * 0.03 + c.tot.Ba * 15 : 0);
// Kế hoạch chế tạo vũ khí do Phó Tổng thống tự tính: nghiên cứu, xây xưởng, xếp dây chuyền; thiếu tiền thì báo Chủ tịch
function vpPlan(W, c, id, n, design) {
  const w = WP[id]; if (!w) return { ok: false, msg: 'Không rõ loại vũ khí.' };
  const rm = vpRoadmap(W, c, id, n, design || 'acc'), v = vpOf(c), fmt = x => x >= 1000 ? Math.round(x / 100) / 10 + 'k' : x, rows = rm.rows.map((r, k) => `   ${k + 1}. ${r.t}: ~${r.d} ngày${r.cost ? ', ' + fmt(r.cost) + ' ngân khố' : ''}`).join('\n');
  const rmText = `LỘ TRÌNH ${n} ${w.n}:\n${rows}\n   ⇒ Hoàn tất sau khoảng ${rm.days} ngày (~${Math.ceil(rm.days / 30)} tháng), tổng chi phí khoảng ${fmt(rm.cost)} ngân khố.${rm.slowTech ? '\n   💡 Công nghệ là khâu chậm nhất; xây thêm viện nghiên cứu và trường học sẽ rút ngắn đáng kể.' : ''}`;
  if (!rm.skillOk) { const need = rm.need; return { ok: false, over: true, msg: `⛔ VƯỢT KHẢ NĂNG của tôi (năng lực ${v.skill}/100). ${n} ${w.n} đòi hỏi Phó Tổng thống năng lực từ ${need} trở lên; hãy tuyển người như vậy ở Chợ nhân tài rồi giao lại.\n${rmText}` }; }
  const ps = c.plans || (c.plans = []), p = ps.find(x => x.id === id && !x.done);
  if (p) { p.n += n; return { ok: true, msg: `cộng thêm ${n} lô ${w.n} vào kế hoạch đang chạy` }; }
  ps.push({ id, n, design: design || 'acc', day: W.day, warn: -999, done: 0 });
  const urg0 = URG; URG = false; let r; try { r = vpPlanStep(W, c, ps[ps.length - 1]); } finally { URG = urg0; }
  return { ok: true, msg: `${rmText}\n   ▶ Tôi nhận việc và bắt đầu ngay: ${r.msg}${rm.short ? `\n   ⚠️ Ngân khố hiện thiếu khoảng ${fmt(rm.short)}; tôi sẽ làm từng bước khi đủ tiền và báo Chủ tịch.` : ''}`, block: r.block };
}
const bestCity = (W, c) => { const cs = (W.byC[c.id] || []).filter(t => t.on); cs.sort((x, y) => x.q.filter(q => q.pub).length - y.q.filter(q => q.pub).length); return cs[0]; };
const TIERSKILL = [0, 30, 40, 50, 60, 70, 82, 92];
// Lộ trình chế tạo: tính các bước, thời gian, chi phí và năng lực Phó Tổng thống cần có
function vpRoadmap(W, c, id, n, design) {
  const w = WP[id], a = A(c), T = c.tot || {}, v = vpOf(c), rows = []; let treas = 0;
  const bd = ty => Math.max(2, Math.ceil(B[ty].dur / (1 + eff(c, 'build'))));
  let dFac = 0;
  const haveA = T.Ars || 0, needA = wNeed(w), qA = (W.byC[c.id] || []).reduce((s, t) => s + t.q.filter(q => q.ty === 'arsenal').length, 0), toBuild = Math.max(0, needA - haveA - qA);
  if (toBuild > 0) { let k = 0; for (let i = 0; i < toBuild; i++) k += arsCost(c, haveA + qA + i); treas += k; dFac = bd('arsenal') * Math.ceil(toBuild / 3); rows.push({ t: `xây thêm ${toBuild} xưởng vũ khí (xưởng càng về sau càng đắt)`, d: dFac, cost: k }); }
  else if (qA > 0 && haveA < needA) { dFac = bd('arsenal'); rows.push({ t: `chờ ${qA} xưởng vũ khí đang xây`, d: dFac, cost: 0 }); }
  const needMt = (w.needMt && (T.Mt || 0) < w.needMt) || (w.cost.s > 0 && !T.Mt); let dMt = 0;
  if (needMt) { dMt = bd('matlab'); const k = Math.round(B.matlab.cost * (CURW ? priceIdx(c) : 1)); treas += k; rows.push({ t: 'xây cơ sở vật liệu đặc biệt', d: dMt, cost: k }); }
  const d0 = DESIGNS[a.have[id] || design || 'acc'] || DESIGNS.acc, u = { g: w.cost.g * d0.cost, m: w.cost.m * d0.cost, s: w.cost.s * d0.cost, t: w.cost.t * d0.cost };
  const arsN = Math.max(1, needA, haveA), rate = Math.max(.05, arsN * .15 * (1 + eff(c, 'factory'))), dProd = Math.ceil(n / rate), pc = Math.round(u.t * n); treas += pc;
  rows.push({ t: `chế tạo ${n} ${w.n} (mỗi chiếc ${Math.round(u.t)} ngân khố, ${Math.round(u.g)} hàng, ${Math.round(u.m)} nguyên liệu${u.s ? ', ' + Math.round(u.s) + ' vật liệu đặc biệt' : ''})`, d: dProd, cost: pc });
  const days = Math.max(dFac, dMt) + dProd, need = Math.max(TIERSKILL[w.tier] || 40, Math.min(95, 40 + n * 3));
  return { rows, days, slowTech: false, cost: Math.round(treas), need, short: Math.max(0, Math.round(treas - c.treasury)), mat: { g: u.g * n, m: u.m * n, s: u.s * n }, skillOk: v.skill >= need };
}
function vpPlanStep(W, c, p) {
  const w = WP[p.id], a = A(c), T = c.tot || {}, v = vpOf(c), steps = []; let block = '';
  const shortage = (what, need, have) => { block = `thiếu ngân sách ${what}: cần ${Math.round(need)}, hiện có ${Math.round(have)}`; };
  if (!a.have[p.id] && facOK(c, w) === 'ok') a.have[p.id] = p.design || 'acc';
  if (!a.have[p.id]) {
    const haveA = T.Ars || 0, needA = wNeed(w), qA = (W.byC[c.id] || []).reduce((s, t) => s + t.q.filter(q => q.ty === 'arsenal').length, 0);
    if (haveA + qA < needA) {
      let okN = 0, lastR = 'ok'; for (let k = haveA + qA; k < needA; k++) { const cost = arsCost(c, k); if (c.treasury < cost) { lastR = `Ngân khố không đủ ${cost}.`; break; } const r = orderBuild(W, c, bestCity(W, c), 'arsenal'); if (r !== 'ok') { lastR = r; break; } okN++; }
      if (okN) steps.push(`xây ${okN} xưởng vũ khí`); if (lastR !== 'ok') { steps.push('cần thêm xưởng vũ khí'); block = `xây xưởng vũ khí: ${lastR}`; }
    } else steps.push('chờ xưởng vũ khí xây xong');
    if (w.needMt && (T.Mt || 0) < w.needMt && !(W.byC[c.id] || []).some(t => t.q.some(q => q.ty === 'matlab'))) { const r = orderBuild(W, c, bestCity(W, c), 'matlab'); steps.push(r === 'ok' ? 'xây cơ sở vật liệu đặc biệt' : 'cần cơ sở vật liệu đặc biệt'); if (r !== 'ok') block = block || `cần cơ sở vật liệu đặc biệt (${r})`; }
  } else {
    if (!T.Ars) { const r = orderBuild(W, c, bestCity(W, c), 'arsenal'); steps.push(r === 'ok' ? 'xây xưởng vũ khí' : 'cần xưởng vũ khí'); if (r !== 'ok') block = `cần xưởng vũ khí (${r})`; }
    else if ((w.needMt && T.Mt < w.needMt) || (w.cost.s > 0 && !T.Mt)) { const r = orderBuild(W, c, bestCity(W, c), 'matlab'); steps.push(r === 'ok' ? 'xây cơ sở vật liệu đặc biệt' : 'cần cơ sở vật liệu đặc biệt'); if (r !== 'ok') block = `cần cơ sở vật liệu đặc biệt (${r})`; }
    else {
      const u = unitCost(c, w), tot = u.t * p.n, left = (a.prod && a.prod.left) || 0;
      if (a.prod && a.prod.left > 0 && a.prod.id !== p.id) steps.push('chờ dây chuyền xong lô khác');
      else {
        const rz = orderProd(W, c, p.id, p.n); if (rz !== 'ok') block = rz; else { p.n = 0; p.started = 1; steps.push(`xếp dây chuyền ${w.n}`); }
        a.prod && (a.prod.left = Math.max(a.prod.left, left));
      }
      const want = u.t * ((a.prod && a.prod.left) || 0);
      if (c.treasury < want) shortage(`chế tạo ${w.n}`, want, c.treasury);
      else if (c.goods < u.g || c.mats < u.m || c.spec < u.s) block = `thiếu vật tư cho ${w.n}: cần ${Math.round(u.g)} hàng, ${Math.round(u.m)} nguyên liệu${u.s ? ', ' + Math.round(u.s) + ' vật liệu đặc biệt' : ''} mỗi lô`;
    }
  }
  const msg = steps.join('; ') + (block ? `. ⚠️ ${v.name} báo Chủ tịch: ${block}. Xin bổ sung hoặc chỉ đạo thêm` : '');
  if (block && W.day - p.warn >= 30) { p.warn = W.day; logEv(W, `⚠️ ${v.name} báo cáo: ${block} (chế tạo ${w.n}).`, c.id, isP(W, c)); (c.mail = c.mail || []).push({ d: W.day, min: 'vp', text: `Chế tạo ${w.n}`, reply: `Phó Tổng thống ${v.name}: ${block}. Xin Chủ tịch bổ sung ngân sách hoặc chỉ đạo thêm.`, ok: false }); if (c.mail.length > 30) c.mail.shift(); }
  return { msg, block };
}
function vpPlans(W, c) {   // chạy mỗi tháng cho nước người chơi
  if (c.vpVac || !c.plans) return;
  for (const p of c.plans) {
    if (p.done) continue; const a = A(c);
    if (p.started && !(a.prod && a.prod.id === p.id && a.prod.left > 0)) { p.done = W.day; logEv(W, `✅ ${vpOf(c).name}: hoàn tất chế tạo ${WP[p.id].n} theo lệnh (kho ${a.stock[p.id] || 0}).`, c.id, isP(W, c)); continue; }
    if (!p.started || (a.prod && a.prod.id === p.id)) vpPlanStep(W, c, p);
  }
  c.plans = c.plans.filter(p => !p.done || W.day - p.done < 60);
}
// Thêm nhân công: mỗi đội rút 25% thời gian còn lại, phí tăng dần (tối đa 4 đội)
function crewCost(t, q) { return Math.round(bcost(t, q.ty) * .2 * ((q.crew || 0) + 1)); }
function addCrew(W, c, t, qi) {
  const q = t.q[qi]; if (!q || t.cid !== c.id) return 'Không có công trình này.'; if (!q.pub) return 'Chỉ thêm nhân công cho công trình nhà nước.';
  if ((q.crew || 0) >= 4) return 'Đã đủ 4 đội nhân công.'; const left = q.fin - W.day; if (left <= 1) return 'Sắp xong rồi.';
  const cost = crewCost(t, q); if (c.treasury < cost) return `Ngân khố không đủ ${cost}.`;
  c.treasury -= cost; q.crew = (q.crew || 0) + 1; q.fin = W.day + Math.max(1, Math.ceil(left * .75)); return 'ok';
}
// Tử trận là mất hẳn; quân mất càng nhiều thì doanh trại càng bị phá theo tỉ lệ
function casualty(W, c, n) {
  if (!c.tot || !(n > 0)) return; const before = c.troops + n;
  c.baAcc = (c.baAcc || 0) + (c.tot.Ba || 0) * .7 * n / Math.max(1, before);
  let hit = 0; while (c.baAcc >= 1) {
    const t = (W.byC[c.id] || []).filter(x => (x.b.barracks || 0) > 0).sort((p, q) => q.b.barracks - p.b.barracks)[0];
    if (!t) { c.baAcc = 0; break; } t.b.barracks--; c.baAcc--; hit++;
  }
  if (hit) { rebuild(W); W.mapDirty = true; logEv(W, `🏚️ ${c.name} mất ${hit} doanh trại vì tổn thất quân lính.`, c.id, isP(W, c)); }
}
// Tuyển thêm quân: trả tiền từng người, không vượt trần quân số (trần phụ thuộc số doanh trại)
function recruit(W, c, n) {
  const T = c.tot, tcap = (T.P * 0.03 + T.Ba * 15) * (c.draft == null ? 1 : c.draft), tc = 5 * (1 - eff(c, 'troopCost')) * 1.5;
  if (c.troops >= tcap) return 'Quân số đã chạm trần. Hãy xây thêm doanh trại hoặc tăng mức nuôi quân.';
  n = Math.floor(Math.min(n, tcap - c.troops, c.treasury / tc)); if (n < 1) return 'Ngân khố không đủ để tuyển.';
  c.troops += n; c.treasury -= n * tc; logEv(W, `🪖 ${c.name} tuyển thêm ${n} quân (chi ${Math.round(n * tc)}).`, c.id, isP(W, c)); return 'ok';
}
// Tổng động viên: trả giá gấp 4, tuyển ngay tới 20% trần quân (nghỉ 30 ngày)
function mobilize(W, c) {
  if (c.mobAt && W.day - c.mobAt < 30) return `Vừa động viên, cần nghỉ ${30 - (W.day - c.mobAt)} ngày.`;
  const T = c.tot, tcap = (T.P * 0.03 + T.Ba * 15) * (c.draft == null ? 1 : c.draft), tc = 5 * (1 - eff(c, 'troopCost')) * 4;
  if (c.troops >= tcap) return 'Quân số đã chạm trần. Hãy xây thêm doanh trại hoặc tăng mức nuôi quân.';
  const n = Math.min(tcap - c.troops, tcap * .2 + 10, c.treasury / tc); if (n < 1) return 'Ngân khố không đủ để động viên.';
  c.troops += n; c.treasury -= n * tc; c.mobAt = W.day; logEv(W, `📣 ${c.name} tổng động viên: +${Math.round(n)} quân (chi ${Math.round(n * tc)}).`, c.id, isP(W, c)); return 'ok';
}
const mobPreview = (W, c) => { const T = c.tot, tcap = (T.P * 0.03 + T.Ba * 15) * (c.draft == null ? 1 : c.draft), tc = 5 * (1 - eff(c, 'troopCost')) * 4, n = Math.max(0, Math.min(tcap - c.troops, tcap * .2 + 10, c.treasury / tc)); return { n: Math.floor(n), cost: Math.round(n * tc), wait: c.mobAt ? Math.max(0, 30 - (W.day - c.mobAt)) : 0 }; };
function setDraft(c, v) { c.draft = clamp(v, 0, 1); return 'ok'; }
// Vũ khí bí mật: mỗi nước tự thiết kế sức phá, độ lan và khả năng tàng hình; các nước khác không biết thông số
const secBudget = c => Math.min(40, 12 + 4 * (c.tot ? c.tot.L : 0));
function secStats(pd, pr, ps) {
  const n = pd + pr + ps;
  return { dmg: +(.04 + pd * .04).toFixed(3), rad: +(.08 + pr * .045).toFixed(3), stealth: +Math.min(.6, ps * .05).toFixed(2), n,
    rd: Math.round(2500000 * Math.pow(n / 12, 2)), days: 150 + n * 8, t: Math.round(60000 * (pd + pr) / 6), s: 2 + Math.ceil(pd / 3), stab: Math.round(6 + pd * 2) };
}
function purgeSecrets() { for (let i = WEAPONS.length - 1; i >= 0; i--) if (WEAPONS[i].secret) { delete WP[WEAPONS[i].id]; WEAPONS.splice(i, 1); } }
function regSecret(c) {
  const s = c.secret; if (!s) return; const k = secStats(s.pd, s.pr, s.ps);
  const w = { id: 'sx' + c.id, n: s.name, ico: '🤫', tier: 6, tech: 'vk3', rd: k.rd, days: k.days, cost: { g: 12, m: 8, s: k.s, t: k.t }, pow: 0, strat: { dmg: k.dmg, rad: k.rad, stab: k.stab }, stealth: k.stealth, owner: c.id, secret: true, needMt: 1 };
  const i = WEAPONS.findIndex(x => x.id === w.id); if (i >= 0) WEAPONS[i] = w; else WEAPONS.push(w); WP[w.id] = w;
}
function designSecret(W, c, name, pd, pr, ps) {
  if (c.secret) return 'Đã có vũ khí bí mật.'; if (!c.tech.have.vk3) return 'Cần công nghệ Tên lửa tầm xa (vk3) trước.';
  pd = Math.max(1, Math.round(pd)); pr = Math.max(1, Math.round(pr)); ps = Math.max(0, Math.round(ps)); name = String(name || '').trim().slice(0, 24); if (!name) return 'Hãy đặt tên cho vũ khí.';
  if (pd + pr + ps > secBudget(c)) return `Vượt ngân sách thiết kế (${secBudget(c)} điểm, xây thêm viện nghiên cứu để tăng).`;
  c.secret = { name, pd, pr, ps }; regSecret(c);
  const r = startRD(W, c, 'sx' + c.id, 'acc'); if (r !== 'ok') { delete WP['sx' + c.id]; const i = WEAPONS.findIndex(x => x.id === 'sx' + c.id); if (i >= 0) WEAPONS.splice(i, 1); c.secret = null; return r; }
  return 'ok';
}
const SECN = ['Thiên Lôi', 'Long Hỏa', 'Bão Thép', 'Hắc Phong', 'Hỏa Phượng', 'Địa Chấn', 'Huyết Nguyệt', 'Bạch Hổ', 'Thần Sấm', 'Lưỡi Hái'];
function startRD(W, c, id, design) {
  const w = WP[id], a = A(c); if (!w || !DESIGNS[design]) return 'Không hợp lệ.';
  if (a.have[id]) return 'Đã có.';
  if (w.owner == null) {   // vũ khí thường: không cần nghiên cứu, đủ cơ sở sản xuất là chế tạo được
    const f = facOK(c, w); if (f !== 'ok') return f;
    a.have[id] = design; logEv(W, `${c.name} đủ cơ sở để sản xuất ${w.n}.`, c.id, isP(W, c)); return 'ok';
  }
  if (a.prog) return 'Đang nghiên cứu một vũ khí khác.';
  if (!c.tot || c.tot.L < 1) return 'Cần ít nhất 1 viện nghiên cứu.';
  if (w.needMt && c.tot.Mt < 1) return 'Cần cơ sở vật liệu đặc biệt.';
  const rd = Math.round(w.rd * (design === 'mass' ? .8 : 1.1)); if (c.treasury < rd) return `Ngân khố không đủ ${rd}.`;
  c.treasury -= rd; a.prog = { id, design, left: w.days, total: w.days };
  logEv(W, `${c.name} bắt đầu nghiên cứu ${w.n}.`, c.id, isP(W, c)); return 'ok';
}
function orderProd(W, c, id, n) {
  const w = WP[id], a = A(c); n = Math.max(1, Math.floor(n));
  if (!w) return 'Không rõ loại vũ khí.'; if (!a.have[id]) { const r0 = startRD(W, c, id, 'acc'); if (r0 !== 'ok') return r0; }
  if (!c.tot || c.tot.Ars < 1) return 'Cần xưởng vũ khí.';
  { const f = facOK(c, w); if (f !== 'ok') return f; }
  if (a.prod && a.prod.left > 0 && a.prod.id !== id) return 'Dây chuyền đang làm vũ khí khác.';
  a.prod = { id, left: (a.prod && a.prod.id === id ? a.prod.left : 0) + n }; return 'ok';
}
function testWeapon(W, c, id) {
  const w = WP[id], a = A(c); if (!w || !a.have[id]) return 'Chưa nghiên cứu xong.'; if (!c.tot || c.tot.Rg < 1) return 'Cần bãi thử.';
  const u = unitCost(c, w);
  if (c.goods < u.g || c.mats < u.m || c.spec < u.s || c.treasury < u.t) return 'Không đủ vật tư cho một mẫu thử.';
  c.goods -= u.g; c.mats -= u.m; c.spec -= u.s; c.treasury -= u.t;
  const d = DESIGNS[a.have[id]], old = a.test[id] || { n: 0, rel: 0.5 }, nz = () => .85 + .3 * R(W);
  const t = { n: old.n + 1, rel: Math.min(.98, old.rel + .13) };
  if (w.strat) { t.dmg = +(w.strat.dmg * d.dmg * nz()).toFixed(3); t.rad = +(w.strat.rad * d.rad * nz()).toFixed(3); }
  if (w.pow) t.pow = +(w.pow * nz()).toFixed(2);
  if (w.shield) t.ic = +(.12 * d.acc * nz()).toFixed(3);
  a.test[id] = t; a.last = { id, day: W.day, dmg: t.dmg || 0, rad: t.rad || 0, n: t.n };
  a.pub = Math.max(a.pub, w.tier);
  if (w.nuke) { for (const o of W.countries) if (!o.dead && o.id !== c.id) addRel(c, o, -4); logEv(W, `☢️ ${c.name} thử nghiệm ${w.n}!`, c.id, true); }
  else if (w.tier >= 3) logEv(W, `${c.name} thử nghiệm ${w.n}.`, c.id, false);
  return 'ok';
}
function interceptP(c) { const a = A(c), w = WP.w9; return Math.min(.8, (a.stock.w9 || 0) * (a.test.w9 ? a.test.w9.ic : .1) * wRel(c, 'w9')); }
function strike(W, a, b, id, cityId) {
  const w = WP[id], A1 = A(a); if (!w || !w.strat) return 'Không phải vũ khí chiến lược.';
  if (!atWar(W, a.id, b.id)) return 'Chỉ tấn công khi đang có chiến tranh.';
  if (!(A1.stock[id] > 0)) return 'Hết vũ khí.';
  const t = W.cities[cityId]; if (!t || t.cid !== b.id || !t.on) return 'Mục tiêu không hợp lệ.';
  A1.stock[id]--; const d = DESIGNS[A1.have[id]], rel = wRel(a, id), ic = interceptP(b) * (2 - d.acc) * (1 - (w.stealth || 0));
  A1.pub = Math.max(A1.pub, w.tier);
  if (w.nuke) { for (const o of W.countries) if (!o.dead && o.id !== a.id) addRel(a, o, -12); }
  const hit = R(W) < rel * (.55 + .45 * d.acc) * (1 - ic);
  if (!hit) { logEv(W, `${a.name} phóng ${w.n} vào ${t.name} nhưng bị ${R(W) < .5 ? 'đánh chặn' : 'trượt'}.`, a.id, isP(W, a) || isP(W, b)); return 'Tấn công thất bại.'; }
  const dmg = w.strat.dmg * d.dmg * (.85 + .3 * R(W)), rad = Math.min(.97, w.strat.rad * d.rad * (.85 + .3 * R(W)));
  const killed = t.pop * Math.min(.95, dmg); t.pop = Math.max(2, t.pop - killed);
  let lost = 0; for (const k of BKEYS) { const n0 = t.b[k] || 0, n1 = Math.floor(n0 * (1 - rad)); lost += n0 - n1; t.b[k] = n1; }
  if (rad > .5) t.q = []; t.wealth *= (1 - rad * .8);
  b.stat.stab = Math.max(0, b.stat.stab - w.strat.stab); b.stat.happy = Math.max(0, b.stat.happy - w.strat.stab * .8);
  for (const wr of W.wars) if ((wr.a === a.id && wr.b === b.id) || (wr.a === b.id && wr.b === a.id)) wr.score += (wr.a === a.id ? 1 : -1) * dmg * 4;
  A1.hits++;
  logEv(W, `${w.ico} ${a.name} dùng ${w.n} tấn công ${t.name} (${b.name}): chết ${fmt0(killed)} dân, mất ${lost} công trình.`, a.id, true);
  return 'ok';
}
const fmt0 = n => n >= 1000 ? (n / 1000).toFixed(1) + 'k' : Math.round(n);

function armsDay(W, c) {
  const T = c.tot, a = A(c); if (!T) return;
  if (!c.tech.have.qs2) { for (const t of ['cong1', 'qs1', 'qs2']) c.tech.have[t] = 1; calcFx(c); }   // ai cũng có súng từ đầu
  if (!a.have.w2) a.have.w2 = 'acc'; if (!a.have.w1) a.have.w1 = 'acc';
  if (W.day % 5 === 0) for (const w of WEAPONS) if (!a.have[w.id] && w.owner == null && facOK(c, w) === 'ok') { a.have[w.id] = c.leader.amb > .6 ? 'pow' : 'acc'; if (w.tier >= 3) logEv(W, `${c.name} đủ cơ sở để sản xuất ${w.n}.`, c.id, isP(W, c)); }
  if (T.Mt > 0) { const mk = T.Mt * 0.4, nm = mk * 0.5; if (c.mats >= nm) { c.mats -= nm; c.spec += mk; } }
  if (a.prog) {
    a.prog.left -= (1 + 0.12 * Math.max(0, T.L - 1)) * (0.5 + c.leader.iq / 120) * botM(W, c).rd;
    if (a.prog.left <= 0) { a.have[a.prog.id] = a.prog.design; logEv(W, `${c.name} hoàn tất nghiên cứu ${WP[a.prog.id].n}.`, c.id, isP(W, c)); a.pub = Math.max(a.pub, 0); a.prog = null; }
  }
  const pr = a.prod;
  if (pr && pr.left > 0 && T.Ars > 0) {
    const w = WP[pr.id]; a.pacc += T.Ars * 0.15 * (1 + eff(c, 'factory')) * botM(W, c).arms;
    while (a.pacc >= 1 && pr.left > 0) {
      const u = unitCost(c, w);
      if (c.goods < u.g || c.mats < u.m || c.spec < u.s || c.treasury < u.t || (w.needMt && T.Mt < w.needMt)) { a.pacc = Math.min(a.pacc, 1); break; }
      c.goods -= u.g; c.mats -= u.m; c.spec -= u.s; c.treasury -= u.t; a.stock[pr.id] = (a.stock[pr.id] || 0) + 1; a.made++; pr.left--; a.pacc--;
    }
    if (pr.left <= 0) a.prod = null;
  }
}
function armsMonth(W, c) {
  const T = c.tot, a = A(c); if (!T) return;
  let up = (T.Ars + T.Rg + T.Mt) * 2; for (const w of WEAPONS) up += (a.stock[w.id] || 0) * w.tier * 0.08;
  c.treasury -= up;
  // dùng vũ khí chiến lược khi đang có chiến tranh (máy điều khiển)
  if (isP(W, c) && !c.auto) return;
  for (const wr of W.wars) {
    if (wr.a !== c.id && wr.b !== c.id) continue; const e = W.countries[wr.a === c.id ? wr.b : wr.a]; if (e.dead) continue;
    const opts = WEAPONS.filter(w => w.strat && (a.stock[w.id] || 0) > 0).sort((x, y) => y.strat.dmg - x.strat.dmg); if (!opts.length) continue;
    if (R(W) > .3 + c.leader.amb * .5) continue;
    const tg = (W.byC[e.id] || []).slice().sort((x, y) => y.pop - x.pop)[0]; if (!tg) continue;
    const pick = opts[0].nuke && e.arms && !hasStrat(e) ? opts[0] : (opts.find(o => !o.nuke) || opts[0]);
    strike(W, c, e, pick.id, tg.id);
  }
}
function aiArms(W, c) {
  const bmA = botM(W, c);
  const T = c.tot, a = A(c), iq = c.leader.iq / 100, amb = c.leader.amb; if (!T || T.P < 300) return;
  let threat = 0; for (const bid in W.adj[c.id]) { const o = W.countries[+bid]; if (!o.dead) threat = Math.max(threat, A(o).pub + (hasStrat(o) ? 2 : 0)); }
  const intent = amb * .55 + iq * .2 + Math.min(.4, threat * .06);
  const big = W.byC[c.id].slice().sort((x, y) => y.pop - x.pop)[0];
  if (!c.secret && !a.prog && c.tech.have.vk3 && T.L >= 2 && T.Mt >= 1 && amb > .4 && R(W) < .02 * bmA.arms) {   // máy tự thiết kế vũ khí bí mật
    const bud = secBudget(c), pd = Math.max(1, Math.round(bud * (.3 + .3 * amb))), pr = Math.max(1, Math.round(bud * (.3 + .2 * (1 - amb)))), ps = Math.max(0, bud - pd - pr), k = secStats(pd, pr, ps);
    if (c.treasury > k.rd * 3) designSecret(W, c, SECN[Math.floor(R(W) * SECN.length)] + ' ' + c.name.slice(0, 3), pd, pr, ps);
  }
  // mở rộng cơ sở sản xuất để chế tạo được vũ khí mạnh hơn (không cần nghiên cứu)
  const build = ty => { if (big && c.treasury > B[ty].cost * 4) return orderBuild(W, c, big, ty); return 'no'; };
  if (R(W) < Math.min(.95, (.2 + intent * .5) * bmA.arms)) {
    const c2 = WEAPONS.filter(w => !a.have[w.id] && w.owner == null).sort((x, y) => x.tier - y.tier)[0];
    if (c2 && (!c2.nuke || amb > (c2.tier >= 7 ? .6 : .45) - bmA.nuke * .35)) {
      const f = facOK(c, c2);
      if (f === 'ok') startRD(W, c, c2.id, amb > .6 ? 'pow' : iq > .7 ? 'acc' : 'mass');
      else if ((T.Ars || 0) < wNeed(c2) && !big.q.some(q => q.ty === 'arsenal') && c.treasury > arsCost(c, T.Ars || 0) * (2.5 - bmA.nuke)) orderBuild(W, c, big, 'arsenal');
      else if (c2.needMt && (T.Mt || 0) < c2.needMt && !big.q.some(q => q.ty === 'matlab')) build('matlab');
    }
  }
  const want = WEAPONS.some(w => a.have[w.id] && w.tier >= 2) || !!a.prog;
  const nuc = a.prog && WP[a.prog.id].nuke || WEAPONS.some(w => w.nuke && a.have[w.id]);
  if (want && T.Ars < 1 + Math.floor(T.P / 40000) && !big.q.some(q => q.ty === 'arsenal') && big.pop >= 200) build('arsenal');
  if ((a.prog || WEAPONS.some(w => a.have[w.id] && w.tier >= 3)) && T.Rg < 1 && !big.q.some(q => q.ty === 'range')) build('range');
  const needS = WEAPONS.some(w => a.have[w.id] && w.cost.s > 0) || c.tech.have.vk4 || c.tech.have.vk3;
  if (needS && T.Mt < (c.tech.have.vk5 ? 2 : 1) && !big.q.some(q => q.ty === 'matlab') && R(W) < .6) build('matlab');
  if (a.prod && WP[a.prod.id].cost.s > 0 && T.Mt < 1 && c.spec < WP[a.prod.id].cost.s) a.prod = null;
  // thử nghiệm
  const untested = WEAPONS.find(w => a.have[w.id] && wRel(c, w.id) < .8 && w.tier >= 2);
  if (untested && T.Rg >= 1 && R(W) < .45) testWeapon(W, c, untested.id);
  // sản xuất
  if (!a.prod && T.Ars >= 1 && c.treasury > 3000) {
    const mine = WEAPONS.filter(w => a.have[w.id] && (w.cost.s === 0 || T.Mt >= (w.needMt || 1)));
    let pick = null;
    if (hasStrat(W.countries.find(o => o.id !== c.id && !o.dead && W.adj[c.id][o.id] && hasStrat(o)) || {}) && a.have.w9 && (a.stock.w9 || 0) < 6) pick = WP.w9;
    else pick = mine.filter(w => w.strat && !w.shield).sort((x, y) => y.tier - x.tier)[0] || mine.sort((x, y) => y.tier - x.tier)[0];
    if (pick && !(pick.nuke && (a.stock[pick.id] || 0) >= 3 + Math.floor(amb * 6))) orderProd(W, c, pick.id, 2 + Math.round(intent * 5));
  }
}

/* ───────── Công văn: soạn văn bản gửi các bộ ───────── */
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const BKW = [['house', /\bnha o\b|\bnha\b(?! may)|khu o/], ['farm', /trang trai|(?<![a-z])ruong|nong trai/], ['mine', /\bmo\b|khoang san/], ['factory', /nha may|cong xuong/], ['market', /\bcho\b|thuong mai khu/], ['school', /truong hoc|(?<!khan )truong|giao duc khu/], ['infra', /duong|cang|ha tang|cau\b|tau dien|metro|duong sat/], ['stadium', /san bong|san van dong|bong da|world cup|nha thi dau/], ['airport', /san bay|phi truong|cang hang khong/], ['milhosp', /benh vien quan y|quan y/], ['hospital', /benh vien(?! quan)/], ['barracks', /doanh trai/], ['lab', /vien nghien cuu|phong thi nghiem/], ['arsenal', /xuong vu khi/], ['range', /bai thu/], ['matlab', /vat lieu dac biet|co so vat lieu/]];
const OWN = { nong: ['farm'], congthuong: ['mine', 'factory', 'market'], giaoduc: ['school'], yte: ['hospital'], xaydung: ['house', 'infra', 'stadium', 'airport'], quocphong: ['barracks', 'milhosp', 'arsenal', 'range', 'matlab'], khoahoc: ['lab'], ngoaigiao: [] };
const DOMAIN = { nong: 'nông nghiệp', congthuong: 'công thương', giaoduc: 'giáo dục', yte: 'y tế', xaydung: 'xây dựng', quocphong: 'quốc phòng', khoahoc: 'khoa học', ngoaigiao: 'ngoại giao' };
function decree(W, c, mk, text, silent) {
  URG = true; SRC = 'Chiến lược: ' + String(text).slice(0, 40); try { return decree0(W, c, mk, text, silent); } finally { URG = false; SRC = ''; }
}
function decree0(W, c, mk, text, silent) {
  if (mk === 'vp') return decreeVP(W, c, text);
  const m = c.mins[mk], d = MINS[mk]; if (!m) return { ok: false, reply: 'Bộ không tồn tại.' };
  const done = [], fail = [], t0 = norm(text), mkW = /che tao|san xuat/.test(t0) && WEAPONS.some(w => t0.includes(norm(w.n))), t = mkW ? t0.replace(/(xay dung )?(co so )?ha tang( [a-z ]*?nhat)?\s*(de |va )?/g, '') : t0, num = (t.match(/(\d+)\s*(%|phan tram)?/) || []);
  const n = Math.max(1, Math.min(mkW ? 40 : 5, +((t.match(/\b(\d{1,2})\b(?!\s*%)/) || [])[1] || 1)));
  const sk = m.minister.skill;
  let any = false;
  // ngân sách
  if (/(ngan sach|kinh phi)/.test(t)) {
    any = true; const pct = (t.match(/(\d{1,2})\s*(%|phan tram)/) || [])[1];
    if (pct) { setBudget(c, mk, +pct / 100); done.push(`đặt ngân sách bộ ở ${pct}%`); }
    else if (/(giam|cat|bot)/.test(t)) { setBudget(c, mk, m.budget - .05); done.push('giảm ngân sách 5%'); }
    else { setBudget(c, mk, m.budget + .05); done.push('tăng ngân sách 5%'); }
  }
  // ưu tiên
  const pr = /toan luc|khan truong|khan cap|het suc/.test(t) ? 3 : /day nhanh|nhanh len|gap rut/.test(t) ? 2 : /tam dung|dung lai|ngung/.test(t) ? 0 : /binh thuong|nhu cu/.test(t) ? 1 : -1;
  if (pr >= 0) { any = true; m.prio = pr; done.push(['tạm dừng thi công', 'trở lại bình thường', 'đẩy nhanh', 'dốc toàn lực'][pr]); }
  // nhiệm vụ
  d.ms.forEach((x, i) => { if (t.includes(norm(x[0]))) { any = true; m.mission = i; done.push(`đặt nhiệm vụ "${x[0]}"`); } });
  // xây công trình
  if (/\b(xay|khoi cong|lap|mo them|dung them|cho xay)\b/.test(t) && !/thanh pho moi|lap thanh pho/.test(t)) {
    for (const [ty, re] of BKW) if (re.test(t)) {
      any = true;
      if (!OWN[mk].includes(ty)) { fail.push(`${B[ty].n} không thuộc ${d.n}; xin gửi cho bộ phụ trách`); continue; }
      const cs = (W.byC[c.id] || []).slice().sort((x, y) => y.pop - x.pop), named = cs.find(x => t.includes(norm(x.name)));
      let k = 0; for (let i = 0; i < n; i++) { const tg = named || cs[i % cs.length]; const r = orderBuild(W, c, tg, ty); if (r === 'ok') k++; else { fail.push(r); break; } }
      if (k) done.push(`khởi công ${k} ${B[ty].n}${named ? ' tại ' + named.name : ''}`);
    }
  }
  // nuôi quân
  if (/(tuyen quan|nuoi quan|tang quan|giam quan|quan so|dong vien)/.test(t) && ['quocphong'].includes(mk)) {
    any = true; const pct = (t.match(/(\d{1,3})\s*(%|phan tram)/) || [])[1];
    if (pct) { setDraft(c, +pct / 100); done.push(`nuôi quân ở mức ${Math.min(100, +pct)}% trần quân số`); }
    else if (/giam|cat|bot|xuat ngu|giai ngu/.test(t)) { setDraft(c, (c.draft == null ? 1 : c.draft) - .25); done.push('giảm mức nuôi quân 25%'); }
    else { setDraft(c, (c.draft == null ? 1 : c.draft) + .25); done.push('tăng mức nuôi quân (xây thêm doanh trại để nâng trần)'); }
  }
  // lập thành phố
  if (/(lap|xay|thanh lap).*(thanh pho)/.test(t) && mk === 'xaydung') {
    any = true; const off = W.cities.find(x => x.cid === c.id && !x.on); if (!off) fail.push('không còn vùng đất để lập thành phố'); else { const r = foundCity(W, c, off); r === 'ok' ? done.push(`lập thành phố ${off.name}`) : fail.push(r); }
  }
  // nghiên cứu / vũ khí
  if (/nghien cuu|phat trien|che tao|san xuat|thu nghiem|thu bom|thu vu khi/.test(t)) {
    const wp = WEAPONS.find(w => t.includes(norm(w.n))), te = TECHS.find(x => t.includes(norm(x.n)));
    const design = /chinh xac/.test(t) ? 'acc' : /suc pha|manh nhat|huy diet/.test(t) ? 'pow' : /re\b|so luong/.test(t) ? 'mass' : (c.leader.amb > .6 ? 'pow' : 'acc');
    if (wp) {
      any = true;
      if (!['quocphong', 'khoahoc'].includes(mk)) fail.push('vũ khí thuộc Bộ Quốc phòng hoặc Bộ Khoa học');
      else {
        const have = A(c).have[wp.id];
        let r; if (/thu nghiem|thu bom|thu vu khi|thu\b/.test(t) && have) { r = testWeapon(W, c, wp.id); r === 'ok' ? done.push(`thử nghiệm ${wp.n} tại bãi thử`) : fail.push(r); }
        else if (/san xuat|che tao/.test(t)) { const pr = vpPlan(W, c, wp.id, n, design); pr.ok ? done.push(`lập kế hoạch chế tạo ${n} lô ${wp.n}: ${pr.msg}`) : fail.push(pr.msg); }
        else if (!have) { r = startRD(W, c, wp.id, design); r === 'ok' ? done.push(`bắt đầu nghiên cứu ${wp.n} (${DESIGNS[design].n})`) : fail.push(r); }
        else fail.push(`${wp.n} đã nghiên cứu xong; hãy ra lệnh "sản xuất" hoặc "thử nghiệm"`);
      }
    } else if (te && /nghien cuu|phat trien/.test(t)) {
      any = true; if (mk !== 'khoahoc') fail.push('nghiên cứu công nghệ thuộc Bộ Khoa học'); else { const r = setResearch(c, te.id); r === 'ok' ? done.push(`nghiên cứu "${te.n}"`) : fail.push(`"${te.n}": ${r}`); }
    }
  }
  // ngoại giao
  const tgC = W.countries.filter(o => !o.dead && o.id !== c.id && t.includes(norm(o.name)))[0];
  if (tgC) {
    if (/thuong mai|ky hiep dinh|buon ban/.test(t)) { any = true; if (mk !== 'ngoaigiao') fail.push('thương mại đối ngoại thuộc Bộ Ngoại giao'); else { const r = signTrade(W, c, tgC); r === 'ok' ? done.push(`ký hiệp định thương mại với ${tgC.name}`) : fail.push(r); } }
    else if (/tang qua|tang tien|vien tro/.test(t)) { any = true; if (mk !== 'ngoaigiao') fail.push('quà tặng thuộc Bộ Ngoại giao'); else { const r = gift(W, c, tgC); r === 'ok' ? done.push(`gửi quà tới ${tgC.name}`) : fail.push(r); } }
    else if (/hoa binh|dinh chien|xin hoa/.test(t)) { any = true; const r = proposePeace(W, c, tgC); r === 'ok' ? done.push(`đề nghị hòa bình với ${tgC.name}`) : fail.push(r); }
    else if (/tuyen chien|tan cong|khai chien/.test(t)) { any = true; if (!['quocphong', 'ngoaigiao'].includes(mk)) fail.push('tuyên chiến phải qua Bộ Quốc phòng hoặc Ngoại giao'); else { const r = declareWar(W, c, tgC); r === 'ok' ? done.push(`tuyên chiến với ${tgC.name}`) : fail.push(r); } }
  }
  // phản hồi theo năng lực bộ trưởng
  const who = `Bộ trưởng ${m.minister.name}`;
  let reply;
  if (!any) reply = `${who}: Thưa Chủ tịch, tôi chưa rõ chỉ đạo thuộc lĩnh vực ${DOMAIN[mk]}. Xin nêu việc cụ thể, ví dụ: "xây 2 trang trại", "tăng ngân sách", "nghiên cứu Kháng sinh", "ký thương mại với Arnia".`;
  else {
    reply = `${who}: ` + (done.length ? `Đã thực hiện: ${done.join('; ')}. ` : '') + (fail.length ? `Chưa làm được: ${fail.map(x => x.replace(/\.$/, '')).join('; ')}. ` : '') + (sk < 45 && done.length ? 'Xin thông cảm, bộ còn thiếu kinh nghiệm nên có thể chậm.' : sk >= 75 && done.length ? 'Bộ sẽ báo cáo kết quả.' : '');
  }
  if (!silent) { (c.mail = c.mail || []).push({ d: W.day, min: mk, text, reply, ok: any && done.length > 0 }); if (c.mail.length > 30) c.mail.shift(); }
  return { ok: any && done.length > 0, reply, any, done, fail };
}


const VPN = ['Lê Minh Khang', 'Trần Bảo An', 'Nguyễn Thu Hà', 'Phạm Quốc Việt', 'Hoàng Mai Anh', 'Đặng Gia Huy'];
const VPNAME = 'Gia Cát Lượng (Khổng Minh)';
const VPALT = ['Tư Mã Ý (Trọng Đạt)', 'Chu Du (Công Cẩn)', 'Bàng Thống (Sĩ Nguyên)', 'Quách Gia (Phụng Hiếu)', 'Tuân Úc (Văn Nhược)', 'Lục Tốn (Bá Ngôn)', 'Pháp Chính (Hiếu Trực)', 'Giả Hủ (Văn Hòa)'];
const vpRec = c => { const v = vpOf(c); return v.rec || (v.rec = { given: 0, done: 0, fail: 0, since: 0 }); };
const VPMORE = ['Tuân Du (Công Đạt)', 'Trình Dục (Trọng Đức)', 'Lỗ Túc (Tử Kính)', 'Từ Thứ (Nguyên Trực)', 'Mã Lương (Quý Thường)', 'Tưởng Uyển (Công Diễm)', 'Hứa Du (Tử Viễn)', 'Lưu Diệp (Tử Dương)'];
const hs = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + 1.3) * 43758.5453; return s - Math.floor(s); };
function fireVP(W, c) {   // sa thải: chức Phó Tổng thống bỏ trống, phải lên Chợ nhân tài tuyển người mới
  if (c.vpVac) return 'Đang trống chức Phó Tổng thống.';
  const old = vpOf(c), r = vpRec(c), act = (c.jobs || []).filter(j => !j.done).length;
  c.vpVac = 1; c.vpHand = { from: old.name, n: act };
  c.vp = { name: 'Chưa có', skill: 0, rec: { given: 0, done: 0, fail: 0, since: W.day } };
  (c.mail = c.mail || []).push({ d: W.day, min: 'vp', text: 'Sa thải Phó Tổng thống', reply: `Chủ tịch đã sa thải ${old.name} (đã giao ${r.given} việc, làm được ${r.done}, không làm được ${r.fail}). Chức Phó Tổng thống đang trống${act ? `, ${act} công trình dở dang chờ người mới tiếp quản` : ''}. Hãy tuyển tại Chợ nhân tài.`, ok: true });
  logEv(W, `🔥 Sa thải ${old.name}. Chức Phó Tổng thống đang trống, cần tuyển ở Chợ nhân tài.`, c.id, isP(W, c)); return 'ok';
}
// Chợ nhân tài: 6 ứng viên, làm mới mỗi 180 ngày; trả càng cao thì càng giỏi
const VPEP = 90;   // chợ nhân tài làm mới mỗi 90 ngày
function vpMarket(W, c) {
  const ep = Math.floor(W.day / VPEP), pool = VPALT.concat(VPMORE, [VPNAME]), pi = priceIdx(c);
  const ord = pool.map((n, k) => [hs(W.seed || 1, ep * 31 + c.id, k + 5), n]).sort((a, b) => a[0] - b[0]).slice(0, 6);
  return ord.map(([, n], i) => { const sk = Math.round(40 + hs(W.seed || 1, ep * 17 + c.id, i + 50) * 55); return { i, name: n, skill: sk, price: Math.max(50, Math.round(.7 * sk * sk * pi / 10) * 10) }; }).sort((a, b) => a.skill - b.skill);
}
function hireVP(W, c, idx) {
  if (!c.vpVac) return 'Đã có Phó Tổng thống. Muốn thay người, hãy sa thải trước.';
  const m = vpMarket(W, c).find(x => x.i === idx); if (!m) return 'Ứng viên không còn nữa.';
  if (c.treasury < m.price) return `Ngân khố không đủ ${m.price}.`;
  c.treasury -= m.price; const h = c.vpHand || { from: 'người cũ', n: 0 };
  c.vp = { name: m.name, skill: m.skill, rec: { given: 0, done: 0, fail: 0, since: W.day } }; c.vpVac = 0; c.vpHand = null;
  let nj = 0; for (const j of c.jobs || []) if (!j.done) { j.owner = m.name; nj++; }
  (c.mail = c.mail || []).push({ d: W.day, min: 'vp', text: 'Bổ nhiệm Phó Tổng thống', reply: `${m.name} nhậm chức (năng lực ${m.skill}, phí tuyển ${m.price}), tiếp quản ${nj} việc dở dang của ${h.from}.`, ok: true });
  logEv(W, `🧑‍💼 ${m.name} nhậm chức Phó Tổng thống (năng lực ${m.skill}), tiếp quản ${nj} việc của ${h.from}.`, c.id, isP(W, c)); return 'ok';
}
/* ───────── Chợ đen: tướng quân sự phẩm cao và ô quay thẻ (trả bằng ngân sách quốc gia) ───────── */
const RARS = [{ k: 'N', n: 'Thường', col: '#9aa3b2', min: 40 }, { k: 'R', n: 'Hiếm', col: '#5aa9ff', min: 58 }, { k: 'SR', n: 'Sử thi', col: '#b56cff', min: 72 }, { k: 'SSR', n: 'Huyền thoại', col: '#ffb400', min: 86 }];
const rarOf = sk => { let r = RARS[0]; for (const x of RARS) if (sk >= x.min) r = x; return r; };
const GENN = ['Hàn Tín', 'Hoắc Khứ Bệnh', 'Nhạc Phi', 'Triệu Vân', 'Quan Vũ', 'Lữ Bố', 'Tôn Tẫn', 'Bạch Khởi', 'Vệ Thanh', 'Trần Hưng Đạo', 'Lý Thường Kiệt', 'Nguyễn Huệ', 'Lê Lợi', 'Phạm Ngũ Lão', 'Trương Phi', 'Mã Siêu', 'Hạ Hầu Đôn', 'Bàng Quyên', 'Vương Tiễn', 'Lý Mục', 'Tần Thúc Bảo', 'Địch Thanh', 'Đinh Bộ Lĩnh', 'Yết Kiêu', 'Dã Tượng', 'Lý Quảng', 'Tào Tháo', 'Chu Du'];
const genPrice = (c, sk) => Math.max(200, Math.round(1.6 * sk * sk * priceIdx(c) / 10) * 10);   // chợ đen bán đắt hơn chợ nhân tài
function blackMarket(W, c) {
  const ep = Math.floor(W.day / VPEP), ord = GENN.map((n, k) => [hs(W.seed || 1, ep * 37 + c.id, k + 9), n]).sort((a, b) => a[0] - b[0]).slice(0, 5);
  return ord.map(([, n], i) => { const sk = Math.round(45 + hs(W.seed || 1, ep * 23 + c.id, i + 70) * 53); return { i, name: n, skill: sk, rar: rarOf(sk), price: genPrice(c, sk) }; }).sort((a, b) => a.skill - b.skill);
}
const genOf = c => c.general || null;
const genBonus = c => c.general ? c.general.skill / 100 : 0;
const genMul = c => 1 + .22 * genBonus(c) + .16 * (c.train || 0);   // tướng giỏi điều binh + quân đã rèn luyện
function setGeneral(W, c, g, how) { c.general = { name: g.name, skill: g.skill, rar: rarOf(g.skill).k }; c.train = Math.max(c.train || 0, .05); logEv(W, `🎖️ ${c.name} ${how} tướng ${g.name} (${rarOf(g.skill).n}, năng lực ${g.skill}).`, c.id, isP(W, c)); }
function buyGeneral(W, c, idx) {
  const m = blackMarket(W, c).find(x => x.i === idx); if (!m) return 'Người này không còn ở chợ đen.';
  if (c.treasury < m.price) return `Ngân khố không đủ ${m.price}.`;
  c.treasury -= m.price; setGeneral(W, c, m, 'mua ở chợ đen'); return 'ok';
}
const spinCost = (c, kind) => Math.round((kind === 'pho' ? 700 : 500) * priceIdx(c) * (1 + .08 * (c.spins || 0)) / 10) * 10;
function spinCard(W, c, kind) {
  if (c.card) return 'Còn một thẻ chưa xử lý: hãy nhận hoặc bỏ thẻ đó trước.';
  const cost = spinCost(c, kind); if (c.treasury < cost) return `Ngân khố không đủ ${cost}.`;
  c.treasury -= cost; c.spins = (c.spins || 0) + 1;
  const r = R(W), pity = Math.min(.25, (c.pity || 0) * .02), sk0 = r < .03 + pity ? 86 + R(W) * 12 : r < .15 + pity ? 72 + R(W) * 13 : r < .42 ? 58 + R(W) * 13 : 40 + R(W) * 17, sk = Math.round(sk0);
  c.pity = sk >= 72 ? 0 : (c.pity || 0) + 1;
  const pool = kind === 'pho' ? VPALT.concat(VPMORE) : GENN; c.card = { kind, name: pool[Math.floor(R(W) * pool.length)], skill: sk, rar: rarOf(sk).k };
  return 'ok';
}
function takeCard(W, c) {
  const cd = c.card; if (!cd) return 'Chưa có thẻ.';
  if (cd.kind === 'tuong') { setGeneral(W, c, cd, 'nhận'); }
  else { const h = c.vpHand || { from: 'người cũ', n: 0 }; c.vp = { name: cd.name, skill: cd.skill, rec: { given: 0, done: 0, fail: 0, since: W.day } }; c.vpVac = 0; c.vpHand = null; for (const j of c.jobs || []) if (!j.done) j.owner = cd.name; logEv(W, `🧑‍💼 ${cd.name} nhậm chức Phó Tổng thống (thẻ ${rarOf(cd.skill).n}, năng lực ${cd.skill}).`, c.id, isP(W, c)); }
  c.card = null; return 'ok';
}
function dropCard(W, c) { const cd = c.card; if (!cd) return 'Chưa có thẻ.'; c.treasury += Math.round(spinCost(c, cd.kind) * .25 / (1 + .08 * (c.spins || 1))); c.card = null; return 'ok'; }
function dismissGeneral(c) { c.general = null; }
const vpOf = c => { if (!c.vp) c.vp = { name: VPNAME, skill: 70 }; else if (VPN.includes(c.vp.name)) c.vp.name = VPNAME; return c.vp; };
const MKW = { nong: /nong nghiep/, congthuong: /cong thuong/, giaoduc: /giao duc/, yte: /\by te\b/, xaydung: /xay dung|giao thong/, quocphong: /quoc phong|quan doi/, khoahoc: /khoa hoc/, ngoaigiao: /ngoai giao/ };
function routeClause(t, last) {
  if (/che tao|san xuat/.test(t) && WEAPONS.some(w => t.includes(norm(w.n)))) return 'quocphong';   // "xây hạ tầng để chế tạo X" vẫn là việc chế tạo vũ khí
  for (const k in MKW) if (MKW[k].test(t)) return k;
  if (/nghien cuu|phat trien/.test(t) && !/vien nghien cuu/.test(t)) { if (WEAPONS.some(w => t.includes(norm(w.n))) || /vu khi|hat nhan/.test(t)) return 'quocphong'; if (TECHS.some(x => t.includes(norm(x.n)))) return 'khoahoc'; }
  for (const [ty, re] of BKW) if (re.test(t)) { for (const k in OWN) if (OWN[k].includes(ty)) return k; }
  if (/thanh pho/.test(t)) return 'xaydung';
  if (WEAPONS.some(w => t.includes(norm(w.n))) || /vu khi|hat nhan|tuyen chien|tan cong|tuyen quan|nuoi quan|tang quan|giam quan|dong vien/.test(t)) return 'quocphong';
  if (TECHS.some(x => t.includes(norm(x.n))) || /nghien cuu/.test(t)) return 'khoahoc';
  if (/thuong mai|hiep dinh|tang qua|hoa binh|ngoai giao|dinh chien/.test(t)) return 'ngoaigiao';
  return last;
}

const missingTech = (c, id) => { for (const r of TECH[id].req) if (!c.tech.have[r]) return missingTech(c, r); return id; };
// Phó Tổng thống không làm được việc thì xin bàn với Chủ tịch: đưa ra đề xuất giải quyết (hiện ở mục Góp ý)
function escalate(W, c, mk, clause, fails) {
  const out = [], t = norm(clause), q = (ty) => `xây ${B[ty].n} (${Math.round(B[ty].cost)})`;
  for (const f of fails) {
    const short = `"${clause}"`; let text = null, act = null;
    const need = (f.match(/Ngân khố không đủ (\d+)/) || [])[1];
    if (need) { text = `Việc ${short} chưa làm được vì ngân khố không đủ ${need} (hiện có ${Math.round(c.treasury)}). Tôi đề xuất tăng thuế doanh nghiệp thêm 3% để có thêm tiền, rồi làm lại việc này.`; act = { t: 'multi', a: [{ t: 'tax', k: 'corp', d: .03 }, { t: 'retry', min: mk, text: clause }] }; }
    else if (/viện nghiên cứu/.test(f)) { text = `Việc ${short} cần có viện nghiên cứu. Tôi đề xuất ${q('lab')} ngay, xong sẽ giao lại.`; act = { t: 'orderb', ty: 'lab' }; }
    else if (/xưởng vũ khí/.test(f)) { text = `Việc ${short} cần xưởng vũ khí. Đề xuất ${q('arsenal')}.`; act = { t: 'orderb', ty: 'arsenal' }; }
    else if (/bãi thử/.test(f)) { text = `Việc ${short} cần bãi thử. Đề xuất ${q('range')}.`; act = { t: 'orderb', ty: 'range' }; }
    else if (/vật liệu đặc biệt/.test(f)) { text = `Việc ${short} cần cơ sở vật liệu đặc biệt. Đề xuất ${q('matlab')}.`; act = { t: 'orderb', ty: 'matlab' }; }
    else if (/Chưa đủ điều kiện|Cần công nghệ/.test(f)) {
      const wp = WEAPONS.find(w => t.includes(norm(w.n))), te = TECHS.find(x => t.includes(norm(x.n))), tid = wp && wp.tech ? wp.tech : te ? te.id : null;
      if (tid && !c.tech.have[tid]) { const m = missingTech(c, tid); text = `Việc ${short} đòi hỏi công nghệ "${TECH[m].n}" trước. Đề xuất cho Bộ Khoa học nghiên cứu công nghệ này.`; act = { t: 'tech', id: m }; }
    }
    else if (/quá nhiều công trình/.test(f)) { text = `Việc ${short} bị nghẽn vì thành phố đang thi công quá nhiều công trình nhà nước. Đề xuất ra lệnh ${MINS[mk].n} dốc toàn lực để xong sớm, rồi tôi giao lại.`; act = { t: 'prio', m: mk, v: 3 }; }
    if (text) { mkSug(W, 'vp', c, text, act); out.push(text); }
  }
  return out;
}

// Phó Tổng thống họp bàn, rà soát tình hình rồi đề xuất những việc nên làm (hiện ở mục Góp ý)
const ADV_TOPICS = { xd: 'Xây dựng / nhà ở', kt: 'Kinh tế / sản xuất', xh: 'Xã hội (giáo dục, y tế)', kh: 'Khoa học', qs: 'Quân sự', tm: 'Thương mại' };
function vpAdvise(W, c, topic) {
  if (c.vpVac) return topic === 'preview' ? [] : { n: 0, reply: 'Chưa có Phó Tổng thống.' };
  const v = vpOf(c), T = c.tot, r = c.r, st = c.stat, cs = (W.byC[c.id] || []).slice().sort((x, y) => y.pop - x.pop), big = cs[0];
  if (!T || !r || !big) return topic === 'preview' ? [] : { n: 0, reply: `Phó Tổng thống ${v.name}: Chưa có đủ số liệu để bàn.` };
  if (topic !== 'preview') W.sug = W.sug.filter(s => s.min !== 'vp');
  const L = [], money = n => `${Math.round(n)}`, can = ty => c.treasury >= bcost(big, ty);
  const add = (score, text, act) => { const t = act.t === 'orderb' ? ({ house: 'xd', infra: 'xd', farm: 'kt', factory: 'kt', mine: 'kt', school: 'xh', hospital: 'xh', lab: 'kh', barracks: 'qs', stadium: 'xd', airport: 'xd' }[act.ty] || 'xd') : ({ found: 'xd', tech: 'kh', rd: 'qs', trade: 'tm', wcbid: 'tm', prio: 'kt', tax: 'kt' }[act.t] || 'xd'); L.push({ score, text, act, topic: t }); };
  const bn = ty => `${B[ty].n} (${money(bcost(big, ty))}${can(ty) ? '' : ', ngân khố chưa đủ'})`;
  if (big.pop / (hcap(c, big) + qn(big, 'house') * 20) > .85) add(9, `Dân ở ${big.name} sắp kín chỗ ở (${Math.round(big.pop)}/${Math.round(hcap(c, big))}). Đề xuất xây thêm ${bn('house')} để dân còn tăng.`, { t: 'orderb', ty: 'house' });
  if (r.food < 1) add(10 - r.food * 3, `Lương thực chỉ đáp ứng ${Math.round(r.food * 100)}% nhu cầu. Đề xuất xây ${bn('farm')}.`, { t: 'orderb', ty: 'farm' });
  if (T.P >= 60 && r.goods < 1) add(8 - r.goods * 2, `Hàng hóa chỉ đáp ứng ${Math.round(r.goods * 100)}% nhu cầu. Đề xuất xây ${bn('factory')}${T.M < 1 ? ' và cần có mỏ cấp nguyên liệu' : ''}.`, { t: 'orderb', ty: T.M < 1 && T.Fa >= 1 ? 'mine' : 'factory' });
  if (T.Fa >= 1 && r.matsR < 1) add(7, `Nhà máy thiếu nguyên liệu (${Math.round(r.matsR * 100)}%). Đề xuất xây ${bn('mine')}.`, { t: 'orderb', ty: 'mine' });
  if (T.P / 200 > T.S + qn(big, 'school') + .5) add(6, `Dân đông mà trường học còn ít, dân trí ${Math.round(st.edu)}. Đề xuất xây ${bn('school')}.`, { t: 'orderb', ty: 'school' });
  if (T.P / 300 > T.Ho + qn(big, 'hospital') + .5) add(6, `Sức khỏe dân ${Math.round(st.health)}, bệnh viện còn thiếu. Đề xuất xây ${bn('hospital')}.`, { t: 'orderb', ty: 'hospital' });
  if (T.L < 1 && T.P >= 100) add(7, `Chưa có viện nghiên cứu nên khoa học và vũ khí không tiến được. Đề xuất xây ${bn('lab')}.`, { t: 'orderb', ty: 'lab' });
  if (st.infra < 30 && T.P >= 100) add(5, `Hạ tầng mới ${Math.round(st.infra)}/100, hạn chế thương mại và kinh tế. Đề xuất xây ${bn('infra')}.`, { t: 'orderb', ty: 'infra' });
  if (!c.tech.cur) { const ch = TECHS.filter(x => !c.tech.have[x.id] && x.req.every(q => c.tech.have[q])).sort((x, y) => x.cost - y.cost)[0]; if (ch) add(7, `Bộ Khoa học đang rảnh. Đề xuất nghiên cứu "${ch.n}" (${ch.br}).`, { t: 'tech', id: ch.id }); }
  if (canFound(W, c) === 'ok') { const off = W.cities.find(x => x.cid === c.id && !x.on); if (off) add(8, `Nước đã đủ sức lập thành phố mới ở ${off.name}, mở rộng dân cư và sản xuất (chi 150).`, { t: 'found', id: off.id }); }
  const threat = Object.keys(W.adj[c.id]).map(i => W.countries[+i]).filter(o => !o.dead && power(o, false) > power(c, true) * 1.3 && (c.rel[o.id] || 0) < 10);
  if (threat.length && T.Ba * 15 + T.P * .03 <= c.troops * 1.1 && T.P >= 100) add(8, `${threat[0].name} mạnh hơn ta và quan hệ chưa tốt. Đề xuất xây ${bn('barracks')} để nâng trần quân số.`, { t: 'orderb', ty: 'barracks' });
  { const ev = CURW && CURW.ev, wcL = ev ? Math.round((ev.next - W.day) / 365) : 0;
    if (ev && ev.host == null && W.day < ev.next && T.St + qn(big, 'stadium') < 1 && T.P >= 150) { const s = siteFor(W, c, 'stadium'); add(8, `World Cup còn khoảng ${wcL} năm nữa, nước nào có sân vận động chuẩn và hạ tầng từ 35 trở lên mới được đăng cai, đem về tiền bạc và uy tín. Đề xuất xây ${bn('stadium')} tại ${s.city.name} (${s.why}).`, { t: 'orderb', ty: 'stadium', cid: s.city.id }); }
    if (ev && ev.open && wcOK(c) && !ev.bids[c.id]) { const amt = Math.round(Math.max(100, c.treasury * .05)); add(9, `Đã đủ điều kiện đăng cai World Cup (${Object.keys(ev.bids).length} nước đã nộp thầu). Thắng thầu thì GDP tăng 10% một năm và thu tiền du khách, nhưng phải trả giá thầu, thua thì được hoàn. Đề xuất nộp giá thầu ${amt} (5% ngân khố).`, { t: 'wcbid', amt }); }
    if (ev && ev.open && !wcOK(c) && T.P >= 150) { const miss = wcReq(c).filter(x => !x[1]).map(x => x[0]); if (miss.length) add(8, `Đang mở đấu thầu World Cup nhưng ta còn thiếu: ${miss.join('; ').toLowerCase()}. Phải xây đủ trước hạn đóng thầu (còn khoảng ${Math.max(0, Math.round((ev.next - 365 - W.day) / 30))} tháng).`, { t: 'orderb', ty: (T.St + qn(big, 'stadium') < 1) ? 'stadium' : (T.Ap + qn(big, 'airport') < 1 ? 'airport' : 'infra') }); }
    if (ev && ev.host == null && st.infra < 35 && T.P >= 150) add(7, `Hạ tầng mới ${Math.round(st.infra)}/100, chưa đủ 35 để đăng cai World Cup. Đề xuất xây ${bn('infra')} và đẩy mạnh giao thông.`, { t: 'orderb', ty: 'infra' });
    if (st.infra >= 30 && T.P >= 600 && T.Ap + qn(big, 'airport') < Math.max(1, T.P / 30000)) { const s = siteFor(W, c, 'airport'); add(6, `Dân đã đông mà chưa đủ sân bay, hàng không sẽ nối các vùng và tăng buôn bán đường xa. Đề xuất xây ${bn('airport')} tại ${s.city.name} (${s.why}).`, { t: 'orderb', ty: 'airport', cid: s.city.id }); } }
  const A1 = A(c);
  if (T.L >= 1 && !A1.prog && threat.length) { const wpn = WEAPONS.filter(w => !A1.have[w.id] && wOK(c, w) && !w.needMt && !w.shield && w.tier >= 2).sort((x, y) => x.tier - y.tier)[0]; if (wpn) add(6, `Có nước láng giềng nguy hiểm. Đề xuất nghiên cứu vũ khí "${wpn.n}" (chi ${wpn.rd}).`, { t: 'rd', id: wpn.id, d: 'acc' }); }
  if (partners(c) < maxPartners(c)) { const o = W.countries.find(x => !x.dead && x.id !== c.id && !c.trade[x.id] && !atWar(W, c.id, x.id) && (c.rel[x.id] || 0) >= 0 && partners(x) < maxPartners(x)); if (o) add(5, `Còn chỗ cho thêm đối tác thương mại. Đề xuất ký hiệp định thương mại với ${o.name}.`, { t: 'trade', o: o.id }); }
  if (c.treasury > 4000 && L.length < 3) add(4, `Ngân khố đang dư ${money(c.treasury)} mà chưa dùng. Hãy chọn công trình trọng yếu dưới đây (giá từng loại, tự chọn thành phố hợp lý) để phát triển toàn diện.`, { t: 'menu' });
  if (c.treasury < 100 && c.tax.corp < .3) add(7, `Ngân khố chỉ còn ${money(c.treasury)}. Đề xuất tăng thuế doanh nghiệp thêm 3%.`, { t: 'tax', k: 'corp', d: .03 });
  if (v.skill >= 45) {   // sáng kiến của Phó Tổng thống: càng giỏi càng nhiều và càng hiệu quả
    const n = v.skill >= 85 ? 3 : v.skill >= 65 ? 2 : 1, gain = +(.02 + v.skill / 1000).toFixed(3), cost = Math.max(100, Math.round(c.treasury * .03));
    const ok = INITS.filter(x => !(c.initAt && c.initAt[x.id] > W.day)).slice((Math.floor(W.day / 90) + c.id) % 2, 20).slice(0, n);
    for (const x of ok) add(5, `Sáng kiến: ${x.n}. ${x.d} Tăng GDP khoảng ${Math.round(gain * 100)}% trong 1 năm, chi ${money(cost)} (3% ngân khố).`, { t: 'init', id: x.id, v: gain, cost });
  }
  L.sort((x, y) => y.score - x.score); if (topic === 'preview') return L.slice(0, 9);
  const top = L.filter(x => !topic || topic === 'all' || x.topic === topic).slice(0, 5);
  for (const x of top) mkSug(W, 'vp', c, x.text, x.act);
  const reply = top.length ? `Quân sư ${v.name}: Thần đã xét thiên thời, địa lợi, nhân hòa của nước ta, xin dâng ${top.length} kế sách để chủ công định đoạt:\n` + top.map((x, i) => `${i + 1}. ${x.text}`).join('\n') : `Phó Tổng thống ${v.name}: Về mảng ${topic && ADV_TOPICS[topic] ? ADV_TOPICS[topic].toLowerCase() : 'này'}, hiện chưa có việc gì cần đề xuất thêm.`;
  (c.mail = c.mail || []).push({ d: W.day, min: 'vp', text: '💡 Bàn bạc, đề xuất phát triển', reply, ok: top.length > 0 }); if (c.mail.length > 30) c.mail.shift();
  return { n: top.length, reply };
}
// Tờ trình: Quân sư tính trước quy mô và phí ngân khố của công văn (chạy thử trên bản sao thế giới), rồi báo để Chủ tịch duyệt
function quote(W, c, mk, text) {
  if (c.vpVac) return { text: 'Chưa có Phó Tổng thống để nhận việc. Hãy tuyển người ở Chợ nhân tài.', spent: 0, ok: false, t0: c.treasury };
  let cp; try { cp = load(save(W)); } catch (er) { return null; }
  const cc = cp.countries[c.id], t0 = cc.treasury, q0 = new Map(cp.cities.map(t => [t.id, t.q.length])), v = vpOf(c);
  URG = true; let r; try { r = decree(cp, cc, mk, text, true); } finally { URG = false; }
  const items = {}; for (const t of cp.cities) if (t.cid === c.id) for (const q of t.q.slice(q0.get(t.id) || 0)) { const k = B[q.ty].n + ' tại ' + t.name; items[k] = (items[k] || 0) + 1; }
  const spent = Math.max(0, Math.round(t0 - cc.treasury)), L = Object.keys(items).map(k => `• Xây ${items[k]} ${k} (quy mô ${items[k]} công trình)`);
  const body = String(r.reply).replace(/^(Phó Tổng thống|Bộ trưởng)[^:]*: /, '').split('\n').map(s => s.trim()).filter(Boolean);
  const bad = !r.ok || (r.fail && r.fail.length) || spent > t0;
  const text2 = `Quân sư ${v.name}: Thần đã tính toán chiến lược này, xin chủ công xem:\n${L.length ? L.join('\n') + '\n' : ''}${body.map(s => (s.startsWith('•') ? s : '• ' + s)).join('\n')}\n` +
    (spent > 0 ? `Tổng phí ngân khố: ${spent} (${Math.round(spent / Math.max(1, t0) * 100)}% ngân khố ${Math.round(t0)}), còn lại ${Math.round(t0 - spent)}.` : 'Việc này chưa tốn ngân khố ngay, chỉ đổi cách điều hành.') +
    (spent > t0 ? ' Ngân khố KHÔNG ĐỦ!' : '') + (bad ? '\nLưu ý: có việc chưa làm được như trên, xin cân nhắc trước khi duyệt.' : '\nViệc này giao hỏa tốc, công trình xong nhanh gấp đôi. Xin chủ công duyệt.');
  return { text: text2, spent, ok: r.ok && !bad, t0 };
}
// Hiểu ý chính của câu giao việc, không đòi khớp từng chữ: nhận ra vũ khí qua tên gọi thường dùng, số lượng và động từ "muốn có / làm ra / lo"
const WALIAS = [['w7', /bom nguyen tu|bom hat nhan/], ['w8', /nhiet hach/], ['w13', /\buav\b|khong nguoi lai|drone/], ['w12', /may bay chien dau|chien dau co|may bay tiem kich|tiem kich/], ['w5', /may bay nem bom|oanh tac|may bay (?:cua )?nem bom/], ['w9', /la chan|danh chan|phong thu ten lua/], ['w6', /ten lua/], ['w11', /tau ngam/], ['w10', /tau chien|chien ham/], ['w4', /xe tang/], ['w3', /phao binh|\bphao\b|dai bac/], ['w2', /sung hoa mai|sung truong|khau sung/], ['w1', /no lien chau/]];
const NUMW = { mot: 1, hai: 2, ba: 3, bon: 4, nam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10 };
function vpIntent(text, W, c) {
  const t = norm(text), out = [];
  if (W && c && warsOf(W, c).length && (/\b(danh|chong|tan cong|doi pho|phan bo|chia)\b/.test(t) || warsOf(W, c).some(w => t.includes(norm(W.countries[w.a === c.id ? w.b : w.a].name)))) && !/che tao|san xuat|nghien cuu/.test(t)) return String(text);   // lệnh điều quân, không phải chế tạo
  const hit = WALIAS.find(([id, re]) => re.test(t));
  if (hit && !/nghien cuu|thu nghiem|thu vu khi/.test(t.replace(/(?:de|va) (?:lo|chuan bi)/, '')) && /lam|tao|co\b|can|muon|sam|trang bi|che|san xuat|lo\b|mua|xay dung|dung|bo sung|them|ra\b/.test(t)) {
    const m = t.match(/\b(\d{1,3})\b/), nw = t.match(/\b(mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi)\b\s*(?:chiec|quan|khau|con|bo|lo)?\s/), n = m ? +m[1] : nw ? NUMW[nw[1]] : 1;
    out.push(`che tao ${Math.min(40, Math.max(1, n))} ${WP[hit[0]].n}`);
    const rest = t.replace(/[^a-z0-9 ,.;]/g, ' ');
    if (/\b(tang quan|them quan|nuoi quan)\b/.test(rest)) out.push('tang quan');
    return out.join('. ');
  }
  let s = String(text);
  if (/chuan bi chien tranh|tang cuong quoc phong|cung co quan doi|manh quan doi|manh quan su|tang suc manh quan/.test(t)) s = 'tang quan';
  if (/phat trien kinh te|lam giau|tang gdp|kinh te manh/.test(t)) s = 'xay 1 nha may. xay 1 cho';
  return s;
}
const KALIAS = [['msl', /ten lua/], ['jet', /may bay|chien dau co|tiem kich/], ['air', /may bay|oanh tac|khong quan/], ['uav', /\buav\b|khong nguoi lai|drone/], ['art', /phao/], ['tank', /xe tang|thiet giap/], ['ship', /tau chien|chien ham|hai quan/], ['sub', /tau ngam/], ['inf', /bo binh|ky binh|quan bo|\bquan\b|binh luc|luc luong/]];
// Lệnh phân bổ lực lượng cho từng mặt trận: "dùng tên lửa đánh nước A", "máy bay chống nước B", "chia 60% quân đánh A, phần còn lại ông tự chia"
function vpWarOrder(W, c, clause, pend) {
  const t = norm(clause), ws = warsOf(W, c); if (!ws.length) return null;
  if (/huy phan bo|xoa phan bo|tu chia het|tu dieu quan het|tu quyet het/.test(t)) { c.alloc = []; return { ok: true, line: 'Đã bỏ mọi phân bổ; tôi tự chia lực lượng theo mức đe dọa của từng đối thủ.' }; }
  if (/phan (?:con )?lai.*(?:tu chia|tu dieu|tuy|lo)|(?:tu chia|tu dieu).*phan (?:con )?lai/.test(t) && !(pend.kinds.length)) return { ok: true, line: 'Rõ. Phần còn lại tôi tự chia theo mức đe dọa của từng đối thủ.' };
  const en = ws.map(w => W.countries[w.a === c.id ? w.b : w.a]).find(o => t.includes(norm(o.name)));
  const kinds = KALIAS.filter(([, re]) => re.test(t)).map(([k]) => k).filter(k => !(k === 'jet' && /nem bom|oanh tac/.test(t) && !/chien dau|tiem kich/.test(t)) && !(k === 'air' && /chien dau|tiem kich/.test(t) && !/nem bom|oanh tac|khong quan/.test(t))).filter(k => !(k === 'inf' && /may bay|tau |ten lua|xe tang|phao|uav/.test(t) && !/bo binh|ky binh|quan bo/.test(t)));
  const pm = t.match(/(\d{1,3})\s*(%|phan tram)/), pct = pm ? Math.min(100, +pm[1]) : 100;
  if (!en) { if (kinds.length) { pend.kinds = kinds; pend.pct = pm ? pct : null; return { ok: true, line: null }; } return null; }
  const ks = kinds.length ? kinds : pend.kinds.length ? pend.kinds : (pm ? ['all'] : []); if (!ks.length) return null;
  const pp = pm ? pct : pend.pct == null ? 100 : pend.pct; pend.kinds = []; pend.pct = null;
  c.alloc = (c.alloc || []).filter(o => !(ks.includes(o.k) && o.en === en.id)); for (const k of ks) c.alloc.push({ k, en: en.id, pct: pp });
  return { ok: true, line: `Đã giao ${ks.map(k => k === 'all' ? 'toàn bộ lực lượng' : KIND_N[k]).join(', ')} ${pp}% đánh ${en.name}.` };
}
function decreeVP(W, c, text) {
  text = vpIntent(text, W, c);
  if (c.vpVac) return { ok: false, reply: 'Chưa có Phó Tổng thống để nhận việc. Hãy tuyển người ở Chợ nhân tài.' };
  const v = vpOf(c), parts = String(text).split(/[.;\n]+|,\s+|\s+(?:và|va)\s+|\s+(?:rồi|roi)\s+|\s+(?:sau đó|sau do)\s+/i).map(s => s.trim()).filter(Boolean);
  const lines = []; let last = null, lastVerb = '', okN = 0, tot = 0, esc2 = 0;
  const pend = { kinds: [], pct: null }; let ordN = 0;
  for (let p of parts) {
    { const wo = vpWarOrder(W, c, p, pend); if (wo) { if (wo.line) { lines.push(`• Chỉ huy: ${wo.line}`); okN++; tot++; ordN++; } continue; } }
    let t = norm(p); const verb = (t.match(/^(xay|khoi cong|lap|nghien cuu|san xuat|che tao|thu nghiem|ky|tang|dat)\b/) || [])[1];
    if (verb) lastVerb = verb; else if (/^\d+\s|^(mot|hai|ba)\s/.test(t) && lastVerb) { p = lastVerb + ' ' + p; t = norm(p); }
    const mk = routeClause(t, last); tot++;
    if (!mk) { lines.push(`• "${p}": chưa rõ giao cho bộ nào`); continue; }
    last = mk; const r = decree(W, c, mk, p, true);
    const body = r.reply.replace(/^Bộ trưởng [^:]+: /, ''); if (r.ok) okN++;
    lines.push(`• ${MINS[mk].n}: ${body.trim()}`);
    if (r.fail && r.fail.length) { const ask = escalate(W, c, mk, p, r.fail); if (ask.length) { esc2 += ask.length; lines.push('   ↳ Tôi xin bàn trực tiếp với Chủ tịch (xem mục Góp ý bên dưới).'); } }
  }
  { const rc = vpRec(c); rc.given += tot; rc.done += okN; rc.fail += tot - okN; }
  if (ordN) { const ws = warsOf(W, c); if (ws.length > 1) lines.push(`   (Phần chưa giao tôi tự chia theo mức đe dọa của ${ws.length} đối thủ.)`); }
  const reply = `Phó Tổng thống ${v.name}: Tôi đã chuyển ${tot} việc tới các bộ, ${okN} việc đã được thực hiện${esc2 ? `, ${esc2} việc cần xin ý kiến Chủ tịch` : ''}.\n${lines.join('\n')}`;
  (c.mail = c.mail || []).push({ d: W.day, min: 'vp', text, reply, ok: okN > 0 }); if (c.mail.length > 30) c.mail.shift();
  return { ok: okN > 0, reply };
}

/* ───────── Vòng lặp ───────── */
function stepDay(W) {
  W.day++; CURW = W;
  for (const c of W.countries) if (!c.dead) { stepCountry(W, c); armsDay(W, c); }
  if (W.day % 7 === 0) tradeWeek(W);
  if (W.day % 10 === 0) warTick(W);
  if (W.day % 30 === 0) monthly(W);
}
function godPower(W, cid, what) {
  const c = W.countries[cid]; if (!c || c.dead) return 'Nước không còn.';
  if (what === 'gold') { c.treasury += 1000; return `Ban 1.000 ngân khố cho ${c.name}.`; }
  if (what === 'food') { c.food += 500; c.mats += 200; return `Ban lương thực và nguyên liệu cho ${c.name}.`; }
  if (what === 'quake') { for (const t of W.byC[cid]) t.pop *= 0.85; logEv(W, `🌋 Thiên tai giáng xuống ${c.name}!`, cid, false); return `Thiên tai: ${c.name} mất 15% dân.`; }
  if (what === 'sage') { c.leader.iq = Math.min(100, c.leader.iq + 5); return `${c.name}: trí tuệ lãnh đạo +5 (nay ${c.leader.iq}).`; }
  if (what === 'fool') { c.leader.iq = Math.max(20, c.leader.iq - 5); return `${c.name}: trí tuệ lãnh đạo −5 (nay ${c.leader.iq}).`; }
  return '';
}
function begin(W, playerId, leaderName, god, lvl) {
  W.player = playerId; if (lvl != null) W.lvl = lvl; const c = W.countries[playerId];
  if (god) { W.god = true; logEv(W, 'Chế độ Thần: bạn nắm thế giới và quan sát mọi nước.', c.id, true); W.t0 = Date.now(); return; }
  c.leader = { name: leaderName || 'Chủ tịch', iq: 70, amb: .4, age0: 45, since: 0 };
  W.countries.forEach(o => { if (o.id !== playerId) { o.leader.iq = o.leader.iq; } });
  logEv(W, `Bạn lên lãnh đạo ${c.name}. Hãy ra chỉ đạo cho các bộ.`, c.id, true);
  W.t0 = Date.now();
}

/* ───────── Lưu / nạp ───────── */
const SKIP = new Set(['terr', 'cell', 'byC', 'adj', 'tot', 'r', 'qc', 'fx', 'mapDirty', 'nvol']);
function save(W) { return JSON.stringify(W, (k, v) => SKIP.has(k) ? undefined : v); }
function load(str) {
  const W = JSON.parse(str);
  for (const t of W.cities) { if (!t.b) t.b = {}; for (const k of BKEYS) if (t.b[k] == null) t.b[k] = 0; }   // bản lưu cũ thiếu công trình mới
  purgeSecrets(); for (const c of W.countries) if (c.secret) regSecret(c);
  W.terr = genTerrain(W.seed); assignCells(W); rebuild(W);
  W.countries.forEach(c => { c.color = hsl2rgb(c.hue, 58, 52); calcFx(c); c.nvol = {}; });
  W.countries.forEach(c => { if (!c.dead && W.byC[c.id].length) { stepProbe(W, c); } });
  return W;
}
function stepProbe(W, c) { // tính lại tot/r mà không đổi trạng thái (để giao diện có số ngay)
  const cs = W.byC[c.id], T = { P: 0, F: 0, M: 0, Fa: 0, Mk: 0, S: 0, Ho: 0, I: 0, Ba: 0, Mh: 0, L: 0, H: 0, Ars: 0, Rg: 0, Mt: 0, St: 0, Ap: 0, nc: cs.length };
  for (const t of cs) { const b = t.b; T.P += t.pop; T.F += b.farm; T.M += b.mine; T.Fa += b.factory; T.Mk += b.market; T.S += b.school; T.Ho += b.hospital; T.I += b.infra; T.Ba += b.barracks; T.Mh += b.milhosp || 0; T.L += b.lab; T.H += b.house; T.St += b.stadium || 0; T.Ap += b.airport || 0; T.Ars += b.arsenal || 0; T.Rg += b.range || 0; T.Mt += b.matlab || 0; }
  c.tot = T; c.qc = {};
  c.r = c.r || { food: 1, farmU: .1, goods: 1, factU: .1, matsR: 1, mineU: .1 };
}

const api = {
  GW, GH, SEA, B, BKEYS, PRIV, MINS, MKEYS, TECHS, TECH, GOODS, GNAME, PRICE, CONT,
  newWorld, stepDay, begin, LEVELS, botM, cityStrike, STRIKE, routCheck, casualty, recruit, blackMarket, buyGeneral, spinCard, takeCard, dropCard, spinCost, dismissGeneral, genMul, RARS, rarOf, kindShare, armyVs, warsOf, KIND_N, facOK, wNeed, arsCost, save, load, eff, power, maxPartners, partners, atWar, target, need, bcost, hcap,
  vpPlan, vpPlans, vpCommand, navPow, STRAT, stratOf, garrison, warOf, fieldShare, designSecret, secBudget, secStats, regSecret, vpMarket, VPEP, hireVP, fireVP, vpRec, VPALT, setW: w => { CURW = w; }, priceIdx, buildCost, KEYB, jobList, addCrew, crewCost, mobilize, mobPreview, quote, worldEvents, bidWC, wcReq, wcOK, siteFor, intelOk, ecoOk, vagueMil, spy, SPY_COST, orderBuildNow, setBudget, answerSug, decree, vpOf, vpAdvise, doAdvice, ADV_TOPICS, army, setDraft, godPower, WEAPONS, WP, DESIGNS, startRD, orderProd, testWeapon, strike, interceptP, hasStrat, armsPow, unitCost, A: A, canFound, foundCity, signTrade, tradeBrief, cancelTrade, declareWar, proposePeace, gift, orderBuild, setResearch, calcFx, logEv, bestMission, borderCities,
};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
