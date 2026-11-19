// Trees, palms, hedges, grass and street lamps, all instanced. Crowns sway in the wind.
(function () {
  const MGC = (window.MGC = window.MGC || {});
  const U = MGC.util;

  const wind = { value: 0 }, gustU = { value: 0.5 };
  MGC.windUniform = wind;
  // shared gust curve: the soundscape uses the same one, so trees lean harder exactly when the wind gets louder
  MGC.gust = T => Math.max(0, 0.45 + 0.35 * Math.sin(T * 0.21) * Math.sin(T * 0.53 + 1) + 0.2 * Math.sin(T * 1.7) * Math.sin(T * 0.11));

  // Toon material whose vertices sway with height (instanced: each tree gets its own phase)
  function swayMat(color, amount = 0.06, flat = true) {
    const m = new THREE.MeshToonMaterial({ color, gradientMap: U.grad });
    m.onBeforeCompile = sh => {
      sh.uniforms.uTime = wind; sh.uniforms.uGust = gustU;
      sh.vertexShader = 'uniform float uTime;\nuniform float uGust;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float ph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.17;
        #else
          float ph = 0.0;
        #endif
        float k = max(position.y + 1.2, 0.0) * ${amount.toFixed(3)} * (0.55 + uGust * 0.9);
        transformed.x += sin(uTime * 1.7 + ph) * k;
        transformed.z += cos(uTime * 1.3 + ph * 1.3) * k * 0.8;`);
    };
    m.customProgramCacheKey = () => `sway:${amount}`;
    return m;
  }

  function blob(r, x, y, z, sy = 1) {
    const g = new THREE.IcosahedronGeometry(r, 1);
    g.scale(1, sy, 1); g.translate(x, y, z);
    return g;
  }
  // crown geometries (centred near origin, ~1.5 radius)
  const flat = g => { g.computeVertexNormals(); return g; };
  const roundCrown = () => flat(U.mergeGeos([blob(1.35, 0, 0, 0), blob(1, 0.85, 0.35, 0.3), blob(1.05, -0.75, 0.25, -0.35), blob(0.95, 0.1, 0.95, -0.15), blob(0.85, -0.2, 0.2, 0.9)]));
  const rainCrown = () => flat(U.mergeGeos([blob(1.6, 0, 0, 0, 0.55), blob(1.3, 1.6, -0.1, 0.4, 0.5), blob(1.3, -1.5, -0.05, -0.3, 0.5), blob(1.2, 0.3, 0.1, -1.5, 0.5), blob(1.2, -0.2, 0.05, 1.5, 0.5), blob(1, 0.2, 0.55, 0.1, 0.6)]));
  function palmTrunk() {
    const parts = [];
    let x = 0, y = 0;
    for (let i = 0; i < 7; i++) {
      const seg = new THREE.CylinderGeometry(0.15 - i * 0.008, 0.19 - i * 0.008, 0.82, 7);
      seg.rotateZ(-0.04 * i); seg.translate(x, y + 0.4, 0);
      parts.push(seg);
      const ring = new THREE.TorusGeometry(0.17 - i * 0.008, 0.035, 4, 8); ring.rotateX(Math.PI / 2); ring.translate(x, y + 0.8, 0); parts.push(ring);
      x += 0.035 * i; y += 0.78;
    }
    return { geo: U.mergeGeos(parts), top: new THREE.Vector3(x, y, 0) };
  }
  function palmFronds(top) {
    const parts = [];
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2;
      // two segments per frond so it droops
      for (let s = 0; s < 2; s++) {
        const f = new THREE.SphereGeometry(0.5, 8, 4);
        f.scale(1.25, 0.08, 0.32);
        f.translate(0.6, 0, 0);
        f.rotateZ(s === 0 ? 0.15 : -0.55);
        f.translate(s === 0 ? 0 : 1.15, s === 0 ? 0 : 0.17, 0);
        f.rotateY(a);
        f.translate(top.x, top.y, top.z);
        parts.push(f);
      }
    }
    return U.mergeGeos(parts);
  }
  function lampGeo() {
    const pole = new THREE.CylinderGeometry(0.07, 0.1, 5, 6); pole.translate(0, 2.5, 0);
    const arm = new THREE.CylinderGeometry(0.05, 0.05, 1.4, 5); arm.rotateZ(Math.PI / 2); arm.translate(0.65, 4.9, 0);
    const base = new THREE.CylinderGeometry(0.18, 0.22, 0.4, 6); base.translate(0, 0.2, 0);
    return U.mergeGeos([pole, arm, base]);
  }

  // Keep footprints beside their mesh definitions so every district uses the
  // same scaled trunks, three-lobed hedges and lamp bases.
  MGC.vegetationColliders = function (spots, hedges, lamps) {
    const out = [];
    const circle = (x, z, r, extra) => out.push(Object.assign({ type: 'circle', x, z, r, h: 0 }, extra));
    for (const t of spots) circle(t.x, t.z, (t.type === 'rain' ? 0.448 : t.type === 'palm' ? 0.3 : 0.32) * t.s);
    for (const h of hedges) {
      const c = Math.cos(h.rot || 0), s = Math.sin(h.rot || 0);
      // bushes: cars and motors push through them, and you can jump over them
      for (const [x, z, r] of [[0, 0, 0.55], [0.6, 0.05, 0.5], [-0.6, -0.05, 0.5]])
        circle(h.x + x * c + z * s, h.z - x * s + z * c, r + 0.04, { kind: 'bush', soft: true, low: 0.75 });
    }
    for (const l of lamps) circle(l.x, l.z, 0.22);
    return out;
  };

  // Reserve the player's full 0.9 diameter plus sliding room between props.
  // Check every lobe, not just a hedge's centre; use the same footprints as movement.
  MGC.vegetationFits = function (bodies, obstacles, clearance = 1.05) {
    return bodies.every(b => obstacles.every(c => {
      if (c.active && !c.active()) return true;
      const gap = c.type === 'box'
        ? Math.hypot(Math.max(c.minX - b.x, 0, b.x - c.maxX), Math.max(c.minZ - b.z, 0, b.z - c.maxZ)) - b.r
        : Math.hypot(b.x - c.x, b.z - c.z) - b.r - c.r;
      return gap >= clearance - 1e-6;
    }));
  };

  // spots: [{x,z,y,type,s}] type: round|rain|flower|palm ; hedges: [{x,z,y,rot}] ; tufts: [{x,z,y}] ; lamps: [{x,z,y,rot}]
  MGC.buildVegetation = function (scene, spots, hedges, tufts, lamps, rnd) {
    const dm = new THREE.Object3D(), col = new THREE.Color();
    const canopies = [];
    const byType = t => spots.filter(s => s.type === t);
    const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.count = n; m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };
    const set = (m, i, x, y, z, s = 1, ry = 0, sx = s, sy = s, sz = s) => { dm.position.set(x, y, z); dm.rotation.set(0, ry, 0); dm.scale.set(sx, sy, sz); dm.updateMatrix(); m.setMatrixAt(i, dm.matrix); };

    const trunkGeo = new THREE.CylinderGeometry(0.2, 0.32, 2.4, 7); trunkGeo.translate(0, 1.2, 0);
    const bark = U.M('#8b5e3c');
    const greens = ['#5fb35a', '#6cc06a', '#4fa65a', '#7ac66b', '#58ad62'];
    const flowers = ['#f28ab2', '#e0473a', '#f0a23c', '#b67ad6', '#ffd34d'];

    // round + flower trees share the crown geometry
    const rounds = byType('round').concat(byType('flower'));
    const rt = inst(trunkGeo, bark, rounds.length);
    const rc = inst(roundCrown(), swayMat('#ffffff', 0.05), rounds.length);
    rounds.forEach((t, i) => {
      const r = rnd() * 6;
      set(rt, i, t.x, t.y, t.z, t.s, r);
      set(rc, i, t.x, t.y + 3.1 * t.s, t.z, t.s, r);
      rc.setColorAt(i, col.set(t.type === 'flower' ? flowers[Math.floor(rnd() * flowers.length)] : greens[Math.floor(rnd() * greens.length)]));
      canopies.push({ x: t.x, z: t.z, r: 1.9 * t.s, y0: t.y + 1.7 * t.s, y1: t.y + 4.6 * t.s });
    });
    if (rc.instanceColor) rc.instanceColor.needsUpdate = true;

    // rain trees: tall trunk, wide umbrella crown
    const rains = byType('rain');
    const rtt = inst(trunkGeo, bark, rains.length);
    const rcc = inst(rainCrown(), swayMat('#ffffff', 0.035), rains.length);
    rains.forEach((t, i) => {
      const r = rnd() * 6;
      set(rtt, i, t.x, t.y, t.z, t.s, r, t.s * 1.4, t.s * 1.7, t.s * 1.4);
      set(rcc, i, t.x, t.y + 4.6 * t.s, t.z, t.s, r);
      rcc.setColorAt(i, col.set(greens[Math.floor(rnd() * greens.length)]));
      canopies.push({ x: t.x, z: t.z, r: 3 * t.s, y0: t.y + 3.6 * t.s, y1: t.y + 6 * t.s });
    });
    if (rcc.instanceColor) rcc.instanceColor.needsUpdate = true;

    // coconut palms
    const palms = byType('palm');
    const pt = palmTrunk();
    const pTrunk = inst(pt.geo, U.M('#9b7650'), palms.length);
    const pFronds = inst(palmFronds(pt.top), swayMat('#6cc06a', 0.07, true), palms.length);
    const nutGeo = U.mergeGeos([0, 1, 2].map(k => { const g = new THREE.SphereGeometry(0.16, 6, 5); g.translate(pt.top.x + Math.cos(k * 2.1) * 0.2, pt.top.y - 0.2, Math.sin(k * 2.1) * 0.2); return g; }));
    const pNuts = inst(nutGeo, U.M('#7a5a2a'), palms.length);
    palms.forEach((t, i) => {
      const r = rnd() * 6;
      for (const m of [pTrunk, pFronds, pNuts]) set(m, i, t.x, t.y, t.z, t.s, r);
      canopies.push({ x: t.x, z: t.z, r: 2.6 * t.s, y0: t.y + 3.6 * t.s, y1: t.y + 6.6 * t.s });
    });

    // hedges with hibiscus flowers
    const hedgeGeo = U.mergeGeos([blob(0.55, 0, 0, 0), blob(0.5, 0.6, -0.05, 0.05), blob(0.5, -0.6, -0.05, -0.05)]);
    const hg = inst(hedgeGeo, swayMat('#4a9a4c', 0.015), hedges.length);
    const flowerGeo = U.mergeGeos([[0.2, 0.45, 0.35], [-0.5, 0.35, 0.3], [0.65, 0.3, -0.3], [-0.2, 0.5, -0.3]].map(([x, y, z]) => { const g = new THREE.IcosahedronGeometry(0.11, 0); g.translate(x, y, z); return g; }));
    const hf = inst(flowerGeo, U.M('#e0473a'), hedges.length);
    hedges.forEach((h, i) => { set(hg, i, h.x, h.y + 0.45, h.z, 1, h.rot, 1, 0.85, 1); set(hf, i, h.x, h.y + 0.45, h.z, 1, h.rot); });

    // grass tufts
    const tuftGeo = U.mergeGeos([0, 1, 2].map(k => { const g = new THREE.ConeGeometry(0.07, 0.45, 4); g.rotateZ((k - 1) * 0.35); g.translate((k - 1) * 0.08, 0.2, 0); return g; }));
    const tf = inst(tuftGeo, swayMat('#5fb35a', 0.08, true), tufts.length);
    tufts.forEach((t, i) => { set(tf, i, t.x, t.y, t.z, 0.8 + rnd() * 0.6, rnd() * 6); tf.setColorAt(i, col.set(rnd() < 0.15 ? '#ffd34d' : greens[Math.floor(rnd() * greens.length)])); });
    tf.castShadow = false;
    if (tf.instanceColor) tf.instanceColor.needsUpdate = true;

    // street lamps
    const lp = inst(lampGeo(), U.M('#4a5568'), lamps.length);
    const headGeo = new THREE.BoxGeometry(0.7, 0.18, 0.4); headGeo.translate(1.3, 4.85, 0);
    const lampMat = new THREE.MeshToonMaterial({ color: '#fff2c4', gradientMap: U.grad, emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 0 });
    const lh = inst(headGeo, lampMat, lamps.length);
    lamps.forEach((l, i) => { set(lp, i, l.x, l.y, l.z, 1, l.rot); set(lh, i, l.x, l.y, l.z, 1, l.rot); });
    // warm pools of light on the ground under each lamp (shown at night)
    const poolGeo = new THREE.CircleGeometry(3.2, 24); poolGeo.rotateX(-Math.PI / 2); poolGeo.translate(1.3, 0.06, 0);
    const pc = document.createElement('canvas'); pc.width = pc.height = 64; { const x = pc.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,214,140,1)'); g.addColorStop(1, 'rgba(255,214,140,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
    const poolMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pc), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const pools = new THREE.InstancedMesh(poolGeo, poolMat, lamps.length); pools.castShadow = false; pools.receiveShadow = false; pools.userData.noBatch = true; pools.visible = false;
    lamps.forEach((l, i) => set(pools, i, l.x, l.y, l.z, 1, l.rot)); scene.add(pools);
    // glow halo around each lamp head
    const haloMat = new THREE.MeshBasicMaterial({ map: poolMat.map, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const haloGeo = new THREE.SphereGeometry(0.9, 10, 8); haloGeo.translate(1.3, 4.75, 0);
    const halos = new THREE.InstancedMesh(haloGeo, haloMat, lamps.length); halos.userData.noBatch = true; halos.visible = false;
    lamps.forEach((l, i) => set(halos, i, l.x, l.y, l.z, 1, l.rot)); scene.add(halos);
    MGC.nightLights = { set(k) { lampMat.emissiveIntensity = k * 1.1; poolMat.opacity = k * 0.55; haloMat.opacity = k * 0.35; pools.visible = halos.visible = k > 0.02; } };

    return { canopies, update: t => { wind.value = t; gustU.value = MGC.gust(t); } };
  };
})();
