// Bowling & futsal in 3D at Pusat Sukan Jaguh: play solo (vs the house / the keeper) or against another player in the hall;
// everyone in the hall sees the rolls and the penalties.
//
// Bowling: aim, then power. The roll is a deterministic little physics sim (fixed step, no randomness) so every client
// replays the same roll from the same inputs; the bowler also sends which pins fell, and that is what counts.
// PvP bowling = two neighbouring lanes, both bowl 5 frames at their own pace, higher total wins.
//
// Futsal: aim, then power, kick. PvP = penalty duel, 5 kicks each, taking turns in goal. The keeper commits to a dive
// (left / middle / right) while the shooter aims; the shooter's client settles the kick from both choices and sends the result.
(function () {
  const MGC = (window.MGC = window.MGC || {});
  const U = MGC.util;
  const Au = () => MGC.audio || {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const FRAMES = 5, KICKS = 5;
  let G = null;                 // my game
  const watch = {};             // other players' rolls / kicks I'm watching: peer → state
  let hudEl = null;

  // ---------------- HUD ----------------
  function hud() {
    if (hudEl) return hudEl;
    hudEl = document.createElement('div'); hudEl.id = 'arcHud';
    hudEl.innerHTML = `<div class="rk-score"><b class="rk-me"></b><span class="rk-mid"></span><b class="rk-op"></b></div><div class="ar-meter"><i></i><em></em></div><div class="rk-hint"></div>
      <div class="ar-dive"><button data-d="-1" type="button">◀ Kiri</button><button data-d="0" type="button">● Tengah</button><button data-d="1" type="button">Kanan ▶</button></div>
      <button class="rk-hit" type="button">🎳 GOLEK!</button><button class="rk-x" type="button" aria-label="Quit" title="Quit">✕</button>`;
    document.body.appendChild(hudEl);
    hudEl.querySelector('.rk-hit').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); press(); });
    hudEl.querySelectorAll('.ar-dive button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); dive(+b.dataset.d); }));
    hudEl.querySelector('.rk-x').onclick = e => { e.stopPropagation(); quit(); };
    return hudEl;
  }
  function hudShow(on) { hud().hidden = !on; document.body.classList.toggle('rallying', !!on); }
  function hint(t, cls) { if (!G) return; const el = hud().querySelector('.rk-hint'); el.textContent = t; el.className = 'rk-hint' + (cls ? ' ' + cls : ''); G.hintT = 2; }
  function hudSet() {
    if (!G) return; const h = hud(), bw = G.kind === 'bowling';
    h.querySelector('.rk-me').textContent = bw ? `${G.myName} ${G.total}` : `${G.myName} ${G.goals}`;
    h.querySelector('.rk-op').textContent = G.mode === 'pvp' ? (bw ? `${G.opp.total} ${G.oppName}` : `${G.opp.goals} ${G.oppName}`) : '';
    h.querySelector('.rk-mid').textContent = bw ? `Frame ${Math.min(FRAMES, G.frame + 1)}/${FRAMES} · ball ${G.ball}` + (G.mode === 'cpu' ? ' · 45+ wins' : '') : G.mode === 'pvp' ? `Kick ${Math.min(KICKS * 2, G.round + 1)}/${KICKS * 2}` : `Shot ${Math.min(KICKS, G.round + 1)}/${KICKS} · 3 goals wins`;
    const hit = h.querySelector('.rk-hit'), meter = h.querySelector('.ar-meter'), dv = h.querySelector('.ar-dive');
    const myTurn = bw ? G.phase === 'aim' || G.phase === 'power' : G.shooter === G.S && (G.phase === 'aim' || G.phase === 'power');
    hit.textContent = bw ? '🎳 GOLEK!' : '⚽ SEPAK!'; hit.style.visibility = myTurn ? '' : 'hidden';
    meter.style.visibility = G.phase === 'power' && myTurn ? '' : 'hidden';
    dv.style.display = !bw && G.mode === 'pvp' && G.shooter !== G.S && (G.phase === 'aim' || G.phase === 'power') && G.myDive === null ? '' : 'none';
  }
  function meterSet(v, sweet) { const m = hud().querySelector('.ar-meter'); m.querySelector('i').style.width = Math.round(v * 100) + '%'; m.querySelector('em').style.left = Math.round(sweet[0] * 100) + '%'; m.querySelector('em').style.width = Math.round((sweet[1] - sweet[0]) * 100) + '%'; }

  // ---------------- bowling physics (deterministic) ----------------
  const BALL_R = 0.11, PIN_R = 0.065, LANE_HALF = 0.62;
  function rollSim(laneX, foulZ, pinZ, standing, inp) {
    // inp: { x0 (offset on the foul line), ang (radians, + = to the right), pow 0..1, hook (curve) } → { path: [{x,z,t}], fall: [{i, t, vx, vz}] }
    const pins = []; let k = 0;
    for (let row = 0; row < 4; row++) for (let j = 0; j <= row; j++) { pins.push({ i: k, x: laneX + (j - row / 2) * 0.22, z: pinZ - row * 0.25, up: standing[k], vx: 0, vz: 0, hit: -1 }); k++; }
    let bx = laneX + inp.x0, bz = foulZ - 0.3, sp = 5.5 + inp.pow * 4.5, dir = inp.ang, gut = false, t = 0;
    const path = [], fall = [], DT = 1 / 120;
    for (let n = 0; n < 1200; n++) {
      t += DT;
      if (!gut) { dir += inp.hook * DT * (bz < foulZ - 3 ? 1.6 : 0.3); bx += Math.sin(dir) * sp * DT; bz -= Math.cos(dir) * sp * DT; if (Math.abs(bx - laneX) > LANE_HALF + 0.05) { gut = true; bx = laneX + Math.sign(bx - laneX) * 0.8; } }
      else bz -= sp * DT;
      if (n % 3 === 0) path.push({ x: bx, z: bz, t, gut });
      // ball → pins
      if (!gut) for (const p of pins) if (p.up && Math.hypot(p.x - bx, p.z - bz) < BALL_R + PIN_R + 0.02) {
        p.up = false; p.hit = t; const dx = p.x - bx, dz = p.z - bz, d = Math.hypot(dx, dz) || 1; p.vx = dx / d * sp * 0.55 + Math.sin(dir) * sp * 0.25; p.vz = dz / d * sp * 0.55 - Math.cos(dir) * sp * 0.35; sp *= 0.93; fall.push({ i: p.i, t, vx: p.vx, vz: p.vz });
      }
      // flying pins → standing pins (the chain reaction that makes strikes)
      for (const p of pins) if (!p.up && p.hit >= 0 && t - p.hit < 0.6) {
        p.x += p.vx * DT; p.z += p.vz * DT; p.vx *= 0.985; p.vz *= 0.985;
        for (const q of pins) if (q.up && Math.hypot(q.x - p.x, q.z - p.z) < PIN_R * 2 + 0.03 && Math.hypot(p.vx, p.vz) > 0.8) {
          q.up = false; q.hit = t; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1, v = Math.hypot(p.vx, p.vz) * 0.7; q.vx = dx / d * v; q.vz = dz / d * v; fall.push({ i: q.i, t, vx: q.vx, vz: q.vz });
        }
      }
      if (bz < pinZ - 1.3) break;
    }
    return { path, fall, gut, end: t };
  }
  const maskOf = fall => fall.reduce((m, f) => m | (1 << f.i), 0);

  function laneReset(rack, mask) {   // mask: pins still standing (bit set = standing); missing → full rack
    rack.forEach((g, i) => { const on = mask === undefined || (mask >> i) & 1; g.visible = !!on; g.position.copy(g.userData.home); g.rotation.set(0, 0, 0); });
  }
  // play a roll on a lane: returns a player state stepped by tickRoll
  function startRoll(room, laneI, standingMask, inp, ballMesh) {
    const L = room.lanes, x = L.xs[laneI], standing = []; for (let i = 0; i < 10; i++) standing.push(!!((standingMask >> i) & 1));
    const sim = rollSim(x, L.foulZ, L.pinZ, standing, inp);
    return { sim, t: -0.45, lane: laneI, ball: ballMesh, rack: L.pins[laneI], falls: sim.fall.map(f => ({ ...f, done: false })) };
  }
  function tickRoll(R, dt) {
    R.t += dt; if (R.t < 0) return false;   // the arm swing before release
    const P = R.sim.path; let a = P[P.length - 1];
    for (let i = 0; i < P.length; i++) if (P[i].t >= R.t) { a = P[i]; break; }
    R.ball.visible = R.t < R.sim.end + 0.2; R.ball.position.set(a.x, a.gut ? 0.05 : BALL_R, a.z); R.ball.rotation.x -= dt * 18;
    for (const f of R.falls) if (R.t >= f.t) {   // a pin goes down: slides away and tips over
      const g = R.rack[f.i], k = Math.min(1, (R.t - f.t) / 0.5); if (!g) continue;
      g.position.set(g.userData.home.x + f.vx * 0.18 * k, 0, g.userData.home.z + f.vz * 0.18 * k);
      g.rotation.set(-Math.sign(f.vz || -1) * 1.45 * k, 0, -Math.sign(f.vx || 1) * 0.8 * k);
      if (!f.done) { f.done = true; Au().noise && Au().noise(0.05, 1800 + f.i * 120, 0.12); }
    }
    return R.t > R.sim.end + 0.9;
  }
  function ballMesh(col) { const m = new THREE.Group(); U.mesh(U.sphereGeo(BALL_R, 14), U.M(col), 0, 0, 0, m); for (const [x, y] of [[0.03, 0.06], [-0.03, 0.06], [0, 0.09]]) U.mesh(U.sphereGeo(0.015, 6), U.M('#1b1f2a'), x, y, BALL_R * 0.75, m); m.traverse(o => { if (o.isMesh) o.castShadow = false; }); return m; }

  // ---------------- futsal ----------------
  const GOAL_HALF = 1.45, GOAL_H = 1.9;
  function shotOutcome(tx, ty, pow, keeperX) {   // tx, ty: target in the goal mouth (m); keeperX: where the keeper dives (m)
    if (Math.abs(tx) > GOAL_HALF || ty > GOAL_H || pow > 0.97) return 'miss';
    const reach = 0.75 - pow * 0.3, corner = Math.abs(tx) > 1.15 && ty > 1.3;   // hard & high to the corner beats anyone
    if (!corner && Math.abs(tx - keeperX) < reach && ty < 1.75) return 'save';
    return 'goal';
  }
  function tickKick(K, dt) {
    K.t += dt; const k = K.k;
    const T = 0.62 - k.pow * 0.22;
    if (K.t < 0) { K.b.position.set(K.from.x, 0.22, K.from.z); return false; }
    const u = Math.min(1, K.t / T), gz = -5.4, cx = K.cx || 0;   // cx: which goal (the hall has three)
    let x = lerp(K.from.x, cx + k.tx, u), y = lerp(0.22, k.res === 'miss' && k.ty > GOAL_H ? k.ty + 0.6 : k.ty, u) + Math.sin(u * Math.PI) * 0.35, z = lerp(K.from.z, gz, u);
    if (u >= 1) { const v = K.t - T;
      if (k.res === 'save') { x = cx + k.tx + v * 1.5 * Math.sign(k.tx || 1); z = gz + v * 4; y = Math.max(0.22, k.ty - v * 4); }
      else if (k.res === 'goal') { z = gz - Math.min(0.35, v * 2); y = Math.max(0.22, k.ty - v * 3); }
      else { z = gz - v * 3; y = k.ty + 0.6 - v * 2; } }
    K.b.position.set(x, y, z); K.b.rotation.x -= dt * 20;
    // keeper dives sideways (and lies down) toward kx
    const kp = K.keeper; if (kp && kp.group) { const d = clamp((K.t + 0.15) / 0.35, 0, 1); if (K.npcKeeper) kp.group.position.x = cx + k.kx * d * 0.8; kp.group.rotation.z = -Math.sign(k.kx) * 1.2 * d * (Math.abs(k.kx) > 0.2 ? 1 : 0); if (K.npcKeeper) kp.group.position.y = Math.abs(k.kx) > 0.2 ? Math.sin(d * Math.PI) * 0.35 : d * 0.25; }
    if (!K.cheered && u >= 1) { K.cheered = true; if (k.res === 'goal') { Au().success && Au().success(); } else Au().slap && Au().slap(); }
    return K.t > T + 1.4;
  }
  function keeperReset(kp, home) { if (!kp || !kp.group) return; kp.group.position.set(home.x, 0, home.z); kp.group.rotation.set(0, home.yaw, 0); }

  // ---------------- the game ----------------
  function start(cfg) {
    end();
    const room = cfg.room; if (!room || (cfg.kind === 'bowling' ? !room.lanes : !room.futsal)) return false;
    G = { cfg, room, kind: cfg.kind, mode: cfg.mode, S: cfg.side > 0 ? 1 : -1, peer: cfg.peer || null, myName: cfg.myName || 'You', oppName: cfg.oppName || '', T: 0, hintT: 0, quiet: 0,
      phase: 'aim', aim: 0, aimT: 0, pow: 0, powT: 0, total: 0, goals: 0, frame: 0, ball: 1, standing: 1023, strikes: 0, opp: { total: 0, frame: 0, goals: 0, done: false }, round: 0, shooter: 1, myDive: null, oppDive: null, roll: null, kick: null, seq: 0 };
    const p = cfg.player;
    if (G.kind === 'bowling') {
      // lanes from the booking: yours, and (a duel) the one next to it; the challenger takes the left one
      const L0 = cfg.lane != null ? cfg.lane : 2; G.lane = G.mode === 'pvp' ? (G.S > 0 ? L0 : L0 + 1) : L0; G.oppLane = G.mode === 'pvp' ? (G.S > 0 ? L0 + 1 : L0) : undefined;
      G.ballM = ballMesh(['#5b3fa0', '#e0473a', '#3d7fd1', '#3fa66a'][G.lane % 4]); room.scene.add(G.ballM); G.ballM.visible = false;
      // the aim: an arrow on the lane in front of you plus a dotted line showing where the ball will start rolling
      G.arrow = new THREE.Group(); room.scene.add(G.arrow);
      { const m = new THREE.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: 0.9, depthWrite: false });
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 3), m); tip.rotation.x = -Math.PI / 2; tip.position.z = -3.2; G.arrow.add(tip);
        for (let k = 0; k < 9; k++) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.18), m); d.rotation.x = -Math.PI / 2; d.position.z = -0.4 - k * 0.32; G.arrow.add(d); } G.arrow.renderOrder = 4; }
      laneReset(room.lanes.pins[G.lane]); if (G.mode === 'pvp') laneReset(room.lanes.pins[G.oppLane]);
      p.x = room.lanes.xs[G.lane]; p.z = room.lanes.foulZ + 0.45; p.yaw = Math.PI;
    } else {
      G.F = (cfg.goal != null && room.futsals && room.futsals[cfg.goal]) || room.futsal; G.shooter = G.mode === 'pvp' ? 1 : G.S;   // host shoots first
      if (G.mode === 'pvp') { G.F.keeper.group.visible = false; }   // the other player keeps goal
      G.aimM = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 24), new THREE.MeshBasicMaterial({ color: '#e0473a', side: THREE.DoubleSide, transparent: true, opacity: 0.9 })); room.scene.add(G.aimM);
      placeFutsal();
    }
    p.sync && p.sync();
    hudShow(true); hudSet(); hint(G.kind === 'bowling' ? 'Aim: press GOLEK when the arrow points the way you want' : G.shooter === G.S ? 'Aim: press SEPAK when the target is where you want' : `${G.oppName} shoots · pick your dive!`);
    return true;
  }
  const active = () => !!G;
  // where the futsal players stand this round
  function placeFutsal() {
    const p = G.cfg.player, F = G.F, iShoot = G.shooter === G.S;
    if (iShoot) { p.x = F.spot.x; p.z = F.spot.z + 0.9; p.yaw = Math.PI; }
    else { p.x = F.cx || 0; p.z = F.keeperHome.z; p.yaw = 0; }
    p.sync && p.sync(); G.myDive = null; G.oppDive = null; G.phase = 'aim'; G.aimT = Math.random() * 6; G.wait = 0;
    F.ball.position.set(F.spot.x, 0.22, F.spot.z); F.ball.visible = true;
    if (G.mode === 'cpu') keeperReset(F.keeper, F.keeperHome);
    G.aimM.visible = iShoot; hudSet();
  }

  function press() {
    if (!G) return;
    if (G.kind === 'bowling') {
      if (G.phase === 'aim') { G.phase = 'power'; G.powT = 0; Au().click && Au().click(); hint('Power: stop in the gold zone'); hudSet(); return; }
      if (G.phase === 'power') {
        // over-powered throws hook away; under-powered ones just roll softer
        const off = G.pow - 0.82, inp = { x0: G.aimX, ang: G.aimA, pow: G.pow, hook: clamp(off > 0 ? off * 0.9 : off * 0.12, -0.12, 0.12) * (G.aimX >= 0 ? -1 : 1) };
        roll(inp, true); return;
      }
      return;
    }
    // futsal shooter
    if (G.shooter !== G.S) return;
    if (G.phase === 'aim') { G.phase = 'power'; G.powT = 0; Au().click && Au().click(); hint('Power: hard = fast, too hard = over the bar'); hudSet(); return; }
    if (G.phase === 'power') { G.phase = 'locked'; G.lockPow = G.pow; G.lockT = 0; hudSet(); if (G.mode === 'cpu') kickNow(); else hint(G.oppDive !== null ? '' : `Waiting for ${G.oppName} to choose a dive…`); }
  }
  function dive(d) {
    if (!G || G.kind !== 'futsal' || G.mode !== 'pvp' || G.shooter === G.S || G.myDive !== null || G.phase === 'kick') return;
    G.myDive = clamp(d, -1, 1); G.cfg.send && G.cfg.send(G.peer, 'fsDive', { d: G.myDive, n: G.round, k2: 'futsal' });
    hint(G.myDive < 0 ? 'You dive left' : G.myDive > 0 ? 'You dive right' : 'You stay in the middle'); hudSet();
  }

  // ---------------- bowling turns ----------------
  function roll(inp, mine) {
    const before = G.standing;
    G.phase = 'roll'; G.cfg.player.model.stroke('bowl');
    G.roll = startRoll(G.room, G.lane, before, inp, G.ballM); G.arrow.visible = false;
    const fallen = maskOf(G.roll.sim.fall) & before, down = popcount(fallen);
    G.lastDown = down; G.standing = before & ~fallen;
    if (mine && G.cfg.send) G.cfg.send('*', 'bwRoll', { k2: 'bowling', l: G.lane, s: before, i: [Math.round(inp.x0 * 1000), Math.round(inp.ang * 1000), Math.round(inp.pow * 1000), Math.round(inp.hook * 1000)], m: fallen, tot: G.total + scoreFor(down, before), f: G.frame + (G.ball === 2 || G.standing === 0 ? 1 : 0), o: G.peer });
    hudSet();
  }
  const popcount = m => { let n = 0; while (m) { n += m & 1; m >>= 1; } return n; };
  function scoreFor(down, before) { const cleared = (before & ~0) && down === popcount(before); return cleared ? (G.ball === 1 ? 15 : down + 2) : down; }   // strike 15, spare = pins + 2 (≈ the old 12 a frame)
  function afterRoll() {
    const down = G.lastDown, before = G.standing | 0, cleared = G.standing === 0;
    G.total += cleared ? (G.ball === 1 ? 15 : down + 2) : down;
    if (cleared && G.ball === 1) { G.strikes++; hint('STRIKE! 🎳', 'good'); Au().success && Au().success(); G.cfg.player.model.cheer(1.4); }
    else if (cleared) { hint('Spare!', 'good'); Au().success && Au().success(); }
    else hint(down ? `${down} pin${down > 1 ? 's' : ''}` : 'Longkang! Gutter!', down ? '' : 'bad');
    void before;
    if (cleared || G.ball === 2) { G.frame++; G.ball = 1; G.standing = 1023; laneReset(G.room.lanes.pins[G.lane]); }
    else { G.ball = 2; laneReset(G.room.lanes.pins[G.lane], G.standing); }
    G.ballM.visible = false; G.roll = null;
    if (G.frame >= FRAMES) { G.phase = 'done'; hint(G.mode === 'pvp' && !G.opp.done ? `Done! Waiting for ${G.oppName}…` : ''); checkBowlEnd(); }
    else { G.phase = 'aim'; G.aimT = 0; G.arrow.visible = true; }
    hudSet();
  }
  function checkBowlEnd() {
    if (G.mode === 'cpu') { finish(G.total >= 45, `${G.total} pts`, `${G.strikes} strike${G.strikes === 1 ? '' : 's'} in 5 frames (45+ wins)`, G.total); return; }
    if (G.frame >= FRAMES && G.opp.done) finish(G.total > G.opp.total, `${G.total} – ${G.opp.total}`, G.total === G.opp.total ? 'Seri! A draw.' : `${G.strikes} strike${G.strikes === 1 ? '' : 's'}`, G.total, G.total === G.opp.total);
  }

  // ---------------- futsal turns ----------------
  function kickNow() {
    const kx = G.mode === 'cpu' ? (Math.random() < 0.45 ? Math.sign(G.lockX) * (0.6 + Math.random() * 0.6) : (Math.random() * 2 - 1) * 1.2) : (G.oppDive || 0) * 1.0;
    const res = shotOutcome(G.lockX, G.lockY, G.lockPow, kx);
    const k = { tx: G.lockX, ty: G.lockY, pow: G.lockPow, kx, res, by: G.S };
    if (G.cfg.send) G.cfg.send('*', 'fsRes', { gi: G.F.idx || 0, k2: 'futsal', n: G.round, by: G.S, tx: Math.round(k.tx * 100), ty: Math.round(k.ty * 100), p: Math.round(k.pow * 100), kx: Math.round(kx * 100), r: res, g: [G.S > 0 ? G.goals + (res === 'goal' ? 1 : 0) : G.opp.goals, G.S > 0 ? G.opp.goals : G.goals + (res === 'goal' ? 1 : 0)], o: G.peer });
    showKick(k);
  }
  function showKick(k) {
    G.phase = 'kick'; G.aimM.visible = false;
    const shooterModel = k.by === G.S ? G.cfg.player.model : (G.cfg.remote && G.cfg.remote() && G.cfg.remote().model);
    if (shooterModel && shooterModel.stroke) shooterModel.stroke('kick');
    const keeperModel = G.mode === 'cpu' ? G.F.keeper : k.by === G.S ? (G.cfg.remote && G.cfg.remote() && G.cfg.remote().model) : G.cfg.player.model;
    G.kick = { k, t: -0.55, b: G.F.ball, keeper: keeperModel, npcKeeper: G.mode === 'cpu', from: { x: G.F.spot.x, z: G.F.spot.z }, cx: G.F.cx || 0 };
    if (keeperModel && keeperModel.cheer && Math.abs(k.kx) > 0.2) keeperModel.cheer(0.8);
    hudSet();
  }
  function afterKick() {
    const k = G.kick.k, mine = k.by === G.S;
    if (k.res === 'goal') { if (mine) G.goals++; else G.opp.goals++; }
    hint(k.res === 'goal' ? (mine ? 'GOOOL! ⚽' : `${G.oppName} scores`) : k.res === 'save' ? (mine ? 'Saved by the keeper!' : 'SAVE! 🧤') : (mine ? 'Tinggi sangat! Miss!' : `${G.oppName} misses!`), (k.res === 'goal') === mine ? 'good' : 'bad');
    const km = G.kick.keeper; if (km && km.group) { km.group.rotation.z = 0; km.group.position.y = 0; }
    G.kick = null; G.round++;
    const totalKicks = G.mode === 'pvp' ? KICKS * 2 : KICKS;
    if (G.round >= totalKicks) {
      if (G.mode === 'cpu') finish(G.goals >= 3, `${G.goals} / ${KICKS} goals`, '3 or more goals wins', G.goals * 20);
      else finish(G.goals > G.opp.goals, `${G.goals} – ${G.opp.goals}`, G.goals === G.opp.goals ? 'Seri! A draw.' : 'Penalty duel', G.goals * 20, G.goals === G.opp.goals);
      return;
    }
    if (G.mode === 'pvp') G.shooter = -G.shooter;
    G.phase = 'between'; G.wait = 1.0; hudSet();
  }

  // ---------------- per frame ----------------
  function update(dt, inside) {
    for (const k in watch) watchTick(k, dt, inside);
    if (!G) return;
    if (inside !== G.room) { quit(); return; }
    G.T += dt; if (G.hintT > 0) { G.hintT -= dt; if (G.hintT <= 0) hud().querySelector('.rk-hint').textContent = ''; }
    if (G.mode === 'pvp') { const r = G.cfg.remote && G.cfg.remote(); G.quiet = r ? 0 : G.quiet + dt; if (G.quiet > 6) { G.cfg.toast && G.cfg.toast(`${G.oppName} left. You win by walkover!`, 'good'); finish(true, 'Walkover', `${G.oppName} left`, 40, false, true); return; } }
    const p = G.cfg.player;
    if (G.kind === 'bowling') {
      const L = G.room.lanes, lx = L.xs[G.lane];
      if (G.phase === 'aim') { G.aimT += dt; G.aimX = Math.sin(G.aimT * 1.3) * 0.45; G.aimA = -G.aimX * 0.05; /* from the side you angle in toward the pocket */ G.arrow.visible = true; G.arrow.position.set(lx + G.aimX, 0.04, L.foulZ); G.arrow.rotation.y = -G.aimA; p.x = lx + G.aimX; }
      if (G.phase === 'power') { G.powT += dt; G.pow = (1 - Math.cos(G.powT * 3.4)) / 2; meterSet(G.pow, [0.76, 0.88]); }
      if (G.phase === 'roll' && G.roll && tickRoll(G.roll, dt)) { afterRoll(); if (!G) return; }
      p.z = L.foulZ + 0.45; p.yaw = Math.PI;
    } else {
      const F = G.F, iShoot = G.shooter === G.S;
      if (iShoot && (G.phase === 'aim' || G.phase === 'power')) {
        if (G.phase === 'aim') { G.aimT += dt; G.aimX = Math.sin(G.aimT * 1.5) * 1.55; G.aimY = 0.95 + Math.sin(G.aimT * 2.3 + 1) * 0.85; }
        if (G.phase === 'power') { G.powT += dt; G.pow = (1 - Math.cos(G.powT * 3.0)) / 2; meterSet(G.pow, [0.7, 0.92]); }
        G.lockX = G.aimX; G.lockY = G.aimY; G.aimM.position.set((F.cx || 0) + G.aimX, G.aimY, F.goalZ + 0.02); G.aimM.visible = true;
        if (G.mode === 'pvp' && G.T - (G.turnT || 0) > 12 && G.phase === 'aim') press();   // don't stall the duel
      }
      if (G.phase === 'locked') { G.lockT += dt; if (G.mode === 'pvp' && (G.oppDive !== null || G.lockT > 5)) kickNow(); if (!G) return; }
      if (G.phase === 'kick' && G.kick && tickKick(G.kick, dt)) { afterKick(); if (!G) return; }
      if (G.phase === 'between') { G.wait -= dt; if (G.wait <= 0) { G.turnT = G.T; placeFutsal(); hint(G.shooter === G.S ? 'Your kick: aim' : `${G.oppName} shoots · pick your dive (◀ ● ▶)`); } }
      // stand still in your role
      if (G.phase !== 'kick') { if (iShoot) { p.x = F.spot.x; p.z = F.spot.z + 0.9; p.yaw = Math.PI; } else { p.x = F.cx || 0; p.z = F.keeperHome.z; p.yaw = 0; } }   // the keeper doesn't lean: that would give the dive away
      else if (!iShoot && G.kick) { p.x = (F.cx || 0) + G.kick.k.kx * clamp((G.kick.t + 0.15) / 0.35, 0, 1) * 0.8; p.z = F.keeperHome.z; }   // I'm in goal: my own dive
    }
    p.sync && p.sync();
  }
  function holdPlayer(p) { void p; }   // positions are set in update()

  // ---------------- network ----------------
  function onNet(r, t, d, here, inside) {
    if (!d || typeof d !== 'object') return;
    const mine = G && G.mode === 'pvp' && r.peer === G.peer;
    if (t === 'bwRoll') {
      if (r.model && r.model.stroke) r.model.stroke('bowl');
      if (!(here && inside && inside.lanes)) return;
      const lane = clamp(d.l | 0, 0, 4), i = Array.isArray(d.i) ? d.i.map(v => (+v || 0) / 1000) : [0, 0, 0.8, 0];
      const w = watch[r.peer] = watch[r.peer] && watch[r.peer].room === inside ? watch[r.peer] : { room: inside, ball: ballMesh(['#5b3fa0', '#e0473a', '#3d7fd1', '#3fa66a'][lane % 4]) };
      if (!w.ball.parent) inside.scene.add(w.ball);
      laneReset(inside.lanes.pins[lane], d.s | 0);
      w.roll = startRoll(inside, lane, d.s | 0, { x0: i[0], ang: i[1], pow: i[2], hook: i[3] }, w.ball);
      const m = d.m | 0; w.roll.falls = w.roll.falls.filter(f => (m >> f.i) & 1);   // the bowler's result is what counts
      w.after = (d.s | 0) & ~m; w.lane = lane; w.idle = 0;
      if (mine) { G.opp.total = +d.tot || 0; G.opp.frame = +d.f || 0; G.opp.done = G.opp.frame >= FRAMES; hudSet(); if (G.opp.done && G.phase === 'done') checkBowlEnd(); }
    } else if (t === 'fsDive') {
      if (mine && G.shooter === G.S && (+d.n | 0) === G.round) G.oppDive = clamp(+d.d || 0, -1, 1);
    } else if (t === 'fsRes') {
      const k = { tx: (+d.tx || 0) / 100, ty: (+d.ty || 0) / 100, pow: (+d.p || 0) / 100, kx: (+d.kx || 0) / 100, res: ['goal', 'save', 'miss'].includes(d.r) ? d.r : 'miss', by: d.by > 0 ? 1 : -1 };
      if (mine) { if (G.phase === 'kick' || G.phase === 'done') return; if ((+d.n | 0) !== G.round) G.round = +d.n | 0; showKick(k); return; }
      if (r.model && r.model.stroke) r.model.stroke('kick');
      if (here && inside && inside.futsal && !(G && G.room === inside && (G.F.idx || 0) === (d.gi | 0))) { const F = (inside.futsals && inside.futsals[d.gi | 0]) || inside.futsal; watch[r.peer] = { room: inside, F, kick: { k, t: -0.55, b: F.ball, keeper: null, from: { x: F.spot.x, z: F.spot.z }, cx: F.cx || 0 }, idle: 0 }; }   // every goal in the hall is live
    } else if (t === 'arQ') {
      if (mine && G.phase !== 'end') { G.cfg.toast && G.cfg.toast(`${G.oppName} quit. You win by walkover!`, 'good'); finish(true, 'Walkover', `${G.oppName} quit`, 40, false, true); }
    }
  }
  function watchTick(k, dt, inside) {
    const w = watch[k];
    if (!w || w.room !== inside) { if (w && w.ball && w.ball.parent) w.ball.parent.remove(w.ball); delete watch[k]; return; }
    if (w.roll && tickRoll(w.roll, dt)) { w.ball.visible = false; laneReset(inside.lanes.pins[w.lane], w.after === 0 ? 1023 : w.after); w.roll = null; }
    if (w.kick && tickKick(w.kick, dt)) { w.kick = null; const F = w.F || inside.futsal; if (F) F.ball.position.set(F.spot.x, 0.22, F.spot.z); }
  }

  // ---------------- ending ----------------
  function finish(win, big, small, score, draw, walkover) {
    if (!G) return; const g = G;
    const res = { win: !!win && !draw, draw: !!draw, big, small, score: score || 0, seconds: Math.round(g.T), pvp: g.mode === 'pvp', walkover: !!walkover, opp: g.oppName };
    end(); g.cfg.onEnd && g.cfg.onEnd(res);
  }
  function quit() { if (!G) return; const g = G; if (g.mode === 'pvp' && g.cfg.send) g.cfg.send('*', 'arQ', { o: g.peer, k2: g.kind }); end(); g.cfg.onEnd && g.cfg.onEnd(null); }
  function end() {
    if (!G) return; const g = G; G = null;
    for (const m of [g.ballM, g.arrow, g.aimM]) if (m && m.parent) m.parent.remove(m);
    if (g.kind === 'bowling') { laneReset(g.room.lanes.pins[g.lane]); if (g.oppLane !== undefined) laneReset(g.room.lanes.pins[g.oppLane]); }
    else { const F = g.F; F.keeper.group.visible = true; keeperReset(F.keeper, F.keeperHome); F.ball.position.set(F.spot.x, 0.22, F.spot.z); F.ball.visible = true;
      const pm = g.cfg.player.model; if (pm && pm.group) { pm.group.rotation.z = 0; pm.group.position.y = 0; } }
    hudShow(false);
  }

  // what the camera should frame while you play: your lane(s), or the goal mouth
  function frame() { if (!G) return null; if (G.kind === 'bowling') { const xs = G.room.lanes.xs, x = G.mode === 'pvp' ? (xs[G.lane] + xs[G.oppLane]) / 2 : xs[G.lane]; return { x, z: -0.9, w: G.mode === 'pvp' ? 3.4 : 2.6 }; } return { x: (G.F && G.F.cx) || 0, z: -3.2, w: 3.4 }; }
  MGC.arcade = { start, active, update, press, dive, holdPlayer, onNet, quit, frame, kind: () => (G && G.kind) || null, peer: () => (G && G.peer) || null, _state: () => G, _sim: rollSim, _outcome: shotOutcome };
})();
