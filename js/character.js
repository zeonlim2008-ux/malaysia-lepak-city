// Chibi villager built from simple parts. Faces +z. Height ~1.75 units at "Regular".
(function() {
    const MGC = (window.MGC = window.MGC || {});
    const U = MGC.util;

    MGC.OPTIONS = {
        gender: ['Boy', 'Girl'],
        skin: ['#ffe6d0', '#f6d0aa', '#e9b88e', '#d49a6a', '#b9814f', '#9a6640', '#7a4e30', '#5c3a24'],
        hairColor: ['#1f1a17', '#4a2f22', '#8a5a35', '#d9a443', '#c2504a', '#5b6fd6', '#e9e4dc', '#8a8f99'],
        hairStyle: ['Short', 'Spiky', 'Long', 'Bun', 'Bald', 'Curly', 'Ponytail', 'Mohawk', 'Braid', 'Side part'],
        eyes: ['Dots', 'Sparkly', 'Happy', 'Sleepy'],
        brows: ['Normal', 'Thick', 'Fierce', 'Worried'],
        mouth: ['Smile', 'Grin', 'Flat', 'Ooh'],
        facialHair: ['None', 'Misai', 'Beard', 'Goatee'],
        body: ['Slim', 'Regular', 'Chubby'],
        height: ['Short', 'Regular', 'Tall'],
        glasses: ['None', 'Spectacles', 'Shades'],
        headwear: ['None', 'Songkok', 'Cap', 'Cap (backwards)', 'Straw hat', 'Tudung', 'Helmet', 'Kopiah', 'Tudung bawal', 'Shawl', 'Bucket hat'],
        // order kept stable so older saves still load
        shirtStyle: ['T-shirt', 'Baju Melayu', 'Hoodie', 'Kemeja', 'Baju Kurung', 'Saree', 'Cheongsam', 'Batik shirt', 'Jersey', 'Kurta', 'Samfu', 'Kebaya', 'Salwar kameez', 'Tang jacket', 'Happi coat', 'Samurai haori', 'Hanbok'],
        // 14+: ✨ shop outfits (see MGC.PREMIUM)
        // fabric print on the main colour (Batik shirts are always batik)
        pattern: ['Plain', 'Batik', 'Songket', 'Floral', 'Checks', 'Paisley'],
        // what goes below a shirt-and-trousers outfit
        bottom: ['Trousers', 'Jeans', 'Shorts', 'Kain pelikat', 'Veshti'],
        shoeStyle: ['Sneakers', 'Selipar', 'Capal', 'Heels', 'Leather shoes'],
        acc: ['None', 'Jasmine flowers', 'Bindi', 'Watch', 'Gold bangles', 'Necklace', 'Gold chain', 'Gold ring', 'Gold earrings'],
        // 7+: sold at the kedai emas   // 6+: ✨ shop items (see MGC.PREMIUM)
        shirt: ['#ffffff', '#e0473a', '#3fa66a', '#3d7fd1', '#ffd34d', '#f2a0b5', '#2c2620', '#8e6cc7', '#1f6f78', '#f08a3c', '#d4af37', '#c9d1db', '#ff3fa4'],
        // 10+: ✨ shop colours
        pants: ['#2e4a72', '#2c2620', '#c9b38a', '#7a7f87', '#3fa66a', '#b03a5b', '#e6b422'],
        shoes: ['#ffffff', '#2c2620', '#e0473a', '#ffd34d', '#8a5a35'],
    };

    // ✨ Kedai Lepak items: which option index belongs to which shop sku (locked in the creator / wardrobe until owned)
    MGC.PREMIUM = {
        shirtStyle: {
            14: 'bundle_outfit_launch',
            15: 'bundle_outfit_launch',
            16: 'bundle_outfit_launch'
        }
    };
    MGC.FREE_LEN = {
        shirt: 13,
        acc: 7,
        shirtStyle: 14
    };
    // random looks (NPCs, Randomise) only use the free part of each list
    MGC.defaultAppearance = () => ({
        name: 'Abang Kacak',
        skin: 3,
        hairColor: 0,
        hairStyle: 0,
        eyes: 0,
        brows: 0,
        mouth: 0,
        facialHair: 0,
        body: 1,
        height: 1,
        glasses: 0,
        headwear: 0,
        shirt: 2,
        shirtStyle: 0,
        pants: 0,
        shoes: 0,
        gender: 0,
        pattern: 0,
        bottom: 0,
        shoeStyle: 0,
        acc: 0,
    });

    const BLACK = '#2c2620'
      , GOLD = '#e6b422';
    // Fabric prints drawn once per (print, colour) on a small canvas and shared by every character wearing them.
    // cached materials / textures shared by many characters: kept when a remote player's model is freed (js/net.js freeObj)
    const keep = m => {
        m.userData.shared = true;
        if (m.map && m.map.userData)
            m.map.userData.shared = true;
        return m;
    }
    ;
    const fabCache = {};
    function fabric(base, pat) {
        const key = pat + base;
        if (fabCache[key])
            return fabCache[key];
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const x = c.getContext('2d');
        const col = new THREE.Color(base)
          , lum = col.r * 0.3 + col.g * 0.59 + col.b * 0.11;
        const dark = shade(base, 0.62)
          , light = '#' + col.clone().lerp(new THREE.Color('#ffffff'), 0.55).getHexString();
        const ink = lum > 0.75 ? shade(base, 0.45) : light;
        x.fillStyle = base;
        x.fillRect(0, 0, 128, 128);
        const flower = (fx, fy, r, petal, mid) => {
            x.fillStyle = petal;
            for (let k = 0; k < 5; k++) {
                const a = k * 1.2566;
                x.beginPath();
                x.arc(fx + Math.cos(a) * r, fy + Math.sin(a) * r, r * 0.75, 0, 7);
                x.fill();
            }
            x.fillStyle = mid;
            x.beginPath();
            x.arc(fx, fy, r * 0.6, 0, 7);
            x.fill();
        }
        ;
        if (pat === 'Batik') {
            // parang-style diagonal waves with bunga (flower) motifs between them
            x.strokeStyle = dark;
            x.lineWidth = 6;
            for (let o = -128; o < 256; o += 42) {
                x.beginPath();
                for (let t = 0; t <= 128; t += 4) {
                    const px = o + t
                      , py = t + Math.sin(t / 9) * 6;
                    t ? x.lineTo(px, py) : x.moveTo(px, py);
                }
                x.stroke();
            }
            x.strokeStyle = ink;
            x.lineWidth = 2;
            for (let o = -128; o < 256; o += 42) {
                x.beginPath();
                for (let t = 0; t <= 128; t += 4) {
                    const px = o + t + 8
                      , py = t + Math.sin(t / 9) * 6;
                    t ? x.lineTo(px, py) : x.moveTo(px, py);
                }
                x.stroke();
            }
            for (const [fx,fy] of [[30, 98], [72, 56], [114, 14], [100, 110], [8, 50]])
                flower(fx, fy, 6, ink, GOLD);
        } else if (pat === 'Songket') {
            // gold thread woven in a diamond lattice with little stars
            x.strokeStyle = GOLD;
            x.lineWidth = 2.5;
            for (let o = -128; o <= 256; o += 32) {
                x.beginPath();
                x.moveTo(o, 0);
                x.lineTo(o + 128, 128);
                x.stroke();
                x.beginPath();
                x.moveTo(o, 128);
                x.lineTo(o + 128, 0);
                x.stroke();
            }
            x.fillStyle = GOLD;
            for (let gx = 0; gx < 128; gx += 32)
                for (let gy = 0; gy < 128; gy += 32) {
                    x.beginPath();
                    x.moveTo(gx + 16, gy + 9);
                    x.lineTo(gx + 23, gy + 16);
                    x.lineTo(gx + 16, gy + 23);
                    x.lineTo(gx + 9, gy + 16);
                    x.fill();
                }
            x.fillStyle = '#fff3c4';
            for (let gx = 0; gx < 128; gx += 32)
                for (let gy = 0; gy < 128; gy += 32)
                    x.fillRect(gx + 15, gy + 15, 2, 2);
        } else if (pat === 'Floral') {
            const petals = lum > 0.7 ? ['#e0473a', '#f2a0b5', '#3d7fd1'] : ['#ffffff', '#ffd34d', '#f2a0b5'];
            [[18, 20], [64, 34], [108, 14], [40, 72], [92, 80], [16, 112], [70, 116], [120, 56]].forEach( ([fx,fy], i) => {
                flower(fx, fy, 7, petals[i % 3], i % 2 ? '#ffd34d' : '#e6b422');
                x.fillStyle = '#3fa66a';
                x.beginPath();
                x.ellipse(fx + 10, fy + 8, 6, 3, 0.6, 0, 7);
                x.fill();
            }
            );
        } else if (pat === 'Checks') {
            // kain pelikat: wide and thin bands crossing (tartan)
            x.globalAlpha = 0.45;
            for (const [w,o,cc] of [[22, 0, dark], [6, 34, light], [22, 64, dark], [6, 98, light]]) {
                x.fillStyle = cc;
                x.fillRect(0, o, 128, w);
                x.fillRect(o, 0, w, 128);
            }
            x.globalAlpha = 1;
            x.fillStyle = dark;
            for (const o of [26, 90]) {
                x.fillRect(0, o, 128, 2);
                x.fillRect(o, 0, 2, 128);
            }
        } else if (pat === 'Paisley') {
            const drop = (px, py, s, rot) => {
                x.save();
                x.translate(px, py);
                x.rotate(rot);
                x.scale(s, s);
                x.beginPath();
                x.moveTo(0, -12);
                x.bezierCurveTo(12, -12, 12, 10, 0, 12);
                x.bezierCurveTo(-10, 10, -8, -2, 0, -2);
                x.bezierCurveTo(4, -2, 4, -10, 0, -12);
                x.fill();
                x.restore();
            }
            ;
            x.fillStyle = GOLD;
            [[22, 26, 1.1, 0.5], [86, 30, 1, -0.4], [52, 80, 1.2, 2.4], [112, 98, 0.9, 1], [10, 104, 0.8, -1]].forEach(a => drop(...a));
            x.fillStyle = ink;
            [[22, 26, 0.5, 0.5], [86, 30, 0.45, -0.4], [52, 80, 0.55, 2.4]].forEach(a => drop(...a));
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2, 2);
        return (fabCache[key] = keep(new THREE.MeshToonMaterial({
            color: '#ffffff',
            map: tex,
            gradientMap: U.grad
        })));
    }
    MGC.fabric = fabric;
    // ✨ Gaya Raya Launch Pack prints: seigaiha waves (happi), kamon crest silk (samurai haori), and the hanbok's saekdong rainbow
    function premFabric(base, kind) {
        const key = 'prem:' + kind + base;
        if (fabCache[key])
            return fabCache[key];
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const x = c.getContext('2d');
        const col = new THREE.Color(base)
          , light = '#' + col.clone().lerp(new THREE.Color('#ffffff'), 0.6).getHexString()
          , dark = shade(base, 0.6);
        x.fillStyle = base;
        x.fillRect(0, 0, 128, 128);
        if (kind === 'seigaiha') {
            // overlapping fans of concentric arcs, the classic Japanese wave print
            for (let row = -1; row < 6; row++)
                for (let k = -1; k < 5; k++) {
                    const cx = k * 32 + (row % 2 ? 16 : 0)
                      , cy = row * 16 + 16;
                    for (let r = 16; r > 2; r -= 4) {
                        x.beginPath();
                        x.arc(cx, cy, r, Math.PI, 0);
                        x.fillStyle = (16 - r) % 8 === 0 ? base : light;
                        x.fill();
                        x.strokeStyle = dark;
                        x.lineWidth = 1;
                        x.stroke();
                    }
                }
        } else if (kind === 'silk') {
            // dark silk with a faint woven diamond and small white crests (kamon)
            x.strokeStyle = 'rgba(255,255,255,.07)';
            x.lineWidth = 2;
            for (let o = -128; o <= 256; o += 16) {
                x.beginPath();
                x.moveTo(o, 0);
                x.lineTo(o + 128, 128);
                x.stroke();
                x.beginPath();
                x.moveTo(o, 128);
                x.lineTo(o + 128, 0);
                x.stroke();
            }
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(kind === 'seigaiha' ? 2 : 1, kind === 'seigaiha' ? 2 : 1);
        // ✨ shiny like the 🎁 Kotak Misteri prints: a soft glow in the fabric's own light colour, with glints that drift across it
        return (fabCache[key] = keep(new THREE.MeshToonMaterial({
            color: '#ffffff',
            map: tex,
            gradientMap: U.grad,
            emissive: new THREE.Color(light),
            emissiveMap: premGlint(),
            emissiveIntensity: 0.55
        })));
    }
    // the glints: sparse little stars and a diagonal sheen band on black (only the bright bits glow); one shared texture that slides
    let glintTex = null;
    function premGlint() {
        if (glintTex)
            return glintTex;
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const x = c.getContext('2d');
        x.fillStyle = '#000';
        x.fillRect(0, 0, 128, 128);
        const g = x.createLinearGradient(0, 0, 128, 128);
        g.addColorStop(0.38, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, 'rgba(255,255,255,.55)');
        g.addColorStop(0.62, 'rgba(255,255,255,0)');
        x.fillStyle = g;
        x.fillRect(0, 0, 128, 128);
        let sd = 9;
        const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
        for (let k = 0; k < 26; k++) {
            const px = r() * 128
              , py = r() * 128
              , s2 = 1 + r() * 2.4;
            x.fillStyle = r() < 0.4 ? '#ffe9a0' : '#ffffff';
            x.fillRect(px - s2, py - 0.5, s2 * 2, 1);
            x.fillRect(px - 0.5, py - s2, 1, s2 * 2);
            x.fillRect(px - 1, py - 1, 2, 2);
        }
        glintTex = new THREE.CanvasTexture(c);
        glintTex.wrapS = glintTex.wrapT = THREE.RepeatWrapping;
        glintTex.repeat.set(1.5, 1.5);
        glintTex.userData = {
            shared: true
        };
        return glintTex;
    }
    MGC.premShine = now => {
        if (glintTex) {
            glintTex.offset.x = (now * 0.00006) % 1;
            glintTex.offset.y = (now * 0.00004) % 1;
        }
    }
    ;
    // a crest / kanji drawn on a transparent decal
    const decalCache = {};
    function decal(kind, fg) {
        const key = kind + fg;
        if (decalCache[key])
            return decalCache[key];
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const x = c.getContext('2d');
        if (kind === 'matsuri') {
            x.fillStyle = fg;
            x.beginPath();
            x.arc(64, 64, 58, 0, Math.PI * 2);
            x.fill();
            x.fillStyle = '#ffffff';
            x.font = 'bold 76px serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('祭', 64, 70);
        } else if (kind === 'mon') {
            // a family crest: ring with three leaves
            x.strokeStyle = fg;
            x.lineWidth = 9;
            x.beginPath();
            x.arc(64, 64, 52, 0, Math.PI * 2);
            x.stroke();
            x.fillStyle = fg;
            for (let k = 0; k < 3; k++) {
                x.save();
                x.translate(64, 64);
                x.rotate(k * Math.PI * 2 / 3);
                x.beginPath();
                x.ellipse(0, -22, 13, 24, 0, 0, Math.PI * 2);
                x.fill();
                x.restore();
            }
            x.beginPath();
            x.arc(64, 64, 8, 0, Math.PI * 2);
            x.fill();
        } else if (kind === 'collar') {
            x.fillStyle = fg;
            x.fillRect(0, 0, 128, 128);
            x.fillStyle = '#ffffff';
            x.font = 'bold 30px serif';
            x.textAlign = 'center';
            ['祭', '気', '合'].forEach( (ch, i) => x.fillText(ch, 64, 34 + i * 40));
        }
        const t = new THREE.CanvasTexture(c);
        return (decalCache[key] = keep(new THREE.MeshBasicMaterial({
            map: t,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2
        })));
    }
    const shade = (hex, k) => {
        const c = new THREE.Color(hex);
        c.multiplyScalar(k);
        return '#' + c.getHexString();
    }
    ;

    // Handbags (app.bag): 0 none, 1 monogram tote, 2 stripe shoulder bag, 3 quilted chain mini, 4 pink clutch, 5 bucket bag, 6 backpack
    // (1-6: Lui Vuitong & Gucci-ah only), 7-10 COUCH's own designs, 11-12 CHARLIE & KATE's own designs. Every shop sells its own
    // bags: players found the same "Monogram tote" at COUCH for RM 1,290 and at Lui Vuitong for RM 4,200.
    MGC.BAGS = ['None', 'Monogram tote', 'Stripe shoulder bag', 'Quilted chain mini', 'Pink clutch', 'Bucket bag', 'Logo backpack', 'COUCH Signature tote', 'COUCH Saddle bag', 'COUCH Top-handle satchel', 'COUCH Hobo bag', 'C&K Bow mini bag', 'C&K Woven shoulder bag'];
    MGC.makeBag = function(style, scale=1) {
        const U = MGC.util
          , g = new THREE.Group();
        const gold = U.M('#d9b45a');
        const tex = (bg, draw) => {
            const c = document.createElement('canvas');
            c.width = c.height = 64;
            const x = c.getContext('2d');
            x.fillStyle = bg;
            x.fillRect(0, 0, 64, 64);
            draw(x);
            const t = new THREE.CanvasTexture(c);
            return new THREE.MeshToonMaterial({
                map: t,
                gradientMap: U.grad
            });
        }
        ;
        if (style === 1) {
            // brown monogram tote with tan handles
            const m = tex('#6b4428', x => {
                x.fillStyle = '#c9a26a';
                for (let i = 0; i < 4; i++)
                    for (let j = 0; j < 4; j++) {
                        x.font = 'bold 12px serif';
                        x.fillText((i + j) % 2 ? '✦' : 'LV', 2 + i * 16, 12 + j * 16);
                    }
            }
            );
            U.mesh(new THREE.BoxGeometry(0.3,0.22,0.11), m, 0, -0.11, 0, g);
            for (const dx of [-0.07, 0.07]) {
                const h = U.mesh(new THREE.TorusGeometry(0.06,0.012,6,12,Math.PI), U.M('#c9a26a'), dx, 0, 0, g);
            }
        } else if (style === 2) {
            // green/red/green web stripe shoulder bag
            const m = tex('#e8dcc0', x => {
                x.fillStyle = '#2f6a3a';
                x.fillRect(0, 22, 64, 6);
                x.fillRect(0, 36, 64, 6);
                x.fillStyle = '#b8202a';
                x.fillRect(0, 28, 64, 8);
                x.fillStyle = '#c9a26a';
                x.font = 'bold 14px serif';
                x.fillText('GG', 22, 58);
            }
            );
            U.mesh(U.roundedBox(0.26, 0.2, 0.1, 0.03), m, 0, -0.12, 0, g);
            U.mesh(new THREE.TorusGeometry(0.1,0.01,6,14,Math.PI), U.M('#6b4428'), 0, -0.02, 0, g);
            U.mesh(U.roundedBox(0.05, 0.04, 0.02, 0.01), gold, 0, -0.1, 0.055, g);
        } else if (style === 3) {
            // black quilted mini with gold chain
            const m = tex('#1b1b20', x => {
                x.strokeStyle = '#3a3a44';
                x.lineWidth = 2;
                for (let i = -64; i < 128; i += 12) {
                    x.beginPath();
                    x.moveTo(i, 0);
                    x.lineTo(i + 64, 64);
                    x.stroke();
                    x.beginPath();
                    x.moveTo(i + 64, 0);
                    x.lineTo(i, 64);
                    x.stroke();
                }
            }
            );
            U.mesh(U.roundedBox(0.2, 0.14, 0.07, 0.02), m, 0, -0.14, 0, g);
            U.mesh(new THREE.TorusGeometry(0.08,0.008,5,16,Math.PI), gold, 0, -0.07, 0, g);
            U.mesh(U.sphereGeo(0.018, 6), gold, 0, -0.12, 0.04, g);
        } else if (style === 4) {
            // pink clutch held in the hand
            U.mesh(U.roundedBox(0.24, 0.12, 0.05, 0.03), U.M('#f2a0b5'), 0, -0.08, 0.02, g);
            U.mesh(new THREE.BoxGeometry(0.24,0.045,0.052), U.M('#e07a98'), 0, -0.05, 0.02, g);
            U.mesh(U.sphereGeo(0.015, 6), gold, 0, -0.06, 0.05, g);
        } else if (style === 5) {
            // tan bucket bag
            U.mesh(U.cylGeo(0.1, 0.085, 0.22, 12), U.M('#c9a26a'), 0, -0.13, 0, g);
            U.mesh(new THREE.TorusGeometry(0.1,0.01,6,16), U.M('#8a5a35'), 0, -0.02, 0, g).rotation.x = Math.PI / 2;
            U.mesh(new THREE.TorusGeometry(0.09,0.01,6,14,Math.PI), U.M('#8a5a35'), 0, 0.0, 0, g);
        } else if (style === 6) {
            // logo backpack (worn on the back)
            const m = tex('#2c2620', x => {
                x.fillStyle = '#d9b45a';
                x.font = 'bold 22px serif';
                x.fillText('GG', 14, 40);
            }
            );
            U.mesh(U.roundedBox(0.34, 0.4, 0.16, 0.06), m, 0, 0, 0, g);
            U.mesh(U.roundedBox(0.26, 0.14, 0.06, 0.04), U.M('#3a3330'), 0, -0.1, -0.1, g);
        } else if (style === 7) {
            // COUCH Signature tote: tan "CC" canvas, dark leather trim and a hang-tag
            const m = tex('#c9a77a', x => {
                x.fillStyle = '#7a5532';
                x.font = 'bold 13px serif';
                for (let i = 0; i < 4; i++)
                    for (let j = 0; j < 4; j++)
                        x.fillText('CC', 1 + i * 16 + (j % 2) * 8, 13 + j * 16);
            }
            );
            U.mesh(new THREE.BoxGeometry(0.31,0.21,0.1), m, 0, -0.11, 0, g);
            U.mesh(new THREE.BoxGeometry(0.315,0.035,0.105), U.M('#4a2e1a'), 0, -0.005, 0, g);
            for (const dx of [-0.075, 0.075])
                U.mesh(new THREE.TorusGeometry(0.055,0.011,6,12,Math.PI), U.M('#4a2e1a'), dx, 0.01, 0, g);
            U.mesh(U.roundedBox(0.04, 0.05, 0.008, 0.01), U.M('#4a2e1a'), 0.12, -0.05, 0.058, g);
            U.mesh(U.sphereGeo(0.008, 6), gold, 0.12, -0.03, 0.06, g);
        } else if (style === 8) {
            // COUCH Saddle bag: a round tan leather body, a darker flap over the top half with a turnlock, long strap
            U.mesh(new THREE.CylinderGeometry(0.115,0.115,0.08,18), U.M('#a8683a'), 0, -0.12, 0, g).rotation.x = Math.PI / 2;
            const flap = U.mesh(new THREE.CylinderGeometry(0.118,0.118,0.012,18,1,false,Math.PI / 2,Math.PI), U.M('#7a4524'), 0, -0.12, 0.044, g);
            flap.rotation.x = Math.PI / 2;
            U.mesh(U.roundedBox(0.03, 0.03, 0.01, 0.006), gold, 0, -0.125, 0.054, g);
            U.mesh(new THREE.TorusGeometry(0.115,0.008,5,16,Math.PI), U.M('#7a4524'), 0, -0.02, 0, g);
        } else if (style === 9) {
            // COUCH Top-handle satchel: structured oxblood leather, one rolled handle, gold feet and clasp
            U.mesh(U.roundedBox(0.28, 0.18, 0.12, 0.025), U.M('#6e1a22'), 0, -0.12, 0, g);
            U.mesh(new THREE.BoxGeometry(0.282,0.01,0.122), U.M('#4a1016'), 0, -0.07, 0, g);
            U.mesh(new THREE.TorusGeometry(0.07,0.014,6,14,Math.PI), U.M('#4a1016'), 0, -0.03, 0, g);
            U.mesh(U.roundedBox(0.05, 0.03, 0.01, 0.008), gold, 0, -0.085, 0.064, g);
            for (const dx of [-0.11, 0.11])
                U.mesh(U.sphereGeo(0.01, 6), gold, dx, -0.215, 0.04, g);
        } else if (style === 10) {
            // COUCH Hobo bag: soft black crescent with a thick shoulder strap and a gold ring
            const b = U.mesh(U.sphereGeo(0.14, 14), U.M('#232026'), 0, -0.13, 0, g);
            b.scale.set(1.15, 0.72, 0.45);
            U.mesh(new THREE.TorusGeometry(0.1,0.018,6,14,Math.PI), U.M('#232026'), 0, -0.05, 0, g);
            U.mesh(new THREE.TorusGeometry(0.018,0.005,5,10), gold, 0.1, -0.06, 0.03, g);
        } else if (style === 11) {
            // CHARLIE & KATE Bow mini bag: blush pink box with a big satin bow and a short chain
            U.mesh(U.roundedBox(0.2, 0.13, 0.07, 0.025), U.M('#f4b8c8'), 0, -0.12, 0, g);
            for (const s of [-1, 1]) {
                const w = U.mesh(U.sphereGeo(0.035, 8), U.M('#e07a98'), s * 0.04, -0.085, 0.04, g);
                w.scale.set(1.3, 0.8, 0.4);
            }
            U.mesh(U.sphereGeo(0.016, 6), U.M('#c85a7a'), 0, -0.085, 0.045, g);
            U.mesh(new THREE.TorusGeometry(0.075,0.006,5,14,Math.PI), gold, 0, -0.06, 0, g);
        } else if (style === 12) {
            // CHARLIE & KATE Woven shoulder bag: beige basket-weave with a tan strap
            const m = tex('#cdb07a', x => {
                x.strokeStyle = '#9a7a42';
                x.lineWidth = 3;
                for (let i = 0; i < 64; i += 8) {
                    x.beginPath();
                    x.moveTo(i, 0);
                    x.lineTo(i, 64);
                    x.stroke();
                }
                x.strokeStyle = '#cdb37c';
                for (let j = 4; j < 64; j += 8) {
                    x.beginPath();
                    x.moveTo(0, j);
                    x.lineTo(64, j);
                    x.stroke();
                }
            }
            );
            U.mesh(U.roundedBox(0.27, 0.19, 0.09, 0.04), m, 0, -0.12, 0, g);
            U.mesh(new THREE.TorusGeometry(0.11,0.009,6,14,Math.PI), U.M('#a8683a'), 0, -0.03, 0, g);
        }
        g.scale.setScalar(scale);
        g.traverse(o => {
            if (o.isMesh)
                o.castShadow = true;
        }
        );
        return g;
    }
    ;
    // ✨ special edition signature props. Built from simple shapes (cheap on phones); returns a per-frame updater for the aura.
    const sigTexCache = {};
    function sigTex(kind) {
        if (sigTexCache[kind])
            return sigTexCache[kind];
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const x = c.getContext('2d');
        if (kind === 'tattoo') {
            // dragon-scale sleeve tattoo (dark ink, a few red accents)
            x.clearRect(0, 0, 128, 128);
            x.strokeStyle = 'rgba(25,35,60,.85)';
            x.lineWidth = 5;
            for (let r = 0; r < 6; r++)
                for (let k = 0; k < 5; k++) {
                    x.beginPath();
                    x.arc(k * 28 + (r % 2) * 14, r * 24, 13, 0, Math.PI);
                    x.stroke();
                }
            x.fillStyle = 'rgba(200,30,40,.8)';
            for (let k = 0; k < 5; k++) {
                x.beginPath();
                x.arc(20 + k * 24, 64 + Math.sin(k) * 30, 6, 0, Math.PI * 2);
                x.fill();
            }
        } else if (kind === 'goodmorning') {
            // the classic white towel with red "GOOD MORNING"
            x.fillStyle = '#fbfaf5';
            x.fillRect(0, 0, 128, 128);
            x.fillStyle = '#d0202a';
            x.fillRect(0, 10, 128, 6);
            x.fillRect(0, 112, 128, 6);
            x.font = 'bold 30px sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('GOOD', 64, 48);
            x.fillText('MORNING', 64, 80);
        } else if (kind === 'grob') {
            // the delivery box print
            x.fillStyle = '#00b14f';
            x.fillRect(0, 0, 128, 128);
            x.fillStyle = '#ffffff';
            x.font = 'bold 44px sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('Grob', 64, 58);
            x.font = 'bold 18px sans-serif';
            x.fillText('FOOD', 64, 96);
        } else if (kind === 'rempit') {
            // racing number on the back
            x.fillStyle = '#ffd34d';
            x.font = 'bold 86px sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.strokeStyle = '#1b1b20';
            x.lineWidth = 8;
            x.strokeText('99', 64, 68);
            x.fillText('99', 64, 68);
        } else if (kind === 'datuk') {
            // the gold "D" crest on the songkok / chest pin
            x.fillStyle = '#f2c94c';
            x.beginPath();
            x.arc(64, 64, 58, 0, Math.PI * 2);
            x.fill();
            x.fillStyle = '#7a1010';
            x.font = 'bold 80px serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('D', 64, 70);
        } else if (kind === 'polis') {
            // a silver PDRM-style crest: shield, star and crescent
            x.fillStyle = '#d9dde6';
            x.beginPath();
            x.moveTo(64, 6);
            x.lineTo(118, 26);
            x.lineTo(108, 86);
            x.lineTo(64, 122);
            x.lineTo(20, 86);
            x.lineTo(10, 26);
            x.closePath();
            x.fill();
            x.strokeStyle = '#8a93a6';
            x.lineWidth = 6;
            x.stroke();
            x.fillStyle = '#1c2a4a';
            x.beginPath();
            x.arc(58, 60, 26, 0, Math.PI * 2);
            x.fill();
            x.fillStyle = '#d9dde6';
            x.beginPath();
            x.arc(66, 56, 22, 0, Math.PI * 2);
            x.fill();
            x.fillStyle = '#f2c94c';
            x.beginPath();
            for (let k = 0; k < 10; k++) {
                const r = k % 2 ? 7 : 16
                  , a = -Math.PI / 2 + k * Math.PI / 5;
                x.lineTo(84 + Math.cos(a) * r, 60 + Math.sin(a) * r);
            }
            x.closePath();
            x.fill();
        } else if (kind === 'stripes') {
            // an orange-striped good-luck towel
            x.fillStyle = '#fff4e2';
            x.fillRect(0, 0, 128, 128);
            x.fillStyle = '#e8742a';
            for (let k = 0; k < 6; k++)
                x.fillRect(0, 8 + k * 22, 128, 8);
        } else if (kind === 'bomba') {
            // a gold crest with a red flame (fire helmet front)
            x.fillStyle = '#f2c94c';
            x.beginPath();
            x.moveTo(64, 6);
            x.lineTo(116, 30);
            x.lineTo(104, 92);
            x.lineTo(64, 122);
            x.lineTo(24, 92);
            x.lineTo(12, 30);
            x.closePath();
            x.fill();
            x.strokeStyle = '#9a6a10';
            x.lineWidth = 6;
            x.stroke();
            x.fillStyle = '#e0302a';
            x.beginPath();
            x.moveTo(64, 26);
            x.quadraticCurveTo(96, 64, 78, 98);
            x.quadraticCurveTo(64, 108, 50, 98);
            x.quadraticCurveTo(36, 70, 56, 56);
            x.quadraticCurveTo(58, 72, 66, 74);
            x.quadraticCurveTo(60, 50, 64, 26);
            x.fill();
            x.fillStyle = '#ffd34d';
            x.beginPath();
            x.arc(64, 88, 9, 0, Math.PI * 2);
            x.fill();
        } else if (kind === 'tag') {
            // the school lanyard name card
            x.fillStyle = '#ffffff';
            x.fillRect(8, 8, 112, 112);
            x.fillStyle = '#1f4e9c';
            x.fillRect(8, 8, 112, 30);
            x.fillStyle = '#ffffff';
            x.font = 'bold 22px sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('SEKOLAH', 64, 24);
            x.fillStyle = '#1b1b20';
            x.font = 'bold 30px sans-serif';
            x.fillText('CIKGU', 64, 70);
            x.fillStyle = '#c8102e';
            x.fillRect(30, 94, 68, 8);
        } else if (kind === 'tiger') {
            // tiger stripes over the yellow jersey (transparent between them)
            x.clearRect(0, 0, 128, 128);
            x.fillStyle = 'rgba(20,18,16,.92)';
            for (let k = 0; k < 6; k++) {
                const y = 8 + k * 21;
                x.beginPath();
                x.moveTo(-4, y);
                x.quadraticCurveTo(30, y + 10, 52, y + 3);
                x.quadraticCurveTo(40, y + 9, -4, y + 9);
                x.fill();
                x.beginPath();
                x.moveTo(132, y + 6);
                x.quadraticCurveTo(98, y + 16, 76, y + 9);
                x.quadraticCurveTo(88, y + 15, 132, y + 15);
                x.fill();
            }
        } else if (kind === 'ten') {
            // the big number on the back of the jersey
            x.fillStyle = '#1b1b20';
            x.font = 'bold 86px sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.strokeStyle = '#ffffff';
            x.lineWidth = 8;
            x.strokeText('10', 64, 68);
            x.fillText('10', 64, 68);
        } else if (kind === 'mekanik') {
            // the name patch on the overall
            x.fillStyle = '#ffffff';
            x.beginPath();
            x.ellipse(64, 64, 60, 36, 0, 0, Math.PI * 2);
            x.fill();
            x.strokeStyle = '#c8102e';
            x.lineWidth = 7;
            x.stroke();
            x.fillStyle = '#c8102e';
            x.font = 'bold 26px sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('BENGKEL', 64, 66);
        } else if (kind === 'oil') {
            // a grease smudge
            x.clearRect(0, 0, 128, 128);
            const gg = x.createRadialGradient(60, 64, 4, 64, 64, 58);
            gg.addColorStop(0, 'rgba(30,26,22,.85)');
            gg.addColorStop(0.6, 'rgba(30,26,22,.45)');
            gg.addColorStop(1, 'rgba(30,26,22,0)');
            x.fillStyle = gg;
            x.beginPath();
            x.ellipse(64, 64, 58, 40, 0.5, 0, Math.PI * 2);
            x.fill();
        } else if (kind === 'guard') {
            // the "SECURITY" patch on the sleeve / chest
            x.fillStyle = '#1c2a4a';
            x.fillRect(4, 34, 120, 60);
            x.strokeStyle = '#f2c94c';
            x.lineWidth = 5;
            x.strokeRect(6, 36, 116, 56);
            x.fillStyle = '#f2c94c';
            x.font = 'bold 24px sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('SECURITY', 64, 65);
        } else if (kind === 'map') {
            // a folded tourist map
            x.fillStyle = '#f4ead2';
            x.fillRect(0, 0, 128, 128);
            x.strokeStyle = '#3d7fd1';
            x.lineWidth = 6;
            x.beginPath();
            x.moveTo(0, 90);
            x.quadraticCurveTo(50, 60, 128, 80);
            x.stroke();
            x.strokeStyle = '#c9a36a';
            x.lineWidth = 3;
            for (const k of [32, 64, 96]) {
                x.beginPath();
                x.moveTo(k, 0);
                x.lineTo(k, 128);
                x.stroke();
            }
            x.fillStyle = '#e0302a';
            x.beginPath();
            x.arc(78, 44, 9, 0, Math.PI * 2);
            x.fill();
            x.beginPath();
            x.moveTo(70, 48);
            x.lineTo(78, 64);
            x.lineTo(86, 48);
            x.fill();
        } else if (kind === 'cross') {
            // red cross on the nurse cap
            x.fillStyle = '#ffffff';
            x.fillRect(0, 0, 128, 128);
            x.fillStyle = '#e0302a';
            x.fillRect(50, 18, 28, 92);
            x.fillRect(18, 50, 92, 28);
        } else if (kind === 'spark') {
            // a soft 4-point star for the aura
            const g = x.createRadialGradient(64, 64, 0, 64, 64, 60);
            g.addColorStop(0, 'rgba(255,248,200,1)');
            g.addColorStop(0.25, 'rgba(255,215,90,.9)');
            g.addColorStop(1, 'rgba(255,200,60,0)');
            x.fillStyle = g;
            x.beginPath();
            for (let k = 0; k < 8; k++) {
                const r = k % 2 ? 14 : 62
                  , a = k * Math.PI / 4;
                x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
            }
            x.closePath();
            x.fill();
        } else if (kind === 'ring') {
            // the glow on the ground
            const g = x.createRadialGradient(64, 64, 20, 64, 64, 62);
            g.addColorStop(0, 'rgba(255,210,80,0)');
            g.addColorStop(0.62, 'rgba(255,210,80,.55)');
            g.addColorStop(0.75, 'rgba(255,240,170,.8)');
            g.addColorStop(1, 'rgba(255,200,60,0)');
            x.fillStyle = g;
            x.fillRect(0, 0, 128, 128);
        }
        const t = new THREE.CanvasTexture(c);
        t.minFilter = THREE.LinearFilter;
        if (t.userData)
            t.userData.shared = true;
        sigTexCache[kind] = t;
        return t;
    }
    function addSignature(id, P) {
        const {rig, head, arms, bw, girl, gold, covered} = P;
        const G = (c, e, i) => U.M(c, e ? {
            emissive: new THREE.Color(e),
            emissiveIntensity: i || 0.4
        } : undefined);
        const GOLDE = G('#f2c94c', '#7a5a10', 0.5)
          , WHITE = U.M('#fbfaf5')
          , BLK = U.M('#1b1b20');
        const chestZ = y => (0.34 - (y - 0.4) / 0.56 * 0.08) * bw + 0.012;
        // the front of the body at height y
        const plane = (w, h, tex, x, y, z, parent, ry=0, rx=0) => {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({
                map: sigTex(tex),
                transparent: true,
                side: THREE.DoubleSide,
                depthWrite: false
            }));
            m.position.set(x, y, z);
            m.rotation.set(rx, ry, 0);
            parent.add(m);
            return m;
        }
        ;
        const chain = (r=0.18, thick=0.03) => {
            const ch = U.mesh(new THREE.TorusGeometry(r,thick,6,22), GOLDE, 0, 0.92, 0.09, rig);
            ch.rotation.x = Math.PI / 2 - 0.4;
            return ch;
        }
        ;
        // polished, shiny metal and gems for the props (the same painted "matcap" gleam as the trophies; plain gold before trophies.js loads)
        const shCache = {}
          , SH = k => shCache[k] || (shCache[k] = MGC.trophyMat ? MGC.trophyMat(k) : GOLDE);
        const watch = (arm, face='#f2c94c') => {
            U.mesh(U.cylGeo(0.082, 0.082, 0.045, 10), GOLDE, 0.01, -0.31, 0, arm);
            U.mesh(U.cylGeo(0.035, 0.035, 0.012, 10), G(face, '#ffffff', 0.25), 0.01, -0.31, 0.083, arm).rotation.x = Math.PI / 2;
        }
        ;
        if (id === 'datuk') {
            // thick gold chain with a medallion, a gold "D" pin, a gold Rolex and a gold-trimmed songkok
            chain(0.19, 0.034);
            const med = U.mesh(U.cylGeo(0.07, 0.07, 0.02, 14), GOLDE, 0, 0.76, chestZ(0.76) + 0.02, rig);
            med.rotation.x = Math.PI / 2 - 0.15;
            plane(0.11, 0.11, 'datuk', 0.16 * bw, 0.86, chestZ(0.86) + 0.005, rig, 0, -0.13);
            watch(arms[1]);
            for (const a of arms)
                U.mesh(new THREE.TorusGeometry(0.05,0.016,6,12), GOLDE, 0.02, -0.4, 0.04, a).rotation.x = Math.PI / 2;
            if (P.hatOn)
                U.mesh(new THREE.TorusGeometry(0.38,0.018,5,26), GOLDE, 0, 0.28, -0.02, head).rotation.x = Math.PI / 2;
        } else if (id === 'rempit') {
            // neon racing stripes down the front, "99" on the back, fingerless racing gloves and a bandana round the neck
            for (const sd of [-1, 1]) {
                const st = U.mesh(new THREE.BoxGeometry(0.05,0.5,0.02), G('#39ff6a', '#0b8a2a', 0.6), sd * 0.1 * bw, 0.68, chestZ(0.68), rig);
                st.rotation.x = -0.13;
            }
            plane(0.3, 0.3, 'rempit', 0, 0.72, -chestZ(0.72), rig, Math.PI, 0.13);
            for (const a of arms) {
                U.mesh(U.sphereGeo(0.085, 8), BLK, 0.02, -0.38, 0, a);
                U.mesh(U.cylGeo(0.082, 0.082, 0.05, 8), G('#39ff6a', '#0b8a2a', 0.5), 0.015, -0.32, 0, a);
            }
            const bd = U.mesh(new THREE.TorusGeometry(0.15,0.04,6,16), U.M('#c8102e'), 0, 0.98, 0.04, rig);
            bd.rotation.x = Math.PI / 2 - 0.2;
            const kn = U.mesh(U.roundedBox(0.12, 0.12, 0.03, 0.02), U.M('#c8102e'), 0, 0.88, chestZ(0.88) + 0.02, rig);
            kn.rotation.z = Math.PI / 4;
        } else if (id === 'ahbeng') {
            // two gold chains, diamond ear studs, gold bracelet and a toothpick
            chain(0.18, 0.026);
            const c2 = U.mesh(new THREE.TorusGeometry(0.21,0.02,6,22), GOLDE, 0, 0.88, 0.1, rig);
            c2.rotation.x = Math.PI / 2 - 0.5;
            if (!covered)
                for (const sd of [-1, 1])
                    U.mesh(U.sphereGeo(0.03, 8), G('#e8f6ff', '#9fd8ff', 0.8), sd * 0.45, -0.1, 0.03, head);
            U.mesh(new THREE.TorusGeometry(0.08,0.018,5,14), GOLDE, 0.01, -0.31, 0, arms[0]).rotation.x = Math.PI / 2;
            const tp = U.mesh(U.cylGeo(0.006, 0.006, 0.16, 4), U.M('#d9b98a'), 0.1, -0.2, 0.42, head);
            tp.rotation.z = 1.25;
        } else if (id === 'ahlian') {
            // big gold hoops, a pink scrunchie bow, red lipstick, a pink clutch and pink nails
            if (!covered)
                for (const sd of [-1, 1]) {
                    const h = U.mesh(new THREE.TorusGeometry(0.1,0.016,6,18), GOLDE, sd * 0.45, -0.2, 0.02, head);
                    h.rotation.y = Math.PI / 2;
                }
            const bow = new THREE.Group();
            bow.position.set(0, 0.36, -0.28);
            head.add(bow);
            for (const sd of [-1, 1]) {
                const l = U.mesh(U.sphereGeo(0.08, 8), U.M('#ff5fa2'), sd * 0.08, 0, 0, bow);
                l.scale.set(1.2, 0.8, 0.6);
            }
            U.mesh(U.sphereGeo(0.045, 8), U.M('#e0408a'), 0, 0, 0.02, bow);
            const lip = U.mesh(U.sphereGeo(0.05, 8), U.M('#d81b3c'), 0, -0.2, 0.39, head);
            lip.scale.set(1.4, 0.55, 0.5);
            lip.castShadow = false;
            const cl = U.mesh(U.roundedBox(0.2, 0.12, 0.05, 0.03), U.M('#ff5fa2'), 0.04, -0.32, 0.1, arms[1]);
            cl.rotation.y = -0.3;
            U.mesh(U.roundedBox(0.05, 0.03, 0.055, 0.01), GOLDE, 0.04, -0.29, 0.1, arms[1]);
        } else if (id === 'polis') {
            // gold PDRM badge, a shoulder walkie-talkie with an antenna, a whistle cord and a baton on the belt
            plane(0.11, 0.12, 'polis', -0.15 * bw, 0.86, chestZ(0.86) + 0.006, rig, 0, -0.13);
            const rd = new THREE.Group();
            rd.position.set(0.2 * bw, 0.93, 0.12);
            rig.add(rd);
            U.mesh(U.roundedBox(0.08, 0.13, 0.05, 0.015), BLK, 0, 0, 0, rd);
            U.mesh(U.cylGeo(0.008, 0.008, 0.16, 4), BLK, 0.025, 0.13, 0, rd);
            U.mesh(new THREE.SphereGeometry(0.012,6,4), G('#ff3030', '#ff0000', 1), -0.02, 0.05, 0.03, rd);
            const cord = U.mesh(new THREE.TorusGeometry(0.12,0.008,4,14,Math.PI), U.M('#c9ced6'), 0.08, 0.8, chestZ(0.8), rig);
            cord.rotation.z = Math.PI + 0.3;
            const bat = U.mesh(U.cylGeo(0.022, 0.022, 0.42, 6), BLK, -0.36 * bw, 0.38, 0.05, rig);
            bat.rotation.z = 0.15;
        } else if (id === 'anneh') {
            // the good-luck towel over the shoulder, a white apron and a steel teh tarik mug clipped at the waist
            const twM = new THREE.MeshToonMaterial({
                map: sigTex('stripes'),
                gradientMap: U.grad
            });
            const tw = U.mesh(U.roundedBox(0.17, 0.5, 0.04, 0.02), twM, 0.2 * bw, 0.78, 0.2 * bw, rig);
            tw.rotation.set(-0.2, 0, -0.2);
            const tb = U.mesh(U.roundedBox(0.17, 0.42, 0.04, 0.02), twM, 0.22 * bw, 0.8, -0.22 * bw, rig);
            tb.rotation.set(0.2, 0, -0.2);
            const apM = U.M('#8a2a2a')
              , ap = U.mesh(U.roundedBox(0.42 * bw, 0.44, 0.02, 0.02), apM, 0, 0.42, chestZ(0.5) + 0.02, rig);
            ap.rotation.x = -0.05;
            // the maroon tawa apron
            U.mesh(U.roundedBox(0.16, 0.08, 0.025, 0.01), U.M('#f2c94c'), 0, 0.5, chestZ(0.5) + 0.035, rig).rotation.x = -0.05;
            // pocket with a gold edge
            for (const sd of [-1, 1]) {
                const st = U.mesh(U.roundedBox(0.025, 0.3, 0.015, 0.006), apM, sd * 0.12 * bw, 0.78, chestZ(0.78) + 0.01, rig);
                st.rotation.set(-0.13, 0, sd * 0.25);
            }
            U.mesh(U.cylGeo(0.05, 0.045, 0.1, 10), U.M('#c9ced6'), -0.3 * bw, 0.42, 0.18, rig);
        } else if (id === 'ahlong') {
            // dragon sleeve tattoos, a thick gold chain, a jade bracelet and the debt book in the back pocket
            for (const a of arms) {
                const m = new THREE.Mesh(U.cylGeo(0.078, 0.073, 0.26, 10, true),new THREE.MeshBasicMaterial({
                    map: sigTex('tattoo'),
                    transparent: true,
                    depthWrite: false
                }));
                m.position.set(0, -0.22, 0);
                a.add(m);
            }
            chain(0.19, 0.034);
            U.mesh(new THREE.TorusGeometry(0.08,0.02,6,14), G('#2fae6e', '#0a4a2a', 0.4), 0.01, -0.31, 0, arms[1]).rotation.x = Math.PI / 2;
            U.mesh(U.roundedBox(0.12, 0.16, 0.03, 0.01), U.M('#c8102e'), 0.12 * bw, 0.36, -chestZ(0.4) - 0.01, rig);
        } else if (id === 'grob') {
            // the big green delivery box on the back and reflective strips
            const box = U.mesh(U.roundedBox(0.5, 0.48, 0.34, 0.04), U.M('#00b14f'), 0, 0.78, -0.42 * bw, rig);
            plane(0.38, 0.38, 'grob', 0, 0.78, -0.42 * bw - 0.172, rig, Math.PI);
            for (const sd of [-1, 1])
                plane(0.3, 0.3, 'grob', sd * 0.252, 0.78, -0.42 * bw, rig, sd * Math.PI / 2);
            for (const sd of [-1, 1]) {
                const st = U.mesh(U.roundedBox(0.035, 0.5, 0.025, 0.01), U.M('#2c2620'), sd * 0.16 * bw, 0.78, -0.1, rig);
            }
            for (const y of [0.62, 0.78])
                U.mesh(U.cylGeo(0.3 * bw * (1 + (0.7 - y) * 0.2) + 0.01, 0.3 * bw * (1 + (0.7 - y) * 0.2) + 0.01, 0.035, 16, true), G('#e8eef2', '#ffffff', 0.5), 0, y, 0, rig);
            void box;
        } else if (id === 'makcik') {
            // a flower brooch, spectacles on a chain, and a rattan market basket with kangkung and a fish tail
            const br = new THREE.Group();
            br.position.set(0.12 * bw, 0.86, chestZ(0.86) + 0.01);
            rig.add(br);
            for (let k = 0; k < 5; k++)
                U.mesh(U.sphereGeo(0.025, 6), U.M('#ff8fb8'), Math.cos(k * 1.26) * 0.03, Math.sin(k * 1.26) * 0.03, 0, br);
            U.mesh(U.sphereGeo(0.02, 6), GOLDE, 0, 0, 0.012, br);
            for (const sd of [-1, 1]) {
                const c = U.mesh(new THREE.TorusGeometry(0.2,0.006,4,14,Math.PI * 0.8), GOLDE, sd * 0.22, -0.15, 0.25, head);
                c.rotation.set(0, sd * 0.9, Math.PI + sd * 0.2);
            }
            const bk = new THREE.Group();
            bk.position.set(0.03, -0.42, 0.12);
            arms[1].add(bk);
            U.mesh(U.cylGeo(0.16, 0.12, 0.18, 12, true), U.M('#c79a5a'), 0, -0.05, 0, bk);
            U.mesh(U.cylGeo(0.12, 0.12, 0.01, 12), U.M('#a77a3a'), 0, -0.14, 0, bk);
            const hd = U.mesh(new THREE.TorusGeometry(0.15,0.012,4,14,Math.PI), U.M('#a77a3a'), 0, 0.04, 0, bk);
            hd.rotation.y = Math.PI / 2;
            for (let k = 0; k < 4; k++)
                U.mesh(U.cylGeo(0.01, 0.01, 0.2, 4), U.M('#3f9e3a'), -0.06 + k * 0.035, 0.06, 0.03, bk);
            const fish = U.mesh(U.roundedBox(0.04, 0.12, 0.06, 0.02), U.M('#9fb3c8'), 0.08, 0.06, -0.04, bk);
            fish.rotation.z = -0.4;
        } else if (id === 'uncle') {
            // the "GOOD MORNING" towel round the neck, a pen in the pocket and a kopi-O in a plastic bag hanging from the hand
            const tw = U.mesh(new THREE.TorusGeometry(0.17,0.05,6,16), U.M('#fbfaf5'), 0, 0.97, 0.03, rig);
            tw.rotation.x = Math.PI / 2 - 0.2;
            for (const sd of [-1, 1])
                plane(0.12, 0.34, 'goodmorning', sd * 0.13 * bw, 0.8, chestZ(0.8) + 0.03, rig, 0, -0.13);
            U.mesh(U.cylGeo(0.008, 0.008, 0.12, 4), U.M('#2a5db0'), -0.14 * bw, 0.86, chestZ(0.86) + 0.01, rig);
            const bag = new THREE.Group();
            bag.position.set(0, -0.48, 0.04);
            arms[0].add(bag);
            const pl = new THREE.Mesh(U.sphereGeo(0.08, 10),new THREE.MeshToonMaterial({
                color: '#5a3a1a',
                gradientMap: U.grad,
                transparent: true,
                opacity: 0.85
            }));
            pl.scale.set(1, 1.3, 1);
            pl.position.y = -0.06;
            bag.add(pl);
            U.mesh(U.cylGeo(0.006, 0.006, 0.16, 4), U.M('#e0473a'), 0.03, 0.02, 0, bag).rotation.z = 0.3;
        }
        if (id === 'bomba') {
            // silver reflective bands round the coat and sleeves, a shiny yellow fire helmet with a gold crest, and a red radio
            const REFL = SH('silver');
            for (const y of [0.52, 0.74]) {
                const r = 0.3 * bw * (1 + (0.7 - y) * 0.2) + 0.014;
                U.mesh(U.cylGeo(r, r, 0.045, 18, true), REFL, 0, y, 0, rig);
            }
            for (const a of arms)
                U.mesh(U.cylGeo(0.086, 0.086, 0.04, 12, true), REFL, 0.012, -0.24, 0, a);
            const hm = new THREE.Group();
            hm.position.set(0, 0.06, -0.02);
            head.add(hm);
            const YEL = G('#ffd21f', '#8a6a00', 0.45);
            const dome = new THREE.Mesh(new THREE.SphereGeometry(0.47,18,10,0,Math.PI * 2,0,Math.PI / 2),YEL);
            dome.scale.set(1, 0.8, 1.04);
            hm.add(dome);
            const brim = U.mesh(U.cylGeo(0.54, 0.54, 0.025, 22), YEL, 0, 0.0, -0.06, hm);
            brim.scale.set(1, 1, 1.15);
            const comb = U.mesh(U.roundedBox(0.07, 0.07, 0.7, 0.03), YEL, 0, 0.4, -0.02, hm);
            comb.castShadow = false;
            // the ridge along the top
            plane(0.2, 0.2, 'bomba', 0, 0.2, 0.52, hm, 0, -0.25);
            const rd = new THREE.Group();
            rd.position.set(-0.2 * bw, 0.92, 0.13);
            rig.add(rd);
            U.mesh(U.roundedBox(0.08, 0.13, 0.05, 0.015), U.M('#d0202a'), 0, 0, 0, rd);
            U.mesh(U.cylGeo(0.008, 0.008, 0.15, 4), BLK, 0.025, 0.13, 0, rd);
        } else if (id === 'cikgu') {
            // the rotan in hand, a school lanyard with a name card, a red pen in the pocket and a gold watch
            const rg = new THREE.Group();
            rg.position.set(0.03, -0.42, 0.08);
            rg.rotation.set(0.75, 0, -0.35);
            arms[0].add(rg);
            // the rotan, held out in front
            U.mesh(U.cylGeo(0.018, 0.014, 0.85, 6), G('#c89a52', '#5a3a10', 0.3), 0, 0.3, 0, rg);
            for (const k of [0.0, 0.25, 0.5])
                U.mesh(U.cylGeo(0.021, 0.021, 0.02, 6), G('#a8783a'), 0, 0.05 + k, 0, rg);
            const ly = U.mesh(new THREE.TorusGeometry(0.16,0.012,4,16,Math.PI), U.M('#1f4e9c'), 0, 0.96, 0.05, rig);
            ly.rotation.set(Math.PI / 2 - 0.4, 0, Math.PI);
            for (const sd of [-1, 1]) {
                const st = U.mesh(U.cylGeo(0.01, 0.01, 0.22, 4), U.M('#1f4e9c'), sd * 0.06, 0.84, chestZ(0.84) + 0.02, rig);
                st.rotation.z = sd * 0.25;
            }
            plane(0.13, 0.13, 'tag', 0, 0.69, chestZ(0.69) + 0.03, rig, 0, -0.12);
            U.mesh(U.cylGeo(0.009, 0.009, 0.12, 5), U.M('#d0202a'), -0.14 * bw, 0.86, chestZ(0.86) + 0.012, rig);
            watch(arms[1], '#fbfaf5');
        } else if (id === 'kakviral') {
            // a chrome selfie stick with the phone and a glowing ring light, a crystal hair clip and a pink mini bag on a gold chain
            const st = new THREE.Group();
            st.position.set(0.02, -0.4, 0.06);
            st.rotation.set(0.35, 0, -0.25);
            arms[1].add(st);
            // held up from the hand, leaning out in front
            U.mesh(U.cylGeo(0.013, 0.013, 0.8, 6), SH('silver'), 0, 0.4, 0, st);
            const ph = U.mesh(U.roundedBox(0.13, 0.24, 0.02, 0.02), BLK, 0, 0.84, 0.02, st);
            ph.rotation.x = -0.35;
            const rl = U.mesh(new THREE.TorusGeometry(0.17,0.026,8,28), G('#fff4fb', '#ffc8ea', 1.2), 0, 0.84, 0.0, st);
            rl.rotation.x = -0.35;
            void rl;
            U.mesh(new THREE.OctahedronGeometry(0.05), SH('crystal'), 0.34, 0.12, 0.12, head).scale.set(1, 1.2, 0.6);
            const sh2 = U.mesh(new THREE.TorusGeometry(0.24,0.008,4,20,Math.PI * 1.15), SH('gold'), 0, 0.72, 0.02, rig);
            sh2.rotation.set(0, 0, Math.PI * 0.95);
            U.mesh(U.roundedBox(0.16, 0.12, 0.06, 0.03), U.M('#ff5fa2'), -0.3 * bw, 0.46, 0.08, rig);
            U.mesh(U.sphereGeo(0.022, 8), SH('gold'), -0.3 * bw, 0.5, 0.115, rig);
        } else if (id === 'mekanik') {
            // a blue overall bib with straps and a name patch, grease smudges, a shiny chrome spanner and a red rag in the back pocket
            const OV = U.M('#2e4a72');
            U.mesh(U.roundedBox(0.36 * bw, 0.3, 0.025, 0.02), OV, 0, 0.6, chestZ(0.6) + 0.012, rig).rotation.x = -0.1;
            for (const sd of [-1, 1]) {
                const s2 = U.mesh(U.roundedBox(0.045, 0.4, 0.02, 0.008), OV, sd * 0.13 * bw, 0.8, chestZ(0.8) + 0.012, rig);
                s2.rotation.set(-0.13, 0, sd * 0.12);
                U.mesh(U.sphereGeo(0.018, 6), SH('silver'), sd * 0.12 * bw, 0.73, chestZ(0.73) + 0.03, rig);
            }
            plane(0.16, 0.1, 'mekanik', 0, 0.62, chestZ(0.62) + 0.03, rig, 0, -0.1);
            plane(0.12, 0.1, 'oil', 0.1 * bw, 0.5, chestZ(0.5) + 0.03, rig, 0, -0.1);
            plane(0.08, 0.07, 'oil', -0.12 * bw, 0.84, chestZ(0.84) + 0.015, rig, 0, -0.13);
            const sp2 = new THREE.Group();
            sp2.position.set(0.02, -0.42, 0.08);
            sp2.rotation.x = 1.0;
            arms[0].add(sp2);
            U.mesh(U.roundedBox(0.035, 0.36, 0.018, 0.008), SH('silver'), 0, 0.05, 0, sp2);
            const jaw = U.mesh(new THREE.TorusGeometry(0.045,0.016,6,14,Math.PI * 1.5), SH('silver'), 0, 0.25, 0, sp2);
            jaw.rotation.z = Math.PI * 0.75;
            U.mesh(U.roundedBox(0.1, 0.16, 0.02, 0.01), U.M('#d0202a'), -0.12 * bw, 0.4, -chestZ(0.4) - 0.02, rig);
        } else if (id === 'jaguh') {
            // tiger stripes on the jersey, a big "10" on the back, a red headband, white wristbands and a shiny gold medal
            plane(0.44 * bw, 0.5, 'tiger', 0, 0.68, chestZ(0.68) + 0.004, rig, 0, -0.12);
            plane(0.44 * bw, 0.5, 'tiger', 0, 0.68, -chestZ(0.68) - 0.004, rig, Math.PI, 0.12);
            plane(0.26, 0.26, 'ten', 0, 0.74, -chestZ(0.74) - 0.008, rig, Math.PI, 0.13);
            const hb = U.mesh(U.cylGeo(0.455, 0.455, 0.07, 22, true), G('#e0302a', '#7a0010', 0.3), 0, 0.12, 0, head);
            hb.scale.set(1, 1, 1.02);
            for (const a of arms)
                U.mesh(U.cylGeo(0.085, 0.085, 0.06, 10, true), WHITE, 0.012, -0.32, 0, a);
            for (const sd of [-1, 1]) {
                const rb = U.mesh(U.roundedBox(0.04, 0.24, 0.012, 0.006), sd < 0 ? U.M('#e0302a') : U.M('#ffd34d'), sd * 0.04, 0.82, chestZ(0.82) + 0.02, rig);
                rb.rotation.set(-0.13, 0, -sd * 0.35);
            }
            const md = U.mesh(U.cylGeo(0.065, 0.065, 0.018, 18), SH('gold'), 0, 0.7, chestZ(0.7) + 0.03, rig);
            md.rotation.x = Math.PI / 2 - 0.12;
            U.mesh(new THREE.OctahedronGeometry(0.02), SH('ruby'), 0, 0.7, chestZ(0.7) + 0.045, rig);
        } else if (id === 'guard') {
            // gold epaulettes, a SECURITY patch, a cap badge, a torch whose beam glows ahead, and a ring of keys at the belt
            for (const sd of [-1, 1]) {
                const ep = U.mesh(U.roundedBox(0.16, 0.025, 0.1, 0.01), SH('gold'), sd * 0.27 * bw, 0.97, 0, rig);
                ep.rotation.z = -sd * 0.25;
            }
            plane(0.13, 0.13, 'guard', 0.15 * bw, 0.84, chestZ(0.84) + 0.006, rig, 0, -0.13);
            for (const a of arms)
                plane(0.14, 0.14, 'guard', 0.09, -0.12, 0.01, a, Math.PI / 2);
            if (P.hatOn)
                plane(0.12, 0.12, 'bomba', 0, 0.32, 0.42, head, 0, -0.35);
            const tc = new THREE.Group();
            tc.position.set(0.02, -0.42, 0.06);
            tc.rotation.x = Math.PI / 2 - 0.25;
            arms[0].add(tc);
            U.mesh(U.cylGeo(0.03, 0.03, 0.22, 10), BLK, 0, 0, 0, tc);
            U.mesh(U.cylGeo(0.045, 0.032, 0.06, 12), SH('silver'), 0, 0.13, 0, tc);
            U.mesh(U.cylGeo(0.04, 0.04, 0.005, 12), G('#fff8d8', '#fff2b0', 1.3), 0, 0.163, 0, tc);
            const halo = new THREE.Sprite(new THREE.SpriteMaterial({
                map: sigTex('spark'),
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            }));
            halo.scale.setScalar(0.22);
            halo.position.y = 0.19;
            tc.add(halo);
            // the torch's glow
            const kr = U.mesh(new THREE.TorusGeometry(0.05,0.008,5,14), SH('silver'), 0.32 * bw, 0.4, 0.1, rig);
            kr.rotation.y = Math.PI / 2;
            for (let k = 0; k < 3; k++) {
                const ky = U.mesh(U.roundedBox(0.015, 0.06, 0.006, 0.003), SH(k === 1 ? 'gold' : 'silver'), 0.32 * bw, 0.35, 0.08 + k * 0.025, rig);
                ky.rotation.x = 0.2 * (k - 1);
            }
        } else if (id === 'backpacker') {
            // a big hiking backpack with a rolled sleeping mat and a water bottle, a camera on a strap, a folded map and sunburnt cheeks
            const pk = new THREE.Group();
            pk.position.set(0, 0.68, -0.4 * bw);
            rig.add(pk);
            U.mesh(U.roundedBox(0.46, 0.62, 0.3, 0.07), U.M('#e8742a'), 0, 0, -0.04, pk);
            U.mesh(U.roundedBox(0.34, 0.2, 0.08, 0.04), U.M('#c45a1a'), 0, -0.12, -0.21, pk);
            const mat = U.mesh(U.cylGeo(0.09, 0.09, 0.5, 14), U.M('#3d7fd1'), 0, 0.38, -0.04, pk);
            mat.rotation.z = Math.PI / 2;
            U.mesh(U.cylGeo(0.045, 0.045, 0.2, 12), SH('sapphire'), 0.27, -0.12, -0.04, pk);
            for (const sd of [-1, 1]) {
                const s2 = U.mesh(U.roundedBox(0.045, 0.5, 0.025, 0.01), U.M('#3a2a1a'), sd * 0.14 * bw, 0.74, chestZ(0.74) + 0.012, rig);
                s2.rotation.x = -0.13;
            }
            const cs = U.mesh(new THREE.TorusGeometry(0.2,0.008,4,18,Math.PI), BLK, 0, 0.9, 0.04, rig);
            cs.rotation.set(Math.PI / 2 - 0.5, 0, Math.PI);
            U.mesh(U.roundedBox(0.14, 0.09, 0.07, 0.015), BLK, 0, 0.66, chestZ(0.66) + 0.05, rig);
            const ln = U.mesh(U.cylGeo(0.035, 0.035, 0.05, 14), SH('crystal'), 0, 0.66, chestZ(0.66) + 0.1, rig);
            ln.rotation.x = Math.PI / 2;
            plane(0.24, 0.18, 'map', 0.02, -0.44, 0.16, arms[1], 0, -0.6);
            if (!covered)
                for (const sd of [-1, 1]) {
                    const ck = U.mesh(U.sphereGeo(0.06, 8), U.M('#ff8a7a'), sd * 0.2, -0.13, 0.36, head);
                    ck.scale.set(1, 0.6, 0.4);
                    ck.castShadow = false;
                }
        } else if (id === 'nurse') {
            // a white nurse cap with a red cross, a shiny stethoscope, a gold fob watch, a pink lanyard and a clipboard
            const cp = U.mesh(U.roundedBox(0.42, 0.14, 0.26, 0.03), WHITE, 0, 0.42, 0.05, head);
            cp.rotation.x = -0.25;
            plane(0.1, 0.1, 'cross', 0, 0.44, 0.19, head, 0, -0.25);
            const tb = U.mesh(new THREE.TorusGeometry(0.17,0.016,6,18,Math.PI * 1.3), U.M('#2c3a52'), 0, 0.92, 0.05, rig);
            tb.rotation.set(Math.PI / 2 - 0.35, 0, Math.PI * 0.85);
            const tube = U.mesh(U.cylGeo(0.012, 0.012, 0.26, 5), U.M('#2c3a52'), 0.07, 0.75, chestZ(0.75) + 0.02, rig);
            tube.rotation.z = 0.2;
            const cpc = U.mesh(U.cylGeo(0.04, 0.04, 0.018, 16), SH('silver'), 0.1, 0.61, chestZ(0.61) + 0.03, rig);
            cpc.rotation.x = Math.PI / 2 - 0.12;
            const fw = U.mesh(U.cylGeo(0.03, 0.03, 0.012, 14), SH('gold'), -0.14 * bw, 0.84, chestZ(0.84) + 0.02, rig);
            fw.rotation.x = Math.PI / 2 - 0.13;
            const ly = U.mesh(new THREE.TorusGeometry(0.15,0.01,4,16,Math.PI), U.M('#ff8fb8'), 0, 0.95, 0.06, rig);
            ly.rotation.set(Math.PI / 2 - 0.4, 0, Math.PI);
            const cb = new THREE.Group();
            cb.position.set(0.03, -0.42, 0.12);
            cb.rotation.set(-0.3, 0.3, 0);
            arms[1].add(cb);
            U.mesh(U.roundedBox(0.2, 0.26, 0.015, 0.01), U.M('#8a5a35'), 0, 0, 0, cb);
            U.mesh(U.roundedBox(0.17, 0.2, 0.004, 0.002), WHITE, 0, -0.01, 0.01, cb);
            U.mesh(U.roundedBox(0.08, 0.03, 0.02, 0.005), SH('silver'), 0, 0.12, 0.01, cb);
        }
        // ✨ the golden aura every special edition carries: a soft glow ring on the ground and three sparkles circling up
        const ring = new THREE.Mesh(new THREE.PlaneGeometry(1.3,1.3),new THREE.MeshBasicMaterial({
            map: sigTex('ring'),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.03;
        ring.renderOrder = 2;
        ring.castShadow = false;
        rig.add(ring);
        const sparks = [];
        for (let k = 0; k < 3; k++) {
            const sp = new THREE.Sprite(new THREE.SpriteMaterial({
                map: sigTex('spark'),
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            }));
            sp.scale.setScalar(0.18);
            rig.add(sp);
            sparks.push({
                sp,
                ph: k / 3
            });
        }
        let t = Math.random() * 10;
        return dt => {
            t += dt;
            ring.material.opacity = 0.65 + Math.sin(t * 2.2) * 0.25;
            ring.rotation.z = t * 0.4;
            for (const s of sparks) {
                const u = (t * 0.22 + s.ph) % 1
                  , a = (t * 1.3 + s.ph * Math.PI * 2);
                s.sp.position.set(Math.cos(a) * 0.55, 0.15 + u * 1.9, Math.sin(a) * 0.55);
                s.sp.material.opacity = Math.sin(u * Math.PI);
                s.sp.scale.setScalar(0.12 + Math.sin(u * Math.PI) * 0.1);
            }
        }
        ;
    }
    MGC.makeCharacter = function(appIn) {
        const app = Object.assign(MGC.defaultAppearance(), appIn || {});
        if (app.glasses === true)
            app.glasses = 1;
        if (app.glasses === false)
            app.glasses = 0;
        const O = MGC.OPTIONS;
        // PDRM uniform: dark navy shirt and cargo trousers, navy beret with a silver crest, black boots, duty belt, name tag
        const polis = app.uniform === 'polis'
          , jpj = app.uniform === 'jpj';
        // JPJ enforcement: white shirt, navy trousers, navy cap, badge, reflective vest band
        if (polis || jpj) {
            app.shirtStyle = 3;
            app.headwear = app.gender === 1 ? 5 : 0;
            app.glasses = 0;
        }
        const root = new THREE.Group();
        root.userData.actor = true;
        // (a moving thing: event-stall merging leaves it alone)
        root.userData.characterRadius = 0.5;
        const rig = new THREE.Group();
        root.add(rig);
        rig.scale.setScalar([0.88, 1, 1.12][app.height] || 1);

        const skinHex = O.skin[app.skin] || O.skin[3];
        const skin = U.M(skinHex);
        const NAVY = '#1c2a4a';
        const sc = polis ? NAVY : jpj ? '#f4f6f8' : O.shirt[app.shirt] || O.shirt[0]
          , pc = polis || jpj ? NAVY : O.pants[app.pants] || O.pants[0];
        const style0 = O.shirtStyle[app.shirtStyle] || 'T-shirt';
        const pat = polis || jpj ? 'Plain' : (+app.pattern > 0 ? O.pattern[app.pattern] : style0 === 'Batik shirt' ? 'Batik' : 'Plain') || 'Plain';
        const prem = polis || jpj ? null : style0 === 'Happi coat' ? 'seigaiha' : style0 === 'Samurai haori' ? 'silk' : style0 === 'Hanbok' ? 'hanbok' : null;
        // (the hanbok: its plain silk, shiny too)
        let shirt = prem ? premFabric(sc, prem) : pat === 'Plain' ? U.M(sc) : fabric(sc, pat)
          , plainShirt = U.M(sc)
          , second = U.M(pc)
          , gold = U.M(GOLD);
        let shoes = U.M(polis || jpj ? '#141414' : O.shoes[app.shoes] || O.shoes[0]);
        // 🎁 Kotak Misteri prizes (js/mystery.js): a shiny costume print on the top, shiny pants, shiny shoes (never on a uniform)
        const MY = MGC.MYSTERY
          , mb = k => (MY && !polis && !jpj && +app[k] > 0 && +app[k] <= 10 ? +app[k] : 0);
        const mbC = mb('mbC')
          , mbP = mb('mbP')
          , mbS = mb('mbS')
          , mbG = mb('mbG');
        if (mbC) {
            shirt = MY.mat('costume', mbC) || shirt;
            plainShirt = shirt;
        }
        if (mbP)
            second = MY.mat('pants', mbP) || second;
        if (mbS)
            shoes = MY.mat('shoes', mbS) || shoes;
        const shiny = !!(mbC || mbP || mbS || mbG)
          , premShiny = !!prem && !mbC;
        const hairHex = O.hairColor[app.hairColor] || O.hairColor[0];
        const hair = U.M(hairHex);
        const black = U.M(BLACK);
        const girl = app.gender === 1;
        const bw = ([0.85, 1, 1.22][app.body] || 1) * (girl ? 0.93 : 1);
        const style = style0;
        // below the waist: trouser outfits can swap to jeans, shorts, kain pelikat or veshti
        const trouserTop = ['T-shirt', 'Hoodie', 'Kemeja', 'Batik shirt', 'Jersey', 'Kurta', 'Samfu', 'Tang jacket', 'Happi coat'].includes(style) || (style === 'Hanbok' && !girl);
        const bottom = trouserTop && !polis && !jpj ? (O.bottom[app.bottom] || 'Trousers') : 'Trousers';
        const wrap = bottom === 'Kain pelikat' || bottom === 'Veshti';
        // a cloth wrapped to the ankles
        const shoeStyle = polis || jpj ? 'Leather shoes' : O.shoeStyle[app.shoeStyle] || 'Sneakers';

        // which parts each outfit uses
        const longSleeve = ['Baju Melayu', 'Hoodie', 'Baju Kurung', 'Kurta', 'Samfu', 'Kebaya', 'Salwar kameez', 'Tang jacket', 'Samurai haori', 'Hanbok'].includes(style);
        const legMat = style === 'Baju Melayu' ? shirt : style === 'Cheongsam' || style === 'Kebaya' || wrap ? skin : bottom === 'Shorts' ? skin : second;
        const sleeveMat = style === 'Saree' ? second : shirt;

        // legs (pivot at hip)
        const legs = [];
        for (const sx of [-0.13, 0.13]) {
            const pivot = new THREE.Group();
            pivot.position.set(sx * bw, 0.42, 0);
            rig.add(pivot);
            U.mesh(U.cylGeo(0.088, 0.082, 0.32, 10), legMat, 0, -0.17, 0, pivot);
            if (bottom === 'Shorts') {
                U.mesh(U.cylGeo(0.1, 0.098, 0.15, 10), second, 0, -0.06, 0, pivot);
                U.mesh(U.cylGeo(0.101, 0.101, 0.025, 10), U.M(shade(pc, 0.8)), 0, -0.13, 0, pivot);
            }
            if (bottom === 'Jeans' && legMat === second) {
                // denim: orange top-stitching down the outside seam and a rolled-up cuff
                U.mesh(new THREE.BoxGeometry(0.008,0.28,0.01), U.M('#d98b3a'), sx > 0 ? 0.087 : -0.087, -0.16, 0, pivot);
                U.mesh(U.cylGeo(0.093, 0.093, 0.05, 10), U.M(shade(pc, 1.35)), 0, -0.31, 0, pivot);
            } else if (legMat === second) {
                // trousers: turned-up hem, a front crease and a side seam
                U.mesh(U.cylGeo(0.09, 0.09, 0.045, 10), U.M(shade(pc, 0.82)), 0, -0.31, 0, pivot);
                U.mesh(new THREE.BoxGeometry(0.012,0.26,0.012), U.M(shade(pc, 0.78)), 0, -0.16, 0.084, pivot);
                U.mesh(new THREE.BoxGeometry(0.01,0.28,0.012), U.M(shade(pc, 1.15)), sx > 0 ? 0.086 : -0.086, -0.16, 0, pivot);
            }
            const shoeHex = polis || jpj ? '#141414' : mbS ? MY.hex('shoes', mbS) : O.shoes[app.shoes] || O.shoes[0];
            if (shoeStyle === 'Sneakers') {
                U.mesh(U.roundedBox(0.2, 0.12, 0.28, 0.05), shoes, 0, -0.36, 0.04, pivot);
                for (let k = 0; k < 2; k++)
                    U.mesh(new THREE.BoxGeometry(0.1,0.012,0.02), U.M(shade(shoeHex, 0.7)), 0, -0.3, 0.1 + k * 0.05, pivot);
                // laces
                U.mesh(U.roundedBox(0.21, 0.04, 0.29, 0.015), U.M('#f4f1ea'), 0, -0.415, 0.04, pivot).castShadow = false;
            } else if (shoeStyle === 'Selipar' || shoeStyle === 'Capal') {
                // bare foot on a flat sole: selipar have a thin Y strap, capal a thick leather sole and two crossed straps
                U.mesh(U.roundedBox(0.15, 0.07, 0.24, 0.035), skin, 0, -0.37, 0.05, pivot);
                for (const t of [-0.02, 0.06, 0.11])
                    U.mesh(U.sphereGeo(0.018, 5), skin, 0.04 - (t + 0.02) * 0.4, -0.355, 0.15 + t * 0.15, pivot);
                // toes
                const capal = shoeStyle === 'Capal'
                  , sole = U.M(capal ? shade(shoeHex === '#ffffff' ? '#8a5a35' : shoeHex, 0.9) : shoeHex);
                U.mesh(U.roundedBox(0.19, capal ? 0.05 : 0.03, 0.29, 0.012), sole, 0, -0.41, 0.04, pivot);
                if (capal)
                    for (const r of [-0.5, 0.5]) {
                        const st = U.mesh(U.roundedBox(0.17, 0.025, 0.04, 0.01), U.M(shade(shoeHex === '#ffffff' ? '#8a5a35' : shoeHex, 0.7)), 0, -0.34, 0.06, pivot);
                        st.rotation.y = r;
                    }
                else {
                    for (const s2 of [-1, 1]) {
                        const st = U.mesh(U.roundedBox(0.012, 0.02, 0.13, 0.005), U.M(shade(shoeHex, 0.75)), s2 * 0.05, -0.34, 0.08, pivot);
                        st.rotation.y = s2 * 0.45;
                    }
                }
            } else if (shoeStyle === 'Heels') {
                U.mesh(U.roundedBox(0.15, 0.09, 0.25, 0.045), shoes, 0, -0.37, 0.05, pivot);
                U.mesh(U.cylGeo(0.022, 0.016, 0.08, 6), shoes, 0, -0.41, -0.06, pivot);
                U.mesh(U.roundedBox(0.13, 0.02, 0.06, 0.01), U.M(shade(shoeHex, 0.75)), 0, -0.33, 0.13, pivot);
            } else {
                // leather shoes: a low, glossy shoe with a toe cap and no laces
                U.mesh(U.roundedBox(0.19, 0.1, 0.28, 0.045), shoes, 0, -0.37, 0.04, pivot);
                U.mesh(new THREE.BoxGeometry(0.17,0.008,0.01), U.M(shade(shoeHex, 0.6)), 0, -0.34, 0.12, pivot);
                U.mesh(U.roundedBox(0.2, 0.025, 0.29, 0.01), U.M(shade(shoeHex, 0.55)), 0, -0.418, 0.04, pivot).castShadow = false;
            }
            legs.push(pivot);
        }

        // ---------- outfits ----------
        const torsoMat = style === 'Saree' ? second : shirt;
        if (style !== 'Cheongsam')
            U.mesh(U.cylGeo(0.26 * bw, 0.34 * bw, 0.56, 16), torsoMat, 0, 0.68, 0, rig);
        const trousers = trouserTop && !wrap;
        if (wrap) {
            // kain pelikat (checked) or veshti (white with a gold border), wrapped from the waist to the ankles with a tucked front fold
            const veshti = bottom === 'Veshti'
              , wm = veshti ? U.M('#f7f3e8') : fabric(pc, 'Checks');
            U.mesh(U.cylGeo(0.34 * bw, 0.37 * bw, 0.38, 18), wm, 0, 0.25, 0, rig);
            U.mesh(U.cylGeo(0.345 * bw, 0.345 * bw, 0.05, 18), veshti ? wm : U.M(shade(pc, 0.7)), 0, 0.43, 0, rig);
            if (veshti)
                U.mesh(U.cylGeo(0.372 * bw, 0.372 * bw, 0.04, 18), gold, 0, 0.08, 0, rig);
            const fold = U.mesh(U.roundedBox(0.09, 0.36, 0.03, 0.01), veshti ? wm : U.M(shade(pc, 0.85)), 0.06, 0.25, 0.355 * bw, rig);
            fold.rotation.z = 0.05;
            if (veshti)
                U.mesh(U.roundedBox(0.02, 0.36, 0.032, 0.005), gold, 0.1, 0.25, 0.357 * bw, rig);
        }
        if (trousers) {
            // hips of the trousers so the legs join the body, a waistband with belt loops and a buckle
            U.mesh(U.cylGeo(0.33 * bw, 0.3 * bw, 0.14, 16), second, 0, 0.42, 0, rig);
            if (style === 'Kemeja')
                U.mesh(U.roundedBox(0.07, 0.05, 0.02, 0.01), U.M('#c9ced6'), 0, 0.43, 0.35 * bw, rig);
            // belt buckle
            U.mesh(new THREE.BoxGeometry(0.012,0.12,0.012), U.M(shade(pc, 0.7)), 0, 0.38, 0.32 * bw, rig);
            // fly seam
        }
        if (style === 'T-shirt') {
            const p = U.mesh(U.cylGeo(0.09, 0.09, 0.02, 14), U.M(shade(sc, sc === '#ffffff' ? 0.75 : 0.7)), 0, 0.74, 0.3 * bw, rig);
            p.rotation.x = Math.PI / 2 - 0.12;
            U.mesh(new THREE.TorusGeometry(0.115,0.02,6,16), U.M(shade(sc, 0.78)), 0, 0.955, 0.02, rig).rotation.x = Math.PI / 2;
            // ribbed neckline
            U.mesh(U.cylGeo(0.345 * bw, 0.345 * bw, 0.04, 16), U.M(shade(sc, 0.85)), 0, 0.42 + 0.06, 0, rig);
            // hem
            const star = U.mesh(new THREE.CircleGeometry(0.05,5), U.M(sc === '#ffffff' ? '#e0473a' : '#ffffff'), 0, 0.74, 0.311 * bw, rig);
            star.rotation.x = -0.12;
            // little chest print
        }
        if (style === 'Kemeja') {
            for (const s of [-1, 1]) {
                const c = U.mesh(U.roundedBox(0.16, 0.05, 0.12, 0.02), U.M('#ffffff'), s * 0.08, 0.95, 0.15, rig);
                c.rotation.set(0.3, 0, s * -0.5);
            }
            U.mesh(U.roundedBox(0.03, 0.42, 0.02, 0.01), U.M(shade(sc, 0.75)), 0, 0.7, 0.3 * bw, rig).rotation.x = -0.13;
            U.mesh(U.roundedBox(0.1, 0.09, 0.02, 0.01), U.M(shade(sc, 0.8)), 0.12 * bw, 0.8, 0.28 * bw, rig).rotation.x = -0.13;
            for (const y of [0.88, 0.78, 0.68, 0.58, 0.5])
                U.mesh(U.sphereGeo(0.014, 5), U.M(sc === '#ffffff' ? '#c9ced6' : '#f4f1ea'), 0, y, 0.305 * bw + (0.9 - y) * 0.03, rig);
            U.mesh(U.cylGeo(0.345 * bw, 0.345 * bw, 0.06, 16), U.M('#5a3a24'), 0, 0.43, 0, rig);
        }
        if (style === 'Batik shirt') {
            // short-sleeved batik kemeja: open collar, button placket, worn untucked with a straight hem
            for (const s of [-1, 1]) {
                const c = U.mesh(U.roundedBox(0.16, 0.05, 0.12, 0.02), shirt, s * 0.08, 0.95, 0.15, rig);
                c.rotation.set(0.3, 0, s * -0.5);
            }
            U.mesh(U.roundedBox(0.035, 0.44, 0.02, 0.01), plainShirt, 0, 0.69, 0.3 * bw, rig).rotation.x = -0.13;
            for (const y of [0.84, 0.72, 0.6, 0.5])
                U.mesh(U.sphereGeo(0.013, 5), U.M('#f4f1ea'), 0, y, 0.31 * bw + (0.9 - y) * 0.03, rig);
            U.mesh(U.cylGeo(0.35 * bw, 0.35 * bw, 0.05, 16), shirt, 0, 0.43, 0, rig);
        }
        if (style === 'Jersey') {
            // football jersey: contrast V-neck and cuffs, side panels, crest and a number on the back
            const trim = U.M(sc === '#ffffff' ? '#e0473a' : '#ffffff');
            for (const s of [-1, 1]) {
                const v = U.mesh(U.roundedBox(0.03, 0.16, 0.02, 0.01), trim, s * 0.045, 0.9, 0.27 * bw, rig);
                v.rotation.set(-0.25, 0, s * 0.45);
            }
            for (const s of [-1, 1])
                U.mesh(U.roundedBox(0.03, 0.42, 0.04, 0.01), trim, s * 0.31 * bw, 0.66, 0, rig);
            U.mesh(U.roundedBox(0.07, 0.08, 0.02, 0.02), gold, 0.12 * bw, 0.8, 0.29 * bw, rig).rotation.x = -0.13;
            const num = U.mesh(U.roundedBox(0.16, 0.22, 0.02, 0.02), trim, 0, 0.72, -0.31 * bw, rig);
            num.rotation.x = 0.13;
            U.mesh(U.roundedBox(0.03, 0.18, 0.025, 0.01), U.M(sc), -0.03, 0.72, -0.315 * bw, rig).rotation.x = 0.13;
            U.mesh(U.cylGeo(0.345 * bw, 0.345 * bw, 0.04, 16), trim, 0, 0.42 + 0.06, 0, rig);
        }
        if (style === 'Kurta') {
            // knee-length kurta: stand collar, half placket with buttons, side slits
            U.mesh(U.cylGeo(0.34 * bw, 0.39 * bw, 0.36, 18), shirt, 0, 0.32, 0, rig);
            U.mesh(U.cylGeo(0.12, 0.13, 0.08, 12), shirt, 0, 0.98, 0, rig);
            U.mesh(U.roundedBox(0.04, 0.24, 0.02, 0.01), U.M(shade(sc, 0.8)), 0, 0.82, 0.29 * bw, rig).rotation.x = -0.13;
            for (const y of [0.9, 0.82, 0.74])
                U.mesh(U.sphereGeo(0.014, 5), gold, 0, y, 0.305 * bw + (0.9 - y) * 0.03, rig);
            for (const s of [-1, 1])
                U.mesh(U.roundedBox(0.012, 0.2, 0.02, 0.005), U.M(shade(sc, 0.6)), s * 0.38 * bw, 0.24, 0, rig);
        }
        if (style === 'Samfu' || style === 'Tang jacket') {
            // mandarin collar and knotted frog buttons (samfu: diagonal opening; tang jacket: straight front)
            U.mesh(U.cylGeo(0.12, 0.13, 0.1, 12), shirt, 0, 0.99, 0, rig);
            U.mesh(new THREE.TorusGeometry(0.125,0.01,4,16), gold, 0, 1.04, 0, rig).rotation.x = Math.PI / 2;
            const frogs = style === 'Samfu' ? [[0.05, 0.9], [0.14, 0.82], [0.2, 0.72], [0.22, 0.6]] : [[0, 0.88], [0, 0.78], [0, 0.68], [0, 0.58], [0, 0.48]];
            for (const [fx,y] of frogs) {
                U.mesh(U.roundedBox(0.09, 0.016, 0.02, 0.006), gold, fx * bw, y, 0.3 * bw + (0.9 - y) * 0.03, rig);
                U.mesh(U.sphereGeo(0.016, 5), gold, fx * bw + 0.05, y, 0.305 * bw + (0.9 - y) * 0.03, rig);
            }
            if (style === 'Samfu') {
                const ed = U.mesh(U.roundedBox(0.02, 0.36, 0.02, 0.006), U.M(shade(sc, 0.7)), 0.12 * bw, 0.76, 0.3 * bw, rig);
                ed.rotation.set(-0.13, 0, 0.55);
            } else
                U.mesh(U.roundedBox(0.02, 0.5, 0.02, 0.006), U.M(shade(sc, 0.7)), 0, 0.68, 0.305 * bw, rig).rotation.x = -0.13;
            U.mesh(U.cylGeo(0.35 * bw, 0.35 * bw, 0.05, 16), shirt, 0, 0.44, 0, rig);
        }
        if (style === 'Kebaya') {
            // fitted kebaya to the hips with an embroidered gold edge and three kerongsang brooches, over a long batik sarong
            U.mesh(U.cylGeo(0.33 * bw, 0.37 * bw, 0.16, 18), shirt, 0, 0.36, 0, rig);
            for (const s of [-1, 1]) {
                const e = U.mesh(U.roundedBox(0.02, 0.6, 0.02, 0.006), gold, s * 0.05, 0.64, 0.3 * bw, rig);
                e.rotation.set(-0.13, 0, s * 0.18);
            }
            for (const y of [0.86, 0.74, 0.62]) {
                U.mesh(U.sphereGeo(0.024, 6), gold, 0, y, 0.31 * bw + (0.9 - y) * 0.03, rig);
                U.mesh(U.sphereGeo(0.012, 5), U.M('#e0473a'), 0, y, 0.33 * bw + (0.9 - y) * 0.03, rig);
            }
            U.mesh(U.cylGeo(0.36 * bw, 0.4 * bw, 0.38, 18), fabric(pc, 'Batik'), 0, 0.25, 0, rig);
        }
        if (style === 'Salwar kameez') {
            // knee-length kameez with side slits, loose salwar trousers, and a dupatta over the shoulders
            U.mesh(U.cylGeo(0.33 * bw, 0.4 * bw, 0.38, 18), shirt, 0, 0.32, 0, rig);
            U.mesh(new THREE.TorusGeometry(0.4 * bw,0.015,5,22), gold, 0, 0.13, 0, rig).rotation.x = Math.PI / 2;
            U.mesh(new THREE.TorusGeometry(0.11,0.014,6,16), gold, 0, 0.96, 0.07, rig).rotation.x = Math.PI / 2 - 0.4;
            const dup = U.M(shade(pc, 1.1));
            const d1 = U.mesh(U.roundedBox(0.75 * bw, 0.1, 0.08, 0.04), dup, 0, 0.93, 0.05, rig);
            d1.rotation.x = 0.2;
            for (const s of [-1, 1]) {
                const tail = U.mesh(U.roundedBox(0.14, 0.62, 0.04, 0.02), dup, s * 0.36 * bw, 0.62, -0.18 * bw, rig);
                tail.rotation.set(0.12, 0, s * 0.05);
                U.mesh(U.roundedBox(0.145, 0.03, 0.045, 0.01), gold, s * 0.36 * bw, 0.32, -0.15 * bw, rig);
            }
        }
        if (style === 'Happi coat') {
            // Japanese festival happi: straight coat to the hips in a wave print, black collar band with kanji down both front edges,
            // a twisted white hachimaki-style sash at the waist and a big 祭 crest on the back
            U.mesh(U.cylGeo(0.345 * bw, 0.36 * bw, 0.2, 16), shirt, 0, 0.42, 0, rig);
            const band = decal('collar', '#1b1b20');
            for (const sd of [-1, 1]) {
                const e = U.mesh(new THREE.BoxGeometry(0.075,0.62,0.02), band, sd * 0.06, 0.66, 0.305 * bw, rig);
                e.rotation.set(-0.13, 0, sd * 0.2);
            }
            U.mesh(new THREE.TorusGeometry(0.135,0.03,6,16), U.M('#1b1b20'), 0, 0.96, 0.03, rig).rotation.x = Math.PI / 2 - 0.25;
            U.mesh(U.cylGeo(0.35 * bw, 0.35 * bw, 0.07, 16), U.M('#f7f3e8'), 0, 0.5, 0, rig);
            // sash
            const knot = U.mesh(U.sphereGeo(0.045, 8), U.M('#f7f3e8'), 0.16 * bw, 0.5, 0.32 * bw, rig);
            knot.scale.set(1.3, 0.8, 0.8);
            for (const sd of [-1, 1]) {
                const tl = U.mesh(U.roundedBox(0.04, 0.12, 0.02, 0.01), U.M('#f7f3e8'), 0.16 * bw + sd * 0.03, 0.43, 0.33 * bw, rig);
                tl.rotation.z = sd * 0.25;
            }
            const back = new THREE.Mesh(new THREE.PlaneGeometry(0.34,0.34),decal('matsuri', '#c8102e'));
            back.position.set(0, 0.72, -0.315 * bw);
            back.rotation.set(0.13, Math.PI, 0);
            rig.add(back);
        }
        if (style === 'Samurai haori') {
            // samurai haori over a kimono: white under-collar crossing left over right, crests on chest and back,
            // braided himo cords tied at the chest, and pleated hakama trousers down to the ankles
            const kimono = U.M('#f4efe2');
            for (const sd of [-1, 1]) {
                const e = U.mesh(new THREE.BoxGeometry(0.06,0.4,0.02), kimono, sd * 0.05, 0.8, 0.3 * bw, rig);
                e.rotation.set(-0.13, 0, sd * 0.5);
            }
            for (const sd of [-1, 1]) {
                const lap = U.mesh(new THREE.BoxGeometry(0.07,0.62,0.025), U.M(shade(sc, 0.72)), sd * 0.13 * bw, 0.68, 0.31 * bw, rig);
                lap.rotation.set(-0.13, 0, sd * 0.06);
            }
            const mon = decal('mon', '#f4efe2');
            for (const sd of [-1, 1]) {
                const m = new THREE.Mesh(new THREE.PlaneGeometry(0.09,0.09),mon);
                m.position.set(sd * 0.17 * bw, 0.84, 0.3 * bw);
                m.rotation.x = -0.13;
                rig.add(m);
            }
            const mb = new THREE.Mesh(new THREE.PlaneGeometry(0.14,0.14),mon);
            mb.position.set(0, 0.86, -0.3 * bw);
            mb.rotation.set(0.13, Math.PI, 0);
            rig.add(mb);
            U.mesh(U.roundedBox(0.14, 0.03, 0.03, 0.012), U.M('#f4efe2'), 0, 0.7, 0.33 * bw, rig);
            // himo cords
            for (const sd of [-1, 1])
                U.mesh(U.sphereGeo(0.022, 6), U.M('#f4efe2'), sd * 0.03, 0.66, 0.335 * bw, rig);
            // hakama: wide pleated split skirt from the waist to the ankles, with a stiff back panel (koshi-ita)
            const hk = U.M(shade(pc, 0.9));
            U.mesh(U.cylGeo(0.33 * bw, 0.45 * bw, 0.46, 20), hk, 0, 0.21, 0, rig);
            for (let k = 0; k < 5; k++) {
                const pl = U.mesh(new THREE.BoxGeometry(0.012,0.44,0.01), U.M(shade(pc, 0.6)), (-0.16 + k * 0.08) * bw, 0.21, 0.385 * bw, rig);
                pl.rotation.x = -0.25;
            }
            U.mesh(U.cylGeo(0.34 * bw, 0.34 * bw, 0.07, 18), U.M(shade(pc, 0.75)), 0, 0.45, 0, rig);
            // waist ties
            U.mesh(U.roundedBox(0.2, 0.12, 0.03, 0.02), U.M(shade(pc, 0.8)), 0, 0.46, -0.35 * bw, rig);
        }
        if (style === 'Hanbok') {
            // Korean hanbok: short jeogori jacket with a white dongjeong collar and a long red otgoreum bow;
            // men wear baji trousers tied at the ankle, women a full high-waisted chima skirt to the floor
            const ribbon = U.M('#c8102e')
              , white = U.M('#fbfaf6');
            if (girl) {
                U.mesh(U.cylGeo(0.3 * bw, 0.52 * bw, 0.74, 22), U.M(pc === '#2c2620' ? '#e3527a' : pc), 0, 0.42, 0, rig);
                // chima from just under the chest
                U.mesh(U.cylGeo(0.305 * bw, 0.305 * bw, 0.05, 22), U.M(shade(pc, 0.8)), 0, 0.78, 0, rig);
            } else {
                U.mesh(U.cylGeo(0.35 * bw, 0.36 * bw, 0.14, 16), shirt, 0, 0.5, 0, rig);
                U.mesh(U.cylGeo(0.355 * bw, 0.355 * bw, 0.04, 16), U.M(shade(sc, 0.75)), 0, 0.44, 0, rig);
            }
            for (const sd of [-1, 1]) {
                const g2 = U.mesh(new THREE.BoxGeometry(0.06,0.3,0.02), U.M(shade(sc, 0.65)), sd * 0.05, 0.86, 0.29 * bw, rig);
                g2.rotation.set(-0.13, 0, sd * 0.55);
            }
            for (const sd of [-1, 1]) {
                const dj = U.mesh(new THREE.BoxGeometry(0.025,0.28,0.022), white, sd * 0.062, 0.87, 0.3 * bw, rig);
                dj.rotation.set(-0.13, 0, sd * 0.55);
            }
            const bow = new THREE.Group();
            bow.position.set(0.07 * bw, girl ? 0.82 : 0.7, 0.33 * bw);
            rig.add(bow);
            for (const sd of [-1, 1]) {
                const loop = U.mesh(U.roundedBox(0.09, 0.04, 0.02, 0.012), ribbon, sd * 0.045, 0, 0, bow);
                loop.rotation.z = sd * 0.35;
            }
            U.mesh(U.sphereGeo(0.022, 6), ribbon, 0, 0, 0.005, bow);
            for (const [dx,len] of [[-0.02, 0.34], [0.025, 0.28]]) {
                const tail = U.mesh(U.roundedBox(0.035, len, 0.012, 0.006), ribbon, dx, -len / 2, 0.004, bow);
                tail.rotation.z = dx * 3;
            }
        }
        if (style === 'Hoodie') {
            const hood = U.mesh(U.sphereGeo(0.26, 12), shirt, 0, 0.98, -0.16, rig);
            hood.scale.set(1.2, 0.6, 0.8);
            U.mesh(U.roundedBox(0.32, 0.14, 0.06, 0.03), U.M(shade(sc, 0.8)), 0, 0.6, 0.3 * bw, rig);
            for (const s of [-1, 1])
                U.mesh(U.cylGeo(0.012, 0.012, 0.2, 4), U.M('#ffffff'), s * 0.06, 0.86, 0.27 * bw, rig);
            U.mesh(U.cylGeo(0.35 * bw, 0.35 * bw, 0.07, 16), U.M(shade(sc, 0.8)), 0, 0.47, 0, rig);
            // ribbed waistband
        }
        if (style === 'Baju Melayu') {
            // samping (waist cloth) in the second colour with a gold band, plus a stand collar
            U.mesh(U.cylGeo(0.36 * bw, 0.41 * bw, 0.24, 16), fabric(pc, 'Songket'), 0, 0.47, 0, rig);
            // songket samping
            U.mesh(U.cylGeo(0.365 * bw, 0.365 * bw, 0.04, 16), gold, 0, 0.53, 0, rig);
            U.mesh(U.cylGeo(0.12, 0.14, 0.08, 12), shirt, 0, 0.98, 0, rig);
            for (const y of [0.9, 0.82, 0.74])
                U.mesh(U.sphereGeo(0.018, 6), gold, 0, y, 0.29 * bw - (0.9 - y) * 0.15, rig);
        }
        if (style === 'Baju Kurung') {
            U.mesh(U.cylGeo(0.27 * bw, 0.44 * bw, 0.66, 18), shirt, 0, 0.64, 0, rig);
            // long tunic
            U.mesh(U.cylGeo(0.37 * bw, 0.42 * bw, 0.34, 18), second, 0, 0.17, 0, rig);
            // kain
            U.mesh(new THREE.TorusGeometry(0.11,0.015,6,16), gold, 0, 0.97, 0.06, rig).rotation.x = Math.PI / 2 - 0.4;
        }
        if (style === 'Saree') {
            U.mesh(U.cylGeo(0.3 * bw, 0.43 * bw, 0.64, 18), shirt, 0, 0.36, 0, rig);
            // draped skirt
            U.mesh(new THREE.TorusGeometry(0.42 * bw,0.025,6,24), gold, 0, 0.06, 0, rig).rotation.x = Math.PI / 2;
            for (let k = -2; k <= 2; k++) {
                const pl = U.mesh(U.roundedBox(0.035, 0.5, 0.02, 0.008), U.M(shade(sc, k % 2 ? 0.85 : 1.08)), k * 0.04, 0.3, 0.36 * bw + 0.01, rig);
                pl.rotation.x = -0.18;
            }
            // front pleats
            const pallu = U.mesh(U.roundedBox(0.22, 0.88, 0.05, 0.02), shirt, 0.02, 0.73, 0.29 * bw, rig);
            pallu.rotation.set(-0.12, 0, 0.62);
            const edge = U.mesh(U.roundedBox(0.03, 0.88, 0.055, 0.01), gold, 0.1, 0.71, 0.295 * bw, rig);
            edge.rotation.set(-0.12, 0, 0.62);
            U.mesh(U.roundedBox(0.24, 0.72, 0.05, 0.02), shirt, -0.16 * bw, 0.62, -0.3 * bw, rig).rotation.x = 0.12;
        }
        if (style === 'Cheongsam') {
            U.mesh(U.cylGeo(0.25 * bw, 0.31 * bw, 0.86, 18), shirt, 0, 0.6, 0, rig);
            // fitted dress
            U.mesh(U.cylGeo(0.12, 0.13, 0.1, 12), gold, 0, 1.0, 0, rig);
            // mandarin collar
            const flap = U.mesh(U.roundedBox(0.03, 0.3, 0.02, 0.01), gold, 0.09, 0.86, 0.27 * bw, rig);
            flap.rotation.set(-0.1, 0, 0.9);
            for (const [x,y] of [[0.16, 0.8], [0.2, 0.7], [0.22, 0.6]])
                U.mesh(U.sphereGeo(0.02, 6), gold, x * bw, y, 0.27 * bw, rig);
            const slit = U.mesh(U.roundedBox(0.02, 0.22, 0.02, 0.01), U.M(shade(sc, 0.6)), 0.2 * bw, 0.27, 0.22 * bw, rig);
            slit.rotation.x = -0.05;
        }

        // arms (pivot at shoulder)
        const arms = [];
        for (const s of [-1, 1]) {
            const pivot = new THREE.Group();
            pivot.position.set(s * 0.33 * bw, 0.9, 0);
            rig.add(pivot);
            U.mesh(U.cylGeo(0.075, 0.07, 0.36, 8), longSleeve ? shirt : skin, 0, -0.18, 0, pivot).rotation.z = s * 0.12;
            if (!longSleeve) {
                U.mesh(U.cylGeo(0.088, 0.085, 0.13, 8), sleeveMat, 0, -0.04, 0, pivot);
                U.mesh(U.cylGeo(0.09, 0.09, 0.025, 8), U.M(shade(style === 'Saree' ? pc : sc, 0.8)), 0, -0.1, 0, pivot);
            } else if (style !== 'Samurai haori' && style !== 'Hanbok')
                U.mesh(U.cylGeo(0.078, 0.078, 0.05, 8), U.M(shade(sc, 0.8)), 0, -0.33, 0, pivot).rotation.z = s * 0.12;
            // cuff
            if (style === 'Happi coat') {
                U.mesh(U.cylGeo(0.105, 0.13, 0.2, 10), shirt, 0, -0.08, 0, pivot);
                U.mesh(U.cylGeo(0.132, 0.132, 0.03, 10), U.M('#1b1b20'), 0, -0.18, 0, pivot);
            }
            if (style === 'Samurai haori') {
                // big square kimono sleeves hanging from the arm
                const sl = U.mesh(U.roundedBox(0.17, 0.32, 0.26, 0.05), shirt, s * 0.01, -0.2, -0.02, pivot);
                sl.rotation.z = s * 0.12;
                U.mesh(U.cylGeo(0.08, 0.08, 0.03, 8), U.M('#f4efe2'), s * 0.02, -0.34, 0, pivot);
            }
            if (style === 'Hanbok') {
                // saekdong: rainbow bands on the lower sleeve, then a white cuff
                ['#c8102e', '#f2b705', '#2e8b57', '#2a5db0', '#e0408a'].forEach( (cc, i) => U.mesh(U.cylGeo(0.079, 0.079, 0.028, 8), U.M(cc), s * 0.012, -0.2 - i * 0.026, 0, pivot));
                U.mesh(U.cylGeo(0.08, 0.08, 0.035, 8), U.M('#fbfaf6'), s * 0.02, -0.34, 0, pivot);
            }
            U.mesh(U.sphereGeo(0.075, 8), skin, s * 0.02, -0.38, 0, pivot);
            arms.push(pivot);
        }
        // handbag: hangs from the left forearm (backpack sits on the back)
        let bagRef = null;
        if (app.bag) {
            const bag = MGC.makeBag(+app.bag);
            if (+app.bag === 6) {
                bag.position.set(0, 0.62, -0.3 * bw);
                rig.add(bag);
            } else {
                bag.position.set(0.05, -0.3, 0.07);
                bag.rotation.y = -0.2;
                arms[1].add(bag);
            }
            bagRef = bag;
        }

        // ---------- head ----------
        const head = new THREE.Group();
        head.position.set(0, 1.32, 0);
        rig.add(head);
        U.mesh(U.sphereGeo(0.42, 20), skin, 0, 0, 0, head);
        for (const s of [-1, 1])
            U.mesh(U.sphereGeo(0.08, 8), skin, s * 0.41, -0.02, 0, head);
        U.mesh(U.sphereGeo(0.045, 8), U.M(shade(skinHex, 0.88)), 0, -0.06, 0.415, head).castShadow = false;
        // nose

        const hw = O.headwear[app.headwear] || 'None';
        const hs = O.hairStyle[app.hairStyle] || 'Short';
        // under a hat only the hair that shows below it is built, so fringes and spikes never poke through the hat
        const hatOn = ['Songkok', 'Cap', 'Cap (backwards)', 'Straw hat', 'Kopiah', 'Bucket hat'].includes(hw);
        const covered = ['Tudung', 'Helmet', 'Tudung bawal', 'Shawl'].includes(hw);
        // hair fully hidden
        if (!covered && hs !== 'Bald') {
            if (hs !== 'Mohawk' || hatOn) {
                const cap = new THREE.Mesh(new THREE.SphereGeometry(0.445,20,12,0,Math.PI * 2,0,Math.PI * 0.52),hair);
                cap.rotation.x = -0.32;
                cap.position.set(0, 0.03, -0.03);
                cap.castShadow = true;
                head.add(cap);
            }
            if (hs === 'Short' && !hatOn)
                U.mesh(U.roundedBox(0.62, 0.12, 0.2, 0.05), hair, 0, 0.27, 0.28, head).rotation.x = 0.5;
            if (hs === 'Spiky' && !hatOn) {
                // gelled-up lala zai spikes: a tall front fringe row, a crown row and a back row, all pointing up and out
                const rows = [[6, 0.3, 0.12, 0.46, -0.55, 0.13], [5, 0.44, -0.04, 0.5, -0.15, 0.12], [4, 0.36, -0.22, 0.4, 0.35, 0.11]];
                for (const [n,y,z,len,tilt,r] of rows)
                    for (let i = 0; i < n; i++) {
                        const f = n === 1 ? 0 : i / (n - 1) - 0.5
                          , c = U.mesh(new THREE.ConeGeometry(r,len,6), hair, f * 0.66, y + (0.5 - Math.abs(f)) * 0.06, z, head);
                        c.rotation.z = -f * 1.1;
                        c.rotation.x = tilt;
                    }
            }
            if (hs === 'Long') {
                const back = U.mesh(U.roundedBox(0.84, 0.82, 0.34, 0.15), hair, 0, -0.23, -0.29, head);
                back.rotation.x = 0.1;
                /* (it sat inside the head: the back of the head showed through as a skin patch) */
                if (!hatOn)
                    U.mesh(U.roundedBox(0.66, 0.1, 0.18, 0.04), hair, 0, 0.3, 0.28, head).rotation.x = 0.6;
            }
            if (hs === 'Bun' && !hatOn)
                U.mesh(U.sphereGeo(0.17, 12), hair, 0, 0.38, -0.28, head);
            if (hs === 'Curly' && !hatOn)
                for (let i = 0; i < 13; i++) {
                    const a = i * 2.4
                      , r = 0.3 + (i % 3) * 0.04;
                    U.mesh(U.sphereGeo(0.15, 8), hair, Math.cos(a) * r, 0.3 + (i % 4) * 0.04, Math.sin(a) * r * 0.9 - 0.05, head);
                }
            if (hs === 'Ponytail') {
                const t = U.mesh(U.sphereGeo(0.14, 10), hair, 0, 0.0, -0.5, head);
                t.scale.set(0.9, 2.2, 0.9);
                t.rotation.x = 0.4;
                U.mesh(new THREE.TorusGeometry(0.08,0.025,6,12), U.M('#e0473a'), 0, 0.2, -0.43, head).rotation.x = 1.2;
            }
            if (hs === 'Braid') {
                // one long plait down the back, tied with a band
                for (let k = 0; k < 7; k++) {
                    const b = U.mesh(U.sphereGeo(0.085 - k * 0.006, 8), hair, (k % 2 ? 0.02 : -0.02), -0.12 - k * 0.11, -0.4 - Math.min(k, 3) * 0.02, head);
                    b.scale.set(1, 1.15, 0.9);
                }
                U.mesh(new THREE.TorusGeometry(0.035,0.014,6,10), U.M('#e6b422'), 0, -0.86, -0.46, head).rotation.x = Math.PI / 2;
                if (!hatOn) {
                    const p2 = U.mesh(U.roundedBox(0.6, 0.08, 0.16, 0.04), hair, 0, 0.32, 0.26, head);
                    p2.rotation.x = 0.7;
                }
            }
            if (hs === 'Side part' && !hatOn) {
                const sw = U.mesh(U.roundedBox(0.5, 0.13, 0.22, 0.06), hair, 0.08, 0.3, 0.24, head);
                sw.rotation.set(0.55, 0, -0.18);
                U.mesh(new THREE.BoxGeometry(0.012,0.01,0.3), U.M(shade(hairHex, 1.6)), -0.16, 0.42, 0.05, head);
            }
            if (hs === 'Mohawk' && !hatOn)
                for (let i = 0; i < 6; i++)
                    U.mesh(U.roundedBox(0.1, 0.22, 0.12, 0.04), hair, 0, 0.42 - Math.abs(i - 2.5) * 0.04, 0.25 - i * 0.12, head);
        }

        // eyes
        const eyeY = 0.0
          , eyeZ = 0.385;
        const eyes = O.eyes[app.eyes] || 'Dots';
        for (const s of [-1, 1]) {
            if (eyes === 'Dots') {
                U.mesh(U.sphereGeo(0.058, 10), black, s * 0.14, eyeY, eyeZ, head).castShadow = false;
                U.mesh(U.sphereGeo(0.018, 6), U.M('#ffffff'), s * 0.14 + 0.02, eyeY + 0.022, eyeZ + 0.045, head).castShadow = false;
            }
            if (eyes === 'Sparkly') {
                const e = U.mesh(U.sphereGeo(0.075, 10), black, s * 0.14, eyeY, eyeZ - 0.01, head);
                e.scale.set(1, 1.25, 0.6);
                e.castShadow = false;
                U.mesh(U.sphereGeo(0.025, 6), U.M('#ffffff'), s * 0.14 + 0.025, eyeY + 0.035, eyeZ + 0.035, head).castShadow = false;
            }
            if (eyes === 'Happy') {
                const a = new THREE.Mesh(new THREE.TorusGeometry(0.05,0.016,6,12,Math.PI),black);
                a.position.set(s * 0.14, eyeY - 0.02, eyeZ + 0.01);
                head.add(a);
            }
            if (eyes === 'Sleepy') {
                const l = new THREE.Mesh(U.roundedBox(0.11, 0.025, 0.02, 0.01),black);
                l.position.set(s * 0.14, eyeY - 0.01, eyeZ + 0.01);
                head.add(l);
            }
        }
        // girls: lashes on the outer corners, rosy lips, and a bob or a flower clip
        if (girl) {
            for (const s of [-1, 1])
                for (let k = 0; k < 2; k++) {
                    const l = new THREE.Mesh(U.roundedBox(0.05, 0.016, 0.016, 0.006),black);
                    l.position.set(s * (0.205 + k * 0.01), eyeY + 0.045 - k * 0.03, eyeZ - 0.02);
                    l.rotation.z = s * (0.5 - k * 0.35);
                    head.add(l);
                }
            const lips = new THREE.Mesh(U.sphereGeo(0.032, 8),U.M('#d4566a'));
            lips.scale.set(1.5, 0.6, 0.4);
            lips.position.set(0, -0.145, 0.405);
            head.add(lips);
            if (hs === 'Short' && !covered)
                for (const s of [-1, 1]) {
                    const b = U.mesh(U.roundedBox(0.14, 0.42, 0.34, 0.06), hair, s * 0.4, -0.08, -0.04, head);
                    b.rotation.z = s * 0.08;
                }
            if (hw === 'None' && hs !== 'Bald') {
                const clip = new THREE.Group();
                clip.position.set(0.3, 0.3, 0.2);
                head.add(clip);
                for (let k = 0; k < 5; k++) {
                    const a = k * 1.256;
                    U.mesh(U.sphereGeo(0.045, 6), U.M('#e0473a'), Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0, clip);
                }
                U.mesh(U.sphereGeo(0.025, 6), U.M('#ffd34d'), 0, 0, 0.02, clip);
            }
        }
        // eyebrows
        const brow = O.brows[app.brows] || 'Normal';
        for (const s of [-1, 1]) {
            const b = new THREE.Mesh(U.roundedBox(0.13, brow === 'Thick' ? 0.06 : 0.035, 0.03, 0.012),hair);
            b.position.set(s * 0.14, 0.135, 0.385);
            b.rotation.x = -0.3;
            b.rotation.z = brow === 'Fierce' ? s * 0.38 : brow === 'Worried' ? -s * 0.32 : 0;
            head.add(b);
        }
        // blush
        for (const s of [-1, 1]) {
            const b = new THREE.Mesh(U.sphereGeo(0.055, 8),U.M('#f29a8a'));
            b.scale.set(1.2, 0.7, 0.4);
            b.position.set(s * 0.23, -0.1, 0.35);
            head.add(b);
        }
        // mouth
        const mouth = O.mouth[app.mouth] || 'Smile';
        if (mouth === 'Smile') {
            const m = new THREE.Mesh(new THREE.TorusGeometry(0.035,0.012,6,10,Math.PI),black);
            m.rotation.z = Math.PI;
            m.position.set(0, -0.14, 0.4);
            head.add(m);
        }
        if (mouth === 'Grin') {
            const m = new THREE.Mesh(U.sphereGeo(0.06, 10),U.M('#8a2f28'));
            m.scale.set(1.4, 0.8, 0.35);
            m.position.set(0, -0.15, 0.39);
            head.add(m);
            const t = new THREE.Mesh(U.roundedBox(0.1, 0.025, 0.02, 0.008),U.M('#ffffff'));
            t.position.set(0, -0.125, 0.41);
            head.add(t);
        }
        if (mouth === 'Flat') {
            const m = new THREE.Mesh(U.roundedBox(0.1, 0.018, 0.02, 0.008),black);
            m.position.set(0, -0.15, 0.405);
            head.add(m);
        }
        if (mouth === 'Ooh') {
            const m = new THREE.Mesh(new THREE.TorusGeometry(0.03,0.012,6,12),black);
            m.position.set(0, -0.15, 0.405);
            head.add(m);
        }
        // facial hair
        const fh = O.facialHair[app.facialHair] || 'None';
        if (fh === 'Misai')
            for (const s of [-1, 1]) {
                const m = new THREE.Mesh(U.roundedBox(0.12, 0.045, 0.04, 0.02),hair);
                m.position.set(s * 0.06, -0.1, 0.405);
                m.rotation.z = s * -0.25;
                head.add(m);
            }
        if (fh === 'Beard') {
            const b = new THREE.Mesh(new THREE.TorusGeometry(0.3,0.075,8,18,Math.PI),hair);
            b.rotation.set(-0.35, 0, Math.PI);
            b.position.set(0, -0.08, 0.14);
            b.scale.set(1, 0.85, 1);
            head.add(b);
        }
        if (fh === 'Goatee') {
            const g = new THREE.Mesh(U.sphereGeo(0.06, 8),hair);
            g.scale.set(1, 1.3, 0.7);
            g.position.set(0, -0.28, 0.32);
            head.add(g);
        }
        // glasses
        const gl = mbG && MY.glasses(mbG, head, eyeY, eyeZ) ? 'None' : O.glasses[app.glasses] || 'None';
        // (a mystery pair replaces the normal glasses)
        if (gl === 'Spectacles') {
            for (const s of [-1, 1]) {
                const r = new THREE.Mesh(new THREE.TorusGeometry(0.09,0.014,6,16),black);
                r.position.set(s * 0.14, eyeY, eyeZ + 0.04);
                head.add(r);
            }
            const br = new THREE.Mesh(U.cylGeo(0.01, 0.01, 0.1, 4),black);
            br.rotation.z = Math.PI / 2;
            br.position.set(0, eyeY + 0.02, eyeZ + 0.05);
            head.add(br);
        }
        if (gl === 'Shades') {
            for (const s of [-1, 1]) {
                const l = new THREE.Mesh(U.roundedBox(0.18, 0.11, 0.03, 0.04),U.M('#1b1f2a'));
                l.position.set(s * 0.14, eyeY, eyeZ + 0.035);
                head.add(l);
            }
            const br = new THREE.Mesh(U.roundedBox(0.1, 0.025, 0.02, 0.008),U.M('#1b1f2a'));
            br.position.set(0, eyeY + 0.03, eyeZ + 0.045);
            head.add(br);
        }
        // headwear
        if (hw === 'Songkok') {
            const s = U.mesh(U.cylGeo(0.33, 0.35, 0.26, 24), black, 0, 0.38, -0.02, head);
            s.scale.z = 0.9;
            const tp = U.mesh(U.cylGeo(0.325, 0.33, 0.02, 24), U.M('#3a3330'), 0, 0.515, -0.02, head);
            tp.scale.z = 0.9;
            const bd = U.mesh(U.cylGeo(0.352, 0.352, 0.03, 24), U.M('#1b1715'), 0, 0.27, -0.02, head);
            bd.scale.z = 0.9;
        }
        if (hw === 'Cap' || hw === 'Cap (backwards)') {
            const g = new THREE.Group();
            g.position.set(0, 0.06, 0);
            if (hw !== 'Cap')
                g.rotation.y = Math.PI;
            head.add(g);
            const dome = new THREE.Mesh(new THREE.SphereGeometry(0.455,20,10,0,Math.PI * 2,0,Math.PI * 0.5),shirt);
            dome.castShadow = true;
            g.add(dome);
            U.mesh(U.roundedBox(0.5, 0.04, 0.34, 0.03), U.M(shade(sc, 0.75)), 0, 0.03, 0.5, g).rotation.x = -0.15;
            U.mesh(U.sphereGeo(0.04, 6), U.M(shade(sc, 0.75)), 0, 0.46, 0, g);
            // panel seams, a logo patch at the front and the snapback strap
            for (const a of [0, Math.PI / 3, -Math.PI / 3]) {
                const sm = new THREE.Mesh(new THREE.TorusGeometry(0.457,0.006,4,24,Math.PI / 2),U.M(shade(sc, 0.7)));
                sm.rotation.set(0, a + Math.PI / 2, Math.PI / 2);
                g.add(sm);
            }
            const patch = U.mesh(U.roundedBox(0.16, 0.1, 0.02, 0.02), U.M(sc === '#ffffff' ? '#1c2a4a' : '#ffffff'), 0, 0.22, 0.4, g);
            patch.rotation.x = -0.55;
            U.mesh(U.roundedBox(0.16, 0.05, 0.02, 0.01), U.M(shade(sc, 0.6)), 0, 0.1, -0.44, g);
        }
        if (hw === 'Straw hat') {
            // woven straw texture (rings) on the brim and crown
            if (!MGC._strawMat) {
                const c = document.createElement('canvas');
                c.width = c.height = 64;
                const x = c.getContext('2d');
                x.fillStyle = '#e8c872';
                x.fillRect(0, 0, 64, 64);
                for (let i = 0; i < 64; i += 4) {
                    x.fillStyle = i % 8 ? '#d9b45a' : '#f2d98a';
                    x.fillRect(0, i, 64, 2);
                }
                for (let i = 0; i < 64; i += 8) {
                    x.fillStyle = 'rgba(160,120,50,.25)';
                    x.fillRect(i, 0, 1, 64);
                }
                const t = new THREE.CanvasTexture(c);
                t.wrapS = t.wrapT = THREE.RepeatWrapping;
                t.repeat.set(6, 2);
                MGC._strawMat = new THREE.MeshToonMaterial({
                    map: t,
                    gradientMap: U.grad
                });
            }
            const straw = MGC._strawMat;
            U.mesh(U.cylGeo(0.82, 0.82, 0.04, 28), straw, 0, 0.2, 0, head);
            U.mesh(new THREE.TorusGeometry(0.82,0.025,5,28), U.M('#d9b45a'), 0, 0.2, 0, head).rotation.x = Math.PI / 2;
            U.mesh(U.cylGeo(0.34, 0.42, 0.26, 20), straw, 0, 0.33, 0, head);
            U.mesh(U.cylGeo(0.425, 0.425, 0.07, 20), U.M('#e0473a'), 0, 0.25, 0, head);
            const fl = U.mesh(U.sphereGeo(0.06, 6), U.M('#ffd34d'), 0.3, 0.27, 0.3, head);
            fl.scale.z = 0.5;
        }
        if (hw === 'Tudung') {
            const t = U.mesh(U.sphereGeo(0.455, 20), shirt, 0, 0.02, -0.07, head);
            t.castShadow = true;
            U.mesh(U.cylGeo(0.3, 0.47 * bw, 0.36, 20), shirt, 0, -0.42, -0.02, head);
            // inner anak tudung framing the face, a soft fold and a little brooch
            const fold = U.mesh(U.roundedBox(0.4, 0.04, 0.06, 0.02), U.M(shade(sc, 0.9)), 0, -0.36, 0.3, head);
            fold.rotation.x = 0.4;
            U.mesh(U.sphereGeo(0.03, 6), U.M('#e6b422'), 0.16, -0.3, 0.36, head);
        }

        if (hw === 'Kopiah') {
            // white knitted kopiah: a low rounded cap with rows of little holes
            const km = U.M('#f4f1ea')
              , k = new THREE.Mesh(new THREE.SphereGeometry(0.44,20,8,0,Math.PI * 2,0,Math.PI * 0.32),km);
            k.position.set(0, 0.05, -0.02);
            k.castShadow = true;
            head.add(k);
            for (const [rr,y,n] of [[0.36, 0.29, 18], [0.27, 0.37, 13]])
                for (let i = 0; i < n; i++) {
                    const a = i / n * Math.PI * 2;
                    U.mesh(U.sphereGeo(0.012, 4), U.M('#c9c3b5'), Math.cos(a) * rr, y, Math.sin(a) * rr - 0.02, head).castShadow = false;
                }
        }
        if (hw === 'Bucket hat') {
            U.mesh(U.cylGeo(0.37, 0.44, 0.24, 20), shirt, 0, 0.36, -0.02, head);
            U.mesh(U.cylGeo(0.44, 0.62, 0.1, 24), U.M(shade(sc, 0.85)), 0, 0.22, -0.02, head);
            U.mesh(U.cylGeo(0.445, 0.445, 0.04, 20), U.M(shade(sc, 0.7)), 0, 0.3, -0.02, head);
        }
        if (hw === 'Tudung bawal' || hw === 'Shawl') {
            U.mesh(U.sphereGeo(0.455, 20), shirt, 0, 0.02, -0.07, head).castShadow = true;
            U.mesh(U.cylGeo(0.3, 0.47 * bw, 0.36, 20), shirt, 0, -0.42, -0.02, head);
            if (hw === 'Tudung bawal') {
                // square tudung: a crisp peak over the forehead and a pointed drape over the chest
                const pk = U.mesh(U.roundedBox(0.5, 0.05, 0.2, 0.02), shirt, 0, 0.28, 0.36, head);
                pk.rotation.x = 0.35;
                const dr = U.mesh(new THREE.ConeGeometry(0.34,0.5,3), shirt, 0, -0.62, 0.22, head);
                dr.rotation.set(Math.PI, 0, 0);
                dr.scale.z = 0.25;
                U.mesh(U.sphereGeo(0.03, 6), gold, 0, -0.3, 0.38, head);
            } else {
                // long shawl: a wrap band round the face and a tail falling over one shoulder
                const band = U.mesh(new THREE.TorusGeometry(0.42,0.06,6,20,Math.PI), U.M(shade(sc, 0.9)), 0, -0.05, 0.02, head);
                band.rotation.set(0, 0, Math.PI);
                const tail = U.mesh(U.roundedBox(0.2, 0.75, 0.05, 0.03), shirt, -0.32, -0.62, 0.12, head);
                tail.rotation.set(0.15, 0, 0.25);
            }
        }
        // ---------- accessories ----------
        const acc = O.acc[app.acc] || 'None';
        if (acc === 'Jasmine flowers' && !covered && !hatOn)
            for (let k = 0; k < 9; k++) {
                const a = -0.9 + k * 0.22;
                U.mesh(U.sphereGeo(0.03, 5), U.M('#fffdf2'), Math.sin(a) * 0.36, 0.05 + Math.cos(a * 1.4) * 0.05, -0.33 + Math.abs(a) * 0.05, head).castShadow = false;
            }
        if (acc === 'Bindi')
            U.mesh(U.sphereGeo(0.022, 6), U.M('#c8202a'), 0, 0.2, 0.41, head).castShadow = false;
        if (acc === 'Gold chain') {
            const ch = U.mesh(new THREE.TorusGeometry(0.17,0.028,6,20), U.M('#e9b949', {
                emissive: new THREE.Color('#7a5a10'),
                emissiveIntensity: 0.35
            }), 0, 0.92, 0.09, rig);
            ch.rotation.x = Math.PI / 2 - 0.4;
            U.mesh(U.cylGeo(0.045, 0.045, 0.02, 12), U.M('#ffd34d'), 0, 0.8, 0.27, rig).rotation.x = Math.PI / 2 - 0.25;
        }
        if (acc === 'Necklace') {
            // a beaded gold necklace that drapes over the chest with a pendant, so it reads from the game camera
            const nk = U.mesh(new THREE.TorusGeometry(0.2,0.022,6,22), U.M('#f2c94c', {
                emissive: new THREE.Color('#7a5a10'),
                emissiveIntensity: 0.4
            }), 0, 0.9, 0.1, rig);
            nk.rotation.x = Math.PI / 2 - 0.55;
            for (let k = -2; k <= 2; k++)
                U.mesh(U.sphereGeo(0.024, 6), U.M('#fffaf0'), k * 0.075, 0.82 - Math.abs(k) * 0.025, 0.25 * (typeof bw === 'number' ? bw : 1) + 0.02 - Math.abs(k) * 0.02, rig);
            U.mesh(U.sphereGeo(0.042, 8), U.M('#e0477a', {
                emissive: new THREE.Color('#5a1030'),
                emissiveIntensity: 0.4
            }), 0, 0.76, 0.27 * (typeof bw === 'number' ? bw : 1) + 0.03, rig).scale.set(1, 1.25, 0.6);
        }
        if (acc === 'Gold ring') {
            // a chunky 916 ring with a red stone on the right hand (big enough to see from the game camera)
            const gm = U.M('#f2c94c', {
                emissive: new THREE.Color('#7a5a10'),
                emissiveIntensity: 0.45
            });
            U.mesh(new THREE.TorusGeometry(0.05,0.016,6,14), gm, 0.02, -0.4, 0.035, arms[0]).rotation.x = Math.PI / 2;
            U.mesh(U.sphereGeo(0.03, 8), U.M('#d81b3c', {
                emissive: new THREE.Color('#5a0a18'),
                emissiveIntensity: 0.5
            }), 0.02, -0.4, 0.09, arms[0]);
        }
        if (acc === 'Gold earrings' && !covered)
            for (const sd of [-1, 1]) {
                // gold hoops hanging from both ears
                const gm = U.M('#f2c94c', {
                    emissive: new THREE.Color('#7a5a10'),
                    emissiveIntensity: 0.45
                });
                const h = U.mesh(new THREE.TorusGeometry(0.06,0.014,6,16), gm, sd * 0.44, -0.16, 0.02, head);
                h.rotation.y = Math.PI / 2;
                U.mesh(U.sphereGeo(0.022, 6), gm, sd * 0.44, -0.23, 0.02, head);
            }
        if (acc === 'Watch') {
            U.mesh(U.cylGeo(0.08, 0.08, 0.04, 10), U.M('#2c2620'), 0.01, -0.31, 0, arms[1]);
            U.mesh(U.roundedBox(0.06, 0.02, 0.06, 0.01), U.M('#c9ced6'), 0.01, -0.31, 0.07, arms[1]).rotation.x = Math.PI / 2;
        }
        if (acc === 'Gold bangles')
            for (const a of arms)
                for (const y of [-0.3, -0.33])
                    U.mesh(new THREE.TorusGeometry(0.08,0.01,4,14), gold, 0.01, y, 0, a).rotation.x = Math.PI / 2;
        if (hw === 'Helmet') {
            // open-face motorbike helmet with a visor
            const hc = U.M(app.helmetColor || shade(sc, 0.95));
            const shell = new THREE.Mesh(new THREE.SphereGeometry(0.5,20,12,0,Math.PI * 2,0,Math.PI * 0.62),hc);
            shell.position.set(0, 0.04, -0.03);
            shell.castShadow = true;
            head.add(shell);
            const visor = new THREE.Mesh(new THREE.SphereGeometry(0.505,16,6,Math.PI / 2 - 0.9,1.8,Math.PI * 0.3,Math.PI * 0.16),new THREE.MeshToonMaterial({
                color: '#33415a',
                gradientMap: U.grad,
                transparent: true,
                opacity: 0.85
            }));
            visor.position.set(0, 0.04, -0.03);
            head.add(visor);
            U.mesh(U.roundedBox(0.08, 0.3, 0.08, 0.03), U.M('#ffffff'), 0, 0.5, -0.05, head).rotation.x = 0.2;
            // stripe
        }

        // ---------- ✨ special edition signature look: each one gets their own props (visible to everyone) + a golden aura ----------
        const sigIdx = app.traits ? (app.traits.special && MGC.SPECIALS ? MGC.SPECIALS.findIndex(q => q.id === app.traits.special) + 1 : 0) : (+app.sig || 0);
        // traits win over a stale sig
        const sigId = sigIdx > 0 && MGC.SPECIALS && MGC.SPECIALS[sigIdx - 1] ? MGC.SPECIALS[sigIdx - 1].id : null;
        const sigTick = sigId ? addSignature(sigId, {
            rig,
            head,
            arms,
            bw,
            girl,
            gold,
            covered,
            hatOn,
            skin
        }) : null;
        // ✨ a Kedai Lepak outfit (Gaya Asia pack): little star sparkles that twinkle on and off around the body
        let sparkles = null;
        if (premShiny) {
            if (!MGC._sparkTex) {
                const c = document.createElement('canvas');
                c.width = c.height = 32;
                const x = c.getContext('2d');
                const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
                g.addColorStop(0, 'rgba(255,255,255,1)');
                g.addColorStop(0.3, 'rgba(255,240,180,.8)');
                g.addColorStop(1, 'rgba(255,240,180,0)');
                x.fillStyle = g;
                x.fillRect(0, 0, 32, 32);
                x.fillStyle = '#fff';
                x.fillRect(15, 2, 2, 28);
                x.fillRect(2, 15, 28, 2);
                MGC._sparkTex = new THREE.CanvasTexture(c);
                MGC._sparkTex.userData = {
                    shared: true
                };
            }
            const grp = new THREE.Group();
            rig.add(grp);
            const list = [];
            for (let k = 0; k < 7; k++) {
                const sm = new THREE.SpriteMaterial({
                    map: MGC._sparkTex,
                    color: k % 3 ? '#fff6d0' : '#ffd6f0',
                    transparent: true,
                    depthWrite: false,
                    blending: THREE.AdditiveBlending
                });
                const sp = new THREE.Sprite(sm);
                sp.scale.setScalar(0.09);
                grp.add(sp);
                list.push({
                    sp,
                    ph: k * 0.9,
                    a: k * 0.9,
                    y: 0.35 + (k % 4) * 0.17
                });
            }
            sparkles = {
                tick(dt) {
                    const t = performance.now() / 1000;
                    for (const q of list) {
                        const tw = Math.max(0, Math.sin(t * 2.2 + q.ph));
                        q.sp.material.opacity = tw * tw;
                        q.sp.scale.setScalar(0.06 + tw * 0.1);
                        const a = q.a + t * 0.35;
                        q.sp.position.set(Math.cos(a) * 0.42 * bw, q.y + Math.sin(t * 0.8 + q.ph) * 0.04, Math.sin(a) * 0.42 * bw);
                    }
                }
            };
            sparkles.tick(0);
        }
        let walkT = 0
          , swing = 0
          , posed = null
          , selfT = 0
          , swingKind = null
          , flinchT = 0
          , flinchSide = 1;
        const SW_T = 0.42;
        // a wind-up, the strike, then the recovery: a jab for fists, an overhead whack for the umbrella / baton, a sideways slap for the selipar
        function attack() {
            swing = SW_T;
            swingKind = heldKind || 'Tangan';
        }
        // hit by someone: lean back, head snaps, hands come up to guard
        function flinch(side) {
            flinchT = 0.45;
            flinchSide = side === undefined ? (Math.random() < 0.5 ? -1 : 1) : side;
        }
        const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        function swingPose(dt) {
            swing = Math.max(0, swing - dt);
            const ph = 1 - swing / SW_T;
            // 0 → 1 over the swing
            const k = swingKind;
            if (k === 'Payung' || k === 'Cota' || k === 'Umbrella') {
                // overhead: arm goes right up over the head, torso leans back, then whips down and forward
                if (ph < 0.35) {
                    const u = ease(ph / 0.35);
                    arms[0].rotation.x = -1.0 - 2.0 * u;
                    rig.rotation.x = -0.18 * u;
                    rig.rotation.y = 0.25 * u;
                } else if (ph < 0.55) {
                    const u = ease((ph - 0.35) / 0.2);
                    arms[0].rotation.x = -3.0 + 2.5 * u;
                    rig.rotation.x = -0.18 + 0.55 * u;
                    rig.rotation.y = 0.25 - 0.5 * u;
                } else {
                    const u = ease((ph - 0.55) / 0.45);
                    arms[0].rotation.x = -0.5 * (1 - u);
                    rig.rotation.x = 0.37 * (1 - u);
                    rig.rotation.y = -0.25 * (1 - u);
                }
                arms[1].rotation.x = -0.9 * Math.sin(ph * Math.PI);
            } else if (k === 'Selipar') {
                // slap: arm cocked out to the side, then a big sideways arc across the face
                if (ph < 0.3) {
                    const u = ease(ph / 0.3);
                    arms[0].rotation.x = -1.3 * u;
                    arms[0].rotation.z = 1.3 * u;
                    rig.rotation.y = 0.35 * u;
                } else if (ph < 0.5) {
                    const u = ease((ph - 0.3) / 0.2);
                    arms[0].rotation.x = -1.3;
                    arms[0].rotation.z = 1.3 - 2.0 * u;
                    rig.rotation.y = 0.35 - 0.8 * u;
                } else {
                    const u = ease((ph - 0.5) / 0.5);
                    arms[0].rotation.x = -1.3 * (1 - u);
                    arms[0].rotation.z = -0.7 * (1 - u);
                    rig.rotation.y = -0.45 * (1 - u);
                }
            } else {
                // jab: fist pulled back with a hip twist, then a straight punch and a short lunge, other hand up as a guard
                if (ph < 0.28) {
                    const u = ease(ph / 0.28);
                    arms[0].rotation.x = 0.55 * u;
                    rig.rotation.y = 0.4 * u;
                    rig.rotation.x = -0.08 * u;
                } else if (ph < 0.48) {
                    const u = ease((ph - 0.28) / 0.2);
                    arms[0].rotation.x = 0.55 - 2.25 * u;
                    rig.rotation.y = 0.4 - 0.75 * u;
                    rig.rotation.x = -0.08 + 0.3 * u;
                    rig.position.z = 0.12 * u;
                } else {
                    const u = ease((ph - 0.48) / 0.52);
                    arms[0].rotation.x = -1.7 * (1 - u);
                    rig.rotation.y = -0.35 * (1 - u);
                    rig.rotation.x = 0.22 * (1 - u);
                    rig.position.z = 0.12 * (1 - u);
                }
                arms[1].rotation.x = -1.1 * Math.sin(Math.min(1, ph * 1.3) * Math.PI);
                arms[1].rotation.z = -0.3 * Math.sin(ph * Math.PI);
            }
            if (swing <= 0) {
                rig.rotation.x = rig.rotation.y = 0;
                rig.position.z = 0;
                arms[0].rotation.z = 0;
                arms[1].rotation.z = 0;
                if (heldKind === 'Umbrella')
                    arms[0].rotation.x = -0.75;
            }
        }
        function flinchPose(dt) {
            flinchT = Math.max(0, flinchT - dt);
            const k = flinchT / 0.45
              , w = Math.sin(k * Math.PI);
            rig.rotation.x = -0.42 * w;
            rig.rotation.z = 0.18 * w * flinchSide;
            head.rotation.x = -0.35 * w;
            head.rotation.z = 0.2 * w * flinchSide;
            arms[0].rotation.x = -1.3 * w;
            arms[1].rotation.x = -1.3 * w;
            arms[0].rotation.z = -0.35 * w;
            arms[1].rotation.z = 0.35 * w;
            if (flinchT <= 0) {
                rig.rotation.x = rig.rotation.z = 0;
                head.rotation.x = head.rotation.z = 0;
                arms[0].rotation.z = arms[1].rotation.z = 0;
            }
        }
        // 'ride': sit astride a motorbike, hands on the bars. null = normal.
        const EMO = ['wave', 'salam', 'laugh', 'marah', 'facepalm', 'sorak', 'floor', 'lie', 'solat', 'doa', 'sembah', 'serah', 'tunduk', 'kelapa'];
        const WORSHIP = ['solat', 'doa', 'sembah', 'serah', 'tunduk', 'kelapa'];
        // teh tarik props: a steel jug in the high hand, a glass mug in the low hand, the stream of tea between them and the foam
        let tarikP = null
          , tarikH = null;
        // tarikH: the Teh Tarik Duel's pull height (0-1) steering the jug; null = the free show
        function tarikProps(on) {
            if (!on) {
                if (tarikP) {
                    for (const o of [tarikP.jug, tarikP.mug, tarikP.stream])
                        o.parent && o.parent.remove(o);
                    tarikP = null;
                }
                return;
            }
            if (tarikP)
                return;
            const steel = U.M('#c9ced6')
              , tea = U.M('#c98a4a');
            const jug = new THREE.Group();
            jug.position.set(0.02, -0.46, 0.08);
            arms[0].add(jug);
            U.mesh(U.cylGeo(0.095, 0.08, 0.26, 12), steel, 0, -0.06, 0, jug);
            U.mesh(new THREE.TorusGeometry(0.05,0.012,5,10), steel, -0.08, -0.04, 0, jug).rotation.y = Math.PI / 2;
            const mug = new THREE.Group();
            mug.position.set(0.02, -0.44, 0.1);
            arms[1].add(mug);
            U.mesh(U.cylGeo(0.06, 0.05, 0.14, 12), new THREE.MeshToonMaterial({
                color: '#e8f6ff',
                gradientMap: U.grad,
                transparent: true,
                opacity: 0.45
            }), 0, 0.04, 0, mug);
            const lq = U.mesh(U.cylGeo(0.054, 0.046, 0.1, 12), tea, 0, 0.02, 0, mug);
            const foam = U.mesh(U.cylGeo(0.055, 0.055, 0.03, 12), U.M('#f3e3c6'), 0, 0.085, 0, mug);
            const stream = U.mesh(U.cylGeo(0.022, 0.028, 1, 6), tea, 0, 0, 0, rig);
            tarikP = {
                jug,
                mug,
                lq,
                foam,
                stream,
                a: new THREE.Vector3(),
                b: new THREE.Vector3()
            };
        }
        function pose(p) {
            root.userData.characterRadius = p === 'sit' ? 0.26 : 0.5;
            /* someone seated takes up their chair, not the aisle beside it */
            tarikProps(p === 'tarik');
            if (posed === 'selfie') {
                head.rotation.z = 0;
                arms[0].rotation.z = 0;
                arms[1].rotation.z = 0;
            }
            if (posed === 'floor' || posed === 'lie' || WORSHIP.includes(posed)) {
                legs.forEach(l => {
                    l.rotation.x = 0;
                    l.rotation.z = 0;
                }
                );
                rig.position.z = 0;
                head.rotation.y = 0;
                wDrop = 0;
            }
            if (posed === 'dance' || posed === 'film' || posed === 'selfie' || posed === 'cook' || posed === 'twirl' || posed === 'tarik' || posed === 'serve' || EMO.includes(posed)) {
                rig.rotation.x = 0;
                head.rotation.x = 0;
                rig.rotation.y = 0;
                arms[1].rotation.z = 0;
                arms[0].rotation.z = 0;
                rig.position.y = 0;
            }
            posed = p;
            danceT = 0;
            if (p === 'dance' || p === 'film' || p === 'selfie' || p === 'cook' || p === 'twirl' || p === 'tarik' || p === 'serve' || EMO.includes(p))
                return;
            if (p === 'sit') {
                legs.forEach(l => (l.rotation.x = -1.25));
                legs[0].rotation.z = 0.1;
                legs[1].rotation.z = -0.1;
                arms.forEach(a => (a.rotation.x = -0.45));
                rig.position.y = 0;
                return;
            }
            if (p === 'ride') {
                legs.forEach(l => (l.rotation.x = -1.35));
                legs[0].rotation.z = 0.25;
                legs[1].rotation.z = -0.25;
                arms.forEach(a => (a.rotation.x = -1.15));
                rig.position.y = 0;
            } else {
                legs.forEach(l => (l.rotation.z = 0));
            }
        }
        let cheerT = 0
          , danceT = Math.random() * 6
          , wDrop = 0;
        function cheer(t) {
            cheerT = t || 2.5;
            if (workT > 0)
                workT = 0.0001;
        }
        // stop the work loop so the reaction shows
        // ---- work animations: flipping roti canai, shaking a milk tea, tossing a wok; and a sad slump after a mistake ----
        let workT = 0
          , workKind = null
          , workPh = 0
          , sadT = 0;
        const prop = new THREE.Group();
        prop.visible = false;
        rig.add(prop);
        const fire = new THREE.Group();
        fire.visible = false;
        root.add(fire);
        fire.position.set(0, 0, 0.5);
        // the wok's gas burner: on the floor in front of you
        const tool = new THREE.Group();
        tool.visible = false;
        tool.position.set(0, -0.36, 0.03);
        arms[0].add(tool);
        // the senduk (wok spatula) in the other hand
        const tool2 = new THREE.Group();
        tool2.visible = false;
        tool2.position.set(0, -0.36, 0.03);
        arms[0].add(tool2);
        // the petrol nozzle
        const tool3 = new THREE.Group();
        tool3.visible = false;
        tool3.position.set(0, -0.36, 0.03);
        arms[1].add(tool3);
        // the barber's comb
        const STATION = {
            wok: 1,
            wrench: 1,
            cut: 1,
            sew: 1
        };
        let workAt = null;
        const _wa = new THREE.Vector3();
        // a world point the wrench works on (a real car's wheel nut) instead of the floor tyre
        function setWorkTarget(v) {
            workAt = v ? new THREE.Vector3(v.x,v.y,v.z) : null;
        }
        function buildNozzle() {
            // a green Petrona nozzle: grip, trigger guard, spout
            U.mesh(U.roundedBox(0.06, 0.16, 0.08, 0.02), U.M('#3fa66a'), 0, -0.05, 0.02, tool2);
            U.mesh(new THREE.TorusGeometry(0.04,0.008,4,10,Math.PI), U.M('#2c2620'), 0, -0.08, 0.06, tool2);
            const sp = U.mesh(U.cylGeo(0.014, 0.018, 0.2, 8), U.M('#9aa3ad'), 0, -0.14, 0.12, tool2);
            sp.rotation.x = 1.1;
            U.mesh(U.cylGeo(0.022, 0.022, 0.08, 8), U.M('#1b1b1b'), 0, 0.05, -0.01, tool2);
            // where the hose joins
        }
        let builtKind = null;
        // the props of the job last built (pump / cut / sew hide the prop group, so its visibility can't tell)
        function work(kind, t=1.4) {
            if (builtKind !== kind) {
                builtKind = kind;
                while (prop.children.length)
                    prop.remove(prop.children[0]);
                if (kind === 'flip') {
                    const d = U.mesh(U.cylGeo(0.2, 0.2, 0.015, 18), U.M('#f2dcae'), 0, 0, 0, prop);
                    d.userData.dough = true;
                } else if (kind === 'shake') {
                    // a steel cocktail shaker (axis = y), with a cap, a band and a shine strip
                    const steel = U.M('#dfe7ee', {
                        emissive: new THREE.Color('#3a4450'),
                        emissiveIntensity: 0.35
                    });
                    U.mesh(U.cylGeo(0.072, 0.058, 0.24, 14), steel, 0, -0.02, 0, prop);
                    U.mesh(U.cylGeo(0.075, 0.075, 0.025, 14), U.M('#9aa3ad'), 0, 0.09, 0, prop);
                    U.mesh(U.cylGeo(0.05, 0.073, 0.08, 14), steel, 0, 0.14, 0, prop);
                    U.mesh(U.cylGeo(0.026, 0.034, 0.05, 10), U.M('#9aa3ad'), 0, 0.2, 0, prop);
                    U.mesh(U.roundedBox(0.012, 0.2, 0.02, 0.005), U.M('#ffffff'), 0.05, -0.02, 0.05, prop);
                    for (let k = 0; k < 4; k++) {
                        const d = U.mesh(U.sphereGeo(0.018, 5), U.M('#c98a4a'), 0, 0.26, 0, prop);
                        d.userData.drop = k;
                        d.visible = false;
                    }
                    // milk tea splashes at the top on a hard shake
                } else if (kind === 'wrench') {
                    // mechanic: a tyre standing in front of you, a toolbox, and a ratchet wrench in your hand
                    while (fire.children.length)
                        fire.remove(fire.children[0]);
                    while (tool.children.length)
                        tool.remove(tool.children[0]);
                    const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.26,0.11,10,20),U.M('#1f1f22'));
                    tyre.position.set(0, 0.37, 0);
                    fire.add(tyre);
                    U.mesh(U.cylGeo(0.17, 0.17, 0.12, 16), U.M('#c9ced6'), 0, 0.37, 0, fire).rotation.x = Math.PI / 2;
                    // rim
                    for (let k = 0; k < 5; k++) {
                        const a = k / 5 * Math.PI * 2;
                        U.mesh(U.cylGeo(0.022, 0.022, 0.05, 6), U.M('#ffd34d'), Math.cos(a) * 0.08, 0.37 + Math.sin(a) * 0.08, -0.07, fire).rotation.x = Math.PI / 2;
                    }
                    // wheel nuts
                    U.mesh(U.roundedBox(0.5, 0.26, 0.28, 0.03), U.M('#e0302a'), 0.55, 0.13, 0.15, fire);
                    U.mesh(U.roundedBox(0.5, 0.05, 0.28, 0.02), U.M('#9aa3ad'), 0.55, 0.28, 0.15, fire);
                    // toolbox
                    U.mesh(U.cylGeo(0.02, 0.02, 0.24, 6), U.M('#9aa3ad'), 0, -0.12, 0.02, tool);
                    U.mesh(U.cylGeo(0.035, 0.035, 0.05, 8), U.M('#5d6470'), 0, -0.25, 0.02, tool);
                    // ratchet
                    U.mesh(U.roundedBox(0.05, 0.1, 0.05, 0.015), U.M('#e0302a'), 0, -0.02, 0.02, tool);
                    for (let k = 0; k < 5; k++) {
                        const sp = U.mesh(U.sphereGeo(0.012, 4), new THREE.MeshBasicMaterial({
                            color: '#ffd34d'
                        }), 0, 0.37, -0.1, fire);
                        sp.userData.spark = k;
                        sp.visible = false;
                    }
                } else if (kind === 'cut') {
                    // barber: scissors (two blades that open and close) and a comb; hair clippings falling
                    while (tool.children.length)
                        tool.remove(tool.children[0]);
                    while (fire.children.length)
                        fire.remove(fire.children[0]);
                    for (const sd of [-1, 1]) {
                        const bl = new THREE.Group();
                        bl.userData.blade = sd;
                        tool.add(bl);
                        U.mesh(new THREE.BoxGeometry(0.012,0.16,0.025), U.M('#d7dce3'), 0, -0.1, 0, bl);
                        const ring = U.mesh(new THREE.TorusGeometry(0.025,0.007,4,10), U.M('#2c2620'), sd * 0.02, 0, 0, bl);
                        void ring;
                    }
                    while (tool3.children.length)
                        tool3.remove(tool3.children[0]);
                    U.mesh(new THREE.BoxGeometry(0.02,0.14,0.04), U.M('#2c2620'), 0, -0.06, 0.02, tool3);
                    for (let k = 0; k < 6; k++)
                        U.mesh(new THREE.BoxGeometry(0.006,0.006,0.04), U.M('#2c2620'), 0.014, -0.0 - k * 0.022, 0.02, tool3);
                    for (let k = 0; k < 7; k++) {
                        const h = U.mesh(new THREE.BoxGeometry(0.02,0.006,0.006), U.M('#2c2620'), 0, 0, 0, fire);
                        h.userData.hair = k;
                    }
                } else if (kind === 'sew') {
                    // tailor: the fabric under your hands sliding into the machine, the needle bar bobbing, a spool of thread
                    while (fire.children.length)
                        fire.remove(fire.children[0]);
                    const fab = U.mesh(new THREE.BoxGeometry(0.42,0.008,0.34), U.M('#f2a0b5'), 0, 0, 0, fire);
                    fab.userData.fabric = true;
                    U.mesh(new THREE.BoxGeometry(0.43,0.009,0.01), U.M('#fffaf0'), 0, 0.001, 0, fab);
                    // the seam line
                    const nb = U.mesh(new THREE.BoxGeometry(0.012,0.1,0.012), U.M('#c9ced6'), 0, 0, 0, fire);
                    nb.userData.needle = true;
                    U.mesh(U.cylGeo(0.025, 0.025, 0.05, 10), U.M('#e0473a'), 0, 0, 0, fire).userData.spool = true;
                } else if (kind === 'scan') {
                    // cashier: an item from the belt (a different colour each pass) and the scanner's red laser
                    U.mesh(U.roundedBox(0.14, 0.1, 0.09, 0.02), U.M('#3d7fd1'), 0, 0, 0, prop);
                    U.mesh(new THREE.BoxGeometry(0.145,0.03,0.095), U.M('#fffaf0'), 0, 0.02, 0, prop);
                    const las = new THREE.Mesh(new THREE.PlaneGeometry(0.22,0.012),new THREE.MeshBasicMaterial({
                        color: '#ff2a2a',
                        transparent: true,
                        opacity: 0.9,
                        side: THREE.DoubleSide
                    }));
                    las.userData.laser = true;
                    las.rotation.x = Math.PI / 2;
                    las.position.y = -0.07;
                    prop.add(las);
                } else if (kind === 'wok') {
                    // a black wok with a wooden handle, food inside; the stove and the spatula are separate (fire, tool)
                    const w = new THREE.Mesh(new THREE.SphereGeometry(0.21,16,6,0,Math.PI * 2,Math.PI / 2,Math.PI / 2),U.M('#26221d'));
                    w.material = w.material.clone();
                    w.material.side = THREE.DoubleSide;
                    prop.add(w);
                    U.mesh(new THREE.TorusGeometry(0.21,0.012,6,20), U.M('#5d6470'), 0, 0, 0, prop).rotation.x = Math.PI / 2;
                    U.mesh(U.cylGeo(0.018, 0.018, 0.26, 6), U.M('#6b4428'), 0.34, 0.03, 0, prop).rotation.z = Math.PI / 2 - 0.15;
                    const FOOD = ['#e8b84a', '#e8b84a', '#e8b84a', '#3fa66a', '#e0473a', '#f4ead2', '#e8b84a', '#c98a4a', '#3fa66a'];
                    FOOD.forEach( (c, k) => {
                        const b = U.mesh(k % 3 ? U.sphereGeo(0.032, 6) : new THREE.BoxGeometry(0.05,0.02,0.04), U.M(c), 0, -0.1, 0, prop);
                        b.userData.bit = k;
                        b.userData.ox = Math.cos(k * 2.4) * 0.09;
                        b.userData.oz = Math.sin(k * 2.4) * 0.07;
                        b.userData.h = 0.22 + (k % 4) * 0.06;
                    }
                    );
                    // portable gas burner under the wok, with flickering flames
                    while (fire.children.length)
                        fire.remove(fire.children[0]);
                    U.mesh(U.roundedBox(0.5, 0.5, 0.42, 0.04), U.M('#3a3f4b'), 0, 0.25, 0, fire);
                    U.mesh(U.roundedBox(0.52, 0.04, 0.44, 0.02), U.M('#9aa3ad'), 0, 0.51, 0, fire);
                    U.mesh(U.cylGeo(0.06, 0.07, 0.04, 10), U.M('#2c2620'), 0.15, 0.3, 0.215, fire).rotation.x = Math.PI / 2;
                    for (let k = 0; k < 8; k++) {
                        const a = k / 8 * Math.PI * 2
                          , f = new THREE.Mesh(new THREE.ConeGeometry(0.035,0.12,5),new THREE.MeshBasicMaterial({
                            color: k % 2 ? '#ff9a2e' : '#4fa3ff'
                        }));
                        f.position.set(Math.cos(a) * 0.08, 0.58, Math.sin(a) * 0.08);
                        f.userData.flame = k;
                        fire.add(f);
                    }
                    tool.add(U.mesh(U.cylGeo(0.012, 0.012, 0.3, 5), U.M('#6b4428'), 0, -0.15, 0.02));
                    const blade = U.mesh(U.roundedBox(0.09, 0.012, 0.08, 0.01), U.M('#c9ced6'), 0, -0.31, 0.04);
                    blade.rotation.x = 0.5;
                    tool.add(blade);
                }
            }
            if (workKind !== kind) {
                prop.rotation.set(0, 0, 0);
                prop.scale.set(1, 1, 1);
                if (!STATION[kind]) {
                    while (tool.children.length)
                        tool.remove(tool.children[0]);
                    while (fire.children.length)
                        fire.remove(fire.children[0]);
                }
                while (tool2.children.length)
                    tool2.remove(tool2.children[0]);
                if (kind === 'pump')
                    buildNozzle();
            }
            if (bagRef)
                bagRef.visible = false;
            // the handbag would sit in the way of the job
            workKind = kind;
            workT = t;
            prop.visible = !['pump', 'cut', 'sew'].includes(kind);
            fire.visible = ['wok', 'wrench', 'cut', 'sew'].includes(kind);
            tool.visible = ['wok', 'wrench', 'cut'].includes(kind);
            tool2.visible = kind === 'pump';
            tool3.visible = kind === 'cut';
        }
        function sad(t=1.6) {
            sadT = t;
            cheerT = 0;
            if (workT > 0)
                workT = 0.0001;
        }
        function workPose(dt) {
            workPh += dt;
            const P = workPh
              , k = Math.min(1, dt * 12)
              , to = (o, v, ax='x') => {
                o.rotation[ax] += (v - o.rotation[ax]) * k;
            }
            ;
            if (workKind === 'flip') {
                // both hands up, the dough thrown up spinning and caught again
                const c = (Math.sin(P * 7) + 1) / 2;
                to(arms[0], -2.2 - c * 0.5);
                to(arms[1], -2.2 - c * 0.5);
                const d = prop.children[0];
                prop.position.set(0, 1.55 + Math.abs(Math.sin(P * 3.5)) * 0.45, 0.32);
                if (d) {
                    d.rotation.y += dt * 14;
                    d.rotation.x = Math.sin(P * 3.5) * 0.3;
                    d.scale.setScalar(1 + Math.abs(Math.sin(P * 3.5)) * 0.4);
                }
                head.rotation.x = -0.25;
            } else if (workKind === 'shake') {
                // barista shake: the shaker held in both hands over the shoulder, snapped hard along its length; body bounces with it
                const sh = Math.sin(P * 24)
                  , sway = Math.sin(P * 3.1)
                  , hard = Math.max(0, sh);
                const ax = _sv.set(-0.25 + sway * 0.15, 0.95, 0.2).normalize()
                  , cx = sway * 0.07 + ax.x * sh * 0.06
                  , cy = 0.76 + ax.y * sh * 0.06
                  , cz = 0.37 + ax.z * sh * 0.06;
                // upright in front of the chest, under the (big) head
                aim(arms[0], cx + ax.x * 0.09, cy + ax.y * 0.09, cz + ax.z * 0.09, 1);
                aim(arms[1], cx - ax.x * 0.09, cy - ax.y * 0.09, cz - ax.z * 0.09, 1);
                prop.position.set(cx, cy, cz);
                prop.quaternion.setFromUnitVectors(_up, ax);
                rig.position.y = hard * 0.025;
                rig.rotation.y = sway * 0.14;
                head.rotation.x = 0.08 + sh * 0.05;
                head.rotation.z = -sway * 0.08;
                prop.children.forEach(o => {
                    if (o.userData.drop !== undefined) {
                        const q = ((P * 1.6 + o.userData.drop * 0.25) % 1);
                        o.visible = q < 0.35 && hard > 0.2;
                        o.position.set((o.userData.drop - 1.5) * 0.03, 0.26 + q * 0.4, Math.sin(o.userData.drop) * 0.03);
                    }
                }
                );
            } else if (workKind === 'wok') {
                // wok toss: a quick push forward-up, then a sharp pull back that flips the food up in an arc; the other hand stirs with the senduk
                const cyc = (P * 1.7) % 1
                  , push = cyc < 0.16 ? ease(cyc / 0.16) : cyc < 0.34 ? 1 - ease((cyc - 0.16) / 0.18) : 0;
                prop.position.set(0.04, 0.8 + push * 0.08, 0.42 + push * 0.08);
                prop.rotation.set(-0.12 - push * 0.42, 0, 0.06);
                const hv = _sv.set(0.47, 0.04, 0).applyEuler(prop.rotation).add(prop.position);
                aim(arms[1], hv.x, hv.y, hv.z, Math.min(1, dt * 30));
                const st = P * 6.5;
                aim(arms[0], -0.02 + Math.cos(st) * 0.07, 1.02 + Math.max(0, Math.sin(st)) * 0.03, 0.36 + Math.sin(st) * 0.05, Math.min(1, dt * 18));
                tool.rotation.set(0.35, 0, 0);
                prop.children.forEach(o => {
                    const u = o.userData;
                    if (u.bit === undefined)
                        return;
                    const q = (cyc - 0.14 - (u.bit % 4) * 0.025) / 0.5;
                    if (q > 0 && q < 1) {
                        o.position.set(u.ox * (1 + q * 0.6), -0.08 + 4 * u.h * q * (1 - q), u.oz - Math.sin(q * Math.PI) * 0.12);
                        o.rotation.set(q * 9 + u.bit, q * 7, 0);
                    } else {
                        o.position.set(u.ox * 0.7, -0.15 + Math.abs(Math.sin(P * 20 + u.bit)) * 0.01, u.oz * 0.7);
                    }
                }
                );
                fire.position.set(Math.sin(rig.rotation.y) * 0, 0, 0.42);
                fire.rotation.y = 0;
                fire.children.forEach(f => {
                    if (f.userData.flame !== undefined) {
                        f.scale.set(1, 0.7 + Math.random() * 0.9 + push * 0.6, 1);
                    }
                }
                );
                rig.rotation.x = 0.06 + push * 0.05;
                head.rotation.x = 0.28;
            } else if (workKind === 'wrench') {
                // kneel beside the tyre (off to one side so the camera sees the work), the ratchet working each wheel nut in short strokes,
                // the other hand steadying the tyre; a few sparks on the hard pulls
                if (workAt) {
                    // on a real car: hand to the wheel nut, the other hand flat on the tyre
                    fire.visible = false;
                    rig.position.y = -0.2;
                    legs[0].rotation.x = -1.35;
                    legs[1].rotation.x = -0.25;
                    rig.rotation.x = 0.12;
                    const sw2 = Math.sin(P * 11) * 0.5 + 0.5;
                    root.updateWorldMatrix(true, false);
                    root.worldToLocal(_wa.copy(workAt));
                    _wa.y += 0.2;
                    aim(arms[0], _wa.x + 0.05 + sw2 * 0.07, _wa.y + 0.05 - sw2 * 0.05, _wa.z, Math.min(1, dt * 25));
                    tool.rotation.set(1.1, 0, -0.5 + sw2 * 0.9);
                    aim(arms[1], _wa.x - 0.18, _wa.y + 0.2, _wa.z, Math.min(1, dt * 10));
                    head.rotation.x = 0.3;
                    head.rotation.y = 0;
                    return;
                }
                fire.position.set(-0.42, 0, 0.32);
                fire.rotation.set(0, 1.0, 0);
                rig.position.y = -0.2;
                legs[0].rotation.x = -1.35;
                legs[1].rotation.x = -0.25;
                rig.rotation.x = 0.12;
                rig.rotation.y = 0;
                const nut = Math.floor(P * 0.7) % 5
                  , na = nut / 5 * Math.PI * 2
                  , sw = Math.sin(P * 11) * 0.5 + 0.5;
                const toRig = (lx, ly, lz) => _sv.set(lx, ly, lz).applyEuler(fire.rotation).add(fire.position).add(_h1.set(0, 0.2, 0));
                // station space → rig space (the rig is lowered 0.2)
                const n = toRig(Math.cos(na) * 0.08 + 0.05 + sw * 0.07, 0.37 + Math.sin(na) * 0.08 + 0.05 - sw * 0.05, -0.12);
                aim(arms[0], n.x, n.y, n.z, Math.min(1, dt * 25));
                tool.rotation.set(1.1, 0, -0.5 + sw * 0.9);
                const t2 = toRig(0, 0.72, 0.05);
                aim(arms[1], t2.x, t2.y, t2.z, Math.min(1, dt * 10));
                head.rotation.x = 0.3;
                head.rotation.y = -0.4;
                fire.children.forEach(o => {
                    if (o.userData.spark !== undefined) {
                        const q = (P * 3 + o.userData.spark * 0.2) % 1;
                        o.visible = sw > 0.85 && q < 0.4;
                        o.position.set(Math.cos(na) * 0.08 + (o.userData.spark - 2) * 0.03 * q * 3, 0.37 + Math.sin(na) * 0.08 + q * 0.2, -0.12 - q * 0.08);
                    }
                }
                );
            } else if (workKind === 'cut') {
                // snip around the customer's head (workAt), the comb lifting the hair; clippings drift down; little steps around the chair
                const T0 = workAt ? (root.updateWorldMatrix(true, false),
                root.worldToLocal(_wa.copy(workAt))) : _wa.set(0, 1.25, 0.5);
                const orbit = Math.sin(P * 0.8) * 0.12
                  , snip = Math.abs(Math.sin(P * 14));
                aim(arms[0], T0.x - 0.05 + orbit, T0.y + 0.05 + Math.sin(P * 2.3) * 0.08, T0.z - 0.12, Math.min(1, dt * 14));
                tool.rotation.set(1.6, 0, 0.3);
                tool.children.forEach(b => {
                    if (b.userData.blade)
                        b.rotation.z = b.userData.blade * (0.05 + snip * 0.3);
                }
                );
                aim(arms[1], T0.x + 0.12 + orbit, T0.y + 0.18, T0.z - 0.1, Math.min(1, dt * 10));
                tool3.rotation.set(1.5, 0, -0.4);
                fire.position.set(0, 0, 0);
                fire.rotation.set(0, 0, 0);
                fire.children.forEach(o => {
                    if (o.userData.hair === undefined)
                        return;
                    const q = (P * 0.7 + o.userData.hair / 7) % 1;
                    o.position.set(T0.x + Math.sin(o.userData.hair * 2.1) * 0.15, T0.y - 0.05 - q * (T0.y - 0.05), T0.z + Math.cos(o.userData.hair * 1.7) * 0.1);
                    o.rotation.z = q * 6 + o.userData.hair;
                }
                );
                head.rotation.x = 0.15;
                head.rotation.y = Math.sin(P * 0.8) * 0.2;
                rig.position.y = Math.abs(Math.sin(P * 1.6)) * 0.015;
                legs[0].rotation.x = Math.sin(P * 1.6) * 0.15;
                legs[1].rotation.x = -Math.sin(P * 1.6) * 0.15;
            } else if (workKind === 'sew') {
                // seated at the machine: both hands flat on the fabric guiding it in, the needle bar hammering up and down, the spool turning
                legs[0].rotation.x = legs[1].rotation.x = -1.5;
                rig.position.y = 0;
                rig.rotation.x = 0.12;
                const feed = (P * 0.12) % 0.18
                  , bob = Math.sin(P * 30) * 0.03;
                fire.position.set(0, 0, 0);
                fire.rotation.set(0, 0, 0);
                aim(arms[0], -0.14, 0.86, 0.4 + feed * 0.4, Math.min(1, dt * 10));
                aim(arms[1], 0.14, 0.86, 0.4 + feed * 0.4, Math.min(1, dt * 10));
                fire.children.forEach(o => {
                    if (o.userData.fabric)
                        o.position.set(0, 0.835, 0.5 + feed);
                    else if (o.userData.needle)
                        o.position.set(-0.02, 0.92 + bob, 0.72);
                    else if (o.userData.spool) {
                        o.position.set(0.08, 1.12, 0.78);
                        o.rotation.y += dt * 12;
                    }
                }
                );
                head.rotation.x = 0.42;
                head.rotation.y = Math.sin(P * 0.5) * 0.1;
            } else if (workKind === 'scan') {
                // pick the next item off the belt (left), pass it over the scanner (beep, red laser), drop it in the bagging area (right)
                const cyc = (P * 0.95) % 1
                  , idx = Math.floor(P * 0.95);
                let tx, ty, tz;
                if (cyc < 0.3) {
                    const u = ease(cyc / 0.3);
                    tx = lerp(0.05, -0.28, u);
                    ty = lerp(1.0, 0.98, u);
                    tz = 0.42;
                } else if (cyc < 0.65) {
                    const u = ease((cyc - 0.3) / 0.35);
                    tx = lerp(-0.28, 0.2, u);
                    ty = 1.06 + Math.sin(u * Math.PI) * 0.06;
                    tz = 0.46;
                } else {
                    const u = ease((cyc - 0.65) / 0.35);
                    tx = lerp(0.2, 0.05, u);
                    ty = lerp(1.06, 1.0, u);
                    tz = 0.42;
                }
                aim(arms[0], tx, ty, tz, Math.min(1, dt * 20));
                aim(arms[1], 0.3, 0.88, 0.32, Math.min(1, dt * 8));
                handAt(arms[0], _h0);
                prop.position.copy(_h0);
                prop.position.y += 0.02;
                prop.rotation.set(0, cyc * 2, 0);
                const holding = cyc > 0.25 && cyc < 0.7;
                prop.visible = holding;
                if (prop.children[0] && prop.userData.idx !== idx) {
                    prop.userData.idx = idx;
                    prop.children[0].material = U.M(['#3d7fd1', '#e0473a', '#ffd34d', '#3fa66a', '#f2a0b5', '#8e6cc7'][idx % 6]);
                }
                const las = prop.children.find(o => o.userData.laser);
                if (las)
                    las.visible = cyc > 0.42 && cyc < 0.55;
                head.rotation.y = lerp(-0.35, 0.35, cyc < 0.65 ? cyc / 0.65 : 1 - (cyc - 0.65) / 0.35);
                head.rotation.x = 0.2;
            } else if (workKind === 'pump') {
                // nozzle in the car's fuel cap, the trigger squeezed in pulses; the other hand steadies the hose; a glance at the meter now and then
                const sq = Math.max(0, Math.sin(P * 6)) * 0.03;
                aim(arms[0], -0.3, 0.92 - sq, 0.42, Math.min(1, dt * 12));
                tool2.rotation.set(1.35, 0, 0.2);
                aim(arms[1], -0.05, 0.72, 0.34, Math.min(1, dt * 8));
                head.rotation.y = Math.sin(P * 0.6) > 0.55 ? 0.15 : -0.55;
                // mostly watching the meter (toward the camera), now and then the nozzle head.rotation.x = 0.15; rig.position.y = 0;
            }
        }
        const lerp = (a, b, t) => a + (b - a) * t;
        // point an arm (pivot at the shoulder) at a target in rig space
        const _sv = new THREE.Vector3()
          , _h0 = new THREE.Vector3()
          , _h1 = new THREE.Vector3()
          , _up = new THREE.Vector3(0,1,0);
        function aim(arm, tx, ty, tz, k) {
            const dx = tx - arm.position.x
              , dy = ty - arm.position.y
              , dz = tz - arm.position.z
              , d = Math.hypot(dx, dy, dz) || 1;
            const th = Math.atan2(-dz, -dy)
              , zz = Math.asin(Math.max(-1, Math.min(1, dx / d)));
            arm.rotation.x += (th - arm.rotation.x) * k;
            arm.rotation.z += (zz - arm.rotation.z) * k;
        }
        const handAt = (arm, out) => {
            const L = 0.4
              , th = arm.rotation.x
              , zz = arm.rotation.z;
            return out.set(arm.position.x + L * Math.sin(zz), arm.position.y - L * Math.cos(zz) * Math.cos(th), arm.position.z - L * Math.cos(zz) * Math.sin(th));
        }
        ;
        // a two-handed prop sits between the hands, along the line from the lower hand to the upper one
        function holdBetween(lift) {
            handAt(arms[0], _h0);
            handAt(arms[1], _h1);
            prop.position.addVectors(_h0, _h1).multiplyScalar(0.5);
            prop.position.y += lift || 0;
            _sv.subVectors(_h0, _h1).normalize();
            prop.quaternion.setFromUnitVectors(_up, _sv);
        }
        let eatT = 0;
        function eat(t) {
            eatT = t || 3;
        }
        // eating / drinking / taking medicine / bandaging while on your feet (others see it too): a prop in the hand + the motion.
        // heal(kind, seconds) · kind: 'eat' | 'drink' | 'meds' | 'aid' · heal(null) stops it
        const healG = new THREE.Group();
        healG.visible = false;
        healG.position.set(0, -0.42, 0.06);
        arms[0].add(healG);
        let healT = 0
          , healDur = 0
          , healKind = null;
        function heal(kind, t) {
            kind = kind || null;
            healT = healDur = kind ? (t || 2.5) : 0;
            if (kind === healKind) {
                healG.visible = !!kind;
                return;
            }
            healKind = kind;
            healG.visible = !!kind;
            while (healG.children.length)
                healG.remove(healG.children[0]);
            if (!kind) {
                head.rotation.x = 0;
                return;
            }
            if (kind === 'drink') {
                U.mesh(U.cylGeo(0.06, 0.05, 0.16, 10), U.M('#c98b4b'), 0, 0, 0, healG);
                U.mesh(U.cylGeo(0.061, 0.061, 0.03, 10), U.M('#f3e2c4'), 0, 0.085, 0, healG);
            } else if (kind === 'eat') {
                const b = U.mesh(U.sphereGeo(0.09, 10), U.M('#e9b866'), 0, 0, 0, healG);
                b.scale.set(1.2, 0.7, 1);
                U.mesh(U.sphereGeo(0.05, 8), U.M('#fffaf0'), 0.05, 0.02, 0.04, healG);
            } else if (kind === 'meds') {
                U.mesh(U.cylGeo(0.035, 0.035, 0.1, 8), U.M('#fffaf0'), 0, 0, 0, healG);
                U.mesh(U.cylGeo(0.037, 0.037, 0.03, 8), U.M('#e0473a'), 0, 0.06, 0, healG);
            } else if (kind === 'aid') {
                U.mesh(U.roundedBox(0.16, 0.11, 0.07, 0.02), U.M('#e0473a'), 0, 0, 0, healG);
                U.mesh(new THREE.BoxGeometry(0.03,0.08,0.075), U.M('#fffaf0'), 0, 0, 0, healG);
                U.mesh(new THREE.BoxGeometry(0.08,0.03,0.075), U.M('#fffaf0'), 0, 0, 0, healG);
                U.mesh(U.cylGeo(0.045, 0.045, 0.07, 10), U.M('#fffaf0'), 0, -0.04, 0.1, healG).rotation.z = Math.PI / 2;
            }
        }
        function healPose(dt) {
            healT -= dt;
            const u = healDur ? 1 - Math.max(0, healT) / healDur : 1
              , T = healDur - healT
              , k = Math.min(1, dt * 10);
            if (healKind === 'eat') {
                const c = (Math.sin(T * 7) + 1) / 2;
                arms[0].rotation.x = -0.7 - c * 1.5;
                arms[0].rotation.z = 0.25;
                head.rotation.x = 0.1 + c * 0.12;
            } else if (healKind === 'drink') {
                const c = (Math.sin(T * 2.6) + 1) / 2;
                arms[0].rotation.x += (-2.25 - c * 0.35 - arms[0].rotation.x) * k;
                arms[0].rotation.z = 0.3;
                healG.rotation.x = -0.4 - c * 0.7;
                head.rotation.x = -0.12 - c * 0.18;
            } else if (healKind === 'meds') {
                const up = u < 0.45 ? Math.sin(u / 0.45 * Math.PI) : 0;
                arms[0].rotation.x += (-0.8 - up * 1.5 - arms[0].rotation.x) * k;
                arms[0].rotation.z = 0.25;
                head.rotation.x = u > 0.35 && u < 0.7 ? -0.3 : 0.05;
            } else if (healKind === 'aid') {
                const w = Math.sin(T * 5);
                arms[0].rotation.x = -1.1 + w * 0.25;
                arms[0].rotation.z = 0.55 + w * 0.15;
                arms[1].rotation.x = -0.9 - w * 0.15;
                arms[1].rotation.z = -0.45;
                head.rotation.x = 0.35;
            }
            if (healT <= 0)
                heal(null);
        }
        // ---- racket sports: a racket / paddle in the hitting hand, a ready stance, and real strokes ----
        const racketG = new THREE.Group();
        racketG.visible = false;
        racketG.position.set(0, -0.36, 0.04);
        racketG.scale.setScalar(1.3);
        arms[0].add(racketG);
        let racketKind = null;
        function racket(kind) {
            kind = kind || null;
            racketG.visible = !!kind && kind !== 'takraw';
            if (kind === racketKind)
                return;
            // (sepak takraw: no racket, you play with your feet)
            racketKind = kind;
            while (racketG.children.length)
                racketG.remove(racketG.children[0]);
            if (!kind || kind === 'takraw')
                return;
            if (kind === 'pickleball') {
                U.mesh(U.cylGeo(0.026, 0.026, 0.16, 8), U.M('#2c2620'), 0, -0.08, 0, racketG);
                U.mesh(U.roundedBox(0.2, 0.27, 0.025, 0.06), U.M('#f08a3c'), 0, -0.3, 0, racketG);
                U.mesh(U.roundedBox(0.205, 0.04, 0.03, 0.01), U.M('#fffaf0'), 0, -0.2, 0, racketG);
            } else {
                U.mesh(U.cylGeo(0.022, 0.022, 0.2, 8), U.M('#2c2620'), 0, -0.1, 0, racketG);
                U.mesh(U.cylGeo(0.008, 0.008, 0.26, 6), U.M('#c9ced6'), 0, -0.33, 0, racketG);
                const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11,0.013,6,18),U.M('#3fa66a'));
                ring.scale.set(0.85, 1.18, 1);
                ring.position.y = -0.58;
                racketG.add(ring);
                const str = new THREE.Mesh(new THREE.CircleGeometry(0.105,14),new THREE.MeshBasicMaterial({
                    color: '#ffffff',
                    transparent: true,
                    opacity: 0.35,
                    side: THREE.DoubleSide
                }));
                str.scale.copy(ring.scale);
                str.position.y = -0.58;
                racketG.add(str);
            }
        }
        // strokes: 'smash' (jumping overhead whip), 'clear' (overhead), 'fore' (forehand drive), 'under' (underhand lift / serve / dink)
        let strokeT = 0
          , strokeK = null;
        const ST_T = 0.5;
        function stroke(k) {
            if (racketKind === 'takraw')
                k = k === 'smash' ? 'smash' : 'kick';
            strokeK = k || 'fore';
            strokeT = ST_T;
        }
        // takraw: every shot is a kick (the smash is the jumping roll spike)
        function strokePose(dt) {
            strokeT = Math.max(0, strokeT - dt);
            const ph = 1 - strokeT / ST_T
              , A = arms[0]
              , O = arms[1]
              , seg = (a, b) => ease(Math.min(1, Math.max(0, (ph - a) / (b - a))));
            const w = seg(0, 0.35)
              , s = seg(0.35, 0.55)
              , r = seg(0.55, 1)
              , back = 1 - r;
            if (strokeK === 'smash' || strokeK === 'clear') {
                const big = strokeK === 'smash' ? 1 : 0.7;
                A.rotation.x = (-1.0 - 2.1 * w + (1.2 + 1.4 * big) * s) * back;
                A.rotation.z = 0;
                O.rotation.x = (-1.9 * w + 1.4 * s) * back;
                rig.rotation.x = (-0.22 * w + (0.22 + 0.3 * big) * s) * back;
                rig.rotation.y = (0.4 * w - 0.8 * s) * back;
                rig.position.y = strokeK === 'smash' ? Math.sin(ph * Math.PI) * 0.25 : 0;
            } else if (strokeK === 'bowl') {
                // bowling: ball swings back, a long step forward with the opposite leg, low release and follow-through
                A.rotation.x = (1.1 * w - 2.6 * s) * back + (-1.2 * r) * (1 - r) * 2;
                A.rotation.z = 0;
                O.rotation.x = -0.9 * Math.sin(ph * Math.PI);
                O.rotation.z = -0.5 * Math.sin(ph * Math.PI);
                legs[1].rotation.x = -0.7 * Math.sin(Math.min(1, ph * 1.4) * Math.PI);
                legs[0].rotation.x = 0.45 * Math.sin(Math.min(1, ph * 1.4) * Math.PI);
                rig.rotation.x = 0.35 * Math.sin(ph * Math.PI);
                rig.position.y = -0.08 * Math.sin(ph * Math.PI);
            } else if (strokeK === 'kick') {
                // football kick: plant, leg cocks back, swings through, arms out for balance
                legs[0].rotation.x = (0.9 * w - 2.0 * s) * back;
                legs[1].rotation.x = 0.15 * Math.sin(ph * Math.PI);
                A.rotation.x = -0.6 * Math.sin(ph * Math.PI);
                A.rotation.z = 0.9 * Math.sin(ph * Math.PI);
                O.rotation.x = 0.4 * Math.sin(ph * Math.PI);
                O.rotation.z = -0.9 * Math.sin(ph * Math.PI);
                rig.rotation.x = (-0.15 * s) * back;
                rig.position.y = 0.04 * Math.sin(ph * Math.PI);
            } else if (strokeK === 'under') {
                A.rotation.x = (0.7 * w - 2.5 * s) * back;
                A.rotation.z = 0;
                O.rotation.x = -0.7 * Math.sin(ph * Math.PI);
                rig.rotation.x = (0.15 * w - 0.25 * s) * back;
                rig.rotation.y = (0.25 * w - 0.45 * s) * back;
                rig.position.y = -0.05 * Math.sin(ph * Math.PI);
            } else {
                // forehand: racket cocked out wide, then a big sideways sweep across the body
                A.rotation.x = -1.35 * Math.min(1, w + s) * back;
                A.rotation.z = (1.4 * w - 2.2 * s) * back;
                O.rotation.x = -0.8 * Math.sin(ph * Math.PI);
                rig.rotation.y = (0.6 * w - 1.15 * s) * back;
                rig.rotation.x = 0.08 * Math.sin(ph * Math.PI);
                rig.position.y = 0;
            }
            if (strokeT <= 0) {
                rig.rotation.x = rig.rotation.y = 0;
                rig.position.y = 0;
                A.rotation.z = 0;
                O.rotation.z = 0;
                legs[0].rotation.x = legs[1].rotation.x = 0;
            }
        }
        function animate(dt, speed, airborne) {
            if (shiny)
                MY.tick(performance.now());
            // the shiny prints shimmer
            if (premShiny) {
                MGC.premShine(performance.now());
                if (sparkles)
                    sparkles.tick(dt);
            }
            // ✨ Kedai Lepak outfits glint, and a few sparkles twinkle round them
            if (sigTick)
                sigTick(dt);
            if (posed === 'dance') {
                // club moves: bounce on the beat, arms pumping, a little hip twist
                danceT += dt * 8.5;
                const b = Math.sin(danceT)
                  , b2 = Math.sin(danceT * 0.5);
                rig.position.y = Math.abs(b) * 0.14;
                rig.rotation.y = b2 * 0.35;
                arms[0].rotation.x = -2.6 + b * 0.5;
                arms[1].rotation.x = -1.2 - b * 0.9;
                legs[0].rotation.x = Math.max(0, b) * 0.5;
                legs[1].rotation.x = Math.max(0, -b) * 0.5;
                return;
            }
            if (posed === 'cook') {
                // at the stove: one hand holds the wok handle, the other stirs with the senduk in little circles
                danceT += dt * 9;
                const c = Math.sin(danceT)
                  , c2 = Math.cos(danceT);
                arms[0].rotation.x += (-1.25 + c * 0.22 - arms[0].rotation.x) * Math.min(1, dt * 10);
                arms[0].rotation.z = c2 * 0.22;
                arms[1].rotation.x += (-1.0 - arms[1].rotation.x) * Math.min(1, dt * 8);
                arms[1].rotation.z = -0.15;
                legs.forEach(l => (l.rotation.x *= 0.8));
                rig.position.y = Math.abs(Math.sin(danceT * 0.5)) * 0.02;
                rig.rotation.y = Math.sin(danceT * 0.25) * 0.08;
                return;
            }
            if (posed === 'tarik') {
                // pulling teh tarik: the jug swings high above the head and back down, the mug stays low; a long stream of tea pours
                // between them and the foam builds up (everyone around sees the same show)
                danceT += dt * 2.6;
                const w = Math.sin(danceT)
                  , up = tarikH != null ? Math.max(0, Math.min(1, tarikH)) : (w + 1) / 2;
                arms[0].rotation.x += (-2.2 - up * 0.85 - arms[0].rotation.x) * Math.min(1, dt * 10);
                arms[0].rotation.z = 0.12;
                arms[1].rotation.x += (-0.45 - (1 - up) * 0.35 - arms[1].rotation.x) * Math.min(1, dt * 10);
                arms[1].rotation.z = -0.12;
                legs.forEach(l => (l.rotation.x *= 0.8));
                rig.position.y = up * 0.03;
                rig.rotation.y = Math.sin(danceT * 0.5) * 0.12;
                head.rotation.x = -0.15 - up * 0.1;
                if (tarikP) {
                    const T = tarikP;
                    rig.updateWorldMatrix(true, true);
                    T.jug.localToWorld(T.a.set(0.07, -0.16, 0));
                    T.mug.localToWorld(T.b.set(0, 0.1, 0));
                    rig.worldToLocal(T.a);
                    rig.worldToLocal(T.b);
                    const len = T.a.distanceTo(T.b);
                    T.stream.position.copy(T.a).add(T.b).multiplyScalar(0.5);
                    T.stream.scale.set(1, Math.max(0.01, len), 1);
                    T.stream.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), T.b.clone().sub(T.a).normalize());
                    T.jug.rotation.z = -0.9 - up * 0.3;
                    // tipped to pour
                    T.foam.scale.y = 1 + up * 1.2;
                }
                return;
            }
            if (posed === 'serve') {
                // waiter walking with a tray held up on one hand
                arms[0].rotation.x += (-1.9 - arms[0].rotation.x) * Math.min(1, dt * 8);
                arms[0].rotation.z = 0.2;
                if (speed > 0.2) {
                    walkT += dt * (4 + speed * 1.6);
                    const sw = Math.sin(walkT) * 0.5;
                    legs[0].rotation.x = sw;
                    legs[1].rotation.x = -sw;
                    arms[1].rotation.x = sw;
                    rig.position.y = Math.abs(Math.cos(walkT)) * 0.05;
                } else {
                    legs.forEach(l => (l.rotation.x *= 0.8));
                    arms[1].rotation.x *= 0.8;
                    rig.position.y *= 0.8;
                }
                return;
            }
            // emotes (players can send these to each other)
            // sitting cross-legged on the floor / lying on your back (hands behind the head): held until you move
            // places of worship. solat: one simplified raka'ah (qiyam, rukuk, i'tidal, sujud, duduk, sujud, tahiyat + salam);
            // doa: sitting on the heels, palms raised; sembah: standing with palms together, a small bow (tokong / kuil)
            if (WORSHIP.includes(posed)) {
                danceT += dt;
                const T = danceT
                  , k = Math.min(1, dt * 4.5)
                  , to = (o, v, ax='x') => {
                    o.rotation[ax] += (v - o.rotation[ax]) * k;
                }
                ;
                let a = 0
                  , lw = 0
                  , drop = 0
                  , arm = 0
                  , armZ = 0
                  , hx = 0
                  , hy = 0;
                if (posed === 'sembah') {
                    a = 0.1 + Math.max(0, Math.sin(T * 1.4)) * 0.22;
                    arm = -1.1;
                    armZ = 0.7;
                    hx = 0.15;
                } else if (posed === 'serah') {
                    arm = -2.85;
                    armZ = -0.3;
                    hx = -0.1;
                } // caught: hands up
                else if (posed === 'tunduk') {
                    a = 0.12;
                    lw = 1.5;
                    drop = 0.3;
                    arm = -2.55;
                    armZ = 0.75;
                    hx = 0.35;
                } // kneeling on the kerb, hands on the head
                else if (posed === 'kelapa') {
                    // kuil: lift the coconut high with both hands, smash it down on the stone, a short bow
                    if (T < 0.95) {
                        arm = -3.0;
                        armZ = 0.38;
                        hx = -0.3;
                    } else if (T < 1.6) {
                        a = 0.55;
                        arm = -1.0;
                        armZ = 0.3;
                        hx = 0.25;
                    } else {
                        a = 0.12;
                        arm = -1.1;
                        armZ = 0.7;
                        hx = 0.15;
                    }
                } else if (posed === 'doa') {
                    lw = 1.5;
                    drop = 0.3;
                    arm = -1.05;
                    armZ = -0.12;
                    hx = 0.28;
                } else {
                    const ph = T % 16
                      , sujud = () => {
                        a = 1.45;
                        lw = 1.15;
                        drop = 0.27;
                        arm = -0.75 - a;
                        armZ = 0.12;
                        hx = -0.2;
                    }
                      , sit = () => {
                        a = 0.06;
                        lw = 1.5;
                        drop = 0.3;
                        arm = -0.55;
                        armZ = 0.12;
                    }
                    ;
                    if (ph < 3.5) {
                        arm = -0.85;
                        armZ = 0.75;
                        hx = 0.3;
                    } // qiyam: hands folded on the chest, eyes down
                    else if (ph < 5.6) {
                        a = 1.35;
                        arm = -a + 0.1;
                        armZ = 0.05;
                        hx = -0.15;
                    } // rukuk: back flat, hands on the knees
                    else if (ph < 6.8) {
                        hx = 0.25;
                    } // i'tidal
                    else if (ph < 9)
                        sujud();
                    else if (ph < 10.5)
                        sit();
                    else if (ph < 12.6)
                        sujud();
                    else {
                        sit();
                        if (ph > 14.1)
                            hy = ph < 15 ? -0.8 : 0.8;
                    }
                    // tahiyat, then salam right and left
                }
                to(rig, a);
                wDrop += (drop - wDrop) * k;
                const rx = rig.rotation.x;
                rig.position.y = 0.42 - wDrop - 0.42 * Math.cos(rx);
                rig.position.z = -0.42 * Math.sin(rx);
                // keep the hips in place while bowing
                legs.forEach( (l, i) => {
                    to(l, lw - rx);
                    to(l, i ? -0.08 : 0.08, 'z');
                }
                );
                to(arms[0], arm);
                to(arms[1], arm);
                arms[0].rotation.z += (armZ - arms[0].rotation.z) * k;
                arms[1].rotation.z += (-armZ - arms[1].rotation.z) * k;
                // + = towards the chest
                to(head, hx);
                to(head, hy, 'y');
                return;
            }
            if (posed === 'floor' || posed === 'lie') {
                danceT += dt;
                const k = Math.min(1, dt * 6)
                  , to = (o, v, ax='x') => {
                    o.rotation[ax] += (v - o.rotation[ax]) * k;
                }
                ;
                if (posed === 'floor') {
                    legs.forEach( (l, i) => {
                        to(l, -1.45);
                        to(l, i ? -0.6 : 0.6, 'z');
                    }
                    );
                    rig.position.y += (-0.36 - rig.position.y) * k;
                    rig.rotation.x = Math.sin(danceT * 1.6) * 0.02;
                    to(arms[0], -0.6);
                    to(arms[1], -0.6);
                    arms[0].rotation.z = -0.3;
                    arms[1].rotation.z = 0.3;
                } else {
                    to(rig, -Math.PI / 2);
                    rig.position.y += (0.3 - rig.position.y) * k;
                    legs.forEach(l => {
                        to(l, 0);
                        to(l, 0, 'z');
                    }
                    );
                    to(arms[0], -2.9);
                    to(arms[1], -2.9);
                    arms[0].rotation.z = 0.55;
                    arms[1].rotation.z = -0.55;
                    head.rotation.x = Math.sin(danceT * 1.2) * 0.04;
                }
                return;
            }
            if (EMO.includes(posed)) {
                danceT += dt;
                const k = Math.min(1, dt * 10)
                  , T = danceT;
                legs.forEach(l => (l.rotation.x *= 0.8));
                const to = (o, v) => {
                    o.rotation.x += (v - o.rotation.x) * k;
                }
                ;
                if (posed === 'wave') {
                    to(arms[0], -2.9);
                    arms[0].rotation.z = 0.35 + Math.sin(T * 12) * 0.45;
                    to(arms[1], 0);
                    rig.position.y = 0;
                } else if (posed === 'salam') {
                    to(arms[0], -1.3);
                    to(arms[1], -1.3);
                    arms[0].rotation.z = -0.35;
                    arms[1].rotation.z = 0.35;
                    rig.rotation.x += (Math.min(0.35, T * 1.2) - rig.rotation.x) * k;
                } else if (posed === 'laugh') {
                    rig.position.y = Math.abs(Math.sin(T * 14)) * 0.05;
                    rig.rotation.x = -0.15 + Math.sin(T * 14) * 0.05;
                    to(arms[0], -0.5);
                    to(arms[1], -0.5);
                    arms[0].rotation.z = -0.5;
                    arms[1].rotation.z = 0.5;
                } else if (posed === 'marah') {
                    rig.position.y = Math.max(0, Math.sin(T * 9)) * 0.08;
                    to(arms[0], -2.6 + Math.sin(T * 9) * 0.4);
                    to(arms[1], -0.3);
                    arms[0].rotation.z = 0.2;
                    arms[1].rotation.z = -0.4;
                } else if (posed === 'facepalm') {
                    to(arms[0], -2.2);
                    arms[0].rotation.z = -0.55;
                    to(arms[1], 0);
                    head.rotation.x += (0.35 - head.rotation.x) * k;
                } else if (posed === 'sorak') {
                    const b = Math.sin(T * 10);
                    rig.position.y = Math.max(0, b) * 0.18;
                    to(arms[0], -3.0);
                    to(arms[1], -3.0);
                    arms[0].rotation.z = 0.3 + b * 0.15;
                    arms[1].rotation.z = -0.3 - b * 0.15;
                }
                return;
            }
            if (posed === 'twirl') {
                // showing off a new outfit: a quick spin with arms out
                rig.rotation.y += dt * 13;
                arms[0].rotation.z = 1.1;
                arms[1].rotation.z = -1.1;
                arms.forEach(a => (a.rotation.x *= 0.7));
                rig.position.y = 0.05;
                return;
            }
            if (posed === 'selfie') {
                // selfie: phone held high and out to the side, the other hand doing a peace sign by the cheek, head tilted, a little sway
                selfT = (selfT || 0) + dt;
                arms[0].rotation.x += (-2.05 - arms[0].rotation.x) * Math.min(1, dt * 8);
                arms[0].rotation.z += (1.05 - arms[0].rotation.z) * Math.min(1, dt * 8);
                arms[1].rotation.x += (-3.0 - arms[1].rotation.x) * Math.min(1, dt * 8);
                arms[1].rotation.z += (-0.25 - arms[1].rotation.z) * Math.min(1, dt * 8);
                head.rotation.z = 0.18 * Math.sin(selfT * 1.3) + 0.12;
                head.rotation.x = -0.12;
                rig.rotation.y = Math.sin(selfT * 0.9) * 0.18;
                legs.forEach(l => (l.rotation.x *= 0.8));
                rig.position.y = Math.abs(Math.sin(selfT * 2.6)) * 0.02;
                return;
            }
            if (posed === 'film') {
                // holding a phone up to record: phone hand forward at eye level, the other hand steadying it
                arms[0].rotation.x += (-1.75 - arms[0].rotation.x) * Math.min(1, dt * 8);
                arms[1].rotation.x += (-1.45 - arms[1].rotation.x) * Math.min(1, dt * 8);
                arms[1].rotation.z = 0.35;
                legs.forEach(l => (l.rotation.x *= 0.8));
                rig.position.y *= 0.8;
                return;
            }
            if (posed === 'sit') {
                // seated: arms rest on the knees; when cheering, both arms pump in the air and the body bounces
                if (eatT > 0) {
                    eatT -= dt;
                    const c = (Math.sin(eatT * 7) + 1) / 2;
                    arms[0].rotation.x = -0.6 - c * 1.6;
                    arms[1].rotation.x += (-0.9 - arms[1].rotation.x) * Math.min(1, dt * 6);
                    head.rotation.x = 0.15 + c * 0.1;
                    rig.position.y *= 0.8;
                    if (eatT <= 0)
                        head.rotation.x = 0;
                    if (swing > 0)
                        swing = Math.max(0, swing - dt);
                    return;
                }
                if (cheerT > 0) {
                    cheerT -= dt;
                    const w = Math.sin(cheerT * 14);
                    arms[0].rotation.x = -2.9 + w * 0.25;
                    arms[1].rotation.x = -2.9 - w * 0.25;
                    rig.position.y = Math.abs(w) * 0.12;
                } else {
                    arms.forEach(a => (a.rotation.x += (-0.45 - a.rotation.x) * Math.min(1, dt * 6)));
                    rig.position.y *= 0.8;
                }
                if (swing > 0)
                    swing = Math.max(0, swing - dt);
                return;
            }
            if (posed === 'ride') {
                if (swing > 0) {
                    swing = Math.max(0, swing - dt);
                    const w = Math.sin((1 - swing / SW_T) * Math.PI);
                    arms[0].rotation.x = -2.3 * w - 1.15 * (1 - w);
                }
                return;
            }
            if (speed > 0.2 && !airborne) {
                walkT += dt * (4 + speed * 1.6);
                const sw = Math.sin(walkT) * Math.min(0.75, 0.25 + speed * 0.08);
                legs[0].rotation.x = sw;
                legs[1].rotation.x = -sw;
                arms[0].rotation.x = -sw;
                arms[1].rotation.x = sw;
                rig.position.y = Math.abs(Math.cos(walkT)) * 0.06;
            } else {
                const k = Math.min(1, dt * 10);
                for (const p of legs.concat(arms))
                    p.rotation.x *= 1 - k;
                rig.position.y *= 1 - k;
                if (airborne) {
                    arms[0].rotation.x = arms[1].rotation.x = -2.4;
                }
            }
            if (strokeT > 0) {
                strokePose(dt);
                return;
            }
            if (racketKind && speed <= 0.2 && !airborne && workT <= 0) {
                const k = Math.min(1, dt * 10);
                arms[0].rotation.x += (-1.0 - arms[0].rotation.x) * k;
                arms[1].rotation.x += (-0.6 - arms[1].rotation.x) * k;
            }
            // ready stance, racket up
            if (workT > 0) {
                workT -= dt;
                workPose(dt);
                if (workT <= 0) {
                    if (bagRef)
                        bagRef.visible = true;
                    prop.visible = fire.visible = tool.visible = tool2.visible = tool3.visible = false;
                    arms.forEach(a => {
                        a.rotation.z = 0;
                    }
                    );
                    rig.rotation.x = rig.rotation.y = 0;
                    rig.position.y = 0;
                    head.rotation.z = 0;
                    head.rotation.y = 0;
                    legs[0].rotation.x = legs[1].rotation.x = 0;
                }
                return;
            }
            if (sadT > 0) {
                sadT -= dt;
                const k = Math.min(1, dt * 8);
                head.rotation.x += (0.5 - head.rotation.x) * k;
                arms.forEach(a => (a.rotation.x += (0.12 - a.rotation.x) * k));
                rig.position.y = -0.03;
                head.rotation.y = Math.sin(sadT * 9) * 0.25 * Math.min(1, sadT);
                if (sadT <= 0) {
                    head.rotation.x = 0;
                    head.rotation.y = 0;
                }
                return;
            }
            // head down, a little shake: "alamak"
            if (cheerT > 0 && posed !== 'sit') {
                cheerT -= dt;
                const w = Math.sin(cheerT * 14);
                arms[0].rotation.x = -2.9 + w * 0.25;
                arms[1].rotation.x = -2.9 - w * 0.25;
                rig.position.y = Math.abs(w) * 0.12;
                return;
            }
            // standing cheer (success at work)
            if (healKind && healT > 0 && flinchT <= 0 && swing <= 0)
                healPose(dt);
            if (flinchT > 0)
                flinchPose(dt);
            else if (swing > 0)
                swingPose(dt);
            else if (heldKind === 'Umbrella')
                arms[0].rotation.x = -0.75;
        }
        if (polis) {
            const silver = U.M('#d7dce3')
              , blk = U.M('#141414');
            // beret tilted to the right, silver crest on the left above the eye
            const beret = U.mesh(U.sphereGeo(0.44, 16), U.M(NAVY), 0.06, 0.3, -0.02, head);
            beret.scale.set(1.08, 0.38, 1.05);
            beret.rotation.z = -0.22;
            U.mesh(U.cylGeo(0.43, 0.43, 0.06, 20), blk, 0, 0.2, 0, head);
            U.mesh(U.sphereGeo(0.07, 8), silver, -0.18, 0.3, 0.37, head).scale.set(1, 1.2, 0.4);
            // duty belt + buckle, chest badge, name tag, "POLIS" shoulder flashes
            U.mesh(U.cylGeo(0.275 * bw, 0.285 * bw, 0.09, 16), blk, 0, 0.44, 0, rig);
            U.mesh(U.roundedBox(0.11, 0.08, 0.03, 0.01), silver, 0, 0.44, 0.28 * bw, rig);
            U.mesh(U.roundedBox(0.09, 0.11, 0.02, 0.02), silver, -0.12, 0.84, 0.25 * bw, rig);
            U.mesh(U.roundedBox(0.13, 0.04, 0.02, 0.01), U.M('#fffaf0'), 0.12, 0.8, 0.25 * bw, rig);
            for (const a of arms)
                U.mesh(U.roundedBox(0.1, 0.06, 0.1, 0.02), U.M('#c9a227'), 0, -0.07, 0.04, a);
        }
        if (jpj) {
            const silver = U.M('#d7dce3')
              , blk = U.M('#141414');
            // peaked cap in navy with a gold band, JPJ badge on the chest, duty belt, hi-vis band across the shirt
            U.mesh(U.cylGeo(0.43, 0.43, 0.14, 20), U.M(NAVY), 0, 0.26, 0, head);
            U.mesh(U.cylGeo(0.44, 0.44, 0.03, 20), U.M('#c9a227'), 0, 0.2, 0, head);
            U.mesh(U.roundedBox(0.5, 0.03, 0.26, 0.01), blk, 0, 0.19, 0.3, head);
            U.mesh(U.cylGeo(0.275 * bw, 0.285 * bw, 0.09, 16), blk, 0, 0.44, 0, rig);
            U.mesh(U.roundedBox(0.11, 0.08, 0.03, 0.01), silver, 0, 0.44, 0.28 * bw, rig);
            U.mesh(U.roundedBox(0.09, 0.11, 0.02, 0.02), U.M('#c9a227'), -0.12, 0.84, 0.25 * bw, rig);
            U.mesh(U.roundedBox(0.12, 0.04, 0.02, 0.01), U.M('#1f4e9c'), 0.12, 0.8, 0.25 * bw, rig);
            U.mesh(U.roundedBox(0.5 * bw, 0.07, 0.02, 0.01), U.M('#b7ff3c'), 0, 0.64, 0.25 * bw, rig);
            for (const a of arms)
                U.mesh(U.roundedBox(0.1, 0.06, 0.1, 0.02), U.M('#1f4e9c'), 0, -0.07, 0.04, a);
        }
        U.mergeDirect(root);
        // held weapon in the swinging hand (arms[0]); null / 'Tangan' = empty hand
        let heldG = null
          , heldKind = null;
        function hold(kind) {
            if (kind === 'Tangan')
                kind = null;
            if (kind === heldKind)
                return;
            heldKind = kind;
            if (heldG) {
                heldG.parent.remove(heldG);
                heldG = null;
            }
            if (!kind)
                return;
            const g = new THREE.Group();
            g.position.set(-0.02, -0.4, 0.04);
            arms[0].add(g);
            if (kind === 'Payung') {
                // closed umbrella: J-hook handle in the fist, shaft and furled red canopy pointing down and forward
                const sh = new THREE.Group();
                sh.rotation.x = 1.25;
                g.add(sh);
                U.mesh(U.cylGeo(0.022, 0.022, 0.95, 6), U.M('#3a3330'), 0, 0.42, 0, sh);
                const can = U.mesh(new THREE.ConeGeometry(0.1,0.62,10), U.M('#e0473a'), 0, 0.5, 0, sh);
                can.rotation.x = Math.PI;
                U.mesh(new THREE.ConeGeometry(0.03,0.1,6), U.M('#c9ced6'), 0, 0.92, 0, sh);
                const hook = U.mesh(new THREE.TorusGeometry(0.07,0.022,6,12,Math.PI), U.M('#6b4428'), 0, -0.06, 0.07, sh);
                hook.rotation.y = Math.PI / 2;
            } else if (kind === 'Cota') {
                // police baton: black stick with a side grip
                const st = U.mesh(U.cylGeo(0.022, 0.025, 0.62, 8), U.M('#141414'), 0, -0.18, 0.02, g);
                st.rotation.x = 1.35;
                U.mesh(U.cylGeo(0.02, 0.02, 0.12, 6), U.M('#3a3330'), 0.0, 0.0, 0.1, g);
            } else if (kind === 'Selipar') {
                const f = U.mesh(U.roundedBox(0.14, 0.04, 0.34, 0.02), U.M('#3d7fd1'), 0, -0.04, 0.1, g);
                f.rotation.x = 0.4;
                U.mesh(U.roundedBox(0.12, 0.02, 0.3, 0.02), U.M('#fffaf0'), 0, -0.01, 0.1, g).rotation.x = 0.4;
                const st = U.mesh(new THREE.TorusGeometry(0.05,0.012,5,10,Math.PI), U.M('#e0473a'), 0, 0.02, 0.06, g);
                st.rotation.y = Math.PI / 2;
            } else if (kind === 'Umbrella') {
                // open umbrella: lives on the body (not the swinging arm) so the canopy always sits clear above the head
                arms[0].remove(g);
                g.position.set(0, 0, 0);
                rig.add(g);
                const hx = -0.3 * bw
                  , top = 2.32;
                const pole = U.mesh(U.cylGeo(0.018, 0.018, top - 0.6, 6), U.M('#3a3330'), -0.4, (top + 0.6) / 2, 0.3, g);
                pole.rotation.x = -0.12;
                pole.rotation.z = -0.12;
                U.mesh(new THREE.TorusGeometry(0.05,0.014,5,10,Math.PI), U.M('#3a3330'), -0.36, 0.62, 0.36, g).rotation.y = Math.PI / 2;
                // J handle in the hand
                const colr = ['#e0473a', '#3d7fd1', '#2f7d4f', '#ffd34d', '#8e6cc7', '#2c2620'][Math.floor(Math.random() * 6)];
                const canM = U.M(colr).clone();
                canM.side = THREE.DoubleSide;
                const can = new THREE.Mesh(new THREE.ConeGeometry(0.8,0.3,10,1,true),canM);
                can.position.set(-0.22, top - 0.1, 0.1);
                g.add(can);
                U.mesh(U.sphereGeo(0.035, 6), U.M('#c9ced6'), -0.22, top + 0.07, 0.1, g);
            } else if (kind === 'Phone') {
                const ph = U.mesh(U.roundedBox(0.12, 0.22, 0.03, 0.02), U.M('#1b1f2a'), 0, -0.08, 0.06, g);
                ph.rotation.x = 1.5;
                const scrn = new THREE.Mesh(new THREE.PlaneGeometry(0.1,0.18),new THREE.MeshBasicMaterial({
                    color: '#7cc8ef'
                }));
                scrn.rotation.x = -Math.PI / 2 + 1.5 - Math.PI / 2;
                scrn.position.set(0, -0.06, 0.06);
                g.add(scrn);
                const rec = new THREE.Mesh(U.sphereGeo(0.015, 6),new THREE.MeshBasicMaterial({
                    color: '#ff2a2a'
                }));
                rec.position.set(0.04, -0.1, 0.075);
                g.add(rec);
            } else if (kind === 'Selfie') {
                // tongkat selfie: a telescopic stick out of the fist with the phone clamped at the end, screen turned back at you
                const st = U.mesh(U.cylGeo(0.012, 0.016, 0.75, 6), U.M('#2c2620'), 0, -0.4, 0.02, g);
                U.mesh(U.cylGeo(0.022, 0.022, 0.12, 6), U.M('#3a3f4b'), 0, -0.04, 0.02, g);
                const clamp = new THREE.Group();
                clamp.position.set(0, -0.8, 0.02);
                g.add(clamp);
                const ph = U.mesh(U.roundedBox(0.12, 0.22, 0.025, 0.02), U.M('#1b1f2a'), 0, -0.05, 0, clamp);
                ph.rotation.x = 1.25;
                const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.1,0.18),new THREE.MeshBasicMaterial({
                    color: '#9fd8ff'
                }));
                scr.position.set(0, -0.06, 0.016);
                scr.rotation.x = 1.25 - Math.PI / 2;
                clamp.add(scr);
            } else if (kind === 'Durian') {
                U.durian(0.15, g, 0, -0.13, 0.05, {
                    spikes: 26
                });
            }
            g.traverse(o => {
                if (o.isMesh)
                    o.castShadow = true;
            }
            );
            heldG = g;
        }
        // knocked out: X X over the eyes (two little crossed bars each), toggled on while lying on the ground
        let koG = null;
        function ko(on) {
            if (on && !koG) {
                koG = new THREE.Group();
                koG.position.set(0, 0.0, 0.4);
                head.add(koG);
                const xm = U.M('#1b1b20');
                for (const sd of [-1, 1])
                    for (const a of [0.8, -0.8]) {
                        const b = U.mesh(new THREE.BoxGeometry(0.03,0.16,0.02), xm, sd * 0.14, 0, 0, koG);
                        b.rotation.z = a;
                        b.castShadow = false;
                    }
            }
            if (koG)
                koG.visible = !!on;
        }
        // world point just above the palm of the serving hand (arms[0]): trays and plates sit here so they're really in the hand
        function handTop(out) {
            out = out || new THREE.Vector3();
            arms[0].updateWorldMatrix(true, false);
            arms[0].localToWorld(out.set(-0.02, -0.4, 0.02));
            out.y += 0.075 * rig.scale.y;
            return out;
        }
        return {
            group: root,
            arms,
            legs,
            rig,
            animate,
            head,
            attack,
            flinch,
            pose,
            hold,
            cheer,
            eat,
            heal,
            healing: () => healKind,
            tarikAt: h => {
                tarikH = h == null ? null : +h;
            }
            ,
            ko,
            handTop,
            work,
            setWorkTarget,
            sad,
            racket,
            stroke,
            stroking: () => strokeT > 0,
            busy: () => workT > 0 || sadT > 0 || cheerT > 0,
            workKeep: t => {
                if (workT > 0 && sadT <= 0 && cheerT <= 0)
                    workT = Math.max(workT, t);
            }
            ,
            working: () => workT > 0,
            reacting: () => sadT > 0 || cheerT > 0,
            gender: app.gender === 1 ? 1 : 0
        };
    }
    ;

    // Random villager look (used for pedestrians and the Randomise button)
    MGC.randomAppearance = function(rnd=Math.random, base={}) {
        const O = MGC.OPTIONS
          , r = list => Math.floor(rnd() * (list === O.shirt ? MGC.FREE_LEN.shirt : list === O.shirtStyle ? MGC.FREE_LEN.shirtStyle : list.length));
        const a = Object.assign(MGC.defaultAppearance(), base);
        for (const k of ['skin', 'hairColor', 'hairStyle', 'eyes', 'brows', 'mouth', 'body', 'height', 'shirt', 'shirtStyle', 'pants', 'shoes'])
            a[k] = r(O[k]);
        a.gender = base.gender !== undefined ? base.gender : rnd() < 0.5 ? 1 : 0;
        const one = list => list[Math.floor(rnd() * list.length)];
        if (a.gender === 1) {
            a.hairStyle = one([0, 2, 3, 5, 6, 8, 9]);
            a.shirtStyle = one([0, 0, 2, 3, 4, 4, 5, 6, 7, 8, 10, 11, 12, 13]);
        } else {
            a.hairStyle = one([0, 0, 1, 4, 5, 7, 9]);
            a.shirtStyle = one([0, 0, 1, 2, 3, 3, 7, 7, 8, 9, 10, 13]);
        }
        a.pattern = rnd() < 0.7 ? 0 : 1 + Math.floor(rnd() * 5);
        a.bottom = one([0, 0, 0, 1, 1, 2, 2, 3, 4]);
        if (a.gender === 1 && a.bottom >= 3)
            a.bottom = 1;
        a.shoeStyle = a.gender === 1 ? one([0, 0, 1, 3, 4]) : one([0, 0, 1, 1, 2, 4]);
        if (a.bottom >= 3)
            a.shoeStyle = one([1, 2]);
        // kain pelikat / veshti go with selipar or capal
        a.acc = rnd() < 0.6 ? 0 : a.gender === 1 ? one([1, 2, 3, 4, 5]) : one([3, 3, 5]);
        a.hairColor = rnd() < 0.75 ? Math.floor(rnd() * 3) : a.hairColor;
        a.facialHair = rnd() < 0.7 ? 0 : 1 + Math.floor(rnd() * 3);
        a.glasses = rnd() < 0.7 ? 0 : 1 + Math.floor(rnd() * 2);
        a.headwear = rnd() < 0.5 ? 0 : a.gender === 1 ? one([2, 4, 5, 5, 8, 9, 10]) : one([1, 2, 3, 4, 7, 10]);
        if (a.gender === 1)
            a.facialHair = 0;
        return a;
    }
    ;
}
)();
