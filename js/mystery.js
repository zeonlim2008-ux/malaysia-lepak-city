// 🎁 Kotak Misteri (✨ Kedai Lepak, RM 8.90 each). Two boxes:
//   · Gaya Berkilau (style): 40 shiny prizes: 10 costumes, 10 pants, 10 shoes, 10 glasses
//   · Deko Berkilau (home deco): 10 shiny pieces for your house
// One box gives ONE prize at random from the ones you don't own yet (never a duplicate). The SERVER rolls it when the
// payment is confirmed (server/accounts.js grantMystery) and adds the prize sku to the account; this file is shared by the
// server (the prize lists) and the game (how each prize looks). Cosmetic only, no pay-to-win.
(function(root) {
    const C = (id, name, motif, cols, glow) => ({
        id,
        name,
        motif,
        cols,
        glow
    });
    const STYLE = {
        costume: [C(1, 'Galaxy Bintang', 'stars', ['#1a1446', '#4b2a8a', '#ffffff'], '#7a5cff'), C(2, 'Hologram Pelangi', 'holo', ['#ff7ad0', '#5fdcff', '#ffd84f'], '#ff9be0'), C(3, 'Labuci Emas', 'sequin', ['#d4a017', '#fff1a8', '#8a6400'], '#ffcf3a'), C(4, 'Disko Perak', 'mosaic', ['#8a96a3', '#eef3f8', '#55606c'], '#c9d4df'), C(5, 'Harimau Neon', 'stripes', ['#16121f', '#ff2fa8', '#ff9bd8'], '#ff2fa8'), C(6, 'Kilauan Pelangi', 'glitter', ['#b98cff', '#ff4f6d', '#4fd1ff'], '#d9b8ff'), C(7, 'Lava Menyala', 'cracks', ['#1c0d08', '#ff6a00', '#ffd23a'], '#ff5a00'), C(8, 'Aurora Utara', 'waves', ['#0e2a3a', '#2ef2b0', '#b07cff'], '#2ef2b0'), C(9, 'Ais Berlian', 'facets', ['#7fd4f5', '#e6fbff', '#3aa6d6'], '#a8e6ff'), C(10, 'Grid Siber', 'grid', ['#0b1630', '#2ff3ff', '#ff3fd2'], '#2ff3ff'), ],
        pants: [C(1, 'Seluar Emas Lamé', 'sequin', ['#c99a1c', '#fff0a0', '#7a5a00'], '#ffcf3a'), C(2, 'Seluar Krom Perak', 'mosaic', ['#7d8894', '#e9eef3', '#4a5560'], '#c9d4df'), C(3, 'Seluar Holo Pastel', 'holo', ['#b49cff', '#7fe0ff', '#ff9fd6'], '#d6c6ff'), C(4, 'Seluar Galaxy', 'stars', ['#120f33', '#33246e', '#ffffff'], '#6a4cff'), C(5, 'Kulit Neon Pink', 'shine', ['#ff2f9a', '#ffd0ea', '#a3005a'], '#ff2f9a'), C(6, 'Kulit Neon Hijau', 'shine', ['#7dff2f', '#e6ffd0', '#3c9a00'], '#7dff2f'), C(7, 'Labuci Delima', 'sequin', ['#b3001b', '#ff7a8f', '#5c000e'], '#ff2f4f'), C(8, 'Labuci Nilam', 'sequin', ['#1a3fb3', '#7fa6ff', '#0a1c5c'], '#3f7bff'), C(9, 'Harimau Bintik Kilau', 'leopard', ['#e6b422', '#2c2008', '#fff0b0'], '#ffcf3a'), C(10, 'Berlian Hitam', 'facets', ['#2a2a33', '#8a8aa0', '#000000'], '#9a9ab8'), ],
        shoes: [C(1, 'Kasut Emas', 'shine', ['#e6b422', '#fff3b0', '#8a6400'], '#ffcf3a'), C(2, 'Kasut Krom Perak', 'shine', ['#9aa6b2', '#ffffff', '#5e6a76'], '#dfe8f2'), C(3, 'Kasut Hologram', 'holo', ['#ff7ad0', '#5fdcff', '#ffd84f'], '#ff9be0'), C(4, 'Kasut LED Pelangi', 'holo', ['#ff4f4f', '#4fff9a', '#4f8aff'], '#ffffff'), C(5, 'Kasut Neon Pink', 'shine', ['#ff2f9a', '#ffd0ea', '#a3005a'], '#ff2f9a'), C(6, 'Kasut Neon Biru', 'shine', ['#2fb8ff', '#d0f0ff', '#005a8a'], '#2fb8ff'), C(7, 'Kilauan Delima', 'glitter', ['#c8102e', '#ff8fa3', '#ffd0d8'], '#ff2f4f'), C(8, 'Kasut Galaxy', 'stars', ['#1a1446', '#4b2a8a', '#ffffff'], '#7a5cff'), C(9, 'Kasut Berlian', 'facets', ['#7fd4f5', '#e6fbff', '#3aa6d6'], '#a8e6ff'), C(10, 'Kasut Lava', 'cracks', ['#1c0d08', '#ff6a00', '#ffd23a'], '#ff5a00'), ],
        glasses: [C(1, 'Cermin Hati Pink', 'heart', ['#ff4fa8', '#ffd0ea'], '#ff4fa8'), C(2, 'Cermin Bintang Emas', 'star', ['#ffcf3a', '#fff3b0'], '#ffcf3a'), C(3, 'Visor Neon', 'visor', ['#2ff3ff', '#d0fcff'], '#2ff3ff'), C(4, 'Aviator Emas', 'aviator', ['#d4a017', '#3a2a10'], '#ffcf3a'), C(5, 'Bulat Pelangi', 'round', ['#ff4f6d', '#4fd1ff'], '#ffffff'), C(6, 'Mata Kucing Berlian', 'cateye', ['#ffffff', '#bfefff'], '#d8f7ff'), C(7, 'Cermin Piksel', 'pixel', ['#16121f', '#ffffff'], '#7a5cff'), C(8, 'Cermin Api', 'flame', ['#ff6a00', '#ffd23a'], '#ff5a00'), C(9, 'Bulat Galaxy', 'galaxy', ['#1a1446', '#b07cff'], '#7a5cff'), C(10, 'Visor LED Merah', 'led', ['#ff2f2f', '#ffd0d0'], '#ff2f2f'), ],
    };
    const DECO = [{
        id: 'mb_disco',
        name: 'Bola Disko Berkilau',
        emoji: '🪩'
    }, {
        id: 'mb_neonheart',
        name: 'Neon Hati Berkelip',
        emoji: '💖'
    }, {
        id: 'mb_chandelier',
        name: 'Lampu Kristal Berdiri',
        emoji: '💎'
    }, {
        id: 'mb_goldcat',
        name: 'Kucing Untung Emas',
        emoji: '🐱'
    }, {
        id: 'mb_galaxyrug',
        name: 'Permaidani Galaxy',
        emoji: '🌌',
        kind: 'flat'
    }, {
        id: 'mb_aquarium',
        name: 'Akuarium Bercahaya',
        emoji: '🐠'
    }, {
        id: 'mb_ledcube',
        name: 'Kiub LED Pelangi',
        emoji: '🧊'
    }, {
        id: 'mb_throne',
        name: 'Kerusi Takhta Emas',
        emoji: '👑'
    }, {
        id: 'mb_lavalamp',
        name: 'Lampu Lava Pelangi',
        emoji: '🌋'
    }, {
        id: 'mb_starproj',
        name: 'Projektor Bintang',
        emoji: '✨'
    }, ];
    const KINDS = ['costume', 'pants', 'shoes', 'glasses'];
    const KEY = {
        costume: 'mbC',
        pants: 'mbP',
        shoes: 'mbS',
        glasses: 'mbG'
    };
    // the appearance field each kind is worn in
    // prize skus: mb_costume_3, mb_glasses_10, mb_deco_mb_disco …
    const prizeSku = (kind, id) => kind === 'deco' ? 'mbd_' + id : `mbs_${kind}_${id}`;
    const BOXES = {
        style: {
            sku: 'mbox_style',
            name: 'Kotak Misteri · Gaya Berkilau',
            price: 8.90,
            prizes: KINDS.flatMap(k => STYLE[k].map(it => prizeSku(k, it.id)))
        },
        deco: {
            sku: 'mbox_deco',
            name: 'Kotak Misteri · Deko Berkilau',
            price: 8.90,
            prizes: DECO.map(d => prizeSku('deco', d.id))
        },
    };
    const info = sku => {
        let m = /^mbs_(costume|pants|shoes|glasses)_(\d+)$/.exec(sku || '');
        if (m) {
            const it = STYLE[m[1]].find(q => q.id === +m[2]);
            return it && Object.assign({
                sku,
                box: 'style',
                kind: m[1],
                key: KEY[m[1]]
            }, it);
        }
        m = /^mbd_(mb_[a-z]+)$/.exec(sku || '');
        if (m) {
            const d = DECO.find(q => q.id === m[1]);
            return d && Object.assign({}, d, {
                sku,
                box: 'deco',
                kind: 'deco',
                place: d.kind || ''
            });
        }
        // (place: 'flat' for the rug; kind is always 'deco')
        return null;
    }
    ;
    // a limited event: 30 days from the launch (18 Nov 2026) · on sale until 19 Dec 2026, 12 AM Malaysia time (server/shop.js refuses later buys)
    const ENDS = '2026-12-18T16:00:00Z';
    const M = {
        ENDS,
        STYLE,
        DECO,
        KINDS,
        KEY,
        BOXES,
        prizeSku,
        info,
        KIND_NAME: {
            costume: 'Kostum',
            pants: 'Seluar',
            shoes: 'Kasut',
            glasses: 'Cermin mata',
            deco: 'Deko rumah'
        }
    };
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = M;
        return;
    }

    // ---------------------------------------------------------------- the game side: how the prizes look
    const MGC = (root.MGC = root.MGC || {});
    MGC.MYSTERY = M;
    const texCache = {}
      , matCache = {}
      , shiny = [];
    // a seamless 128×128 shiny print for each motif; the print slowly drifts (M.tick) so it shimmers
    function tex(kind, it) {
        const key = kind + it.id;
        if (texCache[key])
            return texCache[key];
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const x = c.getContext('2d');
        const [a,b,d] = it.cols;
        let s = it.id * 977 + kind.length * 131;
        const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
        const wrap = fn => {
            for (const ox of [-128, 0, 128])
                for (const oy of [-128, 0, 128])
                    fn(ox, oy);
        }
        ;
        x.fillStyle = a;
        x.fillRect(0, 0, 128, 128);
        const m = it.motif;
        if (m === 'stars') {
            const g = x.createLinearGradient(0, 0, 128, 128);
            g.addColorStop(0, a);
            g.addColorStop(0.5, b);
            g.addColorStop(1, a);
            x.fillStyle = g;
            x.fillRect(0, 0, 128, 128);
            for (let k = 0; k < 70; k++) {
                const px = r() * 128
                  , py = r() * 128
                  , z = r() < 0.12 ? 2.4 : 0.9;
                x.fillStyle = k % 9 ? d : '#ffd3ff';
                x.globalAlpha = 0.5 + r() * 0.5;
                x.beginPath();
                x.arc(px, py, z, 0, 7);
                x.fill();
                if (z > 2) {
                    x.fillRect(px - 5, py - 0.6, 10, 1.2);
                    x.fillRect(px - 0.6, py - 5, 1.2, 10);
                }
            }
            x.globalAlpha = 1;
        } else if (m === 'holo') {
            for (let k = -128; k < 256; k += 4) {
                const t = ((k + 128) / 384) * 3;
                const cs = [a, b, d];
                x.strokeStyle = cs[Math.floor(t) % 3];
                x.lineWidth = 5;
                x.globalAlpha = 0.85;
                x.beginPath();
                x.moveTo(k, 0);
                x.lineTo(k + 128, 128);
                x.stroke();
            }
            x.globalAlpha = 0.35;
            x.fillStyle = '#ffffff';
            for (let k = 0; k < 40; k++)
                x.fillRect(r() * 128, r() * 128, 2, 2);
            x.globalAlpha = 1;
        } else if (m === 'sequin') {
            for (let yy = 0; yy < 128; yy += 10)
                for (let xx = (yy / 10) % 2 ? 5 : 0; xx < 133; xx += 10) {
                    const g = x.createRadialGradient(xx - 2, yy - 2, 0.5, xx, yy, 6);
                    g.addColorStop(0, b);
                    g.addColorStop(0.6, a);
                    g.addColorStop(1, d);
                    x.fillStyle = g;
                    x.beginPath();
                    x.arc(xx % 128, yy, 5.6, 0, 7);
                    x.fill();
                }
        } else if (m === 'mosaic') {
            for (let yy = 0; yy < 128; yy += 16)
                for (let xx = 0; xx < 128; xx += 16) {
                    x.fillStyle = [a, b, d, a][Math.floor(r() * 4)];
                    x.fillRect(xx + 1, yy + 1, 14, 14);
                    if (r() < 0.25) {
                        x.fillStyle = '#ffffff';
                        x.fillRect(xx + 3, yy + 3, 4, 4);
                    }
                }
        } else if (m === 'stripes') {
            x.strokeStyle = b;
            x.lineWidth = 7;
            x.lineCap = 'round';
            for (let yy = -8; yy < 140; yy += 22) {
                x.beginPath();
                for (let xx = 0; xx <= 128; xx += 8)
                    x.lineTo(xx, yy + Math.sin(xx / 20.37) * 7);
                x.stroke();
            }
            x.strokeStyle = d;
            x.lineWidth = 2;
            for (let yy = 3; yy < 140; yy += 22) {
                x.beginPath();
                for (let xx = 0; xx <= 128; xx += 8)
                    x.lineTo(xx, yy + Math.sin(xx / 20.37) * 7);
                x.stroke();
            }
        } else if (m === 'glitter') {
            const g = x.createLinearGradient(0, 0, 128, 0);
            g.addColorStop(0, a);
            g.addColorStop(0.5, '#fff8f0');
            g.addColorStop(1, a);
            x.fillStyle = a;
            x.fillRect(0, 0, 128, 128);
            x.globalAlpha = 0.45;
            x.fillStyle = g;
            x.fillRect(0, 0, 128, 128);
            x.globalAlpha = 1;
            const cs = ['#ff4f6d', '#ffcf3a', '#4fd1ff', '#7dff2f', '#b07cff', b, d];
            for (let k = 0; k < 420; k++) {
                x.fillStyle = cs[k % cs.length];
                x.fillRect(r() * 128, r() * 128, 1.8, 1.8);
            }
        } else if (m === 'cracks') {
            x.lineCap = 'round';
            for (let k = 0; k < 14; k++) {
                let px = r() * 128
                  , py = r() * 128;
                x.strokeStyle = k % 3 ? b : d;
                x.lineWidth = 2 + r() * 2.5;
                x.shadowColor = b;
                x.shadowBlur = 6;
                x.beginPath();
                x.moveTo(px, py);
                for (let q = 0; q < 6; q++) {
                    px += r() * 24 - 12;
                    py += r() * 24 - 12;
                    x.lineTo(px, py);
                }
                x.stroke();
            }
            x.shadowBlur = 0;
        } else if (m === 'waves') {
            for (let k = 0; k < 6; k++) {
                x.strokeStyle = k % 2 ? b : d;
                x.globalAlpha = 0.75;
                x.lineWidth = 9;
                x.beginPath();
                for (let xx = 0; xx <= 128; xx += 4)
                    x.lineTo(xx, 10 + k * 22 + Math.sin((xx / 128) * Math.PI * 2 + k) * 8);
                x.stroke();
            }
            x.globalAlpha = 1;
        } else if (m === 'facets') {
            for (let yy = 0; yy < 128; yy += 32)
                for (let xx = 0; xx < 128; xx += 32)
                    for (let t = 0; t < 4; t++) {
                        x.fillStyle = [a, b, d, a][(t + Math.floor(r() * 4)) % 4];
                        x.beginPath();
                        x.moveTo(xx + 16, yy + 16);
                        const P = [[xx, yy], [xx + 32, yy], [xx + 32, yy + 32], [xx, yy + 32]];
                        x.lineTo(...P[t]);
                        x.lineTo(...P[(t + 1) % 4]);
                        x.fill();
                    }
            x.fillStyle = '#ffffff';
            for (let k = 0; k < 12; k++) {
                const px = r() * 128
                  , py = r() * 128;
                x.fillRect(px - 3, py - 0.5, 6, 1);
                x.fillRect(px - 0.5, py - 3, 1, 6);
            }
        } else if (m === 'grid') {
            x.strokeStyle = b;
            x.lineWidth = 1.6;
            x.shadowColor = b;
            x.shadowBlur = 5;
            for (let k = 0; k <= 128; k += 16) {
                x.beginPath();
                x.moveTo(k, 0);
                x.lineTo(k, 128);
                x.moveTo(0, k);
                x.lineTo(128, k);
                x.stroke();
            }
            x.shadowBlur = 0;
            x.fillStyle = d;
            for (let k = 0; k < 10; k++)
                x.fillRect(Math.floor(r() * 8) * 16 + 2, Math.floor(r() * 8) * 16 + 2, 12, 12);
        } else if (m === 'leopard') {
            for (let k = 0; k < 26; k++) {
                const px = r() * 128
                  , py = r() * 128;
                wrap( (ox, oy) => {
                    x.fillStyle = b;
                    x.beginPath();
                    x.ellipse(px + ox, py + oy, 7, 5, r() * 3, 0, 7);
                    x.fill();
                    x.fillStyle = a;
                    x.beginPath();
                    x.arc(px + ox, py + oy, 2.5, 0, 7);
                    x.fill();
                }
                );
            }
            x.fillStyle = d;
            for (let k = 0; k < 160; k++)
                x.fillRect(r() * 128, r() * 128, 1.5, 1.5);
        } else {
            const g = x.createLinearGradient(0, 0, 0, 128);
            g.addColorStop(0, b);
            g.addColorStop(0.35, a);
            g.addColorStop(0.65, d);
            g.addColorStop(1, a);
            x.fillStyle = g;
            x.fillRect(0, 0, 128, 128);
            x.fillStyle = 'rgba(255,255,255,.55)';
            for (let k = 0; k < 30; k++)
                x.fillRect(r() * 128, r() * 128, 2, 2);
        }
        const t = new THREE.CanvasTexture(c);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(1.5, 1.5);
        t.userData = Object.assign(t.userData || {}, {
            shared: true
        });
        // (three r128 textures have no userData of their own)
        texCache[key] = t;
        shiny.push(t);
        return t;
    }
    // the material for a prize: its print, glowing a little (emissive) so it shines even in the shade and at night
    M.mat = (kind, id) => {
        const it = (STYLE[kind] || []).find(q => q.id === +id);
        if (!it)
            return null;
        const key = kind + id;
        if (matCache[key])
            return matCache[key];
        const t = tex(kind, it)
          , U = MGC.util;
        const m = new THREE.MeshToonMaterial({
            color: '#ffffff',
            map: t,
            emissive: new THREE.Color(it.glow),
            emissiveIntensity: 0.22,
            emissiveMap: t,
            gradientMap: U && U.grad
        });
        m.userData.shared = true;
        matCache[key] = m;
        return m;
    }
    ;
    M.hex = (kind, id) => {
        const it = (STYLE[kind] || []).find(q => q.id === +id);
        return it ? it.cols[0] : null;
    }
    ;
    // the shimmer: every shiny print drifts a little (one shared clock, so it costs nothing per character)
    let lastT = 0;
    M.tick = now => {
        if (now - lastT < 50)
            return;
        lastT = now;
        const o = (now / 9000) % 1;
        for (const t of shiny) {
            t.offset.x = o;
            t.offset.y = o * 0.5;
        }
    }
    ;
    // the 10 mystery glasses (built on the head like the normal ones)
    M.glasses = (id, head, eyeY, eyeZ) => {
        const it = STYLE.glasses.find(q => q.id === +id);
        if (!it || !head)
            return false;
        const U = MGC.util
          , [c0,c1] = it.cols
          , glow = (c, k=0.55) => U.M(c, {
            emissive: new THREE.Color(c),
            emissiveIntensity: k
        });
        const fr = glow(c0, 0.45)
          , lens = new THREE.MeshToonMaterial({
            color: c1,
            transparent: true,
            opacity: 0.82,
            emissive: new THREE.Color(it.glow),
            emissiveIntensity: 0.4,
            gradientMap: U.grad
        });
        const add = (geo, mat, x, y, z, rz=0) => {
            const m = new THREE.Mesh(geo,mat);
            m.position.set(x, y, z);
            m.rotation.z = rz;
            head.add(m);
            return m;
        }
        ;
        const zz = eyeZ + 0.045
          , bridge = () => add(U.roundedBox(0.1, 0.022, 0.02, 0.008), fr, 0, eyeY + 0.025, zz + 0.005);
        const shape = pts => {
            const s = new THREE.Shape();
            pts.forEach( ([px,py], i) => i ? s.lineTo(px, py) : s.moveTo(px, py));
            return new THREE.ShapeGeometry(s);
        }
        ;
        const m = it.motif;
        for (const sx of [-1, 1]) {
            const cx = sx * 0.14;
            if (m === 'heart') {
                const s = new THREE.Shape();
                s.moveTo(0, -0.07);
                s.bezierCurveTo(-0.11, 0, -0.09, 0.09, 0, 0.04);
                s.bezierCurveTo(0.09, 0.09, 0.11, 0, 0, -0.07);
                add(new THREE.ShapeGeometry(s), lens, cx, eyeY, zz);
                add(new THREE.TorusGeometry(0.075,0.01,5,18), fr, cx, eyeY + 0.005, zz - 0.003).scale.set(1, 0.85, 1);
            } else if (m === 'star') {
                const P = [];
                for (let k = 0; k < 10; k++) {
                    const a = Math.PI / 2 + k * Math.PI / 5
                      , rr = k % 2 ? 0.04 : 0.095;
                    P.push([Math.cos(a) * rr, Math.sin(a) * rr]);
                }
                add(shape(P), glow(c0, 0.6), cx, eyeY, zz);
                add(new THREE.CircleGeometry(0.035,12), lens, cx, eyeY, zz + 0.002);
            } else if (m === 'aviator') {
                const l = add(U.sphereGeo(0.085, 12), lens, cx, eyeY - 0.01, zz - 0.02);
                l.scale.set(1.05, 0.9, 0.25);
                add(new THREE.TorusGeometry(0.085,0.009,5,18), fr, cx, eyeY - 0.01, zz).scale.set(1.05, 0.9, 1);
            } else if (m === 'round' || m === 'galaxy') {
                add(new THREE.CircleGeometry(0.085,18), m === 'galaxy' ? (M.mat('costume', 1) || lens) : lens, cx, eyeY, zz - 0.002);
                add(new THREE.TorusGeometry(0.088,0.014,6,20), m === 'round' ? (M.mat('costume', 2) || fr) : fr, cx, eyeY, zz);
            } else if (m === 'cateye') {
                add(shape([[-0.09, -0.04], [0.06, -0.05], [0.1, 0.06], [-0.07, 0.04]].map( ([px,py]) => [px * sx, py])), lens, cx, eyeY, zz);
                add(shape([[0.05, 0.02], [0.13, 0.09], [0.08, 0.06]].map( ([px,py]) => [px * sx, py])), glow('#ffffff', 0.7), cx, eyeY, zz + 0.002);
                for (let k = 0; k < 3; k++)
                    add(U.sphereGeo(0.012, 6), glow('#bfefff', 0.9), cx + sx * (0.02 + k * 0.03), eyeY + 0.05, zz + 0.004);
            } else if (m === 'flame') {
                add(shape([[-0.09, -0.05], [0.09, -0.05], [0.08, 0.02], [0.05, 0.09], [0.02, 0.03], [-0.02, 0.1], [-0.05, 0.03], [-0.08, 0.07]]), glow(c0, 0.6), cx, eyeY, zz);
                add(new THREE.CircleGeometry(0.045,12), lens, cx, eyeY - 0.01, zz + 0.002);
            } else if (m === 'pixel') {
                for (let q = 0; q < 6; q++)
                    for (let w = 0; w < 3; w++)
                        if (!(w === 2 && (q === 0 || q === 5)))
                            add(new THREE.BoxGeometry(0.03,0.03,0.02), w === 0 && q > 1 && q < 4 ? U.M('#ffffff') : U.M(c0), cx - 0.075 + q * 0.03, eyeY + 0.03 - w * 0.03, zz);
            }
            if (m === 'visor' || m === 'led')
                break;
        }
        if (m === 'visor' || m === 'led') {
            add(U.roundedBox(0.46, m === 'led' ? 0.05 : 0.11, 0.04, 0.02), m === 'led' ? U.M('#1b1f2a') : lens, 0, eyeY, zz);
            if (m === 'led')
                add(U.roundedBox(0.4, 0.016, 0.01, 0.006), glow(c0, 1.2), 0, eyeY, zz + 0.022);
            else
                add(U.roundedBox(0.48, 0.02, 0.05, 0.01), glow(c0, 0.8), 0, eyeY + 0.06, zz);
        } else if (m !== 'pixel')
            bridge();
        else
            add(new THREE.BoxGeometry(0.1,0.03,0.02), U.M(c0), 0, eyeY + 0.03, zz);
        return true;
    }
    ;
    // the 10 mystery deco pieces, built into a furniture group (js/interior.js furnitureSet)
    M.buildDeco = (id, g) => {
        const U = MGC.util
          , glow = (c, k=0.6) => U.M(c, {
            emissive: new THREE.Color(c),
            emissiveIntensity: k
        });
        const bx = (w, h, d, x, y, z, mat) => U.mesh(U.roundedBox(w, h, d, Math.min(w, h, d) * 0.18), typeof mat === 'string' ? U.M(mat) : mat, x, y, z, g);
        const cy = (rt, rb, h, x, y, z, mat, seg=16) => U.mesh(U.cylGeo(rt, rb, h, seg), typeof mat === 'string' ? U.M(mat) : mat, x, y, z, g);
        const sp = (r, x, y, z, mat, seg=14) => U.mesh(U.sphereGeo(r, seg), typeof mat === 'string' ? U.M(mat) : mat, x, y, z, g);
        const silver = M.mat('costume', 4)
          , gold = M.mat('pants', 1)
          , galaxy = M.mat('costume', 1)
          , holo = M.mat('costume', 2)
          , ice = M.mat('costume', 9);
        if (id === 'mb_disco') {
            cy(0.22, 0.26, 0.05, 0, 0.025, 0, '#2c2620');
            cy(0.03, 0.03, 1.3, 0, 0.68, 0, '#9aa3ad', 8);
            const b = sp(0.3, 0, 1.62, 0, silver, 18);
            g.userData.spin = b;
            for (let k = 0; k < 6; k++) {
                const s = sp(0.03, Math.cos(k) * 0.32, 1.62 + Math.sin(k * 2) * 0.2, Math.sin(k) * 0.32, glow(['#ff4fa8', '#2ff3ff', '#ffcf3a'][k % 3], 1.2), 6);
                s.userData.sparkle = k;
            }
        } else if (id === 'mb_neonheart') {
            bx(0.9, 0.8, 0.05, 0, 1.5, 0, '#1b1f2a');
            const s = new THREE.Shape();
            s.moveTo(0, -0.28);
            s.bezierCurveTo(-0.45, 0.02, -0.34, 0.36, 0, 0.16);
            s.bezierCurveTo(0.34, 0.36, 0.45, 0.02, 0, -0.28);
            const h = new THREE.Mesh(new THREE.ShapeGeometry(s),glow('#ff3fa4', 1.1));
            h.position.set(0, 1.48, 0.03);
            g.add(h);
            g.userData.neon = h;
        } else if (id === 'mb_chandelier') {
            cy(0.2, 0.24, 0.05, 0, 0.025, 0, gold);
            cy(0.025, 0.025, 1.4, 0, 0.72, 0, gold, 8);
            cy(0.32, 0.12, 0.18, 0, 1.45, 0, gold);
            for (let k = 0; k < 10; k++) {
                const a = k / 10 * Math.PI * 2;
                const c = U.mesh(new THREE.OctahedronGeometry(0.05), ice, Math.cos(a) * 0.3, 1.3 - (k % 2) * 0.08, Math.sin(a) * 0.3, g);
                c.scale.set(0.7, 1.4, 0.7);
            }
            sp(0.09, 0, 1.58, 0, glow('#fff3c4', 1.2));
        } else if (id === 'mb_goldcat') {
            bx(0.5, 0.12, 0.4, 0, 0.06, 0, '#b3121b');
            sp(0.2, 0, 0.32, 0, gold);
            sp(0.16, 0, 0.6, 0.02, gold);
            for (const s of [-1, 1])
                U.mesh(new THREE.ConeGeometry(0.05,0.1,6), gold, s * 0.09, 0.75, 0.02, g);
            const arm = cy(0.04, 0.04, 0.2, 0.17, 0.62, 0.05, gold, 8);
            g.userData.wave = arm;
            sp(0.03, -0.06, 0.62, 0.15, '#2c2620', 6);
            sp(0.03, 0.06, 0.62, 0.15, '#2c2620', 6);
            cy(0.07, 0.07, 0.02, 0, 0.4, 0.19, glow('#ffcf3a', 0.8), 14).rotation.x = Math.PI / 2;
        } else if (id === 'mb_galaxyrug') {
            cy(1.0, 1.0, 0.02, 0, 0.01, 0, galaxy, 32);
            cy(1.03, 1.03, 0.015, 0, 0.008, 0, glow('#7a5cff', 0.8), 32);
        } else if (id === 'mb_aquarium') {
            bx(1.0, 0.5, 0.45, 0, 0.25, 0, '#2c2620');
            const w = new THREE.Mesh(new THREE.BoxGeometry(0.94,0.55,0.4),new THREE.MeshToonMaterial({
                color: '#4fd1ff',
                transparent: true,
                opacity: 0.45,
                emissive: new THREE.Color('#2fb8ff'),
                emissiveIntensity: 0.6,
                gradientMap: U.grad
            }));
            w.position.set(0, 0.78, 0);
            g.add(w);
            const fish = [];
            for (let k = 0; k < 4; k++) {
                const f = sp(0.045, -0.3 + k * 0.2, 0.7 + (k % 2) * 0.12, 0, glow(['#ff6a00', '#ffcf3a', '#ff3fa4', '#7dff2f'][k], 0.9), 8);
                f.scale.set(1.6, 1, 0.6);
                fish.push(f);
            }
            g.userData.fish = fish;
            bx(1.0, 0.04, 0.45, 0, 1.07, 0, '#2c2620');
        } else if (id === 'mb_ledcube') {
            bx(0.12, 0.04, 0.12, 0, 0.02, 0, '#2c2620');
            const c = U.mesh(U.roundedBox(0.4, 0.4, 0.4, 0.06), holo, 0, 0.26, 0, g);
            c.material = new THREE.MeshToonMaterial({
                map: holo.map,
                emissive: new THREE.Color('#ffffff'),
                emissiveMap: holo.map,
                emissiveIntensity: 0.5,
                gradientMap: U.grad
            });
            g.userData.spin2 = c;
        } else if (id === 'mb_throne') {
            bx(0.8, 0.4, 0.7, 0, 0.2, 0, gold);
            bx(0.66, 0.12, 0.6, 0, 0.46, 0.02, '#b3121b');
            bx(0.8, 1.2, 0.14, 0, 0.9, -0.3, gold);
            bx(0.6, 0.9, 0.06, 0, 0.92, -0.22, '#b3121b');
            for (const s of [-1, 1]) {
                bx(0.12, 0.3, 0.6, s * 0.4, 0.6, 0, gold);
                sp(0.07, s * 0.4, 1.55, -0.3, glow('#ff2f4f', 0.9), 8);
            }
            for (let k = 0; k < 3; k++)
                U.mesh(new THREE.ConeGeometry(0.06,0.16,6), gold, -0.25 + k * 0.25, 1.58, -0.3, g);
        } else if (id === 'mb_lavalamp') {
            cy(0.12, 0.16, 0.18, 0, 0.09, 0, silver);
            const glass = new THREE.Mesh(U.cylGeo(0.07, 0.11, 0.5, 16),new THREE.MeshToonMaterial({
                color: '#ff9bd8',
                transparent: true,
                opacity: 0.55,
                emissive: new THREE.Color('#ff3fa4'),
                emissiveIntensity: 0.7,
                gradientMap: U.grad
            }));
            glass.position.set(0, 0.43, 0);
            g.add(glass);
            const blobs = [];
            for (let k = 0; k < 4; k++)
                blobs.push(sp(0.04 + k * 0.006, 0, 0.3 + k * 0.1, 0, glow(['#ffcf3a', '#ff6a00', '#2ff3ff', '#7dff2f'][k], 1.0), 8));
            g.userData.blobs = blobs;
            cy(0.06, 0.08, 0.08, 0, 0.72, 0, silver);
        } else if (id === 'mb_starproj') {
            cy(0.18, 0.2, 0.08, 0, 0.04, 0, '#1b1f2a');
            const d = sp(0.17, 0, 0.18, 0, galaxy, 14);
            d.scale.y = 0.85;
            g.userData.spin2 = d;
            const stars = [];
            for (let k = 0; k < 14; k++) {
                const a = k * 2.4
                  , rr = 0.24 + (k % 4) * 0.07;
                const s = sp(0.022, Math.cos(a) * rr, 0.4 + (k % 5) * 0.09, Math.sin(a) * rr, glow(['#ffffff', '#ffd3ff', '#bfefff'][k % 3], 1.3), 5);
                s.userData.sparkle = k;
                stars.push(s);
            }
        }
    }
    ;
    // little moves for the deco pieces (the house calls this every frame for the ones that are out)
    M.animDeco = (g, t) => {
        const u = g.userData;
        if (u.spin)
            u.spin.rotation.y = t * 1.2;
        if (u.spin2)
            u.spin2.rotation.y = t * 0.8;
        if (u.wave)
            u.wave.rotation.z = -0.4 + Math.sin(t * 4) * 0.4;
        if (u.neon)
            u.neon.visible = Math.sin(t * 6) > -0.9;
        if (u.fish)
            u.fish.forEach( (f, k) => {
                f.position.x = Math.sin(t * 0.8 + k * 1.7) * 0.35;
                f.rotation.y = Math.cos(t * 0.8 + k * 1.7) > 0 ? 0 : Math.PI;
            }
            );
        if (u.blobs)
            u.blobs.forEach( (b, k) => {
                b.position.y = 0.3 + ((t * 0.08 + k * 0.25) % 1) * 0.36;
            }
            );
        g.children.forEach(c => {
            if (c.userData.sparkle !== undefined)
                c.scale.setScalar(0.6 + Math.abs(Math.sin(t * 3 + c.userData.sparkle)) * 0.8);
        }
        );
        M.tick(performance.now());
    }
    ;
}
)(typeof window !== 'undefined' ? window : this);
