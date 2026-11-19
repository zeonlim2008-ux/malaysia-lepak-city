// ☕ Kopitiam Boss: run the kopitiam for one lunch rush.
// Customers sit at the marble tables and order in kopitiam lingo ("Kopi C Siew Dai Peng", "Roti bakar kaya", "Telur separuh masak").
// Build each drink (base, milk, sugar, ice), toast the bread, boil the eggs, and serve the right table before they lose patience.
// MGC.mini.kopitiam(onDone): onDone({ pay, score, served, missed }) or null if quit before serving anyone.
(function () {
  const MGC = (window.MGC = window.MGC || {});
  MGC.mini = MGC.mini || {};

  const DAY = 150;                       // seconds in one lunch rush
  const TABLES = 4;
  const PRICE = { kopi: 1.8, teh: 1.8, milo: 2.5, peng: 0.3, roti: 2.2, telur: 2.0, nasi: 3.5 };
  const BASES = [['kopi', '☕', 'Kopi'], ['teh', '🍵', 'Teh'], ['milo', '🍫', 'Milo']];
  const MILKS = [['', '🥛', 'Susu'], ['C', '🥫', 'C (susu cair)'], ['O', '⚫', 'O (no milk)']];
  const SUGARS = [['', 'Biasa'], ['kosong', 'Kosong'], ['siewdai', 'Siew Dai'], ['gao', 'Gao']];
  const SUGAR_NAME = { '': '', kosong: ' Kosong', siewdai: ' Siew Dai', gao: ' Gao' };
  const FOOD = { roti: ['🍞', 'Roti Bakar Kaya', 4], telur: ['🥚', 'Telur Separuh Masak', 6], nasi: ['🍛', 'Nasi Lemak', 0] };

  const keyOf = it => it.food ? it.food : `${it.b}|${it.m}|${it.s}|${it.i ? 1 : 0}`;
  function nameOf(it) {
    if (it.food) return FOOD[it.food][1];
    if (it.b === 'milo') return 'Milo' + (it.i ? ' Ais' : ' Panas');
    return (it.b === 'kopi' ? 'Kopi' : 'Teh') + (it.m ? ' ' + it.m : '') + SUGAR_NAME[it.s] + (it.i ? ' Peng' : '');
  }
  const priceOf = it => it.food ? PRICE[it.food] : PRICE[it.b] + (it.i ? PRICE.peng : 0);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function randomItem() {
    if (Math.random() < 0.28) return { food: pick(['roti', 'roti', 'telur', 'telur', 'nasi']) };
    const b = pick(['kopi', 'kopi', 'kopi', 'teh', 'teh', 'milo']);
    if (b === 'milo') return { b, m: '', s: '', i: Math.random() < 0.6 };
    return { b, m: pick(['', '', 'C', 'O']), s: pick(['', '', 'kosong', 'siewdai', 'gao']), i: Math.random() < 0.45 };
  }

  const SKINS = ['#f1c9a5', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];
  const HAIRS = ['#1b1b1b', '#3b2a20', '#6b4a2b', '#9a9a9a', '#d8d8d8'];
  const NAMES = ['Uncle Lim', 'Auntie Siew', 'Pak Cik Hamid', 'Kak Ros', 'Anneh Ravi', 'Ah Boy', 'Encik Zul', 'Mei Ling', 'Datuk Kassim', 'Auntie Kamala', 'Abang Grob', 'Cikgu Faridah'];

  let styled = false;
  function css() {
    if (styled) return; styled = true;
    const s = document.createElement('style');
    s.textContent = `
.kt-card{max-width:760px}
.kt-card canvas{width:100%;height:auto;display:block;border-radius:14px;background:#efe6cf;touch-action:none}
.kt-tray{display:flex;align-items:center;gap:8px;margin:8px 0 6px;font:800 15px Fredoka,Nunito,sans-serif;color:#2c2620}
.kt-tray b{flex:1;background:#fffaf0;border:2px dashed #b8a27a;border-radius:10px;padding:6px 10px;min-height:22px}
.kt-rows{display:grid;gap:6px}
.kt-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.kt-row>span{font:800 11px Nunito,sans-serif;color:#7a6a4a;width:46px;text-transform:uppercase}
.kt-row button{flex:1 1 auto;min-width:64px;border:2px solid #203a2c;background:#f7f0de;color:#203a2c;border-radius:10px;padding:7px 6px;font:800 13px Fredoka,Nunito,sans-serif;cursor:pointer}
.kt-row button.on{background:#203a2c;color:#f2d9a6}
.kt-row button.go{background:#2f9e4f;border-color:#1f6f37;color:#fff}
.kt-row button.bin{background:#fff;border-color:#b3261e;color:#b3261e}
.kt-row button.ready{background:#ffd34d;animation:ktp .6s ease-in-out infinite alternate}
@keyframes ktp{to{transform:scale(1.05)}}
.kt-msg{font:800 13px Nunito,sans-serif;color:#7a6a4a;min-height:18px;margin-top:4px}
@media (max-width:640px){.kt-row button{min-width:52px;font-size:12px;padding:6px 4px}.kt-row>span{width:38px}}`;
    document.head.appendChild(s);
  }

  MGC.mini.kopitiam = function (onDone) {
    css();
    const root = document.getElementById('mini');
    root.hidden = false;
    root.innerHTML = `<div class="mini-wrap"><div class="mini-card kt-card">
      <header><h2>☕ Kopitiam Boss</h2><small>Click a table (or 1–4), make what they ordered, then <b>Hidang</b> (Space). Don't make them wait!</small></header>
      <canvas id="ktCv" width="720" height="380"></canvas>
      <div class="kt-tray">Dulang: <b id="ktTray">—</b></div>
      <div class="kt-rows">
        <div class="kt-row" data-g="b"><span>Air</span>${BASES.map(([k, e, n]) => `<button data-v="${k}">${e} ${n}</button>`).join('')}</div>
        <div class="kt-row" data-g="m"><span>Susu</span>${MILKS.map(([k, e, n]) => `<button data-v="${k}">${e} ${n}</button>`).join('')}</div>
        <div class="kt-row" data-g="s"><span>Gula</span>${SUGARS.map(([k, n]) => `<button data-v="${k}">${n}</button>`).join('')}</div>
        <div class="kt-row" data-g="i"><span>Ais</span><button data-v="0">🔥 Panas</button><button data-v="1">🧊 Peng</button></div>
        <div class="kt-row" data-g="f"><span>Makan</span>${Object.entries(FOOD).map(([k, [e, n]]) => `<button data-v="${k}">${e} ${n}</button>`).join('')}</div>
        <div class="kt-row"><span></span><button class="bin" id="ktBin">🗑️ Buang</button><button class="go" id="ktGo">✅ Hidang (serve)</button></div>
      </div>
      <div class="kt-msg" id="ktMsg"></div>
    </div><button class="mg-x" aria-label="Close" title="Close (Esc)">✕</button></div>`;
    const card = root.querySelector('.kt-card'), cv = card.querySelector('#ktCv'), g = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    const $ = s => card.querySelector(s);

    // ---- state ----
    let t = 0, left = DAY, earned = 0, served = 0, missed = 0, combo = 0, sel = 0, done = false, spawnT = 1.5;
    const tables = Array.from({ length: TABLES }, (_, i) => ({ i, x: 100 + i * 172, y: 222, c: null }));
    let tray = null;                                        // the item on your tray
    let drink = { b: null, m: '', s: '', i: false };       // the drink being made
    const cook = { roti: null, telur: null };               // seconds cooked (null = empty)
    const pops = [];                                        // floating "+RM" texts
    let msgT = 0;
    const msg = (s, bad) => { const m = $('#ktMsg'); m.textContent = s; m.style.color = bad ? '#b3261e' : '#2f7d4f'; msgT = 2.2; };
    const sfx = k => { try { const A = MGC.audio; if (!A) return; if (k === 'ok' && A.success) A.success(); else if (k === 'bad' && A.fail) A.fail(); else if (A.click) A.click(); } catch (e) {} };

    function newCustomer(tb) {
      const n = Math.random() < 0.35 ? 2 : 1, items = [];
      for (let k = 0; k < n; k++) items.push(randomItem());
      const pat = 32 + items.length * 9 + Math.random() * 8;
      tb.c = { name: pick(NAMES), skin: pick(SKINS), hair: pick(HAIRS), shirt: pick(['#e0473a', '#2a6fd6', '#2f9e4f', '#f2c14e', '#8e6cc7', '#f4f1ea']), items: items.map(it => ({ it, ok: false })), pat, max: pat, bob: Math.random() * 6, leave: 0 };
    }
    function syncTray() {
      if (!tray && drink.b) tray = { draft: true };
      const it = tray && tray.draft ? (drink.b ? { b: drink.b, m: drink.b === 'milo' ? '' : drink.m, s: drink.b === 'milo' ? '' : drink.s, i: drink.i } : null) : tray;
      $('#ktTray').textContent = it ? nameOf(it) : '—';
      card.querySelectorAll('.kt-row[data-g] button').forEach(b => {
        const gp = b.parentElement.dataset.g, v = b.dataset.v;
        let on = false;
        if (gp === 'b') on = drink.b === v; else if (gp === 'm') on = !!drink.b && drink.m === v; else if (gp === 's') on = !!drink.b && drink.s === v; else if (gp === 'i') on = !!drink.b && String(+drink.i) === v;
        b.classList.toggle('on', on && tray && tray.draft);
        if (gp === 'f') { const st = cook[v], rd = v !== 'nasi' && st !== null && st >= FOOD[v][2]; b.classList.toggle('ready', rd); b.textContent = `${FOOD[v][0]} ${FOOD[v][1]}${v !== 'nasi' && st !== null ? (rd ? ' ✔' : ` ${Math.ceil(FOOD[v][2] - st)}s`) : ''}`; }
      });
    }
    const currentItem = () => tray && tray.draft ? (drink.b ? { b: drink.b, m: drink.b === 'milo' ? '' : drink.m, s: drink.b === 'milo' ? '' : drink.s, i: drink.i } : null) : tray;
    function clearTray() { tray = null; drink = { b: null, m: '', s: '', i: false }; syncTray(); }

    function press(gp, v) {
      if (done) return; sfx('click');
      if (gp === 'f') {
        if (tray && !tray.draft) { msg('Dulang dah penuh: serve or buang first.', true); return; }
        if (tray && tray.draft) { msg('Finish (or buang) the drink first.', true); return; }
        if (v === 'nasi') { tray = { food: 'nasi' }; syncTray(); return; }
        if (cook[v] === null) { cook[v] = 0; msg(v === 'roti' ? '🍞 Bread in the toaster…' : '🥚 Eggs in the hot water…'); }
        else if (cook[v] >= FOOD[v][2]) { tray = { food: v }; cook[v] = null; }
        else msg('Belum siap! Not ready yet.', true);
        syncTray(); return;
      }
      if (tray && !tray.draft) { msg('Serve the ' + nameOf(tray) + ' first (or buang).', true); return; }
      if (gp === 'b') drink.b = v;
      else if (!drink.b) { msg('Pick Kopi, Teh or Milo first.', true); return; }
      else if (gp === 'm') drink.m = v; else if (gp === 's') drink.s = v; else if (gp === 'i') drink.i = v === '1';
      syncTray();
    }
    function serve() {
      if (done) return;
      const it = currentItem(); if (!it) { msg('Dulang kosong: make something first!', true); sfx('bad'); return; }
      const tb = tables[sel], c = tb.c;
      if (!c || c.leave) { msg(`Table ${sel + 1} is empty.`, true); sfx('bad'); return; }
      const k = keyOf(it), slot = c.items.find(q => !q.ok && keyOf(q.it) === k);
      if (!slot) { c.pat = Math.max(1, c.pat - 6); combo = 0; msg(`"Salah lah! Saya tak order ${nameOf(it)}!"`, true); sfx('bad'); clearTray(); return; }
      slot.ok = true; clearTray(); sfx('ok');
      if (c.items.every(q => q.ok)) {
        const bill = c.items.reduce((a, q) => a + priceOf(q.it), 0), tip = Math.round(bill * (c.pat / c.max) * 0.6 * 10) / 10 + (combo >= 2 ? 0.5 : 0);
        earned += bill + tip; served++; combo++;
        pops.push({ x: tb.x, y: tb.y - 70, s: `+RM ${(bill + tip).toFixed(2)}${tip > 0.4 ? ' 😊' : ''}`, t: 0 });
        msg(`${c.name}: "Terima kasih boss!" ${combo >= 3 ? `· ${combo}× combo!` : ''}`);
        c.leave = 1.2;
      } else msg(`One more for ${c.name}…`);
    }

    // ---- input ----
    card.querySelectorAll('.kt-row[data-g] button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); press(b.parentElement.dataset.g, b.dataset.v); }));
    $('#ktBin').addEventListener('pointerdown', e => { e.preventDefault(); clearTray(); msg('Buang. Start again.'); });
    $('#ktGo').addEventListener('pointerdown', e => { e.preventDefault(); serve(); });
    cv.addEventListener('pointerdown', e => {
      const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width;
      let best = 0, bd = 1e9; tables.forEach(tb => { const d = Math.abs(tb.x - x); if (d < bd) { bd = d; best = tb.i; } }); sel = best; sfx('click');
    });
    const onKey = e => {
      if (done) return;
      const k = e.key;
      if (k >= '1' && k <= String(TABLES)) { sel = +k - 1; }
      else if (k === ' ' || k === 'Enter') serve();
      else if (k === 'Backspace' || k === 'Delete') clearTray();
      else if (k === 'Escape') { finish(true); }
      else return;
      e.preventDefault(); e.stopPropagation();
    };
    addEventListener('keydown', onKey, true);
    root.querySelector('.mg-x').onclick = () => finish(true);

    // ---- drawing ----
    function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    function drawScene() {
      // wall: green and cream tiles, old signboard, ceiling fan
      g.fillStyle = '#f2ead3'; g.fillRect(0, 0, W, H);
      for (let y = 0; y < 150; y += 20) for (let x = 0; x < W; x += 20) { g.fillStyle = (x / 20 + y / 20) % 2 ? '#2f6b4f' : '#e9e1c7'; if (y >= 120) g.fillRect(x, y, 20, 20); }
      g.fillStyle = '#203a2c'; rr(W / 2 - 140, 8, 280, 40, 8); g.fill();
      g.fillStyle = '#f2d9a6'; g.font = '800 22px Fredoka, Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KEDAI KOPI BOSS 老板', W / 2, 29);
      const fa = t * 9; g.save(); g.translate(60, 40); g.fillStyle = '#5a4630'; for (let k = 0; k < 3; k++) { g.save(); g.rotate(fa + k * 2.09); g.fillRect(0, -4, 34, 8); g.restore(); } g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.restore();
      // floor: mosaic tiles
      g.fillStyle = '#d9cfb8'; g.fillRect(0, 160, W, H - 160);
      for (let y = 160; y < H; y += 16) for (let x = (y / 16 % 2) * 8; x < W; x += 16) { g.fillStyle = (x * 7 + y) % 3 ? '#cfc3a8' : '#b9ab8c'; g.fillRect(x, y, 8, 8); }
      // the clock / timer
      g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(W - 52, 38, 26, 0, 7); g.fill(); g.strokeStyle = '#203a2c'; g.lineWidth = 4; g.stroke();
      const a = -Math.PI / 2 + (1 - left / DAY) * Math.PI * 2; g.beginPath(); g.moveTo(W - 52, 38); g.lineTo(W - 52 + Math.cos(a) * 18, 38 + Math.sin(a) * 18); g.stroke();
      g.fillStyle = left < 20 ? '#b3261e' : '#203a2c'; g.font = '800 14px Fredoka, sans-serif'; g.fillText(`${Math.ceil(left)}s`, W - 52, 78);
      // takings
      g.textAlign = 'left'; g.fillStyle = '#fffaf0'; rr(8, H - 34, 300, 26, 8); g.fill(); g.fillStyle = '#203a2c'; g.font = '800 16px Fredoka, sans-serif'; g.fillText(`💰 RM ${earned.toFixed(2)}   🙂 ${served}   😠 ${missed}`, 18, H - 20);
      // tables & customers
      tables.forEach(tb => {
        const c = tb.c, isSel = tb.i === sel;
        // stool
        g.fillStyle = '#8b5a2b'; g.fillRect(tb.x - 46, tb.y + 52, 22, 40); g.fillRect(tb.x + 24, tb.y + 52, 22, 40);
        if (c) {
          const yy = tb.y + (c.leave ? -c.leave * 0 : Math.sin(t * 2 + c.bob) * 2), fade = c.leave ? Math.max(0, c.leave / 1.2) : 1;
          g.globalAlpha = fade;
          g.fillStyle = c.shirt; rr(tb.x - 26, yy + 8, 52, 48, 14); g.fill();
          g.fillStyle = c.skin; g.beginPath(); g.arc(tb.x, yy - 6, 22, 0, 7); g.fill();
          g.fillStyle = c.hair; g.beginPath(); g.arc(tb.x, yy - 12, 22, Math.PI, 0); g.fill();
          const angry = c.pat / c.max < 0.3;
          g.fillStyle = '#2c2620'; g.fillRect(tb.x - 9, yy - 8, 4, 5); g.fillRect(tb.x + 5, yy - 8, 4, 5);
          g.strokeStyle = '#2c2620'; g.lineWidth = 2; g.beginPath(); if (angry) g.arc(tb.x, yy + 7, 6, Math.PI * 1.15, Math.PI * 1.85); else g.arc(tb.x, yy + 1, 6, 0.2, Math.PI - 0.2); g.stroke();
          if (angry) { g.fillStyle = '#e0473a'; g.font = '16px sans-serif'; g.textAlign = 'center'; g.fillText('💢', tb.x + 22, yy - 26); }
          g.globalAlpha = 1;
        }
        // marble table top
        g.fillStyle = '#5a4630'; g.fillRect(tb.x - 6, tb.y + 58, 12, 40);
        const gr = g.createLinearGradient(tb.x - 60, tb.y + 40, tb.x + 60, tb.y + 66); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#dcdcdc');
        g.fillStyle = gr; g.beginPath(); g.ellipse(tb.x, tb.y + 52, 62, 16, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(120,120,130,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(tb.x - 40, tb.y + 48); g.quadraticCurveTo(tb.x - 5, tb.y + 60, tb.x + 30, tb.y + 46); g.stroke();
        g.strokeStyle = isSel ? '#ffd34d' : '#a89a7a'; g.lineWidth = isSel ? 5 : 2; g.beginPath(); g.ellipse(tb.x, tb.y + 52, 64, 18, 0, 0, 7); g.stroke();
        // served things on the table
        if (c) c.items.forEach((q, k) => { if (q.ok) { g.font = '18px sans-serif'; g.textAlign = 'center'; g.fillText(q.it.food ? FOOD[q.it.food][0] : q.it.i ? '🧋' : '☕', tb.x - 18 + k * 30, tb.y + 48); } });
        // number tag
        g.fillStyle = isSel ? '#ffd34d' : '#203a2c'; g.beginPath(); g.arc(tb.x - 58, tb.y + 82, 13, 0, 7); g.fill();
        g.fillStyle = isSel ? '#203a2c' : '#f2d9a6'; g.font = '800 14px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText(String(tb.i + 1), tb.x - 58, tb.y + 83);
        // order bubble + patience bar
        if (c && !c.leave) {
          const lines = c.items.map(q => (q.ok ? '✔ ' : '• ') + nameOf(q.it)), bw = 160, bh = 16 + lines.length * 17, bx = tb.x - bw / 2, by = tb.y - 60 - bh;
          g.fillStyle = '#fffaf0'; rr(bx, by, bw, bh, 10); g.fill(); g.strokeStyle = '#203a2c'; g.lineWidth = 2; g.stroke();
          g.beginPath(); g.moveTo(tb.x - 8, by + bh); g.lineTo(tb.x, by + bh + 10); g.lineTo(tb.x + 8, by + bh); g.fillStyle = '#fffaf0'; g.fill();
          g.textAlign = 'left'; g.font = '800 12.5px Nunito, sans-serif';
          lines.forEach((l, k) => { g.fillStyle = c.items[k].ok ? '#2f9e4f' : '#2c2620'; g.fillText(l, bx + 8, by + 15 + k * 17, bw - 14); });
          const f = c.pat / c.max; g.fillStyle = '#e8e0cc'; rr(bx, by - 10, bw, 6, 3); g.fill();
          g.fillStyle = f > 0.5 ? '#2f9e4f' : f > 0.25 ? '#f2a03c' : '#e0473a'; rr(bx, by - 10, bw * f, 6, 3); g.fill();
        }
      });
      // floating money
      pops.forEach(p => { g.globalAlpha = Math.max(0, 1 - p.t / 1.4); g.fillStyle = '#1e7a43'; g.font = '800 18px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText(p.s, p.x, p.y - p.t * 30); g.globalAlpha = 1; });
      if (done) { g.fillStyle = 'rgba(32,58,44,.82)'; g.fillRect(0, 0, W, H); g.fillStyle = '#f2d9a6'; g.textAlign = 'center'; g.font = '800 30px Fredoka, sans-serif'; g.fillText('Tutup kedai! 🏮', W / 2, H / 2 - 30); g.font = '800 18px Fredoka, sans-serif'; g.fillText(`Served ${served} · Walked out ${missed} · Takings RM ${earned.toFixed(2)}`, W / 2, H / 2 + 10); }
    }

    // ---- loop ----
    let last = performance.now(), raf = 0;
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!done) {
        t += dt; left -= dt;
        for (const k of ['roti', 'telur']) if (cook[k] !== null) { cook[k] += dt; if (cook[k] > FOOD[k][2] + 9) { cook[k] = null; msg(k === 'roti' ? '🔥 Hangus! The roti burnt.' : '🥚 Overcooked! Eggs are hard now.', true); sfx('bad'); } }
        spawnT -= dt;
        const free = tables.filter(tb => !tb.c);
        if (spawnT <= 0 && free.length && left > 8) { newCustomer(pick(free)); spawnT = Math.max(3.5, 8 - (DAY - left) / 40) + Math.random() * 3; }
        tables.forEach(tb => { const c = tb.c; if (!c) return; if (c.leave) { c.leave -= dt; if (c.leave <= 0) tb.c = null; return; } c.pat -= dt; if (c.pat <= 0) { missed++; combo = 0; msg(`${c.name} walked out! 😠`, true); sfx('bad'); c.leave = 1.2; c.pat = 0.01; } });
        if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('#ktMsg').textContent = ''; }
        if (left <= 0) finish(false);
        if (Math.floor(t * 4) !== Math.floor((t - dt) * 4)) syncTray();
      }
      pops.forEach(p => p.t += dt); while (pops.length && pops[0].t > 1.4) pops.shift();
      drawScene();
      if (root.contains(cv)) raf = requestAnimationFrame(frame);
    }
    function finish(quit) {
      if (done) return; done = true;
      removeEventListener('keydown', onKey, true);
      const pay = Math.round(earned * 100) / 100, score = Math.max(0, Math.min(100, Math.round(served * 9 - missed * 6)));
      const res = served || !quit ? { pay, score, served, missed } : null;
      drawScene();
      setTimeout(() => { cancelAnimationFrame(raf); root.hidden = true; root.innerHTML = ''; onDone && onDone(res); }, quit ? 0 : 2200);
    }
    syncTray();
    raf = requestAnimationFrame(frame);
    return { finish, _state: () => ({ tables: tables.map(tb => tb.c && !tb.c.leave ? tb.c.items.map(q => ({ name: nameOf(q.it), ok: q.ok, it: q.it })) : null), earned, served, sel, t, left, alive: root.contains(cv) }) };
  };
})();
