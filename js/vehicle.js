// The Myvvi: cute hatchback with arcade physics, petrol and damage. Faces +z.
(function() {
    const MGC = (window.MGC = window.MGC || {});
    const U = MGC.util;

    MGC.CAR_SPECS = {
        model: 'Perduo Myvvi 1.5 AV',
        hp: 103,
        maxRpm: 6500,
        tank: 36,
        topKmh: 115
    };
    const GEARS = [0, 18, 38, 62, 88, 116];
    MGC.BIKE_SPECS = {
        model: 'Kapchai EX 110',
        hp: 9,
        maxRpm: 9500,
        tank: 4.3,
        topKmh: 105,
        gears: [0, 22, 45, 70, 95, 125, 150]
    };
    MGC.CAR_SPECS.gears = GEARS;
    MGC.BIKE_LOOK_DEFAULT = {
        color: '#3d7fd1',
        exhaust: 'stock',
        kit: 0,
        rims: 'stock',
        model: 'kapchai'
    };

    // ✨ Kedai Lepak spray jobs (Kereta Kilat Launch Pack): a base colour plus a hand-painted livery down both sides
    MGC.SPRAYS = {
        fire: {
            name: 'Api Membara',
            base: '#1a1a1f',
            swatch: 'linear-gradient(120deg,#1a1a1f 30%,#ff3b1a 55%,#ffd23f 75%,#1a1a1f 90%)',
            desc: 'Black with roaring flames'
        },
        water: {
            name: 'Ombak Biru',
            base: '#0a3d7a',
            swatch: 'linear-gradient(120deg,#0a3d7a 30%,#2fa3e6 55%,#e8fbff 70%,#0a3d7a 90%)',
            desc: 'Deep blue with crashing waves'
        },
        wind: {
            name: 'Angin Puting',
            base: '#e9f2f4',
            swatch: 'linear-gradient(120deg,#e9f2f4 30%,#7fd6c9 55%,#2f6f86 72%,#e9f2f4 90%)',
            desc: 'Pearl white with swirling gusts'
        },
    };
    const liveryTex = {};
    // the livery is drawn once per style on a canvas (front of the car on the left), then reused by every car
    MGC.liveryTexture = function(kind) {
        if (liveryTex[kind])
            return liveryTex[kind];
        const W = 1024
          , H = 256
          , c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        const x = c.getContext('2d');
        let seed = kind.length * 977;
        const r = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
        if (kind === 'fire') {
            // flame tongues licking back from the front wheel arch: dark red outline, orange body, yellow core
            const tongue = (y0, len, amp, col, w) => {
                x.beginPath();
                x.moveTo(0, y0 - w);
                const n = 7;
                for (let i = 1; i <= n; i++) {
                    const t = i / n
                      , px = t * len
                      , wob = Math.sin(t * 9 + y0) * amp;
                    x.quadraticCurveTo(px - len / n / 2, y0 - w * (1 - t) - amp * 1.4 + wob, px, y0 - w * (1 - t) * 0.6 + wob);
                }
                for (let i = n; i >= 1; i--) {
                    const t = i / n
                      , px = t * len
                      , wob = Math.cos(t * 8 + y0) * amp;
                    x.quadraticCurveTo(px - len / n / 2, y0 + w * (1 - t) + amp * 1.2 + wob, px - len / n, y0 + w * (1 - t + 1 / n) * 0.6 + wob);
                }
                x.closePath();
                x.fillStyle = col;
                x.fill();
            }
            ;
            const rows = [[60, 900, 22, 34], [110, 1000, 26, 44], [160, 860, 20, 38], [205, 700, 16, 28], [140, 620, 14, 26], [85, 560, 12, 20]];
            for (const [y,l,a,w] of rows)
                tongue(y, l, a, '#7a0d06', w + 8);
            for (const [y,l,a,w] of rows) {
                const g = x.createLinearGradient(0, 0, l, 0);
                g.addColorStop(0, '#ffb21a');
                g.addColorStop(0.55, '#ff4a12');
                g.addColorStop(1, '#c4160c');
                tongue(y, l * 0.96, a, g, w);
            }
            for (const [y,l,a,w] of rows) {
                const g = x.createLinearGradient(0, 0, l * 0.6, 0);
                g.addColorStop(0, '#fff6b0');
                g.addColorStop(1, 'rgba(255,214,64,0)');
                tongue(y, l * 0.6, a * 0.7, g, w * 0.45);
            }
        } else if (kind === 'water') {
            // layered ocean waves rolling back along the doors, white foam caps and spray dots
            const band = (yBase, amp, freq, ph, col, foam) => {
                x.beginPath();
                x.moveTo(0, H);
                for (let px = 0; px <= W; px += 8) {
                    const t = px / W;
                    x.lineTo(px, yBase + Math.sin(px * freq + ph) * amp * (0.6 + t * 0.6) - Math.max(0, Math.sin(px * freq * 0.5 + ph)) * amp * 0.8);
                }
                x.lineTo(W, H);
                x.closePath();
                x.fillStyle = col;
                x.fill();
                if (foam) {
                    x.strokeStyle = 'rgba(240,252,255,.95)';
                    x.lineWidth = 7;
                    x.lineCap = 'round';
                    x.beginPath();
                    for (let px = 0; px <= W; px += 8) {
                        const yy = yBase + Math.sin(px * freq + ph) * amp * (0.6 + px / W * 0.6) - Math.max(0, Math.sin(px * freq * 0.5 + ph)) * amp * 0.8;
                        px ? x.lineTo(px, yy) : x.moveTo(px, yy);
                    }
                    x.stroke();
                }
            }
            ;
            band(120, 34, 0.011, 0.5, 'rgba(26,110,190,.95)', true);
            band(160, 30, 0.014, 2.1, 'rgba(47,163,230,.95)', true);
            band(200, 24, 0.018, 4.0, 'rgba(120,214,250,.95)', true);
            band(232, 14, 0.024, 1.0, 'rgba(225,248,255,.95)', false);
            // curling crests
            for (let k = 0; k < 6; k++) {
                const cx = 90 + k * 170
                  , cy = 110 + (k % 2) * 40;
                x.strokeStyle = 'rgba(240,252,255,.9)';
                x.lineWidth = 6;
                x.beginPath();
                x.arc(cx, cy, 26, Math.PI * 0.9, Math.PI * 2.2);
                x.stroke();
            }
            for (let k = 0; k < 70; k++) {
                x.fillStyle = `rgba(235,250,255,${0.5 + r() * 0.5})`;
                x.beginPath();
                x.arc(r() * W, 40 + r() * 110, 2 + r() * 4, 0, Math.PI * 2);
                x.fill();
            }
        } else {
            // wind: long sweeping gust lines with curled spiral ends, in teal and deep blue
            const gust = (y, len, curl, col, w) => {
                x.strokeStyle = col;
                x.lineWidth = w;
                x.lineCap = 'round';
                x.beginPath();
                x.moveTo(0, y);
                x.bezierCurveTo(len * 0.3, y - 30, len * 0.6, y + 30, len, y);
                const cx = len
                  , cy = y - curl;
                for (let a = Math.PI / 2; a < Math.PI * 2.6; a += 0.15) {
                    const rr = curl * (1 - (a - Math.PI / 2) / (Math.PI * 2.4));
                    x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
                }
                x.stroke();
            }
            ;
            const G = [[70, 760, 34, '#2f6f86', 14], [120, 940, 44, '#7fd6c9', 18], [175, 680, 30, '#2f6f86', 12], [215, 860, 38, '#5bb8c9', 14], [95, 420, 20, '#a8ebe0', 9], [150, 520, 24, '#5bb8c9', 9]];
            for (const [y,l,cu,col,w] of G)
                gust(y, l, cu, col, w);
            for (let k = 0; k < 26; k++) {
                const y = 30 + r() * 200
                  , l = 60 + r() * 160
                  , sx = r() * (W - l);
                x.strokeStyle = `rgba(47,111,134,${0.25 + r() * 0.35})`;
                x.lineWidth = 3;
                x.beginPath();
                x.moveTo(sx, y);
                x.lineTo(sx + l, y - 4);
                x.stroke();
            }
        }
        const t = new THREE.CanvasTexture(c);
        t.anisotropy = 4;
        if ('colorSpace' in t)
            t.colorSpace = THREE.SRGBColorSpace;
        return (liveryTex[kind] = t);
    }
    ;
    // stick the livery on both flanks of whatever was just built (works for every body shape: it measures the body first)
    MGC.applyLivery = function(grp, kind, kindOf) {
        if (!kind || !MGC.SPRAYS[kind])
            return;
        const liveryMat = () => new THREE.MeshToonMaterial({
            map: MGC.liveryTexture(kind),
            transparent: true,
            gradientMap: U.grad,
            depthWrite: false,
            side: THREE.DoubleSide,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2
        });
        // the sports car: the paint is cut to the exact side outline of the body, so nothing sticks out past the panels
        const prof = grp.userData.liveryProfile;
        if (prof) {
            const sh = new THREE.Shape();
            prof.pts.forEach( ([z,y], i) => i ? sh.lineTo(z, y) : sh.moveTo(z, y));
            const geo = new THREE.ShapeGeometry(sh,12)
              , pos = geo.attributes.position
              , uv = new Float32Array(pos.count * 2);
            for (let i = 0; i < pos.count; i++) {
                uv[i * 2] = (prof.zF - pos.getX(i)) / (prof.zF - prof.zR);
                uv[i * 2 + 1] = (pos.getY(i) - prof.yMin) / (prof.yMax - prof.yMin);
            }
            // front of the car = left of the picture
            geo.setAttribute('uv', new THREE.BufferAttribute(uv,2));
            geo.rotateY(-Math.PI / 2);
            const mat = liveryMat();
            for (const sd of [-1, 1]) {
                const m = new THREE.Mesh(geo,mat);
                m.position.x = sd * prof.half;
                if (sd > 0)
                    m.scale.x = -1;
                m.renderOrder = 2;
                m.userData.livery = 1;
                grp.add(m);
            }
            return;
        }
        // the other cars say where their lower body panel is (measuring after the parts were merged into one mesh found the
        // whole car, roof and spoiler included, so the paint floated around the car)
        const bx = grp.userData.liveryBox;
        if (bx) {
            const mat = liveryMat();
            for (const sd of [-1, 1]) {
                const m = new THREE.Mesh(new THREE.PlaneGeometry(bx.len * 0.9,bx.h * 0.78),mat);
                m.position.set(sd * (bx.half + 0.012), bx.y, bx.z);
                m.rotation.y = sd * Math.PI / 2;
                if (sd < 0)
                    m.scale.x = -1;
                m.renderOrder = 2;
                m.userData.livery = 1;
                grp.add(m);
            }
            return;
        }
        // measure the biggest body panel (the lower body / tank) and paint along it
        grp.updateMatrixWorld(true);
        const inv = new THREE.Matrix4().copy(grp.matrixWorld).invert()
          , box = new THREE.Box3()
          , big = new THREE.Box3();
        let vol = 0;
        grp.traverse(o => {
            if (!o.isMesh || !o.geometry || o.userData.livery)
                return;
            if (!o.geometry.boundingBox)
                o.geometry.computeBoundingBox();
            box.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
            const sz = box.getSize(new THREE.Vector3())
              , v = sz.x * sz.y * sz.z;
            if (v > vol) {
                vol = v;
                big.copy(box);
            }
        }
        );
        if (!vol)
            return;
        const bike = kindOf === 'bike'
          , sz = big.getSize(new THREE.Vector3())
          , ctr = big.getCenter(new THREE.Vector3());
        const L = bike ? Math.max(0.7, sz.z * 1.05) : sz.z * 0.9
          , Hh = bike ? Math.max(0.2, sz.y * 0.8) : sz.y * 0.82
          , y = ctr.y
          , zc = ctr.z
          , half = big.max.x;
        const mat = new THREE.MeshToonMaterial({
            map: MGC.liveryTexture(kind),
            transparent: true,
            gradientMap: U.grad,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2
        });
        for (const sd of [-1, 1]) {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(L,Hh),mat);
            m.position.set(sd * (half + 0.012), y, zc);
            m.rotation.y = sd * Math.PI / 2;
            if (sd < 0)
                m.scale.x = -1;
            // flames trail backwards on both sides
            m.renderOrder = 2;
            m.userData.livery = 1;
            grp.add(m);
        }
    }
    ;

    // shared arcade physics for cars and motorbikes. v.specs, v.coll = {offs:[..], r}, v.agility
    function drive(v, dt, input, world, drivingStars, mods) {
        const md = mods || {
            get: (k, d=1) => d
        };
        const specs = v.specs;
        const dead = v.health <= 0
          , empty = v.petrol <= 0;
        let thr = input.throttle;
        const boost = v.kind === 'bike' && v.look.kit ? 1.22 : 1;
        // rempit kit: faster, but illegal
        const top = specs.topKmh * boost / 3.6 * (0.85 + drivingStars * 0.03) * md.get('topSpeed') * (v.kind === 'bike' ? md.get('bikeTop') : 1);
        // Mat Rempit: motors +15%
        const accel = v.kind === 'bike' ? 9.5 * boost : 7.5 * (specs.hp / 103);
        if (dead || empty) {
            // Opposite input still brakes, but cannot accelerate past a stop without fuel.
            const decel = thr * v.speed < 0 ? 16 : 2.2;
            v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), decel * dt);
            thr = 0;
        } else if (thr > 0)
            v.speed += (v.speed < 0 ? 16 : accel * (1 - Math.max(0, v.speed) / top)) * thr * dt;
        else if (thr < 0)
            v.speed += (v.speed > 0.3 ? -16 : -5) * -thr * dt;
        else
            v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), 2.2 * dt);
        if (input.handbrake)
            v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), 18 * dt);
        v.speed = U.clamp(v.speed, v.kind === 'bike' ? -3 : -7, top);
        v.steer = U.lerp(v.steer, input.steer * md.get('steer'), Math.min(1, dt * (5 + drivingStars)));
        const turn = v.steer * v.speed * 0.17 * (v.agility || 1) / (1 + Math.abs(v.speed) * 0.075);
        v.yaw += turn * dt * (input.handbrake ? 1.5 : 1);
        const f = v.forward();
        let nx = v.x + f.x * v.speed * dt
          , nz = v.z + f.z * v.speed * dt;
        const moved = Math.abs(v.speed * dt);
        v.odo += moved;
        if (!dead)
            v.petrol = Math.max(0, v.petrol - (moved * (v.kind === 'bike' ? 0.0011 : 0.006) + (thr > 0 ? 0.0006 * dt : 0)) * md.get('petrolUse'));
        let impact = 0;
        // move in short steps (≤ 0.3 m) so a fast car or motor can't skip through a thin lamp post / sign / tree trunk between frames
        const steps = Math.max(1, Math.ceil(moved / 0.3))
          , sx = (nx - v.x) / steps
          , sz = (nz - v.z) / steps;
        nx = v.x;
        nz = v.z;
        for (let k = 0; k < steps; k++) {
            nx += sx;
            nz += sz;
            let hitNow = false;
            for (const off of v.coll.offs) {
                const cx = nx + f.x * off
                  , cz = nz + f.z * off;
                const r = world.resolve(cx, cz, v.coll.r);
                if (r.hit) {
                    nx += r.x - cx;
                    nz += r.z - cz;
                    hitNow = true;
                    const along = Math.abs(f.x * r.nx + f.z * r.nz);
                    impact = Math.max(impact, Math.abs(v.speed) * along);
                }
            }
            if (hitNow && impact > 3)
                break;
            // stopped dead against it: don't keep pushing into it this frame
        }
        if (impact > 0) {
            v.speed *= impact > 3 ? -0.25 : 0.6;
            if (impact > 5)
                v.health = Math.max(0, v.health - (impact - 5) * 2.2 * md.get('carDamage') * (v.kind === 'bike' ? md.get('bikeDamage') : 1) * MGC.toughOf(v));
        }
        v.x = nx;
        v.z = nz;
        const gy = world.groundHeight(v.x, v.z);
        v.y = U.lerp(v.y, gy, Math.min(1, dt * 12));
        v.sync(dt);
        return impact;
    }
    function gearInfo(v) {
        const G = v.specs.gears
          , k = v.kmh;
        let gi = 1;
        while (gi < G.length - 1 && k > G[gi])
            gi++;
        return {
            gi,
            lo: G[gi - 1],
            hi: G[gi]
        };
    }

    function plateTexture(text) {
        return U.signTexture(text, '#151515', '#ffffff', 256, 64, 40);
    }

    MGC.CAR_LOOK_DEFAULT = {
        color: '#e0473a',
        rims: 'stock',
        spoiler: 0,
        tint: false,
        exhaust: 'stock',
        model: 'myvi'
    };
    // how much crash damage a car model takes (1 = normal). The Kilat Saetta from the Kedai Lepak pack is built tough: at
    // 230 km/h every bump is a big one, and it broke down far too easily, so it takes about a third of the damage.
    MGC.CAR_TOUGH = {
        kilat: 0.35
    };
    MGC.toughOf = v => (v && v.kind !== 'bike' && MGC.CAR_TOUGH[(v.look || {}).model]) || 1;
    MGC.CAR_MODELS = {
        myvi: 'Perduo Myvvi',
        saga: 'Protun Sagah',
        city: 'Hondo Citi',
        vios: 'Toyoto Vioz',
        kilat: 'Kilat Saetta V8'
    };
    // show cars for the Friday night car meet (parody names, like the rest of KL); not sold, not in traffic
    MGC.MEET_MODELS = {
        skyline: {
            name: 'Nissun Skylain GT-R 34',
            hp: 280,
            len: 4.5,
            wid: 1.86,
            bodyH: 0.5,
            cabLen: 1.7,
            cabH: 0.44,
            cabZ: -0.35,
            hatch: false,
            wing: 2,
            lamps: 'sharp',
            tail: 'round4',
            note: 'RB26 twin-turbo, Bayside Blue'
        },
        ae86: {
            name: 'Toyoto Torenoo 86',
            hp: 130,
            len: 4.15,
            wid: 1.66,
            bodyH: 0.5,
            cabLen: 1.75,
            cabH: 0.5,
            cabZ: -0.45,
            hatch: true,
            wing: 0,
            lamps: 'popup',
            tail: 'bar',
            two: '#1b1b20',
            note: 'Panda paint, tofu delivery spec'
        },
        civic: {
            name: 'Hondo Sivik EG Hatch',
            hp: 160,
            len: 4.0,
            wid: 1.7,
            bodyH: 0.5,
            cabLen: 1.7,
            cabH: 0.5,
            cabZ: -0.5,
            hatch: true,
            wing: 1,
            lamps: 'slim',
            tail: 'bar',
            note: 'B16 swap, K-tuned, spoon yellow'
        },
        satria: {
            name: 'Protun Satryah GTi',
            hp: 140,
            len: 3.95,
            wid: 1.7,
            bodyH: 0.52,
            cabLen: 1.65,
            cabH: 0.52,
            cabZ: -0.5,
            hatch: true,
            wing: 1,
            lamps: 'slim',
            tail: 'bar',
            stripe: true,
            note: 'Malaysia\'s own hot hatch, lotus-tuned'
        },
        rx7: {
            name: 'Mazzda RX-Sev FD',
            hp: 255,
            len: 4.3,
            wid: 1.76,
            bodyH: 0.46,
            cabLen: 1.45,
            cabH: 0.42,
            cabZ: -0.3,
            hatch: false,
            wing: 1,
            lamps: 'popup',
            tail: 'round2',
            note: '13B rotary: bwaaap brap brap'
        },
    };
    const RIMS = {
        stock: '#d7dce3',
        sport: '#9aa3ad',
        gold: '#e6b422',
        black: '#2c2620'
    };

    // side-profile prism (points are [z, y]) extruded across the car's width: used for glasshouses so the glass is one solid shape
    const prismCache = {};
    function prismGeo(pts, w) {
        const key = JSON.stringify(pts) + w;
        if (prismCache[key])
            return prismCache[key];
        const sh = new THREE.Shape();
        pts.forEach( ([z,y], i) => i ? sh.lineTo(z, y) : sh.moveTo(z, y));
        const g = new THREE.ExtrudeGeometry(sh,{
            depth: w,
            bevelEnabled: true,
            bevelThickness: 0.03,
            bevelSize: 0.03,
            bevelSegments: 1
        });
        g.translate(0, 0, -w / 2);
        g.rotateY(-Math.PI / 2);
        g.computeVertexNormals();
        g.userData.shared = true;
        return (prismCache[key] = g);
    }
    let _wheelVC = null;
    const wheelVC = () => _wheelVC || (_wheelVC = new THREE.MeshToonMaterial({
        vertexColors: true,
        gradientMap: U.grad
    }));
    MGC.makeCar = function(scene, color, plate, lookIn) {
        const g = new THREE.Group();
        g.userData.actor = true;
        const tilt = new THREE.Group();
        g.add(tilt);
        const look = Object.assign({}, MGC.CAR_LOOK_DEFAULT, {
            color
        }, lookIn || {});
        const bodyParts = new THREE.Group();
        tilt.add(bodyParts);
        const pm = new THREE.MeshBasicMaterial({
            map: plateTexture(plate)
        });
        const wheels = [];
        const wg = new THREE.CylinderGeometry(0.42,0.42,0.32,16);
        wg.rotateZ(Math.PI / 2);
        const hubGeo = new THREE.CylinderGeometry(0.22,0.22,0.34,10);
        hubGeo.rotateZ(Math.PI / 2);
        const spokeGeo = new THREE.BoxGeometry(0.345,0.74,0.07);
        for (const [x,z] of [[-0.86, 1.15], [0.86, 1.15], [-0.86, -1.15], [0.86, -1.15]]) {
            const steerG = new THREE.Group();
            steerG.position.set(x, 0.42, z);
            g.add(steerG);
            const spin = new THREE.Group();
            spin.userData.noMerge = true;
            steerG.add(spin);
            U.mesh(wg, U.M('#2c2620'), 0, 0, 0, spin);
            const hub = U.mesh(hubGeo, U.M(RIMS.stock), 0, 0, 0, spin);
            const spokes = [];
            for (let k = 0; k < 3; k++) {
                const sp = U.mesh(spokeGeo, U.M(RIMS.stock), 0, 0, 0, spin);
                sp.rotation.x = k * Math.PI / 3;
                spokes.push(sp);
            }
            wheels.push({
                steerG,
                spin,
                front: z > 0,
                hub,
                spokes,
                x,
                z
            });
        }
        let charred = false;
        // lamps: on while driven, dark when parked, orange flashing when the alarm goes off
        let lampMats = []
          , lightsOn = true
          , hazard = false;
        function applyLights() {
            for (const [m,on,off] of lampMats)
                m.color.set(hazard ? (Math.floor(performance.now() / 350) % 2 ? '#ffb000' : off) : lightsOn ? on : off);
        }
        function buildBody() {
            while (bodyParts.children.length)
                bodyParts.remove(bodyParts.children[0]);
            delete bodyParts.userData.liveryProfile;
            delete bodyParts.userData.liveryBox;
            // the sports car has a longer wheelbase, a wider track and bigger wheels; everything else uses the standard spots
            const sport = look.model === 'kilat';
            // (real supercars run ~0.7 m wheels under a ~1.2 m roof: smaller wheels than the hatchbacks, a little bigger at the back)
            for (const w of wheels) {
                const sc = sport ? (w.front ? 0.88 : 0.93) : 1;
                w.steerG.position.set(sport ? Math.sign(w.x) * 0.92 : w.x, 0.42 * sc, sport ? Math.sign(w.z) * 1.36 : w.z);
                w.steerG.scale.setScalar(sc);
            }
            if (sport)
                buildKilat();
            else if (!look.model || look.model === 'myvi') {
                // Perduo Myvvi (modelled on the 3rd-gen Perodua Myvi): sporty 5-door hatch, floating roof over blacked-out pillars,
                // big dark trapezoid grille with a chrome bar, swept LED headlamps, vertical bumper slats + fog lamps,
                // L-shaped wrap-around tail lamps, roof spoiler, gloss-black mirror caps, dual-tone wheels
                const body = U.M(charred ? '#4a4440' : look.color)
                  , bodyD = U.M(charred ? '#3a3430' : U.shade(look.color, 0.78));
                const dark = U.M('#1e2128')
                  , black = U.M('#2c2620')
                  , trim = U.M('#d7dce3')
                  , glassC = U.M(look.tint ? '#11141b' : '#26324a');
                const lampW = new THREE.MeshBasicMaterial({
                    color: '#fffbea'
                })
                  , drl = new THREE.MeshBasicMaterial({
                    color: '#e8f6ff'
                })
                  , tailM = new THREE.MeshBasicMaterial({
                    color: '#e0302a'
                })
                  , tailD = U.M('#8a1a1a');
                lampMats = [[lampW, '#fffbea', '#8c8a80'], [drl, '#e8f6ff', '#8c8a80'], [tailM, '#e0302a', '#5a1515']];
                applyLights();
                U.mesh(U.roundedBox(1.9, 0.62, 3.62, 0.3), body, 0, 0.74, 0, bodyParts);
                // lower body
                bodyParts.userData.liveryBox = {
                    half: 0.95,
                    y: 0.74,
                    h: 0.62,
                    z: 0,
                    len: 3.62
                };
                const hood = U.mesh(U.roundedBox(1.84, 0.2, 1.05, 0.12), body, 0, 1.0, 1.22, bodyParts);
                hood.rotation.x = 0.13;
                // short sloping bonnet
                // glasshouse: dark glass all round (pillars blacked out) with a body-colour roof floating on top
                U.mesh(prismGeo([[-1.76, 1.02], [-1.46, 1.64], [0.5, 1.66], [1.1, 1.02]], 1.6), glassC, 0, 0, 0, bodyParts);
                // glasshouse with raked windscreen & hatch
                U.mesh(U.roundedBox(1.62, 0.08, 1.95, 0.04), body, 0, 1.69, -0.46, bodyParts);
                // floating roof
                const lip = U.mesh(U.roundedBox(1.52, 0.06, 0.32, 0.03), black, 0, 1.68, -1.5, bodyParts);
                lip.rotation.x = -0.12;
                // roof spoiler
                U.mesh(new THREE.ConeGeometry(0.05,0.12,6), black, 0, 1.78, -1.25, bodyParts).scale.z = 2.2;
                // shark-fin antenna
                for (const s of [-1, 1]) {
                    U.mesh(new THREE.BoxGeometry(0.03,0.06,3.3), bodyD, s * 0.955, 1.02, 0, bodyParts);
                    // shoulder character line
                    for (const sz of [0.55, -0.48])
                        U.mesh(new THREE.BoxGeometry(0.02,0.6,0.025), bodyD, s * 0.955, 0.8, sz, bodyParts);
                    // door seams
                    for (const hz of [0.2, -0.85])
                        U.mesh(U.roundedBox(0.04, 0.05, 0.16, 0.02), black, s * 0.965, 0.98, hz, bodyParts);
                    // handles
                    const mir = U.mesh(U.roundedBox(0.2, 0.13, 0.12, 0.05), black, s * 0.99, 1.2, 0.62, bodyParts);
                    mir.rotation.y = s * 0.2;
                    // gloss-black mirror caps
                    // swept headlamps with an LED daytime-running strip underneath
                    const hl = U.mesh(U.roundedBox(0.5, 0.15, 0.14, 0.05), lampW, s * 0.6, 0.98, 1.74, bodyParts);
                    hl.rotation.y = -s * 0.32;
                    hl.rotation.z = -s * 0.12;
                    hl.castShadow = false;
                    U.mesh(U.roundedBox(0.52, 0.17, 0.12, 0.05), dark, s * 0.6, 0.98, 1.72, bodyParts).rotation.y = -s * 0.32;
                    const d1 = U.mesh(new THREE.BoxGeometry(0.42,0.025,0.04), drl, s * 0.6, 0.89, 1.79, bodyParts);
                    d1.rotation.y = -s * 0.32;
                    // bumper corners: vertical slat motif + round fog lamp
                    for (let k = 0; k < 3; k++)
                        U.mesh(new THREE.BoxGeometry(0.035,0.2,0.05), dark, s * (0.68 + k * 0.07), 0.58, 1.8, bodyParts);
                    U.mesh(U.cylGeo(0.05, 0.05, 0.04, 10), lampW, s * 0.86, 0.56, 1.79, bodyParts).rotation.x = Math.PI / 2;
                    // L-shaped tail lamps wrapping round the corner
                    U.mesh(U.roundedBox(0.42, 0.14, 0.08, 0.04), tailD, s * 0.6, 1.1, -1.8, bodyParts);
                    U.mesh(new THREE.BoxGeometry(0.34,0.05,0.03), tailM, s * 0.6, 1.12, -1.845, bodyParts).castShadow = false;
                    U.mesh(U.roundedBox(0.08, 0.14, 0.34, 0.03), tailD, s * 0.93, 1.1, -1.62, bodyParts);
                    U.mesh(new THREE.BoxGeometry(0.03,0.05,0.28), tailM, s * 0.965, 1.12, -1.62, bodyParts);
                    U.mesh(U.roundedBox(0.1, 0.05, 0.03, 0.01), U.M('#e0473a'), s * 0.75, 0.48, -1.83, bodyParts);
                    // rear reflectors
                    for (const wz of [1.15, -1.15]) {
                        const arch = U.mesh(new THREE.TorusGeometry(0.5,0.07,6,14,Math.PI), black, s * 0.97, 0.45, wz, bodyParts);
                        arch.rotation.y = Math.PI / 2;
                    }
                }
                // big trapezoid grille (dark honeycomb) with a chrome bar and the brand badge
                const grilleT = ( () => {
                    const c = document.createElement('canvas');
                    c.width = 64;
                    c.height = 32;
                    const x = c.getContext('2d');
                    x.fillStyle = '#16181d';
                    x.fillRect(0, 0, 64, 32);
                    x.strokeStyle = '#3a3f4b';
                    x.lineWidth = 1.5;
                    for (let i = 0; i < 9; i++)
                        for (let j = 0; j < 5; j++) {
                            x.beginPath();
                            x.arc(4 + i * 7 + (j % 2) * 3.5, 3 + j * 6.5, 2.4, 0, 7);
                            x.stroke();
                        }
                    return new THREE.CanvasTexture(c);
                }
                )();
                const grille = new THREE.Mesh(new THREE.BoxGeometry(1.14,0.32,0.06),new THREE.MeshToonMaterial({
                    map: grilleT,
                    gradientMap: U.grad
                }));
                grille.position.set(0, 0.7, 1.81);
                bodyParts.add(grille);
                U.mesh(U.roundedBox(1.0, 0.05, 0.05, 0.02), trim, 0, 0.89, 1.81, bodyParts);
                U.mesh(U.roundedBox(0.22, 0.12, 0.03, 0.04), trim, 0, 0.88, 1.83, bodyParts);
                U.mesh(U.roundedBox(1.98, 0.2, 0.25, 0.1), dark, 0, 0.46, 1.72, bodyParts);
                // front lower bumper / lip
                U.mesh(U.roundedBox(1.98, 0.24, 0.25, 0.1), dark, 0, 0.5, -1.72, bodyParts);
                // rear bumper diffuser
                for (let k = 0; k < 5; k++)
                    U.mesh(new THREE.BoxGeometry(0.04,0.12,0.06), black, -0.3 + k * 0.15, 0.46, -1.84, bodyParts);
                U.mesh(U.roundedBox(1.95, 0.12, 3.62, 0.05), black, 0, 0.44, 0, bodyParts);
                // side skirts
                const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.72,0.18),pm);
                pf.position.set(0, 0.52, 1.85);
                bodyParts.add(pf);
                const pb = new THREE.Mesh(new THREE.PlaneGeometry(0.72,0.18),pm);
                pb.position.set(0, 0.78, -1.82);
                pb.rotation.y = Math.PI;
                bodyParts.add(pb);
            } else if (MGC.MEET_MODELS[look.model]) {
                // car-meet show cars: low coupes and hot hatches built from one recipe, each with its own lamps, tail and kit
                const Q = MGC.MEET_MODELS[look.model]
                  , body = U.M(charred ? '#4a4440' : look.color)
                  , bodyD = U.M(charred ? '#3a3430' : U.shade(look.color, 0.75));
                const dark = U.M('#1e2128')
                  , black = U.M('#16181d')
                  , glassC = U.M(look.tint ? '#0d1016' : '#26324a')
                  , two = Q.two ? U.M(Q.two) : bodyD;
                const lampW = new THREE.MeshBasicMaterial({
                    color: '#fffbea'
                })
                  , tailM = new THREE.MeshBasicMaterial({
                    color: '#ff2a2a'
                })
                  , tailD = U.M('#7a1414');
                lampMats = [[lampW, '#fffbea', '#8c8a80'], [tailM, '#ff2a2a', '#5a1515']];
                applyLights();
                const L = Q.len
                  , Wd = Q.wid
                  , H = Q.bodyH
                  , fz = L / 2
                  , rz = -L / 2 + 0.05;
                U.mesh(U.roundedBox(Wd, H, L, 0.22), body, 0, 0.42 + H / 2, -0.05, bodyParts);
                // low body
                bodyParts.userData.liveryBox = {
                    half: Wd / 2,
                    y: 0.42 + H / 2,
                    h: H,
                    z: -0.05,
                    len: L
                };
                if (Q.two)
                    U.mesh(U.roundedBox(Wd + 0.01, H * 0.45, L - 0.1, 0.12), two, 0, 0.42 + H * 0.22, -0.05, bodyParts);
                // panda two-tone lower half
                const hood = U.mesh(U.roundedBox(Wd - 0.06, 0.12, 1.2, 0.08), body, 0, 0.42 + H + 0.02, fz - 0.75, bodyParts);
                hood.rotation.x = 0.07;
                // glasshouse + roof (fastback slope on the coupes, upright hatch on the hot hatches)
                const cy = 0.42 + H
                  , back = Q.hatch ? Q.cabZ - Q.cabLen / 2 - 0.15 : Q.cabZ - Q.cabLen / 2 - 0.6;
                U.mesh(prismGeo([[back, cy], [Q.cabZ - Q.cabLen / 2 + 0.1, cy + Q.cabH], [Q.cabZ + Q.cabLen / 2 - 0.25, cy + Q.cabH], [Q.cabZ + Q.cabLen / 2 + 0.45, cy]], Wd - 0.18), glassC, 0, 0, 0, bodyParts);
                U.mesh(U.roundedBox(Wd - 0.3, 0.05, Q.cabLen - 0.4, 0.03), body, 0, cy + Q.cabH + 0.01, Q.cabZ - 0.05, bodyParts);
                if (!Q.hatch)
                    U.mesh(U.roundedBox(Wd - 0.1, 0.1, 0.75, 0.06), body, 0, cy + 0.04, rz + 0.45, bodyParts);
                // boot deck
                for (const sd of [-1, 1]) {
                    U.mesh(new THREE.BoxGeometry(0.03,0.05,L - 0.4), bodyD, sd * (Wd / 2 + 0.005), 0.42 + H * 0.75, -0.05, bodyParts);
                    U.mesh(U.roundedBox(0.16, 0.1, 0.1, 0.04), black, sd * (Wd / 2 + 0.04), cy + 0.12, Q.cabZ + Q.cabLen / 2 - 0.1, bodyParts);
                    // mirrors
                    for (const wz of [1.15, -1.15]) {
                        const arch = U.mesh(new THREE.TorusGeometry(0.5,0.08,6,14,Math.PI), body, sd * (Wd / 2 - 0.02), 0.45, wz, bodyParts);
                        arch.rotation.y = Math.PI / 2;
                    }
                    // flared arches
                    U.mesh(U.roundedBox(0.1, 0.12, L - 1.9, 0.04), black, sd * (Wd / 2), 0.44, -0.05, bodyParts);
                    // side skirts
                    // headlamps
                    if (Q.lamps === 'popup') {
                        U.mesh(U.roundedBox(0.4, 0.06, 0.32, 0.02), body, sd * 0.5, cy + 0.04, fz - 0.35, bodyParts);
                        U.mesh(U.roundedBox(0.36, 0.08, 0.06, 0.02), lampW, sd * 0.55, 0.62, fz + 0.02, bodyParts);
                    } // pop-ups down, slim parking lamps in the bumper
                    else if (Q.lamps === 'sharp') {
                        const hl = U.mesh(U.roundedBox(0.5, 0.12, 0.1, 0.03), lampW, sd * 0.58, cy - 0.06, fz - 0.02, bodyParts);
                        hl.rotation.y = -sd * 0.18;
                        U.mesh(U.roundedBox(0.54, 0.16, 0.08, 0.03), dark, sd * 0.58, cy - 0.06, fz - 0.04, bodyParts);
                    } else {
                        const hl = U.mesh(U.roundedBox(0.46, 0.1, 0.1, 0.04), lampW, sd * 0.55, cy - 0.04, fz - 0.03, bodyParts);
                        hl.rotation.y = -sd * 0.25;
                    }
                    // tail lamps
                    if (Q.tail === 'round4')
                        for (const k of [0.38, 0.68]) {
                            U.mesh(U.cylGeo(0.09, 0.09, 0.05, 16), tailM, sd * k, cy - 0.06, rz - 0.01, bodyParts).rotation.x = Math.PI / 2;
                            U.mesh(U.cylGeo(0.105, 0.105, 0.04, 16), tailD, sd * k, cy - 0.06, rz, bodyParts).rotation.x = Math.PI / 2;
                        }
                    else if (Q.tail === 'round2') {
                        U.mesh(U.cylGeo(0.11, 0.11, 0.05, 16), tailM, sd * 0.55, cy - 0.08, rz - 0.01, bodyParts).rotation.x = Math.PI / 2;
                    } else {
                        U.mesh(U.roundedBox(0.55, 0.12, 0.06, 0.03), tailD, sd * 0.5, cy - 0.06, rz, bodyParts);
                        U.mesh(new THREE.BoxGeometry(0.48,0.05,0.03), tailM, sd * 0.5, cy - 0.05, rz - 0.03, bodyParts);
                    }
                }
                // nose: grille slot, splitter lip, rear diffuser, plates
                U.mesh(U.roundedBox(Wd - 0.5, 0.1, 0.06, 0.03), dark, 0, 0.66, fz + 0.01, bodyParts);
                U.mesh(U.roundedBox(Wd + 0.05, 0.05, 0.3, 0.02), black, 0, 0.34, fz - 0.05, bodyParts);
                // front splitter
                U.mesh(U.roundedBox(Wd - 0.2, 0.08, 0.25, 0.03), black, 0, 0.36, rz + 0.12, bodyParts);
                // diffuser
                if (Q.stripe)
                    for (const sd of [-1, 1])
                        U.mesh(new THREE.BoxGeometry(0.02,0.06,L - 0.8), U.M('#fffaf0'), sd * (Wd / 2 + 0.012), 0.42 + H * 0.4, -0.1, bodyParts);
                // GTi side stripes
                const wing = Math.max(Q.wing, look.spoiler || 0);
                if (wing >= 1) {
                    for (const sd of [-1, 1])
                        U.mesh(new THREE.BoxGeometry(0.06,wing >= 2 ? 0.26 : 0.12,0.1), black, sd * 0.55, cy + (wing >= 2 ? 0.18 : 0.1), rz + 0.3, bodyParts);
                    U.mesh(U.roundedBox(Wd - 0.12, 0.05, 0.32, 0.02), wing >= 2 ? black : body, 0, cy + (wing >= 2 ? 0.32 : 0.17), rz + 0.28, bodyParts);
                }
                const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.6,0.15),pm);
                pf.position.set(0, 0.5, fz + 0.06);
                bodyParts.add(pf);
                const pb = new THREE.Mesh(new THREE.PlaneGeometry(0.6,0.15),pm);
                pb.position.set(0, cy - 0.22, rz - 0.04);
                pb.rotation.y = Math.PI;
                bodyParts.add(pb);
            } else {
                // NPC sedans: Protun Sagah (Proton Saga), Hondo Citi (Honda City), Toyoto Vioz (Toyota Vios): three-box shape with a boot
                const M3 = look.model
                  , body = U.M(charred ? '#4a4440' : look.color)
                  , bodyD = U.M(charred ? '#3a3430' : U.shade(look.color, 0.78));
                const dark = U.M('#1e2128')
                  , black = U.M('#2c2620')
                  , chrome = U.M('#e2e6ea')
                  , glassC = U.M(look.tint ? '#11141b' : '#2a3650');
                const lampW = new THREE.MeshBasicMaterial({
                    color: '#fffbea'
                })
                  , tailM = new THREE.MeshBasicMaterial({
                    color: '#e0302a'
                })
                  , tailD = U.M('#8a1a1a');
                lampMats = [[lampW, '#fffbea', '#8c8a80'], [tailM, '#e0302a', '#5a1515']];
                applyLights();
                // proportions: Sagga = boxy compact (tall cabin, short), Vioss = low & sleek with a black roof, Citee = long wedge with a chrome strip and a sunroof
                const PR = M3 === 'saga' ? {
                    len: 3.8,
                    cabH: 0.62,
                    cabW: 1.64,
                    roof: body
                } : M3 === 'city' ? {
                    len: 4.25,
                    cabH: 0.54,
                    cabW: 1.66,
                    roof: body
                } : {
                    len: 4.05,
                    cabH: 0.48,
                    cabW: 1.6,
                    roof: black
                };
                U.mesh(U.roundedBox(1.86, 0.6, PR.len, 0.28), body, 0, 0.72, -0.12, bodyParts);
                // lower body (longer at the back)
                bodyParts.userData.liveryBox = {
                    half: 0.93,
                    y: 0.72,
                    h: 0.6,
                    z: -0.12,
                    len: PR.len
                };
                const hood = U.mesh(U.roundedBox(1.8, 0.18, 1.05, 0.1), body, 0, 0.98, 1.25, bodyParts);
                hood.rotation.x = M3 === 'vios' ? 0.14 : 0.09;
                U.mesh(U.roundedBox(PR.cabW, PR.cabH, 1.7, 0.26), body, 0, 1.04 + PR.cabH / 2, -0.28, bodyParts);
                // cabin (body-colour pillars)
                U.mesh(U.roundedBox(PR.cabW - 0.1, 0.05, 1.3, 0.03), PR.roof, 0, 1.04 + PR.cabH + 0.01, -0.3, bodyParts);
                // roof panel (black on the Vioss)
                if (M3 === 'city') {
                    U.mesh(U.roundedBox(0.7, 0.03, 0.6, 0.02), U.M('#11141b'), 0, 1.04 + PR.cabH + 0.04, -0.1, bodyParts);
                    for (const sd of [-1, 1])
                        U.mesh(new THREE.BoxGeometry(0.03,0.04,2.4), chrome, sd * 0.94, 0.82, -0.2, bodyParts);
                }
                // sunroof + chrome door strip
                if (M3 === 'vios') {
                    const lip = U.mesh(U.roundedBox(1.3, 0.05, 0.25, 0.02), black, 0, 1.14, -2.0, bodyParts);
                    lip.rotation.x = -0.15;
                }
                // boot lip spoiler
                for (const sd of [-1, 1])
                    U.mesh(new THREE.BoxGeometry(0.03,PR.cabH - 0.2,1.44), glassC, sd * (PR.cabW / 2), 1.04 + PR.cabH / 2 + 0.02, -0.28, bodyParts);
                // side windows
                U.mesh(prismGeo([[0.42, 1.57], [0.42, 1.04], [1.04, 1.04]], 1.5), glassC, 0, 0, 0, bodyParts);
                // windscreen
                U.mesh(prismGeo([[-0.98, 1.57], [M3 === 'city' ? -1.5 : -1.6, 1.06], [-0.98, 1.06]], 1.46), glassC, 0, 0, 0, bodyParts);
                // rear window
                U.mesh(U.roundedBox(1.78, 0.18, 0.9, 0.08), body, 0, 1.0, -1.66, bodyParts);
                // boot lid
                if (M3 === 'city')
                    U.mesh(U.roundedBox(1.0, 0.04, 0.12, 0.02), bodyD, 0, 1.1, -2.08, bodyParts);
                // ducktail lip
                for (const sd of [-1, 1]) {
                    U.mesh(new THREE.BoxGeometry(0.03,0.05,3.5), bodyD, sd * 0.935, 0.98, -0.1, bodyParts);
                    for (const sz of [0.45, -0.55])
                        U.mesh(new THREE.BoxGeometry(0.02,0.58,0.025), bodyD, sd * 0.935, 0.78, sz, bodyParts);
                    for (const hz of [0.1, -0.9])
                        U.mesh(U.roundedBox(0.04, 0.05, 0.16, 0.02), M3 === 'saga' ? chrome : bodyD, sd * 0.945, 0.96, hz, bodyParts);
                    U.mesh(U.roundedBox(0.2, 0.12, 0.12, 0.05), M3 === 'vios' ? black : body, sd * 0.97, 1.18, 0.55, bodyParts);
                    for (const wz of [1.15, -1.15]) {
                        const arch = U.mesh(new THREE.TorusGeometry(0.5,0.07,6,14,Math.PI), black, sd * 0.95, 0.45, wz, bodyParts);
                        arch.rotation.y = Math.PI / 2;
                    }
                    // headlamps: Saga rounded with chrome, City long & slim, Vios sharp & angled
                    const [hw,hh,ry] = M3 === 'saga' ? [0.44, 0.2, 0.2] : M3 === 'city' ? [0.56, 0.11, 0.36] : [0.5, 0.14, 0.42];
                    const hl = U.mesh(U.roundedBox(hw, hh, 0.12, M3 === 'saga' ? 0.07 : 0.03), lampW, sd * 0.6, 0.94, 1.8, bodyParts);
                    hl.rotation.y = -sd * ry;
                    hl.castShadow = false;
                    U.mesh(U.roundedBox(hw + 0.04, hh + 0.04, 0.1, 0.03), M3 === 'saga' ? chrome : dark, sd * 0.6, 0.94, 1.78, bodyParts).rotation.y = -sd * ry;
                    if (M3 === 'vios')
                        U.mesh(new THREE.BoxGeometry(0.06,0.24,0.06), dark, sd * 0.78, 0.6, 1.86, bodyParts).rotation.z = sd * 0.5;
                    // 'X' face corner blades
                    // tail lamps on the boot corners
                    U.mesh(U.roundedBox(0.44, M3 === 'city' ? 0.1 : 0.16, 0.08, 0.04), tailD, sd * 0.6, 1.02, -2.1, bodyParts);
                    U.mesh(new THREE.BoxGeometry(0.36,0.05,0.03), tailM, sd * 0.6, 1.03, -2.145, bodyParts).castShadow = false;
                    U.mesh(U.roundedBox(0.08, 0.12, 0.3, 0.03), tailD, sd * 0.91, 1.02, -1.95, bodyParts);
                }
                // grille & bumpers
                if (M3 === 'saga') {
                    U.mesh(U.roundedBox(1.0, 0.16, 0.06, 0.04), dark, 0, 0.82, 1.84, bodyParts);
                    U.mesh(U.roundedBox(1.3, 0.05, 0.05, 0.02), chrome, 0, 0.91, 1.85, bodyParts);
                    // chrome wing
                    U.mesh(U.cylGeo(0.07, 0.07, 0.03, 14), U.M('#1d3d8f'), 0, 0.88, 1.88, bodyParts).rotation.x = Math.PI / 2;
                    U.mesh(U.cylGeo(0.045, 0.045, 0.032, 12), U.M('#e6b422'), 0, 0.88, 1.89, bodyParts).rotation.x = Math.PI / 2;
                    // tiger-ish badge
                    U.mesh(U.roundedBox(0.9, 0.12, 0.06, 0.04), dark, 0, 0.56, 1.86, bodyParts);
                    U.mesh(U.roundedBox(1.0, 0.04, 0.04, 0.02), chrome, 0, 1.12, -2.12, bodyParts);
                } else if (M3 === 'city') {
                    U.mesh(U.roundedBox(1.32, 0.08, 0.06, 0.03), chrome, 0, 0.94, 1.85, bodyParts);
                    // thick chrome bar joining the lamps
                    U.mesh(U.roundedBox(0.9, 0.16, 0.06, 0.04), dark, 0, 0.8, 1.84, bodyParts);
                    const tz = U.mesh(new THREE.CylinderGeometry(0.62,0.48,0.2,4,1).rotateY(Math.PI / 4), dark, 0, 0.56, 1.82, bodyParts);
                    tz.scale.set(1.2, 1, 0.12);
                    U.mesh(new THREE.BoxGeometry(1.5,0.03,0.03), tailM, 0, 1.08, -2.14, bodyParts);
                    // light bar across the boot
                } else {
                    U.mesh(U.roundedBox(0.7, 0.08, 0.06, 0.03), chrome, 0, 0.92, 1.85, bodyParts);
                    const big = U.mesh(new THREE.CylinderGeometry(0.7,0.5,0.34,4,1).rotateY(Math.PI / 4), dark, 0, 0.62, 1.82, bodyParts);
                    big.scale.set(1.25, 1, 0.12);
                    // big trapezoid lower grille
                    U.mesh(U.roundedBox(0.3, 0.05, 0.04, 0.02), chrome, 0, 1.1, -2.13, bodyParts);
                }
                U.mesh(U.roundedBox(1.92, 0.2, 0.25, 0.1), U.M('#3a3f4b'), 0, 0.46, 1.75, bodyParts);
                U.mesh(U.roundedBox(1.92, 0.22, 0.25, 0.1), U.M('#3a3f4b'), 0, 0.48, -2.0, bodyParts);
                U.mesh(U.roundedBox(1.9, 0.1, 3.9, 0.04), black, 0, 0.42, -0.12, bodyParts);
                const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.72,0.18),pm);
                pf.position.set(0, 0.5, 1.88);
                bodyParts.add(pf);
                const pb = new THREE.Mesh(new THREE.PlaneGeometry(0.72,0.18),pm);
                pb.position.set(0, 0.74, -2.13);
                pb.rotation.y = Math.PI;
                bodyParts.add(pb);
            }
            if (!sport) {
                const pipeR = look.exhaust === 'stock' ? 0.06 : 0.11;
                const pipe = U.mesh(U.cylGeo(pipeR, pipeR, 0.35, 8), U.M(look.exhaust === 'stock' ? '#7a7f87' : '#c9ced6'), 0.55, 0.42, look.model && look.model !== 'myvi' ? -2.15 : -1.86, bodyParts);
                pipe.rotation.x = Math.PI / 2;
                if (look.exhaust === 'bising') {
                    const p2 = U.mesh(U.cylGeo(0.11, 0.11, 0.35, 8), U.M('#c9ced6'), 0.3, 0.42, -1.86, bodyParts);
                    p2.rotation.x = Math.PI / 2;
                }
                if (look.spoiler >= 1) {
                    const wingC = U.M(look.spoiler === 2 ? '#2c2620' : look.color);
                    for (const s of [-1, 1])
                        U.mesh(new THREE.BoxGeometry(0.08,0.28,0.12), U.M('#2c2620'), s * 0.6, 1.98, -1.25, bodyParts);
                    U.mesh(U.roundedBox(1.8, 0.08, 0.45, 0.03), wingC, 0, 2.15, -1.3, bodyParts);
                }
                if (look.spoiler >= 2) {
                    for (const s of [-1, 1])
                        U.mesh(U.roundedBox(0.12, 0.16, 2.6, 0.05), U.M('#2c2620'), s * 0.98, 0.42, 0, bodyParts);
                    U.mesh(U.roundedBox(1.7, 0.16, 0.2, 0.06), U.M('#2c2620'), 0, 0.4, 1.86, bodyParts);
                }
            }
            const rimM = U.M(RIMS[look.rims] || RIMS.stock);
            const spokeM = look.rims === 'stock' ? U.M('#3a3f4b') : rimM;
            // stock wheels: dual-tone (silver centre, dark spokes)
            for (const w of wheels) {
                if (w.baked)
                    continue;
                w.hub.material = rimM;
                w.spokes.forEach(sp => {
                    sp.material = spokeM;
                    sp.visible = true;
                }
                );
            }
            U.mergeDirect(bodyParts);
        }
        // Kilat Saetta V8: our own mid-engine supercar (no real make). Proportions from real ones of this kind: about 4.5 m long,
        // 2 m wide, under 1.2 m tall, a long low nose, the cabin pushed forward, the engine behind the seats under a long rear
        // deck, big side intakes in front of the rear wheels, a sharp tail with a slim light bar and a diffuser with quad pipes.
        function buildKilat() {
            const body = U.M(charred ? '#4a4440' : look.color)
              , bodyD = U.M(charred ? '#3a3430' : U.shade(look.color, 0.72));
            const dark = U.M('#15171c')
              , black = U.M('#0d0e12')
              , carbon = U.M('#24262c')
              , glassC = U.M(look.tint ? '#0a0c11' : '#1c2536');
            const lampW = new THREE.MeshBasicMaterial({
                color: '#f4fbff'
            })
              , tailM = new THREE.MeshBasicMaterial({
                color: '#ff1f1f'
            })
              , tailD = U.M('#5a0e0e');
            lampMats = [[lampW, '#f4fbff', '#8c8a80'], [tailM, '#ff1f1f', '#5a1515']];
            applyLights();
            const W = 1.96
              , zF = 2.25
              , zR = -2.25
              , y0 = 0.26;
            // side outline of the body (z forward, y up): low wedge nose, rising bonnet, cabin base, long engine deck, ducktail
            const side = [[zR + 0.04, y0], [zR, 0.55], [zR + 0.05, 0.88], [-1.7, 0.96], [-0.65, 0.97], [0.75, 0.84], [1.35, 0.8], [1.95, 0.7], [2.2, 0.56], [zF, 0.44], [zF - 0.04, y0]];
            U.mesh(prismGeo(side, W - 0.06), body, 0, 0, 0, bodyParts);
            bodyParts.userData.liveryProfile = {
                pts: side,
                half: W / 2 + 0.006,
                zF,
                zR,
                yMin: y0,
                yMax: 0.99
            };
            // canopy: steeply raked windscreen, short roof, glass sloping onto the engine deck (with louvres)
            U.mesh(prismGeo([[-0.95, 0.97], [-0.35, 1.18], [0.15, 1.19], [0.8, 0.83]], W - 0.42), glassC, 0, 0, 0, bodyParts);
            U.mesh(U.roundedBox(W - 0.62, 0.05, 0.48, 0.03), body, 0, 1.21, -0.1, bodyParts);
            // roof
            for (let k = 0; k < 5; k++)
                U.mesh(new THREE.BoxGeometry(W - 0.7,0.02,0.05), black, 0, 0.985 - 0.004 * k, -1.15 - k * 0.14, bodyParts);
            // engine cover louvres
            for (const sd of [-1, 1]) {
                // big side intake ahead of the rear wheel, a door crease, mirror on a stalk
                const intake = new THREE.Shape();
                intake.moveTo(0.05, 0.86);
                intake.lineTo(-1.05, 0.88);
                intake.lineTo(-0.95, 0.46);
                intake.lineTo(-0.35, 0.52);
                intake.closePath();
                const ig = new THREE.ShapeGeometry(intake);
                ig.rotateY(-Math.PI / 2);
                const im = new THREE.Mesh(ig,new THREE.MeshToonMaterial({
                    color: '#0b0c10',
                    gradientMap: U.grad,
                    side: THREE.DoubleSide
                }));
                im.position.x = sd * (W / 2 + 0.012);
                if (sd > 0)
                    im.scale.x = -1;
                im.renderOrder = 3;
                bodyParts.add(im);
                U.mesh(new THREE.BoxGeometry(0.03,0.04,2.4), bodyD, sd * (W / 2 + 0.008), 0.76, 0.35, bodyParts);
                U.mesh(new THREE.BoxGeometry(0.04,0.05,0.22), black, sd * (W / 2 - 0.02), 0.88, 0.55, bodyParts);
                const mir = U.mesh(U.roundedBox(0.2, 0.09, 0.13, 0.04), body, sd * (W / 2 + 0.06), 0.92, 0.55, bodyParts);
                mir.rotation.y = sd * 0.15;
                // flared arches over the wheels, carbon side skirt
                for (const [wz,wr] of [[1.36, 0.37], [-1.36, 0.39]]) {
                    const arch = U.mesh(new THREE.TorusGeometry(wr + 0.06,0.045,6,16,Math.PI), black, sd * (W / 2 + 0.005), wr, wz, bodyParts);
                    arch.rotation.y = Math.PI / 2;
                }
                // arch lip hugging the tyre
                U.mesh(U.roundedBox(0.08, 0.08, 1.6, 0.03), carbon, sd * (W / 2 + 0.01), y0 + 0.04, 0, bodyParts);
                // headlamps: slim, swept back into the wings, with an LED blade
                // (on the bonnet surface, which slopes down to the nose)
                const hd = U.mesh(U.roundedBox(0.56, 0.06, 0.3, 0.03), dark, sd * 0.6, 0.71, 1.9, bodyParts);
                hd.rotation.set(0.32, -sd * 0.38, 0);
                const hl = U.mesh(U.roundedBox(0.48, 0.05, 0.12, 0.02), lampW, sd * 0.6, 0.73, 1.93, bodyParts);
                hl.rotation.set(0.32, -sd * 0.38, 0);
                hl.castShadow = false;
                // tail: twin round lamps each side under the ducktail, and the outer end of the light bar
                for (const k of [0.55, 0.78]) {
                    U.mesh(U.cylGeo(0.085, 0.085, 0.05, 16), tailM, sd * k, 0.8, zR - 0.01, bodyParts).rotation.x = Math.PI / 2;
                    U.mesh(U.cylGeo(0.105, 0.105, 0.04, 16), tailD, sd * k, 0.8, zR + 0.01, bodyParts).rotation.x = Math.PI / 2;
                }
            }
            U.mesh(new THREE.BoxGeometry(0.75,0.025,0.03), tailM, 0, 0.82, zR - 0.02, bodyParts).castShadow = false;
            // slim light bar between them
            // nose: wide low intake, splitter, small bonnet vents
            for (const sd of [-1, 1]) {
                U.mesh(U.roundedBox(0.42, 0.12, 0.06, 0.03), black, sd * 0.52, 0.36, zF + 0.02, bodyParts);
                U.mesh(U.roundedBox(0.22, 0.14, 0.06, 0.03), black, sd * 0.85, 0.38, zF - 0.04, bodyParts);
            }
            // nose intakes either side of the plate
            U.mesh(U.roundedBox(W + 0.02, 0.04, 0.32, 0.02), carbon, 0, y0 + 0.01, zF - 0.12, bodyParts);
            for (const sd of [-1, 1])
                U.mesh(new THREE.BoxGeometry(0.28,0.02,0.18), black, sd * 0.32, 0.72, 1.3, bodyParts).rotation.x = 0.16;
            // rear: diffuser with fins and four pipes in the middle (bigger with the sport / bising exhaust)
            U.mesh(U.roundedBox(W - 0.2, 0.2, 0.3, 0.05), carbon, 0, y0 + 0.1, zR + 0.06, bodyParts);
            // sticks out past the tail so it reads as a diffuser
            for (let k = -3; k <= 3; k++)
                if (Math.abs(k) > 1)
                    U.mesh(new THREE.BoxGeometry(0.03,0.18,0.34), black, k * 0.14, y0 + 0.1, zR + 0.02, bodyParts);
            const pr = look.exhaust === 'stock' ? 0.055 : 0.075
              , pipeM = U.M('#c9ced6');
            for (const px of [-0.2, -0.07, 0.07, 0.2]) {
                const pp = U.mesh(U.cylGeo(pr, pr, 0.2, 10), pipeM, px, y0 + 0.13, zR - 0.1, bodyParts);
                pp.rotation.x = Math.PI / 2;
                U.mesh(U.cylGeo(pr * 0.7, pr * 0.7, 0.01, 10), black, px, y0 + 0.13, zR - 0.205, bodyParts).rotation.x = Math.PI / 2;
            }
            // a rear wing with the spoiler upgrade (fixed carbon wing at level 2), otherwise just the ducktail
            if (look.spoiler >= 1) {
                for (const sd of [-1, 1])
                    U.mesh(new THREE.BoxGeometry(0.05,0.22,0.12), carbon, sd * 0.55, 1.07, zR + 0.32, bodyParts);
                U.mesh(U.roundedBox(W - 0.2, 0.05, 0.36, 0.02), look.spoiler === 2 ? carbon : body, 0, 1.19, zR + 0.3, bodyParts);
            }
            const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.52,0.12),pm);
            pf.position.set(0, 0.34, zF + 0.04);
            bodyParts.add(pf);
            const pb = new THREE.Mesh(new THREE.PlaneGeometry(0.52,0.12),pm);
            pb.position.set(0, 0.62, zR - 0.02);
            pb.rotation.y = Math.PI;
            bodyParts.add(pb);
        }
        const buildCar = () => {
            buildBody();
            if (!charred)
                MGC.applyLivery(bodyParts, look.pattern, 'car');
        }
        ;
        buildCar();
        // smoke puffs for a damaged engine
        const puffs = [];
        for (let i = 0; i < 6; i++) {
            const p = new THREE.Mesh(U.sphereGeo(0.3, 8),U.M('#8a8f99'));
            p.visible = false;
            scene.add(p);
            puffs.push({
                m: p,
                t: i / 6
            });
        }

        scene.add(g);

        const car = {
            group: g,
            plate,
            kind: 'car',
            specs: MGC.CAR_SPECS,
            coll: {
                offs: [0.9, -0.9],
                r: 1.0
            },
            agility: 1,
            get color() {
                return look.color;
            },
            look,
            setLook(l) {
                Object.assign(look, l);
                buildCar();
            },
            // traffic cars never change rims: bake each wheel (tyre + hub + spokes) into one vertex-coloured mesh (20 draw calls → 4)
            bakeWheels() {
                for (const w of wheels) {
                    if (w.baked)
                        continue;
                    const ms = w.spin.children.filter(m => m.isMesh && m.visible && m.material && m.material.isMeshToonMaterial && !m.material.map);
                    if (ms.length < 2)
                        continue;
                    const geos = ms.map(m => {
                        m.updateMatrix();
                        const g2 = m.geometry.clone();
                        g2.applyMatrix4(m.matrix);
                        return g2;
                    }
                    );
                    const mesh = new THREE.Mesh(U.mergeGeos(geos, ms.map(m => m.material.color)),wheelVC());
                    mesh.castShadow = true;
                    mesh.receiveShadow = true;
                    ms.forEach(m => w.spin.remove(m));
                    geos.forEach(g2 => g2.dispose());
                    w.spin.add(mesh);
                    w.baked = true;
                }
                return this;
            },
            setPlate(t) {
                if (!t || t === car.plate)
                    return;
                const old = pm.map;
                pm.map = plateTexture(t);
                pm.needsUpdate = true;
                if (old && old.dispose)
                    old.dispose();
                car.plate = t;
            },
            setLights(on) {
                lightsOn = !!on;
                applyLights();
            },
            setHazard(on) {
                hazard = !!on;
                applyLights();
            },
            get lightsOn() {
                return lightsOn;
            },
            dispose() {
                if (g.parent)
                    g.parent.remove(g);
                puffs.forEach(p => p.m.parent && p.m.parent.remove(p.m));
            },
            hideFx() {
                for (const p of puffs)
                    p.m.visible = false;
            },
            // (another player's copy taken off the road: its smoke goes too)
            x: 0,
            z: 0,
            y: 0,
            yaw: 0,
            speed: 0,
            steer: 0,
            petrol: MGC.CAR_SPECS.tank,
            health: 100,
            odo: 0,
            radius: 1.25,
            get kmh() {
                return Math.abs(this.speed) * 3.6;
            },
            get rpm() {
                if (this.kmh < 1)
                    return 900;
                const {lo, hi} = gearInfo(this);
                return 1500 + Math.min(1, (this.kmh - lo) / (hi - lo)) * (this.specs.maxRpm - 1700);
            },
            get gear() {
                if (this.speed < -0.3)
                    return 'R';
                if (this.kmh < 1)
                    return 'N';
                return String(gearInfo(this).gi);
            },
            forward() {
                return {
                    x: Math.sin(this.yaw),
                    z: Math.cos(this.yaw)
                };
            },
            right() {
                return {
                    x: -Math.cos(this.yaw),
                    z: Math.sin(this.yaw)
                };
            },
            place(x, z, yaw) {
                this.x = x;
                this.z = z;
                this.yaw = yaw;
                this.speed = 0;
                this.sync(0);
            },
            sync(dt) {
                g.position.set(this.x, this.y, this.z);
                g.rotation.y = this.yaw;
                const roll = U.clamp(-this.steer * this.speed * 0.008, -0.08, 0.08);
                tilt.rotation.z = U.lerp(tilt.rotation.z, roll, Math.min(1, dt * 6));
                for (const w of wheels) {
                    w.spin.rotation.x += this.speed * dt / 0.42;
                    if (w.front)
                        w.steerG.rotation.y = this.steer * 0.45;
                }
                if ((this.health <= 0) !== charred) {
                    charred = this.health <= 0;
                    buildCar();
                }
                const smoking = this.health < 30;
                for (const p of puffs) {
                    p.m.visible = smoking;
                    if (!smoking)
                        continue;
                    p.t = (p.t + dt * 0.7) % 1;
                    const f = this.forward();
                    p.m.position.set(this.x + f.x * 1.6 + Math.sin(p.t * 9) * 0.2, this.y + 1.2 + p.t * 2.5, this.z + f.z * 1.6);
                    const s = 0.5 + p.t * 1.2;
                    p.m.scale.set(s, s, s);
                }
            },
            // input: {throttle:-1..1, steer:-1..1, handbrake:bool}. Returns impact speed (m/s) if it crashed.
            update(dt, input, world, drivingStars, mods) {
                return drive(this, dt, input, world, drivingStars, mods);
            },
        };
        return car;
    }
    ;
    // ---------------- Kapchai motorbike (underbone, faces +z). opts.rider = appearance for an NPC rider ----------------
    let grobTex = null;
    function grobLabel() {
        if (grobTex)
            return grobTex;
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 52;
        const x = c.getContext('2d');
        x.fillStyle = '#ffffff';
        x.font = 'bold 34px Fredoka, sans-serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText('Grob', 64, 22);
        x.font = 'bold 14px sans-serif';
        x.fillText('FOOD', 64, 44);
        grobTex = new THREE.CanvasTexture(c);
        return grobTex;
    }
    MGC.makeBike = function(scene, color, plate, lookIn, opts={}) {
        const g = new THREE.Group();
        g.userData.actor = true;
        const lean = new THREE.Group();
        g.add(lean);
        const look = Object.assign({}, MGC.BIKE_LOOK_DEFAULT, {
            color
        }, lookIn || {});
        const parts = new THREE.Group();
        lean.add(parts);
        const pm = new THREE.MeshBasicMaterial({
            map: plateTexture(plate)
        });
        const wheels = [];
        const tyre = new THREE.TorusGeometry(0.3,0.085,8,18);
        tyre.rotateY(Math.PI / 2);
        const front = new THREE.Group();
        front.position.set(0, 0, 0.68);
        lean.add(front);
        // steering assembly
        let charred = false;
        function build() {
            while (parts.children.length)
                parts.remove(parts.children[0]);
            while (front.children.length)
                front.remove(front.children[0]);
            wheels.length = 0;
            const body = U.M(charred ? '#4a4440' : look.color)
              , dark = U.M('#2c2620')
              , chrome = U.M('#c9ced6');
            const rimC = U.M(look.kit ? '#e6b422' : RIMS[look.rims] || '#9aa3ad');
            for (const [grp,z] of [[front, 0], [parts, -0.68]]) {
                const w = new THREE.Group();
                w.position.set(0, 0.38, z);
                grp.add(w);
                U.mesh(tyre, dark, 0, 0, 0, w);
                const hub = U.mesh(U.cylGeo(0.07, 0.07, 0.12, 8), rimC, 0, 0, 0, w);
                hub.rotation.z = Math.PI / 2;
                for (let k = 0; k < 3; k++) {
                    const sp = U.mesh(new THREE.BoxGeometry(0.04,0.5,0.05), rimC, 0, 0, 0, w);
                    sp.rotation.x = k * Math.PI / 3;
                }
                wheels.push(w);
            }
            // four shapes: kapchai (plain underbone), y16 (sporty underbone: sharp tail, stripe), rsx (sport underbone with a screen and fairing), ninja (full-fairing sports bike with a tank)
            const M = look.model || 'kapchai'
              , sporty = M === 'y16' || M === 'rsx'
              , ninja = M === 'ninja'
              , accent = U.M(M === 'y16' ? '#ffd34d' : M === 'rsx' ? '#fffaf0' : '#2c2620');
            if (ninja) {
                // frame, big fuel tank, side fairings, pointed tail with a pillion hump, belly pan
                U.mesh(U.roundedBox(0.3, 0.16, 0.9, 0.06), dark, 0, 0.48, -0.1, parts);
                U.mesh(U.roundedBox(0.44, 0.3, 0.55, 0.14), body, 0, 0.92, 0.0, parts);
                // tank
                for (const sd of [-1, 1]) {
                    const fr = U.mesh(U.roundedBox(0.08, 0.42, 0.7, 0.05), body, sd * 0.24, 0.66, 0.12, parts);
                    fr.rotation.x = -0.15;
                    U.mesh(new THREE.BoxGeometry(0.02,0.08,0.5), accent, sd * 0.285, 0.6, 0.1, parts);
                }
                const tail = U.mesh(U.roundedBox(0.34, 0.2, 0.7, 0.07), body, 0, 0.9, -0.6, parts);
                tail.rotation.x = -0.25;
                U.mesh(U.roundedBox(0.3, 0.1, 0.45, 0.05), U.M('#2b2f36'), 0, 1.02, -0.32, parts);
                // seat
                U.mesh(U.roundedBox(0.2, 0.12, 0.2, 0.05), body, 0, 1.06, -0.62, parts);
                // hump
                U.mesh(U.roundedBox(0.36, 0.14, 0.7, 0.06), dark, 0, 0.36, -0.05, parts);
                // belly pan
            } else {
                // underbone frame + floorboard + rear body + seat
                U.mesh(U.roundedBox(0.34, 0.14, 0.7, 0.06), dark, 0, 0.42, 0.05, parts);
                const tube = U.mesh(U.cylGeo(0.06, 0.06, 0.75, 8), body, 0, 0.62, 0.32, parts);
                tube.rotation.x = 0.9;
                if (sporty) {
                    const rb = U.mesh(U.roundedBox(0.4, 0.34, 0.95, 0.12), body, 0, 0.76, -0.4, parts);
                    rb.rotation.x = -0.12;
                    U.mesh(U.roundedBox(0.2, 0.08, 0.3, 0.04), body, 0, 0.92, -0.86, parts);
                    for (const sd of [-1, 1])
                        U.mesh(new THREE.BoxGeometry(0.01,0.1,0.6), accent, sd * 0.205, 0.78, -0.35, parts);
                } else
                    U.mesh(U.roundedBox(0.42, 0.42, 0.85, 0.16), body, 0, 0.72, -0.38, parts);
                U.mesh(U.roundedBox(0.36, 0.12, sporty ? 0.62 : 0.78, 0.06), U.M('#2b2f36'), 0, 0.98, sporty ? -0.3 : -0.35, parts);
            }
            U.mesh(U.roundedBox(0.2, 0.1, 0.06, 0.03), U.M('#e0473a'), 0, 0.88, -0.82, parts).castShadow = false;
            // tail light
            const pb = new THREE.Mesh(new THREE.PlaneGeometry(0.34,0.12),pm);
            pb.position.set(0, look.kit ? 0.86 : 0.68, -0.86);
            pb.rotation.y = Math.PI;
            if (look.kit)
                pb.rotation.x = 0.6;
            parts.add(pb);
            if (!look.kit)
                U.mesh(U.roundedBox(0.3, 0.06, 0.36, 0.03), dark, 0, 0.66, -0.78, parts);
            // rear fender
            // exhaust on the right
            const ex = look.exhaust
              , er = ex === 'stock' ? 0.05 : 0.07
              , el = ex === 'bising' ? 0.95 : 0.65;
            const pipe = U.mesh(U.cylGeo(er, er * 0.85, el, 8), U.M(ex === 'stock' ? '#7a7f87' : '#d7dce3'), 0.2, 0.38, -0.45, parts);
            pipe.rotation.x = Math.PI / 2 - (ex === 'bising' ? 0.25 : 0.1);
            if (ex === 'bising')
                U.mesh(U.cylGeo(0.08, 0.08, 0.06, 10), U.M('#3a3f4b'), 0.2, 0.47, -0.9, parts).rotation.x = Math.PI / 2 - 0.25;
            // rempit kit: stickers + no mirrors + low bars
            if (look.kit)
                for (const sd of [-1, 1])
                    U.mesh(new THREE.BoxGeometry(0.01,0.12,0.5), U.M('#ffd34d'), sd * 0.215, 0.76, -0.4, parts);
            // front: fork, cowl, headlight, handlebar, mirrors (the sport models get a nose fairing and a screen; the Ninja twin lamps and clip-ons)
            for (const sd of [-1, 1]) {
                const f = U.mesh(U.cylGeo(ninja ? 0.035 : 0.025, ninja ? 0.035 : 0.025, 0.7, 6), ninja ? U.M('#e6b422') : chrome, sd * 0.09, 0.68, -0.05, front);
                f.rotation.x = -0.35;
            }
            if (!look.kit)
                U.mesh(U.roundedBox(0.16, 0.05, 0.4, 0.02), body, 0, 0.72, 0.02, front);
            // front fender
            if (ninja) {
                const nose = U.mesh(U.roundedBox(0.46, 0.5, 0.36, 0.12), body, 0, 0.98, -0.1, front);
                nose.rotation.x = 0.35;
                const scr = U.mesh(U.roundedBox(0.34, 0.26, 0.03, 0.03), U.M('#2a3650'), 0, 1.28, -0.2, front);
                scr.rotation.x = 0.55;
                for (const sd of [-1, 1])
                    U.mesh(U.roundedBox(0.1, 0.14, 0.05, 0.03), U.M('#fff6c8'), sd * 0.13, 1.02, 0.08, front).castShadow = false;
            } else {
                U.mesh(U.roundedBox(0.4, 0.42, 0.26, 0.12), body, 0, 1.0, -0.2, front);
                if (sporty) {
                    const scr = U.mesh(U.roundedBox(0.3, 0.2, 0.03, 0.03), U.M(M === 'rsx' ? '#2a3650' : '#1b1f2a'), 0, 1.3, -0.15, front);
                    scr.rotation.x = 0.5;
                    U.mesh(U.roundedBox(0.44, 0.2, 0.3, 0.08), accent, 0, 0.82, -0.18, front);
                }
                const hl = U.mesh(U.roundedBox(sporty ? 0.26 : 0.2, 0.12, 0.06, 0.04), U.M('#fff6c8'), 0, 1.0, -0.06, front);
                hl.castShadow = false;
            }
            const barY = look.kit || ninja ? 1.08 : sporty ? 1.14 : 1.2;
            const bar = U.mesh(U.cylGeo(0.025, 0.025, 0.7, 6), dark, 0, barY, -0.32, front);
            bar.rotation.z = Math.PI / 2;
            for (const sd of [-1, 1]) {
                U.mesh(U.cylGeo(0.035, 0.035, 0.12, 6), U.M('#3a3f4b'), sd * 0.33, barY, -0.32, front).rotation.z = Math.PI / 2;
                if (!look.kit) {
                    U.mesh(U.cylGeo(0.012, 0.012, 0.25, 4), dark, sd * 0.24, barY + 0.13, -0.3, front);
                    U.mesh(U.roundedBox(0.1, 0.07, 0.02, 0.02), U.M('#9aa3ad'), sd * 0.24, barY + 0.27, -0.3, front);
                }
            }
            const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.26,0.1),pm);
            pf.position.set(0, 0.82, 0.02);
            front.add(pf);
            U.mergeDirect(parts);
            U.mergeDirect(front);
        }
        const buildBike = () => {
            build();
            if (!charred)
                MGC.applyLivery(parts, look.pattern, 'bike');
        }
        ;
        buildBike();
        // NPC rider
        let rider = null;
        if (opts.rider) {
            rider = MGC.makeCharacter(Object.assign({}, opts.rider, {
                headwear: 6
            }));
            rider.pose('ride');
            rider.group.position.set(0, 0.62, -0.32);
            rider.group.scale.setScalar(0.92);
            lean.add(rider.group);
        }
        // Grob delivery box on a rear rack
        if (opts.grob) {
            const box = new THREE.Group();
            box.position.set(0, 1.32, -0.72);
            lean.add(box);
            const gm = U.M('#00b14f');
            U.mesh(U.roundedBox(0.62, 0.5, 0.5, 0.06), gm, 0, 0, 0, box);
            U.mesh(U.roundedBox(0.64, 0.06, 0.52, 0.03), U.M('#ffffff'), 0, 0.26, 0, box);
            for (const sd of [-1, 1]) {
                const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.2),new THREE.MeshBasicMaterial({
                    map: grobLabel(),
                    transparent: true
                }));
                lab.position.set(sd * 0.315, 0.02, 0);
                lab.rotation.y = sd * Math.PI / 2;
                box.add(lab);
            }
            const back = new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.2),new THREE.MeshBasicMaterial({
                map: grobLabel(),
                transparent: true
            }));
            back.position.set(0, 0.02, -0.255);
            back.rotation.y = Math.PI;
            box.add(back);
            U.mesh(new THREE.BoxGeometry(0.5,0.04,0.4), U.M('#2c2620'), 0, -0.29, 0, box);
        }
        const puffs = [];
        for (let i = 0; i < 4; i++) {
            const p = new THREE.Mesh(U.sphereGeo(0.18, 8),U.M('#8a8f99'));
            p.visible = false;
            scene.add(p);
            puffs.push({
                m: p,
                t: i / 4
            });
        }
        scene.add(g);
        const bike = {
            group: g,
            plate,
            kind: 'bike',
            specs: MGC.BIKE_SPECS,
            coll: {
                offs: [0.45, -0.45],
                r: 0.5
            },
            agility: 1.45,
            look,
            seat: {
                y: 0.62,
                z: -0.32
            },
            lean,
            get color() {
                return look.color;
            },
            get rider() {
                return rider;
            },
            grob: !!opts.grob,
            dropRider() {
                if (rider) {
                    lean.remove(rider.group);
                    const r = rider;
                    rider = null;
                    return r;
                }
                return null;
            },
            seatRider(m) {
                if (rider || !m)
                    return;
                rider = m;
                if (m.group.parent)
                    m.group.parent.remove(m.group);
                m.pose('ride');
                m.group.rotation.set(0, 0, 0);
                m.group.position.set(0, 0.62, -0.32);
                m.group.scale.setScalar(0.92);
                lean.add(m.group);
            },
            setLook(l) {
                Object.assign(look, l);
                buildBike();
            },
            dispose() {
                if (g.parent)
                    g.parent.remove(g);
                puffs.forEach(p => p.m.parent && p.m.parent.remove(p.m));
            },
            hideFx() {
                for (const p of puffs)
                    p.m.visible = false;
            },
            // (another player's copy taken off the road: its smoke goes too)
            x: 0,
            z: 0,
            y: 0,
            yaw: 0,
            speed: 0,
            steer: 0,
            petrol: MGC.BIKE_SPECS.tank,
            health: 100,
            odo: 0,
            radius: 0.7,
            get kmh() {
                return Math.abs(this.speed) * 3.6;
            },
            get rpm() {
                if (this.kmh < 1)
                    return 1400;
                const {lo, hi} = gearInfo(this);
                return 2500 + Math.min(1, (this.kmh - lo) / (hi - lo)) * (this.specs.maxRpm - 2700);
            },
            get gear() {
                if (this.speed < -0.3)
                    return 'R';
                if (this.kmh < 1)
                    return 'N';
                return String(gearInfo(this).gi);
            },
            forward() {
                return {
                    x: Math.sin(this.yaw),
                    z: Math.cos(this.yaw)
                };
            },
            right() {
                return {
                    x: -Math.cos(this.yaw),
                    z: Math.sin(this.yaw)
                };
            },
            place(x, z, yaw) {
                this.x = x;
                this.z = z;
                this.yaw = yaw;
                this.speed = 0;
                this.sync(0);
            },
            sync(dt) {
                g.position.set(this.x, this.y, this.z);
                g.rotation.y = this.yaw;
                const target = Math.abs(this.speed) < 0.5 ? 0.12 : U.clamp(-this.steer * this.speed * 0.045, -0.5, 0.5);
                // kickstand lean when parked
                lean.rotation.z = U.lerp(lean.rotation.z, target, Math.min(1, dt * 6));
                front.rotation.y = this.steer * 0.4;
                for (const w of wheels)
                    w.rotation.x += this.speed * dt / 0.38;
                if (rider)
                    rider.animate(dt, 0, false);
                if ((this.health <= 0) !== charred) {
                    charred = this.health <= 0;
                    buildBike();
                }
                const smoking = this.health < 30;
                for (const p of puffs) {
                    p.m.visible = smoking;
                    if (!smoking)
                        continue;
                    p.t = (p.t + dt * 0.8) % 1;
                    const f = this.forward();
                    p.m.position.set(this.x + f.x * 0.6, this.y + 1.0 + p.t * 1.8, this.z + f.z * 0.6);
                    const s = 0.5 + p.t;
                    p.m.scale.set(s, s, s);
                }
            },
            update(dt, input, world, drivingStars, mods) {
                return drive(this, dt, input, world, drivingStars, mods);
            },
        };
        return bike;
    }
    ;
}
)();
