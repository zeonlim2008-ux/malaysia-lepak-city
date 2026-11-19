// Racket sports in 3D at Pusat Sukan Jaguh: badminton & pickleball rallies on the real court,
// against the coach (CPU) or another player in the same hall (PvP), and everyone else in the hall can watch.
//
// Sync model: whoever hits the shuttle owns that shot. The hit goes out as one event (start, target, flight time,
// arc), and every client flies the same curve. Only the receiver decides whether they got it back: if it
// lands, they report the point. So each player is the judge of their own hits and nobody can be "robbed" by lag.
(function () {
  const MGC = (window.MGC = window.MGC || {});
  const U = MGC.util;
  const A = () => MGC.audio || {};
  const TARGET = 7;                       // first to 7 points
  const RUN = 4.6;                        // how fast a player covers the court (m/s), used to keep normal shots reachable
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ANIM = { smash: 'smash', clear: 'clear', drive: 'fore', drop: 'under', lift: 'under', serve: 'under', dink: 'under', lob: 'under' };
  const CALL = { smash: 'SMASH!', clear: 'Clear!', drive: 'Drive!', drop: 'Drop shot!', lift: 'Angkat…', serve: 'Serve!', dink: 'Dink!', lob: 'Lob!' };
  const SHOTS = {   // flight time, arc height, height at the receiver, height it is hit from
    badminton: { smash: [0.62, 0.15, 0.55, 2.5], clear: [1.45, 2.4, 1.25, 2.1], drive: [0.9, 0.55, 1.1, 1.35], drop: [1.15, 0.8, 0.75, 1.5], lift: [1.5, 2.3, 1.3, 0.9], serve: [1.4, 1.8, 1.15, 0.9] },
    takraw: { smash: [0.7, 0.2, 0.5, 2.3], clear: [1.6, 2.6, 1.2, 1.6], drive: [1.0, 0.7, 1.0, 1.1], drop: [1.25, 0.9, 0.7, 1.2], lift: [1.6, 2.5, 1.3, 0.8], serve: [1.5, 2.0, 1.2, 0.9] },   // rattan ball: no bounce, floatier than a shuttle
    pickleball: { drive: [0.85, 0.45, 0.85, 1.0], dink: [1.2, 0.4, 0.55, 0.6], lob: [1.45, 1.7, 0.95, 0.9], lift: [1.35, 1.1, 0.9, 0.8], serve: [1.4, 1.1, 0.85, 0.7], smash: [0.7, 0.2, 0.7, 1.6] },
  };

  let G = null;        // my match
  let spec = null;     // a match I'm only watching: { kind, shot, mesh, shadow }
  let hudEl = null;

  // ---------------- the flight ----------------
  function pos(s, t) {
    const u = t / s.T;
    if (!s.pb) {   // shuttle: fast off the racket, floats down at the end
      if (u <= 1) { const e = 1 - Math.pow(1 - u, 1.6); return { x: lerp(s.x0, s.x1, e), z: lerp(s.z0, s.z1, e), y: lerp(s.y0, s.y1, e) + 4 * s.h * e * (1 - e) }; }
      const k = (u - 1) / 0.14; return { x: s.x1 + (s.x1 - s.x0) * 0.04 * k, z: s.z1 + (s.z1 - s.z0) * 0.04 * k, y: Math.max(0.02, s.y1 * (1 - k)) };
    }
    // pickleball: arc down to a bounce, then up to the receiver
    const UB = 0.78, x = lerp(s.x0, s.x1, u), z = lerp(s.z0, s.z1, u);
    if (u < UB) { const q = u / UB; return { x, z, y: Math.max(0.05, s.y0 * (1 - q) + 4 * s.h * q * (1 - q)) }; }
    const q = (u - UB) / (1 - UB); return { x, z, y: Math.max(0.05, s.y1 * Math.sin(q * Math.PI * 0.55) / Math.sin(Math.PI * 0.55)) };
  }
  // lift the arc until it clears the net with a little room
  function clearNet(s, netH) {
    const uc = Math.abs(s.x0) / (Math.abs(s.x0) + Math.abs(s.x1) || 1);
    if (!s.pb) {   // in the shuttle's eased space, the crossing is at e = uc
      const line = lerp(s.y0, s.y1, uc), need = (netH + 0.28 - line) / Math.max(0.05, 4 * uc * (1 - uc));
      s.h = Math.max(s.h, need);
    } else if (uc < 0.78) {
      const q = uc / 0.78, line = s.y0 * (1 - q), need = (netH + 0.22 - line) / Math.max(0.05, 4 * q * (1 - q));
      s.h = Math.max(s.h, need);
    }
    return s;
  }
  function makeShot(kind, by, k, from, to, rally) {
    const P = SHOTS[kind][k] || SHOTS[kind].drive, pb = kind === 'pickleball';
    const s = { kind, pb, by, k, x0: from.x, z0: from.z, y0: from.y != null ? from.y : P[3], x1: to.x, z1: to.z, y1: P[2], h: P[1], T: P[0] * Math.max(0.78, 1 - rally * 0.012), t: 0 };
    return clearNet(s, pb ? 0.95 : 1.55);
  }
  const packShot = (s, extra) => Object.assign({ k: s.k, b: s.by, a: [s.x0, s.y0, s.z0, s.x1, s.z1].map(v => Math.round(v * 100)), T: Math.round(s.T * 1000), h: Math.round(s.h * 100), y1: Math.round(s.y1 * 100) }, extra || {});
  function unpackShot(kind, d) {
    if (!d || !Array.isArray(d.a) || d.a.length !== 5) return null;
    const a = d.a.map(v => (+v || 0) / 100), s = { kind, pb: kind === 'pickleball', by: d.b > 0 ? 1 : -1, k: String(d.k || 'drive'), x0: a[0], y0: a[1], z0: a[2], x1: a[3], z1: a[4], T: clamp((+d.T || 1000) / 1000, 0.3, 3), h: clamp((+d.h || 0) / 100, 0, 5), y1: clamp((+d.y1 || 100) / 100, 0, 3), t: 0 };
    return s;
  }
  const lag = () => clamp(((MGC.netPing || 120) / 2 + 60) / 1000, 0.05, 0.35);   // half the round trip + the 100 ms send tick, roughly

  // ---------------- meshes ----------------
  function shuttleMesh(kind) {
    const g = new THREE.Group();
    if (kind === 'pickleball') U.mesh(U.sphereGeo(0.075, 10), U.M('#ffd34d'), 0, 0, 0, g);
    else if (kind === 'takraw') {   // woven rattan ball: a tan sphere with three darker bands
      U.mesh(U.sphereGeo(0.075, 12), U.M('#d9a35a'), 0, 0, 0, g);
      for (const [rx, ry] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.008, 4, 16), U.M('#8a5a2a')); t.rotation.set(rx, ry, 0); g.add(t); }
    }
    else {
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.13, 10, 1, true), new THREE.MeshToonMaterial({ color: '#fffaf0', gradientMap: U.grad, side: THREE.DoubleSide }));
      skirt.rotation.x = Math.PI / 2; skirt.position.z = -0.05; g.add(skirt);   // cone opens backwards
      U.mesh(U.sphereGeo(0.035, 8), U.M('#e0473a'), 0, 0, 0.03, g);
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = false; });
    g.scale.setScalar(1.7);   // a bit bigger than life so it reads from the hall camera
    return g;
  }
  function blob(r, col, op) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 18), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; return m; }
  function ringMark() { const m = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 28), new THREE.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; return m; }
  // shots are worked out across the court (x from the court's own net line); ox = where that court's net is in the hall
  function placeShuttle(mesh, shadow, s, ox = 0) {
    const p = pos(s, s.t), q = pos(s, s.t + 0.03);
    mesh.position.set(p.x + ox, p.y, p.z); mesh.lookAt(q.x + ox, q.y, q.z);
    if (shadow) { shadow.position.set(p.x + ox, 0.02, p.z); const k = clamp(1 - p.y / 6, 0.4, 1); shadow.scale.setScalar(k); }
  }

  // ---------------- HUD ----------------
  function hud() {
    if (hudEl) return hudEl;
    hudEl = document.createElement('div'); hudEl.id = 'rallyHud';
    hudEl.innerHTML = `<div class="rk-score"><b class="rk-me"></b><span class="rk-mid"></span><b class="rk-op"></b></div><div class="rk-hint"></div><button class="rk-hit" type="button">🏸 PUKUL!</button><button class="rk-x" type="button" aria-label="Quit match" title="Quit match">✕</button>`;
    document.body.appendChild(hudEl);
    const hit = hudEl.querySelector('.rk-hit');
    hit.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); press(); });
    hudEl.querySelector('.rk-x').onclick = e => { e.stopPropagation(); quit(); };
    // tap / click anywhere on the court view hits too (the button down in the corner was hard to reach mid-rally).
    // The joystick (and a touch just around it) is caught before this, and buttons / panels never land on the game canvas.
    document.addEventListener('pointerdown', e => {
      if (!G || hudEl.hidden || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const tgt = e.target; if (!(tgt && tgt.tagName === 'CANVAS' && tgt.parentElement && tgt.parentElement.id === 'game')) return;
      press();
    });
    return hudEl;
  }
  function hudShow(on) { hud().hidden = !on; document.body.classList.toggle('rallying', !!on); }
  function hudSet() {
    if (!G) return; const h = hud();
    h.querySelector('.rk-me').textContent = `${G.myName} ${G.sc[G.S]}`;
    h.querySelector('.rk-op').textContent = `${G.sc[-G.S]} ${G.oppName}`;
    h.querySelector('.rk-mid').textContent = `First to ${TARGET} · rally ${G.rally}`;
    h.querySelector('.rk-hit').textContent = G.kind === 'takraw' ? '🦶 TENDANG!' : G.pb ? '🏓 PUKUL!' : '🏸 PUKUL!';
  }
  function hint(t, cls) { if (!G) return; const el = hud().querySelector('.rk-hint'); el.textContent = t; el.className = 'rk-hint' + (cls ? ' ' + cls : ''); G.hintT = 1.6; }

  // ---------------- the match ----------------
  function start(cfg) {
    end(true);
    const room = cfg.room, C = (cfg.court != null && room && room.courts && room.courts[cfg.court]) || (room && room.court); if (!C) return false;
    G = {
      cfg, room, C, kind: cfg.kind, pb: cfg.kind === 'pickleball', S: cfg.side > 0 ? 1 : -1, mode: cfg.mode, peer: cfg.peer || null,
      myName: cfg.myName || 'You', oppName: cfg.oppName || (cfg.kind === 'pickleball' ? 'Auntie Mei' : cfg.kind === 'takraw' ? 'Pak Mat' : 'Coach Lee'),
      sc: { 1: 0, '-1': 0 }, server: cfg.serveFirst ? (cfg.side > 0 ? 1 : -1) : -(cfg.side > 0 ? 1 : -1),
      phase: 'serve', wait: 1.2, shot: null, rally: 0, longest: 0, T: 0, pressCd: 0, faceT: 0, hintT: 0, seq: 0, heard: 0, quiet: 0,
      mesh: shuttleMesh(cfg.kind), shadow: blob(0.07, '#000000', 0.25), mark: ringMark(), ox: C.cx || 0,
    };
    G.sc[1] = 0; G.sc[-1] = 0;
    room.scene.add(G.mesh, G.shadow, G.mark); G.mark.visible = false;
    const p = cfg.player; p.x = G.ox + G.S * 3.2; p.z = C.cz; p.yaw = G.S > 0 ? -Math.PI / 2 : Math.PI / 2; p.sync && p.sync();
    p.model.racket(cfg.kind);
    const coach = C.coach || room.coach;   // (each court has its own coach)
    if (coach) {
      if (G.mode === 'cpu') { coach.rally = true; G.cpu = { m: coach, x: -G.S * 3.2, z: C.cz, tx: -G.S * 3.2, tz: C.cz, plan: null }; coach.racket && coach.racket(cfg.kind); coach.group.position.set(G.ox + G.cpu.x, 0, G.cpu.z); coach.group.rotation.y = -G.S > 0 ? -Math.PI / 2 : Math.PI / 2; }
      else { coach.group.position.set(G.ox - (C.cw + 0.6), 0, C.cz + C.cd / 2 + 0.4); coach.group.rotation.y = Math.PI / 2; }   // steps off court to watch
    }
    hudShow(true); hudSet(); hint(G.server === G.S ? 'Your serve: tap anywhere (or PUKUL)' : `${G.oppName} serves…`);
    return true;
  }
  const active = () => !!G;
  const opp = () => (G.mode === 'cpu' ? G.cpu : (G.cfg.remote && G.cfg.remote()) || null);
  // the opponent across the court, in court terms (the coach already is; another player is in the hall)
  const oppL = () => { const o = opp(); return !o ? null : o === G.cpu ? o : { x: o.x - G.ox, z: o.z }; };

  // choose where to put it: away from the opponent, but a normal shot must stay reachable
  function aim(by, k, q, from) {
    const C = G.C, sgn = -by, o = oppL(), ox = o ? o.x : sgn * 3, oz = o ? o.z : C.cz;
    const xr = k === 'drop' || k === 'dink' ? [0.9, G.pb ? 1.7 : 2.2] : k === 'clear' || k === 'lob' ? [C.cw - 2.0, C.cw - 0.45] : k === 'serve' ? [G.pb ? 2.4 : 2.2, C.cw - 1.0] : k === 'lift' ? [2.2, 4.2] : [1.8, C.cw - 0.6];
    const T = (SHOTS[G.kind][k] || SHOTS[G.kind].drive)[0], reach = RUN * T * (q > 0.85 ? 1.25 : k === 'lift' ? 0.35 : 0.8) + 0.8;
    let best = null, bs = -1e9;
    for (let i = 0; i < 14; i++) {
      const x = sgn * lerp(xr[0], xr[1], Math.random()), z = lerp(C.cz - C.cd / 2 + 0.5, C.cz + C.cd / 2 - 0.5, Math.random()), d = Math.hypot(x - ox, z - oz);
      const score = d <= reach ? d : reach - (d - reach) * 3;
      if (score > bs) { bs = score; best = { x, z }; }
    }
    if (k === 'serve') best.z = from.z > C.cz ? lerp(C.cz - C.cd / 2 + 0.6, C.cz - 0.4, Math.random()) : lerp(C.cz + 0.4, C.cz + C.cd / 2 - 0.6, Math.random());   // diagonal, like a real serve
    return best;
  }
  // pick the shot from how well it was timed and where the shuttle is
  function pickShot(q, y, x, serve) {
    if (serve) return 'serve';
    if (G.pb) { if (q > 0.78 && y > 1.15) return 'smash'; if (Math.abs(x) < 1.9) return q > 0.4 ? 'dink' : 'lift'; return q > 0.45 ? (Math.random() < 0.25 ? 'lob' : 'drive') : 'lift'; }
    if (q > 0.72 && y > 1.7) return 'smash';
    if (q < 0.38) return 'lift';
    if (Math.abs(x) < 2.3) return Math.random() < 0.6 ? 'drop' : 'drive';
    return y > 1.5 ? (Math.random() < 0.7 ? 'clear' : 'drop') : 'drive';
  }
  // a hit by side `by` from position `at`
  function hit(by, q, at, serve) {
    const y = G.shot ? pos(G.shot, G.shot.t).y : 1;
    const k = pickShot(q, y, at.x, serve), to = aim(by, k, q, at);
    const from = { x: at.x + (by > 0 ? -0.35 : 0.35), z: at.z, y: serve ? (SHOTS[G.kind][k] || [0, 0, 0, 0.9])[3] : clamp(k === 'smash' ? (SHOTS[G.kind].smash[3]) : y, 0.4, 2.6) };
    const s = makeShot(G.kind, by, k, from, to, G.rally); s.q = q;
    G.shot = s; G.phase = 'fly'; G.rally = serve ? 0 : G.rally + 1; G.longest = Math.max(G.longest, G.rally);
    A().noise && A().noise(k === 'smash' ? 0.09 : 0.05, k === 'smash' ? 2600 : 3800, k === 'smash' ? 0.4 : 0.25);
    hudSet();
    return s;
  }

  function press() {
    if (!G || G.pressCd > 0 || G.phase === 'end') return;
    const p = G.cfg.player; G.pressCd = 0.3;
    // serving
    if (G.phase === 'serve') {
      if (G.server !== G.S || G.wait > 0) return;
      p.model.stroke('under'); G.faceT = 0.5;
      const s = hit(G.S, 0.7, { x: p.x - G.ox, z: p.z }, true); if (G.mode === 'pvp') send(s);
      hint('Serve!'); return;
    }
    if (G.phase !== 'fly' || !G.shot || G.shot.by === G.S) { p.model.stroke('fore'); G.faceT = 0.5; return; }
    const s = G.shot, u = s.t / s.T, sp = pos(s, s.t), d = Math.hypot(sp.x - (p.x - G.ox), sp.z - p.z), reach = G.pb ? 1.2 : 1.4;
    if (u < 0.7 || u > 1.08 || d > reach || sp.y > 3.0) {
      p.model.stroke(sp.y > 1.6 ? 'clear' : 'fore'); G.faceT = 0.5;
      hint(d > reach ? 'Too far! Run to the ring' : u < 0.7 ? 'Too early!' : 'Too late!', 'bad'); return;
    }
    const q = clamp(1 - Math.abs(u - 0.92) / 0.2, 0, 1);
    const ns = hit(G.S, q, { x: p.x - G.ox, z: p.z }, false);
    p.model.stroke(ANIM[ns.k]); G.faceT = 0.55;
    hint(q > 0.85 ? `Perfect! ${CALL[ns.k]}` : CALL[ns.k], q > 0.85 ? 'good' : '');
    if (q > 0.85) A().click && A().click();
    if (G.mode === 'pvp') send(ns);
  }
  function send(s) { G.seq++; G.cfg.send && G.cfg.send('*', 'rkHit', packShot(s, { n: G.seq, k2: G.kind, sc: [G.sc[1], G.sc[-1]], o: G.peer, c: G.C.idx || 0 })); }

  function point(winner, fromNet) {
    if (!G || G.phase === 'end') return;
    G.sc[winner]++; G.phase = 'point'; G.wait = 1.7; G.server = winner; G.mark.visible = false;
    const mine = winner === G.S;
    hint(mine ? 'Point!' : 'Point to ' + G.oppName, mine ? 'good' : 'bad');
    mine ? (A().success && A().success()) : (A().fail && A().fail());
    if (mine) G.cfg.player.model.cheer && G.cfg.player.model.cheer(1.2); else G.cfg.player.model.sad && G.cfg.player.model.sad(1.0);
    if (G.cpu) { if (mine) G.cpu.m.sad && G.cpu.m.sad(1.0); else G.cpu.m.cheer && G.cpu.m.cheer(1.2); }
    if (G.mode === 'pvp' && !fromNet) G.cfg.send && G.cfg.send('*', 'rkPt', { w: winner, sc: [G.sc[1], G.sc[-1]], o: G.peer, k2: G.kind });
    hudSet();
    if (G.sc[winner] >= TARGET) { G.phase = 'end'; G.wait = 2.2; G.result = { win: mine }; }
  }

  function update(dt, inside) {
    specTick(dt, inside);
    if (!G) return;
    if (inside !== G.room) { quit(); return; }
    G.T += dt; G.pressCd = Math.max(0, G.pressCd - dt);
    if (G.hintT > 0) { G.hintT -= dt; if (G.hintT <= 0) hud().querySelector('.rk-hint').textContent = ''; }
    const p = G.cfg.player, C = G.C;
    // PvP: the other player walked off / disconnected → walkover
    if (G.mode === 'pvp') {
      const r = G.cfg.remote && G.cfg.remote();
      G.quiet = r ? 0 : G.quiet + dt;
      if (G.quiet > 6) { G.cfg.toast && G.cfg.toast(`${G.oppName} left the court. You win by walkover!`, 'good'); finish(true, true); return; }
    }
    if (G.phase === 'serve') {
      G.wait -= dt;
      if (G.server === G.S) { if (G.wait <= 0 && G.wait > -dt * 1.5) hint('Your serve: tap anywhere (or PUKUL)'); if (G.wait < -5) press(); }   // serves for you if you wait too long
      else if (G.mode === 'cpu' && G.wait <= 0) { const c = G.cpu; c.m.stroke && c.m.stroke('under'); hit(-G.S, 0.6, { x: c.x, z: c.z }, true); }
      // the shuttle waits in the server's hand
      const sv = G.server === G.S ? p : opp(), svx = !sv ? 0 : sv === G.cpu ? sv.x + G.ox : sv.x;
      if (sv) { G.mesh.visible = true; G.mesh.position.set(svx + (G.server > 0 ? -0.3 : 0.3), 1.0, sv.z + 0.15); G.shadow.position.set(G.mesh.position.x, 0.02, G.mesh.position.z); }
    } else if (G.phase === 'fly' && G.shot) {
      const s = G.shot; s.t += dt; placeShuttle(G.mesh, G.shadow, s, G.ox);
      const u = s.t / s.T;
      // the ring shows the receiver where to stand
      if (s.by !== G.S) {
        const e = pos(s, s.T * 0.92), sp = pos(s, s.t), d = Math.hypot(sp.x - (p.x - G.ox), sp.z - p.z);
        G.mark.visible = u < 1.05; G.mark.position.set(e.x + G.ox, 0.025, e.z);
        G.mark.material.color.set(d < (G.pb ? 1.2 : 1.4) && u > 0.7 ? '#9be37a' : '#ffd34d');
        if (u > 1.14) point(-G.S);   // it landed on my side: I'm the judge of my own misses
      } else G.mark.visible = false;
      if (G.mode === 'cpu' && s.by === G.S) cpuReceive(s, u);
      // a stuck rally (the other player's report never came): after a long wait give the point to the hitter
      if (G.mode === 'pvp' && s.by === G.S && u > 1.14 + 4 / s.T) point(G.S);
    } else if (G.phase === 'point' || G.phase === 'end') {
      G.wait -= dt;
      if (G.shot) { G.shot.t += dt * 0.5; placeShuttle(G.mesh, G.shadow, G.shot, G.ox); }
      if (G.wait <= 0) { if (G.phase === 'end') { finish(G.result.win); return; } G.phase = 'serve'; G.shot = null; G.wait = G.server === G.S ? 0.3 : 1.2; if (G.server !== G.S) hint(`${G.oppName} serves…`); }
    }
    if (G.cpu) cpuMove(dt);
    // face the net while swinging
    if (G.faceT > 0) { G.faceT -= dt; p.yaw = G.S > 0 ? -Math.PI / 2 : Math.PI / 2; p.sync && p.sync(); }
    void C;
  }

  // ---------------- the coach (CPU) ----------------
  function cpuReceive(s, u) {
    const c = G.cpu;
    if (!c.plan || c.plan.shot !== s) {
      const e = pos(s, s.T * 0.9), hard = (s.k === 'smash' ? 0.32 : 0) + (s.q > 0.85 ? 0.18 : 0);
      c.plan = { shot: s, tx: e.x, tz: e.z, hitU: 0.82 + Math.random() * 0.14, miss: Math.random() < 0.05 + G.rally * 0.012 + hard + G.sc[-G.S] * 0.01 - G.sc[G.S] * 0.015 };
      c.tx = e.x; c.tz = e.z;
    }
    if (u >= c.plan.hitU && !c.plan.done) {
      c.plan.done = true; const sp = pos(s, s.t), d = Math.hypot(sp.x - c.x, sp.z - c.z);
      if (d < 1.5 && !c.plan.miss) { const ns = hit(-G.S, 0.35 + Math.random() * 0.6, { x: c.x, z: c.z }, false); c.m.stroke && c.m.stroke(ANIM[ns.k]); }
      else c.m.stroke && c.m.stroke(sp.y > 1.6 ? 'clear' : 'fore');   // swings and misses; the point comes when it lands
    }
    if (u > 1.14) point(G.S);
  }
  function cpuMove(dt) {
    const c = G.cpu, C = G.C, sgn = -G.S;
    if (G.phase !== 'fly' || !G.shot || G.shot.by === -G.S) { c.tx = sgn * (G.pb ? 2.6 : 3.2); c.tz = C.cz; }   // back to base
    const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz), sp = Math.min(d, (G.pb ? 3.8 : 4.4) * dt);
    if (d > 0.05) { c.x += dx / d * sp; c.z += dz / d * sp; }
    c.x = sgn > 0 ? clamp(c.x, 0.5, C.cw + 0.8) : clamp(c.x, -C.cw - 0.8, -0.5); c.z = clamp(c.z, C.cz - C.cd / 2 - 0.6, C.cz + C.cd / 2 + 0.6);
    c.m.group.position.set(c.x + G.ox, 0, c.z);
    const moving = d > 0.15 && !(c.m.stroking && c.m.stroking());
    c.m.group.rotation.y = moving ? Math.atan2(dx, dz) : (sgn > 0 ? -Math.PI / 2 : Math.PI / 2);
    c.m.animate(dt, moving ? 4 : 0, false);
  }

  // keep the player on their own half (and on the court, so the match can't walk out of the door)
  function clampPlayer(p) {
    if (!G) return;
    const C = G.C, lo = 0.45, hi = C.cw + 1.0, lx = p.x - G.ox;
    p.x = G.ox + (G.S > 0 ? clamp(lx, lo, hi) : clamp(lx, -hi, -lo));
    p.z = clamp(p.z, C.cz - C.cd / 2 - 0.9, C.cz + C.cd / 2 + 0.7);
    p.sync && p.sync();
  }

  // ---------------- network ----------------
  // r: the sender (remote player), t: event type, d: data, here: am I in the same hall
  function onNet(r, t, d, here, inside) {
    if (!d || typeof d !== 'object') return;
    const kind = d.k2 === 'pickleball' ? 'pickleball' : d.k2 === 'takraw' ? 'takraw' : 'badminton';
    const mine = G && G.mode === 'pvp' && r.peer === G.peer;
    if (t === 'rkHit') {
      if (r.model && r.model.racket) { r.model.racket(kind); r.model.stroke(ANIM[d.k] || 'fore'); }
      const s = unpackShot(kind, d); if (!s) return;
      s.t = Math.min(lag(), s.T * 0.35);
      if (mine) {
        if (Array.isArray(d.sc)) { G.sc[1] = +d.sc[0] || 0; G.sc[-1] = +d.sc[1] || 0; }
        if (G.phase === 'end') return;
        G.shot = s; G.phase = 'fly'; G.rally = s.k === 'serve' ? 0 : G.rally + 1; G.longest = Math.max(G.longest, G.rally); G.mark.visible = true;
        A().noise && A().noise(0.05, 3800, 0.2); hudSet(); hint(CALL[s.k] || '');
      } else if (here && inside && inside.court && inside.kind === kind && !(G && G.room === inside && (G.C.idx || 0) === (d.c | 0))) {
        // watching someone else's match: a shuttle per court, so every court in the hall is live
        const ci = d.c | 0, C = (inside.courts && inside.courts[ci]) || inside.court;
        let w = specs[ci]; if (!w || w.room !== inside) { if (w) specDrop(ci); w = specs[ci] = { room: inside, kind, ox: C.cx || 0, mesh: shuttleMesh(kind), shadow: blob(0.07, '#000000', 0.22) }; inside.scene.add(w.mesh, w.shadow); }
        w.shot = s; w.idle = 0;
      }
    } else if (t === 'rkPt') {
      if (mine) {
        if (G.phase === 'end') return;
        const w = d.w > 0 ? 1 : -1;
        // their report wins: set the score just before theirs, then score the point here
        if (Array.isArray(d.sc)) { G.sc[1] = +d.sc[0] || 0; G.sc[-1] = +d.sc[1] || 0; G.sc[w] = Math.max(0, G.sc[w] - 1); }
        point(w, true);
      } else if (here && Array.isArray(d.sc) && MGC.rally.onWatchPoint) MGC.rally.onWatchPoint(r, d);
    } else if (t === 'rkQ') {
      if (r.model && r.model.racket) r.model.racket(null);
      if (mine && G.phase !== 'end') { G.cfg.toast && G.cfg.toast(`${G.oppName} quit the match. You win by walkover!`, 'good'); finish(true, true); }
    }
  }
  const specs = {};
  function specTick(dt, inside) {
    for (const ci in specs) {
      const w = specs[ci];
      if (w.room !== inside) { specDrop(ci); continue; }
      if (w.shot) { w.shot.t += dt; placeShuttle(w.mesh, w.shadow, w.shot, w.ox); if (w.shot.t > w.shot.T * 1.6) { w.idle += dt; if (w.idle > 8) specDrop(ci); } }
    }
    spec = Object.values(specs)[0] || null;   // (kept for the old debug hook)
  }
  function specDrop(ci) { const w = specs[ci]; if (!w) return; w.mesh.parent && w.mesh.parent.remove(w.mesh); w.shadow.parent && w.shadow.parent.remove(w.shadow); delete specs[ci]; }
  function specClear() { for (const ci in specs) specDrop(ci); spec = null; }

  // ---------------- ending ----------------
  function finish(win, walkover) {
    if (!G) return;
    const g = G, res = { win: !!win, big: `${g.sc[g.S]} – ${g.sc[-g.S]}`, small: `Longest rally: ${g.longest} hits`, score: g.sc[g.S] * 20 + (win ? 40 : 0), seconds: Math.round(g.T), pvp: g.mode === 'pvp', walkover: !!walkover, opp: g.oppName };
    end(false);
    g.cfg.onEnd && g.cfg.onEnd(res);
  }
  function quit() {
    if (!G) return; const g = G;
    if (g.mode === 'pvp' && g.cfg.send) g.cfg.send('*', 'rkQ', { o: g.peer, k2: g.kind });
    end(false); g.cfg.onEnd && g.cfg.onEnd(null);
  }
  function end(silent) {
    if (!G) return; const g = G; G = null;
    [g.mesh, g.shadow, g.mark].forEach(m => m.parent && m.parent.remove(m));
    g.cfg.player.model.racket && g.cfg.player.model.racket(null);
    const coach = g.C.coach || g.room.coach, home = g.C.coachHome || g.room.coachHome;
    if (coach) { coach.rally = false; coach.racket && coach.racket(null); if (home) { coach.group.position.set(home.x, 0, home.z); coach.group.rotation.y = home.yaw; } }
    const r = g.mode === 'pvp' && g.cfg.remote && g.cfg.remote(); if (r && r.model && r.model.racket) r.model.racket(null);
    hudShow(false); void silent;
  }

  MGC.rally = { start, active, update, press, clampPlayer, onNet, quit, court: () => (G && G.C && (G.C.idx || 0)), _spec: () => spec, _specs: () => specs, peer: () => (G && G.peer) || null, kind: () => (G && G.kind) || null, _state: () => G, _pos: pos, _make: makeShot };
})();
