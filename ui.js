/* ui.js — giao diện "Thế Giới Sống": bản đồ, bảng điều khiển, vòng lặp thời gian */
'use strict';
const $ = s => document.querySelector(s);
const { GW, GH, SEA } = Engine, E = Engine;
const SAVE_KEY = 'tgs_save_v3', SC = 6; // SC: số điểm ảnh mỗi ô của lớp nền
let warAsk = -1, advT = 'all', pend = null, fireAsk = false, menuOpen = false, mktOpen = false, bmOpen = false, sx = { name: '', pd: 5, pr: 4, ps: 2 };
const spent = t0 => { const d = Math.round(t0 - P.treasury); return d > 0 ? ` Ngân khố chi ${fmt(d)}, còn ${fmt(P.treasury)}.` : ''; };
const GAME_SPEED = 7 / 60; // tốc độ mặc định duy nhất: 1 phút thật = 1 tuần game (7 ngày / 60 giây)
const TABS = [['ov', '🏛️ Tổng quan'], ['pj', '🏗️ Tiến độ'], ['mn', '📋 Bộ ngành'], ['ec', '💰 Kinh tế'], ['tr', '🚢 Thương mại'], ['ml', '⚔️ Quân đội'], ['gt', '💥 Giao tranh'], ['wp', '💣 Vũ khí'], ['sc', '🔬 Khoa học'], ['dp', '🌐 Ngoại giao'], ['wd', '🏆 Thế giới'], ['ct', '🏙️ Thành phố'], ['lg', '📜 Nhật ký']];

let view = 'world', viewC = -1, selCity = -1, cam = { x: 0, y: 0, z: 1, auto: true }, W = null, P = null, sel = -1, tab = 'ov', mode = 'pol', acc = 0, sortK = 'gdp', logOnly = true, lastToast = 0, lastInput = 0, hover = -1, labels = [];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
function fmt(n) { const a = Math.abs(n); if (a >= 1e9) return (n / 1e9).toFixed(1) + ' tỷ'; if (a >= 1e6) return (n / 1e6).toFixed(1) + ' tr'; if (a >= 1e4) return (n / 1e3).toFixed(0) + 'k'; if (a >= 1e3) return (n / 1e3).toFixed(1) + 'k'; return Math.round(n).toString(); }
const pc = x => Math.round(x * 100) + '%';
const cname = id => W.countries[id].name;
const cdot = c => `<span class="dot" style="background:rgb(${c.color})"></span>`;
function gdate(d) { d = Math.floor(d); return `Năm ${Math.floor(d / 365) + 1}, tháng ${Math.floor(d % 365 / 30.42) + 1}, ngày ${Math.floor(d % 365 % 30.42) + 1}`; }
function bar(v, max, cls) { return `<div class="bar ${cls || ''}"><i style="width:${clamp(v / max * 100, 0, 100)}%"></i></div>`; }
function toast(t) { const box = $('#toasts'); const last = box.lastChild; if (last && last.textContent === t) return; const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; box.appendChild(d); while (box.children.length > 2) box.firstChild.remove(); setTimeout(() => { d.style.opacity = 0; setTimeout(() => d.remove(), 400); }, 3500); }
function spark(vals, w, h, col) {
  if (vals.length < 2) return '<span class="mut">chưa đủ dữ liệu</span>';
  const mx = Math.max(...vals), mn = Math.min(...vals), rg = mx - mn || 1;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1) * w).toFixed(1)},${(h - 2 - (v - mn) / rg * (h - 4)).toFixed(1)}`).join(' ');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline fill="none" stroke="${col}" stroke-width="1.6" points="${pts}"/></svg>`;
}

/* ───────── Bản đồ ───────── */
const cv = $('#cv'), cx = cv.getContext('2d'), cv2 = $('#cv2'), cx2 = cv2.getContext('2d');
const base = document.createElement('canvas'); base.width = GW * SC; base.height = GH * SC;
const bx = base.getContext('2d');
function hslRgb(h, s, l) { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l); const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return [f(0) * 255, f(8) * 255, f(4) * 255]; }
function heat(t) { return hslRgb(230 - 200 * t, 65, 28 + 24 * t); }

function paintBase() {
  const T = W.terr, img = bx.createImageData(GW * SC, GH * SC), d = img.data, N = GW * GH;
  const owner = new Int16Array(N), prov = new Int32Array(N), col = new Array(N);
  let mxC = 1; const val = {};
  if (mode === 'pop') W.cities.forEach(t => { val['c' + t.id] = t.pop / Math.max(1, t.area); mxC = Math.max(mxC, val['c' + t.id]); });
  else if (mode !== 'pol') W.countries.forEach(c => { if (c.dead) return; val[c.id] = mode === 'gdp' ? (E.ecoOk(W, P, c) ? c.gdp : 0) : (E.intelOk(W, P, c) ? E.power(c, false) : 0); mxC = Math.max(mxC, val[c.id]); });
  for (let i = 0; i < N; i++) {
    const cid = W.cell[i]; prov[i] = cid;
    if (cid === SEA) { owner[i] = -1; const e = T.elev[i]; const s = clamp(.5 + e * .6, .1, .9); col[i] = [14 + 16 * s, 34 + 30 * s, 62 + 40 * s]; continue; }
    const t = W.cities[cid], c = W.countries[t.cid]; owner[i] = c.id;
    const sh = .78 + .4 * clamp(T.elev[i], 0, 1);
    let rgb = c.color;
    if (mode === 'pop') rgb = heat(clamp(val['c' + t.id] / mxC, 0, 1)); else if (mode !== 'pol') rgb = heat(clamp(val[c.id] / mxC, 0, 1));
    col[i] = [rgb[0] * sh, rgb[1] * sh, rgb[2] * sh];
  }
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x, o = owner[i], p = prov[i];
    const nb = [x > 0 ? i - 1 : -1, x < GW - 1 ? i + 1 : -1, y > 0 ? i - GW : -1, y < GH - 1 ? i + GW : -1]; // trái, phải, trên, dưới
    for (let py = 0; py < SC; py++) for (let px = 0; px < SC; px++) {
      let [r, g, b] = col[i]; let f = 1;
      const edge = [px === 0, px === SC - 1, py === 0, py === SC - 1];
      for (let k = 0; k < 4; k++) {
        if (!edge[k] || nb[k] < 0) continue;
        const j = nb[k];
        if (o >= 0) { if (owner[j] < 0) f = Math.min(f, .62); else if (owner[j] !== o) f = Math.min(f, .38); else if (prov[j] !== p) f = Math.min(f, .86); }
        else if (owner[j] >= 0) { r += 18; g += 26; b += 36; }
      }
      const q = ((y * SC + py) * GW * SC + x * SC + px) * 4;
      d[q] = r * f; d[q + 1] = g * f; d[q + 2] = b * f; d[q + 3] = 255;
    }
  }
  bx.putImageData(img, 0, 0);
  // nhãn quốc gia
  const acc2 = {};
  for (let i = 0; i < N; i++) { if (owner[i] < 0) continue; const a = acc2[owner[i]] || (acc2[owner[i]] = { x: 0, y: 0, n: 0 }); a.x += i % GW; a.y += (i / GW) | 0; a.n++; }
  labels = [];
  for (const id in acc2) {
    const a = acc2[id], c = W.countries[id]; let lx = a.x / a.n, ly = a.y / a.n;
    const ci = Math.round(ly) * GW + Math.round(lx);
    if (owner[ci] !== +id) { const cp = W.cities[c.cap]; lx = cp.x; ly = cp.y; }
    labels.push({ id: +id, x: lx, y: ly, n: a.n });
  }
  W.mapDirty = false; lastPaint = performance.now();
}
let lastPaint = 0;

function resize() {
  const r = $('#stage').getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  for (const c of [cv, cv2]) { c.width = Math.max(100, r.width * dpr); c.height = Math.max(100, r.height * dpr); }
}
function geom() { // vẽ bản đồ vừa khung, giữ tỉ lệ
  const w = cv.width, h = cv.height, s = Math.min(w / GW, h / GH);
  return { s, ox: (w - GW * s) / 2, oy: (h - GH * s) / 2 };
}
function draw(t) {
  const g = geom(); cx.fillStyle = '#0b1a30'; cx.fillRect(0, 0, cv.width, cv.height);
  if (!W) return;
  cx.imageSmoothingEnabled = true; cx.drawImage(base, g.ox, g.oy, GW * g.s, GH * g.s);
  const X = x => g.ox + (x + .5) * g.s, Y = y => g.oy + (y + .5) * g.s, dprk = g.s / 8;
  // tuyến thương mại
  if ($('#chkTrade').checked) {
    for (const a of W.countries) {
      if (a.dead) continue;
      for (const bid in a.trade) {
        const b = W.countries[bid]; if (b.dead || a.id > b.id) continue;
        const ca = W.cities[a.cap], cb = W.cities[b.cap], x1 = X(ca.x), y1 = Y(ca.y), x2 = X(cb.x), y2 = Y(cb.y);
        const vol = (a.vol[b.id] || 0) + 1, w = 1 + Math.log10(vol + 1) * .8;
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - Math.hypot(x2 - x1, y2 - y1) * .12;
        cx.strokeStyle = `rgba(242,193,78,${clamp(.25 + Math.log10(vol + 1) * .1, .25, .8)})`; cx.lineWidth = w * dprk * .9;
        cx.beginPath(); cx.moveTo(x1, y1); cx.quadraticCurveTo(mx, my, x2, y2); cx.stroke();
        const n = Math.min(4, 1 + Math.floor(Math.log10(vol + 1)));
        for (let k = 0; k < n; k++) {
          const u = (t * .12 + k / n + (a.id * 7 + b.id) % 10 / 10) % 1, v = 1 - u;
          const px = v * v * x1 + 2 * v * u * mx + u * u * x2, py = v * v * y1 + 2 * v * u * my + u * u * y2;
          cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(px, py, 2 * dprk + 1, 0, 7); cx.fill();
        }
      }
    }
  }
  // chiến tranh
  for (const w of W.wars) {
    const a = W.cities[W.countries[w.a].cap], b = W.cities[W.countries[w.b].cap];
    cx.strokeStyle = '#ff4d4d'; cx.lineWidth = 1.5 * dprk + .5; cx.setLineDash([6, 5]);
    cx.beginPath(); cx.moveTo(X(a.x), Y(a.y)); cx.lineTo(X(b.x), Y(b.y)); cx.stroke(); cx.setLineDash([]);
    cx.font = `${14 * dprk + 6}px serif`; cx.textAlign = 'center'; cx.fillStyle = '#fff'; cx.fillText('⚔️', (X(a.x) + X(b.x)) / 2, (Y(a.y) + Y(b.y)) / 2 + 4);
  }
  // thành phố
  for (const c of W.cities) {
    const own = W.countries[c.cid], cap = own.cap === c.id, r = (1.2 + Math.log10(Math.max(2, c.pop)) * .55) * dprk * 1.3 + (cap ? 1.5 : 0);
    if (!c.on) { cx.strokeStyle = '#fff9'; cx.lineWidth = 1; cx.beginPath(); cx.arc(X(c.x), Y(c.y), 1.6 * dprk + 1, 0, 7); cx.stroke(); continue; }
    cx.beginPath(); cx.arc(X(c.x), Y(c.y), r, 0, 7);
    cx.fillStyle = c.cid === W.player ? '#ffe27a' : '#fff'; cx.fill();
    cx.lineWidth = cap ? 2 : 1; cx.strokeStyle = cap ? '#f2c14e' : '#000a'; cx.stroke();
    if (c.q.length) { cx.fillStyle = '#4fd1a1'; cx.fillRect(X(c.x) + r, Y(c.y) - r - 2, 3 * dprk + 1, 3 * dprk + 1); }
    if (c.id === sel || c.id === hover) { cx.strokeStyle = '#4fd1a1'; cx.lineWidth = 2; cx.beginPath(); cx.arc(X(c.x), Y(c.y), r + 4 * dprk, 0, 7); cx.stroke(); }
  }
  // tên nước
  cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
  for (const l of labels) {
    const c = W.countries[l.id], fs = clamp(6 + l.n / 70, 8, 14) * dprk * 1.25 + 2;
    cx.font = `600 ${fs}px "Segoe UI",sans-serif`; cx.lineWidth = fs / 4; cx.strokeStyle = '#000c';
    const txt = (l.id === W.player ? '★ ' : '') + c.name;
    cx.strokeText(txt, X(l.x), Y(l.y) + g.s * 2.2); cx.fillStyle = l.id === W.player ? '#ffe27a' : '#fff'; cx.fillText(txt, X(l.x), Y(l.y) + g.s * 2.2);
  }
}
function cellAt(ev) {
  const r = cv.getBoundingClientRect(), g = geom(), k = cv.width / r.width;
  const x = Math.floor(((ev.clientX - r.left) * k - g.ox) / g.s), y = Math.floor(((ev.clientY - r.top) * k - g.oy) / g.s);
  return x < 0 || y < 0 || x >= GW || y >= GH ? -1 : y * GW + x;
}
function nearCity(i) { // ô biển gần thành phố cũng chọn được
  if (i < 0) return -1; if (W.cell[i] !== SEA) return W.cell[i];
  const x = i % GW, y = (i / GW) | 0; let best = -1, bd = 36;
  for (const t of W.cities) { const d = (t.x - x) ** 2 + (t.y - y) ** 2; if (d < bd) { bd = d; best = t.id; } }
  return best;
}
cv.addEventListener('mousemove', ev => {
  if (!W) return; const i = cellAt(ev), tip = $('#tip'); const cid = i >= 0 ? W.cell[i] : SEA;
  hover = i >= 0 ? nearCity(i) : -1;
  if (cid === SEA) { tip.style.display = 'none'; return; }
  const t = W.cities[cid], c = W.countries[t.cid], r = $('#stage').getBoundingClientRect();
  tip.innerHTML = `<b>${t.name}</b> · ${c.name}<br><span class="mut">${E.CONT[t.cont]} · ${t.on ? 'dân ' + fmt(t.pop) : 'chưa lập thành phố'}</span>`;
  tip.style.display = 'block'; tip.style.left = Math.min(ev.clientX - r.left + 14, r.width - 170) + 'px'; tip.style.top = (ev.clientY - r.top + 14) + 'px';
});
cv.addEventListener('mouseleave', () => { $('#tip').style.display = 'none'; hover = -1; });
cv.addEventListener('click', ev => {
  if (!W) return; const i = cellAt(ev), id = nearCity(i); if (id < 0) return;
  if (W.player < 0) { chooseCountry(W.cities[id].cid); return; }
  if (W.god) { enterGod(W.cities[id].cid); return; }
  sel = id; const tc = W.cities[id];
  if (tc.on) { viewC = tc.cid; selCity = id; cam.auto = true; firstCam = true; vbSig = ''; setView('city'); }   // bấm vào nước nào cũng xem được bản đồ thành phố nước đó
  setTab('ct');
});

/* ───────── Panel ───────── */
function setTab(t) { tab = t; renderTabs(); renderPanel(true); if (innerWidth <= 900 && sheet === 0) { sheet = 1; applySheet(); } }
function renderTabs() {
  $('#tabs').innerHTML = TABS.map(([k, n]) => {
    let bd = ''; if (k === 'mn' && W && W.sug.length) bd = `<span class="bd">${W.sug.length}</span>`; if (k === 'pj' && W && P) { const n = E.jobList(W, P).filter(j => !j.done && !j.lost).length; if (n) bd = `<span class="bd">${n}</span>`; }
    return `<button data-a="tab" data-t="${k}" class="${k === tab ? 'on' : ''}">${n}${bd}</button>`;
  }).join('');
}
function renderPanel(force) {
  if (!W || W.player < 0) {
    if (W && !$('#panel').querySelector('[data-pick]')) $('#panel').innerHTML = '<p class="mut">Chạm vào một quốc gia trên bản đồ, hoặc chọn trong danh sách:</p><div class="row" style="flex-wrap:wrap;gap:6px">' + W.countries.map(c => `<button data-pick="${c.id}">${cdot(c)}${c.name}</button>`).join('') + '</div>';
    else if (!W) $('#panel').innerHTML = '';
    return;
  }
  const el = $('#panel'), act = document.activeElement;
  if (!force && (Date.now() - lastInput < 2500 || (act && (act.tagName === 'SELECT' || act.tagName === 'TEXTAREA' || act.type === 'range')))) return;
  const st = el.scrollTop;
  el.innerHTML = ({ ov: pOverview, pj: pJobs, gt: pBattle, mn: pMins, ec: pEco, tr: pTrade, ml: pMil, wp: pArms, sc: pSci, dp: pDip, wd: pWorld, ct: pCity, lg: pLog }[tab])();
  el.scrollTop = st;
}
const rankOf = (key) => { const al = W.countries.filter(c => !c.dead).sort((a, b) => key(b) - key(a)); return al.findIndex(c => c.id === W.player) + 1 + '/' + al.length; };
const statBar = (n, v, cls) => `<div class="row"><span class="lbl">${n}</span>${bar(v, 100, cls)}<span class="val">${Math.round(v)}</span></div>`;

function godBox() {
  if (!W.god) return '';
  return `<div class="card"><b>👁️ Quyền năng của Thần</b> <span class="mut">— đang xem ${P.name}, trí tuệ lãnh đạo ${P.leader.iq}</span>
  <div class="row" style="flex-wrap:wrap;gap:5px;margin-top:6px"><button data-a="god" data-w="gold">🎁 Ban 1.000 ngân khố</button><button data-a="god" data-w="food">🌾 Ban lương thực</button><button data-a="god" data-w="sage">🧠 Khai sáng +5 trí</button><button data-a="god" data-w="fool">🌫️ Mê muội −5 trí</button><button data-a="god" data-w="quake">🌋 Thiên tai</button></div></div>`;
}
function pOverview() {
  const c = P, T = c.tot, L = c.leader, st = c.stat, age = Math.floor(L.age0 + (W.day - L.since) / 365);
  const need = { food: T.P / 80, goods: T.P / 150 }, dayN = Object.keys(c.tech.have).length;
  const net = c.rev * (1 - Math.min(.95, E.MKEYS.reduce((s, k) => s + c.mins[k].budget, 0))) - c.upkeep;
  const cities = W.byC[c.id].slice().sort((a, b) => b.pop - a.pop);
  const hist = c.hist;
  return `
  <h3>${cdot(c)}${c.name} <span class="tag">${E.CONT[c.cont]}</span></h3>
  ${godBox()}
  <div class="card"><div class="row"><span style="font-size:26px">👤</span><div class="sp"><b>${esc(L.name)}</b> <span class="mut">— ${W.god ? 'lãnh đạo' : 'nhân vật chính'}, ${age} tuổi</span><br><span class="mut">Trí tuệ lãnh đạo ${L.iq}/100 → hiệu suất quản trị ×${(0.6 + L.iq / 125).toFixed(2)}</span></div></div></div>
  <div class="kpi">
    <div><small>Dân số</small><b>${fmt(T.P)}</b></div><div><small>GDP / năm</small><b>${fmt(c.gdp * 365)}</b></div><div><small>Ngân khố</small><b class="${c.treasury < 0 ? 'bad' : ''}">${fmt(c.treasury)}</b></div>
    <div><small>Quân đội</small><b>${fmt(c.troops)}</b></div><div><small>Thành phố</small><b>${T.nc}</b></div><div><small>Công nghệ</small><b>${dayN}/${E.TECHS.length}</b></div>
  </div>
  <p class="pv">Thu thuế ${fmt(c.rev)}/ngày · chi duy trì ${fmt(c.upkeep)}/ngày · dư vào ngân khố ≈ <b class="${net < 0 ? 'bad' : 'ok'}">${net < 0 ? '' : '+'}${fmt(net)}</b>/ngày · Hạng GDP ${rankOf(x => x.gdp)} · Dân số ${rankOf(x => x.tot ? x.tot.P : 0)}</p>
  <h3>Xã hội</h3>
  ${statBar('Hài lòng', st.happy, st.happy < 40 ? 'r' : '')}${statBar('Dân trí', st.edu, 'b')}${statBar('Sức khỏe', st.health)}${statBar('Hạ tầng', st.infra, 'w')}${statBar('Ổn định', st.stab, st.stab < 40 ? 'r' : '')}
  <h3>Kho dự trữ</h3>
  <div class="row"><span class="lbl">🌾 Lương thực</span><span class="sp">${fmt(c.food)}</span><span class="${c.r.food < 1 ? 'bad' : 'ok'}">${Math.round(c.food / need.food)} ngày · sản xuất ${pc(c.r.food)} nhu cầu</span></div>
  <div class="row"><span class="lbl">⛏️ Nguyên liệu</span><span class="sp">${fmt(c.mats)}</span><span class="mut">mỏ ${pc(c.r.matsR)} công suất nhà máy</span></div>
  <div class="row"><span class="lbl">📦 Hàng hóa</span><span class="sp">${fmt(c.goods)}</span><span class="${c.r.goods < 1 ? 'bad' : 'ok'}">${Math.round(c.goods / need.goods)} ngày · năng lực ${pc(c.r.goods)}</span></div>
  <h3>Thành phố</h3>
  <table><tr><th>Tên</th><th>Dân</th><th>Công trình</th><th>Đang xây</th></tr>${cities.map(t => `<tr class="click" data-a="city" data-id="${t.id}"><td>${t.id === c.cap ? '⭐ ' : ''}${t.name}</td><td>${fmt(t.pop)}</td><td>${E.BKEYS.reduce((s, k) => s + t.b[k], 0)}</td><td>${t.q.length}</td></tr>`).join('')}</table>
  ${offProv(c)}
  <h3>Xu hướng</h3>
  <div class="row"><span class="lbl">GDP</span>${spark(hist.map(h => h.gdp), 280, 34, '#f2c14e')}</div>
  <div class="row"><span class="lbl">Dân số</span>${spark(hist.map(h => h.pop), 280, 34, '#4fd1a1')}</div>
  <p class="pv">Mọi công trình do dân, doanh nghiệp và các bộ tự xây theo nhu cầu; bạn chỉ đạo qua ngân sách, ưu tiên, nhiệm vụ, thuế và đối ngoại.</p>`;
}

function offProv(c) {
  const off = W.cities.filter(t => t.cid === c.id && !t.on); if (!off.length) return '';
  const ok = E.canFound(W, c) === 'ok';
  return `<h3>Vùng đất chưa lập thành phố</h3>${off.map(t => `<div class="row" style="padding:3px 0"><span class="sp">${t.name} <span class="mut">(${t.area} ô đất)</span></span><button data-a="found" data-id="${t.id}" ${ok ? '' : 'disabled'}>Lập thành phố (150)</button></div>`).join('')}<p class="pv">${ok ? 'Chia 10% dân thành phố lớn nhất sang vùng mới.' : esc(E.canFound(W, c))}</p>`;
}
function pJobs() {
  const c = P;
  const jl = E.jobList(W, c).slice(0, 14), act = jl.filter(j => !j.done && !j.lost);
  const jobsCard = `<div class="card"><b>📋 Tiến độ công việc đã giao</b> <span class="mut" style="font-size:12px">${act.length ? act.length + ' việc đang thi công, trung bình ' + Math.round(act.reduce((s, j) => s + j.pct, 0) / act.length) + '%' : 'không có việc đang làm'}</span>
    ${jl.length ? jl.map(j => `<div class="row" style="flex-wrap:wrap;gap:4px"><span class="lbl" style="width:150px">${j.done ? '✅' : j.lost ? '❌' : '🏗️'} ${esc(j.name)} · ${esc(j.cn)}</span>${bar(j.pct, 100)}<span class="val" style="width:110px">${j.done ? 'xong ngày ' + j.done : j.lost ? 'đã hủy' : j.pct + '% · còn ' + j.left + 'd' + (j.crew ? ' 👷' + j.crew : '')}</span><span class="pv" style="width:100%;margin:0 0 4px">${esc(j.src)}${j.owner ? ' · phụ trách: ' + esc(j.owner) : ''}</span></div>`).join('') : '<p class="mut">Chưa có công trình nhà nước nào. Vào tab Bộ ngành để ban hành chiến lược hoặc chọn việc Khổng Minh đề xuất.</p>'}</div>`;
  return jobsCard;
}
function pMins() {
  const c = P, tot = E.MKEYS.reduce((s, k) => s + c.mins[k].budget, 0);
  const sug = W.sug.map(s => `<div class="card sug"><div class="mut" style="font-size:12px">${esc(s.who)}</div><div>${esc(s.text)}</div><div class="row" style="margin-top:6px"><button class="pri" data-a="sugy" data-id="${s.id}">Chấp nhận</button><button data-a="sugn" data-id="${s.id}">Bỏ qua</button></div></div>`).join('');
  const PR = ['Tạm dừng', 'Bình thường', 'Đẩy nhanh (+12% chi phí)', 'Dốc toàn lực (+30% chi phí, thi công nhanh hơn)'];
  const ms = E.MKEYS.map(k => {
    const m = c.mins[k], d = E.MINS[k];
    return `<div class="card"><div class="row"><b>${d.ic} ${d.n}</b><span class="sp"></span><span class="mut" style="font-size:12px">Quỹ ${fmt(m.fund)}</span></div>
    <div class="pv">Bộ trưởng ${esc(m.minister.name)} · năng lực ${m.minister.skill}/100 ${bar(m.minister.skill, 100, 'b')}</div>
    <div class="row"><span class="lbl">Ngân sách</span><input type="range" min="0" max="35" step="1" value="${Math.round(m.budget * 100)}" data-bud="${k}"><span class="val" id="bv-${k}">${Math.round(m.budget * 100)}%</span></div>
    <div class="row"><span class="lbl">Ưu tiên</span><select data-prio="${k}">${PR.map((p, i) => `<option value="${i}" ${i === m.prio ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
    <div class="row"><span class="lbl">Nhiệm vụ</span><select data-mis="${k}">${d.ms.map((x, i) => `<option value="${i}" ${i === m.mission ? 'selected' : ''}>${x[0]}</option>`).join('')}</select></div>
    ${m.note ? `<div class="pv">Gần nhất: ${esc(m.note)}</div>` : ''}</div>`;
  }).join('');
  const mail = (c.mail || []).slice(-8).reverse().map(x => `<div class="card" style="border-left:3px solid ${x.ok ? 'var(--ok,#4fd1a1)' : '#d9a441'}"><div class="mut" style="font-size:12px">${gdate(x.d)} · gửi ${x.min === 'vp' ? 'Phó Tổng thống' : E.MINS[x.min].n}</div><div>📨 ${esc(x.text)}</div><div class="pv" style="white-space:pre-line">↩️ ${esc(x.reply)}</div></div>`).join('');
  const pendCard = pend ? `<div class="card" style="border:1px solid var(--acc)"><b>📑 Tờ trình chờ duyệt</b> <span class="mut" style="font-size:12px">gửi ${pend.to === 'vp' ? 'Phó Tổng thống' : esc(E.MINS[pend.to].n)}</span><div class="pv" style="white-space:pre-wrap;color:var(--tx,inherit)">${esc(pend.q.text)}</div><div class="pv">Chiến lược gốc: ${esc(pend.tx)}</div><div class="row" style="gap:8px;margin-top:6px"><button class="pri" data-a="approve">✅ Duyệt, thi hành hỏa tốc</button><button data-a="reject">❌ Hủy</button></div></div>` : '';
  const advL = E.vpAdvise(W, c, 'preview');
  const advMenu = `<h3>💡 Việc nên làm — chọn một việc để giao</h3><div class="card">${advL.length ? advL.map((x, i) => `<div class="row" style="gap:8px;align-items:flex-start;margin:6px 0"><div style="flex:1;font-size:13px">${esc(x.text)}</div>${x.act.t === 'menu' ? `<button class="pri" data-a="menu">${menuOpen ? 'Đóng' : 'Giao việc'}</button>` : `<button class="pri" data-do="${i}">✅ Duyệt & tiến hành</button>`}</div>${x.act.t === 'menu' ? (!menuOpen ? '' : `<div style="margin:0 0 8px">${E.KEYB.map(ty => { const b = E.buildCost(W, c, ty); if (!b) return ''; const ok = c.treasury >= b.cost; return `<div class="row" style="gap:6px;font-size:13px;margin:3px 0"><span class="lbl" style="width:150px">${esc(E.B[ty].n)}</span><span class="val" style="width:70px">${fmt(b.cost)}</span><span class="mut" style="flex:1;font-size:12px">tại ${esc(b.city.name)}</span><button class="pri" data-a="build" data-c="${b.city.id}" data-k="${ty}" ${ok ? '' : 'disabled'}>Duyệt xây</button></div>`; }).join('')}</div>`) : (x.act.t === 'orderb' ? (() => { const b = E.buildCost(W, c, x.act.ty); return b ? `<div class="pv" style="margin:0 0 6px">Dự toán: ${fmt(b.cost)} tại ${esc(b.city.name)} (ngân khố còn ${fmt(c.treasury)}).</div>` : ''; })() : '')}`).join('') : '<div class="pv">Phó Tổng thống rà soát thấy tình hình đang ổn, chưa có việc gấp. Anh có thể ghi chiến lược quốc gia bên dưới.</div>'}<div class="pv">Danh sách Phó Tổng thống tự cập nhật theo tình hình đất nước. Bấm "Giao việc" ở việc nào thì ông ấy làm đúng việc đó.</div></div>`;
  const compose = `<h3>🧭 Chiến lược quốc gia</h3><div class="card"><div class="row"><span class="lbl">Gửi tới</span><b>🧑‍💼 Phó Tổng thống ${esc(E.vpOf(c).name)}</b><input type="hidden" id="decTo" value="vp"><span class="mut" style="font-size:12px;margin-left:6px">chỉ cần ghi việc cần làm, tự phân công cho đúng bộ</span></div>
  <textarea id="decTx" rows="4" placeholder="Ghi việc cần làm, ví dụ:&#10;Xây 2 trang trại và 1 bệnh viện, nghiên cứu Đường sắt, tăng quân." style="width:100%;box-sizing:border-box;margin-top:6px;background:#0d1420;color:inherit;border:1px solid var(--line);border-radius:8px;padding:8px;font:inherit;resize:vertical">${esc(decDraft)}</textarea>
  <div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap"><button class="pri" data-a="send">🧭 Ban hành chiến lược</button><span class="mut" style="font-size:12px">Phó Tổng thống nhận việc chung rồi giao đúng bộ; hoặc chọn thẳng một bộ.</span></div>
  <div class="pv">Gợi ý (gửi Phó Tổng thống được nhiều việc một lúc, ví dụ "xây 2 trang trại và 1 chợ, nghiên cứu Đường sắt"): "xây 3 nhà máy" · "tăng ngân sách" · "đặt 20% ngân sách" · "dốc toàn lực" · "nghiên cứu Đường sắt" · "ký thương mại với Arnia" · "nghiên cứu Bom nguyên tử, chính xác" · "sản xuất 5 Tên lửa tầm xa" · "thử nghiệm Pháo binh" · "lập thành phố mới"</div></div>${mail ? '<h3>Hộp thư</h3>' + mail : ''}`;
  const vp = E.vpOf(c), rc = E.vpRec(c), bad = rc.given >= 3 && rc.fail / rc.given > .35;
  const vacant = !!c.vpVac, mk = E.vpMarket(W, c);
  const vpCard = vacant ? `<div class="card" style="border:1px solid #ffb347"><div class="row"><span style="font-size:24px">🪑</span><div class="sp"><b>Chức Phó Tổng thống đang trống</b><div class="pv" style="margin:0">${c.vpHand && c.vpHand.n ? `Có ${c.vpHand.n} việc dở dang của ${esc(c.vpHand.from)}, người mới sẽ tiếp quản.` : ''} Chưa thể ban hành chiến lược hay nhận đề xuất. Hãy tuyển ở Chợ nhân tài bên dưới.</div></div></div></div>`
    : `<div class="card" style="${bad ? 'border:1px solid #ff6b6b' : ''}"><div class="row"><span style="font-size:24px">🧑‍💼</span><div class="sp"><b>Phó Tổng thống ${esc(vp.name)}</b> <span class="mut">· năng lực ${vp.skill}</span><div class="pv" style="margin:0">Mệnh lệnh của Chủ tịch là việc phải làm. Đã nhận ${rc.given} việc, làm được ${rc.done}, không làm được ${rc.fail}${rc.given ? ' (' + Math.round(rc.fail / rc.given * 100) + '% hỏng)' : ''}.${bad ? ' ⚠️ Làm việc kém, nên cân nhắc thay người.' : ''}</div></div>${fireAsk ? '<button class="pri" data-a="fireyes" style="background:#c0392b">Xác nhận sa thải</button><button data-a="fireno">Giữ lại</button>' : '<button data-a="fire">🔥 Sa thải</button>'}</div></div>`;
  const mktCard = mktOpen ? `<div class="card"><div class="row"><b class="sp">🏪 Chợ nhân tài</b><button data-a="mkt">✖ Đóng</button></div><span class="mut" style="font-size:12px">trả càng cao thì càng giỏi, người giỏi có nhiều sáng kiến hay · danh sách đổi mới sau <b>${E.VPEP - W.day % E.VPEP} ngày</b> (mỗi ${E.VPEP} ngày)</span>${mk.map(m => `<div class="row" style="gap:6px;margin:4px 0;font-size:13px"><span class="lbl" style="width:170px">${esc(m.name)}</span><span style="width:96px">${bar(m.skill, 100)}</span><span class="val" style="width:46px">NL ${m.skill}</span><span class="val" style="width:70px">${fmt(m.price)}</span><button class="pri" data-a="hire" data-i="${m.i}" ${vacant && c.treasury >= m.price ? '' : 'disabled'}>Tuyển</button></div>`).join('')}${vacant ? '' : '<div class="pv">Muốn thay người, hãy sa thải Phó Tổng thống hiện tại rồi tuyển ở đây.</div>'}</div>` : `<div class="row" style="margin:4px 0"><button data-a="mkt">🏪 Mở Chợ nhân tài${vacant ? ' (đang cần tuyển)' : ''}</button></div>`;
  const G = c.general, rc2 = k => E.RARS.find(r => r.k === k) || E.RARS[0], rtag = (k, txt) => `<span class="tag" style="background:${rc2(k).col};color:#111">${txt || rc2(k).n}</span>`;
  const cardHtml = c.card ? `<div class="card" style="border:2px solid ${rc2(c.card.rar).col};text-align:center"><div style="font-size:12px" class="mut">${c.card.kind === 'pho' ? '🧑‍💼 Thẻ Phó Tổng thống' : '🎖️ Thẻ Tướng quân sự'}</div><div style="font-size:18px;margin:4px 0"><b>${esc(c.card.name)}</b> ${rtag(c.card.rar)}</div><div>Năng lực <b>${c.card.skill}</b></div><div class="row" style="justify-content:center;gap:6px;margin-top:6px"><button class="pri" data-a="card" data-m="take">${c.card.kind === 'pho' ? 'Bổ nhiệm thay Phó Tổng thống' : 'Nhận làm Tổng tư lệnh'}</button><button data-a="card" data-m="drop">Bỏ thẻ (hoàn một phần)</button></div></div>` : '';
  const genCard = `<div class="card"><div class="row"><b class="sp">🎖️ Tổng tư lệnh quân đội</b></div>${G ? `<div class="row" style="gap:8px"><span style="font-size:24px">⭐</span><div class="sp"><b>${esc(G.name)}</b> ${rtag(G.rar)} · năng lực ${G.skill}<div class="pv" style="margin:0">Điều binh: sức mạnh quân ×${E.genMul(c).toFixed(2)} (gồm cả rèn luyện ${Math.round((c.train || 0) * 100)}%). Lương tháng ${fmt(Math.round(G.skill * 1.2 * E.priceIdx(c)))} từ ngân khố. Quân được rèn thêm mỗi tháng, tướng giỏi rèn nhanh hơn.</div></div><button data-a="fireg">Bãi nhiệm</button></div>` : `<div class="pv">Chưa có tướng. Quân chỉ đạt sức mạnh cơ bản (rèn luyện ${Math.round((c.train || 0) * 100)}%). Mua tướng phẩm cao ở chợ đen hoặc quay thẻ.</div>`}</div>`;
  const bmList = E.blackMarket(W, c);
  const bmCard = bmOpen ? `<div class="card" style="border:1px solid #6b3a8f"><div class="row"><b class="sp">🕶️ Chợ đen</b><button data-a="bm">✖ Đóng</button></div><span class="mut" style="font-size:12px">tướng phẩm cao, giá đắt, trả bằng ngân sách quốc gia · danh sách đổi mới sau <b>${E.VPEP - W.day % E.VPEP} ngày</b></span>${bmList.map(m => `<div class="row" style="gap:6px;margin:4px 0;font-size:13px"><span class="lbl" style="width:140px">${esc(m.name)}</span>${rtag(m.rar.k)}<span class="val" style="width:46px">NL ${m.skill}</span><span class="val" style="width:70px">${fmt(m.price)}</span><button class="pri" data-a="buyg" data-i="${m.i}" ${c.treasury >= m.price ? '' : 'disabled'}>Mua</button></div>`).join('')}
    <h3 style="margin:8px 0 4px">🎰 Quay thẻ</h3><div class="pv">Quay ngẫu nhiên tướng hoặc Phó Tổng thống. Tỉ lệ: Huyền thoại ~3%, Sử thi ~12%, Hiếm ~27%; quay nhiều lần không ra phẩm cao thì tỉ lệ tăng dần. Giá tăng nhẹ mỗi lần quay (đã quay ${c.spins || 0}).</div>
    <div class="row" style="gap:6px;flex-wrap:wrap"><button class="pri" data-a="spin" data-k="tuong" ${c.treasury >= E.spinCost(c, 'tuong') && !c.card ? '' : 'disabled'}>🎖️ Quay tướng (${fmt(E.spinCost(c, 'tuong'))})</button><button class="pri" data-a="spin" data-k="pho" ${c.treasury >= E.spinCost(c, 'pho') && !c.card ? '' : 'disabled'}>🧑‍💼 Quay Phó Tổng thống (${fmt(E.spinCost(c, 'pho'))})</button></div>${cardHtml}</div>` : `<div class="row" style="margin:4px 0"><button data-a="bm">🕶️ Mở Chợ đen & quay thẻ${c.card ? ' (có thẻ chưa xử lý)' : ''}</button></div>`;
  return `${vpCard}${mktCard}${genCard}${bmCard}${pendCard}${advMenu}${compose}<div class="card row"><label><input type="checkbox" data-a="auto" ${c.auto ? 'checked' : ''}> 🤖 Cố vấn tự điều hành (ngân sách, thuế, nhiệm vụ, nghiên cứu như một lãnh đạo AI)</label></div><h3>Góp ý từ các bộ</h3>${sug || '<p class="pv">Chưa có góp ý mới. Các bộ sẽ báo cáo hàng tháng.</p>'}
  <h3>Phân bổ ngân sách</h3>
  <p class="pv" id="budsum">Đã chia <b>${Math.round(tot * 100)}%</b> nguồn thu thuế cho các bộ; phần còn lại vào ngân khố.</p>${ms}`;
}

function pEco() {
  const c = P, T = c.tot;
  const sl = (k, lab, mx) => `<div class="row"><span class="lbl">${lab}</span><input type="range" min="0" max="${mx}" value="${Math.round(c.tax[k] * 100)}" data-tax="${k}"><span class="val" id="tx-${k}">${Math.round(c.tax[k] * 100)}%</span></div>`;
  const pen = c.tax.inc * 60 + c.tax.corp * 25 + c.tax.tariff * 10;
  return `<h3>Thuế & chính sách</h3>${sl('inc', 'Thu nhập', 50)}${sl('corp', 'Doanh nghiệp', 50)}${sl('tariff', 'Thuế nhập khẩu', 50)}
  <p class="pv">Thuế nhẹ → dân hài lòng, doanh nghiệp giữ nhiều vốn để tự xây nhà máy, chợ, trang trại. Thuế nặng → ngân khố đầy nhưng bất mãn và đầu tư tư nhân chậm. Thuế nhập khẩu cao thu thêm tiền nhưng làm giảm khối lượng thương mại. Tác động lên hài lòng: <b>−${pen.toFixed(1)}</b></p>
  <h3>Dòng tiền (mỗi ngày)</h3>
  <table><tr><td>GDP</td><td>${fmt(c.gdp)}</td></tr><tr><td>Thu thuế</td><td class="ok">+${fmt(c.rev)}</td></tr><tr><td>Chia cho các bộ</td><td>−${fmt(c.rev * Math.min(.95, E.MKEYS.reduce((s, k) => s + c.mins[k].budget, 0)))}</td></tr><tr><td>Duy trì quân đội & bộ máy</td><td class="bad">−${fmt(c.upkeep)}</td></tr><tr><td>Xuất khẩu tháng trước</td><td>${fmt(c.mexp)}</td></tr><tr><td>Nhập khẩu tháng trước</td><td>${fmt(c.mimp)}</td></tr></table>
  <h3>Cơ cấu sản xuất</h3>
  <table><tr><td>🌾 Trang trại</td><td>${T.F}</td><td>🏭 Nhà máy</td><td>${T.Fa}</td></tr><tr><td>⛏️ Mỏ</td><td>${T.M}</td><td>🛒 Chợ</td><td>${T.Mk}</td></tr><tr><td>🏠 Nhà ở</td><td>${T.H}</td><td>🛣️ Đường & cảng</td><td>${T.I}</td></tr><tr><td>🎓 Trường</td><td>${T.S}</td><td>🏥 Bệnh viện</td><td>${T.Ho}</td></tr></table>
  <h3>GDP theo thời gian</h3>${spark(c.hist.map(h => h.gdp), 380, 60, '#f2c14e')}`;
}

function pTrade() {
  const c = P, ps = Object.keys(c.trade).map(Number), max = E.maxPartners(c);
  const rows = ps.map(id => { const o = W.countries[id]; return `<tr><td>${cdot(o)}${o.name}</td><td>${fmt(c.vol[id] || 0)}/tuần</td><td>${Math.round(c.rel[id] || 0)}</td><td><button data-a="tcancel" data-o="${id}">Hủy</button></td></tr>`; }).join('');
  const others = W.countries.filter(o => !o.dead && o.id !== c.id && !c.trade[o.id]).sort((a, b) => (c.rel[b.id] || 0) - (c.rel[a.id] || 0)).slice(0, 12);
  const goods = E.GOODS.map(g => { const t = E.target(c, g); return `<tr><td>${E.GNAME[g]}</td><td>${fmt(c[g])}</td><td>${fmt(t)}</td><td class="${c[g] > t * 1.3 ? 'ok' : c[g] < t ? 'bad' : ''}">${c[g] > t * 1.3 ? 'dư — xuất được' : c[g] < t ? 'thiếu — cần nhập' : 'cân bằng'}</td></tr>`; }).join('');
  return `<h3>Hiệp định thương mại (${ps.length}/${max})</h3>
  <p class="pv">Mỗi tuần, hàng dư của nước này tự chảy sang nước thiếu qua tuyến đã ký. Năng lực tuyến phụ thuộc hạ tầng hai nước (bạn: ${Math.round(c.stat.infra)}/100). Nâng hạ tầng để mở thêm đối tác.</p>
  ${ps.length ? `<table><tr><th>Đối tác</th><th>Khối lượng</th><th>Quan hệ</th><th></th></tr>${rows}</table>` : '<p class="mut">Chưa có hiệp định nào.</p>'}
  <div class="card" style="margin-top:8px">Xuất tháng trước <b class="ok">${fmt(c.mexp)}</b> · Nhập <b class="bad">${fmt(c.mimp)}</b> · Thuế nhập khẩu <b>${Math.round(c.tax.tariff * 100)}%</b> (chỉnh ở tab Kinh tế)</div>
  <h3>Kho so với nhu cầu</h3><table><tr><th>Hàng</th><th>Hiện có</th><th>Mục tiêu</th><th>Trạng thái</th></tr>${goods}</table>
  <h3>Mở tuyến mới</h3>
  <table>${others.map(o => `<tr><td>${cdot(o)}${o.name}</td><td class="mut">${E.CONT[o.cont]}</td><td>quan hệ ${Math.round(c.rel[o.id] || 0)}</td><td><button data-a="tsign" data-o="${o.id}" ${(c.rel[o.id] || 0) < 0 ? 'disabled' : ''}>Ký</button></td></tr>`).join('')}</table>`;
}

function pArms() {
  const c = P, T = c.tot, a = E.A(c), N = x => fmt(Math.round(x));
  const bld = `<div class="kpi"><div><small>Xưởng vũ khí</small><b>${T.Ars}</b></div><div><small>Bãi thử</small><b>${T.Rg}</b></div><div><small>Cơ sở vật liệu ĐB</small><b>${T.Mt}</b></div><div><small>Vật liệu đặc biệt</small><b>${N(c.spec || 0)}</b></div></div>
  <p class="pv">Xây các công trình này ở tab Thành phố (nhà nước): xưởng vũ khí để sản xuất, bãi thử để thử và đo sát thương, cơ sở vật liệu đặc biệt để làm nguyên liệu cho vũ khí hạng nặng. <b>Không cần nghiên cứu:</b> đủ cơ sở sản xuất là chế tạo được. Vũ khí càng mạnh càng cần nhiều xưởng vũ khí, mỗi xưởng về sau đắt hơn nhiều, và mỗi lô chế tạo cũng tốn nhiều ngân khố.</p>
  <div class="row" style="flex-wrap:wrap;gap:5px">${['arsenal', 'range', 'matlab'].map(k => `<button data-a="bld" data-ty="${k}">+ ${E.B[k].n} (${k === 'arsenal' ? E.arsCost(c, T.Ars) : E.B[k].cost})</button>`).join('')}</div>`;
  const prog = a.prog ? `<div class="card">🔬 Đang nghiên cứu <b>${E.WP[a.prog.id].n}</b> (${E.DESIGNS[a.prog.design].n})${bar(a.prog.total - a.prog.left, a.prog.total, 'sci')}</div>` : '';
  const prod = a.prod ? `<div class="card">🏭 Dây chuyền: <b>${E.WP[a.prod.id].n}</b> còn ${a.prod.left} lô</div>` : '';
  const bud = E.secBudget(c), used = sx.pd + sx.pr + sx.ps, ks = E.secStats(sx.pd, sx.pr, sx.ps);
  const secCard = c.secret ? `<div class="card" style="border:1px solid #9b59b6">🤫 <b>Vũ khí bí mật của ${esc(c.name)}: ${esc(c.secret.name)}</b><div class="pv" style="margin:0">Chỉ ta biết thông số: sức phá ${Math.round(E.secStats(c.secret.pd, c.secret.pr, c.secret.ps).dmg * 100)}% dân, phá ${Math.round(E.secStats(c.secret.pd, c.secret.pr, c.secret.ps).rad * 100)}% công trình, tàng hình ${Math.round(E.secStats(c.secret.pd, c.secret.pr, c.secret.ps).stealth * 100)}% (khó bị đánh chặn). Các nước khác không biết cho tới khi bị tấn công.</div></div>`
    : `<div class="card" style="border:1px solid #9b59b6"><b>🤫 Thiết kế vũ khí bí mật</b> <span class="mut" style="font-size:12px">mỗi nước tự tạo một loại riêng, các nước khác không biết thông số</span>
    <div class="pv">Cần công nghệ Tên lửa tầm xa, viện nghiên cứu và cơ sở vật liệu đặc biệt. Ngân sách thiết kế <b>${used}/${bud}</b> điểm (xây thêm viện nghiên cứu để tăng).</div>
    <div class="row" style="gap:6px"><span class="lbl">Tên</span><input id="sxName" value="${esc(sx.name)}" placeholder="Đặt tên vũ khí" style="flex:1;min-width:0"></div>
    ${[['pd', 'Sức phá (sát thương dân)'], ['pr', 'Độ lan (phá công trình)'], ['ps', 'Tàng hình (tránh đánh chặn)']].map(([k, n]) => `<div class="row"><span class="lbl" style="width:170px">${n}</span><input type="range" min="${k === 'ps' ? 0 : 1}" max="${bud}" value="${sx[k]}" data-sx="${k}"><span class="val" id="sxv-${k}">${sx[k]}</span></div>`).join('')}
    <div class="pv" id="sxinfo">Dự kiến: giết ${Math.round(ks.dmg * 100)}% dân, phá ${Math.round(ks.rad * 100)}% công trình, tàng hình ${Math.round(ks.stealth * 100)}%. Nghiên cứu ${fmt(ks.rd)} ngân khố, ${ks.days} ngày; mỗi quả ${fmt(ks.t)} ngân khố và ${ks.s} vật liệu đặc biệt.</div>
    <button class="pri" data-a="sxgo" ${used > bud ? 'disabled' : ''}>🤫 Bắt đầu chế tạo bí mật</button></div>`;
  const list = E.WEAPONS.filter(w => w.owner == null || w.owner === c.id).map(w => {
    const have = a.have[w.id], t = a.test[w.id], d = have ? E.DESIGNS[have] : null, fac = E.facOK(c, w), okT = fac === 'ok';
    const u = have ? E.unitCost(c, w) : w.cost, rc = `${N(u.g)} hàng, ${N(u.m)} nguyên liệu${u.s ? ', ' + N(u.s) + ' vật liệu ĐB' : ''}, ${N(u.t)} ngân khố`;
    const stats = w.strat ? (t ? `Đã đo: sát thương ${(t.dmg * 100).toFixed(0)}% dân, phá hủy ${(t.rad * 100).toFixed(0)}% công trình` : 'Sát thương/phá hủy: <b>chưa thử, chưa biết</b>') : w.shield ? (t ? `Đánh chặn đo được ${(t.ic * 100).toFixed(0)}%/lô` : 'Chưa thử') : (t ? `Sức mạnh đo được ${t.pow}` : `Sức mạnh dự kiến ~${w.pow}`);
    let act = '';
    if (!have) act = okT ? Object.keys(E.DESIGNS).map(k => `<button data-a="rd" data-id="${w.id}" data-d="${k}" title="${E.DESIGNS[k].d}">✅ Chọn kiểu ${E.DESIGNS[k].n}</button>`).join('') : `<span class="mut">${fac}</span>`;
    else act = `<button data-a="prod" data-id="${w.id}" data-n="1">🏭 ×1</button><button data-a="prod" data-id="${w.id}" data-n="5">×5</button><button data-a="testw" data-id="${w.id}">💥 Thử</button>`;
    return `<div class="card" style="${okT ? '' : 'opacity:.55'}"><div class="row"><b class="sp">${w.ico} ${w.n} <span class="mut">bậc ${w.tier}</span></b>${have ? `<span class="tag">${d.n}</span> <b>${a.stock[w.id] || 0}</b>` : ''}</div>
    <div class="mut" style="font-size:12px">${stats}${have ? ` · độ tin cậy ${Math.round(E.A(c).test[w.id] ? a.test[w.id].rel * 100 : 50)}%` : ''}</div>
    <div class="mut" style="font-size:12px">Công thức/lô: ${rc}${w.needMt ? ` · cần ${w.needMt} cơ sở vật liệu ĐB` : ''}${have ? '' : ` · cần ${E.wNeed(w)} xưởng vũ khí`}</div>
    <div class="row" style="flex-wrap:wrap;gap:4px;margin-top:4px">${act}</div></div>`;
  }).join('');
  const enemies = W.wars.filter(w => w.a === c.id || w.b === c.id).map(w => W.countries[w.a === c.id ? w.b : w.a]);
  const strikes = enemies.length ? `<h3>Tấn công chiến lược</h3>${enemies.map(e => { const tg = (W.byC[e.id] || []).slice().sort((x, y) => y.pop - x.pop)[0]; return `<div class="card"><b>${cdot(e)}${e.name}</b> <span class="mut">mục tiêu ${tg ? tg.name : '-'}</span><div class="row" style="flex-wrap:wrap;gap:4px">${E.WEAPONS.filter(w => w.strat && (a.stock[w.id] || 0) > 0).map(w => `<button class="bad" data-a="strike" data-id="${w.id}" data-e="${e.id}" data-c="${tg ? tg.id : -1}">${w.ico} Phóng ${w.n} (${a.stock[w.id]})</button>`).join('') || '<span class="mut">chưa có vũ khí chiến lược</span>'}</div></div>`; }).join('')}` : '';
  const race = W.countries.filter(o => !o.dead).sort((x, y) => E.A(y).pub - E.A(x).pub || y.tot.P - x.tot.P).slice(0, 12).map(o => { const oa = E.A(o); return `<tr class="${o.id === c.id ? 'me' : ''}"><td>${cdot(o)}${o.name}</td><td>${oa.pub ? E.WEAPONS.find(w => w.tier === oa.pub && !w.shield).ico + ' bậc ' + oa.pub : '-'}</td><td>${E.hasStrat(o) ? '☢️ có' : '-'}</td></tr>`; }).join('');
  return `<h3>💣 Phát triển vũ khí</h3>${bld}${secCard}${prog}${prod}${list}${strikes}
  <h3>Cuộc đua vũ trang (công khai)</h3><table><tr><th>Nước</th><th>Vũ khí cao nhất đã lộ</th><th>Hạt nhân</th></tr>${race}</table>
  <p class="pv">Một nước chỉ lộ vũ khí khi thử nghiệm hoặc sử dụng. Hai bên cùng có vũ khí hạt nhân thì ít dám tuyên chiến (răn đe). Dùng bom hạt nhân khiến cả thế giới quay lưng.</p>
  <div class="row"><button data-a="rangeview">💥 Xem bãi thử</button></div>`;
}
function warDetail(w, c, o) {
  const me = w.a === c.id ? 'a' : 'b', fr = w.fr || [], rep = w.rep || [], ls = w.loss ? w.loss[me] : { tr: 0, wp: {} }, lo = w.loss ? w.loss[me === 'a' ? 'b' : 'a'] : { tr: 0, wp: {} };
  const cur = E.stratOf(c), wl = x => Object.keys(x.wp).map(id => `${x.wp[id]} ${E.WP[id].n}`).join(', ') || 'chưa mất';
  const strat = `<div class="row" style="flex-wrap:wrap;gap:4px;margin-top:6px"><span class="lbl">Chiến lược</span>${Object.keys(E.STRAT).map(k => `<button data-a="wstrat" data-k="${k}" class="${E.STRAT[k] === cur ? 'pri' : ''}" title="${E.STRAT[k].d}">${E.STRAT[k].ico} ${E.STRAT[k].n}</button>`).join('')}</div><div class="pv" style="margin:2px 0">${cur.d} Quân dã chiến ${fmt(c.troops * E.fieldShare(c))}, đồn trú các thành phố ${fmt(c.troops * (1 - E.fieldShare(c)))}.</div>`;
  const nv = w.sea ? `<div class="row" style="gap:6px"><span class="lbl" style="width:150px">🌊 Mặt trận biển</span>${bar((me === 'a' ? w.sea.p : -w.sea.p) + 1, 2, (me === 'a' ? w.sea.p : -w.sea.p) >= 0 ? '' : 'r')}<span class="val">${(me === 'a' ? w.sea.p : -w.sea.p) >= 0 ? 'ta làm chủ' : 'địch làm chủ'}</span></div><div class="pv" style="margin:0 0 4px;font-size:12px">Chỉ tàu chiến và tàu ngầm giao chiến ở biển (bộ binh, xe tăng, máy bay không tham gia). Làm chủ biển giúp cộng tới 12% sức mạnh trên các mặt trận đất liền.</div>` : '';
  const rows = fr.length ? fr.map(f => { const t = W.cities[f.tid], mineAtt = f.att === me, p = Math.max(0, f.prog); return `<div class="row" style="gap:6px"><span class="lbl" style="width:150px">${mineAtt ? '🗡️ Ta đánh' : '🛡️ Giữ'} ${esc(t.name)}</span>${bar(p, 1, mineAtt ? '' : 'r')}<span class="val">${Math.round(p * 100)}%</span></div>`; }).join('') : '<div class="pv" style="margin:2px 0">Chưa có mặt trận nào đang giao tranh.</div>';
  const reps = rep.slice(0, 5).map(x => `<div class="pv" style="margin:1px 0;font-size:12px">Ngày ${x.d}: ${esc(x.t)}</div>`).join('');
  return `${strat}<div style="margin-top:6px"><b>Mặt trận</b>${nv}${rows}</div><div class="pv" style="margin:4px 0">Ta đã mất ${fmt(ls.tr)} quân (${wl(ls)}). Địch mất ${fmt(lo.tr)} quân (${wl(lo)}). Vũ khí mất là mất thật, muốn bù phải sản xuất lại; thiếu ngân khố thì quân thiếu đạn, đánh yếu hẳn.</div>${reps ? `<b>Diễn biến</b>${reps}` : ''}`;
}
function pBattle() {
  const c = P, wars = W.wars.filter(w => w.a === c.id || w.b === c.id), v = E.vpOf(c);
  const mh = c.tot.Mh || 0, hosp = `<div class="card"><div class="row"><b class="sp">🏥 Bệnh viện quân y: ${mh}</b><button data-a="bld" data-ty="milhosp">+ Xây (${E.B.milhosp.cost})</button></div><div class="pv" style="margin:3px 0">Cứu ${Math.round(Math.min(.55, .12 * mh) * 100)}% thương binh sau mỗi trận trở về hàng ngũ. Mỗi bệnh viện +12%, tối đa 55%.</div></div>`;
  const cmd = `<div class="card"><div class="row"><b class="sp">🧭 Giao Phó Tổng thống chỉ huy</b><button data-a="vpcmd" class="${c.vpCmd ? 'pri' : ''}">${c.vpCmd ? '✅ Đang giao' : 'Giao cho ' + esc(v.name)}</button></div><div class="pv" style="margin:3px 0">${c.vpCmd ? `${esc(v.name)} (năng lực ${v.skill}) theo dõi tương quan lực lượng mỗi 30 ngày, tự đổi chiến lược tấn công, cân bằng hay phòng thủ, và tự đặt chế tạo bù vũ khí đã mất. Thiếu ngân sách ông ấy sẽ báo anh. Người giỏi ít sai hơn.` : 'Tắt: anh tự chọn chiến lược cho từng cuộc chiến. Bật: Phó Tổng thống lo phần chiến thuật.'}</div></div>`;
  if (!wars.length) {
    const nb = Object.keys(W.adj[c.id]).map(Number).map(i => W.countries[i]).filter(o => !o.dead);
    return `<h3>💥 Giao tranh</h3>${cmd}${hosp}<div class="card"><div class="pv">Hiện không có chiến tranh. Chọn một nước láng giềng để xâm chiếm (bấm hai lần để xác nhận):</div>${nb.map(o => `<div class="row"><span class="sp">${cdot(o)}${o.name} <span class="mut">${E.intelOk(W, c, o) ? 'sức mạnh ' + fmt(E.power(o, false)) : '❓'}</span></span><button data-a="war" data-o="${o.id}">${warAsk === o.id ? '⚠️ Xác nhận đánh!' : '🗡️ Tuyên chiến'}</button></div>`).join('') || '<div class="pv">Không có nước láng giềng.</div>'}</div>`;
  }
  return `<h3>💥 Giao tranh</h3>${cmd}${hosp}` + wars.map(w => {
    const o = W.countries[w.a === c.id ? w.b : w.a], sc = w.a === c.id ? w.score : -w.score;
    return `<div class="card"><div class="row"><b>⚔️ ${cdot(o)}${o.name}</b><span class="sp"></span><button data-a="rangeview" style="display:none"></button><button data-a="armyview" data-o="${o.id}">👁️ Xem trận</button><button data-a="peace" data-o="${o.id}">Hòa đàm</button></div><div class="pv">Quân địch ${fmt(o.troops)} · lực lượng ${fmt(E.power(o, true))} vs ta ${fmt(E.power(c, false))}</div><div class="row"><span class="lbl">Thế trận</span>${bar(sc + 2, 4, sc >= 0 ? '' : 'r')}<span class="val">${sc >= 0 ? '+' : ''}${sc.toFixed(1)}</span></div>${warDetail(w, c, o)}</div>`;
  }).join('');
}
function pMil() {
  const c = P, T = c.tot, cap = T.P * .03 + T.Ba * 15;
  const wars = W.wars.filter(w => w.a === c.id || w.b === c.id).map(w => {
    const o = W.countries[w.a === c.id ? w.b : w.a], sc = w.a === c.id ? w.score : -w.score;
    return `<div class="card"><div class="row"><b>⚔️ ${cdot(o)}${o.name}</b><span class="sp"></span><button data-a="peace" data-o="${o.id}">Hòa đàm</button></div><div class="pv">Quân địch ${fmt(o.troops)} · lực lượng ${fmt(E.power(o, true))} vs ta ${fmt(E.power(c, false))}${c.repairOwed > 1 ? ` · công trình hư hỏng chờ sửa ${fmt(c.repairOwed)} (trừ dần vào ngân khố)` : ''}</div><div class="row"><span class="lbl">Thế trận</span>${bar(sc + 2, 4, sc >= 0 ? '' : 'r')}<span class="val">${sc >= 0 ? '+' : ''}${sc.toFixed(1)}</span></div>${warDetail(w, c, o)}</div>`;
  }).join('');
  const nb = Object.keys(W.adj[c.id]).map(Number).map(i => W.countries[i]).filter(o => !o.dead);
  return `<h3>Lực lượng</h3>
  <div class="kpi"><div><small>Quân số</small><b>${fmt(c.troops)}</b></div><div><small>Trần quân số</small><b>${fmt(cap)}</b></div><div><small>Sức mạnh</small><b>${fmt(E.power(c, false))}</b></div></div>
  <div class="card"><div class="row"><span class="lbl">Nuôi quân</span><input type="range" min="0" max="100" step="5" value="${Math.round((c.draft == null ? 1 : c.draft) * 100)}" data-draft="1"><span class="val" id="dv">${Math.round((c.draft == null ? 1 : c.draft) * 100)}%</span></div>
  ${c === P || W.god ? (() => { const m = E.mobPreview(W, c); return `<div class="row" style="gap:8px;margin-top:6px;flex-wrap:wrap">${[10, 50, 100].map(n => `<button data-a="rec" data-n="${n}">🪖 Tuyển ${n}</button>`).join('')}<button class="pri" data-a="mob" ${m.n < 1 || m.wait ? 'disabled' : ''}>📣 Tổng động viên</button><span class="pv" style="margin:0">${m.wait ? `nghỉ ${m.wait} ngày` : m.n < 1 ? 'đã chạm trần hoặc thiếu tiền' : `tuyển ngay +${m.n} quân, chi ${fmt(m.cost)} (giá gấp 4)`}</span></div>`; })() : ''}
  <div class="pv">Mức quân số muốn nuôi so với trần (${fmt(cap)}). Càng cao càng tốn quỹ Bộ Quốc phòng và ngân khố duy trì; kéo xuống để giải ngũ bớt.</div>
  <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${(() => { const a = E.army(c), nm = { inf: '🪖 Bộ binh', art: '💣 Pháo binh', tank: '🛡️ Xe tăng', air: '✈️ Không quân', msl: '🚀 Tên lửa', ship: '🚢 Tàu chiến', sub: '🌊 Tàu ngầm', jet: '🛩️ Máy bay chiến đấu', uav: '🛸 UAV' }; return Object.keys(nm).map(k => `<span class="tag" style="opacity:${a[k] ? 1 : .4}">${nm[k]} ${fmt(a[k])}</span>`).join(''); })()}</div>
  <div class="pv">Bộ binh và kỵ binh nuôi từ quân số (kỵ binh cần công nghệ Luyện thép); pháo binh, xe tăng, không quân, tên lửa là vũ khí chế tạo ở tab 💣 Vũ khí.</div></div>
  <p class="pv">Quân số do Bộ Quốc phòng tuyển từ quỹ; doanh trại nâng trần. Duy trì tốn ${fmt(c.upkeep)}/ngày (cả bộ máy). Công nghệ quân sự và nhiệm vụ "Tinh binh" tăng sức mạnh; ổn định xã hội thấp làm yếu quân.</p>
  <h3>Chiến tranh</h3>${wars || '<p class="mut">Đang hòa bình.</p>'}
  <h3>Láng giềng đất liền</h3>
  ${nb.length ? `<table><tr><th>Nước</th><th>Sức mạnh</th><th>Quan hệ</th><th></th></tr>${nb.map(o => `<tr><td>${cdot(o)}${o.name}</td><td class="${E.intelOk(W, c, o) ? (E.power(o, false) > E.power(c, false) ? 'bad' : 'ok') : 'mut'}">${E.intelOk(W, c, o) ? fmt(E.power(o, false)) : '❓ ' + E.vagueMil(W, c, o)}</td><td>${Math.round(c.rel[o.id] || 0)}</td><td>${E.atWar(W, c.id, o.id) ? '<span class="tag">đang chiến</span>' : `<button class="dng" data-a="war" data-o="${o.id}">${warAsk === o.id ? '⚠️ Xác nhận đánh!' : 'Tuyên chiến'}</button>`}</td></tr>`).join('')}</table>` : '<p class="mut">Không có láng giềng đất liền.</p>'}`;
}

function pSci() {
  const c = P, cur = c.tech.cur && E.TECH[c.tech.cur];
  const br = {}; E.TECHS.forEach(t => (br[t.br] = br[t.br] || []).push(t));
  return `<h3>Nghiên cứu</h3>
  <div class="card"><div>Tốc độ: <b>${c.sciRate ? c.sciRate.toFixed(1) : 0}</b> điểm/ngày · điểm đã dành: ${fmt(c.tech.prog)}</div>
  ${cur ? `<div style="margin-top:4px">Đang làm: <b>${cur.n}</b> ${bar(c.tech.prog, cur.cost, 'b')} <span class="pv">${fmt(c.tech.prog)}/${fmt(cur.cost)} — còn ≈ ${Math.max(0, Math.ceil((cur.cost - c.tech.prog) / Math.max(.1, c.sciRate)))} ngày</span></div>` : '<div class="bad">Chưa chọn hướng nghiên cứu — điểm vẫn được tích lũy.</div>'}</div>
  <p class="pv">Viện nghiên cứu (Bộ Khoa học), dân trí và dân số đều tăng điểm khoa học.</p>
  ${Object.keys(br).map(b => `<h3>${b}</h3>${br[b].map(t => {
    const have = c.tech.have[t.id], can = !have && t.req.every(q => c.tech.have[q]), isCur = c.tech.cur === t.id;
    const fx = Object.entries(t.fx).map(([k, v]) => ({ farm: 'nông', mine: 'mỏ', factory: 'nhà máy', sci: 'khoa học', health: 'sức khỏe', edu: 'dân trí', trade: 'thương mại', taxEff: 'thu thuế', mil: 'quân sự', build: 'tốc độ xây', popGrow: 'sinh sản' }[k] || k) + ' +' + (v < 1 ? Math.round(v * 100) + '%' : v)).join(', ');
    const fi = W.techFirst[t.id] != null ? ` · đầu tiên: ${cname(W.techFirst[t.id])}` : '';
    return `<div class="card row" style="${have ? 'opacity:.6' : ''}"><div class="sp"><b>${t.n}</b> <span class="mut">(${fmt(t.cost)} điểm)</span><br><span class="pv">${fx}${t.req.length ? ' · cần: ' + t.req.map(q => E.TECH[q].n).join(', ') : ''}${fi}</span></div>${have ? '<span class="ok">✔ Đã có</span>' : isCur ? '<span class="acc">Đang làm</span>' : can ? `<button data-a="tech" data-id="${t.id}">Nghiên cứu</button>` : '<span class="mut">🔒</span>'}</div>`;
  }).join('')}`).join('')}`;
}

function relCls(r) { return r > 15 ? '' : r < -15 ? 'r' : 'w'; }
function pDip() {
  const c = P; let h = `<p class="pv">Quan hệ tốt khi giao thương và cùng hiếu hòa; xấu đi theo thời gian với láng giềng hiếu chiến. Bộ Ngoại giao âm thầm cải thiện quan hệ bằng quỹ của mình.</p>`;
  E.CONT.forEach((cn, k) => {
    const cs = W.countries.filter(o => o.cont === k && !o.dead && o.id !== c.id);
    if (!cs.length) return; h += `<h3>${cn}</h3>`;
    h += cs.map(o => { const r = c.rel[o.id] || 0, war = E.atWar(W, c.id, o.id), nb = W.adj[c.id][o.id];
      return `<div class="card"><div class="row"><b>${cdot(o)}${o.name}</b> ${nb ? '<span class="tag">láng giềng</span>' : ''}${c.trade[o.id] ? '<span class="tag">🤝 thương mại</span>' : ''}${war ? '<span class="tag" style="color:var(--bad)">⚔️ chiến tranh</span>' : ''}<span class="sp"></span><span class="mut" style="font-size:12px">LĐ trí tuệ ${o.leader.iq}</span></div>
      <div class="row"><span class="lbl">Quan hệ</span>${bar(r + 100, 200, relCls(r))}<span class="val">${Math.round(r)}</span></div>
      <div class="pv">${E.ecoOk(W, c, o) ? `💼 GDP ${fmt(o.gdp * 365)}/năm · ngân khố ${fmt(o.treasury)}` : '💼 Kinh tế: chưa nắm rõ (ký thương mại hoặc cử tình báo để biết)'}<br>${E.intelOk(W, c, o) ? `🪖 Quân ${fmt(o.troops)} · sức mạnh ${fmt(E.power(o, false))}` : `🪖 Quân sự: ❓ ${E.vagueMil(W, c, o)}`}</div>
      <div class="row"><button data-a="gift" data-o="${o.id}">🎁 Tặng 100</button>${E.intelOk(W, c, o) ? '' : `<button data-a="spy" data-o="${o.id}">🕵️ Cử tình báo (${E.SPY_COST})</button>`}${c.trade[o.id] ? `<button data-a="tcancel" data-o="${o.id}">Hủy thương mại</button>` : `<button data-a="tsign" data-o="${o.id}">Ký thương mại</button>`}${war ? `<button data-a="peace" data-o="${o.id}">Hòa đàm</button>` : ''}</div></div>`; }).join('');
  });
  return h;
}

function pWorld() {
  const al = W.countries.filter(c => !c.dead);
  const keys = { gdp: c => E.ecoOk(W, P, c) ? c.gdp : 0, pop: c => c.tot.P, mil: c => E.intelOk(W, P, c) ? E.power(c, false) : 0, tech: c => Object.keys(c.tech.have).length, iq: c => c.leader.iq, nc: c => c.tot.nc };
  al.sort((a, b) => keys[sortK](b) - keys[sortK](a));
  const th = (k, n) => `<th><a href="#" data-a="sort" data-k="${k}" style="color:${sortK === k ? 'var(--acc)' : 'inherit'}">${n}</a></th>`;
  const wp = al.reduce((s, c) => s + c.tot.P, 0);
  const ev = W.ev, last = ev && ev.hist.length ? ev.hist[ev.hist.length - 1] : null, yrOf = d => Math.floor(d / 365) + 1;
  const wcMonths = ev && ev.open ? Math.max(0, Math.round((ev.next - 365 - W.day) / 30)) : 0;
  const wc = ev ? `<div class="card"><b>🏆 World Cup</b> · kỳ tới: <b>năm ${yrOf(ev.next)}</b> · ${ev.open ? `<b class="ok">đang mở đấu thầu</b>, đóng sau ${wcMonths} tháng (${Object.keys(ev.bids || {}).length} hồ sơ)` : ev.host != null ? `chủ nhà: <b>${esc(W.countries[ev.host].name)}</b>` : 'chưa mở đấu thầu'}
    <div class="pv">Điều kiện nộp thầu: ${E.wcReq(P).map(x => `${x[1] ? '✅' : '❌'} ${esc(x[0])}`).join(' · ')}</div>
    ${ev.open && E.wcOK(P) ? `<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><span class="mut" style="font-size:12px">${ev.bids[P.id] ? `Hồ sơ của ta: <b>${fmt(ev.bids[P.id])}</b>. Đổi giá:` : 'Nộp giá thầu:'}</span>${[2, 5, 10, 20].map(p => `<button data-a="wcbid" data-p="${p}">${p}% ngân khố (${fmt(P.treasury * p / 100)})</button>`).join('')}</div><div class="pv">Điểm thắng thầu = giá thầu + sân vận động + sân bay + hạ tầng + quy mô dân số. Thắng: trả giá thầu, thu tiền du khách, GDP +10% trong 1 năm. Thua: được hoàn tiền.</div>` : ''}
    ${ev.last && ev.host != null ? `<div class="pv">Kết quả thầu: ${ev.last.rank.map((r, k) => `${k ? '' : '🥇 '}${esc(W.countries[r.id].name)} (thầu ${fmt(r.bid)}, điểm ${fmt(r.s)})`).join(' › ')}</div>` : ''}
    ${last ? `<div class="pv">Lần gần nhất (năm ${last.y}): ${esc(W.countries[last.host].name)} đăng cai${last.bid ? ` (thầu ${fmt(last.bid)}, thu ${fmt(last.gain)})` : ''}, ${esc(W.countries[last.win].name)} vô địch.</div>` : ''}</div>` : '';
  return `${wc}<div class="card">Còn <b>${al.length}</b>/24 quốc gia · dân số thế giới <b>${fmt(wp)}</b> · chiến tranh <b>${W.wars.length}</b> · ngày <b>${Math.floor(W.day)}</b></div>
  <table><tr><th>Quốc gia</th>${th('gdp', 'GDP/năm')}${th('pop', 'Dân số')}${th('mil', 'Quân')}${th('tech', 'CN')}${th('iq', 'Trí tuệ LĐ')}${th('nc', 'TP')}</tr>
  ${al.map((c, i) => `<tr class="click ${c.id === W.player ? 'me' : ''}" data-a="city" data-id="${c.cap}"><td>${i + 1}. ${cdot(c)}${c.name}</td><td>${E.ecoOk(W, P, c) ? fmt(c.gdp * 365) : '❓'}</td><td>${fmt(c.tot.P)}</td><td>${E.intelOk(W, P, c) ? fmt(c.troops) : '❓'}</td><td>${Object.keys(c.tech.have).length}</td><td>${c.leader.iq}</td><td>${c.tot.nc}</td></tr>`).join('')}</table>
  <p class="pv">Tất cả bắt đầu cùng nguồn lực; khác biệt đến từ trí tuệ và tham vọng của người đứng đầu, năng lực các bộ trưởng và quyết định của từng nước.</p>`;
}

function pCity() {
  if (sel < 0) return '<p class="mut">Nhấp một thành phố trên bản đồ (hoặc trong danh sách) để xem.</p>';
  const t = W.cities[sel], o = W.countries[t.cid], mine = t.cid === P.id;
  if (!t.on) return `<h3>${t.name} <span class="tag">${cdot(o)}${o.name}</span></h3><p class="mut">Vùng đất chưa có thành phố (${t.area} ô).</p>${mine ? offProv(o) : ''}`;
  const cap = E.hcap(o, t);
  let h = `<h3>${t.id === o.cap ? '⭐ ' : ''}${t.name} <span class="tag">${cdot(o)}${o.name}</span></h3>
  <div class="kpi"><div><small>Dân số</small><b>${fmt(t.pop)}</b></div><div><small>Sức chứa nhà ở</small><b>${fmt(cap)}</b></div><div><small>Vốn tư nhân</small><b>${fmt(t.wealth)}</b></div></div>`;
  h += `<h3>Công trình</h3><table>${E.BKEYS.map(k => `<tr><td>${E.B[k].n} ${E.B[k].priv ? '<span class="tag">tư nhân</span>' : '<span class="tag">nhà nước</span>'}</td><td><b>${t.b[k]}</b></td><td>${mine ? `<button data-a="build" data-c="${t.id}" data-k="${k}" ${P.treasury < E.bcost(t, k) ? 'disabled' : ''}>Xây ${fmt(E.bcost(t, k))}</button>` : ''}</td></tr>`).join('')}</table>`;
  h += `<h3>Đang thi công (theo thời gian thật của game)</h3>`;
  h += t.q.length ? t.q.map((q, qi) => { const tot = q.fin - q.from, left = Math.max(0, q.fin - W.day), mine = t.cid === P.id && q.pub, can = mine && (q.crew || 0) < 4 && left > 1; return `<div class="row" style="flex-wrap:wrap"><span class="lbl" style="width:130px">${E.B[q.ty].n} ${q.pub ? '🏛️' : '🏗️'}${q.urg ? '⚡' : ''}</span>${bar(tot - left, tot)}<span class="val" style="width:98px">${Math.round((tot - left) / Math.max(1, tot) * 100)}% · còn ${Math.ceil(left)}d</span>${mine ? `<button data-a="crew" data-c="${t.id}" data-i="${qi}" ${can ? '' : 'disabled'} style="margin-left:6px">👷 ${q.crew || 0}/4${can ? ' +' + fmt(E.crewCost(t, q)) : ''}</button>` : ''}</div>`; }).join('') : '<p class="mut">Không có công trình nào.</p>';
  if (mine) h += `<p class="pv">Dân và doanh nghiệp tự xây theo nhu cầu (🏗️). Bạn có thể ra lệnh xây thêm từ ngân khố (🏛️).</p>`;
  else h += `<p class="pv">Thành phố nước ngoài — chỉ xem. Dùng tab Ngoại giao để giao thiệp.</p>`;
  return h;
}

function pLog() {
  const L = W.log.slice().reverse().filter(l => !logOnly || l.imp || l.c === P.id).slice(0, 120);
  return `<div class="row"><label><input type="checkbox" data-a="logf" ${logOnly ? 'checked' : ''}> Chỉ việc liên quan tôi</label></div>
  ${L.map(l => `<div class="pv" style="padding:3px 0;border-bottom:1px solid #fff1"><span class="acc">${gdate(l.d)}</span> ${esc(l.t)}</div>`).join('') || '<p class="mut">Chưa có gì.</p>'}`;
}

/* ───────── Tương tác bảng điều khiển ───────── */
const msg = r => { if (r !== 'ok') toast(r); };
$('#panel').addEventListener('click', ev => {
  const dob = ev.target.closest('[data-do]'); if (dob) { lastInput = 0; const r = E.doAdvice(W, P, +dob.dataset.do); toast(r === 'ok' ? 'Đã giao việc cho Phó Tổng thống.' : r); renderPanel(true); return; }
  const b = ev.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, d = b.dataset; ev.preventDefault();
  lastInput = 0;
  if (a === 'city') { sel = +d.id; setTab('ct'); return; }
  if (a === 'sugy') E.answerSug(W, +d.id, true); else if (a === 'sugn') E.answerSug(W, +d.id, false);
  else if (a === 'tsign') { const o = W.countries[+d.o], br = E.tradeBrief(W, P, o), li = (arr, f) => arr.map(x => f(x)).join('');
    showModal(`<h2>📜 Hiệp định thương mại với ${esc(o.name)}</h2><p class="pv">Đọc kỹ trước khi ký.</p>
    <h3>Điều kiện cần</h3>${li(br.need, x => `<div class="pv">${x.ok ? '✅' : '❌'} ${esc(x.t)}</div>`)}
    <h3>Ta được</h3>${li(br.gain, x => `<div class="pv">➕ ${esc(x)}</div>`)}
    <h3>Ta mất / phải chịu</h3>${li(br.loss, x => `<div class="pv">➖ ${esc(x)}</div>`)}
    <div class="row" style="gap:8px;margin-top:10px"><button class="pri" id="trYes" ${br.can ? '' : 'disabled'}>✍️ Ký hiệp định</button><button id="trNo">Chưa ký</button></div>`);
    $('#trNo').onclick = hideModal; $('#trYes').onclick = () => { hideModal(); msg(E.signTrade(W, P, o)); renderPanel(true); }; return; }
  else if (a === 'tcancel') E.cancelTrade(W, P, W.countries[+d.o]);
  else if (a === 'wcbid') { const r = E.bidWC(W, P, P.treasury * (+d.p) / 100); msg(r); if (r === 'ok') toast('Đã nộp giá thầu đăng cai World Cup.'); }
  else if (a === 'spy') msg(E.spy(W, P, W.countries[+d.o]));
  else if (a === 'gift') msg(E.gift(W, P, W.countries[+d.o]));
  else if (a === 'vpcmd') { P.vpCmd = !P.vpCmd; if (P.vpCmd) P.vpCmdAt = -99; renderPanel(true); }
  else if (a === 'armyview') { setView('army'); }
  else if (a === 'wstrat') { P.wstrat = d.k; renderPanel(true); }
  else if (a === 'peace') msg(E.proposePeace(W, P, W.countries[+d.o]));
  else if (a === 'war') { if (warAsk === +d.o) { warAsk = -1; msg(E.declareWar(W, P, W.countries[+d.o])); } else { warAsk = +d.o; toast(`Bấm lần nữa để xác nhận tuyên chiến với ${cname(+d.o)} (thương mại đứt, dân bất mãn hơn).`); } renderPanel(true); }
  else if (a === 'tech') msg(E.setResearch(P, d.id));
  else if (a === 'build') { const t0 = P.treasury, r = E.orderBuildNow(W, P, W.cities[+d.c], d.k); if (r === 'ok') toast('Đã khởi công hỏa tốc.' + spent(t0)); else msg(r); }
  else if (a === 'sort') sortK = d.k;
  else if (a === 'god') { msg(E.godPower(W, P.id, d.w)); vbSig = ''; }
  else if (a === 'send' && P.vpVac) { toast('Chưa có Phó Tổng thống. Hãy tuyển ở Chợ nhân tài.'); }
  else if (a === 'send') { const to = $('#decTo').value, tx = $('#decTx').value.trim(); decTo = to; if (!tx) { toast('Hãy ghi nội dung chiến lược quốc gia.'); } else { const q = E.quote(W, P, to, tx); if (!q) { const r = E.decree(W, P, to, tx); decDraft = ''; toast(r.reply.split(String.fromCharCode(10))[0]); } else { pend = { to, tx, q }; decDraft = tx; } renderPanel(true); } }
  else if (a === 'menu') { menuOpen = !menuOpen; renderPanel(true); }
  else if (a === 'sxgo') { sx.name = ($('#sxName') || {}).value || sx.name; const t0 = P.treasury, r = E.designSecret(W, P, sx.name, sx.pd, sx.pr, sx.ps); if (r === 'ok') toast('Đã khởi động dự án vũ khí bí mật.' + spent(t0)); else msg(r); renderPanel(true); }
  else if (a === 'bm') { bmOpen = !bmOpen; renderPanel(true); }
  else if (a === 'buyg') { const t0 = P.treasury, r = E.buyGeneral(W, P, +d.i); r === 'ok' ? toast('Đã mua tướng.' + spent(t0)) : msg(r); renderPanel(true); }
  else if (a === 'spin') { const t0 = P.treasury, r = E.spinCard(W, P, d.k); r === 'ok' ? toast('Đã quay được một thẻ.' + spent(t0)) : msg(r); renderPanel(true); }
  else if (a === 'card') { const r = d.m === 'take' ? E.takeCard(W, P) : E.dropCard(W, P); if (r !== 'ok') msg(r); renderPanel(true); }
  else if (a === 'fireg') { E.dismissGeneral(P); toast('Đã bãi nhiệm tướng.'); renderPanel(true); }
  else if (a === 'mkt') { mktOpen = !mktOpen; renderPanel(true); }
  else if (a === 'hire') { const t0 = P.treasury, r = E.hireVP(W, P, +d.i); if (r === 'ok') { mktOpen = false; toast('Đã bổ nhiệm Phó Tổng thống mới.' + spent(t0)); } else msg(r); renderPanel(true); }
  else if (a === 'fire') { fireAsk = true; renderPanel(true); }
  else if (a === 'fireno') { fireAsk = false; renderPanel(true); }
  else if (a === 'fireyes') { fireAsk = false; E.fireVP(W, P); mktOpen = true; toast('Đã sa thải Phó Tổng thống. Hãy tuyển người mới ở Chợ nhân tài.'); renderPanel(true); }
  else if (a === 'crew') { const t0 = P.treasury, r = E.addCrew(W, P, W.cities[+d.c], +d.i); if (r === 'ok') toast('Đã thêm đội nhân công, công trình xong sớm hơn.' + spent(t0)); else msg(r); renderPanel(true); }
  else if (a === 'rec') { const t0 = P.treasury, r = E.recruit(W, P, +d.n); if (r === 'ok') toast(`Đã tuyển thêm quân.` + spent(t0)); else msg(r); renderPanel(true); }
  else if (a === 'mob') { const t0 = P.treasury, r = E.mobilize(W, P); if (r === 'ok') toast('Tổng động viên thành công.' + spent(t0)); else msg(r); renderPanel(true); }
  else if (a === 'approve' && pend) { const t0 = P.treasury, r = E.decree(W, P, pend.to, pend.tx); pend = null; decDraft = ''; toast(r.reply.split(String.fromCharCode(10))[0] + spent(t0) + ' Theo dõi tiến độ ở mục 📋 Tiến độ công việc.'); renderPanel(true); }
  else if (a === 'reject') { pend = null; renderPanel(true); }
  else if (a === 'advise') { renderPanel(true); }
  else if (a === 'rd') msg(E.startRD(W, P, d.id, d.d));
  else if (a === 'prod') msg(E.orderProd(W, P, d.id, +d.n));
  else if (a === 'testw') { const r = E.testWeapon(W, P, d.id); msg(r); if (r === 'ok') { rangeAnim = { t0: performance.now() / 1000 }; setView('range'); } }
  else if (a === 'strike') msg(E.strike(W, P, W.countries[+d.e], d.id, +d.c));
  else if (a === 'bld') { const t = W.cities[sel] && W.cities[sel].cid === P.id && W.cities[sel].on ? W.cities[sel] : W.byC[P.id][0]; const t0 = P.treasury, r = E.orderBuildNow(W, P, t, d.ty); if (r === 'ok') toast('Đã khởi công hỏa tốc.' + spent(t0)); else msg(r); }
  else if (a === 'rangeview') setView('range');
  else if (a === 'found') msg(E.foundCity(W, P, W.cities[+d.id]));
  else if (a === 'logf') logOnly = b.checked;
  else if (a === 'auto') { P.auto = b.checked; toast(P.auto ? 'Cố vấn đang điều hành thay bạn (bạn vẫn đổi được mọi thứ).' : 'Bạn tự điều hành.'); }
  renderTabs(); renderPanel(true);
});
$('#panel').addEventListener('input', ev => { if (ev.target.id === 'decTx') decDraft = ev.target.value;
  lastInput = Date.now(); const e = ev.target;
  if (e.dataset.sx) { sx[e.dataset.sx] = +e.value; const nm = $('#sxName'); if (nm) sx.name = nm.value; renderPanel(true); return; }
  if (e.dataset.draft) { E.setDraft(P, +e.value / 100); const s = $('#dv'); if (s) s.textContent = Math.round(+e.value) + '%'; return; }
  if (e.dataset.bud) { E.setBudget(P, e.dataset.bud, +e.value / 100); E.MKEYS.forEach(k => { const s = $('#bv-' + k); if (s) s.textContent = Math.round(P.mins[k].budget * 100) + '%'; const r = document.querySelector(`[data-bud="${k}"]`); if (r && r !== e) r.value = Math.round(P.mins[k].budget * 100); }); const bs = $('#budsum'); if (bs) bs.innerHTML = `Đã chia <b>${Math.round(E.MKEYS.reduce((s, k) => s + P.mins[k].budget, 0) * 100)}%</b> nguồn thu thuế cho các bộ; phần còn lại vào ngân khố.`; }
  else if (e.dataset.tax) { P.tax[e.dataset.tax] = +e.value / 100; $('#tx-' + e.dataset.tax).textContent = e.value + '%'; }
});
$('#panel').addEventListener('change', ev => { if (ev.target.id === 'decTo') decTo = ev.target.value;
  const e = ev.target; lastInput = Date.now();
  if (e.dataset.prio) P.mins[e.dataset.prio].prio = +e.value;
  else if (e.dataset.mis) { P.mins[e.dataset.mis].mission = +e.value; E.calcFx(P); }
});

/* ───────── Thanh trên & điều khiển ───────── */
function renderSpeed() {
  const run = W && W.speed > 0;
  $('#spd').innerHTML = `<button data-sp="1" class="${run ? '' : 'on'}" title="Tạm dừng / chạy tiếp">${run ? '⏸ Tạm dừng' : '▶ Chạy tiếp'}</button>`;
}
$('#spd').addEventListener('click', ev => { if (!ev.target.closest('[data-sp]') || !W) return; ev.target.blur(); W.speed = W.speed ? 0 : GAME_SPEED; renderSpeed(); });
$('#tabs').addEventListener('click', ev => { const b = ev.target.closest('[data-t]'); if (b) setTab(b.dataset.t); });
$('#panel').addEventListener('click', ev => { const b = ev.target.closest('[data-pick]'); if (b && W && W.player < 0) chooseCountry(+b.dataset.pick); });
function renderModes() {
  $('#modes').innerHTML = [['pol', 'Chính trị'], ['pop', 'Dân số'], ['gdp', 'Kinh tế'], ['mil', 'Quân sự']].map(([k, n]) => `<button data-m="${k}" class="${k === mode ? 'on' : ''}">${n}</button>`).join(' ');
}
$('#modes').addEventListener('click', ev => { const b = ev.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m; renderModes(); if (W) paintBase(); });
document.addEventListener('keydown', ev => {
  if (!W || ev.target.tagName === 'INPUT' || ev.target.tagName === 'SELECT') return;
  if (ev.code === 'Space' && ev.target.tagName === 'BUTTON') { ev.preventDefault(); ev.target.blur(); } // phím cách không còn là nút dừng
});
function updateTop() {
  if (!W) return;
  $('#date').textContent = '📅 ' + gdate(W.day);
  if (P) $('#qk').innerHTML = `<span>${cdot(P)}<b>${P.name}</b></span><span>Dân <b>${fmt(P.tot.P)}</b></span><span>Ngân khố <b class="${P.treasury < 0 ? 'bad' : ''}">${fmt(P.treasury)}</b></span><span>GDP/năm <b>${fmt(P.gdp * 365)}</b></span>`;
  const l = W.log[W.log.length - 1]; $('#ticker').textContent = l ? '📰 ' + l.t : '';
}

/* ───────── Khởi đầu / lưu / nạp ───────── */
function showModal(html) { $('#mbox').innerHTML = html; $('#modal').style.display = 'flex'; }
function hideModal() { $('#modal').style.display = 'none'; }
function introModal() {
  const has = !!localStorage.getItem(SAVE_KEY);
  showModal(`<h2>🌍 Thế Giới Sống</h2>
  <p>Một thế giới mô phỏng: 6 châu lục, 24 quốc gia, mỗi nước chỉ có 10 dân và nguồn lực y hệt nhau. Mỗi nước do một người chơi đứng đầu (bạn là một người, 23 người còn lại do máy đóng vai). Dân và doanh nghiệp tự xây thành phố, các bộ góp ý và thực thi; bạn chỉ đạo ngân sách, thuế, khoa học, quân đội, đối ngoại. Các nước chỉ hơn thua nhau ở tư duy người đứng đầu.</p>
  <p><b>Chọn chế độ</b></p>
  <div class="row"><label><input type="radio" name="gm" value="solo" checked> 🎮 <b>Một mình</b>: đứng đầu một nước, 23 nước còn lại do máy</label></div>
  <div class="row"><label><input type="radio" name="gm" value="god"> 👁️ <b>Thần</b>: nắm máy chủ thế giới, xem các nước xây dựng, ban phúc hoặc giáng thiên tai</label></div>
  <p><b>Cấp độ bot máy</b></p>
  ${E.LEVELS.map((l, i) => `<div class="row"><label><input type="radio" name="lv" value="${i}"${i === 1 ? ' checked' : ''}> ${l.ico} <b>${l.n}</b>: ${l.d}</label></div>`).join('')}
  <p><label>Tên nhân vật chính<br><input type="text" id="inName" value="Chủ tịch" maxlength="24"></label></p>
  <p><label>Mã thế giới (seed)<br><input type="number" id="inSeed" value="${Math.floor(Math.random() * 90000) + 1000}"></label></p>
  <div class="row"><button class="pri" id="mGo">🌱 Tạo thế giới</button>${has ? '<button id="mCont">▶ Tiếp tục bản đã lưu</button>' : ''}</div>`);
  $('#mGo').onclick = () => { const nm = $('#inName').value.trim() || 'Chủ tịch'; localStorage.setItem('tgs_name', nm); LVL_PICK = +(document.querySelector('input[name=lv]:checked') || { value: 1 }).value; startWorld(+$('#inSeed').value || 2027, document.querySelector('input[name=gm]:checked').value === 'god'); };
  if (has) $('#mCont').onclick = loadGame;
}
let LVL_PICK = 1;
function startWorld(seed, god) {
  W = E.newWorld(seed); W.lvl = LVL_PICK; P = null; acc = 0; sel = -1; lastToast = W.lid; W.speed = GAME_SPEED; view = 'world'; hideModal();
  $('#banner').style.display = 'block'; $('#banner').textContent = '👆 Nhấp vào một quốc gia trên bản đồ để đứng đầu';
  resize(); paintBase(); renderTabs(); renderPanel(); renderSpeed();
  if (god) { E.begin(W, 0, 'Thần', true); $('#banner').style.display = 'none'; enterGod(0); toast('Chế độ Thần: chọn nước ở danh sách thả xuống hoặc nhấp vào bản đồ để xem.'); }
}
function enterGod(id) {
  P = W.countries[id]; W.player = id; viewC = id; sel = P.cap; selCity = P.cap; cam.auto = true; firstCam = true; vbSig = '';
  if (view === 'world' && W.god && !firstGod) { } firstGod = false;
  setView(view === 'world' && !W.god ? 'city' : (view === 'world' ? 'city' : view)); setTab('ov');
}
let firstGod = true;
function chooseCountry(id) {
  const c = W.countries[id], cs = W.byC[id];
  showModal(`<h2>${cdot(c)}${c.name}</h2><p class="mut">${E.CONT[c.cont]} · ${cs.length} thành phố · dân ${fmt(cs.reduce((s, t) => s + t.pop, 0))}</p>
  <p>Mọi quốc gia đều bắt đầu y hệt nhau: 10 dân, 1 nhà, 1 trại, ngân khố 1.000. Bạn lãnh đạo với trí tuệ 70/100; mỗi nước khác do một người chơi (máy) với trí tuệ từ 45 đến 90 điều hành. Chênh lệch về sau chỉ đến từ tư duy người đứng đầu.</p>
  <div class="row"><button class="pri" id="mYes">Đứng đầu ${c.name}</button><button id="mNo">Chọn nước khác</button></div>`);
  $('#mYes').onclick = () => { E.begin(W, id, localStorage.getItem('tgs_name') || 'Chủ tịch'); P = W.countries[id]; sel = P.cap; viewC = id; selCity = P.cap; hideModal(); $('#banner').style.display = 'none'; W.speed = GAME_SPEED; renderSpeed(); setView('city'); setTab('ov'); saveGame(true); toast('Bắt đầu với 10 dân! Xem thành phố lớn lên ở khung bên trên.'); };
  $('#mNo').onclick = hideModal;
}
function saveGame(quiet) {
  if (!W || W.player < 0) return;
  try { W.acc = acc; W.savedAt = Date.now(); localStorage.setItem(SAVE_KEY, E.save(W)); const s = $('#bSave'); if (s) { const d = new Date(); s.textContent = '☁️ Tự lưu ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); } if (!quiet) toast('Đã lưu.'); } catch (e) { toast('Không lưu được: ' + e.message); }
}
function loadGame() {
  try {
    W = E.load(localStorage.getItem(SAVE_KEY)); P = W.countries[W.player]; overShown = false;
    if (P.dead && !W.god) { W.god = true; const o = W.countries.find(c => !c.dead); P = o; W.player = o.id; toast('Đất nước của bạn đã bị xóa sổ. Đang xem ở chế độ Thần.'); } W.speed = W.speed ? GAME_SPEED : 0; acc = W.acc || 0; lastToast = W.lid; sel = P.cap; viewC = P.id; selCity = P.cap;
    hideModal(); $('#banner').style.display = 'none'; resize(); paintBase(); renderModes(); renderSpeed(); setView('city'); setTab('ov');
  } catch (e) { toast('Bản lưu hỏng: ' + e.message); introModal(); }
}
$('#bNew').onclick = () => { if (!W || W.player < 0 || confirm('Tạo thế giới mới sẽ thay thế tiến độ đang chơi (game tự lưu liên tục). Tiếp tục?')) introModal(); };
window.addEventListener('beforeunload', () => saveGame(true));
window.addEventListener('pagehide', () => saveGame(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(true); });
setInterval(() => saveGame(true), 10000);
window.addEventListener('resize', resize);

/* ───────── Đế chế: cảnh thành phố & khu quân sự ───────── */
let decTo = 'vp', decDraft = '', rangeAnim = null, vbSig = '', sheet = 1, firstCam = true;
function setView(v) {
  view = v; if (v !== 'world' && P && viewC < 0) { viewC = P.id; selCity = P.cap; }
  cam.auto = true; firstCam = true; renderView(); resize();
  if (v === 'army') setTab('ml'); if (v === 'range') setTab('wp');
}
function renderView() {
  const world = view === 'world'; document.body.dataset.v = view; cv.style.display = world ? 'block' : 'none'; cv2.style.display = world ? 'none' : 'block';
  vbSig = ''; renderViewbar();
}
function renderViewbar() {
  if (!W || W.player < 0) { $('#viewbar').innerHTML = ''; vbSig = ''; return; }
  const c = W.countries[viewC] || P, mine = c.id === P.id;
  const prov = W.cities.filter(t => t.cid === c.id);
  const wl = view === 'army' ? E.warsOf(W, c) : [], wen = wl.map(w => w.a === c.id ? w.b : w.a);
  const sig = [view, viewC, selCity, armyEnemy, wen.join('.'), W.countries.map(x => x.dead ? 1 : 0).join(''), prov.map(t => t.id + (t.on ? 'o' : 'x')).join(',')].join('|');
  if (sig === vbSig) return; vbSig = sig;
  let h = (!mine && !W.god ? `<button data-home="1" class="home" title="Quay về thành phố của nước mình">🏠 Về nước mình</button>` : '') + `<button data-v="world" class="${view === 'world' ? 'on' : ''}">🌍 Thế giới</button><button data-v="city" class="${view === 'city' ? 'on' : ''}">🏙️ Thành phố</button><button data-v="army" class="${view === 'army' ? 'on' : ''}">⚔️ Quân sự</button><button data-v="range" class="${view === 'range' ? 'on' : ''}">💥 Bãi thử</button>`;
  if (view === 'city') {
    for (const t of prov) h += t.on ? `<button data-c="${t.id}" class="${t.id === selCity ? 'on' : ''}">${t.id === c.cap ? '⭐ ' : ''}${t.name}</button>` : (mine ? `<button data-f="${t.id}">＋ ${t.name}</button>` : '');
    h += `<button data-zoom="-1" title="Thu nhỏ">➖</button><button data-zoom="1" title="Phóng to">➕</button><button data-fit="1" title="Tự canh khung">🎯</button>`;
  }
  if (view === 'army' && wen.length > 1) {   // mỗi nước đang đánh mình một tab trận đánh riêng
    const cur = wen.includes(armyEnemy) ? armyEnemy : wen[0];
    h += wen.map(id => `<button data-aen="${id}" class="${id === cur ? 'on' : ''}" title="Trận đánh với ${W.countries[id].name}">⚔️ ${W.countries[id].name}</button>`).join('');
  }
  if (view !== 'world') h += `<select data-spec="1" title="Xem đế chế của người chơi khác">${W.countries.filter(x => !x.dead).map(x => `<option value="${x.id}" ${x.id === viewC ? 'selected' : ''}>${x.id === P.id ? '★ ' : ''}${x.name}</option>`).join('')}</select>`;
  $('#viewbar').innerHTML = h;
}
$('#viewbar').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b || !W || !P) return; const d = b.dataset;
  if (d.home) { viewC = P.id; selCity = P.cap; sel = P.cap; cam.auto = true; firstCam = true; vbSig = ''; setView('city'); setTab('ov'); return; }
  if (d.aen) { armyEnemy = +d.aen; vbSig = ''; return; }
  if (d.v) setView(d.v);
  else if (d.c) { selCity = +d.c; sel = selCity; cam.auto = true; firstCam = true; vbSig = ''; renderViewbar(); }
  else if (d.f) { msg(E.foundCity(W, P, W.cities[+d.f])); vbSig = ''; renderViewbar(); }
  else if (d.zoom) { cam.auto = false; cam.z = clamp(cam.z * (+d.zoom > 0 ? 1.35 : 1 / 1.35), .05, 6); }
  else if (d.fit) { cam.auto = true; }
});
$('#viewbar').addEventListener('change', ev => {
  if (!ev.target.dataset.spec) return; if (W.god) { enterGod(+ev.target.value); return; } viewC = +ev.target.value; const c = W.countries[viewC]; selCity = c.cap; cam.auto = true; firstCam = true; vbSig = ''; renderViewbar();
});
function drawEmpire(t, dt) {
  const c = W.countries[viewC]; if (!c) return; const w = cv2.width, h = cv2.height; if (w < 50) return;
  renderViewbar();
  if (view === 'army') { drawArmy(cx2, w, h, W, c, t, c.id !== P.id && !E.intelOk(W, P, c)); return; }
  if (view === 'range') { if (c.id !== P.id && !E.intelOk(W, P, c)) { drawArmy(cx2, w, h, W, c, t, true); return; } drawRange(cx2, w, h, W, c, performance.now() / 1000, rangeAnim); return; }
  if (c.dead || !W.byC[c.id].length) { cx2.fillStyle = '#0b1a30'; cx2.fillRect(0, 0, w, h); return; }
  let city = W.cities[selCity]; if (!city || !city.on || city.cid !== c.id) { city = W.byC[c.id][0]; selCity = city.id; }
  const tg = fitCam(city, w, h);
  if (cam.auto) { if (firstCam) { cam.x = tg.x; cam.y = tg.y; cam.z = tg.z; firstCam = false; } else { cam.x += (tg.x - cam.x) * .06; cam.y += (tg.y - cam.y) * .06; cam.z += (tg.z - cam.z) * .06; } }
  cx2.setTransform(1, 0, 0, 1, 0, 0);
  drawCity(cx2, w, h, W, city, t, cam, Math.min(dt, .1));
  const k = w / cv2.getBoundingClientRect().width, nb = E.BKEYS.reduce((s, x) => s + city.b[x], 0);
  cx2.font = `700 ${15 * k}px "Segoe UI",sans-serif`; cx2.textAlign = 'left'; cx2.lineWidth = 4 * k; cx2.strokeStyle = '#000b'; cx2.fillStyle = '#fff';
  const y0 = h - 30 * k, l1 = `${city.name} — ${c.name}`, l2 = `Dân ${Math.round(city.pop)} · ${nb} công trình · đang xây ${city.q.length} · ${gdate(W.day)}`;
  cx2.strokeText(l1, 12 * k, y0); cx2.fillText(l1, 12 * k, y0);
  cx2.font = `${12.5 * k}px "Segoe UI",sans-serif`; cx2.lineWidth = 3 * k; cx2.strokeText(l2, 12 * k, y0 + 18 * k); cx2.fillText(l2, 12 * k, y0 + 18 * k);
}
// cử chỉ: kéo để di chuyển, hai ngón để thu phóng, lăn chuột
{
  const ptrs = new Map(); let pinch = 0;
  cv2.addEventListener('pointerdown', e => { cv2.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
  cv2.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId) || view !== 'city') return; const k = cv2.width / cv2.getBoundingClientRect().width, o = ptrs.get(e.pointerId), n = [e.clientX, e.clientY]; ptrs.set(e.pointerId, n);
    cam.auto = false;
    if (ptrs.size === 1) { cam.x -= (n[0] - o[0]) * k / cam.z; cam.y -= (n[1] - o[1]) * k / cam.z; }
    else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.z = clamp(cam.z * d / pinch, .05, 6); pinch = d; }
  });
  for (const ev of ['pointerup', 'pointercancel']) cv2.addEventListener(ev, e => { ptrs.delete(e.pointerId); pinch = 0; });
  cv2.addEventListener('wheel', e => { if (view !== 'city') return; e.preventDefault(); cam.z = clamp(cam.z * (e.deltaY < 0 ? 1.12 : .89), .05, 6); cam.auto = false; }, { passive: false });
}
// bảng điều khiển kiểu ngăn kéo trên điện thoại
const SHEET = [['46px', '46px'], ['46vh', '46vh'], ['86vh', '36vh']];
function applySheet() { document.documentElement.style.setProperty('--sheet', SHEET[sheet][0]); document.documentElement.style.setProperty('--pad', SHEET[sheet][1]); setTimeout(resize, 230); }
$('#grip').addEventListener('click', () => { sheet = (sheet + 1) % 3; applySheet(); });
$('#tabs').addEventListener('click', () => { if (innerWidth <= 900 && sheet === 0) { sheet = 1; applySheet(); } }, true);
window.addEventListener('resize', applySheet);
applySheet();

/* ───────── Vòng lặp ───────── */
let last = performance.now(), lastPanel = 0, overShown = false;
// Đất nước của người chơi bị xóa sổ: chuyển sang chế độ Thần để xem tiếp, hoặc tạo thế giới mới
function checkOver() {
  if (!W || W.player < 0 || W.god || !P || !P.dead || overShown) return; overShown = true; W.speed = 0;
  const win = W.countries.filter(c => !c.dead).sort((a, b) => b.tot.P - a.tot.P)[0];
  showModal(`<h2>💀 ${esc(P.name)} đã bị xóa sổ</h2><p>Đất nước của bạn đã bị chiếm trọn. ${win ? `Nước mạnh nhất hiện nay: <b>${esc(win.name)}</b>.` : ''}</p><div class="row" style="gap:8px"><button class="pri" id="ovNew">🌱 Chơi thế giới mới</button><button id="ovGod">👁️ Xem tiếp ở chế độ Thần</button></div>`);
  $('#ovNew').onclick = () => { hideModal(); overShown = false; introModal(); };
  $('#ovGod').onclick = () => { hideModal(); W.god = true; W.speed = GAME_SPEED; const o = W.countries.find(c => !c.dead); enterGod(o.id); renderSpeed(); };
}
function frame(now) {
  const dt = Math.min(.25, (now - last) / 1000); last = now; checkOver(); if (W) E.setW(W);
  if (W && W.player >= 0 && W.speed > 0) {
    acc += dt * W.speed; const t0 = performance.now();
    while (acc >= 1 && performance.now() - t0 < 20) { E.stepDay(W); acc -= 1; }
    if (acc > 60) acc = 60;
    for (const l of W.log) if (l.i > lastToast) { lastToast = l.i; if (l.imp) toast(l.t); }
  }
  if (W) {
    if (W.mapDirty || (mode !== 'pol' && now - lastPaint > 4000)) paintBase();
    if (view === 'world') draw(now / 1000); else drawEmpire(now / 1000, dt);
    updateTop();
    if (now - lastPanel > 1200) { lastPanel = now; renderTabs(); renderPanel(); }
  }
  requestAnimationFrame(frame);
}
renderModes(); renderSpeed(); renderView(); resize(); renderTabs(); if (localStorage.getItem(SAVE_KEY)) loadGame(); else introModal();
requestAnimationFrame(frame);
