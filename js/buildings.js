// Building generators: offices, glass towers, condos, shophouse rows, kampung stilt houses.
// Each takes (group, opts, ctx) where ctx = { rnd, box(cx,cz,w,d,h), circle(x,z,r,h), mapRect(x,z,w,d,color), base }.
(function() {
    const MGC = (window.MGC = window.MGC || {});
    const U = MGC.util;
    const B = (MGC.buildings = {});

    const PASTEL_KLCC = ['#f7d6c1', '#cfe6f2', '#f8e7a8', '#d9ecc9', '#e9d3f2', '#f4c7c3', '#fff3dd', '#c9e4de', '#ffd8a8'];
    // Bukit Bintang: stronger heritage shophouse colours (teal, terracotta, mustard, jade, rose)
    const PASTEL_BB = ['#9fd3c7', '#e8a87c', '#f2d16b', '#b5d99c', '#f4a6b8', '#a7c5eb', '#efe0c4', '#d8b4e2', '#ffbf69'];
    const pal = () => (MGC.DISTRICT === 'bb' ? PASTEL_BB : PASTEL_KLCC);
    const PASTEL = PASTEL_KLCC;
    const WIN = ['#86bcd6', '#6fa3c4', '#9cc9dd', '#5d8fb0'];
    const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
    B.PASTEL = PASTEL;

    // Local-space footprints for rotated building props.
    B.localBox = function(ctx, o, x, z, w, d, height) {
        const c = Math.cos(o.rot || 0)
          , s = Math.sin(o.rot || 0);
        ctx.box(o.x + x * c + z * s, o.z - x * s + z * c, Math.abs(c) * w + Math.abs(s) * d, Math.abs(s) * w + Math.abs(c) * d, height);
    }
    ;

    function rooftop(g, x, z, w, d, y, rnd) {
        const grey = U.M('#d7dce3')
          , dark = U.M('#9aa3ad');
        // water tank on legs
        const tx = x + (rnd() - 0.5) * w * 0.5
          , tz = z + (rnd() - 0.5) * d * 0.5;
        for (const [lx,lz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]])
            U.mesh(U.cylGeo(0.08, 0.08, 1.2, 6), dark, tx + lx, y + 0.6, tz + lz, g);
        U.mesh(U.cylGeo(1.1, 1.1, 1.6, 14), U.M('#5b8fc9'), tx, y + 2, tz, g);
        U.mesh(U.cylGeo(1.15, 1.15, 0.15, 14), grey, tx, y + 2.85, tz, g);
        // aircon units
        const n = 2 + Math.floor(rnd() * 3);
        for (let i = 0; i < n; i++)
            U.mesh(U.roundedBox(1.3, 0.9, 1, 0.12), grey, x - w * 0.3 + i * 1.6, y + 0.45, z + d * 0.28, g);
        if (rnd() < 0.6) {
            const ax = x + w * 0.3
              , az = z - d * 0.3;
            U.mesh(U.cylGeo(0.06, 0.09, 4, 6), dark, ax, y + 2, az, g);
            U.mesh(U.sphereGeo(0.16, 8), U.M('#e0473a'), ax, y + 4.1, az, g);
        }
    }

    // Office block with shopfront ground floor, corner pilasters, cornice and roof clutter
    B.office = function(g, o, ctx) {
        const {rnd} = ctx
          , y0 = ctx.base;
        const glassy = o.glass ?? rnd() < 0.3;
        const wall = o.wall || pick(pal(), rnd)
          , win = pick(WIN, rnd)
          , trim = U.shade(wall, 0.86);
        const GF = 4.2
          , h = o.h
          , w = o.w
          , d = o.d;
        const body = U.facadeBox(w, h - GF, d, glassy ? '#bcd6e4' : wall, glassy ? '#5d93b8' : win, '#d8c29b', glassy ? 'glass' : 'office');
        body.position.set(o.x, y0 + GF + (h - GF) / 2, o.z);
        g.add(body);
        const shop = U.facadeBoxTex(w - 0.8, GF, d - 0.8, U.shopTexture(wall, pick(['#e0473a', '#3fa66a', '#3d7fd1', '#f0b429'], rnd)), '#d8c29b', 6, GF);
        shop.position.set(o.x, y0 + GF / 2, o.z);
        g.add(shop);
        U.mesh(U.roundedBox(w + 0.5, 0.45, d + 0.5, 0.18), U.M(glassy ? '#9aa3ad' : trim), o.x, y0 + GF, o.z, g);
        const pil = U.M(glassy ? '#c9d2dc' : U.shade(wall, 1.06));
        for (const sx of [-1, 1])
            for (const sz of [-1, 1])
                U.mesh(new THREE.BoxGeometry(0.8,h - GF,0.8), pil, o.x + sx * (w / 2 - 0.3), y0 + GF + (h - GF) / 2, o.z + sz * (d / 2 - 0.3), g);
        U.mesh(U.roundedBox(w + 0.9, 0.8, d + 0.9, 0.3), U.M(glassy ? '#9aa3ad' : trim), o.x, y0 + h + 0.4, o.z, g);
        let top = y0 + h + 0.8;
        if (h > 22 && rnd() < 0.55) {
            const cw = w * 0.55
              , cd = d * 0.55;
            const crown = U.facadeBox(cw, 5, cd, glassy ? '#bcd6e4' : wall, glassy ? '#5d93b8' : win, '#d8c29b', glassy ? 'glass' : 'office');
            crown.position.set(o.x, top + 2.5, o.z);
            g.add(crown);
            U.mesh(U.roundedBox(cw + 0.6, 0.6, cd + 0.6, 0.25), U.M(trim), o.x, top + 5.3, o.z, g);
            top += 5.6;
            rooftop(g, o.x, o.z, cw, cd, top, rnd);
        } else
            rooftop(g, o.x, o.z, w, d, top, rnd);
        ctx.box(o.x, o.z, w, d, h + 2);
        ctx.mapRect(o.x, o.z, w, d, glassy ? '#c9dbe6' : '#e6d7bd');
    }
    ;

    // Residential condo with balconies on the long faces
    B.condo = function(g, o, ctx) {
        const {rnd} = ctx
          , y0 = ctx.base;
        const wall = o.wall || pick(['#fff3dd', '#f4c7c3', '#cfe6f2', '#f8e7a8', '#e9d3f2'], rnd);
        const accent = pick(['#e0473a', '#3d7fd1', '#3fa66a', '#f08a3c', '#8e6cc7'], rnd);
        const {w, d, h} = o;
        const body = U.facadeBox(w, h, d, wall, pick(WIN, rnd), '#d8c29b', 'condo');
        body.position.set(o.x, y0 + h / 2, o.z);
        g.add(body);
        const slab = U.M('#f7f3ea')
          , rail = U.M(accent);
        for (let y = 3.5; y < h - 1; y += 3.5)
            for (const s of [-1, 1]) {
                U.mesh(U.roundedBox(w - 1.2, 0.2, 1.1, 0.06), slab, o.x, y0 + y, o.z + s * (d / 2 + 0.5), g);
                U.mesh(U.roundedBox(w - 1.2, 0.75, 0.08, 0.03), rail, o.x, y0 + y + 0.45, o.z + s * (d / 2 + 1.0), g);
            }
        U.mesh(U.roundedBox(w + 0.8, 0.8, d + 0.8, 0.3), U.M(U.shade(wall, 0.86)), o.x, y0 + h + 0.4, o.z, g);
        U.mesh(U.roundedBox(w * 0.4, 2.2, d * 0.5, 0.3), U.M(accent), o.x, y0 + h + 1.9, o.z, g);
        // lift motor room
        rooftop(g, o.x, o.z, w, d, y0 + h + 0.8, rnd);
        ctx.box(o.x, o.z, w, d + 2.2, h + 2);
        ctx.mapRect(o.x, o.z, w, d, '#ead6c4');
    }
    ;

    const SHOPS = ['KEDAI RUNCIT AH HOCK', 'GUNTING RAMBUT AHMAD', 'KLINIK DR. LIM', 'DOBI LAJU', 'KEDAI EMAS MAJU', 'KOPITIAM HAI KEE', 'NASI KANDAR BERATUR', 'KEDAI BASIKAL CHONG', 'FARMASI SIHAT', 'KUIH MAK SU', 'KEDAI MAINAN', 'TUKANG JAHIT SITI', 'BAK KUT TEH 88', 'ROTI BAKAR PAK ALI'];
    // Bukit Bintang has its own shop names (the KLINIK / KOPITIAM / KANDAR / KUIH / BAK KUT words keep the klinik and the eateries)
    const SHOPS_BB = ['MONEY CHANGER ALI', 'KOPITIAM LOKE YEW', 'URUT KAKI REFLEKSI', 'KLINIK DR. LIM', 'KEDAI CENDERAMATA', 'NASI KANDAR BINTANG', 'HOTEL BAJET 88', 'KEDAI TELEFON AH KAU', 'BAK KUT TEH KLANG', 'FARMASI BINTANG', 'KUIH NYONYA MAK SU', 'KEDAI EMAS MAJU', 'GUNTING RAMBUT RAJ', 'ROTI BAKAR BINTANG', 'TUKANG JAHIT BINTANG', 'DOBI EXPRESS'];
    // (Bukit Bintang had no tailor at all: the sewing shop and the Tukang Jahit job were missing there)
    let shopIdx = 0
      , klinikN = 0
      , eatN = 0
      , shopN = 0;
    function shopUpperTex(wall, shutter) {
        const k = MGC.isTouch ? 0.5 : 1
          , c = document.createElement('canvas');
        c.width = 256 * k;
        c.height = 160 * k;
        // phones: half size
        const x = c.getContext('2d');
        x.scale(k, k);
        x.fillStyle = wall;
        x.fillRect(0, 0, 256, 160);
        x.fillStyle = U.shade(wall, 0.88);
        x.fillRect(0, 0, 256, 10);
        x.fillRect(0, 150, 256, 10);
        for (const cx of [64, 192]) {
            x.fillStyle = '#fffaf0';
            x.beginPath();
            x.moveTo(cx - 34, 128);
            x.lineTo(cx - 34, 52);
            x.arc(cx, 52, 34, Math.PI, 0);
            x.lineTo(cx + 34, 128);
            x.fill();
            x.fillStyle = shutter;
            x.fillRect(cx - 28, 54, 26, 70);
            x.fillRect(cx + 2, 54, 26, 70);
            x.fillStyle = 'rgba(0,0,0,.18)';
            for (let yy = 60; yy < 122; yy += 8) {
                x.fillRect(cx - 26, yy, 22, 2);
                x.fillRect(cx + 4, yy, 22, 2);
            }
            x.fillStyle = '#86bcd6';
            x.beginPath();
            x.arc(cx, 52, 28, Math.PI, 0);
            x.fill();
            x.fillStyle = U.shade(wall, 0.7);
            x.fillRect(cx - 38, 128, 76, 6);
        }
        return U.lean(new THREE.CanvasTexture(c));
    }
    // ---------- Shop-type storefronts (based on real Malaysian shop looks) ----------
    // Each type gets its own painted interior seen through the shopfront, its own sign colours and street props.
    const TYPE_BY_WORD = [['RUNCIT', 'runcit'], ['GUNTING', 'barber'], ['KLINIK', 'klinik'], ['DOBI', 'dobi'], ['EMAS', 'emas'], ['KOPITIAM', 'kopitiam'], ['KANDAR', 'kandar'], ['BASIKAL', 'basikal'], ['FARMASI', 'farmasi'], ['KUIH', 'kuih'], ['MAINAN', 'mainan'], ['JAHIT', 'jahit'], ['BAK KUT', 'bkt'], ['ROTI BAKAR', 'kopitiam'], ];
    const SIGN_STYLE = {
        emas: ['#b3121b', '#f5c542'],
        klinik: ['#ffffff', '#1d7a46'],
        farmasi: ['#1d7a46', '#ffffff'],
        kopitiam: ['#203a2c', '#f2d9a6'],
        bkt: ['#6e1420', '#f5c542'],
        dobi: ['#2a6fd1', '#ffffff'],
        mainan: ['#ffd34d', '#d6312a'],
        kandar: ['#f0a23c', '#5a1d1a'],
        jahit: ['#f2a0b5', '#5a2a3a'],
        kuih: ['#3fa66a', '#fff8e0'],
        basikal: ['#2e4a72', '#ffd34d'],
        runcit: ['#e0473a', '#ffffff'],
        barber: ['#2e4a72', '#ffffff'],
    };
    function shopTypeOf(name, sp) {
        if (sp)
            return sp.id;
        for (const [w,t] of TYPE_BY_WORD)
            if (name.includes(w))
                return t;
        return 'runcit';
    }
    const FW = 320
      , FH = 250;
    const frontCache = {};
    function frontTex(type) {
        if (frontCache[type])
            return frontCache[type];
        const c = document.createElement('canvas');
        c.width = FW;
        c.height = FH;
        const x = c.getContext('2d');
        const R = (col, a, b, w, h) => {
            x.fillStyle = col;
            x.fillRect(a, b, w, h);
        }
        ;
        const C = (col, a, b, r) => {
            x.fillStyle = col;
            x.beginPath();
            x.arc(a, b, r, 0, Math.PI * 2);
            x.fill();
        }
        ;
        const tiles = (col1, col2, top, bot, s=14) => {
            for (let yy = top; yy < bot; yy += s)
                for (let xx = 0; xx < FW; xx += s)
                    R(((xx + yy) / s) % 2 ? col1 : col2, xx, yy, s - 1, s - 1);
        }
        ;
        const lamp = (a, b, col='#fff6d0') => {
            R('#3a3330', a - 1, 0, 2, b);
            C(col, a, b + 6, 9);
            x.fillStyle = 'rgba(255,240,190,.18)';
            x.beginPath();
            x.moveTo(a - 9, b + 6);
            x.lineTo(a - 40, FH - 30);
            x.lineTo(a + 40, FH - 30);
            x.lineTo(a + 9, b + 6);
            x.fill();
        }
        ;
        const glass = () => {
            x.fillStyle = 'rgba(200,230,250,.16)';
            x.fillRect(0, 0, FW, FH);
            x.fillStyle = 'rgba(255,255,255,.22)';
            for (const g0 of [30, 190]) {
                x.beginPath();
                x.moveTo(g0, FH);
                x.lineTo(g0 + 40, FH);
                x.lineTo(g0 + 110, 0);
                x.lineTo(g0 + 70, 0);
                x.fill();
            }
        }
        ;
        const frame = (col, cols=[0, FW / 2, FW]) => {
            R(col, 0, 0, FW, 8);
            R(col, 0, FH - 12, FW, 12);
            for (const cx of cols)
                R(col, Math.min(FW - 6, Math.max(0, cx - 3)), 0, 6, FH);
        }
        ;
        const shutterTop = (h=40) => {
            R('#c9ced6', 0, 0, FW, h);
            x.fillStyle = 'rgba(0,0,0,.14)';
            for (let yy = 4; yy < h; yy += 6)
                x.fillRect(0, yy, FW, 2);
        }
        ;
        const shelves = (cols, top=70, rows=3, gap=40, wood='#8a5a35', from=20, to=FW - 20) => {
            for (let r = 0; r < rows; r++) {
                R(wood, from, top + 22 + r * gap, to - from, 5);
                for (let i = 0; from + 4 + i * 17 < to - 10; i++)
                    R(cols[(i + r * 2) % cols.length], from + 4 + i * 17, top + 2 + r * gap + (i % 3), 12, 20 - (i % 3));
            }
        }
        ;
        const counter = (col, top, a=30, b=FW - 30, topCol='#f4efe6') => {
            R(col, a, top, b - a, FH - 12 - top);
            R(topCol, a - 6, top - 6, b - a + 12, 8);
        }
        ;
        const T = {
            runcit() {
                R('#f3ead8', 0, 0, FW, FH);
                shutterTop();
                shelves(['#ffd34d', '#e0473a', '#3fa66a', '#f2a0b5', '#7fc8f0', '#ffffff', '#f0a23c'], 56, 4, 38);
                R('#7a5a35', 110, 200, 100, 40);
                R('#e8e2d4', 104, 194, 112, 8);
                // till counter
                R('#3a3330', 140, 176, 34, 18);
                R('#9be37a', 144, 180, 26, 10);
                for (let i = 0; i < 5; i++)
                    R(['#e0473a', '#ffd34d', '#3d7fd1'][i % 3], 20 + i * 14, 210, 10, 28);
                // gas tongs / drums
            },
            barber() {
                R('#cfe6f2', 0, 0, FW, FH);
                tiles('#f4f6f8', '#2b2f36', 190, FH, 12);
                for (const mx of [30, 170]) {
                    R('#d9b37a', mx - 6, 34, 132, 104);
                    R('#e8f3fa', mx, 40, 120, 92);
                    x.fillStyle = 'rgba(255,255,255,.6)';
                    x.fillRect(mx + 14, 44, 18, 84);
                    R('#fff', mx, 140, 120, 10);
                }
                for (const cx of [90, 230]) {
                    R('#b3121b', cx - 26, 140, 52, 46);
                    R('#8a0d14', cx - 30, 120, 60, 26);
                    R('#c9ced6', cx - 6, 186, 12, 30);
                    R('#9aa3ad', cx - 26, 214, 52, 8);
                }
                for (let i = 0; i < 6; i++)
                    C(['#3d7fd1', '#e0473a', '#ffd34d', '#ffffff'][i % 4], 50 + i * 40, 152, 4);
                // bottles on ledge
                glass();
                frame('#2b2f36');
            },
            klinik() {
                R('#ffffff', 0, 0, FW, FH);
                R('#e8f3ee', 0, 0, FW, 60);
                R('#dbe6ec', 20, 70, FW - 40, 130);
                // frosted glass
                R('#1d7a46', 20, 120, FW - 40, 18);
                x.fillStyle = '#fff';
                x.font = '700 14px Fredoka, sans-serif';
                x.textAlign = 'center';
                x.fillText('KLINIK  •  CLINIC', FW / 2, 134);
                for (const cx of [70, 250]) {
                    R('#d6312a', cx - 6, 76, 12, 36);
                    R('#d6312a', cx - 18, 88, 36, 12);
                }
                R('#cfe8f5', 130, 140, 60, 98);
                R('#9aa3ad', 158, 140, 4, 98);
                // sliding door
                R('#ffffff', 132, 180, 56, 6);
                frame('#c9d2dc', [0, 130, 190, FW]);
            },
            farmasi() {
                R('#ffffff', 0, 0, FW, FH);
                for (let i = 0; i < 6; i++)
                    lamp(30 + i * 52, 6, '#ffffff');
                shelves(['#2f7dd1', '#ffffff', '#3fa66a', '#ffd34d', '#e0473a', '#cfe6f2'], 40, 4, 38, '#c9d2dc');
                counter('#1d7a46', 196, 90, 230, '#ffffff');
                R('#ffffff', 146, 206, 28, 8);
                R('#ffffff', 156, 196, 8, 28);
                glass();
                frame('#c9d2dc');
            },
            dobi() {
                R('#e8f3fa', 0, 0, FW, FH);
                tiles('#ffffff', '#cfe6f2', 200, FH, 16);
                R('#2a6fd1', 0, 0, FW, 24);
                for (let r = 0; r < 2; r++)
                    for (let i = 0; i < 5; i++) {
                        const mx = 18 + i * 60
                          , my = 40 + r * 78;
                        R('#f4f6f8', mx, my, 52, 70);
                        R('#c9d2dc', mx, my, 52, 12);
                        C('#5a6878', mx + 26, my + 42, 20);
                        C('#8fc3e8', mx + 26, my + 42, 14);
                        x.fillStyle = 'rgba(255,255,255,.7)';
                        x.beginPath();
                        x.arc(mx + 22, my + 37, 5, 0, 7);
                        x.fill();
                        C(i % 2 ? '#3fa66a' : '#e0473a', mx + 44, my + 6, 2.5);
                    }
                R('#ffd34d', 40, 206, 90, 10);
                R('#f2a0b5', 200, 210, 70, 30);
                // folding table + laundry basket
                glass();
                frame('#2a6fd1');
            },
            emas() {
                R('#fff8e8', 0, 0, FW, FH);
                R('#b3121b', 0, 20, FW, 70);
                // red feature wall
                x.fillStyle = '#f5c542';
                x.font = '700 46px "Noto Sans SC", "PingFang SC", sans-serif';
                x.textAlign = 'center';
                x.fillText('金', FW / 2, 72);
                for (const px of [60, 260]) {
                    x.strokeStyle = '#f5c542';
                    x.lineWidth = 3;
                    x.beginPath();
                    x.arc(px, 55, 22, 0, 7);
                    x.stroke();
                }
                for (let i = 0; i < 7; i++)
                    lamp(20 + i * 46, 2, '#ffffff');
                for (const [a,b] of [[16, 150], [170, 304]]) {
                    R('#e8e2d4', a, 160, b - a, 78);
                    R('#cfe8f5', a, 120, b - a, 40);
                    R('#b88a2a', a, 156, b - a, 4);
                    for (let i = 0; a + 10 + i * 14 < b - 6; i++) {
                        x.strokeStyle = '#f5c542';
                        x.lineWidth = 2.5;
                        x.beginPath();
                        x.arc(a + 14 + i * 14, 140, 6, 0, Math.PI * 2);
                        x.stroke();
                        C('#ffd34d', a + 14 + i * 14, 132, 2);
                    }
                    x.fillStyle = 'rgba(255,255,255,.5)';
                    x.fillRect(a + 4, 122, 10, 34);
                }
                // collapsible steel grille pushed to the sides
                x.strokeStyle = '#8b939e';
                x.lineWidth = 2;
                for (const s of [0, FW - 34])
                    for (let k = 0; k < 5; k++) {
                        x.beginPath();
                        x.moveTo(s + k * 7, 0);
                        x.lineTo(s + k * 7, FH);
                        x.stroke();
                    }
                for (const s of [0, FW - 34])
                    for (let yy = 10; yy < FH; yy += 22) {
                        x.beginPath();
                        x.moveTo(s, yy);
                        x.lineTo(s + 28, yy + 11);
                        x.moveTo(s + 28, yy);
                        x.lineTo(s, yy + 11);
                        x.stroke();
                    }
            },
            kopitiam() {
                R('#3a2a20', 0, 0, FW, FH);
                R('#f1e6cc', 0, 0, FW, 120);
                tiles('#2f7d5a', '#e8f0e4', 120, FH, 12);
                // ceiling fans
                for (const fx of [90, 230]) {
                    R('#3a3330', fx - 1, 0, 2, 22);
                    x.fillStyle = '#5a4a3a';
                    x.fillRect(fx - 34, 22, 68, 4);
                    C('#3a3330', fx, 24, 5);
                }
                // menu board
                R('#1f2a22', 120, 32, 170, 64);
                x.fillStyle = '#f2d9a6';
                x.font = '700 13px Fredoka, sans-serif';
                x.textAlign = 'left';
                ['KOPI O  1.80', 'TEH TARIK  2.20', 'ROTI BAKAR  3.00', 'TELUR SEPARUH  2.50'].forEach( (s, i) => x.fillText(s, 130, 50 + i * 14));
                // drinks stall with glass jars
                R('#8a5a35', 10, 150, 100, 88);
                R('#e8e2d4', 6, 144, 108, 8);
                for (let i = 0; i < 4; i++) {
                    R('rgba(220,240,250,.8)', 16 + i * 24, 120, 18, 24);
                    R(['#f0a23c', '#e0473a', '#ffd34d', '#8a5a35'][i], 18 + i * 24, 128, 14, 14);
                }
                // marble tables + wooden chairs inside
                for (const tx of [170, 260]) {
                    x.fillStyle = '#f4f6f8';
                    x.beginPath();
                    x.ellipse(tx, 186, 32, 8, 0, 0, 7);
                    x.fill();
                    R('#2b2f36', tx - 3, 190, 6, 40);
                    R('#2b2f36', tx - 16, 228, 32, 4);
                    for (const s of [-1, 1]) {
                        R('#6b4428', tx + s * 40 - 9, 176, 18, 4);
                        R('#6b4428', tx + s * 40 - 9, 200, 18, 5);
                        R('#6b4428', tx + s * 40 - 8, 200, 3, 34);
                        R('#6b4428', tx + s * 40 + 5, 176, 3, 58);
                    }
                }
                // folding timber doors folded back
                for (const s of [0, FW - 22]) {
                    R('#6b4428', s, 0, 22, FH);
                    x.fillStyle = 'rgba(0,0,0,.25)';
                    x.fillRect(s + 10, 0, 2, FH);
                }
            },
            kandar() {
                R('#fff3dd', 0, 0, FW, FH);
                R('#f0a23c', 0, 0, FW, 26);
                for (let i = 0; i < 4; i++) {
                    R('#ffffff', 20 + i * 74, 34, 66, 48);
                    R(['#c2603a', '#ffd34d', '#3fa66a', '#e0473a'][i], 26 + i * 74, 40, 54, 30);
                }
                // photo menu lightbox
                R('#c9ced6', 10, 150, FW - 20, 88);
                R('#e8eef2', 10, 112, FW - 20, 40);
                // steel counter + glass sneeze guard
                for (let i = 0; i < 9; i++) {
                    x.fillStyle = ['#b8501f', '#e09b2a', '#7a3a1a', '#d6312a', '#f4e6c4', '#3fa66a'][i % 6];
                    x.beginPath();
                    x.ellipse(32 + i * 32, 146, 13, 5, 0, 0, 7);
                    x.fill();
                }
                R('#3a3330', 200, 92, 60, 20);
                // rice pot
                glass();
            },
            basikal() {
                R('#e9e4da', 0, 0, FW, FH);
                shutterTop(30);
                const bike = (bx, by, col) => {
                    x.strokeStyle = '#2b2f36';
                    x.lineWidth = 4;
                    for (const o of [0, 56]) {
                        x.beginPath();
                        x.arc(bx + o, by, 20, 0, 7);
                        x.stroke();
                    }
                    x.strokeStyle = col;
                    x.lineWidth = 5;
                    x.beginPath();
                    x.moveTo(bx, by);
                    x.lineTo(bx + 22, by - 26);
                    x.lineTo(bx + 46, by - 26);
                    x.lineTo(bx + 56, by);
                    x.moveTo(bx + 22, by - 26);
                    x.lineTo(bx + 28, by);
                    x.lineTo(bx, by);
                    x.stroke();
                }
                ;
                bike(30, 90, '#e0473a');
                bike(180, 90, '#3d7fd1');
                bike(40, 200, '#3fa66a');
                bike(190, 200, '#ffd34d');
                for (let i = 0; i < 6; i++) {
                    x.strokeStyle = '#3a3330';
                    x.lineWidth = 3;
                    x.beginPath();
                    x.arc(150, 70 + i * 22, 12, 0, 7);
                    x.stroke();
                }
            },
            kuih() {
                R('#fff8e0', 0, 0, FW, FH);
                R('#3fa66a', 0, 0, FW, 20);
                R('#c9d2dc', 20, 60, FW - 40, 176);
                R('#eef6fa', 26, 66, FW - 52, 164);
                const k = [['#3fa66a', '#ffffff'], ['#e0473a', '#ffffff'], ['#8a5a35', '#ffd34d'], ['#f2a0b5', '#3fa66a'], ['#6c4ab0', '#ffffff'], ['#ffd34d', '#f0a23c']];
                for (let r = 0; r < 3; r++) {
                    R('#c9d2dc', 26, 116 + r * 54, FW - 52, 4);
                    for (let i = 0; i < 9; i++) {
                        const [a,b] = k[(i + r) % 6];
                        R(a, 36 + i * 30, 92 + r * 54, 22, 10);
                        R(b, 36 + i * 30, 102 + r * 54, 22, 6);
                        R(a, 36 + i * 30, 108 + r * 54, 22, 6);
                    }
                }
                glass();
            },
            mainan() {
                R('#fff3dd', 0, 0, FW, FH);
                for (let i = 0; i < 7; i++) {
                    C(['#e0473a', '#ffd34d', '#3d7fd1', '#3fa66a', '#f2a0b5'][i % 5], 30 + i * 44, 30 + (i % 2) * 12, 14);
                    R('#c9ced6', 29 + i * 44, 44, 1, 30);
                }
                shelves(['#e0473a', '#3d7fd1', '#ffd34d', '#3fa66a', '#f2a0b5', '#6c4ab0'], 80, 3, 50, '#f0a23c');
                glass();
                frame('#ffd34d');
            },
            jahit() {
                R('#fff0f3', 0, 0, FW, FH);
                for (let i = 0; i < 14; i++)
                    R(['#e0473a', '#3d7fd1', '#ffd34d', '#3fa66a', '#f2a0b5', '#6c4ab0', '#f0a23c'][i % 7], 14 + i * 21, 30, 16, 110);
                // fabric bolts
                R('#8a5a35', 150, 176, 150, 60);
                R('#2b2f36', 190, 150, 60, 26);
                R('#2b2f36', 236, 140, 14, 36);
                // sewing machine
                x.fillStyle = '#f4e6c4';
                x.beginPath();
                x.moveTo(60, 120);
                x.lineTo(40, 238);
                x.lineTo(110, 238);
                x.lineTo(90, 120);
                x.fill();
                C('#f4e6c4', 75, 110, 14);
                // dress form
                glass();
            },
            bkt() {
                R('#3a2418', 0, 0, FW, FH);
                R('#6e1420', 0, 0, FW, 34);
                for (let i = 0; i < 5; i++) {
                    C('#d6312a', 34 + i * 64, 56, 16);
                    R('#f5c542', 30 + i * 64, 38, 8, 4);
                    R('#f5c542', 32 + i * 64, 72, 4, 10);
                }
                for (const tx of [80, 230]) {
                    R('#8a5a35', tx - 50, 170, 100, 8);
                    R('#5a3a24', tx - 44, 178, 8, 60);
                    R('#5a3a24', tx + 36, 178, 8, 60);
                    for (const s of [-24, 4]) {
                        x.fillStyle = '#7a3a1a';
                        x.beginPath();
                        x.ellipse(tx + s + 10, 164, 14, 9, 0, 0, 7);
                        x.fill();
                        R('#5a2a14', tx + s, 152, 20, 6);
                    }
                }
                R('#d8c29b', 140, 100, 40, 60);
                R('#b3121b', 146, 106, 28, 48);
            },
            clothes() {
                R('#fff0f5', 0, 0, FW, FH);
                for (let i = 0; i < 5; i++)
                    lamp(32 + i * 64, 4, '#fff6e8');
                R('#c9a26a', 20, 40, FW - 40, 4);
                // rail
                for (let i = 0; i < 12; i++) {
                    const col = ['#e0473a', '#3fa66a', '#f2a0b5', '#3d7fd1', '#ffd34d', '#6c4ab0'][i % 6];
                    R(col, 26 + i * 23, 46, 18, 70);
                    R(U.shade(col, 0.8), 26 + i * 23, 46, 18, 6);
                }
                // mannequins in baju kurung + tudung in the window
                for (const [mx,col,tud] of [[80, '#2f8f83', '#f2d9a6'], [160, '#b3121b', '#ffffff'], [240, '#6c4ab0', '#f2a0b5']]) {
                    C(tud, mx, 132, 12);
                    x.fillStyle = tud;
                    x.beginPath();
                    x.moveTo(mx - 16, 140);
                    x.lineTo(mx + 16, 140);
                    x.lineTo(mx + 12, 156);
                    x.lineTo(mx - 12, 156);
                    x.fill();
                    x.fillStyle = col;
                    x.beginPath();
                    x.moveTo(mx - 14, 150);
                    x.lineTo(mx + 14, 150);
                    x.lineTo(mx + 22, 236);
                    x.lineTo(mx - 22, 236);
                    x.fill();
                    x.fillStyle = 'rgba(255,215,90,.7)';
                    for (let k = 0; k < 4; k++)
                        x.fillRect(mx - 16 + k * 8, 210, 4, 4);
                    R('#c9ced6', mx - 14, 236, 28, 4);
                }
                glass();
                frame('#d0688a');
            },
            furniture() {
                R('#f4e6d0', 0, 0, FW, FH);
                R('#c9a26a', 0, 200, FW, FH - 200);
                for (let i = 0; i < 4; i++)
                    lamp(40 + i * 80, 4, '#ffe8b0');
                R('#3d6e8a', 30, 150, 150, 50);
                R('#2f5a72', 30, 120, 150, 36);
                R('#2f5a72', 22, 140, 18, 60);
                R('#2f5a72', 170, 140, 18, 60);
                // sofa
                R('#f2a0b5', 60, 130, 30, 22);
                R('#ffd34d', 120, 130, 30, 22);
                R('#8a5a35', 70, 210, 80, 8);
                R('#6b4428', 76, 218, 6, 22);
                R('#6b4428', 138, 218, 6, 22);
                // coffee table
                R('#d8c29b', 220, 60, 70, 50);
                R('#86bcd6', 226, 66, 58, 38);
                // wall art
                R('#3a3330', 254, 130, 4, 100);
                x.fillStyle = '#fff2c4';
                x.beginPath();
                x.moveTo(240, 132);
                x.lineTo(272, 132);
                x.lineTo(264, 112);
                x.lineTo(248, 112);
                x.fill();
                // floor lamp
                R('#8a5a35', 210, 150, 90, 60);
                R('#a0693e', 214, 156, 40, 50);
                R('#a0693e', 258, 156, 40, 50);
                // cabinet
                glass();
                frame('#5a3a24');
            },
            club() {
                // black facade, neon pink/blue outlines, a red velvet rope and a doorway glowing purple
                R('#120a1f', 0, 0, FW, FH);
                for (let i = 0; i < 12; i++)
                    R(i % 2 ? '#1d1030' : '#160c26', i * 27, 0, 27, FH);
                x.strokeStyle = '#ff4fd8';
                x.lineWidth = 5;
                x.strokeRect(14, 14, FW - 28, FH - 30);
                x.strokeStyle = '#3df0ff';
                x.lineWidth = 3;
                x.strokeRect(24, 24, FW - 48, FH - 50);
                R('#4a1d78', FW / 2 - 46, 70, 92, FH - 86);
                R('#ff4fd8', FW / 2 - 46, 70, 92, 4);
                x.fillStyle = 'rgba(255,79,216,.25)';
                x.fillRect(FW / 2 - 70, 60, 140, FH - 70);
                x.font = '700 22px Fredoka, sans-serif';
                x.textAlign = 'center';
                x.fillStyle = '#3df0ff';
                x.fillText('OPEN 6PM · 4AM', FW / 2, 52);
                // (the club's real hours: js/game.js CLUB_OPEN)
                x.fillStyle = '#ffd34d';
                x.font = '700 15px Fredoka, sans-serif';
                x.fillText('LADIES NIGHT WED', 70, 120);
                x.fillText('DJ LIVE FRI·SAT', FW - 70, 120);
                for (const px of [FW / 2 - 70, FW / 2 + 70]) {
                    R('#d7b46a', px - 3, 170, 6, 60);
                    C('#d7b46a', px, 168, 6);
                }
                x.strokeStyle = '#b3121b';
                x.lineWidth = 6;
                x.beginPath();
                x.moveTo(FW / 2 - 70, 180);
                x.quadraticCurveTo(FW / 2, 205, FW / 2 + 70, 180);
                x.stroke();
            },
            joya() {
                // bright supermarket: produce in wooden crates at the front, aisles of colourful shelves, red cart logo, chillers glowing at the back
                R('#fbfbf7', 0, 0, FW, FH);
                R('#07864a', 0, 0, FW, 22);
                R('#ec2028', 0, 22, FW, 4);
                for (let i = 0; i < 4; i++) {
                    const sx = 18 + i * 76;
                    R('#dfe7ea', sx, 34, 62, 104);
                    for (let r = 0; r < 4; r++) {
                        R('#9aa3ad', sx, 56 + r * 24, 62, 3);
                        for (let k = 0; k < 7; k++)
                            R(['#ec2028', '#ffd34d', '#3d7fd1', '#3fa66a', '#f08a3c', '#ffffff', '#8e6cc7'][(k + r + i) % 7], sx + 3 + k * 8.5, 40 + r * 24, 7, 15);
                    }
                }
                R('rgba(160,220,255,.6)', 0, 30, 14, 110);
                R('rgba(160,220,255,.6)', FW - 14, 30, 14, 110);
                for (let i = 0; i < 6; i++) {
                    const cx = 26 + i * 50;
                    R('#b07a42', cx - 22, 172, 44, 34);
                    R('#8a5a2c', cx - 22, 186, 44, 3);
                    for (let k = 0; k < 5; k++)
                        C(['#ec2028', '#9bd13a', '#ffd34d', '#f08a3c', '#3fa66a', '#8e3a8a'][i], cx - 16 + k * 8, 168 - (k % 2) * 4, 6);
                }
                x.strokeStyle = '#ec2028';
                x.lineWidth = 5;
                x.beginPath();
                x.moveTo(FW / 2 - 26, 146);
                x.lineTo(FW / 2 - 18, 156);
                x.lineTo(FW / 2 + 22, 156);
                x.lineTo(FW / 2 + 28, 140);
                x.lineTo(FW / 2 - 22, 140);
                x.stroke();
                C('#ec2028', FW / 2 - 12, 162, 4);
                C('#ec2028', FW / 2 + 16, 162, 4);
                glass();
                frame('#07864a', [0, FW / 2, FW]);
            },
            tealuv() {
                // modern white + light timber, back-lit purple menu wall, white counter with purple front
                R('#fbf8f4', 0, 0, FW, FH);
                for (let i = 0; i < 16; i++)
                    R(i % 2 ? '#e8d4b8' : '#dcc4a2', i * 20, 0, 20, 30);
                for (let i = 0; i < 3; i++) {
                    R('#5f259f', 34 + i * 88, 40, 76, 62);
                    R('#ffffff', 40 + i * 88, 46, 64, 50);
                    for (let k = 0; k < 2; k++) {
                        const cx = 56 + i * 88 + k * 30;
                        R('rgba(140,200,240,.5)', cx - 9, 54, 18, 34);
                        R(['#c49a6c', '#7a3a8a', '#f0a23c', '#3fa66a', '#e0473a', '#ffd34d'][i * 2 + k], cx - 8, 64, 16, 22);
                        R('#5f259f', cx - 10, 52, 20, 4);
                        for (let b = 0; b < 3; b++)
                            C('#3a2418', cx - 4 + b * 4, 82, 2);
                    }
                }
                for (let i = 0; i < 4; i++) {
                    R('#3a3330', 50 + i * 74, 0, 2, 110);
                    C('#fff2c4', 51 + i * 74, 116, 8);
                }
                counter('#5f259f', 168, 24, FW - 24, '#ffffff');
                C('#ffffff', FW / 2, 204, 18);
                x.fillStyle = '#5f259f';
                x.font = '700 20px Fredoka, sans-serif';
                x.textAlign = 'center';
                x.fillText('t', FW / 2, 211);
                for (let i = 0; i < 5; i++) {
                    R('rgba(200,230,250,.9)', 40 + i * 20, 148, 12, 16);
                    R('#c49a6c', 41 + i * 20, 154, 10, 10);
                }
                R('#2b2f36', 240, 140, 40, 22);
                R('#9be37a', 244, 144, 32, 12);
                // POS
                glass();
                frame('#1f1f24', [0, 110, 210, FW]);
            },
            boostz() {
                // bright juice bar: magenta + lime, fruit wall, blenders on counter
                R('#fff7e6', 0, 0, FW, FH);
                R('#e5007d', 0, 0, FW, 26);
                R('#9bd13a', 0, 26, FW, 8);
                for (let i = 0; i < 4; i++) {
                    const mx = 20 + i * 74;
                    R('#ffffff', mx, 44, 66, 66);
                    R(['#e5007d', '#f0a23c', '#9bd13a', '#ff5a5a'][i], mx + 4, 48, 58, 30);
                    R('rgba(255,255,255,.9)', mx + 24, 54, 18, 40);
                    R(['#ff5a8a', '#ffb02e', '#a6d94a', '#c43a6a'][i], mx + 25, 62, 16, 30);
                    x.fillStyle = '#9bd13a';
                    x.fillRect(mx + 31, 48, 3, 10);
                }
                for (let i = 0; i < 9; i++)
                    C(['#f0a23c', '#e0473a', '#ffd34d', '#9bd13a'][i % 4], 24 + i * 34, 128, 11);
                // fruit
                counter('#9bd13a', 168, 18, FW - 18, '#ffffff');
                for (let i = 0; i < 5; i++) {
                    R('#2b2f36', 40 + i * 56, 150, 22, 10);
                    R('rgba(220,240,250,.85)', 42 + i * 56, 124, 18, 26);
                    R(['#ff5a8a', '#ffb02e', '#a6d94a', '#c43a6a', '#ffd34d'][i], 43 + i * 56, 136, 16, 14);
                }
                x.fillStyle = '#e5007d';
                for (let i = 0; i < 6; i++) {
                    x.beginPath();
                    x.arc(30 + i * 52, 210, 10, 0, Math.PI);
                    x.fill();
                }
                glass();
                frame('#e5007d', [0, FW / 2, FW]);
            },
            chagii() {
                // ivory tea-house: dark timber slats, moon-gate window, minimal counter, warm pendants
                R('#f6efe2', 0, 0, FW, FH);
                x.fillStyle = '#3a2418';
                x.beginPath();
                x.arc(FW / 2, 108, 74, 0, Math.PI * 2);
                x.fill();
                x.fillStyle = '#f2d9a6';
                x.beginPath();
                x.arc(FW / 2, 108, 66, 0, Math.PI * 2);
                x.fill();
                x.fillStyle = '#7a1f2b';
                x.font = '700 30px "Noto Serif SC", serif';
                x.textAlign = 'center';
                x.fillText('茶', FW / 2, 120);
                for (let i = 0; i < 9; i++) {
                    R('#4a2e1e', 8 + i * 10, 0, 5, 168);
                    R('#4a2e1e', FW - 96 + i * 10, 0, 5, 168);
                }
                // timber slats
                for (const px of [100, 220]) {
                    R('#3a3330', px, 0, 1, 40);
                    x.fillStyle = '#f2d9a6';
                    x.beginPath();
                    x.moveTo(px - 12, 52);
                    x.lineTo(px + 12, 52);
                    x.lineTo(px + 6, 40);
                    x.lineTo(px - 6, 40);
                    x.fill();
                    x.fillStyle = 'rgba(255,230,170,.2)';
                    x.beginPath();
                    x.moveTo(px - 12, 52);
                    x.lineTo(px - 46, 200);
                    x.lineTo(px + 46, 200);
                    x.lineTo(px + 12, 52);
                    x.fill();
                }
                counter('#3a2418', 186, 30, FW - 30, '#efe4cf');
                for (let i = 0; i < 6; i++) {
                    R('rgba(240,240,240,.95)', 70 + i * 32, 164, 14, 22);
                    R(['#f4e6c4', '#d8b98a', '#c49a6c'][i % 3], 71 + i * 32, 172, 12, 14);
                    R('#7a1f2b', 70 + i * 32, 168, 14, 3);
                }
                glass();
                frame('#2b1d14', [0, FW / 2, FW]);
            },
        };
        if (type === 'speedmart')
            T.runcit();
        else if (type === 'shoes') {
            R('#f4efe6', 0, 0, FW, FH);
            shelves(['#e0473a', '#ffffff', '#2c2620', '#ffd34d', '#8a5a35'], 40, 4, 44, '#5a3a22');
            R('#8a5a35', 120, 200, 80, 40);
            R('#f4efe6', 114, 194, 92, 8);
        } else
            (T[type] || T.runcit)();
        const t = U.lean(new THREE.CanvasTexture(c));
        return (frontCache[type] = t);
    }
    const frontMatCache = {};
    const frontMat = type => frontMatCache[type] || (frontMatCache[type] = new THREE.MeshBasicMaterial({
        map: frontTex(type),
        color: '#f2f2f2'
    }));

    // Street props in the five-foot way, local to the shop unit (front of unit faces +z)
    function shopProps(row, type, cx, y0, D, GF, sp, place) {
        const fz = D / 2 - 1.2;
        // between shop glass and the arcade pillars
        const marble = U.M('#f4f6f8')
          , iron = U.M('#2b2f36')
          , wood = U.M('#6b4428');
        const table = (tx, tz) => {
            U.mesh(U.cylGeo(0.42, 0.42, 0.06, 16), marble, tx, y0 + 0.74, tz, row);
            U.mesh(U.cylGeo(0.05, 0.07, 0.7, 6), iron, tx, y0 + 0.37, tz, row);
            U.mesh(U.cylGeo(0.25, 0.25, 0.04, 10), iron, tx, y0 + 0.02, tz, row);
            for (const s of [-1, 1]) {
                U.mesh(U.cylGeo(0.17, 0.17, 0.05, 10), U.M(s > 0 ? '#e0473a' : '#3d7fd1'), tx + s * 0.62, y0 + 0.45, tz, row);
                U.mesh(U.cylGeo(0.12, 0.14, 0.43, 8), U.M(s > 0 ? '#e0473a' : '#3d7fd1'), tx + s * 0.62, y0 + 0.22, tz, row);
            }
            place(tx, tz, 0.55);
            for (const side of [-1, 1])
                place(tx + side * 0.62, tz, 0.18);
        }
        ;
        const bladeSign = (bg, fg, glyph) => {
            // vertical sign sticking out from the upper floor, readable from along the street
            const bx = cx + 2.1
              , by = y0 + GF + 1.6
              , bz = D / 2 + 0.55;
            U.mesh(new THREE.BoxGeometry(0.12,0.12,0.9), iron, bx, by + 1.0, bz - 0.2, row);
            const s = U.signMesh(glyph, bg, fg, 0.9, 1.8, row, bx + 0.035, by, bz, Math.PI / 2);
            s.userData.noBatch = true;
            const s2 = U.signMesh(glyph, bg, fg, 0.9, 1.8, row, bx - 0.035, by, bz, -Math.PI / 2);
            s2.userData.noBatch = true;
        }
        ;
        const crossBox = (col) => {
            // pharmacy / clinic cross lightbox
            const bx = cx + 2.1
              , by = y0 + GF + 1.6
              , bz = D / 2 + 0.55;
            U.mesh(new THREE.BoxGeometry(0.12,0.12,0.7), iron, bx, by, bz - 0.35, row);
            const m = new THREE.MeshBasicMaterial({
                color: col
            });
            U.mesh(new THREE.BoxGeometry(0.25,0.9,0.3), m, bx, by, bz + 0.1, row);
            U.mesh(new THREE.BoxGeometry(0.25,0.3,0.9), m, bx, by, bz + 0.1, row);
        }
        ;
        const standee = (col, tx) => {
            // A-frame menu board
            const g = new THREE.Group();
            g.position.set(tx, y0, fz + 0.3);
            row.add(g);
            for (const s of [-1, 1]) {
                const b = U.mesh(new THREE.BoxGeometry(0.6,0.95,0.04), U.M(col), 0, 0.46, s * 0.16, g);
                b.rotation.x = -s * 0.28;
            }
            const f = U.mesh(new THREE.BoxGeometry(0.48,0.6,0.02), U.M('#fffaf0'), 0, 0.52, 0.2, g);
            f.rotation.x = -0.28;
        }
        ;
        const plant = (tx, tz, pot='#e8e2d4') => {
            // Tuck pots against the glazing and away from the arcade pillars:
            // the old positions left narrow gaps on both sides of each plant.
            tx = cx + Math.sign(tx - cx) * 1.1;
            tz = D / 2 - 2.2 + 0.43;
            U.mesh(U.cylGeo(0.26, 0.2, 0.5, 10), U.M(pot), tx, y0 + 0.25, tz, row);
            U.mesh(U.sphereGeo(0.42, 8), U.M('#3f8a4a'), tx, y0 + 0.8, tz, row);
            U.mesh(U.sphereGeo(0.3, 8), U.M('#58ad62'), tx + 0.12, y0 + 1.12, tz - 0.06, row);
            place(tx, tz, 0.43);
        }
        ;
        const crate = (tx, tz, col, h=0.35) => U.mesh(new THREE.BoxGeometry(0.6,h,0.45), U.M(col), tx, y0 + h / 2, tz, row);
        const glassFront = (frameCol) => {
            // real glazing with mullions over the painted interior
            const gm = new THREE.MeshBasicMaterial({
                color: '#d6ecf7',
                transparent: true,
                opacity: 0.16,
                depthWrite: false
            });
            const pane = U.mesh(new THREE.PlaneGeometry(UW_ - 0.4,GF - 0.25), gm, cx, y0 + (GF - 0.25) / 2, D / 2 - 2.2 + 0.06, row);
            pane.userData.noBatch = true;
            pane.castShadow = false;
            const fm = U.M(frameCol);
            for (const mx of [-2.25, 0, 2.25])
                U.mesh(new THREE.BoxGeometry(0.08,GF - 0.25,0.08), fm, cx + mx, y0 + (GF - 0.25) / 2, D / 2 - 2.15, row);
            U.mesh(new THREE.BoxGeometry(UW_ - 0.4,0.1,0.1), fm, cx, y0 + GF - 0.3, D / 2 - 2.15, row);
            U.mesh(new THREE.BoxGeometry(UW_ - 0.4,0.14,0.12), fm, cx, y0 + 0.07, D / 2 - 2.15, row);
        }
        ;
        switch (type) {
        case 'kopitiam':
        case 'kandar':
            table(cx - 1.2, fz);
            table(cx + 1.2, fz);
            break;
        case 'bkt':
            table(cx - 1.2, fz);
            for (const lx of [-1.5, 0, 1.5]) {
                U.mesh(U.sphereGeo(0.24, 10), new THREE.MeshBasicMaterial({
                    color: '#e0302a'
                }), cx + lx, y0 + GF - 0.9, D / 2 - 0.9, row);
                U.mesh(U.cylGeo(0.1, 0.1, 0.06, 8), U.M('#f5c542'), cx + lx, y0 + GF - 0.64, D / 2 - 0.9, row);
            }
            break;
        case 'runcit':
            crate(cx - 1.6, fz, '#3d7fd1');
            crate(cx - 1.6, fz, '#3d7fd1');
            crate(cx - 1.6, fz + 0.0, '#ffd34d', 0.7);
            crate(cx - 0.9, fz, '#e0473a');
            U.mesh(U.cylGeo(0.18, 0.18, 0.65, 10), U.M('#e0473a'), cx + 1.6, y0 + 0.33, fz, row);
            place(cx - 1.3, fz, 0.6);
            place(cx + 1.6, fz, 0.18);
            break;
        case 'emas':
            bladeSign('#b3121b', '#f5c542', '金');
            break;
        case 'klinik':
            crossBox('#e0302a');
            break;
        case 'farmasi':
            crossBox('#20b45a');
            plant(cx - 1.9, fz);
            break;
        case 'dobi':
            for (const lx of [-1.6, -1.0]) {
                U.mesh(new THREE.BoxGeometry(0.45,0.06,0.45), U.M('#e0473a'), cx + lx, y0 + 0.45, fz, row);
                U.mesh(new THREE.BoxGeometry(0.45,0.5,0.05), U.M('#e0473a'), cx + lx, y0 + 0.7, fz - 0.22, row);
            }
            place(cx - 1.3, fz, 0.5);
            break;
        case 'basikal':
            {
                const bg = new THREE.Group();
                bg.position.set(cx + 1.2, y0, fz);
                row.add(bg);
                for (const s of [-0.5, 0.5]) {
                    const w = U.mesh(new THREE.TorusGeometry(0.3,0.04,6,16), iron, s, 0.32, 0, bg);
                }
                const fr = U.mesh(new THREE.BoxGeometry(1.0,0.06,0.06), U.M('#e0473a'), 0, 0.55, 0, bg);
                fr.rotation.z = 0.15;
                U.mesh(new THREE.BoxGeometry(0.3,0.06,0.12), iron, -0.25, 0.75, 0, bg);
                place(cx + 1.2, fz, 0.6);
                break;
            }
        case 'mainan':
            for (const [lx,col] of [[-1.7, '#e0473a'], [-1.4, '#ffd34d'], [-1.1, '#3d7fd1']]) {
                U.mesh(U.sphereGeo(0.2, 10), new THREE.MeshBasicMaterial({
                    color: col
                }), cx + lx, y0 + 2.3 + Math.abs(lx) * 0.1, fz, row);
            }
            break;
        case 'clothes':
            glassFront('#d0688a');
            plant(cx - 2.0, fz, '#f2a0b5');
            plant(cx + 2.0, fz, '#f2a0b5');
            break;
        case 'shoes':
            {
                glassFront('#2c2620');
                const sh = U.M('#e0473a');
                for (let k = 0; k < 3; k++)
                    U.mesh(U.roundedBox(0.32, 0.14, 0.5, 0.05), [sh, U.M('#ffffff'), U.M('#ffd34d')][k], cx - 1.9 + k * 0.4, y0 + 0.95, fz, row);
                U.mesh(new THREE.BoxGeometry(1.3,0.05,0.6), U.M('#8a5a35'), cx - 1.5, y0 + 0.86, fz, row);
                U.mesh(U.cylGeo(0.04, 0.04, 0.86, 6), U.M('#8a5a35'), cx - 1.5, y0 + 0.43, fz, row);
                place(cx - 1.5, fz, 0.5);
                break;
            }
        case 'speedmart':
            {
                glassFront('#e0231c');
                // the big red roundel on the fascia, promo posters on the glass, trolleys and a drink-crate stack on the five-foot way
                U.mesh(U.cylGeo(0.62, 0.62, 0.08, 24), U.M('#e0231c'), cx - 1.6, y0 + GF + 0.4, D / 2 + 0.3, row).rotation.x = Math.PI / 2;
                const r88 = U.signMesh('88', '#e0231c', '#ffffff', 0.9, 0.9, row, cx - 1.6, y0 + GF + 0.4, D / 2 + 0.35);
                r88.userData.noBatch = true;
                for (const [lx,t,bg] of [[-1.4, 'PROMO · RM 1.88', '#ffd34d'], [1.4, 'ICE CREAM · AISKRIM', '#7fc8f0']]) {
                    const ps = U.signMesh(t, bg, '#2c2620', 1.3, 0.7, row, cx + lx, y0 + 2.2, D / 2 - 2.15);
                    ps.userData.noBatch = true;
                }
                for (let k = 0; k < 2; k++) {
                    U.mesh(new THREE.BoxGeometry(0.5,0.5,0.7), U.M('#9aa3ad'), cx + 1.7, y0 + 0.65, fz - 0.2 + k * 0.5, row);
                    for (const [a,b] of [[-0.2, -0.3], [0.2, -0.3], [-0.2, 0.3], [0.2, 0.3]])
                        U.mesh(U.cylGeo(0.06, 0.06, 0.04, 8), U.M('#2b2f36'), cx + 1.7 + a, y0 + 0.08, fz - 0.2 + k * 0.5 + b, row).rotation.z = Math.PI / 2;
                }
                for (let k = 0; k < 3; k++)
                    U.mesh(new THREE.BoxGeometry(0.5,0.3,0.35), U.M(['#e0231c', '#1b5fb6', '#ffd34d'][k]), cx - 1.9, y0 + 0.17 + k * 0.32, fz, row);
                place(cx + 1.7, fz, 0.6);
                place(cx - 1.9, fz, 0.4);
                break;
            }
        case 'furniture':
            {
                glassFront('#5a3a24');
                const a = U.M('#c9a26a');
                U.mesh(U.roundedBox(1.0, 0.45, 0.8, 0.12), a, cx + 1.4, y0 + 0.3, fz, row);
                U.mesh(U.roundedBox(1.0, 0.6, 0.18, 0.08), a, cx + 1.4, y0 + 0.75, fz - 0.35, row);
                place(cx + 1.4, fz, 0.55);
                break;
            }
        case 'barber':
            glassFront('#2b2f36');
            break;
        case 'joya':
            {
                glassFront('#07864a');
                // fruit & veg crates on the five-foot way, plus a stack of red baskets
                const fruit = ['#ec2028', '#9bd13a', '#ffd34d', '#f08a3c'];
                for (let k = 0; k < 3; k++) {
                    const tx = cx - 2.15 + k * 0.6;
                    U.mesh(new THREE.BoxGeometry(0.55,0.32,0.45), U.M('#b07a42'), tx, y0 + 0.5, fz, row);
                    U.mesh(new THREE.BoxGeometry(0.06,0.34,0.06), U.M('#8a5a2c'), tx, y0 + 0.17, fz, row);
                    for (let q = 0; q < 4; q++)
                        U.mesh(U.sphereGeo(0.09, 6), U.M(fruit[k]), tx - 0.15 + (q % 2) * 0.3, y0 + 0.72, fz - 0.1 + Math.floor(q / 2) * 0.2, row);
                }
                for (let k = 0; k < 4; k++)
                    U.mesh(U.roundedBox(0.45, 0.14, 0.32, 0.03), U.M('#ec2028'), cx + 1.9, y0 + 0.08 + k * 0.1, fz, row);
                for (let k = 0; k < 3; k++)
                    place(cx - 2.15 + k * 0.6, fz, 0.32);
                place(cx + 1.9, fz, 0.3);
                break;
            }
        case 'tealuv':
            glassFront('#1f1f24');
            standee('#5f259f', cx + 1.6);
            place(cx + 1.6, fz + 0.3, 0.35);
            break;
        case 'boostz':
            glassFront('#e5007d');
            standee('#9bd13a', cx + 1.6);
            place(cx + 1.6, fz + 0.3, 0.35);
            break;
        case 'chagii':
            glassFront('#2b1d14');
            plant(cx - 1.9, fz, '#3a2418');
            plant(cx + 1.9, fz, '#3a2418');
            break;
        }
    }
    const UW_ = 5;

    // Row of 2-storey shophouses along x (front faces +z before rotation). o: {x,z,len,depth,rot}
    B.shophouseRow = function(g, o, ctx) {
        const {rnd} = ctx
          , y0 = ctx.base;
        const row = new THREE.Group();
        row.position.set(o.x, 0, o.z);
        row.rotation.y = o.rot || 0;
        g.add(row);
        const UW = 5
          , D = o.depth || 12
          , GF = 3.8
          , UF = 3.4;
        const n = Math.max(1, Math.floor(o.len / UW), o.special ? Object.keys(o.special).length : 0)
          , x0 = -n * UW / 2 + UW / 2;
        // a special row always fits all its shops
        const rc0 = Math.cos(o.rot || 0)
          , rs0 = Math.sin(o.rot || 0);
        const rx = (lx, lz) => [o.x + lx * rc0 + lz * rs0, o.z - lx * rs0 + lz * rc0];
        const white = U.M('#fffaf0')
          , tile = U.M(pick(['#c2603a', '#a94f3a', '#b8704a'], rnd));
        for (let i = 0; i < n; i++) {
            const cx = x0 + i * UW
              , wall = pick(pal(), rnd);
            const wallM = U.M(wall);
            U.mesh(new THREE.BoxGeometry(UW,UF,D), wallM, cx, y0 + GF + UF / 2, 0, row);
            // upper floor
            U.mesh(new THREE.BoxGeometry(UW - 0.02,GF,D - 2.2), U.M(U.shade(wall, 0.92)), cx, y0 + GF / 2, -1.1, row);
            // recessed shop
            const up = new THREE.Mesh(new THREE.PlaneGeometry(UW,UF),new THREE.MeshToonMaterial({
                map: shopUpperTex(wall, pick(['#3fa66a', '#3d7fd1', '#8a5a35', '#e0473a', '#1f6f78'], rnd)),
                gradientMap: U.grad
            }));
            up.position.set(cx, y0 + GF + UF / 2, D / 2 + 0.01);
            row.add(up);
            const sp = o.special && o.special[i];
            const SHOP_LIST = MGC.DISTRICT === 'bb' ? SHOPS_BB : SHOPS;
            const name = sp ? sp.sign : SHOP_LIST[shopIdx++ % SHOP_LIST.length];
            const type = shopTypeOf(name, sp);
            const fr = new THREE.Mesh(new THREE.PlaneGeometry(UW - 0.4,GF - 0.2),frontMat(type));
            fr.position.set(cx, y0 + (GF - 0.2) / 2, D / 2 - 2.2 + 0.01);
            row.add(fr);
            const st = SIGN_STYLE[type];
            const sgn = sp ? U.signMesh(name, sp.bg, sp.fg, UW - 0.3, 0.7, row, cx, y0 + GF + 0.4, D / 2 + 0.03) : U.signMesh(name, st ? st[0] : pick(['#e0473a', '#2e4a72', '#2f7d4f', '#ffd34d', '#fffaf0'], rnd), st ? st[1] : '#3d3326', UW - 0.3, 0.7, row, cx, y0 + GF + 0.4, D / 2 + 0.03);
            shopProps(row, type, cx, y0, D, GF, sp, (lx, lz, r) => {
                const [wx,wz] = rx(lx, lz);
                ctx.circle(wx, wz, r, 0);
            }
            );
            // food & drink shops can be entered: a POI at the door, with the way out toward the street
            const EAT = {
                kopitiam: ['bowl', '#203a2c'],
                kandar: ['bowl', '#b8860b'],
                bkt: ['bowl', '#9e2a1f'],
                kuih: ['cup', '#d0688a']
            };
            if (EAT[type] && ctx.poi) {
                const [kx,kz] = rx(cx, D / 2 - 1.1);
                const [ox,oz] = rx(cx, D / 2 + 0.5);
                const id = 'eat_' + type + '_' + (eatN++);
                MGC.EATERY_NAMES = MGC.EATERY_NAMES || {};
                MGC.EATERY_NAMES[id] = name;
                ctx.poi(id, {
                    name,
                    x: kx,
                    z: kz,
                    icon: EAT[type][0],
                    color: EAT[type][1],
                    r: 1.6,
                    out: [ox - kx, oz - kz],
                    eat: type
                });
            }
            // farmasi, toy shop, gold shop, barber and tailor can be entered too (js/interior.js streetShop)
            const STREET = {
                farmasi: ['pill', '#1d9a52'],
                mainan: ['star', '#e0473a'],
                emas: ['ring', '#d4af37'],
                barber: ['scissors', '#2e4a72'],
                jahit: ['needle', '#c2557a']
            };
            // map icons: each kind its own (the map guide routes by icon)
            if (STREET[type] && ctx.poi) {
                const [kx,kz] = rx(cx, D / 2 - 1.1);
                const [ox,oz] = rx(cx, D / 2 + 0.5);
                const id = 'shop_' + type + '_' + (shopN++);
                MGC.SHOP_NAMES = MGC.SHOP_NAMES || {};
                MGC.SHOP_NAMES[id] = name;
                ctx.poi(id, {
                    name,
                    x: kx,
                    z: kz,
                    icon: STREET[type][0],
                    color: STREET[type][1],
                    r: 1.6,
                    out: [ox - kx, oz - kz],
                    streetShop: type
                });
            }
            if (type === 'klinik' && ctx.poi) {
                const [kx,kz] = rx(cx, D / 2 - 1.1);
                const [ox,oz] = rx(cx, D / 2 + 0.5);
                ctx.poi('klinik' + (klinikN++ || ''), {
                    name: 'Klinik Dr. Lim',
                    x: kx,
                    z: kz,
                    icon: 'cross',
                    color: '#1d7a46',
                    r: 1.6,
                    out: [ox - kx, oz - kz]
                });
            }
            if (sp) {
                // brand-coloured shopfront awning so the shop reads from the street
                U.mesh(U.roundedBox(UW - 0.6, 0.12, 1.1, 0.05), U.M(sp.bg), cx, y0 + GF - 0.55, D / 2 - 2.0, row);
                if (sp.pole) {
                    const pole = U.mesh(U.cylGeo(0.12, 0.12, 1.2, 10), U.M('#ffffff'), cx + 1.8, y0 + 2.2, D / 2 - 0.1, row);
                    for (let k = 0; k < 3; k++)
                        U.mesh(U.cylGeo(0.125, 0.125, 0.14, 10), U.M(k % 2 ? '#2e4a72' : '#e0473a'), cx + 1.8, y0 + 1.8 + k * 0.4, D / 2 - 0.1, row);
                }
                const c = Math.cos(o.rot || 0)
                  , s2 = Math.sin(o.rot || 0)
                  , lx = cx
                  , lz = D / 2 - 1.1;
                const ox2 = c * 0 + s2 * 1.6
                  , oz2 = c * 1.6;
                // one step out the door, toward the street
                if (ctx.poi)
                    ctx.poi(sp.id, {
                        name: sp.name,
                        x: o.x + lx * c + lz * s2,
                        z: o.z - lx * s2 + lz * c,
                        icon: sp.icon,
                        color: sp.color || sp.bg,
                        r: 1.6,
                        out: [ox2, oz2]
                    });
            }
            sgn.userData.noBatch = true;
            // five-foot way arch and pillar
            const arch = U.mesh(new THREE.TorusGeometry(2.05,0.16,6,18,Math.PI), white, cx, y0 + GF - 2.3, D / 2 - 0.25, row);
            arch.scale.y = 1.05;
            U.mesh(new THREE.BoxGeometry(0.5,GF,0.5), white, cx - UW / 2, y0 + GF / 2, D / 2 - 0.25, row);
            U.mesh(U.gableGeo(UW + 0.02, D + 0.8, 1.9), tile, cx, y0 + GF + UF, 0, row);
            // ledge between floors
            U.mesh(new THREE.BoxGeometry(UW,0.25,0.35), white, cx, y0 + GF + 0.02, D / 2 + 0.1, row);
        }
        U.mesh(new THREE.BoxGeometry(0.5,GF,0.5), white, x0 + (n - 0.5) * UW, y0 + GF / 2, D / 2 - 0.25, row);
        // colliders in world space (rotation is a multiple of 90 degrees)
        const len = n * UW
          , c = Math.cos(o.rot || 0)
          , s = Math.sin(o.rot || 0);
        const [bx,bz] = rx(0, -1.1);
        const along = Math.abs(c) > 0.5;
        ctx.box(bx, bz, along ? len : D - 2.2, along ? D - 2.2 : len, GF + UF + 2);
        for (let i = 0; i <= n; i++) {
            const [px,pz] = rx(-len / 2 + i * UW, D / 2 - 0.25);
            ctx.circle(px, pz, 0.35, 0);
        }
        const [mx,mz] = rx(0, 0);
        ctx.mapRect(mx, mz, along ? len : D, along ? D : len, '#f2c9a8');
    }
    ;

    // ---------- Bank towers (parody names). Front faces +z before rotation. o: {x, z, rot, style}
    // Looks follow the real HQs: a kris-inspired pair of interlocking slanted blocks (Menara Maybank),
    // a slim glass tower with an oval crown and antenna (Menara AmBank), an octagonal granite tower
    // with a tall pyramid crown (Menara Public Bank), and a modern glass slab with a sliced top (Menara CIMB).
    function wedge(w, h, d, drop) {
        // box whose top slopes down toward -x by `drop`
        const g = new THREE.BoxGeometry(w,h,d);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++)
            if (p.getY(i) > 0 && p.getX(i) < 0)
                p.setY(i, p.getY(i) - drop);
        g.computeVertexNormals();
        return g;
    }
    function cylFacade(r, h, segs, wall, win, style) {
        const tex = U.facadeTexture(wall, win, style).clone();
        tex.needsUpdate = true;
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(Math.max(1, Math.round(2 * Math.PI * r / 4)), Math.max(1, Math.round(h / 3.5)));
        return new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,segs,1,true),new THREE.MeshToonMaterial({
            map: tex,
            gradientMap: U.grad
        }));
    }
    B.BANKS = {
        maybenk: {
            name: 'Maybenk',
            sign: 'MAYBENK',
            bg: '#ffc72c',
            fg: '#1a1a1a'
        },
        ambenk: {
            name: 'AmBenk',
            sign: 'AmBENK',
            bg: '#e3001b',
            fg: '#ffd200'
        },
        pablik: {
            name: 'Pablik Bank',
            sign: 'PABLIK BANK',
            bg: '#d71920',
            fg: '#ffffff'
        },
        cimba: {
            name: 'CIMBA Bank',
            sign: 'CIMBA',
            bg: '#b0102b',
            fg: '#ffffff'
        },
    };
    B.bankTower = function(g, o, ctx) {
        const y0 = ctx.base
          , st = B.BANKS[o.style];
        const t = new THREE.Group();
        t.position.set(o.x, 0, o.z);
        t.rotation.y = o.rot || 0;
        g.add(t);
        const add = (m, x, y, z) => {
            m.position.set(x, y, z);
            t.add(m);
            return m;
        }
        ;
        let H = 30;
        if (o.style === 'maybenk') {
            // podium + two interlocking square blocks with opposite slanted tops, kris spire
            U.mesh(U.roundedBox(13, 5, 12, 0.3), U.M('#d8d2c4'), 0, y0 + 2.5, -1, t);
            const tex = U.facadeTexture('#efe6d2', '#5d8fb0', 'office');
            const a = new THREE.Mesh(wedge(7.5, 34, 7.5, 6),new THREE.MeshToonMaterial({
                map: tex,
                gradientMap: U.grad
            }));
            add(a, -1.4, y0 + 17, -2.2);
            const b = new THREE.Mesh(wedge(7.5, 30, 7.5, 6),new THREE.MeshToonMaterial({
                map: tex,
                gradientMap: U.grad
            }));
            b.rotation.y = Math.PI;
            add(b, 1.4, y0 + 15, 0.2);
            for (let y = 6; y < 30; y += 3.5)
                U.mesh(new THREE.BoxGeometry(10.4,0.25,0.3), U.M('#b9b2a2'), 0, y0 + y, 4.2, t);
            // grey floor bands on the front
            U.mesh(new THREE.ConeGeometry(0.55,9,4), U.M('#c9ced6'), 2.2, y0 + 34.5, 3.2, t);
            // kris tip
            for (const sx of [-4, 4]) {
                const r = U.mesh(new THREE.ConeGeometry(2.6,2.2,4), U.M('#e6b422'), sx, y0 + 6.3, 4.6, t);
                r.rotation.y = Math.PI / 4;
            }
            // tiered triangular entrance roofs
            U.mesh(new THREE.ConeGeometry(1.8,1.5,4), U.M('#ffc72c'), 0, y0 + 7.4, 4.6, t).rotation.y = Math.PI / 4;
            H = 36;
        } else if (o.style === 'ambenk') {
            U.mesh(U.roundedBox(12, 4.5, 11, 0.3), U.M('#cfd6de'), 0, y0 + 2.25, -1, t);
            const tower = U.facadeBox(8, 40, 8, '#bcd6e4', '#5d93b8', '#9aa3ad', 'glass');
            add(tower, 0, y0 + 20, -1.5);
            for (const sx of [-1, 1])
                U.mesh(new THREE.BoxGeometry(0.5,40,0.5), U.M('#e9eef3'), sx * 4.05, y0 + 20, 2.55, t);
            const crown = U.mesh(U.cylGeo(4.6, 4.6, 3.2, 28), U.M('#9fb3c2'), 0, y0 + 41.6, -1.5, t);
            crown.scale.z = 0.6;
            const fin = U.mesh(U.cylGeo(3.6, 3.0, 2.2, 28), U.M('#e9eef3'), 0, y0 + 44.2, -1.5, t);
            fin.scale.z = 0.55;
            U.mesh(U.cylGeo(0.12, 0.2, 9, 6), U.M('#c9ced6'), 0, y0 + 49.8, -1.5, t);
            U.mesh(U.sphereGeo(0.25, 8), new THREE.MeshBasicMaterial({
                color: '#ff3b30'
            }), 0, y0 + 54.4, -1.5, t);
            U.mesh(new THREE.BoxGeometry(8.2,1.2,0.3), U.M('#e3001b'), 0, y0 + 38.5, 2.6, t);
            H = 46;
        } else if (o.style === 'pablik') {
            U.mesh(U.roundedBox(13, 7, 12, 0.3), U.M('#c9a89a'), 0, y0 + 3.5, -1, t);
            // 5-storey podium
            for (let y = 1.5; y < 7; y += 1.6)
                U.mesh(new THREE.BoxGeometry(12.4,0.7,0.2), U.M('#5d7f8f'), 0, y0 + y + 0.5, 5.05, t);
            const body = cylFacade(5, 30, 8, '#d9b8a8', '#4f7f8f', 'office');
            add(body, 0, y0 + 22, -1.5);
            U.mesh(U.cylGeo(5.05, 5.05, 0.6, 8), U.M('#b8968a'), 0, y0 + 7.2, -1.5, t);
            U.mesh(U.cylGeo(4.4, 5.0, 2.2, 8), U.M('#c9a89a'), 0, y0 + 38.1, -1.5, t);
            U.mesh(U.cylGeo(3.6, 4.4, 1.6, 8), U.M('#d9b8a8'), 0, y0 + 40, -1.5, t);
            U.mesh(new THREE.ConeGeometry(3.6,9,8), U.M('#3f7f8a'), 0, y0 + 45.3, -1.5, t);
            U.mesh(U.cylGeo(0.1, 0.18, 5, 6), U.M('#c9ced6'), 0, y0 + 52, -1.5, t);
            H = 50;
        } else {
            // cimba
            U.mesh(U.roundedBox(13, 5, 12, 0.3), U.M('#e9eef3'), 0, y0 + 2.5, -1, t);
            const tex = U.facadeTexture('#bcd6e4', '#4f7fa0', 'glass');
            const body = new THREE.Mesh(wedge(9, 38, 8, 7),new THREE.MeshToonMaterial({
                map: tex,
                gradientMap: U.grad
            }));
            add(body, 0, y0 + 19, -1.5);
            U.mesh(new THREE.BoxGeometry(0.7,40,0.7), U.M('#b0102b'), 4.6, y0 + 20, 2.6, t);
            // red fin
            for (let y = 7; y < 36; y += 7)
                U.mesh(new THREE.BoxGeometry(9.2,0.35,8.2), U.M('#e9eef3'), 0, y0 + y, -1.5, t);
            H = 40;
        }
        // banking hall front: glass doors, brand canopy, sign, ATM
        U.mesh(U.roundedBox(7, 3, 0.2, 0.05), new THREE.MeshToonMaterial({
            color: '#9cc9dd',
            gradientMap: U.grad,
            transparent: true,
            opacity: 0.75
        }), 0, y0 + 1.5, 5.05, t);
        U.mesh(U.roundedBox(8, 0.3, 2, 0.1), U.M(st.bg), 0, y0 + 3.4, 5.9, t);
        const sg = U.signMesh(st.sign, st.bg, st.fg, 7.5, 1.3, t, 0, y0 + 4.4, 5.2);
        sg.userData.noBatch = true;
        const atm = new THREE.Group();
        atm.position.set(-5, y0, 5.6);
        t.add(atm);
        U.mesh(U.roundedBox(1.0, 1.9, 0.7, 0.08), U.M(st.bg), 0, 0.95, 0, atm);
        U.mesh(new THREE.BoxGeometry(0.6,0.45,0.04), new THREE.MeshBasicMaterial({
            color: '#7fd3e6'
        }), 0, 1.35, 0.36, atm);
        U.mesh(new THREE.BoxGeometry(0.6,0.06,0.2), U.M('#2c2620'), 0, 1.0, 0.38, atm);
        const as = U.signMesh('ATM', st.fg === '#ffffff' ? '#ffffff' : '#1a1a1a', st.bg, 0.8, 0.25, atm, 0, 1.75, 0.36);
        as.userData.noBatch = true;
        // colliders + map + poi
        const c = Math.cos(o.rot || 0)
          , s2 = Math.sin(o.rot || 0);
        const rx = (lx, lz) => [o.x + lx * c + lz * s2, o.z - lx * s2 + lz * c];
        const along = Math.abs(c) > 0.5;
        ctx.box(o.x + (-1) * s2, o.z + (-1) * c, along ? 13 : 12, along ? 12 : 13, H);
        const [ax,az] = rx(-5, 5.6);
        ctx.circle(ax, az, 0.6, 0);
        ctx.mapRect(o.x, o.z, along ? 13 : 12, along ? 12 : 13, st.bg);
        const [px,pz] = rx(-5, 6.9);
        if (ctx.poi)
            ctx.poi(o.style, {
                name: st.name,
                x: px,
                z: pz,
                icon: 'bank',
                color: st.bg,
                r: 1.6
            });
        if (ctx.clear) {
            for (const lx of [-6, 0, 6]) {
                const [cx,cz] = rx(lx, 8);
                ctx.clear(cx, cz, 5);
            }
        }
    }
    ;

    // ---------- Pusat Sukan: five halls side by side, each door leads to its own court. Front faces +z.
    B.SPORTS = [{
        id: 'badminton',
        name: 'Badminton',
        color: '#3fa66a',
        icon: 'shuttle'
    }, {
        id: 'pickleball',
        name: 'Pickleball',
        color: '#f08a3c',
        icon: 'paddle'
    }, {
        id: 'bowling',
        name: 'Bowling',
        color: '#8e6cc7',
        icon: 'pin'
    }, {
        id: 'futsal',
        name: 'Futsal',
        color: '#3d7fd1',
        icon: 'ball'
    }, {
        id: 'takraw',
        name: 'Sepak Takraw',
        color: '#e0473a',
        icon: 'ball'
    }, ];
    // ---------------- JPJ office: a government block in the Wangsa Maju style (cream block, blue band, tinted windows, portico, flag) ----------------
    // o: {x,z,rot}; the front (entrance) is local +z. Inside: renew road tax & insurance, book licence tests.
    B.jpj = function(g, o, ctx) {
        const y0 = ctx.base
          , t = new THREE.Group();
        t.position.set(o.x, 0, o.z);
        t.rotation.y = o.rot || 0;
        g.add(t);
        const W = 24
          , D = 12
          , H = 7.5
          , blue = U.M('#1f4e9c')
          , navy = U.M('#163a73')
          , cream = U.M('#f4efe6')
          , white = U.M('#fffaf0');
        const glass = new THREE.MeshToonMaterial({
            color: '#6f93c4',
            gradientMap: U.grad,
            transparent: true,
            opacity: 0.8
        });
        // main block with two rows of tinted ribbon windows and a blue crown band
        const body = U.facadeBox(W, H, D, '#f1ece2', '#5b7fb0', '#d8cfbd', 'office');
        body.position.set(0, y0 + H / 2, 0);
        t.add(body);
        U.mesh(new THREE.BoxGeometry(W + 0.4,1.1,D + 0.4), blue, 0, y0 + H + 0.55, 0, t);
        U.mesh(new THREE.BoxGeometry(W + 0.6,0.25,D + 0.6), navy, 0, y0 + H + 1.2, 0, t);
        for (let k = 0; k < 6; k++)
            U.mesh(new THREE.BoxGeometry(0.5,H,0.3), cream, -W / 2 + 2 + k * (W - 4) / 5, y0 + H / 2, D / 2 + 0.1, t);
        // pilasters
        // entrance portico: four round columns, flat canopy, double glass door, name board
        for (const dx of [-4.2, -1.4, 1.4, 4.2])
            U.mesh(U.cylGeo(0.28, 0.3, 4.2, 10), white, dx, y0 + 2.1, D / 2 + 3.2, t);
        U.mesh(U.roundedBox(11, 0.5, 4.4, 0.08), blue, 0, y0 + 4.35, D / 2 + 2.2, t);
        U.mesh(new THREE.BoxGeometry(3.2,3.2,0.15), glass, 0, y0 + 1.6, D / 2 + 0.02, t);
        U.mesh(new THREE.BoxGeometry(0.08,3.2,0.2), navy, 0, y0 + 1.6, D / 2 + 0.03, t);
        U.mesh(new THREE.BoxGeometry(4.6,0.3,2.4), U.M('#d9d3c6'), 0, y0 + 0.15, D / 2 + 1.2, t);
        // step
        const sg = U.signMesh('JPJ · JABATAN PENGANGKUTAN JALAN', '#1f4e9c', '#ffffff', 10.5, 1.1, t, 0, y0 + 5.3, D / 2 + 4.46);
        sg.userData.noBatch = true;
        const sg2 = U.signMesh('PEJABAT JPJ KUALA LUMPUR · LESEN · CUKAI JALAN · INSURANS', '#fffaf0', '#163a73', 9.6, 0.6, t, 0, y0 + 3.75, D / 2 + 0.2);
        sg2.userData.noBatch = true;
        // crest-ish roundel over the door and the Jalur Gemilang on a pole
        U.mesh(U.cylGeo(0.7, 0.7, 0.1, 18), U.M('#e9b949'), 0, y0 + 6.4, D / 2 + 0.1, t).rotation.x = Math.PI / 2;
        U.mesh(U.cylGeo(0.05, 0.06, 9, 6), U.M('#c9ced6'), -8.5, y0 + 4.5, D / 2 + 4.5, t);
        {
            const fc = document.createElement('canvas');
            fc.width = 64;
            fc.height = 32;
            const x = fc.getContext('2d');
            for (let i = 0; i < 14; i++) {
                x.fillStyle = i % 2 ? '#ffffff' : '#cc0001';
                x.fillRect(0, i * 32 / 14, 64, 32 / 14 + 0.5);
            }
            x.fillStyle = '#010066';
            x.fillRect(0, 0, 32, 16);
            x.fillStyle = '#ffcc00';
            x.beginPath();
            x.arc(14, 8, 5, 0, 7);
            x.fill();
            x.fillStyle = '#010066';
            x.beginPath();
            x.arc(16, 7, 4.2, 0, 7);
            x.fill();
            x.fillStyle = '#ffcc00';
            x.beginPath();
            x.arc(24, 8, 2.6, 0, 7);
            x.fill();
            const fm = new THREE.Mesh(new THREE.PlaneGeometry(1.8,0.95),new THREE.MeshBasicMaterial({
                map: new THREE.CanvasTexture(fc),
                side: THREE.DoubleSide
            }));
            fm.position.set(-7.55, y0 + 8.4, D / 2 + 4.5);
            fm.userData.noBatch = true;
            t.add(fm);
        }
        // roof plant: aircon units, a water tank and an antenna mast; ground-floor glass strip under the windows; ramp with railings; planters and bollards
        for (let k = 0; k < 3; k++)
            U.mesh(U.roundedBox(1.4, 0.8, 1.0, 0.05), U.M('#e9ecef'), -6 + k * 5, y0 + H + 1.7, -2, t);
        U.mesh(U.cylGeo(1.0, 1.0, 1.4, 12), U.M('#d9d3c6'), 8, y0 + H + 2.0, -3, t);
        U.mesh(U.cylGeo(0.05, 0.06, 5, 6), U.M('#9aa3ad'), -9.5, y0 + H + 3.8, -3.5, t);
        U.mesh(new THREE.BoxGeometry(W - 2,1.4,0.12), glass, 0, y0 + 1.8, D / 2 + 0.06, t);
        U.mesh(new THREE.BoxGeometry(2.0,0.08,3.6), U.M('#d9d3c6'), -3.6, y0 + 0.14, D / 2 + 1.9, t).rotation.x = 0.07;
        for (const dz of [-1, 1])
            U.mesh(new THREE.BoxGeometry(0.05,0.9,3.6), U.M('#9aa3ad'), -3.6 + dz, y0 + 0.75, D / 2 + 1.9, t);
        for (let k = 0; k < 4; k++) {
            const px = -9 + k * 2.2;
            U.mesh(U.roundedBox(1.6, 0.6, 0.8, 0.05), U.M('#cfd5dc'), px, y0 + 0.3, D / 2 + 0.9, t);
            U.mesh(U.sphereGeo(0.5, 8), U.M('#4a9a4c'), px, y0 + 0.9, D / 2 + 0.9, t);
        }
        for (let k = 0; k < 6; k++)
            U.mesh(U.cylGeo(0.09, 0.09, 0.8, 8), U.M('#2b2f36'), -9 + k * 3.6, y0 + 0.4, D / 2 + 5.4, t);
        // queue-ticket machine and a notice board outside, painted parking bays in front
        U.mesh(U.roundedBox(0.6, 1.3, 0.4, 0.05), blue, 5.2, y0 + 0.65, D / 2 + 1.0, t);
        const nb = U.signMesh('WAKTU URUSAN 9 PAGI – 4 PAGI · PEMBAHARUAN LESEN · CUKAI JALAN', '#ffffff', '#163a73', 3.6, 0.9, t, -5.4, y0 + 1.5, D / 2 + 0.2);
        nb.userData.noBatch = true;
        for (let k = 0; k < 5; k++) {
            const ln = U.mesh(new THREE.BoxGeometry(0.12,0.012,4.6), white, -10 + k * 2.8, y0 + 0.01, D / 2 + 7.4, t);
            ln.castShadow = false;
        }
        const c = Math.cos(o.rot || 0)
          , s2 = Math.sin(o.rot || 0)
          , along = Math.abs(c) > 0.5;
        const rx = (lx, lz) => [o.x + lx * c + lz * s2, o.z - lx * s2 + lz * c];
        ctx.box(o.x, o.z, along ? W : D, along ? D : W, H + 3);
        for (const dx of [-4.2, -1.4, 1.4, 4.2]) {
            const [px,pz] = rx(dx, D / 2 + 3.2);
            ctx.box(px, pz, 0.7, 0.7, 5);
        }
        {
            const [px,pz] = rx(5.2, D / 2 + 1);
            ctx.box(px, pz, 0.7, 0.5, 2);
        }
        for (let k = 0; k < 4; k++)
            B.localBox(ctx, o, -9 + k * 2.2, D / 2 + 0.9, 1.6, 1.0, 1.4);
        for (let k = 0; k < 6; k++)
            B.localBox(ctx, o, -9 + k * 3.6, D / 2 + 5.4, 0.18, 0.18, 0.8);
        B.localBox(ctx, o, -8.5, D / 2 + 4.5, 0.12, 0.12, 9);
        for (const side of [-1, 1])
            B.localBox(ctx, o, -3.6 + side, D / 2 + 1.9, 0.05, 3.6, 1.2);
        ctx.mapRect(o.x, o.z, along ? W : D, along ? D : W, '#c9d6ea');
        if (ctx.clear)
            for (let lx = -W / 2; lx <= W / 2; lx += 6) {
                const [cx,cz] = rx(lx, D / 2 + 5);
                ctx.clear(cx, cz, 5);
            }
        const [px,pz] = rx(0, D / 2 + 1.6);
        if (ctx.poi)
            ctx.poi('jpj', {
                name: 'Pejabat JPJ',
                x: px,
                z: pz,
                icon: 'card',
                color: '#1f4e9c',
                r: 1.8,
                out: [s2 * 1.6, c * 1.6]
            });
    }
    ;

    // ---------------- Proten 3S showroom: the light-blue-and-white dealer look, tall glass front, cars on the floor, pylon sign ----------------
    B.showroom = function(g, o, ctx) {
        const y0 = ctx.base
          , t = new THREE.Group();
        t.position.set(o.x, 0, o.z);
        t.rotation.y = o.rot || 0;
        g.add(t);
        const W = 26
          , D = 14
          , H = 7
          , sky = U.M('#8fd3f4')
          , blue = U.M('#1b5fb6')
          , white = U.M('#fffaf0')
          , grey = U.M('#e4e8ee');
        const glass = new THREE.MeshToonMaterial({
            color: '#bfe6f7',
            gradientMap: U.grad,
            transparent: true,
            opacity: 0.42
        });
        // service wing at the back (solid), glass showroom hall at the front
        U.mesh(U.roundedBox(W, H - 1, 5, 0.2), grey, 0, y0 + (H - 1) / 2, -D / 2 + 2.5, t);
        U.mesh(new THREE.BoxGeometry(W + 0.2,0.15,D), white, 0, y0 + 0.08, 0, t);
        // polished floor slab
        const hall = U.mesh(new THREE.BoxGeometry(W - 0.6,H - 0.4,D - 5.4), glass, 0, y0 + H / 2, 2.6, t);
        hall.castShadow = false;
        for (let k = 0; k <= 6; k++)
            U.mesh(new THREE.BoxGeometry(0.22,H,0.22), white, -W / 2 + 0.3 + k * (W - 0.6) / 6, y0 + H / 2, D / 2 - 0.2, t);
        // mullions
        U.mesh(new THREE.BoxGeometry(W + 1,0.8,D + 1), white, 0, y0 + H + 0.3, 0, t);
        // roof slab
        U.mesh(new THREE.BoxGeometry(W + 1.2,1.4,0.4), sky, 0, y0 + H + 1.4, D / 2 + 0.5, t);
        // light-blue fascia with the name
        const sg = U.signMesh('PROTEN  ·  3S CENTRE', '#8fd3f4', '#ffffff', 12, 1.2, t, 0, y0 + H + 1.4, D / 2 + 0.72);
        sg.userData.noBatch = true;
        // tiger-ish roundel at the corner of the fascia
        U.mesh(U.cylGeo(0.9, 0.9, 0.2, 20), blue, W / 2 - 3, y0 + H + 1.4, D / 2 + 0.6, t).rotation.x = Math.PI / 2;
        U.mesh(U.cylGeo(0.6, 0.6, 0.25, 20), U.M('#ffffff'), W / 2 - 3, y0 + H + 1.4, D / 2 + 0.62, t).rotation.x = Math.PI / 2;
        // display cars seen through the glass, each on a low white plinth
        const looks = [['saga', '#1b5fb6'], ['vios', '#fffaf0'], ['city', '#e0473a']];
        looks.forEach( ([m,col], i) => {
            const lx = -8 + i * 8;
            U.mesh(U.roundedBox(5.4, 0.18, 3, 0.05), white, lx, y0 + 0.24, 2.4, t);
            const car = MGC.makeCar(t, col, 'PROTEN ' + (i + 1), {
                model: m
            }).bakeWheels();
            car.place(lx, 2.4, 0.6 - i * 0.6);
            car.y = y0 + 0.33;
            car.sync(0);
            if (car.setLights)
                car.setLights(false);
        }
        );
        // sliding glass entrance with the blue portal frame, red carpet mat, flag pennants and the pylon sign out front
        U.mesh(new THREE.BoxGeometry(5,4.2,0.5), blue, 0, y0 + 2.1, D / 2 + 0.1, t);
        U.mesh(new THREE.BoxGeometry(3.8,3.4,0.6), glass, 0, y0 + 1.7, D / 2 + 0.1, t);
        U.mesh(new THREE.BoxGeometry(3.2,0.03,1.6), U.M('#c2504a'), 0, y0 + 0.17, D / 2 + 1.0, t).castShadow = false;
        for (let k = 0; k < 6; k++) {
            const px = -10 + k * 4;
            U.mesh(U.cylGeo(0.04, 0.05, 5.5, 6), U.M('#c9ced6'), px, y0 + 2.75, D / 2 + 3.2, t);
            const fl = U.mesh(new THREE.BoxGeometry(0.9,2.2,0.04), k % 2 ? sky : blue, px + 0.47, y0 + 4.3, D / 2 + 3.2, t);
            fl.castShadow = false;
        }
        U.mesh(new THREE.BoxGeometry(0.9,9,0.9), blue, W / 2 - 1.5, y0 + 4.5, D / 2 + 5.5, t);
        const py = U.signMesh('PROTEN', '#ffffff', '#1b5fb6', 3.2, 1.6, t, W / 2 - 1.5, y0 + 8.2, D / 2 + 6.0);
        py.userData.noBatch = true;
        const py2 = U.signMesh('JUAL · BELI · TRADE-IN', '#1b5fb6', '#ffffff', 3.2, 0.5, t, W / 2 - 1.5, y0 + 7.1, D / 2 + 6.0);
        py2.userData.noBatch = true;
        // showroom ceiling light bars, a reception desk by the door, the service wing's roller doors and "SERVIS" sign, big roof letters, potted palms
        for (let k = 0; k < 4; k++)
            U.mesh(new THREE.BoxGeometry(5,0.08,0.3), new THREE.MeshBasicMaterial({
                color: '#fffbe6'
            }), -9 + k * 6, y0 + H - 0.9, 3, t);
        U.mesh(U.roundedBox(3.2, 1.0, 1.0, 0.08), white, 6, y0 + 0.65, 4.6, t);
        U.mesh(U.roundedBox(3.3, 0.08, 1.1, 0.03), blue, 6, y0 + 1.2, 4.6, t);
        for (const dx of [-8, -2.5]) {
            U.mesh(new THREE.BoxGeometry(4,3.4,0.1), U.M('#9aa3ad'), dx, y0 + 1.7, -D / 2 - 0.04, t);
            for (let k = 0; k < 6; k++)
                U.mesh(new THREE.BoxGeometry(4,0.04,0.12), U.M('#7a8494'), dx, y0 + 0.3 + k * 0.55, -D / 2 - 0.05, t);
        }
        const sv = U.signMesh('SERVIS · SPARE PARTS · 3S', '#1b5fb6', '#ffffff', 7, 0.7, t, -5, y0 + 4.6, -D / 2 - 0.12, Math.PI);
        sv.userData.noBatch = true;
        const rl = U.signMesh('PROTEN', '#ffffff', '#1b5fb6', 9, 2.2, t, -4, y0 + H + 2.0, -1, 0);
        rl.userData.noBatch = true;
        U.mesh(new THREE.BoxGeometry(9.2,2.4,0.3), white, -4, y0 + H + 2.0, -1.2, t);
        for (const px of [-12.3, 12.3]) {
            U.mesh(U.cylGeo(0.5, 0.42, 0.8, 10), U.M('#c2603a'), px, y0 + 0.4, D / 2 + 1.5, t);
            U.mesh(U.cylGeo(0.12, 0.14, 2.2, 6), U.M('#8a5a35'), px, y0 + 1.9, D / 2 + 1.5, t);
            for (let k = 0; k < 5; k++) {
                const fr = U.mesh(new THREE.BoxGeometry(0.25,0.06,1.6), U.M('#3fa66a'), px, y0 + 3.0, D / 2 + 1.5, t);
                fr.rotation.y = k * 1.26;
                fr.rotation.x = 0.4;
            }
        }
        // forecourt bays (new cars get delivered here)
        for (let k = 0; k < 4; k++) {
            const ln = U.mesh(new THREE.BoxGeometry(0.12,0.012,4.6), white, -11 + k * 3, y0 + 0.01, D / 2 + 7.2, t);
            ln.castShadow = false;
        }
        const c = Math.cos(o.rot || 0)
          , s2 = Math.sin(o.rot || 0)
          , along = Math.abs(c) > 0.5;
        const rx = (lx, lz) => [o.x + lx * c + lz * s2, o.z - lx * s2 + lz * c];
        ctx.box(o.x, o.z, along ? W : D, along ? D : W, H + 3);
        {
            const [px,pz] = rx(W / 2 - 1.5, D / 2 + 5.5);
            ctx.box(px, pz, 1.2, 1.2, 9);
        }
        for (const px of [-12.3, 12.3])
            B.localBox(ctx, o, px, D / 2 + 1.5, 1, 1, 1);
        for (let k = 0; k < 6; k++)
            B.localBox(ctx, o, -10 + k * 4, D / 2 + 3.2, 0.1, 0.1, 5.5);
        ctx.mapRect(o.x, o.z, along ? W : D, along ? D : W, '#cfe9f5');
        if (ctx.clear)
            for (let lx = -W / 2; lx <= W / 2; lx += 6) {
                const [cx,cz] = rx(lx, D / 2 + 5);
                ctx.clear(cx, cz, 5);
            }
        const [px,pz] = rx(0, D / 2 + 1.6)
          , [lx,lz] = rx(-6.5, D / 2 + 7.2);
        if (ctx.poi)
            ctx.poi('proten', {
                name: 'Proten 3S Centre',
                x: px,
                z: pz,
                icon: 'showroom',
                color: '#1b5fb6',
                r: 1.8,
                out: [s2 * 1.6, c * 1.6],
                lot: {
                    x: lx,
                    z: lz,
                    yaw: (o.rot || 0)
                }
            });
    }
    ;

    // ---------------- Kedai motor: a two-storey shophouse with the shutter up, bikes lined along the five-foot way, helmets and banners ----------------
    B.motorShop = function(g, o, ctx) {
        const y0 = ctx.base
          , t = new THREE.Group();
        t.position.set(o.x, 0, o.z);
        t.rotation.y = o.rot || 0;
        g.add(t);
        const W = 16
          , D = 11
          , H = 7.4
          , red = U.M('#d6312a')
          , yellow = U.M('#ffd34d')
          , cream = U.M('#f6efe0')
          , dark = U.M('#2b2f36');
        // upper floor with shuttered windows and aircon units; the ground floor is open behind a raised roller shutter
        U.mesh(new THREE.BoxGeometry(W,3.6,D), cream, 0, y0 + 5.6, 0, t);
        for (let k = 0; k < 4; k++) {
            U.mesh(new THREE.BoxGeometry(2.0,1.6,0.12), U.M('#9fd0ea'), -5.4 + k * 3.6, y0 + 5.7, D / 2 + 0.03, t);
            U.mesh(new THREE.BoxGeometry(2.2,0.12,0.5), dark, -5.4 + k * 3.6, y0 + 6.6, D / 2 + 0.25, t);
        }
        U.mesh(U.roundedBox(0.9, 0.6, 0.4, 0.05), U.M('#e9ecef'), W / 2 - 1.2, y0 + 4.5, D / 2 + 0.3, t);
        U.mesh(new THREE.BoxGeometry(W + 0.3,0.3,D + 0.3), U.M('#8a5a35'), 0, y0 + H + 0.15, 0, t);
        // ground floor: back and side walls, open front with the shutter rolled up under the beam
        U.mesh(new THREE.BoxGeometry(W,3.8,0.3), cream, 0, y0 + 1.9, -D / 2 + 0.15, t);
        for (const sx of [-1, 1])
            U.mesh(new THREE.BoxGeometry(0.3,3.8,D), cream, sx * (W / 2 - 0.15), y0 + 1.9, 0, t);
        U.mesh(new THREE.BoxGeometry(W,0.6,D), U.M('#e9e2d0'), 0, y0 + 3.75, 0, t);
        // first-floor slab
        U.mesh(U.cylGeo(0.42, 0.42, W - 0.6, 10), U.M('#9aa3ad'), 0, y0 + 3.25, D / 2 - 0.4, t).rotation.z = Math.PI / 2;
        // rolled shutter
        U.mesh(new THREE.BoxGeometry(W - 0.6,0.04,D - 0.6), U.M('#d9d3c6'), 0, y0 + 0.06, 0, t).castShadow = false;
        // big red-and-yellow signboard and the promo banner
        U.mesh(new THREE.BoxGeometry(W - 0.4,1.4,0.3), red, 0, y0 + 4.5, D / 2 + 0.2, t);
        const sg = U.signMesh('KEDAI MOTOR AH KEONG', '#d6312a', '#ffd34d', W - 1.6, 1.2, t, 0, y0 + 4.5, D / 2 + 0.37);
        sg.userData.noBatch = true;
        const bn = U.signMesh('JUAL · BELI · TUKAR · 0% DEPOSIT · HELMET PERCUMA', '#ffd34d', '#2c2620', 8, 0.6, t, -3, y0 + 2.95, D / 2 + 0.05);
        bn.userData.noBatch = true;
        // bikes for sale lined up on the five-foot way and inside, helmets on a shelf, a tyre stack
        const cols = ['#e0473a', '#1b5fb6', '#3fa66a', '#ffd34d', '#2c2620', '#ff4fd8'];
        for (let k = 0; k < 6; k++) {
            const bk = MGC.makeBike(t, cols[k], 'MOTO ' + (k + 1), {
                model: ['kapchai', 'y16', 'rsx', 'ninja', 'y16', 'ninja'][k]
            });
            bk.place(-6 + k * 2.4, D / 2 - 2.2, Math.PI + 0.35);
            bk.y = y0 + 0.08;
            bk.sync(0);
        }
        U.mesh(new THREE.BoxGeometry(5,0.06,0.5), U.M('#8a5a35'), 4, y0 + 2.3, -D / 2 + 0.6, t);
        for (let k = 0; k < 6; k++)
            U.mesh(U.sphereGeo(0.26, 10), U.M(cols[(k + 2) % cols.length]), 2 + k * 0.8, y0 + 2.6, -D / 2 + 0.6, t);
        for (let k = 0; k < 4; k++)
            U.mesh(new THREE.TorusGeometry(0.32,0.1,6,14), dark, -6.6, y0 + 0.15 + k * 0.22, -D / 2 + 1.2, t).rotation.x = Math.PI / 2;
        U.mesh(U.roundedBox(2.6, 1.0, 0.8, 0.06), U.M('#5a3a22'), 5.4, y0 + 0.5, -D / 2 + 1.6, t);
        // counter
        // shophouse touches: five-foot-way pillars, an upstairs balcony rail with potted plants, hanging brand pennants, a tyre stack and a drain grate out front
        for (const px of [-W / 2 + 0.4, 0, W / 2 - 0.4])
            U.mesh(new THREE.BoxGeometry(0.5,3.8,0.5), cream, px, y0 + 1.9, D / 2 - 0.25, t);
        U.mesh(new THREE.BoxGeometry(W - 1,0.06,0.06), U.M('#2b2f36'), 0, y0 + 4.95, D / 2 + 0.4, t);
        for (let k = 0; k < 9; k++)
            U.mesh(new THREE.BoxGeometry(0.05,0.9,0.05), U.M('#2b2f36'), -7 + k * 1.75, y0 + 4.5, D / 2 + 0.4, t);
        for (const px of [-6.5, 6.5]) {
            U.mesh(U.cylGeo(0.3, 0.25, 0.4, 8), U.M('#c2603a'), px, y0 + 4.2, D / 2 + 0.2, t);
            U.mesh(U.sphereGeo(0.42, 8), U.M('#4a9a4c'), px, y0 + 4.7, D / 2 + 0.2, t);
        }
        for (let k = 0; k < 5; k++) {
            const pn = U.mesh(new THREE.BoxGeometry(0.5,1.2,0.03), [red, yellow, U.M('#1b5fb6'), red, yellow][k], -5 + k * 2.5, y0 + 2.6, D / 2 - 1.0, t);
            pn.castShadow = false;
        }
        for (let k = 0; k < 3; k++)
            U.mesh(new THREE.TorusGeometry(0.34,0.11,6,14), dark, W / 2 - 1.2, y0 + 0.14 + k * 0.24, D / 2 + 1.0, t).rotation.x = Math.PI / 2;
        U.mesh(new THREE.BoxGeometry(W,0.03,0.5), U.M('#6b6f78'), 0, y0 + 0.02, D / 2 + 1.9, t).castShadow = false;
        const c = Math.cos(o.rot || 0)
          , s2 = Math.sin(o.rot || 0)
          , along = Math.abs(c) > 0.5;
        const rx = (lx, lz) => [o.x + lx * c + lz * s2, o.z - lx * s2 + lz * c];
        ctx.box(o.x, o.z, along ? W : D, along ? D : W, H + 2);
        ctx.mapRect(o.x, o.z, along ? W : D, along ? D : W, '#f2c9a8');
        if (ctx.clear)
            for (let lx = -W / 2; lx <= W / 2; lx += 6) {
                const [cx,cz] = rx(lx, D / 2 + 4);
                ctx.clear(cx, cz, 4.5);
            }
        const [px,pz] = rx(0, D / 2 + 1.5)
          , [lx,lz] = rx(6, D / 2 + 2.6);
        B.localBox(ctx, o, W / 2 - 1.2, D / 2 + 1.0, 0.9, 0.9, 0.8);
        if (ctx.poi)
            ctx.poi('motorshop', {
                name: 'Kedai Motor Ah Keong',
                x: px,
                z: pz,
                icon: 'motoshop',
                color: '#d6312a',
                r: 1.8,
                out: [s2 * 1.6, c * 1.6],
                lot: {
                    x: lx,
                    z: lz,
                    yaw: (o.rot || 0)
                }
            });
    }
    ;

    B.sportsCentre = function(g, o, ctx) {
        const y0 = ctx.base;
        const t = new THREE.Group();
        t.position.set(o.x, 0, o.z);
        t.rotation.y = o.rot || 0;
        g.add(t);
        const W = 32
          , D = 14
          , H = 8;
        U.mesh(U.roundedBox(W, H, D, 0.4), U.M('#f4efe6'), 0, y0 + H / 2, 0, t);
        // curved stadium roof
        const roof = U.mesh(new THREE.CylinderGeometry(D / 2 + 0.6,D / 2 + 0.6,W + 1.2,28,1,false,0,Math.PI), U.M('#c9ced6'), 0, y0 + H, 0, t);
        roof.rotation.set(0, 0, Math.PI / 2);
        roof.scale.set(0.45, 1, 1);
        for (let k = -3; k <= 3; k++)
            U.mesh(new THREE.BoxGeometry(0.2,0.2,D + 1.4), U.M('#9aa3ad'), k * 4.6, y0 + H + 0.2, 0, t);
        // coloured fins on the facade
        const NS = B.SPORTS.length
          , DX = i => -W / 2 + 3.2 + i * (W - 6.4) / (NS - 1);
        // door centres (5 halls)
        for (let k = 0; k <= NS; k++) {
            const fx = k === 0 ? -W / 2 + 0.6 : k === NS ? W / 2 - 0.6 : (DX(k - 1) + DX(k)) / 2;
            ctx.colliders.push(U.boxCollider(U.mesh(new THREE.BoxGeometry(0.5,H - 1,0.5), U.M(['#3fa66a', '#f08a3c', '#8e6cc7', '#3d7fd1', '#e0473a'][k % 5]), fx, y0 + (H - 1) / 2 + 0.5, D / 2 + 0.25, t)));
        }
        // coloured fins between the doors
        const sg = U.signMesh('PUSAT SUKAN JAGUH', '#1f3d6b', '#ffd34d', 14, 1.6, t, 0, y0 + H - 0.9, D / 2 + 0.55);
        sg.userData.noBatch = true;
        const c = Math.cos(o.rot || 0)
          , s2 = Math.sin(o.rot || 0);
        const rx = (lx, lz) => [o.x + lx * c + lz * s2, o.z - lx * s2 + lz * c];
        B.SPORTS.forEach( (sp, i) => {
            const dx = DX(i);
            U.mesh(U.roundedBox(3.2, 3.2, 0.2, 0.08), new THREE.MeshToonMaterial({
                color: '#9cc9dd',
                gradientMap: U.grad,
                transparent: true,
                opacity: 0.8
            }), dx, y0 + 1.6, D / 2 + 0.05, t);
            U.mesh(U.roundedBox(4.0, 0.25, 1.8, 0.08), U.M(sp.color), dx, y0 + 3.5, D / 2 + 0.9, t);
            const s = U.signMesh(sp.name.toUpperCase(), sp.color, '#ffffff', 3.8, 0.75, t, dx, y0 + 4.0, D / 2 + 1.82);
            s.userData.noBatch = true;
            // stands on the front lip of the canopy, in front of the facade fins (it used to hide behind them)
            const [px,pz] = rx(dx, D / 2 + 1.4);
            if (ctx.poi)
                ctx.poi(sp.id, {
                    name: 'Pusat Sukan · ' + sp.name,
                    x: px,
                    z: pz,
                    icon: sp.icon,
                    color: sp.color,
                    r: 1.7,
                    hidden: true,
                    out: [s2 * 1.6, c * 1.6]
                });
        }
        );
        const along = Math.abs(c) > 0.5;
        ctx.box(o.x, o.z, along ? W : D, along ? D : W, H + 3);
        ctx.mapRect(o.x, o.z, along ? W : D, along ? D : W, '#cfe0f2');
        if (ctx.clear)
            for (let lx = -W / 2; lx <= W / 2; lx += 6) {
                const [cx,cz] = rx(lx, D / 2 + 3);
                ctx.clear(cx, cz, 4.5);
            }
        if (ctx.poi)
            ctx.poi('sports', {
                name: 'Pusat Sukan Jaguh',
                x: o.x + s2 * (D / 2 + 1),
                z: o.z + c * (D / 2 + 1),
                icon: 'ball',
                color: '#1f3d6b',
                r: 0
            });
    }
    ;

    function plankTex(color) {
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const x = c.getContext('2d');
        for (let i = 0; i < 11; i++) {
            x.fillStyle = U.shade(color, 0.92 + (i % 3) * 0.05);
            x.fillRect(0, i * 12, 128, 12);
            x.fillStyle = 'rgba(0,0,0,.18)';
            x.fillRect(0, i * 12 + 10, 128, 2);
        }
        // window with wooden shutters
        x.fillStyle = '#fffaf0';
        x.fillRect(36, 30, 56, 62);
        x.fillStyle = '#3a4a63';
        x.fillRect(42, 36, 44, 50);
        x.fillStyle = U.shade(color, 0.65);
        x.fillRect(22, 36, 18, 50);
        x.fillRect(88, 36, 18, 50);
        x.fillStyle = 'rgba(0,0,0,.2)';
        for (let y = 40; y < 84; y += 6) {
            x.fillRect(24, y, 14, 2);
            x.fillRect(90, y, 14, 2);
        }
        const t = new THREE.CanvasTexture(c);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        return t;
    }
    const plankCache = {};
    // Match raised-house collision surfaces to the visible treads, in local space.
    B.raisedAccess = function(o, ctx, melayu) {
        const c = Math.cos(o.rot || 0)
          , s = Math.sin(o.rot || 0);
        const point = (x, z) => [o.x + x * c + z * s, o.z - x * s + z * c];
        const rect = (x, z, w, d, height, solid) => {
            const [wx,wz] = point(x, z);
            const ww = Math.abs(c) * w + Math.abs(s) * d
              , dd = Math.abs(s) * w + Math.abs(c) * d;
            if (solid)
                ctx.box(wx, wz, ww, dd, height);
            else
                ctx.surface(wx, wz, ww, dd, height);
        }
        ;
        const base = ctx.base
          , ph = melayu ? 1.8 : 1.5;
        rect(0, melayu ? -0.1 : -0.2, melayu ? 8 : 5.6, melayu ? 6.6 : 4.8, melayu ? 9 : 7, true);
        rect(0, melayu ? 4.14 : 2.5, melayu ? 8 : 5.6, melayu ? 2.48 : 1.2, base + ph + (melayu ? 0.15 : 0.14));
        for (let i = 0; i < (melayu ? 5 : 4); i++)
            rect(melayu ? 0 : 1.6, (melayu ? 5.6 : 3.3) + i * (melayu ? 0.42 : 0.38), melayu ? 1.6 : 1.2, melayu ? 0.45 : 0.4, base + ph - (melayu ? 0.02 : 0.21) - i * 0.36);
        for (const x of (melayu ? [-2.2, 2.2] : [-1.8])) {
            const [wx,wz] = point(x, melayu ? 6.6 : 3.4);
            ctx.circle(wx, wz, melayu ? 0.45 : 0.4, 1.1);
        }
        // Leave a gap in the front railing aligned with the stair opening.
        const opening = melayu ? 0 : 1.6
          , half = melayu ? 0.8 : 0.6
          , edge = melayu ? 4 : 2.8;
        for (const [a,b] of [[-edge, opening - half], [opening + half, edge]])
            rect((a + b) / 2, melayu ? 5.25 : 3.05, b - a, 0.12, base + ph + 1, true);
    }
    ;

    // Traditional kampung house on stilts. o: {x,z,rot}
    B.kampungHouse = function(g, o, ctx) {
        const {rnd} = ctx
          , y0 = ctx.base;
        const h = new THREE.Group();
        h.position.set(o.x, 0, o.z);
        h.rotation.y = o.rot || 0;
        g.add(h);
        const wood = pick(['#a0693e', '#8a5a35', '#7fc8c0', '#f2b8a0', '#f4e19c', '#9cc9dd'], rnd)
          , roof0 = pick(['#9aa3ad', '#b8483a', '#2f8f83', '#7a5a8a'], rnd);
        const post = U.M('#6b4428');
        const PH = 1.5;
        for (const px of [-2.4, 0, 2.4])
            for (const pz of [-2.2, 2.2])
                U.mesh(U.cylGeo(0.13, 0.15, PH, 6), post, px, y0 + PH / 2, pz, h);
        U.mesh(new THREE.BoxGeometry(5.6,0.25,5.2), U.M('#7a4e30'), 0, y0 + PH, 0, h);
        const build = (pg, look) => {
            const tex = plankCache[look.wall] || (plankCache[look.wall] = plankTex(look.wall));
            const walls = U.facadeBoxTex(5, 2.6, 4.4, tex, '#7a4e30', 2.5, 2.6);
            walls.position.set(0, y0 + PH + 1.4, -0.2);
            pg.add(walls);
            U.mesh(U.gableGeo(6.4, 6.0, 2.5), U.M(look.roof), 0, y0 + PH + 2.7, -0.2, pg);
            for (const [x,w] of [[-0.85, 3.7], [2.45, 0.5]])
                U.mesh(new THREE.BoxGeometry(w,0.6,0.08), U.M(look.trim), x, y0 + PH + 0.45, 3.05, pg);
            U.mesh(new THREE.BoxGeometry(1.0,2.0,0.08), U.M(U.shade(look.trim, 0.8)), 1.6, y0 + PH + 1.1, 2.04, pg);
        }
        ;
        const def = {
            wall: wood,
            roof: roof0,
            trim: U.shade(wood, 0.85)
        };
        if (o.home) {
            const slot = paintSlot(h, build);
            slot.paint(def);
            o.slot = slot;
        } else
            build(h, def);
        // front verandah and stairs
        U.mesh(new THREE.BoxGeometry(5.6,0.12,1.2), U.M('#8a5a35'), 0, y0 + PH + 0.08, 2.5, h);
        for (let i = 0; i < 4; i++)
            U.mesh(new THREE.BoxGeometry(1.2,0.18,0.4), U.M('#8a5a35'), 1.6, y0 + PH - 0.3 - i * 0.36, 3.3 + i * 0.38, h);
        U.mesh(U.cylGeo(0.25, 0.2, 0.4, 8), U.M('#c2603a'), -1.8, y0 + 0.2, 3.4, h);
        U.mesh(U.sphereGeo(0.4, 8), U.M('#4a9a4c'), -1.8, y0 + 0.65, 3.4, h);
        U.mesh(U.sphereGeo(0.12, 6), U.M('#e0473a'), -1.65, y0 + 0.9, 3.65, h);
        B.raisedAccess(o, ctx, false);
        ctx.mapRect(o.x, o.z, 5.6, 5.6, '#e8c7a8');
        if (o.home) {
            const sign = saleSign(h, -1.4, y0, 5.2, 0, 'DIJUAL');
            registerHome(ctx, o, h, 1.6, 5.1, {
                id: o.id,
                type: 'kampung',
                name: o.name || 'Rumah Kampung',
                sign,
                paint: o.slot.paint,
                look: def,
                color: '#a0693e'
            });
        }
    }
    ;

    // ---------- Homes for sale ----------
    // Malaysian-style "DIJUAL" vinyl banner: red PVC with a yellow strip, big white DIJUAL, the agent's number, tied to two poles with
    // rope through the eyelets. It is removed once the house is sold (no "SOLD" board).
    const bannerTex = {};
    function bannerTexture(label) {
        if (bannerTex[label])
            return bannerTex[label];
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 224;
        const x = c.getContext('2d');
        x.fillStyle = '#d61f26';
        x.fillRect(0, 0, 512, 224);
        x.fillStyle = '#ffd400';
        x.fillRect(0, 0, 512, 46);
        x.fillStyle = '#d61f26';
        x.font = '700 34px Fredoka, Nunito, sans-serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText(label === 'DIJUAL' ? 'RUMAH UNTUK DIJUAL' : label, 256, 25);
        x.fillStyle = '#ffffff';
        x.font = '800 92px Fredoka, Nunito, sans-serif';
        x.fillText('DIJUAL', 256, 112);
        x.fillStyle = '#ffffff';
        x.fillRect(0, 166, 512, 58);
        x.fillStyle = '#1b1b20';
        x.font = '700 30px Fredoka, Nunito, sans-serif';
        x.fillText('☎ 012-888 2026 · KAK LINA', 256, 196);
        x.fillStyle = '#c9ced6';
        for (const [ex,ey] of [[14, 14], [498, 14], [14, 210], [498, 210]]) {
            x.beginPath();
            x.arc(ex, ey, 7, 0, 7);
            x.fill();
        }
        return (bannerTex[label] = new THREE.CanvasTexture(c));
    }
    function saleSign(parent, x, y, z, rot, label) {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.rotation.y = rot || 0;
        parent.add(g);
        for (const sx of [-1.05, 1.05])
            U.mesh(U.cylGeo(0.045, 0.05, 2.0, 6), U.M('#8a5a35'), sx, 1.0, 0, g);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9,0.83),new THREE.MeshBasicMaterial({
            map: bannerTexture(label || 'DIJUAL'),
            side: THREE.DoubleSide
        }));
        m.position.set(0, 1.45, 0.02);
        m.rotation.x = -0.04;
        g.add(m);
        for (const sx of [-1, 1])
            for (const sy of [1.84, 1.06]) {
                const r = U.mesh(U.cylGeo(0.008, 0.008, 0.16, 3), U.M('#e8e2d4'), sx * 0.98, sy, 0.02, g);
                r.rotation.z = Math.PI / 2;
            }
        g.traverse(o => {
            o.userData.noBatch = true;
        }
        );
        U.mergeDirect(g);
        // one mesh for the posts + ties, one for the banner
        return g;
    }
    B.saleSign = saleSign;
    // the parts of a home the owner can repaint (walls, roof, door/trim); kept out of the static batch so they can be rebuilt
    function paintSlot(h, build) {
        const pg = new THREE.Group();
        h.add(pg);
        const api = {
            look: null,
            paint(look) {
                while (pg.children.length)
                    pg.remove(pg.children[0]);
                build(pg, look);
                pg.traverse(o => {
                    o.userData.noBatch = true;
                }
                );
                U.mergeDirect(pg);
                api.look = Object.assign({}, look);
            }
        };
        return api;
    }
    // register a buyable home: its door POI, banner and paint function
    function registerHome(ctx, o, h, lx, lz, extra) {
        const c = Math.cos(o.rot || 0)
          , s2 = Math.sin(o.rot || 0);
        const p = {
            x: o.x + lx * c + lz * s2,
            z: o.z - lx * s2 + lz * c,
            out: [s2 * 1.4, c * 1.4]
        };
        if (ctx.poi)
            ctx.poi(extra.id, {
                name: extra.name,
                x: p.x,
                z: p.z,
                icon: 'house',
                color: extra.color || '#b8483a',
                r: 1.8,
                out: p.out,
                hidden: true
            });
        if (extra.sign && ctx.colliders) {
            extra.sign.updateWorldMatrix(true, true);
            const bounds = new THREE.Box3().setFromObject(extra.sign);
            ctx.colliders.push({
                type: 'box',
                minX: bounds.min.x,
                maxX: bounds.max.x,
                minZ: bounds.min.z,
                maxZ: bounds.max.z,
                h: bounds.max.y,
                active: () => extra.sign.visible && !!extra.sign.parent
            });
        }
        if (ctx.home)
            ctx.home(Object.assign({
                poi: extra.id,
                x: p.x,
                z: p.z,
                out: p.out
            }, extra));
        if (ctx.clear)
            ctx.clear(p.x, p.z, 3);
    }
    B.paintSlot = paintSlot;

    // Rumah Melayu: raised timber house with a steep "bumbung panjang" roof, crossed gable tips, a serambi verandah and tiled stairs
    B.rumahMelayu = function(g, o, ctx) {
        const y0 = ctx.base
          , PH = 1.8;
        const h = new THREE.Group();
        h.position.set(o.x, 0, o.z);
        h.rotation.y = o.rot || 0;
        g.add(h);
        const post = U.M('#5a3a24')
          , dark = U.M('#5a3a24');
        for (const px of [-3.6, -1.2, 1.2, 3.6])
            for (const pz of [-3, 0, 3, 5.2])
                U.mesh(U.cylGeo(0.15, 0.17, PH, 6), post, px, y0 + PH / 2, pz, h);
        U.mesh(new THREE.BoxGeometry(8,0.3,6.6), U.M('#7a4e30'), 0, y0 + PH, -0.1, h);
        const defM = {
            wall: '#9a6338',
            roof: '#7a3b2a',
            trim: '#d9a86a'
        };
        const slot = paintSlot(h, (pg, look) => {
            const tex = plankCache[look.wall] || (plankCache[look.wall] = plankTex(look.wall));
            const walls = U.facadeBoxTex(7.4, 3.0, 6, tex, '#7a4e30', 2.5, 3.0);
            walls.position.set(0, y0 + PH + 1.6, -0.1);
            pg.add(walls);
            const mr = U.mesh(U.gableGeo(7.8, 8.8, 3.8), U.M(look.roof), 0, y0 + PH + 3.1, -0.1, pg);
            mr.rotation.y = Math.PI / 2;
            // ridge runs front-to-back, gables face the road
            U.mesh(new THREE.BoxGeometry(0.22,0.18,7.9), U.M(U.shade(look.roof, 0.75)), 0, y0 + PH + 6.9, -0.1, pg);
            // ridge cap
            const sr = U.mesh(new THREE.BoxGeometry(8.6,0.12,2.9), U.M(look.roof), 0, y0 + PH + 2.85, 4.25, pg);
            sr.rotation.x = 0.28;
            for (const sz of [-1, 1]) {
                const tl = new THREE.Mesh(U.gableGeo(0.08, 7.6, 3.3),U.M(look.trim));
                tl.rotation.y = Math.PI / 2;
                tl.position.set(0, y0 + PH + 3.12, -0.1 + sz * 3.86);
                pg.add(tl);
            }
            for (let i = -7; i <= 7; i++)
                if (Math.abs(i) > 1)
                    U.mesh(new THREE.BoxGeometry(0.09,0.8,0.09), U.M(look.trim), i * 0.52, y0 + PH + 0.55, 5.25, pg);
            U.mesh(new THREE.BoxGeometry(1.2,2.2,0.08), U.M(U.shade(look.trim, 0.55)), 0, y0 + PH + 1.25, 2.93, pg);
        }
        );
        slot.paint(defM);
        // crossed gable tips (silang gunting); the carved gable boards are part of the paintable trim
        for (const sz of [-1, 1]) {
            for (const sx of [-1, 1]) {
                const tip = U.mesh(new THREE.BoxGeometry(0.12,1.4,0.12), dark, sx * 0.35, y0 + PH + 7.3, -0.1 + sz * 3.95, h);
                tip.rotation.z = sx * 0.6;
            }
        }
        // serambi (front verandah) with its own lower roof, carved railing and stairs
        U.mesh(new THREE.BoxGeometry(8,0.2,2.4), U.M('#8a5a35'), 0, y0 + PH + 0.05, 4.1, h);
        for (const x of [-2.4, 2.4])
            U.mesh(new THREE.BoxGeometry(3.2,0.1,0.12), dark, x, y0 + PH + 0.95, 5.25, h);
        for (const sx of [-3.8, 3.8])
            U.mesh(U.cylGeo(0.1, 0.1, 2.6, 6), post, sx, y0 + PH + 1.4, 5.2, h);
        // tangga batu (tiled stairs)
        for (let i = 0; i < 5; i++)
            U.mesh(new THREE.BoxGeometry(1.6,0.36,0.45), U.M(i % 2 ? '#3d7fd1' : '#f2f2f2'), 0, y0 + PH - 0.2 - i * 0.36, 5.6 + i * 0.42, h);
        // windows with louvred shutters on the front wall
        for (const sx of [-2.4, 2.4]) {
            U.mesh(new THREE.BoxGeometry(1.1,1.3,0.08), U.M('#3a4a63'), sx, y0 + PH + 1.7, 2.92, h);
            for (const d of [-1, 1])
                U.mesh(new THREE.BoxGeometry(0.55,1.3,0.06), U.M('#2f8f83'), sx + d * 0.85, y0 + PH + 1.7, 2.95, h);
        }
        // bunga raya pots
        for (const sx of [-2.2, 2.2]) {
            U.mesh(U.cylGeo(0.3, 0.24, 0.5, 8), U.M('#c2603a'), sx, y0 + 0.25, 6.6, h);
            U.mesh(U.sphereGeo(0.45, 8), U.M('#4a9a4c'), sx, y0 + 0.75, 6.6, h);
            U.mesh(U.sphereGeo(0.12, 6), U.M('#e0473a'), sx + 0.2, y0 + 1.0, 6.85, h);
        }
        const sign = saleSign(h, 3.4, y0, 7.6, 0, 'DIJUAL');
        B.raisedAccess(o, ctx, true);
        ctx.mapRect(o.x, o.z, 8, 8, '#d9a86a');
        registerHome(ctx, o, h, 0, 7.4, {
            id: o.id,
            type: 'melayu',
            name: o.name,
            sign,
            paint: slot.paint,
            look: defM,
            color: '#9a6338'
        });
    }
    ;

    // Row of 2-storey terrace (rumah teres) houses with car porches and gates. Front faces +z. Unit `sale` is for sale.
    B.terraceRow = function(g, o, ctx) {
        const y0 = ctx.base
          , UW = 6.4
          , D = o.D || 10
          , H1 = 3.3
          , H2 = 3.1;
        // (D: how deep; back-to-back rows are shallower so they don't overlap)
        const h = new THREE.Group();
        h.position.set(o.x, 0, o.z);
        h.rotation.y = o.rot || 0;
        g.add(h);
        const n = o.n || 4
          , x0 = -n * UW / 2 + UW / 2;
        const COL = ['#f4e3c1', '#d9ecc9', '#f2d3c4', '#cfe6f2', '#f8e7a8'];
        for (let i = 0; i < n; i++) {
            const cx = x0 + i * UW
              , wall = COL[(i + (o.seed || 0)) % COL.length];
            const defT = {
                wall,
                roof: '#b8483a',
                trim: '#6b4428'
            };
            const tBuild = (pg, look) => {
                const body = U.facadeBox(UW - 0.1, H1 + H2, D, look.wall, '#6fa3c4', look.roof, 'condo');
                body.position.set(cx, y0 + (H1 + H2) / 2, 0);
                pg.add(body);
                U.mesh(U.gableGeo(UW, D + 1, 2.2), U.M(look.roof), cx, y0 + H1 + H2, 0, pg);
                U.mesh(new THREE.BoxGeometry(1.1,2.2,0.08), U.M(look.trim), cx - 1.6, y0 + 1.1, D / 2 + 0.03, pg);
                U.mesh(new THREE.BoxGeometry(UW - 0.2,0.08,0.08), U.M(look.trim), cx, y0 + 1.3, D / 2 + 4.3, pg);
            }
            ;
            const unitHome = o.homes && o.homes[i];
            let tslot = null;
            if (unitHome) {
                tslot = paintSlot(h, tBuild);
                tslot.paint(defT);
            } else
                tBuild(h, defT);
            // upper balcony + porch slab on pillars
            U.mesh(U.roundedBox(UW - 0.6, 0.18, 1.2, 0.05), U.M('#fffaf0'), cx, y0 + H1, D / 2 + 0.6, h);
            U.mesh(U.roundedBox(UW - 0.6, 0.8, 0.08, 0.03), U.M('#7a7f87'), cx, y0 + H1 + 0.5, D / 2 + 1.15, h);
            U.mesh(U.roundedBox(UW - 0.4, 0.2, 4.2, 0.05), U.M('#e9e2d0'), cx, y0 + H1 - 0.3, D / 2 + 2.1, h);
            U.mesh(U.cylGeo(0.12, 0.12, H1 - 0.4, 8), U.M('#fffaf0'), cx + UW / 2 - 0.4, y0 + (H1 - 0.4) / 2, D / 2 + 3.9, h);
            B.localBox(ctx, o, cx + UW / 2 - 0.4, D / 2 + 3.9, 0.24, 0.24, H1);
            B.localBox(ctx, o, cx - UW / 2 + 0.05, D / 2 + 2.15, 0.2, 4.3, 1.4);
            B.localBox(ctx, o, cx, D / 2 + 4.3, UW - 0.2, 0.08, 1.4);
            if (!unitHome && i % 2)
                B.localBox(ctx, o, cx + 0.8, D / 2 + 2.2, 1.7, 3.4, 1.4);
            else
                B.localBox(ctx, o, cx - 2.4, D / 2 + 3.6, 0.9, 0.9, 1.2);
            // door, window grilles, gate and fence
            U.mesh(new THREE.BoxGeometry(2.4,1.4,0.08), U.M('#3a4a63'), cx + 1.0, y0 + 1.5, D / 2 + 0.03, h);
            for (let k = 0; k < 6; k++)
                U.mesh(new THREE.BoxGeometry(0.04,1.4,0.04), U.M('#ececec'), cx - 0.1 + k * 0.45, y0 + 1.5, D / 2 + 0.09, h);
            for (let k = 0; k < 14; k++)
                U.mesh(new THREE.BoxGeometry(0.05,1.3,0.05), U.M('#2b2f36'), cx - UW / 2 + 0.3 + k * 0.42, y0 + 0.65, D / 2 + 4.3, h);
            U.mesh(new THREE.BoxGeometry(0.2,1.4,4.3), U.M('#e9e2d0'), cx - UW / 2 + 0.05, y0 + 0.7, D / 2 + 2.15, h);
            // party wall between porches
            if (!unitHome) {
                // neighbours: a car or a motor in the porch, pot plants
                if (i % 2) {
                    const m = U.mesh(U.roundedBox(1.7, 1.2, 3.4, 0.3), U.M(['#c9ced6', '#ffffff', '#3d7fd1'][i % 3]), cx + 0.8, y0 + 0.75, D / 2 + 2.2, h);
                } else {
                    U.mesh(U.cylGeo(0.3, 0.24, 0.5, 8), U.M('#c2603a'), cx - 2.4, y0 + 0.25, D / 2 + 3.6, h);
                    U.mesh(U.sphereGeo(0.45, 8), U.M('#4a9a4c'), cx - 2.4, y0 + 0.75, D / 2 + 3.6, h);
                }
            } else {
                U.mesh(U.cylGeo(0.3, 0.24, 0.5, 8), U.M('#c2603a'), cx - 2.4, y0 + 0.25, D / 2 + 3.6, h);
                U.mesh(U.sphereGeo(0.45, 8), U.M('#4a9a4c'), cx - 2.4, y0 + 0.75, D / 2 + 3.6, h);
                const sign = saleSign(h, cx + 1.8, y0, D / 2 + 4.6, 0, 'DIJUAL');
                registerHome(ctx, o, h, cx, D / 2 + 5.2, {
                    id: unitHome,
                    type: 'teres',
                    name: `${o.name} · No. ${(o.no0 || 1) + i}`,
                    sign,
                    paint: tslot.paint,
                    look: defT,
                    color: '#b8483a'
                });
            }
        }
        const len = n * UW
          , c = Math.cos(o.rot || 0)
          , along = Math.abs(c) > 0.5;
        ctx.box(o.x, o.z, along ? len : D, along ? D : len, H1 + H2 + 3);
        // Fence footprints match the closed exterior; home entry uses the outside POI.
        ctx.mapRect(o.x, o.z, along ? len : D + 8, along ? D + 8 : len, '#f2d3c4');
    }
    ;

    // Bungalow (banglo) with hip roof, porch columns, a pool and a gated wall. Front faces +z.
    B.bungalow = function(g, o, ctx) {
        const y0 = ctx.base;
        const h = new THREE.Group();
        h.position.set(o.x, 0, o.z);
        h.rotation.y = o.rot || 0;
        g.add(h);
        const W = 12
          , D = 9
          , H = 6.6;
        const defB = {
            wall: o.wall || '#fbf6ec',
            roof: o.roofC || '#5a5f6b',
            trim: '#c9a26a'
        };
        const bslot = paintSlot(h, (pg, look) => {
            const body = U.facadeBox(W, H, D, look.wall, '#5d93b8', look.roof, 'office');
            body.position.set(0, y0 + H / 2, 0);
            pg.add(body);
            const roof = U.mesh(new THREE.ConeGeometry((W / 2 + 0.8) * Math.SQRT2,3.0,4).rotateY(Math.PI / 4), U.M(look.roof), 0, y0 + H + 1.5, 0, pg);
            roof.scale.set(1, 1, (D + 1.6) / (W + 1.6));
            U.mesh(new THREE.BoxGeometry(W + 1.7,0.22,D + 1.7), U.M(U.shade(look.roof, 0.8)), 0, y0 + H + 0.05, 0, pg);
            // eaves / fascia board
            U.mesh(new THREE.BoxGeometry(1.8,2.6,0.1), U.M(U.shade(look.trim, 0.6)), 0, y0 + 1.3, D / 2 + 0.03, pg);
            for (const sx of [-3, 3])
                U.mesh(U.roundedBox(0.6, 1.8, 0.6, 0.1), U.M(look.trim), sx, y0 + 0.9, WD / 2 + 3, pg);
        }
        );
        const WD = 22;
        bslot.paint(defB);
        // grand porch with columns + balcony above
        U.mesh(U.roundedBox(5, 0.3, 3, 0.08), U.M('#fffaf0'), 0, y0 + 3.4, D / 2 + 1.5, h);
        for (const sx of [-2.2, 2.2])
            U.mesh(U.cylGeo(0.22, 0.25, 3.3, 12), U.M('#fffaf0'), sx, y0 + 1.65, D / 2 + 2.8, h);
        for (let k = 0; k < 9; k++)
            U.mesh(U.cylGeo(0.05, 0.05, 0.8, 6), U.M('#fffaf0'), -2.2 + k * 0.55, y0 + 3.95, D / 2 + 2.9, h);
        // pool at the side + lawn chair
        const pool = U.mesh(new THREE.BoxGeometry(4,0.06,2.4), new THREE.MeshToonMaterial({
            color: '#4fc3e8',
            gradientMap: U.grad
        }), W / 2 + 3, y0 + 0.04, 2.5, h);
        pool.castShadow = false;
        U.mesh(new THREE.BoxGeometry(4.4,0.12,2.8), U.M('#e9e2d0'), W / 2 + 3, y0 + 0.02, 2.5, h).castShadow = false;
        // boundary wall with gate posts and a sliding gate
        const wallM = U.M('#e9e2d0')
          , WW = 24;
        U.mesh(new THREE.BoxGeometry(WW,1.2,0.3), wallM, 0, y0 + 0.6, -WD / 2 + 3, h);
        for (const sx of [-1, 1]) {
            U.mesh(new THREE.BoxGeometry(0.3,1.2,WD), wallM, sx * WW / 2, y0 + 0.6, 3, h);
            U.mesh(new THREE.BoxGeometry((WW - 6) / 2,1.2,0.3), wallM, sx * (WW / 4 + 1.5), y0 + 0.6, WD / 2 + 3, h);
        }
        // the sliding gate stands open (slid in front of the wall on the left): it used to sit shut across the drive, so a kapchai or car
        // coming out of the compound hit it
        for (let k = 0; k < 10; k++)
            U.mesh(new THREE.BoxGeometry(0.05,1.1,0.05), U.M('#2b2f36'), -6.3 + k * 0.33, y0 + 0.6, WD / 2 + 3.4, h);
        U.mesh(new THREE.BoxGeometry(3.1,0.06,0.06), U.M('#2b2f36'), -4.8, y0 + 1.12, WD / 2 + 3.4, h);
        U.mesh(new THREE.BoxGeometry(3.1,0.06,0.06), U.M('#2b2f36'), -4.8, y0 + 0.1, WD / 2 + 3.4, h);
        const bsign = saleSign(h, 4.6, y0, WD / 2 + 3.8, 0, 'DIJUAL');
        const c = Math.cos(o.rot || 0)
          , s2 = Math.sin(o.rot || 0)
          , along = Math.abs(c) > 0.5;
        const lbox = (lx, lz, w, d, hh) => ctx.box(o.x + lx * c + lz * s2, o.z - lx * s2 + lz * c, along ? w : d, along ? d : w, hh);
        lbox(0, 0, W, D, H + 4);
        for (const x of [-2.2, 2.2])
            lbox(x, D / 2 + 2.8, 0.5, 0.5, 3.3);
        for (const x of [-3, 3])
            lbox(x, WD / 2 + 3, 0.6, 0.6, 1.8);
        lbox(-4.8, WD / 2 + 3.4, 3.1, 0.08, 1.2);
        // (the open gate, in front of the wall)
        lbox(0, -WD / 2 + 3, WW, 0.4, 1.3);
        lbox(-WW / 2, 3, 0.4, WD, 1.3);
        lbox(WW / 2, 3, 0.4, WD, 1.3);
        for (const sx of [-1, 1])
            lbox(sx * (WW / 4 + 1.5), WD / 2 + 3, (WW - 6) / 2, 0.4, 1.3);
        ctx.mapRect(o.x, o.z, W, D, '#fbf6ec');
        registerHome(ctx, o, h, 0, D / 2 + 3.6, {
            id: o.id,
            type: 'banglo',
            name: o.name,
            sign: bsign,
            paint: bslot.paint,
            look: defB,
            color: '#5a5f6b'
        });
        if (ctx.clear)
            ctx.clear(o.x + (D / 2 + 6) * s2, o.z + (D / 2 + 6) * c, 5);
    }
    ;

    // ---------- Roadside billboards with parody ads ----------
    function adTexture(ad) {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 256;
        const x = c.getContext('2d');
        const g = x.createLinearGradient(0, 0, 512, 256);
        g.addColorStop(0, ad.bg[0]);
        g.addColorStop(1, ad.bg[1]);
        x.fillStyle = g;
        x.fillRect(0, 0, 512, 256);
        const T = (t, px, py, size, col, align='left', weight=700) => {
            x.fillStyle = col;
            x.font = `${weight} ${size}px Fredoka, Nunito, sans-serif`;
            x.textAlign = align;
            x.textBaseline = 'middle';
            x.fillText(t, px, py);
        }
        ;
        ad.art && ad.art(x);
        T(ad.brand, 28, 56, 56, ad.fg);
        T(ad.line, 28, 130, 34, ad.fg2 || ad.fg, 'left', 600);
        if (ad.small)
            T(ad.small, 28, 210, 22, ad.fg2 || ad.fg, 'left', 600);
        x.strokeStyle = 'rgba(255,255,255,.6)';
        x.lineWidth = 8;
        x.strokeRect(4, 4, 504, 248);
        return U.lean(new THREE.CanvasTexture(c));
    }
    const C = (x, cx, cy, r, col) => {
        x.fillStyle = col;
        x.beginPath();
        x.arc(cx, cy, r, 0, 7);
        x.fill();
    }
    ;
    B.ADS = [{
        brand: 'PERDUO MYVVI',
        line: 'Kereta rakyat, jimat minyak!',
        small: 'Dari RM 4xx sebulan*',
        bg: ['#e0473a', '#b8352a'],
        fg: '#fffaf0',
        art: x => {
            x.fillStyle = '#fffaf0';
            x.beginPath();
            x.roundRect ? x.roundRect(330, 120, 150, 60, 24) : x.rect(330, 120, 150, 60);
            x.fill();
            x.beginPath();
            x.moveTo(360, 122);
            x.lineTo(385, 88);
            x.lineTo(440, 88);
            x.lineTo(465, 122);
            x.fill();
            C(x, 365, 185, 18, '#2c2620');
            C(x, 445, 185, 18, '#2c2620');
        }
    }, {
        brand: 'MCB',
        line: 'Ayam Goreng Spicy RM 9.90',
        small: 'Drive-thru 24 jam',
        bg: ['#da291c', '#a8180e'],
        fg: '#ffc72c',
        fg2: '#fffaf0',
        art: x => {
            C(x, 420, 140, 70, '#ffc72c');
            x.fillStyle = '#a8180e';
            x.font = '700 70px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.fillText('🍗', 420, 160);
        }
    }, {
        brand: 'TeaLuv',
        line: 'Brown Sugar Boba, sedap gila!',
        small: 'Beli 1 percuma 1 · Isnin sahaja',
        bg: ['#5f259f', '#3c1468'],
        fg: '#fffaf0',
        art: x => {
            x.fillStyle = 'rgba(255,255,255,.9)';
            x.fillRect(400, 60, 70, 140);
            x.fillStyle = '#c49a6c';
            x.fillRect(404, 110, 62, 86);
            for (let i = 0; i < 6; i++)
                C(x, 412 + (i % 3) * 22, 180 - Math.floor(i / 3) * 16, 7, '#3a2418');
            x.fillStyle = '#e9b949';
            x.fillRect(430, 30, 8, 40);
        }
    }, {
        brand: 'PETRONA',
        line: 'Tenaga untuk Malaysia',
        small: 'Isi minyak, menang ganjaran!',
        bg: ['#00a19c', '#007a76'],
        fg: '#fffaf0',
        art: x => {
            x.fillStyle = 'rgba(255,255,255,.85)';
            x.beginPath();
            x.ellipse(430, 128, 50, 80, 0, 0, 7);
            x.fill();
            x.fillStyle = '#00a19c';
            x.beginPath();
            x.ellipse(430, 128, 30, 60, 0, 0, 7);
            x.fill();
        }
    }, {
        brand: 'MAYBENK',
        line: 'Pinjaman Rumah dari 3.9%*',
        small: 'Mohon di mana-mana ATM Maybenk',
        bg: ['#ffc72c', '#f0a800'],
        fg: '#1a1a1a',
        art: x => {
            x.fillStyle = '#1a1a1a';
            x.beginPath();
            x.moveTo(380, 120);
            x.lineTo(430, 70);
            x.lineTo(480, 120);
            x.closePath();
            x.fill();
            x.fillRect(392, 120, 76, 70);
            x.fillStyle = '#ffc72c';
            x.fillRect(420, 150, 20, 40);
        }
    }, {
        brand: 'Grob',
        line: 'Lapar? Makanan sampai cepat!',
        small: 'Buka app Grob dalam telefon anda',
        bg: ['#00b14f', '#008a3c'],
        fg: '#fffaf0',
        art: x => {
            C(x, 425, 125, 62, '#fffaf0');
            x.fillStyle = '#00b14f';
            x.fillRect(395, 100, 60, 50);
            x.fillStyle = '#fffaf0';
            x.fillRect(405, 110, 40, 6);
        }
    }, {
        brand: 'Selcom 5G',
        line: 'Laju gila, liputan seluruh KL',
        small: 'Pelan RM 35/bulan',
        bg: ['#2f6bd1', '#1a3f8a'],
        fg: '#fffaf0',
        art: x => {
            x.strokeStyle = '#ffd34d';
            x.lineWidth = 10;
            for (let i = 1; i <= 3; i++) {
                x.beginPath();
                x.arc(430, 170, i * 28, -Math.PI * 0.8, -Math.PI * 0.2);
                x.stroke();
            }
            C(x, 430, 170, 10, '#ffd34d');
        }
    }, {
        brand: 'Durian Raja',
        line: 'Musang King segar, pasar malam!',
        small: 'Setiap Sabtu · Jalan Alor-ish',
        bg: ['#9bd13a', '#5f8f1e'],
        fg: '#2c2620',
        art: x => {
            C(x, 430, 128, 60, '#c9b03a');
            x.fillStyle = '#6b7a1e';
            for (let i = 0; i < 14; i++) {
                const a = i / 14 * Math.PI * 2;
                x.beginPath();
                x.moveTo(430 + Math.cos(a) * 55, 128 + Math.sin(a) * 55);
                x.lineTo(430 + Math.cos(a) * 75, 128 + Math.sin(a) * 75);
                x.lineTo(430 + Math.cos(a + 0.15) * 55, 128 + Math.sin(a + 0.15) * 55);
                x.fill();
            }
        }
    }, {
        brand: 'Ah Seng Tow',
        line: 'Rosak? Habis minyak? Call kami!',
        small: '1300-88-2020 · 24 jam',
        bg: ['#ffd34d', '#f0a23c'],
        fg: '#2c2620',
        art: x => {
            x.fillStyle = '#2c2620';
            x.fillRect(360, 120, 120, 40);
            x.fillRect(440, 90, 40, 40);
            C(x, 380, 170, 16, '#2c2620');
            C(x, 460, 170, 16, '#2c2620');
        }
    }, {
        brand: 'Cuti-Cuti Malaysia',
        line: 'Pulau, gunung, kampung · jom!',
        small: 'Truly Asia, truly best',
        bg: ['#7cc8ef', '#ffe9c2'],
        fg: '#1f3d6b',
        art: x => {
            C(x, 440, 70, 30, '#ffd34d');
            x.fillStyle = '#3f9a52';
            x.beginPath();
            x.moveTo(340, 230);
            x.lineTo(420, 120);
            x.lineTo(500, 230);
            x.fill();
        }
    }, {
        brand: 'Anytune Fitness',
        line: 'Badan sasa 24/7',
        small: 'Daftar sekarang · RM 3 sesi',
        bg: ['#6a2c91', '#3a1452'],
        fg: '#fffaf0',
        art: x => {
            x.fillStyle = '#fffaf0';
            x.fillRect(370, 120, 120, 14);
            x.fillRect(360, 95, 20, 64);
            x.fillRect(480, 95, 20, 64);
        }
    }, {
        brand: 'Pusat Sukan Jaguh',
        line: 'Badminton, futsal, bowling!',
        small: 'Selatan Taman KLCC',
        bg: ['#1f3d6b', '#3d7fd1'],
        fg: '#ffd34d',
        fg2: '#fffaf0',
        art: x => {
            C(x, 430, 130, 55, '#fffaf0');
            x.fillStyle = '#2c2620';
            x.beginPath();
            for (let k = 0; k < 5; k++) {
                const a = -Math.PI / 2 + k * 2 * Math.PI / 5;
                x.lineTo(430 + Math.cos(a) * 22, 130 + Math.sin(a) * 22);
            }
            x.fill();
        }
    }, ];
    // Big billboard on two poles; the panel faces +z (towards the road) and shows the ad on both sides.
    B.billboard = function(g, o, ctx) {
        const y0 = ctx.base
          , H = 6.2
          , W = 7.2
          , PH = 3.6;
        const h = new THREE.Group();
        h.position.set(o.x, 0, o.z);
        h.rotation.y = o.rot || 0;
        g.add(h);
        const steel = U.M('#5a5f6b');
        for (const sx of [-2.4, 2.4])
            U.mesh(U.cylGeo(0.18, 0.24, H, 8), steel, sx, y0 + H / 2, 0, h);
        U.mesh(new THREE.BoxGeometry(W + 0.4,PH + 0.4,0.35), U.M('#2b2f36'), 0, y0 + H + PH / 2 - 0.4, 0, h);
        const mat = new THREE.MeshBasicMaterial({
            map: adTexture(o.ad)
        });
        for (const side of [1, -1]) {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(W,PH),mat);
            m.position.set(0, y0 + H + PH / 2 - 0.4, side * 0.19);
            if (side < 0)
                m.rotation.y = Math.PI;
            m.userData.noBatch = true;
            h.add(m);
        }
        // catwalk + floodlights
        U.mesh(new THREE.BoxGeometry(W,0.1,0.8), steel, 0, y0 + H - 0.55, 0.5, h);
        for (const sx of [-2.5, 0, 2.5]) {
            U.mesh(U.cylGeo(0.03, 0.03, 0.7, 4), steel, sx, y0 + H - 0.3, 0.75, h).rotation.x = 0.8;
            U.mesh(U.roundedBox(0.4, 0.18, 0.25, 0.05), U.M('#fff6c8'), sx, y0 + H - 0.05, 1.0, h);
        }
        const c = Math.cos(o.rot || 0)
          , s2 = Math.sin(o.rot || 0);
        for (const sx of [-2.4, 2.4])
            ctx.circle(o.x + sx * c, o.z - sx * s2, 0.3, 0);
        if (ctx.clear)
            ctx.clear(o.x, o.z, 4.5);
    }
    ;
    // ---------------- Places of worship (Masjid, Tokong, Kuil). Local frame: the entrance faces +z (the inner road) ----------------
    // small helpers shared by the three: a canvas-textured plane, an arched window, a frame converter and the poi
    function wsPlane(t, w, h, draw, x, y, z, cw=256, ch=128) {
        const cv = document.createElement('canvas');
        cv.width = cw;
        cv.height = ch;
        draw(cv.getContext('2d'), cw, ch);
        const tx = new THREE.CanvasTexture(cv);
        tx.anisotropy = 4;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({
            map: tx,
            transparent: true
        }));
        m.position.set(x, y, z);
        m.userData.noBatch = true;
        t.add(m);
        return m;
    }
    function wsArch(t, mat, x, y, z, w, h, rotY=0) {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.rotation.y = rotY;
        t.add(g);
        U.mesh(new THREE.BoxGeometry(w,h - w / 2,0.08), mat, 0, (h - w / 2) / 2, 0, g);
        const top = U.mesh(new THREE.CylinderGeometry(w / 2,w / 2,0.08,16,1,false,0,Math.PI), mat, 0, h - w / 2, 0, g);
        top.rotation.x = Math.PI / 2;
        top.rotation.y = Math.PI / 2;
        return g;
    }
    function wsFrame(o) {
        const c = Math.cos(o.rot || 0)
          , s = Math.sin(o.rot || 0);
        return {
            c,
            s,
            along: Math.abs(c) > 0.5,
            rx: (lx, lz) => [o.x + lx * c + lz * s, o.z - lx * s + lz * c]
        };
    }
    function wsDome(t, r, mat, x, y, z, tall=1.2) {
        const d = U.mesh(new THREE.SphereGeometry(r,20,10,0,Math.PI * 2,0,Math.PI / 2), mat, x, y, z, t);
        d.scale.y = tall;
        return d;
    }
    function wsCrescent(t, x, y, z, s=1) {
        const gold = U.M('#e9b949');
        U.mesh(U.cylGeo(0.05 * s, 0.07 * s, 0.8 * s, 6), gold, x, y + 0.4 * s, z, t);
        U.mesh(U.sphereGeo(0.16 * s, 10), gold, x, y + 0.55 * s, z, t);
        const cr = U.mesh(new THREE.TorusGeometry(0.32 * s,0.06 * s,6,16,Math.PI * 1.35), gold, x, y + 1.1 * s, z, t);
        cr.rotation.z = -Math.PI * 0.18;
    }

    // Masjid: white prayer hall, a big green dome on a drum, four corner kiosks, a minaret, an arched portico,
    // racks for shoes at the steps and the tempat wuduk (ablution taps with low stools) along the side
    B.masjid = function(g, o, ctx) {
        const y0 = ctx.base
          , t = new THREE.Group();
        t.position.set(o.x, 0, o.z);
        t.rotation.y = o.rot || 0;
        g.add(t);
        const W = 14
          , D = 10
          , H = 5.4
          , white = U.M('#f7f3ea')
          , cream = U.M('#eadfca')
          , green = U.M('#1f8a6a')
          , dgreen = U.M('#14614a')
          , gold = U.M('#e9b949')
          , glassM = U.M('#2f5f6b')
          , wood = U.M('#8a5a35');
        const hz = -0.8;
        // hall centre (local z)
        U.mesh(U.roundedBox(W + 6, 0.4, D + 7.5, 0.1), cream, 0, y0 + 0.2, hz + 2.6, t);
        // marble platform
        U.mesh(new THREE.BoxGeometry(W,H,D), white, 0, y0 + 0.4 + H / 2, hz, t);
        U.mesh(new THREE.BoxGeometry(W + 0.3,0.5,D + 0.3), green, 0, y0 + 0.4 + H + 0.25, hz, t);
        // tiled crown band
        for (let k = 0; k < 13; k++)
            U.mesh(new THREE.BoxGeometry(0.5,0.45,0.5), white, -W / 2 + 0.6 + k * (W - 1.2) / 12, y0 + 0.4 + H + 0.72, hz + D / 2 - 0.05, t);
        // crenellations
        // arched windows on the front and the sides
        for (const lx of [-5, -3, 3, 5])
            wsArch(t, glassM, lx, y0 + 1.6, hz + D / 2 + 0.03, 1.0, 2.6);
        for (const side of [-1, 1])
            for (const lz of [-3.2, -0.6, 2.0])
                wsArch(t, glassM, side * (W / 2 + 0.03), y0 + 1.6, hz + lz, 1.0, 2.6, side * Math.PI / 2);
        // drum + main dome + finial with the crescent
        const top = y0 + 0.4 + H + 0.5;
        U.mesh(U.cylGeo(3.0, 3.1, 1.3, 20), white, 0, top + 0.65, hz, t);
        for (let k = 0; k < 12; k++) {
            const a = k / 12 * Math.PI * 2;
            wsArch(t, glassM, Math.sin(a) * 3.05, top + 0.25, hz + Math.cos(a) * 3.05, 0.5, 0.9, a);
        }
        wsDome(t, 3.2, green, 0, top + 1.3, hz, 1.25);
        U.mesh(new THREE.TorusGeometry(3.2,0.12,6,28), gold, 0, top + 1.32, hz, t).rotation.x = Math.PI / 2;
        wsCrescent(t, 0, top + 1.3 + 3.95, hz, 1.2);
        // four corner kiosks (chhatri) with little domes
        for (const sx of [-1, 1])
            for (const sz of [-1, 1]) {
                const kx = sx * (W / 2 - 0.9)
                  , kz = hz + sz * (D / 2 - 0.9);
                U.mesh(U.cylGeo(0.75, 0.75, 1.2, 12), white, kx, top + 0.6, kz, t);
                wsDome(t, 0.8, green, kx, top + 1.2, kz, 1.3);
                U.mesh(U.sphereGeo(0.12, 8), gold, kx, top + 2.3, kz, t);
            }
        // portico: four columns, a flat roof with a little dome, a tall pointed arch over the door
        const pz = hz + D / 2 + 1.7;
        for (const dx of [-3.6, -1.2, 1.2, 3.6]) {
            U.mesh(U.cylGeo(0.28, 0.32, 3.8, 12), white, dx, y0 + 0.4 + 1.9, pz + 1.4, t);
            U.mesh(U.roundedBox(0.8, 0.3, 0.8, 0.05), gold, dx, y0 + 0.4 + 3.85, pz + 1.4, t);
        }
        U.mesh(U.roundedBox(9, 0.5, 3.6, 0.08), white, 0, y0 + 0.4 + 4.2, pz, t);
        U.mesh(new THREE.BoxGeometry(9.1,0.18,3.7), green, 0, y0 + 0.4 + 4.5, pz, t);
        wsDome(t, 1.1, green, 0, y0 + 0.4 + 4.6, pz, 1.2);
        U.mesh(U.sphereGeo(0.14, 8), gold, 0, y0 + 0.4 + 6.0, pz, t);
        wsArch(t, U.M('#5b3a22'), 0, y0 + 0.4, hz + D / 2 + 0.04, 2.0, 3.4);
        // carved timber door
        U.mesh(new THREE.BoxGeometry(0.06,2.4,0.1), gold, 0, y0 + 0.4 + 1.2, hz + D / 2 + 0.1, t);
        U.mesh(new THREE.BoxGeometry(6,0.2,1.6), cream, 0, y0 + 0.5, pz + 2.6, t);
        // steps
        const sg = U.signMesh('MASJID AL-HIDAYAH', '#14614a', '#ffffff', 6.5, 0.9, t, 0, y0 + 0.4 + 4.95, pz + 1.86);
        sg.userData.noBatch = true;
        wsPlane(t, 3.2, 0.7, (x, w, h) => {
            x.fillStyle = '#e9b949';
            x.font = '700 64px serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('بسم الله', w / 2, h / 2 + 4);
        }
        , 0, y0 + 0.4 + H - 0.55, hz + D / 2 + 0.05, 256, 96);
        // minaret on the front-left corner: shaft, balcony for the azan, lantern, cone dome and crescent
        const mx = -W / 2 - 1.6
          , mz = hz + D / 2 - 0.6;
        U.mesh(U.cylGeo(0.75, 0.9, 11, 12), white, mx, y0 + 0.4 + 5.5, mz, t);
        for (const by of [4.5, 8.0])
            U.mesh(U.cylGeo(0.95, 0.95, 0.18, 12), green, mx, y0 + 0.4 + by, mz, t);
        U.mesh(U.cylGeo(1.15, 1.15, 0.3, 14), white, mx, y0 + 0.4 + 11.1, mz, t);
        U.mesh(U.cylGeo(1.15, 1.15, 0.6, 14, 1, true), U.M('#d9cfba'), mx, y0 + 0.4 + 11.55, mz, t);
        U.mesh(U.cylGeo(0.6, 0.6, 1.6, 10), white, mx, y0 + 0.4 + 12.1, mz, t);
        for (let k = 0; k < 4; k++) {
            const a = k * Math.PI / 2;
            wsArch(t, glassM, mx + Math.sin(a) * 0.61, y0 + 0.4 + 11.6, mz + Math.cos(a) * 0.61, 0.35, 0.9, a);
        }
        U.mesh(new THREE.ConeGeometry(0.75,1.6,12), green, mx, y0 + 0.4 + 13.7, mz, t);
        wsCrescent(t, mx, y0 + 0.4 + 14.4, mz, 0.7);
        // shoe racks by the steps and the ablution area along the right side
        for (const sx of [-1, 1]) {
            U.mesh(U.roundedBox(1.8, 0.8, 0.55, 0.04), wood, sx * 4.1, y0 + 0.8, pz + 2.6, t);
            for (let k = 0; k < 3; k++)
                U.mesh(U.roundedBox(0.26, 0.1, 0.18, 0.03), U.M(['#2c2620', '#c2603a', '#3d7fd1'][k]), sx * 4.1 - 0.5 + k * 0.5, y0 + 1.25, pz + 2.6, t);
        }
        const ax = W / 2 + 1.6;
        U.mesh(U.roundedBox(1.0, 0.9, 6.5, 0.05), U.M('#d8e3e0'), ax, y0 + 0.85, hz + 0.5, t);
        U.mesh(new THREE.BoxGeometry(1.2,0.1,6.8), green, ax + 0.1, y0 + 3.2, hz + 0.5, t);
        for (let k = 0; k < 5; k++) {
            const lz = hz - 2.1 + k * 1.3;
            U.mesh(U.cylGeo(0.03, 0.03, 0.3, 6), U.M('#c9ced6'), ax - 0.4, y0 + 1.45, lz, t).rotation.z = 1.2;
            U.mesh(U.cylGeo(0.18, 0.18, 0.35, 8), U.M('#3d7fd1'), ax - 1.0, y0 + 0.57, lz, t);
        }
        for (const lz of [-2.6, 3.6])
            U.mesh(new THREE.BoxGeometry(0.1,2.6,0.1), white, ax + 0.4, y0 + 1.7, hz + lz, t);
        const ab = U.signMesh('TEMPAT WUDUK', '#14614a', '#ffffff', 2.4, 0.45, t, ax + 0.1, y0 + 2.8, hz + 3.9);
        ab.userData.noBatch = true;
        // colliders, map footprint, clear the frontage, the door poi
        const F = wsFrame(o);
        B.localBox(ctx, o, 0, hz, W, D, H + 5);
        for (const dx of [-3.6, -1.2, 1.2, 3.6])
            B.localBox(ctx, o, dx, pz + 1.4, 0.7, 0.7, 4);
        B.localBox(ctx, o, mx, mz, 1.8, 1.8, 15);
        for (const sx of [-1, 1])
            B.localBox(ctx, o, sx * 4.1, pz + 2.6, 1.8, 0.6, 1);
        B.localBox(ctx, o, ax, hz + 0.5, 1.0, 6.5, 1);
        ctx.mapRect(o.x, o.z, F.along ? W + 4 : D + 4, F.along ? D + 4 : W + 4, '#cfe8dc');
        if (ctx.clear)
            for (const lx of [-6, 0, 6]) {
                const [cx,cz] = F.rx(lx, pz + 5);
                ctx.clear(cx, cz, 5);
            }
        const [px,pz2] = F.rx(0, pz + 0.2);
        if (ctx.poi)
            ctx.poi('masjid', {
                name: 'Masjid Al-Hidayah',
                x: px,
                z: pz2,
                icon: 'mosque',
                color: '#1f8a6a',
                r: 2.0,
                out: [F.s * 3.6, F.c * 3.6]
            });
    }
    ;

    // Tokong (Chinese temple): granite courtyard with a big bronze incense urn, a pair of stone lions, red pillars,
    // a double hip roof in glazed orange tiles with upturned eaves and a pearl on the ridge, red lanterns, a joss-paper furnace
    B.tokong = function(g, o, ctx) {
        const y0 = ctx.base
          , t = new THREE.Group();
        t.position.set(o.x, 0, o.z);
        t.rotation.y = o.rot || 0;
        g.add(t);
        const W = 13
          , D = 8.5
          , H = 4.2
          , red = U.M('#b3261e')
          , dred = U.M('#7e1712')
          , gold = U.M('#e9b949')
          , tile = U.M('#e58a2b')
          , tile2 = U.M('#2f7d5b')
          , stone = U.M('#c9c3b8')
          , bronze = U.M('#6b4f2a');
        const hz = -2.2;
        U.mesh(U.roundedBox(W + 5, 0.35, D + 9, 0.08), stone, 0, y0 + 0.17, hz + 3.2, t);
        // granite court
        U.mesh(new THREE.BoxGeometry(W,H,D), U.M('#f1e4cc'), 0, y0 + 0.35 + H / 2, hz, t);
        U.mesh(new THREE.BoxGeometry(W - 1.2,H - 0.4,0.12), red, 0, y0 + 0.35 + (H - 0.4) / 2, hz + D / 2 + 0.02, t);
        // red timber front
        // carved double doors with gold studs and painted door guardians (simple coloured panels)
        for (const sx of [-1, 1]) {
            U.mesh(new THREE.BoxGeometry(1.25,2.9,0.08), dred, sx * 0.66, y0 + 0.35 + 1.45, hz + D / 2 + 0.1, t);
            for (let r = 0; r < 4; r++)
                for (let q = 0; q < 3; q++)
                    U.mesh(U.sphereGeo(0.045, 6), gold, sx * 0.66 - 0.36 + q * 0.36, y0 + 0.35 + 0.6 + r * 0.6, hz + D / 2 + 0.16, t);
        }
        for (const sx of [-1, 1]) {
            U.mesh(new THREE.BoxGeometry(1.4,1.8,0.06), U.M('#2c5aa0'), sx * 3.5, y0 + 0.35 + 1.9, hz + D / 2 + 0.1, t);
            U.mesh(new THREE.BoxGeometry(1.1,1.5,0.07), U.M('#e9b949'), sx * 3.5, y0 + 0.35 + 1.9, hz + D / 2 + 0.11, t);
        }
        // round-ish lattice windows
        // veranda pillars (red with gold bands) and a beam
        const vz = hz + D / 2 + 1.5;
        for (const dx of [-5.4, -2.7, 2.7, 5.4]) {
            U.mesh(U.cylGeo(0.26, 0.26, H, 12), red, dx, y0 + 0.35 + H / 2, vz, t);
            for (const by of [0.3, H - 0.3])
                U.mesh(U.cylGeo(0.3, 0.3, 0.14, 12), gold, dx, y0 + 0.35 + by, vz, t);
            U.mesh(U.cylGeo(0.4, 0.45, 0.3, 8), stone, dx, y0 + 0.5, vz, t);
        }
        U.mesh(new THREE.BoxGeometry(W + 0.4,0.45,0.4), dred, 0, y0 + 0.35 + H + 0.1, vz, t);
        U.mesh(new THREE.BoxGeometry(W + 0.4,0.12,0.45), gold, 0, y0 + 0.35 + H - 0.2, vz, t);
        // double hip roof: pyramid frustums (4-sided cylinders turned 45°) stretched to the hall, upturned corners, ridge with a pearl
        const roof = (w, d, h, y, z, m) => {
            const gq = new THREE.CylinderGeometry(0.5,Math.SQRT2 / 2,h,4,1);
            gq.rotateY(Math.PI / 4);
            const r = U.mesh(gq, m, 0, y, z, t);
            r.scale.set(w, 1, d);
            return r;
        }
        ;
        const ry = y0 + 0.35 + H + 0.35;
        roof(W + 3.2, D + 4.6, 1.3, ry + 0.65, hz + 1.2, tile);
        U.mesh(new THREE.BoxGeometry(W - 1,0.9,D - 1.5), red, 0, ry + 1.7, hz + 0.8, t);
        roof(W + 0.6, D + 1.6, 1.2, ry + 2.75, hz + 0.8, tile);
        U.mesh(new THREE.BoxGeometry(W - 2.6,0.32,0.4), tile2, 0, ry + 3.4, hz + 0.8, t);
        // ridge
        for (const sx of [-1, 1]) {
            const tail = U.mesh(new THREE.ConeGeometry(0.22,1.2,6), tile2, sx * (W / 2 - 1.1), ry + 3.75, hz + 0.8, t);
            tail.rotation.z = sx * 0.9;
        }
        U.mesh(U.sphereGeo(0.32, 12), U.M('#ff4b3a'), 0, ry + 3.85, hz + 0.8, t);
        U.mesh(new THREE.TorusGeometry(0.42,0.06,6,14), gold, 0, ry + 3.85, hz + 0.8, t);
        for (const [ex,cz,ez,yy] of [[(W + 3.2) / 2, hz + 1.2, (D + 4.6) / 2, ry + 0.05], [(W + 0.6) / 2, hz + 0.8, (D + 1.6) / 2, ry + 2.2]])
            for (const sx of [-1, 1])
                for (const sz of [-1, 1]) {
                    const c = U.mesh(new THREE.ConeGeometry(0.16,1.1,5), tile, sx * (ex - 0.2), yy + 0.3, cz + sz * (ez - 0.2), t);
                    c.rotation.z = -sx * 0.75;
                    c.rotation.x = sz * 0.75;
                    // upturned eave tips
                }
        // red lanterns under the eaves and strung across the courtyard
        const lantern = (x, y, z, s=1) => {
            const l = U.mesh(U.sphereGeo(0.32 * s, 12), U.M('#e0261c', {
                emissive: '#7a0d08'
            }), x, y, z, t);
            l.scale.y = 0.82;
            for (const dy of [-0.27, 0.27])
                U.mesh(U.cylGeo(0.14 * s, 0.14 * s, 0.07, 10), gold, x, y + dy * s, z, t);
            U.mesh(U.cylGeo(0.012, 0.012, 0.35, 4), gold, x, y - 0.42 * s, z, t);
        }
        ;
        for (const dx of [-4.05, 0, 4.05])
            lantern(dx, y0 + 0.35 + H - 0.7, vz - 0.05, 1.1);
        for (const sx of [-1, 1]) {
            U.mesh(U.cylGeo(0.07, 0.08, 4.6, 6), dred, sx * (W / 2 + 1.4), y0 + 2.6, hz + D / 2 + 7.2, t);
        }
        {
            const line = U.mesh(new THREE.BoxGeometry(W + 2.8,0.025,0.025), U.M('#3a2a1a'), 0, y0 + 4.7, hz + D / 2 + 7.2, t);
            line.castShadow = false;
            for (let k = 0; k < 7; k++)
                lantern(-6.6 + k * 2.2, y0 + 4.25, hz + D / 2 + 7.2, 0.75);
        }
        // incense urn (ding) on a pedestal with joss sticks, and a pair of stone lions at the steps
        const uz = hz + D / 2 + 4.6;
        U.mesh(U.roundedBox(1.7, 0.5, 1.7, 0.06), stone, 0, y0 + 0.6, uz, t);
        U.mesh(U.cylGeo(0.75, 0.55, 0.9, 16), bronze, 0, y0 + 1.3, uz, t);
        U.mesh(new THREE.TorusGeometry(0.76,0.06,6,18), gold, 0, y0 + 1.75, uz, t).rotation.x = Math.PI / 2;
        for (const sx of [-1, 1])
            U.mesh(new THREE.TorusGeometry(0.18,0.05,6,10), bronze, sx * 0.82, y0 + 1.75, uz, t).rotation.y = Math.PI / 2;
        U.mesh(U.cylGeo(0.68, 0.68, 0.05, 14), U.M('#9a8f80'), 0, y0 + 1.74, uz, t);
        for (let k = 0; k < 9; k++) {
            const a = k * 2.4
              , rr = 0.15 + (k % 3) * 0.17;
            U.mesh(U.cylGeo(0.014, 0.014, 0.6, 4), U.M('#c0392b'), Math.cos(a) * rr, y0 + 2.05, uz + Math.sin(a) * rr, t);
            U.mesh(U.sphereGeo(0.025, 4), U.M('#ff7a2a', {
                emissive: '#ff5a00'
            }), Math.cos(a) * rr, y0 + 2.36, uz + Math.sin(a) * rr, t);
        }
        const smoke = new THREE.MeshBasicMaterial({
            color: '#dcd6cc',
            transparent: true,
            opacity: 0.25,
            depthWrite: false
        });
        for (let k = 0; k < 4; k++) {
            const sm = new THREE.Mesh(U.sphereGeo(0.25 + k * 0.1, 8),smoke);
            sm.position.set(Math.sin(k) * 0.15, y0 + 2.7 + k * 0.45, uz);
            sm.userData.noBatch = true;
            t.add(sm);
        }
        for (const sx of [-1, 1]) {
            const lx = sx * 2.4
              , lz = vz + 1.3;
            U.mesh(U.roundedBox(0.9, 0.7, 0.9, 0.05), stone, lx, y0 + 0.7, lz, t);
            const body = U.mesh(U.sphereGeo(0.38, 10), U.M('#b5aea2'), lx, y0 + 1.35, lz - 0.05, t);
            body.scale.set(0.9, 1.1, 1);
            U.mesh(U.sphereGeo(0.32, 10), U.M('#bdb6aa'), lx, y0 + 1.9, lz + 0.12, t);
            for (const ex of [-0.12, 0.12])
                U.mesh(U.sphereGeo(0.06, 6), U.M('#2c2620'), lx + ex, y0 + 1.98, lz + 0.4, t);
            U.mesh(U.sphereGeo(0.12, 8), U.M('#9a9388'), lx + sx * -0.2, y0 + 1.2, lz + 0.3, t);
        }
        // joss-paper furnace (brick tower with an opening) in the corner
        const fx = W / 2 + 1.3
          , fz = hz + D / 2 + 6.6;
        U.mesh(U.roundedBox(1.3, 2.2, 1.3, 0.06), U.M('#a8432c'), fx, y0 + 1.45, fz, t);
        U.mesh(new THREE.ConeGeometry(0.95,0.9,4), tile, fx, y0 + 3.0, fz, t).rotation.y = Math.PI / 4;
        U.mesh(new THREE.BoxGeometry(0.6,0.5,0.05), U.M('#1a1410'), fx - 0.66, y0 + 1.3, fz, t).rotation.y = Math.PI / 2;
        U.mesh(new THREE.BoxGeometry(0.06,0.42,0.5), U.M('#ff7a2a', {
            emissive: '#c43c00'
        }), fx - 0.67, y0 + 1.25, fz, t);
        // name boards
        const sg = U.signMesh('TOKONG GUAN YIN 观音庙', '#7e1712', '#ffd34d', 6.8, 0.95, t, 0, y0 + 0.35 + H + 0.75, vz + 0.22);
        sg.userData.noBatch = true;
        const sg2 = U.signMesh('SILA HORMATI TEMPAT IBADAT · PLEASE BE RESPECTFUL', '#fffaf0', '#7e1712', 4.6, 0.38, t, 4.4, y0 + 0.9, hz + D / 2 + 8.4);
        sg2.userData.noBatch = true;
        U.mesh(U.cylGeo(0.04, 0.04, 0.8, 5), U.M('#9aa3ad'), 4.4, y0 + 0.5, hz + D / 2 + 8.38, t);
        const F = wsFrame(o);
        B.localBox(ctx, o, 0, hz, W, D, H + 4);
        for (const dx of [-5.4, -2.7, 2.7, 5.4])
            B.localBox(ctx, o, dx, vz, 0.6, 0.6, H);
        B.localBox(ctx, o, 0, uz, 1.8, 1.8, 2);
        for (const sx of [-1, 1]) {
            B.localBox(ctx, o, sx * 2.4, vz + 1.3, 1, 1, 2.2);
            B.localBox(ctx, o, sx * (W / 2 + 1.4), hz + D / 2 + 7.2, 0.2, 0.2, 4.6);
        }
        B.localBox(ctx, o, fx, fz, 1.4, 1.4, 3);
        ctx.mapRect(o.x, o.z + 0, F.along ? W + 4 : D + 8, F.along ? D + 8 : W + 4, '#f2c9b8');
        if (ctx.clear)
            for (const lx of [-6, 0, 6]) {
                const [cx,cz] = F.rx(lx, hz + D / 2 + 9);
                ctx.clear(cx, cz, 5);
            }
        const [px,pz] = F.rx(0, vz + 0.6);
        if (ctx.poi)
            ctx.poi('tokong', {
                name: 'Tokong Guan Yin',
                x: px,
                z: pz,
                icon: 'pagoda',
                color: '#b3261e',
                r: 2.0,
                out: [F.s * 3.4, F.c * 3.4]
            });
    }
    ;

    // Kuil (Hindu temple): a colourful tiered gopuram over the gate with rows of little figures and golden kalasam,
    // red-and-white striped walls, a small vimana over the sanctum, the gold flag mast, a bell at the gate,
    // a rice-flour kolam on the ground, a coconut-breaking stone and a shoe stand
    B.kuil = function(g, o, ctx) {
        const y0 = ctx.base
          , t = new THREE.Group();
        t.position.set(o.x, 0, o.z);
        t.rotation.y = o.rot || 0;
        g.add(t);
        const W = 14
          , D = 8
          , H = 4.4
          , gold = U.M('#e9b949')
          , stone = U.M('#d8cdb8')
          , cream = U.M('#f3e7cf');
        const hz = -2.6;
        U.mesh(U.roundedBox(W + 4, 0.35, D + 9.5, 0.08), stone, 0, y0 + 0.17, hz + 3.6, t);
        // striped walls (kavi red and white)
        const stripes = ( () => {
            const cv = document.createElement('canvas');
            cv.width = 64;
            cv.height = 16;
            const x = cv.getContext('2d');
            for (let i = 0; i < 8; i++) {
                x.fillStyle = i % 2 ? '#fffaf0' : '#c0392b';
                x.fillRect(i * 8, 0, 8, 16);
            }
            const tx = new THREE.CanvasTexture(cv);
            tx.wrapS = THREE.RepeatWrapping;
            tx.repeat.set(5, 1);
            return new THREE.MeshToonMaterial({
                map: tx,
                gradientMap: U.grad
            });
        }
        )();
        const hall = U.mesh(new THREE.BoxGeometry(W,H,D), [stripes, stripes, cream, cream, stripes, stripes], 0, y0 + 0.35 + H / 2, hz, t);
        hall.userData.noBatch = true;
        U.mesh(new THREE.BoxGeometry(W + 0.3,0.5,D + 0.3), U.M('#e58a2b'), 0, y0 + 0.35 + H + 0.25, hz, t);
        for (let k = 0; k < 14; k++)
            U.mesh(U.sphereGeo(0.16, 8), gold, -W / 2 + 0.5 + k * (W - 1) / 13, y0 + 0.35 + H + 0.65, hz + D / 2, t);
        // little vimana tower over the sanctum at the back
        const vy = y0 + 0.35 + H + 0.5
          , vcol = ['#3d7fd1', '#e0473a', '#2f9e4f', '#e9b949'];
        for (let k = 0; k < 4; k++) {
            const s = 3.4 - k * 0.7;
            U.mesh(U.roundedBox(s, 0.75, s, 0.06), U.M(vcol[k]), 0, vy + 0.38 + k * 0.75, hz - 1.2, t);
        }
        U.mesh(U.sphereGeo(0.7, 12), U.M('#e58a2b'), 0, vy + 3.4, hz - 1.2, t);
        U.mesh(new THREE.ConeGeometry(0.22,0.7,10), gold, 0, vy + 4.3, hz - 1.2, t);
        // gopuram over the gate: a stone base with the doorway and five tapering painted tiers full of figures
        const gz = hz + D / 2 + 3.4
          , GW = 7.2
          , GD = 3.4
          , gb = y0 + 0.35;
        U.mesh(new THREE.BoxGeometry(GW,3.6,GD), cream, 0, gb + 1.8, gz, t);
        U.mesh(new THREE.BoxGeometry(2.2,3.0,GD + 0.06), U.M('#2a1a10'), 0, gb + 1.5, gz, t);
        // doorway
        for (const sx of [-1, 1])
            U.mesh(new THREE.BoxGeometry(0.25,3.1,GD + 0.1), gold, sx * 1.22, gb + 1.55, gz, t);
        const TC = ['#e0473a', '#2f9e4f', '#3d7fd1', '#e9b949', '#c2378f']
          , FIG = ['#3d7fd1', '#e0473a', '#e9b949', '#2f9e4f', '#f08a3a', '#8e44ad', '#ffffff'];
        let ty = gb + 3.6;
        for (let k = 0; k < 5; k++) {
            const w = GW - 0.5 - k * 1.05
              , d = GD - 0.25 - k * 0.38
              , h = 1.05;
            U.mesh(new THREE.BoxGeometry(w,h,d), U.M(TC[k]), 0, ty + h / 2, gz, t);
            U.mesh(new THREE.BoxGeometry(w + 0.25,0.14,d + 0.25), cream, 0, ty + 0.07, gz, t);
            const n = Math.max(2, Math.round(w / 0.75));
            for (let q = 0; q < n; q++)
                for (const side of [-1, 1]) {
                    // rows of small painted figures front and back
                    const fx = -w / 2 + 0.38 + q * (w - 0.76) / Math.max(1, n - 1)
                      , c = FIG[(q * 3 + k + (side > 0 ? 0 : 2)) % FIG.length];
                    U.mesh(U.roundedBox(0.28, 0.5, 0.12, 0.05), U.M(c), fx, ty + 0.45, gz + side * (d / 2 + 0.05), t);
                    U.mesh(U.sphereGeo(0.11, 6), U.M('#c98a5a'), fx, ty + 0.82, gz + side * (d / 2 + 0.05), t);
                }
            ty += h;
        }
        U.mesh(U.cylGeo(0.9, 0.9, GW - 4.9, 14), U.M('#e58a2b'), 0, ty, gz, t).rotation.z = Math.PI / 2;
        // barrel vault crown
        for (let q = 0; q < 5; q++) {
            const kx = -0.9 + q * 0.45;
            U.mesh(U.sphereGeo(0.13, 8), gold, kx, ty + 1.0, gz, t);
            U.mesh(new THREE.ConeGeometry(0.08,0.4,8), gold, kx, ty + 1.3, gz, t);
        }
        for (const sx of [-1, 1]) {
            const e = U.mesh(U.sphereGeo(0.28, 8), U.M('#e0473a'), sx * 1.15, ty + 0.4, gz, t);
            e.scale.set(0.6, 1, 1);
        }
        // gate bell, flag mast, kolam, coconut stone, shoe stand
        U.mesh(new THREE.BoxGeometry(0.1,0.5,0.1), U.M('#3a2a1a'), 0, gb + 2.65, gz + GD / 2 + 0.25, t);
        U.mesh(new THREE.CylinderGeometry(0.14,0.24,0.32,12,1,true), U.M('#c9932f'), 0, gb + 2.3, gz + GD / 2 + 0.25, t);
        const mz = hz + D / 2 + 1.2;
        U.mesh(U.roundedBox(0.9, 0.5, 0.9, 0.05), stone, -4.6, y0 + 0.6, mz, t);
        U.mesh(U.cylGeo(0.12, 0.16, 7, 8), gold, -4.6, y0 + 4.3, mz, t);
        for (let k = 0; k < 6; k++)
            U.mesh(U.cylGeo(0.2, 0.2, 0.08, 8), gold, -4.6, y0 + 1.6 + k * 0.9, mz, t);
        const kolam = wsPlane(t, 2.6, 2.6, (x, w, h) => {
            const cxp = w / 2
              , cyp = h / 2
              , cols = ['#e0473a', '#e9b949', '#2f9e4f', '#3d7fd1', '#c2378f'];
            for (let r = 5; r >= 1; r--) {
                x.fillStyle = cols[r % 5];
                x.beginPath();
                for (let a = 0; a <= 64; a++) {
                    const th = a / 64 * Math.PI * 2
                      , rr = r * 22 + Math.sin(th * 8) * 7;
                    x.lineTo(cxp + Math.cos(th) * rr, cyp + Math.sin(th) * rr);
                }
                x.fill();
            }
            x.fillStyle = '#fffaf0';
            for (let a = 0; a < 16; a++) {
                const th = a / 16 * Math.PI * 2;
                x.beginPath();
                x.arc(cxp + Math.cos(th) * 112, cyp + Math.sin(th) * 112, 6, 0, 7);
                x.fill();
            }
            x.beginPath();
            x.arc(cxp, cyp, 12, 0, 7);
            x.fill();
        }
        , 0, y0 + 0.37, gz + GD / 2 + 2.6, 256, 256);
        kolam.rotation.x = -Math.PI / 2;
        U.mesh(U.roundedBox(0.9, 0.35, 0.7, 0.05), U.M('#7f7a72'), 3.6, y0 + 0.52, gz + GD / 2 + 1.3, t);
        for (const [cx2,cz2] of [[3.4, 0.05], [3.8, -0.1]]) {
            const h2 = U.mesh(new THREE.SphereGeometry(0.16,10,6,0,Math.PI * 2,0,Math.PI / 2), U.M('#7a4a26'), cx2, y0 + 0.7, gz + GD / 2 + 1.3 + cz2, t);
            h2.rotation.x = Math.PI;
        }
        U.mesh(U.roundedBox(1.8, 0.8, 0.5, 0.04), U.M('#8a5a35'), -3.4, y0 + 0.75, gz + GD / 2 + 1.3, t);
        const sg = U.signMesh('KUIL SRI GANESAR', '#c0392b', '#ffd34d', 4.4, 0.7, t, 0, gb + 3.25, gz + GD / 2 + 0.06);
        sg.userData.noBatch = true;
        const sg2 = U.signMesh('SILA TANGGALKAN KASUT · PLEASE REMOVE FOOTWEAR', '#fffaf0', '#c0392b', 3.6, 0.36, t, -3.4, y0 + 1.5, gz + GD / 2 + 1.06);
        sg2.userData.noBatch = true;
        const F = wsFrame(o);
        B.localBox(ctx, o, 0, hz, W, D, H + 5);
        for (const sx of [-1, 1])
            B.localBox(ctx, o, sx * 2.35, gz, 2.5, GD, 9);
        B.localBox(ctx, o, -4.6, mz, 0.9, 0.9, 8);
        B.localBox(ctx, o, 3.6, gz + GD / 2 + 1.3, 0.9, 0.7, 0.6);
        B.localBox(ctx, o, -3.4, gz + GD / 2 + 1.3, 1.8, 0.5, 1);
        ctx.mapRect(o.x, o.z, F.along ? W + 4 : D + 9, F.along ? D + 9 : W + 4, '#f6d7a8');
        if (ctx.clear)
            for (const lx of [-6, 0, 6]) {
                const [cx,cz] = F.rx(lx, gz + 5);
                ctx.clear(cx, cz, 5);
            }
        const [px,pz] = F.rx(0, gz + GD / 2 + 0.7);
        if (ctx.poi)
            ctx.poi('kuil', {
                name: 'Kuil Sri Ganesar',
                x: px,
                z: pz,
                icon: 'kuil',
                color: '#e58a2b',
                r: 2.0,
                out: [F.s * 3.0, F.c * 3.0]
            });
    }
    ;

}
)();
