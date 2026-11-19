// Two districts on the same street grid (stylised, parody names): District 01 KLCC and District 02 Bukit Bintang.
// MGC.DISTRICT picks which one is built. Service blocks (mamak, Petrona, bengkel, polis, banks, sports, homes) are in the same place in both,
// so every feature works in either; the landmarks in the middle differ. A monorail links them.
(function() {
    const MGC = (window.MGC = window.MGC || {});
    const U = MGC.util;

    // 6 roads each way: the original 5x5 core keeps its coordinates (saves, quests and landmarks stay put) and an outer ring of
    // blocks wraps round it, where the service places (bengkel-free: recycling, banks, sports, homes, the shops row) now live further apart
    const ROADS = [-104, -64, -24, 24, 64, 104];
    // road centre lines (both axes)
    const ROAD_W = 12;
    const EXT = 136;
    // island half-size
    const FENCE_INNER = EXT + 0.4 - 0.08;
    // inside face of the perimeter rails
    const SPANS = [[-136, -110], [-98, -70], [-58, -30], [-18, 18], [30, 58], [70, 98], [110, 136]];
    const CORE0 = 1;
    // block index of the old core's first block
    const SLAB_H = 0.25;

    MGC.WORLD = {
        ROADS,
        ROAD_W,
        EXT,
        SPANS,
        MAPEXT: 270
    };
    // MAPEXT: the coast is never further out than this
    // monorail stations: road the line runs along (x-axis road at z = road), station centre x, which side the stairs are on (+1 = +z)
    MGC.MONORAIL = {
        klcc: {
            road: 24,
            sx: -44,
            side: -1,
            stair: 0,
            name: 'KLCC',
            arrive: {
                x: -37,
                z: 16.2,
                yaw: 0
            }
        },
        bb: {
            road: -24,
            sx: 0,
            side: 1,
            stair: 14.5,
            name: 'BUKIT BINTANG',
            arrive: {
                x: 0,
                z: -16.4,
                yaw: 0
            }
        }
    };
    MGC.DISTRICTS = {
        klcc: 'KLCC · District 01',
        bb: 'Bukit Bintang · District 02'
    };

    MGC.buildWorld = function(scene) {
        const D = MGC.DISTRICT === 'bb' ? 'bb' : 'klcc';
        const realScene = scene;
        scene = new THREE.Group();
        realScene.add(scene);
        // static world, merged at the end
        const rnd = U.seeded(D === 'bb' ? 2402 : 118);
        // a different seed per district: heights, colours, trees all change
        const colliders = [];
        // {type:'box',minX,maxX,minZ,maxZ} | {type:'circle',x,z,r}
        // ---- spatial grid: resolve() only looks at obstacles in the 8 m cells around the body instead of every obstacle on
        // the map (thousands), so a bigger map costs (almost) nothing per step. Obstacles that move (parked cars and motors,
        // anything flagged dyn) are always checked directly. The grid is rebuilt when obstacles are added or removed.
        const GRID = 8
          , GRID_MARGIN = 4;
        let gridVer = 0
          , gridBuilt = -1
          , grid = null
          , gridDyn = []
          , gridStamp = 0;
        for (const m of ['push', 'pop', 'shift', 'unshift', 'splice']) {
            const f = Array.prototype[m];
            Object.defineProperty(colliders, m, {
                value(...a) {
                    gridVer++;
                    return f.apply(this, a);
                },
                enumerable: false
            });
        }
        const movingCol = c => !!(c.dyn || c.veh || c.kind === 'parked');
        function buildGrid() {
            grid = new Map();
            gridDyn = [];
            for (let i = 0; i < colliders.length; i++) {
                const c = colliders[i];
                c.__gi = i;
                if (movingCol(c)) {
                    gridDyn.push(c);
                    continue;
                }
                const x0 = c.type === 'box' ? c.minX : c.x - c.r
                  , x1 = c.type === 'box' ? c.maxX : c.x + c.r
                  , z0 = c.type === 'box' ? c.minZ : c.z - c.r
                  , z1 = c.type === 'box' ? c.maxZ : c.z + c.r;
                for (let gx = Math.floor(x0 / GRID); gx <= Math.floor(x1 / GRID); gx++)
                    for (let gz = Math.floor(z0 / GRID); gz <= Math.floor(z1 / GRID); gz++) {
                        const k = gx * 4096 + gz;
                        let a = grid.get(k);
                        if (!a)
                            grid.set(k, a = []);
                        a.push(c);
                    }
            }
            gridBuilt = gridVer;
        }
        // the obstacles that can touch a body within `reach` of (x, z), in their original order (so pushes settle exactly as before)
        function nearbyCols(x, z, reach, anyOrder) {
            if (gridBuilt !== gridVer || colliders.length && colliders[0].__gi === undefined)
                buildGrid();
            const s = ++gridStamp
              , out = [];
            // the moving ones: only those whose box / circle comes within reach (they were all checked on every call: ~50 parked
            // vehicles × ~70 calls a frame); the same reach the grid cells give, so pushes come out exactly the same
            for (const c of gridDyn) {
                if (c.type === 'box' ? (c.maxX < x - reach || c.minX > x + reach || c.maxZ < z - reach || c.minZ > z + reach) : (Math.abs(c.x - x) > reach + c.r || Math.abs(c.z - z) > reach + c.r))
                    continue;
                c.__gs = s;
                out.push(c);
            }
            for (let gx = Math.floor((x - reach) / GRID); gx <= Math.floor((x + reach) / GRID); gx++)
                for (let gz = Math.floor((z - reach) / GRID); gz <= Math.floor((z + reach) / GRID); gz++) {
                    const a = grid.get(gx * 4096 + gz);
                    if (a)
                        for (const c of a)
                            if (c.__gs !== s) {
                                c.__gs = s;
                                out.push(c);
                            }
                }
            if (!anyOrder)
                out.sort( (a, b) => a.__gi - b.__gi);
            return out;
        }
        const pois = {};
        // id -> {name,x,z,icon,color}
        const mapShapes = [];
        // for minimap: {kind,x,z,w,d,color}
        const surfaces = [];
        // walkable stair treads and raised landings
        const surface = (x, z, w, d, y) => surfaces.push({
            x,
            z,
            w,
            d,
            y
        });
        const slabs = [];
        // raised pavement areas
        const updaters = [];

        const box = (cx, cz, w, d, h=40) => colliders.push({
            type: 'box',
            minX: cx - w / 2,
            maxX: cx + w / 2,
            minZ: cz - d / 2,
            maxZ: cz + d / 2,
            h
        });
        const circle = (x, z, r, h=0) => colliders.push({
            type: 'circle',
            x,
            z,
            r,
            h
        });
        const solid = mesh => {
            colliders.push(U.boxCollider(mesh));
            return mesh;
        }
        ;
        const pick2 = list => list[Math.floor(rnd() * list.length)];
        const mapRect = (x, z, w, d, color, kind='bld') => mapShapes.push({
            kind,
            x,
            z,
            w,
            d,
            color
        });

        // ---------- Island + sea ----------
        // ---------- City edge: the map is fenced in, with the rest of KL (tall shophouses, condos, offices) right behind the fence ----------
        // the old square sits on its slab; around it the city carries on to the coast (js/coast.js: land, sea wall, beach, sea,
        // ring road, the grid roads carried on out, and blocks of empty buildings built a chunk at a time as you come near)
        U.mesh(U.roundedBox(EXT * 2 + 8, 4, EXT * 2 + 8, 3), U.groundMat('grass', 6), 0, -2, 0, scene);
        const outskirts = MGC.buildOutskirts({
            realScene,
            colliders,
            mapShapes,
            D,
            EXT,
            ROADS,
            ROAD_W,
            updaters
        });
        const COAST = outskirts.coast;
        // far shore on the horizon: green hills (Titiwangsa) and a hazy KL skyline with the KL Tower and Merdeka 118.
        // These ignore fog and take their colour from the sky (see MGC.horizonMats, updated with the time of day).
        {
            const hz = []
              , mk = c => {
                const m = new THREE.MeshBasicMaterial({
                    color: c,
                    fog: false
                });
                hz.push(m);
                return m;
            }
            ;
            const hill = mk('#7fa58f')
              , hill2 = mk('#93b6a3')
              , city = mk('#8fa3b8');
            const r = U.seeded(31)
              , HZ = 1.75;
            // well past the bridges (they reach ~400 m out): same look, just further away
            const hillG = new THREE.Group();
            realScene.add(hillG);
            // the 26 hills merge into 2 meshes (one per colour; the colours still tint with the sky)
            for (let k = 0; k < 26; k++) {
                const a = k / 26 * Math.PI * 2 + r() * 0.1
                  , R = (340 + r() * 30) * HZ
                  , h = (18 + r() * 34) * HZ
                  , w = (40 + r() * 50) * HZ;
                const c = new THREE.Mesh(new THREE.ConeGeometry(w,h,6),k % 2 ? hill : hill2);
                c.position.set(Math.cos(a) * R, -2 + h / 2, Math.sin(a) * R);
                c.scale.z = 0.5;
                c.lookAt(0, c.position.y, 0);
                hillG.add(c);
                c.userData.noBatch = true;
            }
            U.mergeDirect(hillG);
            hillG.traverse(o => {
                o.userData.noBatch = true;
            }
            );
            // skyline cluster to the north-west
            const sky = new THREE.Group();
            sky.position.set(-210 * HZ, 0, -250 * HZ);
            sky.scale.setScalar(HZ);
            sky.lookAt(0, 0, 0);
            realScene.add(sky);
            for (let k = 0; k < 22; k++) {
                const w = 8 + r() * 10
                  , h = 20 + r() * 45;
                const b = new THREE.Mesh(new THREE.BoxGeometry(w,h,6),city);
                b.position.set(-100 + k * 9.5 + r() * 3, h / 2 - 2, r() * 10);
                sky.add(b);
            }
            // Merdeka 118: tall faceted spire
            {
                const m = new THREE.Mesh(new THREE.CylinderGeometry(3,9,120,6),city);
                m.position.set(10, 58, -4);
                sky.add(m);
                const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.3,2.6,40,6),city);
                sp.position.set(10, 138, -4);
                sky.add(sp);
            }
            // KL Tower: shaft, round pod, antenna
            {
                const sh = new THREE.Mesh(new THREE.CylinderGeometry(1.6,2.6,80,10),city);
                sh.position.set(-40, 38, 4);
                sky.add(sh);
                const pod = new THREE.Mesh(new THREE.SphereGeometry(7,14,10),city);
                pod.scale.y = 0.6;
                pod.position.set(-40, 80, 4);
                sky.add(pod);
                const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.8,26,6),city);
                ant.position.set(-40, 98, 4);
                sky.add(ant);
            }
            sky.children.forEach(o => (o.userData.noBatch = true));
            U.mergeDirect(sky);
            sky.traverse(o => {
                o.userData.noBatch = true;
            }
            );
            // skyline: ~27 meshes → 1
            MGC.horizonMats = {
                mats: hz,
                base: hz.map(m => m.color.clone())
            };
        }
        mapShapes.push({
            kind: 'coast',
            pts: COAST.ring(0, 240)
        });

        // ---------- Roads ----------
        const roadV = U.groundMat('asphalt', 1);
        roadV.map.repeat.set(ROAD_W / 6, EXT * 2 / 6);
        const roadH = U.groundMat('asphalt', 1);
        roadH.map.repeat.set(EXT * 2 / 6, ROAD_W / 6);
        for (const r of ROADS) {
            const a = U.mesh(new THREE.BoxGeometry(ROAD_W,0.06,EXT * 2), roadV, r, 0.03, 0, scene);
            a.castShadow = false;
            const b = U.mesh(new THREE.BoxGeometry(EXT * 2,0.06,ROAD_W), roadH, 0, 0.031, r, scene);
            b.castShadow = false;
            mapRect(r, 0, ROAD_W, EXT * 2, '#cfd3dc', 'road');
            mapRect(0, r, EXT * 2, ROAD_W, '#cfd3dc', 'road');
        }
        // lane dashes (instanced)
        const dashPos = [];
        for (const r of ROADS)
            for (let t = -EXT + 3; t < EXT - 3; t += 6) {
                if (ROADS.some(o => Math.abs(t - o) < ROAD_W / 2 + 1.5))
                    continue;
                dashPos.push([r, t, 0], [t, r, 1]);
            }
        const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25,0.02,2.4),U.M('#fff6dc'),dashPos.length);
        const dm = new THREE.Object3D();
        dashPos.forEach( ([x,z,rot], i) => {
            dm.position.set(x, 0.07, z);
            dm.rotation.y = rot ? Math.PI / 2 : 0;
            dm.updateMatrix();
            dashes.setMatrixAt(i, dm.matrix);
        }
        );
        scene.add(dashes);
        // zebra crossings near each intersection
        const zebraPos = [];
        for (const rx of ROADS)
            for (const rz of ROADS)
                for (const [dx,dz,rot] of [[0, 8, 0], [0, -8, 0], [8, 0, 1], [-8, 0, 1]]) {
                    for (let k = -2; k <= 2; k++)
                        zebraPos.push([rx + dx + (rot ? 0 : k * 2.1), rz + dz + (rot ? k * 2.1 : 0), rot]);
                }
        const zebra = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1,0.02,3.2),U.M('#ffffff'),zebraPos.length);
        zebraPos.forEach( ([x,z,rot], i) => {
            dm.position.set(x, 0.068, z);
            dm.rotation.y = rot ? Math.PI / 2 : 0;
            dm.updateMatrix();
            zebra.setMatrixAt(i, dm.matrix);
        }
        );
        scene.add(zebra);
        const roadsideSigns = [];
        // speed limit signs (the Malaysian round sign: white disc, red ring, black "80") on the kerb between junctions, facing oncoming traffic
        {
            const sc = document.createElement('canvas');
            sc.width = sc.height = 128;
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
            x.font = '700 58px Fredoka, Nunito, sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('80', 64, 68);
            const tex = new THREE.CanvasTexture(sc)
              , faceM = new THREE.MeshBasicMaterial({
                map: tex,
                alphaTest: 0.5,
                side: THREE.DoubleSide
            })
              , postM = U.M('#9aa3ad');
            // a round face (not a square plane with see-through corners, which hid the shop glass behind it as a grey square)
            const faceG = new THREE.CircleGeometry(0.45,28)
              , postG = U.cylGeo(0.035, 0.04, 2.2, 6)
              , backG = new THREE.CircleGeometry(0.46,20);
            const signPos = [];
            for (const r of ROADS)
                for (let k = 0; k + 1 < ROADS.length; k += 2) {
                    const mid = (ROADS[k] + ROADS[k + 1]) / 2
                      , off = ROAD_W / 2 + 0.7;
                    // road along x at z = r: kerb signs on both sides; drivers keep left, so the +z side faces traffic heading -x and vice versa
                    signPos.push([mid, r + off, Math.PI / 2], [mid, r - off, -Math.PI / 2]);
                    // road along z at x = r
                    signPos.push([r + off, mid, 0], [r - off, mid, Math.PI]);
                }
            for (const [sx,sz,ry] of signPos) {
                if (D === 'klcc' && Math.hypot(sx - 0, sz - 18) < 4)
                    continue;
                // not in front of the Suria KLCC entrance
                const g = new THREE.Group();
                g.position.set(sx, 0, sz);
                g.rotation.y = ry;
                scene.add(g);
                roadsideSigns.push(g);
                U.mesh(postG, postM, 0, 1.2, -0.06, g).userData.noBatch = true;
                // post sits behind the disc, not through it
                const back = new THREE.Mesh(backG,U.M('#c9ced6'));
                back.position.set(0, 2.5, -0.03);
                back.rotation.y = Math.PI;
                back.userData.noBatch = true;
                g.add(back);
                const face = new THREE.Mesh(faceG,faceM);
                face.position.set(0, 2.5, 0.02);
                face.userData.noBatch = true;
                g.add(face);
            }
        }

        // ---------- Blocks ----------
        // Bukit Bintang's outer blocks: a seeded shuffle of hotels, offices, condos and shophouses (the home blocks stay put)
        const BB_EDGE = {};
        if (D === 'bb') {
            const free = ['0,0', '0,1', '0,3', '0,4', '2,0', '3,4', '4,0', '4,1', '4,3'];
            const pool = ['hotels', 'hotels', 'hotels', 'offices', 'offices', 'condos', 'shophouses', 'shophouses', 'condos'];
            for (let k = pool.length - 1; k > 0; k--) {
                const m = Math.floor(rnd() * (k + 1));
                [pool[k],pool[m]] = [pool[m], pool[k]];
            }
            free.forEach( (key, k) => (BB_EDGE[key] = pool[k]));
            BB_EDGE['1,4'] = 'kampung';
            BB_EDGE['1,0'] = 'condos';
        }
        // the outer ring (new grid indices 0..6): the places that used to crowd the core, spread round the edge. tag = the id prefix
        // homes / lobbies are saved under, kept equal to the old core key so existing saves still find their house
        const RING = {
            '0,1': {
                kind: 'recycle',
                tag: '01'
            },
            '0,3': {
                kind: 'shophouses',
                tag: '13',
                shops: true
            },
            '0,5': {
                kind: 'banks',
                tag: '02'
            },
            '6,1': {
                kind: 'condos',
                tag: '10',
                mutiara: true
            },
            '6,3': {
                kind: 'banks',
                tag: '42'
            },
            '6,6': {
                kind: 'banglo',
                tag: '44'
            },
            '4,0': {
                kind: 'teres',
                tag: '30'
            },
            '1,6': {
                kind: 'kampung',
                tag: '14',
                melayu: true
            },
            '3,6': {
                kind: 'sports',
                tag: '24'
            },
            // JPJ office (east), Proten showroom (north) and the motor shop (west) replace the old phone app
            '6,4': {
                kind: 'jpj',
                tag: 'n64'
            },
            '2,0': {
                kind: 'proten',
                tag: 'n20'
            },
            '0,2': {
                kind: 'motorshop',
                tag: 'n02'
            },
            // places of worship on three ring blocks that only held offices: Masjid (north-west), Tokong (north-east), Kuil (east)
            '1,0': {
                kind: 'masjid',
                tag: 'w10'
            },
            '5,0': {
                kind: 'tokong',
                tag: 'w50'
            },
            '6,5': {
                kind: 'kuil',
                tag: 'w65'
            },
        };
        const blockKind = (i, j) => {
            const key = i + ',' + j
              , ring = i === 0 || i === 6 || j === 0 || j === 6;
            if (ring) {
                const R = RING[key];
                return R ? R.kind : ['kampung', 'condos', 'shophouses', 'offices'][(i * 3 + j) % 4];
            }
            const ci = i - CORE0
              , cj = j - CORE0
              , ck = ci + ',' + cj;
            if (BB_EDGE[ck])
                return BB_EDGE[ck];
            if (D === 'bb' && ck === '2,2')
                return 'alor';
            if (D === 'bb' && ck === '2,3')
                return 'lot10';
            return ({
                '2,2': 'klcc',
                '2,3': 'park',
                '3,2': 'petrol',
                '1,2': 'mamak',
                '3,1': 'workshop',
                '2,1': 'pavilyun',
                '1,1': 'police'
            })[ck] || ({
                '1,3': 'shophouses',
                '3,3': 'offices',
                '0,1': 'offices',
                '0,2': 'shophouses',
                '4,2': 'condos',
                '2,4': 'shophouses',
                '3,0': 'condos',
                '4,4': 'kampung'
            })[ck] || ((ci === 0 || ci === 4 || cj === 0 || cj === 4) ? ['kampung', 'shophouses', 'condos'][(ci * 2 + cj) % 3] : 'offices');
        }
        ;
        // ---------- Pusat Kitar Semula Hijau: a fenced recycling yard with colour-coded skips, a weighing scale, bales and a scrap pile ----------
        function buildRecycle(b) {
            // local frame: the gate faces the inner road (local +z)
            const th = b.i === 0 ? Math.PI / 2 : b.i === 6 ? -Math.PI / 2 : b.j === 6 ? Math.PI : 0
              , swap = Math.abs(Math.sin(th)) > 0.5;
            const W2 = (swap ? b.d : b.w) / 2 - 1.2
              , Z2 = (swap ? b.w : b.d) / 2 - 1.2;
            const g = new THREE.Group();
            g.position.set(b.cx, SLAB_H, b.cz);
            g.rotation.y = th;
            scene.add(g);
            const cs = Math.cos(th)
              , sn = Math.sin(th);
            const W = (lx, lz) => ({
                x: b.cx + lx * cs + lz * sn,
                z: b.cz - lx * sn + lz * cs
            });
            const lbox = (lx, lz, w, d, h=3) => {
                const p = W(lx, lz);
                swap ? box(p.x, p.z, d, w, h) : box(p.x, p.z, w, d, h);
            }
            ;
            // Reserve the whole frontage, including room for tree crowns beside the arch.
            const entrance = W(0, Z2);
            clearZones.push({
                x: entrance.x,
                z: entrance.z,
                r: 8
            });
            for (const sign of roadsideSigns) {
                if (Math.hypot(sign.position.x - entrance.x, sign.position.z - entrance.z) < 6)
                    scene.remove(sign);
            }
            const M = U.M
              , green = M('#2f9e4f')
              , dkGreen = M('#1f6f37')
              , steel = M('#9aa1ab')
              , conc = M('#cfcac0');
            // concrete yard with oil stains and painted lane
            {
                const y = U.mesh(new THREE.BoxGeometry(W2 * 2,0.04,Z2 * 2), conc, 0, 0.02, 0, g);
                y.castShadow = false;
                for (let k = 0; k < 6; k++) {
                    const st = new THREE.Mesh(new THREE.CircleGeometry(0.6 + Math.random() * 0.8,10),M('#a8a399'));
                    st.rotation.x = -Math.PI / 2;
                    st.position.set((Math.random() - 0.5) * W2 * 1.6, 0.045, (Math.random() - 0.5) * Z2 * 1.6);
                    g.add(st);
                }
                const ln = U.mesh(new THREE.BoxGeometry(0.2,0.05,Z2 * 1.4), M('#ffd34d'), -1.5, 0.05, 2, g);
                ln.castShadow = false;
            }
            // chain-link fence round the yard, with an 8 m gate gap at the front
            {
                const linkTex = ( () => {
                    const c = document.createElement('canvas');
                    c.width = c.height = 32;
                    const x = c.getContext('2d');
                    x.strokeStyle = '#c9ced6';
                    x.lineWidth = 2;
                    x.beginPath();
                    x.moveTo(0, 0);
                    x.lineTo(32, 32);
                    x.moveTo(32, 0);
                    x.lineTo(0, 32);
                    x.stroke();
                    const t = new THREE.CanvasTexture(c);
                    t.wrapS = t.wrapT = THREE.RepeatWrapping;
                    return t;
                }
                )();
                const H = 2.2;
                const panel = (x0, z0, x1, z1) => {
                    const len = Math.hypot(x1 - x0, z1 - z0);
                    if (len < 0.5)
                        return;
                    const t = linkTex.clone();
                    t.needsUpdate = true;
                    t.repeat.set(len / 0.5, H / 0.5);
                    const m = new THREE.Mesh(new THREE.PlaneGeometry(len,H),new THREE.MeshBasicMaterial({
                        map: t,
                        transparent: true,
                        side: THREE.DoubleSide,
                        depthWrite: false
                    }));
                    m.position.set((x0 + x1) / 2, H / 2, (z0 + z1) / 2);
                    m.rotation.y = Math.atan2(-(z1 - z0), x1 - x0);
                    m.userData.noBatch = true;
                    g.add(m);
                    for (let k = 0; k <= Math.ceil(len / 3); k++) {
                        const f = k / Math.ceil(len / 3);
                        U.mesh(U.cylGeo(0.05, 0.05, H + 0.1, 6), steel, x0 + (x1 - x0) * f, (H + 0.1) / 2, z0 + (z1 - z0) * f, g);
                    }
                    const rail = U.mesh(U.cylGeo(0.035, 0.035, len, 6), steel, (x0 + x1) / 2, H, (z0 + z1) / 2, g);
                    rail.rotation.set(0, Math.atan2(-(z1 - z0), x1 - x0), Math.PI / 2);
                    const cx = (x0 + x1) / 2
                      , cz = (z0 + z1) / 2;
                    lbox(cx, cz, Math.abs(x1 - x0) + 0.2, Math.abs(z1 - z0) + 0.2, 2.3);
                }
                ;
                panel(-W2, -Z2, W2, -Z2);
                panel(-W2, -Z2, -W2, Z2);
                panel(W2, -Z2, W2, Z2);
                panel(-W2, Z2, -4.2, Z2);
                panel(4.2, Z2, W2, Z2);
                // gate arch with the sign
                for (const sx of [-4.2, 4.2]) {
                    U.mesh(U.roundedBox(0.4, 4.2, 0.4, 0.05), dkGreen, sx, 2.1, Z2, g);
                    lbox(sx, Z2, 0.4, 0.4, 4.2);
                }
                U.mesh(U.roundedBox(8.8, 0.9, 0.3, 0.08), green, 0, 4.1, Z2, g);
                U.signMesh('♻ PUSAT KITAR SEMULA HIJAU', '#2f9e4f', '#ffffff', 8.4, 0.75, g, 0, 4.1, Z2 + 0.17, 0);
                U.signMesh('KAMI BELI: TIN · BOTOL · KOTAK · BESI · TEMBAGA', '#fffaf0', '#1f6f37', 6.4, 0.5, g, 0, 3.35, Z2 + 0.2, 0);
                const gate = U.mesh(new THREE.BoxGeometry(3.6,2.0,0.06), M('#7a7f87'), 6.0 - 0.0, 1.0, Z2 - 0.3, g);
                gate.rotation.y = 0.15;
                solid(gate);
                // swung-open gate leaf
            }
            // site office: a green portakabin with window, door, aircon and a little stair
            {
                const ox = -W2 + 3.6
                  , oz = -Z2 + 2.6;
                U.mesh(U.roundedBox(6, 2.8, 3.2, 0.1), green, ox, 1.6, oz, g);
                U.mesh(new THREE.BoxGeometry(6.2,0.15,3.4), M('#f4f1ea'), ox, 3.05, oz, g);
                U.mesh(new THREE.BoxGeometry(0.9,1.9,0.06), M('#f4f1ea'), ox + 1.8, 1.2, oz + 1.62, g);
                U.mesh(new THREE.BoxGeometry(1.8,0.9,0.06), M('#9fd0ea'), ox - 1.2, 1.9, oz + 1.62, g);
                U.mesh(U.roundedBox(0.8, 0.5, 0.35, 0.04), M('#e9ecef'), ox - 2.4, 1.0, oz + 1.8, g);
                for (let k = 0; k < 2; k++)
                    U.mesh(new THREE.BoxGeometry(1.0,0.18,0.4), steel, ox + 1.8, 0.1 + k * 0.18, oz + 2.0 - k * 0.3, g);
                U.signMesh('PEJABAT', '#1f6f37', '#ffffff', 1.6, 0.4, g, ox + 1.8, 2.5, oz + 1.66, 0);
                lbox(ox, oz, 6.2, 3.4, 3.2);
            }
            // open shed with a zinc roof sheltering bales of pressed cardboard, plastic and cans
            {
                const sx = W2 - 5.5
                  , sz = -Z2 + 4.2
                  , sw = 9
                  , sd = 6.5;
                for (const [px,pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
                    solid(U.mesh(U.cylGeo(0.1, 0.1, 4.4, 8), M('#5a5f6b'), sx + px * sw / 2, 2.2, sz + pz * sd / 2, g));
                const roof = U.mesh(new THREE.BoxGeometry(sw + 0.8,0.08,sd + 0.8), M('#b9bec6'), sx, 4.4, sz, g);
                roof.rotation.x = -0.08;
                const baleC = ['#b98b5a', '#a77a4a', '#4a90d9', '#e8e2d4', '#c9ced6', '#7aa0c8'];
                for (let r = 0; r < 2; r++)
                    for (let c = 0; c < 4; c++)
                        for (let h = 0; h < 2 + ((r + c) % 2); h++) {
                            const bc = baleC[(r * 4 + c + h) % baleC.length]
                              , bl = U.mesh(U.roundedBox(1.6, 1.1, 1.3, 0.05), M(bc), sx - 3.3 + c * 2.0, 0.55 + h * 1.12, sz - 1.8 + r * 1.6, g);
                            bl.rotation.y = (Math.random() - 0.5) * 0.08;
                            for (const sy of [-0.25, 0.25])
                                U.mesh(new THREE.BoxGeometry(1.62,0.04,1.32), M('#2c2620'), sx - 3.3 + c * 2.0, 0.55 + h * 1.12 + sy, sz - 1.8 + r * 1.6, g);
                        }
                lbox(sx, sz - 1, sw, 3.6, 3.5);
                U.signMesh('BAL KERTAS · PLASTIK · TIN', '#2c2620', '#ffd34d', 5, 0.5, g, sx, 3.8, sz + sd / 2 + 0.05, 0);
            }
            // colour-coded skips: blue paper, brown glass, orange plastic & cans, all heaped up
            {
                const skips = [['#2f6fd1', 'KERTAS', '#f4f1ea'], ['#7a4a26', 'KACA', '#3f8a4a'], ['#f08a24', 'PLASTIK & TIN', '#8cc8ee']];
                skips.forEach( ([c,lab,fill], k) => {
                    const x = W2 - 2.2
                      , z = -0.5 + k * 3.3;
                    const sk = new THREE.Group();
                    sk.position.set(x, 0, z);
                    sk.rotation.y = -Math.PI / 2;
                    g.add(sk);
                    U.mesh(new THREE.BoxGeometry(2.8,1.4,1.6), M(c), 0, 0.75, 0, sk);
                    U.mesh(new THREE.BoxGeometry(2.9,0.12,1.7), M('#2c2620'), 0, 1.5, 0, sk);
                    for (let q = 0; q < 7; q++) {
                        const it = U.mesh(q % 2 ? new THREE.BoxGeometry(0.4,0.25,0.3) : U.cylGeo(0.12, 0.12, 0.3, 8), M(q % 3 ? fill : '#e8e2d4'), (Math.random() - 0.5) * 2.2, 1.55 + Math.random() * 0.2, (Math.random() - 0.5) * 1.1, sk);
                        it.rotation.set(Math.random() * 3, Math.random() * 3, 0);
                    }
                    U.signMesh(lab, '#ffffff', c, 1.8, 0.45, sk, 0, 0.95, 0.82, 0);
                    lbox(x, z, 1.8, 3.0, 1.6);
                }
                );
            }
            // the weighing scale and counter: this is where you sell
            {
                const cx = -1.5
                  , cz = 3.6;
                U.mesh(new THREE.BoxGeometry(2.6,0.12,2.6), M('#7a7f87'), cx, 0.06, cz, g);
                for (const [dx,dz,w,d] of [[0, 1.3, 2.6, 0.08], [0, -1.3, 2.6, 0.08], [1.3, 0, 0.08, 2.6], [-1.3, 0, 0.08, 2.6]])
                    U.mesh(new THREE.BoxGeometry(w,0.13,d), M('#ffd34d'), cx + dx, 0.07, cz + dz, g);
                U.mesh(U.cylGeo(0.06, 0.06, 1.5, 8), steel, cx - 1.6, 0.75, cz - 1.2, g);
                solid(U.mesh(U.roundedBox(0.7, 0.45, 0.15, 0.04), M('#2c2620'), cx - 1.6, 1.6, cz - 1.2, g));
                // Block the post and the wider head; the low weighing deck remains walkable.
                lbox(cx - 1.6, cz - 1.2, 0.12, 0.12, 1.5);
                const deck = W(cx, cz);
                surface(deck.x, deck.z, 2.6, 2.6, SLAB_H + 0.14);
                U.signMesh('0.00 kg', '#13261a', '#7cff9a', 0.6, 0.25, g, cx - 1.6, 1.62, cz - 1.12, 0);
                U.mesh(U.roundedBox(2.2, 1.0, 0.8, 0.05), M('#e9e2d0'), cx - 3.4, 0.5, cz - 1.5, g);
                // counter
                U.mesh(new THREE.BoxGeometry(0.5,0.3,0.35), M('#2c2620'), cx - 3.8, 1.15, cz - 1.5, g);
                // cash box
                // Freestanding information board beside the counter, clear of the worker's head.
                const bx = cx - 5.5
                  , bz = cz - 1.5;
                for (const dx of [-0.65, 0.65])
                    U.mesh(U.cylGeo(0.04, 0.04, 2.4, 6), steel, bx + dx, 1.2, bz, g);
                U.mesh(new THREE.BoxGeometry(1.8,1.0,0.1), M('#fffaf0'), bx, 2.0, bz, g);
                U.signMesh('KAUNTER KITAR SEMULA', '#1f6f37', '#ffffff', 1.7, 0.25, g, bx, 2.3, bz + 0.06, 0);
                U.signMesh('TIMBANG & JUAL', '#fffaf0', '#1f6f37', 1.6, 0.28, g, bx, 1.95, bz + 0.06, 0);
                U.signMesh('TIN · BOTOL · KERTAS · BESI', '#fffaf0', '#1f6f37', 1.6, 0.18, g, bx, 1.65, bz + 0.06, 0);
                lbox(bx, bz, 1.8, 0.2, 2.5);
                lbox(cx - 3.4, cz - 1.5, 2.3, 0.9, 1.1);
                const p = W(cx, cz + 1.8);
                pois.recycle = {
                    name: 'Pusat Kitar Semula',
                    x: p.x,
                    z: p.z,
                    icon: 'recycle',
                    color: '#2f9e4f',
                    r: 3.2
                };
                const w = W(cx - 3.4, cz - 2.8);
                extras.recycleWorker = {
                    x: w.x,
                    z: w.z,
                    yaw: th
                };
            }
            // scrap metal heap: rusty pipes, an old car door, a bicycle wheel, drums
            {
                const hx = -W2 + 4
                  , hz = -1.5
                  , rust = M('#8a5a3a')
                  , rust2 = M('#6b4a32');
                const heap = U.mesh(U.sphereGeo(2.2, 9), rust2, hx, -0.6, hz, g);
                heap.scale.set(1.2, 0.7, 1);
                for (let k = 0; k < 9; k++) {
                    const p = U.mesh(U.cylGeo(0.06, 0.06, 1.6 + Math.random(), 6), k % 2 ? rust : steel, hx + (Math.random() - 0.5) * 2.6, 0.7 + Math.random() * 0.4, hz + (Math.random() - 0.5) * 2, g);
                    p.rotation.set(Math.random() * 2, Math.random() * 3, Math.random() * 2);
                }
                const door = U.mesh(new THREE.BoxGeometry(1.2,0.9,0.08), M('#3d7fd1'), hx + 0.8, 0.9, hz + 0.6, g);
                door.rotation.set(0.5, 0.4, 0.2);
                const wh = U.mesh(new THREE.TorusGeometry(0.4,0.04,6,18), M('#2c2620'), hx - 1, 0.95, hz + 0.9, g);
                wh.rotation.set(0.9, 0.3, 0);
                for (const dz of [-2.4, -3.2])
                    solid(U.mesh(U.cylGeo(0.3, 0.3, 0.9, 12), M(dz < -3 ? '#3d7fd1' : '#e0473a'), hx + 2.4, 0.45, hz + dz, g));
                lbox(hx, hz, 4.6, 4, 1.4);
            }
            mapRect(b.cx, b.cz, b.w - 2, b.d - 2, '#bfe3c4');
        }
        const blocks = [];
        for (let i = 0; i < 7; i++)
            for (let j = 0; j < 7; j++) {
                const [x0,x1] = SPANS[i]
                  , [z0,z1] = SPANS[j];
                const ring = i === 0 || i === 6 || j === 0 || j === 6
                  , R = RING[i + ',' + j] || {}
                  , ci = i - CORE0
                  , cj = j - CORE0;
                const b = {
                    i,
                    j,
                    ci,
                    cj,
                    ring,
                    x0,
                    x1,
                    z0,
                    z1,
                    cx: (x0 + x1) / 2,
                    cz: (z0 + z1) / 2,
                    w: x1 - x0,
                    d: z1 - z0,
                    kind: blockKind(i, j),
                    tag: R.tag || (ring ? `r${i}${j}` : ['0,1', '0,2', '4,2', '2,4', '3,0', '4,4', '1,0', '1,4'].includes(ci + ',' + cj) ? `n${ci}${cj}` : `${ci}${cj}`),
                    shops: !!R.shops,
                    melayu: !!R.melayu,
                    mutiara: !!R.mutiara
                };
                blocks.push(b);
                if (b.kind === 'petrol' || b.kind === 'workshop') {
                    const a = U.mesh(new THREE.BoxGeometry(b.w,0.05,b.d), U.M('#a3a8b5'), b.cx, 0.025, b.cz, scene);
                    a.castShadow = false;
                    mapRect(b.cx, b.cz, b.w, b.d, '#cfd3dc', 'road');
                } else {
                    const green = b.kind === 'park' || b.kind === 'kampung' || b.kind === 'banglo';
                    const s = U.mesh(U.roundedBox(b.w, SLAB_H, b.d, 0.12), green ? U.groundMat('grass', 5) : U.groundMat('pave', 3), b.cx, SLAB_H / 2, b.cz, scene);
                    s.castShadow = false;
                    if (green) {
                        // paving border around grassy blocks
                        const edge = U.mesh(U.roundedBox(b.w, SLAB_H * 0.9, b.d, 0.12), U.groundMat('pave', 3), b.cx, SLAB_H * 0.45, b.cz, scene);
                        edge.castShadow = false;
                        s.scale.set((b.w - 3) / b.w, 1.04, (b.d - 3) / b.d);
                    }
                    slabs.push(b);
                    mapRect(b.cx, b.cz, b.w, b.d, green ? '#bfe6a6' : '#f6ecd6', 'block');
                }
            }

        const LK = {
            x: 0,
            z: 44,
            rx: 11,
            rz: 6.5
        };
        if (D === 'klcc') {
            // ---------- Twin Petro Towers ----------
            const starGeos = {};
            function starGeo(R, h) {
                const key = R.toFixed(2) + '_' + h.toFixed(2);
                if (starGeos[key])
                    return starGeos[key];
                const s = new THREE.Shape();
                const LOBE = [[-0.62, 0.77], [-0.38, 0.84], [-0.13, 0.875], [0.13, 0.875], [0.38, 0.84], [0.62, 0.77]];
                for (let i = 0; i < 8; i++) {
                    const a = i * Math.PI / 4;
                    i === 0 ? s.moveTo(Math.cos(a) * R, Math.sin(a) * R) : s.lineTo(Math.cos(a) * R, Math.sin(a) * R);
                    for (const [f,k] of LOBE) {
                        const b = a + Math.PI / 8 + f * Math.PI / 8;
                        s.lineTo(Math.cos(b) * R * k, Math.sin(b) * R * k);
                    }
                }
                s.closePath();
                const g = new THREE.ExtrudeGeometry(s,{
                    depth: h,
                    bevelEnabled: false
                });
                g.rotateX(-Math.PI / 2);
                return (starGeos[key] = g);
            }
            const S = 2.6
              , TZ = -6;
            const silver = U.M('#dfe4ea')
              , steel = U.M('#b7c0cb')
              , glass = U.M('#7fb3d1');
            const tiers = [[2.3, 9], [2.05, 3], [1.8, 2.5], [1.55, 2], [1.3, 1.5], [1.05, 1.0], [0.8, 1.0]];
            function tower(cx) {
                let y = SLAB_H;
                for (const [R0,h0] of tiers) {
                    const R = R0 * S
                      , h = h0 * S;
                    for (let k = 0; k < h - 0.01; k += 1.3) {
                        U.mesh(starGeo(R, 0.9), silver, cx, y + k, TZ, scene);
                        U.mesh(starGeo(R * 0.97, 0.4), glass, cx, y + k + 0.9, TZ, scene);
                    }
                    y += h;
                    U.mesh(starGeo(R * 1.02, 0.3), steel, cx, y - 0.15, TZ, scene);
                }
                // crown: drum, ring tiers, then the spire with its balls and rings
                U.mesh(U.cylGeo(0.55 * S, 0.7 * S, 1.0 * S, 16), silver, cx, y + 0.5 * S, TZ, scene);
                for (let k = 0; k < 5; k++) {
                    const ry = y + (1.05 + k * 0.42) * S
                      , rr = (0.55 - k * 0.07) * S;
                    const ring = U.mesh(new THREE.TorusGeometry(rr,0.05 * S,6,24), steel, cx, ry, TZ, scene);
                    ring.rotation.x = Math.PI / 2;
                    for (let q = 0; q < 8; q++) {
                        const a = q * Math.PI / 4;
                        U.mesh(U.cylGeo(0.025 * S, 0.025 * S, 0.42 * S, 5), silver, cx + Math.cos(a) * rr, ry + 0.21 * S, TZ + Math.sin(a) * rr, scene);
                    }
                }
                U.mesh(U.cylGeo(0.12 * S, 0.3 * S, 1.4 * S, 10), silver, cx, y + 3.6 * S, TZ, scene);
                U.mesh(U.sphereGeo(0.24 * S, 12), steel, cx, y + 4.35 * S, TZ, scene);
                U.mesh(U.cylGeo(0.035 * S, 0.08 * S, 3.6 * S, 8), steel, cx, y + 6.3 * S, TZ, scene);
                for (const [hy,hr] of [[5.2, 0.16], [6.0, 0.12], [6.8, 0.09]]) {
                    const t2 = U.mesh(new THREE.TorusGeometry(hr * S,0.025 * S,5,14), silver, cx, y + hy * S, TZ, scene);
                    t2.rotation.x = Math.PI / 2;
                }
                U.mesh(U.sphereGeo(0.15 * S, 10), U.M('#fff2c4'), cx, y + 8.15 * S, TZ, scene);
                circle(cx, TZ, 2.3 * S * 0.93, 90);
                mapShapes.push({
                    kind: 'tower',
                    x: cx,
                    z: TZ,
                    r: 2.3 * S,
                    color: '#b7c0cb'
                });
            }
            tower(-9.5);
            tower(9.5);
            const BY = SLAB_H + 10.6 * S;
            // double-deck skybridge (levels 41 & 42) with a pod in the middle
            for (const dy of [-0.32 * S, 0.32 * S]) {
                U.mesh(U.roundedBox(9.6, 0.55 * S, 1.0 * S, 0.4), steel, 0, BY + dy, TZ, scene);
                U.mesh(U.roundedBox(9.65, 0.22 * S, 1.04 * S, 0.15), glass, 0, BY + dy + 0.05, TZ, scene);
            }
            U.mesh(U.roundedBox(2.2, 1.3 * S, 1.3 * S, 0.5), silver, 0, BY, TZ, scene);
            for (const s of [-1, 1])
                for (const dz of [-0.8, 0.8]) {
                    U.between(new THREE.Vector3(s * 0.8,BY - 0.9,TZ + dz), new THREE.Vector3(s * 4.0,SLAB_H + 6.4 * S,TZ + dz), 0.22, steel, scene);
                }
            // Suria KLCC podium mall
            U.mesh(U.roundedBox(32, 7, 10, 1.2), U.M('#f6e8cc'), 0, SLAB_H + 3.5, 11, scene);
            U.mesh(U.roundedBox(32.2, 2.2, 10.2, 0.6), U.M('#86bcd6'), 0, SLAB_H + 3.2, 11, scene);
            U.mesh(U.roundedBox(33, 0.8, 11, 0.4), U.M('#d8c29b'), 0, SLAB_H + 7.1, 11, scene);
            U.mesh(U.roundedBox(8, 0.4, 3, 0.2), U.M('#e0473a'), 0, SLAB_H + 4.6, 17, scene);
            U.signMesh('SURIA KLCC', '#e0473a', '#fffaf0', 10, 2, scene, 0, SLAB_H + 5.6, 16.12);
            box(0, 11, 32, 10);
            mapRect(0, 11, 32, 10, '#f3c9a0');
            pois.klcc = {
                name: 'Twin Petro Towers',
                x: 0,
                z: 18,
                icon: 'tower',
                color: '#7f8ea3'
            };

            // ---------- KLCC Park ----------
            const rim = U.mesh(U.cylGeo(1, 1, 0.4, 40), U.M('#e2d6bd'), LK.x, SLAB_H, LK.z, scene);
            rim.scale.set(LK.rx + 0.8, 1, LK.rz + 0.8);
            const lakeMat = U.groundMat('water', 0.18);
            const lake = U.mesh(U.cylGeo(1, 1, 0.2, 40), lakeMat, LK.x, SLAB_H + 0.12, LK.z, scene);
            lake.scale.set(LK.rx, 1, LK.rz);
            lake.castShadow = false;
            updaters.push( (dt, t) => {
                lakeMat.map.offset.set(t * 0.03, t * 0.02);
            }
            );
            box(LK.x, LK.z, LK.rx * 1.7, LK.rz * 1.6, 0);
            mapShapes.push({
                kind: 'ellipse',
                x: LK.x,
                z: LK.z,
                rx: LK.rx,
                rz: LK.rz,
                color: '#7fd3e6'
            });
            const nozzles = [-6, -3, 0, 3, 6].map(dx => new THREE.Vector3(LK.x + dx,SLAB_H + 0.3,LK.z));
            const DROPS = 260;
            const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14,6,5),U.M('#e4f8ff'),DROPS);
            const dropInfo = Array.from({
                length: DROPS
            }, (_, i) => ({
                n: i % 5,
                ph: rnd(),
                ang: rnd() * Math.PI * 2,
                sp: 0.25 + rnd() * 0.3,
                h: (i % 5 === 2 ? 7 : 4.5) + rnd() * 0.8
            }));
            scene.add(drops);
            updaters.push( (dt, t) => {
                for (let i = 0; i < DROPS; i++) {
                    const d = dropInfo[i]
                      , n = nozzles[d.n]
                      , k = (t * d.sp + d.ph) % 1
                      , sp = k * 1.1;
                    dm.position.set(n.x + Math.cos(d.ang) * sp, n.y + 4 * d.h * k * (1 - k), n.z + Math.sin(d.ang) * sp);
                    dm.rotation.set(0, 0, 0);
                    const s = 1 - k * 0.5;
                    dm.scale.set(s, s, s);
                    dm.updateMatrix();
                    drops.setMatrixAt(i, dm.matrix);
                }
                dm.scale.set(1, 1, 1);
                drops.instanceMatrix.needsUpdate = true;
            }
            );
            pois.fountain = {
                name: 'KLCC Park fountain',
                x: 0,
                z: 35.5,
                icon: 'fountain',
                color: '#3fa0c2'
            };
        }

        // ======================= District 02: Bukit Bintang =======================
        const extras = {
            seats: [],
            stalls: [],
            screens: [],
            covers: []
        };
        // covers: roofs/bridges that keep the rain off [{x0,x1,z0,z1,y}]
        function bbCtx() {
            return {
                rnd,
                box,
                circle,
                mapRect,
                base: SLAB_H,
                poi: (id, p) => {
                    pois[id] = p;
                }
                ,
                clear: () => {}
            };
        }
        // animated LED screen (ads cycle), facing rotY
        function ledScreen(x, y, z, w, h, rotY, ads) {
            const c = document.createElement('canvas');
            c.width = 256;
            c.height = Math.round(256 * h / w);
            const g = c.getContext('2d');
            const tex = new THREE.CanvasTexture(c);
            const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({
                map: tex
            }));
            m.position.set(x, y, z);
            m.rotation.y = rotY;
            scene.add(m);
            m.userData.noBatch = true;
            const fr = U.mesh(U.roundedBox(w + 0.4, h + 0.4, 0.3, 0.08), U.M('#1b1f2a'), 0, 0, 0, null);
            fr.position.copy(m.position);
            fr.rotation.y = rotY;
            fr.translateZ(-0.18);
            scene.add(fr);
            let i = 0
              , t0 = 0;
            const draw = t => {
                const ad = ads[i % ads.length]
                  , W = c.width
                  , H = c.height
                  , k = (t * 0.6) % 1;
                g.fillStyle = ad[1];
                g.fillRect(0, 0, W, H);
                g.fillStyle = 'rgba(255,255,255,.12)';
                for (let s = 0; s < 6; s++)
                    g.fillRect(((s * 53 + t * 40) % (W + 60)) - 60, 0, 22, H);
                g.fillStyle = ad[2];
                g.font = `700 ${Math.round(H * 0.32)}px Fredoka, sans-serif`;
                g.textAlign = 'center';
                g.textBaseline = 'middle';
                g.fillText(ad[0], W / 2, H * 0.42);
                g.font = `600 ${Math.round(H * 0.14)}px Nunito, sans-serif`;
                g.fillText(ad[3], W / 2, H * 0.75);
                g.fillStyle = 'rgba(0,0,0,.25)';
                for (let yy = 0; yy < H; yy += 3)
                    g.fillRect(0, yy, W, 1);
                tex.needsUpdate = true;
            }
            ;
            draw(0);
            updaters.push( (dt, t) => {
                t0 += dt;
                if (t0 > 0.25) {
                    t0 = 0;
                    if (Math.floor(t / 5) !== i)
                        i = Math.floor(t / 5);
                    draw(t);
                }
            }
            );
            extras.screens.push(m);
        }
        function buildBukitBintang() {
            const BLDb = MGC.buildings
              , c2 = bbCtx();
            // ---------- Jalan Alor food street (centre block): shophouse rows either side of a pedestrian street ----------
            const DD = 9
              , LEN = 30;
            BLDb.shophouseRow(scene, {
                x: -4 - DD / 2,
                z: 0,
                len: LEN,
                depth: DD,
                rot: Math.PI / 2
            }, c2);
            BLDb.shophouseRow(scene, {
                x: 4 + DD / 2,
                z: 0,
                len: LEN,
                depth: DD,
                rot: -Math.PI / 2
            }, c2);
            const alorBlock = blocks.find(b => b.kind === 'alor');
            alorBlock.noTreeZ = true;
            // street surface: Jalan Alor is an ordinary asphalt road that the restaurants fill with tables every evening
            const st = U.mesh(new THREE.BoxGeometry(8,0.04,36), U.groundMat('pave', 3), 0, SLAB_H + 0.02, 0, scene);
            st.material = st.material.clone();
            st.material.color = new THREE.Color('#9c968c');
            st.castShadow = false;
            for (const sx of [-1, 1]) {
                U.mesh(new THREE.BoxGeometry(0.12,0.05,34), U.M('#f5c542'), sx * 3.55, SLAB_H + 0.03, 0, scene);
                // yellow kerb line
                U.mesh(new THREE.BoxGeometry(0.42,0.05,34), U.M('#5c5953'), sx * 3.82, SLAB_H + 0.03, 0, scene);
                // monsoon drain grating
                for (let z = -16.5; z <= 16.5; z += 0.6)
                    U.mesh(new THREE.BoxGeometry(0.4,0.06,0.05), U.M('#3d3b37'), sx * 3.82, SLAB_H + 0.035, z, scene);
            }
            mapRect(0, 0, 8, 36, '#f2c9a6', 'road');
            // gateway arches at both ends
            for (const az of [-17.2, 17.2]) {
                for (const ax of [-4.4, 4.4]) {
                    U.mesh(U.cylGeo(0.22, 0.25, 4.4, 10), U.M('#b3121b'), ax, SLAB_H + 2.2, az, scene);
                    circle(ax, az, 0.35, 5);
                }
                U.mesh(U.roundedBox(9.6, 0.5, 0.5, 0.15), U.M('#b3121b'), 0, SLAB_H + 4.6, az, scene);
                // kept low: the monorail beam passes over this end (bottom at ~5.9 m)
                U.mesh(U.roundedBox(10.4, 0.25, 1.0, 0.1), U.M('#f5c542'), 0, SLAB_H + 4.95, az, scene);
                U.signMesh('JALAN ALOR', '#b3121b', '#f5c542', 5.2, 1.0, scene, 0, SLAB_H + 3.8, az + (az < 0 ? -0.27 : 0.27), az < 0 ? Math.PI : 0);
            }
            // strings of red lanterns over the street (they glow at night: MeshBasic)
            const lanternM = new THREE.MeshBasicMaterial({
                color: '#e0302a'
            })
              , capM = U.M('#f5c542')
              , tassel = U.M('#f5c542');
            for (let z = -13; z <= 13; z += 6.5) {
                U.mesh(U.cylGeo(0.015, 0.015, 8.2, 4), U.M('#2c2620'), 0, SLAB_H + 5.3, z, scene).rotation.z = Math.PI / 2;
                for (let x = -3; x <= 3; x += 2) {
                    const ly = SLAB_H + 5.0 - Math.cos(x / 3) * 0.12;
                    const l = U.mesh(U.sphereGeo(0.17, 10), lanternM, x, ly, z, scene);
                    l.scale.y = 1.2;
                    U.mesh(U.cylGeo(0.07, 0.07, 0.05, 8), capM, x, ly + 0.2, z, scene);
                    U.mesh(U.cylGeo(0.07, 0.07, 0.05, 8), capM, x, ly - 0.2, z, scene);
                    U.mesh(U.cylGeo(0.012, 0.03, 0.22, 5), tassel, x, ly - 0.34, z, scene);
                }
            }
            // big retractable restaurant awnings along both shop fronts, striped canvas, with fluorescent tubes underneath
            const stripeTex = (a, b) => {
                const c = document.createElement('canvas');
                c.width = 64;
                c.height = 8;
                const x = c.getContext('2d');
                x.fillStyle = a;
                x.fillRect(0, 0, 64, 8);
                x.fillStyle = b;
                for (let i = 0; i < 64; i += 16)
                    x.fillRect(i, 0, 8, 8);
                const t = new THREE.CanvasTexture(c);
                t.wrapS = THREE.RepeatWrapping;
                return t;
            }
            ;
            const AWN = [['#c8202a', '#fff6e8'], ['#2f7d4f', '#fff6e8'], ['#e88a1a', '#fff6e8'], ['#1d5fa8', '#fff6e8'], ['#c8202a', '#f5c542']];
            const tubeM = new THREE.MeshBasicMaterial({
                color: '#f4fbff'
            });
            for (const sx of [-1, 1])
                for (let k = 0; k < 7; k++) {
                    const z = -13.5 + k * 4.5
                      , [ca,cb] = AWN[(k + (sx > 0 ? 2 : 0)) % AWN.length];
                    const t = stripeTex(ca, cb);
                    t.repeat.set(4.2 / 1.2, 1);
                    const aw = new THREE.Mesh(new THREE.BoxGeometry(1.5,0.05,4.2),new THREE.MeshToonMaterial({
                        color: '#ffffff',
                        map: t,
                        gradientMap: U.grad
                    }));
                    aw.position.set(sx * 3.3, SLAB_H + 3.35, z);
                    aw.rotation.z = sx * 0.22;
                    scene.add(aw);
                    const t2 = stripeTex(ca, cb);
                    t2.repeat.set(4.2 / 1.2, 1);
                    const val = new THREE.Mesh(new THREE.BoxGeometry(0.04,0.32,4.2),new THREE.MeshToonMaterial({
                        color: '#ffffff',
                        map: t2,
                        gradientMap: U.grad
                    }));
                    val.position.set(sx * 2.58, SLAB_H + 3.03, z);
                    scene.add(val);
                    // scalloped valance
                    U.mesh(U.cylGeo(0.035, 0.035, 1.2, 6), tubeM, sx * 3.5, SLAB_H + 3.12, z, scene).rotation.x = Math.PI / 2;
                }
            // restaurant signboards sticking out from the shophouse pillars (seen from both ends of the street)
            const BOARDS = [['SOON KEE', '#b3121b', '#ffe9a8'], ['TONG SHIN', '#1d3d8f', '#ffffff'], ['AH FOOK', '#f5c542', '#7a1414'], ['HONG KEE', '#2c2620', '#ffb347'], ['KAM LOK', '#2f7d4f', '#ffffff'], ['MENG KEE', '#b3121b', '#ffffff']];
            BOARDS.forEach( ([t,bg,fg], k) => {
                const sx = k % 2 ? 1 : -1
                  , z = -14 + k * 5.4;
                for (const ry of [0, Math.PI])
                    U.signMesh(t, bg, fg, 1.9, 0.5, scene, sx * 3.0, SLAB_H + 4.35, z + (ry ? -0.03 : 0.03), ry);
                U.mesh(U.cylGeo(0.025, 0.025, 1.9, 4), U.M('#2c2620'), sx * 3.0, SLAB_H + 4.63, z, scene).rotation.z = Math.PI / 2;
            }
            );
            // price / menu board helper: a white board with a coloured title and a few lines
            const menuBoard = (title, lines, col, w, h, parent, x, y, z, ry) => {
                const c = document.createElement('canvas');
                c.width = 256;
                c.height = Math.round(256 * h / w);
                const g2 = c.getContext('2d');
                g2.fillStyle = '#fffaf0';
                g2.fillRect(0, 0, c.width, c.height);
                g2.fillStyle = col;
                g2.fillRect(0, 0, c.width, 44);
                g2.fillStyle = '#ffffff';
                g2.font = '700 26px "Baloo 2", sans-serif';
                g2.textAlign = 'center';
                g2.fillText(title, 128, 32);
                g2.font = '700 21px "Baloo 2", sans-serif';
                lines.forEach( (l, i) => {
                    g2.fillStyle = i % 2 ? '#2c2620' : '#7a1414';
                    g2.fillText(l, 128, 74 + i * 28);
                }
                );
                g2.strokeStyle = '#2c2620';
                g2.lineWidth = 6;
                g2.strokeRect(3, 3, c.width - 6, c.height - 6);
                const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({
                    map: new THREE.CanvasTexture(c)
                }));
                m.position.set(x, y, z);
                m.rotation.y = ry || 0;
                parent.add(m);
                return m;
            }
            ;
            const lpg = (x, z, parent) => {
                solid(U.mesh(U.cylGeo(0.16, 0.16, 0.55, 10), U.M('#e8742a'), x, 0.3, z, parent));
                U.mesh(U.cylGeo(0.06, 0.08, 0.1, 8), U.M('#7a7f87'), x, 0.62, z, parent);
            }
            ;
            // hawker stalls at the shop fronts, each with its own menu
            const STALLS = [{
                id: 'wings',
                name: 'Wang Ah Wah · Chicken Wings',
                x: -3.0,
                z: -11,
                col: '#e0473a',
                sign: 'WANG AH WAH'
            }, {
                id: 'satay',
                name: 'Satay Kajang Hj. Samsuri',
                x: 3.0,
                z: -7,
                col: '#f08a3c',
                sign: 'SATAY'
            }, {
                id: 'seafood',
                name: 'Char Kuey Teow & Seafood',
                x: -3.0,
                z: 2,
                col: '#3d7fd1',
                sign: 'CKT · SEAFOOD'
            }, {
                id: 'durian',
                name: 'Durian Raja Musang King',
                x: 3.0,
                z: 6,
                col: '#7ea83a',
                sign: 'DURIAN RAJA'
            }, {
                id: 'abc',
                name: 'ABC & Cendol Pak Mat',
                x: -3.0,
                z: 11,
                col: '#d0688a',
                sign: 'ABC · CENDOL'
            }, ];
            const steel = U.M('#c9ced6')
              , pole = U.M('#7a7f87');
            STALLS.forEach(sl => {
                const face = sl.x < 0 ? Math.PI / 2 : -Math.PI / 2;
                // facing the middle of the street
                const g = new THREE.Group();
                g.position.set(sl.x, SLAB_H, sl.z);
                g.rotation.y = face;
                scene.add(g);
                if (sl.id === 'durian') {
                    // a roadside durian stall: blue tarp on poles, a wooden table piled high, stacked plastic crates,
                    // durians hanging from the frame, a hand-written price board, an opened durian to try and plastic stools
                    for (const [px,pz] of [[-1.6, -0.9], [1.6, -0.9], [-1.6, 0.9], [1.6, 0.9]])
                        U.mesh(U.cylGeo(0.04, 0.04, 2.6, 6), pole, px, 1.3, pz, g);
                    const tarp = U.mesh(new THREE.BoxGeometry(3.6,0.05,2.3), U.M('#2f6fd1'), 0, 2.62, 0, g);
                    tarp.rotation.x = -0.12;
                    U.mesh(new THREE.BoxGeometry(3.6,0.3,0.04), U.M('#2f6fd1'), 0, 2.6, 1.15, g);
                    U.mesh(U.cylGeo(0.03, 0.03, 3.3, 5), pole, 0, 2.3, 0.9, g).rotation.z = Math.PI / 2;
                    U.mesh(U.cylGeo(0.03, 0.03, 1.4, 6), tubeM, 0, 2.45, 0, g).rotation.z = Math.PI / 2;
                    // table with a pyramid of durians
                    U.mesh(U.roundedBox(2.2, 0.08, 1.0, 0.02), U.M('#a0703a'), -0.3, 0.78, -0.2, g);
                    for (const [lx,lz] of [[-1.3, -0.6], [0.7, -0.6], [-1.3, 0.2], [0.7, 0.2]])
                        U.mesh(new THREE.BoxGeometry(0.07,0.76,0.07), U.M('#7a5028'), lx, 0.38, lz, g);
                    let n = 0;
                    for (let row = 0; row < 3; row++)
                        for (let i = 0; i < 5 - row; i++)
                            for (let j = 0; j < 2 - (row > 1 ? 1 : 0); j++) {
                                U.durian(0.16 + (n++ % 3) * 0.015, g, -1.1 + row * 0.18 + i * 0.36, 0.98 + row * 0.27, -0.42 + j * 0.36 + row * 0.1, {
                                    spikes: 18,
                                    col: ['#8c9a34', '#7d8c2e', '#9aa63c'][n % 3]
                                }).rotation.set(n, n * 2, 0);
                            }
                    // stacked red & blue crates with more durians
                    for (const [cx,cy,cc] of [[1.25, 0.18, '#d0302a'], [1.25, 0.54, '#2f6fd1'], [1.25, 0.9, '#d0302a']])
                        U.mesh(U.roundedBox(0.6, 0.34, 0.5, 0.03), U.M(cc), cx, cy, -0.35, g);
                    for (let k = 0; k < 3; k++)
                        U.durian(0.15, g, 1.1 + (k % 2) * 0.28, 1.2, -0.45 + k * 0.12, {
                            spikes: 18
                        });
                    for (let k = 0; k < 4; k++)
                        U.durian(0.15, g, -1.3 + k * 0.32, 0.17, 0.55, {
                            spikes: 18,
                            col: '#7d8c2e'
                        });
                    // a row on the ground
                    // durians hanging on raffia string from the front bar
                    for (let k = 0; k < 5; k++) {
                        const hx = -1.3 + k * 0.65
                          , hy = 1.72 - (k % 2) * 0.18;
                        U.mesh(U.cylGeo(0.008, 0.008, 2.3 - hy - 0.2, 3), U.M('#e8742a'), hx, (2.3 + hy + 0.2) / 2, 0.9, g);
                        U.durian(0.15, g, hx, hy, 0.9, {
                            spikes: 18
                        });
                    }
                    // tasting table: an opened durian, plastic gloves, two stools
                    solid(U.mesh(U.roundedBox(0.7, 0.05, 0.6, 0.02), U.M('#f2f2ee'), -0.9, 0.6, 0.6 + 0.6, g));
                    U.mesh(U.cylGeo(0.04, 0.04, 0.58, 6), steel, -0.9, 0.3, 1.2, g);
                    U.durian(0.17, g, -0.95, 0.66, 1.15, {
                        open: true
                    });
                    U.mesh(U.roundedBox(0.16, 0.07, 0.1, 0.02), U.M('#9fd3f0'), -0.65, 0.66, 1.3, g);
                    for (const ox of [-1.4, -0.4]) {
                        solid(U.mesh(U.cylGeo(0.17, 0.14, 0.06, 10), U.M('#2f6fd1'), ox, 0.42, 1.2, g));
                        U.mesh(U.cylGeo(0.14, 0.18, 0.4, 8), U.M('#2f6fd1'), ox, 0.2, 1.2, g);
                    }
                    menuBoard('HARGA HARI INI', ['Musang King RM 68/kg', 'Black Thorn RM 88/kg', 'D24 Sultan RM 35/kg', 'Kampung RM 15/kg', 'Boleh rasa dulu!'], '#2f7d4f', 1.1, 1.2, g, 0.25, 1.95, -0.8, 0);
                    U.signMesh(sl.sign, sl.col, '#ffffff', 2.6, 0.45, g, 0, 2.95, 1.18);
                    U.signMesh('DILARANG BAWA DURIAN KE HOTEL :)', '#ffffff', '#b3121b', 1.5, 0.2, g, 1.25, 1.35, -0.09);
                    box(sl.x, sl.z, 2.0, 3.4, 2);
                } else {
                    // a stainless hawker cart under its own coloured canopy
                    U.mesh(U.roundedBox(2.4, 1.0, 1.0, 0.08), steel, 0, 0.5, 0, g);
                    U.mesh(U.roundedBox(2.5, 0.08, 1.1, 0.03), U.M('#e9e2d0'), 0, 1.04, 0, g);
                    U.mesh(new THREE.BoxGeometry(2.3,0.5,0.04), new THREE.MeshToonMaterial({
                        color: '#dff0f8',
                        gradientMap: U.grad,
                        transparent: true,
                        opacity: 0.5
                    }), 0, 1.33, 0.48, g);
                    // glass display front
                    for (const sx of [-1.1, 1.1])
                        U.mesh(U.cylGeo(0.04, 0.04, 1.6, 6), pole, sx, 1.85, -0.4, g);
                    U.mesh(U.roundedBox(2.8, 0.12, 1.6, 0.05), U.M(sl.col), 0, 2.65, 0.1, g);
                    U.mesh(U.cylGeo(0.03, 0.03, 2.0, 6), tubeM, 0, 2.55, 0.1, g).rotation.z = Math.PI / 2;
                    U.signMesh(sl.sign, sl.col, '#ffffff', 2.4, 0.42, g, 0, 2.3, 0.62);
                    if (sl.id === 'satay' || sl.id === 'wings') {
                        // long charcoal grill with glowing coals and skewers / wings on the wire mesh
                        U.mesh(U.roundedBox(1.9, 0.22, 0.45, 0.03), U.M('#3a3330'), 0, 1.15, -0.15, g);
                        U.mesh(new THREE.BoxGeometry(1.75,0.03,0.34), new THREE.MeshBasicMaterial({
                            color: '#ff7a2a'
                        }), 0, 1.25, -0.15, g);
                        if (sl.id === 'satay')
                            for (let k = 0; k < 12; k++) {
                                const s2 = U.mesh(U.cylGeo(0.012, 0.012, 0.55, 4), U.M('#d9b07a'), -0.8 + k * 0.145, 1.3, -0.15, g);
                                s2.rotation.x = Math.PI / 2;
                                for (let m = 0; m < 3; m++)
                                    U.mesh(U.sphereGeo(0.04, 6), U.M('#9a4a1e'), -0.8 + k * 0.145, 1.31, -0.25 + m * 0.08, g);
                            }
                        else
                            for (let k = 0; k < 10; k++) {
                                const w2 = U.mesh(U.sphereGeo(0.07, 7), U.M(k % 2 ? '#b8541e' : '#8a3a14'), -0.75 + k * 0.17, 1.3, -0.15 + (k % 2) * 0.08, g);
                                w2.scale.set(1.4, 0.6, 0.9);
                            }
                        lpg(-1.5, -0.5, g);
                        menuBoard(sl.id === 'satay' ? 'SATAY' : 'BBQ WINGS', sl.id === 'satay' ? ['Ayam 10 cucuk RM 12', 'Daging RM 14', 'Kuah kacang +'] : ['Wings 1 pc RM 3.50', 'Sotong bakar RM 15', 'Nasi + chili'], sl.col, 0.9, 0.9, g, 0.75, 1.95, -0.42, 0);
                    } else if (sl.id === 'seafood') {
                        // wok station, LPG tank, iced seafood display and a live fish tank beside the cart
                        U.mesh(new THREE.SphereGeometry(0.32,12,6,0,Math.PI * 2,Math.PI / 2,Math.PI / 2), U.M('#2c2620'), -0.6, 1.4, -0.1, g);
                        U.mesh(U.cylGeo(0.02, 0.02, 0.4, 4), U.M('#6b4a2a'), -0.15, 1.38, -0.1, g).rotation.z = Math.PI / 2;
                        U.mesh(U.roundedBox(1.1, 0.08, 0.6, 0.02), U.M('#f4fbff'), 0.55, 1.12, 0, g);
                        // crushed ice tray
                        for (let k = 0; k < 4; k++) {
                            const f = U.mesh(U.sphereGeo(0.07, 8), U.M('#9fb0bd'), 0.25 + k * 0.2, 1.19, -0.1 + (k % 2) * 0.18, g);
                            f.scale.set(2.4, 0.5, 0.8);
                        }
                        for (let k = 0; k < 5; k++) {
                            const pr = U.mesh(U.sphereGeo(0.04, 6), U.M('#f07a5a'), 0.3 + k * 0.17, 1.18, 0.18, g);
                            pr.scale.set(1.8, 0.8, 0.8);
                        }
                        lpg(-1.5, -0.4, g);
                        const tank = new THREE.Mesh(new THREE.BoxGeometry(0.9,0.8,0.55),new THREE.MeshToonMaterial({
                            color: '#7cc8ef',
                            gradientMap: U.grad,
                            transparent: true,
                            opacity: 0.55
                        }));
                        tank.position.set(1.85, 0.75, -0.1);
                        g.add(tank);
                        U.mesh(new THREE.BoxGeometry(0.95,0.35,0.6), U.M('#3a3f4b'), 1.85, 0.17, -0.1, g);
                        for (let k = 0; k < 4; k++) {
                            const f = U.mesh(U.sphereGeo(0.06, 7), U.M(['#f08a3c', '#d0302a', '#9fb0bd', '#f5c542'][k]), 1.6 + k * 0.17, 0.6 + (k % 2) * 0.25, -0.1, g);
                            f.scale.set(1.8, 0.8, 0.6);
                        }
                        const crab = U.mesh(U.sphereGeo(0.08, 8), U.M('#c8402a'), 1.95, 0.43, 0.0, g);
                        crab.scale.set(1.4, 0.5, 1);
                        box(sl.x, sl.z + (sl.x < 0 ? -1.85 : 1.85), 1.0, 1.0, 1.2);
                    } else {
                        // ABC: shaved-ice machine and bowls of colourful ais kacang
                        U.mesh(U.roundedBox(0.35, 0.55, 0.35, 0.05), U.M('#e0473a'), -0.8, 1.35, -0.15, g);
                        U.mesh(U.cylGeo(0.12, 0.12, 0.08, 10), steel, -0.8, 1.68, -0.15, g);
                        for (let k = 0; k < 4; k++) {
                            U.mesh(U.cylGeo(0.13, 0.09, 0.12, 10), U.M('#f4fbff'), -0.2 + k * 0.33, 1.14, 0, g);
                            const ice = U.mesh(U.sphereGeo(0.12, 8), U.M(['#e0473a', '#ffd34d', '#3fa66a', '#f2a0b5'][k]), -0.2 + k * 0.33, 1.24, 0, g);
                            ice.scale.y = 0.9;
                        }
                        menuBoard('AIS KACANG', ['ABC Special RM 6', 'Cendol RM 5', 'Air tebu RM 4'], sl.col, 0.9, 0.9, g, 0.75, 1.95, -0.42, 0);
                    }
                    box(sl.x, sl.z, 1.2, 2.6, 2);
                }
                const fx = sl.x + (sl.x < 0 ? 1.2 : -1.6);
                pois['stall_' + sl.id] = {
                    name: sl.name,
                    x: fx,
                    z: sl.z,
                    icon: sl.id === 'abc' ? 'cup' : 'bowl',
                    color: sl.col,
                    r: 1.6,
                    stall: sl.id
                };
                extras.stalls.push({
                    id: sl.id,
                    name: sl.name,
                    x: sl.x,
                    z: sl.z,
                    smoke: sl.id === 'satay' || sl.id === 'wings'
                });
            }
            );
            // grill smoke drifting up from the satay & wings stalls
            const puffs = [];
            for (const sl of extras.stalls.filter(q => q.smoke))
                for (let k = 0; k < 6; k++) {
                    const p = new THREE.Mesh(U.sphereGeo(0.25, 8),new THREE.MeshToonMaterial({
                        color: '#d9d4c7',
                        gradientMap: U.grad,
                        transparent: true,
                        opacity: 0.5
                    }));
                    p.userData.noBatch = true;
                    realScene.add(p);
                    puffs.push({
                        p,
                        x: sl.x,
                        z: sl.z,
                        ph: k / 6
                    });
                }
            updaters.push( (dt, t) => {
                for (const q of puffs) {
                    const k = (t * 0.35 + q.ph) % 1;
                    q.p.position.set(q.x + Math.sin(t + q.ph * 9) * 0.3 * k, SLAB_H + 1.4 + k * 3, q.z);
                    q.p.scale.setScalar(0.6 + k * 1.6);
                    q.p.material.opacity = 0.45 * (1 - k);
                }
            }
            );
            // plastic tables and stools down the middle of the road, plus extra tables against the shop fronts (sit with E)
            const STOOL = ['#e0473a', '#2f6fd1', '#e0473a', '#f2a0b5'];
            const alorTable = (tx, z, k) => {
                const top = k % 3 === 2 ? '#e9edf2' : '#f5c542';
                U.mesh(U.roundedBox(1.0, 0.06, 1.0, 0.03), U.M(top), tx, SLAB_H + 0.74, z, scene);
                for (const [lx,lz] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]])
                    U.mesh(U.cylGeo(0.03, 0.03, 0.72, 5), U.M(top === '#f5c542' ? '#e0b030' : '#c9ced6'), tx + lx, SLAB_H + 0.37, z + lz, scene);
                for (const [ox,oz,cc] of [[0.25, 0.2, '#c98a4a'], [-0.2, -0.25, '#f2a0b5'], [0.22, -0.22, '#ffffff']])
                    U.mesh(U.cylGeo(0.07, 0.05, 0.1, 8), U.M(k % 2 && cc === '#f2a0b5' ? '#ffd34d' : cc), tx + ox, SLAB_H + 0.82, z + oz, scene);
                U.mesh(U.cylGeo(0.06, 0.06, 0.16, 8), U.M('#d9e8f0'), tx - 0.25, SLAB_H + 0.85, z + 0.25, scene);
                // a jug of teh ais
                circle(tx, z, 0.55, 1);
                for (const sx of [-0.85, 0.85]) {
                    const sc = U.M(STOOL[(k + (sx > 0 ? 1 : 0)) % STOOL.length]);
                    circle(tx + sx, z, 0.2, 0.5);
                    U.mesh(U.cylGeo(0.2, 0.17, 0.08, 10), sc, tx + sx, SLAB_H + 0.44, z, scene);
                    for (let q = 0; q < 4; q++) {
                        const a = q * Math.PI / 2 + 0.6;
                        U.mesh(U.cylGeo(0.025, 0.035, 0.42, 5), sc, tx + sx + Math.cos(a) * 0.14, SLAB_H + 0.21, z + Math.sin(a) * 0.14, scene);
                    }
                    extras.seats.push({
                        x: tx + sx,
                        z,
                        y: SLAB_H,
                        yaw: sx < 0 ? Math.PI / 2 : -Math.PI / 2,
                        alor: true
                    });
                }
            }
            ;
            let tk = 0;
            for (let z = -13.5; z <= 13.5; z += 3.9)
                alorTable(0, z, tk++);
            for (const z of [-6.5, 6.8])
                alorTable(-2.35, z, tk++);
            for (const z of [-12.5, -0.8, 12])
                alorTable(2.35, z, tk++);
            // clutter: blue water drums, stacked spare stools, a rubbish bin
            for (const [x,z] of [[-3.55, -15.2], [3.55, 15.2], [3.55, -3.4]]) {
                U.mesh(U.cylGeo(0.26, 0.26, 0.75, 10), U.M('#2f6fd1'), x, SLAB_H + 0.38, z, scene);
                circle(x, z, 0.3, 1);
            }
            for (const [x,z] of [[-3.55, 14.6], [3.55, 9.6]])
                circle(x, z, 0.2, 0.9);
            for (const [x,z] of [[-3.55, 14.6], [3.55, 9.6]])
                for (let k = 0; k < 5; k++)
                    U.mesh(U.cylGeo(0.2, 0.17, 0.08, 10), U.M('#e0473a'), x, SLAB_H + 0.44 + k * 0.09, z, scene);
            pois.alor = {
                name: 'Jalan Alor food street',
                x: 0,
                z: 0,
                icon: 'bowl',
                color: '#b3121b',
                r: 6,
                hidden: true
            };

            // ---------- Lot 10 (west) & Starhill (east) on the block north of Jalan Alor ----------
            const LB = blocks.find(b => b.kind === 'lot10')
              , lz = LB.cz;
            // Lot 10: green ribbed facade, the giant vertical LOT 10 sign at its corner
            const lot = U.facadeBox(16, 20, 22, '#3f8a6a', '#b8e3d0', '#2c5a46');
            lot.position.set(-9, SLAB_H + 10, lz);
            scene.add(lot);
            for (let k = 0; k < 9; k++)
                U.mesh(new THREE.BoxGeometry(0.25,20,0.3), U.M('#2f6a50'), -16.6 + k * 1.9, SLAB_H + 10, lz - 11.1, scene);
            U.mesh(U.roundedBox(1.6, 12, 1.6, 0.2), U.M('#1b1f2a'), -1.4, SLAB_H + 12, lz - 10.6, scene);
            U.signMesh('LOT 10', '#1b1f2a', '#6fe3a6', 1.4, 7.5, scene, -1.4, SLAB_H + 12.5, lz - 11.45, Math.PI);
            U.mesh(U.roundedBox(8, 0.35, 2.6, 0.1), U.M('#2c5a46'), -9, SLAB_H + 3.6, lz - 12.1, scene);
            box(-9, lz, 16, 22);
            mapRect(-9, lz, 16, 22, '#a8dcc0');
            pois.lot10 = {
                name: 'Lot 10',
                x: -9,
                z: lz - 12.6,
                icon: 'bag',
                color: '#2c5a46'
            };
            // Starhill: gold vertical fins
            const sh = U.facadeBox(16, 16, 22, '#e9d8b0', '#ffe9b8', '#8a6a2f');
            sh.position.set(9, SLAB_H + 8, lz);
            scene.add(sh);
            for (let k = 0; k < 14; k++)
                solid(U.mesh(new THREE.BoxGeometry(0.18,16,0.6), U.M('#c9a24b'), 1.5 + k * 1.1, SLAB_H + 8, lz - 11.2, scene));
            U.signMesh('STARHILL', '#2c2620', '#e6c46a', 7, 1.2, scene, 9, SLAB_H + 13.5, lz - 11.55, Math.PI);
            box(9, lz, 16, 22);
            mapRect(9, lz, 16, 22, '#f0e0b8');
            pois.starhill = {
                name: 'Starhill Gallery',
                x: 9,
                z: lz - 12.6,
                icon: 'bag',
                color: '#8a6a2f'
            };
            // the famous Bukit Bintang junction screens
            ledScreen(-9, SLAB_H + 15, lz - 11.25, 9, 5, Math.PI, [['JOM SHOPPING!', '#e0473a', '#ffd34d', 'Sale 70% · Lot 10'], ['PERDUO MYVVI 2027', '#1d3d8f', '#ffffff', 'Drive Malaysian'], ['Grob', '#00b14f', '#ffffff', 'Makan sampai depan pintu'], ['KONSERT MALAM NI', '#2c1b4a', '#ff4fd8', 'Bukit Jalil · 8 PM']]);
            ledScreen(17.6, SLAB_H + 9, lz - 6, 8, 4.5, Math.PI / 2, [['TEALUV', '#5f259f', '#ffffff', 'Brown sugar boba RM 11.90'], ['SELCOM 5G', '#3d7fd1', '#ffffff', 'Laju gila, murah gila'], ['MAYBENK', '#ffc72c', '#2c2620', 'Pinjaman rumah 3.9%']]);

            // ---------- Changkat (shophouse block west of Lot 10): neon signs + party lights ----------
            const CB = blocks.find(b => b.shops);
            if (CB) {
                const fz = CB.z0 + 1.55;
                const neon = [['BAR', '#ff4fd8'], ['LIVE MUSIC', '#3df0ff'], ['ROOFTOP 23', '#ffd34d'], ['HAPPY HOUR', '#6fe3a6']];
                neon.forEach( ([t,cc], k) => U.signMesh(t, '#120a1f', cc, 3.2, 0.55, scene, CB.cx - 10 + k * 6.6, SLAB_H + 5.6, fz - 0.06, Math.PI));
                const bulbs = [new THREE.MeshBasicMaterial({
                    color: '#ffd34d'
                }), new THREE.MeshBasicMaterial({
                    color: '#ff4fd8'
                }), new THREE.MeshBasicMaterial({
                    color: '#3df0ff'
                })];
                for (let x = CB.x0 + 1; x < CB.x1 - 1; x += 0.9)
                    U.mesh(U.sphereGeo(0.08, 6), bulbs[Math.floor(x) % 3], x, SLAB_H + 3.9 + Math.sin(x * 0.7) * 0.15, fz - 0.4, scene);
                U.signMesh('CHANGKAT BUKIT BINTANG', '#2f7d4f', '#ffffff', 5, 0.55, scene, CB.x1 - 1.2, SLAB_H + 2.6, CB.z0 + 0.6, Math.PI);
                solid(U.mesh(U.cylGeo(0.06, 0.06, 2.6, 6), U.M('#7a7f87'), CB.x1 - 1.2, SLAB_H + 1.3, CB.z0 + 0.7, scene));
                // the street itself, for "Walk along Changkat" (Changkat Nights quest) and its GPS: on the pavement in front of the row,
                // wide enough that anywhere along it counts. Hidden: no map badge (Zooq Club already marks the street)
                pois.changkat = {
                    name: 'Changkat Bukit Bintang',
                    x: CB.cx,
                    z: CB.z0 - 1.6,
                    r: Math.max(6, (CB.x1 - CB.x0) / 2 - 2),
                    hidden: true
                };
            }
        }

        // ======================= Monorail (both districts) =======================
        function buildMonorail(M) {
            // Modelled on the KL Monorail: a concrete straddle beam on single hammerhead piers, an elevated station with side
            // platforms either side of the beam under a curved roof, and a 4-car Scomi SUTRA-style train (white, line-8 light green band).
            const R = M.road
              , sx = M.sx
              , side = M.side;
            const H = 7.4;
            // beam top
            const conc = U.M('#d9d4c7')
              , concD = U.M('#b9b3a6')
              , dark = U.M('#3a3f4b')
              , green = U.M('#7cc242')
              , white = U.M('#fbfbf7');
            const glassM = new THREE.MeshToonMaterial({
                color: '#cfe8f5',
                gradientMap: U.grad,
                transparent: true,
                opacity: 0.45
            });
            // guideway: 0.85 m wide x 1.5 m deep beam, with a darker running-surface strip on top
            // the beam carries on past the old square, out to just before the ring road on each side
            const BX0 = -(COAST.at(-200, R) - 24)
              , BX1 = COAST.at(200, R) - 24
              , BL = BX1 - BX0
              , BC = (BX0 + BX1) / 2;
            U.mesh(new THREE.BoxGeometry(BL,1.5,0.85), conc, BC, H - 0.75, R, scene);
            U.mesh(new THREE.BoxGeometry(BL,0.06,0.86), concD, BC, H + 0.02, R, scene);
            for (const ex of [BX0, BX1]) {
                U.mesh(U.roundedBox(1.2, H - 1.2, 1.2, 0.12), conc, ex - Math.sign(ex) * 0.6, (H - 1.2) / 2, R, scene);
                U.mesh(new THREE.BoxGeometry(0.9,1.1,0.9), U.M('#e0473a'), ex, H + 0.55, R, scene);
            }
            // end-of-line piers with red buffers
            extras.covers.push({
                x0: BX0,
                x1: BX1,
                z0: R - 0.55,
                z1: R + 0.55,
                y: H
            });
            // the guideway beam
            // overhead pieces the third-person camera must not pass through (it pulls in below them instead of filling the screen with concrete)
            const camBoxes = extras.camBoxes || (extras.camBoxes = []);
            camBoxes.push({
                x0: BX0 - 1,
                x1: BX1 + 1,
                z0: R - 1.7,
                z1: R + 1.7,
                y0: H - 1.6,
                y1: H + 3.3
            });
            // beam + the train riding on it
            // hammerhead piers in the median (none in junctions, none under the station)
            for (let x = Math.ceil((BX0 + 4) / 12) * 12 - 8; x <= BX1 - 4; x += 12) {
                if (ROADS.some(r => Math.abs(x - r) < 10) || Math.abs(x - sx) < 12)
                    continue;
                U.mesh(U.roundedBox(0.95, H - 1.9, 0.95, 0.12), conc, x, (H - 1.9) / 2, R, scene);
                U.mesh(U.roundedBox(1.9, 0.9, 1.5, 0.15), conc, x, H - 1.95, R, scene);
                // flared head
                U.mesh(U.roundedBox(1.4, 0.4, 1.2, 0.1), concD, x, 0.2, R, scene);
                circle(x, R, 0.65, H);
            }
            // ---- station: concourse slab on four big columns, two side platforms, curved barrel roof in line-8 green & white
            const L = 26;
            U.mesh(U.roundedBox(L, 0.6, 12, 0.15), conc, sx, H - 2.3, R, scene);
            // concourse deck under the tracks
            extras.covers.push({
                x0: sx - L / 2,
                x1: sx + L / 2,
                z0: R - 6,
                z1: R + 6,
                y: H - 2
            }, {
                x0: sx - L / 2 - 0.5,
                x1: sx + L / 2 + 0.5,
                z0: R - 4.3,
                z1: R + 4.3,
                y: H + 3.6
            });
            camBoxes.push({
                x0: sx - L / 2 - 0.6,
                x1: sx + L / 2 + 0.6,
                z0: R - 6.3,
                z1: R + 6.3,
                y0: H - 2.8,
                y1: H + 0.2
            }, // concourse deck + platforms
            {
                x0: sx - L / 2 - 1,
                x1: sx + L / 2 + 1,
                z0: R - 4.6,
                z1: R + 4.6,
                y0: H + 2.4,
                y1: H + 5.8
            });
            // barrel roof
            for (const sd of [-1, 1]) {
                U.mesh(U.roundedBox(L, 0.35, 2.6, 0.08), white, sx, H - 0.2, R + sd * 2.0, scene);
                // platform floor (beside the beam)
                U.mesh(new THREE.BoxGeometry(L,0.08,0.25), U.M('#ffd34d'), sx, H, R + sd * 0.95, scene);
                // yellow safety line
                U.mesh(U.roundedBox(L, 1.1, 0.12, 0.04), glassM, sx, H + 0.4, R + sd * 3.3, scene);
                // glass balustrade
                for (let k = 0; k < 7; k++)
                    U.mesh(U.cylGeo(0.07, 0.07, 3.6, 6), white, sx - L / 2 + 1 + k * ((L - 2) / 6), H + 1.6, R + sd * 3.4, scene);
                U.signMesh('MONORAIL · ' + M.name, '#7cc242', '#ffffff', 9, 0.8, scene, sx, H + 2.95, R + sd * 3.48, sd > 0 ? 0 : Math.PI);
            }
            // barrel roof: half cylinder, white with green trim
            const roof = new THREE.Mesh(new THREE.CylinderGeometry(4.1,4.1,L + 1,20,1,true,0,Math.PI),new THREE.MeshToonMaterial({
                color: '#f4f6f2',
                gradientMap: U.grad,
                side: THREE.DoubleSide
            }));
            roof.rotation.z = Math.PI / 2;
            roof.scale.set(0.55, 1, 1);
            roof.position.set(sx, H + 3.4, R);
            scene.add(roof);
            for (const sd of [-1, 1])
                U.mesh(new THREE.BoxGeometry(L + 1,0.25,0.25), green, sx, H + 3.4, R + sd * 4.1, scene);
            for (const dx of [-L / 2 + 1.5, L / 2 - 1.5])
                for (const dz of [-4.6, 4.6]) {
                    U.mesh(U.roundedBox(1.0, H - 2.6, 1.0, 0.12), conc, sx + dx, (H - 2.6) / 2, R + dz, scene);
                    circle(sx + dx, R + dz, 0.65, H);
                }
            // stairs from the pavement up to the concourse: the flight runs ALONG the street (not into the buildings behind),
            // so there's a clear pavement in front of the shops
            const stx = sx + M.stair
              , z0 = R + side * 6.2
              , zc = z0 + side * 0.9;
            // zc: centre line of the flight, on the kerb side of the pavement
            for (let k = 0; k < 12; k++)
                U.mesh(new THREE.BoxGeometry(0.4,(H - 2.3) * (k + 1) / 12,2.4), conc, stx - 4.6 + k * 0.4, (H - 2.3) * (k + 1) / 24, zc, scene);
            U.mesh(new THREE.BoxGeometry(3.0,0.25,3.6), conc, stx + 1.0, H - 2.3, R + side * 5.4, scene);
            // landing, joined to the concourse
            for (const dz of [-1.25, 1.25]) {
                const rail = U.mesh(new THREE.BoxGeometry(5.2,0.9,0.08), glassM, stx - 2.2, (H - 2.3) / 2 + 0.6, zc + dz, scene);
                rail.rotation.z = Math.atan2(H - 2.3, 4.8);
            }
            const canopy = U.mesh(U.roundedBox(6.4, 0.2, 3.2, 0.08), green, stx - 1.6, 6.6, zc, scene);
            extras.covers.push({
                x0: stx - 4.8,
                x1: stx + 1.6,
                z0: zc - 1.6,
                z1: zc + 1.6,
                y: 6.6
            });
            camBoxes.push({
                x0: stx - 5.1,
                x1: stx + 1.9,
                z0: zc - 1.9,
                z1: zc + 1.9,
                y0: 6.2,
                y1: 7.0
            });
            box(stx - 1.8, zc, 5.6, 2.6, H);
            // station totem with the line colour and an M
            solid(U.mesh(U.roundedBox(0.9, 3.2, 0.3, 0.1), green, stx - 6.0, SLAB_H + 1.6, zc, scene));
            U.signMesh('M', '#ffffff', '#7cc242', 0.7, 0.7, scene, stx - 6.0, SLAB_H + 2.7, zc + side * 0.16, side > 0 ? 0 : Math.PI);
            U.signMesh(M.name === 'KLCC' ? 'KLCC' : 'BKT BINTANG', '#7cc242', '#ffffff', 0.85, 0.32, scene, stx - 6.0, SLAB_H + 1.9, zc + side * 0.16, side > 0 ? 0 : Math.PI);
            pois.monorail = {
                name: 'Monorail · ' + M.name,
                x: stx - 5.6,
                z: zc,
                icon: 'monorail',
                color: '#7cc242',
                r: 2.2
            };
            // ❤️ the supporters' thank-you board, on the pavement past the station stairs, facing the road (names drawn by the game)
            // (on the pavement, never on the road: in Bukit Bintang the station stairs end right at the kerb, so the board moves in off it)
            {
                const bx = [stx + 5.5, stx - 9.5, stx + 9.5, stx - 13].find(x => ROADS.every(r => Math.abs(x - r) > ROAD_W / 2 + 2.6)) || stx - 9.5
                  , zb = (r => r == null ? zc : r + Math.sign(zc - r || 1) * (ROAD_W / 2 + 1.6))(ROADS.find(r => Math.abs(zc - r) < ROAD_W / 2 + 1.5))
                  , yawB = side > 0 ? Math.PI : 0
                  , c = document.createElement('canvas');
                c.width = 512;
                c.height = 320;
                c.dataset.notr = '1';
                const tex = new THREE.CanvasTexture(c)
                  , g = new THREE.Group();
                g.position.set(bx, SLAB_H, zb);
                g.rotation.y = yawB;
                scene.add(g);
                for (const dx of [-1.35, 1.35])
                    U.mesh(U.cylGeo(0.06, 0.06, 2.6, 8), U.M('#5a3a22'), dx, 1.3, 0, g);
                U.mesh(U.roundedBox(3.1, 2.0, 0.12, 0.05), U.M('#7a4a2a'), 0, 1.6, -0.02, g);
                const face = new THREE.Mesh(new THREE.PlaneGeometry(2.9,1.8),new THREE.MeshBasicMaterial({
                    map: tex
                }));
                face.position.set(0, 1.6, 0.05);
                g.add(face);
                U.mesh(U.roundedBox(3.3, 0.16, 0.3, 0.05), U.M('#e0473a'), 0, 2.66, 0, g);
                box(bx, zb, 3.2, 0.5, 2.7);
                extras.thanks = {
                    canvas: c,
                    tex,
                    x: bx,
                    z: zb
                };
                pois.thanks = {
                    name: 'Thank-you board · supporters',
                    x: bx,
                    z: zb - side * 1.1,
                    icon: 'heart',
                    color: '#e0473a',
                    r: 2.2
                };
            }
            mapShapes.push({
                kind: 'rail',
                x: BC,
                z: R,
                w: BL,
                d: 1.2,
                color: '#9aa3ad'
            });

            // ---- the train: 4 cars in the RAPIT KL look (same as the trip card): white body, rounded sloping noses with a big
            // curved windscreen, separate windows with riders, red & blue stripes, dark gangways and tyre bogies on the beam.
            // Everything is merged into 2 meshes (body in vertex colours + windows that glow at night): it's big and always moving.
            const train = new THREE.Group();
            realScene.add(train);
            const CAR = 8.2
              , GAP = 0.35
              , BW = 2.9
              , Y0 = H + 0.6
              , BH = 2.5;
            // body: H+0.6 .. H+3.1
            const parts = []
              , cols = []
              , wins = [];
            const put = (g, c, x, y, z, ry) => {
                g = g.clone();
                if (ry)
                    g.rotateY(ry);
                // (clone: U.roundedBox / sphereGeo hand out shared cached geometry)
                g.translate(x, y, z);
                parts.push(g);
                cols.push(new THREE.Color(c));
            }
            ;
            const WHITE = '#fbfaf6'
              , RED = '#e0473a'
              , BLUE = '#2b5fae'
              , DARK = '#3a3f4b'
              , RIDER = '#7b8aa8';
            // nose profile (side view, x forward from the car end, y up from the body bottom)
            const noseCurve = t => {
                const a = [2.25, 0.8]
                  , c = [2.2, 2.35]
                  , b = [0, BH];
                const u = 1 - t;
                return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
            }
            ;
            const noseShape = new THREE.Shape();
            noseShape.moveTo(0, 0);
            noseShape.lineTo(1.75, 0);
            noseShape.quadraticCurveTo(2.25, 0.05, 2.25, 0.8);
            for (let k = 1; k <= 12; k++) {
                const q = noseCurve(k / 12);
                noseShape.lineTo(q[0], q[1]);
            }
            noseShape.lineTo(0, 0);
            const noseGeo = () => {
                const g = new THREE.ExtrudeGeometry(noseShape,{
                    depth: BW - 0.24,
                    bevelEnabled: true,
                    bevelThickness: 0.12,
                    bevelSize: 0.12,
                    bevelSegments: 2,
                    curveSegments: 6
                });
                g.translate(0, 0, -(BW - 0.24) / 2);
                return g;
            }
            ;
            // windscreen: the band of the nose curve between 1.3 m and the roof, pushed out a touch so it sits on the skin
            const wsPts = [];
            for (let k = 0; k <= 14; k++) {
                const q = noseCurve(k / 14);
                if (q[1] >= 1.3 && q[1] <= BH - 0.12)
                    wsPts.push(q);
            }
            const wsShape = new THREE.Shape();
            wsPts.forEach( (q, i) => (i ? wsShape.lineTo(q[0] + 0.16, q[1]) : wsShape.moveTo(q[0] + 0.16, q[1])));
            for (let i = wsPts.length - 1; i >= 0; i--)
                wsShape.lineTo(wsPts[i][0] - 0.7, wsPts[i][1]);
            const wsGeo = () => {
                const g = new THREE.ExtrudeGeometry(wsShape,{
                    depth: BW + 0.02,
                    bevelEnabled: false
                });
                g.translate(0, 0, -(BW + 0.02) / 2);
                return g;
            }
            ;
            for (let c = 0; c < 4; c++) {
                const cx = (c - 1.5) * (CAR + GAP)
                  , end = c === 0 || c === 3
                  , dirN = c === 0 ? -1 : 1;
                put(U.roundedBox(CAR, BH, BW, 0.45), WHITE, cx, Y0 + BH / 2, 0);
                // body
                put(U.roundedBox(CAR - 0.3, 0.6, 2.4, 0.2), '#6b7280', cx, H + 0.45, 0);
                // under-floor
                // red stripe with a thin blue one under it (they wrap round the nose on the end cars)
                const sl = end ? CAR + 2.3 : CAR + 0.02
                  , sx = end ? cx + dirN * 1.15 : cx;
                put(new THREE.BoxGeometry(sl,0.28,BW + 0.04), RED, sx, Y0 + 1.0, 0);
                put(new THREE.BoxGeometry(sl,0.12,BW + 0.04), BLUE, sx, Y0 + 0.78, 0);
                // windows (both sides) with a rider in most of them; a door in the middle of each side
                const wx0 = -CAR / 2 + 0.75
                  , NW = 6;
                for (let k = 0; k < NW; k++) {
                    const wx = cx + wx0 + k * ((CAR - 1.5) / (NW - 1));
                    if (Math.abs(wx - cx) < 0.7)
                        continue;
                    for (const sd of [-1, 1]) {
                        const g = U.roundedBox(0.9, 0.78, 0.06, 0.12).clone();
                        g.translate(wx, Y0 + 1.75, sd * (BW / 2 + 0.01));
                        wins.push(g);
                        if ((k + c) % 3) {
                            put(new THREE.CircleGeometry(0.16,10), RIDER, wx, Y0 + 1.8, sd * (BW / 2 + 0.05), sd > 0 ? 0 : Math.PI);
                            put(U.roundedBox(0.4, 0.2, 0.02, 0.08), RIDER, wx, Y0 + 1.52, sd * (BW / 2 + 0.05));
                        }
                    }
                }
                for (const sd of [-1, 1])
                    put(U.roundedBox(1.0, 1.95, 0.04, 0.08), '#e4e8ee', cx, Y0 + 1.15, sd * (BW / 2 + 0.01));
                // door
                // tyre bogies hugging the beam, two per car
                for (const bx of [-CAR * 0.3, CAR * 0.3])
                    for (const sd of [-1, 1])
                        put(U.roundedBox(2.0, 1.3, 0.34, 0.14), DARK, cx + bx, H - 0.25, sd * 0.62);
                if (end) {
                    const n = noseGeo();
                    if (dirN < 0)
                        n.rotateY(Math.PI);
                    n.translate(cx + dirN * CAR / 2, Y0, 0);
                    parts.push(n);
                    cols.push(new THREE.Color(WHITE));
                    const w = wsGeo();
                    if (dirN < 0)
                        w.rotateY(Math.PI);
                    w.translate(cx + dirN * CAR / 2, Y0, 0);
                    wins.push(w);
                    for (const sd of [-0.85, 0.85])
                        put(U.sphereGeo(0.14, 8), '#fff6c8', cx + dirN * (CAR / 2 + 2.32), Y0 + 0.5, sd);
                    // headlights
                }
                if (c < 3)
                    put(U.roundedBox(GAP + 0.3, 2.1, 2.3, 0.1), DARK, cx + (CAR + GAP) / 2, Y0 + 1.2, 0);
                // gangway
                if (c === 1 || c === 2)
                    for (const sd of [-1, 1])
                        U.signMesh('RAPIT KL', WHITE, BLUE, 2.0, 0.34, train, cx + (c === 1 ? 2.1 : -2.1), Y0 + 1.33, sd * (BW / 2 + 0.03), sd > 0 ? 0 : Math.PI);
            }
            const bodyM = new THREE.Mesh(U.mergeGeos(parts, cols),new THREE.MeshToonMaterial({
                vertexColors: true,
                gradientMap: U.grad
            }));
            bodyM.castShadow = true;
            train.add(bodyM);
            const winMat = new THREE.MeshToonMaterial({
                color: '#263a5c',
                gradientMap: U.grad,
                emissive: '#ffd977',
                emissiveIntensity: 0
            });
            train.add(new THREE.Mesh(U.mergeGeos(wins),winMat));
            parts.forEach(g => g.dispose());
            wins.forEach(g => g.dispose());
            MGC.monoGlow = k => {
                winMat.emissiveIntensity = k * 0.85;
            }
            ;
            // lit carriages at night (the game's sky tick calls this)
            train.position.set(-EXT, 0, R);
            const T = {
                train,
                x: -EXT,
                dir: 1,
                speed: 0,
                wait: 0,
                stationX: sx,
                road: R,
                atStation: false,
                call: false
            };
            // ONE train for everyone: it runs on a timetable from the server's clock (MGC.serverNow), so every player in the
            // district sees it in the same place and boards the same train. It used to be simulated by each player separately
            // (and came when YOU called it), so nobody saw anyone else's train.
            // A loop: end A → station (doors open STOP s) → end B (4 s) → station (STOP s) → end A (4 s) → …
            const A = BX0 + 18
              , B = BX1 - 18
              , V = 16
              , STOP = 14
              , END = 4
              , run = d => Math.abs(d) / V * 1.5;
            // eased runs average 2/3 of V
            const SEG = [[A, sx, run(sx - A)], [sx, sx, STOP], [sx, B, run(B - sx)], [B, B, END], [B, sx, run(B - sx)], [sx, sx, STOP], [sx, A, run(sx - A)], [A, A, END]];
            const LOOP = SEG.reduce( (a, s) => a + s[2], 0);
            const ease = u => u * u * (3 - 2 * u);
            T.at = ms => {
                // where the train is at this moment (server time in ms)
                let t = ((ms / 1000) % LOOP + LOOP) % LOOP
                  , i = 0;
                while (i < SEG.length - 1 && t >= SEG[i][2]) {
                    t -= SEG[i][2];
                    i++;
                }
                const [x0,x1,d] = SEG[i]
                  , u = d ? t / d : 0
                  , k = ease(u);
                return {
                    x: x0 + (x1 - x0) * k,
                    dir: x1 > x0 ? 1 : x1 < x0 ? -1 : (i < 4 ? 1 : -1),
                    speed: Math.abs(x1 - x0) / d * 6 * u * (1 - u),
                    atStation: (i === 1 || i === 5),
                    leftAtStop: (i === 1 || i === 5) ? d - t : 0,
                    seg: i,
                    t
                };
            }
            ;
            // seconds until the doors next open at the station (0 while they're open)
            T.nextIn = ms => {
                const p = T.at(ms);
                if (p.atStation)
                    return 0;
                let t = ((ms / 1000) % LOOP + LOOP) % LOOP
                  , acc = 0;
                for (let k = 0, i = 0; k < SEG.length * 2; k++) {
                    const s = SEG[i % SEG.length];
                    if (t < s[2]) {
                        if ((i % SEG.length) === 1 || (i % SEG.length) === 5)
                            return acc;
                        acc += s[2] - t;
                        t = 0;
                    } else
                        t -= s[2];
                    i++;
                }
                return acc;
            }
            ;
            T.loop = LOOP;
            const now = () => (MGC.serverNow ? MGC.serverNow() : Date.now());
            updaters.push( (dt) => {
                const p = T.at(now());
                T.x = p.x;
                T.dir = p.dir;
                T.speed = p.speed;
                T.atStation = p.atStation;
                T.call = false;
                train.position.x = T.x;
            }
            );
            extras.monorail = T;
        }
        if (D === 'bb')
            buildBukitBintang();
        buildMonorail(MGC.MONORAIL[D]);
        // ---------- Petrona ----------
        const P = {
            x: 44,
            z: 0
        };
        U.mesh(U.roundedBox(18, 0.9, 12, 0.35), U.M('#00a19c'), P.x, 6.2, P.z, scene);
        U.mesh(U.roundedBox(18.2, 0.35, 12.2, 0.15), U.M('#ffffff'), P.x, 5.7, P.z, scene);
        for (const dx of [-7, 7])
            for (const dz of [-4, 4]) {
                U.mesh(U.cylGeo(0.3, 0.3, 5.8, 10), U.M('#fffaf0'), P.x + dx, 2.9, P.z + dz, scene);
                circle(P.x + dx, P.z + dz, 0.5);
            }
        // pump islands: raised kerb with yellow/black ends, two dispensers each (teal crown, LCD, RON95 yellow / RON97 green / diesel black badges),
        // nozzles holstered with black hoses, bollards, a squeegee bucket and a fire extinguisher
        extras.covers.push({
            x0: P.x - 9,
            x1: P.x + 9,
            z0: P.z - 6,
            z1: P.z + 6,
            y: 5.6
        });
        const lcdTex = U.signTexture('RM 50.00  20.4L', '#0d1a14', '#7dffb0', 256, 64, 30);
        const lcdM = new THREE.MeshBasicMaterial({
            map: lcdTex
        });
        for (const dx of [-3.5, 3.5]) {
            const ix = P.x + dx;
            U.mesh(U.roundedBox(1.4, 0.28, 6.4, 0.1), U.M('#e8e2d4'), ix, 0.14, P.z, scene);
            for (const ez of [-3.15, 3.15]) {
                U.mesh(U.roundedBox(1.42, 0.3, 0.3, 0.06), U.M('#ffd34d'), ix, 0.15, P.z + ez, scene);
                for (let k = 0; k < 3; k++)
                    U.mesh(new THREE.BoxGeometry(1.43,0.31,0.06), U.M('#2c2620'), ix, 0.15, P.z + ez - 0.1 + k * 0.1, scene);
            }
            for (const ez of [-3.4, 3.4]) {
                U.mesh(U.cylGeo(0.12, 0.12, 1.0, 10), U.M('#ffd34d'), ix, 0.5, P.z + ez, scene);
                U.mesh(new THREE.BoxGeometry(0.25,0.12,0.25), U.M('#2c2620'), ix, 0.7, P.z + ez, scene);
                circle(ix, P.z + ez, 0.2, 1);
            }
            for (const dz of [-1.4, 1.4]) {
                const z0 = P.z + dz;
                U.mesh(U.roundedBox(0.95, 1.9, 0.75, 0.12), U.M('#fbfbf7'), ix, 1.23, z0, scene);
                // body
                U.mesh(U.roundedBox(1.0, 0.45, 0.8, 0.12), U.M('#00a19c'), ix, 2.35, z0, scene);
                // teal crown
                U.mesh(U.roundedBox(1.01, 0.08, 0.81, 0.03), U.M('#76bc21'), ix, 2.1, z0, scene);
                // green line
                for (const sd of [-1, 1]) {
                    const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.62,0.18),lcdM);
                    lcd.position.set(ix + sd * 0.48, 1.85, z0);
                    lcd.rotation.y = sd * Math.PI / 2;
                    scene.add(lcd);
                    U.mesh(new THREE.BoxGeometry(0.02,0.32,0.5), U.M('#2b2f36'), ix + sd * 0.48, 1.45, z0, scene);
                    // keypad / card panel
                    ['#ffd34d', '#3fa66a', '#2c2620'].forEach( (c, k) => {
                        // nozzles: RON95, RON97, diesel
                        U.mesh(U.roundedBox(0.04, 0.16, 0.12, 0.02), U.M(c), ix + sd * 0.5, 0.95, z0 - 0.22 + k * 0.22, scene);
                        const hose = U.mesh(new THREE.TorusGeometry(0.22,0.018,4,10,Math.PI), U.M('#1b1b1b'), ix + sd * 0.5, 1.15, z0 - 0.22 + k * 0.22, scene);
                        hose.rotation.y = Math.PI / 2;
                        hose.rotation.z = Math.PI;
                    }
                    );
                }
                box(ix, z0, 1.0, 0.8, 2.6);
            }
            solid(U.mesh(U.cylGeo(0.16, 0.14, 0.32, 10), U.M('#3d7fd1'), ix + 0.45, 0.44, P.z + 2.5, scene));
            // squeegee bucket
            U.mesh(U.cylGeo(0.012, 0.012, 0.6, 4), U.M('#2c2620'), ix + 0.45, 0.7, P.z + 2.5, scene).rotation.z = 0.25;
            solid(U.mesh(U.cylGeo(0.08, 0.08, 0.45, 8), U.M('#e0302a'), ix - 0.45, 0.5, P.z - 2.5, scene));
            // fire extinguisher
        }
        // canopy underside: rows of bright panel lights; forecourt: concrete slabs with lane arrows
        for (let i = -3; i <= 3; i++)
            for (const lz of [-3, 0, 3]) {
                const L = new THREE.Mesh(new THREE.PlaneGeometry(1.4,0.5),new THREE.MeshBasicMaterial({
                    color: '#fffbe8'
                }));
                L.rotation.x = Math.PI / 2;
                L.position.set(P.x + i * 2.4, 5.5, P.z + lz);
                scene.add(L);
            }
        {
            const c = document.createElement('canvas');
            c.width = 128;
            c.height = 128;
            const x = c.getContext('2d');
            x.fillStyle = '#9d988c';
            x.fillRect(0, 0, 128, 128);
            x.strokeStyle = '#86817a';
            x.lineWidth = 2;
            for (let i = 0; i <= 128; i += 32) {
                x.beginPath();
                x.moveTo(i, 0);
                x.lineTo(i, 128);
                x.moveTo(0, i);
                x.lineTo(128, i);
                x.stroke();
            }
            x.fillStyle = 'rgba(60,50,40,.12)';
            for (let k = 0; k < 6; k++) {
                x.beginPath();
                x.ellipse(20 + k * 19, 30 + (k % 3) * 30, 8, 5, k, 0, 7);
                x.fill();
            }
            const t = new THREE.CanvasTexture(c);
            t.wrapS = t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(5, 4);
            const pad = new THREE.Mesh(new THREE.PlaneGeometry(20,16),new THREE.MeshToonMaterial({
                map: t,
                gradientMap: U.grad
            }));
            pad.rotation.x = -Math.PI / 2;
            pad.position.set(P.x, 0.02, P.z);
            pad.receiveShadow = true;
            scene.add(pad);
            // painted lane arrows (shaft + head, like real forecourt paint; a bare flat cone read as a stray white triangle)
            const ac = document.createElement('canvas');
            ac.width = 64;
            ac.height = 128;
            const ax2 = ac.getContext('2d');
            ax2.fillStyle = '#fffaf0';
            ax2.beginPath();
            ax2.moveTo(32, 4);
            ax2.lineTo(60, 44);
            ax2.lineTo(42, 44);
            ax2.lineTo(42, 124);
            ax2.lineTo(22, 124);
            ax2.lineTo(22, 44);
            ax2.lineTo(4, 44);
            ax2.closePath();
            ax2.fill();
            const arM = new THREE.MeshBasicMaterial({
                map: new THREE.CanvasTexture(ac),
                alphaTest: 0.5,
                polygonOffset: true,
                polygonOffsetFactor: -2,
                polygonOffsetUnits: -2
            })
              , arG = new THREE.PlaneGeometry(0.8,1.6);
            for (const [ax,dir] of [[P.x - 6.2, 1], [P.x + 6.2, -1], [P.x, 1]]) {
                const ar = new THREE.Mesh(arG,arM);
                ar.name = 'laneArrow';
                ar.userData.noBatch = true;
                ar.rotation.x = -Math.PI / 2;
                ar.rotation.z = dir > 0 ? 0 : Math.PI;
                ar.position.set(ax, 0.035, P.z + 5.5 * dir);
                scene.add(ar);
            }
        }
        const shop = U.facadeBox(14, 5, 6, '#fffaf0', '#86bcd6', '#d8c29b');
        shop.position.set(P.x, 2.5, -13);
        scene.add(shop);
        U.signMesh('PETRONA', '#00a19c', '#ffffff', 8, 1.3, scene, P.x, 4.3, -9.95);
        U.signMesh('PETRONA', '#00a19c', '#ffffff', 6, 0.8, scene, P.x, 6.2, P.z + 6.03);
        box(P.x, -13, 14, 6);
        mapRect(P.x, -13, 14, 6, '#f3c9a0');
        // price board on a pole
        // tall totem pylon: logo on top, fuel prices below (like the real roadside pylons)
        U.mesh(U.roundedBox(2.4, 8, 0.6, 0.2), U.M('#ffffff'), 56, 4, 14, scene);
        box(56, 14, 2.4, 0.6, 8);
        U.mesh(U.roundedBox(2.5, 2.4, 0.66, 0.2), U.M('#00a19c'), 56, 7, 14, scene);
        U.signMesh('PETRONA', '#00a19c', '#ffffff', 2.2, 0.8, scene, 56, 7.2, 14.34);
        U.signMesh('RON95  2.05', '#2c2620', '#7dffb0', 2.1, 0.55, scene, 56, 5.2, 14.34);
        U.signMesh('RON97  3.47', '#2c2620', '#7dffb0', 2.1, 0.55, scene, 56, 4.5, 14.34);
        U.signMesh('DIESEL 2.15', '#2c2620', '#7dffb0', 2.1, 0.55, scene, 56, 3.8, 14.34);
        // green stripe along the canopy fascia
        U.mesh(U.roundedBox(18.25, 0.18, 12.25, 0.06), U.M('#76bc21'), P.x, 6.0, P.z, scene);
        U.signMesh('KEDAI MESTI', '#76bc21', '#ffffff', 4, 0.7, scene, P.x + 4.6, 2.9, -9.95);
        // shop front: glass doors, ATM, ice chest, gas-cylinder cage, newspaper rack and the air & water point
        U.mesh(U.roundedBox(2.4, 2.6, 0.1, 0.04), new THREE.MeshToonMaterial({
            color: '#bfe6ff',
            gradientMap: U.grad,
            transparent: true,
            opacity: 0.6
        }), P.x - 1.2, 1.3, -9.93, scene);
        U.mesh(new THREE.BoxGeometry(0.06,2.6,0.12), U.M('#2b2f36'), P.x - 1.2, 1.3, -9.9, scene);
        U.mesh(U.roundedBox(0.9, 1.9, 0.6, 0.06), U.M('#1c3a8a'), P.x - 4.6, 0.95, -9.6, scene);
        U.signMesh('ATM', '#1c3a8a', '#ffd34d', 0.7, 0.3, scene, P.x - 4.6, 1.7, -9.29);
        U.mesh(new THREE.BoxGeometry(0.5,0.35,0.02), new THREE.MeshBasicMaterial({
            color: '#7cc8ef'
        }), P.x - 4.6, 1.25, -9.29, scene);
        box(P.x - 4.6, -9.6, 0.9, 0.6, 2);
        U.mesh(U.roundedBox(1.4, 0.95, 0.75, 0.06), U.M('#ffffff'), P.x + 2.4, 0.48, -9.5, scene);
        U.signMesh('AIS', '#3d7fd1', '#ffffff', 1.0, 0.35, scene, P.x + 2.4, 0.6, -9.11);
        box(P.x + 2.4, -9.5, 1.4, 0.75, 1.2);
        U.mesh(new THREE.BoxGeometry(1.3,1.3,0.8), new THREE.MeshToonMaterial({
            color: '#9aa3ad',
            gradientMap: U.grad,
            transparent: true,
            opacity: 0.5
        }), P.x + 6.3, 0.65, -9.5, scene);
        for (let k = 0; k < 3; k++)
            U.mesh(U.cylGeo(0.17, 0.17, 0.75, 10), U.M(k % 2 ? '#e0473a' : '#3d7fd1'), P.x + 5.9 + k * 0.4, 0.4, -9.5, scene);
        box(P.x + 6.3, -9.5, 1.3, 0.8, 1.4);
        solid(U.mesh(U.roundedBox(0.6, 1.2, 0.3, 0.04), U.M('#e0473a'), P.x + 0.6, 0.6, -9.7, scene));
        for (let k = 0; k < 3; k++)
            U.mesh(new THREE.BoxGeometry(0.5,0.02,0.25), U.M('#fffaf0'), P.x + 0.6, 0.4 + k * 0.3, -9.52, scene);
        // air & water point at the edge of the forecourt
        U.mesh(U.roundedBox(0.5, 1.4, 0.4, 0.06), U.M('#00a19c'), P.x + 9.4, 0.7, P.z + 4.5, scene);
        U.signMesh('ANGIN', '#00a19c', '#ffffff', 0.45, 0.2, scene, P.x + 9.4, 1.2, P.z + 4.71);
        U.mesh(new THREE.TorusGeometry(0.15,0.02,4,10), U.M('#1b1b1b'), P.x + 9.4, 0.8, P.z + 4.75, scene);
        circle(P.x + 9.4, P.z + 4.5, 0.35, 1.4);
        pois.petrol = {
            name: 'Petrona',
            x: P.x,
            z: P.z,
            icon: 'pump',
            color: '#00a19c',
            r: 8
        };
        // parallel parking challenge bay along the north kerb of the petrol block
        const kerb = U.mesh(new THREE.BoxGeometry(14,0.06,0.25), U.M('#fffaf0'), 37, 0.06, 16.9, scene);
        kerb.castShadow = false;
        for (const kx of [30.2, 43.8]) {
            const k2 = U.mesh(new THREE.BoxGeometry(0.25,0.06,2.8), U.M('#fffaf0'), kx, 0.06, 15.6, scene);
            k2.castShadow = false;
        }
        // board on two posts (behind it), so nothing cuts through the sign face
        for (const px of [49.1, 52.9]) {
            U.mesh(U.cylGeo(0.1, 0.1, 4.0, 8), U.M('#7a7f87'), px, 2.0, 16.75, scene);
            circle(px, 16.75, 0.15);
        }
        U.mesh(U.roundedBox(4.6, 1.25, 0.14, 0.05), U.M('#2e4a72'), 51, 3.45, 16.62, scene);
        {
            const sg = U.signMesh('PARKING CHALLENGE', '#3d7fd1', '#fffaf0', 4.3, 0.95, scene, 51, 3.45, 16.53, Math.PI);
            sg.userData.noBatch = true;
        }
        pois.parking = {
            name: 'Parking Challenge',
            x: 50,
            z: 11.5,
            icon: 'parking',
            color: '#3d7fd1',
            r: 4,
            hidden: true
        };
        // not on the minimap / guide

        // ---------- Mamak + boutiques ----------
        const mam = U.facadeBox(14, 6, 10, '#fffaf0', '#3fa66a', '#d8c29b');
        mam.position.set(-47, SLAB_H + 3, -7);
        scene.add(mam);
        box(-47, -7, 14, 10);
        mapRect(-47, -7, 14, 10, '#bde3c5');
        const stripes = document.createElement('canvas');
        stripes.width = 256;
        stripes.height = 32;
        {
            const c = stripes.getContext('2d');
            for (let i = 0; i < 8; i++) {
                c.fillStyle = i % 2 ? '#fffaf0' : '#3fa66a';
                c.fillRect(i * 32, 0, 32, 32);
            }
        }
        const awn = U.mesh(U.roundedBox(3, 0.2, 11, 0.08), new THREE.MeshToonMaterial({
            map: new THREE.CanvasTexture(stripes),
            gradientMap: U.grad
        }), -38.6, SLAB_H + 4.4, -7, scene);
        awn.rotation.z = -0.25;
        U.signMesh('RESTORAN MAMAK 24 JAM', '#fffaf0', '#2f7d4f', 9, 1.2, scene, -39.95, SLAB_H + 5.5, -7, Math.PI / 2);
        U.mesh(U.roundedBox(1.2, 1.1, 6, 0.2), U.M('#fffaf0'), -38.4, SLAB_H + 0.55, -7, scene);
        box(-38.4, -7, 1.2, 6, 1.4);
        U.mesh(U.roundedBox(1.25, 0.2, 6.05, 0.08), U.M('#3fa66a'), -38.4, SLAB_H + 1.15, -7, scene);
        // outdoor tables, stools and the big football TV are added by the game (see mamakBola in game.js)
        pois.mamak = {
            name: 'Restoran Mamak',
            x: -36.8,
            z: -7,
            icon: 'mamak',
            color: '#2f7d4f',
            r: 3.2
        };
        U.mesh(U.roundedBox(0.25, 2.8, 1.8, 0.08), U.M('#8a5a35'), -39.95, SLAB_H + 1.4, -2.9, scene);
        pois.mamakDoor = {
            name: 'Mamak door',
            x: -38.7,
            z: -2.9,
            r: 1.3,
            hidden: true
        };
        const bout = U.facadeBox(14, 7, 10, '#f6e8cc', '#2c2620', '#d8c29b');
        bout.position.set(-47, SLAB_H + 3.5, 9);
        scene.add(bout);
        box(-47, 9, 14, 10);
        mapRect(-47, 9, 14, 10, '#f3c9a0');
        U.signMesh('LUI VUITONG', '#3a2a1e', '#e9cf8f', 5.5, 1, scene, -39.95, SLAB_H + 5.2, 6.5, Math.PI / 2);
        U.signMesh('GUCCI-AH', '#14301f', '#e9cf8f', 5.5, 1, scene, -39.95, SLAB_H + 5.2, 11.7, Math.PI / 2);
        // boutique doors: glass doors with gold frames, a doorman's rope; both can be entered
        for (const [bz,col] of [[6.5, '#3a2a1e'], [11.7, '#14301f']]) {
            U.mesh(U.roundedBox(0.2, 3.0, 2.0, 0.05), U.M('#d9b45a'), -39.92, SLAB_H + 1.5, bz, scene);
            const gl = solid(U.mesh(new THREE.BoxGeometry(0.06,2.8,1.8), new THREE.MeshToonMaterial({
                color: '#cfe8f5',
                gradientMap: U.grad,
                transparent: true,
                opacity: 0.55
            }), -39.86, SLAB_H + 1.45, bz, scene));
            gl.userData.noBatch = true;
            U.mesh(U.roundedBox(0.3, 0.12, 2.4, 0.04), U.M(col), -39.85, SLAB_H + 3.1, bz, scene);
            for (const dz of [-1.5, 1.5]) {
                solid(U.mesh(U.cylGeo(0.05, 0.07, 0.9, 8), U.M('#d9b45a'), -38.9, SLAB_H + 0.45, bz + dz, scene));
            }
        }
        pois.luivutong = {
            name: 'Lui Vuitong',
            x: -38.9,
            z: 6.5,
            icon: 'bag',
            color: '#6b4428',
            r: 1.6,
            out: [1.6, 0]
        };
        pois.gucci = {
            name: 'Gucci-ah',
            x: -38.9,
            z: 11.7,
            icon: 'bag',
            color: '#14301f',
            r: 1.6,
            out: [1.6, 0]
        };

        // ---------- Bengkel Ah Seng (workshop) ----------
        const ws = U.facadeBox(14, 7, 22, '#f2c14e', '#5a5f6b', '#a3a8b5');
        ws.position.set(50, 3.5, -44);
        scene.add(ws);
        box(50, -44, 14, 22);
        mapRect(50, -44, 14, 22, '#f2d38a');
        U.signMesh('BENGKEL AH SENG', '#2c2620', '#ffd34d', 9, 1.4, scene, 42.95, 5.8, -44, -Math.PI / 2);
        for (const [tx,tz] of [[40, -34], [40.9, -34.6], [40, -54]]) {
            for (let k = 0; k < 3; k++)
                U.mesh(new THREE.TorusGeometry(0.45,0.2,8,16), U.M('#2c2620'), tx, 0.2 + k * 0.4, tz, scene).rotation.x = Math.PI / 2;
            circle(tx, tz, 0.7);
        }
        // two open service bays with roller shutters rolled up, a car lift inside and oily floor stains
        for (const bz of [-43.5, -50.5]) {
            U.mesh(new THREE.BoxGeometry(0.1,4.2,5.2), U.M('#1e2128'), 42.97, 2.1, bz, scene);
            U.mesh(new THREE.BoxGeometry(0.3,0.7,5.6), U.M('#c9ced6'), 42.9, 4.55, bz, scene);
            U.mesh(new THREE.BoxGeometry(0.06,0.22,4.6), U.M('#e0473a'), 42.9, 0.2, bz, scene);
            for (const dz of [-1.4, 1.4])
                solid(U.mesh(U.cylGeo(0.12, 0.12, 2.2, 8), U.M('#ffd34d'), 42.6, 1.1, bz + dz, scene));
        }
        U.signMesh('TAYAR · SERVIS · CAT · AIRCOND', '#e0473a', '#ffffff', 9, 0.7, scene, 42.92, 6.8, -47, -Math.PI / 2);
        pois.workshop = {
            name: 'Bengkel Ah Seng',
            x: 37,
            z: -44,
            icon: 'wrench',
            color: '#b8860b',
            r: 6
        };
        // the yard in front of the bays: a corrugated zinc awning on steel posts, a two-post lift with a car up on it,
        // a red tool chest, oil drums, an air compressor and promo banners (minyak hitam, tayar)
        {
            const zinc = ( () => {
                const c = document.createElement('canvas');
                c.width = 64;
                c.height = 64;
                const x = c.getContext('2d');
                for (let i = 0; i < 64; i += 8) {
                    x.fillStyle = '#b9bec6';
                    x.fillRect(i, 0, 4, 64);
                    x.fillStyle = '#9aa1ab';
                    x.fillRect(i + 4, 0, 4, 64);
                }
                const t = new THREE.CanvasTexture(c);
                t.wrapS = t.wrapT = THREE.RepeatWrapping;
                t.repeat.set(1, 8);
                return new THREE.MeshToonMaterial({
                    map: t,
                    gradientMap: U.grad,
                    side: THREE.DoubleSide
                });
            }
            )();
            extras.covers.push({
                x0: 38,
                x1: 43.2,
                z0: -54.5,
                z1: -34.5,
                y: 4.3
            });
            const aw = new THREE.Mesh(new THREE.BoxGeometry(5.2,0.08,20),zinc);
            aw.position.set(40.6, 4.4, -44.5);
            aw.rotation.z = -0.12;
            scene.add(aw);
            for (const pz of [-54, -47, -40, -35]) {
                U.mesh(U.cylGeo(0.09, 0.09, 4.2, 8), U.M('#4a4f5a'), 38.3, 2.1, pz, scene);
                circle(38.3, pz, 0.2, 4);
            }
            // two-post lift + a hatchback raised for an oil change
            for (const pz of [-41.2, -45.8]) {
                U.mesh(U.roundedBox(0.35, 3.4, 0.35, 0.04), U.M('#ffd34d'), 41.6, 1.7, pz, scene);
                U.mesh(U.roundedBox(0.6, 0.12, 0.6, 0.02), U.M('#2c2620'), 41.6, 0.06, pz, scene);
                circle(41.6, pz, 0.35, 3);
            }
            U.mesh(U.roundedBox(0.3, 0.2, 4.9, 0.04), U.M('#ffd34d'), 41.6, 3.35, -43.5, scene);
            for (const pz of [-42, -45])
                U.mesh(new THREE.BoxGeometry(2.2,0.08,0.14), U.M('#3a3f4b'), 40.6, 1.55, pz, scene);
            const cb = U.M('#3d7fd1');
            U.mesh(U.roundedBox(1.85, 0.6, 3.6, 0.25), cb, 40.5, 1.95, -43.5, scene);
            U.mesh(U.roundedBox(1.6, 0.55, 2.0, 0.2), U.M('#26324a'), 40.5, 2.45, -43.8, scene);
            U.mesh(U.roundedBox(1.55, 0.08, 1.9, 0.04), cb, 40.5, 2.74, -43.85, scene);
            for (const [wx,wz] of [[39.65, -42.3], [41.35, -42.3], [39.65, -44.7], [41.35, -44.7]]) {
                const w = U.mesh(U.cylGeo(0.38, 0.38, 0.28, 12), U.M('#2c2620'), wx, 1.6, wz, scene);
                w.rotation.z = Math.PI / 2;
            }
            const drip = new THREE.Mesh(new THREE.CircleGeometry(0.7,12),new THREE.MeshBasicMaterial({
                color: '#2a241f',
                transparent: true,
                opacity: 0.6
            }));
            drip.rotation.x = -Math.PI / 2;
            drip.position.set(40.5, 0.03, -43.3);
            scene.add(drip);
            U.mesh(U.cylGeo(0.35, 0.25, 0.25, 12), U.M('#e0473a'), 40.4, 0.13, -43.6, scene);
            // oil drain pan
            box(40.5, -43.5, 2.4, 4.2, 1.2);
            // red rolling tool chest
            U.mesh(U.roundedBox(1.2, 1.2, 0.6, 0.06), U.M('#c8302a'), 42.3, 0.62, -38.8, scene);
            for (let k = 0; k < 5; k++)
                U.mesh(new THREE.BoxGeometry(1.1,0.03,0.02), U.M('#9aa3ad'), 42.3, 0.3 + k * 0.2, -38.48, scene);
            U.mesh(U.roundedBox(1.25, 0.08, 0.65, 0.03), U.M('#2c2620'), 42.3, 1.26, -38.8, scene);
            box(42.3, -38.8, 1.2, 0.6, 1.4);
            // oil drums & compressor
            [['#1c3a8a', 40.0, -52.6], ['#e0473a', 40.65, -52.9], ['#2f7d4f', 40.2, -53.5]].forEach( ([c,x,z]) => {
                U.mesh(U.cylGeo(0.3, 0.3, 0.9, 12), U.M(c), x, 0.45, z, scene);
                U.mesh(new THREE.TorusGeometry(0.3,0.02,4,14), U.M('#c9ced6'), x, 0.6, z, scene).rotation.x = Math.PI / 2;
            }
            );
            circle(40.3, -53, 0.9, 1);
            U.mesh(U.cylGeo(0.3, 0.3, 1.2, 12), U.M('#e0473a'), 42.0, 0.55, -55.2, scene).rotation.x = Math.PI / 2;
            U.mesh(U.roundedBox(0.5, 0.35, 0.4, 0.05), U.M('#2c2620'), 42.0, 0.98, -55.2, scene);
            circle(42.0, -55.2, 0.7, 1);
            // promo banners on the zinc awning edge
            U.signMesh('MINYAK HITAM + SERVIS RM89', '#e0473a', '#ffffff', 5, 0.55, scene, 38.15, 3.75, -47.5, -Math.PI / 2);
            U.signMesh('TAYAR MURAH · ALIGNMENT', '#2c2620', '#ffd34d', 4.5, 0.55, scene, 38.15, 3.75, -40.0, -Math.PI / 2);
            // rubber floor mat strip & yellow safety line round the lift
            const ln = U.mesh(new THREE.BoxGeometry(3.4,0.015,5.6), U.M('#ffd34d'), 40.8, 0.012, -43.5, scene);
            ln.castShadow = false;
            const inner = U.mesh(new THREE.BoxGeometry(3.2,0.016,5.4), U.M('#6b6f78'), 40.8, 0.014, -43.5, scene);
            inner.castShadow = false;
        }
        // walk-in door with a half-open roller shutter, beside the sign
        U.mesh(new THREE.BoxGeometry(0.1,3.4,3.2), U.M('#2b2f36'), 42.97, 1.7, -36.5, scene);
        U.mesh(new THREE.BoxGeometry(0.14,1.1,3.4), U.M('#c9ced6'), 42.95, 2.95, -36.5, scene);
        for (let k = 0; k < 4; k++)
            U.mesh(new THREE.BoxGeometry(0.16,0.05,3.4), U.M('#9aa3ad'), 42.94, 2.5 + k * 0.28, -36.5, scene);
        U.signMesh('PEJABAT · SERVIS', '#ffd34d', '#2c2620', 3, 0.5, scene, 42.9, 3.75, -36.5, -Math.PI / 2);
        pois.bengkelDoor = {
            name: 'Bengkel Ah Seng',
            x: 41.6,
            z: -36.5,
            icon: 'wrench',
            color: '#b8860b',
            r: 1.6,
            hidden: true
        };

        // ---------- Pavilyun mall ----------
        const pav = U.facadeBox(30, 14, 20, '#f3ede2', '#86bcd6', '#d8c29b');
        pav.position.set(0, SLAB_H + 7, -46);
        scene.add(pav);
        box(0, -46, 30, 20);
        mapRect(0, -46, 30, 20, '#f3c9a0');
        // glass entrance hall with a slanted gold-framed crystal canopy
        const gold = U.M('#c9a24b')
          , pglass = new THREE.MeshToonMaterial({
            color: '#9fd0e8',
            gradientMap: U.grad,
            transparent: true,
            opacity: 0.75
        });
        U.mesh(U.roundedBox(12, 9, 3, 0.2), pglass, 0, SLAB_H + 4.5, -35.4, scene);
        box(0, -35.4, 12, 3);
        for (const dx of [-6, -3, 0, 3, 6])
            U.mesh(new THREE.BoxGeometry(0.18,9,3.1), gold, dx, SLAB_H + 4.5, -35.4, scene);
        for (const dy of [3, 6])
            U.mesh(new THREE.BoxGeometry(12.2,0.16,3.1), gold, 0, SLAB_H + dy, -35.4, scene);
        const can = U.mesh(U.roundedBox(14, 0.4, 5, 0.15), pglass, 0, SLAB_H + 9.4, -34.6, scene);
        can.rotation.x = -0.18;
        U.mesh(U.roundedBox(14.2, 0.25, 0.25, 0.08), gold, 0, SLAB_H + 9.0, -32.2, scene);
        U.signMesh('PAVILYUN', '#fffaf0', '#8a6a2f', 12, 2.2, scene, 0, SLAB_H + 11.6, -35.94);
        // gold horizontal stripes on the cream walls
        for (const dy of [2.5, 7, 11.5])
            U.mesh(new THREE.BoxGeometry(30.3,0.3,20.3), gold, 0, SLAB_H + dy, -46, scene);
        // big LED screen on the corner
        U.signMesh('JOM SHOPPING! SALE 70%', '#2c1b4a', '#ffd34d', 7, 4, scene, 10.5, SLAB_H + 9, -35.95);
        // office tower behind (blue glass)
        const ptw = U.facadeBox(14, 22, 10, '#4f6f8f', '#9fd0e8', '#3a5068');
        ptw.position.set(-3, SLAB_H + 14 + 11, -50);
        scene.add(ptw);
        // crystal fountain: stacked crystal bowls on the front plaza
        {
            const fx = -10
              , fz = -33.2
              , cry = new THREE.MeshToonMaterial({
                color: '#c9b8f0',
                gradientMap: U.grad,
                transparent: true,
                opacity: 0.85
            });
            U.mesh(U.cylGeo(2.0, 2.2, 0.5, 20), U.M('#e2d6bd'), fx, SLAB_H + 0.25, fz, scene);
            U.mesh(U.cylGeo(1.8, 1.8, 0.1, 20), U.groundMat('water', 0.2), fx, SLAB_H + 0.52, fz, scene);
            for (const [y,r] of [[1.0, 1.3], [1.9, 0.95], [2.7, 0.65], [3.4, 0.4]]) {
                U.mesh(U.cylGeo(r, r * 0.3, 0.35, 12), cry, fx, SLAB_H + y, fz, scene);
                U.mesh(U.cylGeo(0.12, 0.16, 0.9, 8), cry, fx, SLAB_H + y - 0.45, fz, scene);
            }
            U.mesh(U.sphereGeo(0.25, 10), U.M('#fff2c4'), fx, SLAB_H + 3.9, fz, scene);
            circle(fx, fz, 2.3, 1);
        }
        pois.pavilyun = {
            name: 'Pavilyun Bukit Bintang',
            x: 0,
            z: -33,
            icon: 'bag',
            color: '#8a6a2f'
        };

        // ---------- Balai Polis ----------
        const pol = U.facadeBox(18, 8, 14, '#ffffff', '#2e4a72', '#2e4a72');
        pol.position.set(-44, SLAB_H + 4, -48);
        scene.add(pol);
        box(-44, -48, 18, 14);
        mapRect(-44, -48, 18, 14, '#c9d6ee');
        const pdrm = U.M('#1c2a6b')
          , white = U.M('#ffffff');
        U.mesh(U.roundedBox(18.2, 1.2, 14.2, 0.3), pdrm, -44, SLAB_H + 7.6, -48, scene);
        // hipped blue roof
        const hip = U.mesh(new THREE.ConeGeometry(1,1,4,1).rotateY(Math.PI / 4), U.M('#2b4aa0'), -44, SLAB_H + 9.8, -48, scene);
        hip.scale.set(13.4, 3.4, 10.4);
        // blue-and-white checked band (PDRM style) under the eaves
        {
            const c = document.createElement('canvas');
            c.width = 256;
            c.height = 16;
            const x = c.getContext('2d');
            for (let i = 0; i < 32; i++)
                for (let j = 0; j < 2; j++) {
                    x.fillStyle = (i + j) % 2 ? '#ffffff' : '#1c2a6b';
                    x.fillRect(i * 8, j * 8, 8, 8);
                }
            const t = new THREE.CanvasTexture(c);
            t.wrapS = THREE.RepeatWrapping;
            t.repeat.set(2, 1);
            const band = new THREE.Mesh(new THREE.PlaneGeometry(18,0.6),new THREE.MeshBasicMaterial({
                map: t
            }));
            band.position.set(-44, SLAB_H + 6.7, -40.93);
            scene.add(band);
        }
        U.signMesh('BALAI POLIS', '#1c2a6b', '#ffffff', 8, 1.4, scene, -44, SLAB_H + 5.4, -40.94);
        // crest: gold ring with a blue centre
        U.mesh(U.cylGeo(0.85, 0.85, 0.12, 20), U.M('#e6b422'), -49.8, SLAB_H + 5.4, -40.9, scene).rotation.x = Math.PI / 2;
        U.mesh(U.cylGeo(0.6, 0.6, 0.14, 20), pdrm, -49.8, SLAB_H + 5.4, -40.88, scene).rotation.x = Math.PI / 2;
        // entrance porch on columns
        U.mesh(U.roundedBox(8, 0.5, 3.4, 0.15), pdrm, -44, SLAB_H + 3.6, -39.4, scene);
        for (const dx of [-3.6, 3.6]) {
            U.mesh(U.cylGeo(0.22, 0.22, 3.4, 10), white, -44 + dx, SLAB_H + 1.7, -38.0, scene);
            circle(-44 + dx, -38.0, 0.35);
        }
        // blue POLIS lamp over the door
        U.signMesh('POLIS', '#2f6bff', '#ffffff', 1.8, 0.55, scene, -44, SLAB_H + 4.25, -37.68);
        // flagpoles: Jalur Gemilang and the PDRM flag
        function flagTex(kind) {
            const c = document.createElement('canvas');
            c.width = 168;
            c.height = 84;
            const x = c.getContext('2d');
            if (kind === 'my') {
                for (let i = 0; i < 14; i++) {
                    x.fillStyle = i % 2 ? '#ffffff' : '#cc0001';
                    x.fillRect(0, i * 6, 168, 6);
                }
                x.fillStyle = '#010066';
                x.fillRect(0, 0, 84, 48);
                x.fillStyle = '#ffcc00';
                x.beginPath();
                x.arc(32, 24, 15, 0, 7);
                x.fill();
                x.fillStyle = '#010066';
                x.beginPath();
                x.arc(37, 24, 13, 0, 7);
                x.fill();
                x.fillStyle = '#ffcc00';
                x.beginPath();
                for (let k = 0; k < 28; k++) {
                    const a = k * Math.PI / 14 - Math.PI / 2
                      , rr = k % 2 ? 4.5 : 11;
                    x.lineTo(60 + Math.cos(a) * rr, 24 + Math.sin(a) * rr);
                }
                x.fill();
            } else {
                x.fillStyle = '#1c2a6b';
                x.fillRect(0, 0, 168, 84);
                x.fillStyle = '#e6b422';
                x.beginPath();
                x.arc(84, 42, 24, 0, 7);
                x.fill();
                x.fillStyle = '#1c2a6b';
                x.beginPath();
                x.arc(84, 42, 17, 0, 7);
                x.fill();
                x.fillStyle = '#ffffff';
                x.font = 'bold 14px sans-serif';
                x.textAlign = 'center';
                x.fillText('PDRM', 84, 47);
            }
            return new THREE.CanvasTexture(c);
        }
        [['my', -52.5], ['pdrm', -50.6]].forEach( ([k,fx]) => {
            U.mesh(U.cylGeo(0.07, 0.09, 8, 8), U.M('#c9ced6'), fx, SLAB_H + 4, -38.6, scene);
            circle(fx, -38.6, 0.25);
            const f = new THREE.Mesh(new THREE.PlaneGeometry(2.2,1.1),new THREE.MeshBasicMaterial({
                map: flagTex(k),
                side: THREE.DoubleSide
            }));
            f.position.set(fx + 1.15, SLAB_H + 7.3, -38.6);
            f.userData.noBatch = true;
            scene.add(f);
            updaters.push( (dt, t) => {
                f.rotation.y = Math.sin(t * 2.2 + fx) * 0.18;
            }
            );
        }
        );
        pois.police = {
            name: 'Balai Polis',
            x: -44,
            z: -37,
            icon: 'police',
            color: '#2e4a72'
        };

        // ---------- City blocks: offices, condos, shophouses, kampung ----------
        const BLD = MGC.buildings;
        const clearZones = [];
        // keep trees away from shop signs and entrances
        const homes = [];
        const ctx = {
            rnd,
            box,
            circle,
            surface,
            colliders,
            mapRect,
            base: SLAB_H,
            poi: (id, p) => {
                pois[id] = p;
            }
            ,
            clear: (x, z, r) => clearZones.push({
                x,
                z,
                r
            }),
            home: h => homes.push(h)
        };
        const SHOP_ROW = {
            0: {
                id: 'clothes',
                sign: 'KEDAI BAJU AISYAH',
                name: 'Kedai Baju Aisyah',
                bg: '#f2a0b5',
                fg: '#3d3326',
                icon: 'shirt',
                color: '#d0688a'
            },
            1: {
                id: 'barber',
                sign: 'KEDAI GUNTING RAJ',
                name: 'Kedai Gunting Raj',
                bg: '#2e4a72',
                fg: '#ffffff',
                icon: 'scissors',
                pole: true
            },
            2: {
                id: 'furniture',
                sign: 'PERABOT JAYA',
                name: 'Perabot Jaya',
                bg: '#8a5a35',
                fg: '#fffaf0',
                icon: 'sofa'
            },
            3: {
                id: 'tealuv',
                sign: 'TEALUV',
                name: 'TeaLuv',
                bg: '#5f259f',
                fg: '#ffffff',
                icon: 'cup'
            },
            4: {
                id: 'boostz',
                sign: 'BOOSTZ JUICE',
                name: 'Boostz Juice',
                bg: '#e5007d',
                fg: '#ffd200',
                icon: 'cup'
            },
        };
        const SHOP_ROW_B = {
            0: {
                id: 'chagii',
                sign: 'CHAGII',
                name: 'ChaGii',
                bg: '#7a1f2b',
                fg: '#f2d9a6',
                icon: 'cup'
            },
            1: {
                id: 'joya',
                sign: 'Joya GROCER',
                name: 'Joya Grocer',
                bg: '#ffffff',
                fg: '#07864a',
                icon: 'grocer',
                color: '#07864a'
            },
            2: {
                id: 'club',
                sign: 'ZOOQ · NIGHT CLUB',
                name: 'Zooq Club',
                bg: '#1b0f2e',
                fg: '#ff4fd8',
                icon: 'disco',
                color: '#b03ad8'
            },
            3: {
                id: 'shoes',
                sign: 'KEDAI KASUT AH LEK',
                name: 'Kedai Kasut Ah Lek',
                bg: '#2c2620',
                fg: '#ffd34d',
                icon: 'shoe',
                color: '#b8860b'
            },
            4: {
                id: 'speedmart',
                sign: '88 SPEEDMART',
                name: '88 Speedmart',
                bg: '#ffffff',
                fg: '#e0231c',
                icon: 'mart',
                color: '#e0231c'
            }
        };
        for (const b of blocks) {
            if (b.kind === 'offices') {
                const d = (b.d - 10) / 2
                  , w = b.w - 8;
                for (let k = 0; k < 2; k++) {
                    const oz = b.z0 + 4 + d / 2 + k * (d + 2);
                    if (b.ci === 3 && b.cj === 3 && k === 0) {
                        // Anytune Fitness: purple building with its door facing the road to the north
                        const gymB = U.facadeBox(w, 8, d, '#3a2a4a', '#b9a3e3', '#2c2620');
                        gymB.position.set(b.cx, SLAB_H + 4, oz);
                        scene.add(gymB);
                        U.mesh(U.roundedBox(w + 0.8, 0.7, d + 0.8, 0.3), U.M('#6a2c91'), b.cx, SLAB_H + 8.3, oz, scene);
                        U.mesh(U.roundedBox(2.4, 3, 0.25, 0.08), U.M('#6a2c91'), b.cx, SLAB_H + 1.5, oz - d / 2 - 0.05, scene);
                        U.signMesh('ANYTUNE FITNESS', '#6a2c91', '#ffffff', 10, 1.4, scene, b.cx, SLAB_H + 5.6, oz - d / 2 - 0.06, Math.PI);
                        box(b.cx, oz, w, d, 9);
                        mapRect(b.cx, oz, w, d, '#f0a39b');
                        pois.gym = {
                            name: 'Anytune Fitness',
                            x: b.cx,
                            z: oz - d / 2 - 1.4,
                            icon: 'dumbbell',
                            color: '#6a2c91',
                            r: 1.8
                        };
                        continue;
                    }
                    if (b.ci === 3 && b.cj === 3 && k === 1) {
                        // fast food pair facing the road to the south
                        const fz = oz
                          , front = oz + d / 2;
                        const mcb = U.facadeBox(9, 6, d, '#da291c', '#ffd27a', '#b51f14');
                        mcb.position.set(b.cx - 5, SLAB_H + 3, fz);
                        scene.add(mcb);
                        U.mesh(U.roundedBox(9.6, 0.7, d + 0.6, 0.3), U.M('#ffc72c'), b.cx - 5, SLAB_H + 6.3, fz, scene);
                        U.mesh(U.roundedBox(4, 0.25, 1.6, 0.1), U.M('#ffc72c'), b.cx - 5, SLAB_H + 3.2, front + 0.7, scene);
                        U.signMesh('MCB', '#da291c', '#ffc72c', 4, 1.6, scene, b.cx - 5, SLAB_H + 4.7, front + 0.06);
                        const ktc = U.facadeBox(9, 6, d, '#ffffff', '#86bcd6', '#c8102e');
                        ktc.position.set(b.cx + 5, SLAB_H + 3, fz);
                        scene.add(ktc);
                        const stripes = document.createElement('canvas');
                        stripes.width = 256;
                        stripes.height = 32;
                        {
                            const c = stripes.getContext('2d');
                            for (let i = 0; i < 8; i++) {
                                c.fillStyle = i % 2 ? '#ffffff' : '#c8102e';
                                c.fillRect(i * 32, 0, 32, 32);
                            }
                        }
                        U.mesh(U.roundedBox(9.6, 1.2, d + 0.6, 0.2), new THREE.MeshToonMaterial({
                            map: new THREE.CanvasTexture(stripes),
                            gradientMap: U.grad
                        }), b.cx + 5, SLAB_H + 6.5, fz, scene);
                        U.signMesh('KTC', '#c8102e', '#ffffff', 4, 1.6, scene, b.cx + 5, SLAB_H + 4.7, front + 0.06);
                        box(b.cx - 5, fz, 9, d, 7);
                        box(b.cx + 5, fz, 9, d, 7);
                        mapRect(b.cx - 5, fz, 9, d, '#f3a39b');
                        mapRect(b.cx + 5, fz, 9, d, '#f6d0d0');
                        pois.mcb = {
                            name: 'MCB',
                            x: b.cx - 5,
                            z: front + 1.6,
                            icon: 'burger',
                            color: '#da291c',
                            r: 1.8
                        };
                        pois.ktc = {
                            name: 'KTC',
                            x: b.cx + 5,
                            z: front + 1.6,
                            icon: 'drumstick',
                            color: '#c8102e',
                            r: 1.8
                        };
                        // DRIVE-THRU on the kerb side of both: an order speaker with a lit menu board, then a pickup window in the front wall
                        extras.driveThru = [];
                        for (const [brand,cx,col,col2] of [['mcb', b.cx - 5, '#da291c', '#ffc72c'], ['ktc', b.cx + 5, '#c8102e', '#ffffff']]) {
                            const spk = {
                                x: cx - 3.3,
                                z: front + 2.3
                            }
                              , win = {
                                x: cx + 2.6,
                                z: front + 0.02
                            };
                            // menu board on two posts
                            for (const dx of [-0.7, 0.7])
                                U.mesh(U.cylGeo(0.06, 0.06, 2.0, 8), U.M('#3a3f4b'), spk.x - 1.2 + dx, SLAB_H + 1.0, spk.z, scene);
                            solid(U.mesh(U.roundedBox(1.9, 1.3, 0.12, 0.05), U.M('#1b1f2a'), spk.x - 1.2, SLAB_H + 2.0, spk.z, scene));
                            const mc = document.createElement('canvas');
                            mc.width = 256;
                            mc.height = 176;
                            mc.dataset.notr = '1';
                            {
                                const x = mc.getContext('2d');
                                x.fillStyle = col;
                                x.fillRect(0, 0, 256, 176);
                                x.fillStyle = col2;
                                x.font = 'bold 28px sans-serif';
                                x.textAlign = 'center';
                                x.fillText(brand === 'mcb' ? 'MCB DRIVE-THRU' : 'KTC DRIVE-THRU', 128, 34);
                                x.fillStyle = '#fffaf0';
                                for (let i = 0; i < 6; i++) {
                                    x.fillRect(16 + (i % 3) * 80, 52 + Math.floor(i / 3) * 62, 66, 42);
                                }
                                x.fillStyle = col;
                                x.font = 'bold 13px sans-serif';
                                ['🍔', '🍟', '🥤', '🍗', '🍦', '☕'].forEach( (e, i) => {
                                    x.font = '26px sans-serif';
                                    x.fillText(e, 49 + (i % 3) * 80, 82 + Math.floor(i / 3) * 62);
                                }
                                );
                            }
                            const mb = new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.2),new THREE.MeshBasicMaterial({
                                map: new THREE.CanvasTexture(mc)
                            }));
                            mb.position.set(spk.x - 1.2, SLAB_H + 2.0, spk.z + 0.07);
                            scene.add(mb);
                            // speaker pillar
                            U.mesh(U.roundedBox(0.45, 1.3, 0.35, 0.08), U.M(col), spk.x, SLAB_H + 0.65, spk.z, scene);
                            U.mesh(U.cylGeo(0.13, 0.13, 0.05, 14), U.M('#2c2620'), spk.x, SLAB_H + 1.05, spk.z + 0.18, scene).rotation.x = Math.PI / 2;
                            U.mesh(new THREE.BoxGeometry(0.3,0.1,0.02), U.M('#7cff9a'), spk.x, SLAB_H + 0.75, spk.z + 0.18, scene);
                            circle(spk.x, spk.z, 0.35);
                            circle(spk.x - 1.2, spk.z, 0.3);
                            // pickup window: a lit hatch with a little canopy
                            U.mesh(new THREE.BoxGeometry(1.5,1.1,0.06), U.M('#cfe8f5'), win.x, SLAB_H + 1.55, win.z + 0.04, scene);
                            U.mesh(new THREE.BoxGeometry(1.7,0.12,0.7), U.M(col2 === '#ffffff' ? col : col2), win.x, SLAB_H + 2.25, win.z + 0.35, scene);
                            U.mesh(new THREE.BoxGeometry(1.7,0.08,0.35), U.M('#c9ced6'), win.x, SLAB_H + 1.0, win.z + 0.18, scene);
                            U.signMesh('DRIVE-THRU ➜', col, col2 === '#ffffff' ? '#ffffff' : col2, 2.2, 0.38, scene, win.x - 2.6, SLAB_H + 2.6, win.z + 0.06);
                            // painted lane arrows on the road kerb lane
                            for (let k = 0; k < 3; k++) {
                                const ar = new THREE.Mesh(new THREE.CircleGeometry(0.45,3),new THREE.MeshBasicMaterial({
                                    color: '#fffaf0'
                                }));
                                ar.rotation.x = -Math.PI / 2;
                                ar.rotation.z = -Math.PI / 2;
                                ar.position.set(cx - 3 + k * 2.6, 0.065, front + 6.4);
                                scene.add(ar);
                            }
                            extras.driveThru.push({
                                brand,
                                name: brand.toUpperCase(),
                                speaker: spk,
                                window: win,
                                lane: {
                                    x: spk.x,
                                    z: front + 6.4
                                },
                                pickup: {
                                    x: win.x,
                                    z: front + 6.4
                                }
                            });
                        }
                        continue;
                    }
                    BLD.office(scene, {
                        x: b.cx,
                        z: oz,
                        w,
                        d,
                        h: (D === 'bb' ? 20 : 14) + Math.floor(rnd() * 5) * 4
                    }, ctx);
                }
            }
            if (b.kind === 'hotels') {
                // tall glass hotel towers with rooftop names (Bukit Bintang)
                const HOTELS = ['HOTEL BINTANG LIMA', 'GRAND MILLENIA', 'THE WESTERNIN', 'HOTEL CAPSUL 88', 'SWISS-GARDENIA', 'JW MERIOT-ISH', 'IBIS-ISH STYLE'];
                const d = (b.d - 10) / 2
                  , w = b.w - 8;
                for (let k = 0; k < 2; k++) {
                    const oz = b.z0 + 4 + d / 2 + k * (d + 2)
                      , h = 30 + Math.floor(rnd() * 5) * 5;
                    BLD.office(scene, {
                        x: b.cx,
                        z: oz,
                        w,
                        d,
                        h,
                        glass: true,
                        wall: pick2(['#bcd6e4', '#c9e4de', '#e9d8b0'])
                    }, ctx);
                    const nm = HOTELS[Math.floor(rnd() * HOTELS.length)];
                    const face = k === 0 ? -1 : 1;
                    U.signMesh(nm, '#1b1f2a', ['#ffd34d', '#ffffff', '#ff4fd8', '#6fe3a6'][Math.floor(rnd() * 4)], Math.min(w - 2, 12), 1.3, scene, b.cx, SLAB_H + h + 1.3, oz + face * (d / 2 + 0.46), face > 0 ? 0 : Math.PI);
                    U.mesh(U.roundedBox(Math.min(w - 1.5, 12.5), 1.8, 0.4, 0.1), U.M('#1b1f2a'), b.cx, SLAB_H + h + 1.3, oz + face * (d / 2 + 0.2), scene);
                }
            }
            if (b.kind === 'condos') {
                const d = 7
                  , w = b.w - 9;
                for (let k = 0; k < 2; k++)
                    BLD.condo(scene, {
                        x: b.cx,
                        z: b.z0 + 5.5 + k * (b.d - 11),
                        w,
                        d,
                        h: 21 + Math.floor(rnd() * 4) * 3.5
                    }, ctx);
            }
            if (b.kind === 'shophouses') {
                const D = Math.min(12, (b.d - 3) / 2)
                  , len = b.w - 3;
                const shops = b.shops;
                // the first plain shophouse row gets the pet shop in its middle unit
                const petRow = !shops && !pois.petshop ? {
                    2: {
                        id: 'petshop',
                        sign: 'MEOW WOOF PET SHOP',
                        name: 'Meow Woof Pet Shop',
                        bg: '#2bb3a3',
                        fg: '#ffffff',
                        icon: 'paw',
                        color: '#2bb3a3'
                    }
                } : null;
                BLD.shophouseRow(scene, {
                    x: b.cx,
                    z: b.z1 - 1.6 - D / 2,
                    len,
                    depth: D,
                    rot: 0,
                    special: shops ? SHOP_ROW : petRow
                }, ctx);
                BLD.shophouseRow(scene, {
                    x: b.cx,
                    z: b.z0 + 1.6 + D / 2,
                    len,
                    depth: D,
                    rot: Math.PI,
                    special: shops ? SHOP_ROW_B : null
                }, ctx);
                b.noTreeZ = true;
            }
            if (b.kind === 'banks') {
                const west = b.i === 0
                  , rot = west ? Math.PI / 2 : -Math.PI / 2
                  , x = west ? b.x1 - 8 : b.x0 + 8;
                const styles = west ? ['maybenk', 'pablik'] : ['ambenk', 'cimba'];
                BLD.bankTower(scene, {
                    x,
                    z: b.cz - 8.5,
                    rot,
                    style: styles[0]
                }, ctx);
                BLD.bankTower(scene, {
                    x,
                    z: b.cz + 8.5,
                    rot,
                    style: styles[1]
                }, ctx);
            }
            if (b.kind === 'recycle')
                buildRecycle(b);
            if (b.kind === 'sports')
                BLD.sportsCentre(scene, {
                    x: b.cx,
                    z: b.z0 + 8.5,
                    rot: Math.PI
                }, ctx);
            if (b.kind === 'jpj')
                BLD.jpj(scene, {
                    x: b.x1 - 14.4,
                    z: b.cz,
                    rot: -Math.PI / 2
                }, ctx);
            // east ring: faces the inner road to the west
            if (b.kind === 'proten')
                BLD.showroom(scene, {
                    x: b.cx,
                    z: b.z1 - 15.2,
                    rot: 0
                }, ctx);
            // north ring: faces south
            if (b.kind === 'masjid')
                BLD.masjid(scene, {
                    x: b.cx,
                    z: b.z1 - 11,
                    rot: 0
                }, ctx);
            // faces the inner road
            if (b.kind === 'tokong')
                BLD.tokong(scene, {
                    x: b.cx,
                    z: b.z1 - 11,
                    rot: 0
                }, ctx);
            if (b.kind === 'kuil')
                BLD.kuil(scene, {
                    x: b.x0 + 10.5,
                    z: b.cz,
                    rot: -Math.PI / 2
                }, ctx);
            if (b.kind === 'motorshop')
                BLD.motorShop(scene, {
                    x: b.x0 + 6.5,
                    z: b.cz,
                    rot: Math.PI / 2
                }, ctx);
            // west ring: faces east
            if (b.kind === 'teres') {
                BLD.terraceRow(scene, {
                    x: b.cx,
                    z: b.z1 - 9.4,
                    D: 6.8,
                    rot: 0,
                    n: 4,
                    homes: [`teres_${b.tag}_1`, `teres_${b.tag}_2`, 'house_teres', `teres_${b.tag}_4`],
                    name: 'Rumah Teres 2 Tingkat',
                    no0: 1
                }, ctx);
                // back-to-back row facing the other street (both 6.8 m deep, so the two rows meet at the back instead of overlapping: overlapping walls flickered)
                BLD.terraceRow(scene, {
                    x: b.cx,
                    z: b.z0 + 9.4,
                    D: 6.8,
                    rot: Math.PI,
                    n: 4,
                    seed: 2,
                    homes: [5, 6, 7, 8].map(n => `teres_${b.tag}_${n}`),
                    name: 'Rumah Teres 2 Tingkat',
                    no0: 5
                }, ctx);
            }
            if (b.kind === 'banglo')
                BLD.bungalow(scene, {
                    x: b.cx,
                    z: b.z0 + 16,
                    rot: Math.PI,
                    id: 'house_banglo',
                    name: 'Banglo Bukit Damai'
                }, ctx);
            if (b.kind === 'kampung') {
                const melayu = b.melayu;
                const cols = Math.max(1, Math.floor((b.w - 4) / 10))
                  , rows = Math.max(1, Math.floor((b.d - 4) / 10));
                for (let a = 0; a < cols; a++)
                    for (let c = 0; c < rows; c++) {
                        const skip = rnd() < 0.2;
                        const hx = b.x0 + 2 + (a + 0.5) * ((b.w - 4) / cols)
                          , hz = b.z0 + 2 + (c + 0.5) * ((b.d - 4) / rows);
                        if (melayu && a === 0 && c === 0) {
                            BLD.rumahMelayu(scene, {
                                x: hx + 1,
                                z: hz + 2.5,
                                rot: Math.PI,
                                id: 'house_melayu',
                                name: 'Rumah Melayu Tradisional'
                            }, ctx);
                            continue;
                        }
                        if (skip)
                            continue;
                        BLD.kampungHouse(scene, {
                            x: hx,
                            z: hz,
                            rot: c === 0 ? Math.PI : 0,
                            home: true,
                            id: `kp_${b.tag}_${a}${c}`,
                            name: `Rumah Kampung ${String.fromCharCode(65 + ((b.i * 7 + b.j) % 26))}-${a + 1}${c + 1}`
                        }, ctx);
                    }
            }
            if (b.kind === 'condos' && !b.mutiara) {
                // every condo block has a lobby on its road side with a few units for sale
                const lz = b.z1 - 0.8
                  , lx = b.cx
                  , lid = `lobby_${b.tag}`
                  , nm = ['Kondo Angsana', 'Residensi Cempaka', 'Kondo Melati', 'Pangsapuri Kenanga', 'Kondo Seroja', 'Kondo Teratai', 'Residensi Bunga Raya', 'Pangsapuri Dahlia'][(b.i * 3 + b.j) % 8];
                U.mesh(U.roundedBox(5, 3.2, 1.2, 0.2), U.M('#fffaf0'), lx, SLAB_H + 1.6, lz - 1.2, scene);
                U.mesh(new THREE.BoxGeometry(2.4,2.4,0.1), U.M('#86bcd6'), lx, SLAB_H + 1.2, lz - 0.55, scene);
                U.signMesh(nm.toUpperCase(), '#1f6f78', '#fffaf0', 4.6, 0.56, scene, lx, SLAB_H + 2.78, lz - 0.52);
                // on the lobby front, under the block's overhang (it was hidden behind it)
                const sign = BLD.saleSign(scene, lx + 3.4, SLAB_H, lz + 0.2, 0, 'UNIT KONDO DIJUAL');
                colliders.push(Object.assign(U.boxCollider(sign), {
                    active: () => sign.visible && !!sign.parent
                }));
                pois[lid] = {
                    name: nm,
                    x: lx,
                    z: lz + 0.5,
                    icon: 'house',
                    color: '#1f6f78',
                    r: 1.8,
                    out: [0, 1.4],
                    hidden: true,
                    lobby: true
                };
                ['3-1', '5-2', '8-4', '10-1', '14-3', '16-2'].forEach(u => homes.push({
                    id: `condo_${b.tag}_${u}`,
                    poi: lid,
                    type: 'condo',
                    name: `${nm} · Unit ${u}`,
                    x: lx,
                    z: lz + 0.5,
                    out: [0, 1.4],
                    sign,
                    lobby: lid
                }));
                clearZones.push({
                    x: lx,
                    z: lz + 1,
                    r: 5
                });
            }
            if (b.kind === 'condos' && b.mutiara) {
                // lobby of Kondo Seri Mutiara (unit 12-3 for sale), on the road side of the nearer tower
                const lz = b.z1 - 0.8
                  , lx = b.cx;
                U.mesh(U.roundedBox(5, 3.2, 1.2, 0.2), U.M('#fffaf0'), lx, SLAB_H + 1.6, lz - 1.2, scene);
                U.mesh(new THREE.BoxGeometry(2.4,2.4,0.1), U.M('#86bcd6'), lx, SLAB_H + 1.2, lz - 0.55, scene);
                U.signMesh('KONDO SERI MUTIARA', '#2e4a72', '#ffd34d', 4.6, 0.56, scene, lx, SLAB_H + 2.78, lz - 0.52);
                // on the lobby front, under the block's overhang (it was hidden behind it)
                const sign = BLD.saleSign(scene, lx + 3.4, SLAB_H, lz + 0.2, 0, 'UNIT KONDO DIJUAL');
                colliders.push(Object.assign(U.boxCollider(sign), {
                    active: () => sign.visible && !!sign.parent
                }));
                pois.house_condo = {
                    name: 'Kondo Seri Mutiara',
                    x: lx,
                    z: lz + 0.5,
                    icon: 'house',
                    color: '#2e4a72',
                    r: 1.8,
                    out: [0, 1.4],
                    hidden: true,
                    lobby: true
                };
                ['12-3', '2-1', '6-4', '9-2', '15-1', '18-3'].forEach( (u, k) => homes.push({
                    id: k === 0 ? 'house_condo' : `condo_10_${u}`,
                    poi: 'house_condo',
                    type: 'condo',
                    name: `Kondo Seri Mutiara · Unit ${u}`,
                    x: lx,
                    z: lz + 0.5,
                    out: [0, 1.4],
                    sign,
                    lobby: 'house_condo'
                }));
                clearZones.push({
                    x: lx,
                    z: lz + 1,
                    r: 5
                });
            }
        }

        // ---------- Roadside billboards ----------
        const billboards = [];
        {
            let n = 0;
            const okKinds = ['offices', 'hotels', 'condos', 'shophouses', 'petrol', 'workshop', 'pavilyun', 'sports', 'banks', 'teres', 'police', 'mamak'];
            const nearRoad = v => ROADS.some(r => Math.abs(Math.abs(v - r) - 6) < 0.6);
            for (const b of blocks) {
                if (n >= BLD.ADS.length || !okKinds.includes(b.kind))
                    continue;
                // try each side: [x, z, rot] with the panel facing the road
                const sides = [[b.cx + b.w * 0.25, b.z0 + 1.2, Math.PI], [b.cx - b.w * 0.25, b.z1 - 1.2, 0], [b.x0 + 1.2, b.cz + b.d * 0.25, -Math.PI / 2], [b.x1 - 1.2, b.cz - b.d * 0.25, Math.PI / 2]];
                for (const [x,z,rot] of sides) {
                    const edge = rot === 0 ? b.z1 : rot === Math.PI ? b.z0 : rot > 0 ? b.x1 : b.x0;
                    if (!nearRoad(edge))
                        continue;
                    const along = Math.abs(rot) === Math.PI / 2;
                    const px = [-2.6, 0, 2.6].map(o => along ? [x, z + o] : [x + o, z]);
                    if (px.some( ([qx,qz]) => colliders.some(c => c.type === 'box' ? qx > c.minX - 0.7 && qx < c.maxX + 0.7 && qz > c.minZ - 0.7 && qz < c.maxZ + 0.7 : Math.hypot(qx - c.x, qz - c.z) < c.r + 0.9)))
                        continue;
                    if (Object.values(pois).some(p => Math.hypot(p.x - x, p.z - z) < 7))
                        continue;
                    billboards.push({
                        x,
                        z,
                        rot
                    });
                    BLD.billboard(scene, {
                        x,
                        z,
                        rot,
                        ad: BLD.ADS[(n++ + (D === 'bb' ? 5 : 0)) % BLD.ADS.length]
                    }, ctx);
                    break;
                }
            }
        }

        // Register only road signs that remain after entrance clearance.
        // A car or motor hitting a post at speed knocks it flat (it's solid on foot and at walking pace).
        for (const sign of roadsideSigns)
            if (sign.parent) {
                const c = U.boxCollider(sign.children[0]);
                c.kind = 'sign';
                c.obj = sign;
                c.knockAt = 2.5;
                c.active = () => !sign.userData.down;
                colliders.push(c);
            }

        // ---------- Vegetation & street furniture ----------
        const insideCollider = (x, z, pad) => colliders.some(c => c.type === 'box' ? x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad : Math.hypot(x - c.x, z - c.z) < c.r + pad);
        const spots = []
          , hedges = []
          , tufts = []
          , lamps = [];
        const treeType = b => {
            const r = rnd();
            if (b.kind === 'park')
                return r < 0.45 ? 'rain' : 'palm';
            if (b.kind === 'kampung')
                return r < 0.55 ? 'palm' : 'round';
            if (b.kind === 'klcc')
                return 'palm';
            return r < 0.25 ? 'flower' : r < 0.35 ? 'palm' : 'round';
        }
        ;
        for (const b of blocks) {
            if (b.kind === 'petrol' || b.kind === 'workshop')
                continue;
            const step = 9
              , edge = [];
            if (!b.noTreeZ)
                for (let x = b.x0 + 2.5; x <= b.x1 - 2.5; x += step) {
                    edge.push([x, b.z0 + 1.6, Math.PI / 2]);
                    edge.push([x, b.z1 - 1.6, -Math.PI / 2]);
                }
            for (let z = b.z0 + 2.5 + step; z <= b.z1 - 2.5 - step; z += step) {
                edge.push([b.x0 + 1.6, z, Math.PI]);
                edge.push([b.x1 - 1.6, z, 0]);
            }
            for (const [x,z] of edge)
                spots.push({
                    x,
                    z,
                    y: SLAB_H,
                    type: treeType(b),
                    s: 0.85 + rnd() * 0.35
                });
            if (b.kind === 'park')
                for (let k = 0; k < 14; k++) {
                    const a = k / 14 * Math.PI * 2;
                    spots.push({
                        x: LK.x + Math.cos(a) * (LK.rx + 4.5),
                        z: LK.z + Math.sin(a) * (LK.rz + 3.8),
                        y: SLAB_H,
                        type: k % 2 ? 'rain' : 'palm',
                        s: 0.8 + rnd() * 0.3
                    });
                }
            // hedges between trees
            if (b.kind !== 'shophouses' && b.kind !== 'mamak')
                for (const [x,z,rot] of edge) {
                    const hx = Math.abs(rot) === Math.PI / 2 ? x + 4.5 : x;
                    let hz = Math.abs(rot) === Math.PI / 2 ? z : z + 4.5;
                    // Behind Balai Polis, leave room for the player's 0.9-wide body
                    // between the hedge lobes and the wall, with a little sliding clearance.
                    if (b.kind === 'police' && z === b.z0 + 1.6)
                        hz -= 0.3;
                    if (hx < b.x1 - 2 && hz < b.z1 - 2)
                        hedges.push({
                            x: hx,
                            z: hz,
                            y: SLAB_H,
                            rot: Math.abs(rot) === Math.PI / 2 ? 0 : Math.PI / 2
                        });
                }
            // lamps: one per edge midpoint and quarter points, arm reaching over the road
            for (const t of [0.25, 0.75]) {
                lamps.push({
                    x: U.lerp(b.x0, b.x1, t),
                    z: b.z1 - 0.5,
                    y: SLAB_H,
                    rot: -Math.PI / 2
                }, {
                    x: U.lerp(b.x0, b.x1, t),
                    z: b.z0 + 0.5,
                    y: SLAB_H,
                    rot: Math.PI / 2
                });
                lamps.push({
                    x: b.x1 - 0.5,
                    z: U.lerp(b.z0, b.z1, t),
                    y: SLAB_H,
                    rot: 0
                }, {
                    x: b.x0 + 0.5,
                    z: U.lerp(b.z0, b.z1, t),
                    y: SLAB_H,
                    rot: Math.PI
                });
            }
            if (b.kind === 'park' || b.kind === 'kampung')
                for (let k = 0; k < 40; k++)
                    tufts.push({
                        x: U.lerp(b.x0 + 2, b.x1 - 2, rnd()),
                        z: U.lerp(b.z0 + 2, b.z1 - 2, rnd()),
                        y: SLAB_H
                    });
        }
        // ---------- Gerai tepi jalan: roadside snack stalls (goreng pisang, cucur, keropok lekor · apam balik) ----------
        // A beach umbrella over a cart, a big kuali of oil on a gas ring (or the apam balik griddle), a glass display box piled
        // with fritters, paper bags, a cardboard price sign, an LPG tank and the seller on a plastic stool. Placed on pavement
        // corners that are free (no building, sign, bin or lamp) and spread far apart; same spots for every player (own seed).
        {
            const gr = U.seeded(D === 'bb' ? 7311 : 7307)
              , GERAI = [];
            const NAMES = {
                goreng: ['Goreng Pisang Mak Jah', 'Gerai Cucur Pak Mat', 'Goreng-Goreng Kak Ton'],
                apam: ['Apam Balik Ah Seng', 'Apam Balik Uncle Lim', 'Ban Chang Kuih Ah Hock']
            };
            const cands = [];
            for (const b of blocks) {
                if (['petrol', 'workshop', 'alor', 'klcc', 'police', 'park'].includes(b.kind))
                    continue;
                for (const t of [0.12, 0.5, 0.88]) {
                    cands.push({
                        x: U.lerp(b.x0, b.x1, t),
                        z: b.z1 - 2.1,
                        rot: 0
                    }, {
                        x: U.lerp(b.x0, b.x1, t),
                        z: b.z0 + 2.1,
                        rot: Math.PI
                    });
                    cands.push({
                        x: b.x1 - 2.1,
                        z: U.lerp(b.z0, b.z1, t),
                        rot: Math.PI / 2
                    }, {
                        x: b.x0 + 2.1,
                        z: U.lerp(b.z0, b.z1, t),
                        rot: -Math.PI / 2
                    });
                }
            }
            for (let k = cands.length - 1; k > 0; k--) {
                const m = Math.floor(gr() * (k + 1));
                [cands[k],cands[m]] = [cands[m], cands[k]];
            }
            const freeAt = c => !ROADS.some(rx => ROADS.some(rz => Math.abs(c.x - rx) < 10 && Math.abs(c.z - rz) < 10)) && Math.abs(c.x) < EXT - 4 && Math.abs(c.z) < EXT - 4 && !insideCollider(c.x, c.z, 1.9) && !Object.values(pois).some(p => Math.hypot(p.x - c.x, p.z - c.z) < 7) && !clearZones.some(q => Math.hypot(q.x - c.x, q.z - c.z) < q.r * 0.6) && !GERAI.some(q => Math.hypot(q.x - c.x, q.z - c.z) < 46);
            for (const c of cands) {
                if (GERAI.length >= 7)
                    break;
                if (freeAt(c))
                    GERAI.push(c);
            }
            const umbM = [U.M('#e0473a'), U.M('#fffaf0'), U.M('#3d7fd1'), U.M('#ffd34d')]
              , steel = U.M('#c9ced6')
              , dark = U.M('#2c2620')
              , sellers = [];
            const stocks = []
              , shuts = [];
            GERAI.forEach( (c, i) => {
                const kind = i % 2 ? 'apam' : 'goreng'
                  , name = NAMES[kind][Math.floor(i / 2) % 3];
                const g = new THREE.Group();
                g.position.set(c.x, SLAB_H, c.z);
                g.rotation.y = c.rot;
                scene.add(g);
                // the cart: a steel-topped table on wheels, facing the road (+z)
                U.mesh(U.roundedBox(1.8, 0.85, 0.85, 0.05), U.M(kind === 'goreng' ? '#3f8a5a' : '#c0392b'), 0, 0.43, 0, g);
                U.mesh(U.roundedBox(1.9, 0.06, 0.95, 0.02), steel, 0, 0.88, 0, g);
                for (const sx of [-0.7, 0.7]) {
                    const w = U.mesh(U.cylGeo(0.14, 0.14, 0.08, 12), dark, sx, 0.14, -0.45, g);
                    w.rotation.x = Math.PI / 2;
                }
                // striped beach umbrella
                U.mesh(U.cylGeo(0.03, 0.03, 2.4, 6), steel, -0.95, 1.2, -0.35, g);
                for (let s = 0; s < 8; s++) {
                    const seg = U.mesh(new THREE.ConeGeometry(1.5,0.5,8,1,true,s * Math.PI / 4,Math.PI / 4), umbM[(s + i) % 4], -0.95 + 0.6, 2.45, -0.15, g);
                    seg.material.side = THREE.DoubleSide;
                }
                U.mesh(U.sphereGeo(0.06, 6), umbM[0], -0.35, 2.72, -0.15, g);
                // glass display box piled with today's goods
                const glass = new THREE.MeshToonMaterial({
                    color: '#e8f6ff',
                    gradientMap: U.grad,
                    transparent: true,
                    opacity: 0.45
                });
                const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.8,0.42,0.5),glass);
                box2.position.set(0.45, 1.12, 0.12);
                box2.userData.noBatch = true;
                g.add(box2);
                U.mesh(new THREE.BoxGeometry(0.82,0.03,0.52), U.M('#e9e2d0'), 0.45, 0.92, 0.12, g);
                // today's stock (hidden after closing time, 9 pm: an empty stall)
                const stock = new THREE.Group();
                g.add(stock);
                const goods = kind === 'goreng' ? ['#e0a83a', '#d9963a', '#c98a3a', '#b8742a'] : ['#e8b85a', '#d9a24a'];
                for (let k = 0; k < 12; k++) {
                    const p = U.mesh(U.sphereGeo(0.055, 7), U.M(goods[k % goods.length]), 0.15 + (k % 6) * 0.11, 0.98 + Math.floor(k / 6) * 0.06, 0.02 + (k % 2) * 0.16, stock);
                    p.scale.set(1.6, 0.6, 0.8);
                }
                for (let k = 0; k < 5; k++)
                    U.mesh(U.roundedBox(0.16, 0.24, 0.06, 0.01), U.M('#d9c08a'), 0.95 - k * 0.04, 1.03, -0.3 + k * 0.03, stock);
                // paper bags
                if (kind === 'goreng') {
                    // gas ring + a wide kuali of hot oil with fritters bubbling, a wire strainer, the batter basin
                    U.mesh(U.cylGeo(0.22, 0.26, 0.18, 12), dark, -0.45, 1.0, 0.05, g);
                    U.mesh(new THREE.SphereGeometry(0.42,16,6,0,Math.PI * 2,Math.PI / 2,Math.PI / 2), U.M('#3a3330'), -0.45, 1.38, 0.05, g);
                    U.mesh(U.cylGeo(0.4, 0.4, 0.02, 16), U.M('#c98a2a'), -0.45, 1.24, 0.05, g);
                    for (let k = 0; k < 5; k++) {
                        const f = U.mesh(U.sphereGeo(0.05, 6), U.M('#e0a83a'), -0.45 + Math.cos(k * 1.3) * 0.2, 1.27, 0.05 + Math.sin(k * 1.3) * 0.2, stock);
                        f.scale.set(1.7, 0.5, 0.8);
                    }
                    const st = U.mesh(U.cylGeo(0.012, 0.012, 0.5, 4), steel, -0.05, 1.38, -0.2, g);
                    st.rotation.z = 1.0;
                    U.mesh(U.cylGeo(0.18, 0.14, 0.14, 12), U.M('#f2f2f2'), -0.8, 0.98, -0.25, g);
                    U.mesh(U.cylGeo(0.16, 0.16, 0.01, 12), U.M('#f3e2b8'), -0.8, 1.05, -0.25, g);
                } else {
                    // the apam balik griddle: a heavy round pan on a ring, batter cooking with crushed peanuts and sugar, a folded one waiting
                    U.mesh(U.cylGeo(0.22, 0.26, 0.16, 12), dark, -0.45, 0.99, 0.05, g);
                    U.mesh(U.cylGeo(0.36, 0.33, 0.07, 18), U.M('#3a3330'), -0.45, 1.1, 0.05, g);
                    U.mesh(U.cylGeo(0.31, 0.31, 0.02, 18), U.M('#e8b85a'), -0.45, 1.145, 0.05, stock);
                    for (let k = 0; k < 14; k++)
                        U.mesh(U.sphereGeo(0.015, 4), U.M('#c98a4a'), -0.45 + Math.cos(k * 2.1) * (0.06 + (k % 4) * 0.05), 1.16, 0.05 + Math.sin(k * 2.1) * (0.06 + (k % 4) * 0.05), stock);
                    const half = U.mesh(new THREE.CylinderGeometry(0.2,0.2,0.06,14,1,false,0,Math.PI), U.M('#d9a24a'), 0.0, 0.96, -0.28, stock);
                    half.rotation.y = 0.3;
                    U.mesh(U.cylGeo(0.08, 0.08, 0.1, 10), U.M('#f2f2f2'), -0.85, 0.96, -0.3, g);
                }
                stock.traverse(o => {
                    o.userData.noBatch = true;
                }
                );
                stocks[i] = stock;
                // the 'TUTUP' card hung on the cart after hours (noCull: the distance culler must never switch it back on while the stall is open)
                const shut = ( () => {
                    const cv2 = document.createElement('canvas');
                    cv2.width = 128;
                    cv2.height = 64;
                    const x2 = cv2.getContext('2d');
                    x2.fillStyle = '#d9c08a';
                    x2.fillRect(0, 0, 128, 64);
                    x2.fillStyle = '#b3261e';
                    x2.font = '800 34px Fredoka, sans-serif';
                    x2.textAlign = 'center';
                    x2.fillText('TUTUP', 64, 34);
                    x2.fillStyle = '#1f2a44';
                    x2.font = '600 13px Fredoka, sans-serif';
                    x2.fillText('BUKA 9 PAGI', 64, 54);
                    const m2 = new THREE.Mesh(new THREE.PlaneGeometry(0.6,0.3),new THREE.MeshBasicMaterial({
                        map: new THREE.CanvasTexture(cv2),
                        side: THREE.DoubleSide
                    }));
                    m2.position.set(0, 0.62, 0.44);
                    m2.userData.noBatch = true;
                    m2.userData.noCull = true;
                    m2.visible = false;
                    g.add(m2);
                    return m2;
                }
                )();
                shuts[i] = shut;
                // LPG tank, plastic stool and a cardboard price sign
                U.mesh(U.cylGeo(0.16, 0.16, 0.55, 10), U.M('#e8742a'), -1.2, 0.28, 0.15, g);
                U.mesh(U.cylGeo(0.06, 0.08, 0.1, 8), U.M('#7a7f87'), -1.2, 0.6, 0.15, g);
                U.mesh(U.cylGeo(0.17, 0.14, 0.42, 10), U.M(['#e0473a', '#2f6fd1'][i % 2]), 0.55, 0.21, -0.85, g);
                const lines = kind === 'goreng' ? ['PISANG GORENG 3/RM2', 'CUCUR UDANG 3/RM2', 'KEROPOK LEKOR RM3', 'KARIPAP 3/RM2 · KERIA'] : ['APAM BALIK NIPIS RM2', 'APAM BALIK TEBAL RM6', 'KACANG · JAGUNG · GULA', 'AIR TEBU RM3'];
                const cv = document.createElement('canvas');
                cv.width = 256;
                cv.height = 192;
                const x = cv.getContext('2d');
                x.fillStyle = '#d9c08a';
                x.fillRect(0, 0, 256, 192);
                x.fillStyle = '#b3261e';
                x.font = '700 26px Fredoka, sans-serif';
                x.textAlign = 'center';
                x.fillText(name.toUpperCase(), 128, 34, 240);
                x.fillStyle = '#1f2a44';
                x.font = '600 21px Fredoka, sans-serif';
                lines.forEach( (l, k) => x.fillText(l, 128, 74 + k * 32, 240));
                const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.0,0.75),new THREE.MeshBasicMaterial({
                    map: new THREE.CanvasTexture(cv),
                    side: THREE.DoubleSide
                }));
                sg.position.set(0.55, 1.75, 0.3);
                sg.userData.noBatch = true;
                g.add(sg);
                U.mesh(U.cylGeo(0.015, 0.015, 0.5, 4), steel, 0.55, 1.36, 0.3, g);
                // the seller, standing behind the cart (animated in the updater, never merged into the static batch)
                if (MGC.makeCharacter) {
                    const app = MGC.randomAppearance(U.seeded(900 + i), kind === 'goreng' ? {
                        gender: i % 4 ? 1 : 0
                    } : {
                        gender: 0
                    });
                    if (kind === 'goreng' && app.gender === 1)
                        Object.assign(app, {
                            shirtStyle: 4,
                            headwear: 5,
                            skin: 3
                        });
                    else if (kind === 'goreng')
                        Object.assign(app, {
                            shirtStyle: 0,
                            headwear: 7,
                            skin: 4
                        });
                    else
                        Object.assign(app, {
                            shirtStyle: 0,
                            skin: 1,
                            hairColor: 7,
                            headwear: 0,
                            glasses: i % 3 ? 0 : 1
                        });
                    const m = MGC.makeCharacter(app);
                    m.group.position.set(-0.3, 0, -0.78);
                    g.add(m.group);
                    // standing at the kuali / griddle
                    m.group.traverse(o => {
                        o.userData.noBatch = true;
                    }
                    );
                    sellers.push({
                        m,
                        ph: i,
                        i
                    });
                }
                // collider (cart + stool), keep trees off, the poi you order at (in front, on the road side)
                const cs = Math.cos(c.rot)
                  , sn = Math.sin(c.rot)
                  , swap = Math.abs(sn) > 0.5;
                box(c.x - sn * 0.35, c.z - cs * 0.35, swap ? 2.0 : 2.6, swap ? 2.6 : 2.0, 2);
                clearZones.push({
                    x: c.x,
                    z: c.z,
                    r: 3.5
                });
                pois['stall_gerai' + i] = {
                    name,
                    x: c.x + sn * 1.45,
                    z: c.z + cs * 1.45,
                    icon: 'bowl',
                    color: kind === 'goreng' ? '#3f8a5a' : '#c0392b',
                    r: 1.5,
                    stall: kind,
                    street: true
                };
                mapRect(c.x, c.z, 2.2, 2.2, kind === 'goreng' ? '#9fd3b0' : '#f2a99f');
            }
            );
            extras.gerai = GERAI.map( (c, i) => ({
                x: c.x,
                z: c.z,
                kind: i % 2 ? 'apam' : 'goreng',
                stock: stocks[i],
                shut: shuts[i],
                seller: (sellers.find(q => q.i === i) || {}).m || null
            }));
            if (sellers.length)
                updaters.push( (dt, t) => {
                    for (const s of sellers) {
                        if (!s.m.group.visible)
                            continue;
                        s.m.animate(dt, 0, false);
                        s.m.head.rotation.y = Math.sin(t * 0.6 + s.ph) * 0.5;
                    }
                }
                );
        }
        const near = (list, x, z, r) => list.some(o => Math.hypot(o.x - x, o.z - z) < r);
        const nearPole = (x, z) => ROADS.some(rx => ROADS.some(rz => Math.abs(Math.abs(x - rx) - 7.2) < 2.4 && Math.abs(Math.abs(z - rz) - 7.2) < 2.4));
        const SKIP_POI = ['fountain', 'tower', 'parking'];
        const blocksSign = (x, z) => clearZones.some(c => Math.hypot(x - c.x, z - c.z) < c.r) || Object.values(pois).some(p => !SKIP_POI.includes(p.icon) && Math.hypot(x - p.x, z - p.z) < 6.5);
        const plantBodies = [];
        const acceptPlant = bodies => {
            if (!MGC.vegetationFits(bodies, colliders) || !MGC.vegetationFits(bodies, plantBodies))
                return false;
            plantBodies.push(...bodies);
            return true;
        }
        ;
        const trees = spots.filter(t => !nearPole(t.x, t.z) && !blocksSign(t.x, t.z) && !insideCollider(t.x, t.z, t.type === 'rain' ? 2.2 : 1.4) && !(Math.abs(t.x - pois.mamak.x) < 4 && Math.abs(t.z - pois.mamak.z) < 10) && acceptPlant(MGC.vegetationColliders([t], [], [])));
        const goodHedges = hedges.filter(h => !insideCollider(h.x, h.z, 1.3) && !near(trees, h.x, h.z, 1.8) && !blocksSign(h.x, h.z) && acceptPlant(MGC.vegetationColliders([], [h], [])));
        const goodTufts = tufts.filter(t => !insideCollider(t.x, t.z, 0.5));
        const goodLamps = lamps.filter(l => !insideCollider(l.x, l.z, 0.6) && !near(trees, l.x, l.z, 2) && MGC.vegetationFits(MGC.vegetationColliders([], [], [l]), plantBodies));
        trees.forEach(t => mapShapes.push({
            kind: 'tree',
            x: t.x,
            z: t.z
        }));
        colliders.push(...MGC.vegetationColliders(trees, goodHedges, goodLamps));
        const veg = MGC.buildVegetation(realScene, trees, goodHedges, goodTufts, goodLamps, rnd);
        updaters.push( (dt, t) => veg.update(t));

        // ---------- Sky dome: blue overhead fading to a pale haze at the horizon ----------
        const sky = new THREE.Mesh(new THREE.SphereGeometry(420,32,16),new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            fog: false,
            uniforms: {
                top: {
                    value: new THREE.Color('#6cc4ef')
                },
                mid: {
                    value: new THREE.Color('#bfe6f5')
                },
                bot: {
                    value: new THREE.Color('#fdf3dc')
                }
            },
            vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.55, h)) : mix(mid, bot, smoothstep(0.0, -0.2, h)); gl_FragColor = vec4(c, 1.0); }',
        }));
        sky.renderOrder = -1;
        realScene.add(sky);
        MGC.skyDome = sky;

        // ---------- Clouds ----------
        const clouds = [];
        for (let i = 0; i < 10; i++) {
            const g = new THREE.Group();
            for (let k = 0; k < 4; k++) {
                const s = new THREE.Mesh(U.sphereGeo(4 + rnd() * 3, 10),U.M('#ffffff'));
                s.position.set(k * 5 - 8, rnd() * 2, rnd() * 3);
                s.scale.y = 0.7;
                g.add(s);
            }
            g.position.set(-160 + rnd() * 320, 70 + rnd() * 25, -140 + rnd() * 280);
            realScene.add(g);
            clouds.push(g);
        }
        updaters.push(dt => clouds.forEach( (c, i) => {
            c.position.x += dt * (1.5 + i * 0.15);
            if (c.position.x > 200)
                c.position.x = -200;
        }
        ));

        // ---------- Queries ----------
        function groundHeight(x, z) {
            let height = 0;
            for (const b of slabs)
                if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) {
                    height = SLAB_H;
                    break;
                }
            for (const p of surfaces)
                if (Math.abs(x - p.x) <= p.w / 2 + 1e-6 && Math.abs(z - p.z) <= p.d / 2 + 1e-6)
                    height = Math.max(height, p.y);
            const B = typeof MGC !== 'undefined' && MGC.WORLD && MGC.WORLD.BRIDGE
              , bh = B ? B.height(x, z) : null;
            // the bridge deck (a gentle ramp up from the promenade)
            if (bh !== null)
                height = Math.max(height, bh);
            return height;
        }
        // Push a circle (x,z,r) out of colliders. Returns {x,z,hit,nx,nz}
        // opts (optional): { above: metres the body is off the ground (jumps clear low props),
        //                    vehicle: true (drives through bushes), speed (m/s, knocks over posts and bins), knocked: [] (filled with what it knocked) }
        function resolve(x, z, r, opts) {
            let hit = false
              , nx = 0
              , nz = 0;
            // Up to 4 passes so pushes out of one obstacle into another settle, but stop as soon as a pass moves
            // nothing: further passes would give the identical answer (most calls touch no obstacle at all).
            for (let pass = 0, x0 = NaN, z0 = NaN; pass < 4 && (x !== x0 || z !== z0); pass++) {
                x0 = x;
                z0 = z;
                // the nearby obstacles; if a push carries the body further than the margin, the pass is redone against all of them
                const noGrid = typeof nearbyCols !== 'function' || window.MGC.GRID_OFF;
                // (GRID_OFF: compare against the old check-everything way)
                let list = noGrid ? colliders : nearbyCols(x, z, r + GRID_MARGIN)
                  , full = noGrid
                  , hit0 = hit
                  , nx0 = nx
                  , nz0 = nz
                  , kn0 = opts && opts.knocked ? opts.knocked.length : 0;
                for (let li = 0; li < list.length; li++) {
                    const c = list[li];
                    if (!full && (Math.abs(x - x0) > GRID_MARGIN || Math.abs(z - z0) > GRID_MARGIN)) {
                        full = true;
                        list = colliders;
                        li = -1;
                        x = x0;
                        z = z0;
                        hit = hit0;
                        nx = nx0;
                        nz = nz0;
                        if (opts && opts.knocked)
                            opts.knocked.length = kn0;
                        continue;
                    }
                    if (c.active && !c.active())
                        continue;
                    if (c.veh && c.veh.group && (c.veh.group.visible === false || !c.veh.group.parent))
                        continue;
                    // a parked car you can't see (hidden, taken, gone) never blocks you
                    if (c.vehOnly && !(opts && opts.vehicle))
                        continue;
                    // e.g. the pasar malam barriers: people walk round them, cars can't
                    if (opts) {
                        if (c.low && opts.above > c.low)
                            continue;
                        if (!c.low && c.h > 0 && c.h <= 1.1 && (c.type !== 'circle' || c.r <= 1) && opts.above > c.h - 0.25)
                            continue;
                        // outdoor plastic stools (h 0.5) and tables (h 1): hop over them
                        if (opts.vehicle && c.soft)
                            continue;
                        if (opts.vehicle && c.knockAt && Math.abs(opts.speed || 0) >= c.knockAt) {
                            const near = c.type === 'box' ? !(x < c.minX - r || x > c.maxX + r || z < c.minZ - r || z > c.maxZ + r) : Math.hypot(x - c.x, z - c.z) < r + c.r;
                            if (near) {
                                if (opts.knocked && !opts.knocked.includes(c))
                                    opts.knocked.push(c);
                                continue;
                            }
                        }
                    }
                    if (c.type === 'box') {
                        if (x < c.minX - r || x > c.maxX + r || z < c.minZ - r || z > c.maxZ + r)
                            continue;
                        const px = U.clamp(x, c.minX, c.maxX)
                          , pz = U.clamp(z, c.minZ, c.maxZ);
                        let dx = x - px
                          , dz = z - pz
                          , dist = Math.hypot(dx, dz);
                        if (dist >= r)
                            continue;
                        if (dist < 1e-4) {
                            // centre inside box: push out along the shallowest axis
                            const l = x - c.minX
                              , rr = c.maxX - x
                              , t = z - c.minZ
                              , bt = c.maxZ - z
                              , m = Math.min(l, rr, t, bt);
                            if (m === l) {
                                dx = -1;
                                dz = 0;
                                x = c.minX - r;
                            } else if (m === rr) {
                                dx = 1;
                                dz = 0;
                                x = c.maxX + r;
                            } else if (m === t) {
                                dx = 0;
                                dz = -1;
                                z = c.minZ - r;
                            } else {
                                dx = 0;
                                dz = 1;
                                z = c.maxZ + r;
                            }
                            nx = dx;
                            nz = dz;
                            hit = true;
                            continue;
                        }
                        dx /= dist;
                        dz /= dist;
                        x = px + dx * r;
                        z = pz + dz * r;
                        nx = dx;
                        nz = dz;
                        hit = true;
                    } else {
                        let dx = x - c.x
                          , dz = z - c.z
                          , dist = Math.hypot(dx, dz)
                          , min = r + c.r;
                        if (dist >= min)
                            continue;
                        if (dist < 1e-4) {
                            dx = 1;
                            dz = 0;
                            dist = 1;
                        }
                        dx /= dist;
                        dz /= dist;
                        x = c.x + dx * min;
                        z = c.z + dz * min;
                        nx = dx;
                        nz = dz;
                        hit = true;
                    }
                }
            }
            // Keep the body on land: the sea wall (with its railing) runs along the coastline. Inside the smallest coast
            // radius nothing needs checking.
            const C = typeof COAST !== 'undefined' ? COAST : null;
            if (C) {
                const d = Math.hypot(x, z);
                const B = typeof MGC !== 'undefined' && MGC.WORLD && MGC.WORLD.BRIDGE;
                // past the sea wall on the bridge line (checked with this body's own size, so a car counts as on the bridge as soon
                // as the sea wall would stop it): the bridge's railings hold it instead
                if (B && B.on(x, z) && d > C.at(x, z) - 0.7 - r - 0.05) {
                    // out on the bridge: its railings hold you in, and the deck stops at the far end
                    const lo = B.road - B.half + 0.5 + r
                      , hi = B.road + B.half - 0.5 - r;
                    if (z < lo || z > hi) {
                        const nz2 = z < lo ? 1 : -1;
                        z = U.clamp(z, lo, hi);
                        hit = true;
                        nx = 0;
                        nz = nz2;
                    }
                    // (closed for now: the barricade stops you)
                    const far = (B.closed ? B.barrier - 0.6 : B.end + 30) - r;
                    if (x * B.side > far) {
                        x = B.side * far;
                        hit = true;
                        nx = -B.side;
                        nz = 0;
                    }
                } else if (d > C.min - 4) {
                    const lim = C.at(x, z) - 0.7 - r;
                    if (d > lim) {
                        const k = lim / d;
                        x *= k;
                        z *= k;
                        hit = true;
                        nx = -x / lim;
                        nz = -z / lim;
                    }
                }
            } else {
                const lim = FENCE_INNER - r;
                if (Math.abs(x) > lim || Math.abs(z) > lim) {
                    hit = true;
                    nx = -Math.sign(x) * (Math.abs(x) > lim ? 1 : 0);
                    nz = -Math.sign(z) * (Math.abs(z) > lim ? 1 : 0);
                }
                x = U.clamp(x, -lim, lim);
                z = U.clamp(z, -lim, lim);
            }
            return {
                x,
                z,
                hit,
                nx,
                nz
            };
        }
        // Only solid obstacles pull the camera inward; soft tree crowns do not change the zoom.
        function cameraBlocked(x, y, z, from) {
            if (y < groundHeight(x, z) + 0.4)
                return true;
            // elevated monorail pieces; one that holds the camera's own focus point (you on the platform) is skipped
            for (const b of extras.camBoxes || []) {
                if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1 || y < b.y0 || y > b.y1)
                    continue;
                if (from && from.x > b.x0 && from.x < b.x1 && from.z > b.z0 && from.z < b.z1 && from.y > b.y0 - 0.5 && from.y < b.y1 + 0.5)
                    continue;
                return true;
            }
            for (const c of nearbyCols(x, z, 0.3, true)) {
                // (the grid: checking every obstacle on the map per camera step was slow on phones)
                if (c.active && !c.active())
                    continue;
                if (c.veh && c.veh.group && (c.veh.group.visible === false || !c.veh.group.parent))
                    continue;
                // a parked car you can't see (hidden, taken, gone) never blocks you
                if (!c.h)
                    continue;
                if (c.type === 'box') {
                    if (y < c.h && x > c.minX - 0.3 && x < c.maxX + 0.3 && z > c.minZ - 0.3 && z < c.maxZ + 0.3)
                        return true;
                } else if (y < c.h && Math.hypot(x - c.x, z - c.z) < c.r + 0.3)
                    return true;
            }
            return false;
        }
        // random point on a pavement edge (for pedestrians)
        function sidewalkPoint(r=Math.random) {
            for (let tries = 0; tries < 40; tries++) {
                const b = slabs[Math.floor(r() * slabs.length)];
                const side = Math.floor(r() * 4)
                  , t = r();
                let x, z;
                if (side === 0) {
                    x = U.lerp(b.x0 + 1, b.x1 - 1, t);
                    z = b.z0 + 1;
                } else if (side === 1) {
                    x = U.lerp(b.x0 + 1, b.x1 - 1, t);
                    z = b.z1 - 1;
                } else if (side === 2) {
                    x = b.x0 + 1;
                    z = U.lerp(b.z0 + 1, b.z1 - 1, t);
                } else {
                    x = b.x1 - 1;
                    z = U.lerp(b.z0 + 1, b.z1 - 1, t);
                }
                if (!insideCollider(x, z, 0.6))
                    return {
                        x,
                        z,
                        block: b
                    };
            }
            return {
                x: 0,
                z: 22,
                block: slabs[0]
            };
        }

        const merged = U.batchStatic(scene);
        console.info('[world] merged', merged, 'static meshes');
        // small leftovers (shop signs, lamp heads, flags…) are hidden once they're far from the player: on a big map most of them are
        scene.updateMatrixWorld(true);
        const cullSmall = [];
        scene.traverse(o => {
            if (!o.isMesh || o.userData.noCull)
                return;
            const g = o.geometry;
            if (!g.boundingSphere)
                g.computeBoundingSphere();
            if (g.boundingSphere && g.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z) < 6)
                cullSmall.push(o);
        }
        );
        extras.cullSmall = cullSmall;
        extras.cullCells = [];
        scene.traverse(o => {
            if (o.isMesh && o.userData.cell)
                extras.cullCells.push(o);
        }
        );
        // merged chunks: skipped once fully in the fog

        // ---------- Rubbish bins: green council wheelie bins and recycling bins, each with different rubbish & scrap poking out ----------
        // kick them over (vandalism), or dig through them for scrap to sell at the recycling centre
        const bins = []
          , BIN_DOOR_GAP = 4;
        // metres between a bin and any door / counter / stall (so their E prompts never overlap)
        const binBody = U.M('#2f7d4f')
          , binLid = U.M('#25603d');
        MGC.SCRAP_BIN = ['tin', 'botol', 'kotak', 'kaca', 'surat', 'besi'];
        const scrapMats = {
            tin: U.M('#c9ced6'),
            tinR: U.M('#e0473a'),
            botol: new THREE.MeshToonMaterial({
                color: '#8cc8ee',
                gradientMap: U.grad,
                transparent: true,
                opacity: 0.8
            }),
            cap: U.M('#2a5ea8'),
            kotak: U.M('#c49a6c'),
            kaca: U.M('#3f8a4a'),
            surat: U.M('#f4f1ea'),
            besi: U.M('#8a5a3a'),
            bag: U.M('#2c2620'),
            peel: U.M('#f2c14e')
        };
        // little 3D pieces of scrap standing up out of the bin
        function scrapPiece(id, g, k) {
            const a = k * 2.1
              , rx = Math.cos(a) * 0.14
              , rz = Math.sin(a) * 0.14
              , o = new THREE.Group();
            o.position.set(rx, 0, rz);
            o.rotation.set((Math.random() - 0.5) * 0.7, a, (Math.random() - 0.5) * 0.7);
            g.add(o);
            if (id === 'tin') {
                U.mesh(U.cylGeo(0.06, 0.06, 0.2, 10), scrapMats.tin, 0, 0.08, 0, o);
                U.mesh(U.cylGeo(0.061, 0.061, 0.08, 10), scrapMats.tinR, 0, 0.08, 0, o);
            } else if (id === 'botol') {
                U.mesh(U.cylGeo(0.07, 0.07, 0.3, 10), scrapMats.botol, 0, 0.14, 0, o);
                U.mesh(U.cylGeo(0.03, 0.06, 0.08, 8), scrapMats.botol, 0, 0.32, 0, o);
                U.mesh(U.cylGeo(0.032, 0.032, 0.04, 8), scrapMats.cap, 0, 0.38, 0, o);
            } else if (id === 'kotak') {
                U.mesh(new THREE.BoxGeometry(0.34,0.3,0.05), scrapMats.kotak, 0, 0.14, 0, o);
                U.mesh(new THREE.BoxGeometry(0.34,0.02,0.18), scrapMats.kotak, 0, 0.29, 0.08, o);
            } else if (id === 'kaca') {
                U.mesh(U.cylGeo(0.06, 0.06, 0.24, 10), scrapMats.kaca, 0, 0.1, 0, o);
                U.mesh(U.cylGeo(0.025, 0.05, 0.14, 8), scrapMats.kaca, 0, 0.29, 0, o);
            } else if (id === 'surat') {
                const p = U.mesh(new THREE.BoxGeometry(0.3,0.02,0.22), scrapMats.surat, 0, 0.1, 0, o);
                p.rotation.x = -1.1;
            } else if (id === 'besi') {
                const p = U.mesh(U.cylGeo(0.025, 0.025, 0.6, 6), scrapMats.besi, 0, 0.2, 0, o);
                p.rotation.z = 0.5;
            }
            U.mergeDirect(o);
            return o;
        }
        for (const b of blocks) {
            if (['park', 'kampung', 'petrol', 'workshop', 'klcc', 'recycle'].includes(b.kind))
                continue;
            let n = 0;
            // each side of the block: the first spot along the kerb that is roomy and away from doors. A bin used to stand mid-block,
            // right in front of a terrace house / shop door, in everyone's way (and its E "dig for scrap" fought the door's E).
            const sideSpots = [[[b.cx + 3.2, b.z0 + 0.9], 1, 0], [[b.cx - 3.2, b.z1 - 0.9], 1, 0], [[b.x0 + 0.9, b.cz + 2.5], 0, 1], [[b.x1 - 0.9, b.cz - 2.5], 0, 1]];
            const poiList = Object.values(pois).filter(q => Number.isFinite(q.x) && Number.isFinite(q.z));
            const binOk = (x, z) => x > b.x0 + 1.5 && x < b.x1 - 1.5 && z > b.z0 + 0.5 && z < b.z1 - 0.5 && !insideCollider(x, z, 0.7) && !nearPole(x, z) && !goodLamps.some(l => Math.hypot(l.x - x, l.z - z) < 1.2) && !poiList.some(q => Math.hypot(q.x - x, q.z - z) < BIN_DOOR_GAP) && !bins.some(o => Math.hypot(o.x - x, o.z - z) < 3) && !clearZones.some(q => Math.hypot(q.x - x, q.z - z) < q.r) && MGC.vegetationFits([{
                x,
                z,
                r: 0.4
            }], plantBodies);
            // (and never in a gateway / entrance kept clear: a bin stood just outside the banglo gate, in the way of the kapchai)
            const sides = sideSpots.map( ([[x0,z0],ax,az]) => {
                for (const d of [0, 2.5, -2.5, 5, -5, 7.5, -7.5, 10, -10, 12.5, -12.5, 15, -15]) {
                    const x = x0 + ax * d
                      , z = z0 + az * d;
                    if (binOk(x, z))
                        return [x, z];
                }
                return null;
            }
            );
            const free = sides.filter(Boolean)
              , par = (b.i + b.j) % 2 * 2
              , mine = [sides[par], sides[par + 1]].filter(Boolean);
            for (const xz of MGC.isTouch ? mine.concat(free.filter(q => !mine.includes(q))).slice(0, 2) : free) {
                // phones: 2 bins a block
                const [x,z] = xz;
                const g = new THREE.Group();
                g.position.set(x, SLAB_H, z);
                scene.add(g);
                const body = new THREE.Group();
                g.add(body);
                const type = (b.i * 7 + b.j * 3 + n++) % 3;
                // 0 council wheelie bin, 1 blue recycling bin, 2 big round council bin
                let top = 1.0;
                if (type === 0) {
                    U.mesh(U.roundedBox(0.62, 1.0, 0.66, 0.06), binBody, 0, 0.5, 0, body);
                    const lid = U.mesh(U.roundedBox(0.66, 0.06, 0.7, 0.03), binLid, 0, 1.03, -0.3, body);
                    lid.rotation.x = -1.2;
                    lid.position.set(0, 1.2, -0.42);
                    // lid flipped open: overflowing
                    for (const sx of [-0.24, 0.24]) {
                        const w = U.mesh(U.cylGeo(0.09, 0.09, 0.06, 10), U.M('#2c2620'), sx, 0.09, -0.33, body);
                        w.rotation.z = Math.PI / 2;
                    }
                    U.mesh(new THREE.BoxGeometry(0.36,0.14,0.02), U.M('#fffaf0'), 0, 0.68, 0.34, body);
                    top = 1.0;
                } else if (type === 1) {
                    U.mesh(U.roundedBox(0.6, 0.95, 0.6, 0.06), U.M('#2f6fd1'), 0, 0.48, 0, body);
                    U.mesh(U.roundedBox(0.64, 0.08, 0.64, 0.03), U.M('#24539e'), 0, 0.98, 0, body);
                    U.mesh(new THREE.BoxGeometry(0.4,0.06,0.12), U.M('#11284d'), 0, 1.03, 0.1, body);
                    // slot
                    U.mesh(new THREE.CircleGeometry(0.13,3), U.M('#ffffff'), 0, 0.6, 0.305, body);
                    // recycle sign
                    top = 1.0;
                } else {
                    U.mesh(U.cylGeo(0.36, 0.3, 0.95, 12), binBody, 0, 0.48, 0, body);
                    U.mesh(U.cylGeo(0.4, 0.4, 0.1, 12), binLid, 0, 1.0, 0, body);
                    U.mesh(new THREE.BoxGeometry(0.4,0.14,0.02), U.M('#fffaf0'), 0, 0.6, 0.36, body);
                }
                U.mergeDirect(body);
                // one mesh per bin body
                const loot = new THREE.Group();
                loot.position.y = top - 0.12;
                body.add(loot);
                // a black bin bag bulging out of the council bins
                if (type !== 1) {
                    const bag = U.mesh(U.sphereGeo(0.22, 8), scrapMats.bag, 0.05, 0.08, 0.02, loot);
                    bag.scale.set(1.2, 0.7, 1.1);
                }
                const bin = {
                    x,
                    z,
                    g,
                    body,
                    col: null,
                    down: 0,
                    type,
                    loot,
                    scrap: []
                };
                bin.setScrap = ids => {
                    while (loot.children.length > (type !== 1 ? 1 : 0))
                        loot.remove(loot.children[loot.children.length - 1]);
                    bin.scrap = ids.slice();
                    ids.forEach( (id, k) => scrapPiece(id, loot, k));
                    if (type !== 1)
                        loot.children[0].visible = ids.length > 0;
                }
                ;
                bin.refill = () => {
                    const ids = [];
                    const c = 1 + Math.floor(Math.random() * 3);
                    for (let k = 0; k < c; k++)
                        ids.push(MGC.SCRAP_BIN[Math.floor(Math.random() * MGC.SCRAP_BIN.length)]);
                    bin.setScrap(ids);
                }
                ;
                bin.refill();
                const col = {
                    type: 'circle',
                    x,
                    z,
                    r: 0.4,
                    h: 0,
                    kind: 'bin',
                    bin,
                    knockAt: 2.5,
                    low: 0.95,
                    active: () => !(bin.down > 0)
                };
                colliders.push(col);
                bin.col = col;
                // jump over it; drive into it to send it flying
                bins.push(bin);
            }
        }
        const toppled = [];
        const focus = {
            x: 0,
            z: 0
        };
        function knockSign(c, dx, dz, speed) {
            const g = c.obj;
            if (g.userData.down)
                return;
            const d = Math.hypot(dx, dz) || 1;
            g.userData.down = true;
            const T = {
                g,
                c,
                vx: dx / d * speed * 0.45,
                vz: dz / d * speed * 0.45,
                ang: 0,
                axis: new THREE.Vector3(dz / d,0,-dx / d),
                q0: g.quaternion.clone(),
                p0: g.position.clone(),
                t: 0
            };
            toppled.push(T);
        }
        updaters.push(dt => {
            for (let i = toppled.length - 1; i >= 0; i--) {
                const T = toppled[i];
                T.t += dt;
                if (T.ang < Math.PI / 2 - 0.05) {
                    T.ang = Math.min(Math.PI / 2 - 0.05, T.ang + dt * 5);
                    T.g.position.x += T.vx * dt;
                    T.g.position.z += T.vz * dt;
                    T.vx *= Math.exp(-dt * 3);
                    T.vz *= Math.exp(-dt * 3);
                    T.g.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(T.axis, T.ang).multiply(T.q0));
                }
                // back up after a minute, once the player is well away
                if (T.t > 60 && Math.hypot(T.p0.x - focus.x, T.p0.z - focus.z) > 45) {
                    T.g.position.copy(T.p0);
                    T.g.quaternion.copy(T.q0);
                    T.g.userData.down = false;
                    toppled.splice(i, 1);
                }
            }
        }
        );
        return {
            knockSign,
            focus,
            colliders,
            pois,
            mapShapes,
            groundHeight,
            resolve,
            sidewalkPoint,
            blocks,
            cameraBlocked,
            bins,
            billboards,
            district: D,
            extras,
            homes,
            update(dt, t) {
                updaters.forEach(f => f(dt, t));
            },
            coast: COAST,
            outskirts,
            zoneAt: (x, z) => MGC.zoneAt(D, x, z),
        };
    }
    ;
}
)();
