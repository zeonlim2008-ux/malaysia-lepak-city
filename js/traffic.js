// NPC traffic: cars drive on the left along the road grid, pick a direction at junctions, brake for obstacles.
(function () {
  const MGC = (window.MGC = window.MGC || {});
  const U = MGC.util;

  const COLORS = ['#ffd34d', '#7cc6e8', '#ffffff', '#3fa66a', '#8e6cc7', '#f2a0b5', '#2c2620', '#f08a3c', '#c9ced6', '#3d7fd1'];
  const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXY';

  // ---------- Traffic lights: one set of poles per junction, all on the same 20 s cycle ----------
  // x-axis traffic: green 0-8 s, amber 8-10 s, red 10-20 s. z-axis traffic: red 0-10 s, green 10-18 s, amber 18-20 s.
  const CYCLE = 22;   // 8 s green, 2 s amber, 1 s all-red, each way (it was 20 with no all-red)
  MGC.makeLights = function (scene, world) {
    const { ROADS } = MGC.WORLD;
    let T = 0;
    // after each amber both ways stay red for a second (10–11 s and 21–22 s), so a car that went in late on amber is through
    // before the cross traffic gets green
    const state = axis => { const l = T % CYCLE; return axis === 'x' ? (l < 8 ? 'g' : l < 10 ? 'a' : 'r') : (l < 11 ? 'r' : l < 19 ? 'g' : l < 21 ? 'a' : 'r'); };
    const ON = { r: '#ff3b30', a: '#ffb000', g: '#2bd66b' }, OFF = { r: '#4a1c1a', a: '#4a3a12', g: '#163a24' };
    const mats = { x: {}, z: {} };
    for (const ax of ['x', 'z']) for (const c of ['r', 'a', 'g']) mats[ax][c] = new THREE.MeshBasicMaterial({ color: OFF[c] });
    const grp = new THREE.Group(); scene.add(grp);
    const pole = U.M('#3a3f4b'), head = U.M('#22262e'), white = U.M('#fffaf0');
    const disc = new THREE.CircleGeometry(0.15, 14);
    const C = 7.2;
    const junctions = [];
    for (const rx of ROADS) for (const rz of ROADS) {
      junctions.push({ x: rx, z: rz });
      // [poleX, poleZ, axis, facing yaw, arm direction x, arm direction z, stop line]
      const sets = [
        [rx - C, rz - C, 'x', -Math.PI / 2, 0, 1, [rx - 7.4, rz - 3, 0.4, 5.6]],
        [rx + C, rz + C, 'x', Math.PI / 2, 0, -1, [rx + 7.4, rz + 3, 0.4, 5.6]],
        [rx + C, rz - C, 'z', Math.PI, -1, 0, [rx + 3, rz - 7.4, 5.6, 0.4]],
        [rx - C, rz + C, 'z', 0, 1, 0, [rx - 3, rz + 7.4, 5.6, 0.4]],
      ];
      for (const [px, pz, ax, yaw, ax2, az2, sl] of sets) {
        U.mesh(U.cylGeo(0.1, 0.13, 5.2, 8), pole, px, 2.6, pz, grp);
        const arm = U.mesh(new THREE.BoxGeometry(Math.abs(ax2) * 3.4 + 0.1, 0.1, Math.abs(az2) * 3.4 + 0.1), pole, px + ax2 * 1.7, 5.1, pz + az2 * 1.7, grp);
        const hx = px + ax2 * 3.2, hz = pz + az2 * 3.2;
        const h = new THREE.Group(); h.position.set(hx, 4.4, hz); h.rotation.y = yaw; grp.add(h);
        U.mesh(U.roundedBox(0.46, 1.2, 0.34, 0.08), head, 0, 0, 0, h);
        ['r', 'a', 'g'].forEach((c, i) => { const d = new THREE.Mesh(disc, mats[ax][c]); d.position.set(0, 0.38 - i * 0.38, 0.175); h.add(d); const visor = U.mesh(new THREE.BoxGeometry(0.36, 0.04, 0.14), head, 0, 0.5 - i * 0.38, 0.24, h); visor.castShadow = false; });
        // a smaller repeater on the pole at eye level
        const h2 = new THREE.Group(); h2.position.set(px, 2.6, pz); h2.rotation.y = yaw; grp.add(h2);
        U.mesh(U.roundedBox(0.3, 0.8, 0.24, 0.06), head, 0, 0, 0.18, h2);
        ['r', 'a', 'g'].forEach((c, i) => { const d = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), mats[ax][c]); d.position.set(0, 0.25 - i * 0.25, 0.305); h2.add(d); });
        const line = U.mesh(new THREE.BoxGeometry(sl[2], 0.02, sl[3]), white, sl[0], 0.035, sl[1], grp); line.castShadow = false;
        world.colliders.push({ type: 'circle', x: px, z: pz, r: 0.2, h: 0 });
      }
    }
    U.batchStatic(grp);
    return {
      state, junctions, J: 7.5, CYCLE,
      get T() { return T; }, setPhase(ph) { const cur = T % CYCLE; let d = ph - cur; if (d > CYCLE / 2) d -= CYCLE; if (d < -CYCLE / 2) d += CYCLE; if (Math.abs(d) > 0.3) T += d; },
      update(dt) {
        T += dt;
        for (const ax of ['x', 'z']) { const st = state(ax); for (const c of ['r', 'a', 'g']) mats[ax][c].color.set(st === c ? ON[c] : OFF[c]); }
      },
      // the junction box a point is in, or null
      boxAt(x, z) { for (const j of junctions) if (Math.abs(x - j.x) < 7.5 && Math.abs(z - j.z) < 7.5) return j; return null; },
    };
  };

  MGC.makeTraffic = function (scene, n, rnd, opts = {}) {
    let closed = null;   // a closed stretch of road { axis, road, lo, hi } (see setClosed)
    function isClosed(axis, road, pos) { return !!closed && axis === closed.axis && Math.abs(road - closed.road) < 0.5 && pos > closed.lo - 1 && pos < closed.hi + 1; }
    const { ROADS, EXT } = MGC.WORLD;
    const LANE = 2.55, LIM = EXT - 5; // lane centres; parked cars sit at 5.1 m so there is a clear gap
    // Beyond the old square every grid road runs on to the ring road by the sea; cars drive out, join the ring (keeping
    // left), and turn back into town at another road. On the ring a car's pos is metres round it (axis 'ring', dir +1
    // anticlockwise). Without the coast (tests) everything stays inside the old square as before.
    // the game tells us what the player can see (MGC.canSee): cars are only moved, added or removed out of sight
    const seen = (x, z) => { const f = MGC.canSee; return !!(f && f(x, z, 3)); };
    const inTown = t => t.axis !== 'ring' && Math.abs(t.pos) <= LIM + 2;   // in the old city (not out on a road to the sea or the ring)
    const OUT_MAX = 5;   // the coast is quiet: at most this many cars are brought out near you there (the rest stay in town)
    const RING_STOP = 9;   // cars wait this far before the ring road's centre line: clear of both its lanes
    const RINGP = MGC.WORLD.RING || null, spokeEnd = MGC.WORLD.spokeEnd || (() => 0);
    const endOf = (axis, road, sign) => { const e = axis === 'ring' ? 0 : spokeEnd(axis, road, sign); return e ? e - RING_STOP : LIM; };
    const ringPose = (pos, dir, shift = 0) => { const q = RINGP.at(pos), fx = q.fx * dir, fz = q.fz * dir, l = LANE - shift; return { x: q.x + fz * l, z: q.z - fx * l, yaw: Math.atan2(fx, fz) }; };
    const cars = [];
    // lateral coordinate of the lane for a car moving along `axis` in `dir`
    const laneOf = (axis, road, dir) => axis === 'x' ? road - LANE * dir : road + LANE * dir;
    const yawOf = (axis, dir) => axis === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI);

    const plateOf = () => 'W' + LETTERS[Math.floor(rnd() * LETTERS.length)] + LETTERS[Math.floor(rnd() * LETTERS.length)] + ' ' + (100 + Math.floor(rnd() * 8900));
    const BIKE_COLORS = ['#e0473a', '#3d7fd1', '#2c2620', '#ffd34d', '#ffffff', '#3fa66a'];
    // Grob food riders: green jacket and helmet, a big green delivery box on the back
    const GROB_RIDER = () => Object.assign(MGC.randomAppearance(rnd), { shirt: 2, shirtStyle: 2, helmetColor: '#00b14f', pants: 1 });
    let lastMi = 0, sidSeq = 1;
    function makeVehicle(kind, i, grob, forceMi) {
      if (kind === 'bike' && grob) return MGC.makeBike(scene, '#2c2620', plateOf(), { kit: 0, exhaust: 'stock' }, { rider: GROB_RIDER(), grob: true });
      if (kind === 'bike') return MGC.makeBike(scene, BIKE_COLORS[i % BIKE_COLORS.length], plateOf(), { kit: rnd() < 0.25 ? 1 : 0, exhaust: rnd() < 0.3 ? 'bising' : 'stock' }, { rider: MGC.randomAppearance(rnd) });
      if (kind === 'police') { const c = MGC.makeCar(scene, '#ffffff', 'POLIS ' + (20 + i), { color: '#f4f6f8' }); c.police = MGC.dressPolice ? MGC.dressPolice(c) : null; return c; }
      const mi = lastMi = Number.isInteger(forceMi) ? forceMi : Math.floor(rnd() * 6);
      const tc = MGC.makeCar(scene, COLORS[i % COLORS.length], plateOf(), { model: ['myvi', 'saga', 'city', 'vios', 'saga', 'vios'][mi] }); return tc.bakeWheels ? tc.bakeWheels() : tc;   // (fewer draw calls: wheels baked)
    }
    const nBikes = (opts.bikes || 0) + (opts.grob || 0), nPolice = opts.police || 0, nGrob = opts.grob || 0;
    for (let i = 0; i < n + nBikes + nPolice; i++) {
      const kind = i < n ? 'car' : i < n + nBikes ? 'bike' : 'police';
      const grob = kind === 'bike' && i >= n + nBikes - nGrob;
      const t = {
        sid: sidSeq++, ci: i, car: makeVehicle(kind, i, grob), mi: lastMi, kind, grob, axis: rnd() < 0.5 ? 'x' : 'z', road: ROADS[Math.floor(rnd() * ROADS.length)], dir: rnd() < 0.5 ? 1 : -1,
        pos: -LIM + rnd() * LIM * 2, speed: 0, cruise: kind === 'bike' ? 9.5 + rnd() * 3 : kind === 'police' ? 7 : 8 + rnd() * 3, lastInter: null, wait: 0,
      };
      placeClear(t);
      sync(t, true);
      cars.push(t);
    }
    let lights = null;

    // pick a spot in this car's lane that is clear of junctions and other cars (no spawning on top of each other)
    function worldOf(axis, road, dir, pos) { const lat = laneOf(axis, road, dir); return axis === 'x' ? { x: pos, z: lat } : { x: lat, z: pos }; }
    function placeClear(t, avoid) {
      for (let k = 0; k < 40; k++) {
        const p = worldOf(t.axis, t.road, t.dir, t.pos);
        const okJ = !ROADS.some(r => Math.abs(t.pos - r) < 9) && !isClosed(t.axis, t.road, t.pos);
        const okC = cars.every(o => o === t || Math.hypot(o.car.x - p.x, o.car.z - p.z) > 12);
        const okA = !avoid || Math.hypot(avoid.x - p.x, avoid.z - p.z) > 40;
        if (okJ && okC && okA && (k > 30 || !seen(p.x, p.z))) return true;   // a replacement car turns up out of sight
        t.axis = rnd() < 0.5 ? 'x' : 'z'; t.road = ROADS[Math.floor(rnd() * ROADS.length)]; t.dir = rnd() < 0.5 ? 1 : -1; t.pos = -LIM + 4 + rnd() * (LIM * 2 - 8);
      }
      return false;
    }

    // Junction boxes: only cars travelling along the same axis may be inside one at a time, so crossing cars never overlap.
    const J = 7.5, junctions = new Map();
    const jKey = (jx, jz) => jx + ',' + jz;
    function inBox(c, jx, jz, m = 0) { return Math.abs(c.x - jx) < J + m && Math.abs(c.z - jz) < J + m; }

    function target(t) {
      if (t.axis === 'ring') return ringPose(t.pos, t.dir, t.shift || 0);
      let lat = laneOf(t.axis, t.road, t.dir);
      if (t.shift) lat += (t.axis === 'x' ? t.dir : -t.dir) * t.shift; // swing toward the centre line to pass a parked car
      if (t.filt) lat += (t.axis === 'x' ? t.dir : -t.dir) * t.filt;   // motorbikes filtering between the cars to the front at a red light
      return t.axis === 'x' ? { x: t.pos, z: lat } : { x: lat, z: t.pos };
    }
    function sync(t, snap, dt = 0) {
      const p = target(t), yaw = p.yaw !== undefined ? p.yaw : yawOf(t.axis, t.dir);
      const c = t.car;
      if (snap) { c.x = p.x; c.z = p.z; c.yaw = yaw; }
      else {
        const k = Math.min(1, dt * 5);
        c.x = U.lerp(c.x, p.x, k); c.z = U.lerp(c.z, p.z, k);
        let y2 = yaw;
        if (t.latRate && t.axis === 'ring') {   // the swerve: forward along the ring plus the drift towards the centre line
          const sp = Math.max(1.2, Math.abs(t.speed)), fx = Math.sin(yaw), fz = Math.cos(yaw), lr = t.latRate;
          const hy = Math.atan2(fx * sp - fz * lr, fz * sp + fx * lr); y2 = yaw + U.clamp(U.angDiff ? U.angDiff(yaw, hy) : hy - yaw, -0.55, 0.55);
        }
        else if (t.latRate && t.axis !== 'ring') {
          // nose points along the actual path: forward speed plus the sideways swing
          const sp = Math.max(1.2, Math.abs(t.speed)), Fx = t.axis === 'x' ? t.dir : 0, Fz = t.axis === 'x' ? 0 : t.dir, Lx = t.axis === 'x' ? 0 : -t.dir, Lz = t.axis === 'x' ? t.dir : 0;
          const hy = Math.atan2(Fx * sp + Lx * t.latRate, Fz * sp + Lz * t.latRate); y2 = yaw + U.clamp(U.angDiff ? U.angDiff(yaw, hy) : hy - yaw, -0.55, 0.55);
        }
        c.yaw = U.angLerp(c.yaw, y2, Math.min(1, dt * 4));
      }
      c.speed = t.speed; c.y = 0;
      c.sync(dt);
    }

    // obstacles: [{x,z,still}] (player, player car, etc.)
    // ---------- police roadblock: cars and motors in that lane stop one at a time, get checked, then ease round the cones ----------
    let cp = null;   // { id, x, z, axis, road, lat, dur, hold: the vehicle being checked, holdT }
    function setCheckpoint(c) { cp = c ? Object.assign({ hold: null, holdT: 0, dur: 11 }, c) : null; }   // 11 s: long enough for the officer to walk over and the 3-line chat
    function cpTick(dt) {
      if (!cp || !cp.hold) return;
      const h = cp.hold; cp.holdT += dt;
      if (!cars.includes(h) || h.car.health <= 0) { cp.hold = null; return; }
      if (cp.holdT > cp.dur) { h.cpDone = cp.id; h.pass = { phase: 'out', d: 0, t: 0, obs: { x: cp.x, z: cp.z } }; cp.hold = null; }   // waved on: round the cones
    }
    // ---------- a closed stretch of road (the Sunday pasar malam): cars turn back at the barriers, none drive inside ----------
    function setClosed(c) {
      closed = c ? { axis: c.axis, road: c.road, lo: Math.min(c.a, c.b), hi: Math.max(c.a, c.b) } : null;
      if (!closed) return;
      for (let i = 0; i < cars.length; i++) {   // anything already inside the market moves elsewhere
        const t = cars[i]; if (t.rempit || t.remote || t.axis !== closed.axis || Math.abs(t.road - closed.road) > 0.5 || t.pos < closed.lo - 1 || t.pos > closed.hi + 1) continue;
        if (t.rushCar) { cars.splice(i, 1); const k = rush.extra.indexOf(t); if (k >= 0) rush.extra.splice(k, 1); t.car.dispose(); i--; continue; }
        t.car.dispose(); cars[i] = spawn(i, t.kind, t.grob);
      }
    }
    // on the ring road: follow the lane round the coast, brake for whatever is ahead, and now and then turn off it down
    // one of the grid roads back into town
    function ringDrive(t, dt, want, wantObs, hard, hardObs, blocked) {
      t.filt = 0; t.pass = null; const prevShift = t.shift || 0;
      // someone standing (or parked) in the lane: like the town drivers, wait, honk, back up a little, then turn the nose out
      // into the other lane, go round them and pull back in (never sliding sideways)
      const L0 = RINGP.L, oncoming = range => cars.some(o => o !== t && o.axis === 'ring' && o.dir !== t.dir && ((((o.pos - t.pos) * t.dir) % L0) + L0) % L0 < range);
      if (t.rpass && t.rpass.phase === 'out' && oncoming(22)) t.rpass.phase = 'in';   // something coming the other way: give way, back into our lane
      const P = t.rpass;
      if (!P) {
        if (t.shift) t.shift = Math.max(0, t.shift - Math.max(0.6, t.speed) * dt * 0.45);
        if (blocked && t.speed < 0.5) {
          t.blockT = (t.blockT || 0) + dt;
          if (t.blockT > 1.2 && !t.honked) { t.honked = true; MGC.audio && MGC.audio.honkAt && MGC.audio.honkAt(t.car.x, t.car.z); }
          if (t.blockT > 2.4 && t.obs && !oncoming(70)) {   // reverse first only if nothing is right behind
            const b = t.car.forward(), backClear = cars.every(o => o === t || ((o.car.x - t.car.x) * b.x + (o.car.z - t.car.z) * b.z) > -1 || Math.hypot(o.car.x - t.car.x, o.car.z - t.car.z) > 8);
            t.rpass = { phase: t.kind === 'bike' || !backClear ? 'out' : 'back', d: 0, t: 0, obs: { x: t.obs.x, z: t.obs.z } };
          }
        } else if (!blocked) { t.blockT = Math.max(0, (t.blockT || 0) - dt * 0.5); if (!t.blockT) t.honked = false; }
        want = Math.min(want, wantObs); hard = hard || hardObs;
      } else {
        P.t += dt; const maxShift = t.kind === 'bike' ? 1.7 : LANE * 1.6;
        if (P.phase === 'back') { want = -2.0; hard = false; P.d += Math.max(0, -t.speed) * dt; if (P.d > 2.0 || P.t > 2.5) { P.phase = 'out'; P.d = 0; } }
        else if (P.phase === 'out') {
          want = Math.min(want, 3.6); hard = false;
          t.shift = Math.min(maxShift, prevShift + Math.max(0, t.speed) * dt * 0.6);
          const f = t.car.forward(), rel = (P.obs.x - t.car.x) * f.x + (P.obs.z - t.car.z) * f.z;
          if (rel < -3.2 || P.t > 9) P.phase = 'in';
        } else {
          want = Math.min(want, t.cruise * 0.7);
          t.shift = Math.max(0, prevShift - Math.max(0, t.speed) * dt * 0.45);
          if (!t.shift) { t.rpass = null; t.blockT = 0; t.honked = false; }
        }
      }
      t.latRate = dt > 0 ? ((t.shift || 0) - prevShift) / dt : 0;   // turns the nose (see sync)
      if (hard && want >= 0) t.speed = Math.min(t.speed, want);
      t.speed = U.lerp(t.speed, want, Math.min(1, dt * (want < t.speed ? 5 : t.speed < 2.5 ? 2.2 : 1.2)));
      const L = RINGP.L, prev = t.pos, step = Math.max(0, t.speed) * dt;
      t.pos = (((t.pos + t.speed * dt * t.dir) % L) + L) % L;   // (backing up moves it back along the ring)
      if (step > 0) for (const k of RINGP.spokes) {
        const ahead = ((((k.s - prev) * t.dir) % L) + L) % L;
        if (ahead > step) continue;
        if (k !== t.lastSpoke && t.car.health > 0 && rnd() < 0.45) {
          Object.assign(t, { axis: k.axis, road: k.road, dir: -k.sign, pos: k.sign * (k.end - RING_STOP), lastInter: null, lastSpoke: null, shift: 0, rpass: null }); t.speed *= 0.6;
          break;
        }
        t.lastSpoke = k;
      }
      sync(t, false, dt);
    }
    function update(dt, obstacles, listener) {
      cpTick(dt);
      for (let i = cars.length - 1; i >= 0; i--) if (cars[i].gone) { const t = cars[i]; cars.splice(i, 1); const ri = rush.extra.indexOf(t); if (ri >= 0) rush.extra.splice(ri, 1); t.car.dispose(); }
      // release junction boxes the occupants have left
      for (const [k, occ] of junctions) {
        const [jx, jz] = k.split(',').map(Number);
        for (const t of [...occ]) if (!cars.includes(t) || !inBox(t.car, jx, jz, 2.5)) occ.delete(t);
        if (!occ.size) junctions.delete(k);
      }
      gangTick(dt, obstacles, listener || obstacles[obstacles.length - 1]);
      honkCd -= dt; if (!remoteMode) rushTick(dt, listener || obstacles[obstacles.length - 1]);
      // the map is big: a car that has drifted far out of sight comes back onto a road near the player, so the streets around you
      // stay busy without more cars (only when you're alone in the district: the host's view would otherwise jump cars about for guests)
      // hosting other players (api.targets: every player outdoors here): the car goes to whoever has the fewest cars around them.
      // It only ever moves when it's over 150 m from EVERY player, i.e. outside what anyone is being sent, so nobody sees it jump.
      const T = api.targets && api.targets.length > 1 ? api.targets : null;
      if (!remoteMode && listener && (T || !api.others)) {
        reloT -= dt;
        if (reloT <= 0) { reloT = 1.5;
          const pts = T || [listener], live = q => !q.rempit && q.car.health > 0;
          const far = cars.find(q => !q.rushCar && !q.remote && !q.rempit && !(q.wait > 500) && q.car.health > 0 && pts.every(p => Math.hypot(q.car.x - p.x, q.car.z - p.z) > 150) && !seen(q.car.x, q.car.z));
          let tgt = listener, away = false;
          if (T) { let best = Infinity; for (const p of T) { const n = cars.filter(q => live(q) && Math.hypot(q.car.x - p.x, q.car.z - p.z) < 100).length; if (n < best) { best = n; tgt = p; away = !p.me; } } if (best < 6) reloT = 0.5; }
          if (far) { for (const occ of junctions.values()) occ.delete(far); if (placeNear(far, tgt, away)) { far.wait = 0; far.panic = 0; sync(far, true); } }
        }
      }
      for (const t of cars) {
        if (t.rempit) continue;
        if (t.remote) { remoteMove(t, dt); continue; }
        if (t.localKeep && listener && Math.hypot(t.car.x - listener.x, t.car.z - listener.z) > 80) { t.gone = true; continue; }
        const town = inTown(t);   // out by the coast the roads are open: no rush-hour crawl, a little quicker
        let want = t.cruise * (t.panic > 0 ? 1.35 : 1) * (town ? (rush.on && t.kind === 'car' ? 0.72 : 1) : 1.25), hard = false, blockedByObstacle = false, behindCar = false;
        if (t.panic > 0) t.panic -= dt;
        if (t.wait > 0) { t.wait -= dt; want = 0; }
        if (t.car.health <= 0) { want = 0; hard = true; t.wreckT = (t.wreckT || 0) + dt; }
        const f = t.car.forward();
        let wantObs = Infinity, hardObs = false;
        const check = (ox, oz, reach, stopAt, width, isObs) => {
          const dx = ox - t.car.x, dz = oz - t.car.z;
          const ahead = dx * f.x + dz * f.z, side = Math.abs(dx * f.z - dz * f.x);
          if (ahead > 0 && ahead < reach && side < width) {
            const w = Math.max(0, (ahead - stopAt) * 1.1);
            if (isObs) { wantObs = Math.min(wantObs, w); if (ahead < stopAt - 0.6) hardObs = true; }
            else { want = Math.min(want, w); if (ahead < stopAt - 0.6) hard = true; }
            if (isObs && ahead < stopAt + 2) { blockedByObstacle = true; t.obs = { x: ox, z: oz }; }
            if (!isObs && ahead < stopAt + 2.5) behindCar = true;
          }
        };
        for (const o of obstacles) check(o.x, o.z, 12, 5.2, 2.1, true);
        if (t.axis === 'ring') { for (const o of cars) if (o !== t) check(o.car.x, o.car.z, 15, t.kind === 'bike' || o.kind === 'bike' ? 4.4 : 6.2, 2.0, false); ringDrive(t, dt, want, wantObs, hard, hardObs, blockedByObstacle); continue; }
        let uturn = false;
        if (closed && t.axis === closed.axis && Math.abs(t.road - closed.road) < 0.5) {
          const edge = t.dir > 0 ? closed.lo : closed.hi, ahead = (edge - t.pos) * t.dir;
          if (ahead > -1 && ahead < 12) { want = Math.min(want, Math.max(0, (ahead - 3.5) * 1.1)); if (ahead < 4) { hard = true; if (t.speed < 0.6) uturn = true; } }
        }
        if (cp && t.kind !== 'police' && !t.pass && t.cpDone !== cp.id && t.axis === cp.axis && Math.abs(t.road - cp.road) < 0.5) {
          const lat = t.axis === 'x' ? t.car.z : t.car.x, ahead = ((t.axis === 'x' ? cp.x : cp.z) - t.pos) * t.dir;
          if (Math.abs(lat - cp.lat) < 2.6) {
            if (ahead > 0 && ahead < 45) {
              const stopAt = t.kind === 'bike' ? 5.5 : 6.5;
              if (!cp.hold || cp.hold === t) {
                want = Math.min(want, Math.max(0, (ahead - stopAt) * 1.1)); if (ahead < stopAt + 0.3) hard = true;
                if (!cp.hold && ahead < stopAt + 1.5 && t.speed < 0.5) { cp.hold = t; cp.holdT = 0; }
              } else want = Math.min(want, Math.max(0, (ahead - stopAt - 6.5) * 1.1));   // wait in the queue behind
            } else if (ahead <= 0) t.cpDone = cp.id;   // already past it
          }
        }
        // at a red light motorbikes squeeze past the queue (lane splitting) and line up side by side at the stop line
        const filtering = t.kind === 'bike' && Math.abs(t.filt || 0) > 0.6;
        const wantPre = want, hardPre = hard;   // before other cars are considered (a gridlock-priority car ignores them)
        for (const o of cars) if (o !== t) check(o.car.x, o.car.z, 15, t.kind === 'bike' || o.kind === 'bike' ? (filtering && o.kind === 'bike' ? 1.9 : 4.4) : 6.2, t.kind === 'bike' && o.kind === 'bike' ? (filtering ? 0.55 : 1.2) : filtering ? 0.7 : (o.kind === 'bike' && Math.abs(o.filt || 0) > 0.6 ? 0.9 : 2.0), false);

        // junction ahead: wait at the line unless the box is free (or only holds cars on our axis)
        const nextR = ROADS.filter(r => (r - t.pos) * t.dir > -J).sort((a, b) => (a - t.pos) * t.dir - (b - t.pos) * t.dir)[0];
        if (nextR !== undefined) {
          const jx = t.axis === 'x' ? nextR : t.road, jz = t.axis === 'x' ? t.road : nextR;
          const key = jKey(jx, jz), occ = junctions.get(key);
          const toEntry = (nextR - t.pos) * t.dir - J;
          const mine = occ && occ.has(t);
          // traffic light: stop at the line on red, and on amber unless too close to stop
          if (t.kind === 'bike' && !t.grob && !t.rempit && lights) {
            const stB = lights.state(t.axis), red = (stB === 'r' || stB === 'a') && toEntry > -0.5 && toEntry < 30;
            if (red && t.filtT === undefined || red && !t.filtT) t.filtT = (t.slot = t.slot || (Math.random() < 0.5 ? -1 : 1)) * (0.95 + Math.random() * 0.3);
            // on green keep the filtered line until the bike is past the stop line, so it never merges back into the car it is sitting beside
            if (!red && stB === 'g' && (toEntry < -0.5 || toEntry > 30)) t.filtT = 0;
          }
          if (lights && !mine && toEntry > -0.5 && toEntry < 16) {
            const st = lights.state(t.axis);
            if (st === 'r' || (st === 'a' && toEntry > 3)) { want = Math.min(want, Math.max(0, (toEntry - 1.6) * 1.1)); if (toEntry < 1.6) hard = true; }
          }
          if (!mine && toEntry < 14) {
            const blocked = occ && [...occ].some(o => o.axis !== t.axis && o.car.health > 0 && (o.speed > 0.4 ? !(o.boxT = 0) : (o.boxT = (o.boxT || 0) + dt) < 4));
            // "don't block the box": if the lane straight after the junction is backed up, wait at the line even on green
            const exitJam = toEntry > -1 && cars.some(o => o !== t && o.axis === t.axis && o.road === t.road && o.dir === t.dir && o.car.health > 0 && o.speed < 1.0 && (o.pos - nextR) * t.dir > J - 1 && (o.pos - nextR) * t.dir < J + 10);
            if (blocked || exitJam) { if (toEntry > -1) want = Math.min(want, Math.max(0, (toEntry - 1) * 1.1)); if (toEntry < 0.5 && toEntry > -1) hard = true; }
            else if (toEntry < 2.4 && want > 1) { if (!occ) junctions.set(key, new Set([t])); else occ.add(t); }
          }
          // gridlock inside the box: whoever has been stuck longest gets priority and eases through; the rest hold
          if (mine) {
            t.boxStuck = t.speed < 0.3 ? (t.boxStuck || 0) + dt : 0;
            if (t.boxStuck > 2.5) {
              let lead = null; for (const o of occ) if ((o.boxStuck || 0) > 2.5 && (!lead || (o.boxStuck || 0) > (lead.boxStuck || 0))) lead = o;
              if (lead === t) { t.prio = true; if (t.boxStuck > 9) { t.boxStuck = 0; t.prio = false; } }   // gave it 6 s: let someone else try
            } else t.prio = false;
          } else { t.boxStuck = 0; t.prio = false; }
        }

        // stuck behind the player (or the player's parked vehicle): wait, honk, back up a little, then steer out round it
        // and back into the lane like a real driver, turning the nose rather than sliding sideways
        const prevShift = t.shift || 0;
        if (!t.pass) {
          if (blockedByObstacle && t.speed < 0.5) {
            t.blockT = (t.blockT || 0) + dt;
            if (t.blockT > 1.2 && !t.honked) { t.honked = true; MGC.audio && MGC.audio.honkAt && MGC.audio.honkAt(t.car.x, t.car.z); }
            if (t.blockT > 2.4 && t.obs) {
              const b = t.car.forward(), backClear = cars.every(o => o === t || ((o.car.x - t.car.x) * b.x + (o.car.z - t.car.z) * b.z) > -1 || Math.abs((o.car.x - t.car.x) * b.z - (o.car.z - t.car.z) * b.x) > 2.2 || Math.hypot(o.car.x - t.car.x, o.car.z - t.car.z) > 8);
              t.pass = { phase: t.kind === 'bike' || !backClear ? 'out' : 'back', d: 0, t: 0, obs: { x: t.obs.x, z: t.obs.z } };
            }
          } else if (!blockedByObstacle) { t.blockT = Math.max(0, (t.blockT || 0) - dt * 0.5); if (!t.blockT) t.honked = false; }
          if (t.shift) t.shift = Math.max(0, t.shift - Math.max(0, t.speed) * dt * 0.4);
        } else {
          const P = t.pass, maxShift = t.kind === 'bike' ? 1.7 : 2.9; P.t += dt;
          wantObs = Infinity; hardObs = false;
          if (P.phase === 'back') {
            want = -2.0; P.d += Math.max(0, -t.speed) * dt;
            if (P.d > 2.0 || P.t > 2.5) { P.phase = 'out'; P.d = 0; }
          } else if (P.phase === 'out') {
            want = Math.min(want, 3.6); hard = false;
            t.shift = Math.min(maxShift, prevShift + Math.max(0, t.speed) * dt * 0.6);
            const f2 = t.car.forward(), rel = (P.obs.x - t.car.x) * f2.x + (P.obs.z - t.car.z) * f2.z;
            if (rel < -3.2 || P.t > 9) P.phase = 'in';
          } else {
            want = Math.min(want, t.cruise * 0.7);
            t.shift = Math.max(0, prevShift - Math.max(0, t.speed) * dt * 0.45);
            if (!t.shift) { t.pass = null; t.blockT = 0; t.honked = false; }
          }
        }
        // stuck in a jam behind other cars: impatient KL drivers lean on the horn (much more at rush hour)
        if (behindCar && t.speed < 0.8 && t.kind !== 'police') {
          t.jamT = (t.jamT || 0) + dt;
          if (t.jamT > 2.5 && honkCd <= 0 && rnd() < dt * (rush.on ? 0.5 : 0.06)) { honkCd = rush.on ? 0.35 + rnd() * 0.5 : 2; MGC.audio && MGC.audio.honkAt && MGC.audio.honkAt(t.car.x, t.car.z); if (rnd() < 0.4) t.jamT = 0; }
        } else t.jamT = 0;
        // safety net: anything standing still on a green light with nothing really blocking it for 3 s creeps on (no permanent gridlock)
        if (nextR !== undefined && lights && lights.state(t.axis) === 'g' && t.speed < 0.3 && !blockedByObstacle && t.car.health > 0) t.gStuck = (t.gStuck || 0) + dt; else t.gStuck = 0;
        if (t.gStuck > 3 && !hardObs && t.car.health > 0) { want = Math.max(want, 2.2); hard = false; if (t.gStuck > 6) t.gStuck = 0; }
        if (t.prio && !hardObs && t.car.health > 0) { want = Math.max(want, Math.min(wantPre, 2.0)); hard = hardPre; }
        // hopeless knot out of the player's sight: quietly move the car to a clear spot elsewhere
        if ((t.boxStuck || 0) > 14 && listener && Math.hypot(t.car.x - listener.x, t.car.z - listener.z) > 55 && !t.remote && !(t.wait > 500)) { for (const occ2 of junctions.values()) occ2.delete(t); t.boxStuck = 0; t.prio = false; if (placeNear(t, listener)) { t.speed = 0; sync(t, true); continue; } }
        if (t.kind === 'bike') { const ft = t.filtT || 0; t.filt = (t.filt || 0) + (ft - (t.filt || 0)) * Math.min(1, dt * (ft ? 1.6 : 0.8)); if (Math.abs(t.filt) < 0.02 && !ft) t.filt = 0; }
        t.latRate = dt > 0 ? ((t.shift || 0) - prevShift) / dt : 0;
        want = Math.min(want, wantObs); hard = hard || hardObs;
        if (hard && want >= 0) t.speed = Math.min(t.speed, want);
        t.speed = U.lerp(t.speed, want, Math.min(1, dt * (want < t.speed ? 5 : t.speed < 2.5 ? 2.2 : 1.2)));   // pull away from a standstill briskly when the light goes green
        const prev = t.pos;
        t.pos += t.speed * t.dir * dt;
        // junction: decide to turn
        for (const r of (t.pass ? [] : ROADS)) {
          if (r === t.lastInter) continue;
          if ((prev - r) * (t.pos - r) <= 0) {
            t.lastInter = r;
            // the pasar malam is straight on: everyone turns off here (a detour), nobody drives up to the barrier
            const mustTurn = isClosed(t.axis, t.road, r + t.dir * 11);
            if (mustTurn || rnd() < 0.4) {
              const lat = laneOf(t.axis, t.road, t.dir);
              const oldRoad = t.road, nAxis = t.axis === 'x' ? 'z' : 'x';
              let nDir = rnd() < 0.5 ? 1 : -1;
              if (isClosed(nAxis, r, lat + nDir * 11)) nDir = -nDir;   // never turn into the market either
              // only turn if the new lane is clear just after the corner (a detour turns anyway: the cars around it make room)
              const p = worldOf(nAxis, r, nDir, lat + nDir * 4);
              if (!isClosed(nAxis, r, lat + nDir * 11) && (mustTurn || cars.every(o => o === t || Math.hypot(o.car.x - p.x, o.car.z - p.z) > 6))) {
                t.axis = nAxis; t.road = r; t.pos = lat; t.dir = nDir;
                t.lastInter = oldRoad; t.speed *= 0.6;
                const occ = junctions.get(jKey(t.axis === 'x' ? oldRoad : r, t.axis === 'x' ? r : oldRoad)); // keep holding the box on the new axis
                if (occ) occ.add(t);
              }
            }
            break;
          }
        }
        // the road's closed ahead (pasar malam): turn round in front of the barrier when the other lane is clear
        if (uturn) { t.uWait = (t.uWait || 0) + dt; const p = worldOf(t.axis, t.road, -t.dir, t.pos); if (t.uWait > 2.5 || cars.every(o => o === t || Math.hypot(o.car.x - p.x, o.car.z - p.z) > 7)) { t.dir = -t.dir; t.lastInter = null; t.speed = 1.2; t.uWait = 0; } }   // never stuck waiting at the barrier
        else t.uWait = 0;
        // end of the road: out by the sea it meets the ring road (join it, left or right, when there's a gap);
        // otherwise (no ring) a three-point turn into the other lane, but only when it is clear
        const sg = Math.sign(t.pos) || 1, lim = endOf(t.axis, t.road, sg);
        if (Math.abs(t.pos) > lim && lim > LIM && t.dir === sg && RINGP) {
          t.pos = sg * lim;
          const k = RINGP.spokes.find(q => q.axis === t.axis && q.sign === sg && Math.abs(q.road - t.road) < 0.5);
          const first = rnd() < 0.5 ? 1 : -1, free = d => { const p = ringPose(k.s, d), b = ringPose(k.s - d * 9, d); return cars.every(o => o === t || (Math.hypot(o.car.x - p.x, o.car.z - p.z) > 7 && Math.hypot(o.car.x - b.x, o.car.z - b.z) > 7)); };   // the spot, and the stretch just before it, clear
          const d = free(first) ? first : free(-first) ? -first : 0;
          if (d) { for (const occ of junctions.values()) occ.delete(t); Object.assign(t, { axis: 'ring', road: 0, dir: d, pos: k.s, lastSpoke: k, lastInter: null, shift: 0, pass: null, rpass: null, filt: 0, filtT: 0 }); t.speed *= 0.6; }
          else t.speed = 0;
        }
        else if (Math.abs(t.pos) > lim) {
          t.pos = sg * lim;
          const p = worldOf(t.axis, t.road, -t.dir, t.pos);
          if (cars.every(o => o === t || Math.hypot(o.car.x - p.x, o.car.z - p.z) > 7)) { t.dir = -t.dir; t.lastInter = null; t.speed = 1.5; }
          else t.speed = 0;
        }
        sync(t, false, dt);
      }
      // wrecks get towed away after a while and a fresh vehicle joins elsewhere
      for (let i = 0; i < cars.length; i++) if (cars[i].wreckT > 40 && cars[i].rushCar) { const t = cars[i]; cars.splice(i, 1); rush.extra.splice(rush.extra.indexOf(t), 1); t.car.dispose(); i--; }
      else if (cars[i].wreckT > 40 && !cars[i].rempit) { cars[i].car.dispose(); cars[i] = spawn(i, cars[i].kind, cars[i].grob); }
    }
    // carjacking: hand an NPC car over to the player and spawn a replacement far away
    function spawn(i, kind = 'car', grob = false) {
      const ci = Math.floor(rnd() * 10), car = makeVehicle(kind, ci, grob);
      const t = { sid: sidSeq++, ci, mi: lastMi, car, kind, grob, axis: rnd() < 0.5 ? 'x' : 'z', road: ROADS[Math.floor(rnd() * ROADS.length)], dir: rnd() < 0.5 ? 1 : -1, pos: -LIM + rnd() * LIM * 2, speed: 0, cruise: kind === 'bike' ? 9.5 + rnd() * 3 : 8 + rnd() * 3, lastInter: null, wait: 0 };
      if (isClosed(t.axis, t.road, t.pos)) t.pos = t.pos > (closed.lo + closed.hi) / 2 ? Math.min(LIM - 4, closed.hi + 14) : Math.max(-LIM + 4, closed.lo - 14);
      placeClear(t, cars[i] && cars[i].car);
      sync(t, true);
      return t;
    }
    function take(t) {
      const i = cars.indexOf(t); if (i < 0) return null;
      if (t.rsid) { takenR.add(t.rsid); tkOut = [++tkSeq, +t.rsid.slice(1)]; t.rsid = null; t.remote = false; }
      else if (t.sid) tkOut = [++tkSeq, t.sid];   // the host took one of its own: the guests drop their copy at once (it used to drive on for them beside the stolen one)   // tell the host: its copy must go too (or everyone else still sees it in the traffic)
      if (t.rushCar) { cars.splice(i, 1); rush.extra.splice(rush.extra.indexOf(t), 1); t.car.speed = 0; return t.car; }
      if (t.rempit) { cars.splice(i, 1); gang.bikes = gang.bikes.filter(b => b !== t); t.car.speed = 0; return t.car; }
      cars.splice(i, 1, spawn(i, t.kind, t.grob));
      t.car.speed = 0;
      return t.car;
    }
    // hand a vehicle (e.g. a car its owner took back from the player) to the traffic system: it merges into the nearest lane and drives on
    function adopt(v, keep) {
      const f = v.forward(), prefer = Math.abs(f.x) > Math.abs(f.z) ? 'x' : 'z';
      let best = null;
      for (const ax of ['x', 'z']) for (const r of ROADS) { const d = (ax === 'x' ? Math.abs(v.z - r) : Math.abs(v.x - r)) + (ax === prefer ? 0 : 6); if (!best || d < best.d) best = { ax, r, d }; }
      // out by the coast the road is the ring round the city: join it there (a car the owner took back used to drive blind
      // into the sea wall for 45 s, out of the traffic: you couldn't jack it, it never followed the road)
      if (RINGP) { const sp = RINGP.sOf(v.x, v.z), q = RINGP.at(sp), d = Math.hypot(q.x - v.x, q.z - v.z);
        if (d < 12 && (!best || d + 2 < best.d)) {
          const kind = v.kind === 'bike' ? 'bike' : 'car', dir = f.x * q.fx + f.z * q.fz >= 0 ? 1 : -1;
          const t = { car: v, kind, rushCar: true, adopted: true, localKeep: !!keep, axis: 'ring', road: 0, dir, pos: sp, speed: Math.max(0, v.speed || 0), cruise: kind === 'bike' ? 11 : 10, panic: 5, lastInter: null, wait: 0, shift: 0 };
          cars.push(t); rush.extra.push(t); return true;
        } }
      if (!best || best.d > 18) return false;
      const along = best.ax === 'x' ? f.x : f.z, dir = along >= 0 ? 1 : -1;
      const kind = v.kind === 'bike' ? 'bike' : 'car';
      const t = { car: v, kind, rushCar: true, adopted: true, localKeep: !!keep, axis: best.ax, road: best.r, dir, pos: best.ax === 'x' ? v.x : v.z, speed: Math.max(0, v.speed || 0), cruise: kind === 'bike' ? 11 : 10, panic: 5, lastInter: null, wait: 0 };
      cars.push(t); rush.extra.push(t);
      return true;
    }
    // the player hit this vehicle: honk and hurry away (unless it's wrecked)
    function scare(t) { t.panic = 6; t.wait = 0; MGC.audio && MGC.audio.honkAt && MGC.audio.honkAt(t.car.x, t.car.z); }
    // ---------- Rush hour: extra cars & bikes join the roads (spawned out of sight), slower cruising, jams and horns ----------
    let honkCd = 0;
    const rush = { on: false, target: 0, extra: [], spawnT: 0 };
    // drop a rush car into a lane on one of the roads around the player, just out of sight (45-85 m), so the jam is where you are
    // away: placing around ANOTHER player (we host the room's traffic): further out (75-125 m), and never near any player
    function placeNear(t, me, away) {
      if (!me) return placeClear(t);
      const near = [], RR = away ? 110 : 70, O0 = away ? 75 : 45, OR = away ? 50 : 40;
      const nearAny = (x, z) => (api.targets || []).some(p => Math.hypot(p.x - x, p.z - z) < 42);
      for (const r of ROADS) { if (Math.abs(r - me.z) < RR) near.push(['x', r]); if (Math.abs(r - me.x) < RR) near.push(['z', r]); }
      // rush-hour cars stay in town, and the seaside never gets more than a few cars around you
      const outOK = !t.rushCar && cars.filter(o => o !== t && !inTown(o) && Math.hypot(o.car.x - me.x, o.car.z - me.z) < 140).length < OUT_MAX;
      const s0 = RINGP ? RINGP.sOf(me.x, me.z) : 0, rq = RINGP && RINGP.at(s0);
      if (outOK && rq && Math.hypot(rq.x - me.x, rq.z - me.z) < 70) near.push(['ring', 0]);
      for (let k = 0; k < 24; k++) {
        const [axis, road] = near.length ? near[Math.floor(rnd() * near.length)] : [rnd() < 0.5 ? 'x' : 'z', ROADS[Math.floor(rnd() * ROADS.length)]];
        const dir = rnd() < 0.5 ? 1 : -1, off = (rnd() < 0.5 ? -1 : 1) * (O0 + rnd() * OR);
        if (axis === 'ring') {
          const pos = (((s0 + off) % RINGP.L) + RINGP.L) % RINGP.L, p = ringPose(pos, dir);
          if (Math.hypot(p.x - me.x, p.z - me.z) < 42 || nearAny(p.x, p.z) || seen(p.x, p.z) || !cars.every(o => o === t || Math.hypot(o.car.x - p.x, o.car.z - p.z) > 8)) continue;
          Object.assign(t, { axis, road: 0, dir, pos, lastInter: null, lastSpoke: null, speed: 3, shift: 0, pass: null, rpass: null }); return true;
        }
        const c0 = axis === 'x' ? me.x : me.z, pos = U.clamp(c0 + off, outOK ? -endOf(axis, road, -1) + 4 : -LIM + 4, outOK ? endOf(axis, road, 1) - 4 : LIM - 4);
        const p = worldOf(axis, road, dir, pos);
        if (Math.hypot(p.x - me.x, p.z - me.z) < 42 || nearAny(p.x, p.z) || ROADS.some(r => Math.abs(pos - r) < 9) || isClosed(axis, road, pos) || seen(p.x, p.z)) continue;
        if (!cars.every(o => o === t || Math.hypot(o.car.x - p.x, o.car.z - p.z) > 8)) continue;
        Object.assign(t, { axis, road, dir, pos, lastInter: null, speed: 3, shift: 0, pass: null }); return true;
      }
      return false;
    }
    function rushTick(dt, me) {
      rush.spawnT -= dt; if (rush.spawnT > 0) return; rush.spawnT = 0.6;
      // rush cars that drifted far away come back around the player (out of sight)
      if (rush.on && me) { const far = rush.extra.find(q => Math.hypot(q.car.x - me.x, q.car.z - me.z) > 110 && q.car.health > 0 && !seen(q.car.x, q.car.z)); if (far) { for (const occ of junctions.values()) occ.delete(far); if (placeNear(far, me)) sync(far, true); } }
      if (rush.extra.length < rush.target) {
        const kind = rush.extra.length % 4 === 3 ? 'bike' : 'car';
        const ci = Math.floor(rnd() * 10), t = { sid: sidSeq++, ci, car: makeVehicle(kind, ci, false), mi: lastMi, kind, rushCar: true, axis: 'x', road: ROADS[0], dir: 1, pos: 0, speed: 0, cruise: kind === 'bike' ? 8 + rnd() * 3 : 6.5 + rnd() * 2.5, lastInter: null, wait: 0 };
        if (!placeNear(t, me)) { t.car.dispose(); return; }
        sync(t, true); cars.push(t); rush.extra.push(t);
      } else if (rush.extra.length > rush.target) {
        // leave quietly: only cars the player can't see (far away) disappear
        const t = rush.extra.find(q => !me || (Math.hypot(q.car.x - me.x, q.car.z - me.z) > 55 && !seen(q.car.x, q.car.z)));
        if (!t) return;
        rush.extra.splice(rush.extra.indexOf(t), 1); const i = cars.indexOf(t); if (i >= 0) cars.splice(i, 1);
        for (const occ of junctions.values()) occ.delete(t);
        t.car.dispose();
      }
    }
    function setRush(n) { rush.target = n; rush.on = n > 0; }

    // ---------- Mat rempit: now and then a gang of 4-7 kapchai screams down the middle of a road, weaving, doing wheelies ----------
    const gang = { bikes: [], next: 45 + rnd() * 60, active: false, axis: 'x', road: 0, dir: 1, revT: 0 };
    const REMPIT_COLORS = ['#e0473a', '#ffd34d', '#3d7fd1', '#2c2620', '#f08a3c', '#8e6cc7', '#3fa66a'];
    const rempitRider = () => Object.assign(MGC.randomAppearance(rnd), { gender: 0, shirtStyle: rnd() < 0.5 ? 0 : 2, shirt: [6, 1, 3, 9][Math.floor(rnd() * 4)], pants: 0, shoes: 1, headwear: 0, helmetColor: ['#2c2620', '#e0473a', '#ffffff', '#ffd34d'][Math.floor(rnd() * 4)] });
    function gangStart(near, exact) {
      const n = 4 + Math.floor(rnd() * 4);
      // prefer a road near the player so you actually get to see (and hear) them
      const roads = ROADS.slice().sort((a, b) => near ? Math.min(Math.abs(a - near.x), Math.abs(a - near.z)) - Math.min(Math.abs(b - near.x), Math.abs(b - near.z)) : 0);
      if (closed) { const i = roads.indexOf(closed.road); if (i >= 0 && roads.length > 1) roads.splice(i, 1); }   // never down the pasar malam street
      const road = roads[exact ? 0 : Math.floor(rnd() * Math.min(3, roads.length))];
      gang.axis = near ? (Math.abs(road - near.z) < Math.abs(road - near.x) ? 'x' : 'z') : (rnd() < 0.5 ? 'x' : 'z');
      gang.road = road; gang.dir = rnd() < 0.5 ? 1 : -1; gang.active = true; gang.t = 0;
      // Fit the entire formation on the road, trailing riders included: they start at the far end (by the sea, now that
      // the roads run on out there) and scream all the way across
      const start = -gang.dir * (endOf(gang.axis, road, -gang.dir) - ((n - 1) * 4.5 + 2));
      for (let k = 0; k < n; k++) {
        const car = MGC.makeBike(scene, REMPIT_COLORS[k % REMPIT_COLORS.length], plateOf(), { kit: 1, exhaust: 'bising' }, { rider: rempitRider() });
        const t = { sid: sidSeq++, ci: k % REMPIT_COLORS.length, car, kind: 'bike', rempit: true, axis: gang.axis, road, dir: gang.dir, pos: start - gang.dir * (k * 4.5 + rnd() * 2), lat: (k % 2 ? 1 : -1) * (0.25 + rnd() * 0.35), ph: rnd() * 6, cruise: 19 + rnd() * 5, speed: 14, wheelie: 0, lastInter: null, wait: 0 };
        t.lat0 = t.lat;
        car.x = t.axis === 'x' ? t.pos : road + t.lat; car.z = t.axis === 'x' ? road + t.lat : t.pos; car.yaw = yawOf(t.axis, t.dir); car.sync(0);
        gang.bikes.push(t); cars.push(t);
      }
    }
    function gangEnd() {
      gang.ret = null; gang.onArrive = null;
      for (const t of gang.bikes) { const i = cars.indexOf(t); if (i >= 0) cars.splice(i, 1); t.car.dispose(); }
      gang.bikes = []; gang.active = false; gang.next = 90 + rnd() * 120;
    }
    function gangTick(dt, obstacles, me) {
      if (!gang.active) { if (remoteMode) return; gang.next -= dt; if (gang.next <= 0) gangStart(me); return; }   // guests see the host's convoy instead
      gang.t += dt;
      let alive = 0, arrived = false; const empty = [];
      const R = gang.ret, tgt = R && R.target ? R.target() : null;
      if (R) { R.t += dt; if (R.t > 40 || !tgt) { gang.ret = null; gang.onArrive = null; } }
      for (const t of gang.bikes) {
        if (t.car.health <= 0 || t.car.rider === null) {
          t.speed = U.lerp(t.speed, 0, Math.min(1, dt * 3)); t.car.speed = t.speed; t.car.sync(dt);
          // a kapchai left without its rider (and not being taken) is cleared, never left standing empty in the road
          if (t.car.rider === null && !t.jacking) { t.emptyT = (t.emptyT || 0) + dt; if (t.emptyT > 6) empty.push(t); }
          continue;
        }
        // weave down the centre line (lane splitting!) and brake only for things right in front
        t.ph += dt * (1.6 + (t.lat0 > 0 ? 0.3 : 0));
        t.lat = t.lat0 + Math.sin(t.ph) * 0.45;
        const f = t.car.forward(); let want = t.cruise;
        const look = (ox, oz, stopAt) => { const dx = ox - t.car.x, dz = oz - t.car.z, ah = dx * f.x + dz * f.z, sd = Math.abs(dx * f.z - dz * f.x); if (ah > 0 && ah < 14 && sd < 1.3) want = Math.min(want, Math.max(0, (ah - stopAt) * 2)); };
        for (const o of obstacles) look(o.x, o.z, 3);
        for (const o of cars) if (o !== t && !o.rempit) look(o.car.x, o.car.z, 3.5);
        for (const o of gang.bikes) if (o !== t && Math.abs(o.lat0 - t.lat0) < 0.1) look(o.car.x, o.car.z, 2.2);
        // something parked in their line: after a moment they swing out to the other side of the road and ride round it
        if (want < 2 && t.speed < 3) { t.blockT = (t.blockT || 0) + dt; if (t.blockT > 0.8) { t.blockT = 0; t.lat0 = t.lat0 > 0 ? -(1.6 + rnd() * 1.4) : 1.6 + rnd() * 1.4; t.swerveT = 2.5; } }
        else t.blockT = 0;
        // a member was jacked: the rest of the convoy turns round and rides back to the culprit
        if (gang.ret && tgt) {
          const ta = t.axis === 'x' ? tgt.x : tgt.z, gap = ta - t.pos, dd = Math.hypot(tgt.x - t.car.x, tgt.z - t.car.z);
          if (Math.abs(gap) > 2 && Math.sign(gap) !== t.dir) { t.dir = gap > 0 ? 1 : -1; t.speed = Math.min(t.speed, 4); }   // U-turn
          want = dd < 7 ? 0 : Math.min(t.cruise, Math.max(4, Math.abs(gap) * 1.5));
          if (dd < 11) arrived = true;
        }
        t.speed = U.lerp(t.speed, want, Math.min(1, dt * (want < t.speed ? 6 : 1.4)));
        // This event uses its own movement, so it must obey the same closed-road
        // limit as ordinary traffic instead of riding through the perimeter.
        const endGap = endOf(t.axis, t.road, t.dir) - t.pos * t.dir;
        t.speed = Math.min(t.speed, Math.max(1.5, endGap * 2));
        t.pos += t.speed * t.dir * dt;
        if (t.pos * t.dir >= endOf(t.axis, t.road, t.dir)) {
          t.pos = U.clamp(t.pos, -endOf(t.axis, t.road, -1), endOf(t.axis, t.road, 1));
          t.dir = -t.dir; t.speed = 1.5; t.wheelie = 0;
        }
        // the occasional wheelie on an empty stretch
        if (t.wheelie <= 0 && t.speed > 15 && rnd() < dt * 0.12) t.wheelie = 1.4 + rnd();
        t.wheelie -= dt;
        const c = t.car, lat = t.road + t.lat;
        const px = t.axis === 'x' ? t.pos : lat, pz = t.axis === 'x' ? lat : t.pos;
        c.x = U.lerp(c.x, px, Math.min(1, dt * 6)); c.z = U.lerp(c.z, pz, Math.min(1, dt * 6));
        c.yaw = U.angLerp(c.yaw, yawOf(t.axis, t.dir) + Math.cos(t.ph) * 0.12 * t.dir, Math.min(1, dt * 5));
        c.steer = -Math.cos(t.ph) * 0.6; c.speed = t.speed; c.y = 0; c.sync(dt);
        if (c.lean) { c.lean.rotation.x = U.lerp(c.lean.rotation.x, t.wheelie > 0 ? -0.42 : 0, Math.min(1, dt * 5)); c.lean.position.y = -c.lean.rotation.x * 0.7; }
        if (Math.abs(t.pos) < endOf(t.axis, t.road, Math.sign(t.pos) || 1) + 6) alive++;
      }
      // rev sounds when they're near the listener (the last obstacle is the player or their vehicle)
      gang.revT -= dt;
      if (me && gang.revT <= 0) {
        const d = Math.min(...gang.bikes.map(b => Math.hypot(b.car.x - me.x, b.car.z - me.z)));
        if (d < 55) { const v = 0.16 * (1 - d / 55); MGC.audio && MGC.audio.rev && (MGC.audio.rev(v), MGC.audio.rev(v * 0.7, 0.18)); gang.revT = 0.5 + rnd() * 0.5; }
        else gang.revT = 0.4;
        gang.near = d;
      }
      for (const t of empty) { const i = cars.indexOf(t); if (i >= 0) cars.splice(i, 1); gang.bikes = gang.bikes.filter(b => b !== t); t.car.dispose(); }
      if (arrived && gang.onArrive) { const cb = gang.onArrive; gang.ret = null; gang.onArrive = null; cb(); return; }
      if (!gang.bikes.length || !alive || (gang.t > 90 && !gang.ret)) gangEnd();
    }
    // ---------- Multiplayer: one player (the host) runs the traffic, everyone else mirrors it ----------
    // snapshot: flat ints, 9 per vehicle: sid, kind (0 car 1 bike 2 police 3 grob bike), colour, model, axis (0 x / 1 z), road idx, dir, pos*10, speed*10
    let remoteMode = false; const takenR = new Set(); let reloT = 3, tkSeq = 0, tkOut = 0;
    // host: a guest took this car of ours (carjacked it on their screen): it leaves our traffic too, so nobody sees a
    // second copy still driving about (and a player who then hijacks that guest gets the one and only car)
    // guest: someone took this host car: our mirrored copy goes now (not left to drive off out of view)
    function dropRemote(sid) {
      const key = 'h' + sid, t = cars.find(q => q.rsid === key); takenR.add(key); if (!t) return false;
      const i = cars.indexOf(t); cars.splice(i, 1); for (const occ of junctions.values()) occ.delete(t); const ri = rush.extra.indexOf(t); if (ri >= 0) rush.extra.splice(ri, 1); t.car.dispose(); return true;
    }
    function dropSid(sid) {
      const t = cars.find(q => q.sid === sid && !q.remote); if (!t) return false;
      const i = cars.indexOf(t);
      for (const occ of junctions.values()) occ.delete(t);
      if (t.rushCar || t.rempit) { cars.splice(i, 1); const ri = rush.extra.indexOf(t); if (ri >= 0) rush.extra.splice(ri, 1); gang.bikes = gang.bikes.filter(b => b !== t); }
      else cars.splice(i, 1, spawn(i, t.kind, t.grob));
      t.car.dispose(); return true;
    }
    const KIND_CODE = t => t.rempit ? 4 : t.kind === 'bike' ? (t.grob ? 3 : 1) : t.kind === 'police' ? 2 : 0;
    function snapshot(near, max = 28) {
      const out = [];
      for (const t of cars.filter(q => q.rempit).concat(cars.filter(q => !q.rempit))) {   // the convoy first, so it never falls off the end
        if (t.car.health <= 0 || !t.sid || out.length / 9 >= max || (t.rempit && !t.car.rider)) continue;
        if (near && !near(t.car.x, t.car.z)) continue;
        out.push(t.sid, KIND_CODE(t), t.ci || 0, t.mi || 0, t.axis === 'x' ? 0 : t.axis === 'ring' ? 2 : 1, t.axis === 'ring' ? 0 : Math.max(0, ROADS.indexOf(t.road)), t.dir, Math.round(t.pos * 10), Math.round(t.speed * 10));
      }
      return out;
    }
    function remoteMove(t, dt) {
      const R = t.rt; if (!R) return;
      R.age += dt;
      if (t.hold) { t.speed = 0; sync(t, false, dt); return; }   // its rider got off here (we hit it): it waits for them instead of riding on riderless, then eases back to the host's copy
      // the host's position moves on at its speed between updates; ease towards it
      const ring = R.axis === 'ring', L = ring ? RINGP.L : 0;
      if (t.lost) t.lostT = (t.lostT || 0) + dt;
      let tgt = R.pos + R.dir * R.speed * Math.min(R.age, t.lost ? 12 : 1);   // a car the host stopped sending keeps driving on until it's out of view if (ring) tgt = ((tgt % L) + L) % L;
      if (t.axis !== R.axis || t.road !== R.road || t.dir !== R.dir) { t.axis = R.axis; t.road = R.road; t.dir = R.dir; t.pos = tgt; }
      let err = tgt - t.pos; if (ring) err = ((((err + L / 2) % L) + L) % L) - L / 2;   // the short way round
      if (Math.abs(err) > 25) t.pos = tgt; else t.pos += err * Math.min(1, dt * 3);
      t.speed += (R.speed - t.speed) * Math.min(1, dt * 4);
      if (ring) t.pos = ((t.pos % L) + L) % L; else t.pos = Math.max(-endOf(t.axis, t.road, -1), Math.min(endOf(t.axis, t.road, 1), t.pos));
      sync(t, false, dt);
    }
    // mirror the host: create the vehicles we don't have, drop the ones the host doesn't have near us
    function applyRemote(arr) {
      if (!Array.isArray(arr)) return;
      remoteMode = true;
      if (gang.active && !gang.bikes.some(b => b.remote)) gangEnd();   // our own convoy goes: the host's is the one everybody sees
      const seen = new Set(), KINDS = ['car', 'bike', 'police', 'bike', 'bike'];
      for (let i = 0; i + 8 < arr.length; i += 9) {
        const [sid, kc, ci, mi, ax, ri, dir, pos10, sp10] = arr.slice(i, i + 9).map(Number);
        if (!Number.isFinite(sid) || (ax === 2 ? !RINGP : !ROADS[ri])) continue;
        const axN = ax === 2 ? 'ring' : ax ? 'z' : 'x', roadN = ax === 2 ? 0 : ROADS[ri];
        const key = 'h' + sid; seen.add(key);
        if (takenR.has(key)) continue;   // a car we hijacked: don't bring a copy back
        let t = cars.find(q => q.rsid === key);
        if (!t) {
          const kind = KINDS[kc] || 'car', grob = kc === 3;
          const veh = kc === 4 ? MGC.makeBike(scene, REMPIT_COLORS[ci % REMPIT_COLORS.length], plateOf(), { kit: 1, exhaust: 'bising' }, { rider: rempitRider() }) : makeVehicle(kind, ci, grob, mi);
          t = { rsid: key, sid: 0, ci, mi, rempitR: kc === 4, car: veh, kind, grob, axis: axN, road: roadN, dir: dir > 0 ? 1 : -1, pos: ax === 2 ? pos10 / 10 : U.clamp(pos10 / 10, -endOf(axN, roadN, -1), endOf(axN, roadN, 1)), speed: sp10 / 10, cruise: kind === 'bike' ? 10 : 9, lastInter: null, wait: 0, remote: true };
          sync(t, true); cars.push(t);
        }
        t.lost = false; t.lostT = 0;
        t.remote = true;   // (a car we hijacked is no longer in the list, so it is never pulled back)
        t.rt = { axis: axN, road: roadN, dir: dir > 0 ? 1 : -1, pos: pos10 / 10, speed: sp10 / 10, age: 0 };
      }
      // our own simulated cars (and host cars that went out of range) disappear
      for (let i = cars.length - 1; i >= 0; i--) {
        const t = cars[i];
        if (t.rempit || (t.remote && seen.has(t.rsid))) continue;
        if (t.localKeep) continue;   // a motor whose rider climbed back on here: rides off on our screen, cleared once it's far away
        if (t.remote && t.rt && !t.rempitR && (t.lostT || 0) < 12 && MGC.canSee && MGC.canSee(t.car.x, t.car.z, 3)) { t.lost = true; continue; }   // out of the host's range but on your screen: let it drive off first
        if (t.remote || !t.rsid) { cars.splice(i, 1); for (const occ of junctions.values()) occ.delete(t); const ri = rush.extra.indexOf(t); if (ri >= 0) rush.extra.splice(ri, 1); t.car.dispose(); }
      }
    }
    // we became the host (or are alone): the mirrored cars carry on with their own driving
    function goLocal() {
      if (!remoteMode) return; remoteMode = false;
      for (const t of cars) if (t.remote) { t.remote = false; t.rt = null; t.rsid = null; t.sid = sidSeq++; t.cruise = t.kind === 'bike' ? 9.5 + rnd() * 3 : t.kind === 'police' ? 7 : 8 + rnd() * 3; }
    }
    const api = { others: 0, cars, update, snapshot, applyRemote, goLocal, get remoteMode() { return remoteMode; }, gangReset() { gang.bikes = []; gang.active = false; gang.ret = null; gang.onArrive = null; gang.next = 120 + rnd() * 120; },
      // the convoy comes back for whoever jacked one of them: target() → {x,z} (followed live), onArrive() when they reach you
      setClosed, get closed() { return closed; }, setCheckpoint, cpState: () => cp && cp.hold ? { t: cp.hold, holdT: cp.holdT, dur: cp.dur } : null,
      // the officer is still talking: keep the car waiting (up to 30 s); finished: wave it on now
      cpKeep() { if (cp && cp.hold) cp.dur = Math.min(30, Math.max(cp.dur, cp.holdT + 1.5)); }, cpRelease() { if (cp && cp.hold) cp.holdT = cp.dur + 1; },
      gangReturn(target, onArrive) { if (!gang.active || !gang.bikes.length) return false; gang.ret = { target, t: 0 }; gang.onArrive = onArrive; return true; }, take, dropSid, dropRemote, get tkOut() { return tkOut; }, adopt, scare, gang, rush, setRush, startGang: near => { if (gang.active) gangEnd(); gangStart(near, true); }, setLights(l) { lights = l; } };
    return api;
  };
})();
