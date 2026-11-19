// 🐾 More pets: birds, snakes and rabbits (sold at Pet Paradise by the coast), and the Pet Carnival's special cat & dog
// breeds (Kedai Lepak). Cats and dogs themselves are built in js/game.js (makeAnimal); this file gives it:
//   MGC.petModel(sp, ci)       a bird / snake / rabbit with the same shape as a cat model (g, body, head, eyes, tail, legs…)
//                              plus its own anim(c, dt, speed, mode): game.js animCat hands over to it
//   MGC.PET_KINDS              names, colour variants and prices of the new kinds
//   MGC.BREEDS                 the six carnival breeds (colours and build used by makeAnimal)
//   MGC.petBreedDecor(m, id)   the breed's own features (fluff, masks, tufts, curled tails…) and its glow
(function() {
    const MGC = (window.MGC = window.MGC || {});
    const U = () => MGC.util;

    // ---------------- the new kinds: variants (colours) and shop prices (in-game ringgit) ----------------
    MGC.PET_KINDS = {
        bird: {
            name: 'Burung',
            en: 'bird',
            emoji: '🐦',
            price: 180,
            variants: [{
                name: 'Budgie Hijau',
                cols: ['#4cc35a', '#f7e04a', '#2c6e2f']
            }, {
                name: 'Lovebird',
                cols: ['#3fae5a', '#f59b6b', '#2c6e2f']
            }, {
                name: 'Cockatiel',
                cols: ['#a9adb4', '#f7d64a', '#f08a3c']
            }, {
                name: 'Budgie Biru',
                cols: ['#4a9ff0', '#f4f6f8', '#2c4e8a']
            }]
        },
        rabbit: {
            name: 'Arnab',
            en: 'rabbit',
            emoji: '🐰',
            price: 220,
            variants: [{
                name: 'Arnab Putih',
                cols: ['#f1ebe0', '#f2c5cf', '#e0607a']
            }, {
                name: 'Arnab Coklat',
                cols: ['#a26c45', '#f1dcc2', '#2c1a10']
            }, {
                name: 'Arnab Lop Kelabu',
                cols: ['#9a9ea6', '#e6e6e6', '#2c2620'],
                lop: true
            }, {
                name: 'Arnab Dutch',
                cols: ['#2c2620', '#fbf8f2', '#2c1a10'],
                dutch: true
            }]
        },
        snake: {
            name: 'Ular',
            en: 'snake',
            emoji: '🐍',
            price: 380,
            variants: [{
                name: 'Ball Python',
                cols: ['#6b4a2b', '#d9b77a', '#2c2014']
            }, {
                name: 'Corn Snake',
                cols: ['#e0643a', '#f4b56a', '#9a2e1a']
            }, {
                name: 'Albino Python',
                cols: ['#f1e6c8', '#f7d64a', '#e0607a']
            }, {
                name: 'Green Tree Python',
                cols: ['#2fa84f', '#d7ef6a', '#1c5c2e']
            }]
        },
    };
    MGC.PET_SPECIES = ['cat', 'dog', 'bird', 'rabbit', 'snake'];
    MGC.petEmojiOf = sp => sp === 'dog' ? '🐶' : sp === 'bird' ? '🐦' : sp === 'rabbit' ? '🐰' : sp === 'snake' ? '🐍' : '🐱';
    MGC.petKindName = sp => ({
        cat: 'Kucing',
        dog: 'Anjing',
        bird: 'Burung',
        rabbit: 'Arnab',
        snake: 'Ular'
    })[sp] || 'Haiwan';

    // ---------------- the Pet Carnival breeds (paid, Kedai Lepak) ----------------
    // cols: [main, under/belly]; eye: iris colour; scale: overall size; legK: leg length; long: body length; ears: point | floppy
    MGC.BREEDS = {
        corgi: {
            sp: 'dog',
            nick: 'Biskut',
            name: 'Corgi Pembroke',
            cols: ['#e08a2e', '#fff6e8'],
            eye: '#3a2412',
            scale: 1.0,
            legK: 0.62,
            long: 1.06,
            ears: 'big',
            glow: '#ffcf5a',
            blurb: 'Short legs, big ears, bigger heart. Waddles after you everywhere.'
        },
        husky: {
            sp: 'dog',
            nick: 'Salji',
            name: 'Siberian Husky',
            cols: ['#7c8590', '#f4f6f8'],
            eye: '#5fc4ff',
            scale: 1.12,
            legK: 1.05,
            long: 1.0,
            ears: 'point',
            glow: '#8fd8ff',
            blurb: 'Ice-blue eyes, a wolf mask and a fluffy curled tail.'
        },
        shiba: {
            sp: 'dog',
            nick: 'Kinako',
            name: 'Shiba Inu',
            cols: ['#d9772b', '#fff3df'],
            eye: '#2c1a10',
            scale: 1.0,
            legK: 0.95,
            long: 0.95,
            ears: 'point',
            glow: '#ffb070',
            blurb: 'The famous fox face, cream cheeks and a curly tail.'
        },
        persian: {
            sp: 'cat',
            nick: 'Kapas',
            name: 'Persian',
            cols: ['#f1e6d4', '#e4d3bb'],
            eye: '#f0a23c',
            scale: 1.08,
            legK: 0.85,
            long: 1.0,
            glow: '#ffd6f2',
            blurb: 'A cloud of white fur, a sweet flat face and copper eyes.'
        },
        siamese: {
            sp: 'cat',
            nick: 'Mocha',
            name: 'Siamese',
            cols: ['#e6d3b3', '#f2e6d2'],
            eye: '#4aa8ff',
            scale: 1.0,
            legK: 1.05,
            long: 1.05,
            points: '#4a3426',
            glow: '#b9c8ff',
            blurb: 'Sapphire eyes and dark chocolate points on the face, ears, paws and tail.'
        },
        mainecoon: {
            sp: 'cat',
            nick: 'Raja',
            name: 'Maine Coon',
            cols: ['#8a5a35', '#efdcbd'],
            eye: '#9fd05a',
            scale: 1.3,
            legK: 1.05,
            long: 1.1,
            tabby: true,
            glow: '#ffe08a',
            blurb: 'The gentle giant: a lion mane, lynx ear tufts and a huge bushy tail.'
        },
    };
    MGC.BREED_IDS = Object.keys(MGC.BREEDS);

    // ---------------- glow: an aura, a turning ring on the ground and sparkles that float up ----------------
    let glowTex = null
      , sparkTex = null;
    const radial = (stops) => {
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const x = c.getContext('2d')
          , g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
        stops.forEach( ([o,col]) => g.addColorStop(o, col));
        x.fillStyle = g;
        x.fillRect(0, 0, 128, 128);
        const t = new THREE.CanvasTexture(c);
        return t;
    }
    ;
    function glowFx(m, col) {
        glowTex = glowTex || radial([[0, 'rgba(255,255,255,0.9)'], [0.35, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]);
        sparkTex = sparkTex || ( () => {
            const c = document.createElement('canvas');
            c.width = c.height = 64;
            const x = c.getContext('2d');
            x.translate(32, 32);
            const g = x.createRadialGradient(0, 0, 0, 0, 0, 30);
            g.addColorStop(0, 'rgba(255,255,255,1)');
            g.addColorStop(0.25, 'rgba(255,255,255,0.6)');
            g.addColorStop(1, 'rgba(255,255,255,0)');
            x.fillStyle = g;
            x.fillRect(-32, -32, 64, 64);
            x.fillStyle = '#fff';
            for (let k = 0; k < 4; k++) {
                x.rotate(Math.PI / 4);
                x.fillRect(-1.5, -26, 3, 52);
            }
            return new THREE.CanvasTexture(c);
        }
        )();
        const fx = new THREE.Group();
        fx.name = 'petGlow';
        m.g.add(fx);
        const add = new THREE.SpriteMaterial({
            map: glowTex,
            color: col,
            transparent: true,
            opacity: 0.3,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        const aura = new THREE.Sprite(add);
        const R = (m.dog ? 0.95 : 0.7) * (m.breedScale || 1);
        aura.scale.set(R * 1.15, R * 0.85, 1);
        aura.position.y = m.LY * (m.dog ? 1.45 : 1) * (m.breedScale || 1) + 0.05;
        aura.renderOrder = 2;
        fx.add(aura);
        const ring = new THREE.Mesh(new THREE.RingGeometry(R * 0.42,R * 0.58,40),new THREE.MeshBasicMaterial({
            color: col,
            transparent: true,
            opacity: 0.4,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending
        }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.02;
        ring.renderOrder = 2;
        fx.add(ring);
        const disc = new THREE.Mesh(new THREE.CircleGeometry(R * 0.6,32),new THREE.MeshBasicMaterial({
            map: glowTex,
            color: col,
            transparent: true,
            opacity: 0.22,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        }));
        disc.rotation.x = -Math.PI / 2;
        disc.position.y = 0.015;
        fx.add(disc);
        const sparks = [];
        for (let k = 0; k < 7; k++) {
            const sp = new THREE.Sprite(new THREE.SpriteMaterial({
                map: sparkTex,
                color: k % 2 ? '#ffffff' : col,
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            }));
            sp.userData = {
                a: k / 7 * Math.PI * 2,
                ph: k / 7,
                r: R * (0.35 + (k % 3) * 0.1)
            };
            sp.renderOrder = 3;
            fx.add(sp);
            sparks.push(sp);
        }
        let t = Math.random() * 10;
        m.fx = dt => {
            t += dt;
            add.opacity = 0.2 + 0.1 * Math.sin(t * 2.2);
            ring.rotation.z += dt * 0.8;
            ring.material.opacity = 0.3 + 0.15 * Math.sin(t * 3);
            for (const sp of sparks) {
                const u = sp.userData
                  , ph = (t * 0.35 + u.ph) % 1;
                sp.position.set(Math.cos(u.a + t * 0.9) * u.r, 0.08 + ph * R * 1.3, Math.sin(u.a + t * 0.9) * u.r);
                const s = 0.05 + 0.07 * Math.sin(ph * Math.PI);
                sp.scale.set(s, s, 1);
                sp.material.opacity = Math.sin(ph * Math.PI);
            }
        }
        ;
        m.fx(0.01);
        // (placed right away: a still picture never shows the sparkles at their full sprite size)
        return fx;
    }
    MGC.petGlow = glowFx;

    // ---------------- each breed's own features on top of the shared cat / dog rig ----------------
    MGC.petBreedDecor = function(m, id) {
        const B = MGC.BREEDS[id]
          , u = U();
        if (!B || !m)
            return m;
        const LY = m.LY
          , H = m.head
          , body = m.body
          , dog = m.dog
          , A = u.M(B.cols[0])
          , W = u.M(B.cols[1]);
        const ball = (r, mat, x, y, z, par, sx=1, sy=1, sz=1) => {
            const o = u.mesh(u.sphereGeo(r, 12), mat, x, y, z, par);
            o.scale.set(sx, sy, sz);
            return o;
        }
        ;
        const tailFluff = (mat, r) => m.tail.forEach( (sg, i) => ball(r * (0.7 + i * 0.12), mat, 0, 0.035, 0, sg, 1, 1.3, 1));
        // a shine dot in each eye (every breed): livelier eyes
        m.eyes.forEach( (e, i) => {
            if (i % 2 === 0) {
                const hl = u.mesh(u.sphereGeo(0.006, 6), new THREE.MeshBasicMaterial({
                    color: '#ffffff'
                }), 0.008, 0.01, 0.018, e);
            }
        }
        );
        if (id === 'corgi') {
            m.tail.forEach( (sg, i) => {
                if (i)
                    sg.visible = false;
            }
            );
            ball(0.035, A, 0, 0.02, 0, m.tail[0]);
            // the little stub
            ball(0.1, W, 0, LY - 0.02, 0.17, body, 0.9, 0.9, 0.8);
            // white chest bib
            ball(0.045, W, 0, 0.03, 0.06, H, 0.6, 1.4, 0.8);
            // white blaze up the face
            for (const sd of [-1, 1]) {
                const e = u.mesh(new THREE.ConeGeometry(0.05,0.13,4), A, sd * 0.065, 0.11, -0.01, H);
                e.rotation.z = -sd * 0.3;
                u.mesh(new THREE.ConeGeometry(0.028,0.08,4), u.M('#f2a0b5'), sd * 0.066, 0.105, 0.012, H).rotation.z = -sd * 0.3;
            }
            ball(0.1, W, 0, LY - 0.08, -0.02, body, 0.75, 0.5, 1.4);
            // white belly
            ball(0.1, A, 0, LY + 0.02, -0.2, body, 1, 0.95, 0.8);
            ball(0.06, W, 0, LY - 0.03, -0.27, body, 1, 0.8, 0.5);
            // the famous fluffy corgi bum
            m.legs.forEach(l => u.mesh(u.cylGeo(0.026, 0.024, 0.05, 8), W, 0, -0.03, 0, l.knee));
            // white socks
        } else if (id === 'husky') {
            ball(0.075, W, 0, -0.02, 0.05, H, 1.1, 0.8, 1.05);
            // white mask
            for (const sd of [-1, 1]) {
                ball(0.022, W, sd * 0.045, 0.06, 0.085, H, 1.4, 0.7, 0.6);
            }
            // white brows
            ball(0.12, W, 0, LY - 0.03, 0.15, body, 0.95, 0.95, 0.9);
            // white chest ruff
            ball(0.13, u.M('#5c636d'), 0, LY + 0.075, -0.03, body, 0.85, 0.5, 1.45);
            // darker saddle along the back
            tailFluff(A, 0.04);
            m.tail.forEach( (sg, i) => {
                sg.userData.curl = 0.55;
            }
            );
            // a bushy tail curled over the back
            ball(0.04, W, 0, 0.06, 0, m.tail[4], 1, 1.2, 1);
        } else if (id === 'shiba') {
            for (const sd of [-1, 1])
                ball(0.04, W, sd * 0.045, -0.04, 0.07, H, 1, 0.8, 1.1);
            // cream cheeks ("urajiro")
            ball(0.1, W, 0, LY - 0.02, 0.16, body, 0.85, 0.9, 0.8);
            tailFluff(A, 0.032);
            m.tail.forEach(sg => {
                sg.userData.curl = 0.75;
            }
            );
            ball(0.03, W, 0, 0.05, 0, m.tail[4]);
        } else if (id === 'persian') {
            // long fur: one smooth fluffy coat over the body (the old bunch of separate puffs looked lumpy), a soft ruff round the
            // face, fluffy cheeks, a flat little face and a plume of a tail
            ball(0.17, A, 0, LY + 0.035, -0.01, body, 0.98, 0.92, 1.5);
            // the coat
            m.fur = 1.16;
            // (collars and clothes sit on top of the coat: js/game.js petDress)
            ball(0.13, W, 0, LY - 0.035, 0.1, body, 0.92, 0.8, 0.9);
            // chest fluff
            ball(0.125, W, 0, -0.035, -0.045, H, 1.25, 1.1, 0.62);
            // ruff behind the face
            for (const sd of [-1, 1])
                ball(0.045, A, sd * 0.06, -0.04, 0.045, H, 1, 0.85, 0.8);
            // fluffy cheeks
            ball(0.055, A, 0, -0.025, 0.07, H, 1.3, 0.85, 0.7);
            // flat face
            tailFluff(A, 0.05);
        } else if (id === 'siamese') {
            const P = u.M(B.points);
            ball(0.07, P, 0, -0.02, 0.06, H, 1, 0.95, 0.9);
            // dark mask
            for (const sd of [-1, 1]) {
                const e = u.mesh(new THREE.ConeGeometry(0.046,0.092,4), P, sd * 0.065, 0.1, -0.008, H);
                e.rotation.z = -sd * 0.25;
            }
            m.legs.forEach(l => {
                const kn = l.knee;
                kn.children.forEach(c => {
                    if (c.isMesh && c.geometry && c.geometry.type === 'SphereGeometry')
                        c.material = P;
                }
                );
                u.mesh(u.cylGeo(0.026, 0.022, 0.06, 8), P, 0, -0.06, 0, kn);
            }
            );
            // dark socks
            m.tail.forEach(sg => sg.children.forEach(c => {
                if (c.isMesh)
                    c.material = P;
            }
            ));
        } else if (id === 'mainecoon') {
            ball(0.13, W, 0, -0.045, -0.05, H, 1.25, 1.15, 0.6);
            ball(0.11, W, 0, LY - 0.03, 0.14, body, 0.95, 0.95, 0.85);
            // a smooth lion ruff and bib
            ball(0.16, A, 0, LY + 0.04, -0.03, body, 0.95, 0.9, 1.45);
            // thick long coat
            m.fur = 1.12;
            for (const sd of [-1, 1]) {
                const tf = u.mesh(new THREE.ConeGeometry(0.012,0.06,4), u.M('#2c2014'), sd * 0.07, 0.17, -0.01, H);
                tf.rotation.z = -sd * 0.25;
            }
            // lynx ear tufts
            tailFluff(A, 0.05);
            for (let k = 0; k < 5; k++)
                ball(0.03, u.M('#4a2e18'), 0, 0.04, 0, m.tail[k], 1.9, 0.5, 1.9);
            // ringed tail
        }
        m.breed = id;
        glowFx(m, B.glow);
        return m;
    }
    ;

    // ---------------- birds: hop on the ground, take off and fly beside you when you move ----------------
    function bird(ci) {
        const u = U()
          , V = MGC.PET_KINDS.bird.variants[ci % 4]
          , [c0,c1,c2] = V.cols
          , A = u.M(c0)
          , Bm = u.M(c1)
          , C = u.M(c2);
        const g = new THREE.Group()
          , body = new THREE.Group();
        g.add(body);
        const LY = 0.14;
        const torso = u.mesh(u.sphereGeo(0.075, 14), A, 0, LY, 0, body);
        torso.scale.set(0.9, 1.0, 1.35);
        u.mesh(u.sphereGeo(0.06, 12), Bm, 0, LY - 0.012, 0.035, body).scale.set(0.85, 0.95, 1);
        // pale belly
        const neck = new THREE.Group();
        neck.position.set(0, LY + 0.06, 0.055);
        body.add(neck);
        const head = new THREE.Group();
        neck.add(head);
        u.mesh(u.sphereGeo(0.052, 14), ci % 4 === 2 ? Bm : A, 0, 0.02, 0.01, head);
        if (ci % 4 === 1)
            u.mesh(u.sphereGeo(0.042, 12), Bm, 0, 0.015, 0.03, head);
        // lovebird peach face
        if (ci % 4 === 2) {
            for (const sd of [-1, 1])
                u.mesh(u.sphereGeo(0.014, 8), C, sd * 0.036, 0.005, 0.03, head);
            const crest = u.mesh(new THREE.ConeGeometry(0.014,0.08,6), Bm, 0, 0.085, -0.01, head);
            crest.rotation.x = -0.5;
        }
        // cockatiel: orange cheeks + crest
        if (ci % 4 === 0 || ci % 4 === 3)
            u.mesh(u.sphereGeo(0.045, 12), Bm, 0, 0.035, 0.018, head).scale.set(1, 0.7, 0.9);
        // budgie: pale face
        const beak = u.mesh(new THREE.ConeGeometry(0.016,0.04,8), u.M('#f2b33a'), 0, 0.005, 0.064, head);
        beak.rotation.x = Math.PI / 2 + 0.35;
        const eyes = [];
        for (const sd of [-1, 1]) {
            u.mesh(u.sphereGeo(0.016, 8), u.M('#ffffff'), sd * 0.033, 0.03, 0.036, head);
            const e = u.mesh(u.sphereGeo(0.012, 8), u.M('#111111'), sd * 0.036, 0.03, 0.042, head);
            eyes.push(e);
            u.mesh(u.sphereGeo(0.004, 6), new THREE.MeshBasicMaterial({
                color: '#ffffff'
            }), sd * 0.038, 0.035, 0.048, head);
        }
        const wings = [];
        for (const sd of [-1, 1]) {
            const w = new THREE.Group();
            w.position.set(sd * 0.062, LY + 0.03, 0.01);
            body.add(w);
            const f = u.mesh(u.sphereGeo(0.06, 10), C, sd * 0.012, -0.01, -0.03, w);
            f.scale.set(0.25, 0.75, 1.5);
            for (let k = 0; k < 3; k++)
                u.mesh(new THREE.BoxGeometry(0.004,0.016,0.05), Bm, sd * 0.03, -0.03 + k * 0.022, -0.06, w);
            wings.push(w);
        }
        const tail = [];
        {
            const t = new THREE.Group();
            t.position.set(0, LY - 0.01, -0.09);
            body.add(t);
            const f = u.mesh(new THREE.BoxGeometry(0.035,0.008,0.13), C, 0, 0, -0.06, t);
            t.rotation.x = 0.35;
            tail.push(t);
        }
        const legs = [];
        for (const sd of [-1, 1]) {
            const hip = new THREE.Group();
            hip.position.set(sd * 0.025, LY - 0.06, 0.01);
            body.add(hip);
            u.mesh(u.cylGeo(0.006, 0.006, 0.07, 5), u.M('#d99a6a'), 0, -0.035, 0, hip);
            const knee = new THREE.Group();
            knee.position.y = -0.07;
            hip.add(knee);
            u.mesh(new THREE.BoxGeometry(0.03,0.006,0.035), u.M('#d99a6a'), 0, 0, 0.01, knee);
            legs.push({
                hip,
                knee,
                front: 1
            });
        }
        g.traverse(o => {
            o.userData.noBatch = true;
            if (o.isMesh)
                o.castShadow = true;
        }
        );
        const m = {
            g,
            body,
            head,
            neck,
            eyes,
            tail,
            legs,
            wings,
            dog: false,
            LY,
            kind: 'bird',
            t: Math.random() * 6,
            blinkT: 2,
            hopT: 1,
            fly: 0
        };
        m.anim = (c, dt, speed, mode) => {
            c.t += dt;
            const k = Math.min(1, dt * 6);
            const flying = speed > 0.6;
            c.fly += ((flying ? 1 : 0) - c.fly) * Math.min(1, dt * 3);
            const flap = flying || c.happy > 0 ? Math.sin(c.t * 28) * 0.9 : Math.sin(c.t * 2) * 0.05;
            c.wings.forEach( (w, i) => {
                w.rotation.z = (i ? -1 : 1) * (0.1 + Math.max(0, flap) * (c.fly > 0.2 || c.happy > 0 ? 1 : 0));
            }
            );
            // hops on the ground when idle; flies at shoulder height when following you
            c.hopT -= dt;
            let hop = 0;
            if (!flying && mode !== 'lie' && c.hopT < 0.25)
                hop = Math.sin(Math.max(0, c.hopT) / 0.25 * Math.PI) * 0.06;
            if (c.hopT < 0)
                c.hopT = 1 + Math.random() * 2.5;
            const y = c.fly * (0.95 + Math.sin(c.t * 3) * 0.06) + hop + (mode === 'lie' ? -0.04 : 0) + (c.happy > 0 ? Math.abs(Math.sin(c.t * 8)) * 0.12 : 0);
            c.body.position.y += (y - c.body.position.y) * Math.min(1, dt * 8);
            c.body.rotation.x += ((flying ? 0.25 : 0) - c.body.rotation.x) * k;
            c.legs.forEach(l => {
                l.hip.rotation.x += ((c.fly > 0.5 ? 0.9 : 0) - l.hip.rotation.x) * k;
            }
            );
            // head: pecks when eating, preens when grooming, little tilts otherwise
            const peck = mode === 'eat' ? Math.max(0, Math.sin(c.t * 9)) * 0.9 : 0
              , preen = mode === 'groom' ? 1 : 0;
            c.neck.rotation.x += ((peck || (mode === 'lie' ? 0.2 : 0)) - c.neck.rotation.x) * Math.min(1, dt * 12);
            c.neck.rotation.y += ((preen ? 1.6 + Math.sin(c.t * 6) * 0.3 : Math.sin(c.t * 0.9) * 0.6) - c.neck.rotation.y) * k;
            c.neck.rotation.z = Math.sin(c.t * 1.7) * 0.15;
            c.tail[0].rotation.x = 0.35 + Math.sin(c.t * 4) * 0.08;
            c.body.scale.setScalar(mode === 'lie' ? 1.08 : 1);
            // fluffed up for a nap
            c.blinkT -= dt;
            const bl = c.blinkT < 0.1;
            if (c.blinkT < 0)
                c.blinkT = 2 + Math.random() * 3;
            c.eyes.forEach(e => (e.scale.y = bl ? 0.15 : 1));
            if (c.happy > 0)
                c.happy -= dt;
        }
        ;
        return m;
    }

    // ---------------- rabbits: bounce along in hops, nose twitching, long ears (or lop ears) ----------------
    function rabbit(ci) {
        const u = U()
          , V = MGC.PET_KINDS.rabbit.variants[ci % 4]
          , [c0,c1,c2] = V.cols
          , A = u.M(c0)
          , Bm = u.M(c1);
        const g = new THREE.Group()
          , body = new THREE.Group();
        g.add(body);
        const LY = 0.13;
        const torso = u.mesh(u.sphereGeo(0.12, 16), A, 0, LY, -0.02, body);
        torso.scale.set(0.85, 0.85, 1.15);
        const rump = u.mesh(u.sphereGeo(0.11, 14), A, 0, LY - 0.01, -0.08, body);
        rump.scale.set(0.95, 0.9, 0.9);
        if (V.dutch) {
            u.mesh(u.sphereGeo(0.118, 14), Bm, 0, LY + 0.004, 0.035, body).scale.set(0.86, 0.86, 0.6);
        }
        // Dutch: white front half
        u.mesh(u.sphereGeo(0.07, 12), Bm, 0, LY - 0.04, 0.05, body).scale.set(0.9, 0.8, 1);
        // pale chest
        const neck = new THREE.Group();
        neck.position.set(0, LY + 0.07, 0.09);
        body.add(neck);
        const head = new THREE.Group();
        neck.add(head);
        u.mesh(u.sphereGeo(0.075, 14), V.dutch ? Bm : A, 0, 0.02, 0.02, head).scale.set(0.95, 0.9, 1.05);
        if (V.dutch)
            for (const sd of [-1, 1])
                u.mesh(u.sphereGeo(0.045, 10), A, sd * 0.03, 0.04, 0.01, head);
        // Dutch eye patches
        for (const sd of [-1, 1])
            u.mesh(u.sphereGeo(0.03, 10), Bm, sd * 0.022, -0.012, 0.075, head);
        // muzzle cheeks
        const nose = u.mesh(u.sphereGeo(0.012, 8), u.M('#e9849a'), 0, 0.005, 0.098, head);
        const eyes = [];
        for (const sd of [-1, 1]) {
            const e = u.mesh(u.sphereGeo(0.016, 8), u.M(c2), sd * 0.05, 0.035, 0.05, head);
            eyes.push(e);
            u.mesh(u.sphereGeo(0.005, 6), new THREE.MeshBasicMaterial({
                color: '#ffffff'
            }), sd * 0.054, 0.042, 0.062, head);
        }
        const ears = [];
        for (const sd of [-1, 1]) {
            const e = new THREE.Group();
            e.position.set(sd * 0.03, 0.08, -0.01);
            head.add(e);
            const o = u.mesh(u.sphereGeo(0.03, 10), V.dutch ? A : A, 0, 0.07, 0, e);
            o.scale.set(0.8, 2.9, 0.45);
            const i = u.mesh(u.sphereGeo(0.02, 8), u.M('#f2b6c2'), 0, 0.07, 0.01, e);
            i.scale.set(0.7, 2.8, 0.3);
            e.rotation.z = V.lop ? sd * 2.3 : -sd * 0.12;
            if (V.lop)
                e.position.y = 0.05;
            ears.push(e);
        }
        const tail = [];
        {
            const t = new THREE.Group();
            t.position.set(0, LY + 0.02, -0.18);
            body.add(t);
            u.mesh(u.sphereGeo(0.04, 10), u.M('#fffaf0'), 0, 0, 0, t);
            tail.push(t);
        }
        const legs = [];
        for (const [lx,lz,front] of [[-0.05, 0.08, 1], [0.05, 0.08, 1], [-0.07, -0.1, 0], [0.07, -0.1, 0]]) {
            const hip = new THREE.Group();
            hip.position.set(lx, LY - 0.05, lz);
            body.add(hip);
            if (front)
                u.mesh(u.cylGeo(0.018, 0.016, 0.08, 6), A, 0, -0.04, 0, hip);
            else {
                const th = u.mesh(u.sphereGeo(0.05, 10), A, 0, -0.01, 0, hip);
                th.scale.set(0.7, 1, 1.2);
            }
            const knee = new THREE.Group();
            knee.position.set(0, front ? -0.08 : -0.06, 0);
            hip.add(knee);
            const paw = u.mesh(u.sphereGeo(front ? 0.02 : 0.026, 8), Bm, 0, 0, front ? 0.01 : 0.03, knee);
            paw.scale.set(1, 0.6, front ? 1.3 : 2.4);
            legs.push({
                hip,
                knee,
                front
            });
        }
        g.traverse(o => {
            o.userData.noBatch = true;
            if (o.isMesh)
                o.castShadow = true;
        }
        );
        const m = {
            g,
            body,
            head,
            neck,
            eyes,
            ears,
            nose,
            tail,
            legs,
            dog: false,
            LY,
            kind: 'rabbit',
            lop: !!V.lop,
            t: Math.random() * 6,
            blinkT: 2,
            hop: 0
        };
        m.anim = (c, dt, speed, mode) => {
            const k = Math.min(1, dt * 8);
            const moving = speed > 0.1;
            c.t += dt * (moving ? 3.2 + speed * 1.2 : 1);
            // a hop: up and forward, hind legs kick back, front paws reach
            const ph = moving ? (c.t % 1) : 0
              , air = moving ? Math.sin(ph * Math.PI) : 0;
            c.body.position.y += ((moving ? air * 0.09 * Math.min(1.6, 0.6 + speed * 0.25) : mode === 'lie' ? -0.05 : 0) + (c.happy > 0 ? Math.abs(Math.sin(c.t * 9)) * 0.1 : 0) - c.body.position.y) * Math.min(1, dt * 14);
            c.body.rotation.x += ((moving ? -0.25 + air * 0.4 : mode === 'sit' || mode === 'groom' ? -0.18 : 0) - c.body.rotation.x) * k;
            c.legs.forEach(l => {
                const v = moving ? (l.front ? -0.6 + air * 1.2 : 0.4 + air * 0.9) : mode === 'lie' ? (l.front ? -1.2 : 1.0) : 0;
                l.hip.rotation.x += (v - l.hip.rotation.x) * k;
            }
            );
            // nose twitch, ears turning, nibbling when eating, washing its face when grooming
            c.nose.scale.setScalar(1 + Math.max(0, Math.sin(c.t * 18)) * 0.25);
            c.ears.forEach( (e, i) => {
                const sd = i ? 1 : -1;
                if (!c.lop) {
                    e.rotation.x = moving ? 0.5 : mode === 'lie' ? 0.9 : Math.sin(c.t * 0.7 + i) * 0.2;
                    e.rotation.z = -sd * (0.12 + Math.max(0, Math.sin(c.t * 0.5 + i * 2)) * 0.25);
                }
            }
            );
            c.neck.rotation.x += ((mode === 'eat' ? 0.5 + Math.sin(c.t * 14) * 0.05 : mode === 'groom' ? 0.35 : mode === 'lie' ? 0.15 : 0) - c.neck.rotation.x) * k;
            c.neck.rotation.y += ((moving ? 0 : Math.sin(c.t * 0.4) * 0.4) - c.neck.rotation.y) * k;
            if (mode === 'groom') {
                c.legs[0].hip.rotation.x = -1.3 + Math.sin(c.t * 10) * 0.2;
                c.legs[1].hip.rotation.x = -1.3 + Math.sin(c.t * 10 + 1) * 0.2;
            }
            c.blinkT -= dt;
            const bl = c.blinkT < 0.1;
            if (c.blinkT < 0)
                c.blinkT = 2.5 + Math.random() * 4;
            c.eyes.forEach(e => (e.scale.y = bl ? 0.15 : 1));
            if (c.happy > 0)
                c.happy -= dt;
        }
        ;
        return m;
    }

    // ---------------- snakes: a chain of segments that slithers in waves, head up, tongue flicking ----------------
    function snake(ci) {
        const u = U()
          , V = MGC.PET_KINDS.snake.variants[ci % 4]
          , [c0,c1,c2] = V.cols
          , A = u.M(c0)
          , Bm = u.M(c1)
          , Cm = u.M(c2);
        const g = new THREE.Group()
          , body = new THREE.Group();
        g.add(body);
        const N = 16
          , SEG = 0.07
          , segs = [];
        for (let i = 0; i < N; i++) {
            const r = 0.045 * (i < 3 ? 0.85 + i * 0.05 : i > N - 5 ? Math.max(0.25, 1 - (i - (N - 5)) * 0.18) : 1);
            const s = new THREE.Group();
            s.position.z = -i * SEG + 0.05;
            body.add(s);
            const m = u.mesh(u.sphereGeo(r, 10), i % 3 === 1 ? Bm : A, 0, r, 0, s);
            m.scale.set(1, 0.85, 1.6);
            if (i % 3 === 0 && i > 1) {
                const sp = u.mesh(u.sphereGeo(r * 0.6, 8), Cm, 0, r * 1.55, 0, s);
                sp.scale.set(1.2, 0.35, 1.3);
            }
            // markings on top
            segs.push({
                g: s,
                r
            });
        }
        const neck = new THREE.Group();
        neck.position.set(0, 0.1, 0.11);
        body.add(neck);
        const head = new THREE.Group();
        neck.add(head);
        const hd = u.mesh(u.sphereGeo(0.05, 12), A, 0, 0.0, 0.03, head);
        hd.scale.set(1.05, 0.75, 1.5);
        u.mesh(u.sphereGeo(0.04, 10), Bm, 0, -0.016, 0.05, head).scale.set(1, 0.4, 1.4);
        // pale jaw
        const eyes = [];
        for (const sd of [-1, 1]) {
            const e = u.mesh(u.sphereGeo(0.012, 8), u.M(V.name.startsWith('Albino') ? '#e0607a' : '#e9c46a'), sd * 0.035, 0.016, 0.06, head);
            eyes.push(e);
            const pu = u.mesh(u.sphereGeo(0.007, 6), u.M('#111111'), sd * 0.039, 0.017, 0.066, head);
            pu.scale.set(0.4, 1, 1);
            eyes.push(pu);
        }
        const tongue = new THREE.Group();
        tongue.position.set(0, -0.008, 0.1);
        head.add(tongue);
        for (const sd of [-1, 1]) {
            const f = u.mesh(new THREE.BoxGeometry(0.004,0.003,0.04), u.M('#d0263b'), sd * 0.006, 0, 0.02 + 0.006, tongue);
            f.rotation.y = sd * 0.35;
        }
        u.mesh(new THREE.BoxGeometry(0.005,0.003,0.03), u.M('#d0263b'), 0, 0, 0, tongue);
        tongue.visible = false;
        g.traverse(o => {
            o.userData.noBatch = true;
            if (o.isMesh)
                o.castShadow = true;
        }
        );
        const m = {
            g,
            body,
            head,
            neck,
            eyes,
            tail: [],
            legs: [],
            segs,
            tongue,
            dog: false,
            LY: 0.05,
            kind: 'snake',
            t: Math.random() * 6,
            flickT: 1,
            SEG
        };
        // lay the body along a curve: the head at the front (+z), each segment SEG behind the last
        m.anim = (c, dt, speed, mode) => {
            const moving = speed > 0.05;
            c.t += dt * (moving ? 2 + speed * 4 : 0.6);
            const amp = moving ? 0.07 : mode === 'lie' ? 0.03 : 0.05
              , wl = moving ? 0.9 : 0.6;
            const coil = !moving && (mode === 'sit' || mode === 'groom');
            for (let i = 0; i < N; i++) {
                const s = c.segs[i]
                  , z = -i * c.SEG + 0.05;
                let x = Math.sin(c.t * 1.8 - i * wl) * amp * Math.min(1, 0.4 + i * 0.12)
                  , zz = z
                  , y = 0;
                if (coil && i > 3) {
                    const a = (i - 4) * 0.62
                      , r = 0.09 + (i - 4) * 0.004;
                    x = Math.sin(a) * r;
                    zz = -0.22 + Math.cos(a) * r - 0.05;
                    y = (i > 12 ? 0.04 : 0);
                }
                // resting: the back half coiled up
                s.g.position.x += (x - s.g.position.x) * Math.min(1, dt * 6);
                s.g.position.z += (zz - s.g.position.z) * Math.min(1, dt * 6);
                s.g.position.y = y;
                const nx = i ? c.segs[i - 1].g.position.x - s.g.position.x : 0
                  , nz = i ? c.segs[i - 1].g.position.z - s.g.position.z : 1;
                s.g.rotation.y = Math.atan2(nx, nz);
            }
            const h0 = c.segs[0].g.position
              , lift = moving ? 0.06 : mode === 'lie' ? 0.03 : 0.11 + Math.sin(c.t * 0.8) * 0.02;
            c.neck.position.set(h0.x, lift + (c.happy > 0 ? Math.abs(Math.sin(c.t * 6)) * 0.05 : 0), h0.z + 0.06);
            c.neck.rotation.y = Math.sin(c.t * 0.9) * (moving ? 0.15 : 0.5);
            c.neck.rotation.x = mode === 'eat' ? 0.4 : -0.1;
            // tongue flicks every second or so
            c.flickT -= dt;
            c.tongue.visible = c.flickT < 0.18;
            c.tongue.scale.z = 0.6 + Math.abs(Math.sin(c.flickT * 40)) * 0.6;
            if (c.flickT < 0)
                c.flickT = 0.8 + Math.random() * 1.8;
            if (c.happy > 0)
                c.happy -= dt;
        }
        ;
        return m;
    }

    // ---------------- accessories for birds, rabbits and snakes (Pet Paradise): a neck piece (collar slot) and a head piece (cloth slot) ----------------
    // C / K: the accessory definitions from js/game.js PET_ACC (style + colour). Pieces ride on the head / neck groups so they move with the animal.
    MGC.petDressExotic = function(m, C, K) {
        const u = U();
        if (!m || !m.kind)
            return;
        if (m.acc)
            m.acc.forEach(o => o.parent && o.parent.remove(o));
        m.acc = [];
        const put = (par, x, y, z) => {
            const g = new THREE.Group();
            g.position.set(x, y, z);
            par.add(g);
            m.acc.push(g);
            return g;
        }
        ;
        const shiny = c => new THREE.MeshBasicMaterial({
            color: c
        });
        const bow = (g, col, w) => {
            for (const sd of [-1, 1]) {
                const l = u.mesh(new THREE.ConeGeometry(w * 0.55,w,8), u.M(col), sd * w * 0.48, 0, 0, g);
                l.rotation.z = sd * Math.PI / 2;
                l.scale.set(1, 1, 0.45);
            }
            u.mesh(u.sphereGeo(w * 0.28, 8), u.M(col), 0, 0, 0.002, g);
        }
        ;
        const gems = ['#e0473a', '#3d9df0', '#3fbf5f', '#f2a0b5', '#ffffff'];
        if (m.kind === 'bird') {
            if (C && C.style === 'bowtie') {
                const g = put(m.neck, 0, -0.028, 0.052);
                g.rotation.x = -0.25;
                bow(g, C.col, 0.034);
            }
            if (K && K.style === 'tophat') {
                const g = put(m.head, 0.004, 0.068, 0.0);
                g.rotation.z = -0.18;
                u.mesh(u.cylGeo(0.042, 0.042, 0.006, 16), u.M(K.col), 0, 0, 0, g);
                u.mesh(u.cylGeo(0.026, 0.028, 0.05, 16), u.M(K.col), 0, 0.028, 0, g);
                u.mesh(u.cylGeo(0.0285, 0.0285, 0.01, 16), u.M('#e0473a'), 0, 0.01, 0, g);
            }
            if (K && K.style === 'party') {
                const g = put(m.head, 0.008, 0.07, 0.0);
                g.rotation.z = -0.25;
                u.mesh(new THREE.ConeGeometry(0.026,0.07,12), u.M(K.col), 0, 0.035, 0, g);
                for (let k = 0; k < 3; k++)
                    u.mesh(u.cylGeo(0.022 - k * 0.007, 0.024 - k * 0.007, 0.006, 12), u.M('#ffd34d'), 0, 0.012 + k * 0.02, 0, g);
                u.mesh(u.sphereGeo(0.012, 8), shiny('#ffffff'), 0, 0.074, 0, g);
            }
        } else if (m.kind === 'rabbit') {
            if (C && C.style === 'ribbon') {
                const g = put(m.body, 0, m.LY + 0.065, 0.1);
                g.rotation.x = -0.5;
                const r = u.mesh(new THREE.TorusGeometry(0.066,0.012,6,24), u.M(C.col), 0, 0, 0, g);
                r.rotation.x = Math.PI / 2;
                const f = new THREE.Group();
                f.position.set(0, -0.006, 0.072);
                f.rotation.x = 0.5;
                g.add(f);
                bow(f, C.col, 0.05);
            }
            if (C && C.style === 'bandana') {
                const g = put(m.body, 0, m.LY + 0.065, 0.1);
                g.rotation.x = -0.5;
                const r = u.mesh(new THREE.TorusGeometry(0.066,0.013,6,24), u.M(C.col), 0, 0, 0, g);
                r.rotation.x = Math.PI / 2;
                const tri = u.mesh(new THREE.ConeGeometry(0.065,0.09,3), u.M(C.col), 0, -0.035, 0.066, g);
                tri.rotation.set(Math.PI + 0.5, Math.PI, 0);
                tri.scale.z = 0.3;
                for (let k = 0; k < 6; k++)
                    u.mesh(u.sphereGeo(0.007, 5), shiny('#ffffff'), -0.022 + (k % 3) * 0.022, -0.022 - Math.floor(k / 3) * 0.022, 0.076, g);
            }
            if (K && K.style === 'flowers') {
                const g = put(m.head, 0, 0.078, 0.005);
                g.rotation.x = 0.15;
                u.mesh(new THREE.TorusGeometry(0.045,0.006,5,22), u.M('#3f9a4a'), 0, 0, 0, g).rotation.x = Math.PI / 2;
                for (let k = 0; k < 8; k++) {
                    const a = k / 8 * Math.PI * 2
                      , fx = Math.cos(a) * 0.045
                      , fz = Math.sin(a) * 0.045;
                    const fl = u.mesh(u.sphereGeo(0.017, 8), u.M(['#f2a0b5', '#ffffff', '#ffd34d', '#c39bd3'][k % 4]), fx, 0.004, fz, g);
                    fl.scale.set(1, 0.6, 1);
                    u.mesh(u.sphereGeo(0.006, 5), u.M('#f08a3c'), fx, 0.013, fz, g);
                }
            }
        } else if (m.kind === 'snake') {
            if (C && C.style === 'jewel') {
                const s = m.segs[2];
                const g = put(s.g, 0, s.r, 0);
                u.mesh(new THREE.TorusGeometry(s.r * 1.1,0.012,6,20), shiny(C.col), 0, 0, 0, g);
                for (let k = 0; k < 5; k++) {
                    const a = Math.PI / 2 + (k - 2) * 0.55;
                    u.mesh(u.sphereGeo(0.012, 6), shiny(gems[k]), Math.cos(a) * s.r * 1.16, Math.sin(a) * s.r * 1.16, 0.006, g);
                }
            }
            if (K && K.style === 'crown') {
                const g = put(m.head, 0, 0.04, 0.02);
                g.scale.setScalar(1.45);
                u.mesh(u.cylGeo(0.026, 0.028, 0.016, 14, 1, true), shiny(K.col), 0, 0.008, 0, g);
                for (let k = 0; k < 5; k++) {
                    const a = k / 5 * Math.PI * 2;
                    u.mesh(new THREE.ConeGeometry(0.008,0.022,4), shiny(K.col), Math.cos(a) * 0.024, 0.026, Math.sin(a) * 0.024, g);
                    u.mesh(u.sphereGeo(0.0045, 5), shiny(gems[k]), Math.cos(a) * 0.027, 0.01, Math.sin(a) * 0.027, g);
                }
            }
        }
        m.acc.forEach(g => g.traverse(o => {
            o.userData.noBatch = true;
            if (o.isMesh)
                o.castShadow = true;
        }
        ));
    }
    ;

    // a little bigger than life, like the cats and dogs, so they read from the game camera (they looked like specks next to you)
    const PET_SIZE = {
        bird: 1.5,
        rabbit: 1.35,
        snake: 1.5
    };
    MGC.petModel = (sp, ci=0) => {
        const m = sp === 'bird' ? bird(ci) : sp === 'rabbit' ? rabbit(ci) : sp === 'snake' ? snake(ci) : null;
        if (m) {
            m.size = PET_SIZE[sp];
            m.g.scale.setScalar(m.size);
        }
        return m;
    }
    ;
}
)();
