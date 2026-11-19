// Shared helpers: toon materials, soft rounded shapes, seeded random, sign textures.
(function () {
  const MGC = (window.MGC = window.MGC || {});
  // fame in a few characters (the Ranking, the online list, stats): 950 · 9.5k · 89k · 100k · 1.2M (rounded down, so 99,900 is
  // never shown as 100k). Fame goes up to 1,000,000 now; the full number would push the layout off a phone.
  MGC.fameShort = n => { n = Math.max(0, Math.floor(+n || 0)); if (n < 1000) return String(n); if (n < 10000) return (Math.floor(n / 100) / 10) + 'k'; if (n < 1e6) return Math.floor(n / 1000) + 'k'; return (Math.floor(n / 1e5) / 10) + 'M'; };

  // Rebuild an object's matrix only when its position / rotation / scale actually changed. three.js recomposes every one of
  // the ~8,000 objects in the scene every frame (and then multiplies each into world space), although almost all of them
  // never move: on phones that was several ms a frame. Unchanged objects now skip both steps (a changed parent still
  // pushes its new world matrix down to its children as before). MGC.MATRIX_ALWAYS = true restores the old behaviour.
  if (typeof THREE !== 'undefined' && THREE.Object3D && !THREE.Object3D.prototype.__dirtyMatrix) {
    const P = THREE.Object3D.prototype; P.__dirtyMatrix = true;
    P.updateMatrix = function () {
      const p = this.position, q = this.quaternion, s = this.scale; let c = this.__mc;
      if (c && !MGC.MATRIX_ALWAYS && c[0] === p.x && c[1] === p.y && c[2] === p.z && c[3] === q.x && c[4] === q.y && c[5] === q.z && c[6] === q.w && c[7] === s.x && c[8] === s.y && c[9] === s.z) return;
      if (!c) c = this.__mc = new Float64Array(10);
      c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q.x; c[4] = q.y; c[5] = q.z; c[6] = q.w; c[7] = s.x; c[8] = s.y; c[9] = s.z;
      this.matrix.compose(p, q, s); this.matrixWorldNeedsUpdate = true;
    };
  }

  // Soft rim light on every toon material: edges pick up a little of their own colour plus warm sky light
  if (!THREE.ShaderLib.toon.fragmentShader.includes('rimF')) {
    THREE.ShaderLib.toon.fragmentShader = THREE.ShaderLib.toon.fragmentShader.replace(
      'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
      `float rimF = 1.0 - clamp( dot( normal, geometry.viewDir ), 0.0, 1.0 );
      outgoingLight += diffuseColor.rgb * smoothstep( 0.6, 1.0, rimF ) * 0.28 + vec3( 1.0, 0.95, 0.82 ) * pow( rimF, 5.0 ) * 0.1;
      gl_FragColor = vec4( outgoingLight, diffuseColor.a );`);
  }

  // Procedural ground textures (repeat in metres)
  function noiseTex(size, base, dots, draw) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d');
    x.fillStyle = base; x.fillRect(0, 0, size, size);
    let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const [col, n, w, h] of dots) { x.fillStyle = col; for (let i = 0; i < n; i++) x.fillRect(r() * size, r() * size, w, h); }
    if (draw) draw(x, size);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    return t;
  }
  const TEX = {};
  function groundTex(kind) {
    if (TEX[kind]) return TEX[kind];
    let t;
    if (kind === 'grass') t = noiseTex(128, '#8fd16f', [['#82c463', 260, 2, 5], ['#9fdc7c', 200, 2, 4], ['#76b85a', 60, 3, 3], ['#b6e48f', 25, 2, 2]]);
    if (kind === 'pave') t = noiseTex(128, '#dccca8', [['#d2c19b', 120, 3, 3], ['#e6d7b6', 80, 3, 3]], (x, n) => { x.strokeStyle = 'rgba(120,95,60,.38)'; x.lineWidth = 2; for (let i = 0; i <= n; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, n); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(n, i); x.stroke(); } });
    if (kind === 'asphalt') t = noiseTex(128, '#8d93a3', [['#858b9b', 400, 2, 2], ['#969cab', 300, 2, 2], ['#7c8292', 40, 3, 2]]);
    if (kind === 'sand') t = noiseTex(128, '#f3e1b0', [['#ead39d', 300, 2, 2], ['#fbefc9', 200, 2, 2]]);
    if (kind === 'water') t = noiseTex(128, '#5cc6dc', [], (x, n) => { x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { const y = (i * 37) % n, x0 = (i * 53) % n; x.beginPath(); x.moveTo(x0, y); x.quadraticCurveTo(x0 + 10, y - 4, x0 + 20, y); x.stroke(); } });
    return (TEX[kind] = t);
  }
  // a toon material using a ground texture repeated every `metres`
  function groundMat(kind, metres, extra) {
    const t = groundTex(kind).clone(); t.needsUpdate = true; t.repeat.set(1 / metres, 1 / metres);
    return new THREE.MeshToonMaterial(Object.assign({ map: t, gradientMap: grad }, extra || {}));
  }

  // 3-step toon ramp = chunky Animal Crossing shading
  const grad = new THREE.DataTexture(new Uint8Array([120, 120, 120, 190, 190, 190, 255, 255, 255]), 3, 1, THREE.RGBFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter;
  grad.needsUpdate = true;

  const matCache = {};
  function M(color, extra) {
    if (!extra) {
      if (!matCache[color]) { matCache[color] = new THREE.MeshToonMaterial({ color, gradientMap: grad }); matCache[color].userData.shared = true; }   /* shared: never freed with one remote player's model */
      return matCache[color];
    }
    return new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: grad }, extra));
  }

  function rrShape(w, h, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    r = Math.max(0.001, Math.min(r, w / 2, h / 2));
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  const geoCache = {};
  // Soft "pillowy" box, centred on origin. w = x, h = y, d = z.
  function roundedBox(w, h, d, r = 0.2) {
    const key = [w, h, d, r].map(v => v.toFixed(3)).join('_');
    if (geoCache[key]) return geoCache[key];
    const b = Math.max(0.001, Math.min(r, h / 2 - 0.001, w / 2 - 0.001, d / 2 - 0.001));
    // phones: a little less rounding detail (about half the triangles; there are thousands of these boxes in the city)
    const lo = MGC.isTouch !== undefined ? MGC.isTouch : (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
    const g = new THREE.ExtrudeGeometry(rrShape(w - 2 * b, d - 2 * b, b), {
      depth: Math.max(h - 2 * b, 0.001), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: lo ? 2 : 3, curveSegments: lo ? 3 : 5,
    });
    g.rotateX(-Math.PI / 2);
    g.center();
    g.userData.shared = true; return (geoCache[key] = g);
  }

  function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  const sphereGeo = (r, seg = 16) => new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.75)));
  const cylGeo = (rt, rb, h, seg = 14) => new THREE.CylinderGeometry(rt, rb, h, seg);

  function between(a, b, r, mat, parent) {
    const dir = new THREE.Vector3().subVectors(b, a), len = dir.length();
    const c = mesh(cylGeo(r, r, len, 8), mat);
    c.position.copy(a).addScaledVector(dir, 0.5);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    parent.add(c);
    return c;
  }

  function seeded(seed) {
    let s = seed % 2147483647; if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }

  // Canvas text textures, redrawn once web fonts are ready
  const signDrawers = [];
  // Phones: once a static texture is on the GPU its canvas isn't needed any more, so shrink it to 1x1. iOS Safari has a cap
  // on the memory of ALL canvases together; past it every new canvas stays blank (the minimap's map and the map-guide icons
  // went empty on iPhone). Only for textures drawn by the main renderer and never redrawn (a redraw puts the size back).
  function lean(tex) {
    if (!MGC.isTouch || !tex) return tex;
    tex.onUpdate = () => { const c = tex.image; if (c && c.getContext && c.width > 1) { c.width = 1; c.height = 1; } };
    return tex;
  }
  function signTexture(text, bg, fg, w = 512, h = 128, size = 64) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const tex = new THREE.CanvasTexture(c);
    const draw = () => {
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }   // (redrawn after lean() shrank it)
      const x = c.getContext('2d');
      x.fillStyle = bg; x.fillRect(0, 0, w, h);
      x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
      // shrink the lettering until it fits the board (long names used to get cut off at both ends)
      let fs = size; x.font = `700 ${fs}px Fredoka, Nunito, sans-serif`;
      while (fs > 10 && x.measureText(text).width > w * 0.92) { fs -= 2; x.font = `700 ${fs}px Fredoka, Nunito, sans-serif`; }
      x.fillText(text, w / 2, h / 2 + 4 * fs / size);
      tex.needsUpdate = true;
    };
    draw(); signDrawers.push(draw);
    return tex;
  }
  if (document.fonts) document.fonts.ready.then(() => signDrawers.forEach(d => d()));

  function signMesh(text, bg, fg, w, h, parent, x, y, z, rotY = 0) {
    const R = MGC.isTouch ? 256 : 512;   // phones: half-size lettering canvases (a quarter of the memory; still sharp at phone size)
    const tex = lean(signTexture(text, bg, fg, R, Math.round(R * h / w), Math.min(72 * R / 512, Math.round(R * h / w * 0.6))));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
    m.position.set(x, y, z); m.rotation.y = rotY;
    parent.add(m);
    return m;
  }

  // Facade texture: one window per 4 m x 3.5 m tile, with frame, sill and glass reflection
  const facadeCache = {};
  function facadeTexture(wall, win, style = 'office') {
    const key = wall + win + style;
    if (facadeCache[key]) return facadeCache[key];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = wall; x.fillRect(0, 0, 128, 128);
    x.fillStyle = shade(wall, 0.9); x.fillRect(0, 0, 128, 6);            // floor band
    const glass = (gx, gy, gw, gh) => {
      const gr = x.createLinearGradient(gx, gy, gx + gw * 0.4, gy + gh);
      gr.addColorStop(0, shade(win, 1.35)); gr.addColorStop(0.55, win); gr.addColorStop(1, shade(win, 0.75));
      x.fillStyle = gr; x.fillRect(gx, gy, gw, gh);
      x.fillStyle = 'rgba(255,255,255,0.28)';
      x.beginPath(); x.moveTo(gx + gw * 0.15, gy + gh); x.lineTo(gx + gw * 0.45, gy); x.lineTo(gx + gw * 0.6, gy); x.lineTo(gx + gw * 0.3, gy + gh); x.fill();
    };
    if (style === 'glass') {
      glass(0, 6, 128, 122);
      x.fillStyle = 'rgba(255,255,255,0.55)'; x.fillRect(62, 6, 4, 122); x.fillRect(0, 62, 128, 3);
    } else if (style === 'condo') {
      x.fillStyle = shade(wall, 1.12); x.fillRect(14, 26, 70, 74);
      glass(20, 32, 58, 62);
      x.fillStyle = shade(wall, 0.7); x.fillRect(16, 100, 66, 6);
      x.fillStyle = '#e9ecef'; x.fillRect(92, 64, 26, 20); x.fillStyle = '#b8bec6'; x.beginPath(); x.arc(105, 74, 7, 0, 7); x.fill();
    } else {
      x.fillStyle = shade(wall, 1.12); x.fillRect(14, 20, 100, 84);       // frame
      glass(20, 26, 88, 72);
      x.fillStyle = shade(wall, 1.12); x.fillRect(62, 26, 4, 72);         // mullion
      x.fillStyle = shade(wall, 0.72); x.fillRect(10, 104, 108, 7);       // sill shadow
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return (facadeCache[key] = t);
  }

  // Shop front texture for ground floors: glass doors and goods
  function shopTexture(wall, accent) {
    const key = 'shop' + wall + accent;
    if (facadeCache[key]) return facadeCache[key];
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = shade(wall, 0.85); x.fillRect(0, 0, 128, 128);
    x.fillStyle = accent; x.fillRect(0, 0, 128, 18);
    const gr = x.createLinearGradient(0, 22, 0, 128); gr.addColorStop(0, '#9fd0e6'); gr.addColorStop(1, '#4f7f99');
    x.fillStyle = gr; x.fillRect(8, 24, 112, 104);
    x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(62, 24, 4, 104);
    for (let i = 0; i < 6; i++) { x.fillStyle = ['#ffd34d', '#e0473a', '#3fa66a', '#f2a0b5'][i % 4]; x.fillRect(14 + i * 17, 96, 11, 14); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return (facadeCache[key] = t);
  }

  // Box with a tiled texture on its 4 sides and a plain roof. tile = metres per texture repeat
  function facadeBoxTex(w, h, d, tex, roof, tileW = 4, tileH = 3.5) {
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv;
    const dims = [[d, h], [d, h], [1, 1], [1, 1], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) {
      if (f === 2 || f === 3) continue;
      const [fw, fh] = dims[f];
      for (let v = 0; v < 4; v++) {
        const i = f * 4 + v;
        uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(fw / tileW)), uv.getY(i) * Math.max(1, Math.round(fh / tileH)));
      }
    }
    uv.needsUpdate = true;
    const side = new THREE.MeshToonMaterial({ map: tex, gradientMap: grad });
    const top = M(roof);
    const m = new THREE.Mesh(g, [side, side, top, top, side, side]);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  function facadeBox(w, h, d, wall, win, roof, style) { return facadeBoxTex(w, h, d, facadeTexture(wall, win, style), roof); }

  const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); c.r = Math.min(1, c.r); c.g = Math.min(1, c.g); c.b = Math.min(1, c.b); return '#' + c.getHexString(); };

  // Merge plain geometries into one non-indexed BufferGeometry (position, normal, uv)
  // colors (optional): one THREE.Color per geometry, baked in as a vertex colour so many flat-coloured parts share one material
  function mergeGeos(list, colors) {
    let count = 0;
    const parts = list.map(g => { const n = g.index ? g.toNonIndexed() : g; count += n.attributes.position.count; return n; });
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), uv = new Float32Array(count * 2), col = colors ? new Float32Array(count * 3) : null;
    let o3 = 0, o2 = 0;
    parts.forEach((g, gi) => {
      const n = g.attributes.position.count;
      pos.set(g.attributes.position.array, o3);
      if (g.attributes.normal) nor.set(g.attributes.normal.array, o3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, o2);
      if (col) { const c = colors[gi]; for (let k = 0; k < n; k++) { col[o3 + k * 3] = c.r; col[o3 + k * 3 + 1] = c.g; col[o3 + k * 3 + 2] = c.b; } }
      o3 += n * 3; o2 += n * 2;
    });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.computeBoundingSphere();
    return out;
  }

  // Merge every static single-material mesh under `group` into one mesh per material (fewer draw calls)
  let _vcMat = null; const vcMat = () => _vcMat || (_vcMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad }));
  const plainMat = m => !!(m && m.isMeshToonMaterial && !m.map && !m.transparent && m.opacity === 1 && m.side === THREE.FrontSide && !m.emissive.r && !m.emissive.g && !m.emissive.b && !m.vertexColors && !m.userData.noBake);
  function batchStatic(group) {
    group.updateMatrixWorld(true);
    const buckets = new Map();
    // merged per material AND per 48 m cell: a cell behind the camera or off to the side is skipped by frustum culling,
    // which matters on a big map (one map-wide mesh per material would be drawn in full every frame)
    // Plain flat-coloured toon parts (most of the city) are merged across colours too, with the colour baked into the vertices:
    // one draw call per cell instead of one per colour per cell
    const CELL = 68;
    group.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.userData.noBatch) return;
      const e = o.matrixWorld.elements, cx = Math.floor(e[12] / CELL), cz = Math.floor(e[14] / CELL);
      const vc = plainMat(o.material);
      const key = (vc ? 'VC' : o.material.uuid) + (o.castShadow ? 's' : 'n') + ':' + cx + ',' + cz;
      if (!buckets.has(key)) buckets.set(key, { mat: vc ? vcMat() : o.material, vc, cast: o.castShadow, list: [] });
      buckets.get(key).list.push(o);
    });
    let merged = 0;
    for (const b of buckets.values()) {
      if (b.list.length < 2) continue;
      const geos = b.list.map(m => { const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); return g; });
      const mesh = new THREE.Mesh(mergeGeos(geos, b.vc ? b.list.map(m => m.material.color) : null), b.mat);
      mesh.castShadow = b.cast; mesh.receiveShadow = true; mesh.userData.cell = true;
      b.list.forEach(m => m.parent.remove(m));
      geos.forEach(g => g.dispose());
      group.add(mesh); merged += b.list.length;
    }
    return merged;
  }

  // Gable roof: ridge runs along x. w = length (x), d = span (z), h = height

  // Merge the direct mesh children of every group under `root` by material, keeping each group's own transform.
  // Moving parts stay separate because they live in their own groups (wheels, limbs, head).
  function mergeDirect(root) {
    const groups = [];
    root.traverse(o => { if (!o.isMesh && o.children && o.children.length && !o.userData.noMerge) groups.push(o); });
    for (const g of groups) {
      const buckets = new Map();
      for (const c of g.children) {
        if (!c.isMesh || c.isInstancedMesh || Array.isArray(c.material) || c.userData.noMerge || c.children.length || !c.visible) continue;
        const vc = plainMat(c.material);
        const k = (vc ? 'VC' : c.material.uuid) + (c.castShadow ? 's' : 'n') + c.renderOrder;
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(c);
      }
      for (const list of buckets.values()) {
        if (list.length < 2) continue;
        const vc = plainMat(list[0].material);
        const geos = list.map(m => { m.updateMatrix(); const geo = m.geometry.clone(); geo.applyMatrix4(m.matrix); return geo; });
        const mesh = new THREE.Mesh(mergeGeos(geos, vc ? list.map(m => m.material.color) : null), vc ? vcMat() : list[0].material);
        mesh.castShadow = list[0].castShadow; mesh.receiveShadow = list[0].receiveShadow; mesh.renderOrder = list[0].renderOrder;
        list.forEach(m => g.remove(m)); geos.forEach(x => x.dispose());
        g.add(mesh);
      }
    }
    return root;
  }
  function gableGeo(w, d, h) {
    const s = new THREE.Shape();
    s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.lineTo(-d / 2, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
    g.rotateY(Math.PI / 2); g.translate(-w / 2, 0, 0);
    return g;
  }

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const TAU = Math.PI * 2;
  const angDiff = (a, b) => ((((b - a) % TAU) + TAU * 1.5) % TAU) - Math.PI;
  const angLerp = (a, b, t) => a + angDiff(a, b) * t;

  // A spiky durian: a slightly tall olive-green husk covered in pyramid thorns, with a stout brown stem.
  // opts.open: split open, showing the creamy yellow pods; opts.spikes: thorn count; opts.stem: false to hide the stem
  const durGeo = {};
  function durian(r, parent, x, y, z, opts = {}) {
    const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g);
    const key = r.toFixed(3);
    const G = durGeo[key] || (durGeo[key] = { spike: new THREE.ConeGeometry(r * 0.17, r * 0.4, 4), stem: cylGeo(r * 0.09, r * 0.12, r * 0.5, 6) });
    const husk = M(opts.col || '#8c9a34'), thorn = M(opts.spike || '#6c7826'), up = new THREE.Vector3(0, 1, 0);
    const n = opts.spikes || 22, open = !!opts.open;
    if (open) {
      const half = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), husk); half.scale.y = 1.1; g.add(half);
      mesh(new THREE.CircleGeometry(r * 0.96, 12), M('#f3ead2'), 0, 0.01, 0, g).rotation.x = -Math.PI / 2;
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const pod = mesh(sphereGeo(r * 0.3, 8), M('#f2cf4a'), Math.cos(a) * r * 0.5, r * 0.08, Math.sin(a) * r * 0.5, g); pod.scale.set(1, 0.6, 1.5); pod.rotation.y = -a; }
    } else {
      const body = mesh(new THREE.IcosahedronGeometry(r, 1), husk, 0, 0, 0, g); body.scale.y = 1.15;
    }
    for (let i = 0; i < n; i++) {
      const yy = 1 - 2 * (i + 0.5) / n; if (open && yy > -0.05) continue;
      const rr = Math.sqrt(1 - yy * yy), a = i * 2.39996, v = new THREE.Vector3(Math.cos(a) * rr, yy * 1.15, Math.sin(a) * rr);
      const c = new THREE.Mesh(G.spike, thorn); c.position.copy(v).multiplyScalar(r); c.quaternion.setFromUnitVectors(up, v.normalize()); g.add(c);
    }
    if (!open && opts.stem !== false) { const st = new THREE.Mesh(G.stem, M('#6b4a2a')); st.position.y = r * 1.32; g.add(st); }
    return g;
  }

  // Static prop footprint after placement: include parent rotation/scale and overhangs.
  // Call after all transforms; never use on floors, effects or animated objects.
  function boxCollider(object) {
    object.updateWorldMatrix(true, true);
    const b = new THREE.Box3().setFromObject(object);
    return { type: 'box', minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z, h: b.max.y };
  }

  MGC.util = { lean, boxCollider, durian, grad, M, rrShape, roundedBox, mesh, sphereGeo, cylGeo, between, seeded, signTexture, signMesh, groundTex, groundMat, facadeBox, facadeBoxTex, facadeTexture, shopTexture, shade, mergeGeos, mergeDirect, batchStatic, gableGeo, clamp, lerp, angLerp, angDiff };
})();
