// The city beyond the old fence, down to the sea: an irregular island coastline per district, a sea wall with a
// railing and a promenade of palms, a beach and the sea, a ring road along the coast, the grid roads carried on out to
// it, and blocks of (empty, closed) city buildings in between. Everything inside the old square (the real game area)
// is untouched.
//
// Built for phones: the buildings of an area (a 64 m chunk) are merged into a few meshes and only built when you come
// near (and dropped again far away); palms, lamps and railing posts are instanced; the coastline is one radius function
// so "is this on land?" is a table lookup.
(function() {
    const MGC = window.MGC = window.MGC || {};
    const TAU = Math.PI * 2
      , N = 720;
    // coastline radius table: one entry per half degree
    const cache = {};

    // Coastline of a district: a rounded square island (about 470-520 m across) with gentle wobbles, one bay and one
    // headland. It always keeps at least 55 m of new land outside the old square.
    MGC.coast = function(D) {
        if (cache[D])
            return cache[D];
        const EXT = MGC.WORLD.EXT
          , seed = D === 'bb' ? 7 : 3;
        let s = seed * 9301 + 49297;
        const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
        const p = [rnd() * TAU, rnd() * TAU, rnd() * TAU, rnd() * TAU]
          , bay = rnd() * TAU
          , head = bay + Math.PI * (0.6 + rnd() * 0.5);
        const A = 236
          , n = 4.2
          , table = new Float32Array(N + 1);
        const core = t => EXT / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t)));
        // distance to the old square's edge
        const ad = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
        for (let i = 0; i <= N; i++) {
            const t = i / N * TAU
              , c = Math.abs(Math.cos(t))
              , si = Math.abs(Math.sin(t));
            let r = A / Math.pow(Math.pow(c, n) + Math.pow(si, n), 1 / n);
            r *= 1 + 0.045 * Math.sin(3 * t + p[0]) + 0.03 * Math.sin(5 * t + p[1]) + 0.018 * Math.sin(11 * t + p[2]) + 0.01 * Math.sin(23 * t + p[3]);
            r -= 22 * Math.exp(-Math.pow(ad(t, bay) / 0.16, 2));
            // a bay
            r += 16 * Math.exp(-Math.pow(ad(t, head) / 0.12, 2));
            // a headland
            table[i] = Math.min(265, Math.max(core(t) + 55, r));
        }
        const R = t => {
            const f = ((t % TAU) + TAU) % TAU / TAU * N
              , i = Math.floor(f)
              , k = f - i;
            return table[i] * (1 - k) + table[i + 1] * k;
        }
        ;
        let min = 1e9
          , max = 0;
        for (let i = 0; i < N; i++) {
            min = Math.min(min, table[i]);
            max = Math.max(max, table[i]);
        }
        const at = (x, z) => R(Math.atan2(z, x));
        const ring = (inset, count=360) => {
            const out = [];
            for (let i = 0; i < count; i++) {
                const t = i / count * TAU
                  , r = R(t) - inset;
                out.push([Math.cos(t) * r, Math.sin(t) * r]);
            }
            return out;
        }
        ;
        return (cache[D] = {
            R,
            at,
            min,
            max,
            ring,
            inside: (x, z, m=0) => Math.hypot(x, z) < at(x, z) - m
        });
    }
    ;

    // the district names out here, by compass direction (shown in the HUD when you're outside the old square)
    const ZONES = {
        klcc: ['Tepian Titiwangsa', 'Ampang Hilir', 'Pantai Jalan Tun Razak', 'Kampung Baru Pesisir'],
        bb: ['Pudu Pesisir', 'Imbi Tepi Laut', 'Teluk Bukit Ceylon', 'Pantai Changkat'],
    };
    MGC.zoneAt = function(D, x, z) {
        const EXT = MGC.WORLD.EXT;
        if (Math.abs(x) <= EXT && Math.abs(z) <= EXT)
            return null;
        const a = Math.atan2(z, x)
          , k = Math.round(((a + TAU) % TAU) / (Math.PI / 2)) % 4;
        // 0 east, 1 south, 2 west, 3 north
        const names = ZONES[D] || ZONES.klcc;
        return names[[1, 2, 3, 0][k]];
    }
    ;

    MGC.buildOutskirts = function(o) {
        const {realScene, colliders, mapShapes, D, EXT, ROADS, ROAD_W, updaters} = o
          , U = MGC.util;
        const vcMat = new THREE.MeshToonMaterial({
            vertexColors: true,
            gradientMap: U.grad
        });
        const C = MGC.coast(D)
          , RING = 16
          , RING_W = 9
          , BLD_IN = 26
          , SEA_Y = -0.75;
        const api = {
            chunks: new Map()
        };

        // ---------- the sea, the beach, the land ----------
        const water = U.groundMat('water', 0.025);
        water.transparent = false;
        {
            const sea = new THREE.Mesh(new THREE.PlaneGeometry(1600,1600),water);
            sea.rotation.x = -Math.PI / 2;
            sea.position.y = SEA_Y;
            sea.receiveShadow = false;
            sea.userData.noBatch = true;
            sea.userData.noCull = true;
            realScene.add(sea);
            updaters.push( (dt, t) => {
                water.map.offset.set(t * 0.006, t * 0.004);
            }
            );
        }
        // a strip that follows the coast between two insets, with its own heights (v: 0 inner .. 1 outer)
        function coastStrip(inIn, inOut, yIn, yOut, count=360) {
            const pos = []
              , uv = []
              , idx = [];
            for (let i = 0; i <= count; i++) {
                const t = i / count * TAU
                  , r = C.R(t)
                  , c = Math.cos(t)
                  , s = Math.sin(t);
                pos.push(c * (r - inIn), yIn, s * (r - inIn), c * (r - inOut), yOut, s * (r - inOut));
                uv.push(i / count * r * TAU / 6, 0, i / count * r * TAU / 6, Math.abs(inIn - inOut) / 6);
                if (i < count) {
                    const a = i * 2;
                    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
                }
            }
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
            g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
            g.setIndex(idx);
            g.computeVertexNormals();
            return g;
        }
        const keep = m => {
            m.userData.noBatch = true;
            m.userData.noCull = true;
            m.castShadow = false;
            if (m.material && !m.isInstancedMesh && m.geometry && m.geometry.index) {
                m.material = m.material.clone();
                m.material.side = THREE.DoubleSide;
            }
            return m;
        }
        ;
        // (a copy: shared materials elsewhere stay as they are)
        // land: one flat shape inside the sea wall (the old square sits on top of it)
        {
            const sh = new THREE.Shape();
            C.ring(0, 360).forEach( ([x,z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z));
            const g = new THREE.ShapeGeometry(sh);
            g.rotateX(Math.PI / 2);
            // shape x,y -> world x,z
            const uv = g.attributes.uv
              , ps = g.attributes.position;
            for (let i = 0; i < ps.count; i++)
                uv.setXY(i, ps.getX(i) / 6, ps.getZ(i) / 6);
            const m = keep(new THREE.Mesh(g,U.groundMat('pave', 1)));
            m.material = m.material.clone();
            m.material.side = THREE.DoubleSide;
            m.position.y = -0.03;
            m.receiveShadow = true;
            realScene.add(m);
        }
        // promenade paving (lighter) along the sea wall
        realScene.add(keep(new THREE.Mesh(coastStrip(0, 11, -0.02, -0.02),U.M('#d8cdb4'))));
        // sea wall face and the beach below it, sloping into the water; a band of surf on top
        realScene.add(keep(new THREE.Mesh(coastStrip(0, 0.01, 0.12, -1.0),U.M('#b9b3a6'))));
        realScene.add(keep(new THREE.Mesh(coastStrip(-0.01, -16, -0.62, -1.15),U.M('#e9d7a6'))));
        {
            const foam = new THREE.MeshBasicMaterial({
                color: '#f4fbff',
                transparent: true,
                opacity: 0.55,
                depthWrite: false
            });
            const f = keep(new THREE.Mesh(coastStrip(-6.5, -9.5, SEA_Y + 0.02, SEA_Y + 0.02),foam));
            f.renderOrder = 1;
            realScene.add(f);
            updaters.push( (dt, t) => {
                foam.opacity = 0.35 + 0.25 * Math.sin(t * 0.9);
                f.scale.setScalar(1 + 0.006 * Math.sin(t * 0.9));
            }
            );
        }

        // ---------- roads: a ring road along the coast, and the grid roads carried out to it ----------
        const asphalt = U.groundMat('asphalt', 1);
        {
            const g = coastStrip(RING - RING_W / 2, RING + RING_W / 2, 0.025, 0.025);
            const m = keep(new THREE.Mesh(g,asphalt));
            m.receiveShadow = true;
            realScene.add(m);
            // dashed centre line: instanced dashes round the ring
            const pts = []
              , step = 6;
            let acc = 0;
            const cnt = 1440;
            for (let i = 0; i < cnt; i++) {
                const t = i / cnt * TAU
                  , t2 = (i + 1) / cnt * TAU
                  , r = C.R(t) - RING
                  , r2 = C.R(t2) - RING
                  , x = Math.cos(t) * r
                  , z = Math.sin(t) * r
                  , x2 = Math.cos(t2) * r2
                  , z2 = Math.sin(t2) * r2
                  , d = Math.hypot(x2 - x, z2 - z);
                acc += d;
                if (acc >= step) {
                    acc = 0;
                    pts.push([x, z, Math.atan2(x2 - x, z2 - z)]);
                }
            }
            const dm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22,0.02,2.2),U.M('#fff6dc'),pts.length)
              , ob = new THREE.Object3D();
            pts.forEach( ([x,z,a], i) => {
                ob.position.set(x, 0.045, z);
                ob.rotation.set(0, a, 0);
                ob.updateMatrix();
                dm.setMatrixAt(i, ob.matrix);
            }
            );
            keep(dm);
            realScene.add(dm);
            const outline = C.ring(RING, 180);
            mapShapes.push({
                kind: 'ring',
                pts: outline,
                w: RING_W,
                color: '#cfd3dc'
            });
        }
        // a grid road leaves the old square and runs on until it meets the ring road
        const ext = [];
        // {axis, road, from, to}  (axis 'x': runs along z at x = road)
        for (const r of ROADS)
            for (const sg of [-1, 1])
                for (const axis of ['x', 'z']) {
                    let t = EXT;
                    while (t < 300 && C.inside(axis === 'x' ? r : sg * t, axis === 'x' ? sg * t : r, RING))
                        t += 1;
                    if (t - EXT < 4)
                        continue;
                    const a = EXT - 0.5
                      , b = t + 1
                      , len = b - a
                      , mid = sg * (a + b) / 2;
                    const mat = asphalt.clone();
                    mat.map = asphalt.map.clone();
                    mat.map.needsUpdate = true;
                    mat.map.repeat.set(axis === 'x' ? ROAD_W / 6 : len / 6, axis === 'x' ? len / 6 : ROAD_W / 6);
                    const m = keep(new THREE.Mesh(new THREE.BoxGeometry(axis === 'x' ? ROAD_W : len,0.06,axis === 'x' ? len : ROAD_W),mat));
                    m.receiveShadow = true;
                    m.position.set(axis === 'x' ? r : mid, 0.03, axis === 'x' ? mid : r);
                    realScene.add(m);
                    mapShapes.push({
                        kind: 'road',
                        x: axis === 'x' ? r : mid,
                        z: axis === 'x' ? mid : r,
                        w: axis === 'x' ? ROAD_W : len,
                        d: axis === 'x' ? len : ROAD_W,
                        color: '#cfd3dc'
                    });
                    ext.push({
                        axis,
                        road: r,
                        sg,
                        from: a,
                        to: b
                    });
                }
        {
            const pts = [];
            for (const e of ext)
                for (let t = e.from + 4; t < e.to - 4; t += 6)
                    pts.push(e.axis === 'x' ? [e.road, e.sg * t, 0] : [e.sg * t, e.road, Math.PI / 2]);
            const dm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25,0.02,2.4),U.M('#fff6dc'),pts.length)
              , ob = new THREE.Object3D();
            pts.forEach( ([x,z,a], i) => {
                ob.position.set(x, 0.07, z);
                ob.rotation.set(0, a, 0);
                ob.updateMatrix();
                dm.setMatrixAt(i, ob.matrix);
            }
            );
            keep(dm);
            realScene.add(dm);
        }
        // ---------- the bridge to the other district: KLCC's runs east over the sea, Bukit Bintang's west ----------
        // It carries on the grid road nearest the middle out past the ring road and the sea wall. Drive (or walk) to the far
        // end and you cross to the other district; you arrive on its bridge heading into town, with your car or motor.
        let bridge = null;
        {
            const side = D === 'bb' ? -1 : 1
              , sp = ext.filter(e => e.axis === 'z' && e.sg === side).sort( (a, b) => Math.abs(a.road) - Math.abs(b.road))[0];
            if (sp) {
                const road = sp.road;
                let cx0 = sp.to;
                while (cx0 < 320 && C.inside(side * cx0, road, 0))
                    cx0 += 0.5;
                // where the sea wall crosses the road line
                const half = 6.5
                  , a0 = cx0 - 13
                  , end = cx0 + 120
                  , L = end + 40 - a0
                  , mid = side * (a0 + L / 2);
                const DECK = 0.15
                  , conc = U.M('#c9c4b8')
                  , concD = U.M('#a8a296')
                  , steel = U.M('#e6e9ee')
                  , red = U.M('#c62828');
                // deck, kerbs, piers: merged into one vertex-coloured mesh (one draw call)
                const parts = []
                  , cols = []
                  , put = (g, c) => {
                    parts.push(g);
                    cols.push(new THREE.Color(c));
                }
                ;
                const bx = (w, h, d, x, y, z, c) => {
                    const g = new THREE.BoxGeometry(w,h,d);
                    g.translate(x, y, z);
                    put(g, c);
                }
                ;
                bx(L, 0.7, half * 2, mid, DECK - 0.35, road, '#9a958a');
                // deck slab
                for (const sd of [-1, 1])
                    bx(L, 0.35, 0.5, mid, DECK + 0.17, road + sd * (half - 0.25), '#d8d3c6');
                // kerbs
                for (let t = cx0 + 8; t < end + 40; t += 26)
                    for (const sd of [-1, 1]) {
                        const g = new THREE.CylinderGeometry(0.7,0.85,6,8);
                        g.translate(side * t, -3.4, road + sd * 4);
                        put(g, '#b8b2a5');
                    }
                // two cable-stayed pylons (an A-frame each) with fans of cables: the landmark you see from the coast
                for (const pt of [cx0 + 42, cx0 + 92]) {
                    for (const sd of [-1, 1]) {
                        const g = new THREE.BoxGeometry(1.1,30,1.1);
                        g.rotateX(sd * 0.11);
                        g.translate(side * pt, 14.5, road + sd * 8.2);
                        put(g, '#e9e6de');
                    }
                    bx(1.2, 1.4, 17, side * pt, 26.5, road, '#e9e6de');
                    bx(1.4, 1.2, 14.5, side * pt, 5.5, road, '#d9d5cb');
                    for (const sd of [-1, 1])
                        for (let k = 1; k <= 5; k++)
                            for (const dir of [-1, 1]) {
                                const ax = side * pt
                                  , ay = 27 - k * 1.6
                                  , az = road + sd * (8.2 - (27 - ay) * 0.11)
                                  , bx2 = side * (pt + dir * k * 4.2)
                                  , by = DECK + 0.4
                                  , bz = road + sd * (half - 0.4);
                                const len = Math.hypot(bx2 - ax, by - ay, bz - az)
                                  , g = new THREE.CylinderGeometry(0.05,0.05,len,4);
                                const v = new THREE.Vector3(bx2 - ax,by - ay,bz - az).normalize();
                                {
                                    const m4 = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), v));
                                    (g.applyMatrix4 || g.applyMatrix).call(g, m4);
                                }
                                g.translate((ax + bx2) / 2, (ay + by) / 2, (az + bz) / 2);
                                put(g, '#f4f6f8');
                            }
                }
                const dm = keep(new THREE.Mesh(U.mergeGeos(parts, cols),new THREE.MeshToonMaterial({
                    vertexColors: true,
                    gradientMap: U.grad
                })));
                dm.receiveShadow = true;
                realScene.add(dm);
                parts.forEach(g => g.dispose());
                // asphalt on top and the dashed centre line
                {
                    const mat = asphalt.clone();
                    mat.map = asphalt.map.clone();
                    mat.map.needsUpdate = true;
                    mat.map.repeat.set(L / 6, (half * 2 - 1) / 6);
                    const top = keep(new THREE.Mesh(new THREE.BoxGeometry(L,0.04,half * 2 - 1),mat));
                    top.position.set(mid, DECK + 0.01, road);
                    top.receiveShadow = true;
                    realScene.add(top);
                    const pts = [];
                    for (let t = a0 + 3; t < end + 38; t += 6)
                        pts.push(t);
                    const dsh = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4,0.02,0.25),U.M('#fff6dc'),pts.length)
                      , ob = new THREE.Object3D();
                    pts.forEach( (t, i) => {
                        ob.position.set(side * t, DECK + 0.04, road);
                        ob.updateMatrix();
                        dsh.setMatrixAt(i, ob.matrix);
                    }
                    );
                    keep(dsh);
                    realScene.add(dsh);
                }
                // railings: instanced posts + two merged rails a side
                {
                    const ps = [];
                    for (let t = cx0; t < end + 40; t += 2.5)
                        for (const sd of [-1, 1])
                            ps.push({
                                x: side * t,
                                z: road + sd * (half - 0.25)
                            });
                    const pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05,0.05,1.0,5),steel,ps.length)
                      , ob = new THREE.Object3D();
                    ps.forEach( (q, i) => {
                        ob.position.set(q.x, DECK + 0.85, q.z);
                        ob.updateMatrix();
                        pm.setMatrixAt(i, ob.matrix);
                    }
                    );
                    keep(pm);
                    realScene.add(pm);
                    const rails = [];
                    for (const sd of [-1, 1])
                        for (const y of [DECK + 1.32, DECK + 0.85]) {
                            const g = new THREE.BoxGeometry(end + 40 - cx0,0.06,0.06);
                            g.translate(side * (cx0 + (end + 40 - cx0) / 2), y, road + sd * (half - 0.25));
                            rails.push(g);
                        }
                    realScene.add(keep(new THREE.Mesh(U.mergeGeos(rails),steel)));
                    rails.forEach(g => g.dispose());
                }
                // overhead sign where the bridge leaves the land, on both faces
                {
                    const to = 'PULAU PINANG'
                      , gx = side * (cx0 - 2);
                    // both bridges will go to Penang (the next district); closed until then
                    for (const sd of [-1, 1]) {
                        const g = new THREE.Mesh(new THREE.BoxGeometry(0.35,6.2,0.35),concD);
                        g.position.set(gx, 3.1, road + sd * (half + 0.3));
                        realScene.add(keep(g));
                    }
                    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.5,0.5,half * 2 + 1),concD);
                    beam.position.set(gx, 6.0, road);
                    realScene.add(keep(beam));
                    U.signMesh(`JAMBATAN KE ${to}`, '#1f6f3f', '#ffffff', 10, 1.6, realScene, gx - side * 0.3, 5.0, road, side > 0 ? -Math.PI / 2 : Math.PI / 2);
                    U.signMesh(`SELAMAT DATANG · ${D === 'bb' ? 'BUKIT BINTANG' : 'KLCC'}`, '#1f6f3f', '#ffffff', 10, 1.6, realScene, gx + side * 0.3, 5.0, road, side > 0 ? Math.PI / 2 : -Math.PI / 2);
                    // red lamp heads along the bridge (instanced): it looks good at night from the promenade
                    const lp = [];
                    for (let t = cx0 + 14; t < end + 30; t += 18)
                        for (const sd of [-1, 1])
                            lp.push({
                                x: side * t,
                                z: road + sd * (half - 0.25)
                            });
                    const lm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07,0.09,4.2,5),U.M('#5d6470'),lp.length)
                      , lh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5,0.18,0.5),new THREE.MeshBasicMaterial({
                        color: '#fff3c4'
                    }),lp.length)
                      , ob = new THREE.Object3D();
                    lp.forEach( (q, i) => {
                        ob.position.set(q.x, DECK + 2.1, q.z);
                        ob.updateMatrix();
                        lm.setMatrixAt(i, ob.matrix);
                        ob.position.set(q.x, DECK + 4.25, q.z);
                        ob.updateMatrix();
                        lh.setMatrixAt(i, ob.matrix);
                    }
                    );
                    keep(lm);
                    keep(lh);
                    realScene.add(lm);
                    realScene.add(lh);
                }
                // ---- closed for now: a barricade across the deck a little past the sea wall, with the news on both faces ----
                const CLOSED = true
                  , BAR = cx0 + 8;
                if (CLOSED) {
                    const bparts = []
                      , bcols = []
                      , bput = (g, c) => {
                        bparts.push(g);
                        bcols.push(new THREE.Color(c));
                    }
                    ;
                    for (let k = 0; k < 7; k++) {
                        const z0 = road - half + 1 + k * ((half * 2 - 2) / 6);
                        // red-and-white barrier blocks
                        const g = new THREE.BoxGeometry(0.8,1.0,1.7);
                        g.translate(side * BAR, DECK + 0.5, z0);
                        bput(g, k % 2 ? '#ffffff' : '#d32f2f');
                        const st = new THREE.BoxGeometry(0.85,0.18,1.72);
                        st.translate(side * BAR, DECK + 0.92, z0);
                        bput(st, k % 2 ? '#d32f2f' : '#ffffff');
                    }
                    for (const sd of [-1, 1]) {
                        const g = new THREE.BoxGeometry(0.2,3.4,0.2);
                        g.translate(side * BAR, DECK + 1.7, road + sd * 3.2);
                        bput(g, '#5d6470');
                    }
                    for (let k = 0; k < 6; k++) {
                        const g = new THREE.ConeGeometry(0.28,0.75,8);
                        g.translate(side * (BAR - 3), DECK + 0.38, road - half + 1.5 + k * 2);
                        bput(g, '#ff7a1a');
                    }
                    // cones before it
                    const bm = keep(new THREE.Mesh(U.mergeGeos(bparts, bcols),new THREE.MeshToonMaterial({
                        vertexColors: true,
                        gradientMap: U.grad
                    })));
                    realScene.add(bm);
                    bparts.forEach(g => g.dispose());
                    for (const face of [-1, 1]) {
                        // the sign board, readable from the land and from the bridge
                        U.signMesh('🚧 JAMBATAN DITUTUP SEMENTARA 🚧', '#d32f2f', '#ffffff', 6.6, 0.75, realScene, side * (BAR - face * 0.12), DECK + 3.05, road, face * side > 0 ? -Math.PI / 2 : Math.PI / 2);
                        U.signMesh('PULAU PINANG · COMING SOON!', '#ffd34d', '#24304f', 6.6, 0.95, realScene, side * (BAR - face * 0.12), DECK + 2.2, road, face * side > 0 ? -Math.PI / 2 : Math.PI / 2);
                    }
                }
                mapShapes.push({
                    kind: 'road',
                    x: side * (a0 + (end - a0) / 2),
                    z: road,
                    w: end - a0,
                    d: half * 2,
                    color: '#cfd3dc'
                });
                const laneZ = dir => road - 2.55 * dir;
                // keep left (as the traffic does: axis 'x', lateral z)
                bridge = {
                    side,
                    road,
                    half,
                    cx0,
                    a0,
                    end,
                    trigger: end - 12,
                    deck: DECK,
                    to: 'penang',
                    closed: CLOSED,
                    barrier: BAR,
                    // past the sea wall on the bridge line: the deck holds you (railings), not the sea wall
                    on: (x, z) => {
                        const al = x * side;
                        return al > cx0 - 9 && al < end + 60 && Math.abs(z - road) < half + 3;
                    }
                    ,
                    // (world.js also checks you're past the sea wall)
                    height: (x, z) => {
                        const al = x * side;
                        if (al < a0 || al > end + 40 || Math.abs(z - road) > half)
                            return null;
                        return DECK * Math.max(0, Math.min(1, (al - a0) / 8));
                    }
                    ,
                    // where you turn up arriving from the other district: on the deck, heading into town; your other ride is parked on the road inland
                    arrive: {
                        x: side * (cx0 + 30),
                        z: laneZ(-side),
                        yaw: side > 0 ? -Math.PI / 2 : Math.PI / 2,
                        px: side * (sp.to - 18),
                        pz: road + side * 5.1,
                        bx: side * (sp.to - 26),
                        bz: road + side * 5.35
                    },
                    // kerb on the inbound side
                };
            }
        }
        const nearBridge = (x, z) => !!bridge && x * bridge.side > bridge.cx0 - 22 && Math.abs(z - bridge.road) < bridge.half + 3;
        const onRoad = (x, z, pad) => {
            for (const e of ext) {
                const along = e.axis === 'x' ? z * e.sg : x * e.sg
                  , lat = e.axis === 'x' ? x : z;
                if (along > e.from - pad && along < e.to + pad && Math.abs(lat - e.road) < ROAD_W / 2 + pad)
                    return true;
            }
            const rc = C.at(x, z) - RING
              , d = Math.hypot(x, z);
            return Math.abs(d - rc) < RING_W / 2 + pad;
        }
        ;

        // ---------- sea wall railing, promenade palms, street lamps: instanced (a few draw calls for the whole coast) ----------
        const inst = (geo, mat, list, setup) => {
            const m = new THREE.InstancedMesh(geo,mat,list.length)
              , ob = new THREE.Object3D();
            list.forEach( (p, i) => {
                setup(ob, p, i);
                ob.updateMatrix();
                m.setMatrixAt(i, ob.matrix);
            }
            );
            keep(m);
            m.castShadow = list.length < 400;
            realScene.add(m);
            return m;
        }
        ;
        const along = (inset, step) => {
            const out = [];
            let acc = step;
            const cnt = 2880;
            for (let i = 0; i < cnt; i++) {
                const t = i / cnt * TAU
                  , t2 = (i + 1) / cnt * TAU
                  , r = C.R(t) - inset
                  , r2 = C.R(t2) - inset;
                const x = Math.cos(t) * r
                  , z = Math.sin(t) * r;
                acc += Math.hypot(Math.cos(t2) * r2 - x, Math.sin(t2) * r2 - z);
                if (acc >= step) {
                    acc = 0;
                    out.push({
                        x,
                        z,
                        t
                    });
                }
            }
            return out;
        }
        ;
        {
            const posts = along(0.35, 2.4).filter(p => !nearBridge(p.x, p.z))
              , rail = U.M('#e6e9ee');
            inst(new THREE.CylinderGeometry(0.05,0.05,1.05,5), rail, posts, (ob, p) => ob.position.set(p.x, 0.52, p.z));
            // top and middle rail: short segments between posts, merged into one mesh
            const segs = [];
            for (let i = 0; i < posts.length; i++) {
                const a = posts[i]
                  , b = posts[(i + 1) % posts.length]
                  , L = Math.hypot(b.x - a.x, b.z - a.z);
                if (L > 5)
                    continue;
                // the gap where the bridge leaves
                for (const y of [1.02, 0.55]) {
                    const g = new THREE.BoxGeometry(0.06,0.05,L + 0.04);
                    g.rotateY(Math.atan2(b.x - a.x, b.z - a.z));
                    g.translate((a.x + b.x) / 2, y, (a.z + b.z) / 2);
                    segs.push(g);
                }
            }
            const rm = keep(new THREE.Mesh(U.mergeGeos(segs),rail));
            realScene.add(rm);
            segs.forEach(g => g.dispose());
        }
        // the sea wall is solid: keep people and cars on the promenade (see resolve's coast clamp in world.js)
        // Coconut palms, two draw calls for the whole coast: a curved, ringed trunk leaning out to sea, and a crown of
        // drooping two-tone fronds with a bunch of coconuts (vertex colours, so one material each; every palm is an instance)
        {
            const palms = along(5, 13).filter(p => !onRoad(p.x, p.z, 1) && !nearBridge(p.x, p.z));
            const H = 6.2
              , LEAN = 1.25
              , bend = u => LEAN * u * u
              , col = h => new THREE.Color(h);
            const tParts = []
              , tCols = []
              , N = 8;
            for (let k = 0; k < N; k++) {
                const u0 = k / N
                  , u1 = (k + 1) / N
                  , x0 = bend(u0)
                  , x1 = bend(u1)
                  , seg = Math.hypot(x1 - x0, H / N);
                const r0 = 0.27 - 0.1 * u0
                  , r1 = 0.27 - 0.1 * u1;
                const g = new THREE.CylinderGeometry(r1,r0 * 1.06,seg * 1.03,7,1);
                // a slight lip at each joint: the trunk rings
                g.translate(0, seg / 2, 0);
                g.rotateZ(-Math.atan2(x1 - x0, H / N));
                g.translate(x0, u0 * H, 0);
                tParts.push(g);
                tCols.push(col(k % 2 ? '#8b6b47' : '#76583a'));
            }
            const trunkGeo = U.mergeGeos(tParts, tCols);
            tParts.forEach(g => g.dispose());
            // crown, built at the top of the trunk in the same local frame (so trunk and crown share each instance's matrix)
            const TX = bend(1)
              , TY = H
              , cParts = []
              , cCols = [];
            const frond = (len, rise, droop, wMax, yaw, pitch, cBase, cTip) => {
                const S = 6
                  , P = u => [len * u, rise * u - droop * u * u]
                  , W = u => wMax * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.08)), 0.75) + 0.03;
                for (let i = 0; i < S; i++) {
                    const u0 = i / S
                      , u1 = (i + 1) / S
                      , [x0,y0] = P(u0)
                      , [x1,y1] = P(u1)
                      , w0 = W(u0)
                      , w1 = W(u1)
                      , pos = [];
                    for (const sd of [-1, 1]) {
                        // two leaf halves in a shallow V (leaflets hang down from the midrib)
                        const e0 = [x0, y0 - 0.22 * w0, sd * w0]
                          , e1 = [x1, y1 - 0.22 * w1, sd * w1]
                          , m0 = [x0, y0, 0]
                          , m1 = [x1, y1, 0];
                        pos.push(...m0, ...e0, ...m1, ...m1, ...e0, ...e1);
                    }
                    const g = new THREE.BufferGeometry();
                    g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
                    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0),2));
                    g.computeVertexNormals();
                    g.rotateZ(pitch);
                    g.rotateY(yaw);
                    g.translate(TX, TY, 0);
                    cParts.push(g);
                    cCols.push(col(i < 2 ? cBase : i < 4 ? '#3f9a4a' : cTip));
                }
            }
            ;
            for (let k = 0; k < 9; k++)
                frond(2.9 + (k % 3) * 0.35, 0.9, 2.5, 0.42, k / 9 * TAU + (k % 2) * 0.2, 0.05 * (k % 3), '#4caf50', '#2e7d3a');
            // the big drooping fronds
            for (let k = 0; k < 4; k++)
                frond(1.7, 1.4, 0.6, 0.28, k / 4 * TAU + 0.4, 0.25, '#7cc35a', '#4caf50');
            // young fronds, pointing up
            {
                const nut = [[0.24, -0.28, 0.12, '#7a5a34'], [-0.12, -0.32, 0.2, '#86973c'], [0.02, -0.3, -0.24, '#6e4f2c'], [-0.22, -0.25, -0.06, '#7a5a34']];
                for (const [x,y,z,c] of nut) {
                    const g = new THREE.IcosahedronGeometry(0.17,0);
                    g.translate(TX + x, TY + y, z);
                    cParts.push(g);
                    cCols.push(col(c));
                }
            }
            const crownGeo = U.mergeGeos(cParts, cCols);
            cParts.forEach(g => g.dispose());
            const vc = side => new THREE.MeshToonMaterial({
                vertexColors: true,
                gradientMap: U.grad,
                side
            });
            const place = (ob, p, i) => {
                const sc = 0.85 + (i % 5) * 0.07;
                ob.position.set(p.x, 0, p.z);
                ob.rotation.set(0, -p.t + 0.55 * Math.sin(i * 2.1), 0);
                ob.scale.set(sc, sc * (0.92 + (i % 4) * 0.06), sc);
            }
            ;
            // lean out to sea, give or take
            inst(trunkGeo, vc(THREE.FrontSide), palms, place);
            const cm = inst(crownGeo, vc(THREE.DoubleSide), palms, place);
            const tint = new THREE.Color();
            palms.forEach( (p, i) => cm.setColorAt(i, tint.setHSL(0, 0, 0.88 + ((i * 37) % 13) / 100)));
            // each crown a slightly different shade
            if (cm.instanceColor)
                cm.instanceColor.needsUpdate = true;
            for (const p of palms)
                colliders.push({
                    type: 'circle',
                    x: p.x,
                    z: p.z,
                    r: 0.32,
                    h: 6,
                    kind: 'palm'
                });
        }
        {
            const lamps = along(RING + RING_W / 2 + 1.2, 30).filter(p => !onRoad(p.x, p.z, 1.5) && !nearBridge(p.x, p.z))
              , pole = U.M('#5d6470');
            inst(new THREE.CylinderGeometry(0.07,0.1,6,6), pole, lamps, (ob, p) => ob.position.set(p.x, 3, p.z));
            inst(new THREE.BoxGeometry(0.5,0.14,0.9), new THREE.MeshBasicMaterial({
                color: '#fff3c4'
            }), lamps, (ob, p) => {
                ob.position.set(p.x - Math.cos(p.t) * 0.6, 6, p.z - Math.sin(p.t) * 0.6);
                ob.rotation.set(0, -p.t, 0);
            }
            );
            for (const p of lamps)
                colliders.push({
                    type: 'circle',
                    x: p.x,
                    z: p.z,
                    r: 0.15,
                    h: 6,
                    kind: 'lamp'
                });
        }

        // ---------- speed limit 100 out by the coast (the old town's kerb signs say 80): the round sign plus a "HAD LAJU" plate,
        // on both kerbs of the ring road every so often and where each road leaves town; two faces, so it reads from either way ----------
        {
            const sc = document.createElement('canvas');
            sc.width = 128;
            sc.height = 176;
            const x = sc.getContext('2d');
            x.fillStyle = '#d9241c';
            x.beginPath();
            x.arc(64, 64, 62, 0, 7);
            x.fill();
            x.fillStyle = '#ffffff';
            x.beginPath();
            x.arc(64, 64, 48, 0, 7);
            x.fill();
            x.fillStyle = '#111';
            x.font = '700 50px Fredoka, Nunito, sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('100', 64, 68);
            x.fillStyle = '#ffffff';
            x.fillRect(8, 134, 112, 38);
            x.strokeStyle = '#111';
            x.lineWidth = 3;
            x.strokeRect(9.5, 135.5, 109, 35);
            x.fillStyle = '#111';
            x.font = '700 22px Fredoka, Nunito, sans-serif';
            x.fillText('HAD LAJU', 64, 154);
            const tex = new THREE.CanvasTexture(sc)
              , faceM = new THREE.MeshBasicMaterial({
                map: tex,
                transparent: true,
                side: THREE.FrontSide
            })
              , postM = U.M('#9aa3ad');
            const faceG = new THREE.PlaneGeometry(0.95,1.31)
              , postG = U.cylGeo(0.035, 0.04, 2.4, 6);
            const spots = [];
            // {x, z, ry}: ry turns the sign's face to look along the road
            // ring road: inner and outer kerb, staggered so one side or the other has a sign every ~110 m
            for (const [inset,off] of [[RING + RING_W / 2 + 0.9, 0], [RING - RING_W / 2 - 0.9, 110]]) {
                const cnt = 2880;
                let acc = off;
                for (let i = 0; i < cnt; i++) {
                    const t = i / cnt * TAU
                      , t2 = (i + 1) / cnt * TAU
                      , r = C.R(t) - inset
                      , r2 = C.R(t2) - inset;
                    const px = Math.cos(t) * r
                      , pz = Math.sin(t) * r;
                    acc += Math.hypot(Math.cos(t2) * r2 - px, Math.sin(t2) * r2 - pz);
                    if (acc < 220)
                        continue;
                    if (nearBridge(px, pz) || ext.some(e => {
                        const al = e.axis === 'x' ? pz * e.sg : px * e.sg
                          , lat = e.axis === 'x' ? px : pz;
                        return Math.abs(lat - e.road) < ROAD_W / 2 + 6 && al > e.to - 14;
                    }
                    ))
                        continue;
                    // not across a junction
                    acc = 0;
                    spots.push({
                        x: px,
                        z: pz,
                        ry: -t
                    });
                }
            }
            // each road out of town: just past the old square, on the left kerb going out (keep left), facing the cars leaving town
            for (const e of ext) {
                const al = e.from + 10
                  , lat = e.road + (ROAD_W / 2 + 0.7) * (e.axis === 'x' ? e.sg : -e.sg);
                if (e.to - e.from < 24)
                    continue;
                spots.push(e.axis === 'x' ? {
                    x: lat,
                    z: e.sg * al,
                    ry: e.sg > 0 ? Math.PI : 0
                } : {
                    x: e.sg * al,
                    z: lat,
                    ry: e.sg > 0 ? -Math.PI / 2 : Math.PI / 2
                });
            }
            // instanced: the post, the face and its back each one draw call for every sign on the coast (they were 3 each)
            const grp = new THREE.Group();
            grp.name = 'coastSpeed100';
            const posts = new THREE.InstancedMesh(postG,postM,spots.length)
              , fronts = new THREE.InstancedMesh(faceG,faceM,spots.length)
              , backs = new THREE.InstancedMesh(faceG,faceM,spots.length);
            const ob = new THREE.Object3D();
            spots.forEach( (p, i) => {
                const fx = Math.sin(p.ry)
                  , fz = Math.cos(p.ry);
                ob.position.set(p.x, 1.2, p.z);
                ob.rotation.set(0, p.ry, 0);
                ob.updateMatrix();
                posts.setMatrixAt(i, ob.matrix);
                ob.position.set(p.x + fx * 0.05, 2.55, p.z + fz * 0.05);
                ob.updateMatrix();
                fronts.setMatrixAt(i, ob.matrix);
                ob.position.set(p.x - fx * 0.05, 2.55, p.z - fz * 0.05);
                ob.rotation.set(0, p.ry + Math.PI, 0);
                ob.updateMatrix();
                backs.setMatrixAt(i, ob.matrix);
                colliders.push({
                    type: 'circle',
                    x: p.x,
                    z: p.z,
                    r: 0.12,
                    h: 3,
                    kind: 'sign'
                });
            }
            );
            posts.castShadow = true;
            for (const m of [posts, fronts, backs])
                m.frustumCulled = false;
            grp.add(posts, fronts, backs);
            // (r128: an instanced mesh is culled by its origin, not its instances)
            grp.traverse(m => {
                m.userData.noBatch = true;
                m.userData.noCull = true;
            }
            );
            realScene.add(grp);
            api.speedSigns = spots;
        }

        // ---------- city blocks: lots for empty buildings (closed, no doors), built a chunk at a time ----------
        const STYLES = [['#e9e2d0', '#6aa6c8', 'office'], ['#f2c9a0', '#5d8fb0', 'condo'], ['#cfd8dc', '#4a7fa8', 'glass'], ['#f4e7c5', '#7fb0c9', 'office'], ['#d9a37a', '#5a86a8', 'condo'], ['#bfc8cf', '#3e6f96', 'glass'], ['#efe3cf', '#b2603a', 'shop'], ['#dfe6d8', '#5f8f6e', 'condo']];
        const styleMats = STYLES.map( ([wall,win,st]) => new THREE.MeshToonMaterial({
            map: U.facadeTexture(wall, win, st),
            gradientMap: U.grad
        }));
        const ROOFS = ['#8d8b85', '#a19a8c', '#7a7f87', '#9c8f7e'].map(c => new THREE.Color(c))
          , AWN = ['#e0473a', '#3d7fd1', '#2f7d4f', '#ffb000', '#8e44ad'].map(c => new THREE.Color(c));
        // packing: try a footprint at every point of a fine lattice (in a shuffled but fixed order) and keep it if it fits
        // between the roads, inside the ring road and clear of the buildings already placed (2 m alleys between them)
        const lots = [];
        let sd = (D === 'bb' ? 77 : 41);
        const r2 = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
        const cand = [];
        for (let x = -262; x <= 262; x += 5)
            for (let z = -262; z <= 262; z += 5)
                if (!(Math.abs(x) < EXT + 6 && Math.abs(z) < EXT + 6))
                    cand.push([x, z, r2()]);
        cand.sort( (a, b) => a[2] - b[2]);
        const lotGrid = new Map()
          , LG = 24
          , lgKey = (x, z) => Math.floor(x / LG) * 1000 + Math.floor(z / LG);
        const clear = (x0, x1, z0, z1) => {
            for (let gx = Math.floor((x0 - 20) / LG); gx <= Math.floor((x1 + 20) / LG); gx++)
                for (let gz = Math.floor((z0 - 20) / LG); gz <= Math.floor((z1 + 20) / LG); gz++)
                    for (const l of lotGrid.get(gx * 1000 + gz) || [])
                        if (x0 < l.x + l.w / 2 + 2 && x1 > l.x - l.w / 2 - 2 && z0 < l.z + l.d / 2 + 2 && z1 > l.z - l.d / 2 - 2)
                            return false;
            return true;
        }
        ;
        for (const [x,z] of cand) {
            const w = 9 + r2() * 9
              , d = 9 + r2() * 9
              , x0 = x - w / 2
              , x1 = x + w / 2
              , z0 = z - d / 2
              , z1 = z + d / 2;
            if (Math.abs(x) < EXT + 5 + w / 2 && Math.abs(z) < EXT + 5 + d / 2)
                continue;
            // the real game area (and its pavement edge)
            const corners = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]];
            if (!corners.every( ([cx,cz]) => C.inside(cx, cz, BLD_IN)))
                continue;
            // keep the ring road and promenade clear
            if (corners.concat([[x, z], [x, z0], [x, z1], [x0, z], [x1, z]]).some( ([cx,cz]) => onRoad(cx, cz, 2.5)))
                continue;
            // never on a road
            if (!clear(x0, x1, z0, z1))
                continue;
            const far = Math.hypot(x, z)
              , toCoast = Math.max(0, Math.min(1, (C.at(x, z) - far - BLD_IN) / 60));
            // 0 by the sea .. 1 next to the old square
            const h = 6 + r2() * 10 + toCoast * toCoast * (r2() < 0.3 ? 48 : 16);
            const l = {
                x,
                z,
                w,
                d,
                h,
                st: Math.floor(r2() * STYLES.length),
                roof: ROOFS[Math.floor(r2() * ROOFS.length)],
                awn: h < 20 && r2() < 0.6 ? AWN[Math.floor(r2() * AWN.length)] : null,
                tank: r2() < 0.45
            };
            lots.push(l);
            const k = lgKey(x, z);
            if (!lotGrid.has(k))
                lotGrid.set(k, []);
            lotGrid.get(k).push(l);
        }
        // 🐾 Pet Paradise: one low shop building out here (every district), the open lot nearest the old square whose front
        // faces a road. Its front door gets a POI (js/game.js P.petpara); the other lots stay closed.
        let petLot = null;
        {
            let best = null
              , bd = 1e9;
            for (const l of lots) {
                const far = Math.max(Math.abs(l.x), Math.abs(l.z));
                if (far < EXT + 14 || l.w < 11 || l.d < 10)
                    continue;
                for (const [nx,nz,half] of [[0, 1, l.d / 2], [0, -1, l.d / 2], [1, 0, l.w / 2], [-1, 0, l.w / 2]]) {
                    const fx = l.x + nx * half
                      , fz = l.z + nz * half;
                    if (!onRoad(fx + nx * 5.5, fz + nz * 5.5, 0) || onRoad(fx + nx * 1.4, fz + nz * 1.4, 0))
                        continue;
                    // a road just in front, a pavement strip to stand on
                    const d = Math.hypot(l.x, l.z);
                    if (d < bd) {
                        bd = d;
                        best = {
                            l,
                            nx,
                            nz,
                            fx,
                            fz
                        };
                    }
                }
            }
            if (best) {
                const {l, nx, nz, fx, fz} = best;
                l.h = 8.5;
                l.st = 6;
                l.awn = null;
                l.tank = false;
                l.pet = true;
                const yaw = Math.atan2(nx, nz)
                  , W = Math.abs(nx) ? l.d : l.w
                  , side = W / 2 - 1.2;
                // the door: right-hand end of the front (local +x)
                petLot = {
                    x: l.x,
                    z: l.z,
                    w: l.w,
                    d: l.d,
                    nx,
                    nz,
                    W,
                    door: {
                        x: fx + Math.cos(yaw) * side + nx * 2.2,
                        z: fz - Math.sin(yaw) * side + nz * 2.2
                    },
                    face: {
                        x: fx,
                        z: fz
                    },
                    yaw
                };
            }
        }
        // map: every lot is a grey block on the minimap (cheap: drawn once)
        for (const l of lots)
            mapShapes.push({
                kind: 'bld',
                x: l.x,
                z: l.z,
                w: l.w,
                d: l.d,
                color: l.pet ? '#8fd6c9' : '#c9c3b5'
            });
        const CH = 64
          , key = (x, z) => Math.floor(x / CH) + ',' + Math.floor(z / CH);
        for (const l of lots) {
            const k = key(l.x, l.z);
            if (!api.chunks.has(k)) {
                const [cx,cz] = k.split(',').map(Number);
                api.chunks.set(k, {
                    lots: [],
                    cx: (cx + 0.5) * CH,
                    cz: (cz + 0.5) * CH,
                    built: null
                });
            }
            api.chunks.get(k).lots.push(l);
        }
        // four walls with the window texture tiled every 4 m x 3.5 m (no top / bottom faces: the roof is separate)
        function walls(l) {
            const out = []
              , {x, z, w, d, h} = l;
            for (const [cx,cz,len,rot] of [[x, z + d / 2, w, 0], [x, z - d / 2, w, Math.PI], [x + w / 2, z, d, Math.PI / 2], [x - w / 2, z, d, -Math.PI / 2]]) {
                const g = new THREE.PlaneGeometry(len,h)
                  , uv = g.attributes.uv
                  , kx = Math.max(1, Math.round(len / 4))
                  , ky = Math.max(1, Math.round(h / 3.5));
                for (let i = 0; i < uv.count; i++)
                    uv.setXY(i, uv.getX(i) * kx, uv.getY(i) * ky);
                g.rotateY(rot);
                g.translate(cx, h / 2, cz);
                out.push(g);
            }
            return out;
        }
        function buildChunk(ch) {
            const grp = new THREE.Group()
              , byStyle = new Map()
              , flat = []
              , cols = []
              , cl = [];
            for (const l of ch.lots) {
                if (!byStyle.has(l.st))
                    byStyle.set(l.st, []);
                byStyle.get(l.st).push(...walls(l));
                const roof = new THREE.PlaneGeometry(l.w,l.d);
                roof.rotateX(-Math.PI / 2);
                roof.translate(l.x, l.h, l.z);
                flat.push(roof);
                cl.push(l.roof);
                // a parapet lip round the roof edge, ground-floor shop awnings, a rooftop water tank
                const lip = new THREE.BoxGeometry(l.w + 0.3,0.5,l.d + 0.3);
                lip.translate(l.x, l.h + 0.05, l.z);
                flat.push(lip);
                cl.push(l.roof.clone().multiplyScalar(0.85));
                if (l.awn)
                    for (const [ax,az,aw,ad] of [[l.x, l.z + l.d / 2 + 0.6, l.w, 1.2], [l.x, l.z - l.d / 2 - 0.6, l.w, 1.2]]) {
                        const a = new THREE.BoxGeometry(aw,0.18,ad);
                        a.translate(ax, 3.4, az);
                        flat.push(a);
                        cl.push(l.awn);
                    }
                if (l.tank) {
                    const t = new THREE.CylinderGeometry(1.1,1.1,1.6,8);
                    t.translate(l.x + l.w * 0.2, l.h + 0.8, l.z - l.d * 0.2);
                    flat.push(t);
                    cl.push(new THREE.Color('#c9ced6'));
                }
                cols.push({
                    type: 'box',
                    minX: l.x - l.w / 2,
                    maxX: l.x + l.w / 2,
                    minZ: l.z - l.d / 2,
                    maxZ: l.z + l.d / 2,
                    h: l.h,
                    kind: 'outskirt'
                });
            }
            for (const [st,geos] of byStyle) {
                const m = new THREE.Mesh(U.mergeGeos(geos),styleMats[st]);
                m.castShadow = true;
                m.receiveShadow = true;
                grp.add(m);
                geos.forEach(g => g.dispose());
            }
            const vm = new THREE.Mesh(U.mergeGeos(flat, cl),vcMat);
            vm.castShadow = true;
            vm.receiveShadow = true;
            grp.add(vm);
            flat.forEach(g => g.dispose());
            if (petLot && ch.lots.some(l => l.pet)) {
                grp.add(petFront(petLot));
                const L = petLot
                  , x0 = L.nx ? Math.min(L.face.x, L.face.x + L.nx * 1.3) : L.face.x - L.W / 2 + 0.2
                  , x1 = L.nx ? Math.max(L.face.x, L.face.x + L.nx * 1.3) : L.face.x + L.W / 2 - 0.2
                  , z0 = L.nz ? Math.min(L.face.z, L.face.z + L.nz * 1.3) : L.face.z - L.W / 2 + 0.2
                  , z1 = L.nz ? Math.max(L.face.z, L.face.z + L.nz * 1.3) : L.face.z + L.W / 2 - 0.2;
                cols.push({
                    type: 'box',
                    minX: x0,
                    maxX: x1,
                    minZ: z0,
                    maxZ: z1,
                    h: 3,
                    kind: 'outskirt'
                });
            }
            // the shopfront that sticks out
            grp.traverse(m => {
                m.userData.noBatch = true;
                m.userData.noCull = true;
            }
            );
            realScene.add(grp);
            for (const c of cols)
                colliders.push(c);
            ch.built = {
                grp,
                cols
            };
        }
        // the Pet Paradise shopfront: teal fascia with the name, a big glass window with cages and a fish tank behind it, a glass
        // door with a paw on it, a striped awning, planters and a paw-print welcome mat (built with its chunk)
        function petFront(L) {
            const g = new THREE.Group();
            g.position.set(L.face.x, 0, L.face.z);
            g.rotation.y = L.yaw;
            // local +z: out of the shop, towards the road
            const W = Math.abs(L.nx) ? L.d : L.w
              , teal = U.M('#1fa59a')
              , white = U.M('#fffaf0')
              , gold = U.M('#ffd34d')
              , dark = U.M('#24343a');
            const glass = new THREE.MeshToonMaterial({
                color: '#bfeaf3',
                gradientMap: U.grad,
                transparent: true,
                opacity: 0.55
            });
            U.mesh(new THREE.BoxGeometry(W + 0.4,1.6,0.3), teal, 0, 4.4, 0.18, g);
            // fascia
            U.signMesh('🐾 PET PARADISE', '#1fa59a', '#ffffff', Math.min(W - 1, 9), 0.95, g, 0, 4.7, 0.34);
            U.signMesh('BURUNG · ARNAB · ULAR · KUCING · ANJING', '#ffd34d', '#24343a', Math.min(W - 1.5, 7.5), 0.4, g, 0, 3.95, 0.36);
            for (let k = 0; k < 8; k++)
                U.mesh(new THREE.BoxGeometry(W / 8 - 0.02,0.12,1.5), k % 2 ? white : teal, -W / 2 + W / 16 + k * W / 8, 3.2, 1.0, g).rotation.x = 0.28;
            // striped awning
            // the shopfront sticks out 0.7 m: a lit inside behind the glass, so the cages and the fish tank in the window show
            const WW = W - 3.2
              , wx = -0.9
              , lit = new THREE.MeshBasicMaterial({
                color: '#fff1d2'
            });
            U.mesh(new THREE.BoxGeometry(W - 0.4,2.7,0.7), dark, 0, 1.35, 0.35, g);
            // base block
            U.mesh(new THREE.BoxGeometry(WW,2.2,0.05), lit, wx, 1.45, 0.72, g);
            // lit back of the window
            U.mesh(new THREE.BoxGeometry(WW,0.12,0.5), U.M('#c9a26a'), wx, 0.45, 0.98, g);
            // display shelf
            for (let k = 0; k < 3; k++) {
                const cx = wx - WW / 2 + 1.0 + k * 1.25
                  , cz = 1.0;
                U.mesh(U.cylGeo(0.3, 0.3, 0.04, 12), gold, cx, 1.65, cz, g);
                U.mesh(U.cylGeo(0.3, 0.3, 0.03, 12), gold, cx, 0.53, cz, g);
                for (let b = 0; b < 10; b++) {
                    const a = b / 10 * Math.PI * 2;
                    U.mesh(U.cylGeo(0.01, 0.01, 1.1, 4), gold, cx + Math.cos(a) * 0.29, 1.09, cz + Math.sin(a) * 0.29, g);
                }
                U.mesh(U.cylGeo(0.012, 0.012, 0.5, 4), U.M('#8a5a35'), cx, 0.95, cz, g).rotation.z = Math.PI / 2;
                const bird = U.mesh(U.sphereGeo(0.09, 10), U.M(['#3fbf5f', '#f08a3c', '#3d9df0'][k]), cx, 1.08, cz, g);
                bird.scale.set(1, 1.15, 1.25);
                U.mesh(new THREE.ConeGeometry(0.03,0.07,6), gold, cx, 1.1, cz + 0.12, g).rotation.x = Math.PI / 2;
            }
            // bird cages with a budgie each
            {
                const tx = wx + WW / 2 - 1.1;
                U.mesh(new THREE.BoxGeometry(1.5,0.75,0.45), new THREE.MeshBasicMaterial({
                    color: '#4fb8e8'
                }), tx, 0.9, 1.0, g);
                for (let k = 0; k < 4; k++)
                    U.mesh(U.sphereGeo(0.05, 6), U.M(['#f08a3c', '#ffd34d', '#e0473a', '#f2a0b5'][k]), tx - 0.5 + k * 0.33, 0.8 + (k % 2) * 0.2, 1.24, g);
            }
            // fish tank
            U.mesh(new THREE.BoxGeometry(WW + 0.1,2.3,0.04), glass, wx, 1.45, 1.24, g);
            // window glass
            for (const [x0,y0,w0,h0] of [[wx, 2.62, WW + 0.3, 0.14], [wx, 0.28, WW + 0.3, 0.14], [wx - WW / 2 - 0.08, 1.45, 0.14, 2.4], [wx + WW / 2 + 0.08, 1.45, 0.14, 2.4]])
                U.mesh(new THREE.BoxGeometry(w0,h0,0.12), teal, x0, y0, 1.25, g);
            U.mesh(new THREE.BoxGeometry(1.3,2.3,0.05), lit, W / 2 - 1.2, 1.2, 0.72, g);
            U.mesh(new THREE.BoxGeometry(1.4,2.4,0.05), glass, W / 2 - 1.2, 1.25, 1.22, g);
            // glass door
            U.signMesh('🐾 BUKA · OPEN', '#1fa59a', '#ffffff', 0.9, 0.3, g, W / 2 - 1.2, 1.7, 1.26);
            U.mesh(new THREE.BoxGeometry(1.6,0.03,1.0), U.M('#e9b949'), W / 2 - 1.2, 0.02, 1.85, g);
            // welcome mat
            for (const sx of [-W / 2 + 0.5, W / 2 - 2.3]) {
                U.mesh(U.cylGeo(0.3, 0.24, 0.5, 10), U.M('#c1693c'), sx, 0.25, 1.6, g);
                U.mesh(U.sphereGeo(0.42, 10), U.M('#3f9a4a'), sx, 0.75, 1.6, g);
            }
            g.traverse(m => {
                m.userData.noBatch = true;
                m.userData.noCull = true;
            }
            );
            return g;
        }
        function dropChunk(ch) {
            const b = ch.built;
            if (!b)
                return;
            ch.built = null;
            realScene.remove(b.grp);
            b.grp.traverse(m => {
                if (m.isMesh)
                    m.geometry.dispose();
            }
            );
            for (const c of b.cols) {
                const i = colliders.indexOf(c);
                if (i >= 0)
                    colliders.splice(i, 1);
            }
        }
        // build what's within reach (nearest first, one chunk per call so a frame never stalls), drop what's far behind
        const NEAR = 240
          , FAR = 340;
        api.update = (px, pz, all) => {
            let best = null
              , bd = 1e9;
            for (const ch of api.chunks.values()) {
                const d = Math.hypot(ch.cx - px, ch.cz - pz);
                if (ch.built && d > FAR)
                    dropChunk(ch);
                else if (!ch.built && (all || d < NEAR) && d < bd) {
                    bd = d;
                    best = ch;
                }
                if (ch.built)
                    ch.built.grp.visible = d < (realScene.fog ? realScene.fog.far + 60 : 1e9);
            }
            if (best)
                buildChunk(best);
            return !!best;
        }
        ;
        // ---------- for traffic: the ring road as a path measured in metres, and where each grid road meets it ----------
        {
            const M = 1440
              , px = new Float32Array(M + 1)
              , pz = new Float32Array(M + 1)
              , cum = new Float32Array(M + 1);
            for (let i = 0; i <= M; i++) {
                const t = i / M * TAU
                  , r = C.R(t) - RING;
                px[i] = Math.cos(t) * r;
                pz[i] = Math.sin(t) * r;
                if (i)
                    cum[i] = cum[i - 1] + Math.hypot(px[i] - px[i - 1], pz[i] - pz[i - 1]);
            }
            const L = cum[M];
            // point on the centre line s metres round (anticlockwise from +x), with the direction of travel there
            const at = s => {
                s = ((s % L) + L) % L;
                let lo = 0
                  , hi = M;
                while (hi - lo > 1) {
                    const m = (lo + hi) >> 1;
                    if (cum[m] <= s)
                        lo = m;
                    else
                        hi = m;
                }
                const k = (s - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo])
                  , dx = px[hi] - px[lo]
                  , dz = pz[hi] - pz[lo]
                  , dl = Math.hypot(dx, dz) || 1;
                return {
                    x: px[lo] + dx * k,
                    z: pz[lo] + dz * k,
                    fx: dx / dl,
                    fz: dz / dl
                };
            }
            ;
            const sOf = (x, z) => {
                const f = ((Math.atan2(z, x) % TAU) + TAU) % TAU / TAU * M
                  , i = Math.min(M - 1, Math.floor(f));
                return cum[i] + (cum[i + 1] - cum[i]) * (f - i);
            }
            ;
            // traffic names a road by the axis it runs along ('x': along x, at z = road); the coast's ext list the other way round
            const spokes = ext.map(e => {
                const axis = e.axis === 'x' ? 'z' : 'x'
                  , x = e.axis === 'x' ? e.road : e.sg * e.to
                  , z = e.axis === 'x' ? e.sg * e.to : e.road;
                return {
                    axis,
                    road: e.road,
                    sign: e.sg,
                    end: e.to,
                    s: sOf(x, z)
                };
            }
            );
            api.ringPath = {
                L,
                at,
                sOf,
                spokes,
                width: RING_W
            };
            api.spokeEnd = (axis, road, sign) => {
                const k = spokes.find(q => q.axis === axis && q.sign === sign && Math.abs(q.road - road) < 0.5);
                return k ? k.end : 0;
            }
            ;
            if (MGC.WORLD) {
                MGC.WORLD.RING = api.ringPath;
                MGC.WORLD.spokeEnd = api.spokeEnd;
            }
        }
        api.lots = lots;
        api.petLot = petLot;
        api.ext = ext;
        api.coast = C;
        api.bridge = bridge;
        if (MGC.WORLD)
            MGC.WORLD.BRIDGE = bridge;
        return api;
    }
    ;
}
)();
