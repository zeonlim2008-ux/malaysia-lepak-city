// A small rotating 3D viewer used by the bag, the almari (try-on) and the dapur (dish preview).
// MGC.preview3d.mount(el, object3d, {spin}) puts one shared WebGL canvas into `el`; drag to turn it, wheel/pinch to zoom.
(function () {
  const MGC = (window.MGC = window.MGC || {});
  const gate = {};
  let R = null, sc, cam, cur = null, host = null, raf = 0, last = 0, drag = null, auto = true, autoT = 0;
  let yaw = 0.6, pitch = 0.25, dist = 3, minD = 0.5, maxD = 10;
  const target = new THREE.Vector3();
  const pts = new Map();
  // every little 3D preview (bag, almari, dapur, pets, character creator) follows the same rules: on phones at most 30 frames
  // a second and 1.5x pixels; nothing is drawn while the preview is off screen / the game is in the background; and a preview
  // that isn't moving (not spinning, not dragged, no animation) is drawn once and then left alone
  MGC.previewDraw = (st, now, moving) => {
    const el = st.el; if (document.hidden || !el || !el.isConnected || !el.getClientRects().length) return false;   // (display:none anywhere above = no box; offsetParent can't be used: it's null for position:fixed too)
    if (MGC.isTouch && now - (st.lastDraw || 0) < 1000 / 30 - 2) return false;
    if (!moving && st.drawn && st.key === st.lastKey && now - st.lastDraw < 1000) return false;   // (a still one is redrawn once a second anyway, in case its colours changed)
    st.lastDraw = now; st.drawn = true; st.lastKey = st.key; return true;
  };
  MGC.previewPR = () => Math.min(MGC.isTouch ? 1.5 : 2, window.devicePixelRatio || 1);
  function init() {
    R = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    R.setPixelRatio(MGC.previewPR());
    sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight('#fff6e0', '#a08870', 0.95));
    const d = new THREE.DirectionalLight('#ffffff', 0.55); d.position.set(3, 6, 4); sc.add(d);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.08 }));
    floor.rotation.x = -Math.PI / 2; floor.name = 'shadow'; sc.add(floor);
    cam = new THREE.PerspectiveCamera(32, 1, 0.02, 100);
    const c = R.domElement; c.className = 'p3d'; c.style.touchAction = 'none';
    c.addEventListener('pointerdown', e => { e.stopPropagation(); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); c.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, yaw, pitch, d: null, dist }; auto = false; });
    c.addEventListener('pointermove', e => {
      if (!drag || !pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size >= 2) { const [a, b] = [...pts.values()], dd = Math.hypot(a.x - b.x, a.y - b.y); if (!drag.d) { drag.d = dd; drag.dist = dist; } dist = Math.min(maxD, Math.max(minD, drag.dist * drag.d / Math.max(20, dd))); return; }
      yaw = drag.yaw - (e.clientX - drag.x) * 0.012; pitch = Math.min(1.25, Math.max(-0.15, drag.pitch + (e.clientY - drag.y) * 0.008));
    });
    const up = e => { pts.delete(e.pointerId); if (!pts.size) { drag = null; autoT = 2.5; } };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); dist = Math.min(maxD, Math.max(minD, dist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });
    c.addEventListener('click', e => e.stopPropagation());
  }
  function frame(now) {
    raf = 0;
    if (!host || !R.domElement.isConnected) { if (cur) sc.remove(cur); cur = null; host = null; return; }
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (!auto) { autoT -= dt; if (autoT <= 0 && !drag) auto = true; }
    if (auto) yaw += dt * 0.55;
    if (cur && cur.userData.tick) cur.userData.tick(dt, now / 1000);
    const w = host.clientWidth || 160, h = host.clientHeight || 160;
    if (R.domElement.width !== Math.round(w * R.getPixelRatio()) || R.domElement.height !== Math.round(h * R.getPixelRatio())) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    cam.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * dist, target.y + Math.sin(pitch) * dist, target.z + Math.cos(yaw) * Math.cos(pitch) * dist);
    cam.lookAt(target);
    gate.el = R.domElement; gate.key = [yaw.toFixed(3), pitch.toFixed(3), dist.toFixed(3), w, h, cur && cur.uuid].join();
    if (MGC.previewDraw(gate, now, auto || !!drag || !!(cur && cur.userData.tick))) R.render(sc, cam);
    raf = requestAnimationFrame(frame);
  }
  // small still pictures of 3D models for menus (rendered once, cached as data URLs)
  let tR = null, tS = null, tC = null; const thumbs = new Map();
  function thumb(key, make, opts = {}) {
    if (thumbs.has(key)) return thumbs.get(key);
    let url = '';
    if (tR && tR.getContext().isContextLost()) { try { tR.dispose(); } catch (e) { } tR = null; }   // (the picture renderer lost its GPU context: start a new one)
    try {
      if (!tR) {
        tR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); tR.setPixelRatio(1); tR.setSize(128, 128, false);
        tS = new THREE.Scene(); tS.add(new THREE.HemisphereLight('#fff6e0', '#a08870', 1.0)); const d = new THREE.DirectionalLight('#ffffff', 0.55); d.position.set(3, 6, 4); tS.add(d);
        tC = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
      }
      const obj = make(); if (!obj) return '';
      tS.add(obj); obj.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(obj), c = bb.getCenter(new THREE.Vector3()), r = Math.max(0.05, bb.getSize(new THREE.Vector3()).length() / 2);
      const yaw = opts.yaw !== undefined ? opts.yaw : 0.5, pitch = opts.pitch !== undefined ? opts.pitch : 0.6, dist = r * 3.1;
      tC.position.set(c.x + Math.sin(yaw) * Math.cos(pitch) * dist, c.y + Math.sin(pitch) * dist, c.z + Math.cos(yaw) * Math.cos(pitch) * dist); tC.lookAt(c);
      tR.render(tS, tC); url = tR.domElement.toDataURL('image/png');
      tS.remove(obj);
    } catch (e) { url = ''; }
    thumbs.set(key, url);
    return url;
  }
  MGC.preview3d = {
    thumb,
    // obj: a THREE.Object3D sitting on y = 0; opts.yaw / opts.zoom (multiplier) optional
    mount(el, obj, opts = {}) {
      if (!el || !obj) return;
      if (!R) init();
      if (cur && cur !== obj) { sc.remove(cur); const old = cur; old.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach(q => q.dispose()); }); }   // free GPU buffers (three re-uploads if the same mesh is shown again)
      cur = obj; obj.visible = true; sc.add(obj);
      host = el; el.appendChild(R.domElement);
      R.domElement.style.width = '100%'; R.domElement.style.height = '100%';
      obj.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(obj), size = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
      const rad = Math.max(0.15, size.length() / 2);
      target.copy(c); dist = rad * 3.0 * (opts.zoom || 1); minD = rad * 1.2; maxD = rad * 7;
      yaw = opts.yaw !== undefined ? opts.yaw : 0.6; pitch = opts.pitch !== undefined ? opts.pitch : 0.28; auto = opts.spin !== false;
      const sh = sc.getObjectByName('shadow'); sh.scale.setScalar(Math.max(size.x, size.z) * 0.7); sh.position.set(c.x, bb.min.y + 0.005, c.z);
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    },
    stop() { host = null; },
  };
})();
