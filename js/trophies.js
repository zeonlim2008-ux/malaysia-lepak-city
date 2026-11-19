// Fame trophies: one for every fame milestone. 3D models for the unlock banner, the phone app and the glass cabinet at home.
(function() {
    const MGC = (window.MGC = window.MGC || {});
    const U = MGC.U;
    MGC.TROPHIES = [{
        id: 'tr5',
        fame: 5000,
        name: 'Budak Baru Up',
        desc: 'The makcik at the mamak now knows your name.',
        metal: 'bronze',
        shape: 'medal',
        reward: 50
    }, {
        id: 'tr10',
        fame: 10000,
        name: 'Selebriti Taman',
        desc: 'Your whole taman WhatsApp group is talking about you.',
        metal: 'bronze',
        shape: 'cup',
        reward: 100
    }, {
        id: 'tr20',
        fame: 20000,
        name: 'Viral TikTok',
        desc: 'One video, 2 million views. Your mak is proud (and confused).',
        metal: 'silver',
        shape: 'cup',
        reward: 200
    }, {
        id: 'tr35',
        fame: 35000,
        name: 'Influencer Kopitiam',
        desc: 'Free teh tarik everywhere you go. Almost.',
        metal: 'gold',
        shape: 'cup',
        reward: 400
    }, {
        id: 'tr50',
        fame: 50000,
        name: 'Datuk-ish',
        desc: 'Not a real Datuk, but people call you one anyway.',
        metal: 'gold',
        shape: 'star',
        reward: 800
    }, {
        id: 'tr75',
        fame: 75000,
        name: 'Tan Sri Wannabe',
        desc: 'Strangers ask for selfies at the LRT station.',
        metal: 'platinum',
        shape: 'star',
        reward: 1500
    }, {
        id: 'tr100',
        fame: 100000,
        name: 'Legenda KL',
        desc: 'They should name a road after you. Jalan You.',
        metal: 'crystal',
        shape: 'towers',
        reward: 3000
    }, // special trophies: won by doing things around town, not by fame (progress: see TROPHY_GOALS in game.js)
    {
        id: 'sp_pets',
        cat: 'special',
        icon: '🐾',
        name: 'Kawan Berbulu',
        how: 'Keep 3 pets at the same time',
        desc: 'Three furry friends at your heels. The street cats talk about you.',
        metal: 'gold',
        shape: 'paw',
        reward: 300
    }, {
        id: 'sp_feed',
        cat: 'special',
        icon: '🍖',
        name: 'Hamba Kucing',
        how: 'Feed your pets 50 times',
        desc: 'You don\'t own the cats. The cats own you.',
        metal: 'silver',
        shape: 'paw',
        reward: 250
    }, {
        id: 'sp_pasar',
        cat: 'special',
        icon: '🏮',
        name: 'Raja Pasar Malam',
        how: 'Buy all 7 limited toys & accessories at the pasar malam',
        desc: 'Every Sunday night stall knows you by name.',
        metal: 'gold',
        shape: 'wau',
        reward: 500
    }, {
        id: 'sp_bundle',
        cat: 'special',
        icon: '👕',
        name: 'Pemburu Bundle',
        how: 'Collect all 7 pasar malam bundle clothes',
        desc: 'Original or not, you wear it with confidence.',
        metal: 'bronze',
        shape: 'wau',
        reward: 300
    }, {
        id: 'sp_worship',
        cat: 'special',
        icon: '🕊️',
        name: 'Jiwa Tenang',
        how: 'Receive the blessing at the masjid, the tokong and the kuil',
        desc: 'Peace of mind in every house of worship in KL.',
        metal: 'crystal',
        shape: 'lotus',
        reward: 400
    }, {
        id: 'sp_goal',
        cat: 'special',
        icon: '⚽',
        name: 'Kaki Bola Mamak',
        how: 'Watch 20 goals on the big TV at the mamak',
        desc: 'Teh tarik in one hand, the other in the air. GOOOL!',
        metal: 'silver',
        shape: 'ball',
        reward: 250
    }, {
        id: 'sp_race',
        cat: 'special',
        icon: '🏁',
        name: 'Raja Jalanan',
        how: 'Win 10 races against other players',
        desc: 'Sepang called. They want you on the grid.',
        metal: 'gold',
        shape: 'wheel',
        reward: 600
    }, {
        id: 'sp_citizen',
        cat: 'special',
        icon: '🚓',
        name: 'Rakyat Mithali',
        how: 'Pass 10 roadblock checks with everything in order',
        desc: 'Licence, road tax, insurance: always ready. The polis salute you.',
        metal: 'silver',
        shape: 'badge',
        reward: 350
    }, {
        id: 'sp_pick',
        cat: 'special',
        icon: '🫳',
        name: 'Tangan Ajaib',
        how: 'Pickpocket 25 people',
        desc: 'Nobody saw a thing. (Crime doesn\'t pay… usually.)',
        metal: 'bronze',
        shape: 'medal',
        reward: 200
    }, {
        id: 'sp_green',
        cat: 'special',
        icon: '♻',
        name: 'Wira Kitar Semula',
        how: 'Recycle 100 pieces of scrap',
        desc: 'Bumi pun happy. Abang Rahim gives you the loyal rate.',
        metal: 'gold',
        shape: 'leaf',
        reward: 400
    }, {
        id: 'sp_grob',
        cat: 'special',
        icon: '🚖',
        name: 'Grob Legenda',
        how: 'Finish 30 Grob Driver trips',
        desc: 'Five stars, every time. Waze asks you for directions.',
        metal: 'silver',
        shape: 'wheel',
        reward: 450
    }, // more special trophies (the second batch): the new pets, the mamak, helping people, dancing, durian
    {
        id: 'sp_exotic',
        cat: 'special',
        icon: '🦜',
        name: 'Zoo Mini',
        how: 'Keep a bird, a rabbit and a snake at the same time',
        desc: 'Your neighbours think you opened a zoo. They are not wrong.',
        metal: 'emerald',
        shape: 'feather',
        reward: 500
    }, {
        id: 'sp_style',
        cat: 'special',
        icon: '🎀',
        name: 'Pet Paling Bergaya',
        how: 'Dress up your pets 20 times',
        desc: 'Top hats, bow ties, flower crowns: the best-dressed pets in KL.',
        metal: 'amethyst',
        shape: 'bow',
        reward: 300
    }, {
        id: 'sp_teh',
        cat: 'special',
        icon: '🫖',
        name: 'Raja Teh Tarik',
        how: 'Win 10 Teh Tarik Duels',
        desc: 'The foam is thick, the pull is long. The mamak bows to you.',
        metal: 'silver',
        shape: 'teapot',
        reward: 400
    }, {
        id: 'sp_chef',
        cat: 'special',
        icon: '🍳',
        name: 'Chef Mamak',
        how: 'Finish 10 Mamak Rush shifts',
        desc: 'Roti canai, Maggi goreng, teh tarik: all in under a minute.',
        metal: 'bronze',
        shape: 'pan',
        reward: 400
    }, {
        id: 'sp_hero',
        cat: 'special',
        icon: '❗',
        name: 'Wira Kejiranan',
        how: 'Help 25 people with their urgent errands',
        desc: 'Kak Ros, Pak Cik Hassan, Adik Hana… the whole city owes you one.',
        metal: 'ruby',
        shape: 'heart',
        reward: 600
    }, {
        id: 'sp_dance',
        cat: 'special',
        icon: '💃',
        name: 'Raja Joget',
        how: 'Dance 50 times',
        desc: 'You hear a beat, you joget. Anywhere. Anytime.',
        metal: 'crystal',
        shape: 'note',
        reward: 350
    }, {
        id: 'sp_durian',
        cat: 'special',
        icon: '🍈',
        name: 'Raja Durian',
        how: 'Eat durian 20 times (Jalan Alor stall or the Pesta Durian)',
        desc: 'Musang King, D24, Black Thorn: your nose knows them all.',
        metal: 'gold',
        shape: 'durian',
        reward: 450
    }, ];
    // Shiny, colourful look (they used to render nearly black: metal with nothing to reflect). Every surface is a "matcap": a
    // little painted sphere of light and colour, so a trophy gleams the same in the phone, the unlock banner and the cabinet,
    // whatever the lights. Stops: highlight → body → shade → rim.
    const CAP = {
        bronze: ['#fff0d8', '#ffb067', '#c4631f', '#4a1c04'],
        silver: ['#ffffff', '#eef3fb', '#9fb0c8', '#2c3a52'],
        gold: ['#fffbe6', '#ffd84a', '#e39a00', '#5a3300'],
        platinum: ['#ffffff', '#fbefff', '#c8b8ff', '#4c4a92'],
        crystal: ['#ffffff', '#d4fbff', '#86c8ff', '#6a3fd0'],
        lacquer: ['#ffd0c8', '#d6303e', '#7a0f1c', '#22040a'],
        pearl: ['#ffffff', '#fbf6ef', '#dccfbd', '#8a7a68'],
        ruby: ['#ffffff', '#ff4d6d', '#b0002a', '#3a000c'],
        emerald: ['#ffffff', '#3dffa0', '#00a35a', '#00331b'],
        sapphire: ['#ffffff', '#5ab8ff', '#0b5ad9', '#04163f'],
        amethyst: ['#ffffff', '#d58cff', '#7a2fd0', '#250a45'],
    };
    const capTex = {};
    function matcap(kind) {
        if (capTex[kind])
            return capTex[kind];
        const k = CAP[kind] || CAP.gold
          , c = document.createElement('canvas');
        c.width = c.height = 256;
        c.dataset.notr = '1';
        const x = c.getContext('2d');
        let gr = x.createRadialGradient(100, 86, 6, 128, 128, 128);
        gr.addColorStop(0, k[0]);
        gr.addColorStop(0.28, k[1]);
        gr.addColorStop(0.72, k[2]);
        gr.addColorStop(1, k[3]);
        x.fillStyle = gr;
        x.beginPath();
        x.arc(128, 128, 128, 0, Math.PI * 2);
        x.fill();
        gr = x.createRadialGradient(150, 175, 70, 128, 128, 128);
        gr.addColorStop(0, 'rgba(255,255,255,0)');
        gr.addColorStop(0.82, 'rgba(255,255,255,0)');
        gr.addColorStop(0.95, k[1] + '99');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = gr;
        x.beginPath();
        x.arc(128, 128, 128, 0, Math.PI * 2);
        x.fill();
        // a bright rim from below: reads as polished
        if (kind === 'crystal' || kind === 'platinum') {
            // a soft rainbow sheen
            ['#ff7ad9', '#ffd84a', '#5affc8', '#5ab8ff'].forEach( (col, i) => {
                x.globalAlpha = 0.22;
                x.strokeStyle = col;
                x.lineWidth = 14;
                x.beginPath();
                x.arc(128, 128, 96 - i * 13, Math.PI * 0.9, Math.PI * 1.55);
                x.stroke();
            }
            );
            x.globalAlpha = 1;
        }
        gr = x.createRadialGradient(92, 76, 0, 92, 76, 34);
        gr.addColorStop(0, 'rgba(255,255,255,1)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = gr;
        x.beginPath();
        x.arc(92, 76, 34, 0, Math.PI * 2);
        x.fill();
        // the gleam
        const t = new THREE.CanvasTexture(c);
        return (capTex[kind] = t);
    }
    const mat = m => new THREE.MeshMatcapMaterial({
        matcap: matcap(m),
        color: '#ffffff',
        transparent: m === 'crystal',
        opacity: m === 'crystal' ? 0.86 : 1
    });
    MGC.trophyMat = mat;
    const GEM_FOR = {
        bronze: 'emerald',
        silver: 'sapphire',
        gold: 'ruby',
        platinum: 'amethyst',
        crystal: 'sapphire'
    };
    // little four-point sparkles that twinkle round a trophy (hidden on a locked one: see the phone app)
    let sparkTex = null;
    function sparkle() {
        if (!sparkTex) {
            const c = document.createElement('canvas');
            c.width = c.height = 64;
            c.dataset.notr = '1';
            const x = c.getContext('2d')
              , g2 = x.createRadialGradient(32, 32, 0, 32, 32, 30);
            g2.addColorStop(0, 'rgba(255,255,255,1)');
            g2.addColorStop(0.25, 'rgba(255,245,200,.9)');
            g2.addColorStop(1, 'rgba(255,220,120,0)');
            x.fillStyle = g2;
            x.beginPath();
            x.moveTo(32, 0);
            x.quadraticCurveTo(36, 28, 64, 32);
            x.quadraticCurveTo(36, 36, 32, 64);
            x.quadraticCurveTo(28, 36, 0, 32);
            x.quadraticCurveTo(28, 28, 32, 0);
            x.fill();
            sparkTex = new THREE.CanvasTexture(c);
        }
        return new THREE.Sprite(new THREE.SpriteMaterial({
            map: sparkTex,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        }));
    }
    // a soft round glow, and a long thin light streak (the "shine" that sweeps across a trophy)
    let glowT = null
      , streakT = null;
    const glowTex = () => glowT || (glowT = ( () => {
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        c.dataset.notr = '1';
        const x = c.getContext('2d')
          , gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, 'rgba(255,255,255,0.9)');
        gr.addColorStop(0.4, 'rgba(255,255,255,0.35)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = gr;
        x.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
    }
    )());
    const streakTex = () => streakT || (streakT = ( () => {
        const c = document.createElement('canvas');
        c.width = 32;
        c.height = 128;
        c.dataset.notr = '1';
        const x = c.getContext('2d')
          , gr = x.createLinearGradient(0, 0, 32, 0);
        gr.addColorStop(0, 'rgba(255,255,255,0)');
        gr.addColorStop(0.5, 'rgba(255,255,255,1)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = gr;
        x.fillRect(0, 0, 32, 128);
        const g2 = x.createLinearGradient(0, 0, 0, 128);
        g2.addColorStop(0, 'rgba(0,0,0,1)');
        g2.addColorStop(0.5, 'rgba(0,0,0,0)');
        g2.addColorStop(1, 'rgba(0,0,0,1)');
        x.globalCompositeOperation = 'destination-out';
        x.fillStyle = g2;
        x.fillRect(0, 0, 32, 128);
        return new THREE.CanvasTexture(c);
    }
    )());
    const box = (w, h, d, m, x, y, z, g) => {
        const o = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
        o.position.set(x, y, z);
        g.add(o);
        return o;
    }
    ;
    const cyl = (rt, rb, h, m, x, y, z, g, seg) => {
        const o = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg || 20),m);
        o.position.set(x, y, z);
        g.add(o);
        return o;
    }
    ;
    const starShape = (r1, r2) => {
        const s = new THREE.Shape();
        for (let i = 0; i < 10; i++) {
            const a = Math.PI / 2 + i * Math.PI / 5
              , r = i % 2 ? r2 : r1;
            i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        return s;
    }
    ;
    // plaque text on the base
    const plaque = (txt, fame) => {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 64;
        c.dataset.notr = '1';
        const x = c.getContext('2d');
        x.fillStyle = '#e8c56a';
        x.fillRect(0, 0, 256, 64);
        x.strokeStyle = '#7a5a12';
        x.lineWidth = 6;
        x.strokeRect(3, 3, 250, 58);
        x.fillStyle = '#3a2a06';
        x.textAlign = 'center';
        x.font = 'bold 24px sans-serif';
        x.fillText(txt, 128, 30);
        x.font = 'bold 16px sans-serif';
        x.fillText(fame ? `FAME ${fame.toLocaleString('en-US')}` : '★ EDISI KHAS ★', 128, 52);
        const t = new THREE.CanvasTexture(c);
        return new THREE.MeshBasicMaterial({
            map: t
        });
    }
    ;
    // a trophy about 0.5 m tall standing on y = 0
    function build(id) {
        const T = MGC.TROPHIES.find(t => t.id === id) || MGC.TROPHIES[0];
        const g = new THREE.Group()
          , m = mat(T.metal)
          , wood = mat('lacquer')
          , marble = mat('pearl');
        // a red lacquer base and pearl tiers (was dull brown)
        if (['paw', 'wau', 'lotus', 'ball', 'wheel', 'badge', 'leaf', 'feather', 'bow', 'teapot', 'pan', 'heart', 'note', 'durian'].includes(T.shape)) {
            // special trophies: a round plinth with the plaque and a little sculpture on a short column
            cyl(0.17, 0.19, 0.07, wood, 0, 0.035, 0, g, 24);
            cyl(0.13, 0.15, 0.06, marble, 0, 0.1, 0, g, 24);
            const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.2,0.05),plaque(T.name.toUpperCase(), 0));
            pl.position.set(0, 0.04, 0.186);
            g.add(pl);
            cyl(0.03, 0.045, 0.1, m, 0, 0.18, 0, g, 14);
            const top = new THREE.Group();
            top.position.y = 0.36;
            g.add(top);
            if (T.shape === 'paw') {
                const pad = new THREE.Mesh(new THREE.SphereGeometry(0.08,18,14),m);
                pad.scale.set(1.15, 0.9, 0.45);
                pad.position.y = -0.03;
                top.add(pad);
                [[-0.085, 0.07], [-0.03, 0.11], [0.03, 0.11], [0.085, 0.07]].forEach( ([x,y]) => {
                    const t = new THREE.Mesh(new THREE.SphereGeometry(0.034,14,10),m);
                    t.scale.set(1, 1.2, 0.5);
                    t.position.set(x, y, 0);
                    top.add(t);
                }
                );
            } else if (T.shape === 'wau') {
                const sh = new THREE.Shape();
                sh.moveTo(0, 0.16);
                sh.quadraticCurveTo(0.17, 0.09, 0.17, 0.02);
                sh.quadraticCurveTo(0.05, 0.02, 0.04, -0.01);
                sh.quadraticCurveTo(0.12, -0.08, 0.08, -0.14);
                sh.quadraticCurveTo(0, -0.07, -0.08, -0.14);
                sh.quadraticCurveTo(-0.12, -0.08, -0.04, -0.01);
                sh.quadraticCurveTo(-0.05, 0.02, -0.17, 0.02);
                sh.quadraticCurveTo(-0.17, 0.09, 0, 0.16);
                const k = new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{
                    depth: 0.015,
                    bevelEnabled: true,
                    bevelThickness: 0.005,
                    bevelSize: 0.005,
                    bevelSegments: 1
                }),m);
                k.position.set(0, 0.02, -0.01);
                top.add(k);
                const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022),mat('crystal'));
                gem.position.set(0, 0.06, 0.02);
                top.add(gem);
            } else if (T.shape === 'lotus') {
                for (let r = 0; r < 2; r++)
                    for (let k = 0; k < 8; k++) {
                        const a = k / 8 * Math.PI * 2 + r * 0.4
                          , p = new THREE.Mesh(new THREE.SphereGeometry(0.05,10,8),m);
                        p.scale.set(0.55, 1.3 - r * 0.25, 0.3);
                        p.position.set(Math.cos(a) * (0.07 - r * 0.03), 0.02 + r * 0.025, Math.sin(a) * (0.07 - r * 0.03));
                        p.rotation.set(0, -a, -0.6 + r * 0.25);
                        p.rotation.order = 'YXZ';
                        top.add(p);
                    }
                const c = new THREE.Mesh(new THREE.SphereGeometry(0.03,12,10),mat('gold'));
                c.position.y = 0.04;
                top.add(c);
            } else if (T.shape === 'ball') {
                const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1,1),m);
                b.position.y = 0.02;
                top.add(b);
                for (let k = 0; k < 12; k++) {
                    const v = new THREE.Vector3().setFromSphericalCoords(0.098, Math.acos(1 - 2 * (k + 0.5) / 12), k * 2.39996);
                    const p = new THREE.Mesh(new THREE.CircleGeometry(0.03,5),new THREE.MeshStandardMaterial({
                        color: '#1b1b20',
                        metalness: 0.4,
                        roughness: 0.4
                    }));
                    p.position.copy(v).add(new THREE.Vector3(0,0.02,0));
                    p.lookAt(v.clone().multiplyScalar(2).add(new THREE.Vector3(0,0.02,0)));
                    top.add(p);
                }
            } else if (T.shape === 'wheel') {
                const w = new THREE.Mesh(new THREE.TorusGeometry(0.1,0.022,10,28),m);
                w.position.y = 0.03;
                top.add(w);
                for (let k = 0; k < 3; k++) {
                    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.2,0.018,0.016),m);
                    sp.position.y = 0.03;
                    sp.rotation.z = k * Math.PI / 3 + Math.PI / 2;
                    top.add(sp);
                }
                const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.03,16),mat('gold'));
                hub.rotation.x = Math.PI / 2;
                hub.position.y = 0.03;
                top.add(hub);
            } else if (T.shape === 'badge') {
                const sh = new THREE.Shape();
                sh.moveTo(0, 0.14);
                sh.lineTo(0.11, 0.1);
                sh.lineTo(0.1, -0.03);
                sh.quadraticCurveTo(0.06, -0.11, 0, -0.14);
                sh.quadraticCurveTo(-0.06, -0.11, -0.1, -0.03);
                sh.lineTo(-0.11, 0.1);
                sh.lineTo(0, 0.14);
                const b = new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{
                    depth: 0.02,
                    bevelEnabled: true,
                    bevelThickness: 0.006,
                    bevelSize: 0.006,
                    bevelSegments: 1
                }),m);
                b.position.set(0, 0.02, -0.01);
                top.add(b);
                const st = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(0.05, 0.022),{
                    depth: 0.01,
                    bevelEnabled: false
                }),mat('gold'));
                st.position.set(0, 0.03, 0.018);
                top.add(st);
            } else if (T.shape === 'feather') {
                // a curved feather with a gold quill and barb lines
                const sh = new THREE.Shape();
                sh.moveTo(0, -0.15);
                sh.quadraticCurveTo(0.1, -0.03, 0.025, 0.16);
                sh.quadraticCurveTo(-0.075, 0.03, 0, -0.15);
                const f = new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{
                    depth: 0.012,
                    bevelEnabled: true,
                    bevelThickness: 0.005,
                    bevelSize: 0.005,
                    bevelSegments: 2
                }),m);
                f.position.set(0, 0.03, -0.006);
                f.rotation.z = -0.35;
                top.add(f);
                const q = new THREE.Mesh(new THREE.CylinderGeometry(0.004,0.007,0.32,6),mat('gold'));
                q.position.set(0.012, 0.02, 0.014);
                q.rotation.z = -0.35;
                top.add(q);
                for (let k = 0; k < 5; k++) {
                    const b = new THREE.Mesh(new THREE.BoxGeometry(0.07,0.004,0.004),mat('gold'));
                    const t = -0.07 + k * 0.045;
                    b.position.set(0.012 + Math.sin(0.35) * t * -1 + 0.012, 0.03 + Math.cos(0.35) * t, 0.016);
                    b.rotation.z = -0.35 + 0.5;
                    top.add(b);
                }
            } else if (T.shape === 'bow') {
                // a big satin bow: two loops, two tails and a knot with a gem
                for (const s of [-1, 1]) {
                    const l = new THREE.Mesh(new THREE.TorusGeometry(0.055,0.022,10,20),m);
                    l.scale.set(1.25, 0.8, 0.6);
                    l.position.set(s * 0.07, 0.05, 0);
                    l.rotation.z = s * 0.25;
                    top.add(l);
                    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.035,0.11,0.012),m);
                    tl.position.set(s * 0.03, -0.035, 0);
                    tl.rotation.z = s * 0.35;
                    top.add(tl);
                }
                const kn = new THREE.Mesh(new THREE.SphereGeometry(0.03,16,12),m);
                kn.scale.set(1, 1.1, 0.7);
                kn.position.y = 0.05;
                top.add(kn);
                const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.016),mat('crystal'));
                gem.position.set(0, 0.05, 0.022);
                top.add(gem);
            } else if (T.shape === 'teapot') {
                // a mamak teh tarik pot: round body, spout, handle, lid and a knob
                top.scale.setScalar(1.25);
                const b = new THREE.Mesh(new THREE.SphereGeometry(0.085,20,16),m);
                b.scale.set(1, 0.85, 1);
                b.position.y = 0.02;
                top.add(b);
                const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.024,0.11,10),m);
                sp.position.set(0.1, 0.04, 0);
                sp.rotation.z = -0.9;
                top.add(sp);
                const hd = new THREE.Mesh(new THREE.TorusGeometry(0.045,0.012,8,16,Math.PI * 1.3),m);
                hd.position.set(-0.085, 0.03, 0);
                hd.rotation.z = Math.PI * 0.35;
                top.add(hd);
                const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.05,0.02,18),mat('gold'));
                lid.position.y = 0.095;
                top.add(lid);
                const kb = new THREE.Mesh(new THREE.SphereGeometry(0.014,10,8),mat('ruby'));
                kb.position.y = 0.115;
                top.add(kb);
            } else if (T.shape === 'pan') {
                // a wok with a sunny-side-up egg, tilted to show it off
                const w = new THREE.Group();
                w.rotation.x = 0.6;
                w.position.y = 0.02;
                top.add(w);
                const bowl = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.06, 0.004], [0.1, 0.025], [0.12, 0.05], [0.125, 0.055]].map(q => new THREE.Vector2(q[0],q[1])),26),m);
                bowl.material.side = THREE.DoubleSide;
                w.add(bowl);
                for (const s of [-1, 1]) {
                    const h = new THREE.Mesh(new THREE.TorusGeometry(0.022,0.007,6,12,Math.PI),mat('gold'));
                    h.position.set(s * 0.13, 0.05, 0);
                    h.rotation.set(Math.PI / 2, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2);
                    w.add(h);
                }
                const egg = new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.06,0.008,18),mat('pearl'));
                egg.position.y = 0.03;
                w.add(egg);
                const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.024,14,10),mat('gold'));
                yolk.scale.y = 0.6;
                yolk.position.set(0.008, 0.038, 0.006);
                w.add(yolk);
            } else if (T.shape === 'heart') {
                // a puffy heart with a little gold cross-plaster (a helper's badge)
                const sh = new THREE.Shape();
                sh.moveTo(0, -0.1);
                sh.bezierCurveTo(-0.17, 0, -0.1, 0.13, 0, 0.06);
                sh.bezierCurveTo(0.1, 0.13, 0.17, 0, 0, -0.1);
                const h = new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{
                    depth: 0.035,
                    bevelEnabled: true,
                    bevelThickness: 0.018,
                    bevelSize: 0.014,
                    bevelSegments: 3
                }),m);
                h.position.set(0, 0.04, -0.018);
                top.add(h);
                for (const r of [0, Math.PI / 2]) {
                    const c = new THREE.Mesh(new THREE.BoxGeometry(0.05,0.016,0.01),mat('gold'));
                    c.position.set(0, 0.06, 0.04);
                    c.rotation.z = r;
                    top.add(c);
                }
            } else if (T.shape === 'note') {
                // a double music note (beamed quavers)
                for (const [x,y] of [[-0.05, -0.04], [0.06, -0.02]]) {
                    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.035,16,12),m);
                    hd.scale.set(1.25, 0.85, 0.6);
                    hd.rotation.z = 0.4;
                    hd.position.set(x, y, 0);
                    top.add(hd);
                    const st = new THREE.Mesh(new THREE.BoxGeometry(0.012,0.16,0.012),m);
                    st.position.set(x + 0.034, y + 0.08, 0);
                    top.add(st);
                }
                const beam = new THREE.Mesh(new THREE.BoxGeometry(0.13,0.026,0.014),m);
                beam.position.set(0.0395, 0.13, 0);
                beam.rotation.z = 0.17;
                top.add(beam);
            } else if (T.shape === 'durian') {
                // the king of fruits: a round body covered in spikes, with a gold stem
                top.scale.setScalar(1.25);
                const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085,1),m);
                b.scale.set(1, 1.1, 1);
                b.position.y = 0.03;
                top.add(b);
                for (let k = 0; k < 26; k++) {
                    const v = new THREE.Vector3().setFromSphericalCoords(1, Math.acos(1 - 2 * (k + 0.5) / 26), k * 2.39996);
                    const c = new THREE.Mesh(new THREE.ConeGeometry(0.014,0.034,4),m);
                    c.position.set(v.x * 0.086, 0.03 + v.y * 0.094, v.z * 0.086);
                    c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), v);
                    top.add(c);
                }
                const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.012,0.05,8),mat('gold'));
                st.position.y = 0.14;
                top.add(st);
            } else {
                // leaf
                const sh = new THREE.Shape();
                sh.moveTo(0, -0.13);
                sh.quadraticCurveTo(0.13, -0.02, 0, 0.15);
                sh.quadraticCurveTo(-0.13, -0.02, 0, -0.13);
                const l = new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{
                    depth: 0.015,
                    bevelEnabled: true,
                    bevelThickness: 0.006,
                    bevelSize: 0.006,
                    bevelSegments: 1
                }),m);
                l.position.set(0, 0.03, -0.008);
                l.rotation.z = -0.25;
                top.add(l);
                const vein = new THREE.Mesh(new THREE.BoxGeometry(0.006,0.22,0.006),mat('gold'));
                vein.position.set(0.004, 0.03, 0.016);
                vein.rotation.z = -0.25;
                top.add(vein);
            }
            g.userData.tick = (dt) => {
                top.rotation.y += dt * 0.6;
            }
            ;
            return g;
        }
        if (T.shape === 'medal') {
            // ribbon medal on a little stand
            box(0.3, 0.05, 0.16, wood, 0, 0.025, 0, g);
            cyl(0.012, 0.012, 0.32, mat('gold'), 0, 0.2, -0.03, g, 8);
            const rib = mat('ruby')
              , rib2 = mat('sapphire');
            const r1 = box(0.05, 0.16, 0.01, rib, -0.03, 0.31, 0, g);
            r1.rotation.z = 0.35;
            const r2 = box(0.05, 0.16, 0.01, rib2, 0.03, 0.31, 0, g);
            r2.rotation.z = -0.35;
            const disc = cyl(0.1, 0.1, 0.022, m, 0, 0.17, 0.01, g, 28);
            disc.rotation.x = Math.PI / 2;
            const st = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(0.055, 0.024),{
                depth: 0.01,
                bevelEnabled: false
            }),mat('gold'));
            st.position.set(0, 0.17, 0.022);
            g.add(st);
            return g;
        }
        // tiered base with plaque
        box(0.34, 0.08, 0.34, wood, 0, 0.04, 0, g);
        box(0.26, 0.07, 0.26, T.metal === 'crystal' || T.metal === 'platinum' ? marble : wood, 0, 0.115, 0, g);
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.22,0.055),plaque(T.name.toUpperCase(), T.fame));
        pl.position.set(0, 0.045, 0.172);
        g.add(pl);
        if (T.shape === 'cup') {
            cyl(0.08, 0.1, 0.03, m, 0, 0.165, 0, g);
            cyl(0.025, 0.04, 0.12, m, 0, 0.24, 0, g);
            cyl(0.05, 0.025, 0.04, m, 0, 0.32, 0, g);
            const bowl = new THREE.Mesh(new THREE.LatheGeometry([[0.0, 0], [0.06, 0.005], [0.1, 0.05], [0.12, 0.13], [0.125, 0.19], [0.135, 0.2]].map(p => new THREE.Vector2(p[0],p[1])),28),m);
            bowl.material.side = THREE.DoubleSide;
            bowl.position.y = 0.335;
            g.add(bowl);
            for (const s of [-1, 1]) {
                const h = new THREE.Mesh(new THREE.TorusGeometry(0.06,0.012,8,16,Math.PI * 1.2),m);
                h.position.set(s * 0.135, 0.44, 0);
                h.rotation.z = s > 0 ? -Math.PI * 0.6 : Math.PI * 1.6;
                g.add(h);
            }
            if (T.metal !== 'bronze') {
                const st = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(0.04, 0.018),{
                    depth: 0.008,
                    bevelEnabled: false
                }),mat('gold'));
                st.position.set(0, 0.44, 0.115);
                g.add(st);
            }
        } else if (T.shape === 'star') {
            cyl(0.03, 0.05, 0.16, m, 0, 0.23, 0, g, 16);
            cyl(0.07, 0.04, 0.03, m, 0, 0.32, 0, g);
            const st = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(0.15, 0.065),{
                depth: 0.04,
                bevelEnabled: true,
                bevelThickness: 0.012,
                bevelSize: 0.01,
                bevelSegments: 2
            }),m);
            st.position.set(0, 0.48, -0.02);
            g.add(st);
            if (T.metal === 'platinum')
                for (let k = 0; k < 5; k++) {
                    const a = Math.PI / 2 + k * Math.PI * 2 / 5
                      , gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.018),mat('crystal'));
                    gem.position.set(Math.cos(a) * 0.08, 0.48 + Math.sin(a) * 0.08, 0.04);
                    g.add(gem);
                }
        } else {
            // twin crystal towers joined by a sky bridge (generic skyline, KL style)
            for (const s of [-1, 1]) {
                let y = 0.15;
                [[0.05, 0.16], [0.043, 0.12], [0.035, 0.09], [0.026, 0.06]].forEach( ([r,h]) => {
                    cyl(r, r * 1.04, h, m, s * 0.07, y + h / 2, 0, g, 8);
                    y += h;
                }
                );
                const sp = cyl(0.002, 0.012, 0.12, mat('platinum'), s * 0.07, y + 0.06, 0, g, 6);
            }
            box(0.09, 0.016, 0.03, mat('platinum'), 0, 0.33, 0, g);
            const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.03),mat('gold'));
            gem.position.set(0, 0.2, 0.06);
            g.add(gem);
        }
        g.userData.tick = (dt, t) => {
            const gl = g.userData.glint;
            if (gl)
                gl.rotation.z += dt;
        }
        ;
        return g;
    }
    // every trophy: a gold band round the base, a coloured gem on the front, and sparkles that twinkle
    MGC.makeTrophy = function(id) {
        const T = MGC.TROPHIES.find(t => t.id === id) || MGC.TROPHIES[0]
          , g = build(id);
        const special = T.cat === 'special' && T.shape !== 'medal';
        // (a special medal stands on the medal's own box base)
        if (special)
            cyl(0.192, 0.192, 0.012, mat('gold'), 0, 0.068, 0, g, 28);
        else if (T.shape !== 'medal')
            box(0.345, 0.012, 0.345, mat('gold'), 0, 0.078, 0, g);
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.02),mat(GEM_FOR[T.metal] || 'ruby'));
        gem.scale.set(1, 1.3, 0.6);
        gem.position.set(0, special ? 0.105 : T.shape === 'medal' ? 0.025 : 0.115, special ? 0.152 : T.shape === 'medal' ? 0.083 : 0.132);
        g.add(gem);
        const sp = new THREE.Group();
        sp.name = 'sparkles';
        g.add(sp);
        g.userData.sparkles = sp;
        const top = T.shape === 'medal' ? 0.3 : special ? 0.42 : 0.5
          , n = T.metal === 'crystal' || T.metal === 'platinum' ? 6 : 4;
        for (let i = 0; i < n; i++) {
            const s = sparkle()
              , a = i / n * Math.PI * 2;
            s.position.set(Math.cos(a) * 0.17, 0.18 + (i % 3) * (top - 0.18) / 2, Math.sin(a) * 0.06 + 0.08);
            s.userData.ph = i * 1.7;
            s.userData.sz = 0.05 + (i % 2) * 0.03;
            s.scale.setScalar(s.userData.sz);
            sp.add(s);
        }
        // ✨ the shine: a soft glow behind it in its metal's colour, and a streak of light that sweeps across the front now and then
        const CAPC = CAP[T.metal] || CAP.gold;
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({
            map: glowTex(),
            color: CAPC[1],
            transparent: true,
            opacity: 0.35,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        }));
        halo.position.set(0, top * 0.62, -0.08);
        halo.scale.set(0.5, 0.62, 1);
        halo.name = 'halo';
        g.add(halo);
        const glint = new THREE.Sprite(new THREE.SpriteMaterial({
            map: streakTex(),
            transparent: true,
            opacity: 0,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            rotation: -0.7
        }));
        glint.scale.set(0.09, 0.42, 1);
        glint.position.set(0, top * 0.6, 0.2);
        glint.name = 'glint';
        g.add(glint);
        const glintPh = Math.random() * 4;
        const tick1 = g.userData.tick;
        g.userData.tick = (dt, t) => {
            if (tick1)
                tick1(dt, t);
            const now = (t !== undefined ? t : performance.now() / 1000) + glintPh
              , k = (now % 3.6) / 0.9;
            halo.material.opacity = 0.26 + 0.12 * Math.sin(now * 1.7);
            if (k < 1) {
                glint.position.x = -0.22 + k * 0.44;
                glint.material.opacity = Math.sin(k * Math.PI) * 0.85;
            } else
                glint.material.opacity = 0;
        }
        ;
        const tick0 = g.userData.tick;
        g.userData.tick = (dt, t) => {
            if (tick0)
                tick0(dt, t);
            const now = t !== undefined ? t : performance.now() / 1000;
            for (const s of sp.children) {
                const k = 0.5 + 0.5 * Math.sin(now * 3 + s.userData.ph);
                s.scale.setScalar(s.userData.sz * (0.3 + k));
                s.material.opacity = 0.35 + 0.65 * k;
            }
        }
        ;
        return g;
    }
    ;
    // a glass display cabinet holding every trophy you've won (empty spots show a little "?" stand)
    MGC.trophyCabinet = function(owned) {
        const g = new THREE.Group()
          , wood = new THREE.MeshStandardMaterial({
            color: '#5a3a22',
            roughness: 0.55
        })
          , glass = new THREE.MeshStandardMaterial({
            color: '#cfeaff',
            transparent: true,
            opacity: 0.18,
            roughness: 0.05
        });
        const W = 2.8
          , H = 2.2
          , D = 0.5;
        box(W, 0.12, D, wood, 0, 0.06, 0, g);
        box(W, 0.08, D, wood, 0, H, 0, g);
        box(W, H, 0.04, new THREE.MeshStandardMaterial({
            color: '#2b1c12'
        }), 0, H / 2, -D / 2 + 0.02, g);
        for (const s of [-1, 1])
            box(0.06, H, D, wood, s * (W / 2 - 0.03), H / 2, 0, g);
        const shelves = [0.12, 0.62, 1.12, 1.62];
        for (const y of shelves.slice(1))
            box(W - 0.1, 0.03, D - 0.06, glass, 0, y, 0, g);
        box(W - 0.1, H - 0.1, 0.01, glass, 0, H / 2, D / 2 - 0.01, g);
        const lamp = new THREE.PointLight('#fff1c8',0.6,3);
        lamp.position.set(0, H - 0.15, 0.1);
        g.add(lamp);
        // fame trophies on the top two shelves, the special ones below (5 to a shelf)
        // the special trophies share the two lower shelves: however many there are, each shelf takes half of them, spaced and
        // sized to fit the 2.7 m inside (9 a shelf now; more trophies in later updates simply stand a little closer and smaller)
        const nSp = MGC.TROPHIES.filter(q => q.cat === 'special').length
          , spPer = Math.max(9, Math.ceil(nSp / 2))
          , spGap = Math.min(0.295, (W - 0.2) / spPer)
          , spScale = Math.min(0.6, spGap * 2.03);
        const nFame = MGC.TROPHIES.length - nSp
          , famePer = Math.max(4, Math.ceil(nFame / 2))
          , fameGap = Math.min(0.62, (W - 0.2) / famePer);
        MGC.TROPHIES.forEach( (T, i) => {
            const special = T.cat === 'special'
              , k = special ? i - MGC.TROPHIES.filter(q => q.cat !== 'special').length : i;
            const per = special ? spPer : famePer
              , row = special ? 1 - Math.floor(k / per) : 3 - Math.floor(k / per)
              , col = k % per
              , x = (col - (per - 1) / 2) * (special ? spGap : fameGap);
            const y = shelves[Math.max(0, Math.min(3, row))] + (row ? 0.015 : 0);
            if (owned.includes(T.id)) {
                const t = MGC.makeTrophy(T.id);
                t.scale.setScalar(special ? spScale : Math.min(0.72, fameGap * 1.37));
                t.position.set(x, y, 0.02);
                g.add(t);
            } // (0.72: the tall star trophies used to poke through the shelf above)
            else
                cyl(0.05, 0.06, 0.035, new THREE.MeshStandardMaterial({
                    color: '#7a6a5a'
                }), x, y + 0.018, 0.02, g, 12);
        }
        );
        // top sign
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 48;
        c.dataset.notr = '1';
        const x = c.getContext('2d');
        x.fillStyle = '#2b1c12';
        x.fillRect(0, 0, 256, 48);
        x.fillStyle = '#ffc93c';
        x.font = 'bold 26px sans-serif';
        x.textAlign = 'center';
        x.fillText(`🏆 ${owned.length} / ${MGC.TROPHIES.length}`, 128, 34);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.9,0.17),new THREE.MeshBasicMaterial({
            map: new THREE.CanvasTexture(c)
        }));
        sign.position.set(0, H + 0.14, 0);
        g.add(sign);
        return g;
    }
    ;
}
)();
