// Police chase: at 3+ crime stars, patrol cars spawn on the roads and drive straight for the player.
(function () {
  const MGC = (window.MGC = window.MGC || {});
  const U = MGC.util;

  function dressUp(car) {
    // white car with a blue stripe, "POLIS" sign and a flashing light bar
    const g = car.group;
    for (const s of [-1, 1]) U.mesh(new THREE.BoxGeometry(0.03, 0.22, 3.0), U.M('#2e4a72'), s * 0.965, 0.8, 0, g);
    const bar = new THREE.Group(); bar.position.set(0, 1.98, -0.3); g.add(bar);
    U.mesh(U.roundedBox(1.0, 0.12, 0.3, 0.04), U.M('#3a3f4b'), 0, 0, 0, bar);
    const red = new THREE.MeshBasicMaterial({ color: '#ff3b30' }), blue = new THREE.MeshBasicMaterial({ color: '#2f6bff' });
    const l = U.mesh(U.roundedBox(0.42, 0.16, 0.26, 0.05), red, -0.25, 0.12, 0, bar), r = U.mesh(U.roundedBox(0.42, 0.16, 0.26, 0.05), blue, 0.25, 0.12, 0, bar);
    const sign = U.signMesh('POLIS', '#2e4a72', '#ffffff', 1.0, 0.24, g, 0, 1.25, 1.17);
    sign.rotation.x = -0.75;
    return { l, r, red, blue };
  }

  MGC.dressPolice = dressUp;
  MGC.makePolice = function (scene, world) {
    const { ROADS, EXT } = MGC.WORLD;
    const units = [];
    let sirenOn = false;

    function spawnNear(tx, tz, dist = 45) {
      // a point ~45 m away on the nearest road, inside the island
      for (let k = 0; k < 16; k++) {
        const a = Math.random() * Math.PI * 2;
        let x = tx + Math.cos(a) * dist, z = tz + Math.sin(a) * dist;
        if (Math.random() < 0.5) x = ROADS.reduce((b, r) => Math.abs(r - x) < Math.abs(b - x) ? r : b, ROADS[0]) + 2;
        else z = ROADS.reduce((b, r) => Math.abs(r - z) < Math.abs(b - z) ? r : b, ROADS[0]) + 2;
        const C = world.coast;   // the whole island now, out to the ring road by the sea (not just the old square)
        if (C) { const d = Math.hypot(x, z), lim = C.at(x, z) - 20; if (d > lim) { x *= lim / d; z *= lim / d; } }
        else { x = U.clamp(x, -EXT + 6, EXT - 6); z = U.clamp(z, -EXT + 6, EXT - 6); }
        const r = world.resolve(x, z, 1.4);
        if (!r.hit) {
          const car = MGC.makeCar(scene, '#ffffff', 'POLIS ' + (10 + units.length), { color: '#f4f6f8' });
          car.place(x, z, Math.atan2(tx - x, tz - z));
          car.petrol = 99;
          return { car, lights: dressUp(car), stuck: 0, reverse: 0, catchT: 0, leaving: 0 };
        }
      }
      return null;
    }

    // ctx: { stars, x, z, inCar, speed, inside, onCatch }
    function update(dt, ctx, t) {
      const want = ctx.inside ? 0 : ctx.stars >= 3 ? Math.min(3, ctx.stars - 2) : 0;
      while (units.length < want) { const u = spawnNear(ctx.x, ctx.z); if (!u) break; units.push(u); }
      let near = false, nearest = 1e9;
      for (let i = units.length - 1; i >= 0; i--) {
        const u = units[i], c = u.car;
        const dx = ctx.x - c.x, dz = ctx.z - c.z, d = Math.hypot(dx, dz);
        nearest = Math.min(nearest, d);
        if (i >= want) {
          // no longer needed: drive off, then vanish
          u.leaving += dt;
          if (u.leaving > 4 || d > 70) { c.dispose ? c.dispose() : scene.remove(c.group); units.splice(i, 1); continue; }
        }
        if (u.hold) { c.update(dt, { throttle: 0, steer: 0, handbrake: true }, world, 4, null); const on = Math.floor(t * 6) % 2 === 0; u.lights.l.material = on ? u.lights.red : U.M('#5a1d1a'); u.lights.r.material = on ? U.M('#1d2a5a') : u.lights.blue; near = true; continue; }
        // steer toward the player
        const desired = Math.atan2(dx, dz), diff = U.angDiff(c.yaw, desired);
        let throttle = d > 6 ? 1 : d > 3 ? 0.35 : 0, steer = U.clamp(diff * 2.2, -1, 1);
        // Brake in time to stop beside the player (coasting alone takes ~50 m at chase speed, which used to
        // shove the player down the road before the arrest). Allowed speed falls to 0 at STOP_AT metres.
        const STOP_AT = ctx.inCar ? 3.4 : 3.0, allowed = Math.sqrt(2 * 9 * Math.max(0, d - STOP_AT));
        if (i < want && c.speed > allowed + 0.4) throttle = -1;
        if (i >= want) { throttle = 1; steer = -steer; }
        if (u.reverse > 0) { u.reverse -= dt; throttle = -1; steer = -steer; }
        else if (Math.abs(c.speed) < 1 && throttle > 0.5) { u.stuck += dt; if (u.stuck > 1.2) { u.reverse = 0.9; u.stuck = 0; } }
        else u.stuck = 0;
        c.update(dt, { throttle, steer, handbrake: (d < 4 && Math.abs(diff) > 1) || (i < want && d < STOP_AT) }, world, 4, null);
        // Never push the player along: a patrol car that reaches the player (in front of its bumper) stops dead.
        if (i < want && c.speed > 0) { const f = c.forward(), ahead = (dx * f.x + dz * f.z) / (d || 1); if (d < STOP_AT + 0.6 && ahead > 0.3) c.speed = 0; }
        // flashing lights
        const on = Math.floor(t * 6) % 2 === 0;
        u.lights.l.material = on ? u.lights.red : U.M('#5a1d1a'); u.lights.r.material = on ? U.M('#1d2a5a') : u.lights.blue;
        if (d < 60) near = true;
        // catching: close and the player is slow (on foot or barely moving)
        if (i < want && d < 4.4 && (!ctx.inCar || Math.abs(ctx.speed) < 4)) { u.catchT += dt * (d < 3.3 ? 2.5 : 1); if (u.catchT > 1.2) { ctx.onCatch(u); u.catchT = 0; } }   // bumper to bumper: caught almost at once
        else u.catchT = Math.max(0, u.catchT - dt);
      }
      if (near !== sirenOn) { sirenOn = near; if (near) MGC.audio.sirenStart(); else MGC.audio.sirenStop(); }
      if (sirenOn && MGC.audio.sirenSet) MGC.audio.sirenSet(nearest);
      return { near: nearest < 45, count: units.length };
    }
    // a unit that turns up close by right now (5 stars: the police box you in)
    function summon(tx, tz) { const u = spawnNear(tx, tz, 13) || spawnNear(tx, tz, 22); if (u) units.unshift(u); return u; }
    function clear() { units.forEach(u => u.car.dispose ? u.car.dispose() : scene.remove(u.car.group)); units.length = 0; if (sirenOn) { sirenOn = false; MGC.audio.sirenStop(); } }
    return { units, update, clear, summon, dressUp };
  };
})();
