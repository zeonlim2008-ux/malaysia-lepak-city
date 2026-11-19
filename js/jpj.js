// JPJ enforcement patrol: officers in white shirts on white JPJ motorbikes ride the roads. They don't care about crime stars;
// they book traffic offences they see (speeding past a limit sign, red lights, stopping in the middle of the road, rempit mods):
// saman RM 300, or try your luck with "duit kopi". ctx from game.js: { x, z, inCar, speed, onCatch(unit, pursuit), onLose(unit) }
(function () {
  const MGC = (window.MGC = window.MGC || {});
  const U = MGC.util;

  MGC.makeJPJ = function (scene, world, opts = {}) {
    const { ROADS, EXT } = MGC.WORLD, N = opts.count || 3, SEE = 60;
    const units = [];
    const lane = (axis, road, dir) => axis === 'x' ? road - 2.55 * dir : road + 2.55 * dir;   // keep left, like the roadblock cones

    function dress(bike) {
      const g = bike.group;
      U.mesh(U.roundedBox(0.42, 0.3, 0.4, 0.05), U.M('#f4f6f8'), 0, 0.95, -0.78, g);   // white top box on the black bike
      for (const sd of [-1, 1]) U.mesh(new THREE.BoxGeometry(0.01, 0.14, 0.7), U.M('#f4f6f8'), sd * 0.215, 0.74, -0.3, g);   // white side panels
      U.signMesh('JPJ', '#1f4e9c', '#ffffff', 0.38, 0.18, g, 0, 0.98, -0.99, Math.PI);
      U.mesh(new THREE.BoxGeometry(0.44, 0.06, 0.42), U.M('#1f4e9c'), 0, 1.13, -0.78, g);
      const lamp = U.mesh(U.roundedBox(0.16, 0.1, 0.12, 0.03), new THREE.MeshBasicMaterial({ color: '#2f6bff' }), 0, 1.2, -0.78, g);
      return lamp;
    }
    // a stretch of lane is rideable when the bike fits all along it (no building, wall, barrier or pillar in the way)
    function laneClear(x0, z0, x1, z1, r = 0.75) {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 1.5));
      for (let k = 0; k <= n; k++) { const px = x0 + (x1 - x0) * k / n, pz = z0 + (z1 - z0) * k / n, q = world.resolve(px, pz, r); if (Math.hypot(q.x - px, q.z - pz) > 0.01) return false; }
      return true;
    }
    function spawn(i, nearX, nearZ) {
      // start in a lane at the roadside, mid-way along a block and facing down the road, well away from the player
      // (they ride in from the distance rather than popping up beside you), and only where the whole block ahead is clear
      const opts = [];
      for (let ix = 0; ix < ROADS.length; ix++) for (let iz = 0; iz < ROADS.length; iz++) for (const axis of ['x', 'z']) for (const dir of [-1, 1]) {
        const ni = (axis === 'x' ? ix : iz) + dir; if (ni < 0 || ni >= ROADS.length) continue;
        const x = axis === 'x' ? (ROADS[ix] + ROADS[ni]) / 2 : lane('z', ROADS[ix], dir), z = axis === 'x' ? lane('x', ROADS[iz], dir) : (ROADS[iz] + ROADS[ni]) / 2;
        const ex = axis === 'x' ? ROADS[ni] - dir * 6 : x, ez = axis === 'x' ? z : ROADS[ni] - dir * 6;   // up to the next junction
        opts.push({ ix, iz, axis, dir, ni, x, z, ex, ez, d: Math.hypot(x - nearX, z - nearZ) });
      }
      for (let k = opts.length - 1; k > 0; k--) { const m = Math.floor(Math.random() * (k + 1)); [opts[k], opts[m]] = [opts[m], opts[k]]; }
      let best = opts.find(o => o.d > 115 && o.d < 200 && laneClear(o.x, o.z, o.ex, o.ez));
      if (!best) best = opts.filter(o => laneClear(o.x, o.z, o.ex, o.ez)).sort((a, b) => b.d - a.d)[0];   // nothing in that ring: the farthest clear lane
      if (!best) best = opts.sort((a, b) => b.d - a.d)[0];
      const { axis, dir } = best;
      const rider = Object.assign(MGC.randomAppearance(Math.random), { uniform: 'jpj', gender: Math.random() < 0.25 ? 1 : 0 });
      const bike = MGC.makeBike(scene, '#1b1f2a', 'JPJ ' + (i + 1), { color: '#1b1f2a', rims: 0, kit: 0, exhaust: 'stock', model: 'rsx' }, { rider });
      const u = { bike, app: rider, lamp: dress(bike), axis, dir, ix: best.ix, iz: best.iz, tx: 0, tz: 0, pursue: null, cool: 0, stuck: 0, reverse: 0, catchT: 0, name: MGC.names ? MGC.names.officer('jpj', rider.gender) : 'Pegawai JPJ' };   // name matches the rider (man / woman)
      bike.place(best.x, best.z, axis === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI)); bike.petrol = 99; bike.sync(0);
      // first leg: straight on to the junction ahead (no turning mid-block)
      if (axis === 'x') { u.ix = best.ni; u.tx = ROADS[best.ni]; u.tz = best.z; } else { u.iz = best.ni; u.tz = ROADS[best.ni]; u.tx = best.x; }
      return u;
    }
    // ride to the next junction along the current road; at the junction, mostly carry straight on, sometimes turn
    // after a chase (wherever it ended): head for the nearest junction along the road, then patrol on from there
    function rejoin(u) {
      const b = u.bike, near = v => ROADS.reduce((bi, r, k) => Math.abs(r - v) < Math.abs(ROADS[bi] - v) ? k : bi, 0);
      u.ix = near(b.x); u.iz = near(b.z);
      const onX = Math.abs(b.z - ROADS[u.iz]) < 6, onZ = Math.abs(b.x - ROADS[u.ix]) < 6;   // which road it's on
      if (onX && !onZ) { u.axis = 'x'; u.dir = ROADS[u.ix] >= b.x ? 1 : -1; u.tx = ROADS[u.ix]; u.tz = lane('x', ROADS[u.iz], u.dir); }
      else if (onZ && !onX) { u.axis = 'z'; u.dir = ROADS[u.iz] >= b.z ? 1 : -1; u.tz = ROADS[u.iz]; u.tx = lane('z', ROADS[u.ix], u.dir); }
      else nextLeg(u);
    }
    function nextLeg(u) {
      // options from this junction: straight on (most likely), left/right, and turning back last; each must be a clear lane
      const opts = [];
      // past the first and last grid road, each road runs on to the ring road by the sea (index -1 / N: that far end)
      const N = ROADS.length, spoke = world.outskirts && world.outskirts.spokeEnd;
      const posOf = (axis, lat, i) => { if (i >= 0 && i < N) return ROADS[i]; const e = spoke ? spoke(axis, lat, i < 0 ? -1 : 1) : 0; return e ? (i < 0 ? -1 : 1) * (e - 8) : null; };
      const add = (axis, dir, w) => {
        const i = axis === 'x' ? u.ix : u.iz, ni = i + dir, latI = axis === 'x' ? u.iz : u.ix;
        if (latI < 0 || latI >= N || ni < -1 || ni > N) return;   // out at the sea end of a road: the only way is back
        const lat = ROADS[latI], to = posOf(axis, lat, ni), from = posOf(axis, lat, i); if (to === null || from === null) return;
        const tx = axis === 'x' ? to : lane('z', lat, dir), tz = axis === 'x' ? lane('x', lat, dir) : to;
        const sx = axis === 'x' ? from + dir * 6 : tx, sz = axis === 'x' ? tz : from + dir * 6;
        opts.push({ axis, dir, ni, tx, tz, w, ok: laneClear(sx, sz, axis === 'x' ? tx - dir * 6 : tx, axis === 'x' ? tz : tz - dir * 6) });
      };
      const other = u.axis === 'x' ? 'z' : 'x';
      add(u.axis, u.dir, 0.65); add(other, 1, 0.175); add(other, -1, 0.175); add(u.axis, -u.dir, 0.02);
      const good = opts.filter(o => o.ok), pool = good.length ? good : opts;
      let r = Math.random() * pool.reduce((a, o) => a + o.w, 0), pick = pool[pool.length - 1];
      for (const o of pool) { r -= o.w; if (r <= 0) { pick = o; break; } }
      if (!pick) return;
      u.axis = pick.axis; u.dir = pick.dir;
      if (pick.axis === 'x') { u.ix = pick.ni; u.tx = pick.tx; u.tz = pick.tz; } else { u.iz = pick.ni; u.tz = pick.tz; u.tx = pick.tx; }
    }
    // Collision response can leave the wheels spinning while the bike barely moves.
    // After reversing fails, use a clear lane and rebuild the patrol from that road.
    function recover(u, px, pz) {
      const b = u.bike, candidates = [];
      for (let ix = 0; ix < ROADS.length; ix++) for (let iz = 0; iz < ROADS.length; iz++) {
        for (const axis of ['x', 'z']) for (const dir of [-1, 1]) {
          const next = (axis === 'x' ? ix : iz) + dir;
          if (next < 0 || next >= ROADS.length) continue;
          const x = axis === 'x' ? ROADS[ix] : lane('z', ROADS[ix], dir);
          const z = axis === 'x' ? lane('x', ROADS[iz], dir) : ROADS[iz];
          const yaw = axis === 'x' ? dir * Math.PI / 2 : dir > 0 ? 0 : Math.PI;
          // Check the whole bike and the first few metres of its escape route.
          let clear = true;
          for (const ahead of [-1, 0, 1, 2, 3, 4]) {
            const px = x + Math.sin(yaw) * ahead, pz = z + Math.cos(yaw) * ahead;
            const r = world.resolve(px, pz, b.radius);
            if (Math.hypot(r.x - px, r.z - pz) > 0.01) { clear = false; break; }
          }
          if (clear) candidates.push({ x, z, yaw, ix, iz, axis, dir, next });
        }
      }
      // Never pop into view: prefer a clear lane at least 60 m from the player (nearest to the bike among those).
      const far = px == null ? candidates : candidates.filter(c => Math.hypot(c.x - px, c.z - pz) > 110);
      const pool = far.length ? far : candidates;
      if (far.length || px == null) pool.sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z));
      else pool.sort((a, c) => Math.hypot(c.x - px, c.z - pz) - Math.hypot(a.x - px, a.z - pz));   // nothing far enough: the farthest from you, never beside you
      const p = pool[0]; if (!p) return false;
      b.place(p.x, p.z, p.yaw);
      Object.assign(u, { axis: p.axis, dir: p.dir, ix: p.ix, iz: p.iz, stuck: 0, reverse: 0, catchT: 0 });
      if (p.axis === 'x') { u.ix = p.next; u.tx = ROADS[p.next]; u.tz = p.z; }
      else { u.iz = p.next; u.tz = ROADS[p.next]; u.tx = p.x; }
      return true;
    }
    // Chasing: ride straight at you only when nothing is in the way; otherwise follow the roads (along this road to
    // the junction nearest you, then turn) instead of ploughing into shop fronts.
    const nearR = v => ROADS.reduce((a, r) => Math.abs(r - v) < Math.abs(a - v) ? r : a, ROADS[0]);
    function clearLine(x0, z0, x1, z1) {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 2);
      for (let k = 1; k < n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n, r = world.resolve(x, z, 0.6, { vehicle: true }); if (Math.hypot(r.x - x, r.z - z) > 0.05) return false; }
      return true;
    }
    function chasePoint(u, px, pz) {
      const b = u.bike;
      if (Math.hypot(px - b.x, pz - b.z) < 12 || clearLine(b.x, b.z, px, pz)) return { x: px, z: pz, turn: false };
      const rx = nearR(b.x), rz = nearR(b.z), onZ = Math.abs(b.x - rx) < 7, onX = Math.abs(b.z - rz) < 7, jx = nearR(px), jz = nearR(pz);
      if (!onX && !onZ) return Math.abs(b.x - rx) < Math.abs(b.z - rz) ? { x: rx, z: b.z, turn: true } : { x: b.x, z: rz, turn: true };   // off-road: back to the nearest road first
      const needX = Math.abs(jx - b.x) >= 5, needZ = Math.abs(jz - b.z) >= 5;
      // which way to ride: along x needs the bike on an x-road (z ≈ rz), along z needs a z-road (x ≈ rx)
      let alongX = onX && needX, alongZ = onZ && needZ;
      if (alongX && alongZ) { if (Math.abs(jx - b.x) > Math.abs(jz - b.z)) alongZ = false; else alongX = false; }
      if (alongX) return { x: jx, z: rz, turn: true };
      if (alongZ) return { x: rx, z: jz, turn: true };
      if (onX && !onZ && !needX) return { x: jx, z: rz, turn: true };   // reach the junction first
      if (onZ && !onX && !needZ) return { x: rx, z: jz, turn: true };
      return { x: px, z: pz, turn: false };   // on the junction nearest you: last stretch straight at you
    }
    function update(dt, ctx, t) {
      while (units.length < N) units.push(spawn(units.length, ctx.x, ctx.z));
      let pursuing = null;
      for (const u of units) {
        const b = u.bike; u.cool = Math.max(0, u.cool - dt);
        const dx = ctx.x - b.x, dz = ctx.z - b.z, d = Math.hypot(dx, dz);
        // far off the player's side of town: come back on a road somewhere nearer (they're everywhere, like real ops)
        if (!u.pursue && d > 230) { const nu = spawn(units.indexOf(u), ctx.x, ctx.z); b.dispose ? b.dispose() : scene.remove(b.group); Object.assign(u, nu); continue; }
        let tx, tz, throttle = 0.55;
        // knocked over by a car: the game's shove physics moves it until the officer lifts it and climbs back on;
        // if that never happens (the officer was beaten up, the bike cleared away) a fresh unit takes over out of sight
        if (u.knocked) { u.knockT = (u.knockT || 0) + dt; if (!b.group.parent || (u.knockT > 90 && d > 60)) { const nu = spawn(units.indexOf(u), ctx.x, ctx.z); b.dispose ? b.dispose() : scene.remove(b.group); Object.assign(u, nu, { knocked: false, knockT: 0 }); } continue; }
        if (u.jacked) { b.update(dt, { throttle: 0, steer: 0, handbrake: true }, world, 4, null); continue; }   // being dragged off the bike
        // wrecked: the officer gets off and radios for a lorry; the wreck is cleared once you're away (or after 90 s)
        if (b.health <= 0) {
          if (!u.wreck) { u.wreck = { t: 0 }; u.pursue = null; u.stopped = false; u.lamp.visible = false; ctx.onWreck && ctx.onWreck(u); }
          u.wreck.t += dt; b.update(dt, { throttle: 0, steer: 0, handbrake: true }, world, 4, null);
          if (u.wreck.t > 90 || (u.wreck.t > 20 && d > 60)) { const nu = spawn(units.indexOf(u), ctx.x, ctx.z); b.dispose ? b.dispose() : scene.remove(b.group); Object.assign(u, nu, { wreck: null, jacked: false, stopped: false }); }
          continue;
        }
        if (u.stopped) { u.motion = null; b.update(dt, { throttle: 0, steer: 0, handbrake: true }, world, 4, null); u.lamp.visible = Math.floor(t * 6) % 2 === 0; continue; }
        if (u.pursue) {
          pursuing = u; u.pursue.t += dt; const cp = chasePoint(u, ctx.x, ctx.z); tx = cp.x; tz = cp.z; throttle = d > 7 ? 1 : d > 3.5 ? 0.3 : 0;
          if (cp.turn && Math.hypot(tx - b.x, tz - b.z) < 14 && b.kmh > 32) throttle = 0;   // slow for the corner
          if (u.pursue.t > 45 || d > 170) { ctx.onLose && ctx.onLose(u); u.pursue = null; u.cool = 30; rejoin(u); continue; }
          if (d < 5.5 && (!ctx.inCar || Math.abs(ctx.speed) < 4)) { u.catchT += dt * (d < 3 ? 2.5 : 1); if (u.catchT > 0.9) { u.catchT = 0; const P = u.pursue; u.pursue = null; u.cool = 90; ctx.onCatch && ctx.onCatch(u, P); rejoin(u); continue; } }
          else u.catchT = Math.max(0, u.catchT - dt);
        } else {
          if (Math.hypot(u.tx - b.x, u.tz - b.z) < 3.2) nextLeg(u);
          tx = u.tx; tz = u.tz;
          if (d < 14 && b.kmh > 25) throttle = 0.25;   // ease off near the player
          if (Math.hypot(u.tx - b.x, u.tz - b.z) < 14 && b.kmh > 24) throttle = 0;   // slow into every junction so a turn doesn't run wide into a building
        }
        const desired = Math.atan2(tx - b.x, tz - b.z), diff = U.angDiff(b.yaw, desired);
        let steer = U.clamp(diff * 2.4, -1, 1);
        if (!u.pursue && b.kmh > 42) throttle = 0;
        if (u.reverse > 0) { u.reverse -= dt; throttle = -0.8; steer = -steer; }
        else if (Math.abs(b.speed) < 0.8 && throttle > 0.3) { u.stuck += dt; if (u.stuck > 1.5) { u.reverse = 0.8; u.stuck = 0; } }
        else u.stuck = 0;
        // Brake for cars, bikes and people in the lane ahead (they used to ride into them and get stuck).
        let brake = false;
        if (ctx.obstacles && u.reverse <= 0) {
          const f = b.forward();
          for (const o of ctx.obstacles) {
            if (!o || o === b) continue;
            const ox = o.x - b.x, oz = o.z - b.z, ahead = ox * f.x + oz * f.z;
            if (ahead <= 0 || ahead > 9 || Math.abs(ox * f.z - oz * f.x) > 1.7) continue;
            if (u.pursue && Math.hypot(ox - dx, oz - dz) < 0.5) continue;   // the player they are chasing is the target, not an obstacle
            throttle = Math.min(throttle, ahead > 4.5 ? 0.15 : 0); if (ahead < 3.2) brake = true;
          }
        }
        b.update(dt, { throttle, steer, handbrake: brake }, world, 4, null);
        if (ctx.obstacles) solid(b, ctx.obstacles, ctx);
        // Net displacement also catches repeated forward/reverse wall-bumping.
        if ((u.pursue && d <= 3.5) || brake) u.motion = null;   // waiting behind traffic is not being stuck
        else {
          if (!u.motion) u.motion = { x: b.x, z: b.z, t: 0 };
          if (Math.hypot(b.x - u.motion.x, b.z - u.motion.z) > 3) u.motion = { x: b.x, z: b.z, t: 0 };
          else if ((u.motion.t += dt) > 8) {
            const escaped = recover(u, ctx.x, ctx.z);
            u.motion = null;
            // A blocked pursuit must not immediately aim back through the same wall.
            if (escaped && u.pursue) { u.pursue = null; u.cool = 30; pursuing = null; ctx.onLose && ctx.onLose(u); }
          }
        }
        if (b.rider) b.rider.animate(dt, 0, false);
        u.lamp.visible = !!u.pursue && Math.floor(t * 6) % 2 === 0;
      }
      return { pursuing };
    }
    // an offence happened at (x, z): the nearest free officer within sight comes after you. Returns the unit, or null if nobody saw
    function notice(kind, text, x, z) {
      let best = null, bd = SEE;
      for (const u of units) { if (u.pursue || u.cool > 0) continue; const d = Math.hypot(u.bike.x - x, u.bike.z - z); if (d < bd) { bd = d; best = u; } }
      if (!best) return null;
      best.pursue = { kind, text, t: 0, d0: bd }; best.catchT = 0;
      return best;
    }
    function nearest(x, z) { let bd = 1e9; for (const u of units) bd = Math.min(bd, Math.hypot(u.bike.x - x, u.bike.z - z)); return bd; }
    function clear() { units.forEach(u => u.bike.dispose ? u.bike.dispose() : scene.remove(u.bike.group)); units.length = 0; }
    // the player rampas'd this officer's bike: it leaves the patrol (a new officer rides in from far away later)
    // NPC cars, parked cars and patrol cars are solid: the bike is pushed back out of them instead of riding through
    // (the braking above handles the lane ahead; this catches cars cutting in from the side or turning across it).
    // The player's own vehicle is left to the contact rule in game.js.
    function solid(b, obstacles, ctx) {
      if (!b.coll) return;
      const bf = b.forward();
      for (const o of obstacles) {
        if (!o || o === b || !o.coll || !o.forward) continue;
        if (Math.abs(o.x - ctx.x) < 0.3 && Math.abs(o.z - ctx.z) < 0.3) continue;
        if (Math.abs(o.x - b.x) > 6 || Math.abs(o.z - b.z) > 6) continue;
        const of = o.forward();
        for (const ba of b.coll.offs) for (const oa of o.coll.offs) {
          const bx = b.x + bf.x * ba, bz = b.z + bf.z * ba, ox = o.x + of.x * oa, oz = o.z + of.z * oa;
          const dx = bx - ox, dz = bz - oz, d = Math.hypot(dx, dz), min = b.coll.r + o.coll.r;
          if (d >= min) continue;
          const nx = d > 0.001 ? dx / d : -bf.x, nz = d > 0.001 ? dz / d : -bf.z, push = min - d;
          b.x += nx * push; b.z += nz * push;
          if (b.group && b.group.position) { b.group.position.x = b.x; b.group.position.z = b.z; }
          if ((bf.x * nx + bf.z * nz) * b.speed < 0) b.speed *= 0.2;   // was riding into it: stop, don't slide through
        }
      }
    }
    function take(u) { const i = units.indexOf(u); if (i < 0) return null; units.splice(i, 1); u.bike.speed = 0; return u.bike; }
    // the police took you (arrest / lokap / release): every officer drops the chase and leaves you alone for a while, so you
    // don't walk out of the Balai Polis into a JPJ stop for an offence from before the lokap
    function forgive(secs) { for (const u of units) { if (u.pursue) { u.pursue = null; rejoin(u); } u.stopped = false; u.catchT = 0; u.cool = Math.max(u.cool || 0, secs || 0); u.lamp.visible = false; } }
    return { units, update, notice, nearest, clear, take, chasePoint, forgive, get pursuing() { return units.find(u => u.pursue) || null; } };
  };
})();
