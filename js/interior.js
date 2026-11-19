// Indoor rooms with an Animal Crossing style fixed camera. Room spans x -8..8, z -6..6; the front (z = +6) is open to the camera.
(function() {
    const MGC = (window.MGC = window.MGC || {});
    const U = MGC.util;

    const solid = (colliders, mesh) => {
        colliders.push(U.boxCollider(mesh));
        return mesh;
    }
    ;

    function canvasTex(w, h, draw, repeat) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        draw(c.getContext('2d'), w, h);
        const t = new THREE.CanvasTexture(c);
        if (repeat) {
            t.wrapS = t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(repeat[0], repeat[1]);
        }
        return t;
    }
    const texMat = t => new THREE.MeshToonMaterial({
        map: t,
        gradientMap: U.grad
    });

    // ---------------- Home surfaces: wall paint / wallpaper and floor tiles you buy and put in your house ----------------
    // (looks from Malaysian homes today: Japandi beige & light oak, tropical sage & rattan, terrazzo, polished concrete,
    // heritage Peranakan tiles and batik; each floor pattern is one canvas covering m metres, each wall canvas 4.6 m tall)
    const seeded = n => () => ((n = (n * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const band = (x, c) => {
        x.fillStyle = c;
        x.fillRect(0, 116, 64, 12);
        x.fillStyle = 'rgba(0,0,0,.12)';
        x.fillRect(0, 115, 64, 1);
    }
    ;
    const paint = (col, bandC) => x => {
        x.fillStyle = col;
        x.fillRect(0, 0, 64, 128);
        band(x, bandC);
    }
    ;
    MGC.HOME_WALLS = [{
        id: 'putih',
        name: 'Cat Putih Susu',
        col: '#f6f1e7',
        price: 60,
        draw: paint('#f6f1e7', '#c9b79a')
    }, {
        id: 'beige',
        name: 'Cat Beige Japandi',
        col: '#e8dcc6',
        price: 75,
        draw: paint('#e8dcc6', '#a9855c')
    }, {
        id: 'sage',
        name: 'Cat Hijau Sage',
        col: '#b9c7a8',
        price: 75,
        draw: paint('#b9c7a8', '#f3eee2')
    }, {
        id: 'terracotta',
        name: 'Cat Terracotta Lembut',
        col: '#d99a7a',
        price: 80,
        draw: paint('#d99a7a', '#f3e6d6')
    }, {
        id: 'biru',
        name: 'Cat Biru Laut',
        col: '#9cc3d5',
        price: 75,
        draw: paint('#9cc3d5', '#ffffff')
    }, {
        id: 'mustard',
        name: 'Cat Kuning Mustard',
        col: '#e3b74f',
        price: 80,
        draw: paint('#e3b74f', '#5b4a2e')
    }, {
        id: 'pink',
        name: 'Cat Pink Pastel',
        col: '#f2c4c9',
        price: 75,
        draw: paint('#f2c4c9', '#ffffff')
    }, {
        id: 'zamrud',
        name: 'Cat Hijau Zamrud',
        col: '#2f6b55',
        price: 95,
        draw: paint('#2f6b55', '#c9a24a')
    }, {
        id: 'navy',
        name: 'Cat Biru Gelap',
        col: '#2c3e5c',
        price: 95,
        draw: paint('#2c3e5c', '#d8c39a')
    }, {
        id: 'konkrit',
        name: 'Dinding Simen Konkrit',
        col: '#b8b6b0',
        price: 140,
        draw: x => {
            const r = seeded(7);
            x.fillStyle = '#b8b6b0';
            x.fillRect(0, 0, 64, 128);
            for (let i = 0; i < 160; i++) {
                x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '60,60,60'},${0.04 + r() * 0.06})`;
                x.fillRect(r() * 64, r() * 128, 2 + r() * 6, 2 + r() * 6);
            }
            x.fillStyle = 'rgba(0,0,0,.08)';
            x.fillRect(0, 63, 64, 1);
            band(x, '#8f8c86');
        }
    }, {
        id: 'panelkayu',
        name: 'Panel Kayu Bergaris (Japandi)',
        col: '#c9a26a',
        price: 260,
        draw: x => {
            x.fillStyle = '#efe6d6';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#c9a26a';
            x.fillRect(0, 60, 64, 56);
            x.fillStyle = '#a77f4c';
            for (let i = 0; i < 64; i += 6)
                x.fillRect(i, 60, 2, 56);
            band(x, '#7a5a35');
        }
    }, {
        id: 'batik',
        name: 'Kertas Dinding Batik',
        col: '#8a3b12',
        price: 220,
        draw: x => {
            x.fillStyle = '#f4e3c3';
            x.fillRect(0, 0, 64, 128);
            for (const [cx,cy,c] of [[16, 20, '#b8483a'], [48, 52, '#8a3b12'], [16, 84, '#c98a2a'], [48, 108, '#b8483a']]) {
                x.fillStyle = c;
                for (let k = 0; k < 5; k++) {
                    const a = k * 1.2566;
                    x.beginPath();
                    x.ellipse(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6, 5, 3, a, 0, 7);
                    x.fill();
                }
                x.fillStyle = '#ffd34d';
                x.beginPath();
                x.arc(cx, cy, 2.5, 0, 7);
                x.fill();
                x.strokeStyle = '#5f7a3a';
                x.lineWidth = 1.5;
                x.beginPath();
                x.moveTo(cx + 8, cy + 6);
                x.quadraticCurveTo(cx + 16, cy + 14, cx + 10, cy + 22);
                x.stroke();
            }
            band(x, '#6b2e10');
        }
    }, {
        id: 'tropika',
        name: 'Kertas Dinding Daun Tropika',
        col: '#3f7a4f',
        price: 220,
        draw: x => {
            x.fillStyle = '#eef0e2';
            x.fillRect(0, 0, 64, 128);
            const r = seeded(3);
            for (let i = 0; i < 9; i++) {
                const cx = r() * 64
                  , cy = r() * 112
                  , a = r() * 6.28;
                x.fillStyle = ['#3f7a4f', '#5f9a5a', '#2f6b55'][i % 3];
                x.save();
                x.translate(cx, cy);
                x.rotate(a);
                x.beginPath();
                x.ellipse(0, 0, 13, 5, 0, 0, 7);
                x.fill();
                x.strokeStyle = 'rgba(255,255,255,.5)';
                x.lineWidth = 1;
                x.beginPath();
                x.moveTo(-12, 0);
                x.lineTo(12, 0);
                x.stroke();
                x.restore();
            }
            band(x, '#2f5a3a');
        }
    }, {
        id: 'peranakandado',
        name: 'Dado Jubin Peranakan',
        col: '#3d7fa6',
        price: 300,
        draw: x => {
            x.fillStyle = '#f6efe0';
            x.fillRect(0, 0, 64, 128);
            for (let j = 0; j < 4; j++)
                for (let i = 0; i < 4; i++) {
                    const px = i * 16
                      , py = 64 + j * 13;
                    x.fillStyle = (i + j) % 2 ? '#3d7fa6' : '#e9ddc0';
                    x.fillRect(px, py, 16, 13);
                    x.fillStyle = (i + j) % 2 ? '#e9ddc0' : '#b8483a';
                    x.beginPath();
                    x.arc(px + 8, py + 6.5, 4, 0, 7);
                    x.fill();
                }
            band(x, '#2c4a5c');
        }
    }, // the five newer themes
    {
        id: 'awanpastel',
        name: 'Kertas Dinding Awan Pastel',
        col: '#cfe3ff',
        price: 220,
        draw: x => {
            x.fillStyle = '#e6f0ff';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#ffffff';
            for (const [cx,cy] of [[14, 20], [46, 46], [18, 78], [50, 100]]) {
                for (const [dx,r] of [[-7, 6], [0, 8], [7, 6]]) {
                    x.beginPath();
                    x.arc(cx + dx, cy, r, 0, 7);
                    x.fill();
                }
            }
            x.fillStyle = '#ffc8dd';
            for (const [sx,sy] of [[40, 14], [8, 52], [36, 72], [12, 108]]) {
                x.beginPath();
                x.arc(sx, sy, 2.2, 0, 7);
                x.fill();
            }
            band(x, '#ffc8dd');
        }
    }, {
        id: 'gelapneon',
        name: 'Dinding Gelap Garis Neon',
        col: '#1b1f2a',
        price: 260,
        draw: x => {
            x.fillStyle = '#1b1f2a';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#7a3fd0';
            x.fillRect(0, 46, 64, 3);
            x.fillStyle = '#00e5ff';
            x.fillRect(0, 52, 64, 2);
            x.fillStyle = 'rgba(255,255,255,.04)';
            for (let i = 0; i < 64; i += 8)
                x.fillRect(i, 0, 1, 128);
            band(x, '#2c3038');
        }
    }, {
        id: 'damask',
        name: 'Kertas Dinding Damask Emas',
        col: '#4a1f2a',
        price: 480,
        draw: x => {
            x.fillStyle = '#4a1f2a';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#c9a24a';
            for (const [cx,cy] of [[16, 24], [48, 56], [16, 88], [48, 120]]) {
                x.beginPath();
                x.ellipse(cx, cy, 7, 12, 0, 0, 7);
                x.fill();
                x.fillStyle = '#4a1f2a';
                x.beginPath();
                x.ellipse(cx, cy, 3, 7, 0, 0, 7);
                x.fill();
                x.fillStyle = '#c9a24a';
                for (const s of [-1, 1]) {
                    x.beginPath();
                    x.arc(cx + s * 9, cy - 8, 3, 0, 7);
                    x.fill();
                }
            }
            band(x, '#c9a24a');
        }
    }, {
        id: 'pudina',
        name: 'Cat Hijau Pudina Retro',
        col: '#a8d8c0',
        price: 90,
        draw: x => {
            x.fillStyle = '#a8d8c0';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#f3eee2';
            x.fillRect(0, 70, 64, 46);
            x.fillStyle = '#7a4f30';
            x.fillRect(0, 68, 64, 3);
            band(x, '#7a4f30');
        }
    }, {
        id: 'bata',
        name: 'Dinding Bata Merah',
        col: '#a0482e',
        price: 320,
        draw: x => {
            const r = seeded(21);
            x.fillStyle = '#d8cfc2';
            x.fillRect(0, 0, 64, 128);
            for (let j = 0; j < 16; j++)
                for (let i = -1; i < 4; i++) {
                    const px = i * 21 + (j % 2) * 10
                      , py = j * 8;
                    x.fillStyle = ['#a0482e', '#b25334', '#8e3f28', '#9a4a30'][Math.floor(r() * 4)];
                    x.fillRect(px + 1, py + 1, 19, 6);
                }
        }
    }, // more choice (Nov 2026): colours, stripes, songket, bunga raya, hexagons, dark wainscot, subway tiles, a starry night
    {
        id: 'lavender',
        name: 'Cat Ungu Lavender',
        col: '#c9b6e4',
        price: 80,
        draw: paint('#c9b6e4', '#ffffff')
    }, {
        id: 'coral',
        name: 'Cat Coral Senja',
        col: '#f2937a',
        price: 85,
        draw: paint('#f2937a', '#fff3e6')
    }, {
        id: 'jalur',
        name: 'Kertas Dinding Jalur Pastel',
        col: '#f6d6e0',
        price: 180,
        draw: x => {
            for (let i = 0; i < 8; i++) {
                x.fillStyle = ['#f6d6e0', '#fff6f0', '#d8ecf2', '#fff6f0'][i % 4];
                x.fillRect(i * 8, 0, 8, 128);
            }
            x.fillStyle = 'rgba(255,255,255,.35)';
            for (let i = 0; i < 8; i++)
                x.fillRect(i * 8 + 3, 0, 1, 128);
            band(x, '#ffffff');
        }
    }, {
        id: 'songketdinding',
        name: 'Kertas Dinding Songket Emas',
        col: '#7a1f3a',
        price: 420,
        draw: x => {
            x.fillStyle = '#7a1f3a';
            x.fillRect(0, 0, 64, 128);
            x.strokeStyle = '#d9b44a';
            x.lineWidth = 2;
            for (let j = -1; j < 9; j++)
                for (let i = -1; i < 3; i++) {
                    const cx = i * 32 + (j % 2) * 16 + 16
                      , cy = j * 16;
                    x.beginPath();
                    x.moveTo(cx, cy - 8);
                    x.lineTo(cx + 8, cy);
                    x.lineTo(cx, cy + 8);
                    x.lineTo(cx - 8, cy);
                    x.closePath();
                    x.stroke();
                    x.fillStyle = '#f2d27a';
                    x.fillRect(cx - 1.5, cy - 1.5, 3, 3);
                }
            x.fillStyle = '#d9b44a';
            x.fillRect(0, 0, 64, 3);
            band(x, '#d9b44a');
        }
    }, {
        id: 'bunga',
        name: 'Kertas Dinding Bunga Raya',
        col: '#fbe9e4',
        price: 240,
        draw: x => {
            x.fillStyle = '#fbe9e4';
            x.fillRect(0, 0, 64, 128);
            const fl = (cx, cy, s2) => {
                x.fillStyle = '#e0473a';
                for (let k = 0; k < 5; k++) {
                    const a = k * 1.2566;
                    x.beginPath();
                    x.ellipse(cx + Math.cos(a) * 5 * s2, cy + Math.sin(a) * 5 * s2, 5 * s2, 3.4 * s2, a, 0, 7);
                    x.fill();
                }
                x.fillStyle = '#ffd34d';
                x.beginPath();
                x.arc(cx, cy, 2 * s2, 0, 7);
                x.fill();
                x.strokeStyle = '#4f8a4a';
                x.lineWidth = 1.5;
                x.beginPath();
                x.moveTo(cx + 6 * s2, cy + 6 * s2);
                x.lineTo(cx + 12 * s2, cy + 14 * s2);
                x.stroke();
            }
            ;
            for (const [cx,cy,s2] of [[16, 18, 1], [48, 48, 0.8], [18, 78, 0.9], [50, 102, 1], [0, 48, 0.8], [64, 18, 1], [-14, 102, 1]])
                fl(cx, cy, s2);
            band(x, '#c8302a');
        }
    }, {
        id: 'geometri',
        name: 'Kertas Dinding Heksagon',
        col: '#e6e2d8',
        price: 200,
        draw: x => {
            x.fillStyle = '#e6e2d8';
            x.fillRect(0, 0, 64, 128);
            x.strokeStyle = '#a9a294';
            x.lineWidth = 1.5;
            const R = 8;
            for (let j = -1; j < 11; j++)
                for (let i = -1; i < 4; i++) {
                    const cx = i * R * 3 + (j % 2) * R * 1.5
                      , cy = j * R * 0.866 * 1.5;
                    x.beginPath();
                    for (let k = 0; k < 6; k++) {
                        const a = k * Math.PI / 3;
                        x.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
                    }
                    x.closePath();
                    x.stroke();
                }
            band(x, '#8a8478');
        }
    }, {
        id: 'kayugelap',
        name: 'Panel Kayu Gelap Klasik',
        col: '#4a2e1a',
        price: 360,
        draw: x => {
            x.fillStyle = '#efe6d6';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#4a2e1a';
            x.fillRect(0, 70, 64, 58);
            x.fillStyle = '#5c3a22';
            x.fillRect(4, 76, 24, 34);
            x.fillRect(36, 76, 24, 34);
            x.strokeStyle = '#2e1a0e';
            x.lineWidth = 1.5;
            x.strokeRect(4, 76, 24, 34);
            x.strokeRect(36, 76, 24, 34);
            x.fillStyle = '#2e1a0e';
            x.fillRect(0, 68, 64, 4);
            band(x, '#2e1a0e');
        }
    }, {
        id: 'jubindapur',
        name: 'Jubin Subway Putih',
        col: '#f4f4f0',
        price: 260,
        draw: x => {
            x.fillStyle = '#c9c6be';
            x.fillRect(0, 0, 64, 128);
            for (let j = 0; j < 16; j++)
                for (let i = -1; i < 3; i++) {
                    const px = i * 32 + (j % 2) * 16;
                    x.fillStyle = (i + j) % 3 ? '#f7f7f3' : '#eeeee8';
                    x.fillRect(px + 1, j * 8 + 1, 30, 6);
                    x.fillStyle = 'rgba(255,255,255,.7)';
                    x.fillRect(px + 2, j * 8 + 1.5, 26, 1);
                }
            band(x, '#bdb9b0');
        }
    }, {
        id: 'langit',
        name: 'Kertas Dinding Langit Malam',
        col: '#1d2a5a',
        price: 320,
        draw: x => {
            const g = x.createLinearGradient(0, 0, 0, 128);
            g.addColorStop(0, '#141d44');
            g.addColorStop(1, '#2c3f7a');
            x.fillStyle = g;
            x.fillRect(0, 0, 64, 128);
            const r = seeded(31);
            for (let i = 0; i < 40; i++) {
                x.fillStyle = r() < 0.2 ? '#ffe9a8' : '#ffffff';
                const s2 = r() * 1.6 + 0.4;
                x.fillRect(r() * 64, r() * 112, s2, s2);
            }
            x.fillStyle = '#fff3c4';
            x.beginPath();
            x.arc(44, 28, 7, 0, 7);
            x.fill();
            x.fillStyle = '#141d44';
            x.beginPath();
            x.arc(47, 26, 6, 0, 7);
            x.fill();
            band(x, '#0e1530');
        }
    }, ];
    const plank = (base, line, grain) => x => {
        const r = seeded(11);
        x.fillStyle = base;
        x.fillRect(0, 0, 128, 128);
        for (let j = 0; j < 8; j++) {
            const off = (j % 2) * 64 + (j % 3) * 10;
            x.fillStyle = `rgba(0,0,0,${0.02 + r() * 0.05})`;
            x.fillRect(0, j * 16, 128, 16);
            x.fillStyle = line;
            x.fillRect(0, j * 16, 128, 1);
            x.fillRect(off % 128, j * 16, 1, 16);
            x.fillRect((off + 64) % 128, j * 16, 1, 16);
            x.strokeStyle = grain;
            x.lineWidth = 0.6;
            for (let k = 0; k < 3; k++) {
                x.beginPath();
                const y = j * 16 + 3 + k * 4 + r() * 2;
                x.moveTo(0, y);
                x.bezierCurveTo(40, y + r() * 3, 80, y - r() * 3, 128, y);
                x.stroke();
            }
        }
    }
    ;
    MGC.HOME_FLOORS = [{
        id: 'oak',
        name: 'Lantai Vinyl Oak Cerah',
        col: '#d9b98c',
        price: 180,
        m: 2.4,
        draw: plank('#d9b98c', '#b8956a', 'rgba(140,100,60,.25)')
    }, {
        id: 'walnut',
        name: 'Lantai Kayu Walnut',
        col: '#6b4428',
        price: 260,
        m: 2.4,
        draw: plank('#7a4f30', '#4a2e1a', 'rgba(30,15,5,.3)')
    }, {
        id: 'herringbone',
        name: 'Lantai Herringbone',
        col: '#c9a26a',
        price: 320,
        m: 1.6,
        draw: x => {
            x.fillStyle = '#c9a26a';
            x.fillRect(0, 0, 128, 128);
            for (let j = -2; j < 10; j++)
                for (let i = -2; i < 10; i++) {
                    const px = i * 16 + (j % 2) * 8
                      , py = j * 16;
                    x.fillStyle = (i + j) % 3 ? '#c49a62' : '#d4ae78';
                    x.save();
                    x.translate(px, py);
                    x.rotate(((i + j) % 2 ? 1 : -1) * Math.PI / 4);
                    x.fillRect(-11, -3.5, 22, 7);
                    x.strokeStyle = '#9a7444';
                    x.lineWidth = 0.8;
                    x.strokeRect(-11, -3.5, 22, 7);
                    x.restore();
                }
        }
    }, {
        id: 'terrazzo',
        name: 'Jubin Terrazzo',
        col: '#e9e4da',
        price: 280,
        m: 2.4,
        draw: x => {
            const r = seeded(5);
            x.fillStyle = '#e9e4da';
            x.fillRect(0, 0, 128, 128);
            for (let i = 0; i < 130; i++) {
                x.fillStyle = ['#b8483a', '#3d7fa6', '#2c2620', '#c9a26a', '#9aa3ad', '#5f9a5a'][Math.floor(r() * 6)];
                x.beginPath();
                x.ellipse(r() * 128, r() * 128, 0.8 + r() * 2.6, 0.6 + r() * 1.8, r() * 3, 0, 7);
                x.fill();
            }
            x.fillStyle = 'rgba(0,0,0,.08)';
            x.fillRect(0, 0, 128, 1);
            x.fillRect(0, 0, 1, 128);
        }
    }, {
        id: 'marmar',
        name: 'Jubin Marmar Putih',
        col: '#f2f0ec',
        price: 380,
        m: 2.4,
        draw: x => {
            const r = seeded(9);
            x.fillStyle = '#f2f0ec';
            x.fillRect(0, 0, 128, 128);
            x.strokeStyle = 'rgba(120,120,130,.35)';
            for (let k = 0; k < 6; k++) {
                x.lineWidth = 0.6 + r();
                x.beginPath();
                let px = r() * 128
                  , py = 0;
                x.moveTo(px, py);
                for (let s2 = 0; s2 < 8; s2++) {
                    px += (r() - 0.5) * 30;
                    py += 16;
                    x.lineTo(px, py);
                }
                x.stroke();
            }
            x.fillStyle = 'rgba(0,0,0,.12)';
            x.fillRect(0, 0, 128, 1);
            x.fillRect(0, 0, 1, 128);
            x.fillRect(0, 64, 128, 1);
            x.fillRect(64, 0, 1, 128);
        }
    }, {
        id: 'peranakan',
        name: 'Jubin Peranakan',
        col: '#3d7fa6',
        price: 360,
        m: 1.2,
        draw: x => {
            for (let j = 0; j < 4; j++)
                for (let i = 0; i < 4; i++) {
                    const px = i * 32
                      , py = j * 32;
                    x.fillStyle = '#f2e8d2';
                    x.fillRect(px, py, 32, 32);
                    x.fillStyle = '#3d7fa6';
                    for (const [ax,ay] of [[0, 0], [32, 0], [0, 32], [32, 32]]) {
                        x.beginPath();
                        x.arc(px + ax, py + ay, 10, 0, 7);
                        x.fill();
                    }
                    x.fillStyle = '#b8483a';
                    for (let k = 0; k < 4; k++) {
                        const a = k * Math.PI / 2 + Math.PI / 4;
                        x.beginPath();
                        x.ellipse(px + 16 + Math.cos(a) * 6, py + 16 + Math.sin(a) * 6, 5, 2.6, a, 0, 7);
                        x.fill();
                    }
                    x.fillStyle = '#5f9a5a';
                    x.beginPath();
                    x.arc(px + 16, py + 16, 3, 0, 7);
                    x.fill();
                    x.fillStyle = 'rgba(0,0,0,.15)';
                    x.fillRect(px, py, 32, 1);
                    x.fillRect(px, py, 1, 32);
                }
        }
    }, {
        id: 'catur',
        name: 'Jubin Catur Hitam Putih',
        col: '#2c2620',
        price: 220,
        m: 1.2,
        draw: x => {
            for (let j = 0; j < 4; j++)
                for (let i = 0; i < 4; i++) {
                    x.fillStyle = (i + j) % 2 ? '#2c2620' : '#f2efe8';
                    x.fillRect(i * 32, j * 32, 32, 32);
                }
        }
    }, {
        id: 'simen',
        name: 'Lantai Simen Licin',
        col: '#a9a7a2',
        price: 200,
        m: 4,
        draw: x => {
            const r = seeded(13);
            x.fillStyle = '#a9a7a2';
            x.fillRect(0, 0, 128, 128);
            for (let i = 0; i < 300; i++) {
                x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '40,40,40'},${0.03 + r() * 0.05})`;
                x.beginPath();
                x.arc(r() * 128, r() * 128, 1 + r() * 7, 0, 7);
                x.fill();
            }
            x.fillStyle = 'rgba(0,0,0,.1)';
            x.fillRect(0, 0, 128, 1);
            x.fillRect(0, 0, 1, 128);
        }
    }, {
        id: 'teraco',
        name: 'Jubin Terracotta',
        col: '#b8643a',
        price: 240,
        m: 1.2,
        draw: x => {
            for (let j = 0; j < 4; j++)
                for (let i = 0; i < 4; i++) {
                    const px = i * 32 + (j % 2) * 16
                      , py = j * 32;
                    for (const ox of [-128, 0]) {
                        x.fillStyle = ['#b8643a', '#c4703f', '#a95a32'][(i * 3 + j) % 3];
                        x.fillRect(px + ox, py, 30, 30);
                        x.fillRect(px + ox + 128, py, 30, 30);
                    }
                }
            x.fillStyle = 'rgba(240,225,200,.5)';
            for (let j = 0; j < 4; j++)
                x.fillRect(0, j * 32 + 30, 128, 2);
        }
    }, {
        id: 'mozek',
        name: 'Jubin Mozek Kampung',
        col: '#3fa6a0',
        price: 160,
        m: 0.8,
        draw: x => {
            const r = seeded(17);
            for (let j = 0; j < 16; j++)
                for (let i = 0; i < 16; i++) {
                    x.fillStyle = ['#3fa6a0', '#f2efe8', '#e3b74f', '#3d7fa6', '#f2efe8'][Math.floor(r() * 5)];
                    x.fillRect(i * 8 + 0.5, j * 8 + 0.5, 7, 7);
                }
        }
    }, // the five newer themes
    {
        id: 'pastelkayu',
        name: 'Lantai Kayu Putih Pastel',
        col: '#f1e6ea',
        price: 240,
        m: 2.4,
        draw: plank('#f1e6ea', '#dccbd2', 'rgba(200,150,170,.18)')
    }, {
        id: 'karpetgamer',
        name: 'Karpet Jubin Hitam',
        col: '#22262e',
        price: 220,
        m: 1.2,
        draw: x => {
            for (let j = 0; j < 4; j++)
                for (let i = 0; i < 4; i++) {
                    x.fillStyle = (i + j) % 2 ? '#22262e' : '#2a2f38';
                    x.fillRect(i * 32, j * 32, 32, 32);
                    x.fillStyle = 'rgba(0,229,255,.12)';
                    x.fillRect(i * 32, j * 32, 32, 1);
                }
        }
    }, {
        id: 'marmarhitam',
        name: 'Jubin Marmar Hitam Emas',
        col: '#1b1b20',
        price: 690,
        m: 2.4,
        draw: x => {
            const r = seeded(23);
            x.fillStyle = '#1b1b20';
            x.fillRect(0, 0, 128, 128);
            x.strokeStyle = 'rgba(214,175,74,.55)';
            for (let k = 0; k < 5; k++) {
                x.lineWidth = 0.8 + r();
                x.beginPath();
                let px = r() * 128
                  , py = 0;
                x.moveTo(px, py);
                while (py < 128) {
                    px += (r() - 0.5) * 24;
                    py += 10 + r() * 14;
                    x.lineTo(px, py);
                }
                x.stroke();
            }
            x.fillStyle = 'rgba(214,175,74,.6)';
            x.fillRect(0, 0, 128, 1);
            x.fillRect(0, 0, 1, 128);
        }
    }, {
        id: 'linoleum',
        name: 'Lantai Linoleum Bunga',
        col: '#c9b07a',
        price: 160,
        m: 1.2,
        draw: x => {
            x.fillStyle = '#e8d8b0';
            x.fillRect(0, 0, 128, 128);
            for (let j = 0; j < 4; j++)
                for (let i = 0; i < 4; i++) {
                    const cx = i * 32 + 16
                      , cy = j * 32 + 16;
                    x.fillStyle = (i + j) % 2 ? '#c9b07a' : '#b8643a';
                    for (let k = 0; k < 4; k++) {
                        const a = k * Math.PI / 2;
                        x.beginPath();
                        x.ellipse(cx + Math.cos(a) * 7, cy + Math.sin(a) * 7, 6, 3.5, a, 0, 7);
                        x.fill();
                    }
                    x.fillStyle = '#6faa8a';
                    x.beginPath();
                    x.arc(cx, cy, 3.5, 0, 7);
                    x.fill();
                }
        }
    }, // more choice (Nov 2026): bamboo, hexagon tiles, sea-blue mosaic, grey oak, soft carpet, chevron, rose marble, dark terrazzo, Moroccan
    {
        id: 'buluh',
        name: 'Lantai Buluh',
        col: '#d9bf7a',
        price: 220,
        m: 2.0,
        draw: x => {
            x.fillStyle = '#d9bf7a';
            x.fillRect(0, 0, 128, 128);
            for (let j = 0; j < 16; j++) {
                const off = (j % 2) * 40;
                x.fillStyle = j % 2 ? '#d2b670' : '#e0c784';
                x.fillRect(0, j * 8, 128, 7);
                x.fillStyle = 'rgba(120,90,40,.45)';
                for (let i = 0; i < 4; i++)
                    x.fillRect((off + i * 40) % 128, j * 8, 2, 7);
                x.fillStyle = 'rgba(120,90,40,.25)';
                x.fillRect(0, j * 8 + 7, 128, 1);
            }
        }
    }, {
        id: 'heksagon',
        name: 'Jubin Heksagon Putih',
        col: '#f2f2ee',
        price: 300,
        m: 1.2,
        draw: x => {
            x.fillStyle = '#a9a7a2';
            x.fillRect(0, 0, 128, 128);
            const R = 11;
            for (let j = -1; j < 9; j++)
                for (let i = -1; i < 5; i++) {
                    const cx = i * R * 3 + (j % 2) * R * 1.5 + 8
                      , cy = j * R * 0.866 * 2 + 8;
                    x.fillStyle = (i * 7 + j * 3) % 5 ? '#f4f4f0' : '#e2e2dc';
                    x.beginPath();
                    for (let k = 0; k < 6; k++) {
                        const a = k * Math.PI / 3;
                        x.lineTo(cx + Math.cos(a) * (R - 1), cy + Math.sin(a) * (R - 1));
                    }
                    x.closePath();
                    x.fill();
                }
        }
    }, {
        id: 'mozekbiru',
        name: 'Jubin Mozek Biru Laut',
        col: '#3d8fc6',
        price: 260,
        m: 1.4,
        draw: x => {
            const r = seeded(41);
            x.fillStyle = '#e8f2f6';
            x.fillRect(0, 0, 128, 128);
            for (let j = 0; j < 16; j++)
                for (let i = 0; i < 16; i++) {
                    x.fillStyle = ['#3d8fc6', '#6fb6dc', '#2f6fa0', '#bfe3f2', '#ffffff'][Math.floor(r() * 5)];
                    x.fillRect(i * 8 + 0.8, j * 8 + 0.8, 6.4, 6.4);
                }
        }
    }, {
        id: 'kayukelabu',
        name: 'Lantai Kayu Kelabu Moden',
        col: '#a59d92',
        price: 280,
        m: 2.4,
        draw: plank('#a9a196', '#8a8278', 'rgba(60,55,50,.22)')
    }, {
        id: 'karpetkelabu',
        name: 'Karpet Kelabu Lembut',
        col: '#9aa0a8',
        price: 240,
        m: 3,
        draw: x => {
            const r = seeded(17);
            x.fillStyle = '#9aa0a8';
            x.fillRect(0, 0, 128, 128);
            for (let i = 0; i < 900; i++) {
                x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.07)';
                x.fillRect(r() * 128, r() * 128, 1.5, 1.5);
            }
        }
    }, {
        id: 'chevron',
        name: 'Lantai Chevron Oak',
        col: '#cfa66e',
        price: 380,
        m: 1.6,
        draw: x => {
            x.fillStyle = '#b48a52';
            x.fillRect(0, 0, 128, 128);
            for (let j = -1; j < 9; j++)
                for (let i = 0; i < 4; i++) {
                    const cx = i * 32
                      , cy = j * 16;
                    x.fillStyle = (i + j) % 2 ? '#d4ac72' : '#c79c62';
                    x.beginPath();
                    x.moveTo(cx, cy);
                    x.lineTo(cx + 16, cy + 10);
                    x.lineTo(cx + 16, cy + 24);
                    x.lineTo(cx, cy + 14);
                    x.closePath();
                    x.fill();
                    x.fillStyle = (i + j) % 2 ? '#c99f66' : '#d9b47c';
                    x.beginPath();
                    x.moveTo(cx + 16, cy + 10);
                    x.lineTo(cx + 32, cy);
                    x.lineTo(cx + 32, cy + 14);
                    x.lineTo(cx + 16, cy + 24);
                    x.closePath();
                    x.fill();
                }
        }
    }, {
        id: 'marmarpink',
        name: 'Jubin Marmar Pink Rose',
        col: '#f2d8dc',
        price: 460,
        m: 2.4,
        draw: x => {
            const r = seeded(29);
            x.fillStyle = '#f4dde0';
            x.fillRect(0, 0, 128, 128);
            x.strokeStyle = 'rgba(190,120,135,.45)';
            for (let k = 0; k < 6; k++) {
                x.lineWidth = 0.8 + r();
                x.beginPath();
                let px = r() * 128
                  , py = 0;
                x.moveTo(px, py);
                while (py < 128) {
                    px += (r() - 0.5) * 22;
                    py += 10 + r() * 12;
                    x.lineTo(px, py);
                }
                x.stroke();
            }
            x.fillStyle = 'rgba(255,255,255,.5)';
            x.fillRect(0, 63, 128, 1.5);
            x.fillRect(63, 0, 1.5, 128);
        }
    }, {
        id: 'terrazzogelap',
        name: 'Jubin Terrazzo Gelap',
        col: '#3a3a40',
        price: 340,
        m: 2.4,
        draw: x => {
            const r = seeded(37);
            x.fillStyle = '#3a3a40';
            x.fillRect(0, 0, 128, 128);
            for (let i = 0; i < 140; i++) {
                x.fillStyle = ['#e9e4da', '#c9a24a', '#b8483a', '#7a838f', '#ffffff'][Math.floor(r() * 5)];
                x.beginPath();
                x.ellipse(r() * 128, r() * 128, 0.8 + r() * 2.6, 0.6 + r() * 1.8, r() * 3, 0, 7);
                x.fill();
            }
        }
    }, {
        id: 'maroko',
        name: 'Jubin Corak Maroko',
        col: '#2f6f8a',
        price: 420,
        m: 1.2,
        draw: x => {
            x.fillStyle = '#f2ead8';
            x.fillRect(0, 0, 128, 128);
            for (let j = 0; j < 4; j++)
                for (let i = 0; i < 4; i++) {
                    const cx = i * 32 + 16
                      , cy = j * 32 + 16;
                    x.fillStyle = '#2f6f8a';
                    x.beginPath();
                    for (let k = 0; k < 8; k++) {
                        const a = k * Math.PI / 4
                          , rr = k % 2 ? 7 : 14;
                        x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
                    }
                    x.closePath();
                    x.fill();
                    x.fillStyle = '#e3b74f';
                    x.beginPath();
                    x.arc(cx, cy, 4, 0, 7);
                    x.fill();
                    x.fillStyle = '#b8643a';
                    for (const [dx,dy] of [[-16, -16], [16, -16], [-16, 16], [16, 16]]) {
                        x.beginPath();
                        x.arc(cx + dx, cy + dy, 3, 0, 7);
                        x.fill();
                    }
                }
            x.strokeStyle = 'rgba(0,0,0,.15)';
            for (let k = 0; k <= 128; k += 32) {
                x.beginPath();
                x.moveTo(k, 0);
                x.lineTo(k, 128);
                x.moveTo(0, k);
                x.lineTo(128, k);
                x.stroke();
            }
        }
    }, ];
    // swap a home's walls / floor to what you picked ({ w, f }: ids, or nothing for the house's own look)
    function surfaceKit(R, baseFloor, baseWall) {
        const cache = {};
        return look => {
            look = look || {};
            const F = MGC.HOME_FLOORS.find(q => q.id === look.f)
              , W = MGC.HOME_WALLS.find(q => q.id === look.w);
            R.floor.material.map = F ? (cache['f' + F.id] = cache['f' + F.id] || canvasTex(128, 128, F.draw, [R.hx * 2 / F.m, R.depth / F.m])) : baseFloor;
            R.wallM.map = W ? (cache['w' + W.id] = cache['w' + W.id] || canvasTex(64, 128, W.draw, [Math.max(2, Math.round(R.hx * 2 / 2.7)), 1])) : baseWall;
            R.floor.material.needsUpdate = true;
            R.wallM.needsUpdate = true;
            return {
                w: W ? W.id : null,
                f: F ? F.id : null
            };
        }
        ;
    }
    // a little room corner in 3D for the shops' preview: the paint / wallpaper on two walls, or the tiles on the floor (the other part plain)
    MGC.surfaceModel = (kind, id) => {
        const L = kind === 'f' ? MGC.HOME_FLOORS : MGC.HOME_WALLS
          , d = L.find(q => q.id === id);
        if (!d)
            return null;
        const g = new THREE.Group()
          , S2 = 2.4
          , H = 1.7
          , T = M => new THREE.MeshToonMaterial(Object.assign({
            gradientMap: U.grad
        }, M));
        // the surfaces unlit (true colours: the preview's bright lights washed paint out to white), the side wall a touch darker for depth
        const B = (o, shade='#ffffff') => new THREE.MeshBasicMaterial(Object.assign({
            color: shade
        }, o));
        const floorM = kind === 'f' ? B({
            map: canvasTex(128, 128, d.draw, [S2 / d.m, S2 / d.m])
        }, '#f2f2f2') : B({}, '#cbb994');
        const wallTex = kind === 'w' ? canvasTex(64, 128, d.draw, [2, 1]) : null;
        const wallM = kind === 'w' ? B({
            map: wallTex
        }) : B({}, '#e8dfcf')
          , wallM2 = kind === 'w' ? B({
            map: wallTex
        }, '#d6d6d6') : B({}, '#d9cfbe');
        const fl = new THREE.Mesh(new THREE.BoxGeometry(S2,0.06,S2),floorM);
        fl.position.y = -0.03;
        g.add(fl);
        const back = new THREE.Mesh(new THREE.BoxGeometry(S2,H,0.06),wallM);
        back.position.set(0, H / 2, -S2 / 2);
        g.add(back);
        const side = new THREE.Mesh(new THREE.BoxGeometry(0.06,H,S2),wallM2);
        side.position.set(-S2 / 2, H / 2, 0);
        g.add(side);
        const skirt = T({
            color: '#8a5a35'
        });
        // skirting boards, and a pot plant for scale
        const sk1 = new THREE.Mesh(new THREE.BoxGeometry(S2,0.08,0.02),skirt);
        sk1.position.set(0, 0.04, -S2 / 2 + 0.04);
        g.add(sk1);
        const sk2 = new THREE.Mesh(new THREE.BoxGeometry(0.02,0.08,S2),skirt);
        sk2.position.set(-S2 / 2 + 0.04, 0.04, 0);
        g.add(sk2);
        const pot = new THREE.Mesh(U.cylGeo(0.14, 0.11, 0.24, 12),T({
            color: '#c9734a'
        }));
        pot.position.set(-0.8, 0.12, -0.8);
        g.add(pot);
        for (let k = 0; k < 5; k++) {
            const l = new THREE.Mesh(U.sphereGeo(0.13, 8),T({
                color: k % 2 ? '#3f8a4a' : '#2f7a3a'
            }));
            l.position.set(-0.8 + Math.cos(k * 1.3) * 0.08, 0.36 + (k % 3) * 0.1, -0.8 + Math.sin(k * 1.3) * 0.08);
            g.add(l);
        }
        return g;
    }
    ;
    MGC.surfacePreview = (kind, id) => {
        const L = kind === 'f' ? MGC.HOME_FLOORS : MGC.HOME_WALLS
          , d = L.find(q => q.id === id);
        if (!d)
            return null;
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 64;
        const x = c.getContext('2d');
        if (kind === 'f') {
            const b = document.createElement('canvas');
            b.width = b.height = 128;
            d.draw(b.getContext('2d'));
            x.drawImage(b, 0, 0, 64, 64);
        } else {
            const b = document.createElement('canvas');
            b.width = 64;
            b.height = 128;
            d.draw(b.getContext('2d'));
            x.drawImage(b, 0, 24, 64, 104, 0, 0, 64, 64);
        }
        return c.toDataURL();
    }
    ;

    function room(opts) {
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(opts.bg || '#2b2230');
        // sky + key add up to ~1.1 on the floor: pale tiles keep their grout lines instead of clipping to flat white
        // (game.js scales every light by MGC.exposure on top, lower on phones that run without shadows)
        scene.add(new THREE.HemisphereLight('#fff6e0','#a08870',0.66));
        const key = new THREE.DirectionalLight('#fff1d6',0.44);
        key.position.set(4, 10, 8);
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        Object.assign(key.shadow.camera, {
            left: -10,
            right: 10,
            top: 10,
            bottom: -10,
            near: 1,
            far: 30
        });
        scene.add(key);
        // size: hx = half the width (8 m by default), back = z of the back wall (-6.15); the door side stays at z ≈ +6.3
        const hx = opts.hx || 8
          , back = opts.back || -6.15
          , depth = 6.6 - (back + 0.15)
          , zc = (6.6 + back + 0.15) / 2;
        if (hx > 8 || back < -6.15) {
            key.shadow.camera.left = key.shadow.camera.bottom = -(hx + 4);
            key.shadow.camera.right = key.shadow.camera.top = hx + 4;
        }
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2,depth),texMat(opts.floorTex));
        floor.rotation.x = -Math.PI / 2;
        floor.position.z = zc;
        floor.receiveShadow = true;
        scene.add(floor);
        if (opts.floorTex && (hx > 8 || back < -6.15)) {
            const r = opts.floorTex.repeat;
            opts.floorTex.repeat.set(r.x * hx / 8, r.y * depth / 12.6);
        }
        const wallM = texMat(opts.wallTex);
        const shell = [floor, U.mesh(new THREE.BoxGeometry(hx * 2 + 0.6,4.6,0.3), wallM, 0, 2.3, back, scene), U.mesh(new THREE.BoxGeometry(0.3,4.6,depth), wallM, -(hx + 0.15), 2.3, zc - 0.3, scene), U.mesh(new THREE.BoxGeometry(0.3,4.6,depth), wallM, hx + 0.15, 2.3, zc - 0.3, scene), // skirting + floor edge
        U.mesh(new THREE.BoxGeometry(hx * 2 + 0.6,0.25,0.4), U.M('#8a5a35'), 0, 0.12, back + 0.2, scene)];
        const mat = U.mesh(U.roundedBox(2.4, 0.06, 1.2, 0.05), U.M(opts.matColor || '#c2504a'), 0, 0.03, 5.6, scene);
        mat.castShadow = false;
        shell.concat(mat).forEach(o => {
            o.userData.shell = true;
        }
        );
        const colliders = [{
            type: 'box',
            minX: -hx - 1,
            maxX: -hx + 0.3,
            minZ: back - 0.85,
            maxZ: 7
        }, {
            type: 'box',
            minX: hx - 0.3,
            maxX: hx + 1,
            minZ: back - 0.85,
            maxZ: 7
        }, {
            type: 'box',
            minX: -hx - 1,
            maxX: hx + 1,
            minZ: back - 0.85,
            maxZ: back + 0.45
        }];
        return {
            scene,
            colliders,
            hx,
            back,
            floor,
            wallM,
            depth
        };
    }

    // Make a room laid out for the standard 16 × 12 m bigger: everything along the left / right wall moves out with that wall,
    // everything along the back wall moves back with it (the door side stays). Objects go by the centre of their bounding box,
    // colliders by their centre, points (spots, seats) by their position. Returns the shift function for anything added later.
    const HOME_SIZE = {
        banglo: {
            hx: 12,
            back: -11.15
        },
        teres: {
            hx: 10,
            back: -8.65
        }
    };
    function growRoom(scene, colliders, size, nShell, pts=[]) {
        const dx = (size.hx || 8) - 8
          , dz = (size.back || -6.15) + 6.15;
        const sh = (x, z) => [x < -4.5 ? -dx : x > 4.5 ? dx : 0, z < -3.6 ? dz : 0];
        if (!dx && !dz)
            return sh;
        scene.updateMatrixWorld(true);
        const b = new THREE.Box3()
          , c = new THREE.Vector3();
        for (const o of scene.children) {
            if (o.userData.shell || o.isLight || o.isCamera)
                continue;
            if (o.userData.growAs)
                c.set(o.userData.growAs.x, 0, o.userData.growAs.z);
            else {
                b.setFromObject(o);
                if (b.isEmpty())
                    continue;
                b.getCenter(c);
            }
            const [ax,az] = sh(c.x, c.z);
            o.position.x += ax;
            o.position.z += az;
        }
        for (let i = nShell; i < colliders.length; i++) {
            const q = colliders[i];
            if (q.type === 'box') {
                const [ax,az] = q.growAs ? sh(q.growAs.x, q.growAs.z) : sh((q.minX + q.maxX) / 2, (q.minZ + q.maxZ) / 2);
                q.minX += ax;
                q.maxX += ax;
                q.minZ += az;
                q.maxZ += az;
            } else if (q.type === 'circle') {
                const [ax,az] = q.growAs ? sh(q.growAs.x, q.growAs.z) : sh(q.x, q.z);
                q.x += ax;
                q.z += az;
            }
        }
        for (const p of pts) {
            if (!p)
                continue;
            const [ax,az] = p.growAs ? sh(p.growAs.x, p.growAs.z) : sh(p.x, p.z);
            p.x += ax;
            p.z += az;
            if (p.table) {
                p.table.x += ax;
                p.table.z += az;
            }
        }
        return sh;
    }

    // How tall is the furniture under each collider? Measured once from the meshes standing on the floor inside its
    // footprint, so stools, chairs and tables (up to ~1 m) can be jumped over; walls, counters and shelves can't.
    function measureHeights(colliders, scene) {
        if (!scene)
            return;
        scene.updateMatrixWorld(true);
        const boxes = [];
        scene.traverse(o => {
            if (o.isMesh && o.visible !== false) {
                const b = new THREE.Box3().setFromObject(o);
                if (b.min.y < 1.0 && isFinite(b.max.y))
                    boxes.push(b);
            }
        }
        );
        for (const c of colliders) {
            const minX = c.type === 'box' ? c.minX : c.x - c.r
              , maxX = c.type === 'box' ? c.maxX : c.x + c.r
              , minZ = c.type === 'box' ? c.minZ : c.z - c.r
              , maxZ = c.type === 'box' ? c.maxZ : c.z + c.r;
            let h = 0;
            for (const b of boxes)
                if (b.max.x > minX + 0.05 && b.min.x < maxX - 0.05 && b.max.z > minZ + 0.05 && b.min.z < maxZ - 0.05)
                    h = Math.max(h, b.max.y);
            c.h0 = h || 9;
            // nothing found (an invisible wall): treat as tall
        }
    }
    function resolver(colliders, scene, xLim=7.5, zMax=Infinity) {
        // xLim: half the room's width (the mall floors are much wider); zMax: an upper floor's front edge
        let measured = false;
        return function resolve(x, z, r, opts) {
            if (opts && opts.above > 0.2 && !measured) {
                measured = true;
                measureHeights(colliders, scene);
            }
            for (let pass = 0; pass < 4; pass++)
                for (const c of colliders) {
                    if (opts && opts.above > 0.2 && c.h0 !== undefined && c.h0 <= 1.15 && opts.above > c.h0 - 0.25)
                        continue;
                    // mid-jump over a stool / table
                    if (c.type === 'box') {
                        const px = U.clamp(x, c.minX, c.maxX)
                          , pz = U.clamp(z, c.minZ, c.maxZ);
                        let dx = x - px
                          , dz = z - pz;
                        const d = Math.hypot(dx, dz);
                        if (d >= r)
                            continue;
                        if (d < 1e-4) {
                            const nearest = Math.min(x - c.minX, c.maxX - x, z - c.minZ, c.maxZ - z);
                            if (nearest === x - c.minX)
                                x = c.minX - r;
                            else if (nearest === c.maxX - x)
                                x = c.maxX + r;
                            else if (nearest === z - c.minZ)
                                z = c.minZ - r;
                            else
                                z = c.maxZ + r;
                            continue;
                        }
                        x = px + dx / d * r;
                        z = pz + dz / d * r;
                    } else {
                        const dx = x - c.x
                          , dz = z - c.z
                          , d = Math.hypot(dx, dz)
                          , m = r + c.r;
                        if (d >= m)
                            continue;
                        if (d < 1e-4) {
                            x = c.x + m;
                            z = c.z;
                            continue;
                        }
                        x = c.x + dx / d * m;
                        z = c.z + dz / d * m;
                    }
                }
            x = U.clamp(x, -xLim, xLim);
            if (z > zMax)
                z = zMax;
            return {
                x,
                z,
                hit: false,
                nx: 0,
                nz: 0
            };
        }
        ;
    }

    function npc(scene, app, x, z, yaw) {
        const m = MGC.makeCharacter(app);
        m.group.position.set(x, 0, z);
        m.group.rotation.y = yaw;
        scene.add(m.group);
        return m;
    }

    // ---------------- Stairs between floors ----------------
    // a straight flight against a side wall: bottom step at zBot, rising to height h at zTop (zTop < zBot)
    function stairsUp(scene, x, w, zBot, zTop, h, col, railCol) {
        const n = 12
          , run = (zBot - zTop) / n
          , rise = h / n
          , m = U.M(col)
          , g = new THREE.Group();
        scene.add(g);
        for (let i = 0; i < n; i++)
            U.mesh(new THREE.BoxGeometry(w,rise * (i + 1),run + 0.02), m, x, rise * (i + 1) / 2, zBot - run * (i + 0.5), g);
        const side = x > 0 ? -1 : 1
          , rm = U.M(railCol || '#6b4428')
          , len = Math.hypot(zBot - zTop, h)
          , ang = Math.atan2(h, zBot - zTop);
        const rail = U.mesh(new THREE.BoxGeometry(0.07,0.07,len), rm, x + side * (w / 2 - 0.05), h / 2 + 0.95, (zBot + zTop) / 2, g);
        rail.rotation.x = ang;
        for (let i = 0; i <= n; i += 3)
            U.mesh(U.cylGeo(0.025, 0.025, 0.95, 5), rm, x + side * (w / 2 - 0.05), rise * i + 0.47, zBot - run * i, g);
        return {
            minX: x - w / 2,
            maxX: x + w / 2,
            minZ: zTop,
            maxZ: zBot
        };
    }
    // the stairwell opening seen from the upper floor: a dark hole with a railing round it and the top steps going down
    function stairwell(scene, x, w, z0, z1, railCol, colliders) {
        const hole = new THREE.Mesh(new THREE.PlaneGeometry(w,z1 - z0),new THREE.MeshBasicMaterial({
            color: '#1a1410'
        }));
        hole.rotation.x = -Math.PI / 2;
        hole.position.set(x, 0.012, (z0 + z1) / 2);
        scene.add(hole);
        for (let i = 0; i < 4; i++)
            U.mesh(new THREE.BoxGeometry(w - 0.1,0.06,0.28), U.M('#8a6a4a'), x, -0.1 - i * 0.28, z0 + 0.2 + i * 0.28, scene);
        const rm = U.M(railCol || '#6b4428')
          , side = x > 0 ? -1 : 1
          , ix = x + side * w / 2;
        const rail = U.mesh(new THREE.BoxGeometry(0.07,0.07,z1 - z0), rm, ix, 1.0, (z0 + z1) / 2, scene);
        solid(colliders, rail);
        // keep the side rail solid while leaving the stair entrance open
        U.mesh(new THREE.BoxGeometry(w,0.07,0.07), rm, x, 1.0, z0, scene);
        for (let k = 0; k <= 4; k++)
            U.mesh(U.cylGeo(0.025, 0.025, 1.0, 5), rm, ix, 0.5, z0 + (z1 - z0) * k / 4, scene);
        for (let k = 1; k < 3; k++)
            U.mesh(U.cylGeo(0.025, 0.025, 1.0, 5), rm, x - side * (w / 2 - w * k / 3), 0.5, z0, scene);
        return {
            type: 'box',
            minX: x - w / 2,
            maxX: x + w / 2,
            minZ: z0,
            maxZ: z1 - 0.7
        };
    }
    // a front balcony railing (the open side of an upper floor) so you can't walk off
    function balcony(scene, colliders, col, hx=8) {
        const m = U.M(col || '#e9e2d0');
        U.mesh(new THREE.BoxGeometry(hx * 2 + 0.2,0.08,0.1), m, 0, 1.05, 5.3, scene);
        for (let i = 0; i <= hx * 4; i++)
            U.mesh(new THREE.BoxGeometry(0.05,1.0,0.05), m, -hx + i * 0.5, 0.5, 5.3, scene);
        colliders.push({
            type: 'box',
            minX: -hx - 1,
            maxX: hx + 1,
            minZ: 5.05,
            maxZ: 8
        });
    }

    // ---------------- Upper floor of a home: master bedroom, bathroom, study and a balcony with the ampaian ----------------
    function homeUp(type) {
        const st = HOME_STYLE[type] || HOME_STYLE.teres
          , SZ = HOME_SIZE[type] || {};
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = st.floor[0];
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = st.floor[1];
            for (let i = 0; i < 4; i++)
                x.fillRect(i * 16, 0, 2, 64);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = st.wall;
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = st.band;
            x.fillRect(0, 118, 64, 10);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: st.bg,
            matColor: st.band,
            hx: SZ.hx,
            back: SZ.back
        });
        const {scene, colliders} = R;
        scene.children.filter(o => o.isMesh && o.position.z > 5.4 && o.position.y < 0.1).forEach(o => scene.remove(o));
        // no door mat upstairs
        // master bed with side tables and lamps (one piece you can move: "bedUp")
        const bedG = new THREE.Group();
        scene.add(bedG);
        U.mesh(U.roundedBox(2.8, 0.5, 3.2, 0.1), U.M('#6b4428'), -5.6, 0.25, -4.1, bedG);
        U.mesh(U.roundedBox(2.6, 0.32, 3.0, 0.12), U.M('#fffaf0'), -5.6, 0.62, -4.1, bedG);
        U.mesh(U.roundedBox(2.7, 1.3, 0.2, 0.08), U.M('#6b4428'), -5.6, 0.9, -5.75, bedG);
        for (const px of [-6.3, -4.9])
            U.mesh(U.roundedBox(0.9, 0.2, 0.5, 0.1), U.M('#ffffff'), px, 0.86, -5.2, bedG);
        U.mesh(U.roundedBox(2.62, 0.16, 1.7, 0.08), U.M(type === 'melayu' ? '#b03a5b' : '#8e6cc7'), -5.6, 0.83, -3.4, bedG);
        for (const sx of [-7.5, -3.7]) {
            U.mesh(U.roundedBox(0.6, 0.6, 0.5, 0.04), U.M('#8a5a35'), sx, 0.3, -5.5, bedG);
            U.mesh(U.cylGeo(0.13, 0.17, 0.3, 10), U.M('#ffe9a8'), sx, 0.82, -5.5, bedG);
        }
        const nB0 = scene.children.length
          , cB0 = colliders.length;
        // bathroom behind a partition (back right): shower, toilet, sink, the trusty pail & gayung
        const tile = canvasTex(32, 32, (x) => {
            x.fillStyle = '#d8eef2';
            x.fillRect(0, 0, 32, 32);
            x.fillStyle = '#b9d8de';
            x.fillRect(0, 0, 32, 1);
            x.fillRect(0, 0, 1, 32);
        }
        , [6, 4]);
        const bf = new THREE.Mesh(new THREE.PlaneGeometry(4.6,3.6),texMat(tile));
        bf.rotation.x = -Math.PI / 2;
        bf.position.set(5.7, 0.011, -4.2);
        scene.add(bf);
        U.mesh(new THREE.BoxGeometry(0.15,2.6,2.2), U.M(st.wall), 3.4, 1.3, -4.9, scene);
        colliders.push({
            type: 'box',
            minX: 3.3,
            maxX: 3.5,
            minZ: -6,
            maxZ: -3.8
        });
        U.mesh(new THREE.BoxGeometry(0.15,0.3,1.4), U.M(st.wall), 3.4, 2.45, -3.1, scene).userData.growAs = {
            x: 3.4,
            z: -4.9
        };
        // (goes with the partition)
        // shower corner with glass
        U.mesh(U.cylGeo(0.02, 0.02, 2.2, 5), U.M('#c9ced6'), 7.6, 1.1, -5.7, scene);
        const head = U.mesh(U.cylGeo(0.14, 0.1, 0.05, 12), U.M('#c9ced6'), 7.45, 2.15, -5.6, scene);
        const glassM = new THREE.MeshToonMaterial({
            color: '#cfe8f5',
            gradientMap: U.grad,
            transparent: true,
            opacity: 0.35
        });
        U.mesh(new THREE.BoxGeometry(0.04,2.0,1.4), glassM, 6.6, 1.0, -5.3, scene);
        const drops = [];
        for (let k = 0; k < 14; k++) {
            const d = U.mesh(U.cylGeo(0.008, 0.008, 0.14, 3), new THREE.MeshBasicMaterial({
                color: '#9fd7ff'
            }), 7.4, 1.5, -5.5, scene);
            d.visible = false;
            drops.push({
                d,
                ph: k / 14,
                dx: (Math.random() - 0.5) * 0.3,
                dz: (Math.random() - 0.5) * 0.3
            });
        }
        colliders.push({
            type: 'box',
            minX: 6.5,
            maxX: 8,
            minZ: -6,
            maxZ: -4.6
        });
        // toilet + bidet hose, sink + mirror, red pail and gayung
        U.mesh(U.roundedBox(0.45, 0.4, 0.6, 0.12), U.M('#ffffff'), 4.3, 0.2, -5.5, scene);
        U.mesh(U.roundedBox(0.5, 0.5, 0.18, 0.05), U.M('#ffffff'), 4.3, 0.55, -5.85, scene);
        U.mesh(U.cylGeo(0.015, 0.015, 0.5, 4), U.M('#9aa3ad'), 4.65, 0.5, -5.85, scene);
        U.mesh(U.roundedBox(0.8, 0.2, 0.45, 0.06), U.M('#ffffff'), 5.6, 0.85, -5.75, scene);
        U.mesh(U.cylGeo(0.05, 0.05, 0.85, 6), U.M('#ffffff'), 5.6, 0.42, -5.75, scene);
        U.mesh(new THREE.PlaneGeometry(0.7,0.8), new THREE.MeshBasicMaterial({
            color: '#cfe8f5'
        }), 5.6, 1.6, -5.98, scene);
        U.mesh(U.cylGeo(0.22, 0.18, 0.35, 12), U.M('#e0473a'), 6.1, 0.18, -4.3, scene);
        const gay = U.mesh(U.cylGeo(0.08, 0.06, 0.1, 10), U.M('#3d7fd1'), 6.1, 0.42, -4.3, scene);
        colliders.push({
            type: 'box',
            minX: 3.9,
            maxX: 6.2,
            minZ: -6,
            maxZ: -5.3
        });
        colliders.push({
            type: 'circle',
            x: 6.1,
            z: -4.3,
            r: 0.22
        });
        for (const o of scene.children.slice(nB0))
            o.userData.growAs = {
                x: 6,
                z: -4.6
            };
        for (const c of colliders.slice(cB0))
            c.growAs = {
                x: 6,
                z: -4.6
            };
        // the whole bathroom moves as one into the corner
        // study corner (front left): desk, PC with a glowing screen, gaming chair (one piece: "deskUp"), bookshelf
        const deskG = new THREE.Group();
        scene.add(deskG);
        U.mesh(U.roundedBox(2.2, 0.08, 0.9, 0.03), U.M('#8a5a35'), -6.4, 0.8, 1.6, deskG);
        for (const [dx,dz] of [[-1, -0.38], [1, -0.38], [-1, 0.38], [1, 0.38]])
            U.mesh(new THREE.BoxGeometry(0.06,0.8,0.06), U.M('#6b4428'), -6.4 + dx, 0.4, 1.6 + dz, deskG);
        const screen = new THREE.Mesh(new THREE.BoxGeometry(0.06,0.55,0.9),new THREE.MeshBasicMaterial({
            color: '#3d7fd1'
        }));
        screen.position.set(-7.2, 1.2, 1.6);
        deskG.add(screen);
        U.mesh(U.roundedBox(0.4, 0.5, 0.2, 0.04), U.M('#1b1f2a'), -7.0, 1.08, 2.5, deskG);
        U.mesh(U.roundedBox(0.25, 0.03, 0.7, 0.01), U.M('#2c2620'), -6.6, 0.86, 1.6, deskG);
        const chair = new THREE.Group();
        chair.position.set(-5.6, 0, 1.6);
        deskG.add(chair);
        U.mesh(U.roundedBox(0.6, 0.12, 0.6, 0.05), U.M('#e0473a'), 0, 0.55, 0, chair);
        U.mesh(U.roundedBox(0.12, 0.9, 0.6, 0.05), U.M('#1b1f2a'), 0.3, 1.0, 0, chair);
        U.mesh(U.cylGeo(0.04, 0.04, 0.5, 6), U.M('#2c2620'), 0, 0.27, 0, chair);
        const shelfG = new THREE.Group();
        scene.add(shelfG);
        // the bookshelf ("shelfUp")
        U.mesh(U.roundedBox(0.45, 2.0, 1.6, 0.04), U.M('#8a5a35'), -7.6, 1.0, -0.6, shelfG);
        for (let r = 0; r < 4; r++)
            for (let k = 0; k < 6; k++)
                U.mesh(new THREE.BoxGeometry(0.28,0.32,0.12), U.M(['#e0473a', '#3d7fd1', '#ffd34d', '#3fa66a', '#f2a0b5', '#8e6cc7'][(k + r) % 6]), -7.5, 0.3 + r * 0.48, -1.2 + k * 0.22, shelfG);
        const spots = [{
            id: 'floorDown',
            x: 5.9,
            z: 2.8,
            r: 2.1,
            label: 'Turun tangga · go downstairs'
        }, // (anywhere along the stairwell)
        {
            id: 'sleep',
            x: -3.0,
            z: -3.8,
            r: 1.4,
            label: 'Tidur: rest to full HP & stamina',
            growAs: {
                x: -5.6,
                z: -4.1
            }
        }, // (beside the bed)
        {
            id: 'mandi',
            x: 5.4,
            z: -3.4,
            r: 1.4,
            label: 'Mandi: take a shower',
            growAs: {
                x: 6,
                z: -4.6
            }
        }, {
            id: 'pc',
            x: -5.0,
            z: 2.4,
            r: 1.3,
            label: 'Komputer: main game / scroll TikTok'
        }, {
            id: 'arrange',
            x: -2.6,
            z: 3.4,
            r: 1.2,
            label: 'Susun perabot: drag your furniture around (tingkat atas)'
        }, ]
          , spawn = {
            x: 5.6,
            z: 4.1,
            yaw: Math.PI
        }
          , dropAt = {
            x: 7.4,
            z: -5.5
        };
        const FS = furnitureSet(scene)
          , F = FS.F;
        // (made before the room grows, so wall pieces sit on the back wall)
        // the bigger homes: the rooms move out with the walls (the balcony, ampaian and stairs are placed for the size below)
        const dx = growRoom(scene, colliders, SZ, 3, spots.concat(spawn, dropAt))(9, 0)[0];
        // balcony at the front: railing, potted plants and the ampaian with laundry drying
        balcony(scene, colliders, '#e9e2d0', R.hx);
        for (const px of [-2.5, 2.2]) {
            U.mesh(U.cylGeo(0.3, 0.24, 0.45, 10), U.M('#c8643a'), px, 0.23, 4.7, scene);
            for (let k = 0; k < 5; k++)
                U.mesh(U.sphereGeo(0.28, 7), U.M('#3f8a4a'), px + Math.cos(k) * 0.2, 0.7 + k * 0.08, 4.7 + Math.sin(k) * 0.2, scene);
        }
        for (const px of [-2.5, 2.2])
            colliders.push({
                type: 'circle',
                x: px,
                z: 4.7,
                r: 0.5
            });
        for (const px of [-1.4, 1.4])
            U.mesh(U.cylGeo(0.03, 0.03, 1.8, 5), U.M('#9aa3ad'), px, 0.9, 4.5, scene);
        const line = U.mesh(U.cylGeo(0.01, 0.01, 2.8, 4), U.M('#9aa3ad'), 0, 1.75, 4.5, scene);
        line.rotation.z = Math.PI / 2;
        const clothes = [];
        ['#e0473a', '#ffffff', '#3d7fd1', '#ffd34d', '#f2a0b5'].forEach( (c, k) => {
            const cl = U.mesh(U.roundedBox(0.4, 0.55, 0.03, 0.02), U.M(c), -1.1 + k * 0.55, 1.45, 4.5, scene);
            clothes.push(cl);
        }
        );
        colliders.push({
            type: 'box',
            minX: -1.5,
            maxX: 1.5,
            minZ: 4.4,
            maxZ: 4.6
        });
        // the stairwell down, in the same corner as the stairs below
        colliders.push(stairwell(scene, 7.0 + dx, 1.2, 0.2, 3.6, undefined, colliders));
        // furniture up here too: the bed, the study desk and the bookshelf move and turn, and anything from your bag can stand upstairs
        F.bedUp = bedG;
        F.deskUp = deskG;
        F.shelfUp = shelfG;
        const BUILTIN = new Set(['bedUp', 'deskUp', 'shelfUp'])
          , FOLLOW = {};
        const BOUND = {
            x0: -(R.hx - 0.4),
            x1: R.hx - 0.4,
            z0: R.back + 0.3,
            z1: 4.2
        };
        const bz = (SZ.back || -6.15) + 6.15;
        // (the bathroom moved back with the wall)
        const FIXED = [{
            minX: 6.2 + dx,
            maxX: 7.8 + dx,
            minZ: 0.2,
            maxZ: 3.6
        }, {
            minX: 3.25 + dx,
            maxX: R.hx,
            minZ: R.back,
            maxZ: -2.3 + bz
        }];
        // the stairwell and the bathroom
        const AR = arranger({
            scene,
            colliders,
            F,
            BUILTIN,
            BOUND,
            FIXED,
            spots: () => spots,
            FOLLOW,
            upper: true
        });
        const follow = (id, o) => {
            const d = AR.FI[id].def;
            (FOLLOW[id] = FOLLOW[id] || []).push({
                o,
                ox: o.x - d.x,
                oz: o.z - d.z
            });
        }
        ;
        follow('bedUp', spots.find(q => q.id === 'sleep'));
        follow('deskUp', spots.find(q => q.id === 'pc'));
        let showerT = 0;
        return {
            kind: 'up',
            name: st.name.replace('anda', 'anda · tingkat atas'),
            scene,
            resolve: resolver(colliders, scene, R.hx - 0.5),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn,
            exitZ: 99,
            upper: true,
            colliders,
            setFurniture: AR.setFurniture,
            furniture: AR.api(),
            setSurface: surfaceKit(R, floorTex, wallTex),
            spots: spots.concat({
                id: 'balkoni',
                x: 0,
                z: 3.7,
                r: 1.4,
                label: 'Balkoni: ambil angin & check the ampaian'
            }),
            shower(sec) {
                showerT = sec;
            },
            update(dt, t) {
                FS.anim(dt, t);
                screen.material.color.setHSL((t * 0.05) % 1, 0.55, 0.55);
                clothes.forEach( (c, k) => {
                    c.rotation.x = Math.sin(t * 1.6 + k) * 0.18;
                }
                );
                showerT -= dt;
                const on = showerT > 0;
                for (const q of drops) {
                    q.d.visible = on;
                    if (on) {
                        const k = (t * 1.6 + q.ph) % 1;
                        q.d.position.set(dropAt.x + q.dx, 2.05 - k * 2, dropAt.z + q.dz);
                    }
                }
            },
        };
    }

    // ---------------- Rooftop sky bar above the club ----------------
    function clubRoof() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#8a6a4a';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = '#6b4f36';
            for (let i = 0; i < 8; i++)
                x.fillRect(0, i * 8, 64, 1);
        }
        , [8, 6]);
        const sky = canvasTex(512, 160, (x, w, h) => {
            const g = x.createLinearGradient(0, 0, 0, h);
            g.addColorStop(0, '#1b1440');
            g.addColorStop(0.7, '#6b3a8a');
            g.addColorStop(1, '#f08a5c');
            x.fillStyle = g;
            x.fillRect(0, 0, w, h);
            x.fillStyle = '#ffffffaa';
            for (let i = 0; i < 40; i++)
                x.fillRect(Math.random() * w, Math.random() * h * 0.5, 1, 1);
            x.fillStyle = '#120d22';
            for (let i = 0; i < 26; i++) {
                const bw = 12 + Math.random() * 18
                  , bh = 25 + Math.random() * 70;
                x.fillRect(i * 20, h - bh, bw, bh);
            }
            // twin towers silhouette
            for (const cx of [250, 290]) {
                x.fillRect(cx - 9, h - 140, 18, 140);
                x.fillRect(cx - 2, h - 158, 4, 18);
            }
            x.fillRect(259, h - 92, 22, 4);
            x.fillStyle = '#ffd34d';
            for (let i = 0; i < 120; i++)
                x.fillRect(Math.random() * w, h - Math.random() * 90, 2, 2);
        }
        );
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#1b1440';
            x.fillRect(0, 0, 64, 128);
        }
        );
        const R = room({
            floorTex,
            wallTex,
            bg: '#140f2a',
            matColor: '#ff4fd8'
        });
        const {scene, colliders} = R;
        scene.children.filter(o => o.isMesh && o.position.z > 5.4 && o.position.y < 0.1).forEach(o => scene.remove(o));
        scene.children.forEach(o => {
            if (o.isHemisphereLight) {
                o.intensity = 0.5;
                o.color.set('#c9b8ff');
            }
            if (o.isDirectionalLight)
                o.intensity = 0.25;
        }
        );
        const view = new THREE.Mesh(new THREE.PlaneGeometry(16.2,4.4),new THREE.MeshBasicMaterial({
            map: sky
        }));
        view.position.set(0, 2.3, -5.98);
        scene.add(view);
        // glass balustrade all round
        const glassM = new THREE.MeshToonMaterial({
            color: '#bfe6ff',
            gradientMap: U.grad,
            transparent: true,
            opacity: 0.3
        });
        U.mesh(new THREE.BoxGeometry(16,1.1,0.05), glassM, 0, 0.55, -5.8, scene);
        U.mesh(new THREE.BoxGeometry(16,0.06,0.1), U.M('#c9ced6'), 0, 1.12, -5.8, scene);
        balcony(scene, colliders, '#c9ced6');
        // fairy lights strung across
        const bulbs = [];
        for (let r = 0; r < 3; r++)
            for (let i = 0; i < 18; i++) {
                const b = new THREE.Mesh(U.sphereGeo(0.06, 6),new THREE.MeshBasicMaterial({
                    color: '#ffe9a8'
                }));
                b.position.set(-7.6 + i * 0.9, 3.3 - Math.sin(i / 17 * Math.PI) * 0.5, -4 + r * 3);
                scene.add(b);
                bulbs.push(b);
            }
        // bar counter (right) and bartender
        U.mesh(U.roundedBox(1.0, 1.1, 4.5, 0.08), U.M('#2b2f36'), 6.4, 0.55, -2.2, scene);
        U.mesh(U.roundedBox(1.1, 0.08, 4.6, 0.03), U.M('#c9ced6'), 6.4, 1.12, -2.2, scene);
        U.mesh(new THREE.BoxGeometry(0.02,0.1,4.4), new THREE.MeshBasicMaterial({
            color: '#ff4fd8'
        }), 5.89, 0.95, -2.2, scene);
        colliders.push({
            type: 'box',
            minX: 5.85,
            maxX: 8,
            minZ: -4.6,
            maxZ: 0.1
        });
        const bt = npc(scene, {
            skin: 2,
            hairStyle: 1,
            shirt: 6,
            shirtStyle: 3,
            pants: 1,
            gender: 1
        }, 7.3, -2.2, -Math.PI / 2);
        // lounge sofas & low tables (left), small dance floor (centre)
        for (const [sx,sz] of [[-5.5, -3.8], [-5.5, -0.8]]) {
            U.mesh(U.roundedBox(2.4, 0.45, 0.9, 0.12), U.M('#e8e2d4'), sx, 0.25, sz, scene);
            U.mesh(U.roundedBox(2.4, 0.6, 0.25, 0.1), U.M('#e8e2d4'), sx, 0.6, sz - 0.4, scene);
            U.mesh(U.cylGeo(0.4, 0.4, 0.4, 14), U.M('#2b2f36'), sx, 0.2, sz + 1.0, scene);
            U.mesh(U.cylGeo(0.06, 0.06, 0.15, 8), new THREE.MeshBasicMaterial({
                color: '#ffd34d'
            }), sx, 0.47, sz + 1.0, scene);
            colliders.push({
                type: 'box',
                minX: sx - 1.2,
                maxX: sx + 1.2,
                minZ: sz - 0.55,
                maxZ: sz + 0.45
            });
            colliders.push({
                type: 'circle',
                x: sx,
                z: sz + 1.0,
                r: 0.45
            });
        }
        const df = new THREE.Mesh(new THREE.PlaneGeometry(4,3),new THREE.MeshBasicMaterial({
            color: '#3a2a5a'
        }));
        df.rotation.x = -Math.PI / 2;
        df.position.set(0.8, 0.012, -1.5);
        scene.add(df);
        const pl = new THREE.PointLight('#ff4fd8',1.0,10,1.5);
        pl.position.set(0.8, 3, -1.5);
        scene.add(pl);
        // fire pit / planter boxes along the front
        for (const px of [-2.4, 3.6]) {
            U.mesh(U.roundedBox(2, 0.5, 0.6, 0.06), U.M('#3a3f4b'), px, 0.25, 4.6, scene);
            /* left planter kept clear of the stair landing (it used to push you off the roof) */
            for (let k = 0; k < 4; k++)
                U.mesh(U.sphereGeo(0.25, 7), U.M('#3f8a4a'), px - 0.7 + k * 0.45, 0.65, 4.6, scene);
            colliders.push({
                type: 'box',
                minX: px - 1,
                maxX: px + 1,
                minZ: 4.3,
                maxZ: 4.9
            });
        }
        colliders.push(stairwell(scene, -7.0, 1.2, 0.6, 4.0, '#c9ced6', colliders));
        return {
            kind: 'up',
            name: 'Sky Bar · rooftop',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: -5.6,
                z: 4.0,
                yaw: Math.PI
            },
            exitZ: 99,
            upper: true,
            spots: [{
                id: 'floorDown',
                x: -5.6,
                z: 4.4,
                r: 1.0,
                label: 'Turun tangga · back down to the club'
            }, {
                id: 'clubBar',
                x: 5.0,
                z: -2.2,
                r: 1.4,
                label: 'Sky bar: order a drink'
            }, {
                id: 'dance',
                x: 0.8,
                z: -1.5,
                r: 1.6,
                label: 'Joget under the stars'
            }, {
                id: 'balkoni',
                x: 0.5,
                z: 3.6,
                r: 1.4,
                label: 'Tengok view KL: ambil gambar'
            }, ],
            update(dt, t) {
                bt.animate(dt, 0, false);
                bulbs.forEach( (b, i) => b.material.color.setHSL(0.12 + 0.03 * Math.sin(t * 2 + i), 1, 0.7 + 0.15 * Math.sin(t * 3 + i * 0.7)));
                pl.color.setHSL((t * 0.07) % 1, 0.8, 0.6);
            },
        };
    }

    // ---------------- Mamak ----------------
    function mamak() {
        // Modelled on a typical Malaysian mamak: terrazzo floor, green-and-white tiled walls, marble-top tables with plastic chairs,
        // teh tarik station with the tea-puller, nasi kandar lauk display, roti canai booth at the front, ceiling fans, TV on the wall.
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#ebe6dc';
            x.fillRect(0, 0, 64, 64);
            let s = 3;
            const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
            for (let i = 0; i < 120; i++) {
                x.fillStyle = ['#b9b1a3', '#d6cfc2', '#8f877a', '#c9a98a'][i % 4];
                x.fillRect(r() * 64, r() * 64, 2, 2);
            }
            x.strokeStyle = 'rgba(0,0,0,.08)';
            x.strokeRect(0, 0, 64, 64);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#fff7e6';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#3fa66a';
            x.fillRect(0, 70, 64, 58);
            x.fillStyle = '#e9f5ee';
            for (let i = 0; i < 4; i++)
                for (let j = 0; j < 3; j++)
                    x.fillRect(i * 16 + 1, 72 + j * 18 + 1, 14, 16);
            x.fillStyle = '#2f7d4f';
            x.fillRect(0, 68, 64, 3);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#2a3a2f',
            matColor: '#3fa66a'
        });
        const {scene, colliders} = R;
        const steel = U.M('#d7dce3')
          , steelD = U.M('#9aa3ad')
          , white = U.M('#fffaf0')
          , green = U.M('#3fa66a');
        const box = (x0, x1, z0, z1) => colliders.push({
            type: 'box',
            minX: x0,
            maxX: x1,
            minZ: z0,
            maxZ: z1
        });
        const plane = (tex, w, h, x, y, z, ry=0) => {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({
                map: tex
            }));
            m.position.set(x, y, z);
            m.rotation.y = ry;
            scene.add(m);
            return m;
        }
        ;
        const txt = (w, h, bg, fg, lines, size) => canvasTex(w, h, (x, W, H) => {
            x.fillStyle = bg;
            x.fillRect(0, 0, W, H);
            x.fillStyle = fg;
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            lines.forEach( (l, i) => {
                let fs = size[i] || size[0];
                x.font = `700 ${fs}px Fredoka, sans-serif`;
                while (fs > 10 && x.measureText(l).width > W - 14) {
                    fs--;
                    x.font = `700 ${fs}px Fredoka, sans-serif`;
                }
                x.fillText(l, W / 2, H * (i + 0.5) / lines.length + 2);
            }
            );
        }
        );

        // ---- back-left: drinks station (teh tarik, Milo, hot water urns) with the tea-puller ----
        U.mesh(U.roundedBox(4.4, 1.05, 1.0, 0.08), steel, -5.2, 0.53, -4.95, scene);
        U.mesh(U.roundedBox(4.5, 0.06, 1.1, 0.03), white, -5.2, 1.08, -4.95, scene);
        for (const ux of [-6.9, -6.2]) {
            U.mesh(U.cylGeo(0.3, 0.3, 0.75, 14), steel, ux, 1.48, -5.2, scene);
            U.mesh(U.cylGeo(0.04, 0.04, 0.18, 6), steelD, ux, 1.25, -4.88, scene).rotation.x = Math.PI / 2;
        }
        for (let k = 0; k < 4; k++)
            U.mesh(U.cylGeo(0.11, 0.11, 0.24, 10), U.M(['#2f7d4f', '#ffd34d', '#e0473a', '#2f7d4f'][k]), -5.4 + k * 0.3, 1.23, -5.25, scene);
        // tins: Milo, condensed milk…
        for (let k = 0; k < 8; k++)
            U.mesh(U.cylGeo(0.06, 0.05, 0.13, 8), U.M(k % 2 ? '#c98b4b' : '#e8d6b0'), -4.2 + (k % 4) * 0.18, 1.18, -4.75 + Math.floor(k / 4) * 0.16, scene);
        box(-7.6, -2.9, -6.2, -4.4);
        const tea = npc(scene, {
            skin: 7,
            hairStyle: 0,
            facialHair: 1,
            shirtStyle: 0,
            shirt: 0,
            pants: 3,
            brows: 1
        }, -4.6, -5.55, 0);
        tea.pose('tarik');
        const jugTop = U.mesh(U.cylGeo(0.07, 0.06, 0.2, 8), steel, 0, 0, 0, scene)
          , jugLow = U.mesh(U.cylGeo(0.07, 0.06, 0.16, 8), steel, 0, 0, 0, scene);
        const stream = U.mesh(U.cylGeo(0.018, 0.018, 1, 5), U.M('#c98b4b'), 0, 0, 0, scene);
        plane(txt(256, 64, '#2f7d4f', '#ffffff', ['TEH TARIK · KOPI · MILO'], [30]), 2.2, 0.55, -5.2, 2.7, -5.97);

        // ---- the pass: a steel pick-up counter in the gap between the drinks station and the nasi kandar display. In a Mamak
        // Rush the cook's finished teh & roti come out here (shown on it) and the server collects them from anywhere along it ----
        const passFood = {
            roti: [],
            teh: []
        };
        {
            const PX = -2.3
              , PZ = -5.0;
            U.mesh(U.roundedBox(1.05, 1.0, 1.15, 0.06), steel, PX, 0.5, PZ, scene);
            U.mesh(U.roundedBox(1.15, 0.06, 1.25, 0.03), U.M('#eef1f4'), PX, 1.03, PZ, scene);
            U.mesh(new THREE.BoxGeometry(0.9,0.03,0.06), U.M('#e0473a'), PX, 1.07, PZ + 0.55, scene);
            // red edge strip on the server's side
            // heat-lamp bar on two posts, with a warm glow under it
            for (const dx of [-0.48, 0.48])
                U.mesh(U.cylGeo(0.025, 0.025, 0.85, 6), steelD, PX + dx, 1.48, PZ - 0.45, scene);
            U.mesh(U.roundedBox(1.05, 0.08, 0.22, 0.03), steelD, PX, 1.92, PZ - 0.4, scene);
            U.mesh(new THREE.BoxGeometry(0.9,0.02,0.12), new THREE.MeshBasicMaterial({
                color: '#ffb84d'
            }), PX, 1.87, PZ - 0.4, scene);
            plane(txt(256, 80, '#e0473a', '#ffffff', ['PASS · AMBIL SINI'], [30]), 1.05, 0.33, PX, 2.25, PZ - 0.42);
            box(PX - 0.6, PX + 0.6, -6.2, PZ + 0.62);
            // up to 3 roti (plate + roti) and 3 teh (glass) waiting on it, front row roti, back row teh; hidden until cooked
            const plateM = U.M('#fffaf0')
              , rotiM = U.M('#e9b866')
              , tehM = U.M('#c98b4b')
              , foamM = U.M('#f3e2c4');
            for (let k = 0; k < 3; k++) {
                const g = new THREE.Group();
                g.position.set(PX - 0.32 + k * 0.32, 1.07, PZ + 0.22);
                scene.add(g);
                g.visible = false;
                U.mesh(U.cylGeo(0.14, 0.12, 0.025, 14), plateM, 0, 0.012, 0, g);
                U.mesh(U.cylGeo(0.11, 0.11, 0.025, 12), rotiM, 0, 0.035, 0, g).rotation.z = 0.06;
                passFood.roti.push(g);
                const c = new THREE.Group();
                c.position.set(PX - 0.32 + k * 0.32, 1.07, PZ - 0.12);
                scene.add(c);
                c.visible = false;
                U.mesh(U.cylGeo(0.055, 0.045, 0.15, 10), tehM, 0, 0.075, 0, c);
                U.mesh(U.cylGeo(0.056, 0.056, 0.03, 10), foamM, 0, 0.16, 0, c);
                passFood.teh.push(c);
            }
        }

        // ---- back-middle: nasi kandar lauk display (glass case of curry trays, rice pot) ----
        U.mesh(U.roundedBox(3.6, 0.95, 1.0, 0.06), white, 0.2, 0.48, -4.95, scene);
        const glassM = new THREE.MeshToonMaterial({
            color: '#d8f0ff',
            gradientMap: U.grad,
            transparent: true,
            opacity: 0.35
        });
        {
            const g = new THREE.Mesh(new THREE.BoxGeometry(3.4,0.5,0.8),glassM);
            g.position.set(0.2, 1.2, -4.95);
            scene.add(g);
        }
        const LAUK = ['#e0603a', '#c8302a', '#8a4a1e', '#f0a23c', '#5a7a2a', '#d9963a', '#b8483a', '#f2c14e'];
        LAUK.forEach( (c, k) => {
            U.mesh(new THREE.BoxGeometry(0.38,0.06,0.32), steelD, -1.3 + (k % 4) * 0.42 + (k > 3 ? 1.5 : 0) * 0, 0.98, -5.15 + Math.floor(k / 4) * 0.38, scene);
            const m = U.mesh(U.sphereGeo(0.15, 8), U.M(c), -1.3 + (k % 4) * 0.42, 1.02, -5.15 + Math.floor(k / 4) * 0.38, scene);
            m.scale.set(1.2, 0.3, 1);
        }
        );
        for (let k = 0; k < 4; k++) {
            const m = U.mesh(U.sphereGeo(0.15, 8), U.M(LAUK[(k + 3) % 8]), 0.6 + k * 0.42, 1.02, -5.15 + (k % 2) * 0.38, scene);
            m.scale.set(1.2, 0.3, 1);
        }
        U.mesh(U.cylGeo(0.32, 0.3, 0.4, 14), steel, 1.75, 1.2, -5.3, scene);
        U.mesh(U.sphereGeo(0.28, 10), white, 1.75, 1.42, -5.3, scene).scale.y = 0.4;
        box(-1.7, 2.1, -6.2, -4.4);
        const kandarGuy = npc(scene, {
            skin: 6,
            hairStyle: 0,
            facialHair: 2,
            shirtStyle: 3,
            shirt: 0,
            pants: 1,
            headwear: 1
        }, 0.2, -5.55, 0);
        plane(txt(256, 64, '#b8860b', '#fff8e0', ['NASI KANDAR · LAUK'], [32]), 2.2, 0.55, 0.2, 2.7, -5.97);

        // ---- back-right: drinks fridge + menu board and TV on the wall ----
        U.mesh(U.roundedBox(1.3, 2.1, 0.75, 0.05), U.M('#e9edf2'), 3.4, 1.05, -5.55, scene);
        U.mesh(new THREE.BoxGeometry(1.1,1.8,0.02), new THREE.MeshBasicMaterial({
            color: '#e6f6ff'
        }), 3.4, 1.1, -5.17, scene);
        for (let r = 0; r < 4; r++)
            for (let k = 0; k < 5; k++)
                U.mesh(U.cylGeo(0.05, 0.05, 0.28, 6), U.M(['#e0473a', '#3fa66a', '#ffd34d', '#3d7fd1', '#f08a3c'][(k + r) % 5]), 3.0 + k * 0.2, 0.42 + r * 0.45, -5.3, scene);
        U.signMesh('AIR SEJUK · SIRAP · ISOTONIK', '#3d7fd1', '#ffffff', 1.3, 0.22, scene, 3.4, 2.2, -5.16);
        box(2.7, 4.1, -6.2, -5.1);
        // TV showing football
        const tvC = document.createElement('canvas');
        tvC.width = 256;
        tvC.height = 144;
        const tvTex = new THREE.CanvasTexture(tvC);
        U.mesh(U.roundedBox(2.5, 1.5, 0.15, 0.05), U.M('#1b1f2a'), 5.9, 3.0, -5.95, scene);
        const tv = new THREE.Mesh(new THREE.PlaneGeometry(2.3,1.3),new THREE.MeshBasicMaterial({
            map: tvTex
        }));
        tv.position.set(5.9, 3.0, -5.86);
        scene.add(tv);
        const drawTv = t => {
            const x = tvC.getContext('2d');
            x.fillStyle = '#3c9a4a';
            x.fillRect(0, 0, 256, 144);
            x.strokeStyle = 'rgba(255,255,255,.7)';
            x.lineWidth = 2;
            x.strokeRect(8, 8, 240, 128);
            x.beginPath();
            x.moveTo(128, 8);
            x.lineTo(128, 136);
            x.stroke();
            x.beginPath();
            x.arc(128, 72, 18, 0, 7);
            x.stroke();
            for (let i = 0; i < 6; i++) {
                x.fillStyle = i < 3 ? '#ffd34d' : '#e0473a';
                x.beginPath();
                x.arc(128 + Math.sin(t * 0.9 + i * 1.7) * 90, 72 + Math.cos(t * 1.1 + i * 2.3) * 45, 5, 0, 7);
                x.fill();
            }
            x.fillStyle = '#fff';
            x.beginPath();
            x.arc(128 + Math.sin(t * 1.4) * 100, 72 + Math.sin(t * 2.1) * 40, 3, 0, 7);
            x.fill();
            x.fillStyle = 'rgba(0,0,0,.6)';
            x.fillRect(6, 6, 104, 20);
            x.fillStyle = '#fff';
            x.font = '700 13px sans-serif';
            x.fillText('KL 1 - 0 PENANG', 12, 21);
            tvTex.needsUpdate = true;
        }
        ;
        const menu = canvasTex(512, 320, (x, w, h) => {
            x.fillStyle = '#1f3d2b';
            x.fillRect(0, 0, w, h);
            x.strokeStyle = '#e6b422';
            x.lineWidth = 8;
            x.strokeRect(6, 6, w - 12, h - 12);
            x.fillStyle = '#ffd34d';
            x.font = '700 38px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.fillText('MENU 24 JAM', w / 2, 48);
            x.font = '600 22px Nunito, sans-serif';
            x.fillStyle = '#fffaf0';
            const L = [['Teh Tarik', '2.50'], ['Milo Dinosaur', '5.50'], ['Roti Canai', '1.80'], ['Roti Telur', '3.00'], ['Nasi Lemak', '4.50'], ['Maggi Goreng', '7.00'], ['Mee Goreng', '7.50'], ['Nasi Kandar', '9.00']];
            L.forEach( ([n,p], i) => {
                const cx = i < 4 ? 30 : 270
                  , cy = 90 + (i % 4) * 54;
                x.textAlign = 'left';
                x.fillText(n, cx, cy);
                x.textAlign = 'right';
                x.fillText(p, cx + 212, cy);
            }
            );
        }
        );
        plane(menu, 3.0, 1.9, -5.2, 3.75, -5.96);
        plane(txt(128, 64, '#2f7d4f', '#ffffff', ['HALAL'], [36]), 0.8, 0.4, 2.0, 3.6, -5.97);
        // clock + calendar on the back wall
        plane(canvasTex(128, 128, (x) => {
            x.fillStyle = '#fff';
            x.beginPath();
            x.arc(64, 64, 60, 0, 7);
            x.fill();
            x.strokeStyle = '#2f7d4f';
            x.lineWidth = 8;
            x.stroke();
            x.strokeStyle = '#2c2620';
            x.lineWidth = 5;
            x.beginPath();
            x.moveTo(64, 64);
            x.lineTo(64, 26);
            x.moveTo(64, 64);
            x.lineTo(90, 72);
            x.stroke();
        }
        ), 0.55, 0.55, 3.4, 3.4, -5.97);

        // ---- front-left: roti canai booth (glass box, griddle, dough spinning in the air) ----
        // 1.6 m further in than it used to be: a crowd ordering at the booth stood right by the door, and players shoved from
        // behind were pushed out of the shop. Now the order spot is ~3 m from the doorway.
        U.mesh(U.roundedBox(2.4, 1.0, 1.2, 0.08), steel, -6.4, 0.5, 1.6, scene);
        U.mesh(new THREE.BoxGeometry(2.0,0.06,0.95), U.M('#2c2620'), -6.4, 1.03, 1.6, scene);
        for (const dx of [-0.7, 0, 0.7])
            U.mesh(U.cylGeo(0.3, 0.3, 0.03, 18), U.M('#f3d29b'), -6.4 + dx, 1.08, 1.65, scene);
        // three tawa: three part-timers at once
        {
            const g = new THREE.Mesh(new THREE.BoxGeometry(2.4,0.9,0.04),glassM);
            g.position.set(-6.4, 1.55, 2.2);
            scene.add(g);
            const g2 = g.clone();
            g2.geometry = new THREE.BoxGeometry(0.04,0.9,1.2);
            g2.position.set(-5.2, 1.55, 1.6);
            scene.add(g2);
        }
        solid(colliders, U.mesh(U.roundedBox(0.55, 0.6, 0.45, 0.12), white, -7.4, 0.3, 2.6, scene));
        // flour sack
        box(-7.7, -5.15, 0.95, 2.25);
        const rotiMan = npc(scene, {
            skin: 5,
            hairStyle: 4,
            headwear: 1,
            facialHair: 2,
            shirtStyle: 0,
            shirt: 0,
            pants: 1,
            mouth: 1
        }, -6.4, 0.75, Math.PI);
        rotiMan.pose('cook');
        const dough = U.mesh(U.cylGeo(0.3, 0.3, 0.015, 18), U.M('#f6e3b8'), -6.4, 1.7, 1.3, scene);
        plane(txt(256, 64, '#e0473a', '#ffffff', ['ROTI CANAI · TOSAI'], [32]), 1.9, 0.48, -6.4, 2.35, 2.23, Math.PI);

        // ---- front-right: cashier with calculator, sweets jars and tapau bags ----
        U.mesh(U.roundedBox(1.8, 1.0, 1.0, 0.06), U.M('#8a5a35'), 6.0, 0.5, 3.4, scene);
        U.mesh(U.roundedBox(1.9, 0.06, 1.1, 0.02), white, 6.0, 1.03, 3.4, scene);
        U.mesh(U.roundedBox(0.3, 0.05, 0.22, 0.01), U.M('#3a3f4b'), 5.7, 1.08, 3.3, scene);
        for (let k = 0; k < 3; k++) {
            U.mesh(U.cylGeo(0.12, 0.12, 0.28, 10), glassM, 6.4, 1.2, 3.0 + k * 0.3, scene);
            U.mesh(U.sphereGeo(0.08, 6), U.M(['#e0473a', '#ffd34d', '#3fa66a'][k]), 6.4, 1.14, 3.0 + k * 0.3, scene);
        }
        box(5.05, 7.0, 2.85, 3.95);
        // the counter sits off the wall so the cashier stands behind it (he used to be inside it)
        const cashier = npc(scene, {
            skin: 6,
            hairStyle: 1,
            shirtStyle: 0,
            shirt: 3,
            pants: 1,
            glasses: 1,
            facialHair: 1
        }, 7.45, 3.4, -Math.PI / 2);

        // ---- dining area: marble-top square tables with red & blue plastic chairs ----
        const TABLES = [[-4.4, -2.4], [-1.6, -2.4], [1.2, -2.4], [4.0, -2.4], [-4.4, 0.3], [-1.6, 0.3], [1.2, 0.3], [4.0, 0.3], [-2.6, 2.9], [3.0, 2.9]];
        const marble = U.M('#f1efe9')
          , chairCols = [U.M('#e0473a'), U.M('#3d7fd1')];
        const chair = (x, z, ry, col) => {
            const g = new THREE.Group();
            g.position.set(x, 0, z);
            g.rotation.y = ry;
            scene.add(g);
            U.mesh(U.roundedBox(0.45, 0.06, 0.45, 0.03), col, 0, 0.45, 0, g);
            U.mesh(U.roundedBox(0.45, 0.45, 0.05, 0.03), col, 0, 0.7, -0.2, g);
            for (const [lx,lz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]])
                U.mesh(U.cylGeo(0.02, 0.025, 0.45, 5), col, lx, 0.22, lz, g);
        }
        ;
        const tableSeats = [];
        TABLES.forEach( ([tx,tz], i) => {
            U.mesh(U.roundedBox(1.0, 0.06, 1.0, 0.03), marble, tx, 0.78, tz, scene);
            U.mesh(U.roundedBox(1.02, 0.05, 1.02, 0.02), steelD, tx, 0.74, tz, scene);
            U.mesh(U.cylGeo(0.05, 0.05, 0.74, 6), steelD, tx, 0.37, tz, scene);
            U.mesh(U.cylGeo(0.3, 0.32, 0.04, 12), steelD, tx, 0.02, tz, scene);
            U.mesh(U.cylGeo(0.05, 0.05, 0.12, 8), U.M('#b8483a'), tx - 0.3, 0.87, tz - 0.3, scene);
            U.mesh(U.roundedBox(0.16, 0.12, 0.08, 0.02), U.M('#fffaf0'), tx + 0.3, 0.87, tz - 0.32, scene);
            // sauce + tissue box
            if (i % 3 === 0) {
                U.mesh(U.cylGeo(0.06, 0.05, 0.13, 8), U.M('#c98b4b'), tx + 0.15, 0.88, tz + 0.15, scene);
                U.mesh(U.cylGeo(0.2, 0.18, 0.03, 12), white, tx - 0.15, 0.82, tz + 0.18, scene);
            }
            // chairs tucked in a little and slim colliders: the aisle between two tables' chairs is wide enough to walk through
            for (const [cx,cz,ry] of [[-0.62, 0, Math.PI / 2], [0.62, 0, -Math.PI / 2]]) {
                chair(tx + cx, tz + cz, ry, chairCols[(i + (cx > 0 ? 1 : 0)) % 2]);
                colliders.push({
                    type: 'circle',
                    x: tx + cx,
                    z: tz + cz,
                    r: 0.22
                });
                tableSeats.push({
                    x: tx + cx,
                    z: tz + cz,
                    yaw: ry,
                    y: 0.05,
                    table: {
                        x: tx,
                        z: tz,
                        y: 0.81
                    },
                    inside: true
                });
            }
            box(tx - 0.55, tx + 0.55, tz - 0.55, tz + 0.55);
        }
        );
        // regulars eating & chatting
        const rr = U.seeded(77)
          , diners = [];
        tableSeats.forEach( (st, i) => {
            if (rr() > 0.42 || (Math.abs(st.x - 1.2) < 1 && Math.abs(st.z - 0.3) < 0.5))
                return;
            const m = npc(scene, MGC.randomAppearance(rr), st.x, st.z, st.yaw);
            m.pose('sit');
            m.group.position.y = 0.05;
            diners.push({
                m,
                ph: rr() * 6
            });
            st.npc = true;
        }
        );

        // ---- ceiling fans, fluorescent tubes, wall fan ----
        const fans = [];
        for (const [fx,fz] of [[-3.0, -1.0], [2.6, -1.0], [-0.2, 2.2]]) {
            U.mesh(U.cylGeo(0.03, 0.03, 0.6, 5), white, fx, 4.3, fz, scene);
            U.mesh(U.cylGeo(0.14, 0.14, 0.12, 10), white, fx, 3.95, fz, scene);
            const bl = new THREE.Group();
            bl.position.set(fx, 3.9, fz);
            scene.add(bl);
            fans.push(bl);
            for (let k = 0; k < 3; k++) {
                const p2 = new THREE.Group();
                p2.rotation.y = k * 2.09;
                bl.add(p2);
                U.mesh(U.roundedBox(1.1, 0.03, 0.18, 0.02), white, 0.6, 0, 0, p2);
            }
        }
        const tube = new THREE.MeshBasicMaterial({
            color: '#f4fbff'
        });
        for (const tx of [-5.2, 0.2, 5.2])
            U.mesh(U.cylGeo(0.035, 0.035, 1.2, 6), tube, tx, 3.7, -5.85, scene).rotation.z = Math.PI / 2;
        for (const tz of [-2, 2])
            for (const sx of [-7.85, 7.85])
                U.mesh(U.cylGeo(0.035, 0.035, 1.2, 6), tube, sx, 3.4, tz, scene).rotation.x = Math.PI / 2;
        const fan = new THREE.Group();
        fan.position.set(-7.85, 3.0, -0.5);
        fan.rotation.y = Math.PI / 2;
        scene.add(fan);
        U.mesh(U.cylGeo(0.15, 0.15, 0.3, 10), white, 0, 0, 0.1, fan).rotation.x = Math.PI / 2;
        const blades = new THREE.Group();
        blades.position.z = 0.3;
        fan.add(blades);
        for (let i = 0; i < 3; i++) {
            const b = U.mesh(U.roundedBox(0.18, 0.6, 0.03, 0.02), U.M('#7cc6e8'), 0, 0.3, 0, null);
            const p = new THREE.Group();
            p.rotation.z = i * 2.09;
            p.add(b);
            blades.add(p);
        }
        // wash basin on the right wall + rolled-up shutter over the open front
        U.mesh(U.roundedBox(0.5, 0.2, 0.7, 0.05), white, 7.6, 0.95, 0.4, scene);
        U.mesh(U.cylGeo(0.03, 0.03, 0.2, 5), steel, 7.75, 1.15, 0.4, scene);
        plane(txt(256, 64, '#fffaf0', '#2f7d4f', ['RESTORAN MAMAK 24 JAM'], [26]), 3.2, 0.6, 0, 4.0, 6.0, Math.PI);

        // ---- the waiter (Anneh) walks between tables; walk up to him to order ----
        const waiter = npc(scene, {
            skin: 7,
            hairStyle: 0,
            facialHair: 1,
            shirtStyle: 0,
            shirt: 0,
            pants: 3,
            brows: 1
        }, 0, 1.6, Math.PI);
        waiter.pose('serve');
        const tray = U.mesh(U.cylGeo(0.26, 0.26, 0.03, 14), steel, 0, 0, 0, scene);
        const trayCups = [0, 1].map(k => U.mesh(U.cylGeo(0.05, 0.045, 0.12, 8), U.M('#c98b4b'), 0, 0, 0, scene));
        const W = {
            x: 0,
            z: 1.6,
            tx: 0,
            tz: 1.6,
            wait: 2,
            yaw: Math.PI
        };
        const WAYS = [[-3.0, -1.0], [-0.2, -1.0], [2.6, -1.0], [-3.0, 1.6], [-0.2, 1.6], [2.6, 1.6], [5.6, 1.0], [-0.2, 4.2]];
        const waiterSpot = {
            id: 'waiter',
            x: 0,
            z: 1.6,
            r: 1.3,
            label: 'Order dengan Anneh (waiter)'
        };

        let tvTimer = 0;
        return {
            kind: 'mamak',
            name: 'Restoran Mamak',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots: [waiterSpot, {
                id: 'order',
                x: -5.2,
                z: -3.8,
                r: 1.4,
                label: 'Kaunter air: teh tarik, Milo…'
            }, {
                id: 'kandar',
                x: 0.2,
                z: -3.8,
                r: 1.4,
                label: 'Nasi kandar: pilih lauk'
            }, {
                id: 'roti',
                x: -6.4,
                z: 3.0,
                r: 1.2,
                label: 'Work a shift: Roti Canai Challenge'
            }, {
                id: 'order',
                x: 6.0,
                z: 4.6,
                r: 1.2,
                label: 'Kaunter bayar: order & tapau'
            }, ],
            seats: tableSeats.filter(q => !q.npc),
            staff: {
                tea,
                rotiMan,
                props: [jugTop, jugLow, stream, dough]
            },
            // Mamak Rush: they step back while players run the shop
            rushSpots: {
                teh: {
                    x: -4.6,
                    z: -4.1
                },
                roti: {
                    x: -6.4,
                    z: 2.9
                },
                pass: {
                    x: -2.3,
                    z: -4.0
                },
                passBox: [-2.9, -1.7, -6.2, -4.38],
                passFood,
                tehBox: [-7.6, -2.9, -6.2, -4.4],
                rotiBox: [-7.7, -5.15, 0.95, 2.25]
            },
            // boxes: the whole counter works, not one spot
            waiter: {
                name: 'Anneh',
                get x() {
                    return W.x;
                },
                get z() {
                    return W.z;
                },
                comeTo(px, pz) {
                    W.tx = px;
                    W.tz = pz - 0.9;
                    W.wait = 0;
                    W.called = true;
                },
                get busy() {
                    return W.called || Math.hypot(W.tx - W.x, W.tz - W.z) > 0.1;
                }
            },
            update(dt, t) {
                blades.rotation.z += dt * 12;
                fans.forEach(f => (f.rotation.y += dt * 6));
                tea.animate(dt, 0, false);
                rotiMan.animate(dt, 0, false);
                kandarGuy.animate(dt, 0, false);
                kandarGuy.head.rotation.y = Math.sin(t * 0.5) * 0.4;
                cashier.animate(dt, 0, false);
                cashier.head.rotation.y = Math.sin(t * 0.3) * 0.5;
                // the tea-pull: jug high, cup low, a stream of teh between them that stretches as the arms pump
                const pull = 0.55 + Math.sin(t * 3.2) * 0.25
                  , tx = -4.6 + 0.25
                  , tz = -5.25;
                jugTop.position.set(tx, 1.55 + pull, tz);
                jugLow.position.set(tx, 1.3, tz);
                stream.position.set(tx, 1.38 + pull / 2 + 0.05, tz);
                stream.scale.y = pull + 0.1;
                // roti dough flipping & spinning above the griddle
                dough.rotation.y += dt * 9;
                dough.position.y = 1.35 + Math.abs(Math.sin(t * 2.2)) * 0.35;
                dough.scale.setScalar(0.8 + Math.abs(Math.sin(t * 2.2)) * 0.5);
                diners.forEach(d => {
                    d.m.animate(dt, 0, false);
                    d.m.head.rotation.y = Math.sin(t * 0.7 + d.ph) * 0.5;
                }
                );
                // the waiters in here are run by the game now (shared by everyone inside: the queue, Raju when busy); this one stays hidden
                waiter.group.visible = false;
                tray.visible = false;
                trayCups.forEach(c => (c.visible = false));
                waiterSpot.x = 99;
                if (W.wait > 0) {
                    W.wait -= dt;
                } else {
                    const dx = W.tx - W.x
                      , dz = W.tz - W.z
                      , d = Math.hypot(dx, dz);
                    if (d < 0.08) {
                        W.wait = W.called ? 6 : 1.5 + Math.random() * 2.5;
                        W.called = false;
                        const p = WAYS[Math.floor(Math.random() * WAYS.length)];
                        W.tx = p[0];
                        W.tz = p[1];
                    } else {
                        const st = Math.min(d, 1.5 * dt);
                        W.x += dx / d * st;
                        W.z += dz / d * st;
                        W.yaw = U.angLerp(W.yaw, Math.atan2(dx, dz), Math.min(1, dt * 8));
                    }
                }
                waiter.group.position.set(W.x, 0, W.z);
                waiter.group.rotation.y = W.yaw;
                const hp = waiter.handTop ? waiter.handTop() : new THREE.Vector3(W.x,1.0,W.z);
                // the tray rests on his palm
                tray.position.set(hp.x, hp.y + 0.015, hp.z);
                trayCups.forEach( (c, k) => c.position.set(hp.x + (k ? 0.1 : -0.1), hp.y + 0.09, hp.z));
                tvTimer -= dt;
                if (tvTimer <= 0) {
                    tvTimer = 0.25;
                    drawTv(t);
                }
            },
        };
    }

    // ---------------- Gim Kuat ----------------
    function gym() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#3a4152';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = 'rgba(255,255,255,.05)';
            x.fillRect(0, 0, 32, 32);
            x.fillRect(32, 32, 32, 32);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            const g = x.createLinearGradient(0, 0, 64, 128);
            g.addColorStop(0, '#cfe8f3');
            g.addColorStop(1, '#9cc9dd');
            x.fillStyle = g;
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = 'rgba(255,255,255,.35)';
            x.fillRect(10, 0, 6, 128);
            x.fillStyle = '#6a2c91';
            x.fillRect(0, 100, 64, 28);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#1b1f2a',
            matColor: '#6a2c91'
        });
        const {scene, colliders} = R;
        const black = U.M('#2c2620')
          , steel = U.M('#c9ced6')
          , red = U.M('#6a2c91');
        // three bench presses side by side (a full gym can all train at once; the game hands out free ones and queues the rest)
        const benches = [];
        for (const bx of [-6.3, -3.5, -0.7]) {
            U.mesh(U.roundedBox(0.8, 0.5, 2.2, 0.12), red, bx, 0.55, -3.2, scene);
            for (const s of [-1, 1])
                U.mesh(U.cylGeo(0.05, 0.05, 1.6, 6), steel, bx + s * 0.9, 0.8, -4.1, scene);
            // the barbell (bar + plates) is one group so a workout can lift it off the rack
            const barG = new THREE.Group();
            barG.position.set(bx, 1.55, -4.1);
            scene.add(barG);
            const bar = U.mesh(U.cylGeo(0.04, 0.04, 2.6, 8), steel, 0, 0, 0, barG);
            bar.rotation.z = Math.PI / 2;
            for (const s of [-1, 1]) {
                const pl = U.mesh(U.cylGeo(0.35, 0.35, 0.12, 16), black, s * 1.1, 0, 0, barG);
                pl.rotation.z = Math.PI / 2;
            }
            colliders.push({
                type: 'box',
                minX: bx - 1.2,
                maxX: bx + 1.2,
                minZ: -4.6,
                maxZ: -2.0
            });
            benches.push({
                x: bx,
                z: -3.2,
                top: 0.8,
                barG,
                rack: {
                    y: 1.55,
                    z: -4.1
                }
            });
        }
        // dumbbell rack (against the back wall, behind the benches)
        U.mesh(U.roundedBox(3, 0.8, 0.6, 0.1), steel, -3.5, 0.4, -5.6, scene);
        for (let i = 0; i < 6; i++) {
            const d = U.mesh(U.cylGeo(0.12, 0.12, 0.4, 10), [black, red][i % 2], -4.7 + i * 0.48, 0.92, -5.6, scene);
            d.rotation.z = Math.PI / 2;
        }
        colliders.push({
            type: 'box',
            minX: -5.1,
            maxX: -1.9,
            minZ: -5.95,
            maxZ: -5.25
        });
        // treadmills
        const treadmills = [];
        for (const tx of [2.2, 4.0, 5.8]) {
            treadmills.push({
                x: tx,
                z: -3.6,
                belt: 0.31
            });
            U.mesh(U.roundedBox(1.1, 0.3, 2.4, 0.1), black, tx, 0.15, -3.8, scene);
            // (1.8 m apart)
            U.mesh(new THREE.BoxGeometry(0.9,0.02,2.0), U.M('#4a5568'), tx, 0.31, -3.7, scene);
            for (const s of [-1, 1])
                U.mesh(U.cylGeo(0.04, 0.04, 1.3, 6), steel, tx + s * 0.5, 0.8, -4.9, scene);
            U.mesh(U.roundedBox(1.1, 0.4, 0.2, 0.08), U.M('#7cc6e8'), tx, 1.45, -4.9, scene);
            colliders.push({
                type: 'box',
                minX: tx - 0.6,
                maxX: tx + 0.6,
                minZ: -5.1,
                maxZ: -4.3
            });
        }
        // punching bag
        U.mesh(U.cylGeo(0.02, 0.02, 1.2, 4), steel, 6, 3.6, 2, scene);
        U.mesh(U.cylGeo(0.4, 0.4, 1.6, 14), red, 6, 2.2, 2, scene);
        colliders.push({
            type: 'circle',
            x: 6,
            z: 2,
            r: 0.55
        });
        // posters
        const poster = (txt, bg, x) => {
            const t = canvasTex(256, 128, (c, w, h) => {
                c.fillStyle = bg;
                c.fillRect(0, 0, w, h);
                c.fillStyle = '#fff';
                c.font = `700 ${txt.length > 12 ? 26 : 34}px Fredoka, sans-serif`;
                c.textAlign = 'center';
                c.fillText(txt, w / 2, h / 2 + 10);
            }
            );
            const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.2),new THREE.MeshBasicMaterial({
                map: t
            }));
            m.position.set(x, 3.3, -5.98);
            scene.add(m);
        }
        ;
        poster('ANYTUNE FITNESS', '#6a2c91', -4.5);
        poster('NO PAIN NO GAIN', '#2e4a72', 0);
        poster('MINUM AIR!', '#3fa66a', 4.4);
        // yoga mats
        for (const [mx,mz,c] of [[-4, 2, '#8e6cc7'], [-1.8, 2.4, '#3fa66a']])
            U.mesh(U.roundedBox(0.9, 0.05, 2, 0.04), U.M(c), mx, 0.03, mz, scene).castShadow = false;
        const coach = npc(scene, {
            skin: 3,
            hairStyle: 7,
            hairColor: 0,
            body: 2,
            shirtStyle: 0,
            shirt: 6,
            pants: 1,
            brows: 2,
            mouth: 1
        }, 1.5, -1, -0.6);
        const lifter = npc(scene, MGC.randomAppearance(U.seeded(31)), -2.9, 2.2, 1.2);
        return {
            kind: 'gym',
            name: 'Anytune Fitness',
            scene,
            bench: benches[1],
            treadmill: treadmills[0],
            benches,
            treadmills,
            lifter,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots: [{
                id: 'lift',
                x: -3.5,
                z: -1.3,
                r: 2.6,
                label: 'Bench press workout (Strength) · 3 benches'
            }, {
                id: 'run',
                x: 4.0,
                z: -1.9,
                r: 2.2,
                label: 'Treadmill run (Stamina & Lung) · 3 treadmills'
            }, {
                id: 'coach',
                x: 1.5,
                z: 0.2,
                r: 1.4,
                label: 'Talk to Coach Ah Meng'
            }, ],
            update(dt, t) {
                coach.animate(dt, 0, false);
                lifter.animate(dt, 0, false);
                lifter.group.position.y = Math.abs(Math.sin(t * 3)) * 0.25;
            },
        };
    }

    // ---------------- Menus (shared with the game) ----------------
    MGC.MENUS = {
        hawker_wings: [{
            id: 'wings6',
            name: 'Chicken wings (6 pcs)',
            price: 16,
            hp: 30
        }, {
            id: 'wings3',
            name: 'Chicken wings (3 pcs)',
            price: 8.5,
            hp: 16
        }, {
            id: 'kangkung',
            name: 'Kangkung belacan',
            price: 12,
            hp: 18
        }, {
            id: 'luohan',
            name: 'Air mata kucing',
            price: 4,
            hp: 6,
            stamina: true
        }],
        hawker_satay: [{
            id: 'satayayam',
            name: 'Satay ayam (10 cucuk)',
            price: 12,
            hp: 28
        }, {
            id: 'sataydaging',
            name: 'Satay daging (10 cucuk)',
            price: 15,
            hp: 30
        }, {
            id: 'nasihimpit',
            name: 'Nasi impit + kuah kacang',
            price: 3,
            hp: 10
        }],
        hawker_seafood: [{
            id: 'ckt',
            name: 'Char kuey teow',
            price: 11,
            hp: 35
        }, {
            id: 'lala',
            name: 'Lala masak kam heong',
            price: 25,
            hp: 35
        }, {
            id: 'udang',
            name: 'Udang bakar',
            price: 35,
            hp: 40
        }, {
            id: 'tigerbeer',
            name: 'Teh O ais (jug)',
            price: 8,
            hp: 8,
            stamina: true
        }],
        hawker_durian: [{
            id: 'msk',
            name: 'Durian Musang King (1 kg)',
            price: 60,
            hp: 45
        }, {
            id: 'd24',
            name: 'Durian D24 (1 kg)',
            price: 35,
            hp: 40
        }, {
            id: 'kampung',
            name: 'Durian kampung (1 biji)',
            price: 15,
            hp: 30
        }],
        // pasar malam stalls
        // Ramadan bazaar stalls (3 PM – 8 PM daily)
        hawker_bz_murtabak: [{
            id: 'murtabak',
            name: 'Murtabak daging (4 keping)',
            price: 8,
            hp: 30
        }, {
            id: 'rotijohn',
            name: 'Roti john ayam',
            price: 6,
            hp: 26
        }],
        hawker_bz_percik: [{
            id: 'ayampercik',
            name: 'Ayam percik (2 cucuk)',
            price: 9,
            hp: 32
        }, {
            id: 'ayamgolek',
            name: 'Ayam golek (separuh ekor)',
            price: 15,
            hp: 40,
            stamina: true
        }],
        hawker_bz_lemang: [{
            id: 'lemang',
            name: 'Lemang + rendang',
            price: 10,
            hp: 34,
            stamina: true
        }, {
            id: 'nasikerabu',
            name: 'Nasi kerabu',
            price: 8,
            hp: 30
        }],
        hawker_bz_kuih: [{
            id: 'putupiring',
            name: 'Putu piring (4 biji)',
            price: 4,
            hp: 14
        }, {
            id: 'tepungpelita',
            name: 'Tepung pelita (4 biji)',
            price: 4,
            hp: 12
        }, {
            id: 'akok',
            name: 'Akok Kelantan (5 biji)',
            price: 5,
            hp: 14
        }],
        hawker_bz_air: [{
            id: 'katira',
            name: 'Air katira',
            price: 4,
            hp: 8
        }, {
            id: 'airjagung',
            name: 'Air jagung',
            price: 3.5,
            hp: 8
        }, {
            id: 'matakucing',
            name: 'Air mata kucing',
            price: 3.5,
            hp: 8
        }],
        hawker_ramly: [{
            id: 'ramly',
            name: 'Burger Ramly biasa (daging)',
            price: 4,
            hp: 18
        }, {
            id: 'ramlyspecial',
            name: 'Ramly special (telur balut)',
            price: 6,
            hp: 26
        }, {
            id: 'ramlyayam',
            name: 'Ramly ayam oblong',
            price: 5.5,
            hp: 22
        }],
        hawker_air: [{
            id: 'airbandung',
            name: 'Air sirap bandung (balang)',
            price: 2.5,
            hp: 6,
            stamina: true
        }, {
            id: 'airmatakucing',
            name: 'Air mata kucing',
            price: 3,
            hp: 7,
            stamina: true
        }, {
            id: 'tebu',
            name: 'Air tebu',
            price: 3,
            hp: 8,
            stamina: true
        }, {
            id: 'airlimau',
            name: 'Air limau ais',
            price: 2.5,
            hp: 6,
            stamina: true
        }],
        hawker_kuih: [{
            id: 'kuihlapis',
            name: 'Kuih lapis (3 keping)',
            price: 2,
            hp: 9
        }, {
            id: 'kuihonde',
            name: 'Onde-onde (5 biji)',
            price: 2,
            hp: 9
        }, {
            id: 'kuihserimuka',
            name: 'Seri muka',
            price: 2,
            hp: 10
        }, {
            id: 'karipap',
            name: 'Karipap pusing (3 biji)',
            price: 2.5,
            hp: 12
        }],
        hawker_buah: [{
            id: 'buahmangga',
            name: 'Mangga potong + asam boi',
            price: 3,
            hp: 8
        }, {
            id: 'buahjambu',
            name: 'Jambu batu + serbuk asam',
            price: 2,
            hp: 7
        }, {
            id: 'buahnenas',
            name: 'Nenas potong',
            price: 2,
            hp: 7
        }],
        // roadside gerai (street side): fritters by the piece in a paper bag, apam balik thin & crispy or thick & fluffy
        hawker_goreng: [{
            id: 'pisanggoreng',
            name: 'Pisang goreng (3 keping)',
            price: 2,
            hp: 12,
            stamina: true
        }, {
            id: 'cucur',
            name: 'Cucur udang (3 biji)',
            price: 2,
            hp: 12
        }, {
            id: 'keropoklekor',
            name: 'Keropok lekor + sos cili',
            price: 3,
            hp: 14
        }, {
            id: 'karipap',
            name: 'Karipap kentang (3 biji)',
            price: 2,
            hp: 12
        }, {
            id: 'kuihkeria',
            name: 'Kuih keria (3 biji)',
            price: 2,
            hp: 10,
            stamina: true
        }, {
            id: 'cempedakgoreng',
            name: 'Cempedak goreng (5 ulas)',
            price: 4,
            hp: 14
        }],
        hawker_apam: [{
            id: 'apamnipis',
            name: 'Apam balik nipis (rangup)',
            price: 2,
            hp: 10
        }, {
            id: 'apambalik',
            name: 'Apam balik tebal · kacang & gula',
            price: 6,
            hp: 22,
            stamina: true
        }, {
            id: 'apamjagung',
            name: 'Apam balik tebal · jagung & kacang',
            price: 7,
            hp: 24,
            stamina: true
        }, {
            id: 'tebu',
            name: 'Air tebu (bungkus)',
            price: 3,
            hp: 8,
            stamina: true
        }],
        hawker_abc: [{
            id: 'abc',
            name: 'ABC special',
            price: 6.5,
            hp: 12,
            stamina: true
        }, {
            id: 'cendol',
            name: 'Cendol durian',
            price: 7.5,
            hp: 14,
            stamina: true
        }, {
            id: 'tebu',
            name: 'Air tebu',
            price: 4,
            hp: 8,
            stamina: true
        }],
        club: [{
            id: 'tigger',
            name: 'Tigger Beer (pint)',
            price: 28,
            hp: 4,
            alc: 1
        }, {
            id: 'carlsbird',
            name: 'Carlsbird Beer (pint)',
            price: 28,
            hp: 4,
            alc: 1
        }, {
            id: 'whisky',
            name: 'Johnny Walking whisky shot',
            price: 35,
            hp: 2,
            alc: 1.5
        }, {
            id: 'tehmartini',
            name: 'Teh Tarik Martini',
            price: 38,
            hp: 5,
            alc: 1.2
        }, {
            id: 'lychee',
            name: 'Lychee Mojito',
            price: 32,
            hp: 5,
            alc: 1
        }, {
            id: 'tower',
            name: 'Beer tower (for the table)',
            price: 120,
            hp: 8,
            alc: 3
        }, {
            id: 'sirapfizz',
            name: 'Sirap Bandung Fizz (no alcohol)',
            price: 15,
            hp: 8,
            stamina: true
        }, {
            id: 'air',
            name: 'Mineral water',
            price: 8,
            hp: 5,
            stamina: true
        }],
        kopitiam: [{
            id: 'kopio',
            name: 'Kopi O panas',
            price: 2.2,
            hp: 8,
            stamina: true
        }, {
            id: 'kopic',
            name: 'Kopi C peng',
            price: 3.2,
            hp: 10,
            stamina: true
        }, {
            id: 'tehc',
            name: 'Teh C special (3 layer)',
            price: 4.5,
            hp: 12,
            stamina: true
        }, {
            id: 'kaya',
            name: 'Roti bakar kaya butter',
            price: 3.5,
            hp: 18
        }, {
            id: 'telur',
            name: 'Telur separuh masak (2)',
            price: 3,
            hp: 14
        }, {
            id: 'hailam',
            name: 'Mee Hailam',
            price: 9.5,
            hp: 35
        }, {
            id: 'nlbungkus',
            name: 'Nasi lemak bungkus',
            price: 4.5,
            hp: 25
        }],
        kandar: [{
            id: 'nkayam',
            name: 'Nasi kandar ayam goreng',
            price: 12.5,
            hp: 45
        }, {
            id: 'nkkambing',
            name: 'Nasi kandar kari kambing',
            price: 16,
            hp: 50
        }, {
            id: 'nksotong',
            name: 'Nasi kandar sotong + telur',
            price: 14,
            hp: 45
        }, {
            id: 'kuahcampur',
            name: 'Kuah campur banjir (free!)',
            price: 0.5,
            hp: 5
        }, {
            id: 'telurdadar',
            name: 'Telur dadar',
            price: 2.5,
            hp: 10
        }, {
            id: 'tehoais',
            name: 'Teh O ais limau',
            price: 3,
            hp: 8,
            stamina: true
        }],
        bkt: [{
            id: 'bkt',
            name: 'Bak kut teh (herbal soup)',
            price: 18,
            hp: 50
        }, {
            id: 'drybkt',
            name: 'Dry bak kut teh',
            price: 20,
            hp: 50
        }, {
            id: 'yauchar',
            name: 'Yau char kwai',
            price: 2.5,
            hp: 8
        }, {
            id: 'rice',
            name: 'Nasi putih + bawang goreng',
            price: 1.5,
            hp: 10
        }, {
            id: 'pot',
            name: 'Teko Chinese tea',
            price: 3,
            hp: 8,
            stamina: true
        }],
        kuih: [{
            id: 'lapis',
            name: 'Kuih lapis (3)',
            price: 2.5,
            hp: 10
        }, {
            id: 'onde',
            name: 'Onde-onde (5)',
            price: 3,
            hp: 12
        }, {
            id: 'serimuka',
            name: 'Seri muka',
            price: 1.5,
            hp: 8
        }, {
            id: 'karipap',
            name: 'Karipap pusing (3)',
            price: 3,
            hp: 14
        }, {
            id: 'bandung',
            name: 'Air sirap bandung',
            price: 2.5,
            hp: 6,
            stamina: true
        }],
        mcb: [{
            id: 'bigmek',
            name: 'Big Mek',
            price: 13.5,
            hp: 45
        }, {
            id: 'ayammek',
            name: 'Ayam Goreng Mek',
            price: 12,
            hp: 40
        }, {
            id: 'fries',
            name: 'Kentang Goreng',
            price: 5,
            hp: 15
        }, {
            id: 'sundae',
            name: 'Sundae Durian',
            price: 4,
            hp: 10
        }, {
            id: 'milomek',
            name: 'Milo Mek Flurry',
            price: 6.5,
            hp: 10,
            stamina: true
        }],
        ktc: [{
            id: 'ayam2',
            name: 'Ayam Goreng 2 Ketul',
            price: 11.9,
            hp: 45
        }, {
            id: 'pedas',
            name: 'Burger Pedas',
            price: 12.5,
            hp: 40
        }, {
            id: 'wedges',
            name: 'Wedges Keju',
            price: 6,
            hp: 20
        }, {
            id: 'coleslaw',
            name: 'Coleslaw',
            price: 4,
            hp: 10
        }, {
            id: 'pepsi',
            name: 'Air Bergas Besar',
            price: 4.5,
            hp: 5,
            stamina: true
        }],
        tealuv: [{
            id: 'bsboba',
            name: 'Brown Sugar Boba',
            price: 11.9,
            hp: 15,
            stamina: true
        }, {
            id: 'tehboba',
            name: 'Teh Tarik Boba',
            price: 9.9,
            hp: 15,
            stamina: true
        }, {
            id: 'matcha',
            name: 'Matcha Latte',
            price: 12.9,
            hp: 20
        }, {
            id: 'mango',
            name: 'Mango Smoothie',
            price: 10.9,
            hp: 15
        }],
        boostz: [{
            id: 'mmagic',
            name: 'Mango Magic',
            price: 13.9,
            hp: 20,
            stamina: true
        }, {
            id: 'berry',
            name: 'All Berry Bang',
            price: 14.9,
            hp: 20
        }, {
            id: 'green',
            name: 'Green Power',
            price: 13.9,
            hp: 25
        }, {
            id: 'banana',
            name: 'Banana Buzz',
            price: 12.9,
            hp: 20,
            stamina: true
        }],
        chagii: [{
            id: 'jasmine',
            name: 'Jasmine Milk Tea',
            price: 14.9,
            hp: 20,
            stamina: true
        }, {
            id: 'oolong',
            name: 'Oolong Milk Tea',
            price: 15.9,
            hp: 20
        }, {
            id: 'peach',
            name: 'Peach Oolong',
            price: 13.9,
            hp: 15,
            stamina: true
        }, {
            id: 'puer',
            name: 'Pu-erh Milk Tea',
            price: 15.9,
            hp: 20
        }],
    };
    MGC.FURNITURE = [{
        id: 'sofa',
        name: 'Sofa Empuk',
        price: 450
    }, {
        id: 'tv',
        name: 'TV 55 inci',
        price: 1200
    }, {
        id: 'almari',
        name: 'Almari Baju',
        price: 380
    }, {
        id: 'meja',
        name: 'Meja Makan Jati',
        price: 650
    }, {
        id: 'lukisan',
        name: 'Lukisan Pantai',
        price: 120
    }, {
        id: 'tikar',
        name: 'Tikar Mengkuang',
        price: 60
    }, {
        id: 'pokok',
        name: 'Pokok Monstera',
        price: 90
    }, {
        id: 'kipas',
        name: 'Kipas Siling',
        price: 220
    }, {
        id: 'rak',
        name: 'Rak Buku',
        price: 240
    }, {
        id: 'lampu',
        name: 'Lampu Lantai',
        price: 110
    }, {
        id: 'akuarium',
        name: 'Akuarium Ikan Laga',
        price: 320
    }, {
        id: 'kucing',
        name: 'Kucing Oyen + Katil',
        price: 150
    }, {
        id: 'rotan',
        name: 'Kerusi Rotan',
        price: 180
    }, {
        id: 'mejakopi',
        name: 'Meja Kopi',
        price: 140
    }, {
        id: 'peti',
        name: 'Peti Ais 2 Pintu',
        price: 900
    }, {
        id: 'karaoke',
        name: 'Set Karaoke',
        price: 500
    }, // 🌙 limited: only sold at the Sunday pasar malam (mainan & aksesori stalls), never at Perabot Jaya
    {
        id: 'pm_beruang',
        name: 'Teddy Beruang Gergasi',
        price: 28,
        pasar: 'mainan'
    }, {
        id: 'pm_kereta',
        name: 'Kereta Kawalan Jauh',
        price: 35,
        pasar: 'mainan'
    }, {
        id: 'pm_wau',
        name: 'Wau Bulan Mini',
        price: 22,
        pasar: 'mainan'
    }, {
        id: 'pm_belon',
        name: 'Belon Helium Berkelip',
        price: 9,
        pasar: 'mainan'
    }, {
        id: 'pm_kucingemas',
        name: 'Kucing Emas Pelambai',
        price: 18,
        pasar: 'aksesori'
    }, {
        id: 'pm_galaksi',
        name: 'Lampu Projektor Galaksi',
        price: 25,
        pasar: 'aksesori'
    }, {
        id: 'pm_speaker',
        name: 'Speaker LED Disko',
        price: 32,
        pasar: 'aksesori'
    }, // Meow Woof Pet Shop: toys and beds you place at home (your pets play with them / sleep on them)
    {
        id: 'pt_bola',
        name: 'Bola Getah Loceng',
        price: 12,
        petshop: 'toy',
        sp: 'any'
    }, {
        id: 'pt_tikus',
        name: 'Tikus Mainan Bulu',
        price: 9,
        petshop: 'toy',
        sp: 'cat'
    }, {
        id: 'pt_tiang',
        name: 'Tiang Cakar Kucing',
        price: 85,
        petshop: 'toy',
        sp: 'cat'
    }, {
        id: 'pt_tali',
        name: 'Tali Gigit Anjing',
        price: 15,
        petshop: 'toy',
        sp: 'dog'
    }, {
        id: 'pt_katilk',
        name: 'Katil Kucing Gebu',
        price: 60,
        petshop: 'bed',
        sp: 'cat'
    }, {
        id: 'pt_katila',
        name: 'Katil Anjing Besar',
        price: 90,
        petshop: 'bed',
        sp: 'dog'
    }, // 🏬 Suria KLCC mall shops (one each, placed at home like any furniture)
    {
        id: 'ml_robot',
        name: 'Robot Mainan Berlampu',
        price: 89,
        mall: 'toyzarus'
    }, {
        id: 'ml_dino',
        name: 'Dinosaur Hijau Comel',
        price: 69,
        mall: 'toyzarus'
    }, {
        id: 'ml_rocket',
        name: 'Roket Angkasa Mainan',
        price: 59,
        mall: 'toyzarus'
    }, {
        id: 'ml_train',
        name: 'Set Kereta Api Kayu',
        price: 129,
        mall: 'toyzarus'
    }, {
        id: 'ml_ducky',
        name: 'Itik Getah Gergasi',
        price: 49,
        mall: 'toyzarus'
    }, {
        id: 'ml_castle',
        name: 'Istana Blok Brikko',
        price: 249,
        mall: 'brikko'
    }, {
        id: 'ml_rubik',
        name: 'Kiub Rubik',
        price: 25,
        mall: 'brikko'
    }, {
        id: 'ml_dollhouse',
        name: 'Rumah Anak Patung',
        price: 199,
        mall: 'brikko'
    }, {
        id: 'ml_capybara',
        name: 'Kapibara Gebu (oren atas kepala)',
        price: 59,
        mall: 'minisu'
    }, {
        id: 'ml_bunny',
        name: 'Arnab Putih Gebu',
        price: 45,
        mall: 'minisu'
    }, {
        id: 'ml_cloudlamp',
        name: 'Lampu Awan',
        price: 79,
        mall: 'minisu'
    }, {
        id: 'ml_panda',
        name: 'Panda Gebu',
        price: 55,
        mall: 'minisu'
    }, {
        id: 'ml_cactus',
        name: 'Kaktus Senyum',
        price: 5.9,
        mall: 'daisu'
    }, {
        id: 'ml_mushroom',
        name: 'Lampu Cendawan',
        price: 5.9,
        mall: 'daisu'
    }, {
        id: 'ml_snowglobe',
        name: 'Glob Salji Mini',
        price: 5.9,
        mall: 'daisu'
    }, {
        id: 'ml_candle',
        name: 'Set Lilin Wangi',
        price: 5.9,
        mall: 'daisu'
    }, {
        id: 'ml_globe',
        name: 'Glob Dunia Berputar',
        price: 39,
        mall: 'smiggy'
    }, {
        id: 'ml_clock',
        name: 'Jam Meja Merah',
        price: 29,
        mall: 'smiggy'
    }, {
        id: 'ml_photo',
        name: 'Set Bingkai Gambar',
        price: 25,
        mall: 'smiggy'
    }, {
        id: 'ml_books',
        name: 'Rak Buku & Manga',
        price: 89,
        mall: 'kinokuniyo'
    }, {
        id: 'ml_figure',
        name: 'Figura Blind Box',
        price: 49,
        mall: 'popmarto'
    }, // 🧸 Kedai Mainan (street toy shop)
    {
        id: 'ml_teddy',
        name: 'Teddy Bear Besar',
        price: 119,
        mall: 'kedaimainan'
    }, {
        id: 'ml_gasing',
        name: 'Gasing Tradisional',
        price: 35,
        mall: 'kedaimainan'
    }, {
        id: 'ml_rccar',
        name: 'Kereta Kawalan Jauh',
        price: 159,
        mall: 'kedaimainan'
    }, {
        id: 'ml_wau',
        name: 'Wau Bulan Mini',
        price: 79,
        mall: 'kedaimainan'
    }, // 🏡 deco: Japandi at MOOJI and tropical modern at HOMMIE LIVING (Suria KLCC, Level 3); heritage pieces at Perabot Jaya
    {
        id: 'dk_sofajp',
        name: 'Sofa Japandi Linen',
        price: 1290,
        mall: 'mooji'
    }, {
        id: 'dk_mejarendah',
        name: 'Meja Rendah & Kusyen Zabuton',
        price: 390,
        mall: 'mooji'
    }, {
        id: 'dk_lantern',
        name: 'Lampu Kertas Jepun',
        price: 159,
        mall: 'mooji'
    }, {
        id: 'dk_cermin',
        name: 'Cermin Gerbang Kayu Oak',
        price: 259,
        mall: 'mooji'
    }, {
        id: 'dk_bonsai',
        name: 'Pokok Bonsai di Atas Rak',
        price: 189,
        mall: 'mooji'
    }, {
        id: 'dk_kerusitelur',
        name: 'Kerusi Telur Rotan Gantung',
        price: 699,
        mall: 'hommie'
    }, {
        id: 'dk_terrazzo',
        name: 'Meja Kopi Terrazzo Bulat',
        price: 459,
        mall: 'hommie'
    }, {
        id: 'dk_pendant',
        name: 'Lampu Gantung Rotan',
        price: 189,
        mall: 'hommie',
        kind: 'ceil'
    }, {
        id: 'dk_pisang',
        name: 'Pokok Burung Syurga',
        price: 149,
        mall: 'hommie'
    }, {
        id: 'dk_permaidani',
        name: 'Permaidani Bulat Jut',
        price: 229,
        mall: 'hommie',
        kind: 'flat'
    }, {
        id: 'dk_almariperanakan',
        name: 'Almari Peranakan Hijau',
        price: 1590
    }, {
        id: 'dk_pangkin',
        name: 'Pangkin Kayu Cengal',
        price: 480
    }, {
        id: 'dk_tempayan',
        name: 'Tempayan Tanah Liat',
        price: 95
    }, {
        id: 'dk_batik',
        name: 'Lukisan Batik Bunga Raya',
        price: 210,
        kind: 'wall'
    }, {
        id: 'dk_songket',
        name: 'Hiasan Dinding Songket',
        price: 260,
        kind: 'wall'
    }, {
        id: 'dk_rakdinding',
        name: 'Rak Dinding & Pokok Gantung',
        price: 140,
        kind: 'wall'
    }, {
        id: 'dk_kabinettv',
        name: 'Kabinet TV Kayu Oak',
        price: 520
    }, {
        id: 'ml_tv75',
        name: 'TV Pintar 75 inci',
        price: 4999,
        mall: 'harveynormal'
    }, {
        id: 'ml_washer',
        name: 'Mesin Basuh Depan',
        price: 1599,
        mall: 'harveynormal'
    }, {
        id: 'ml_aircond',
        name: 'Penghawa Dingin 1.5HP',
        price: 1899,
        mall: 'harveynormal'
    }, {
        id: 'ml_laptopdesk',
        name: 'Meja Belajar + Laptop',
        price: 4599,
        mall: 'machinez'
    }, {
        id: 'ml_speaker',
        name: 'Speaker Pintar',
        price: 399,
        mall: 'machinez'
    }, {
        id: 'ml_console',
        name: 'Konsol Permainan + Kabinet',
        price: 2399,
        mall: 'samsong'
    }, {
        id: 'ml_robovac',
        name: 'Robot Vakum',
        price: 1299,
        mall: 'samsong'
    }, {
        id: 'ml_ricecooker',
        name: 'Periuk Nasi Elektrik',
        price: 199,
        mall: 'senhang'
    }, {
        id: 'ml_microwave',
        name: 'Ketuhar Gelombang Mikro',
        price: 349,
        mall: 'senhang'
    }, {
        id: 'ml_airfryer',
        name: 'Air Fryer',
        price: 299,
        mall: 'senhang'
    }, {
        id: 'ml_coffee',
        name: 'Mesin Kopi Espresso',
        price: 899,
        mall: 'senhang'
    }, {
        id: 'ml_fanstand',
        name: 'Kipas Tanpa Bilah',
        price: 1999,
        mall: 'dyzon'
    }, {
        id: 'ml_rug',
        name: 'Permaidani Bulat',
        price: 199,
        mall: 'mooji'
    }, {
        id: 'ml_mirror',
        name: 'Cermin Berdiri',
        price: 259,
        mall: 'mooji'
    }, {
        id: 'ml_plant',
        name: 'Pokok Fiddle Fig',
        price: 149,
        mall: 'mooji'
    }, {
        id: 'ml_beanbag',
        name: 'Beanbag Merah',
        price: 199,
        mall: 'hommie'
    }, {
        id: 'ml_bed',
        name: 'Katil Queen',
        price: 1499,
        mall: 'hommie'
    }, {
        id: 'ml_gamingchair',
        name: 'Kerusi Gaming',
        price: 899,
        mall: 'hommie'
    }, {
        id: 'ml_neon',
        name: 'Papan Neon "LEPAK"',
        price: 159,
        mall: 'hommie'
    }, // 🎨 five more home themes (sold around town): kawaii pastel at MINISU, gamer RGB at MACHINEZ, luxury gold at the Kedai Emas,
    // retro 80an at Perabot Jaya, industrial loft at HOMMIE LIVING. Each has a matching wall and floor (MGC.HOME_WALLS / FLOORS).
    {
        id: 'th_katilawan',
        name: 'Katil Awan Pastel',
        price: 1290,
        mall: 'minisu',
        theme: 'kawaii'
    }, {
        id: 'th_sofapink',
        name: 'Sofa Gebu Pink',
        price: 690,
        mall: 'minisu',
        theme: 'kawaii'
    }, {
        id: 'th_solek',
        name: 'Meja Solek Lampu Hollywood',
        price: 459,
        mall: 'minisu',
        theme: 'kawaii'
    }, {
        id: 'th_rakpelangi',
        name: 'Rak Pelangi',
        price: 189,
        mall: 'minisu',
        theme: 'kawaii'
    }, {
        id: 'th_lampubulan',
        name: 'Lampu Bulan Berkilau',
        price: 89,
        mall: 'minisu',
        theme: 'kawaii'
    }, {
        id: 'th_permaidanihati',
        name: 'Permaidani Hati',
        price: 129,
        mall: 'minisu',
        theme: 'kawaii',
        kind: 'flat'
    }, {
        id: 'th_mejagaming',
        name: 'Meja Gaming RGB 3 Skrin',
        price: 2899,
        mall: 'machinez',
        theme: 'gamer'
    }, {
        id: 'th_heksa',
        name: 'Panel Heksagon Neon',
        price: 259,
        mall: 'machinez',
        theme: 'gamer',
        kind: 'wall'
    }, {
        id: 'th_rakfigura',
        name: 'Rak Figura LED',
        price: 399,
        mall: 'machinez',
        theme: 'gamer'
    }, {
        id: 'th_lampurgb',
        name: 'Lampu Bar RGB',
        price: 129,
        mall: 'machinez',
        theme: 'gamer'
    }, {
        id: 'th_beanbaggamer',
        name: 'Beanbag Gamer Neon',
        price: 249,
        mall: 'machinez',
        theme: 'gamer'
    }, {
        id: 'th_chesterfield',
        name: 'Sofa Baldu Chesterfield',
        price: 3990,
        mall: 'kedaiemas',
        theme: 'mewah'
    }, {
        id: 'th_candelier',
        name: 'Candelier Kristal',
        price: 2590,
        mall: 'kedaiemas',
        theme: 'mewah',
        kind: 'ceil'
    }, {
        id: 'th_mejamarmar',
        name: 'Meja Kopi Marmar Emas',
        price: 1490,
        mall: 'kedaiemas',
        theme: 'mewah'
    }, {
        id: 'th_pasuemas',
        name: 'Pasu Emas Gergasi',
        price: 690,
        mall: 'kedaiemas',
        theme: 'mewah'
    }, {
        id: 'th_cerminbarok',
        name: 'Cermin Barok Emas',
        price: 1290,
        mall: 'kedaiemas',
        theme: 'mewah',
        kind: 'wall'
    }, {
        id: 'th_piano',
        name: 'Piano Hitam Berkilat',
        price: 8990,
        mall: 'kedaiemas',
        theme: 'mewah'
    }, {
        id: 'th_sofajati',
        name: 'Set Sofa Jati Retro',
        price: 890,
        theme: 'retro'
    }, {
        id: 'th_tvkotak',
        name: 'TV Kotak Kayu Lama',
        price: 350,
        theme: 'retro'
    }, {
        id: 'th_radio',
        name: 'Radio Kaset Dua Speaker',
        price: 180,
        theme: 'retro'
    }, {
        id: 'th_almarikaca',
        name: 'Almari Kaca Pinggan Mangkuk',
        price: 650,
        theme: 'retro'
    }, {
        id: 'th_kipasmeja',
        name: 'Kipas Meja Hijau Lama',
        price: 90,
        theme: 'retro'
    }, {
        id: 'th_jambandul',
        name: 'Jam Dinding Bandul',
        price: 230,
        theme: 'retro',
        kind: 'wall'
    }, {
        id: 'th_rakpaip',
        name: 'Rak Paip Besi & Kayu',
        price: 590,
        mall: 'hommie',
        theme: 'loft'
    }, {
        id: 'th_sofakulit',
        name: 'Sofa Kulit Coklat',
        price: 2190,
        mall: 'hommie',
        theme: 'loft'
    }, {
        id: 'th_edison',
        name: 'Lampu Mentol Edison',
        price: 259,
        mall: 'hommie',
        theme: 'loft',
        kind: 'ceil'
    }, {
        id: 'th_mejapalet',
        name: 'Meja Kopi Palet Kayu',
        price: 290,
        mall: 'hommie',
        theme: 'loft'
    }, {
        id: 'th_kerusibar',
        name: 'Set Kerusi Bar Besi',
        price: 390,
        mall: 'hommie',
        theme: 'loft'
    }, {
        id: 'th_papanopen',
        name: 'Papan Lampu "OPEN"',
        price: 199,
        mall: 'hommie',
        theme: 'loft',
        kind: 'wall'
    }, // 🎁 Kotak Misteri · Deko Berkilau prizes (js/mystery.js): not sold anywhere, they come from the RM 8.90 mystery box
    ...((MGC.MYSTERY && MGC.MYSTERY.DECO) || []).map(d => Object.assign({
        id: d.id,
        name: '✨ ' + d.name,
        price: 0,
        mystery: true
    }, d.kind ? {
        kind: d.kind
    } : {})), ];

    // ---------------- MCB / KTC ----------------
    function fastFood(kind) {
        const B = kind === 'mcb' ? {
            name: 'MCB',
            main: '#da291c',
            accent: '#ffc72c',
            tile: ['#f6efe2', '#e9dcc6'],
            seat: '#ffc72c'
        } : {
            name: 'KTC',
            main: '#c8102e',
            accent: '#ffffff',
            tile: ['#f4f1ec', '#dcd6cd'],
            seat: '#c8102e'
        };
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = B.tile[0];
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = B.tile[1];
            x.fillRect(0, 0, 32, 32);
            x.fillRect(32, 32, 32, 32);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#fffaf2';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = B.main;
            x.fillRect(0, 84, 64, 44);
            x.fillStyle = B.accent;
            x.fillRect(0, 80, 64, 5);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#2b2230',
            matColor: B.main
        });
        const {scene, colliders} = R;
        const white = U.M('#fffaf0')
          , main = U.M(B.main)
          , acc = U.M(B.accent);
        U.mesh(U.roundedBox(9, 1.1, 1.2, 0.15), main, -1, 0.55, -4.5, scene);
        U.mesh(U.roundedBox(9.1, 0.12, 1.3, 0.05), white, -1, 1.12, -4.5, scene);
        colliders.push({
            type: 'box',
            minX: -5.6,
            maxX: 3.6,
            minZ: -5.2,
            maxZ: -3.8
        });
        for (const tx of [-4, -1, 2]) {
            U.mesh(U.roundedBox(0.5, 0.35, 0.08, 0.04), U.M('#1b1f2a'), tx, 1.4, -4.3, scene).rotation.x = -0.4;
        }
        // trays of food on the counter
        for (let i = 0; i < 4; i++) {
            U.mesh(U.roundedBox(0.6, 0.05, 0.4, 0.02), U.M('#8a5a35'), -4 + i * 1.5, 1.2, -4.6, scene);
            U.mesh(U.roundedBox(0.22, 0.18, 0.18, 0.05), acc, -4.1 + i * 1.5, 1.33, -4.6, scene);
        }
        // self-order kiosks
        for (const kx of [5.2, 6.6]) {
            U.mesh(U.roundedBox(0.9, 1.9, 0.3, 0.1), white, kx, 0.95, -4.8, scene);
            U.mesh(U.roundedBox(0.7, 1.0, 0.05, 0.04), U.M('#5d93b8'), kx, 1.3, -4.62, scene);
            colliders.push({
                type: 'box',
                minX: kx - 0.5,
                maxX: kx + 0.5,
                minZ: -5.1,
                maxZ: -4.5
            });
        }
        // brand board + menu board
        const logo = canvasTex(512, 160, (x, w, h) => {
            x.fillStyle = B.main;
            x.fillRect(0, 0, w, h);
            x.fillStyle = B.accent;
            x.font = '700 110px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText(B.name, w / 2, h / 2 + 6);
        }
        );
        const lm = new THREE.Mesh(new THREE.PlaneGeometry(3.2,1.0),new THREE.MeshBasicMaterial({
            map: logo
        }));
        lm.position.set(-4.2, 3.5, -5.98);
        scene.add(lm);
        const menu = canvasTex(512, 256, (x, w, h) => {
            x.fillStyle = '#1b1f2a';
            x.fillRect(0, 0, w, h);
            x.fillStyle = B.main;
            x.fillRect(0, 0, w, 44);
            x.fillStyle = '#fff';
            x.font = '700 30px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.fillText('MENU', w / 2, 33);
            x.font = '600 24px Nunito, sans-serif';
            x.textAlign = 'left';
            MGC.MENUS[kind].forEach( (m, i) => {
                x.fillStyle = '#fffaf0';
                x.fillText(m.name, 26, 80 + i * 36);
                x.textAlign = 'right';
                x.fillStyle = '#ffd34d';
                x.fillText('RM ' + m.price.toFixed(2), w - 26, 80 + i * 36);
                x.textAlign = 'left';
            }
            );
        }
        );
        const mb = new THREE.Mesh(new THREE.PlaneGeometry(4,2),new THREE.MeshBasicMaterial({
            map: menu
        }));
        mb.position.set(0.6, 3.3, -5.98);
        scene.add(mb);
        // booths and tables
        const boothSeats = [];
        for (const [bx,bz] of [[-5.5, 0.5], [-5.5, 3.4], [5.4, 0.5], [5.4, 3.4]]) {
            U.mesh(U.roundedBox(1.6, 0.08, 1.0, 0.04), white, bx, 0.82, bz, scene);
            U.mesh(U.cylGeo(0.08, 0.1, 0.8, 8), U.M('#c9ced6'), bx, 0.41, bz, scene);
            for (const s of [-1, 1]) {
                U.mesh(U.roundedBox(1.7, 0.45, 0.55, 0.15), U.M(B.seat), bx, 0.25, bz + s * 0.95, scene);
                U.mesh(U.roundedBox(1.7, 0.7, 0.2, 0.08), U.M(B.seat), bx, 0.75, bz + s * 1.2, scene);
            }
            colliders.push({
                type: 'box',
                minX: bx - 0.95,
                maxX: bx + 0.95,
                minZ: bz - 1.35,
                maxZ: bz + 1.35
            });
            U.mesh(U.roundedBox(0.3, 0.12, 0.22, 0.04), acc, bx + 0.3, 0.92, bz, scene);
            for (const s of [-1, 1])
                for (const ox of [-0.4, 0.4])
                    boothSeats.push({
                        x: bx + ox,
                        z: bz + s * 0.95,
                        yaw: s < 0 ? 0 : Math.PI,
                        y: 0.08,
                        table: {
                            x: bx + ox * 0.8,
                            z: bz,
                            y: 0.86
                        },
                        inside: true
                    });
        }
        for (const [tx,tz] of [[-1.5, 1.5], [1.8, 2.4]]) {
            U.mesh(U.cylGeo(0.6, 0.6, 0.07, 18), white, tx, 0.8, tz, scene);
            U.mesh(U.cylGeo(0.07, 0.1, 0.8, 8), U.M('#c9ced6'), tx, 0.4, tz, scene);
            colliders.push({
                type: 'circle',
                x: tx,
                z: tz,
                r: 0.7
            });
        }
        npc(scene, {
            skin: 2,
            hairStyle: 6,
            headwear: 2,
            shirt: 1,
            shirtStyle: 0,
            pants: 1,
            mouth: 0,
            eyes: 1
        }, -1, -5.4, 0);
        const c1 = npc(scene, MGC.randomAppearance(U.seeded(kind === 'mcb' ? 51 : 61)), 2.6, 1.2, -1.4);
        const c2 = npc(scene, MGC.randomAppearance(U.seeded(kind === 'mcb' ? 53 : 67)), -2.4, 3.6, 2.2);
        return {
            kind,
            name: B.name,
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots: [{
                id: 'orderFast',
                x: -1,
                z: -3.1,
                r: 1.8,
                label: 'Order at the counter'
            }],
            seats: boothSeats,
            update(dt, t) {
                c1.animate(dt, 0, false);
                c2.animate(dt, 0, false);
                c1.head.rotation.y = Math.sin(t) * 0.4;
            },
        };
    }

    // ---------------- Balai Polis lokap ----------------
    function lokap() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#c9ced6';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = '#bcc2cb';
            x.fillRect(0, 0, 32, 32);
            x.fillRect(32, 32, 32, 32);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#e9edf2';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#2e4a72';
            x.fillRect(0, 88, 64, 40);
            x.fillStyle = '#ffffff';
            x.fillRect(0, 84, 64, 4);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#1b2235',
            matColor: '#2e4a72'
        });
        const {scene, colliders} = R;
        const steel = U.M('#7a8494')
          , dark = U.M('#3a3f4b')
          , white = U.M('#f4f6f8');
        // cell: back-left corner, bars along x = 0 and z = 1.4, with a locked door
        const CX = 0
          , CZ = 1.4;
        const barGeo = U.cylGeo(0.05, 0.05, 3.2, 6);
        for (let z = -5.8; z <= CZ; z += 0.4)
            U.mesh(barGeo, steel, CX, 1.6, z, scene);
        // cell door: the bars between x = -3.8 and -2.2 hang on a hinge so the officer can swing them open
        const door = new THREE.Group();
        door.position.set(-3.85, 0, CZ);
        scene.add(door);
        for (let x = -7.8; x <= CX; x += 0.4) {
            if (x > -3.85 && x < -2.15)
                U.mesh(barGeo, steel, x + 3.85, 1.6, 0, door);
            else
                U.mesh(barGeo, steel, x, 1.6, CZ, scene);
        }
        U.mesh(new THREE.BoxGeometry(0.12,0.12,7.2), steel, CX, 3.2, -2.2, scene);
        U.mesh(new THREE.BoxGeometry(8,0.12,0.12), steel, -3.9, 3.2, CZ, scene);
        U.mesh(new THREE.BoxGeometry(8,0.12,0.12), steel, -3.9, 0.15, CZ, scene);
        U.mesh(new THREE.BoxGeometry(0.12,0.12,7.2), steel, CX, 0.15, -2.2, scene);
        // locked door with a padlock
        U.mesh(new THREE.BoxGeometry(1.6,0.14,0.14), dark, 0.85, 1.7, 0.05, door);
        U.mesh(U.roundedBox(0.3, 0.32, 0.12, 0.05), U.M('#e6b422'), 1.55, 1.5, 0.12, door);
        colliders.push({
            type: 'box',
            minX: CX - 0.15,
            maxX: CX + 0.15,
            minZ: -7,
            maxZ: CZ + 0.15
        }, {
            type: 'box',
            minX: -9,
            maxX: CX + 0.15,
            minZ: CZ - 0.15,
            maxZ: CZ + 0.15
        });
        // inside the cell: bench, mat, toilet, sink, high window
        U.mesh(U.roundedBox(3.2, 0.5, 0.9, 0.1), U.M('#8a5a35'), -5.6, 0.45, -5.0, scene);
        colliders.push({
            type: 'box',
            minX: -7.3,
            maxX: -4.0,
            minZ: -5.6,
            maxZ: -4.5
        });
        U.mesh(U.roundedBox(1.8, 0.12, 1.0, 0.05), U.M('#3d7fd1'), -5.8, 0.06, -2.4, scene).castShadow = false;
        U.mesh(U.roundedBox(0.6, 0.5, 0.7, 0.2), white, -1.0, 0.25, -5.1, scene);
        U.mesh(U.roundedBox(0.6, 0.6, 0.2, 0.08), white, -1.0, 0.7, -5.5, scene);
        colliders.push({
            type: 'circle',
            x: -1.0,
            z: -5.1,
            r: 0.45
        });
        U.mesh(new THREE.BoxGeometry(1.4,0.8,0.1), U.M('#86bcd6'), -4, 3.6, -5.99, scene);
        for (let i = 0; i < 4; i++)
            U.mesh(U.cylGeo(0.03, 0.03, 0.8, 4), steel, -4.5 + i * 0.33, 3.6, -5.92, scene);
        // officer's side: desk, chair, filing cabinet, notice board, clock
        U.mesh(U.roundedBox(2.6, 0.95, 1.1, 0.08), U.M('#c9a675'), 4.4, 0.48, -1.5, scene);
        colliders.push({
            type: 'box',
            minX: 3.0,
            maxX: 5.8,
            minZ: -2.1,
            maxZ: -0.9
        });
        U.mesh(U.roundedBox(0.7, 0.45, 0.06, 0.03), U.M('#1b1f2a'), 4.0, 1.2, -1.7, scene);
        U.mesh(U.roundedBox(0.9, 1.6, 0.6, 0.06), U.M('#7a8494'), 7.2, 0.8, -5.3, scene);
        colliders.push({
            type: 'box',
            minX: 6.7,
            maxX: 7.7,
            minZ: -5.7,
            maxZ: -4.9
        });
        const sign = canvasTex(512, 160, (x, w, h) => {
            x.fillStyle = '#2e4a72';
            x.fillRect(0, 0, w, h);
            x.fillStyle = '#ffd34d';
            x.font = '700 64px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('BALAI POLIS', w / 2, h / 2 + 4);
        }
        );
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(3,0.95),new THREE.MeshBasicMaterial({
            map: sign
        }));
        sm.position.set(4.4, 3.6, -5.98);
        scene.add(sm);
        const note = canvasTex(256, 192, (x, w, h) => {
            x.fillStyle = '#f4ead2';
            x.fillRect(0, 0, w, h);
            x.fillStyle = '#c2504a';
            x.font = '700 26px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.fillText('DILARANG', w / 2, 60);
            x.fillText('BUANG SAMPAH', w / 2, 100);
            x.fillStyle = '#3d3326';
            x.font = '600 18px Nunito, sans-serif';
            x.fillText('Denda RM 500', w / 2, 140);
        }
        );
        const nm = new THREE.Mesh(new THREE.PlaneGeometry(1.3,1),new THREE.MeshBasicMaterial({
            map: note
        }));
        nm.position.set(1.8, 2.6, -5.98);
        scene.add(nm);
        const clockT = canvasTex(128, 128, (x) => {
            x.fillStyle = '#fff';
            x.beginPath();
            x.arc(64, 64, 60, 0, 7);
            x.fill();
            x.strokeStyle = '#3d3326';
            x.lineWidth = 6;
            x.stroke();
            x.beginPath();
            x.moveTo(64, 64);
            x.lineTo(64, 24);
            x.moveTo(64, 64);
            x.lineTo(92, 70);
            x.stroke();
        }
        );
        const cm = new THREE.Mesh(new THREE.CircleGeometry(0.4,20),new THREE.MeshBasicMaterial({
            map: clockT
        }));
        cm.position.set(7, 3.4, -5.97);
        scene.add(cm);
        // visitors' side: a row of waiting chairs and a 'Kaunter Ikat Jamin' sign on the desk
        for (let i = 0; i < 3; i++) {
            U.mesh(U.roundedBox(0.6, 0.08, 0.6, 0.03), U.M('#3d7fd1'), 7.2, 0.48, 0.8 + i * 0.75, scene);
            U.mesh(U.roundedBox(0.08, 0.6, 0.6, 0.03), U.M('#3d7fd1'), 7.5, 0.8, 0.8 + i * 0.75, scene);
        }
        colliders.push({
            type: 'box',
            minX: 6.85,
            maxX: 7.6,
            minZ: 0.45,
            maxZ: 2.65
        });
        const ctr = canvasTex(256, 64, (x, w, h) => {
            x.fillStyle = '#ffd34d';
            x.fillRect(0, 0, w, h);
            x.fillStyle = '#2e4a72';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            const t = MGC.tr ? MGC.tr('KAUNTER IKAT JAMIN') : 'KAUNTER IKAT JAMIN';
            let fs = 30;
            do {
                x.font = `700 ${fs}px Fredoka, sans-serif`;
            } while (x.measureText(t).width > w - 18 && --fs > 12);
            x.fillText(t, w / 2, h / 2 + 2);
        }
        );
        // shrinks to fit, so the sign is never cut off
        const cs = new THREE.Mesh(new THREE.PlaneGeometry(1.8,0.45),new THREE.MeshBasicMaterial({
            map: ctr
        }));
        cs.position.set(4.4, 0.6, -0.94);
        scene.add(cs);
        const officer = npc(scene, {
            skin: 4,
            hairStyle: 0,
            facialHair: 1,
            brows: 1,
            uniform: 'polis'
        }, 4.4, -2.7, 0);
        // release: the officer walks over, unlocks and swings the door open, tells you you're free
        let rel = null
          , bubble = null
          , relNext = null;
        const startRel = (say, cb) => {
            officer.group.position.set(PATH[0][0], 0, PATH[0][1]);
            rel = {
                t: 0,
                leg: 0,
                cb,
                say
            };
        }
        ;
        // relNext: a release asked for while the officer was still busy with another one
        const PATH = [[4.4, -2.7], [2.2, -0.6], [1.2, 2.6], [-1.7, 2.8]];
        const inmate = npc(scene, {
            skin: 2,
            hairStyle: 5,
            shirt: 6,
            pants: 3,
            shirtStyle: 0,
            eyes: 3,
            mouth: 2
        }, -6.4, -4.3, 0.3);
        // WANTED board (right wall): the most wanted right now, redrawn by the game while you're in the balai
        const wcv = document.createElement('canvas');
        wcv.width = 512;
        wcv.height = 384;
        const wtex = new THREE.CanvasTexture(wcv);
        const wb = new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.95),new THREE.MeshBasicMaterial({
            map: wtex
        }));
        wb.position.set(7.98, 2.35, 4.1);
        wb.rotation.y = -Math.PI / 2;
        scene.add(wb);
        U.mesh(new THREE.BoxGeometry(0.06,2.1,2.75), U.M('#5b3a22'), 8.02, 2.35, 4.1, scene);
        function setWanted(rows, me) {
            const x = wcv.getContext('2d');
            x.fillStyle = '#f4ead2';
            x.fillRect(0, 0, 512, 384);
            x.fillStyle = '#b3261e';
            x.fillRect(0, 0, 512, 62);
            x.fillStyle = '#fffaf0';
            x.font = '800 40px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.fillText('DIKEHENDAKI · WANTED', 256, 45);
            x.textAlign = 'left';
            rows.forEach( (r, i) => {
                const y = 100 + i * 34;
                x.fillStyle = r.me ? '#b3261e' : r.npc ? '#6b6155' : '#1f2a44';
                x.font = `${r.npc ? 600 : 700} 24px Fredoka, sans-serif`;
                x.fillText(`${i + 1}. ${r.name}`.slice(0, 30), 24, y);
                x.fillStyle = '#e9a400';
                x.textAlign = 'right';
                x.fillText('★'.repeat(r.stars) + '☆'.repeat(Math.max(0, 5 - r.stars)), 490, y);
                x.textAlign = 'left';
            }
            );
            x.fillStyle = '#1f2a44';
            x.font = '600 17px Fredoka, sans-serif';
            x.fillText(`Rekod anda · paling tinggi ★${me.best} · ditangkap ${me.arrests}× · duit kopi ${me.bribes}× · AES ${me.aes}×`, 24, 368);
            wtex.needsUpdate = true;
        }
        setWanted([], {
            best: 0,
            arrests: 0,
            bribes: 0,
            aes: 0
        });
        inmate.group.position.y = 0.2;
        return {
            kind: 'lokap',
            name: 'Balai Polis · Lokap',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            // detainees start in the cell; visitors come in through the front door (the cell keeps them apart)
            spawn: {
                x: -3,
                z: -1,
                yaw: 0
            },
            visit: {
                x: 3.2,
                z: 4.6,
                yaw: Math.PI
            },
            exitZ: 6.0,
            setWanted,
            spots: [{
                id: 'wanted',
                x: 7.0,
                z: 4.1,
                r: 1.3,
                label: 'Papan WANTED (most wanted list)',
                free: true
            }, {
                id: 'bail',
                x: -3,
                z: 0.6,
                r: 1.4,
                label: 'Pay bail at the cell door',
                jail: true
            }, {
                id: 'inmate',
                x: -6.0,
                z: -3.4,
                r: 1.3,
                label: 'Talk to the other detainee',
                jail: true
            }, {
                id: 'officerBail',
                x: 4.4,
                z: -0.2,
                r: 1.6,
                label: 'Kaunter: talk to Sarjan Rahim · 📋 laporan polis / ikat jamin',
                free: true
            }],
            update(dt, t) {
                inmate.animate(dt, 0, false);
                if (!rel) {
                    officer.animate(dt, 0, false);
                    officer.head.rotation.y = Math.sin(t * 0.5) * 0.6;
                    return;
                }
                rel.t += dt;
                const g = officer.group;
                if (rel.leg < PATH.length - 1) {
                    const [tx,tz] = PATH[rel.leg + 1]
                      , dx = tx - g.position.x
                      , dz = tz - g.position.z
                      , d = Math.hypot(dx, dz);
                    if (d < 0.1)
                        rel.leg++;
                    else {
                        const st = Math.min(d, 2.6 * dt);
                        g.position.x += dx / d * st;
                        g.position.z += dz / d * st;
                        g.rotation.y = Math.atan2(dx, dz);
                    }
                    officer.animate(dt, 2.6, false);
                    officer.head.rotation.y = 0;
                } else {
                    g.rotation.y = Math.PI;
                    officer.animate(dt, 0, false);
                    if (!rel.opened) {
                        rel.opened = true;
                        rel.openT = rel.t;
                        officer.attack();
                        MGC.audio.noise(0.25, 2500, 0.2);
                        MGC.audio.tone(320, 0.2, 'square', 0.04);
                        if (rel.say) {
                            bubble = MGC.bubbleSprite(rel.say);
                            scene.add(bubble);
                            bubble.position.set(g.position.x, 2.25 + bubble.userData.h / 2, g.position.z);
                            MGC.audio.babble(rel.say, 'Polis');
                        }
                    }
                    door.rotation.y = Math.min(1, (rel.t - rel.openT) / 0.7) * 1.7;
                    if (rel.t - rel.openT > 2.4 && !rel.done) {
                        rel.done = true;
                        const cb = rel.cb;
                        setTimeout( () => {
                            if (bubble)
                                scene.remove(bubble);
                            bubble = null;
                            rel = null;
                            door.rotation.y = 0;
                            g.position.set(4.4, 0, -2.7);
                            g.rotation.y = 0;
                            if (relNext) {
                                const n = relNext;
                                relNext = null;
                                startRel(n.say, n.cb);
                            }
                        }
                        , 900);
                        cb();
                    }
                }
            },
            // your own release while the officer is still letting someone else out used to be dropped: your time was up but the
            // cell never opened and you stayed inside. Now it waits its turn (and the game has a safety net too).
            releaseAnim(say, cb) {
                if (rel) {
                    relNext = {
                        say,
                        cb
                    };
                    return;
                }
                startRel(say, cb);
            },
            releasing: () => !!rel,
        };
    }

    // ---------------- Pusat Sukan Jaguh: badminton / pickleball / bowling / futsal halls ----------------
    // ---------------- Home garage: concrete floor, two car bays and two motor bays, a workbench to customise, a key board ----------------
    // the roller door at the front opens to the street; the side door goes back into the house
    function garageRoom() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#b4b8bf';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = 'rgba(0,0,0,.07)';
            x.fillRect(0, 0, 64, 2);
            x.fillRect(0, 0, 2, 64);
            x.fillStyle = 'rgba(30,30,40,.15)';
            x.beginPath();
            x.ellipse(44, 20, 6, 3, 0.4, 0, 7);
            x.fill();
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#e9e2d0';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#c9c2b0';
            for (let i = 0; i < 8; i++)
                x.fillRect(0, i * 16, 64, 1);
            x.fillStyle = '#ffd34d';
            x.fillRect(0, 100, 64, 6);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#1f1b14',
            matColor: '#2c2620'
        });
        const {scene, colliders} = R;
        const dark = U.M('#2b2f36')
          , yellow = U.M('#ffd34d')
          , steel = U.M('#7a8494');
        // painted bays
        const BAYS = {
            car: [[-4.6, -2.4], [0.6, -2.4]],
            bike: [[3.5, -3.6], [5.1, -3.6]]
        };
        // every bay has a clear run to the big front door
        for (const [x,z] of BAYS.car) {
            for (const sx of [-1, 1])
                U.mesh(new THREE.BoxGeometry(0.08,0.012,4.4), yellow, x + sx * 1.3, 0.01, z, scene).castShadow = false;
            U.mesh(new THREE.BoxGeometry(2.6,0.012,0.08), yellow, x, 0.01, z - 2.2, scene).castShadow = false;
        }
        for (const [x,z] of BAYS.bike) {
            for (const sx of [-1, 1])
                U.mesh(new THREE.BoxGeometry(0.06,0.012,2.2), yellow, x + sx * 0.6, 0.01, z, scene).castShadow = false;
        }
        U.signMesh('KERETA 1', '#2c2620', '#ffd34d', 1.4, 0.35, scene, -4.6, 2.6, -5.96);
        U.signMesh('KERETA 2', '#2c2620', '#ffd34d', 1.4, 0.35, scene, 0.6, 2.6, -5.96);
        U.signMesh('MOTOR', '#2c2620', '#ffd34d', 1.2, 0.35, scene, 4.3, 2.6, -5.96);
        // workbench with a pegboard, toolbox and a tyre stack; key board by the house door; oil stain
        U.mesh(U.roundedBox(0.9, 1.0, 3.0, 0.06), U.M('#8a5a35'), 7.35, 0.5, 1.5, scene);
        colliders.push({
            type: 'box',
            minX: 6.9,
            maxX: 8,
            minZ: 0,
            maxZ: 3.0
        });
        // (against the right wall, out of the motors' way)
        U.mesh(U.roundedBox(0.4, 0.4, 0.7, 0.04), U.M('#d6312a'), 7.35, 1.2, 2.2, scene);
        U.mesh(U.roundedBox(0.36, 0.32, 0.5, 0.03), dark, 7.35, 1.16, 0.9, scene);
        const peg = canvasTex(256, 128, (x, w, h) => {
            x.fillStyle = '#c9a26a';
            x.fillRect(0, 0, w, h);
            x.strokeStyle = '#7a8494';
            x.lineWidth = 6;
            x.lineCap = 'round';
            for (let i = 0; i < 8; i++) {
                x.beginPath();
                x.moveTo(24 + i * 30, 20);
                x.lineTo(24 + i * 30, 60 + (i % 3) * 14);
                x.stroke();
            }
        }
        );
        const pm = new THREE.Mesh(new THREE.PlaneGeometry(3,1.5),new THREE.MeshBasicMaterial({
            map: peg
        }));
        pm.position.set(7.95, 2.2, 1.5);
        pm.rotation.y = -Math.PI / 2;
        scene.add(pm);
        for (let k = 0; k < 4; k++)
            U.mesh(new THREE.TorusGeometry(0.4,0.14,6,14), dark, 7.0, 0.16 + k * 0.3, 4.6, scene).rotation.x = Math.PI / 2;
        colliders.push({
            type: 'circle',
            x: 7.0,
            z: 4.6,
            r: 0.6
        });
        U.mesh(new THREE.BoxGeometry(0.06,0.6,1.0), U.M('#8a5a35'), -7.95, 1.8, 3.0, scene);
        for (let k = 0; k < 4; k++)
            U.mesh(U.sphereGeo(0.04, 6), U.M('#c9a227'), -7.9, 1.7, 2.6 + k * 0.26, scene);
        U.signMesh('KUNCI', '#2c2620', '#ffd34d', 0.9, 0.3, scene, -7.93, 2.3, 3.0, Math.PI / 2);
        // door back into the house on the left wall, roller door at the front (open: you walk out to the street)
        U.mesh(new THREE.BoxGeometry(0.1,2.2,1.2), U.M('#8a5a35'), -7.95, 1.1, 0.4, scene);
        U.mesh(U.sphereGeo(0.05, 6), U.M('#c9a227'), -7.85, 1.05, 0.8, scene);
        U.signMesh('RUMAH →', '#fffaf0', '#2c2620', 1.0, 0.3, scene, -7.93, 2.4, 0.4, Math.PI / 2);
        // the big roller door across the front: you drive in and out through it (the shutter is rolled up into its drum)
        {
            const frame = U.M('#5d646e');
            for (const px of [-7.75, 7.75])
                U.mesh(new THREE.BoxGeometry(0.35,3.4,0.35), frame, px, 1.7, 6.35, scene).userData.noOcclude = true;
            const drum = U.mesh(U.cylGeo(0.32, 0.32, 15.6, 14), U.M('#9aa3ad'), 0, 3.55, 6.35, scene);
            drum.rotation.z = Math.PI / 2;
            drum.userData.noOcclude = true;
            for (let k = 0; k < 2; k++)
                U.mesh(new THREE.BoxGeometry(15.6,0.04,0.12), U.M('#7a8494'), 0, 3.4 + k * 0.3, 6.04, scene).userData.noOcclude = true;
            for (let i = 0; i < 16; i++)
                U.mesh(new THREE.BoxGeometry(0.9,0.014,0.25), i % 2 ? yellow : dark, -7.3 + i * 0.97, 0.008, 5.75, scene).castShadow = false;
        }
        // hazard strip at the door line
        // the parked vehicles (rebuilt whenever the garage changes); each one has its own spot: get in and drive it out
        const shown = [];
        const spots = [{
            id: 'modCar',
            x: 6.1,
            z: 2.4,
            r: 1.3,
            label: '🔧 Workbench: customise your car (the one outside)'
        }, {
            id: 'modBike',
            x: 6.1,
            z: 0.6,
            r: 1.1,
            label: '🔧 Workbench: customise your motor'
        }, {
            id: 'floorDown',
            x: -6.6,
            z: 0.4,
            r: 1.1,
            label: '🚪 Back into the house'
        }, ];
        let rolling = null;
        function setVehicles(G) {
            shown.forEach(v => scene.remove(v.group));
            shown.length = 0;
            rolling = null;
            for (let k = spots.length - 1; k >= 0; k--)
                if (spots[k].id.startsWith('driveOut:'))
                    spots.splice(k, 1);
            (G.cars || []).slice(0, 2).forEach( (g, i) => {
                const [x,z] = BAYS.car[i];
                spots.push({
                    id: `driveOut:car:${i}`,
                    x: x - 1.75,
                    z: z + 0.6,
                    r: 1.1,
                    label: '🚗 Masuk kereta & pandu keluar · get in and drive out'
                });
            }
            );
            (G.bikes || []).slice(0, 2).forEach( (g, i) => {
                const [x,z] = BAYS.bike[i];
                spots.push({
                    id: `driveOut:bike:${i}`,
                    x: x - 0.75,
                    z: z + 1.3,
                    r: 0.8,
                    label: '🏍️ Naik motor & tunggang keluar · ride it out'
                });
            }
            );
            colliders.length = 3 + 2;
            // keep the walls + bench & tyres
            (G.cars || []).slice(0, 2).forEach( (g, i) => {
                const [x,z] = BAYS.car[i];
                const c = MGC.makeCar(scene, (g.look || {}).color || '#e0473a', 'WKL 1188', Object.assign({}, g.look || {}, {
                    model: g.model
                }));
                c.place(x, z, 0);
                c.sync(0);
                if (c.setLights)
                    c.setLights(false);
                c.group.userData.noOcclude = true;
                shown.push(c);
                colliders.push({
                    type: 'box',
                    minX: x - 1.1,
                    maxX: x + 1.1,
                    minZ: z - 2.1,
                    maxZ: z + 2.1
                });
            }
            );
            (G.bikes || []).slice(0, 2).forEach( (g, i) => {
                const [x,z] = BAYS.bike[i];
                const b = MGC.makeBike(scene, (g.look || {}).color || '#3d7fd1', 'WKL 88', Object.assign({}, g.look || {}, {
                    model: g.model
                }));
                b.place(x, z, 0);
                b.sync(0);
                b.group.userData.noOcclude = true;
                shown.push(b);
                colliders.push({
                    type: 'box',
                    minX: x - 0.5,
                    maxX: x + 0.5,
                    minZ: z - 1.0,
                    maxZ: z + 1.0
                });
            }
            );
        }
        return {
            kind: 'garage',
            name: 'Garaj',
            scene,
            colliders,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            garage: true,
            spawn: {
                x: -6.2,
                z: 0.4,
                yaw: Math.PI / 2
            },
            exitZ: 5.9,
            setVehicles,
            bays: BAYS,
            spots,
            // (the key board by the house door is only decoration now: you take a vehicle out by getting in it)
            // the parked vehicle in a bay (cars first, then motors, as setVehicles built them)
            vehicleAt(kind, i) {
                const nCars = Math.min(2, shown.filter(v => v.kind !== 'bike').length);
                return shown[kind === 'car' ? i : nCars + i] || null;
            },
            // drive-out: the vehicle rolls forward through the big door; returns its position each frame
            rollOut(kind, i) {
                const v = this.vehicleAt(kind, i);
                if (!v)
                    return null;
                rolling = {
                    v,
                    sp: 0
                };
                const c = colliders.findIndex(q => q.type === 'box' && Math.abs((q.minX + q.maxX) / 2 - v.x) < 0.1 && Math.abs((q.minZ + q.maxZ) / 2 - v.z) < 0.1);
                if (c > 2)
                    colliders.splice(c, 1);
                return v;
            },
            update(dt) {
                if (rolling && dt) {
                    const R = rolling;
                    R.sp = Math.min(7, R.sp + dt * 4.5);
                    R.v.z += R.sp * dt;
                    R.v.speed = R.sp;
                    R.v.sync(dt);
                }
            },
        };
    }

    // ---------------- Kedai Baju Aisyah: an everyday clothes shop. Racks of shirts, a pants table, a hat tree, fitting rooms ----------------
    function clothesShop() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#f3ece0';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = '#e8dfcf';
            x.fillRect(0, 0, 32, 32);
            x.fillRect(32, 32, 32, 32);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#fff3f6';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#d0688a';
            x.fillRect(0, 0, 64, 18);
            x.fillStyle = '#f2a0b5';
            x.fillRect(0, 18, 64, 3);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#2a1a22',
            matColor: '#d0688a'
        });
        const {scene, colliders} = R;
        const O = MGC.OPTIONS
          , pink = U.M('#d0688a')
          , wood = U.M('#8a5a35')
          , steel = U.M('#c9ced6');
        const box = (x0, x1, z0, z1) => colliders.push({
            type: 'box',
            minX: x0,
            maxX: x1,
            minZ: z0,
            maxZ: z1
        });
        // hanging shirts on two long rails (each hanger a little T-shirt in a shop colour)
        const rail = (x, z, n, styleMix) => {
            U.mesh(U.cylGeo(0.03, 0.03, n * 0.42 + 0.3, 8), steel, x, 1.75, z, scene).rotation.z = Math.PI / 2;
            for (const sx of [-1, 1])
                U.mesh(U.cylGeo(0.03, 0.03, 1.75, 8), steel, x + sx * (n * 0.21 + 0.15), 0.88, z, scene);
            for (let i = 0; i < n; i++) {
                const hx = x - n * 0.21 + 0.21 + i * 0.42
                  , col = O.shirt[(i * 3 + styleMix) % O.shirt.length];
                U.mesh(U.cylGeo(0.02, 0.02, 0.12, 5), steel, hx, 1.68, z, scene);
                U.mesh(U.roundedBox(0.34, 0.5, 0.06, 0.04), U.M(col), hx, 1.35, z, scene);
                for (const sd of [-1, 1])
                    U.mesh(U.roundedBox(0.12, 0.2, 0.06, 0.03), U.M(col), hx + sd * 0.2, 1.52, z, scene);
            }
            box(x - n * 0.21 - 0.3, x + n * 0.21 + 0.3, z - 0.3, z + 0.3);
        }
        ;
        rail(-3.4, -4.6, 10, 0);
        rail(3.4, -4.6, 10, 1);
        rail(-4.2, -1.4, 8, 2);
        // pants table with folded stacks, hat tree, shoe-ish bench, fitting rooms with curtains, counter with the boss
        U.mesh(U.roundedBox(3.2, 0.8, 1.4, 0.05), wood, 3.6, 0.4, -1.2, scene);
        box(2.0, 5.2, -1.9, -0.5);
        O.pants.forEach( (c, i) => U.mesh(U.roundedBox(0.5, 0.26, 0.6, 0.04), U.M(c), 2.4 + (i % 4) * 0.8, 0.93 + Math.floor(i / 4) * 0.0, -1.5 + Math.floor(i / 4) * 0.65, scene));
        U.mesh(U.cylGeo(0.04, 0.04, 2.0, 8), wood, 6.8, 1.0, 1.2, scene);
        U.mesh(U.cylGeo(0.3, 0.3, 0.05, 12), wood, 6.8, 0.03, 1.2, scene);
        colliders.push({
            type: 'circle',
            x: 6.8,
            z: 1.2,
            r: 0.4
        });
        [['#e0473a', 2], ['#2c2620', 3], ['#e8c48a', 4], ['#f2a0b5', 5], ['#1f4e9c', 2]].forEach( ([c,k], i) => {
            const hy = 1.9 - i * 0.3
              , a = i * 1.3
              , hx = 6.8 + Math.cos(a) * 0.3
              , hz = 1.2 + Math.sin(a) * 0.3;
            if (k === 4) {
                U.mesh(U.cylGeo(0.26, 0.26, 0.02, 12), U.M(c), hx, hy, hz, scene);
                U.mesh(U.cylGeo(0.13, 0.14, 0.12, 10), U.M(c), hx, hy + 0.06, hz, scene);
            } else if (k === 5)
                U.mesh(U.sphereGeo(0.17, 10), U.M(c), hx, hy, hz, scene);
            else {
                U.mesh(U.sphereGeo(0.16, 10), U.M(c), hx, hy, hz, scene).scale.y = 0.6;
                U.mesh(U.roundedBox(0.22, 0.03, 0.14, 0.02), U.M(c), hx, hy - 0.05, hz + 0.16, scene);
            }
        }
        );
        for (const fx of [-7.0, -5.6]) {
            U.mesh(new THREE.BoxGeometry(1.3,2.3,0.04), U.M('#f2a0b5'), fx, 1.15, 2.4, scene);
            U.mesh(U.cylGeo(0.02, 0.02, 1.3, 6), steel, fx, 2.3, 2.4, scene).rotation.z = Math.PI / 2;
            U.mesh(new THREE.BoxGeometry(0.06,2.4,1.4), U.M('#ffffff'), fx + 0.7, 1.2, 3.1, scene);
        }
        box(-7.8, -4.9, 2.3, 3.9);
        U.signMesh('BILIK PERSALINAN', '#d0688a', '#ffffff', 2.6, 0.4, scene, -6.3, 2.6, 2.4);
        U.mesh(U.roundedBox(3.2, 1.0, 1.0, 0.06), pink, 2.4, 0.5, 3.0, scene);
        U.mesh(U.roundedBox(3.3, 0.08, 1.1, 0.03), U.M('#fffaf0'), 2.4, 1.04, 3.0, scene);
        box(0.8, 4.0, 2.5, 3.5);
        U.mesh(U.roundedBox(0.5, 0.35, 0.4, 0.05), U.M('#2b2f36'), 3.4, 1.25, 3.0, scene);
        U.signMesh('KEDAI BAJU AISYAH', '#d0688a', '#ffffff', 5, 0.8, scene, 0, 4.0, -5.96);
        U.signMesh('BAJU · SELUAR · TOPI · TUDUNG · HARGA PATUT', '#fffaf0', '#d0688a', 5, 0.45, scene, 0, 3.3, -5.96);
        const mann = [{
            shirtStyle: 3,
            shirt: 3,
            pants: 1,
            shoes: 1
        }, {
            shirtStyle: 4,
            shirt: 5,
            gender: 1,
            hairStyle: 2,
            headwear: 5,
            shoes: 0
        }].map( (a, k) => {
            const mx = -1.2 + k * 1.4
              , mz = 1.2;
            U.mesh(U.cylGeo(0.45, 0.5, 0.2, 14), U.M('#fffaf0'), mx, 0.1, mz, scene);
            const m = npc(scene, Object.assign({
                skin: 0,
                hairStyle: 0,
                eyes: 0,
                mouth: 2,
                brows: 0
            }, a), mx, mz, 0);
            m.group.position.y = 0.2;
            colliders.push({
                type: 'circle',
                x: mx,
                z: mz,
                r: 0.5
            });
            return m;
        }
        );
        const aisyah = npc(scene, {
            skin: 2,
            hairStyle: 3,
            shirt: 5,
            shirtStyle: 4,
            pants: 1,
            headwear: 5,
            gender: 1
        }, 2.4, 1.9, 0);
        return {
            kind: 'clothes',
            name: 'Kedai Baju Aisyah',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots: [{
                id: 'cloth:shirts',
                x: 0,
                z: -3.3,
                r: 2.2,
                label: '👕 Rak baju: shirts, kemeja, hoodies, baju kurung…'
            }, {
                id: 'cloth:pants',
                x: 3.6,
                z: 0.2,
                r: 1.5,
                label: '👖 Meja seluar: pants'
            }, {
                id: 'cloth:hats',
                x: 6.0,
                z: 1.2,
                r: 1.3,
                label: '🧢 Topi & tudung'
            }, {
                id: 'cloth:counter',
                x: 2.4,
                z: 4.2,
                r: 1.5,
                label: '🛍️ Kaunter Kak Aisyah: everything in the shop'
            }, ],
            update(dt, t) {
                aisyah.animate(dt, 0, false);
                aisyah.head.rotation.y = Math.sin(t * 0.6) * 0.4;
            },
        };
    }

    // ---------------- Kedai Kasut Ah Lek: a shoe shop. Shoe wall, boxes, a try-on bench with a mirror ----------------
    function shoeShop() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#d9d4c7';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = '#cfc9ba';
            x.fillRect(0, 0, 32, 32);
            x.fillRect(32, 32, 32, 32);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#f6efe0';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#2c2620';
            x.fillRect(0, 0, 64, 16);
            x.fillStyle = '#ffd34d';
            x.fillRect(0, 16, 64, 3);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#1f1b14',
            matColor: '#2c2620'
        });
        const {scene, colliders} = R;
        const O = MGC.OPTIONS
          , wood = U.M('#8a5a35')
          , dark = U.M('#2c2620');
        const box = (x0, x1, z0, z1) => colliders.push({
            type: 'box',
            minX: x0,
            maxX: x1,
            minZ: z0,
            maxZ: z1
        });
        const shoe = (x, y, z, col, ry=0) => {
            const g = new THREE.Group();
            g.position.set(x, y, z);
            g.rotation.y = ry;
            scene.add(g);
            U.mesh(U.roundedBox(0.16, 0.1, 0.34, 0.04), U.M(col), 0, 0.05, 0, g);
            U.mesh(U.roundedBox(0.16, 0.03, 0.36, 0.01), U.M('#fffaf0'), 0, 0.0, 0, g);
            U.mesh(U.roundedBox(0.14, 0.08, 0.14, 0.03), U.M(col), 0, 0.12, -0.08, g);
        }
        ;
        // the shoe wall: four shelves along the back, pairs in every colour
        for (let r = 0; r < 4; r++) {
            U.mesh(new THREE.BoxGeometry(13,0.05,0.5), wood, 0, 0.6 + r * 0.7, -5.65, scene);
            for (let i = 0; i < 12; i++) {
                const col = O.shoes[(i + r) % O.shoes.length];
                shoe(-5.6 + i * 1.02, 0.63 + r * 0.7, -5.62, col);
                shoe(-5.4 + i * 1.02, 0.63 + r * 0.7, -5.62, col);
            }
        }
        box(-7.5, 7.5, -6, -5.3);
        // side shelves of shoe boxes, a try-on bench with a floor mirror and a foot stool, counter with the boss
        for (const sx of [-7.6, 7.6]) {
            for (let r = 0; r < 3; r++)
                for (let k = 0; k < 4; k++)
                    U.mesh(U.roundedBox(0.4, 0.3, 0.6, 0.03), U.M(['#fffaf0', '#e0473a', '#ffd34d'][(r + k) % 3]), sx, 0.3 + r * 0.7, -3.6 + k * 0.7, scene);
            U.mesh(new THREE.BoxGeometry(0.5,2.3,3.0), wood, sx + (sx < 0 ? -0.3 : 0.3), 1.15, -2.5, scene);
        }
        box(-8, -7.1, -4.2, -0.8);
        box(7.1, 8, -4.2, -0.8);
        U.mesh(U.roundedBox(2.6, 0.45, 0.6, 0.06), U.M('#b8483a'), -3.0, 0.4, 1.2, scene);
        for (const lx of [-1.1, 1.1])
            U.mesh(U.cylGeo(0.05, 0.05, 0.3, 6), dark, -3.0 + lx, 0.15, 1.2, scene);
        box(-4.4, -1.6, 0.8, 1.6);
        const mirror = U.mesh(new THREE.BoxGeometry(0.9,1.3,0.05), U.M('#9fd0ea'), -3.0, 0.7, -0.4, scene);
        mirror.rotation.x = -0.25;
        solid(colliders, mirror);
        U.mesh(U.roundedBox(0.5, 0.25, 0.4, 0.05), dark, -1.4, 0.13, 1.6, scene);
        U.mesh(U.roundedBox(3.0, 1.0, 1.0, 0.06), wood, 3.6, 0.5, 3.0, scene);
        U.mesh(U.roundedBox(3.1, 0.08, 1.1, 0.03), U.M('#ffd34d'), 3.6, 1.04, 3.0, scene);
        box(2.1, 5.1, 2.5, 3.5);
        U.mesh(U.roundedBox(0.5, 0.35, 0.4, 0.05), dark, 4.6, 1.25, 3.0, scene);
        U.signMesh('KEDAI KASUT AH LEK', '#2c2620', '#ffd34d', 5, 0.8, scene, 0, 4.0, -5.96);
        U.signMesh('KASUT SEKOLAH · SNEAKERS · SELIPAR · SEJAK 1979', '#fffaf0', '#2c2620', 5, 0.45, scene, 0, 3.4, -5.96);
        const lek = npc(scene, {
            skin: 0,
            hairStyle: 4,
            hairColor: 5,
            shirt: 0,
            shirtStyle: 3,
            pants: 1,
            glasses: 1
        }, 3.6, 1.9, 0);
        const kid = npc(scene, MGC.randomAppearance(U.seeded(55)), -3.0, 1.9, Math.PI);
        kid.pose('sit');
        kid.group.position.y = 0.05;
        return {
            kind: 'shoes',
            name: 'Kedai Kasut Ah Lek',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots: [{
                id: 'cloth:shoes',
                x: 0,
                z: -4.4,
                r: 2.6,
                label: '👟 Dinding kasut: pick a pair'
            }, {
                id: 'cloth:shoes',
                x: 3.6,
                z: 4.2,
                r: 1.5,
                label: '🛍️ Kaunter Ah Lek: shoes'
            }],
            update(dt, t) {
                lek.animate(dt, 0, false);
                lek.head.rotation.y = Math.sin(t * 0.7) * 0.4;
                kid.animate(dt, 0, false);
            },
        };
    }

    // ---------------- 88 Speedmart: a minimart. Tight aisles of tall shelves packed with snacks, a chiller wall, an ice-cream freezer, the till ----------------
    function speedmart() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#eef0f2';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = '#e2e5e9';
            x.fillRect(0, 0, 32, 32);
            x.fillRect(32, 32, 32, 32);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#ffffff';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#e0231c';
            x.fillRect(0, 0, 64, 14);
            x.fillStyle = '#ffd34d';
            x.fillRect(0, 14, 64, 3);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#1b2235',
            matColor: '#e0231c'
        });
        const {scene, colliders} = R;
        const red = U.M('#e0231c')
          , white = U.M('#fffaf0')
          , steel = U.M('#c9ced6')
          , dark = U.M('#2b2f36');
        const box = (x0, x1, z0, z1) => colliders.push({
            type: 'box',
            minX: x0,
            maxX: x1,
            minZ: z0,
            maxZ: z1
        });
        const PACK = ['#e0231c', '#ffd34d', '#1b5fb6', '#3fa66a', '#f08a3c', '#8e6cc7', '#ffffff', '#f2a0b5', '#2c2620'];
        // a gondola: double-sided shelf unit with four tiers of packets, cans and bottles
        const gondola = (x, z, len) => {
            U.mesh(new THREE.BoxGeometry(0.9,2.0,len), white, x, 1.0, z, scene);
            U.mesh(new THREE.BoxGeometry(0.92,0.12,len + 0.02), red, x, 0.06, z, scene);
            for (let t = 0; t < 4; t++)
                for (const sd of [-1, 1]) {
                    U.mesh(new THREE.BoxGeometry(0.4,0.03,len), steel, x + sd * 0.55, 0.35 + t * 0.48, z, scene);
                    for (let i = 0; i < Math.floor(len / 0.26); i++) {
                        const k = (i + t * 2 + (sd > 0 ? 1 : 0)) % PACK.length
                          , pz = z - len / 2 + 0.16 + i * 0.26;
                        if ((i + t) % 5 === 4)
                            U.mesh(U.cylGeo(0.07, 0.07, 0.22, 8), U.M(PACK[k]), x + sd * 0.55, 0.49 + t * 0.48, pz, scene);
                        else if ((i + t) % 5 === 2)
                            U.mesh(U.cylGeo(0.06, 0.06, 0.3, 8), U.M(PACK[(k + 3) % PACK.length]), x + sd * 0.55, 0.52 + t * 0.48, pz, scene);
                        else
                            U.mesh(U.roundedBox(0.2, 0.3, 0.2, 0.03), U.M(PACK[k]), x + sd * 0.55, 0.52 + t * 0.48, pz, scene);
                    }
                }
            box(x - 0.8, x + 0.8, z - len / 2, z + len / 2);
        }
        ;
        gondola(-4.0, -1.2, 7.2);
        gondola(0, -1.2, 7.2);
        gondola(4.0, -1.2, 7.2);
        // chiller wall at the back: glass doors with bottles, and the ice-cream chest freezer by the till
        for (let k = 0; k < 6; k++) {
            const cx = -6.5 + k * 2.6;
            U.mesh(new THREE.BoxGeometry(2.4,2.4,0.7), steel, cx, 1.2, -5.6, scene);
            U.mesh(new THREE.BoxGeometry(2.2,2.1,0.06), new THREE.MeshToonMaterial({
                color: '#bfe6f7',
                gradientMap: U.grad,
                transparent: true,
                opacity: 0.45
            }), cx, 1.25, -5.22, scene);
            for (let t = 0; t < 3; t++)
                for (let i = 0; i < 6; i++)
                    U.mesh(U.cylGeo(0.08, 0.08, 0.34, 8), U.M(PACK[(i + t + k) % PACK.length]), cx - 0.9 + i * 0.36, 0.5 + t * 0.65, -5.5, scene);
        }
        box(-8, 8, -6, -5.2);
        U.signMesh('MINUMAN SEJUK · COLD DRINKS', '#1b5fb6', '#ffffff', 5, 0.45, scene, 0, 2.7, -5.2);
        U.mesh(U.roundedBox(2.4, 0.9, 1.0, 0.05), white, -5.4, 0.45, 3.0, scene);
        U.mesh(new THREE.BoxGeometry(2.2,0.06,0.8), new THREE.MeshToonMaterial({
            color: '#bfe6f7',
            gradientMap: U.grad,
            transparent: true,
            opacity: 0.55
        }), -5.4, 0.92, 3.0, scene);
        for (let i = 0; i < 5; i++)
            U.mesh(U.roundedBox(0.3, 0.12, 0.5, 0.04), U.M(['#f2a0b5', '#8a5a35', '#fffaf0', '#3fa66a', '#ffd34d'][i]), -6.3 + i * 0.44, 0.84, 3.0, scene);
        box(-6.7, -4.1, 2.5, 3.5);
        U.signMesh('AISKRIM · ICE CREAM', '#7fc8f0', '#2c2620', 2.2, 0.4, scene, -5.4, 1.3, 3.55);
        // till counter with the cashier, basket stack, promo signs
        U.mesh(U.roundedBox(3.4, 1.0, 1.0, 0.05), red, 3.6, 0.5, 3.4, scene);
        U.mesh(U.roundedBox(3.5, 0.08, 1.1, 0.03), white, 3.6, 1.04, 3.4, scene);
        box(1.9, 5.3, 2.9, 3.9);
        U.mesh(U.roundedBox(0.5, 0.4, 0.4, 0.05), dark, 4.6, 1.3, 3.4, scene);
        for (let k = 0; k < 5; k++)
            U.mesh(U.roundedBox(0.5, 0.08, 0.4, 0.03), red, 6.6, 0.1 + k * 0.1, 3.4, scene);
        colliders.push({
            type: 'circle',
            x: 6.6,
            z: 3.4,
            r: 0.4
        });
        U.signMesh('88 SPEEDMART', '#ffffff', '#e0231c', 5, 0.9, scene, 0, 4.0, -5.96);
        U.signMesh('HARGA RENDAH SETIAP HARI · LOW PRICES EVERY DAY', '#ffd34d', '#2c2620', 6, 0.45, scene, 0, 3.3, -5.96);
        const cashier = npc(scene, {
            skin: 3,
            hairStyle: 3,
            shirt: 1,
            shirtStyle: 0,
            pants: 1,
            headwear: 5,
            gender: 1
        }, 3.6, 2.3, 0);
        const shopper = npc(scene, MGC.randomAppearance(U.seeded(88)), -2.0, 1.6, 0.4);
        return {
            kind: 'speedmart',
            name: '88 Speedmart',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots: [{
                id: 'speedmart',
                x: 3.6,
                z: 4.6,
                r: 1.6,
                label: '🛒 Kaunter: snacks, drinks, ice cream & groceries'
            }, {
                id: 'speedmart',
                x: -2.0,
                z: 2.0,
                r: 1.2,
                label: '🛒 Grab a basket: shop the aisles'
            }],
            update(dt, t) {
                cashier.animate(dt, 0, false);
                cashier.head.rotation.y = Math.sin(t * 0.5) * 0.3;
                shopper.animate(dt, 0, false);
            },
        };
    }

    // ---------------- Meow Woof Pet Shop: display podiums with the toys and beds, collars & clothes on a pegboard, an aquarium, a cat in the window ----------------
    function petshop() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#f6efe2';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = '#ece2cf';
            x.fillRect(0, 0, 32, 32);
            x.fillRect(32, 32, 32, 32);
            x.fillStyle = 'rgba(43,179,163,.25)';
            for (const [a,b] of [[12, 14], [44, 46]]) {
                x.beginPath();
                x.arc(a, b, 4, 0, 7);
                x.fill();
                for (let k = 0; k < 4; k++) {
                    x.beginPath();
                    x.arc(a - 5 + k * 3.3, b - 6, 1.6, 0, 7);
                    x.fill();
                }
            }
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#e8f7f4';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#2bb3a3';
            x.fillRect(0, 96, 64, 32);
            x.fillStyle = '#ffd34d';
            x.fillRect(0, 93, 64, 3);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#16323a',
            matColor: '#2bb3a3'
        });
        const {scene, colliders} = R;
        const teal = U.M('#2bb3a3')
          , white = U.M('#fffaf0')
          , wood = U.M('#c9a26a')
          , dark = U.M('#2b2f36');
        const box = (x0, x1, z0, z1) => colliders.push({
            type: 'box',
            minX: x0,
            maxX: x1,
            minZ: z0,
            maxZ: z1
        });
        // the toys and beds on round podiums (the same models you place at home)
        const FS = furnitureSet(scene)
          , F = FS.F;
        centreFurniture(F);
        const SHOW = {
            pt_tiang: [-5.6, -4.4],
            pt_katila: [-3.2, -4.6],
            pt_katilk: [-1.0, -4.6],
            pt_bola: [-5.6, -1.6],
            pt_tikus: [-3.6, -1.6],
            pt_tali: [-1.6, -1.6]
        };
        for (const id in F) {
            if (!SHOW[id]) {
                F[id].visible = false;
                continue;
            }
            const [x,z] = SHOW[id];
            U.mesh(U.cylGeo(0.62, 0.66, 0.3, 20), white, x, 0.15, z, scene);
            U.mesh(U.cylGeo(0.64, 0.64, 0.04, 20), teal, x, 0.31, z, scene);
            F[id].visible = true;
            F[id].position.set(x, 0.33, z);
            box(x - 0.65, x + 0.65, z - 0.65, z + 0.65);
        }
        // pegboard with collars and little clothes
        U.mesh(new THREE.BoxGeometry(5.2,2.0,0.08), wood, 3.4, 1.6, -5.8, scene);
        box(0.6, 6.2, -6, -5.6);
        for (let k = 0; k < 4; k++) {
            const c = U.mesh(new THREE.TorusGeometry(0.16,0.035,8,18), U.M(['#e0473a', '#e9b949', '#3d7fd1', '#2c2620'][k]), 1.6 + k * 1.2, 2.15, -5.7, scene);
        }
        for (let k = 0; k < 4; k++) {
            const sh = U.mesh(U.roundedBox(0.5, 0.42, 0.06, 0.08), U.M(['#ffd34d', '#1e8449', '#ffd34d', '#2c2620'][k]), 1.6 + k * 1.2, 1.25, -5.7, scene);
        }
        U.signMesh('KOLAR & BAJU · COLLARS & PET CLOTHES', '#2bb3a3', '#ffffff', 4.6, 0.4, scene, 3.4, 2.85, -5.74);
        // aquarium on the right wall, a cat napping in the window, food sacks
        U.mesh(U.roundedBox(0.6, 0.8, 2.6, 0.05), wood, 7.4, 0.4, -1.5, scene);
        U.mesh(new THREE.BoxGeometry(0.5,0.9,2.5), new THREE.MeshToonMaterial({
            color: '#7cc8ef',
            gradientMap: U.grad,
            transparent: true,
            opacity: 0.5
        }), 7.4, 1.25, -1.5, scene);
        box(7, 7.8, -2.9, -0.1);
        const fish = [];
        for (let k = 0; k < 5; k++) {
            const f = U.mesh(U.sphereGeo(0.06, 6), U.M(['#f08a3c', '#e0473a', '#ffd34d', '#3d7fd1', '#f2a0b5'][k]), 7.4, 1.0 + k * 0.12, -1.5, scene);
            f.scale.set(0.6, 1, 1.8);
            fish.push(f);
        }
        for (let k = 0; k < 4; k++)
            U.mesh(U.roundedBox(0.6, 0.8, 0.35, 0.06), U.M(['#f08a3c', '#8a5a35', '#3d7fd1', '#e0473a'][k]), 3.2 + k * 0.7, 0.4, 1.4, scene);
        box(2.8, 5.6, 1.15, 1.65);
        U.signMesh('MEOW WOOF PET SHOP', '#ffffff', '#2bb3a3', 5, 0.8, scene, -3.4, 4.0, -5.96);
        // till counter
        U.mesh(U.roundedBox(3.0, 1.0, 1.0, 0.05), teal, 3.8, 0.5, 3.4, scene);
        U.mesh(U.roundedBox(3.1, 0.08, 1.1, 0.03), white, 3.8, 1.04, 3.4, scene);
        box(2.3, 5.3, 2.9, 3.9);
        const cashier = npc(scene, {
            skin: 2,
            hairStyle: 4,
            shirt: 8,
            shirtStyle: 0,
            pants: 0,
            gender: 1
        }, 3.8, 2.3, 0);
        return {
            kind: 'petshop',
            name: 'Meow Woof Pet Shop',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots: [{
                id: 'petshop',
                x: 3.8,
                z: 4.6,
                r: 1.6,
                label: '🐾 Kaunter: toys, beds, collars, pet clothes & food'
            }, {
                id: 'petshop',
                x: -3.4,
                z: -0.2,
                r: 1.6,
                label: '🐾 Tengok mainan & katil (browse toys & beds)'
            }, {
                id: 'petshop',
                x: 3.4,
                z: -4.6,
                r: 1.6,
                label: '🐾 Kolar & baju haiwan (collars & clothes)'
            }],
            update(dt, t) {
                cashier.animate(dt, 0, false);
                cashier.head.rotation.y = Math.sin(t * 0.5) * 0.3;
                FS.anim(dt, t);
                fish.forEach( (f, k) => {
                    f.position.z = -1.5 + Math.sin(t * 0.7 + k * 1.3) * 0.9;
                    f.rotation.y = Math.cos(t * 0.7 + k * 1.3) > 0 ? 0 : Math.PI;
                }
                );
            },
        };
    }

    // ---------------- 🐾 Pet Paradise (by the coast, KLCC & Bukit Bintang): laid out in zones like a modern pet store, live animals
    // round the walls so you see them from the door: an aquarium wall at the back, a walk-past bird aviary, a reptile wall of
    // terrariums under warm heat lamps, a low rabbit pen in the middle, food gondolas, a grooming corner and the till by the door ----------------
    function petpara() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#f3f7f2';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = '#e4efe6';
            x.fillRect(0, 0, 32, 32);
            x.fillRect(32, 32, 32, 32);
            x.fillStyle = 'rgba(31,165,154,.22)';
            for (const [a,b] of [[14, 46], [46, 14]]) {
                x.beginPath();
                x.arc(a, b, 4, 0, 7);
                x.fill();
                for (let k = 0; k < 4; k++) {
                    x.beginPath();
                    x.arc(a - 5 + k * 3.3, b - 6, 1.6, 0, 7);
                    x.fill();
                }
            }
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            const g = x.createLinearGradient(0, 0, 0, 128);
            g.addColorStop(0, '#e6f7f3');
            g.addColorStop(1, '#cdeee7');
            x.fillStyle = g;
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#1fa59a';
            x.fillRect(0, 100, 64, 28);
            x.fillStyle = '#ffd34d';
            x.fillRect(0, 97, 64, 3);
            x.fillStyle = 'rgba(255,255,255,.5)';
            for (let k = 0; k < 3; k++) {
                x.beginPath();
                x.arc(10 + k * 22, 40 + (k % 2) * 18, 5, 0, 7);
                x.fill();
            }
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#123236',
            matColor: '#1fa59a'
        });
        const {scene, colliders} = R;
        const teal = U.M('#1fa59a')
          , white = U.M('#fffaf0')
          , wood = U.M('#c9a26a')
          , dark = U.M('#24343a')
          , gold = U.M('#e9b949');
        const glass = new THREE.MeshToonMaterial({
            color: '#c8eef5',
            gradientMap: U.grad,
            transparent: true,
            opacity: 0.32,
            depthWrite: false
        });
        const box = (x0, x1, z0, z1) => colliders.push({
            type: 'box',
            minX: x0,
            maxX: x1,
            minZ: z0,
            maxZ: z1
        });
        const zone = (t, bg, x, y, z, ry=0, w=2.6) => U.signMesh(t, bg, '#ffffff', w, 0.42, scene, x, y, z, ry);
        const animals = [];
        // back wall: big name sign and the aquarium wall (four lit tanks with fish)
        U.signMesh('🐾 PET PARADISE', '#1fa59a', '#ffffff', 5.5, 0.85, scene, 0, 4.0, -5.96);
        zone('🐠 AKUARIUM', '#2c7fb8', -3.6, 3.05, -5.95);
        const fish = [];
        for (let k = 0; k < 4; k++) {
            const cx = -6.6 + k * 2.0;
            U.mesh(U.roundedBox(1.8, 0.8, 0.7, 0.04), dark, cx, 0.4, -5.6, scene);
            U.mesh(new THREE.BoxGeometry(1.7,1.2,0.6), new THREE.MeshBasicMaterial({
                color: ['#3fb6e8', '#4fc4d8', '#3aa0e0', '#56c9e6'][k]
            }), cx, 1.42, -5.62, scene);
            U.mesh(new THREE.BoxGeometry(1.72,0.08,0.62), U.M('#e9d7a6'), cx, 0.86, -5.62, scene);
            // sand
            for (let w = 0; w < 3; w++) {
                const pl = U.mesh(new THREE.ConeGeometry(0.06,0.45,5), U.M('#2f9e4f'), cx - 0.6 + w * 0.55, 1.1, -5.7, scene);
                pl.rotation.z = (w - 1) * 0.2;
            }
            for (let f = 0; f < 3; f++) {
                const m = U.mesh(U.sphereGeo(0.055, 6), U.M(['#f08a3c', '#e0473a', '#ffd34d', '#f2a0b5', '#ffffff'][(k + f) % 5]), cx, 1.2 + f * 0.22, -5.4, scene);
                m.scale.set(0.5, 0.9, 1.6);
                fish.push({
                    m,
                    cx,
                    k: k * 3 + f
                });
            }
            U.mesh(new THREE.BoxGeometry(1.76,1.26,0.04), glass, cx, 1.42, -5.3, scene);
        }
        box(-7.6, -0.6, -6, -5.2);
        // left wall: the bird aviary (a walk-past mesh cage with perches and four birds)
        zone('🐦 BURUNG · BIRDS', '#3fa66a', -7.92, 3.05, -1.2, Math.PI / 2);
        {
            const x0 = -7.9
              , x1 = -5.9
              , z0 = -3.4
              , z1 = 1.0;
            U.mesh(new THREE.BoxGeometry(2.0,0.12,4.4), wood, (x0 + x1) / 2, 0.06, (z0 + z1) / 2, scene);
            U.mesh(new THREE.BoxGeometry(2.0,0.08,4.4), gold, (x0 + x1) / 2, 2.72, (z0 + z1) / 2, scene);
            for (let k = 0; k <= 22; k++)
                U.mesh(U.cylGeo(0.012, 0.012, 2.6, 4), gold, x1, 1.4, z0 + k * 0.2, scene);
            // front bars
            for (let k = 0; k <= 10; k++)
                U.mesh(U.cylGeo(0.012, 0.012, 2.6, 4), gold, x0 + k * 0.2, 1.4, z0, scene);
            for (let k = 0; k <= 10; k++)
                U.mesh(U.cylGeo(0.012, 0.012, 2.6, 4), gold, x0 + k * 0.2, 1.4, z1, scene);
            for (const [py,pz] of [[0.9, -2.4], [1.5, -0.8], [2.1, 0.2], [1.2, 0.6]]) {
                const pr = U.mesh(U.cylGeo(0.025, 0.025, 1.7, 6), U.M('#8a5a35'), -6.9, py, pz, scene);
                pr.rotation.z = Math.PI / 2;
            }
            U.mesh(U.cylGeo(0.12, 0.1, 0.08, 10), U.M('#3d7fd1'), -6.6, 0.18, -1.6, scene);
            U.mesh(U.cylGeo(0.12, 0.1, 0.08, 10), U.M('#e9b949'), -7.2, 0.18, -1.1, scene);
            // water & seed dishes
            box(x0 - 0.1, x1 + 0.1, z0 - 0.1, z1 + 0.1);
            [[0.9, -2.4], [1.5, -0.8], [2.1, 0.2], [1.2, 0.6]].forEach( ([py,pz], k) => {
                const m = MGC.petModel && MGC.petModel('bird', k);
                if (!m)
                    return;
                m.g.position.set(-6.9 + (k % 2 ? 0.3 : -0.3), py + 0.08, pz);
                m.g.rotation.y = Math.PI / 2;
                scene.add(m.g);
                animals.push({
                    m,
                    mode: 'sit',
                    base: {
                        x: m.g.position.x,
                        y: py + 0.08,
                        z: pz
                    },
                    flyT: 3 + k * 2,
                    kind: 'bird'
                });
            }
            );
        }
        // right wall: reptile wall, three terrariums with warm heat lamps and a snake each
        zone('🐍 REPTIL · REPTILES', '#b8742a', 7.92, 3.05, -1.4, -Math.PI / 2);
        for (let k = 0; k < 3; k++) {
            const cz = -3.6 + k * 1.6;
            U.mesh(U.roundedBox(1.3, 0.9, 1.4, 0.04), dark, 7.25, 0.45, cz, scene);
            U.mesh(new THREE.BoxGeometry(1.2,0.06,1.3), U.M('#b88a52'), 7.25, 0.93, cz, scene);
            // bark substrate
            U.mesh(U.roundedBox(0.4, 0.2, 0.3, 0.06), U.M('#8a8f99'), 7.2, 1.05, cz + 0.35, scene);
            // a hide rock
            U.mesh(new THREE.BoxGeometry(1.24,0.95,1.34), glass, 7.25, 1.42, cz, scene);
            U.mesh(new THREE.BoxGeometry(1.26,0.06,1.36), dark, 7.25, 1.92, cz, scene);
            U.mesh(U.cylGeo(0.12, 0.16, 0.12, 10), new THREE.MeshBasicMaterial({
                color: '#ffb347'
            }), 7.25, 1.85, cz, scene);
            // heat lamp
            const lamp = new THREE.PointLight('#ff9c40',0.5,2.5);
            lamp.position.set(7.25, 1.75, cz);
            scene.add(lamp);
            const m = MGC.petModel && MGC.petModel('snake', k);
            if (m) {
                m.g.scale.setScalar(1.0);
                m.g.position.set(7.15, 0.96, cz - 0.1);
                m.g.rotation.y = -Math.PI / 2 + 0.4;
                scene.add(m.g);
                animals.push({
                    m,
                    mode: 'sit',
                    kind: 'snake'
                });
            }
        }
        box(6.55, 8, -4.4, -0.2);
        // the middle: a low wooden rabbit pen with hay, a little hutch and three rabbits pottering about
        zone('🐰 ARNAB · RABBITS', '#d0688a', -1.4, 1.25, 0.65, 0, 2.2);
        {
            const cx = -1.4
              , cz = -1.6
              , hw = 1.5
              , hd = 1.1;
            for (const [x,z,w,d] of [[cx, cz - hd, hw * 2, 0.08], [cx, cz + hd, hw * 2, 0.08], [cx - hw, cz, 0.08, hd * 2], [cx + hw, cz, 0.08, hd * 2]]) {
                U.mesh(new THREE.BoxGeometry(w,0.55,d), wood, x, 0.28, z, scene);
            }
            U.mesh(new THREE.BoxGeometry(hw * 2 - 0.1,0.03,hd * 2 - 0.1), U.M('#e8d38a'), cx, 0.02, cz, scene);
            // hay floor
            U.mesh(U.roundedBox(0.8, 0.55, 0.6, 0.05), U.M('#c1693c'), cx - 0.9, 0.3, cz - 0.6, scene);
            U.mesh(new THREE.BoxGeometry(0.3,0.3,0.02), dark, cx - 0.9, 0.22, cz - 0.29, scene);
            // hutch
            for (let k = 0; k < 3; k++) {
                const c = U.mesh(new THREE.ConeGeometry(0.03,0.18,6), U.M('#f08a3c'), cx + 0.6 + k * 0.15, 0.06, cz + 0.6, scene);
                c.rotation.z = Math.PI / 2;
            }
            box(cx - hw - 0.1, cx + hw + 0.1, cz - hd - 0.1, cz + hd + 0.1);
            for (let k = 0; k < 3; k++) {
                const m = MGC.petModel && MGC.petModel('rabbit', k);
                if (!m)
                    continue;
                m.g.position.set(cx - 0.6 + k * 0.6, 0, cz + 0.2);
                scene.add(m.g);
                animals.push({
                    m,
                    mode: 'sit',
                    kind: 'rabbit',
                    pen: {
                        cx,
                        cz,
                        hw: hw - 0.25,
                        hd: hd - 0.25
                    },
                    x: cx - 0.6 + k * 0.6,
                    z: cz + 0.2,
                    tx: cx,
                    tz: cz,
                    yaw: 0,
                    t: k * 2
                });
            }
        }
        // food gondola (bags in every colour) and the grooming corner
        zone('🍖 MAKANAN · FOOD', '#e0473a', 2.6, 2.75, -3.2, 0, 2.4);
        {
            U.mesh(new THREE.BoxGeometry(3.6,1.7,0.8), white, 2.6, 0.85, -3.2, scene);
            for (let t = 0; t < 3; t++)
                for (let i = 0; i < 10; i++)
                    for (const sd of [-1, 1])
                        U.mesh(U.roundedBox(0.28, 0.4, 0.18, 0.04), U.M(['#f08a3c', '#3fa66a', '#ffd34d', '#3d7fd1', '#e0473a', '#8e6cc7', '#c98a4a'][(i + t * 3) % 7]), 1.0 + i * 0.35, 0.4 + t * 0.5, -3.2 + sd * 0.45, scene);
            box(0.7, 4.5, -3.7, -2.7);
        }
        {
            zone('✂️ GROOMING', '#8e6cc7', 5.2, 2.6, -5.95, 0, 1.8);
            U.mesh(U.roundedBox(1.6, 0.9, 0.8, 0.05), U.M('#8e6cc7'), 5.2, 0.45, -5.4, scene);
            U.mesh(new THREE.BoxGeometry(1.5,0.05,0.7), white, 5.2, 0.92, -5.4, scene);
            const arm = U.mesh(U.cylGeo(0.03, 0.03, 1.2, 6), U.M('#c9ced6'), 5.8, 1.5, -5.6, scene);
            box(4.3, 6.1, -6, -4.9);
        }
        // till by the door, with the shop assistant
        U.mesh(U.roundedBox(3.0, 1.0, 1.0, 0.05), teal, 3.8, 0.5, 3.4, scene);
        U.mesh(U.roundedBox(3.1, 0.08, 1.1, 0.03), white, 3.8, 1.04, 3.4, scene);
        box(2.3, 5.3, 2.9, 3.9);
        U.signMesh('KAUNTER · BELI HAIWAN', '#ffd34d', '#24343a', 2.4, 0.4, scene, 3.8, 1.75, 3.93);
        const cashier = npc(scene, {
            skin: 1,
            hairStyle: 6,
            shirt: 4,
            shirtStyle: 0,
            pants: 2,
            gender: 0
        }, 3.8, 2.3, 0);
        const shopper = npc(scene, MGC.randomAppearance(U.seeded(77)), -3.4, 0.9, -0.5);
        return {
            kind: 'petpara',
            name: 'Pet Paradise',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots: [{
                id: 'para',
                x: 3.8,
                z: 4.6,
                r: 1.6,
                label: '🐾 Kaunter: buy a bird, rabbit or snake · food, collars & toys'
            }, {
                id: 'para:bird',
                x: -5.2,
                z: -1.2,
                r: 1.5,
                label: '🐦 Tengok burung (birds)'
            }, {
                id: 'para:rabbit',
                x: -1.4,
                z: 0.25,
                r: 1.3,
                label: '🐰 Tengok arnab (rabbits)'
            }, {
                id: 'para:snake',
                x: 5.9,
                z: -2.0,
                r: 1.5,
                label: '🐍 Tengok ular (snakes)'
            }, {
                id: 'para:food',
                x: 2.6,
                z: -2.1,
                r: 1.4,
                label: '🍖 Makanan haiwan (pet food)'
            }],
            update(dt, t) {
                cashier.animate(dt, 0, false);
                cashier.head.rotation.y = Math.sin(t * 0.5) * 0.3;
                shopper.animate(dt, 0, false);
                shopper.head.rotation.y = Math.sin(t * 0.3) * 0.5;
                fish.forEach(f => {
                    f.m.position.x = f.cx + Math.sin(t * 0.6 + f.k * 1.7) * 0.7;
                    f.m.rotation.y = Math.cos(t * 0.6 + f.k * 1.7) > 0 ? Math.PI / 2 : -Math.PI / 2;
                }
                );
                for (const a of animals) {
                    let speed = 0
                      , mode = a.mode;
                    if (a.kind === 'bird') {
                        a.flyT -= dt;
                        if (a.flyT < 0) {
                            a.flyT = 4 + Math.random() * 6;
                            a.hopTo = !a.hopTo;
                        }
                        const tz = a.base.z + (a.hopTo ? 0.4 : 0);
                        const dz = tz - a.m.g.position.z;
                        if (Math.abs(dz) > 0.02) {
                            speed = 0.3;
                            a.m.g.position.z += Math.sign(dz) * Math.min(Math.abs(dz), dt * 0.5);
                        }
                        mode = Math.sin(t * 0.3 + a.flyT) > 0.6 ? 'groom' : 'sit';
                    } else if (a.kind === 'rabbit') {
                        a.t -= dt;
                        if (a.t < 0) {
                            a.t = 2 + Math.random() * 4;
                            a.tx = a.pen.cx + (Math.random() * 2 - 1) * a.pen.hw;
                            a.tz = a.pen.cz + (Math.random() * 2 - 1) * a.pen.hd;
                            a.eat = Math.random() < 0.4;
                        }
                        const dx = a.tx - a.x
                          , dz = a.tz - a.z
                          , d = Math.hypot(dx, dz);
                        if (d > 0.08) {
                            speed = 0.9;
                            const st = Math.min(d, dt * 0.6);
                            a.x += dx / d * st;
                            a.z += dz / d * st;
                            a.yaw = Math.atan2(dx, dz);
                        } else
                            mode = a.eat ? 'eat' : 'sit';
                        a.m.g.position.set(a.x, 0, a.z);
                        a.m.g.rotation.y = a.yaw;
                    } else if (a.kind === 'snake') {
                        speed = Math.sin(t * 0.2 + a.m.t) > 0.7 ? 0.1 : 0;
                    }
                    if (a.m.anim)
                        a.m.anim(a.m, dt, speed, mode);
                }
            },
        };
    }

    // ---------------- Pejabat JPJ: a government service hall. Counters with number boards, rows of waiting chairs, a ticket machine ----------------
    function jpj() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#d8dde3';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = '#cfd5dc';
            x.fillRect(0, 0, 32, 32);
            x.fillRect(32, 32, 32, 32);
            x.strokeStyle = 'rgba(0,0,0,.08)';
            x.strokeRect(0, 0, 32, 32);
            x.strokeRect(32, 32, 32, 32);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#f4f1ea';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#1f4e9c';
            x.fillRect(0, 92, 64, 36);
            x.fillStyle = '#e9b949';
            x.fillRect(0, 90, 64, 3);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#1b2235',
            matColor: '#1f4e9c'
        });
        const {scene, colliders} = R;
        const blue = U.M('#1f4e9c')
          , navy = U.M('#163a73')
          , white = U.M('#fffaf0')
          , grey = U.M('#9aa3ad')
          , wood = U.M('#c9a26a');
        // three service counters along the back wall, glass screens, number boards above
        const COUNTERS = [[-5, 'KAUNTER 1', 'PEMBAHARUAN LESEN'], [0, 'KAUNTER 2', 'CUKAI JALAN · INSURANS'], [5, 'KAUNTER 3', 'PERTANYAAN']];
        const staff = [];
        COUNTERS.forEach( ([cx,t1,t2], i) => {
            U.mesh(U.roundedBox(4.2, 1.1, 1.0, 0.06), wood, cx, 0.55, -4.0, scene);
            U.mesh(U.roundedBox(4.3, 0.08, 1.1, 0.03), white, cx, 1.13, -4.0, scene);
            U.mesh(new THREE.BoxGeometry(4.0,1.0,0.04), new THREE.MeshToonMaterial({
                color: '#cfe4f5',
                gradientMap: U.grad,
                transparent: true,
                opacity: 0.5
            }), cx, 1.7, -4.3, scene);
            colliders.push({
                type: 'box',
                minX: cx - 2.1,
                maxX: cx + 2.1,
                minZ: -4.6,
                maxZ: -3.5
            });
            const board = canvasTex(256, 96, (x, w, h) => {
                x.fillStyle = '#163a73';
                x.fillRect(0, 0, w, h);
                x.fillStyle = '#ffd34d';
                x.font = '700 30px Fredoka, sans-serif';
                x.textAlign = 'center';
                x.fillText(t1, w / 2, 38);
                x.fillStyle = '#ffffff';
                x.font = '600 17px Nunito, sans-serif';
                x.fillText(t2, w / 2, 70);
                x.fillStyle = '#ff3b30';
                x.font = '700 26px monospace';
                x.textAlign = 'right';
                x.fillText(String(1040 + i * 7), w - 10, 36);
            }
            );
            const bm = new THREE.Mesh(new THREE.PlaneGeometry(3,1.1),new THREE.MeshBasicMaterial({
                map: board
            }));
            bm.position.set(cx, 3.1, -5.95);
            scene.add(bm);
            U.mesh(U.roundedBox(0.6, 0.4, 0.4, 0.04), U.M('#2b2f36'), cx + 1.2, 1.35, -4.0, scene);
            // monitor
            staff.push(npc(scene, i === 1 ? {
                skin: 3,
                hairStyle: 3,
                shirt: 2,
                shirtStyle: 0,
                pants: 1,
                headwear: 5,
                gender: 1
            } : i === 0 ? {
                skin: 1,
                hairStyle: 0,
                shirt: 2,
                shirtStyle: 0,
                pants: 3,
                glasses: 1
            } : {
                skin: 4,
                hairStyle: 4,
                shirt: 2,
                shirtStyle: 0,
                pants: 3,
                facialHair: 1
            }, cx, -5.0, 0));
        }
        );
        // JPJ crest and notices on the back wall, the "now serving" sign
        const crest = U.signMesh('JABATAN PENGANGKUTAN JALAN MALAYSIA', '#1f4e9c', '#ffffff', 7, 0.8, scene, 0, 4.1, -5.96);
        U.signMesh('SILA AMBIL NOMBOR GILIRAN · PLEASE TAKE A NUMBER', '#fffaf0', '#163a73', 4.2, 0.5, scene, -5.6, 2.1, -5.96);
        U.signMesh('DILARANG MEROKOK · NO SMOKING', '#fffaf0', '#d6312a', 3, 0.45, scene, 5.8, 2.1, -5.96);
        // ticket machine and rows of linked blue chairs with a few people waiting
        U.mesh(U.roundedBox(0.6, 1.3, 0.4, 0.05), blue, -7.2, 0.65, -1.4, scene);
        U.mesh(new THREE.BoxGeometry(0.4,0.3,0.05), U.M('#9fd0ea'), -7.2, 1.1, -1.17, scene);
        colliders.push({
            type: 'box',
            minX: -7.5,
            maxX: -6.9,
            minZ: -1.6,
            maxZ: -1.2
        });
        const seats = [];
        for (let r = 0; r < 2; r++)
            for (let k = 0; k < 7; k++) {
                const x = -4.2 + k * 1.4
                  , z = -0.6 + r * 2.2
                  , g = new THREE.Group();
                g.position.set(x, 0, z);
                g.rotation.y = Math.PI;
                scene.add(g);
                U.mesh(U.roundedBox(0.55, 0.06, 0.5, 0.03), blue, 0, 0.45, 0, g);
                U.mesh(U.roundedBox(0.55, 0.5, 0.06, 0.03), blue, 0, 0.72, -0.23, g);
                if (k === 0 || k === 6)
                    for (const lz of [-0.2, 0.2])
                        U.mesh(U.cylGeo(0.025, 0.025, 0.45, 5), grey, 0, 0.22, lz, g);
                if (k === 0)
                    U.mesh(new THREE.BoxGeometry(8.6,0.05,0.05), grey, 4.2, 0.4, -0.1, g);
                seats.push({
                    x,
                    z,
                    yaw: Math.PI
                });
                colliders.push({
                    type: 'box',
                    minX: x - 0.3,
                    maxX: x + 0.3,
                    minZ: z - 0.3,
                    maxZ: z + 0.3
                });
            }
        const rnd = U.seeded(77)
          , sitters = [];
        for (const [i,st] of seats.entries())
            if (i % 3 === 1) {
                const m = npc(scene, MGC.randomAppearance(rnd), st.x, st.z, st.yaw);
                m.pose('sit');
                m.group.position.y = 0.05;
                sitters.push(m);
            }
        // potted plant and a water dispenser in the corners
        U.mesh(U.cylGeo(0.3, 0.25, 0.5, 8), U.M('#c2603a'), 7.2, 0.25, 1.6, scene);
        U.mesh(U.sphereGeo(0.55, 8), U.M('#4a9a4c'), 7.2, 0.95, 1.6, scene);
        colliders.push({
            type: 'circle',
            x: 7.2,
            z: 1.6,
            r: 0.5
        });
        U.mesh(U.roundedBox(0.4, 1.0, 0.4, 0.04), white, 7.2, 0.5, -1.8, scene);
        U.mesh(U.cylGeo(0.16, 0.16, 0.5, 10), U.M('#9fd0ea'), 7.2, 1.25, -1.8, scene);
        colliders.push({
            type: 'box',
            minX: 7.0,
            maxX: 7.4,
            minZ: -2.0,
            maxZ: -1.6
        });
        return {
            kind: 'jpj',
            name: 'Pejabat JPJ',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            seats: seats.filter( (q, i) => i % 3 !== 1).map(q => Object.assign({
                inside: true,
                y: 0.05
            }, q)),
            spots: [{
                id: 'jpjLicence',
                x: -5,
                z: -2.7,
                r: 1.4,
                label: 'Kaunter 1: renew your driving licence (D / B2)'
            }, {
                id: 'jpjTax',
                x: 0,
                z: -2.7,
                r: 1.4,
                label: 'Kaunter 2: renew road tax & insurance'
            }, {
                id: 'jpjAsk',
                x: 5,
                z: -2.7,
                r: 1.4,
                label: 'Kaunter 3: pertanyaan (ask about your records)'
            }, ],
            update(dt, t) {
                staff.forEach( (m, i) => {
                    m.animate(dt, 0, false);
                    m.head.rotation.y = Math.sin(t * 0.5 + i) * 0.35;
                }
                );
                sitters.forEach(m => m.animate(dt, 0, false));
            },
        };
    }

    // ---------------- Places of worship: Masjid prayer hall, Tokong main hall, Kuil mandapam ----------------
    // An arched niche (mihrab / shrine door): a flat arch-shaped plane drawn on canvas
    function archPlane(scene, w, h, draw, x, y, z, rotY=0) {
        const tex = canvasTex(128, Math.round(128 * h / w), (c, W, H) => {
            c.save();
            c.beginPath();
            c.moveTo(0, H);
            c.lineTo(0, W / 2);
            c.arc(W / 2, W / 2, W / 2, Math.PI, 0);
            c.lineTo(W, H);
            c.closePath();
            c.clip();
            draw(c, W, H);
            c.restore();
        }
        );
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({
            map: tex,
            transparent: true
        }));
        m.position.set(x, y, z);
        m.rotation.y = rotY;
        scene.add(m);
        return m;
    }
    const flame = (scene, x, y, z, s=1) => {
        const f = U.mesh(new THREE.ConeGeometry(0.035 * s,0.11 * s,6), new THREE.MeshBasicMaterial({
            color: '#ffb02e'
        }), x, y, z, scene);
        return f;
    }
    ;
    function worshipNpc(scene, base, x, z, yaw, poseName, seed) {
        const app = MGC.randomAppearance(U.seeded(seed), {});
        Object.assign(app, base);
        const m = npc(scene, app, x, z, yaw);
        if (poseName)
            m.pose(poseName);
        return m;
    }

    function masjid() {
        const floorTex = canvasTex(128, 128, (x, w, h) => {
            x.fillStyle = '#1d6b52';
            x.fillRect(0, 0, w, h);
            // one sejadah-style prayer space per tile: a lighter arch with a border, rows facing the qibla wall
            x.fillStyle = '#23805f';
            x.beginPath();
            x.moveTo(14, 120);
            x.lineTo(14, 44);
            x.arc(64, 44, 50, Math.PI, 0);
            x.lineTo(114, 120);
            x.closePath();
            x.fill();
            x.strokeStyle = '#e9c46a';
            x.lineWidth = 3;
            x.stroke();
            x.fillStyle = '#e9c46a';
            x.fillRect(0, 124, w, 4);
            x.fillStyle = 'rgba(255,255,255,.12)';
            for (let k = 0; k < 6; k++)
                x.fillRect(30 + k * 12, 70, 4, 40);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#f6f1e4';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#2a8c6a';
            x.fillRect(0, 96, 64, 32);
            x.fillStyle = '#e9b949';
            x.fillRect(0, 93, 64, 3);
            x.strokeStyle = '#7fc8b0';
            x.lineWidth = 2;
            for (let i = 0; i < 4; i++) {
                x.beginPath();
                x.moveTo(i * 16, 128);
                x.lineTo(i * 16 + 8, 104);
                x.lineTo(i * 16 + 16, 128);
                x.stroke();
            }
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#13261f',
            matColor: '#2a8c6a'
        });
        const {scene, colliders} = R;
        const gold = U.M('#e9b949')
          , wood = U.M('#7a4a26')
          , white = U.M('#fffaf0')
          , green = U.M('#1f8a6a');
        // mihrab: a gold-framed niche with blue-green mosaic in the middle of the qibla wall
        U.mesh(U.roundedBox(3.0, 3.9, 0.3, 0.06), gold, 0, 1.95, -5.92, scene);
        archPlane(scene, 2.4, 3.5, (c, W, H) => {
            const g = c.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#0f4c5c');
            g.addColorStop(1, '#1d6b52');
            c.fillStyle = g;
            c.fillRect(0, 0, W, H);
            c.strokeStyle = 'rgba(233,196,106,.7)';
            c.lineWidth = 2;
            for (let y = 10; y < H; y += 18)
                for (let x = 0; x < W; x += 18) {
                    c.beginPath();
                    c.moveTo(x + 9, y - 7);
                    c.lineTo(x + 16, y);
                    c.lineTo(x + 9, y + 7);
                    c.lineTo(x + 2, y);
                    c.closePath();
                    c.stroke();
                }
            c.fillStyle = '#e9b949';
            c.font = '700 22px serif';
            c.textAlign = 'center';
            c.fillText('الله', W / 2, 60);
        }
        , 0, 1.85, -5.75);
        U.mesh(U.roundedBox(2.6, 0.1, 0.5, 0.03), gold, 0, 0.05, -5.6, scene);
        // mimbar: carved stairs up to a small canopied seat, right of the mihrab
        {
            const g = new THREE.Group();
            g.position.set(2.9, 0, -5.0);
            scene.add(g);
            for (let k = 0; k < 5; k++)
                U.mesh(new THREE.BoxGeometry(0.9,0.3 * (k + 1),0.35), wood, 0, 0.15 * (k + 1), 0.9 - k * 0.35, g);
            for (const sx of [-0.47, 0.47]) {
                const rail = U.mesh(new THREE.BoxGeometry(0.06,0.06,2.0), gold, sx, 1.45, 0.25, g);
                rail.rotation.x = 0.62;
                U.mesh(new THREE.BoxGeometry(0.08,2.6,0.08), wood, sx, 1.3, -0.65, g);
            }
            U.mesh(U.roundedBox(1.1, 0.12, 0.8, 0.03), wood, 0, 2.62, -0.65, g);
            wsDomeI(g, 0.5, green, 0, 2.68, -0.65);
            U.mesh(U.sphereGeo(0.07, 6), gold, 0, 3.25, -0.65, g);
            colliders.push({
                type: 'box',
                minX: 2.4,
                maxX: 3.4,
                minZ: -5.9,
                maxZ: -3.9
            });
        }
        // prayer-times board and a clock on the left of the mihrab
        const times = canvasTex(256, 192, (x, w, h) => {
            x.fillStyle = '#0f3d31';
            x.fillRect(0, 0, w, h);
            x.strokeStyle = '#e9b949';
            x.lineWidth = 6;
            x.strokeRect(3, 3, w - 6, h - 6);
            x.fillStyle = '#e9b949';
            x.font = '700 22px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.fillText('WAKTU SOLAT', w / 2, 32);
            x.font = '600 20px Fredoka, sans-serif';
            x.textAlign = 'left';
            [['Subuh', '5:50'], ['Zohor', '1:15'], ['Asar', '4:35'], ['Maghrib', '7:20'], ['Isyak', '8:30']].forEach( ([n,tm], i) => {
                x.fillStyle = '#ffffff';
                x.fillText(n, 30, 64 + i * 26);
                x.fillStyle = '#7fe0b8';
                x.textAlign = 'right';
                x.fillText(tm, w - 30, 64 + i * 26);
                x.textAlign = 'left';
            }
            );
        }
        );
        {
            const b = new THREE.Mesh(new THREE.PlaneGeometry(2.2,1.65),new THREE.MeshBasicMaterial({
                map: times
            }));
            b.position.set(-4.2, 2.6, -5.96);
            scene.add(b);
        }
        U.mesh(U.cylGeo(0.4, 0.4, 0.08, 20), white, -2.4, 3.4, -5.95, scene).rotation.x = Math.PI / 2;
        U.mesh(U.cylGeo(0.42, 0.42, 0.06, 20), gold, -2.4, 3.4, -5.98, scene).rotation.x = Math.PI / 2;
        U.signMesh('MASJID AL-HIDAYAH · RUMAH ALLAH, JAGALAH KEBERSIHAN', '#1f8a6a', '#ffffff', 7, 0.5, scene, 0, 4.25, -5.96);
        // chandelier: a gold ring of small lamps
        U.mesh(U.cylGeo(0.02, 0.02, 0.9, 4), gold, 0, 4.15, -0.5, scene);
        U.mesh(new THREE.TorusGeometry(1.1,0.05,6,24), gold, 0, 3.7, -0.5, scene).rotation.x = Math.PI / 2;
        for (let k = 0; k < 10; k++) {
            const a = k / 10 * Math.PI * 2;
            U.mesh(U.sphereGeo(0.1, 8), new THREE.MeshBasicMaterial({
                color: '#fff2c4'
            }), Math.cos(a) * 1.1, 3.6, -0.5 + Math.sin(a) * 1.1, scene);
        }
        // Quran shelf with a rehal stand, a low table of tafsir books (left wall)
        U.mesh(U.roundedBox(0.5, 1.6, 2.4, 0.04), wood, -7.6, 0.8, -2.6, scene);
        for (let k = 0; k < 14; k++)
            U.mesh(new THREE.BoxGeometry(0.3,0.32,0.1), U.M(['#1f6f4a', '#8a1c1c', '#1f3a6f'][k % 3]), -7.45, 0.45 + Math.floor(k / 7) * 0.5, -3.6 + (k % 7) * 0.32, scene);
        colliders.push({
            type: 'box',
            minX: -7.9,
            maxX: -7.3,
            minZ: -3.85,
            maxZ: -1.35
        });
        {
            const g = new THREE.Group();
            g.position.set(-5.6, 0, -2.4);
            g.rotation.y = Math.PI / 2;
            scene.add(g);
            for (const s of [-1, 1]) {
                const p = U.mesh(new THREE.BoxGeometry(0.4,0.02,0.36), wood, 0, 0.22, s * 0.08, g);
                p.rotation.x = s * 0.7;
            }
            const q = U.mesh(new THREE.BoxGeometry(0.34,0.03,0.42), U.M('#1f6f4a'), 0, 0.3, 0, g);
            q.rotation.z = 0;
            U.mesh(new THREE.BoxGeometry(0.3,0.035,0.4), U.M('#fbf3dc'), 0, 0.32, 0, g);
        }
        // women's prayer area (ruang muslimat) at the back right behind a timber screen with a curtain
        U.mesh(new THREE.BoxGeometry(0.12,1.5,4.6), wood, 3.4, 0.75, 2.3, scene);
        U.mesh(new THREE.BoxGeometry(0.06,1.2,4.4), U.M('#d9e8df'), 3.4, 0.85, 2.3, scene);
        colliders.push({
            type: 'box',
            minX: 3.3,
            maxX: 3.5,
            minZ: 0,
            maxZ: 4.6
        });
        U.signMesh('RUANG MUSLIMAT', '#fffaf0', '#1f8a6a', 1.8, 0.35, scene, 5.7, 2.2, -0.05);
        // tempat wuduk inside the entrance (left): a tiled ledge with taps and low stools, a drain
        U.mesh(U.roundedBox(0.6, 0.9, 3.0, 0.04), U.M('#d8e3e0'), -7.55, 0.45, 3.2, scene);
        for (let k = 0; k < 4; k++) {
            const z = 2.0 + k * 0.8;
            U.mesh(U.cylGeo(0.025, 0.025, 0.25, 6), U.M('#c9ced6'), -7.25, 1.05, z, scene).rotation.z = 1.3;
            U.mesh(U.cylGeo(0.15, 0.15, 0.3, 8), U.M('#3d7fd1'), -6.75, 0.15, z, scene);
        }
        U.mesh(new THREE.BoxGeometry(0.3,0.02,3.0), U.M('#9aa3ad'), -7.1, 0.01, 3.2, scene);
        colliders.push({
            type: 'box',
            minX: -7.9,
            maxX: -7.25,
            minZ: 1.7,
            maxZ: 4.7
        });
        // shoe rack at the door (shoes off in the prayer hall) and the tabung derma
        U.mesh(U.roundedBox(1.6, 0.7, 0.45, 0.04), wood, 6.2, 0.35, 5.4, scene);
        for (let k = 0; k < 4; k++)
            U.mesh(U.roundedBox(0.24, 0.09, 0.16, 0.03), U.M(['#2c2620', '#c2603a', '#3d7fd1', '#ffffff'][k]), 5.6 + k * 0.38, 0.75, 5.4, scene);
        colliders.push({
            type: 'box',
            minX: 5.4,
            maxX: 7.0,
            minZ: 5.15,
            maxZ: 5.65
        });
        U.mesh(U.roundedBox(0.55, 0.9, 0.45, 0.04), U.M('#1f6f4a'), -4.4, 0.45, 5.2, scene);
        U.mesh(new THREE.BoxGeometry(0.3,0.04,0.05), U.M('#1a1410'), -4.4, 0.9, 5.2, scene);
        U.signMesh('TABUNG MASJID', '#fffaf0', '#1f6f4a', 0.9, 0.22, scene, -4.4, 0.62, 5.43);
        colliders.push({
            type: 'box',
            minX: -4.7,
            maxX: -4.1,
            minZ: 4.95,
            maxZ: 5.45
        });
        // people: the imam by the mihrab, jemaah doing their doa, a pakcik reading, two makcik in the muslimat area
        const men = {
            gender: 0,
            shirtStyle: 1,
            headwear: 7,
            bottom: 3,
            shirt: 0,
            shoeStyle: 1
        };
        const folk = [worshipNpc(scene, Object.assign({}, men, {
            facialHair: 2,
            hairColor: 7
        }), 0, -4.4, Math.PI, 'doa', 11), worshipNpc(scene, men, -2.2, -2.6, Math.PI, 'doa', 12), worshipNpc(scene, Object.assign({}, men, {
            headwear: 1,
            shirt: 3
        }), 1.6, -2.6, Math.PI, 'doa', 13), worshipNpc(scene, Object.assign({}, men, {
            shirt: 8
        }), -5.0, -2.4, -Math.PI / 2, 'floor', 14), worshipNpc(scene, {
            gender: 1,
            shirtStyle: 4,
            headwear: 5,
            shirt: 5
        }, 5.2, 1.6, Math.PI, 'doa', 15), worshipNpc(scene, {
            gender: 1,
            shirtStyle: 4,
            headwear: 8,
            shirt: 8
        }, 6.6, 1.6, Math.PI, 'doa', 16), ];
        return {
            // prayer places: two saf of men and a muslimat row, so a whole group can pray side by side (worshipPose picks a free one)
            prayMats: [-3, -2, -1, 0, 1, 2, 3].flatMap(x => [{
                x,
                z: -1.2,
                g: 0
            }, {
                x,
                z: 0.2,
                g: 0
            }]).concat([4.8, 5.6, 6.4, 7.2].flatMap(x => [{
                x,
                z: 3.0,
                g: 1
            }, {
                x,
                z: 3.9,
                g: 1
            }])),
            kind: 'masjid',
            name: 'Masjid Al-Hidayah',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            worship: 'masjid',
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            seats: [],
            spots: [{
                id: 'mWuduk',
                x: -6.6,
                z: 3.2,
                r: 1.3,
                label: 'Ambil wuduk (ablution before solat)'
            }, {
                id: 'mSolat',
                x: 0,
                z: -0.6,
                r: 3.6,
                label: 'Solat & berdoa (saf hadapan)'
            }, {
                id: 'mSolatW',
                x: 5.8,
                z: 3.4,
                r: 1.9,
                label: 'Solat & berdoa (ruang muslimat)'
            }, {
                id: 'mQuran',
                x: -5.6,
                z: -1.4,
                r: 1.2,
                label: 'Baca Al-Quran / dengar tazkirah'
            }, {
                id: 'mTabung',
                x: -4.4,
                z: 4.4,
                r: 1.1,
                label: 'Derma ke tabung masjid (RM 2)'
            }, ],
            update(dt, t) {
                folk.forEach(m => m.animate(dt, 0, false));
            },
        };
    }

    function tokong() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#b8a48a';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = '#a8937a';
            x.fillRect(0, 0, 32, 32);
            x.fillRect(32, 32, 32, 32);
            x.strokeStyle = 'rgba(0,0,0,.12)';
            x.strokeRect(0, 0, 32, 32);
            x.strokeRect(32, 32, 32, 32);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#b3261e';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#e9b949';
            x.fillRect(0, 10, 64, 4);
            x.fillRect(0, 100, 64, 3);
            x.fillStyle = '#7e1712';
            x.fillRect(0, 103, 64, 25);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#1f0d0a',
            matColor: '#b3261e'
        });
        const {scene, colliders} = R;
        const gold = U.M('#e9b949')
          , red = U.M('#b3261e')
          , dred = U.M('#7e1712')
          , wood = U.M('#5b2d17')
          , bronze = U.M('#6b4f2a');
        // main altar: a carved gilt shrine with a serene robed figure seated on a lotus, flanked by two smaller shrines
        const shrine = (x, s, robe) => {
            U.mesh(U.roundedBox(2.6 * s, 2.9 * s, 1.2 * s, 0.05), gold, x, 1.45 * s + 0.9, -5.4, scene);
            U.mesh(new THREE.BoxGeometry(2.0 * s,2.3 * s,0.1), U.M('#2a0f0a'), x, 1.35 * s + 0.9, -4.78, scene);
            const main = x === 0 && s === 1;
            const lotus = main ? null : U.mesh(U.cylGeo(0.42 * s, 0.3 * s, 0.22 * s, 12), U.M('#f2a0b5'), x, 0.9 + 0.3 * s, -4.95, scene);
            // the main shrine holds Guan Yin (built below)
            const body = main ? null : U.mesh(new THREE.ConeGeometry(0.42 * s,1.0 * s,12), U.M(robe), x, 0.9 + 0.85 * s, -4.95, scene);
            if (!main)
                U.mesh(U.sphereGeo(0.2 * s, 12), U.M('#f3d9b0'), x, 0.9 + 1.5 * s, -4.95, scene);
            const halo = main ? null : U.mesh(new THREE.TorusGeometry(0.34 * s,0.03 * s,6,20), gold, x, 0.9 + 1.55 * s, -5.02, scene);
            for (let k = 0; k < 5; k++)
                U.mesh(U.sphereGeo(0.05 * s, 6), U.M('#ffd34d'), x - 0.8 * s + k * 0.4 * s, 0.9 + 2.75 * s, -4.75, scene);
            return [lotus, body, halo];
        }
        ;
        U.mesh(U.roundedBox(8.6, 0.9, 1.6, 0.05), dred, 0, 0.45, -5.2, scene);
        shrine(0, 1, '#fffaf0');
        shrine(-3.1, 0.75, '#e0473a');
        shrine(3.1, 0.75, '#2f7d5b');
        // Guan Yin (Goddess of Mercy) in the main shrine: standing on the lotus in flowing white robes and hood,
        // the vase of pure water in one hand and a willow sprig in the other, a gold halo behind her
        {
            const S0 = scene.children.length
              , x = 0
              , z = -4.42
              , y0 = 1.32
              , robeW = U.M('#fbf7ee', {
                emissive: new THREE.Color('#5e5a50'),
                emissiveIntensity: 0.7
            })
              , skin = U.M('#f3dcc0', {
                emissive: new THREE.Color('#5e4a38'),
                emissiveIntensity: 0.5
            });
            U.mesh(U.cylGeo(0.4, 0.28, 0.2, 12), U.M('#f2a0b5', {
                emissive: new THREE.Color('#5a2a3a'),
                emissiveIntensity: 0.4
            }), x, y0 - 0.1, z, scene);
            // her own lotus, in front of the shrine panel
            U.mesh(U.cylGeo(0.2, 0.36, 1.05, 14), robeW, x, y0 + 0.52, z, scene);
            // robe
            U.mesh(U.cylGeo(0.37, 0.4, 0.08, 14), robeW, x, y0 + 0.04, z, scene);
            // hem pooling on the lotus
            U.mesh(new THREE.TorusGeometry(0.21,0.025,6,16), U.M('#9fd7ff'), x, y0 + 0.62, z, scene).rotation.x = Math.PI / 2;
            // pale blue sash
            U.mesh(U.cylGeo(0.07, 0.08, 0.1, 8), skin, x, y0 + 1.1, z, scene);
            // neck
            U.mesh(U.sphereGeo(0.16, 14), skin, x, y0 + 1.27, z + 0.01, scene);
            // face
            const hood = U.mesh(U.sphereGeo(0.2, 14), robeW, x, y0 + 1.31, z - 0.04, scene);
            hood.scale.set(1, 1.05, 1);
            U.mesh(U.roundedBox(0.36, 0.75, 0.08, 0.04), robeW, x, y0 + 0.95, z - 0.18, scene);
            // veil down the back
            U.mesh(U.cylGeo(0.06, 0.09, 0.08, 8), U.M('#e9b949'), x, y0 + 1.48, z + 0.06, scene);
            // small gold crown
            U.mesh(U.sphereGeo(0.025, 6), U.M('#c8202a'), x, y0 + 1.31, z + 0.165, scene);
            // urna
            for (const sd of [-1, 1]) {
                const arm = U.mesh(U.cylGeo(0.05, 0.06, 0.42, 8), robeW, x + sd * 0.2, y0 + 0.8, z + 0.08, scene);
                arm.rotation.x = -0.9;
                arm.rotation.z = sd * 0.25;
                U.mesh(U.sphereGeo(0.05, 8), skin, x + sd * 0.22, y0 + 0.73, z + 0.27, scene);
            }
            U.mesh(U.cylGeo(0.035, 0.05, 0.14, 10), U.M('#ffffff'), x - 0.22, y0 + 0.82, z + 0.28, scene);
            U.mesh(U.sphereGeo(0.05, 8), U.M('#ffffff'), x - 0.22, y0 + 0.74, z + 0.28, scene);
            // the vase
            const twig = U.mesh(U.cylGeo(0.008, 0.008, 0.38, 4), U.M('#3f8a4a'), x + 0.24, y0 + 0.92, z + 0.3, scene);
            twig.rotation.z = -0.35;
            for (let k = 0; k < 4; k++)
                U.mesh(U.sphereGeo(0.025, 5), U.M('#7cc46a'), x + 0.28 + k * 0.025, y0 + 0.98 + k * 0.05, z + 0.3, scene).scale.set(0.6, 1.6, 0.6);
            // willow leaves
            const halo = new THREE.Mesh(new THREE.CircleGeometry(0.34,24),new THREE.MeshBasicMaterial({
                color: '#ffe9a8',
                transparent: true,
                opacity: 0.9
            }));
            halo.position.set(x, y0 + 1.3, z - 0.2);
            scene.add(halo);
            U.mesh(new THREE.TorusGeometry(0.36,0.025,6,24), U.M('#e9b949'), x, y0 + 1.3, z - 0.19, scene);
            // a little larger than the plain figures and lit from within, so she reads inside the dark shrine
            scene.children.slice(S0).forEach(o => {
                o.userData.noOcclude = true;
                o.castShadow = o.receiveShadow = false;
                o.position.set(x + (o.position.x - x) * 1.35, y0 + (o.position.y - y0) * 1.35, z + (o.position.z - z) * 1.35);
                o.scale.multiplyScalar(1.35);
            }
            );
        }
        colliders.push({
            type: 'box',
            minX: -4.4,
            maxX: 4.4,
            minZ: -6.1,
            maxZ: -4.35
        });
        // offering table: fruit, flowers, tea cups, red candles and oil lamps; the brass urn for joss sticks in front
        U.mesh(U.roundedBox(4.4, 0.95, 1.1, 0.05), red, 0, 0.47, -3.4, scene);
        U.mesh(new THREE.BoxGeometry(4.5,0.08,1.2), gold, 0, 0.97, -3.4, scene);
        U.mesh(new THREE.BoxGeometry(4.3,0.6,0.02), U.M('#e9b949'), 0, 0.55, -2.84, scene);
        colliders.push({
            type: 'box',
            minX: -2.3,
            maxX: 2.3,
            minZ: -4.0,
            maxZ: -2.8
        });
        for (const px of [-1.6, 1.6]) {
            U.mesh(U.cylGeo(0.22, 0.12, 0.06, 12), gold, px, 1.04, -3.5, scene);
            for (let k = 0; k < 6; k++)
                U.mesh(U.sphereGeo(0.08, 8), U.M('#f08a1c'), px + Math.cos(k) * 0.1, 1.12 + (k > 3 ? 0.1 : 0), -3.5 + Math.sin(k) * 0.1, scene);
        }
        for (const px of [-0.7, 0.7]) {
            U.mesh(U.cylGeo(0.05, 0.05, 0.45, 8), U.M('#d6312a'), px, 1.24, -3.65, scene);
            flame(scene, px, 1.52, -3.65);
        }
        for (let k = 0; k < 3; k++)
            U.mesh(U.cylGeo(0.04, 0.03, 0.05, 8), U.M('#fffaf0'), -0.25 + k * 0.25, 1.03, -3.15, scene);
        const urnZ = -1.9;
        U.mesh(U.cylGeo(0.5, 0.38, 0.6, 16), bronze, 0, 0.55, urnZ, scene);
        U.mesh(U.cylGeo(0.3, 0.35, 0.25, 12), U.M('#4a3720'), 0, 0.12, urnZ, scene);
        U.mesh(new THREE.TorusGeometry(0.5,0.04,6,18), gold, 0, 0.85, urnZ, scene).rotation.x = Math.PI / 2;
        const sticks = new THREE.Group();
        scene.add(sticks);
        for (let k = 0; k < 11; k++) {
            const a = k * 2.3
              , rr = 0.08 + (k % 4) * 0.08;
            U.mesh(U.cylGeo(0.01, 0.01, 0.5, 4), U.M('#c0392b'), Math.cos(a) * rr, 1.05, urnZ + Math.sin(a) * rr, sticks);
            U.mesh(U.sphereGeo(0.018, 4), new THREE.MeshBasicMaterial({
                color: '#ff6a1a'
            }), Math.cos(a) * rr, 1.31, urnZ + Math.sin(a) * rr, sticks);
        }
        colliders.push({
            type: 'circle',
            x: 0,
            z: urnZ,
            r: 0.55
        });
        // smoke wisps that drift up from the urn
        const smokeM = new THREE.MeshBasicMaterial({
            color: '#e8e2d8',
            transparent: true,
            opacity: 0.22,
            depthWrite: false
        })
          , wisps = [];
        for (let k = 0; k < 6; k++) {
            const w = new THREE.Mesh(U.sphereGeo(0.12, 8),smokeM);
            scene.add(w);
            wisps.push({
                m: w,
                p: k / 6
            });
        }
        // hanging coil incense and red lanterns from the beams, two dragon pillars
        for (const [cx,cz] of [[-4.5, -1], [4.5, -1], [-4.5, 2.2], [4.5, 2.2]]) {
            for (let k = 0; k < 4; k++)
                U.mesh(new THREE.TorusGeometry(0.42 - k * 0.09,0.025,4,18), U.M('#b5813f'), cx, 3.2 - k * 0.14, cz, scene).rotation.x = Math.PI / 2;
            U.mesh(U.cylGeo(0.008, 0.008, 1.2, 3), U.M('#3a2a1a'), cx, 3.85, cz, scene);
            U.mesh(new THREE.BoxGeometry(0.12,0.3,0.02), U.M('#ffd34d'), cx, 2.75, cz, scene);
        }
        const lanterns = [];
        for (const lx of [-5.5, -3.2, 3.2, 5.5]) {
            const l = U.mesh(U.sphereGeo(0.32, 12), new THREE.MeshBasicMaterial({
                color: '#e0261c'
            }), lx, 3.9, 0.6, scene);
            /* none in the middle: it hid Guan Yin */
            l.scale.y = 0.8;
            for (const dy of [-0.27, 0.27])
                U.mesh(U.cylGeo(0.14, 0.14, 0.07, 10), gold, lx, 3.9 + dy, 0.6, scene);
            lanterns.push(l);
        }
        for (const sx of [-1, 1]) {
            U.mesh(U.cylGeo(0.3, 0.3, 4.6, 14), red, sx * 5.8, 2.3, -3.2, scene);
            const d = U.mesh(new THREE.TorusGeometry(0.34,0.07,6,14,Math.PI * 5), U.M('#2f7d5b'), sx * 5.8, 2.6, -3.2, scene);
            d.rotation.x = Math.PI / 2;
            d.scale.z = 4;
            colliders.push({
                type: 'circle',
                x: sx * 5.8,
                z: -3.2,
                r: 0.4
            });
        }
        // fortune-stick table (kau chim) and the fortune-slip drawers; donation box; bell and drum
        U.mesh(U.roundedBox(1.4, 0.9, 0.8, 0.04), wood, -5.4, 0.45, 1.6, scene);
        const kau = U.mesh(U.cylGeo(0.13, 0.11, 0.38, 12), U.M('#c0392b'), -5.6, 1.1, 1.6, scene);
        for (let k = 0; k < 9; k++)
            U.mesh(new THREE.BoxGeometry(0.02,0.4,0.008), U.M('#e9c48a'), -5.6 + Math.cos(k) * 0.06, 1.35, 1.6 + Math.sin(k) * 0.06, scene);
        U.mesh(U.roundedBox(0.9, 1.6, 0.4, 0.03), wood, -7.6, 0.8, 1.6, scene);
        for (let r = 0; r < 4; r++)
            for (let q = 0; q < 2; q++)
                U.mesh(new THREE.BoxGeometry(0.02,0.28,0.32), gold, -7.38, 0.35 + r * 0.38, 1.4 + q * 0.4, scene);
        colliders.push({
            type: 'box',
            minX: -6.1,
            maxX: -4.7,
            minZ: 1.2,
            maxZ: 2.0
        }, {
            type: 'box',
            minX: -8,
            maxX: -7.3,
            minZ: 1.1,
            maxZ: 2.1
        });
        U.signMesh('求签 KAU CHIM · TILIK NASIB', '#7e1712', '#ffd34d', 1.6, 0.3, scene, -5.4, 1.75, 2.02);
        U.mesh(U.roundedBox(0.7, 0.9, 0.5, 0.04), red, 4.6, 0.45, 4.8, scene);
        U.mesh(new THREE.BoxGeometry(0.34,0.04,0.05), U.M('#1a1410'), 4.6, 0.9, 4.8, scene);
        U.signMesh('功德箱 DERMA', '#e9b949', '#7e1712', 0.7, 0.22, scene, 4.6, 0.62, 5.06);
        colliders.push({
            type: 'box',
            minX: 4.25,
            maxX: 4.95,
            minZ: 4.55,
            maxZ: 5.05
        });
        const bell = U.mesh(new THREE.CylinderGeometry(0.22,0.42,0.8,14,1,true), U.M('#8a6a2f'), 6.6, 2.3, 1.6, scene);
        U.mesh(new THREE.BoxGeometry(1.6,0.12,0.12), wood, 6.6, 2.75, 1.6, scene);
        for (const dz of [-0.75, 0.75])
            U.mesh(new THREE.BoxGeometry(0.12,2.75,0.12), wood, 6.6, 1.37, 1.6 + dz, scene);
        const drum = U.mesh(U.cylGeo(0.5, 0.5, 0.6, 16), red, 6.6, 0.9, 3.4, scene);
        drum.rotation.x = Math.PI / 2;
        U.mesh(U.cylGeo(0.46, 0.46, 0.62, 16), U.M('#e8d9b8'), 6.6, 0.9, 3.4, scene).rotation.x = Math.PI / 2;
        colliders.push({
            type: 'box',
            minX: 6.4,
            maxX: 6.8,
            minZ: 0.8,
            maxZ: 2.4
        }, {
            type: 'circle',
            x: 6.6,
            z: 3.4,
            r: 0.5
        });
        // a few kneeling cushions in front of the altar
        for (const px of [-1.4, 0, 1.4])
            U.mesh(U.roundedBox(0.6, 0.12, 0.45, 0.05), U.M('#e9b949'), px, 0.06, -0.9, scene);
        U.signMesh('觀音堂 · TOKONG GUAN YIN · SEMOGA DIRAHMATI', '#7e1712', '#ffd34d', 6.8, 0.55, scene, 0, 4.25, -5.96);
        const folk = [worshipNpc(scene, {
            gender: 1,
            shirtStyle: 10,
            shirt: 1,
            hairColor: 7,
            hairStyle: 3
        }, -1.6, -0.6, Math.PI, 'sembah', 21), worshipNpc(scene, {
            gender: 0,
            shirtStyle: 13,
            shirt: 6
        }, 2.0, -0.4, Math.PI, 'sembah', 22), worshipNpc(scene, {
            gender: 0,
            shirtStyle: 0,
            shirt: 0,
            glasses: 1,
            hairColor: 7
        }, -6.0, 3.6, 0.3, null, 23), ];
        return {
            prayMats: [-2, -1, 0, 1, 2].flatMap(x => [{
                x,
                z: 0.8
            }, {
                x,
                z: 1.8
            }]),
            // rows behind the regulars at the altar
            kind: 'tokong',
            name: 'Tokong Guan Yin',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            worship: 'tokong',
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            seats: [],
            spots: [{
                id: 'tIncense',
                x: 0,
                z: 0.4,
                r: 2.8,
                label: 'Nyalakan colok & sembahyang (light joss sticks, RM 1)'
            }, {
                id: 'tOffer',
                x: 1.8,
                z: -2.3,
                r: 1.0,
                label: 'Letak buah limau sebagai persembahan (RM 5)'
            }, {
                id: 'tKauChim',
                x: -5.4,
                z: 2.6,
                r: 1.2,
                label: 'Goyang batang kau chim (tilik nasib)'
            }, {
                id: 'tBell',
                x: 5.7,
                z: 2.5,
                r: 1.2,
                label: 'Bunyikan loceng & gendang'
            }, {
                id: 'tTabung',
                x: 4.6,
                z: 4.1,
                r: 1.1,
                label: 'Derma ke tabung tokong (RM 2)'
            }, ],
            bell,
            drum,
            update(dt, t) {
                folk.forEach(m => m.animate(dt, 0, false));
                folk[2].head.rotation.y = Math.sin(t * 0.4) * 0.4;
                for (const w of wisps) {
                    w.p = (w.p + dt * 0.12) % 1;
                    w.m.position.set(Math.sin(t * 0.7 + w.p * 6) * 0.2 * w.p, 1.4 + w.p * 2.6, urnZ + Math.cos(t * 0.5 + w.p * 4) * 0.15 * w.p);
                    w.m.scale.setScalar(0.6 + w.p * 2.2);
                }
                smokeM.opacity = 0.22;
                lanterns.forEach( (l, i) => (l.rotation.y = Math.sin(t * 0.6 + i) * 0.1));
                if (bell.userData.ring > 0) {
                    bell.userData.ring -= dt;
                    bell.rotation.x = Math.sin(t * 18) * 0.18 * bell.userData.ring;
                } else
                    bell.rotation.x = 0;
            },
        };
    }

    function kuil() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#e6dcc8';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = '#d6c8ac';
            x.fillRect(0, 0, 32, 32);
            x.fillRect(32, 32, 32, 32);
            x.fillStyle = 'rgba(192,57,43,.35)';
            x.fillRect(30, 0, 4, 64);
            x.fillRect(0, 30, 64, 4);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#fbefd5';
            x.fillRect(0, 0, 64, 128);
            for (let i = 0; i < 4; i++) {
                x.fillStyle = i % 2 ? '#fffaf0' : '#c0392b';
                x.fillRect(i * 16, 100, 16, 28);
            }
            x.fillStyle = '#e58a2b';
            x.fillRect(0, 96, 64, 4);
            x.fillStyle = '#2f9e4f';
            for (let i = 0; i < 8; i++)
                x.fillRect(i * 8 + 2, 6, 4, 8);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#24140a',
            matColor: '#e58a2b'
        });
        const {scene, colliders} = R;
        const gold = U.M('#e9b949')
          , stone = U.M('#cbbd9f')
          , dark = U.M('#2a1a10');
        // painted pillars of the mandapam
        const PC = ['#3d7fd1', '#e0473a', '#2f9e4f', '#c2378f'];
        for (const [px,pz,i] of [[-4.6, -2.6, 0], [4.6, -2.6, 1], [-4.6, 1.6, 2], [4.6, 1.6, 3]]) {
            U.mesh(U.roundedBox(0.6, 4.6, 0.6, 0.05), U.M(PC[i]), px, 2.3, pz, scene);
            for (const by of [0.4, 2.2, 4.1])
                U.mesh(U.roundedBox(0.72, 0.22, 0.72, 0.04), gold, px, by, pz, scene);
            U.mesh(U.sphereGeo(0.2, 8), U.M(PC[(i + 1) % 4]), px, 3.1, pz + 0.32, scene);
            colliders.push({
                type: 'box',
                minX: px - 0.36,
                maxX: px + 0.36,
                minZ: pz - 0.36,
                maxZ: pz + 0.36
            });
        }
        // sanctum: a stone doorway with gold frame, the oil lamps and flower garlands, the shrine glowing inside
        U.mesh(new THREE.BoxGeometry(5.6,4.4,0.6), stone, 0, 2.2, -5.75, scene);
        U.mesh(new THREE.BoxGeometry(2.0,2.8,0.1), dark, 0, 1.4, -5.42, scene);
        for (const sx of [-1, 1])
            U.mesh(new THREE.BoxGeometry(0.22,3.0,0.15), gold, sx * 1.1, 1.5, -5.4, scene);
        U.mesh(new THREE.BoxGeometry(2.42,0.25,0.15), gold, 0, 3.0, -5.4, scene);
        const glow = U.mesh(U.sphereGeo(0.45, 14), new THREE.MeshBasicMaterial({
            color: '#ffcf6a'
        }), 0, 1.3, -5.5, scene);
        glow.scale.set(1, 1.4, 0.4);
        U.mesh(U.roundedBox(1.0, 0.5, 0.5, 0.05), U.M('#3a2414'), 0, 0.25, -5.3, scene);
        // Lord Ganesha in the sanctum: seated on the pedestal, elephant head with a curled trunk and one tusk, big ears,
        // a gold crown, four arms (one blessing, one holding a modak), a red-gold dhoti and a marigold garland
        {
            const S0 = scene.children.length
              , x = 0
              , z = -5.12
              , y0 = 0.5
              , sk = U.M('#e8875a')
              , gd = U.M('#e9b949');
            const lap = U.mesh(U.cylGeo(0.4, 0.44, 0.22, 14), U.M('#c0392b'), x, y0 + 0.11, z, scene);
            for (const sd of [-1, 1]) {
                const leg = U.mesh(U.cylGeo(0.09, 0.1, 0.5, 8), sk, x + sd * 0.12, y0 + 0.24, z + 0.16, scene);
                leg.rotation.z = Math.PI / 2;
                leg.rotation.y = sd * 0.35;
            }
            U.mesh(U.cylGeo(0.44, 0.44, 0.04, 14), gd, x, y0 + 0.23, z, scene);
            const belly = U.mesh(U.sphereGeo(0.34, 14), sk, x, y0 + 0.55, z + 0.02, scene);
            belly.scale.set(1, 1.05, 0.9);
            U.mesh(new THREE.TorusGeometry(0.2,0.035,6,16), U.M('#ff9f1c'), x, y0 + 0.86, z + 0.06, scene).rotation.x = Math.PI / 2 - 0.5;
            // marigold garland
            const head = U.mesh(U.sphereGeo(0.24, 14), sk, x, y0 + 1.08, z + 0.02, scene);
            head.scale.set(1, 1.05, 0.95);
            for (const sd of [-1, 1]) {
                const ear = U.mesh(U.cylGeo(0.2, 0.2, 0.03, 14), sk, x + sd * 0.27, y0 + 1.06, z - 0.02, scene);
                ear.rotation.z = Math.PI / 2;
                ear.rotation.y = sd * 0.35;
                ear.scale.set(1, 1, 1.25);
            }
            [[0, 0.98, 0.22, 0.075], [0.01, 0.86, 0.27, 0.065], [0.04, 0.75, 0.29, 0.055], [0.1, 0.68, 0.27, 0.048], [0.15, 0.67, 0.22, 0.042]].forEach( ([dx,dy,dz,r]) => U.mesh(U.sphereGeo(r, 8), sk, x + dx, y0 + dy, z + dz, scene));
            // the trunk curling to one side
            const tusk = U.mesh(new THREE.ConeGeometry(0.03,0.14,6), U.M('#fffaf0'), x - 0.1, y0 + 0.96, z + 0.2, scene);
            tusk.rotation.x = 1.9;
            for (const sd of [-1, 1])
                U.mesh(U.sphereGeo(0.025, 6), U.M('#2c2620'), x + sd * 0.09, y0 + 1.14, z + 0.2, scene);
            // eyes
            U.mesh(U.cylGeo(0.13, 0.17, 0.12, 12), gd, x, y0 + 1.3, z, scene);
            U.mesh(new THREE.ConeGeometry(0.13,0.24,12), gd, x, y0 + 1.48, z, scene);
            U.mesh(U.sphereGeo(0.035, 6), U.M('#c8202a'), x, y0 + 1.3, z + 0.16, scene);
            // crown
            U.mesh(U.sphereGeo(0.03, 6), U.M('#c8202a'), x, y0 + 1.22, z + 0.21, scene);
            // tilak
            // four arms: the lower pair forward (right hand blessing, left with a modak), the upper pair raised out to the sides
            const arm = (sx, sy, rx, rz, hx, hy, hz) => {
                const a = U.mesh(U.cylGeo(0.05, 0.06, 0.34, 8), sk, x + sx, y0 + sy, z + 0.05, scene);
                a.rotation.x = rx;
                a.rotation.z = rz;
                U.mesh(U.sphereGeo(0.055, 8), sk, x + hx, y0 + hy, z + hz, scene);
            }
            ;
            arm(0.32, 0.62, -0.7, 0.3, 0.36, 0.62, 0.26);
            arm(-0.32, 0.62, -0.7, -0.3, -0.36, 0.62, 0.26);
            arm(0.36, 0.86, 0, -0.9, 0.52, 0.98, 0.05);
            arm(-0.36, 0.86, 0, 0.9, -0.52, 0.98, 0.05);
            U.mesh(U.sphereGeo(0.05, 8), U.M('#f2d27a'), -0.36, y0 + 0.69, z + 0.29, scene);
            // modak
            U.mesh(U.sphereGeo(0.04, 6), U.M('#c0392b'), 0.52, y0 + 1.06, z + 0.05, scene);
            U.mesh(U.cylGeo(0.012, 0.012, 0.3, 4), gd, -0.52, y0 + 1.1, z + 0.05, scene);
            // lotus bud and goad in the upper hands
            for (const bx of [-0.18, 0.18])
                for (let q = 0; q < 3; q++)
                    U.mesh(U.sphereGeo(0.05, 6), U.M('#f2d27a'), bx + (q - 1) * 0.06, 0.53, -4.88, scene);
            // laddu offerings on the pedestal
            void lap;
            scene.children.slice(S0).forEach(o => {
                o.userData.noOcclude = true;
            }
            );
        }
        for (let k = 0; k < 11; k++) {
            const a = Math.PI * (k / 10);
            U.mesh(U.sphereGeo(0.07, 6), U.M(k % 2 ? '#ff9f1c' : '#fffaf0'), Math.cos(a) * 1.0, 2.75 - Math.sin(a) * 0.55, -5.32, scene);
        }
        // marigold & jasmine garland
        // kuthu vilakku (tall brass oil lamps) either side, a bell hanging at the sanctum
        const flames = [];
        for (const sx of [-1, 1]) {
            const lx = sx * 2.0;
            U.mesh(U.cylGeo(0.25, 0.32, 0.1, 12), U.M('#c9932f'), lx, 0.05, -4.7, scene);
            U.mesh(U.cylGeo(0.04, 0.05, 1.2, 8), U.M('#c9932f'), lx, 0.65, -4.7, scene);
            U.mesh(U.cylGeo(0.22, 0.12, 0.1, 12), U.M('#c9932f'), lx, 1.28, -4.7, scene);
            U.mesh(new THREE.ConeGeometry(0.08,0.25,8), U.M('#c9932f'), lx, 1.55, -4.7, scene);
            for (let k = 0; k < 5; k++) {
                const a = k / 5 * Math.PI * 2;
                flames.push(flame(scene, lx + Math.cos(a) * 0.2, 1.4, -4.7 + Math.sin(a) * 0.2));
            }
            colliders.push({
                type: 'circle',
                x: lx,
                z: -4.7,
                r: 0.3
            });
        }
        const bell = U.mesh(new THREE.CylinderGeometry(0.12,0.25,0.4,12,1,true), U.M('#c9932f'), 1.6, 2.5, -4.0, scene);
        U.mesh(U.cylGeo(0.012, 0.012, 1.9, 4), U.M('#5b3a22'), 1.6, 3.65, -4.0, scene);
        // the archanai counter (offering baskets: coconut, bananas, flowers, betel leaves, camphor)
        U.mesh(U.roundedBox(2.4, 1.0, 0.8, 0.05), U.M('#8a5a35'), -5.6, 0.5, 3.4, scene);
        for (let k = 0; k < 3; k++) {
            const bx = -6.3 + k * 0.7;
            U.mesh(U.cylGeo(0.25, 0.18, 0.12, 10), U.M('#c9a26a'), bx, 1.06, 3.4, scene);
            U.mesh(U.sphereGeo(0.11, 8), U.M('#7a4a26'), bx, 1.18, 3.4, scene);
            U.mesh(U.sphereGeo(0.06, 6), U.M('#ff9f1c'), bx + 0.12, 1.17, 3.5, scene);
            const b2 = U.mesh(U.cylGeo(0.025, 0.025, 0.2, 6), U.M('#f2d544'), bx - 0.12, 1.16, 3.45, scene);
            b2.rotation.z = 1.2;
        }
        U.signMesh('ARCHANAI · OFFERING RM 5', '#c0392b', '#ffd34d', 1.8, 0.3, scene, -5.6, 1.7, 3.82);
        colliders.push({
            type: 'box',
            minX: -6.8,
            maxX: -4.4,
            minZ: 3.0,
            maxZ: 3.8
        });
        U.mesh(U.roundedBox(0.6, 0.9, 0.5, 0.04), U.M('#e58a2b'), 5.0, 0.45, 4.8, scene);
        U.mesh(new THREE.BoxGeometry(0.3,0.04,0.05), dark, 5.0, 0.9, 4.8, scene);
        U.signMesh('UNDIYAL · DERMA', '#fffaf0', '#c0392b', 0.8, 0.22, scene, 5.0, 0.62, 5.06);
        colliders.push({
            type: 'box',
            minX: 4.7,
            maxX: 5.3,
            minZ: 4.55,
            maxZ: 5.05
        });
        // a kolam on the floor by the entrance and the coconut stone
        {
            const k = new THREE.Mesh(new THREE.PlaneGeometry(2.2,2.2),new THREE.MeshBasicMaterial({
                map: canvasTex(256, 256, (x, w, h) => {
                    const cols = ['#e0473a', '#e9b949', '#2f9e4f', '#3d7fd1', '#c2378f'];
                    for (let r = 5; r >= 1; r--) {
                        x.fillStyle = cols[r % 5];
                        x.beginPath();
                        for (let a = 0; a <= 64; a++) {
                            const th = a / 64 * Math.PI * 2
                              , rr = r * 22 + Math.sin(th * 8) * 7;
                            x.lineTo(w / 2 + Math.cos(th) * rr, h / 2 + Math.sin(th) * rr);
                        }
                        x.fill();
                    }
                    x.fillStyle = '#fffaf0';
                    x.beginPath();
                    x.arc(w / 2, h / 2, 12, 0, 7);
                    x.fill();
                }
                ),
                transparent: true
            }));
            k.rotation.x = -Math.PI / 2;
            k.position.set(0, 0.012, 2.9);
            scene.add(k);
        }
        U.mesh(U.roundedBox(0.8, 0.3, 0.6, 0.05), U.M('#7f7a72'), 3.0, 0.15, 3.6, scene);
        colliders.push({
            type: 'box',
            minX: 2.6,
            maxX: 3.4,
            minZ: 3.3,
            maxZ: 3.9
        });
        U.signMesh('KUIL SRI GANESAR · VANAKKAM', '#c0392b', '#ffd34d', 5.2, 0.55, scene, 0, 4.0, -5.42);
        const folk = [worshipNpc(scene, {
            gender: 0,
            shirtStyle: 9,
            bottom: 4,
            shirt: 0,
            skin: 6,
            hairStyle: 4,
            shoeStyle: 1
        }, 0.9, -4.2, Math.PI, null, 31), // the priest at the sanctum
        worshipNpc(scene, {
            gender: 1,
            shirtStyle: 5,
            shirt: 5,
            skin: 5,
            acc: 2,
            hairStyle: 8
        }, -1.4, -1.6, Math.PI, 'sembah', 32), worshipNpc(scene, {
            gender: 0,
            shirtStyle: 9,
            bottom: 4,
            shirt: 9,
            skin: 6
        }, 1.6, -1.2, Math.PI, 'sembah', 33), worshipNpc(scene, {
            gender: 1,
            shirtStyle: 12,
            shirt: 8,
            skin: 6,
            acc: 1
        }, -5.6, 4.2, Math.PI, null, 34), ];
        return {
            prayMats: [-2, -1, 0, 1, 2].flatMap(x => [{
                x,
                z: -0.6
            }, {
                x,
                z: 0.4
            }]),
            // rows behind the regulars
            kind: 'kuil',
            name: 'Kuil Sri Ganesar',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            worship: 'kuil',
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            seats: [],
            spots: [{
                id: 'kBell',
                x: 1.6,
                z: -3.0,
                r: 1.1,
                label: 'Bunyikan loceng (ring the temple bell)'
            }, {
                id: 'kPray',
                x: 0,
                z: -0.4,
                r: 2.6,
                label: 'Sembahyang & terima vibhuti / kumkum'
            }, {
                id: 'kArchanai',
                x: -5.6,
                z: 2.5,
                r: 1.2,
                label: 'Beli bakul archanai & beri persembahan (RM 5)'
            }, {
                id: 'kCoconut',
                x: 3.0,
                z: 2.8,
                r: 1.0,
                label: 'Pecahkan kelapa (break a coconut, RM 3)'
            }, {
                id: 'kTabung',
                x: 5.0,
                z: 4.1,
                r: 1.1,
                label: 'Derma ke tabung kuil (RM 2)'
            }, ],
            bell,
            update(dt, t) {
                folk.forEach(m => m.animate(dt, 0, false));
                folk[0].head.rotation.y = Math.sin(t * 0.5) * 0.3;
                flames.forEach( (f, i) => {
                    const s = 0.85 + Math.sin(t * 13 + i * 1.7) * 0.15;
                    f.scale.set(s, 0.8 + Math.sin(t * 9 + i) * 0.25, s);
                }
                );
                glow.material.color.setHSL(0.11, 1, 0.68 + Math.sin(t * 2) * 0.05);
                if (bell.userData.ring > 0) {
                    bell.userData.ring -= dt;
                    bell.rotation.x = Math.sin(t * 18) * 0.25 * bell.userData.ring;
                } else
                    bell.rotation.x = 0;
            },
        };
    }
    function wsDomeI(parent, r, mat, x, y, z) {
        const d = U.mesh(new THREE.SphereGeometry(r,16,8,0,Math.PI * 2,0,Math.PI / 2), mat, x, y, z, parent);
        d.scale.y = 1.2;
        return d;
    }

    // ---------------- Proten 3S Centre: the showroom floor. Cars on plinths under spotlights, a sales desk, brochures, balloons ----------------
    function showroom() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#f3f4f6';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = '#e8ebef';
            x.fillRect(0, 0, 32, 32);
            x.fillRect(32, 32, 32, 32);
            x.fillStyle = 'rgba(255,255,255,.55)';
            x.fillRect(2, 2, 14, 2);
            x.fillRect(34, 34, 14, 2);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#ffffff';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#8fd3f4';
            x.fillRect(0, 0, 64, 22);
            x.fillStyle = '#1b5fb6';
            x.fillRect(0, 22, 64, 4);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#1b2235',
            matColor: '#1b5fb6'
        });
        const {scene, colliders} = R;
        const blue = U.M('#1b5fb6')
          , white = U.M('#fffaf0')
          , sky = U.M('#8fd3f4');
        // cars on low white plinths, nose turned to the door, each with a price card
        const SHOW = [['saga', '#1b5fb6', -5.2, -2.6, 0.5], ['myvi', '#e0473a', 0.2, -3.0, 0.1], ['vios', '#fffaf0', 5.4, -2.6, -0.5], ['city', '#2c2620', -5.4, 2.4, 2.6]];
        const cars = [];
        for (const [m,col,x,z,yaw] of SHOW) {
            U.mesh(U.roundedBox(5.2, 0.16, 2.9, 0.05), white, x, 0.08, z, scene);
            const car = MGC.makeCar(scene, col, 'PROTEN', {
                model: m
            });
            car.place(x, z, yaw);
            car.y = 0.16;
            car.sync(0);
            if (car.setLights)
                car.setLights(false);
            cars.push(car);
            colliders.push({
                type: 'box',
                minX: x - 2.4,
                maxX: x + 2.4,
                minZ: z - 1.6,
                maxZ: z + 1.6
            });
            const card = U.signMesh(m === 'saga' ? 'SAGGA · RM 26,000' : m === 'myvi' ? 'MYVVI · RM 30,000' : m === 'vios' ? 'VIOSS · RM 52,000' : 'CITEE · RM 68,000', '#ffffff', '#1b5fb6', 1.3, 0.45, scene, x + 2.4, 0.9, z + 1.5);
            card.rotation.x = -0.3;
            U.mesh(U.cylGeo(0.03, 0.03, 0.7, 5), U.M('#9aa3ad'), x + 2.4, 0.35, z + 1.55, scene);
        }
        // sales desk with a laptop, a brochure stand, balloons on strings, spotlight rail
        U.mesh(U.roundedBox(3.4, 1.0, 1.1, 0.08), white, 4.8, 0.5, 2.6, scene);
        U.mesh(U.roundedBox(3.5, 0.08, 1.2, 0.03), blue, 4.8, 1.04, 2.6, scene);
        colliders.push({
            type: 'box',
            minX: 3.1,
            maxX: 6.5,
            minZ: 2.05,
            maxZ: 3.15
        });
        U.mesh(U.roundedBox(0.5, 0.32, 0.36, 0.03), U.M('#2b2f36'), 4.2, 1.25, 2.5, scene);
        U.mesh(U.roundedBox(0.8, 1.4, 0.3, 0.04), sky, 7.3, 0.7, 0.4, scene);
        for (let k = 0; k < 3; k++)
            U.mesh(new THREE.BoxGeometry(0.6,0.3,0.05), [blue, U.M('#e0473a'), white][k], 7.3, 0.4 + k * 0.4, 0.58, scene);
        colliders.push({
            type: 'box',
            minX: 6.9,
            maxX: 7.7,
            minZ: 0.2,
            maxZ: 0.6
        });
        for (const [bx,bz,c] of [[7.0, 2.2, '#1b5fb6'], [7.4, 2.5, '#8fd3f4'], [7.2, 1.9, '#ffffff']]) {
            U.mesh(U.sphereGeo(0.28, 10), U.M(c), bx, 3.2, bz, scene);
            U.mesh(U.cylGeo(0.01, 0.01, 2.0, 4), U.M('#c9ced6'), bx, 2.0, bz, scene);
        }
        U.mesh(new THREE.BoxGeometry(14,0.1,0.1), U.M('#2b2f36'), 0, 4.3, -1.5, scene);
        for (let k = -3; k <= 3; k++)
            U.mesh(U.cylGeo(0.14, 0.18, 0.3, 10), U.M('#2b2f36'), k * 2.2, 4.1, -1.5, scene);
        U.signMesh('PROTEN · INSPIRING CONNECTIONS-ISH', '#8fd3f4', '#ffffff', 8, 0.8, scene, 0, 4.0, -5.96);
        U.signMesh('TRADE-IN: KAMI BAYAR 50% HARGA KERETA LAMA ANDA', '#fffaf0', '#1b5fb6', 6, 0.5, scene, 4.6, 3.1, -5.96);
        U.signMesh('TEST DRIVE PERCUMA SETIAP HARI', '#fffaf0', '#d6312a', 4.5, 0.45, scene, -4.4, 3.1, -5.96);
        const sales = npc(scene, {
            skin: 2,
            hairStyle: 1,
            shirt: 2,
            shirtStyle: 2,
            pants: 3,
            glasses: 0
        }, 4.8, 1.6, 0);
        const browser = npc(scene, MGC.randomAppearance(U.seeded(31)), 1.8, 0.4, -0.6);
        browser.pose('selfie');
        return {
            kind: 'proten',
            name: 'Proten 3S Centre',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots: [{
                id: 'carSales',
                x: 4.8,
                z: 4.0,
                r: 1.6,
                label: 'Sales desk: buy, trade in or sell your car'
            }],
            update(dt, t) {
                sales.animate(dt, 0, false);
                sales.head.rotation.y = Math.sin(t * 0.6) * 0.4;
                browser.animate(dt, 0, false);
            },
        };
    }

    // ---------------- Kedai Motor Ah Keong: motorbikes in rows, helmet wall, a tyre stack and the boss at his counter ----------------
    function motorshop() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#b9bec6';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = 'rgba(0,0,0,.07)';
            x.fillRect(0, 0, 64, 2);
            x.fillRect(0, 0, 2, 64);
            x.fillStyle = 'rgba(30,30,40,.18)';
            x.beginPath();
            x.ellipse(20, 44, 7, 4, 0.3, 0, 7);
            x.fill();
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#f6efe0';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#d6312a';
            x.fillRect(0, 96, 64, 32);
            x.fillStyle = '#ffd34d';
            x.fillRect(0, 92, 64, 4);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#2a1612',
            matColor: '#d6312a'
        });
        const {scene, colliders} = R;
        const red = U.M('#d6312a')
          , yellow = U.M('#ffd34d')
          , dark = U.M('#2b2f36')
          , wood = U.M('#5a3a22');
        const BIKES = [['kapchai', '#e0473a'], ['y16', '#1b5fb6'], ['rsx', '#3fa66a'], ['ninja', '#2c2620'], ['kapchai', '#ffd34d'], ['y16', '#ff4fd8'], ['rsx', '#fffaf0'], ['ninja', '#8e6cc7']];
        BIKES.forEach( ([m,col], i) => {
            const x = -6.3 + (i % 4) * 2.4
              , z = i < 4 ? -3.6 : -0.6;
            const bk = MGC.makeBike(scene, col, 'MOTO ' + (i + 1), {
                model: m,
                kit: 0,
                exhaust: m === 'ninja' ? 'bising' : 'stock'
            });
            bk.place(x, z, Math.PI + 0.3);
            bk.y = 0.05;
            bk.sync(0);
            colliders.push({
                type: 'box',
                minX: x - 0.6,
                maxX: x + 0.6,
                minZ: z - 0.9,
                maxZ: z + 0.9
            });
            const price = {
                kapchai: 'RM 4,000',
                y16: 'RM 9,500',
                rsx: 'RM 11,500',
                ninja: 'RM 26,000'
            }[m];
            const card = U.signMesh(price, '#ffd34d', '#2c2620', 0.8, 0.32, scene, x + 0.5, 1.15, z + 0.9);
            card.rotation.x = -0.35;
            U.mesh(U.cylGeo(0.02, 0.02, 1.0, 5), U.M('#9aa3ad'), x + 0.5, 0.5, z + 0.92, scene);
        }
        );
        // helmet wall, tyre stack, exhaust rack, oil shelf, counter with the boss and a wall calendar
        U.mesh(new THREE.BoxGeometry(6,0.06,0.5), wood, -3.5, 2.3, -5.7, scene);
        U.mesh(new THREE.BoxGeometry(6,0.06,0.5), wood, -3.5, 3.2, -5.7, scene);
        const hc = ['#e0473a', '#1b5fb6', '#ffd34d', '#2c2620', '#fffaf0', '#3fa66a', '#ff4fd8'];
        for (let k = 0; k < 14; k++)
            U.mesh(U.sphereGeo(0.27, 10), U.M(hc[k % hc.length]), -6.0 + (k % 7) * 0.85, 2.6 + Math.floor(k / 7) * 0.9, -5.7, scene);
        for (let k = 0; k < 5; k++)
            U.mesh(new THREE.TorusGeometry(0.33,0.1,6,14), dark, 7.0, 0.14 + k * 0.22, -4.6, scene).rotation.x = Math.PI / 2;
        colliders.push({
            type: 'circle',
            x: 7.0,
            z: -4.6,
            r: 0.55
        });
        for (let k = 0; k < 4; k++)
            U.mesh(U.cylGeo(0.06, 0.06, 1.2, 8), U.M('#c9ced6'), 2.2 + k * 0.5, 2.9, -5.75, scene).rotation.x = Math.PI / 2 - 1.2;
        U.mesh(new THREE.BoxGeometry(3,0.05,0.4), wood, 5.5, 1.6, -5.75, scene);
        for (let k = 0; k < 6; k++)
            U.mesh(U.cylGeo(0.1, 0.1, 0.3, 8), U.M(['#1b5fb6', '#ffd34d', '#e0473a'][k % 3]), 4.3 + k * 0.48, 1.78, -5.75, scene);
        U.mesh(U.roundedBox(3.2, 1.05, 1.0, 0.06), wood, 5.4, 0.52, 2.0, scene);
        U.mesh(U.roundedBox(3.3, 0.08, 1.1, 0.03), yellow, 5.4, 1.08, 2.0, scene);
        colliders.push({
            type: 'box',
            minX: 3.8,
            maxX: 7.0,
            minZ: 1.5,
            maxZ: 2.5
        });
        U.mesh(U.roundedBox(0.5, 0.35, 0.4, 0.04), dark, 6.2, 1.3, 2.0, scene);
        U.signMesh('KEDAI MOTOR AH KEONG · SEJAK 1988', '#d6312a', '#ffd34d', 7, 0.8, scene, 0, 4.0, -5.96);
        U.signMesh('TRADE-IN 50% · LESEN B2 UNTUK MOTOR BESAR', '#fffaf0', '#2c2620', 5, 0.45, scene, 4.4, 3.4, -5.96);
        const keong = npc(scene, {
            skin: 0,
            hairStyle: 4,
            hairColor: 5,
            shirt: 0,
            shirtStyle: 3,
            pants: 0,
            facialHair: 0,
            glasses: 1
        }, 5.4, 0.9, 0);
        const kid = npc(scene, MGC.randomAppearance(U.seeded(12)), -2.0, 1.4, -0.8);
        kid.pose('film');
        return {
            kind: 'motorshop',
            name: 'Kedai Motor Ah Keong',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots: [{
                id: 'bikeSales',
                x: 5.4,
                z: 3.4,
                r: 1.6,
                label: 'Counter: buy, trade in or sell your motor'
            }],
            update(dt, t) {
                keong.animate(dt, 0, false);
                keong.head.rotation.y = Math.sin(t * 0.7) * 0.4;
                kid.animate(dt, 0, false);
            },
        };
    }

    function sportsHall(kind) {
        const INFO = {
            badminton: {
                name: 'Pusat Sukan · Badminton',
                floor: '#2f8f5a',
                line: '#fffaf0',
                wall: '#e9f2f8',
                band: '#3fa66a',
                bg: '#1d2b22',
                mat: '#3fa66a'
            },
            pickleball: {
                name: 'Pusat Sukan · Pickleball',
                floor: '#2d6a9f',
                line: '#fffaf0',
                wall: '#fff3dd',
                band: '#f08a3c',
                bg: '#22283a',
                mat: '#f08a3c'
            },
            bowling: {
                name: 'Pusat Sukan · Bowling',
                floor: '#3a2f4a',
                line: '#5b3fa0',
                wall: '#2b2240',
                band: '#8e6cc7',
                bg: '#140f1f',
                mat: '#8e6cc7'
            },
            takraw: {
                name: 'Pusat Sukan · Sepak Takraw',
                floor: '#b5482f',
                line: '#fffaf0',
                wall: '#fbeee0',
                band: '#e0473a',
                bg: '#2b1b16',
                mat: '#e0473a'
            },
            futsal: {
                name: 'Pusat Sukan · Futsal',
                floor: '#3a9a55',
                line: '#fffaf0',
                wall: '#dfe9f3',
                band: '#3d7fd1',
                bg: '#1b2433',
                mat: '#3d7fd1'
            },
        }[kind];
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = INFO.floor;
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = 'rgba(255,255,255,.04)';
            x.fillRect(0, 0, 64, 32);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = INFO.wall;
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = INFO.band;
            x.fillRect(0, 96, 64, 32);
            x.fillStyle = 'rgba(255,255,255,.3)';
            x.fillRect(0, 92, 64, 4);
        }
        , [6, 1]);
        // several courts side by side so a full hall can all play at once (badminton & pickleball 4 courts, futsal 3 goals, bowling 5 lanes)
        const big = kind !== 'bowling'
          , HX = big ? 14 : 8
          , BACK = kind === 'badminton' || kind === 'pickleball' || kind === 'takraw' ? -17.15 : -6.15;
        const R = room({
            floorTex,
            wallTex,
            bg: INFO.bg,
            matColor: INFO.mat,
            hx: HX,
            back: BACK
        });
        const {scene, colliders} = R;
        const line = (w, d, x, z) => {
            const m = U.mesh(new THREE.BoxGeometry(w,0.02,d), U.M(INFO.line), x, 0.015, z, scene);
            m.castShadow = false;
        }
        ;
        const banner = (text, bg, fg, x, y, z, w=4, h=0.8) => {
            const t = canvasTex(512, Math.round(512 * h / w), (c, cw, ch) => {
                c.fillStyle = bg;
                c.fillRect(0, 0, cw, ch);
                c.fillStyle = fg;
                c.font = `700 ${Math.round(ch * 0.55)}px Fredoka, sans-serif`;
                c.textAlign = 'center';
                c.textBaseline = 'middle';
                c.fillText(text, cw / 2, ch / 2 + 3);
            }
            );
            const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({
                map: t
            }));
            m.position.set(x, y, z);
            scene.add(m);
            return m;
        }
        ;
        const npcs = [];
        const spots = [];
        let court = null;
        const courts = []
          , futsals = [];
        if (kind === 'badminton' || kind === 'pickleball' || kind === 'takraw')
            for (const [cx,cz] of [[-7, -0.6], [7, -0.6], [-7, -11.6], [7, -11.6]]) {
                const pb = kind === 'pickleball'
                  , tk = kind === 'takraw';
                // court outline (net runs front-to-back along x = 0)
                const cw = pb ? 5.4 : 6
                  , cd = pb ? 9 : 9.6;
                const C = {
                    cw,
                    cd,
                    cz,
                    cx,
                    idx: courts.length,
                    netH: pb ? 0.95 : 1.55
                };
                courts.push(C);
                if (!court)
                    court = C;
                line(cw * 2, 0.08, cx, cz - cd / 2);
                line(cw * 2, 0.08, cx, cz + cd / 2);
                line(0.08, cd, cx - cw, cz);
                line(0.08, cd, cx + cw, cz);
                line(0.08, cd, cx, cz);
                if (pb) {
                    line(0.08, cd, cx - 1.8, cz);
                    line(0.08, cd, cx + 1.8, cz);
                    const k = U.mesh(new THREE.BoxGeometry(3.6,0.01,cd), U.M('#3b7fbf'), cx, 0.008, cz, scene);
                    k.castShadow = false;
                } else if (tk) {
                    for (const sx of [-1, 1]) {
                        const ring = new THREE.Mesh(new THREE.RingGeometry(0.28,0.34,24),U.M(INFO.line));
                        ring.rotation.x = -Math.PI / 2;
                        ring.position.set(cx + sx * cw * 0.55, 0.016, cz);
                        scene.add(ring);
                        const q = new THREE.Mesh(new THREE.RingGeometry(0.86,0.92,20,1,0,Math.PI),U.M(INFO.line));
                        q.rotation.x = -Math.PI / 2;
                        q.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
                        q.position.set(cx, 0.016, cz);
                        scene.add(q);
                    }
                } // takraw: service circles + the quarter circles at the net
                else {
                    line(0.08, cd, cx - 2, cz);
                    line(0.08, cd, cx + 2, cz);
                    line(cw * 2, 0.06, cx, cz);
                }
                // net + posts
                for (const z of [cz - cd / 2 - 0.3, cz + cd / 2 + 0.3])
                    U.mesh(U.cylGeo(0.05, 0.05, 1.6, 8), U.M('#c9ced6'), cx, 0.8, z, scene);
                const netTex = canvasTex(64, 32, (c) => {
                    c.fillStyle = 'rgba(0,0,0,0)';
                    c.clearRect(0, 0, 64, 32);
                    c.strokeStyle = 'rgba(255,255,255,.8)';
                    for (let i = 0; i < 64; i += 6) {
                        c.beginPath();
                        c.moveTo(i, 0);
                        c.lineTo(i, 32);
                        c.stroke();
                    }
                    for (let j = 0; j < 32; j += 6) {
                        c.beginPath();
                        c.moveTo(0, j);
                        c.lineTo(64, j);
                        c.stroke();
                    }
                }
                , [8, 1]);
                const net = new THREE.Mesh(new THREE.PlaneGeometry(cd + 0.6,pb ? 0.9 : 0.75),new THREE.MeshBasicMaterial({
                    map: netTex,
                    transparent: true,
                    side: THREE.DoubleSide
                }));
                net.rotation.y = Math.PI / 2;
                net.position.set(cx, pb ? 0.55 : 1.15, cz);
                scene.add(net);
                U.mesh(new THREE.BoxGeometry(0.04,0.06,cd + 0.6), U.M('#fffaf0'), cx, pb ? 1.0 : 1.52, cz, scene);
                colliders.push({
                    type: 'box',
                    minX: cx - 0.15,
                    maxX: cx + 0.15,
                    minZ: cz - cd / 2 - 0.4,
                    maxZ: cz + cd / 2 + 0.4
                });
                C.coach = npc(scene, tk ? {
                    skin: 4,
                    hairStyle: 1,
                    shirt: 0,
                    shirtStyle: 0,
                    pants: 1,
                    headwear: 0,
                    facialHair: 1
                } : pb ? {
                    skin: 1,
                    hairStyle: 3,
                    hairColor: 6,
                    shirt: 4,
                    shirtStyle: 0,
                    pants: 2,
                    glasses: 1,
                    headwear: 2
                } : {
                    skin: 2,
                    hairStyle: 0,
                    shirt: 1,
                    shirtStyle: 0,
                    pants: 0,
                    headwear: 0
                }, cx - 3, cz, Math.PI / 2);
                C.coachHome = {
                    x: cx - 3,
                    z: cz,
                    yaw: Math.PI / 2
                };
                npcs.push(C.coach);
                // every court has its own coach to play against
                U.signMesh('GELANGGANG ' + (C.idx + 1), INFO.band, '#fffaf0', 2.2, 0.5, scene, cx, 0.3, cz + cd / 2 + 0.7);
                spots.push({
                    id: 'play:' + kind,
                    x: cx + 3.2,
                    z: cz + 1.2,
                    r: 1.6,
                    label: `Gelanggang ${C.idx + 1}: play ${tk ? 'sepak takraw' : pb ? 'pickleball' : 'badminton'} · RM 5`
                });
            }
        if (kind === 'badminton' || kind === 'pickleball' || kind === 'takraw')
            banner(kind === 'takraw' ? 'SEPAK TAKRAW · TENDANG!' : kind === 'pickleball' ? 'PICKLEBALL · DINK DINK!' : 'BADMINTON · JAGUH NEGARA', INFO.band, '#fffaf0', 0, 3.5, BACK + 0.17, 6, 0.9);
        const pinRacks = [];
        let futsalBall = null;
        if (kind === 'bowling') {
            for (let i = -2; i <= 2; i++) {
                const lx = i * 2.6;
                U.mesh(new THREE.BoxGeometry(1.6,0.06,9.5), U.M('#d9a86a'), lx, 0.03, -1, scene).castShadow = false;
                for (const s of [-1, 1])
                    U.mesh(new THREE.BoxGeometry(0.3,0.05,9.5), U.M('#2b2230'), lx + s * 0.95, 0.025, -1, scene).castShadow = false;
                // ten pins in the real triangle (head pin nearest), each its own group so a roll can knock them down
                const rack = [];
                for (let row = 0; row < 4; row++)
                    for (let k = 0; k <= row; k++) {
                        const g = new THREE.Group();
                        g.position.set(lx + (k - row / 2) * 0.22, 0, -4.5 - row * 0.25);
                        scene.add(g);
                        U.mesh(U.cylGeo(0.045, 0.075, 0.3, 10), U.M('#fffaf0'), 0, 0.16, 0, g);
                        U.mesh(U.sphereGeo(0.055, 8), U.M('#fffaf0'), 0, 0.36, 0, g);
                        U.mesh(U.cylGeo(0.05, 0.05, 0.035, 10), U.M('#e0473a'), 0, 0.31, 0, g);
                        g.userData.home = g.position.clone();
                        rack.push(g);
                    }
                pinRacks.push(rack);
                // score screen
                const sc = canvasTex(256, 128, (c, w, h) => {
                    c.fillStyle = '#101418';
                    c.fillRect(0, 0, w, h);
                    c.fillStyle = ['#ffd34d', '#7fd3e6', '#f2a0b5', '#9be37a', '#f08a3c'][i + 2];
                    c.font = '700 40px Fredoka, sans-serif';
                    c.textAlign = 'center';
                    c.fillText(`LANE ${i + 3}`, w / 2, 56);
                    c.font = '600 26px Nunito, sans-serif';
                    c.fillText(['X 9 / 7', '8 1 X', 'X X 6', '9 / 9 -', '7 2 X'][i + 2], w / 2, 100);
                }
                );
                const sm = new THREE.Mesh(new THREE.PlaneGeometry(1.6,0.8),new THREE.MeshBasicMaterial({
                    map: sc
                }));
                sm.position.set(lx, 3.4, -5.98);
                scene.add(sm);
            }
            // ball return + rack + neon
            U.mesh(U.roundedBox(1.2, 0.6, 0.8, 0.2), U.M('#3a3f4b'), 1.3, 0.3, 4.4, scene);
            colliders.push({
                type: 'box',
                minX: 0.6,
                maxX: 2,
                minZ: 3.9,
                maxZ: 4.9
            });
            [['#5b3fa0', -0.2], ['#e0473a', 0.1], ['#3d7fd1', 0.4]].forEach( ([c,dx]) => U.mesh(U.sphereGeo(0.17, 10), U.M(c), 1.3 + dx, 0.75, 4.4, scene));
            banner('BOWLING · STRIKE LAH!', '#2b2240', '#ff7ad9', 0, 4.1, -5.97, 6, 0.6);
            npcs.push(npc(scene, MGC.randomAppearance(U.seeded(91)), -7.2, 4.6, Math.PI * 0.75));
            // (a watcher in the corner, off the lanes)
            for (let i = 0; i < 5; i++)
                spots.push({
                    id: 'play:bowling',
                    x: (i - 2) * 2.6,
                    z: 3.6,
                    r: 1.1,
                    label: `Lane ${i + 1}: bowl 5 frames · RM 5`
                });
            // every lane has its own spot
        }
        if (kind === 'futsal')
            for (const fx of [-9.3, 0, 9.3]) {
                // three goals side by side, each with its own keeper & ball
                line(8.6, 0.08, fx, -5.4);
                line(8.6, 0.08, fx, 4.9);
                line(0.08, 10.3, fx - 4.3, -0.25);
                line(0.08, 10.3, fx + 4.3, -0.25);
                line(8.6, 0.08, fx, -0.25);
                const ring = new THREE.Mesh(new THREE.RingGeometry(1.45,1.55,32),U.M(INFO.line));
                ring.rotation.x = -Math.PI / 2;
                ring.position.set(fx, 0.016, -0.25);
                scene.add(ring);
                const arc = new THREE.Mesh(new THREE.RingGeometry(2.9,3.0,32,1,0,Math.PI),U.M(INFO.line));
                arc.rotation.x = -Math.PI / 2;
                arc.rotation.z = Math.PI;
                arc.position.set(fx, 0.016, -5.4);
                scene.add(arc);
                // goal at the back wall
                const post = U.M('#fffaf0');
                for (const sx of [-1.5, 1.5])
                    U.mesh(U.cylGeo(0.07, 0.07, 2, 8), post, fx + sx, 1, -5.4, scene);
                U.mesh(U.cylGeo(0.07, 0.07, 3.1, 8), post, fx, 2, -5.4, scene).rotation.z = Math.PI / 2;
                const netTex = canvasTex(64, 64, (c) => {
                    c.clearRect(0, 0, 64, 64);
                    c.strokeStyle = 'rgba(255,255,255,.7)';
                    for (let i = 0; i < 64; i += 8) {
                        c.beginPath();
                        c.moveTo(i, 0);
                        c.lineTo(i, 64);
                        c.moveTo(0, i);
                        c.lineTo(64, i);
                        c.stroke();
                    }
                }
                , [3, 2]);
                const net = new THREE.Mesh(new THREE.PlaneGeometry(3,2),new THREE.MeshBasicMaterial({
                    map: netTex,
                    transparent: true
                }));
                net.position.set(fx, 1, -5.8);
                scene.add(net);
                colliders.push({
                    type: 'box',
                    minX: fx - 1.6,
                    maxX: fx + 1.6,
                    minZ: -6,
                    maxZ: -5.3
                });
                const ball = U.mesh(U.sphereGeo(0.22, 14), U.M('#fffaf0'), fx, 0.22, -2.4, scene);
                if (!futsalBall)
                    futsalBall = ball;
                U.mesh(U.sphereGeo(0.07, 8), U.M('#2c2620'), 0, 0.22, 0.2, ball).scale.set(1, 1, 0.3);
                // a patch so you can see it spin
                const keeper = npc(scene, Object.assign({
                    skin: 5,
                    hairStyle: 1,
                    shirt: 4,
                    shirtStyle: 0,
                    pants: 1
                }, futsals.length ? {
                    skin: futsals.length * 2,
                    shirt: 4 + futsals.length
                } : {}), fx, -4.9, 0);
                npcs.push(keeper);
                futsals.push({
                    idx: futsals.length,
                    cx: fx,
                    ball,
                    keeper,
                    keeperHome: {
                        x: fx,
                        z: -4.9,
                        yaw: 0
                    },
                    goalZ: -5.4,
                    spot: {
                        x: fx,
                        z: -2.4
                    }
                });
                spots.push({
                    id: 'play:futsal',
                    x: fx,
                    z: -1.2,
                    r: 1.5,
                    label: `Gol ${futsals.length}: take 5 penalties · RM 5`
                });
            }
        if (kind === 'futsal')
            banner('FUTSAL · GOL! GOL! GOL!', INFO.band, '#ffd34d', 4.5, 3.6, -5.98, 4, 0.7);
        // benches with spectators along the left wall
        const bxB = big ? -(HX - 0.8) : -7.2
          , bzB = big ? 5.4 : 1.5;
        if (big) {
            U.mesh(U.roundedBox(4, 0.45, 0.6, 0.08), U.M('#8a5a35'), bxB + 2.4, 0.25, bzB, scene);
            colliders.push({
                type: 'box',
                minX: bxB + 0.4,
                maxX: bxB + 4.4,
                minZ: bzB - 0.4,
                maxZ: bzB + 0.4
            });
        } else {
            U.mesh(U.roundedBox(0.6, 0.45, 4, 0.08), U.M('#8a5a35'), -7.2, 0.25, 1.5, scene);
            colliders.push({
                type: 'box',
                minX: -7.6,
                maxX: -6.8,
                minZ: -0.5,
                maxZ: 3.5
            });
        }
        const fan = npc(scene, MGC.randomAppearance(U.seeded(kind.length * 7)), big ? bxB + 2.4 : -7.2, big ? bzB : 2.2, big ? Math.PI : Math.PI / 2);
        fan.group.position.y = 0.05;
        if (big)
            fan.group.visible = false;
        // (in the big halls the bench is in front of the camera: no fan blocking the view)
        npcs.push(fan);
        return {
            kind,
            name: INFO.name,
            scene,
            resolve: resolver(colliders, scene, HX - 0.5),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots,
            court,
            courts,
            coach: court ? court.coach : null,
            sport: kind,
            coachHome: court ? court.coachHome : null,
            lanes: kind === 'bowling' ? {
                xs: [-5.2, -2.6, 0, 2.6, 5.2],
                pins: pinRacks,
                foulZ: 3.0,
                pinZ: -4.5
            } : null,
            futsal: kind === 'futsal' ? futsals[0] : null,
            futsals,
            update(dt, t) {
                npcs.forEach( (n, i) => {
                    if (n.rally)
                        return;
                    n.animate(dt, 0, false);
                    n.head.rotation.y = Math.sin(t * (0.6 + i * 0.3)) * 0.5;
                }
                );
            },
            // the coach is driven by the rally while you play
        };
    }

    // ---------------- Bengkel Ah Seng: car lift, tool wall, tyres, office counter ----------------
    function bengkel() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#9aa0a8';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = 'rgba(0,0,0,.08)';
            x.fillRect(0, 0, 64, 2);
            x.fillRect(0, 0, 2, 64);
            x.fillStyle = 'rgba(30,30,40,.25)';
            x.beginPath();
            x.ellipse(40, 40, 10, 6, 0.4, 0, 7);
            x.fill();
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#f2c14e';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#2c2620';
            for (let i = 0; i < 8; i++) {
                x.save();
                x.translate(i * 16 - 8, 104);
                x.rotate(-0.6);
                x.fillRect(0, 0, 8, 40);
                x.restore();
            }
            x.fillStyle = '#e9e2d0';
            x.fillRect(0, 0, 64, 6);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#1f1b14',
            matColor: '#2c2620'
        });
        const {scene, colliders} = R;
        const steel = U.M('#7a8494')
          , red = U.M('#d6312a')
          , dark = U.M('#2b2f36')
          , yellow = U.M('#ffd34d');
        // two-post car lift with a Myvvi-shaped customer car raised up
        for (const sx of [-5.6, -1.6]) {
            U.mesh(new THREE.BoxGeometry(0.4,3.4,0.4), U.M('#3d7fd1'), sx, 1.7, -3.2, scene).userData.noOcclude = true;
            colliders.push({
                type: 'circle',
                x: sx,
                z: -3.2,
                r: 0.4
            });
        }
        for (const sz of [-4.2, -2.2])
            U.mesh(new THREE.BoxGeometry(4.4,0.12,0.25), steel, -3.6, 1.45, sz, scene).userData.noOcclude = true;
        // the lift posts & arms: thin, never worth hiding (they vanished when you walked behind them)
        const lifted = MGC.makeCar(scene, '#7cc6e8', 'WQA 2468');
        lifted.place(-3.6, -3.2, Math.PI / 2);
        lifted.y = 1.5;
        lifted.sync(0);
        lifted.health = 55;
        lifted.sync(0.1);
        lifted.group.traverse(o => {
            o.userData.noOcclude = true;
        }
        );
        // the see-through-walls trick hid its body when you stood by the door
        // kapchai on a stand for bike jobs
        const bk = MGC.makeBike(scene, '#e0473a', 'WBK 77', {
            kit: 1,
            exhaust: 'bising'
        });
        bk.place(3.2, -4.3, Math.PI / 2);
        bk.sync(0);
        colliders.push({
            type: 'box',
            minX: 2.2,
            maxX: 4.2,
            minZ: -4.9,
            maxZ: -3.7
        });
        // tool wall (pegboard) with spanners
        const peg = canvasTex(256, 128, (x, w, h) => {
            x.fillStyle = '#c9a26a';
            x.fillRect(0, 0, w, h);
            x.fillStyle = 'rgba(0,0,0,.25)';
            for (let i = 8; i < w; i += 16)
                for (let j = 8; j < h; j += 16) {
                    x.beginPath();
                    x.arc(i, j, 2, 0, 7);
                    x.fill();
                }
            x.strokeStyle = '#7a8494';
            x.lineWidth = 6;
            x.lineCap = 'round';
            for (let i = 0; i < 9; i++) {
                x.beginPath();
                x.moveTo(24 + i * 26, 20);
                x.lineTo(24 + i * 26, 60 + (i % 3) * 14);
                x.stroke();
            }
            x.fillStyle = '#d6312a';
            x.fillRect(30, 90, 60, 24);
            x.fillStyle = '#3d7fd1';
            x.fillRect(110, 92, 50, 20);
            x.fillStyle = '#2c2620';
            x.fillRect(180, 88, 50, 28);
        }
        );
        const pm = new THREE.Mesh(new THREE.PlaneGeometry(5,2.5),new THREE.MeshBasicMaterial({
            map: peg
        }));
        pm.position.set(3.4, 2.4, -5.98);
        scene.add(pm);
        // workbench, red toolbox, tyre stack, oil drums, compressor
        U.mesh(U.roundedBox(3, 1, 1, 0.06), U.M('#8a5a35'), 3.4, 0.5, -5.3, scene);
        colliders.push({
            type: 'box',
            minX: 1.9,
            maxX: 4.9,
            minZ: -5.9,
            maxZ: -4.8
        });
        U.mesh(U.roundedBox(1, 1.2, 0.7, 0.06), red, 7.2, 0.6, -3, scene);
        for (let k = 0; k < 4; k++)
            U.mesh(new THREE.BoxGeometry(1.02,0.03,0.72), dark, 7.2, 0.3 + k * 0.25, -3, scene);
        colliders.push({
            type: 'box',
            minX: 6.7,
            maxX: 7.7,
            minZ: -3.4,
            maxZ: -2.6
        });
        for (let k = 0; k < 4; k++)
            U.mesh(new THREE.TorusGeometry(0.45,0.2,8,16), dark, -7.1, 0.2 + k * 0.4, 0.5, scene).rotation.x = Math.PI / 2;
        colliders.push({
            type: 'circle',
            x: -7.1,
            z: 0.5,
            r: 0.7
        });
        for (const [dx,c] of [[-7.2, '#3d7fd1'], [-6.4, '#3fa66a']]) {
            U.mesh(U.cylGeo(0.35, 0.35, 1, 14), U.M(c), dx, 0.5, 2.6, scene);
            colliders.push({
                type: 'circle',
                x: dx,
                z: 2.6,
                r: 0.4
            });
        }
        const compressor = U.mesh(U.cylGeo(0.3, 0.3, 0.9, 12), red, 7.1, 0.45, 1.6, scene);
        compressor.rotation.z = Math.PI / 2;
        solid(colliders, compressor);
        // office counter with a cash register and a calendar
        U.mesh(U.roundedBox(3.2, 1.1, 0.9, 0.08), U.M('#e9e2d0'), 5.6, 0.55, 0.6, scene);
        U.mesh(U.roundedBox(3.3, 0.1, 1.0, 0.04), yellow, 5.6, 1.12, 0.6, scene);
        U.mesh(U.roundedBox(0.5, 0.35, 0.4, 0.05), dark, 5.0, 1.35, 0.6, scene);
        colliders.push({
            type: 'box',
            minX: 4.0,
            maxX: 7.2,
            minZ: 0.15,
            maxZ: 1.05
        });
        const sign = canvasTex(512, 160, (x, w, h) => {
            x.fillStyle = '#2c2620';
            x.fillRect(0, 0, w, h);
            x.fillStyle = '#ffd34d';
            x.font = '700 58px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('BENGKEL AH SENG', w / 2, 62);
            x.font = '600 28px Nunito, sans-serif';
            x.fillStyle = '#fffaf0';
            x.fillText('Tow 24 jam · 1300-88-2020', w / 2, 120);
        }
        );
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(4,1.25),new THREE.MeshBasicMaterial({
            map: sign
        }));
        sm.position.set(-3.6, 3.7, -5.97);
        scene.add(sm);
        const ahSeng = npc(scene, {
            skin: 1,
            hairStyle: 4,
            shirt: 0,
            shirtStyle: 0,
            pants: 3,
            facialHair: 1,
            headwear: 2,
            glasses: 0,
            mouth: 1
        }, 5.6, -0.4, 0);
        const helper = npc(scene, {
            skin: 5,
            hairStyle: 1,
            shirt: 3,
            shirtStyle: 3,
            pants: 1
        }, -3.6, -1.4, Math.PI);
        return {
            kind: 'bengkel',
            name: 'Bengkel Ah Seng',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            lifted,
            // the customer car on the lift (the part-timer lowers it to work on a wheel)
            helper,
            spots: [{
                id: 'repair',
                x: 5.6,
                z: 1.9,
                r: 1.5,
                label: 'Ah Seng: repair your vehicles · or ask for part-time work 💼'
            }, {
                id: 'modCar',
                x: -3.6,
                z: -0.6,
                r: 1.6,
                label: 'Customise the Myvvi'
            }, {
                id: 'modBike',
                x: 3.2,
                z: -2.9,
                r: 1.4,
                label: 'Customise your kapchai'
            }, ],
            update(dt, t) {
                ahSeng.animate(dt, 0, false);
                ahSeng.head.rotation.y = Math.sin(t * 0.7) * 0.5;
                helper.animate(dt, 0, false);
                if (Math.floor(t * 1.3) % 3 === 0)
                    helper.attack();
            },
        };
    }

    // ---------------- Klinik Dr. Lim ----------------
    function klinik() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#eef3f2';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = '#dfe8e6';
            x.fillRect(0, 0, 32, 32);
            x.fillRect(32, 32, 32, 32);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#ffffff';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#bfe3cf';
            x.fillRect(0, 84, 64, 44);
            x.fillStyle = '#1d7a46';
            x.fillRect(0, 80, 64, 4);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#16261f',
            matColor: '#1d7a46'
        });
        const {scene, colliders} = R;
        const white = U.M('#ffffff')
          , green = U.M('#1d7a46')
          , steel = U.M('#c9ced6');
        // reception + pharmacy shelf
        U.mesh(U.roundedBox(4, 1.1, 1, 0.08), white, 4.6, 0.55, -3.6, scene);
        U.mesh(U.roundedBox(4.1, 0.1, 1.1, 0.04), green, 4.6, 1.12, -3.6, scene);
        colliders.push({
            type: 'box',
            minX: 2.5,
            maxX: 6.7,
            minZ: -4.2,
            maxZ: -3.0
        });
        solid(colliders, U.mesh(U.roundedBox(4, 2.4, 0.4, 0.05), U.M('#e9eef3'), 4.6, 1.5, -5.7, scene));
        for (let r = 0; r < 3; r++)
            for (let i = 0; i < 9; i++)
                U.mesh(U.roundedBox(0.3, 0.32, 0.25, 0.04), U.M(['#e0473a', '#3d7fd1', '#ffffff', '#ffd34d', '#3fa66a'][(i + r) % 5]), 2.9 + i * 0.42, 0.75 + r * 0.7, -5.45, scene);
        U.mesh(U.roundedBox(0.5, 0.35, 0.3, 0.05), U.M('#e0473a'), 5.6, 1.35, -3.6, scene);
        // first aid box on the counter
        U.mesh(new THREE.BoxGeometry(0.3,0.08,0.31), white, 5.6, 1.4, -3.6, scene);
        U.mesh(new THREE.BoxGeometry(0.08,0.26,0.31), white, 5.6, 1.4, -3.6, scene);
        colliders.push({
            type: 'box',
            minX: 2.6,
            maxX: 6.6,
            minZ: -5.9,
            maxZ: -5.3
        });
        // doctor's desk + bed with curtain
        U.mesh(U.roundedBox(2.4, 0.9, 1.1, 0.06), U.M('#c9a675'), -2.4, 0.45, -3.6, scene);
        colliders.push({
            type: 'box',
            minX: -3.7,
            maxX: -1.1,
            minZ: -4.2,
            maxZ: -3.0
        });
        U.mesh(U.roundedBox(0.7, 0.45, 0.06, 0.03), U.M('#1b1f2a'), -2.8, 1.2, -3.8, scene);
        U.mesh(U.roundedBox(1.0, 0.5, 2.2, 0.08), white, -6.6, 0.55, -3.8, scene);
        U.mesh(U.roundedBox(0.9, 0.16, 0.5, 0.06), U.M('#bfe3cf'), -6.6, 0.88, -4.6, scene);
        colliders.push({
            type: 'box',
            minX: -7.2,
            maxX: -6.0,
            minZ: -5.0,
            maxZ: -2.6
        });
        const cur = U.mesh(new THREE.BoxGeometry(0.05,2.2,2.6), U.M('#9fd3c7'), -5.6, 1.4, -3.8, scene);
        solid(colliders, cur);
        U.mesh(U.cylGeo(0.03, 0.03, 2.6, 6), steel, -5.6, 2.55, -3.8, scene).rotation.x = Math.PI / 2;
        // waiting chairs + water dispenser + poster
        for (let i = 0; i < 4; i++) {
            U.mesh(U.roundedBox(0.7, 0.12, 0.6, 0.05), U.M('#3d7fd1'), -6 + i * 0.85, 0.48, 2.6, scene);
            U.mesh(U.roundedBox(0.7, 0.6, 0.1, 0.05), U.M('#3d7fd1'), -6 + i * 0.85, 0.8, 2.9, scene);
        }
        colliders.push({
            type: 'box',
            minX: -6.5,
            maxX: -2.8,
            minZ: 2.2,
            maxZ: 3.1
        });
        U.mesh(U.cylGeo(0.25, 0.25, 1.2, 12), white, 7.2, 0.6, 2.4, scene);
        U.mesh(U.cylGeo(0.22, 0.22, 0.5, 12), U.M('#9cc9dd'), 7.2, 1.45, 2.4, scene);
        colliders.push({
            type: 'circle',
            x: 7.2,
            z: 2.4,
            r: 0.35
        });
        const poster = canvasTex(256, 320, (x, w, h) => {
            x.fillStyle = '#fffaf0';
            x.fillRect(0, 0, w, h);
            x.fillStyle = '#1d7a46';
            x.fillRect(0, 0, w, 70);
            x.fillStyle = '#fff';
            x.font = '700 34px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.fillText('BASUH TANGAN', w / 2, 46);
            x.fillStyle = '#3d7fd1';
            for (let i = 0; i < 3; i++) {
                x.beginPath();
                x.arc(70 + i * 58, 150, 22, 0, 7);
                x.fill();
            }
            x.fillStyle = '#3d3326';
            x.font = '600 22px Nunito, sans-serif';
            x.fillText('20 saat · 20 seconds', w / 2, 240);
            x.fillText('Sihat selalu!', w / 2, 280);
        }
        );
        const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.2,1.5),new THREE.MeshBasicMaterial({
            map: poster
        }));
        pm.position.set(0.6, 2.4, -5.98);
        scene.add(pm);
        const sign = canvasTex(512, 128, (x, w, h) => {
            x.fillStyle = '#ffffff';
            x.fillRect(0, 0, w, h);
            x.fillStyle = '#d6312a';
            x.fillRect(24, 34, 60, 20);
            x.fillRect(44, 14, 20, 60);
            x.fillStyle = '#1d7a46';
            x.font = '700 54px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('KLINIK DR. LIM', w / 2 + 30, h / 2 + 2);
        }
        );
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(3.6,0.9),new THREE.MeshBasicMaterial({
            map: sign
        }));
        sm.position.set(-2.4, 3.7, -5.97);
        scene.add(sm);
        const doctor = npc(scene, {
            skin: 1,
            hairStyle: 0,
            hairColor: 6,
            shirt: 0,
            shirtStyle: 3,
            pants: 0,
            glasses: 1,
            gender: 0
        }, -2.4, -4.6, 0);
        const nurse = npc(scene, {
            skin: 3,
            hairStyle: 3,
            shirt: 0,
            shirtStyle: 4,
            pants: 0,
            headwear: 5,
            gender: 1
        }, 4.6, -4.5, 0);
        const pts = npc(scene, MGC.randomAppearance(U.seeded(303)), -5.15, 2.4, Math.PI);
        pts.group.position.y = 0.1;
        return {
            kind: 'klinik',
            name: 'Klinik Dr. Lim',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots: [{
                id: 'doctor',
                x: -2.4,
                z: -2.2,
                r: 1.5,
                label: 'See Dr. Lim (treat wounds & bleeding)'
            }, {
                id: 'pharmacy',
                x: 4.6,
                z: -2.2,
                r: 1.6,
                label: 'Pharmacy counter: buy a first aid kit'
            }, ],
            update(dt, t) {
                doctor.animate(dt, 0, false);
                doctor.head.rotation.y = Math.sin(t * 0.6) * 0.4;
                nurse.animate(dt, 0, false);
                pts.animate(dt, 0, false);
            },
        };
    }

    // ---------------- Kopitiam, nasi kandar, bak kut teh, kuih stall and drink bars ----------------
    // Every eatery: themed floor/walls, counter with its own food, menu board, staff behind the counter, regulars sitting at tables.
    const EAT_STYLE = {
        kopitiam: {
            floor: (x) => {
                for (let i = 0; i < 8; i++)
                    for (let j = 0; j < 8; j++) {
                        x.fillStyle = (i + j) % 2 ? '#2c2620' : '#f4efe6';
                        x.fillRect(i * 8, j * 8, 8, 8);
                    }
            }
            ,
            wall: ['#f4e3c1', '#2f7d4f', '#ffffff'],
            bg: '#1d2a22',
            mat: '#2f7d4f',
            board: ['#203a2c', '#f2d9a6'],
            sign: 'KOPITIAM',
            table: 'marble',
            chair: '#5a3a22',
            staff: {
                skin: 1,
                hairStyle: 0,
                hairColor: 5,
                shirt: 0,
                shirtStyle: 0,
                pants: 3,
                glasses: 1
            }
        },
        kandar: {
            floor: (x) => {
                x.fillStyle = '#d9d4c7';
                x.fillRect(0, 0, 64, 64);
                for (let i = 0; i < 40; i++) {
                    x.fillStyle = ['#b8b0a0', '#efe9dc', '#9a9284'][i % 3];
                    x.fillRect((i * 37) % 64, (i * 23) % 64, 3, 3);
                }
            }
            ,
            wall: ['#ffffff', '#3d7fd1', '#e9eef3'],
            bg: '#1b2235',
            mat: '#b8860b',
            board: ['#b8860b', '#ffffff'],
            sign: 'NASI KANDAR',
            table: 'steel',
            chair: '#e0473a',
            staff: {
                skin: 4,
                hairStyle: 0,
                hairColor: 0,
                shirt: 0,
                shirtStyle: 3,
                pants: 0,
                headwear: 1,
                facialHair: 1
            }
        },
        bkt: {
            floor: (x) => {
                x.fillStyle = '#9e5a3a';
                x.fillRect(0, 0, 64, 64);
                x.fillStyle = '#8a4a2e';
                x.fillRect(0, 0, 32, 32);
                x.fillRect(32, 32, 32, 32);
            }
            ,
            wall: ['#f6e8cc', '#b03a2e', '#f5c542'],
            bg: '#2a1612',
            mat: '#b03a2e',
            board: ['#b03a2e', '#f5c542'],
            sign: 'BAK KUT TEH',
            table: 'fold',
            chair: '#e0473a',
            staff: {
                skin: 0,
                hairStyle: 4,
                hairColor: 0,
                shirt: 6,
                shirtStyle: 0,
                pants: 1,
                gender: 1
            }
        },
        kuih: {
            floor: (x) => {
                x.fillStyle = '#f6e8cc';
                x.fillRect(0, 0, 64, 64);
                x.fillStyle = '#efdcb8';
                x.fillRect(0, 0, 32, 32);
                x.fillRect(32, 32, 32, 32);
            }
            ,
            wall: ['#fff3f6', '#d0688a', '#ffffff'],
            bg: '#2a1a22',
            mat: '#d0688a',
            board: ['#d0688a', '#ffffff'],
            sign: 'KUIH-MUIH',
            table: 'plastic',
            chair: '#3d7fd1',
            staff: {
                skin: 3,
                hairStyle: 3,
                shirt: 5,
                shirtStyle: 4,
                pants: 5,
                headwear: 5,
                gender: 1
            }
        },
        tealuv: {
            floor: (x) => {
                x.fillStyle = '#f4f1ec';
                x.fillRect(0, 0, 64, 64);
                x.fillStyle = '#e8e0f4';
                x.fillRect(0, 0, 32, 64);
            }
            ,
            wall: ['#ffffff', '#5f259f', '#c9b8f0'],
            bg: '#1d1430',
            mat: '#5f259f',
            board: ['#5f259f', '#ffffff'],
            sign: 'TEALUV',
            table: 'bar',
            chair: '#5f259f',
            staff: {
                skin: 2,
                hairStyle: 5,
                shirt: 7,
                shirtStyle: 0,
                pants: 1,
                headwear: 2,
                gender: 1
            }
        },
        boostz: {
            floor: (x) => {
                x.fillStyle = '#fff7e0';
                x.fillRect(0, 0, 64, 64);
                x.fillStyle = '#ffe9a8';
                x.fillRect(0, 0, 32, 32);
                x.fillRect(32, 32, 32, 32);
            }
            ,
            wall: ['#ffffff', '#e5007d', '#ffd200'],
            bg: '#2a1020',
            mat: '#e5007d',
            board: ['#e5007d', '#ffd200'],
            sign: 'BOOSTZ JUICE',
            table: 'bar',
            chair: '#ffd200',
            staff: {
                skin: 3,
                hairStyle: 1,
                shirt: 4,
                shirtStyle: 0,
                pants: 0,
                headwear: 3
            }
        },
        chagii: {
            floor: (x) => {
                x.fillStyle = '#e9dcc6';
                x.fillRect(0, 0, 64, 64);
                for (let i = 0; i < 4; i++) {
                    x.fillStyle = '#d8c6a8';
                    x.fillRect(0, i * 16, 64, 2);
                }
            }
            ,
            wall: ['#f6efe2', '#7a1f2b', '#f2d9a6'],
            bg: '#24120f',
            mat: '#7a1f2b',
            board: ['#7a1f2b', '#f2d9a6'],
            sign: 'CHAGII',
            table: 'wood',
            chair: '#7a1f2b',
            staff: {
                skin: 1,
                hairStyle: 3,
                shirt: 6,
                shirtStyle: 0,
                pants: 1,
                gender: 1
            }
        },
    };
    function eatery(type, title) {
        const st = EAT_STYLE[type] || EAT_STYLE.kopitiam
          , menu = MGC.MENUS[type] || MGC.MENUS.kopitiam;
        const floorTex = canvasTex(64, 64, st.floor, [10, 8]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = st.wall[0];
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = st.wall[1];
            x.fillRect(0, 78, 64, 50);
            x.fillStyle = st.wall[2];
            for (let i = 0; i < 8; i++)
                x.fillRect(i * 8, 80, 1, 48);
            x.fillRect(0, 76, 64, 3);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: st.bg,
            matColor: st.mat
        });
        const {scene, colliders} = R;
        const white = U.M('#fffaf0')
          , steel = U.M('#c9ced6')
          , wood = U.M('#8a5a35')
          , dark = U.M('#2c2620');
        // ---- counter along the back wall, with the shop's own food on it
        const cc = type === 'kandar' ? '#e9eef3' : type === 'bkt' ? '#6b2a1e' : ['tealuv', 'boostz', 'chagii'].includes(type) ? st.wall[1] : '#6b4428';
        U.mesh(U.roundedBox(8, 1.1, 1.1, 0.12), U.M(cc), -1.2, 0.55, -4.6, scene);
        U.mesh(U.roundedBox(8.1, 0.1, 1.2, 0.04), type === 'kandar' ? steel : white, -1.2, 1.12, -4.6, scene);
        colliders.push({
            type: 'box',
            minX: -5.3,
            maxX: 2.9,
            minZ: -5.3,
            maxZ: -3.95
        });
        if (type === 'kopitiam') {
            // glass cabinet with kaya toast and eggs, kettles and the coffee "sock"
            U.mesh(U.roundedBox(2.2, 0.7, 0.8, 0.05), new THREE.MeshToonMaterial({
                color: '#cfe8f5',
                gradientMap: U.grad,
                transparent: true,
                opacity: 0.55
            }), -3.6, 1.5, -4.6, scene);
            for (let i = 0; i < 4; i++) {
                U.mesh(U.roundedBox(0.36, 0.08, 0.26, 0.02), U.M('#e9b06a'), -4.3 + i * 0.45, 1.25, -4.6, scene);
                U.mesh(U.roundedBox(0.36, 0.03, 0.26, 0.01), U.M('#6fbf73'), -4.3 + i * 0.45, 1.3, -4.6, scene);
            }
            for (let i = 0; i < 6; i++)
                U.mesh(U.sphereGeo(0.07, 8), white, -3.0 + (i % 3) * 0.16, 1.22, -4.75 + Math.floor(i / 3) * 0.16, scene);
            for (const kx of [0.4, 1.2, 2.0]) {
                U.mesh(U.cylGeo(0.18, 0.22, 0.4, 12), steel, kx, 1.37, -4.7, scene);
                U.mesh(U.cylGeo(0.03, 0.03, 0.3, 6), steel, kx + 0.24, 1.45, -4.7, scene).rotation.z = 0.9;
            }
            U.mesh(U.cylGeo(0.12, 0.02, 0.35, 8), U.M('#c98a4a'), -0.6, 1.55, -4.7, scene);
        } else if (type === 'kandar') {
            // glass display of steel curry trays and a big tub of rice
            const cols = ['#8a4a1e', '#c0392b', '#e6b422', '#3f8a4a', '#a0522d', '#d35400', '#6b2a1e', '#f0c060'];
            for (let i = 0; i < 8; i++) {
                U.mesh(U.roundedBox(0.8, 0.12, 0.55, 0.03), steel, -4.6 + i * 0.9, 1.2, -4.6, scene);
                U.mesh(U.roundedBox(0.7, 0.04, 0.45, 0.02), U.M(cols[i]), -4.6 + i * 0.9, 1.27, -4.6, scene);
            }
            U.mesh(U.roundedBox(8, 0.06, 0.9, 0.03), new THREE.MeshToonMaterial({
                color: '#cfe8f5',
                gradientMap: U.grad,
                transparent: true,
                opacity: 0.45
            }), -1.2, 1.7, -4.4, scene).rotation.x = 0.5;
            U.mesh(U.cylGeo(0.5, 0.45, 0.5, 16), steel, 4.2, 1.35, -4.9, scene);
            U.mesh(U.sphereGeo(0.45, 12), white, 4.2, 1.5, -4.9, scene).scale.y = 0.4;
            // a short queue: "beratur!"
        } else if (type === 'bkt') {
            U.mesh(U.cylGeo(0.6, 0.5, 0.7, 16), dark, 1.6, 1.5, -4.7, scene);
            U.mesh(U.cylGeo(0.55, 0.55, 0.05, 16), U.M('#5a2a12'), 1.6, 1.84, -4.7, scene);
            for (let i = 0; i < 5; i++)
                U.mesh(U.cylGeo(0.2, 0.16, 0.22, 10), U.M('#4a2a1a'), -4.4 + i * 0.7, 1.28, -4.6, scene);
            for (const lx of [-5, -2, 1, 4]) {
                U.mesh(U.sphereGeo(0.32, 10), new THREE.MeshBasicMaterial({
                    color: '#e0302a'
                }), lx, 3.6, -1.5, scene);
                U.mesh(U.cylGeo(0.12, 0.12, 0.08, 8), U.M('#f5c542'), lx, 3.95, -1.5, scene);
            }
        } else if (type === 'kuih') {
            const kc = [['#3fa66a', '#ffffff'], ['#e0473a', '#f2a0b5'], ['#6b4428', '#f5c542'], ['#3d7fd1', '#ffffff'], ['#f08a3c', '#ffd34d']];
            for (let i = 0; i < 5; i++) {
                U.mesh(U.roundedBox(1.1, 0.06, 0.7, 0.03), U.M('#c9a26a'), -4.4 + i * 1.3, 1.2, -4.6, scene);
                for (let k = 0; k < 6; k++) {
                    U.mesh(U.roundedBox(0.2, 0.08, 0.2, 0.02), U.M(kc[i][0]), -4.75 + i * 1.3 + (k % 3) * 0.3, 1.27, -4.75 + Math.floor(k / 3) * 0.3, scene);
                    U.mesh(U.roundedBox(0.2, 0.05, 0.2, 0.02), U.M(kc[i][1]), -4.75 + i * 1.3 + (k % 3) * 0.3, 1.34, -4.75 + Math.floor(k / 3) * 0.3, scene);
                }
            }
        } else {
            // drink bar: cups lined up, sealing machine, fruit or tea tins
            for (let i = 0; i < 8; i++) {
                U.mesh(U.cylGeo(0.09, 0.07, 0.3, 10), new THREE.MeshToonMaterial({
                    color: ['#c98a4a', '#f2a0b5', '#ffd34d', '#6fbf73'][i % 4],
                    gradientMap: U.grad,
                    transparent: true,
                    opacity: 0.85
                }), -4.5 + i * 0.5, 1.32, -4.5, scene);
                U.mesh(U.sphereGeo(0.05, 6), dark, -4.5 + i * 0.5, 1.2, -4.5, scene);
            }
            U.mesh(U.roundedBox(0.6, 0.6, 0.5, 0.08), steel, 1.8, 1.45, -4.7, scene);
            for (let i = 0; i < 6; i++)
                U.mesh(U.cylGeo(0.14, 0.14, 0.3, 10), U.M(st.wall[i % 2 ? 2 : 1]), -4.6 + i * 0.5, 2.6, -5.85, scene);
            U.mesh(U.roundedBox(3.4, 0.08, 0.3, 0.03), white, -3.4, 2.43, -5.85, scene);
        }
        // ---- menu board + shop sign
        const board = canvasTex(512, 300, (x, w, h) => {
            x.fillStyle = st.board[0];
            x.fillRect(0, 0, w, h);
            x.strokeStyle = st.board[1];
            x.lineWidth = 6;
            x.strokeRect(8, 8, w - 16, h - 16);
            x.fillStyle = st.board[1];
            x.font = '700 32px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.fillText('MENU', w / 2, 46);
            x.font = '600 21px Nunito, sans-serif';
            menu.forEach( (m, i) => {
                x.textAlign = 'left';
                x.fillText(m.name, 28, 82 + i * 30);
                x.textAlign = 'right';
                x.fillText('RM ' + m.price.toFixed(2), w - 28, 82 + i * 30);
            }
            );
        }
        );
        const bm = new THREE.Mesh(new THREE.PlaneGeometry(3.6,2.1),new THREE.MeshBasicMaterial({
            map: board
        }));
        bm.position.set(4.6, 3.1, -5.98);
        scene.add(bm);
        const sg = canvasTex(640, 120, (x, w, h) => {
            x.fillStyle = st.board[0];
            x.fillRect(0, 0, w, h);
            x.fillStyle = st.board[1];
            x.font = '700 64px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText((title || st.sign).toUpperCase(), w / 2, h / 2 + 4);
        }
        );
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(5.2,1.0),new THREE.MeshBasicMaterial({
            map: sg
        }));
        sm.position.set(-1.6, 3.65, -5.98);
        scene.add(sm);
        // ceiling fans for the old-school places
        const fans = [];
        if (['kopitiam', 'kandar', 'bkt', 'kuih'].includes(type))
            for (const fx of [-3.5, 3.5]) {
                U.mesh(U.cylGeo(0.03, 0.03, 0.7, 6), white, fx, 4.25, 1.2, scene);
                const bl = new THREE.Group();
                bl.position.set(fx, 3.9, 1.2);
                scene.add(bl);
                fans.push(bl);
                for (let k = 0; k < 3; k++) {
                    const p = new THREE.Group();
                    p.rotation.y = k * 2.09;
                    bl.add(p);
                    U.mesh(U.roundedBox(1.1, 0.03, 0.2, 0.02), U.M(type === 'kopitiam' ? '#6b4428' : '#fffaf0'), 0.55, 0, 0, p);
                }
            }
        // old posters / calendar on the side wall (kopitiam & kandar)
        if (type === 'kopitiam' || type === 'kandar') {
            const pst = canvasTex(128, 180, (x, w, h) => {
                x.fillStyle = '#fffaf0';
                x.fillRect(0, 0, w, h);
                x.fillStyle = '#e0473a';
                x.fillRect(0, 0, w, 40);
                x.fillStyle = '#fff';
                x.font = '700 24px Fredoka, sans-serif';
                x.textAlign = 'center';
                x.fillText('2026', w / 2, 29);
                x.fillStyle = '#3d3326';
                x.font = '600 12px sans-serif';
                for (let r = 0; r < 5; r++)
                    for (let c = 0; c < 7; c++)
                        x.fillText(String(r * 7 + c + 1).slice(0, 2), 14 + c * 17, 64 + r * 22);
            }
            );
            const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.9,1.25),new THREE.MeshBasicMaterial({
                map: pst
            }));
            pm.rotation.y = Math.PI / 2;
            pm.position.set(-7.98, 2.6, -2.5);
            scene.add(pm);
        }
        // ---- tables and seats; some are taken by regulars
        const seatsAt = [];
        const tops = {
            marble: U.M('#f1f1ee'),
            steel,
            fold: U.M('#e9e2d0'),
            plastic: U.M('#ffffff'),
            bar: U.M(st.wall[1]),
            wood
        };
        const tableAt = (tx, tz) => {
            if (st.table === 'bar') {
                U.mesh(U.roundedBox(1.4, 0.07, 0.8, 0.03), tops.bar, tx, 1.05, tz, scene);
                U.mesh(U.cylGeo(0.06, 0.08, 1.05, 8), steel, tx, 0.52, tz, scene);
                for (const s2 of [-1, 1]) {
                    U.mesh(U.cylGeo(0.22, 0.22, 0.07, 12), U.M(st.chair), tx + s2 * 0.45, 0.72, tz + 0.75, scene);
                    U.mesh(U.cylGeo(0.03, 0.03, 0.7, 6), steel, tx + s2 * 0.45, 0.36, tz + 0.75, scene);
                    colliders.push({
                        type: 'circle',
                        x: tx + s2 * 0.45,
                        z: tz + 0.75,
                        r: 0.22
                    });
                    seatsAt.push([tx + s2 * 0.45, tz + 0.75, Math.PI, 0.3]);
                    seatsAt[seatsAt.length - 1].t = [tx, tz, 1.09];
                }
            } else {
                const round = st.table === 'marble' || st.table === 'plastic';
                if (round)
                    U.mesh(U.cylGeo(0.62, 0.62, 0.07, 18), tops[st.table], tx, 0.8, tz, scene);
                else
                    U.mesh(U.roundedBox(1.3, 0.07, 0.9, 0.03), tops[st.table], tx, 0.8, tz, scene);
                if (st.table === 'marble')
                    for (let v = 0; v < 3; v++) {
                        const vein = U.mesh(new THREE.BoxGeometry(0.8,0.005,0.02), U.M('#b8b8b4'), tx + (v - 1) * 0.15, 0.84, tz + (v - 1) * 0.2, scene);
                        vein.rotation.y = 0.6 + v * 0.4;
                    }
                U.mesh(U.cylGeo(0.06, 0.1, 0.8, 8), st.table === 'steel' ? steel : dark, tx, 0.4, tz, scene);
                for (const s2 of [-1, 1]) {
                    const cx2 = tx + s2 * 0.95;
                    U.mesh(U.roundedBox(0.45, 0.07, 0.45, 0.04), U.M(st.chair), cx2, 0.46, tz, scene);
                    for (const [lx,lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]])
                        U.mesh(U.cylGeo(0.025, 0.025, 0.46, 5), U.M(st.chair), cx2 + lx, 0.23, tz + lz, scene);
                    if (st.table === 'marble' || st.table === 'wood')
                        U.mesh(U.roundedBox(0.07, 0.5, 0.42, 0.03), U.M(st.chair), cx2 + s2 * 0.22, 0.72, tz, scene);
                    colliders.push({
                        type: 'circle',
                        x: cx2,
                        z: tz,
                        r: 0.3
                    });
                    seatsAt.push([cx2, tz, s2 > 0 ? -Math.PI / 2 : Math.PI / 2, 0]);
                    seatsAt[seatsAt.length - 1].t = [tx, tz, 0.84];
                }
                // something on each table
                if (type === 'bkt') {
                    U.mesh(U.cylGeo(0.2, 0.16, 0.2, 10), U.M('#4a2a1a'), tx, 0.93, tz, scene);
                    U.mesh(U.cylGeo(0.17, 0.17, 0.02, 10), U.M('#6b3a1e'), tx, 1.03, tz, scene);
                } else if (type === 'kopitiam') {
                    U.mesh(U.cylGeo(0.07, 0.05, 0.1, 10), white, tx - 0.2, 0.89, tz, scene);
                    U.mesh(U.cylGeo(0.12, 0.12, 0.015, 12), white, tx - 0.2, 0.84, tz, scene);
                    U.mesh(U.roundedBox(0.4, 0.01, 0.3, 0.01), U.M('#e9e2d0'), tx + 0.2, 0.84, tz + 0.1, scene);
                } else {
                    U.mesh(U.cylGeo(0.22, 0.2, 0.04, 12), white, tx, 0.85, tz, scene);
                }
            }
            colliders.push({
                type: 'circle',
                x: tx,
                z: tz,
                r: st.table === 'bar' ? 0.75 : 0.7
            });
        }
        ;
        const spots = st.table === 'bar' ? [[-5.2, -0.6], [-2.6, -0.6], [2.6, 1.6], [5.2, 1.6], [-5.2, 2.6]] : [[-5.0, -1.2], [-1.6, -1.2], [3.2, -1.2], [-5.0, 2.4], [3.2, 2.4]];
        spots.forEach( ([tx,tz]) => tableAt(tx, tz));
        const staff = npc(scene, Object.assign({
            eyes: 1,
            mouth: 0
        }, st.staff), -1.2, -5.5, 0);
        const rnd = U.seeded(type.length * 97 + (title || '').length);
        const sitters = [];
        seatsAt.forEach( ([x,z,yaw,dy], i) => {
            if (rnd() > 0.45)
                return;
            seatsAt[i].taken = true;
            const m = npc(scene, MGC.randomAppearance(rnd), x, z, yaw);
            m.pose('sit');
            m.group.position.y = dy;
            sitters.push(m);
        }
        );
        // nasi kandar: a queue at the counter
        const queue = type === 'kandar' ? [npc(scene, MGC.randomAppearance(U.seeded(31)), 3.4, -3.3, Math.PI), npc(scene, MGC.randomAppearance(U.seeded(37)), 3.4, -2.3, Math.PI)] : [];
        queue.forEach(m => m.group.rotation.y = 0);
        return {
            kind: 'eat_' + type,
            name: title || st.sign,
            menu,
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            seats: seatsAt.filter(q => !q.taken).map(q => ({
                x: q[0],
                z: q[1],
                yaw: q[2],
                y: q[3] + 0.05,
                table: {
                    x: q.t[0],
                    z: q.t[1],
                    y: q.t[2]
                },
                inside: true
            })),
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            shift: ['tealuv', 'boostz', 'chagii'].includes(type) ? 'barista' : 'wok',
            // ask the counter staff for part-time work
            spots: [{
                id: 'orderFast',
                x: -1.2,
                z: -3.2,
                r: 1.8,
                label: (type === 'kandar' ? 'Beratur & order nasi kandar' : 'Order at the counter') + ' · or ask for part-time work 💼'
            }],
            update(dt, t) {
                staff.animate(dt, 0, false);
                staff.head.rotation.y = Math.sin(t * 0.8) * 0.4;
                sitters.forEach( (m, i) => {
                    m.animate(dt, 0, false);
                    m.head.rotation.y = Math.sin(t * 0.5 + i) * 0.3;
                }
                );
                queue.forEach(m => m.animate(dt, 0, false));
                fans.forEach(f => (f.rotation.y += dt * 6));
            },
        };
    }

    // ---------------- Zooq Club (night club): LED dance floor, DJ stage with an LED wall, kinetic light ceiling, lasers, glowing bar, VIP booths ----------------
    function nightclub() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#16121e';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = '#1e1828';
            x.fillRect(0, 0, 32, 32);
            x.fillRect(32, 32, 32, 32);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#120d1a';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#ff4fd8';
            x.fillRect(0, 96, 64, 2);
            x.fillStyle = '#3df0ff';
            x.fillRect(0, 40, 64, 1);
            for (let i = 0; i < 4; i++) {
                x.fillStyle = '#1c1428';
                x.fillRect(i * 16 + 2, 0, 12, 128);
            }
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#05030a',
            matColor: '#ff4fd8'
        });
        const {scene, colliders} = R;
        // dim the room lights: colour comes from the club lights
        scene.children.forEach(o => {
            if (o.isHemisphereLight) {
                o.intensity = 0.32;
                o.color.set('#8a7ab8');
            }
            if (o.isDirectionalLight)
                o.intensity = 0.18;
        }
        );
        const glows = [];
        const glow = (c) => {
            const m = new THREE.MeshBasicMaterial({
                color: c
            });
            glows.push(m);
            return m;
        }
        ;
        // ---- LED dance floor (animated tiles)
        const ledC = document.createElement('canvas');
        ledC.width = 128;
        ledC.height = 96;
        const lx = ledC.getContext('2d');
        const ledT = new THREE.CanvasTexture(ledC);
        ledT.magFilter = THREE.NearestFilter;
        const led = new THREE.Mesh(new THREE.PlaneGeometry(7,5.2),new THREE.MeshBasicMaterial({
            map: ledT
        }));
        led.rotation.x = -Math.PI / 2;
        led.position.set(-0.6, 0.03, 0.4);
        scene.add(led);
        // ---- DJ stage + LED wall
        U.mesh(U.roundedBox(5, 0.5, 2.2, 0.1), U.M('#1b1f2a'), -0.6, 0.25, -4.7, scene);
        U.mesh(U.roundedBox(2.6, 1.0, 0.8, 0.08), U.M('#2b2f36'), -0.6, 1.0, -4.3, scene);
        for (const dx of [-0.8, 0.8]) {
            U.mesh(U.cylGeo(0.3, 0.3, 0.05, 20), U.M('#0b0b0f'), -0.6 + dx, 1.53, -4.35, scene);
            U.mesh(U.cylGeo(0.06, 0.06, 0.06, 8), glow('#3df0ff'), -0.6 + dx, 1.56, -4.35, scene);
        }
        U.mesh(U.roundedBox(0.5, 0.06, 0.4, 0.02), glow('#ff4fd8'), -0.6, 1.53, -4.35, scene);
        colliders.push({
            type: 'box',
            minX: -3.1,
            maxX: 1.9,
            minZ: -5.9,
            maxZ: -3.8
        });
        for (const sx of [-3.6, 2.4]) {
            U.mesh(U.roundedBox(0.9, 1.8, 0.8, 0.08), U.M('#0e0e12'), sx, 0.9, -4.6, scene);
            for (const y of [0.6, 1.3])
                U.mesh(U.cylGeo(0.25, 0.25, 0.04, 16), U.M('#2b2f36'), sx, y, -4.18, scene).rotation.x = Math.PI / 2;
            colliders.push({
                type: 'box',
                minX: sx - 0.5,
                maxX: sx + 0.5,
                minZ: -5.1,
                maxZ: -4.1
            });
        }
        const wallC = document.createElement('canvas');
        wallC.width = 256;
        wallC.height = 128;
        const wx = wallC.getContext('2d');
        const wallT = new THREE.CanvasTexture(wallC);
        const lw = new THREE.Mesh(new THREE.PlaneGeometry(7.5,3.4),new THREE.MeshBasicMaterial({
            map: wallT
        }));
        lw.position.set(-0.6, 2.9, -5.98);
        scene.add(lw);
        // ---- kinetic light ceiling: hanging light bars rising and falling in waves
        const kin = [];
        for (let i = 0; i < 7; i++)
            for (let j = 0; j < 4; j++) {
                const m = U.mesh(U.roundedBox(0.7, 0.06, 0.12, 0.03), glow(['#ff4fd8', '#3df0ff', '#ffd34d', '#8a5cff'][(i + j) % 4]), -4.2 + i * 1.2, 3.6, -2.4 + j * 1.3, scene);
                kin.push({
                    m,
                    i,
                    j
                });
            }
        // ---- lasers from the stage
        const lasers = [];
        for (let k = 0; k < 6; k++) {
            const g = new THREE.Group();
            g.position.set(-0.6 + (k - 2.5) * 0.5, 1.7, -4.2);
            scene.add(g);
            const beam = new THREE.Mesh(U.cylGeo(0.012, 0.012, 9, 4),new THREE.MeshBasicMaterial({
                color: k % 2 ? '#3dff6b' : '#ff3d6b',
                transparent: true,
                opacity: 0.55,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            }));
            beam.position.y = 4.5;
            g.add(beam);
            lasers.push({
                g,
                k
            });
        }
        // coloured club lights so the toon materials pick up colour
        const pls = [['#ff4fd8', -4, 2], ['#3df0ff', 3, 2], ['#8a5cff', -0.6, -2]].map( ([c,x,z]) => {
            const l = new THREE.PointLight(c,1.2,12,1.5);
            l.position.set(x, 3.2, z);
            scene.add(l);
            return l;
        }
        );
        // ---- the bar on the right: glowing counter front, back-lit bottle shelves, bartender
        U.mesh(U.roundedBox(1.0, 1.1, 6, 0.08), U.M('#1b1f2a'), 6.2, 0.55, -1.4, scene);
        U.mesh(U.roundedBox(1.1, 0.08, 6.1, 0.03), U.M('#2b2f36'), 6.2, 1.12, -1.4, scene);
        U.mesh(new THREE.BoxGeometry(0.02,0.12,5.9), glow('#3df0ff'), 5.69, 0.95, -1.4, scene);
        U.mesh(new THREE.BoxGeometry(0.02,0.06,5.9), glow('#ff4fd8'), 5.69, 0.2, -1.4, scene);
        colliders.push({
            type: 'box',
            minX: 5.65,
            maxX: 8,
            minZ: -4.5,
            maxZ: 1.7
        });
        U.mesh(new THREE.BoxGeometry(0.05,2.0,5.6), glow('#2a6bd8'), 7.95, 2.2, -1.4, scene);
        const bottleCols = ['#7a3a12', '#2f7d4f', '#e6b422', '#c9ced6', '#8a1f2b', '#3d7fd1'];
        for (let r = 0; r < 3; r++) {
            U.mesh(U.roundedBox(0.3, 0.04, 5.4, 0.01), U.M('#c9ced6'), 7.75, 1.45 + r * 0.6, -1.4, scene);
            for (let i = 0; i < 12; i++) {
                const b = U.mesh(U.cylGeo(0.06, 0.07, 0.34, 8), new THREE.MeshBasicMaterial({
                    color: bottleCols[(i + r) % 6],
                    transparent: true,
                    opacity: 0.85
                }), 7.75, 1.64 + r * 0.6, -3.8 + i * 0.44, scene);
                U.mesh(U.cylGeo(0.02, 0.03, 0.1, 6), U.M('#2c2620'), 7.75, 1.86 + r * 0.6, -3.8 + i * 0.44, scene);
            }
        }
        for (let i = 0; i < 4; i++) {
            U.mesh(U.cylGeo(0.2, 0.2, 0.06, 12), U.M('#c9ced6'), 5.0, 0.8, -3.6 + i * 1.5, scene);
            U.mesh(U.cylGeo(0.04, 0.04, 0.8, 6), U.M('#7a7f87'), 5.0, 0.4, -3.6 + i * 1.5, scene);
            colliders.push({
                type: 'circle',
                x: 5.0,
                z: -3.6 + i * 1.5,
                r: 0.25
            });
        }
        const sign = canvasTex(512, 120, (x, w, h) => {
            x.fillStyle = '#05030a';
            x.fillRect(0, 0, w, h);
            x.shadowColor = '#ff4fd8';
            x.shadowBlur = 18;
            x.fillStyle = '#ff4fd8';
            x.font = '700 80px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('ZOOQ', w / 2, h / 2 + 4);
        }
        );
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(2.6,0.6),new THREE.MeshBasicMaterial({
            map: sign
        }));
        sm.rotation.y = -Math.PI / 2;
        sm.position.set(7.97, 3.8, -1.4);
        scene.add(sm);
        // ---- VIP booths on the left with bottle service
        for (const bz of [-3.6, -0.8]) {
            U.mesh(U.roundedBox(1.0, 0.45, 2.2, 0.15), U.M('#5a1d4a'), -7.2, 0.25, bz, scene);
            U.mesh(U.roundedBox(0.3, 0.9, 2.2, 0.12), U.M('#4a1640'), -7.75, 0.6, bz, scene);
            U.mesh(U.roundedBox(0.8, 0.08, 1.0, 0.03), U.M('#2b2f36'), -6.1, 0.5, bz, scene);
            U.mesh(U.cylGeo(0.06, 0.08, 0.46, 8), U.M('#7a7f87'), -6.1, 0.24, bz, scene);
            U.mesh(U.cylGeo(0.16, 0.12, 0.22, 12), U.M('#c9ced6'), -6.1, 0.65, bz, scene);
            U.mesh(U.cylGeo(0.05, 0.06, 0.4, 8), new THREE.MeshBasicMaterial({
                color: '#2f7d4f'
            }), -6.1, 0.85, bz, scene);
            U.mesh(new THREE.BoxGeometry(0.02,0.05,2.2), glow('#ff4fd8'), -6.69, 0.05, bz, scene);
            colliders.push({
                type: 'box',
                minX: -8,
                maxX: -5.6,
                minZ: bz - 1.15,
                maxZ: bz + 1.15
            });
        }
        // ---- people: the DJ, a bartender, a bouncer, dancers on the floor and VIPs in the booths
        const dj = npc(scene, {
            skin: 2,
            hairStyle: 6,
            headwear: 3,
            shirt: 6,
            shirtStyle: 2,
            pants: 1,
            glasses: 2
        }, -0.6, -4.9, 0);
        dj.group.position.y = 0.5;
        const bartender = npc(scene, {
            skin: 1,
            hairStyle: 1,
            shirt: 6,
            shirtStyle: 3,
            pants: 1,
            facialHair: 0
        }, 7.1, -1.4, -Math.PI / 2);
        const bouncer = npc(scene, {
            skin: 4,
            hairStyle: 7,
            shirt: 6,
            shirtStyle: 0,
            pants: 1,
            body: 2,
            height: 2,
            glasses: 2
        }, 3.4, 4.6, Math.PI);
        const rnd = U.seeded(707)
          , dancers = [];
        for (let i = 0; i < 9; i++) {
            const m = npc(scene, MGC.randomAppearance(rnd), -3.6 + (i % 3) * 2.4 + rnd() * 0.6, -1.3 + Math.floor(i / 3) * 1.6 + rnd() * 0.4, Math.PI + (rnd() - 0.5));
            m.pose('dance');
            dancers.push(m);
        }
        const vips = [[-7.1, -4.0], [-7.1, -3.2], [-7.1, -1.2]].map( ([x,z]) => {
            const m = npc(scene, MGC.randomAppearance(rnd), x, z, Math.PI / 2);
            m.pose('sit');
            m.group.position.y = 0.05;
            return m;
        }
        );
        // ---- animate the LEDs, wall, ceiling, lasers and lights to the beat
        let ledT0 = 0;
        function drawLed(t) {
            const beat = Math.floor(t * 2.1);
            for (let i = 0; i < 8; i++)
                for (let j = 0; j < 6; j++) {
                    const h = ((i * 37 + j * 53 + beat * 70) % 360)
                      , on = (Math.sin(i * 0.9 + j * 1.3 + t * 4) > -0.2);
                    lx.fillStyle = on ? `hsl(${h},90%,${55 + 10 * Math.sin(t * 6 + i)}%)` : '#1a1424';
                    lx.fillRect(i * 16 + 1, j * 16 + 1, 14, 14);
                }
            ledT.needsUpdate = true;
            wx.fillStyle = '#05030a';
            wx.fillRect(0, 0, 256, 128);
            for (let i = 0; i < 32; i++) {
                const v = (Math.sin(t * 7 + i * 0.6) * 0.5 + 0.5) * (Math.sin(t * 2.1 + i) * 0.3 + 0.7);
                wx.fillStyle = `hsl(${(i * 11 + t * 60) % 360},95%,60%)`;
                wx.fillRect(i * 8 + 1, 128 - v * 110, 6, v * 110);
            }
            wx.fillStyle = '#fff';
            wx.font = '700 20px Fredoka, sans-serif';
            wx.textAlign = 'center';
            wx.fillText('DJ AMIR · LIVE', 128, 22);
            wallT.needsUpdate = true;
        }
        drawLed(0);
        // stairs up to the rooftop sky bar (front left)
        colliders.push(Object.assign({
            type: 'box'
        }, stairsUp(scene, -7.0, 1.2, 4.0, 0.6, 3.8, '#2b2f36', '#ff4fd8')));
        return {
            kind: 'club',
            name: 'Zooq Club',
            menu: MGC.MENUS.club,
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 2.2,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots: [{
                id: 'clubBar',
                x: 4.9,
                z: -1.4,
                r: 1.5,
                label: 'Bar: order drinks'
            }, {
                id: 'dance',
                x: -0.6,
                z: 0.4,
                r: 2.6,
                label: 'Joget! Dance on the LED floor'
            }, {
                id: 'floorUp',
                x: -5.6,
                z: 4.4,
                r: 1.0,
                label: 'Naik ke Sky Bar · rooftop'
            }, ],
            upKind: 'up',
            update(dt, t) {
                ledT0 -= dt;
                if (ledT0 <= 0) {
                    ledT0 = 0.09;
                    drawLed(t);
                }
                kin.forEach(k => k.m.position.y = 3.6 - 0.6 * (0.5 + 0.5 * Math.sin(t * 1.6 + k.i * 0.6 + k.j * 0.4)));
                lasers.forEach(L => {
                    L.g.rotation.z = Math.sin(t * 1.3 + L.k) * 0.9;
                    L.g.rotation.x = -0.5 + Math.sin(t * 0.9 + L.k * 0.7) * 0.4;
                }
                );
                pls.forEach( (l, i) => {
                    l.intensity = 0.8 + 0.6 * Math.max(0, Math.sin(t * 8.4 + i * 2));
                }
                );
                dancers.forEach(m => m.animate(dt, 0, false));
                vips.forEach(m => m.animate(dt, 0, false));
                dj.animate(dt, 0, false);
                dj.head.rotation.x = Math.max(0, Math.sin(t * 8.4)) * 0.25;
                bartender.animate(dt, 0, false);
                bouncer.animate(dt, 0, false);
            },
        };
    }
    // ---------------- Your home (style per house type); furniture from Perabot Jaya appears when owned ----------------
    const HOME_STYLE = {
        melayu: {
            name: 'Rumah Melayu anda',
            floor: ['#a0693e', '#8a5a35'],
            wall: '#d9a86a',
            band: '#7a4e30',
            bg: '#2a1c12'
        },
        teres: {
            name: 'Rumah Teres anda',
            floor: ['#e9e2d0', '#ddd4bf'],
            wall: '#f4e3c1',
            band: '#c9a26a',
            bg: '#2b2a24'
        },
        kampung: {
            name: 'Rumah Kampung anda',
            floor: ['#b07a42', '#9a6338'],
            wall: '#f4e19c',
            band: '#8a5a35',
            bg: '#2a1c12'
        },
        condo: {
            name: 'Kondo anda',
            floor: ['#c9ced6', '#bcc2cb'],
            wall: '#f6f3ee',
            band: '#3d7fd1',
            bg: '#1b2433'
        },
        banglo: {
            name: 'Banglo anda',
            floor: ['#f4efe6', '#e8e0d0'],
            wall: '#fbf6ec',
            band: '#c9a26a',
            bg: '#2b2620'
        },
    };
    // Every Perabot Jaya piece as its own hidden group (shared by your house and the showroom); anim() moves the fan, fish and cat
    function furnitureSet(scene) {
        const F = {};
        const grp = id => (F[id] = new THREE.Group(),
        F[id].visible = false,
        scene.add(F[id]),
        F[id]);
        {
            const g = grp('sofa');
            U.mesh(U.roundedBox(2.6, 0.5, 1, 0.15), U.M('#3d6e8a'), 0, 0.35, 2.2, g);
            U.mesh(U.roundedBox(2.6, 0.7, 0.3, 0.12), U.M('#2f5a72'), 0, 0.7, 2.65, g);
            for (const s of [-1, 1])
                U.mesh(U.roundedBox(0.3, 0.6, 1, 0.1), U.M('#2f5a72'), s * 1.35, 0.5, 2.2, g);
        }
        {
            const g = grp('tv');
            U.mesh(U.roundedBox(1.8, 0.5, 0.5, 0.05), U.M('#8a5a35'), 0, 0.25, -1.2, g);
            U.mesh(U.roundedBox(1.7, 1.0, 0.08, 0.04), U.M('#1b1f2a'), 0, 1.05, -1.2, g);
        }
        {
            const g = grp('almari');
            U.mesh(U.roundedBox(1.4, 2.2, 0.7, 0.06), U.M('#e9e2d0'), -7.3, 1.1, 1.2, g);
        }
        {
            const g = grp('meja');
            U.mesh(U.roundedBox(2, 0.12, 1.1, 0.04), U.M('#8a5a35'), 4.6, 0.8, -2.2, g);
            for (const [dx,dz] of [[-0.85, -0.45], [0.85, -0.45], [-0.85, 0.45], [0.85, 0.45]])
                U.mesh(U.cylGeo(0.05, 0.05, 0.8, 6), U.M('#6b4428'), 4.6 + dx, 0.4, -2.2 + dz, g);
            for (const sx of [-0.6, 0.6])
                for (const sz of [-1, 1])
                    U.mesh(U.roundedBox(0.45, 0.5, 0.45, 0.06), U.M('#a0693e'), 4.6 + sx, 0.25, -2.2 + sz * 0.85, g);
        }
        {
            const g = grp('lukisan');
            const t = canvasTex(128, 96, (x) => {
                x.fillStyle = '#7cc8ef';
                x.fillRect(0, 0, 128, 60);
                x.fillStyle = '#f4e19c';
                x.fillRect(0, 60, 128, 36);
                x.fillStyle = '#3d7fd1';
                x.fillRect(0, 52, 128, 10);
                x.fillStyle = '#3f9a52';
                x.fillRect(20, 30, 6, 30);
                x.beginPath();
                x.arc(23, 28, 14, 0, 7);
                x.fill();
                x.strokeStyle = '#8a5a35';
                x.lineWidth = 8;
                x.strokeRect(0, 0, 128, 96);
            }
            );
            const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4,1.05),new THREE.MeshBasicMaterial({
                map: t
            }));
            m.position.set(-3.4, 2.4, -5.96);
            g.add(m);
        }
        {
            const g = grp('tikar');
            const t = canvasTex(64, 64, (x) => {
                for (let i = 0; i < 8; i++)
                    for (let j = 0; j < 8; j++) {
                        x.fillStyle = (i + j) % 2 ? '#d9b46a' : '#b8483a';
                        x.fillRect(i * 8, j * 8, 8, 8);
                    }
            }
            );
            const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.8),new THREE.MeshToonMaterial({
                map: t,
                gradientMap: U.grad
            }));
            m.rotation.x = -Math.PI / 2;
            m.position.set(0, 0.02, 0.8);
            g.add(m);
        }
        {
            const g = grp('pokok');
            U.mesh(U.cylGeo(0.3, 0.25, 0.5, 10), U.M('#e8e2d4'), 7.2, 0.25, 4.2, g);
            for (let k = 0; k < 6; k++) {
                const l = U.mesh(U.sphereGeo(0.35, 8), U.M('#3f8a4a'), 7.2 + Math.cos(k) * 0.3, 0.9 + (k % 3) * 0.25, 4.2 + Math.sin(k) * 0.3, g);
                l.scale.set(1, 0.5, 1.4);
            }
        }
        {
            const g = grp('rak');
            U.mesh(U.roundedBox(1.6, 2.0, 0.45, 0.04), U.M('#8a5a35'), -3.0, 1.0, -5.5, g);
            for (let r = 0; r < 3; r++) {
                U.mesh(new THREE.BoxGeometry(1.5,0.04,0.4), U.M('#6b4428'), -3.0, 0.45 + r * 0.6, -5.47, g);
                for (let k = 0; k < 9; k++) {
                    const h = 0.32 + ((k * 7 + r * 3) % 5) * 0.035;
                    U.mesh(new THREE.BoxGeometry(0.12,h,0.3), U.M(['#e0473a', '#3d7fd1', '#ffd34d', '#3fa66a', '#f2a0b5', '#fffaf0'][(k + r) % 6]), -3.62 + k * 0.155, 0.47 + r * 0.6 + h / 2, -5.45, g);
                }
            }
        }
        {
            const g = grp('lampu');
            U.mesh(U.cylGeo(0.2, 0.22, 0.05, 12), U.M('#2c2620'), -1.95, 0.03, 2.4, g);
            U.mesh(U.cylGeo(0.025, 0.025, 1.6, 6), U.M('#2c2620'), -1.95, 0.8, 2.4, g);
            U.mesh(U.cylGeo(0.18, 0.3, 0.35, 12, 1, true), new THREE.MeshBasicMaterial({
                color: '#ffe3a3',
                side: THREE.DoubleSide
            }), -1.95, 1.7, 2.4, g);
        }
        let fishes = [];
        {
            const g = grp('akuarium');
            U.mesh(U.roundedBox(1.3, 0.75, 0.5, 0.03), U.M('#8a5a35'), 2.8, 0.38, -5.45, g);
            const tank = new THREE.Mesh(new THREE.BoxGeometry(1.25,0.65,0.45),new THREE.MeshToonMaterial({
                color: '#7cc8ef',
                gradientMap: U.grad,
                transparent: true,
                opacity: 0.5
            }));
            tank.position.set(2.8, 1.08, -5.45);
            g.add(tank);
            U.mesh(new THREE.BoxGeometry(1.2,0.06,0.4), U.M('#e8d6a8'), 2.8, 0.79, -5.45, g);
            for (let k = 0; k < 3; k++)
                U.mesh(U.cylGeo(0.02, 0.03, 0.35 + k * 0.08, 4), U.M('#3fa66a'), 2.35 + k * 0.4, 0.95, -5.5, g);
            for (let k = 0; k < 4; k++) {
                const f = U.mesh(U.sphereGeo(0.05, 6), U.M(['#e0473a', '#3d7fd1', '#f08a3c', '#8e6cc7'][k]), 2.8, 1.0 + k * 0.1, -5.45, g);
                f.scale.set(1.8, 1, 0.6);
                fishes.push({
                    f,
                    ph: k * 1.7
                });
            }
        }
        let cat = null;
        {
            const g = grp('kucing');
            U.mesh(U.cylGeo(0.45, 0.5, 0.15, 14), U.M('#b8483a'), -2.6, 0.08, 1.6, g);
            U.mesh(U.cylGeo(0.38, 0.38, 0.06, 14), U.M('#f2a0b5'), -2.6, 0.17, 1.6, g);
            cat = new THREE.Group();
            cat.position.set(-2.6, 0.2, 1.6);
            g.add(cat);
            const body = U.mesh(U.sphereGeo(0.2, 10), U.M('#f08a3c'), 0, 0.12, 0, cat);
            body.scale.set(1, 0.7, 1.4);
            const head = U.mesh(U.sphereGeo(0.13, 10), U.M('#f08a3c'), 0, 0.22, 0.25, cat);
            for (const ex of [-0.07, 0.07]) {
                const ear = U.mesh(new THREE.ConeGeometry(0.04,0.08,4), U.M('#f08a3c'), ex, 0.34, 0.25, cat);
                U.mesh(U.sphereGeo(0.018, 5), U.M('#2c2620'), ex * 0.7, 0.24, 0.37, cat);
            }
            const tail = new THREE.Group();
            tail.position.set(0, 0.12, -0.26);
            cat.add(tail);
            const tl = U.mesh(U.cylGeo(0.03, 0.025, 0.35, 5), U.M('#d9732a'), 0, 0.15, -0.05, tail);
            tl.rotation.x = -0.5;
            cat.userData = {
                head,
                tail
            };
        }
        {
            const g = grp('rotan');
            const rt = U.M('#c9a26a');
            U.mesh(U.roundedBox(0.75, 0.1, 0.7, 0.04), rt, 2.6, 0.45, 2.4, g);
            U.mesh(U.roundedBox(0.75, 0.8, 0.08, 0.04), rt, 2.6, 0.85, 2.72, g);
            for (const [dx,dz] of [[-0.32, -0.3], [0.32, -0.3], [-0.32, 0.3], [0.32, 0.3]])
                U.mesh(U.cylGeo(0.03, 0.03, 0.45, 5), U.M('#a07a48'), 2.6 + dx, 0.22, 2.4 + dz, g);
            U.mesh(U.roundedBox(0.6, 0.1, 0.55, 0.05), U.M('#3fa66a'), 2.6, 0.54, 2.38, g);
        }
        {
            const g = grp('mejakopi');
            U.mesh(U.roundedBox(1.2, 0.08, 0.6, 0.03), U.M('#6b4428'), 0, 0.42, 0.9, g);
            for (const [dx,dz] of [[-0.5, -0.22], [0.5, -0.22], [-0.5, 0.22], [0.5, 0.22]])
                U.mesh(U.cylGeo(0.03, 0.03, 0.4, 5), U.M('#4a2f1a'), dx, 0.2, 0.9 + dz, g);
            U.mesh(U.cylGeo(0.06, 0.05, 0.1, 8), U.M('#ffffff'), 0.25, 0.51, 0.9, g);
            U.mesh(U.roundedBox(0.3, 0.03, 0.22, 0.01), U.M('#e0473a'), -0.2, 0.47, 0.88, g);
        }
        {
            const g = grp('peti');
            U.mesh(U.roundedBox(0.9, 1.9, 0.75, 0.06), U.M('#e9edf2'), 7.3, 0.95, -3.3, g);
            U.mesh(new THREE.BoxGeometry(0.02,1.8,0.02), U.M('#9aa3ad'), 6.85, 0.95, -3.3, g);
            for (const dz of [-0.1, 0.1])
                U.mesh(U.roundedBox(0.04, 0.5, 0.04, 0.01), U.M('#9aa3ad'), 6.83, 1.2, -3.3 + dz, g);
            U.mesh(U.roundedBox(0.02, 0.18, 0.14, 0.01), U.M('#ffd34d'), 6.84, 1.6, -3.55, g);
        }
        {
            const g = grp('karaoke');
            U.mesh(U.roundedBox(0.55, 0.9, 0.45, 0.05), U.M('#1b1f2a'), -5.0, 0.45, 3.6, g);
            for (const y of [0.3, 0.65])
                U.mesh(U.cylGeo(0.14, 0.14, 0.03, 12), U.M('#3a3f4b'), -5.0, y, 3.37, g).rotation.x = Math.PI / 2;
            U.mesh(U.cylGeo(0.02, 0.02, 1.3, 5), U.M('#7a7f87'), -4.4, 0.65, 3.4, g);
            U.mesh(U.sphereGeo(0.05, 8), U.M('#2c2620'), -4.4, 1.33, 3.4, g);
            U.mesh(new THREE.BoxGeometry(0.4,0.04,0.3), new THREE.MeshBasicMaterial({
                color: '#ff4fd8'
            }), -5.0, 0.92, 3.6, g);
        }
        // ---- pet shop: toys and beds ----
        {
            const g = grp('pt_bola');
            const b = U.mesh(U.sphereGeo(0.12, 14), U.M('#e0473a'), 0, 0.12, 0, g);
            for (let k = 0; k < 3; k++) {
                const r = U.mesh(new THREE.TorusGeometry(0.121,0.012,6,20), U.M('#ffd34d'), 0, 0.12, 0, g);
                r.rotation.set(k * 1.05, k * 0.6, 0);
            }
            U.mesh(U.sphereGeo(0.03, 8), U.M('#e9c46a'), 0, 0.245, 0, g);
            g.userData.ball = b;
        }
        {
            const g = grp('pt_tikus');
            const b = U.mesh(U.sphereGeo(0.07, 12), U.M('#9aa3ad'), 0, 0.05, 0, g);
            b.scale.set(0.8, 0.7, 1.4);
            for (const s of [-1, 1])
                U.mesh(U.sphereGeo(0.025, 8), U.M('#f2a0b5'), s * 0.035, 0.09, 0.06, g);
            U.mesh(U.sphereGeo(0.01, 5), U.M('#e0473a'), 0, 0.05, 0.1, g);
            const t = U.mesh(U.cylGeo(0.005, 0.003, 0.18, 4), U.M('#f2a0b5'), 0, 0.04, -0.17, g);
            t.rotation.x = 1.3;
            for (let k = 0; k < 3; k++)
                U.mesh(U.cylGeo(0.004, 0.004, 0.1, 3), U.M(['#3fa66a', '#ffd34d', '#3d7fd1'][k]), (k - 1) * 0.02, 0.09, -0.08, g).rotation.x = -0.6 + k * 0.2;
        }
        {
            const g = grp('pt_tiang')
              , sis = U.M('#d9b98a')
              , plush = U.M('#8e6cc7');
            U.mesh(U.roundedBox(0.7, 0.08, 0.7, 0.03), plush, 0, 0.04, 0, g);
            U.mesh(U.cylGeo(0.07, 0.07, 1.1, 10), sis, -0.12, 0.6, -0.1, g);
            U.mesh(U.cylGeo(0.06, 0.06, 0.7, 10), sis, 0.18, 0.4, 0.15, g);
            U.mesh(U.roundedBox(0.45, 0.06, 0.4, 0.03), plush, -0.1, 1.17, -0.08, g);
            U.mesh(U.roundedBox(0.4, 0.06, 0.35, 0.03), plush, 0.18, 0.77, 0.15, g);
            const cave = U.mesh(U.roundedBox(0.36, 0.3, 0.32, 0.1), plush, -0.12, 0.42, -0.1, g);
            U.mesh(U.cylGeo(0.09, 0.09, 0.02, 12), U.M('#3a2a4a'), -0.12, 0.42, 0.06, g).rotation.x = Math.PI / 2;
            const toy = U.mesh(U.sphereGeo(0.04, 8), U.M('#ffd34d'), 0.08, 1.0, -0.08, g);
            U.mesh(U.cylGeo(0.003, 0.003, 0.16, 3), U.M('#2c2620'), 0.08, 1.09, -0.08, g);
            g.userData.dangle = toy;
        }
        {
            const g = grp('pt_tali');
            const rope = U.M('#3d7fd1')
              , rope2 = U.M('#fffaf0');
            for (let k = 0; k < 6; k++) {
                const seg = U.mesh(U.cylGeo(0.035, 0.035, 0.07, 8), k % 2 ? rope : rope2, -0.18 + k * 0.07, 0.04, 0, g);
                seg.rotation.z = Math.PI / 2;
            }
            for (const s of [-1, 1])
                U.mesh(U.sphereGeo(0.055, 10), U.M('#e0473a'), s * 0.25, 0.05, 0, g);
        }
        {
            const g = grp('pt_katilk');
            const base = U.mesh(U.cylGeo(0.36, 0.38, 0.12, 22), U.M('#f2a0b5'), 0, 0.06, 0, g);
            const rim = U.mesh(new THREE.TorusGeometry(0.33,0.07,10,26), U.M('#f7c0d0'), 0, 0.14, 0, g);
            rim.rotation.x = Math.PI / 2;
            U.mesh(U.cylGeo(0.28, 0.28, 0.04, 20), U.M('#fffaf0'), 0, 0.12, 0, g);
        }
        {
            const g = grp('pt_katila');
            U.mesh(U.roundedBox(1.0, 0.12, 0.75, 0.06), U.M('#5a3a22'), 0, 0.06, 0, g);
            for (const [x,z,w,d] of [[0, -0.33, 1.0, 0.14], [-0.47, 0, 0.12, 0.7], [0.47, 0, 0.12, 0.7]])
                U.mesh(U.roundedBox(w, 0.22, d, 0.06), U.M('#8a6a4a'), x, 0.17, z, g);
            U.mesh(U.roundedBox(0.82, 0.06, 0.55, 0.05), U.M('#c9a26a'), 0, 0.14, 0.04, g);
            const bone = U.mesh(U.roundedBox(0.2, 0.03, 0.06, 0.02), U.M('#fffaf0'), 0.25, 0.19, -0.33, g);
            bone.rotation.y = 0.2;
        }
        // ---- pasar malam limited pieces ----
        {
            const g = grp('pm_beruang')
              , fur = U.M('#b07a46')
              , lt = U.M('#e8c49a')
              , ink = U.M('#2c2620');
            const b = U.mesh(U.sphereGeo(0.24, 14), fur, 0, 0.26, 0, g);
            b.scale.set(1, 1.1, 0.9);
            U.mesh(U.sphereGeo(0.15, 12), lt, 0, 0.24, 0.17, g).scale.set(1, 1.1, 0.5);
            U.mesh(U.sphereGeo(0.18, 14), fur, 0, 0.62, 0.02, g);
            U.mesh(U.sphereGeo(0.08, 10), lt, 0, 0.58, 0.17, g).scale.set(1, 0.8, 0.8);
            U.mesh(U.sphereGeo(0.025, 6), ink, 0, 0.6, 0.24, g);
            for (const s of [-1, 1]) {
                U.mesh(U.sphereGeo(0.065, 8), fur, s * 0.13, 0.77, 0, g);
                U.mesh(U.sphereGeo(0.035, 6), lt, s * 0.13, 0.77, 0.03, g);
                U.mesh(U.sphereGeo(0.022, 6), ink, s * 0.065, 0.66, 0.16, g);
                U.mesh(U.sphereGeo(0.09, 8), fur, s * 0.24, 0.32, 0.06, g).scale.set(0.8, 1.3, 0.8);
                U.mesh(U.sphereGeo(0.1, 8), fur, s * 0.13, 0.08, 0.16, g).scale.set(1, 0.7, 1.4);
            }
            U.mesh(new THREE.TorusGeometry(0.06,0.02,6,12), U.M('#e0473a'), 0, 0.46, 0.13, g);
        }
        {
            const g = grp('pm_kereta')
              , red = U.M('#e0473a')
              , dk = U.M('#1b1f2a');
            U.mesh(U.roundedBox(0.36, 0.1, 0.6, 0.04), red, 0, 0.11, 0, g);
            U.mesh(U.roundedBox(0.28, 0.1, 0.28, 0.05), U.M('#7cc8ef'), 0, 0.2, -0.03, g);
            U.mesh(U.roundedBox(0.4, 0.03, 0.08, 0.01), dk, 0, 0.2, -0.3, g);
            for (const [x,z] of [[-0.18, 0.2], [0.18, 0.2], [-0.18, -0.2], [0.18, -0.2]]) {
                const w = U.mesh(U.cylGeo(0.07, 0.07, 0.06, 10), dk, x, 0.07, z, g);
                w.rotation.z = Math.PI / 2;
            }
            U.mesh(U.cylGeo(0.006, 0.006, 0.3, 4), dk, 0.12, 0.3, -0.18, g);
            U.mesh(U.sphereGeo(0.015, 5), red, 0.12, 0.45, -0.18, g);
            const rc = new THREE.Group();
            rc.position.set(0.42, 0, 0.1);
            g.add(rc);
            U.mesh(U.roundedBox(0.16, 0.05, 0.11, 0.02), dk, 0, 0.03, 0, rc);
            for (const s of [-1, 1])
                U.mesh(U.cylGeo(0.01, 0.01, 0.06, 5), U.M('#ffd34d'), s * 0.04, 0.08, 0, rc);
        }
        {
            const g = grp('pm_wau')
              , t = canvasTex(256, 256, (x) => {
                x.translate(128, 128);
                const lay = (sc, c) => {
                    x.fillStyle = c;
                    x.beginPath();
                    x.moveTo(0, -110 * sc);
                    x.quadraticCurveTo(120 * sc, -60 * sc, 118 * sc, -10 * sc);
                    x.quadraticCurveTo(40 * sc, 0, 30 * sc, 20 * sc);
                    x.quadraticCurveTo(90 * sc, 70 * sc, 60 * sc, 110 * sc);
                    x.quadraticCurveTo(0, 60 * sc, -60 * sc, 110 * sc);
                    x.quadraticCurveTo(-90 * sc, 70 * sc, -30 * sc, 20 * sc);
                    x.quadraticCurveTo(-40 * sc, 0, -118 * sc, -10 * sc);
                    x.quadraticCurveTo(-120 * sc, -60 * sc, 0, -110 * sc);
                    x.fill();
                }
                ;
                lay(1, '#b3121b');
                lay(0.82, '#ffd34d');
                lay(0.62, '#1f6f78');
                lay(0.4, '#e0473a');
                x.fillStyle = '#ffd34d';
                x.beginPath();
                x.arc(0, -40, 14, 0, 7);
                x.fill();
            }
            );
            U.mesh(U.cylGeo(0.12, 0.14, 0.05, 12), U.M('#6b4428'), 0, 0.025, 0, g);
            U.mesh(U.cylGeo(0.015, 0.015, 0.9, 6), U.M('#6b4428'), 0, 0.47, 0, g);
            const k = new THREE.Mesh(new THREE.PlaneGeometry(0.75,0.75),new THREE.MeshToonMaterial({
                map: t,
                gradientMap: U.grad,
                transparent: true,
                alphaTest: 0.4,
                side: THREE.DoubleSide
            }));
            k.position.set(0, 1.1, 0.02);
            g.add(k);
            g.userData.wau = k;
        }
        {
            const g = grp('pm_belon')
              , cols = ['#e0473a', '#ffd34d', '#3d7fd1', '#f2a0b5', '#3fa66a']
              , bal = [];
            U.mesh(U.roundedBox(0.16, 0.12, 0.16, 0.03), U.M('#c9ced6'), 0, 0.06, 0, g);
            cols.forEach( (c, k) => {
                const a = k / cols.length * Math.PI * 2
                  , x = Math.cos(a) * 0.17
                  , z = Math.sin(a) * 0.17
                  , y = 1.25 + (k % 2) * 0.18;
                const ln = U.mesh(U.cylGeo(0.004, 0.004, y - 0.12, 3), U.M('#fffaf0'), x / 2, (y + 0.12) / 2, z / 2, g);
                ln.rotation.z = -Math.atan2(x / 2, y);
                ln.rotation.x = Math.atan2(z / 2, y);
                const b = U.mesh(U.sphereGeo(0.14, 12), new THREE.MeshBasicMaterial({
                    color: c
                }), x, y, z, g);
                b.scale.y = 1.2;
                bal.push({
                    b,
                    y,
                    ph: k * 1.3
                });
            }
            );
            g.userData.balloons = bal;
        }
        {
            const g = grp('pm_kucingemas')
              , gold = U.M('#f2c230')
              , wt = U.M('#fffaf0')
              , rd = U.M('#c8202a');
            U.mesh(U.roundedBox(0.3, 0.06, 0.24, 0.02), rd, 0, 0.03, 0, g);
            const b = U.mesh(U.sphereGeo(0.14, 12), gold, 0, 0.2, 0, g);
            b.scale.set(1, 1.15, 0.9);
            U.mesh(U.sphereGeo(0.12, 12), gold, 0, 0.42, 0.01, g);
            U.mesh(U.sphereGeo(0.06, 8), wt, 0, 0.39, 0.1, g).scale.set(1.3, 0.8, 0.6);
            U.mesh(new THREE.TorusGeometry(0.1,0.018,6,14), rd, 0, 0.3, 0.02, g).rotation.x = Math.PI / 2;
            U.mesh(U.cylGeo(0.04, 0.04, 0.012, 10), U.M('#ffd34d'), 0, 0.26, 0.13, g).rotation.x = Math.PI / 2;
            for (const s of [-1, 1]) {
                const e = U.mesh(new THREE.ConeGeometry(0.045,0.08,4), gold, s * 0.07, 0.53, 0, g);
                e.rotation.z = -s * 0.2;
                U.mesh(U.sphereGeo(0.014, 5), U.M('#2c2620'), s * 0.045, 0.44, 0.115, g);
            }
            const arm = new THREE.Group();
            arm.position.set(0.11, 0.3, 0.03);
            g.add(arm);
            U.mesh(U.sphereGeo(0.045, 8), gold, 0, 0.08, 0, arm).scale.set(1, 1.6, 1);
            U.mesh(U.sphereGeo(0.04, 8), wt, 0, 0.16, 0.01, arm);
            g.userData.arm = arm;
        }
        {
            const g = grp('pm_galaksi')
              , glow = new THREE.MeshBasicMaterial({
                color: '#b48cff',
                transparent: true,
                opacity: 0.85
            });
            U.mesh(U.cylGeo(0.12, 0.14, 0.1, 16), U.M('#2c2620'), 0, 0.05, 0, g);
            const d = U.mesh(new THREE.SphereGeometry(0.12,16,10,0,Math.PI * 2,0,Math.PI / 2), glow, 0, 0.1, 0, g);
            const stars = new THREE.Group();
            stars.position.y = 0.1;
            g.add(stars);
            for (let k = 0; k < 14; k++) {
                const a = k * 2.4
                  , r = 0.25 + (k % 4) * 0.12;
                U.mesh(U.sphereGeo(0.012, 4), new THREE.MeshBasicMaterial({
                    color: k % 3 ? '#ffffff' : '#9fd7ff'
                }), Math.cos(a) * r, 0.6 + (k % 5) * 0.1, Math.sin(a) * r, stars);
            }
            g.userData.dome = d;
            g.userData.stars = stars;
        }
        {
            const g = grp('pm_speaker')
              , body = U.M('#1b1f2a')
              , rings = [];
            U.mesh(U.roundedBox(0.34, 0.62, 0.3, 0.06), body, 0, 0.31, 0, g);
            for (const [y,r] of [[0.2, 0.1], [0.44, 0.07]]) {
                U.mesh(U.cylGeo(r, r, 0.02, 14), U.M('#3a3f4b'), 0, y, 0.15, g).rotation.x = Math.PI / 2;
                const ring = U.mesh(new THREE.TorusGeometry(r + 0.012,0.01,6,20), new THREE.MeshBasicMaterial({
                    color: '#ff3bd4'
                }), 0, y, 0.162, g);
                rings.push(ring);
            }
            U.mesh(U.roundedBox(0.22, 0.03, 0.04, 0.01), U.M('#ffd34d'), 0, 0.6, 0.0, g);
            g.userData.rings = rings;
        }
        // ---- Suria KLCC mall: toys, cute things, appliances, decor (all placeable at home) ----
        {
            const bx = (g, w, h, d, x, y, z, c) => U.mesh(U.roundedBox(w, h, d, Math.min(w, h, d) * 0.18), U.M(c), x, y, z, g);
            const sp = (g, r, x, y, z, c, sx=1, sy=1, sz=1) => {
                const m = U.mesh(U.sphereGeo(r, 12), U.M(c), x, y, z, g);
                m.scale.set(sx, sy, sz);
                return m;
            }
            ;
            const cy = (g, rt, rb, h, x, y, z, c, seg=14) => U.mesh(U.cylGeo(rt, rb, h, seg), U.M(c), x, y, z, g);
            const glow = c => new THREE.MeshBasicMaterial({
                color: c
            });
            const eyes = (g, y, z, dx=0.05, r=0.02) => {
                for (const s of [-1, 1])
                    sp(g, r, s * dx, y, z, '#1b1f2a');
            }
            ;
            let g;
            // toys
            g = grp('ml_robot');
            bx(g, 0.34, 0.4, 0.24, 0, 0.42, 0, '#9aa3ad');
            bx(g, 0.26, 0.22, 0.22, 0, 0.76, 0, '#c9ced6');
            for (const s of [-1, 1]) {
                bx(g, 0.08, 0.28, 0.08, s * 0.22, 0.44, 0, '#5d6470');
                bx(g, 0.1, 0.22, 0.12, s * 0.09, 0.11, 0, '#3d7fd1');
                U.mesh(U.sphereGeo(0.035, 8), glow('#7cf3ff'), s * 0.06, 0.78, 0.12, g);
            }
            cy(g, 0.01, 0.01, 0.14, 0, 0.94, 0, '#5d6470', 5);
            U.mesh(U.sphereGeo(0.03, 8), glow('#ff3b30'), 0, 1.02, 0, g);
            bx(g, 0.18, 0.08, 0.02, 0, 0.47, 0.125, '#ffd34d');
            g = grp('ml_dino');
            sp(g, 0.24, 0, 0.3, 0, '#5cbf5a', 1, 0.9, 1.3);
            sp(g, 0.15, 0, 0.55, 0.3, '#5cbf5a');
            eyes(g, 0.6, 0.43, 0.06, 0.025);
            for (let k = 0; k < 4; k++) {
                const sp2 = U.mesh(new THREE.ConeGeometry(0.05,0.1,4), U.M('#ffd34d'), 0, 0.53 - k * 0.05, 0.08 - k * 0.12, g);
            }
            for (const [x,z] of [[-0.14, 0.12], [0.14, 0.12], [-0.14, -0.14], [0.14, -0.14]])
                cy(g, 0.06, 0.06, 0.16, x, 0.08, z, '#4aa64a');
            const tl = U.mesh(new THREE.ConeGeometry(0.1,0.4,8), U.M('#5cbf5a'), 0, 0.24, -0.38, g);
            tl.rotation.x = -1.3;
            g = grp('ml_rocket');
            cy(g, 0.12, 0.14, 0.7, 0, 0.45, 0, '#fffaf0');
            U.mesh(new THREE.ConeGeometry(0.12,0.25,14), U.M('#e0473a'), 0, 0.92, 0, g);
            for (let k = 0; k < 3; k++) {
                const f = bx(g, 0.03, 0.22, 0.18, Math.cos(k * 2.09) * 0.14, 0.18, Math.sin(k * 2.09) * 0.14, '#e0473a');
                f.rotation.y = -k * 2.09;
            }
            cy(g, 0.06, 0.06, 0.02, 0, 0.6, 0.13, '#3d7fd1').rotation.x = Math.PI / 2;
            cy(g, 0.18, 0.2, 0.05, 0, 0.03, 0, '#5d6470');
            g = grp('ml_train');
            {
                const tr = new THREE.Mesh(new THREE.TorusGeometry(0.42,0.03,6,32),U.M('#8a5a35'));
                tr.rotation.x = Math.PI / 2;
                tr.position.y = 0.02;
                g.add(tr);
                const tn = new THREE.Group();
                g.add(tn);
                bx(tn, 0.16, 0.12, 0.26, 0.42, 0.1, 0, '#e0473a');
                cy(tn, 0.05, 0.05, 0.12, 0.42, 0.2, 0.06, '#2c2620', 8);
                bx(tn, 0.14, 0.1, 0.2, 0.36, 0.09, -0.22, '#3d7fd1');
                g.userData.train = tn;
            }
            g = grp('ml_ducky');
            sp(g, 0.28, 0, 0.28, 0, '#ffd34d', 1.1, 0.85, 1.2);
            sp(g, 0.17, 0, 0.56, 0.12, '#ffd34d');
            bx(g, 0.12, 0.05, 0.1, 0, 0.53, 0.3, '#f08a3c');
            eyes(g, 0.62, 0.27, 0.06, 0.022);
            g = grp('ml_castle');
            bx(g, 0.7, 0.36, 0.5, 0, 0.18, 0, '#9aa3ad');
            for (const [x,z] of [[-0.33, -0.23], [0.33, -0.23], [-0.33, 0.23], [0.33, 0.23]]) {
                cy(g, 0.09, 0.09, 0.56, x, 0.28, z, '#c9ced6');
                U.mesh(new THREE.ConeGeometry(0.11,0.18,10), U.M('#e0473a'), x, 0.65, z, g);
            }
            bx(g, 0.16, 0.2, 0.02, 0, 0.1, 0.26, '#8a5a35');
            for (let k = 0; k < 4; k++)
                bx(g, 0.1, 0.08, 0.06, -0.22 + k * 0.15, 0.4, 0.25, '#9aa3ad');
            g = grp('ml_rubik');
            {
                const C = ['#e0473a', '#3d7fd1', '#ffd34d', '#3fa66a', '#fffaf0', '#f08a3c'];
                for (let a = 0; a < 3; a++)
                    for (let b = 0; b < 3; b++)
                        for (let c2 = 0; c2 < 3; c2++)
                            bx(g, 0.058, 0.058, 0.058, (a - 1) * 0.062, 0.07 + b * 0.062, (c2 - 1) * 0.062, C[(a + b * 2 + c2 * 3) % 6]);
            }
            g = grp('ml_dollhouse');
            bx(g, 0.7, 0.55, 0.36, 0, 0.28, 0, '#f2a0b5');
            {
                const rf = U.mesh(new THREE.ConeGeometry(0.55,0.3,4), U.M('#b8483a'), 0, 0.7, 0, g);
                rf.rotation.y = Math.PI / 4;
                rf.scale.set(1, 1, 0.55);
            }
            for (const x of [-0.18, 0.18])
                bx(g, 0.14, 0.12, 0.02, x, 0.36, 0.19, '#9fd7ff');
            bx(g, 0.12, 0.2, 0.02, 0, 0.1, 0.19, '#8a5a35');
            // cute
            g = grp('ml_capybara');
            sp(g, 0.24, 0, 0.24, 0, '#b07a46', 1.25, 0.9, 1);
            sp(g, 0.16, 0.24, 0.36, 0, '#b07a46', 1.3, 1, 1);
            for (const s of [-1, 1]) {
                sp(g, 0.035, 0.24, 0.5, s * 0.08, '#8a5a35');
                sp(g, 0.018, 0.4, 0.4, s * 0.06, '#1b1f2a');
            }
            sp(g, 0.05, 0.03, 0.5, 0, '#ff9a3c');
            bx(g, 0.04, 0.04, 0.06, 0.03, 0.56, 0, '#3fa66a');
            // with a little orange on its head
            g = grp('ml_bunny');
            sp(g, 0.2, 0, 0.22, 0, '#fffaf0', 1, 1.1, 0.95);
            sp(g, 0.14, 0, 0.5, 0.02, '#fffaf0');
            for (const s of [-1, 1]) {
                sp(g, 0.04, s * 0.05, 0.75, 0, '#fffaf0', 0.7, 2.6, 0.5);
                sp(g, 0.03, s * 0.05, 0.75, 0.015, '#f7c0d0', 0.5, 2.2, 0.3);
            }
            eyes(g, 0.52, 0.14);
            sp(g, 0.02, 0, 0.48, 0.14, '#f2a0b5');
            g = grp('ml_cloudlamp');
            {
                const cm = new THREE.MeshBasicMaterial({
                    color: '#fff7d6'
                });
                for (const [x,y,r] of [[-0.18, 0.5, 0.16], [0, 0.55, 0.2], [0.18, 0.5, 0.15], [0.08, 0.42, 0.13], [-0.08, 0.42, 0.13]])
                    U.mesh(U.sphereGeo(r, 12), cm, x, y, 0, g);
                cy(g, 0.01, 0.01, 0.34, 0, 0.17, 0, '#9aa3ad', 5);
                cy(g, 0.12, 0.13, 0.03, 0, 0.015, 0, '#9aa3ad');
                g.userData.cloud = cm;
            }
            g = grp('ml_panda');
            sp(g, 0.22, 0, 0.22, 0, '#fffaf0', 1, 0.95, 0.95);
            sp(g, 0.16, 0, 0.5, 0.02, '#fffaf0');
            for (const s of [-1, 1]) {
                sp(g, 0.05, s * 0.12, 0.63, 0, '#1b1f2a');
                sp(g, 0.045, s * 0.06, 0.52, 0.13, '#1b1f2a', 1, 1.3, 0.5);
                sp(g, 0.07, s * 0.2, 0.25, 0.08, '#1b1f2a');
                sp(g, 0.07, s * 0.1, 0.06, 0.12, '#1b1f2a');
            }
            bx(g, 0.03, 0.12, 0.03, 0.16, 0.35, 0.18, '#3fa66a');
            g = grp('ml_cactus');
            cy(g, 0.09, 0.07, 0.12, 0, 0.06, 0, '#e8a07a');
            cy(g, 0.055, 0.06, 0.2, 0, 0.22, 0, '#5cbf5a');
            sp(g, 0.055, 0, 0.32, 0, '#5cbf5a');
            eyes(g, 0.25, 0.055, 0.022, 0.01);
            sp(g, 0.02, 0, 0.37, 0, '#ff8fb0');
            g = grp('ml_mushroom');
            {
                cy(g, 0.05, 0.06, 0.14, 0, 0.07, 0, '#fffaf0');
                const cap = U.mesh(new THREE.SphereGeometry(0.13,14,8,0,Math.PI * 2,0,Math.PI / 2), new THREE.MeshBasicMaterial({
                    color: '#ff6b6b'
                }), 0, 0.13, 0, g);
                for (let k = 0; k < 5; k++)
                    sp(g, 0.022, Math.cos(k * 1.3) * 0.08, 0.2 + (k % 2) * 0.02, Math.sin(k * 1.3) * 0.08, '#fffaf0');
                g.userData.cap = cap.material;
            }
            g = grp('ml_snowglobe');
            cy(g, 0.09, 0.1, 0.06, 0, 0.03, 0, '#8a5a35');
            {
                const gl = new THREE.Mesh(U.sphereGeo(0.1, 14),new THREE.MeshToonMaterial({
                    color: '#cdeefc',
                    gradientMap: U.grad,
                    transparent: true,
                    opacity: 0.45
                }));
                gl.position.y = 0.15;
                g.add(gl);
            }
            U.mesh(new THREE.ConeGeometry(0.035,0.08,6), U.M('#3fa66a'), 0, 0.12, 0, g);
            sp(g, 0.025, 0.04, 0.09, 0.02, '#fffaf0');
            g = grp('ml_candle');
            for (let k = 0; k < 3; k++) {
                cy(g, 0.045, 0.045, 0.08 + k * 0.03, -0.1 + k * 0.1, 0.04 + k * 0.015, 0, ['#f2a0b5', '#fff3c4', '#c9b6ff'][k]);
                U.mesh(U.sphereGeo(0.012, 6), glow('#ffb347'), -0.1 + k * 0.1, 0.1 + k * 0.03, 0, g);
            }
            // street toy shop
            g = grp('ml_teddy');
            sp(g, 0.3, 0, 0.3, 0, '#b07a46', 1, 1.05, 0.9);
            sp(g, 0.22, 0, 0.72, 0.02, '#b07a46');
            for (const s2 of [-1, 1]) {
                sp(g, 0.08, s2 * 0.17, 0.9, 0, '#b07a46');
                sp(g, 0.05, s2 * 0.17, 0.9, 0.04, '#e8c79a');
                sp(g, 0.1, s2 * 0.3, 0.38, 0.06, '#b07a46', 1, 1.3, 1);
                sp(g, 0.11, s2 * 0.16, 0.08, 0.14, '#b07a46', 1, 0.8, 1.3);
            }
            sp(g, 0.09, 0, 0.66, 0.2, '#e8c79a', 1, 0.8, 0.7);
            sp(g, 0.03, 0, 0.69, 0.27, '#2c2620');
            eyes(g, 0.76, 0.19, 0.075, 0.025);
            sp(g, 0.16, 0, 0.3, 0.22, '#e8c79a', 1, 1.1, 0.4);
            cy(g, 0.13, 0.13, 0.05, 0, 0.53, 0.05, '#e0473a', 14);
            g = grp('ml_gasing');
            cy(g, 0.15, 0.04, 0.12, 0, 0.12, 0, '#8a5a35', 16);
            cy(g, 0.15, 0.15, 0.03, 0, 0.19, 0, '#e0473a', 16);
            cy(g, 0.03, 0.01, 0.06, 0, 0.04, 0, '#c9ced6', 8);
            cy(g, 0.02, 0.02, 0.06, 0, 0.23, 0, '#2c2620', 8);
            {
                const rope = U.mesh(new THREE.TorusGeometry(0.12,0.008,4,16), U.M('#f2e3c0'), 0.28, 0.01, 0, g);
                rope.rotation.x = Math.PI / 2;
            }
            g.userData.top = g.children[0];
            g = grp('ml_rccar');
            bx(g, 0.5, 0.1, 0.26, 0, 0.1, 0, '#e0473a');
            bx(g, 0.24, 0.08, 0.22, -0.04, 0.19, 0, '#1b1f2a');
            bx(g, 0.06, 0.04, 0.3, 0.24, 0.2, 0, '#e0473a');
            for (const [x,z] of [[-0.17, -0.15], [0.17, -0.15], [-0.17, 0.15], [0.17, 0.15]])
                cy(g, 0.06, 0.06, 0.05, x, 0.06, z, '#2c2620', 12).rotation.x = Math.PI / 2;
            cy(g, 0.005, 0.005, 0.25, -0.18, 0.3, 0.08, '#c9ced6', 4);
            bx(g, 0.14, 0.05, 0.1, 0.4, 0.03, 0.25, '#ffd34d');
            g = grp('ml_wau');
            {
                const st = cy(g, 0.012, 0.012, 0.7, 0, 0.35, 0, '#6b4428', 5);
                void st;
                const w = new THREE.Group();
                w.position.set(0, 0.85, 0);
                g.add(w);
                const shape = new THREE.Shape();
                shape.moveTo(0, 0.35);
                shape.quadraticCurveTo(0.45, 0.25, 0.42, 0.02);
                shape.quadraticCurveTo(0.2, 0.1, 0.12, 0);
                shape.quadraticCurveTo(0.3, -0.2, 0.18, -0.38);
                shape.lineTo(0, -0.25);
                shape.lineTo(-0.18, -0.38);
                shape.quadraticCurveTo(-0.3, -0.2, -0.12, 0);
                shape.quadraticCurveTo(-0.2, 0.1, -0.42, 0.02);
                shape.quadraticCurveTo(-0.45, 0.25, 0, 0.35);
                const wm = new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshBasicMaterial({
                    color: '#e0473a',
                    side: THREE.DoubleSide
                }));
                w.add(wm);
                const inner = new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshBasicMaterial({
                    color: '#ffd34d',
                    side: THREE.DoubleSide
                }));
                inner.scale.setScalar(0.6);
                inner.position.z = 0.005;
                w.add(inner);
                g.userData.wau2 = w;
            }
            g = grp('ml_figure');
            bx(g, 0.24, 0.04, 0.16, 0, 0.02, 0, '#1b1f2a');
            sp(g, 0.07, 0, 0.12, 0, '#ffd34d', 1, 1.1, 1);
            sp(g, 0.075, 0, 0.24, 0, '#ffe2c4');
            for (const s of [-1, 1]) {
                U.mesh(new THREE.ConeGeometry(0.03,0.07,4), U.M('#ff3fa4'), s * 0.05, 0.31, 0, g);
                sp(g, 0.012, s * 0.025, 0.25, 0.07, '#1b1f2a');
            }
            bx(g, 0.03, 0.01, 0.01, 0, 0.21, 0.072, '#e0473a');
            // a little monster with pointy ears
            // desk & room fun
            g = grp('ml_globe');
            cy(g, 0.08, 0.1, 0.03, 0, 0.015, 0, '#8a5a35');
            cy(g, 0.01, 0.01, 0.2, 0, 0.12, 0, '#c9a26a', 5);
            {
                const gb = new THREE.Mesh(U.sphereGeo(0.13, 16),U.M('#3d7fd1'));
                gb.position.y = 0.32;
                g.add(gb);
                for (let k = 0; k < 5; k++) {
                    const l = U.mesh(U.sphereGeo(0.05, 8), U.M('#3fa66a'), Math.cos(k * 1.4) * 0.11, Math.sin(k * 2.1) * 0.05, Math.sin(k * 1.4) * 0.11, gb);
                    l.scale.set(1, 0.6, 0.4);
                }
                g.userData.globe = gb;
            }
            g = grp('ml_clock');
            cy(g, 0.2, 0.2, 0.05, 0, 0.32, 0, '#e0473a', 24).rotation.x = Math.PI / 2;
            cy(g, 0.17, 0.17, 0.06, 0, 0.32, 0, '#fffaf0', 24).rotation.x = Math.PI / 2;
            {
                const h = bx(g, 0.02, 0.1, 0.02, 0, 0.36, 0.035, '#1b1f2a')
                  , m2 = bx(g, 0.012, 0.14, 0.02, 0.03, 0.34, 0.04, '#1b1f2a');
                m2.rotation.z = -0.8;
                g.userData.hand = m2;
            }
            bx(g, 0.3, 0.04, 0.14, 0, 0.02, 0, '#8a5a35');
            g = grp('ml_photo');
            for (let k = 0; k < 3; k++) {
                const f = bx(g, 0.2, 0.26, 0.03, -0.24 + k * 0.24, 0.15, 0, ['#c9a26a', '#2c2620', '#fffaf0'][k]);
                f.rotation.x = -0.12;
                const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.15,0.2),glow(['#9fd7ff', '#ffd3a0', '#c6f0c0'][k]));
                pic.position.set(-0.24 + k * 0.24, 0.155, 0.02);
                pic.rotation.x = -0.12;
                g.add(pic);
            }
            g = grp('ml_books');
            bx(g, 0.8, 0.9, 0.05, 0, 0.45, -0.13, '#6b4428');
            for (const x of [-0.39, 0.39])
                bx(g, 0.04, 0.9, 0.3, x, 0.45, 0, '#6b4428');
            for (const y of [0.04, 0.46, 0.88])
                bx(g, 0.8, 0.04, 0.3, 0, y, 0, '#6b4428');
            // an open shelf for (let r = 0; r < 2; r++) for (let q = 0; q < 8; q++) bx(g, 0.07, 0.28, 0.22, -0.3 + q * 0.085, 0.24 + r * 0.42, 0.02, ['#e0473a', '#3d7fd1', '#ffd34d', '#3fa66a', '#8e6cc7', '#fffaf0', '#f08a3c', '#2c2620'][(q + r * 3) % 8]);
            // appliances
            g = grp('ml_tv75');
            bx(g, 2.0, 0.4, 0.45, 0, 0.2, 0, '#2c2620');
            bx(g, 1.9, 1.1, 0.06, 0, 1.0, -0.05, '#111318');
            {
                const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.0),new THREE.MeshBasicMaterial({
                    color: '#3d7fd1'
                }));
                sc.position.set(0, 1.0, -0.015);
                g.add(sc);
                g.userData.screen = sc.material;
            }
            g = grp('ml_washer');
            bx(g, 0.62, 0.85, 0.6, 0, 0.43, 0, '#f4f6f8');
            cy(g, 0.21, 0.21, 0.04, 0, 0.42, 0.3, '#9aa3ad', 20).rotation.x = Math.PI / 2;
            cy(g, 0.16, 0.16, 0.05, 0, 0.42, 0.3, '#7cc8ef', 20).rotation.x = Math.PI / 2;
            bx(g, 0.5, 0.08, 0.02, 0, 0.78, 0.3, '#5d6470');
            g = grp('ml_aircond');
            bx(g, 1.0, 0.3, 0.24, 0, 2.2, 0, '#fdfdfd');
            bx(g, 0.9, 0.03, 0.02, 0, 2.08, 0.12, '#c9ced6');
            U.mesh(U.sphereGeo(0.015, 6), glow('#3fe08a'), 0.42, 2.28, 0.125, g);
            g = grp('ml_speaker');
            cy(g, 0.09, 0.1, 0.2, 0, 0.1, 0, '#2c2620', 20);
            {
                const r = new THREE.Mesh(new THREE.TorusGeometry(0.075,0.01,6,20),glow('#4fc3ff'));
                r.rotation.x = Math.PI / 2;
                r.position.y = 0.205;
                g.add(r);
                g.userData.ring = r.material;
            }
            g = grp('ml_console');
            bx(g, 1.2, 0.35, 0.4, 0, 0.18, 0, '#fffaf0');
            bx(g, 0.1, 0.32, 0.26, -0.35, 0.52, 0, '#fdfdfd');
            bx(g, 0.04, 0.33, 0.26, -0.3, 0.52, 0, '#1b1f2a');
            bx(g, 0.18, 0.04, 0.1, 0.2, 0.38, 0.08, '#1b1f2a');
            for (const s of [-1, 1])
                sp(g, 0.025, 0.2 + s * 0.06, 0.4, 0.08, '#1b1f2a');
            g = grp('ml_robovac');
            {
                const rv = new THREE.Group();
                g.add(rv);
                cy(rv, 0.17, 0.17, 0.08, 0, 0.04, 0, '#2c2620', 22);
                cy(rv, 0.05, 0.05, 0.02, 0, 0.09, 0.06, '#9aa3ad');
                U.mesh(U.sphereGeo(0.015, 6), glow('#3fe08a'), 0, 0.09, 0.13, rv);
                g.userData.vac = rv;
            }
            g = grp('ml_ricecooker');
            cy(g, 0.15, 0.15, 0.2, 0, 0.1, 0, '#fffaf0', 18);
            cy(g, 0.15, 0.14, 0.05, 0, 0.225, 0, '#f2a0b5', 18);
            bx(g, 0.06, 0.03, 0.04, 0, 0.26, 0.1, '#5d6470');
            g = grp('ml_microwave');
            bx(g, 0.5, 0.3, 0.36, 0, 0.15, 0, '#1b1f2a');
            bx(g, 0.32, 0.22, 0.01, -0.06, 0.15, 0.18, '#3a3f4b');
            bx(g, 0.08, 0.22, 0.01, 0.19, 0.15, 0.18, '#5d6470');
            g = grp('ml_airfryer');
            cy(g, 0.14, 0.16, 0.3, 0, 0.15, 0, '#2c2620', 18);
            bx(g, 0.16, 0.12, 0.04, 0, 0.12, 0.15, '#1b1f2a');
            bx(g, 0.08, 0.03, 0.06, 0, 0.12, 0.18, '#5d6470');
            U.mesh(U.sphereGeo(0.012, 6), glow('#ff8a3c'), 0, 0.27, 0.12, g);
            g = grp('ml_coffee');
            bx(g, 0.3, 0.36, 0.34, 0, 0.18, 0, '#9aa3ad');
            bx(g, 0.18, 0.06, 0.16, 0, 0.3, 0.12, '#5d6470');
            cy(g, 0.04, 0.035, 0.07, 0, 0.07, 0.12, '#fffaf0');
            cy(g, 0.01, 0.01, 0.06, 0, 0.24, 0.13, '#2c2620', 5);
            g = grp('ml_fanstand');
            cy(g, 0.13, 0.15, 0.04, 0, 0.02, 0, '#9aa3ad');
            cy(g, 0.04, 0.04, 0.6, 0, 0.32, 0, '#9aa3ad');
            {
                const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2,0.05,10,28),U.M('#6b2a8e'));
                ring.position.set(0, 0.84, 0);
                g.add(ring);
            }
            // decor & furniture
            g = grp('ml_laptopdesk');
            bx(g, 1.2, 0.05, 0.6, 0, 0.75, 0, '#e9e2d0');
            for (const [x,z] of [[-0.55, -0.25], [0.55, -0.25], [-0.55, 0.25], [0.55, 0.25]])
                cy(g, 0.025, 0.025, 0.75, x, 0.37, z, '#2c2620', 6);
            bx(g, 0.34, 0.015, 0.24, 0, 0.785, 0.05, '#c9ced6');
            {
                const s2 = bx(g, 0.34, 0.22, 0.012, 0, 0.9, -0.07, '#c9ced6');
                s2.rotation.x = -0.2;
                const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.3,0.18),glow('#9fd7ff'));
                sc.position.set(0, 0.9, -0.06);
                sc.rotation.x = -0.2;
                g.add(sc);
            }
            cy(g, 0.04, 0.035, 0.09, 0.42, 0.82, 0.1, '#e0473a');
            g = grp('ml_rug');
            cy(g, 0.9, 0.9, 0.02, 0, 0.01, 0, '#e8b4a0', 28);
            cy(g, 0.65, 0.65, 0.022, 0, 0.012, 0, '#f4e3c8', 28);
            cy(g, 0.35, 0.35, 0.024, 0, 0.014, 0, '#d98a6a', 28);
            g = grp('ml_mirror');
            bx(g, 0.62, 1.7, 0.06, 0, 0.9, 0, '#c9a26a');
            {
                const m2 = new THREE.Mesh(new THREE.PlaneGeometry(0.52,1.6),new THREE.MeshBasicMaterial({
                    color: '#dceef8'
                }));
                m2.position.set(0, 0.9, 0.035);
                g.add(m2);
            }
            bx(g, 0.5, 0.04, 0.3, 0, 0.02, -0.1, '#8a5a35');
            g = grp('ml_plant');
            cy(g, 0.2, 0.16, 0.36, 0, 0.18, 0, '#fffaf0');
            cy(g, 0.025, 0.025, 0.9, 0, 0.75, 0, '#6b4428', 6);
            for (let k = 0; k < 9; k++)
                sp(g, 0.14, Math.cos(k * 0.8) * 0.2, 0.9 + (k % 4) * 0.18, Math.sin(k * 0.8) * 0.2, k % 2 ? '#3f8a4a' : '#5aa15a', 1, 0.6, 1.4);
            g = grp('ml_beanbag');
            sp(g, 0.42, 0, 0.3, 0, '#e0473a', 1.1, 0.75, 1.1);
            sp(g, 0.3, 0, 0.42, -0.18, '#c8302a', 1, 0.9, 0.8);
            g = grp('ml_bed');
            bx(g, 1.6, 0.3, 2.0, 0, 0.15, 0, '#8a5a35');
            bx(g, 1.5, 0.2, 1.9, 0, 0.4, 0.02, '#fffaf0');
            bx(g, 1.5, 0.08, 1.2, 0, 0.53, 0.35, '#7cc8ef');
            for (const x of [-0.4, 0.4])
                bx(g, 0.55, 0.14, 0.32, x, 0.57, -0.72, '#fffaf0');
            bx(g, 1.6, 0.8, 0.1, 0, 0.55, -1.0, '#6b4428');
            g = grp('ml_gamingchair');
            bx(g, 0.55, 0.12, 0.55, 0, 0.5, 0, '#1b1f2a');
            bx(g, 0.5, 0.75, 0.12, 0, 0.92, -0.25, '#1b1f2a');
            bx(g, 0.18, 0.7, 0.13, 0, 0.92, -0.24, '#e0473a');
            cy(g, 0.04, 0.04, 0.4, 0, 0.25, 0, '#5d6470', 6);
            for (let k = 0; k < 5; k++) {
                const a = k * 1.256;
                bx(g, 0.3, 0.04, 0.05, Math.cos(a) * 0.15, 0.05, Math.sin(a) * 0.15, '#5d6470').rotation.y = -a;
            }
            if (MGC.MYSTERY)
                for (const d of MGC.MYSTERY.DECO)
                    MGC.MYSTERY.buildDeco(d.id, grp(d.id));
            // 🎁 the shiny mystery deco
            g = grp('ml_neon');
            {
                const nm = new THREE.MeshBasicMaterial({
                    color: '#ff3fa4'
                });
                bx(g, 0.9, 0.42, 0.04, 0, 1.5, 0, '#1b1f2a');
                const t2 = canvasTex(256, 128, (x) => {
                    x.fillStyle = '#1b1f2a';
                    x.fillRect(0, 0, 256, 128);
                    x.font = 'bold 64px Fredoka, sans-serif';
                    x.textAlign = 'center';
                    x.textBaseline = 'middle';
                    x.shadowColor = '#ff3fa4';
                    x.shadowBlur = 18;
                    x.fillStyle = '#ffd0ec';
                    x.fillText('LEPAK', 128, 66);
                }
                );
                const p2 = new THREE.Mesh(new THREE.PlaneGeometry(0.86,0.38),new THREE.MeshBasicMaterial({
                    map: t2
                }));
                p2.position.set(0, 1.5, 0.025);
                g.add(p2);
                g.userData.neon = p2;
            }
        }
        // 🏡 deco pieces (Japandi / tropical modern / heritage Malay & Peranakan): built at the centre, wall pieces on the back wall
        {
            const bx = (g, w, h, d, x, y, z, c) => U.mesh(U.roundedBox(w, h, d, Math.min(w, h, d) * 0.18), U.M(c), x, y, z, g);
            const sp = (g, r, x, y, z, c, sx=1, sy=1, sz=1) => {
                const m = U.mesh(U.sphereGeo(r, 12), U.M(c), x, y, z, g);
                m.scale.set(sx, sy, sz);
                return m;
            }
            ;
            const cy = (g, rt, rb, h, x, y, z, c, seg=14) => U.mesh(U.cylGeo(rt, rb, h, seg), U.M(c), x, y, z, g);
            const pl = (g, w, h, tex, x, y, z, basic) => {
                const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h),basic ? new THREE.MeshBasicMaterial({
                    map: tex
                }) : new THREE.MeshToonMaterial({
                    map: tex,
                    gradientMap: U.grad
                }));
                m.position.set(x, y, z);
                g.add(m);
                return m;
            }
            ;
            const OAK = '#c9a26a'
              , OAKD = '#a77f4c'
              , WALL = -5.96;
            let g;
            // Japandi
            g = grp('dk_sofajp');
            bx(g, 2.5, 0.18, 1.0, 0, 0.22, 0, OAK);
            for (const x of [-0.6, 0.6]) {
                bx(g, 1.15, 0.2, 0.82, x, 0.41, 0.06, '#e8dfcf');
                bx(g, 1.12, 0.5, 0.22, x, 0.7, -0.36, '#ddd2bd');
            }
            for (const x of [-1.25, 1.25])
                bx(g, 0.12, 0.42, 1.0, x, 0.42, 0, OAKD);
            for (const [x,z] of [[-1.1, -0.4], [1.1, -0.4], [-1.1, 0.4], [1.1, 0.4]])
                cy(g, 0.04, 0.03, 0.14, x, 0.07, z, OAKD, 6);
            bx(g, 0.4, 0.35, 0.14, -0.75, 0.68, -0.18, '#9aaa86');
            bx(g, 0.36, 0.32, 0.13, 0.8, 0.66, -0.18, '#c98a6a');
            g = grp('dk_mejarendah');
            bx(g, 1.4, 0.07, 0.8, 0, 0.34, 0, OAK);
            for (const [x,z] of [[-0.62, -0.33], [0.62, -0.33], [-0.62, 0.33], [0.62, 0.33]])
                bx(g, 0.07, 0.31, 0.07, x, 0.16, z, OAKD);
            for (const [z,c] of [[-0.75, '#7f8f6a'], [0.75, '#d9cbb0']])
                bx(g, 0.62, 0.08, 0.62, 0, 0.04, z, c);
            cy(g, 0.09, 0.11, 0.13, 0.25, 0.44, 0, '#2c2620', 10);
            cy(g, 0.012, 0.012, 0.1, 0.36, 0.47, 0, '#2c2620', 5).rotation.z = -0.9;
            for (const x of [-0.15, -0.35])
                cy(g, 0.04, 0.035, 0.06, x, 0.41, 0.1, '#efe6d6', 8);
            g = grp('dk_lantern');
            cy(g, 0.16, 0.18, 0.04, 0, 0.02, 0, '#2c2620');
            cy(g, 0.015, 0.015, 0.75, 0, 0.4, 0, '#2c2620', 5);
            {
                const glow = sp(g, 0.32, 0, 1.05, 0, '#fff1d0', 1, 1.3, 1);
                glow.material = new THREE.MeshBasicMaterial({
                    color: '#fff1d0'
                });
                for (let k = 0; k < 5; k++) {
                    const r2 = U.mesh(new THREE.TorusGeometry(0.32 * Math.sin((k + 1) / 6 * Math.PI),0.006,4,20), U.M('#d8c8a8'), 0, 1.05 + Math.cos((k + 1) / 6 * Math.PI) * 0.42, 0, g);
                    r2.rotation.x = Math.PI / 2;
                }
            }
            g = grp('dk_cermin');
            {
                const fr = new THREE.Group();
                fr.rotation.x = -0.08;
                fr.position.y = 0;
                g.add(fr);
                bx(fr, 0.9, 1.5, 0.06, 0, 0.8, 0, OAK);
                const top = cy(fr, 0.45, 0.45, 0.06, 0, 1.55, 0, OAK, 20);
                top.rotation.x = Math.PI / 2;
                const mm = new THREE.MeshBasicMaterial({
                    color: '#dceef5'
                });
                const m1 = new THREE.Mesh(new THREE.PlaneGeometry(0.76,1.4),mm);
                m1.position.set(0, 0.82, 0.035);
                fr.add(m1);
                const m2 = new THREE.Mesh(new THREE.CircleGeometry(0.38,20,0,Math.PI),mm);
                m2.position.set(0, 1.52, 0.035);
                fr.add(m2);
                bx(fr, 0.6, 0.05, 0.3, 0, 0.03, -0.12, OAKD);
            }
            g = grp('dk_bonsai');
            bx(g, 0.6, 0.5, 0.4, 0, 0.25, 0, OAKD);
            bx(g, 0.42, 0.12, 0.28, 0, 0.56, 0, '#2c2620');
            {
                const t1 = cy(g, 0.04, 0.06, 0.32, 0.03, 0.75, 0, '#6b4428', 6);
                t1.rotation.z = 0.35;
                const t2 = cy(g, 0.03, 0.04, 0.26, -0.06, 0.95, 0, '#6b4428', 6);
                t2.rotation.z = -0.6;
                for (const [x,y,z,r] of [[-0.18, 1.05, 0, 0.16], [0.1, 1.0, 0.05, 0.14], [0.02, 1.15, -0.04, 0.13], [-0.05, 0.98, 0.1, 0.1]])
                    sp(g, r, x, y, z, '#4f8a4a', 1.3, 0.55, 1.1);
            }
            // tropical modern
            g = grp('dk_kerusitelur');
            {
                cy(g, 0.42, 0.45, 0.06, 0, 0.03, 0, '#2c2620', 20);
                const pole = cy(g, 0.035, 0.035, 2.0, -0.3, 1.0, 0, '#2c2620', 6);
                pole.rotation.z = 0.12;
                bx(g, 0.7, 0.05, 0.05, -0.05, 1.98, 0, '#2c2620');
                cy(g, 0.01, 0.01, 0.4, 0.2, 1.78, 0, '#5d6470', 4);
                const egg = new THREE.Group();
                egg.position.set(0.2, 1.58, 0);
                g.add(egg);
                const shell = new THREE.Mesh(new THREE.SphereGeometry(0.55,16,12,-Math.PI * 0.75,Math.PI * 1.5),new THREE.MeshToonMaterial({
                    color: '#c9a26a',
                    gradientMap: U.grad,
                    side: THREE.DoubleSide
                }));
                shell.scale.set(1, 1.25, 0.95);
                shell.position.y = -0.7;
                egg.add(shell);
                const ring = U.mesh(new THREE.TorusGeometry(0.5,0.03,6,20), U.M('#a77f4c'), 0, -0.7, 0.12, egg);
                ring.scale.set(1, 1.25, 1);
                sp(egg, 0.42, 0, -0.98, 0.05, '#f6f1e7', 1, 0.3, 0.9);
                sp(egg, 0.16, -0.18, -0.75, -0.25, '#9aaa86', 1, 1, 0.5);
                g.userData.egg = egg;
            }
            g = grp('dk_terrazzo');
            {
                const tz = canvasTex(128, 128, MGC.HOME_FLOORS.find(q => q.id === 'terrazzo').draw);
                const top = new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.55,0.06,28),[new THREE.MeshToonMaterial({
                    color: '#e9e4da',
                    gradientMap: U.grad
                }), new THREE.MeshToonMaterial({
                    map: tz,
                    gradientMap: U.grad
                }), new THREE.MeshToonMaterial({
                    map: tz,
                    gradientMap: U.grad
                })]);
                top.position.y = 0.42;
                g.add(top);
                cy(g, 0.2, 0.28, 0.39, 0, 0.2, 0, '#d8d2c6', 16);
                sp(g, 0.08, 0.15, 0.52, 0.1, '#5f9a5a');
                cy(g, 0.05, 0.06, 0.12, 0.15, 0.51, 0.1, '#efe6d6', 10);
            }
            g = grp('dk_pendant');
            {
                cy(g, 0.006, 0.006, 1.2, 0, 3.8, 0, '#2c2620', 4);
                const dome = new THREE.Mesh(new THREE.SphereGeometry(0.45,18,10,0,Math.PI * 2,0,Math.PI / 2),new THREE.MeshToonMaterial({
                    color: '#c9a26a',
                    gradientMap: U.grad,
                    side: THREE.DoubleSide
                }));
                dome.position.y = 2.95;
                dome.scale.y = 0.75;
                g.add(dome);
                const bulb = new THREE.Mesh(U.sphereGeo(0.1, 10),new THREE.MeshBasicMaterial({
                    color: '#ffe8a8'
                }));
                bulb.position.y = 2.92;
                g.add(bulb);
                for (let k = 0; k < 8; k++) {
                    const r2 = U.mesh(new THREE.TorusGeometry(0.45 * Math.cos(k / 8 * Math.PI / 2),0.008,4,22), U.M('#a77f4c'), 0, 2.95 + Math.sin(k / 8 * Math.PI / 2) * 0.33, 0, g);
                    r2.rotation.x = Math.PI / 2;
                }
            }
            g = grp('dk_pisang');
            {
                cy(g, 0.3, 0.24, 0.5, 0, 0.25, 0, '#f2efe8', 16);
                cy(g, 0.28, 0.28, 0.03, 0, 0.5, 0, '#5a3a22', 16);
                for (let k = 0; k < 7; k++) {
                    const a = k * 0.9
                      , h = 1.0 + (k % 3) * 0.3
                      , stem = cy(g, 0.02, 0.025, h, Math.cos(a) * 0.08, 0.5 + h / 2, Math.sin(a) * 0.08, '#4f7a3a', 5);
                    stem.rotation.z = Math.cos(a) * 0.15;
                    stem.rotation.x = -Math.sin(a) * 0.15;
                    const lf = sp(g, 0.5, Math.cos(a) * 0.22, 0.5 + h + 0.2, Math.sin(a) * 0.22, k % 2 ? '#3f7a4f' : '#5f9a5a', 0.3, 0.06, 1);
                    lf.rotation.y = -a;
                    lf.rotation.z = 0.5;
                }
            }
            g = grp('dk_permaidani');
            {
                const t = canvasTex(128, 128, (x) => {
                    x.fillStyle = '#d8c39a';
                    x.fillRect(0, 0, 128, 128);
                    for (let k = 0; k < 14; k++) {
                        x.strokeStyle = k % 3 ? 'rgba(150,115,70,.35)' : 'rgba(255,255,255,.35)';
                        x.lineWidth = 2;
                        x.beginPath();
                        x.arc(64, 64, 6 + k * 4.3, 0, 7);
                        x.stroke();
                    }
                }
                );
                const m = new THREE.Mesh(new THREE.CircleGeometry(1.15,36),new THREE.MeshToonMaterial({
                    map: t,
                    gradientMap: U.grad
                }));
                m.rotation.x = -Math.PI / 2;
                m.position.y = 0.012;
                g.add(m);
            }
            // heritage: Peranakan, kampung Melayu, batik & songket
            g = grp('dk_almariperanakan');
            {
                bx(g, 1.4, 1.85, 0.55, 0, 1.08, 0, '#3f7f6a');
                for (const [x,y] of [[-0.33, 1.4], [0.33, 1.4]]) {
                    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.75),new THREE.MeshBasicMaterial({
                        color: '#cfe8e0'
                    }));
                    gl.position.set(x, y, 0.28);
                    g.add(gl);
                    bx(g, 0.56, 0.04, 0.03, x, y + 0.4, 0.29, '#c9a24a');
                    bx(g, 0.56, 0.04, 0.03, x, y - 0.4, 0.29, '#c9a24a');
                }
                for (const x of [-0.33, 0.33])
                    bx(g, 0.56, 0.5, 0.03, x, 0.62, 0.285, '#356b59');
                bx(g, 1.5, 0.12, 0.6, 0, 2.06, 0, '#c9a24a');
                bx(g, 0.8, 0.14, 0.05, 0, 2.18, 0.2, '#b8483a');
                for (const [x,z] of [[-0.62, -0.22], [0.62, -0.22], [-0.62, 0.22], [0.62, 0.22]])
                    cy(g, 0.05, 0.04, 0.16, x, 0.08, z, '#2c2620', 6);
                for (const x of [-0.06, 0.06])
                    sp(g, 0.025, x, 1.05, 0.3, '#c9a24a');
            }
            g = grp('dk_pangkin');
            {
                const wood = '#8a5a35';
                bx(g, 2.0, 0.1, 1.0, 0, 0.45, 0, wood);
                for (let k = -4; k <= 4; k++)
                    bx(g, 0.02, 0.012, 0.98, k * 0.22, 0.505, 0, '#6b4428');
                for (const [x,z] of [[-0.9, -0.42], [0.9, -0.42], [-0.9, 0.42], [0.9, 0.42]])
                    bx(g, 0.1, 0.42, 0.1, x, 0.21, z, '#6b4428');
                const t = canvasTex(64, 64, (x) => {
                    for (let i = 0; i < 8; i++)
                        for (let j = 0; j < 8; j++) {
                            x.fillStyle = (i + j) % 2 ? '#d9b46a' : '#b8483a';
                            x.fillRect(i * 8, j * 8, 8, 8);
                        }
                }
                );
                const mat = new THREE.Mesh(new THREE.PlaneGeometry(1.3,0.8),new THREE.MeshToonMaterial({
                    map: t,
                    gradientMap: U.grad
                }));
                mat.rotation.x = -Math.PI / 2;
                mat.position.set(-0.2, 0.515, 0);
                g.add(mat);
                bx(g, 0.5, 0.14, 0.3, 0.65, 0.58, -0.25, '#f2c14e');
            }
            g = grp('dk_tempayan');
            {
                sp(g, 0.38, 0, 0.45, 0, '#8a4b2a', 1, 1.15, 1);
                cy(g, 0.17, 0.2, 0.14, 0, 0.92, 0, '#7a4024', 14);
                U.mesh(new THREE.TorusGeometry(0.18,0.03,6,16), U.M('#7a4024'), 0, 0.99, 0, g).rotation.x = Math.PI / 2;
                U.mesh(new THREE.TorusGeometry(0.39,0.025,6,24), U.M('#c9a24a'), 0, 0.55, 0, g).rotation.x = Math.PI / 2;
                cy(g, 0.22, 0.26, 0.06, 0, 0.03, 0, '#6b4428', 14);
            }
            g = grp('dk_batik');
            {
                const t = canvasTex(192, 128, (x, w, h) => {
                    x.fillStyle = '#f4e3c3';
                    x.fillRect(0, 0, w, h);
                    x.fillStyle = '#e8c9a0';
                    for (let i = 0; i < 6; i++) {
                        x.beginPath();
                        x.arc(20 + i * 32, 110, 18, 0, 7);
                        x.fill();
                    }
                    const flower = (cx, cy, r, c) => {
                        x.fillStyle = c;
                        for (let k = 0; k < 5; k++) {
                            const a = k * 1.2566 - 1.57;
                            x.beginPath();
                            x.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.55, r * 0.32, a, 0, 7);
                            x.fill();
                        }
                        x.fillStyle = '#ffd34d';
                        x.beginPath();
                        x.arc(cx, cy, r * 0.18, 0, 7);
                        x.fill();
                        x.strokeStyle = '#ffd34d';
                        x.lineWidth = 2;
                        x.beginPath();
                        x.moveTo(cx, cy);
                        x.lineTo(cx + r * 0.5, cy - r * 0.7);
                        x.stroke();
                    }
                    ;
                    x.strokeStyle = '#5f7a3a';
                    x.lineWidth = 3;
                    x.beginPath();
                    x.moveTo(10, 120);
                    x.bezierCurveTo(60, 60, 120, 110, 182, 20);
                    x.stroke();
                    flower(60, 55, 30, '#c8202a');
                    flower(130, 70, 24, '#b8483a');
                    flower(160, 30, 16, '#e0473a');
                    x.strokeStyle = '#8a3b12';
                    x.lineWidth = 6;
                    x.strokeRect(3, 3, w - 6, h - 6);
                }
                );
                bx(g, 1.7, 1.12, 0.05, 0, 2.0, WALL - 0.02, '#6b4428');
                pl(g, 1.6, 1.02, t, 0, 2.0, WALL + 0.01);
            }
            g = grp('dk_songket');
            {
                const t = canvasTex(64, 128, (x, w, h) => {
                    x.fillStyle = '#7a1f3a';
                    x.fillRect(0, 0, w, h);
                    x.fillStyle = '#d4af37';
                    for (let j = 0; j < 8; j++)
                        for (let i = 0; i < 4; i++) {
                            const cx = 8 + i * 16
                              , cy2 = 10 + j * 15;
                            x.beginPath();
                            x.moveTo(cx, cy2 - 5);
                            x.lineTo(cx + 5, cy2);
                            x.lineTo(cx, cy2 + 5);
                            x.lineTo(cx - 5, cy2);
                            x.closePath();
                            x.fill();
                        }
                    x.fillRect(0, 0, w, 4);
                    x.fillRect(0, h - 10, w, 6);
                    for (let i = 0; i < 8; i++)
                        x.fillRect(i * 8 + 2, h - 4, 3, 4);
                }
                );
                pl(g, 0.8, 1.6, t, 0, 1.9, WALL + 0.02);
                const rod = cy(g, 0.025, 0.025, 1.0, 0, 2.72, WALL + 0.06, '#c9a24a', 6);
                rod.rotation.z = Math.PI / 2;
                for (const x of [-0.5, 0.5])
                    sp(g, 0.04, x, 2.72, WALL + 0.06, '#c9a24a');
            }
            g = grp('dk_rakdinding');
            {
                for (const y of [1.55, 2.15]) {
                    bx(g, 1.4, 0.05, 0.26, 0, y, WALL + 0.14, OAK);
                }
                for (const [x,y] of [[-0.45, 1.55], [0.4, 2.15]]) {
                    cy(g, 0.09, 0.07, 0.14, x, y + 0.1, WALL + 0.14, '#f2efe8', 10);
                    for (let k = 0; k < 6; k++)
                        sp(g, 0.055, x + Math.sin(k) * 0.05, y + 0.08 - k * 0.09, WALL + 0.2 + Math.cos(k) * 0.03, k % 2 ? '#4f8a4a' : '#6faa5a');
                }
                for (let k = 0; k < 5; k++)
                    bx(g, 0.06, 0.2 + (k % 2) * 0.05, 0.16, 0.0 + k * 0.08, 1.68, WALL + 0.14, ['#b8483a', '#3d7fa6', '#e3b74f', '#2f6b55', '#efe6d6'][k]);
                cy(g, 0.06, 0.05, 0.18, -0.3, 2.27, WALL + 0.14, '#d99a7a', 10);
            }
            g = grp('dk_kabinettv');
            {
                bx(g, 2.0, 0.48, 0.45, 0, 0.32, 0, OAK);
                for (let k = 0; k < 18; k++)
                    bx(g, 0.03, 0.4, 0.01, -0.85 + k * 0.1, 0.32, 0.228, OAKD);
                for (const [x,z] of [[-0.9, -0.15], [0.9, -0.15], [-0.9, 0.15], [0.9, 0.15]])
                    cy(g, 0.025, 0.02, 0.08, x, 0.04, z, '#2c2620', 6);
                sp(g, 0.11, -0.7, 0.67, 0, '#efe6d6', 1, 1.3, 1);
                cy(g, 0.008, 0.008, 0.3, -0.7, 0.88, 0, '#8a6a4a', 4);
                for (let k = 0; k < 3; k++)
                    bx(g, 0.2, 0.03, 0.14, 0.6, 0.575 + k * 0.03, 0, ['#2f6b55', '#d99a7a', '#efe6d6'][k]);
            }
            // 🎨 the five newer themes. Shiny metal / gold uses the trophies' gleaming "matcap" paint (plain colour before it loads)
            const SHN = k => (MGC.trophyMat ? MGC.trophyMat(k) : U.M(k === 'silver' ? '#d9dee6' : '#f2c94c'));
            const GLW = c => new THREE.MeshBasicMaterial({
                color: c
            });
            const mb = (g, w, h, d, x, y, z, m) => U.mesh(U.roundedBox(w, h, d, Math.min(w, h, d) * 0.18), m, x, y, z, g);
            const mc = (g, rt, rb, h, x, y, z, m, seg=16) => U.mesh(U.cylGeo(rt, rb, h, seg), m, x, y, z, g);
            // kawaii pastel
            g = grp('th_katilawan');
            {
                bx(g, 1.7, 0.3, 2.1, 0, 0.18, 0, '#fff4fb');
                bx(g, 1.6, 0.2, 2.0, 0, 0.42, 0.02, '#ffffff');
                bx(g, 1.6, 0.1, 1.2, 0, 0.56, 0.35, '#ffc8dd');
                for (const x of [-0.4, 0.4])
                    bx(g, 0.55, 0.16, 0.34, x, 0.6, -0.72, '#cdb4ff');
                for (const [x,y,r] of [[-0.62, 0.95, 0.3], [0, 1.12, 0.42], [0.62, 0.95, 0.3], [-0.32, 0.8, 0.3], [0.32, 0.8, 0.3]])
                    sp(g, r, x, y, -1.0, '#ffffff', 1, 0.85, 0.32);
                for (let k = 0; k < 5; k++)
                    U.mesh(new THREE.OctahedronGeometry(0.05), GLW(['#ffd34d', '#ff9ecf', '#9ecbff'][k % 3]), -0.6 + k * 0.3, 1.5 + Math.sin(k * 1.7) * 0.08, -0.98, g);
            }
            g = grp('th_sofapink');
            {
                bx(g, 2.0, 0.4, 0.9, 0, 0.28, 0, '#ffb3d1');
                bx(g, 2.0, 0.62, 0.26, 0, 0.74, -0.32, '#ff9ec7');
                for (const x of [-1.0, 1.0]) {
                    const a = cy(g, 0.21, 0.21, 0.9, x, 0.5, 0, '#ff9ec7');
                    a.rotation.x = Math.PI / 2;
                }
                for (const x of [-0.46, 0.46])
                    bx(g, 0.84, 0.14, 0.62, x, 0.55, 0.06, '#ffc8dd');
                sp(g, 0.16, -0.62, 0.78, -0.12, '#cdb4ff');
                sp(g, 0.16, 0.62, 0.78, -0.12, '#b5f0d8');
                for (const x of [-0.85, 0.85])
                    for (const z of [-0.3, 0.3])
                        mc(g, 0.04, 0.03, 0.1, x, 0.05, z, SHN('gold'), 8);
            }
            g = grp('th_solek');
            {
                bx(g, 1.1, 0.06, 0.5, 0, 0.78, 0, '#ffffff');
                for (const x of [-0.5, 0.5])
                    for (const z of [-0.2, 0.2])
                        mc(g, 0.025, 0.02, 0.76, x, 0.38, z, SHN('gold'), 6);
                bx(g, 0.45, 0.24, 0.42, 0.28, 0.62, 0, '#ffd1e3');
                const fr = mb(g, 0.8, 0.95, 0.04, 0, 1.33, -0.2, U.M('#ffd1e3'));
                void fr;
                const mir = new THREE.Mesh(new THREE.PlaneGeometry(0.66,0.8),new THREE.MeshBasicMaterial({
                    color: '#e6f4fb'
                }));
                mir.position.set(0, 1.33, -0.175);
                g.add(mir);
                for (let k = 0; k < 10; k++) {
                    const t = k / 9
                      , x = k < 4 ? -0.36 : k > 5 ? 0.36 : -0.36 + (k - 3) * 0.24
                      , y = k < 4 ? 0.95 + k * 0.25 : k > 5 ? 0.95 + (9 - k) * 0.25 : 1.78;
                    void t;
                    U.mesh(U.sphereGeo(0.035, 8), GLW('#fff6c8'), x, y, -0.16, g);
                }
                sp(g, 0.06, -0.3, 0.86, 0.05, '#ff5fa2');
                mc(g, 0.03, 0.03, 0.12, -0.15, 0.87, 0.05, SHN('gold'), 8);
                bx(g, 0.5, 0.36, 0.4, 0, 0.42, 0.5, '#ffb3d1');
            }
            g = grp('th_rakpelangi');
            {
                const cols = ['#ff8fa3', '#ffc078', '#ffe066', '#8ce99a', '#74c0fc', '#b197fc'];
                cols.forEach( (c, k) => {
                    const r = 0.95 - k * 0.13
                      , arc = U.mesh(new THREE.TorusGeometry(r,0.06,8,24,Math.PI), U.M(c), 0, 0.05, 0, g);
                    arc.scale.z = 3;
                }
                );
                for (const [x,y,c] of [[-0.55, 0.32, '#ffffff'], [0.5, 0.42, '#ffd1e3'], [0, 0.78, '#cdb4ff']])
                    sp(g, 0.09, x, y, 0, c);
                U.mesh(new THREE.OctahedronGeometry(0.07), SHN('crystal'), 0.25, 0.25, 0.05, g);
            }
            g = grp('th_lampubulan');
            {
                mc(g, 0.12, 0.14, 0.06, 0, 0.03, 0, U.M('#c9a26a'), 14);
                mc(g, 0.02, 0.02, 0.2, 0, 0.14, 0, U.M('#c9a26a'), 6);
                const moon = U.mesh(U.sphereGeo(0.24, 18), GLW('#fff3c4'), 0, 0.48, 0, g);
                void moon;
                for (const [x,y,r] of [[0.08, 0.55, 0.05], [-0.07, 0.42, 0.04], [0.02, 0.36, 0.03]])
                    U.mesh(U.sphereGeo(r, 8), GLW('#efe0a8'), x, y, 0.2, g);
                const st = U.mesh(new THREE.OctahedronGeometry(0.06), SHN('gold'), 0.3, 0.75, 0, g);
                g.userData.glow = moon;
                void st;
            }
            g = grp('th_permaidanihati');
            {
                const t = canvasTex(128, 128, (x) => {
                    x.clearRect(0, 0, 128, 128);
                    x.fillStyle = '#ffc8dd';
                    x.beginPath();
                    x.moveTo(64, 116);
                    x.bezierCurveTo(0, 70, 8, 8, 64, 38);
                    x.bezierCurveTo(120, 8, 128, 70, 64, 116);
                    x.fill();
                    x.strokeStyle = '#ffffff';
                    x.lineWidth = 6;
                    x.stroke();
                    x.fillStyle = '#ff9ec7';
                    x.beginPath();
                    x.arc(64, 64, 14, 0, 7);
                    x.fill();
                }
                );
                const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.8),new THREE.MeshToonMaterial({
                    map: t,
                    gradientMap: U.grad,
                    transparent: true
                }));
                m.rotation.x = -Math.PI / 2;
                m.position.y = 0.012;
                g.add(m);
            }
            // gamer RGB
            g = grp('th_mejagaming');
            {
                bx(g, 2.2, 0.07, 0.85, 0, 0.75, 0, '#1b1f2a');
                for (const x of [-1.0, 1.0])
                    bx(g, 0.08, 0.72, 0.7, x, 0.37, 0, '#22262e');
                const strip = mb(g, 2.18, 0.025, 0.03, 0, 0.72, 0.42, GLW('#00e5ff'));
                g.userData.rgb = [strip];
                [[-0.72, 0.5], [0, 0], [0.72, -0.5]].forEach( ([x,r]) => {
                    const s = new THREE.Group();
                    s.position.set(x, 1.12, -0.22);
                    s.rotation.y = r * 0.6;
                    g.add(s);
                    mb(s, 0.7, 0.42, 0.04, 0, 0, 0, U.M('#111318'));
                    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.64,0.36),GLW(['#3d7fd1', '#7a3fd0', '#e0447a'][Math.round(x + 1)]));
                    scr.position.z = 0.025;
                    s.add(scr);
                    mc(s, 0.02, 0.02, 0.3, 0, -0.33, -0.02, U.M('#3a3f4b'), 6);
                }
                );
                mb(g, 0.5, 0.03, 0.16, -0.1, 0.8, 0.22, U.M('#2c3038'));
                const kb = mb(g, 0.48, 0.012, 0.14, -0.1, 0.82, 0.22, GLW('#ff3fa4'));
                g.userData.rgb.push(kb);
                mb(g, 0.08, 0.04, 0.12, 0.3, 0.8, 0.22, U.M('#2c3038'));
                const pc = mb(g, 0.24, 0.55, 0.5, 0.85, 1.07, 0, U.M('#15171c'));
                void pc;
                const fan = U.mesh(new THREE.TorusGeometry(0.07,0.015,6,16), GLW('#39ff6a'), 0.85, 1.12, 0.26, g);
                g.userData.rgb.push(fan);
            }
            g = grp('th_heksa');
            {
                g.userData.rgb = [];
                for (const [x,y] of [[-0.42, 1.9], [0, 2.14], [0.42, 1.9], [0, 1.66], [0.84, 2.14], [-0.84, 2.14]]) {
                    const h = U.mesh(new THREE.CylinderGeometry(0.24,0.24,0.04,6), GLW('#00e5ff'), x, y, WALL + 0.04, g);
                    h.rotation.x = Math.PI / 2;
                    g.userData.rgb.push(h);
                    const back = U.mesh(new THREE.CylinderGeometry(0.2,0.2,0.045,6), U.M('#15171c'), x, y, WALL + 0.045, g);
                    back.rotation.x = Math.PI / 2;
                }
            }
            g = grp('th_rakfigura');
            {
                bx(g, 0.9, 1.8, 0.04, 0, 0.9, -0.17, '#15171c');
                for (const x of [-0.43, 0.43])
                    bx(g, 0.04, 1.8, 0.38, x, 0.9, 0, '#15171c');
                for (const y of [0.02, 1.78])
                    bx(g, 0.9, 0.04, 0.38, 0, y, 0, '#15171c');
                /* an open cabinet (a solid box hid the figures) */
                g.userData.rgb = [];
                for (const y of [0.45, 0.9, 1.35]) {
                    bx(g, 0.82, 0.03, 0.34, 0, y, 0.01, '#2c3038');
                    const led = mb(g, 0.8, 0.012, 0.012, 0, y + 0.42, 0.16, GLW('#ff3fa4'));
                    g.userData.rgb.push(led);
                }
                const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.84,1.74),new THREE.MeshBasicMaterial({
                    color: '#bfe9ff',
                    transparent: true,
                    opacity: 0.18,
                    depthWrite: false
                }));
                glass.position.set(0, 0.9, 0.195);
                g.add(glass);
                const figC = ['#e0473a', '#3d7fd1', '#ffd34d', '#3fa66a', '#ff8fb8', '#ffffff'];
                for (let k = 0; k < 6; k++) {
                    const x = -0.25 + (k % 3) * 0.25
                      , y = 0.47 + Math.floor(k / 3) * 0.45;
                    mc(g, 0.04, 0.05, 0.14, x, y + 0.07, 0, U.M(figC[k]), 8);
                    sp(g, 0.05, x, y + 0.19, 0, '#ffe0c0');
                }
                U.mesh(new THREE.OctahedronGeometry(0.08), SHN('gold'), 0, 1.47, 0, g);
            }
            g = grp('th_lampurgb');
            {
                g.userData.rgb = [];
                for (const x of [-0.18, 0.18]) {
                    mc(g, 0.08, 0.1, 0.04, x, 0.02, 0, U.M('#15171c'), 12);
                    const bar = mc(g, 0.03, 0.03, 0.9, x, 0.5, 0, GLW('#7a3fd0'), 10);
                    g.userData.rgb.push(bar);
                }
            }
            g = grp('th_beanbaggamer');
            {
                const bb2 = sp(g, 0.55, 0, 0.36, 0, '#1b1f2a', 1, 0.7, 1);
                void bb2;
                sp(g, 0.42, 0, 0.62, -0.32, '#22262e', 1, 0.95, 0.6);
                const ring = U.mesh(new THREE.TorusGeometry(0.5,0.025,6,30), GLW('#39ff6a'), 0, 0.3, 0, g);
                ring.rotation.x = Math.PI / 2;
                g.userData.rgb = [ring];
                mb(g, 0.24, 0.05, 0.14, 0.25, 0.58, 0.3, U.M('#e6e9ef'));
            }
            // mewah emas (luxury gold)
            g = grp('th_chesterfield');
            {
                const V = U.M('#1f5c47');
                bx(g, 2.3, 0.42, 0.95, 0, 0.32, 0, '#1f5c47');
                bx(g, 2.3, 0.55, 0.24, 0, 0.78, -0.36, '#1a4f3d');
                for (const x of [-1.15, 1.15]) {
                    const a = cy(g, 0.24, 0.24, 0.95, x, 0.58, 0, '#1a4f3d');
                    a.rotation.x = Math.PI / 2;
                }
                for (let k = 0; k < 12; k++)
                    U.mesh(U.sphereGeo(0.022, 6), SHN('gold'), -0.95 + (k % 6) * 0.38, 0.7 + Math.floor(k / 6) * 0.2, -0.235, g);
                for (const x of [-0.52, 0.52])
                    bx(g, 1.0, 0.14, 0.66, x, 0.6, 0.06, '#24684f');
                void V;
                for (const x of [-1.05, 1.05])
                    for (const z of [-0.35, 0.35])
                        mc(g, 0.045, 0.03, 0.14, x, 0.07, z, SHN('gold'), 10);
                mb(g, 2.32, 0.03, 0.04, 0, 0.52, 0.47, SHN('gold'));
            }
            g = grp('th_candelier');
            {
                mc(g, 0.008, 0.008, 0.9, 0, 4.1, 0, SHN('gold'), 4);
                mc(g, 0.12, 0.06, 0.18, 0, 3.6, 0, SHN('gold'), 14);
                const ring = U.mesh(new THREE.TorusGeometry(0.55,0.03,8,30), SHN('gold'), 0, 3.4, 0, g);
                ring.rotation.x = Math.PI / 2;
                const ring2 = U.mesh(new THREE.TorusGeometry(0.32,0.025,8,24), SHN('gold'), 0, 3.15, 0, g);
                ring2.rotation.x = Math.PI / 2;
                g.userData.gems = [];
                for (let k = 0; k < 10; k++) {
                    const a = k / 10 * Math.PI * 2;
                    U.mesh(U.sphereGeo(0.05, 8), GLW('#fff4d0'), Math.cos(a) * 0.55, 3.48, Math.sin(a) * 0.55, g);
                    const d = U.mesh(new THREE.OctahedronGeometry(0.05), SHN('crystal'), Math.cos(a) * 0.55, 3.27, Math.sin(a) * 0.55, g);
                    d.scale.y = 1.6;
                    g.userData.gems.push(d);
                }
                for (let k = 0; k < 6; k++) {
                    const a = k / 6 * Math.PI * 2 + 0.3;
                    const d = U.mesh(new THREE.OctahedronGeometry(0.045), SHN('crystal'), Math.cos(a) * 0.32, 3.02, Math.sin(a) * 0.32, g);
                    d.scale.y = 1.6;
                    g.userData.gems.push(d);
                }
                const drop = U.mesh(new THREE.OctahedronGeometry(0.1), SHN('crystal'), 0, 2.85, 0, g);
                drop.scale.y = 1.8;
                g.userData.gems.push(drop);
            }
            g = grp('th_mejamarmar');
            {
                const mt = canvasTex(128, 128, MGC.HOME_FLOORS.find(q => q.id === 'marmar').draw);
                const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62,0.62,0.06,30),[new THREE.MeshToonMaterial({
                    color: '#f2f0ec',
                    gradientMap: U.grad
                }), new THREE.MeshToonMaterial({
                    map: mt,
                    gradientMap: U.grad
                }), new THREE.MeshToonMaterial({
                    color: '#f2f0ec',
                    gradientMap: U.grad
                })]);
                top.position.y = 0.45;
                g.add(top);
                const rim = U.mesh(new THREE.TorusGeometry(0.62,0.02,6,32), SHN('gold'), 0, 0.45, 0, g);
                rim.rotation.x = Math.PI / 2;
                for (let k = 0; k < 3; k++) {
                    const a = k / 3 * Math.PI * 2
                      , leg = mc(g, 0.02, 0.02, 0.46, Math.cos(a) * 0.36, 0.22, Math.sin(a) * 0.36, SHN('gold'), 6);
                    leg.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
                }
                mc(g, 0.08, 0.06, 0.2, 0.15, 0.58, 0, SHN('platinum'), 12);
                for (let k = 0; k < 3; k++)
                    sp(g, 0.05, 0.15 + Math.cos(k * 2) * 0.04, 0.72, Math.sin(k * 2) * 0.04, ['#e0447a', '#ffffff', '#ffd34d'][k]);
            }
            g = grp('th_pasuemas');
            {
                const vase = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.18, 0.02], [0.28, 0.25], [0.3, 0.45], [0.2, 0.75], [0.12, 0.9], [0.16, 1.0], [0.15, 1.02]].map(p => new THREE.Vector2(p[0],p[1])),24),SHN('gold'));
                g.add(vase);
                for (let k = 0; k < 7; k++) {
                    const a = k * 0.9
                      , st = mc(g, 0.006, 0.006, 0.7, Math.cos(a) * 0.06, 1.3, Math.sin(a) * 0.06, U.M('#c9a26a'), 4);
                    st.rotation.set(Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3);
                    sp(g, 0.05, Math.cos(a) * 0.17, 1.66, Math.sin(a) * 0.17, '#f2efe8', 1, 2.2, 1);
                }
                U.mesh(new THREE.OctahedronGeometry(0.05), SHN('ruby'), 0, 0.45, 0.3, g);
            }
            g = grp('th_cerminbarok');
            {
                const fr = U.mesh(new THREE.TorusGeometry(0.55,0.07,10,36), SHN('gold'), 0, 1.95, WALL + 0.06, g);
                fr.scale.y = 1.35;
                const mir = new THREE.Mesh(new THREE.CircleGeometry(0.53,36),new THREE.MeshBasicMaterial({
                    color: '#dceef5'
                }));
                mir.scale.y = 1.35;
                mir.position.set(0, 1.95, WALL + 0.05);
                g.add(mir);
                for (const [x,y,s] of [[0, 2.82, 1.2], [0, 1.08, 1], [-0.62, 1.95, 0.9], [0.62, 1.95, 0.9]]) {
                    const o = U.mesh(new THREE.TorusKnotGeometry(0.06 * s,0.022 * s,30,6), SHN('gold'), x, y, WALL + 0.07, g);
                    void o;
                }
                U.mesh(new THREE.OctahedronGeometry(0.06), SHN('ruby'), 0, 2.84, WALL + 0.12, g);
            }
            g = grp('th_piano');
            {
                const PB = SHN('lacquer').clone ? new THREE.MeshMatcapMaterial({
                    matcap: SHN('silver').matcap,
                    color: '#1b1b20'
                }) : U.M('#1b1b20');
                const body = new THREE.Shape();
                body.moveTo(-0.75, -0.7);
                body.lineTo(0.75, -0.7);
                body.lineTo(0.75, 0.2);
                body.quadraticCurveTo(0.7, 0.75, 0.15, 0.85);
                body.quadraticCurveTo(-0.3, 0.9, -0.45, 0.55);
                body.quadraticCurveTo(-0.75, 0.45, -0.75, 0.0);
                body.lineTo(-0.75, -0.7);
                const case1 = new THREE.Mesh(new THREE.ExtrudeGeometry(body,{
                    depth: 0.3,
                    bevelEnabled: true,
                    bevelThickness: 0.02,
                    bevelSize: 0.02,
                    bevelSegments: 2
                }),PB);
                case1.rotation.x = -Math.PI / 2;
                case1.position.y = 0.62;
                g.add(case1);
                const lid = new THREE.Mesh(new THREE.ShapeGeometry(body),PB);
                lid.rotation.set(-Math.PI / 2 + 0.6, 0, 0);
                lid.position.set(0, 0.96, -0.05);
                g.add(lid);
                for (const [x,z] of [[-0.65, 0.6], [0.65, 0.6], [0.1, -0.7]])
                    mc(g, 0.05, 0.04, 0.62, x, 0.31, z, PB, 10);
                bx(g, 1.4, 0.05, 0.22, 0, 0.78, 0.82, '#fbfaf5');
                for (let k = 0; k < 14; k++)
                    bx(g, 0.04, 0.03, 0.12, -0.6 + k * 0.093, 0.81, 0.78, '#1b1b20');
                mb(g, 0.9, 0.08, 0.35, 0, 0.45, 1.3, PB);
                for (const x of [-0.35, 0.35])
                    mc(g, 0.025, 0.025, 0.42, x, 0.21, 1.3, SHN('gold'), 6);
                mb(g, 0.85, 0.06, 0.3, 0, 0.52, 1.3, U.M('#7a1f3a'));
            }
            // retro 80an
            g = grp('th_sofajati');
            {
                const TK = '#8a5a35';
                bx(g, 1.9, 0.08, 0.8, 0, 0.38, 0, TK);
                for (const x of [-0.92, 0.92]) {
                    bx(g, 0.08, 0.6, 0.8, x, 0.42, 0, TK);
                    for (const z of [-0.36, 0.36])
                        bx(g, 0.07, 0.38, 0.07, x, 0.19, z, '#6b4428');
                }
                for (let k = 0; k < 7; k++)
                    bx(g, 0.08, 0.5, 0.04, -0.75 + k * 0.25, 0.68, -0.38, TK);
                bx(g, 1.9, 0.08, 0.06, 0, 0.95, -0.38, TK);
                for (const x of [-0.45, 0.45]) {
                    bx(g, 0.86, 0.12, 0.7, x, 0.48, 0.03, '#d96a3a');
                    bx(g, 0.8, 0.4, 0.1, x, 0.72, -0.3, '#e39a3a');
                }
            }
            g = grp('th_tvkotak');
            {
                bx(g, 0.9, 0.12, 0.55, 0, 0.36, 0, '#6b4428');
                for (const [x,z] of [[-0.38, -0.2], [0.38, -0.2], [-0.38, 0.2], [0.38, 0.2]]) {
                    const l = cy(g, 0.02, 0.015, 0.32, x, 0.15, z, '#4a2e1a', 6);
                    l.rotation.z = x * 0.3;
                }
                bx(g, 0.9, 0.72, 0.6, 0, 0.78, 0, '#7a4f30');
                const scr = mb(g, 0.56, 0.46, 0.04, -0.1, 0.8, 0.3, U.M('#3a4a4a'));
                void scr;
                const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.4),GLW('#9fc5b8'));
                sh.position.set(-0.1, 0.8, 0.325);
                g.add(sh);
                g.userData.tvGlow = sh;
                for (const y of [0.95, 0.8])
                    mc(g, 0.04, 0.04, 0.03, 0.3, y, 0.31, SHN('silver'), 10).rotation.x = Math.PI / 2;
                for (const s of [-1, 1]) {
                    const ant = cy(g, 0.006, 0.006, 0.5, s * 0.12, 1.36, 0, '#c9ced6', 4);
                    ant.rotation.z = s * 0.5;
                }
            }
            g = grp('th_radio');
            {
                bx(g, 0.62, 0.32, 0.18, 0, 0.16, 0, '#c9ced6');
                for (const x of [-0.19, 0.19]) {
                    mc(g, 0.09, 0.09, 0.02, x, 0.15, 0.09, U.M('#2c2620'), 16).rotation.x = Math.PI / 2;
                    U.mesh(new THREE.TorusGeometry(0.09,0.01,6,18), SHN('silver'), x, 0.15, 0.1, g);
                }
                bx(g, 0.16, 0.08, 0.02, 0, 0.18, 0.095, '#2c2620');
                bx(g, 0.5, 0.03, 0.02, 0, 0.29, 0.095, '#ffd34d');
                const h = U.mesh(new THREE.TorusGeometry(0.2,0.012,6,18,Math.PI), SHN('silver'), 0, 0.32, 0, g);
                void h;
            }
            g = grp('th_almarikaca');
            {
                const TK = '#7a4f30';
                bx(g, 1.2, 1.9, 0.04, 0, 0.95, -0.2, TK);
                for (const x of [-0.58, 0.58])
                    bx(g, 0.04, 1.9, 0.45, x, 0.95, 0, TK);
                bx(g, 1.2, 0.04, 0.45, 0, 1.88, 0, TK);
                bx(g, 1.2, 0.5, 0.45, 0, 0.25, 0, TK);
                /* glass-front cabinet: open above the drawers so the plates show */
                for (const y of [0.55, 1.0, 1.45])
                    bx(g, 1.1, 0.03, 0.4, 0, y, 0.02, '#6b4428');
                const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.08,1.4),new THREE.MeshBasicMaterial({
                    color: '#cfe8f0',
                    transparent: true,
                    opacity: 0.25,
                    depthWrite: false
                }));
                glass.position.set(0, 1.2, 0.23);
                g.add(glass);
                bx(g, 0.03, 1.4, 0.02, 0, 1.2, 0.235, TK);
                for (let k = 0; k < 9; k++) {
                    const x = -0.4 + (k % 3) * 0.4
                      , y = 0.56 + Math.floor(k / 3) * 0.45;
                    const pl2 = mc(g, 0.13, 0.13, 0.015, x, y + 0.14, -0.1, U.M(['#ffffff', '#f2c4c9', '#9cc3d5'][k % 3]), 18);
                    pl2.rotation.x = Math.PI / 2 - 0.2;
                }
                for (const x of [-0.25, 0.25])
                    U.mesh(U.sphereGeo(0.025, 8), SHN('gold'), x, 0.35, 0.24, g);
            }
            g = grp('th_kipasmeja');
            {
                mc(g, 0.16, 0.18, 0.05, 0, 0.025, 0, U.M('#6faa8a'), 16);
                mc(g, 0.025, 0.025, 0.5, 0, 0.3, 0, SHN('silver'), 8);
                mb(g, 0.16, 0.16, 0.2, 0, 0.6, -0.04, U.M('#6faa8a'));
                const cage = U.mesh(new THREE.TorusGeometry(0.26,0.012,6,28), SHN('silver'), 0, 0.62, 0.12, g);
                void cage;
                const bl = new THREE.Group();
                bl.position.set(0, 0.62, 0.11);
                g.add(bl);
                g.userData.blades = bl;
                for (let k = 0; k < 3; k++) {
                    const b = U.mesh(U.roundedBox(0.2, 0.08, 0.01, 0.01), U.M('#e8f3ec'), 0.1, 0, 0, null);
                    const p = new THREE.Group();
                    p.rotation.z = k * 2.094;
                    p.add(b);
                    bl.add(p);
                }
                for (let k = 0; k < 6; k++) {
                    const s = U.mesh(U.cylGeo(0.004, 0.004, 0.52, 3), SHN('silver'), 0, 0.62, 0.12, g);
                    s.rotation.z = k * Math.PI / 6;
                }
            }
            g = grp('th_jambandul');
            {
                bx(g, 0.42, 1.2, 0.12, 0, 1.9, WALL + 0.07, '#6b4428');
                const face = mc(g, 0.15, 0.15, 0.02, 0, 2.3, WALL + 0.14, U.M('#fbfaf5'), 24);
                face.rotation.x = Math.PI / 2;
                U.mesh(new THREE.TorusGeometry(0.15,0.015,6,24), SHN('gold'), 0, 2.3, WALL + 0.145, g);
                const h1 = bx(g, 0.012, 0.11, 0.008, 0, 2.34, WALL + 0.155, '#1b1b20');
                void h1;
                const pend = new THREE.Group();
                pend.position.set(0, 2.08, WALL + 0.13);
                g.add(pend);
                g.userData.pend = pend;
                U.mesh(U.cylGeo(0.006, 0.006, 0.42, 4), SHN('gold'), 0, -0.21, 0, pend);
                U.mesh(U.cylGeo(0.07, 0.07, 0.015, 16), SHN('gold'), 0, -0.44, 0, pend).rotation.x = Math.PI / 2;
                const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.3,0.6),new THREE.MeshBasicMaterial({
                    color: '#dceef5',
                    transparent: true,
                    opacity: 0.25,
                    depthWrite: false
                }));
                glass.position.set(0, 1.78, WALL + 0.135);
                g.add(glass);
            }
            // industrial loft
            g = grp('th_rakpaip');
            {
                const PIPE = SHN('silver')
                  , BLKM = U.M('#2c2620');
                for (const x of [-0.65, 0.65])
                    for (const z of [-0.15, 0.15])
                        mc(g, 0.022, 0.022, 1.9, x, 0.95, z, BLKM, 8);
                for (const y of [0.3, 0.85, 1.4]) {
                    bx(g, 1.45, 0.05, 0.4, 0, y, 0, '#8a5a35');
                    for (const x of [-0.65, 0.65])
                        for (const z of [-0.15, 0.15])
                            U.mesh(U.sphereGeo(0.03, 8), PIPE, x, y + 0.04, z, g);
                }
                for (const [x,y,c] of [[-0.4, 0.42, '#3fa66a'], [0.3, 0.97, '#c9a26a'], [-0.2, 1.52, '#7a4f30']]) {
                    mc(g, 0.07, 0.06, 0.14, x, y + 0.02, 0, U.M(c), 10);
                }
                for (let k = 0; k < 5; k++)
                    bx(g, 0.06, 0.24, 0.18, 0.2 + k * 0.08, 0.42, 0, ['#e0473a', '#2e4a72', '#c9a26a', '#3a3f4b', '#e6b422'][k]);
            }
            g = grp('th_sofakulit');
            {
                const LC = '#7a4424';
                bx(g, 2.1, 0.4, 0.95, 0, 0.32, 0, LC);
                bx(g, 2.1, 0.5, 0.24, 0, 0.74, -0.36, '#6b3a1e');
                for (const x of [-1.05, 1.05])
                    bx(g, 0.2, 0.58, 0.95, x, 0.42, 0, '#6b3a1e');
                for (const x of [-0.5, 0.5])
                    bx(g, 0.96, 0.14, 0.68, x, 0.58, 0.06, '#8a5030');
                for (const x of [-0.95, 0.95])
                    for (const z of [-0.38, 0.38])
                        mc(g, 0.03, 0.03, 0.12, x, 0.06, z, U.M('#1b1b20'), 6);
                for (let k = 0; k < 8; k++)
                    U.mesh(U.sphereGeo(0.018, 6), SHN('bronze'), -0.85 + k * 0.243, 0.5, 0.48, g);
            }
            g = grp('th_edison');
            {
                const bar = mb(g, 1.6, 0.06, 0.08, 0, 4.15, 0, U.M('#2c2620'));
                void bar;
                g.userData.bulbs = [];
                [-0.6, -0.2, 0.2, 0.6].forEach( (x, k) => {
                    const len = [0.7, 1.0, 0.85, 1.15][k];
                    mc(g, 0.006, 0.006, len, x, 4.12 - len / 2, 0, U.M('#1b1b20'), 4);
                    mc(g, 0.03, 0.03, 0.06, x, 4.12 - len, 0, SHN('bronze'), 10);
                    const b = U.mesh(U.sphereGeo(0.075, 12), new THREE.MeshBasicMaterial({
                        color: '#ffcf7a',
                        transparent: true,
                        opacity: 0.95
                    }), x, 4.12 - len - 0.1, 0, g);
                    b.scale.y = 1.3;
                    g.userData.bulbs.push(b);
                }
                );
            }
            g = grp('th_mejapalet');
            {
                for (const y of [0.08, 0.28])
                    for (let k = 0; k < 5; k++)
                        bx(g, 1.2, 0.05, 0.16, 0, y + 0.06, -0.36 + k * 0.18, k % 2 ? '#c9a26a' : '#b8935a');
                for (const x of [-0.5, 0, 0.5])
                    bx(g, 0.12, 0.14, 0.9, x, 0.19, 0, '#a77f4c');
                for (const [x,z] of [[-0.5, -0.36], [0.5, -0.36], [-0.5, 0.36], [0.5, 0.36]])
                    mc(g, 0.05, 0.05, 0.04, x, 0.02, z, U.M('#2c2620'), 10);
                mc(g, 0.06, 0.05, 0.12, 0.2, 0.45, 0, SHN('silver'), 10);
                sp(g, 0.07, -0.25, 0.44, 0.1, '#3fa66a');
            }
            g = grp('th_kerusibar');
            {
                for (const x of [-0.45, 0.45]) {
                    mc(g, 0.2, 0.2, 0.05, x, 0.78, 0, U.M('#7a4424'), 18);
                    mc(g, 0.025, 0.025, 0.78, x, 0.39, 0, U.M('#2c2620'), 8);
                    const fr = U.mesh(new THREE.TorusGeometry(0.17,0.012,6,20), SHN('silver'), x, 0.3, 0, g);
                    fr.rotation.x = Math.PI / 2;
                    mc(g, 0.18, 0.2, 0.03, x, 0.015, 0, U.M('#2c2620'), 18);
                }
            }
            g = grp('th_papanopen');
            {
                bx(g, 1.0, 0.5, 0.05, 0, 2.0, WALL + 0.03, '#1b1f2a');
                const t = canvasTex(256, 128, (x, w, h) => {
                    x.fillStyle = '#1b1f2a';
                    x.fillRect(0, 0, w, h);
                    x.font = 'bold 76px Fredoka, sans-serif';
                    x.textAlign = 'center';
                    x.textBaseline = 'middle';
                    x.shadowColor = '#ff4d6d';
                    x.shadowBlur = 18;
                    x.fillStyle = '#ffd1dc';
                    x.fillText('OPEN', w / 2, h / 2 + 4);
                }
                );
                const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.92,0.44),new THREE.MeshBasicMaterial({
                    map: t
                }));
                sign.position.set(0, 2.0, WALL + 0.06);
                g.add(sign);
                g.userData.neon = sign;
                for (const x of [-0.3, 0.3])
                    mc(g, 0.004, 0.004, 0.9, x, 2.7, WALL + 0.04, U.M('#2c2620'), 4);
            }
        }
        // ✨ refinements for the Suria KLCC shop pieces that were too plain (handles, buttons, panels, seams, fringes, feet…): added on top
        // of each model, so its moving parts (TV screen, speaker ring, robot vacuum, clock hand, neon) keep working as before
        {
            const D = (id, fn) => {
                if (F[id])
                    fn(F[id]);
            }
            ;
            const bx = (g, w, h, d, x, y, z, c, r) => U.mesh(U.roundedBox(w, h, d, r !== undefined ? r : Math.min(w, h, d) * 0.18), typeof c === 'string' ? U.M(c) : c, x, y, z, g);
            const cy = (g, rt, rb, h, x, y, z, c, seg=14) => U.mesh(U.cylGeo(rt, rb, h, seg), typeof c === 'string' ? U.M(c) : c, x, y, z, g);
            const sp = (g, r, x, y, z, c, sx=1, sy=1, sz=1) => {
                const m = U.mesh(U.sphereGeo(r, 10), typeof c === 'string' ? U.M(c) : c, x, y, z, g);
                m.scale.set(sx, sy, sz);
                return m;
            }
            ;
            const lit = c => new THREE.MeshBasicMaterial({
                color: c
            });
            const tor = (g, r, t, x, y, z, c, rx=Math.PI / 2, arc=Math.PI * 2) => {
                const m = U.mesh(new THREE.TorusGeometry(r,t,6,28,arc), typeof c === 'string' ? U.M(c) : c, x, y, z, g);
                m.rotation.x = rx;
                return m;
            }
            ;
            const mcLike = (g, x) => {
                for (let k = 0; k < 5; k++)
                    sp(g, 0.012, x + Math.cos(k * 1.26) * 0.1, 0.81, Math.sin(k * 1.26) * 0.1, '#5a2e14', 1, 0.4, 1);
                tor(g, 0.2, 0.012, x, 0.78, 0, '#5a2e14');
                for (let k = 0; k < 3; k++)
                    bx(g, 0.01, 0.06, 0.01, x + Math.cos(k * 2.09) * 0.17, 0.27, Math.sin(k * 2.09) * 0.17, '#9aa3ad', 0.002);
            }
            ;
            const fringe = (g, R, n, y, c) => {
                for (let k = 0; k < n; k++) {
                    const a = k / n * Math.PI * 2;
                    const f = bx(g, 0.012, 0.004, 0.07, Math.cos(a) * (R + 0.03), y, Math.sin(a) * (R + 0.03), c, 0.001);
                    f.rotation.y = -a + Math.PI / 2;
                }
            }
            ;
            // appliances
            D('ml_tv75', g => {
                for (const x of [-0.7, 0.7]) {
                    bx(g, 0.05, 0.06, 0.26, x, 0.43, -0.02, '#2a2d34');
                }
                bx(g, 1.94, 0.04, 0.07, 0, 0.445, -0.05, '#111318');
                bx(g, 0.9, 0.07, 0.1, 0, 0.47, 0.12, '#1b1f2a');
                for (let k = -3; k <= 3; k++)
                    cy(g, 0.012, 0.012, 0.004, k * 0.11, 0.47, 0.172, '#3a3f4b', 8).rotation.x = Math.PI / 2;
                for (const x of [-0.6, 0, 0.6])
                    bx(g, 0.5, 0.26, 0.02, x, 0.2, 0.226, '#3a2e26');
                for (const x of [-0.6, 0, 0.6])
                    bx(g, 0.08, 0.015, 0.02, x, 0.28, 0.24, '#c9a26a');
                sp(g, 0.01, 0.6, 0.49, 0.172, lit('#ff4d4d'));
            }
            );
            D('ml_washer', g => {
                bx(g, 0.6, 0.12, 0.02, 0, 0.78, 0.305, '#e3e7ec');
                cy(g, 0.04, 0.04, 0.03, 0.18, 0.78, 0.31, '#c9ced6', 16).rotation.x = Math.PI / 2;
                bx(g, 0.14, 0.05, 0.01, -0.02, 0.78, 0.318, lit('#7ce0b0'));
                bx(g, 0.16, 0.06, 0.02, -0.2, 0.78, 0.315, '#d0d5dc');
                for (let k = 0; k < 4; k++)
                    sp(g, 0.009, 0.1 + k * 0.025 - 0.08, 0.755, 0.318, '#8a95a3');
                tor(g, 0.2, 0.015, 0, 0.42, 0.325, '#c9ced6', 0);
                bx(g, 0.03, 0.08, 0.03, 0.2, 0.42, 0.34, '#9aa3ad');
                for (const x of [-0.26, 0.26])
                    for (const z of [-0.26, 0.26])
                        cy(g, 0.03, 0.03, 0.02, x, 0.005, z, '#5d6470', 8);
            }
            );
            D('ml_aircond', g => {
                for (let k = 0; k < 6; k++)
                    bx(g, 0.84, 0.006, 0.01, 0, 2.29 - k * 0.022, 0.122, '#e5e8ec', 0.002);
                const fl = bx(g, 0.94, 0.04, 0.05, 0, 2.06, 0.1, '#eef1f4');
                fl.rotation.x = -0.35;
                for (const x of [-0.49, 0.49])
                    bx(g, 0.03, 0.28, 0.22, x, 2.2, 0, '#eef1f4');
                bx(g, 0.18, 0.04, 0.01, -0.3, 2.3, 0.125, '#c9ced6');
                bx(g, 0.07, 0.018, 0.005, 0.3, 2.13, 0.123, lit('#5fd0ff'));
                cy(g, 0.01, 0.01, 0.4, 0.45, 1.85, -0.08, '#d8dde3', 6);
            }
            );
            D('ml_speaker', g => {
                for (const y of [0.04, 0.16])
                    cy(g, 0.1, 0.1, 0.012, 0, y, 0, '#3a3f4b', 20);
                for (let k = 0; k < 4; k++)
                    sp(g, 0.008, Math.cos(k * 1.57) * 0.045, 0.203, Math.sin(k * 1.57) * 0.045, '#c9ced6');
                cy(g, 0.085, 0.085, 0.004, 0, 0.202, 0, '#1b1f2a', 20);
            }
            );
            D('ml_console', g => {
                bx(g, 0.01, 0.3, 0.005, 0, 0.18, 0.2, '#d8d0bd');
                for (const x of [-0.3, 0.3])
                    bx(g, 0.04, 0.012, 0.02, x, 0.24, 0.205, '#c9a26a');
                for (const x of [-0.55, 0.55])
                    cy(g, 0.025, 0.025, 0.04, x, 0.0, 0.15, '#5d6470', 8);
                for (let k = 0; k < 4; k++)
                    bx(g, 0.03, 0.17, 0.12, 0.38 + k * 0.035, 0.44, -0.05, ['#e0473a', '#3d7fd1', '#3fa66a', '#ffd34d'][k], 0.004);
                bx(g, 0.02, 0.012, 0.005, -0.33, 0.6, 0.131, lit('#4fc3ff'));
                cy(g, 0.004, 0.004, 0.18, 0.1, 0.37, 0.05, '#1b1f2a', 4).rotation.z = 1.2;
            }
            );
            D('ml_robovac', g => {
                const rv = g.userData.vac || g;
                tor(rv, 0.17, 0.012, 0, 0.06, 0, '#5d6470');
                for (let k = 0; k < 3; k++) {
                    const b = bx(rv, 0.08, 0.004, 0.012, 0.13 + Math.cos(k * 2.1) * 0.03, 0.006, 0.12 + Math.sin(k * 2.1) * 0.03, '#9aa3ad', 0.001);
                    b.rotation.y = k * 2.1;
                }
                cy(rv, 0.03, 0.03, 0.01, -0.06, 0.085, -0.04, '#3a3f4b', 12);
            }
            );
            D('ml_ricecooker', g => {
                tor(g, 0.07, 0.012, 0, 0.29, 0, '#5d6470', 0, Math.PI);
                bx(g, 0.1, 0.07, 0.01, 0, 0.13, 0.15, '#1b1f2a');
                bx(g, 0.06, 0.02, 0.005, 0, 0.145, 0.157, lit('#ffb347'));
                for (const x of [-0.03, 0, 0.03])
                    sp(g, 0.008, x, 0.11, 0.157, '#e0473a');
                cy(g, 0.02, 0.02, 0.02, 0.04, 0.26, -0.04, '#c9ced6', 10);
                for (const a of [0.6, 2.6, 4.6])
                    cy(g, 0.02, 0.02, 0.02, Math.cos(a) * 0.11, 0.005, Math.sin(a) * 0.11, '#5d6470', 8);
            }
            );
            D('ml_microwave', g => {
                tor(g, 0.13, 0.008, -0.06, 0.15, 0.186, '#5d6470', 0).scale.set(1.25, 0.85, 1);
                bx(g, 0.02, 0.18, 0.03, 0.135, 0.15, 0.195, '#c9ced6');
                bx(g, 0.06, 0.025, 0.005, 0.19, 0.25, 0.187, lit('#7cffb0'));
                for (let r = 0; r < 3; r++)
                    for (let c = 0; c < 3; c++)
                        bx(g, 0.016, 0.012, 0.005, 0.17 + c * 0.02, 0.2 - r * 0.022, 0.187, '#9aa3ad', 0.002);
                cy(g, 0.016, 0.016, 0.01, 0.19, 0.08, 0.187, '#c9ced6', 12).rotation.x = Math.PI / 2;
                for (const x of [-0.2, 0.2])
                    for (const z of [-0.14, 0.14])
                        cy(g, 0.02, 0.02, 0.012, x, 0.0, z, '#2c2620', 8);
                for (let k = 0; k < 5; k++)
                    bx(g, 0.004, 0.1, 0.006, -0.25, 0.18, -0.1 + k * 0.04, '#3a3f4b', 0.001);
            }
            );
            D('ml_airfryer', g => {
                bx(g, 0.05, 0.03, 0.08, 0, 0.08, 0.2, '#1b1f2a');
                bx(g, 0.1, 0.05, 0.01, 0, 0.24, 0.13, '#111318');
                bx(g, 0.06, 0.02, 0.005, 0, 0.245, 0.136, lit('#ffa24a'));
                for (let k = 0; k < 6; k++)
                    bx(g, 0.16, 0.004, 0.012, 0, 0.301, -0.06 + k * 0.022, '#3a3f4b', 0.001);
                tor(g, 0.15, 0.01, 0, 0.18, 0, '#3a3f4b');
                for (const a of [0.8, 2.4, 3.9, 5.5])
                    cy(g, 0.018, 0.018, 0.012, Math.cos(a) * 0.12, 0.004, Math.sin(a) * 0.12, '#111318', 8);
            }
            );
            D('ml_coffee', g => {
                bx(g, 0.24, 0.02, 0.12, 0, 0.03, 0.14, '#5d6470');
                for (let k = 0; k < 5; k++)
                    bx(g, 0.2, 0.004, 0.006, 0, 0.042, 0.1 + k * 0.018, '#2c2620', 0.001);
                cy(g, 0.035, 0.035, 0.03, 0.06, 0.25, 0.15, '#2c2620', 12);
                bx(g, 0.12, 0.015, 0.02, 0.13, 0.25, 0.17, '#2c2620').rotation.y = -0.3;
                cy(g, 0.006, 0.006, 0.12, -0.12, 0.2, 0.15, '#c9ced6', 6).rotation.z = 0.2;
                for (const x of [-0.06, 0, 0.06])
                    cy(g, 0.012, 0.012, 0.01, x, 0.34, 0.172, '#c9ced6', 10).rotation.x = Math.PI / 2;
                bx(g, 0.1, 0.03, 0.005, 0, 0.31, 0.172, lit('#9fd7ff'));
                for (let k = 0; k < 3; k++) {
                    cy(g, 0.025, 0.02, 0.04, -0.1 + k * 0.05, 0.38, -0.05, '#fffaf0', 10);
                }
            }
            );
            D('ml_fanstand', g => {
                tor(g, 0.16, 0.012, 0, 0.84, 0.0, '#8a4fb0', 0);
                cy(g, 0.12, 0.12, 0.006, 0, 0.045, 0, '#7a838f', 20);
                sp(g, 0.01, 0.06, 0.05, 0.08, lit('#4fc3ff'));
                for (let k = 0; k < 12; k++) {
                    const a = k / 12 * Math.PI * 2;
                    bx(g, 0.004, 0.03, 0.004, Math.cos(a) * 0.04, 0.12 + k * 0.035, Math.sin(a) * 0.04 + 0.041, '#7a838f', 0.001);
                }
            }
            );
            // furniture & decor
            D('ml_rug', g => {
                fringe(g, 0.9, 64, 0.008, '#f4e3c8');
                tor(g, 0.78, 0.01, 0, 0.022, 0, '#c96f52');
                tor(g, 0.5, 0.01, 0, 0.024, 0, '#c96f52');
                for (let k = 0; k < 8; k++)
                    sp(g, 0.035, Math.cos(k * 0.785) * 0.5, 0.024, Math.sin(k * 0.785) * 0.5, '#fffaf0', 1, 0.2, 1);
            }
            );
            D('ml_mirror', g => {
                const top = cy(g, 0.31, 0.31, 0.06, 0, 1.75, 0, '#c9a26a', 24);
                top.rotation.x = Math.PI / 2;
                top.scale.y = 1;
                const m3 = new THREE.Mesh(new THREE.CircleGeometry(0.26,20,0,Math.PI),new THREE.MeshBasicMaterial({
                    color: '#dceef8'
                }));
                m3.position.set(0, 1.72, 0.035);
                g.add(m3);
                const leg = bx(g, 0.05, 1.5, 0.04, 0, 0.72, -0.28, '#8a5a35');
                leg.rotation.x = 0.22;
                for (const x of [-0.31, 0.31])
                    bx(g, 0.02, 1.7, 0.07, x, 0.9, 0.0, '#a77f4c');
                const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.1,1.2),new THREE.MeshBasicMaterial({
                    color: '#ffffff',
                    transparent: true,
                    opacity: 0.35
                }));
                sh.position.set(-0.12, 1.0, 0.037);
                sh.rotation.z = 0.2;
                g.add(sh);
            }
            );
            D('ml_beanbag', g => {
                tor(g, 0.45, 0.018, 0, 0.3, 0, '#b8302a').scale.set(1.04, 1.04, 0.8);
                sp(g, 0.18, 0, 0.5, 0.05, '#c8302a', 1.4, 0.35, 1.2);
                bx(g, 0.06, 0.04, 0.01, 0.38, 0.28, 0.2, '#fffaf0', 0.004);
                for (let k = 0; k < 5; k++) {
                    const sm = bx(g, 0.008, 0.25, 0.008, Math.cos(k * 1.25) * 0.43, 0.32, Math.sin(k * 1.25) * 0.43, '#a8281f', 0.002);
                    sm.rotation.y = -k * 1.25;
                }
            }
            );
            D('ml_bed', g => {
                bx(g, 1.52, 0.04, 0.5, 0, 0.58, 0.72, '#5aa8d6');
                for (let k = 0; k < 6; k++)
                    bx(g, 0.02, 0.6, 0.03, -0.62 + k * 0.25, 0.6, -0.94, '#5a3a20');
                bx(g, 1.62, 0.06, 0.12, 0, 0.98, -1.0, '#5a3a20');
                for (const x of [-0.75, 0.75])
                    for (const z of [-0.95, 0.95])
                        cy(g, 0.04, 0.035, 0.06, x, 0.0, z, '#3a2414', 8);
                bx(g, 0.3, 0.1, 0.22, 0.4, 0.66, -0.55, '#f2a0b5');
                for (const x of [-1.15, 1.15]) {
                    bx(g, 0.45, 0.5, 0.4, x, 0.25, -0.75, '#8a5a35');
                    bx(g, 0.4, 0.02, 0.01, x, 0.36, -0.545, '#5a3a20');
                    cy(g, 0.08, 0.12, 0.05, x, 0.53, -0.8, '#c9a26a', 12);
                    cy(g, 0.012, 0.012, 0.2, x, 0.65, -0.8, '#2c2620', 6);
                    cy(g, 0.12, 0.09, 0.14, x, 0.8, -0.8, '#fff3d6', 14);
                }
            }
            );
            D('ml_neon', g => {
                for (const x of [-0.42, 0.42])
                    cy(g, 0.008, 0.008, 0.3, x, 1.87, 0, '#9aa3ad', 6);
                bx(g, 0.94, 0.46, 0.02, 0, 1.5, -0.03, lit('#3a0f2a'));
                for (const x of [-0.4, 0.4])
                    for (const y of [1.32, 1.68])
                        sp(g, 0.012, x, y, 0.03, '#c9ced6');
            }
            );
            D('ml_clock', g => {
                for (let k = 0; k < 12; k++) {
                    const a = k / 12 * Math.PI * 2;
                    bx(g, 0.012, k % 3 ? 0.02 : 0.035, 0.005, Math.sin(a) * 0.145, 0.32 + Math.cos(a) * 0.145, 0.032, '#1b1f2a', 0.002).rotation.z = -a;
                }
                for (const x of [-0.11, 0.11]) {
                    sp(g, 0.06, x, 0.53, 0, '#e0473a', 1, 0.6, 0.6);
                    cy(g, 0.008, 0.008, 0.06, x * 0.75, 0.49, 0, '#c9ced6', 5).rotation.z = x > 0 ? -0.6 : 0.6;
                }
                sp(g, 0.012, 0, 0.32, 0.04, '#e0473a');
                for (const x of [-0.12, 0.12])
                    cy(g, 0.012, 0.012, 0.12, x, 0.1, 0, '#c9ced6', 6).rotation.z = x > 0 ? 0.4 : -0.4;
            }
            );
            D('ml_snowglobe', g => {
                for (let k = 0; k < 14; k++)
                    sp(g, 0.007, Math.cos(k * 1.7) * 0.06, 0.1 + (k % 5) * 0.025, Math.sin(k * 1.7) * 0.06, '#ffffff');
                cy(g, 0.1, 0.1, 0.012, 0, 0.065, 0, '#c9a24a', 20);
                bx(g, 0.07, 0.025, 0.005, 0, 0.03, 0.1, '#c9a24a');
                cy(g, 0.06, 0.06, 0.01, 0, 0.07, 0, '#fffaf0', 16);
                U.mesh(new THREE.ConeGeometry(0.025,0.05,6), U.M('#2f7a3a'), -0.04, 0.1, -0.02, g);
                sp(g, 0.008, 0, 0.165, 0, '#ffd34d');
            }
            );
            D('ml_train', g => {
                const tn = g.userData.train || g;
                for (let k = 0; k < 24; k++) {
                    const a = k / 24 * Math.PI * 2;
                    const sl = bx(g, 0.03, 0.012, 0.12, Math.cos(a) * 0.42, 0.005, Math.sin(a) * 0.42, '#6b4428', 0.002);
                    sl.rotation.y = -a;
                }
                for (const z of [-0.08, 0.08])
                    for (const s of [-1, 1])
                        cy(tn, 0.03, 0.03, 0.02, 0.42 + s * 0.085, 0.05, z, '#1b1f2a', 10).rotation.z = Math.PI / 2;
                bx(tn, 0.17, 0.03, 0.12, 0.42, 0.19, -0.06, '#ffd34d');
                for (const s of [-1, 1])
                    cy(tn, 0.025, 0.025, 0.02, 0.36 + s * 0.075, 0.05, -0.22, '#1b1f2a', 10).rotation.z = Math.PI / 2;
                sp(tn, 0.02, 0.42, 0.29, 0.06, '#e8e8e8', 1, 0.8, 1);
            }
            );
            D('ml_gasing', g => {
                for (let k = 0; k < 3; k++)
                    tor(g, 0.12 - k * 0.03, 0.006, 0, 0.207, 0, ['#ffd34d', '#3d7fd1', '#fffaf0'][k]);
                for (let k = 0; k < 8; k++)
                    bx(g, 0.004, 0.06, 0.004, Math.cos(k * 0.785) * 0.12, 0.13, Math.sin(k * 0.785) * 0.12, '#5a3a20', 0.001).rotation.set(Math.sin(k * 0.785) * 0.6, 0, -Math.cos(k * 0.785) * 0.6);
                const rope = tor(g, 0.08, 0.006, 0.28, 0.006, 0.08, '#e8d8b0');
                rope.scale.set(1, 0.7, 1);
                bx(g, 0.2, 0.01, 0.01, 0.3, 0.006, -0.05, '#e8d8b0', 0.004);
            }
            );
            D('ml_dollhouse', g => {
                bx(g, 0.72, 0.02, 0.38, 0, 0.29, 0, '#f6c4d4');
                for (const x of [-0.18, 0.18]) {
                    bx(g, 0.16, 0.02, 0.03, x, 0.29, 0.2, '#fffaf0');
                    bx(g, 0.02, 0.12, 0.022, x, 0.36, 0.195, '#fffaf0');
                    bx(g, 0.14, 0.02, 0.03, x, 0.12, 0.2, '#fffaf0');
                }
                for (const x of [-0.18, 0.18])
                    bx(g, 0.12, 0.1, 0.02, x, 0.13, 0.19, '#9fd7ff');
                bx(g, 0.08, 0.16, 0.08, 0.2, 0.8, 0, '#b8483a');
                sp(g, 0.012, 0.04, 0.1, 0.205, '#ffd34d');
                for (let k = 0; k < 5; k++)
                    sp(g, 0.025, -0.3 + k * 0.15, 0.025, 0.22, k % 2 ? '#3fa66a' : '#5aa15a');
            }
            );
            D('ml_cactus', g => {
                for (const s2 of [-1, 1]) {
                    const arm = cy(g, 0.022, 0.024, 0.08, s2 * 0.09, 0.24 + (s2 > 0 ? 0.03 : 0), 0, '#5cbf5a', 10);
                    void arm;
                    cy(g, 0.03, 0.025, 0.05, s2 * 0.068, 0.2 + (s2 > 0 ? 0.03 : 0), 0, '#5cbf5a', 10).rotation.z = Math.PI / 2;
                    sp(g, 0.022, s2 * 0.09, 0.285 + (s2 > 0 ? 0.03 : 0), 0, '#5cbf5a');
                }
                for (let k = 0; k < 14; k++) {
                    const a = k * 2.4
                      , y = 0.14 + (k % 7) * 0.026;
                    bx(g, 0.003, 0.016, 0.003, Math.cos(a) * 0.062, y, Math.sin(a) * 0.062, '#fffaf0', 0.001).rotation.z = 0.7;
                }
                tor(g, 0.09, 0.008, 0, 0.12, 0, '#c9734a');
                for (let k = 0; k < 6; k++)
                    sp(g, 0.012, Math.cos(k) * 0.05, 0.122, Math.sin(k) * 0.05, '#d9c08a');
            }
            );
            D('ml_candle', g => {
                cy(g, 0.2, 0.2, 0.012, 0, 0.006, 0, '#c9a24a', 24);
                for (let k = 0; k < 3; k++) {
                    const x = -0.1 + k * 0.1
                      , top = 0.08 + k * 0.03;
                    tor(g, 0.046, 0.004, x, top * 0.5 + 0.02, 0, ['#d98aa0', '#e8d9a0', '#a796e0'][k]);
                    cy(g, 0.003, 0.003, 0.025, x, top + 0.01, 0, '#2c2620', 4);
                    for (let d = 0; d < 3; d++)
                        sp(g, 0.008, x + Math.cos(d * 2.1) * 0.044, top - 0.01 - d * 0.01, Math.sin(d * 2.1) * 0.044, ['#f2a0b5', '#fff3c4', '#c9b6ff'][k], 0.8, 1.6, 0.8);
                }
                for (let k = 0; k < 4; k++)
                    sp(g, 0.018, 0.16 * Math.cos(k * 1.6 + 0.5), 0.02, 0.16 * Math.sin(k * 1.6 + 0.5), '#ff9ec7', 1, 0.4, 1);
            }
            );
            D('ml_photo', g => {
                for (let k = 0; k < 3; k++) {
                    const x = -0.24 + k * 0.24;
                    const st = bx(g, 0.04, 0.2, 0.015, x, 0.1, -0.07, ['#a77f4c', '#1b1f2a', '#e3dccb'][k], 0.004);
                    st.rotation.x = 0.35;
                    const mat = new THREE.Mesh(new THREE.PlaneGeometry(0.17,0.22),new THREE.MeshBasicMaterial({
                        color: '#fffaf0'
                    }));
                    mat.position.set(x, 0.155, 0.0175);
                    mat.rotation.x = -0.12;
                    g.add(mat);
                    mat.renderOrder = -1;
                    sp(g, 0.022, x, 0.15, 0.024, ['#ffd34d', '#e0473a', '#3d7fd1'][k], 1, 1, 0.25);
                    sp(g, 0.035, x + 0.03, 0.1, 0.022, ['#3fa66a', '#5aa15a', '#3f8a4a'][k], 1.4, 0.6, 0.2);
                }
            }
            );
            D('ml_books', g => {
                const C = ['#e0473a', '#3d7fd1', '#3fa66a', '#ffd34d', '#8e44ad', '#f2a0b5', '#2c2620', '#e67e22'];
                for (const [r,y] of [[0, 0.06], [1, 0.48]]) {
                    let x = -0.35;
                    for (let k = 0; x < 0.3; k++) {
                        const w = 0.035 + (k % 3) * 0.012
                          , h = 0.2 + ((k + r) % 4) * 0.035;
                        const bk = bx(g, w, h, 0.2, x + w / 2, y + h / 2, 0.01, C[(k + r * 3) % C.length], 0.004);
                        if (k % 7 === 6)
                            bk.rotation.z = 0.25;
                        x += w + 0.005;
                    }
                }
                sp(g, 0.07, 0.25, 0.97, 0.02, '#3fa66a');
                cy(g, 0.055, 0.045, 0.08, 0.25, 0.93, 0.02, '#fffaf0', 10);
                bx(g, 0.2, 0.06, 0.14, -0.2, 0.93, 0.02, '#c9a26a', 0.01);
            }
            );
            D('ml_cloudlamp', g => {
                for (let k = 0; k < 9; k++)
                    sp(g, 0.012, -0.24 + k * 0.06, 0.36 - Math.sin(k / 8 * Math.PI) * 0.08, 0.1, lit(['#fff1a8', '#ffc4e0', '#bfe8ff'][k % 3]));
                cy(g, 0.002, 0.002, 0.5, 0, 0.33, 0.1, '#9aa3ad', 3).rotation.z = Math.PI / 2;
                bx(g, 0.04, 0.025, 0.02, 0.06, 0.03, 0.12, '#fffaf0', 0.005);
            }
            );
            D('ml_mushroom', g => {
                cy(g, 0.17, 0.17, 0.02, 0, 0.01, 0, '#5aa15a', 18);
                for (let k = 0; k < 8; k++)
                    bx(g, 0.008, 0.05, 0.004, Math.cos(k * 0.8) * 0.15, 0.04, Math.sin(k * 0.8) * 0.15, '#3f8a4a', 0.002).rotation.z = 0.3;
                for (const [x,z,r] of [[0.11, 0.06, 0.045], [-0.1, 0.08, 0.035]]) {
                    cy(g, r * 0.35, r * 0.4, r * 1.1, x, r * 0.55 + 0.02, z, '#fffaf0', 8);
                    U.mesh(new THREE.SphereGeometry(r,10,6,0,Math.PI * 2,0,Math.PI / 2), lit('#ff8a8a'), x, r * 1.1 + 0.02, z, g);
                }
                for (let k = 0; k < 10; k++)
                    bx(g, 0.004, 0.035, 0.004, Math.cos(k * 0.63) * 0.11, 0.115, Math.sin(k * 0.63) * 0.11, '#f4e8d4', 0.001);
            }
            );
            D('ml_ducky', g => {
                for (const s2 of [-1, 1])
                    sp(g, 0.09, s2 * 0.27, 0.32, -0.02, '#f2c414', 0.4, 0.75, 1.1);
                cy(g, 0.1, 0.11, 0.05, 0, 0.74, 0.1, '#fffaf0', 16);
                cy(g, 0.13, 0.13, 0.012, 0, 0.716, 0.1, '#fffaf0', 16);
                tor(g, 0.105, 0.008, 0, 0.73, 0.1, '#3d7fd1', Math.PI / 2);
                sp(g, 0.08, 0, 0.16, -0.32, '#ffd34d', 0.6, 1, 1);
            }
            );
            D('ml_wau', g => {
                for (const s of [-1, 1]) {
                    const t = bx(g, 0.012, 0.25, 0.004, s * 0.12, 0.6, 0.0, '#e0473a', 0.002);
                    t.rotation.z = s * 0.4;
                }
                for (let k = 0; k < 3; k++)
                    sp(g, 0.02, 0, 0.62 - k * 0.07, 0.01, ['#ffd34d', '#3d7fd1', '#3fa66a'][k]);
                cy(g, 0.1, 0.12, 0.03, 0, 0.015, 0, '#6b4428', 16);
            }
            );
            D('dk_cermin', g => {
                const fr = g.children[0] || g;
                for (let k = 0; k < 6; k++)
                    bx(fr, 0.012, 1.4, 0.012, -0.36 + k * 0.144, 0.82, 0.03, '#a77f4c', 0.002).visible = k === 0 || k === 5;
                bx(fr, 0.8, 0.04, 0.05, 0, 0.11, 0.03, '#a77f4c');
                const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.12,1.0),new THREE.MeshBasicMaterial({
                    color: '#ffffff',
                    transparent: true,
                    opacity: 0.35
                }));
                sh.position.set(-0.18, 0.95, 0.037);
                sh.rotation.z = 0.25;
                fr.add(sh);
                sp(g, 0.09, 0.3, 0.1, 0.12, '#5f9a5a', 1, 0.7, 1);
                cy(g, 0.06, 0.05, 0.1, 0.3, 0.05, 0.12, '#efe6d6', 10);
            }
            );
            D('dk_terrazzo', g => {
                tor(g, 0.55, 0.012, 0, 0.42, 0, '#cfc8bb');
                for (let k = 0; k < 3; k++)
                    bx(g, 0.18, 0.02, 0.24, -0.18, 0.46 + k * 0.022, -0.1, ['#e0473a', '#3d7fd1', '#e9b949'][k], 0.005).rotation.y = 0.3 + k * 0.1;
                cy(g, 0.3, 0.3, 0.02, 0, 0.01, 0, '#cfc8bb', 20);
            }
            );
            D('dk_permaidani', g => {
                fringe(g, 1.15, 72, 0.006, '#c8b07e');
                tor(g, 1.13, 0.02, 0, 0.014, 0, '#b89a62');
            }
            );
            D('th_permaidanihati', g => {
                for (let k = 0; k < 10; k++)
                    sp(g, 0.03, -0.3 + k * 0.067, 0.012, 0.65 - Math.abs(k - 4.5) * 0.04, '#ffffff', 1, 0.3, 1);
            }
            );
            D('th_beanbaggamer', g => {
                bx(g, 0.18, 0.06, 0.01, 0.25, 0.42, 0.42, '#39ff6a', 0.005).material = lit('#39ff6a');
                for (let k = 0; k < 6; k++) {
                    const sm = bx(g, 0.01, 0.3, 0.01, Math.cos(k * 1.05) * 0.54, 0.36, Math.sin(k * 1.05) * 0.54, '#0e1014', 0.002);
                    sm.rotation.y = -k * 1.05;
                }
                sp(g, 0.16, 0.0, 0.63, 0.05, '#2a2f38', 1.6, 0.35, 1.2);
            }
            );
            D('th_lampurgb', g => {
                for (const x of [-0.18, 0.18]) {
                    cy(g, 0.035, 0.035, 0.03, x, 0.97, 0, '#15171c', 10);
                    cy(g, 0.035, 0.035, 0.03, x, 0.06, 0, '#15171c', 10);
                }
                bx(g, 0.5, 0.02, 0.08, 0, 0.005, 0, '#15171c', 0.005);
                bx(g, 0.04, 0.02, 0.06, 0.05, 0.02, 0.03, lit('#4fc3ff'), 0.005);
            }
            );
            D('ml_rocket', g => {
                for (const y of [0.25, 0.75])
                    tor(g, 0.135 - (y - 0.25) * 0.03, 0.012, 0, y, 0, '#e0473a');
                tor(g, 0.065, 0.01, 0, 0.6, 0.14, '#c9ced6', 0);
                for (let k = 0; k < 3; k++) {
                    const a = k * 2.09 + 1.05;
                    sp(g, 0.012, Math.cos(a) * 0.125, 0.45, Math.sin(a) * 0.125, '#c9ced6');
                }
                U.mesh(new THREE.ConeGeometry(0.07,0.12,10), lit('#ffb03a'), 0, 0.04, 0, g).rotation.x = Math.PI;
                cy(g, 0.08, 0.1, 0.06, 0, 0.11, 0, '#5d6470', 14);
                sp(g, 0.02, 0, 1.06, 0, '#ffd34d');
                for (let k = 0; k < 6; k++)
                    sp(g, 0.012, Math.cos(k) * 0.16, 0.065, Math.sin(k) * 0.16, lit('#ffffff'));
            }
            );
            D('ml_gamingchair', g => {
                for (const x of [-0.3, 0.3]) {
                    bx(g, 0.05, 0.22, 0.05, x, 0.64, 0.05, '#2c2f38');
                    bx(g, 0.08, 0.04, 0.26, x, 0.76, 0.05, '#1b1f2a');
                }
                bx(g, 0.3, 0.12, 0.1, 0, 1.24, -0.18, '#e0473a', 0.04);
                bx(g, 0.34, 0.12, 0.08, 0, 0.66, -0.17, '#e0473a', 0.04);
                for (let k = 0; k < 5; k++) {
                    const a = k * 1.256;
                    sp(g, 0.03, Math.cos(a) * 0.29, 0.03, Math.sin(a) * 0.29, '#111318');
                }
                for (const s2 of [-1, 1])
                    bx(g, 0.04, 0.6, 0.13, s2 * 0.23, 0.95, -0.24, '#e0473a', 0.01);
                sp(g, 0.025, 0, 1.1, -0.17, '#fffaf0', 1, 1, 0.3);
            }
            );
            D('ml_laptopdesk', g => {
                bx(g, 0.5, 0.08, 0.5, -0.3, 0.68, 0, '#ddd4bf');
                bx(g, 0.1, 0.015, 0.01, -0.3, 0.68, 0.255, '#2c2620');
                bx(g, 0.07, 0.02, 0.1, 0.25, 0.785, 0.12, '#1b1f2a', 0.01);
                bx(g, 0.2, 0.004, 0.18, 0.25, 0.777, 0.12, '#3a3f4b', 0.002);
                cy(g, 0.06, 0.07, 0.02, -0.45, 0.785, -0.15, '#2c2620', 12);
                const arm = cy(g, 0.008, 0.008, 0.3, -0.43, 0.93, -0.15, '#2c2620', 5);
                arm.rotation.z = -0.3;
                const sh = U.mesh(new THREE.ConeGeometry(0.07,0.08,12,1,true), U.M('#2c2620'), -0.36, 1.06, -0.12, g);
                sh.rotation.z = 0.8;
                sp(g, 0.025, -0.34, 1.04, -0.11, lit('#fff1c4'));
                for (let k = 0; k < 3; k++)
                    bx(g, 0.16, 0.02, 0.22, 0.42, 0.79 + k * 0.022, -0.12, ['#3d7fd1', '#ffd34d', '#3fa66a'][k], 0.004);
            }
            );
            D('ml_globe', g => {
                const ring = tor(g, 0.15, 0.008, 0, 0.32, 0, '#c9a26a', 0, Math.PI * 1.2);
                ring.rotation.z = 0.4;
                ring.rotation.y = Math.PI / 2;
                cy(g, 0.012, 0.012, 0.06, 0, 0.47, 0, '#c9a26a', 6);
                for (let k = 0; k < 12; k++)
                    bx(g, 0.004, 0.012, 0.004, Math.cos(k * 0.52) * 0.09, 0.03, Math.sin(k * 0.52) * 0.09, '#c9a26a', 0.001);
            }
            );
            D('ml_plant', g => {
                tor(g, 0.2, 0.02, 0, 0.36, 0, '#efe6d6');
                cy(g, 0.185, 0.185, 0.02, 0, 0.35, 0, '#5a3a20', 18);
                for (let k = 0; k < 5; k++)
                    sp(g, 0.02, Math.cos(k * 1.3) * 0.12, 0.365, Math.sin(k * 1.3) * 0.12, '#bfb7a8');
                for (let k = 0; k < 6; k++) {
                    const br = cy(g, 0.008, 0.01, 0.22, Math.cos(k * 1.05) * 0.08, 0.95 + (k % 3) * 0.17, Math.sin(k * 1.05) * 0.08, '#6b4428', 5);
                    br.rotation.set(Math.sin(k * 1.05) * 0.8, 0, -Math.cos(k * 1.05) * 0.8);
                }
                cy(g, 0.17, 0.17, 0.03, 0, 0.015, 0, '#c9a26a', 16);
            }
            );
            D('ml_rccar', g => {
                for (const [x,z] of [[-0.17, -0.15], [0.17, -0.15], [-0.17, 0.15], [0.17, 0.15]])
                    cy(g, 0.03, 0.03, 0.055, x, 0.06, z, '#c9ced6', 10).rotation.x = Math.PI / 2;
                for (const z of [-0.08, 0.08])
                    bx(g, 0.03, 0.03, 0.05, -0.26, 0.11, z, lit('#ffef9a'), 0.008);
                for (const z of [-0.1, 0.1])
                    bx(g, 0.02, 0.025, 0.04, 0.255, 0.11, z, lit('#ff4d4d'), 0.006);
                for (const z of [-0.12, 0.12])
                    bx(g, 0.03, 0.08, 0.02, 0.24, 0.16, z, '#1b1f2a', 0.005);
                bx(g, 0.16, 0.012, 0.27, -0.05, 0.151, 0, '#ffd34d', 0.003);
                bx(g, 0.2, 0.06, 0.2, -0.04, 0.2, 0, '#4fc3ff', 0.02).scale.set(1, 0.5, 1);
            }
            );
            D('ml_bunny', g => {
                for (const s2 of [-1, 1]) {
                    sp(g, 0.05, s2 * 0.09, 0.05, 0.12, '#fffaf0', 1, 0.6, 1.4);
                    sp(g, 0.035, s2 * 0.16, 0.25, 0.1, '#fffaf0', 0.7, 1.2, 0.8);
                    sp(g, 0.02, s2 * 0.07, 0.48, 0.13, '#ffc4d6', 1, 0.6, 0.4);
                }
                sp(g, 0.06, 0, 0.2, -0.2, '#fffaf0');
                U.mesh(new THREE.ConeGeometry(0.03,0.16,8), U.M('#ff8a3c'), 0.08, 0.27, 0.17, g).rotation.z = 0.5;
                for (let k = 0; k < 3; k++)
                    bx(g, 0.012, 0.05, 0.012, 0.03 + k * 0.012, 0.37, 0.17, '#3fa66a', 0.003);
                bx(g, 0.1, 0.03, 0.02, 0, 0.4, 0.14, '#e0473a', 0.008);
            }
            );
            D('ml_capybara', g => {
                for (const [x,z] of [[-0.18, 0.12], [-0.18, -0.12], [0.16, 0.12], [0.16, -0.12]])
                    cy(g, 0.045, 0.05, 0.1, x, 0.04, z, '#9a6a3a', 8);
                sp(g, 0.06, 0.43, 0.33, 0, '#8a5a35', 0.8, 0.8, 1.2);
                for (const s2 of [-1, 1])
                    sp(g, 0.01, 0.48, 0.34, s2 * 0.025, '#3a2414');
                cy(g, 0.12, 0.12, 0.012, 0.03, 0.006, 0, '#7fc4e8', 20);
                for (let k = 0; k < 3; k++)
                    sp(g, 0.025, -0.25 + k * 0.03, 0.03, 0.3 - k * 0.04, '#ffd34d', 1, 0.6, 1);
            }
            );
            D('ml_figure', g => {
                bx(g, 0.26, 0.012, 0.18, 0, 0.044, 0, '#ff3fa4', 0.004);
                for (const s2 of [-1, 1]) {
                    sp(g, 0.025, s2 * 0.075, 0.13, 0.02, '#ffd34d', 0.8, 1.4, 0.8);
                    sp(g, 0.028, s2 * 0.035, 0.05, 0.01, '#ffe2c4', 1, 0.6, 1.3);
                }
                bx(g, 0.1, 0.03, 0.005, 0, 0.022, 0.081, '#ffd34d', 0.003);
                sp(g, 0.02, 0, 0.33, 0, '#ff3fa4');
            }
            );
            D('th_lampubulan', g => {
                for (let k = 0; k < 7; k++)
                    sp(g, 0.025 + (k % 3) * 0.012, Math.cos(k * 2.3) * 0.16, 0.48 + Math.sin(k * 1.7) * 0.16, 0.18 + Math.sin(k) * 0.02, '#f2e2a6', 1, 1, 0.3);
                tor(g, 0.13, 0.006, 0, 0.065, 0, '#e8c87a');
                for (let k = 0; k < 5; k++)
                    sp(g, 0.01, Math.cos(k * 1.26) * 0.3, 0.3 + k * 0.08, Math.sin(k * 1.26) * 0.3, lit('#fff6c8'));
            }
            );
            D('dk_lantern', g => {
                cy(g, 0.06, 0.06, 0.06, 0, 1.6, 0, '#2c2620', 12);
                cy(g, 0.12, 0.12, 0.02, 0, 0.53, 0, '#2c2620', 12);
                tor(g, 0.17, 0.008, 0, 0.04, 0, '#5a4a3a');
                for (let k = 0; k < 3; k++) {
                    const ft = bx(g, 0.03, 0.02, 0.12, Math.cos(k * 2.09) * 0.16, 0.01, Math.sin(k * 2.09) * 0.16, '#2c2620', 0.005);
                    ft.rotation.y = -k * 2.09;
                }
            }
            );
            D('dk_bonsai', g => {
                for (let k = 0; k < 9; k++)
                    sp(g, 0.02, -0.15 + (k % 5) * 0.075, 0.625, -0.08 + Math.floor(k / 5) * 0.12, ['#efe6d6', '#bfb7a8', '#d8d2c6'][k % 3], 1, 0.6, 1);
                sp(g, 0.06, 0.13, 0.64, 0.06, '#7fa86a', 1, 0.5, 1);
                for (const x of [-0.24, 0.24])
                    bx(g, 0.04, 0.4, 0.42, x, 0.25, 0, '#8a6a42', 0.01);
                bx(g, 0.5, 0.012, 0.01, 0, 0.35, 0.205, '#5a3a20', 0.002);
                cy(g, 0.012, 0.012, 0.02, 0, 0.35, 0.21, '#c9a26a', 8).rotation.x = Math.PI / 2;
            }
            );
            D('dk_kerusitelur', g => {
                const egg = g.userData.egg || g;
                sp(egg, 0.14, 0.18, -0.72, -0.18, '#e0b07a', 1, 1, 0.45);
                for (let k = 0; k < 7; k++) {
                    const r = U.mesh(new THREE.TorusGeometry(0.5 - Math.abs(k - 3) * 0.05,0.006,4,20,Math.PI * 1.5), U.M('#a77f4c'), 0, -0.7 + (k - 3) * 0.13, 0, egg);
                    r.rotation.x = Math.PI / 2;
                    r.rotation.z = Math.PI * 0.75;
                    r.scale.set(1, 0.95, 1);
                }
            }
            );
            D('th_kerusibar', g => {
                for (const x of [-0.45, 0.45]) {
                    mcLike(g, x);
                }
            }
            );
            D('th_papanopen', g => {
                const z = -5.96 + 0.06;
                for (const x of [-0.4, 0.4])
                    cy(g, 0.006, 0.006, 0.6, x, 2.55, z - 0.02, '#9aa3ad', 5);
                for (const x of [-0.47, 0.47])
                    for (const y of [1.78, 2.22])
                        sp(g, 0.012, x, y, z + 0.005, '#c9ced6');
            }
            );
        }
        let fanBlades = null;
        {
            const g = grp('kipas');
            U.mesh(U.cylGeo(0.04, 0.04, 0.8, 6), U.M('#fffaf0'), 0, 4.2, 0.6, g);
            fanBlades = new THREE.Group();
            fanBlades.position.set(0, 3.8, 0.6);
            g.add(fanBlades);
            for (let k = 0; k < 3; k++) {
                const b = U.mesh(U.roundedBox(1.2, 0.04, 0.22, 0.03), U.M('#c9a26a'), 0.6, 0, 0, null);
                const p = new THREE.Group();
                p.rotation.y = k * 2.09;
                p.add(b);
                fanBlades.add(p);
            }
            U.mesh(U.cylGeo(0.15, 0.15, 0.12, 10), U.M('#fffaf0'), 0, 3.8, 0.6, g);
        }
        return {
            F,
            anim(dt, t) {
                if (fanBlades && F.kipas.visible)
                    fanBlades.rotation.y += dt * 9;
                // the newer themes: RGB that cycles, the candelier's crystals glint, Edison bulbs flicker, the retro fan spins, the pendulum swings
                for (const id of ['th_mejagaming', 'th_heksa', 'th_rakfigura', 'th_lampurgb', 'th_beanbaggamer']) {
                    const q = F[id];
                    if (q && q.visible && q.userData.rgb)
                        q.userData.rgb.forEach( (m, k) => m.material.color.setHSL((t * 0.12 + k * 0.13) % 1, 0.95, 0.58));
                }
                if (F.th_candelier && F.th_candelier.visible)
                    F.th_candelier.userData.gems.forEach( (d, k) => {
                        d.rotation.y = t * 0.8 + k;
                    }
                    );
                if (F.th_edison && F.th_edison.visible)
                    F.th_edison.userData.bulbs.forEach( (b, k) => {
                        b.material.opacity = 0.82 + 0.18 * Math.abs(Math.sin(t * 2.3 + k * 1.7));
                    }
                    );
                if (F.th_kipasmeja && F.th_kipasmeja.visible)
                    F.th_kipasmeja.userData.blades.rotation.z -= dt * 14;
                if (F.th_jambandul && F.th_jambandul.visible)
                    F.th_jambandul.userData.pend.rotation.z = Math.sin(t * 3.1) * 0.25;
                if (F.th_lampubulan && F.th_lampubulan.visible)
                    F.th_lampubulan.userData.glow.material.color.setHSL(0.13, 0.9, 0.86 + Math.sin(t * 1.3) * 0.04);
                if (F.th_papanopen && F.th_papanopen.visible)
                    F.th_papanopen.userData.neon.visible = Math.sin(t * 5) > -0.95;
                if (F.th_tvkotak && F.th_tvkotak.visible)
                    F.th_tvkotak.userData.tvGlow.material.color.setHSL(0.45, 0.25, 0.62 + Math.sin(t * 9) * 0.03);
                if (F.akuarium.visible)
                    for (const q of fishes) {
                        if (q.bx === undefined) {
                            q.bx = q.f.position.x;
                            q.bz = q.f.position.z;
                        }
                        const a = t * 0.7 + q.ph;
                        q.f.position.x = q.bx + Math.sin(a) * 0.45;
                        q.f.position.z = q.bz + Math.cos(a * 1.3) * 0.08;
                        q.f.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI;
                    }
                if (F.pt_tiang && F.pt_tiang.visible)
                    F.pt_tiang.userData.dangle.position.x = 0.08 + Math.sin(t * 2.2) * 0.03;
                if (F.pm_kucingemas.visible)
                    F.pm_kucingemas.userData.arm.rotation.x = -0.4 + Math.sin(t * 3) * 0.45;
                // beckoning paw
                if (F.pm_belon.visible)
                    for (const q of F.pm_belon.userData.balloons)
                        q.b.position.y = q.y + Math.sin(t * 1.4 + q.ph) * 0.03;
                if (F.pm_wau.visible)
                    F.pm_wau.userData.wau.rotation.z = Math.sin(t * 0.9) * 0.08;
                if (F.pm_galaksi.visible) {
                    F.pm_galaksi.userData.stars.rotation.y = t * 0.25;
                    F.pm_galaksi.userData.dome.material.color.setHSL((t * 0.05) % 1, 0.7, 0.7);
                }
                if (F.ml_train.visible)
                    F.ml_train.userData.train.rotation.y = -t * 0.8;
                if (F.dk_kerusitelur && F.dk_kerusitelur.visible)
                    F.dk_kerusitelur.userData.egg.rotation.z = Math.sin(t * 0.9) * 0.05;
                // the egg chair sways a little
                if (F.ml_robovac.visible) {
                    const v = F.ml_robovac.userData.vac;
                    v.position.set(Math.sin(t * 0.3) * 0.25, 0, Math.sin(t * 0.6) * 0.15);
                    v.rotation.y = t * 0.6;
                }
                if (F.ml_tv75.visible)
                    F.ml_tv75.userData.screen.color.setHSL((t * 0.03) % 1, 0.55, 0.55);
                if (F.ml_speaker.visible)
                    F.ml_speaker.userData.ring.color.setHSL(0.55 + Math.sin(t * 2) * 0.05, 0.9, 0.55 + Math.sin(t * 3) * 0.1);
                if (F.ml_globe.visible)
                    F.ml_globe.userData.globe.rotation.y = t * 0.4;
                if (F.ml_clock.visible)
                    F.ml_clock.userData.hand.rotation.z = -t * 0.5;
                if (F.ml_neon.visible)
                    F.ml_neon.userData.neon.visible = Math.sin(t * 7) > -0.92;
                if (MGC.MYSTERY)
                    for (const d of MGC.MYSTERY.DECO)
                        if (F[d.id] && F[d.id].visible)
                            MGC.MYSTERY.animDeco(F[d.id], t);
                if (F.ml_cloudlamp.visible)
                    F.ml_cloudlamp.userData.cloud.color.setHSL(0.13, 1, 0.9 + Math.sin(t * 1.2) * 0.04);
                if (F.pm_speaker.visible)
                    F.pm_speaker.userData.rings.forEach( (r, k) => {
                        r.material.color.setHSL((t * 0.3 + k * 0.5) % 1, 0.9, 0.6);
                        r.scale.setScalar(1 + Math.max(0, Math.sin(t * 8 + k)) * 0.15);
                    }
                    );
                if (cat && F.kucing.visible) {
                    cat.userData.tail.rotation.z = Math.sin(t * 2.2) * 0.6;
                    cat.userData.head.rotation.y = Math.sin(t * 0.4) * 0.5;
                    cat.position.y = 0.2 + Math.max(0, Math.sin(t * 0.25)) * 0.015;
                }
            },
        };
    }
    // re-centre each piece on its own origin (so it can be placed, dragged and turned); returns size info per piece
    function centreFurniture(F) {
        const info = {};
        for (const id in F) {
            const g = F[id]
              , bb = new THREE.Box3().setFromObject(g)
              , c = bb.getCenter(new THREE.Vector3())
              , sz = bb.getSize(new THREE.Vector3());
            g.children.forEach(ch => {
                ch.position.x -= c.x;
                ch.position.z -= c.z;
            }
            );
            g.position.set(c.x, 0, c.z);
            info[id] = {
                x: c.x,
                z: c.z,
                w: sz.x,
                d: sz.z,
                h: sz.y
            };
        }
        return info;
    }

    // Furniture you can drag and turn in a home (either floor): re-centres every piece, keeps a collider per piece, slides
    // pieces apart, and moves the spots that belong to a piece with it. O: { scene, colliders, F, BUILTIN, BOUND, FIXED, spots(), FOLLOW, upper }
    function arranger(O) {
        const {colliders, F, BUILTIN, BOUND, FIXED} = O;
        const FI = {}
          , KIND = {
            lukisan: 'wall',
            kipas: 'ceil',
            tikar: 'flat'
        };
        for (const id in F) {
            // a bigger home moved some pieces out with its walls (their group moved): fold that into the children first, so the
            // piece's centre IS its group position (it used to be off by the move: dragged / turned pieces landed outside the room)
            {
                const g0 = F[id];
                if (g0.position.x || g0.position.z) {
                    g0.children.forEach(ch => {
                        ch.position.x += g0.position.x;
                        ch.position.z += g0.position.z;
                    }
                    );
                    g0.position.set(0, g0.position.y, 0);
                    g0.updateMatrixWorld(true);
                }
            }
            const g = F[id]
              , bb = new THREE.Box3().setFromObject(g)
              , c = bb.getCenter(new THREE.Vector3())
              , sz = bb.getSize(new THREE.Vector3());
            g.children.forEach(ch => {
                ch.position.x -= c.x;
                ch.position.z -= c.z;
            }
            );
            g.position.set(c.x, 0, c.z);
            const col = {
                type: 'box',
                minX: 0,
                maxX: 0,
                minZ: 0,
                maxZ: 0,
                off: true
            };
            const kd = KIND[id] || ((MGC.FURNITURE || []).find(f => f.id === id) || {}).kind;
            // (newer pieces say their kind in MGC.FURNITURE)
            if (!kd)
                colliders.push(col);
            FI[id] = {
                def: {
                    x: c.x,
                    z: c.z,
                    r: 0
                },
                w: sz.x,
                d: sz.z,
                kind: kd || 'floor',
                col
            };
            g.traverse(o => {
                if (o.isMesh)
                    o.userData.furn = id;
            }
            );
        }
        // fixed things furniture can't overlap: kitchen counter, storage chest, the stairs (the trophy cabinet is added by the game)
        const extraFixed = [];
        function place(id, x, z, r) {
            const g = F[id]
              , I = FI[id];
            if (!g)
                return null;
            const quarter = Math.round((r || 0) / (Math.PI / 2)) % 2 !== 0
              , hw = (quarter ? I.d : I.w) / 2
              , hd = (quarter ? I.w : I.d) / 2;
            if (I.kind === 'wall') {
                z = I.def.z;
                r = 0;
                x = U.clamp(x, BOUND.x0 + I.w / 2, BOUND.x1 - I.w / 2);
            } else {
                x = U.clamp(x, BOUND.x0 + hw, BOUND.x1 - hw);
                z = U.clamp(z, BOUND.z0 + hd, BOUND.z1 - hd);
            }
            // no stacking: slide out of any other floor piece (or the kitchen, chest, trophy cabinet, stairs) it overlaps
            if (I.kind === 'floor') {
                for (let it = 0; it < 6; it++) {
                    let moved = false;
                    const others = Object.keys(F).filter(o => o !== id && F[o].visible && FI[o].kind === 'floor').map(o => FI[o].col).concat(FIXED, extraFixed);
                    for (const c of others) {
                        const ox = Math.min(x + hw, c.maxX) - Math.max(x - hw, c.minX)
                          , oz = Math.min(z + hd, c.maxZ) - Math.max(z - hd, c.minZ);
                        if (ox <= 0.02 || oz <= 0.02)
                            continue;
                        const cx = (c.minX + c.maxX) / 2
                          , cz = (c.minZ + c.maxZ) / 2;
                        if (ox < oz)
                            x += (x < cx ? -ox : ox);
                        else
                            z += (z < cz ? -oz : oz);
                        moved = true;
                    }
                    x = U.clamp(x, BOUND.x0 + hw, BOUND.x1 - hw);
                    z = U.clamp(z, BOUND.z0 + hd, BOUND.z1 - hd);
                    if (!moved)
                        break;
                }
                // pushed into a wall and still overlapping (e.g. the bed against the chest in a corner): take the nearest free spot instead
                const others = Object.keys(F).filter(o => o !== id && F[o].visible && FI[o].kind === 'floor').map(o => FI[o].col).concat(FIXED, extraFixed);
                const hits = (px, pz) => others.some(c => Math.min(px + hw, c.maxX) - Math.max(px - hw, c.minX) > 0.02 && Math.min(pz + hd, c.maxZ) - Math.max(pz - hd, c.minZ) > 0.02);
                if (hits(x, z)) {
                    let best = null;
                    for (let rr = 0.25; rr <= 12 && !best; rr += 0.25) {
                        for (let k = 0; k < 24; k++) {
                            const a = k / 24 * Math.PI * 2
                              , px = U.clamp(x + Math.cos(a) * rr, BOUND.x0 + hw, BOUND.x1 - hw)
                              , pz = U.clamp(z + Math.sin(a) * rr, BOUND.z0 + hd, BOUND.z1 - hd);
                            if (!hits(px, pz)) {
                                const d = Math.hypot(px - x, pz - z);
                                if (!best || d < best.d)
                                    best = {
                                        x: px,
                                        z: pz,
                                        d
                                    };
                            }
                        }
                    }
                    if (best) {
                        x = best.x;
                        z = best.z;
                    }
                }
            }
            g.position.set(x, 0, z);
            g.rotation.y = r || 0;
            Object.assign(I.col, {
                minX: x - hw,
                maxX: x + hw,
                minZ: z - hd,
                maxZ: z + hd
            });
            // the sleep / wardrobe spots follow the bed and the almari
            for (const f of O.FOLLOW[id] || []) {
                const c = Math.cos(r || 0)
                  , s2 = Math.sin(r || 0);
                f.o.x = x + f.ox * c + f.oz * s2;
                f.o.z = z - f.ox * s2 + f.oz * c;
                if (f.oyaw !== undefined)
                    f.o.yaw = f.oyaw + (r || 0);
                if (f.t) {
                    f.o.table.x = x + f.tx * c + f.tz * s2;
                    f.o.table.z = z - f.tx * s2 + f.tz * c;
                }
            }
            if (id === 'bed0') {
                const sp = O.spots().find(q => q.id === 'sleep');
                if (sp) {
                    const c = Math.cos(r || 0)
                      , s2 = Math.sin(r || 0);
                    sp.x = x + 1.6 * c;
                    sp.z = z - 1.6 * s2;
                }
            }
            if (id === 'ward0') {
                const sp = O.spots().find(q => q.id === 'wardrobe');
                if (sp) {
                    const c = Math.cos(r || 0)
                      , s2 = Math.sin(r || 0);
                    sp.x = x - 1.1 * c;
                    sp.z = z + 1.1 * s2;
                }
            }
            return O.upper ? {
                x,
                z,
                r: r || 0,
                up: true
            } : {
                x,
                z,
                r: r || 0
            };
            // (up: it stands on the upper floor)
        }
        // colliders that are switched off sit far away
        const park = I => Object.assign(I.col, {
            minX: 99,
            maxX: 99,
            minZ: 99,
            maxZ: 99
        });
        return {
            FI,
            place,
            park,
            // owned: furniture ids you own; layout: {id: {x, z, r, stored, up}} (missing = default spot downstairs). A piece stands on
            // the floor its layout says (up: true = upstairs); built-ins belong to their own floor.
            setFurniture(owned, layout={}) {
                for (const id in F) {
                    const L = layout[id]
                      , bi = BUILTIN.has(id)
                      , on = (bi || owned.includes(id)) && !(L && L.stored && !bi) && (bi || !!(L && L.up) === !!O.upper);
                    F[id].visible = on;
                    if (on) {
                        const p = L && L.x !== undefined ? L : FI[id].def;
                        place(id, p.x, p.z, p.r);
                    } else
                        park(FI[id]);
                }
            },
            api(extra) {
                return Object.assign({
                    place,
                    info: id => FI[id],
                    group: id => F[id],
                    bound: BOUND,
                    addFixed: b => extraFixed.push(b),
                    builtin: id => BUILTIN.has(id),
                    trophySlot: () => null,
                    upper: !!O.upper,
                    // tap / click a piece: the mesh under the pointer, or (small things like a lamp or a vase are only a few pixels from the
                    // arrange camera) the piece whose footprint, grown to at least 1.2 m across, is under the pointer on the floor. When both
                    // a big and a small piece are under it, the small one wins, so it can be picked off a crowded spot.
                    pick(ray) {
                        const vis = Object.keys(F).filter(id => F[id].visible)
                          , hits = ray.intersectObjects(vis.map(id => F[id]), true);
                        const p = new THREE.Vector3()
                          , onFloor = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),O.upper ? -(O.floorY || 0) : 0), p);
                        const near = [];
                        if (onFloor)
                            for (const id of vis) {
                                const I = FI[id]
                                  , g = F[id];
                                if (I.kind === 'wall' || I.kind === 'ceil')
                                    continue;
                                const quarter = Math.round((g.rotation.y || 0) / (Math.PI / 2)) % 2 !== 0;
                                const hw = Math.max(0.6, (quarter ? I.d : I.w) / 2 + 0.15)
                                  , hd = Math.max(0.6, (quarter ? I.w : I.d) / 2 + 0.15);
                                if (Math.abs(p.x - g.position.x) <= hw && Math.abs(p.z - g.position.z) <= hd)
                                    near.push({
                                        id,
                                        a: I.w * I.d,
                                        d: Math.hypot(p.x - g.position.x, p.z - g.position.z)
                                    });
                            }
                        const hitId = hits.length ? hits[0].object.userData.furn : null;
                        const small = near.filter(n => n.a < 0.6).sort( (a, b) => a.d - b.d)[0];
                        if (small && (!hitId || (FI[hitId] && FI[hitId].w * FI[hitId].d > small.a * 2)))
                            return small.id;
                        return hitId || (near.sort( (a, b) => a.a - b.a || a.d - b.d)[0] || {}).id || null;
                    }
                }, extra || {});
            },
        };
    }

    function home(type) {
        const st = HOME_STYLE[type] || HOME_STYLE.teres
          , SZ = HOME_SIZE[type] || {};
        // banglo biggest, teres bigger; condo / melayu / kampung the standard size
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = st.floor[0];
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = st.floor[1];
            for (let i = 0; i < 4; i++)
                x.fillRect(0, i * 16, 64, 2);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = st.wall;
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = st.band;
            x.fillRect(0, 108, 64, 20);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: st.bg,
            matColor: st.band,
            hx: SZ.hx,
            back: SZ.back
        });
        const {scene, colliders} = R;
        // always there: bed, wardrobe mirror, kitchen corner, window with a view
        // the bed and the built-in wardrobe are movable too (they are 'bed0' / 'ward0' in the furniture list)
        const bedG = new THREE.Group();
        scene.add(bedG);
        U.mesh(U.roundedBox(2.2, 0.5, 3, 0.1), U.M('#8a5a35'), -6.4, 0.25, -4, bedG);
        U.mesh(U.roundedBox(2.0, 0.3, 2.8, 0.12), U.M('#fffaf0'), -6.4, 0.6, -4, bedG);
        U.mesh(U.roundedBox(1.9, 0.18, 0.8, 0.08), U.M('#f2a0b5'), -6.4, 0.82, -5.0, bedG);
        U.mesh(U.roundedBox(2.0, 0.2, 1.6, 0.08), U.M(type === 'melayu' ? '#2f8f83' : '#3d7fd1'), -6.4, 0.8, -3.4, bedG);
        const kitG = new THREE.Group();
        scene.add(kitG);
        // the whole kitchen corner moves as one piece
        U.mesh(U.roundedBox(3, 1, 0.8, 0.06), U.M('#e9e2d0'), 5.8, 0.5, -5.3, kitG);
        U.mesh(U.roundedBox(3.1, 0.1, 0.9, 0.04), U.M('#3a3f4b'), 5.8, 1.02, -5.3, kitG);
        // periuk: a steel pot with a lid, knob and two handles (it used to be a bare grey cylinder)
        {
            const pg = new THREE.Group();
            pg.position.set(5.0, 1.07, -5.3);
            kitG.add(pg);
            const st = U.M('#d7dce3')
              , stD = U.M('#9aa3ad');
            U.mesh(U.cylGeo(0.22, 0.2, 0.26, 16), st, 0, 0.13, 0, pg);
            U.mesh(U.cylGeo(0.23, 0.23, 0.03, 16), stD, 0, 0.27, 0, pg);
            U.mesh(U.cylGeo(0.2, 0.22, 0.04, 16), st, 0, 0.3, 0, pg);
            U.mesh(U.sphereGeo(0.035, 8), U.M('#2c2620'), 0, 0.34, 0, pg);
            for (const sd of [-1, 1]) {
                const h = U.mesh(new THREE.TorusGeometry(0.05,0.015,6,10,Math.PI), stD, sd * 0.24, 0.2, 0, pg);
                h.rotation.y = sd * Math.PI / 2;
                h.rotation.z = 0;
            }
        }
        const view = canvasTex(256, 160, (x, w, h) => {
            const g = x.createLinearGradient(0, 0, 0, h);
            g.addColorStop(0, '#7cc8ef');
            g.addColorStop(1, '#ffe9c2');
            x.fillStyle = g;
            x.fillRect(0, 0, w, h);
            x.fillStyle = type === 'condo' ? '#9fb8cc' : '#6fbf73';
            if (type === 'condo') {
                for (let i = 0; i < 8; i++)
                    x.fillRect(i * 32 + 4, 60 + (i % 3) * 20, 24, 100);
                x.fillStyle = '#cfd8e2';
                x.fillRect(110, 10, 14, 150);
                x.fillRect(140, 10, 14, 150);
            } else {
                x.beginPath();
                x.ellipse(128, 170, 200, 70, 0, 0, 7);
                x.fill();
            }
            x.strokeStyle = '#fffaf0';
            x.lineWidth = 8;
            x.strokeRect(0, 0, w, h);
            x.beginPath();
            x.moveTo(w / 2, 0);
            x.lineTo(w / 2, h);
            x.stroke();
        }
        );
        const vm = new THREE.Mesh(new THREE.PlaneGeometry(2.8,1.75),new THREE.MeshBasicMaterial({
            map: view
        }));
        vm.position.set(0, 2.4, -5.97);
        scene.add(vm);
        // built-in wardrobe facing into the room (-x), with two doors that swing open while you choose clothes
        const wardG = new THREE.Group();
        scene.add(wardG);
        const ward = U.mesh(U.roundedBox(0.7, 2.3, 1.4, 0.06), U.M('#c9a26a'), 7.45, 1.15, -1.2, wardG);
        U.mesh(new THREE.BoxGeometry(0.05,2.1,1.3), U.M('#3a2a1e'), 7.09, 1.15, -1.2, wardG);
        // dark inside
        const rail = U.mesh(U.cylGeo(0.02, 0.02, 1.2, 5), U.M('#c9ced6'), 7.3, 1.95, -1.2, wardG);
        rail.rotation.x = Math.PI / 2;
        ['#e0473a', '#3d7fd1', '#ffd34d', '#3fa66a', '#f2a0b5'].forEach( (c, k) => U.mesh(U.roundedBox(0.08, 0.75, 0.42, 0.03), U.M(c), 7.28, 1.55, -1.7 + k * 0.25, wardG).rotation.y = Math.PI / 2);
        const wDoors = [];
        for (const sgn of [-1, 1]) {
            const hinge = new THREE.Group();
            hinge.position.set(7.08, 0, -1.2 + sgn * 0.68);
            wardG.add(hinge);
            U.mesh(U.roundedBox(0.06, 2.15, 0.66, 0.02), U.M('#d9b47a'), 0, 1.15, -sgn * 0.33, hinge);
            U.mesh(U.roundedBox(0.04, 0.22, 0.04, 0.01), U.M('#8a6a2f'), -0.04, 1.15, -sgn * 0.6, hinge);
            if (sgn > 0) {
                const mir = new THREE.Mesh(new THREE.PlaneGeometry(0.5,1.5),new THREE.MeshBasicMaterial({
                    color: '#cfe8f5'
                }));
                mir.rotation.y = -Math.PI / 2;
                mir.position.set(-0.035, 1.2, -0.33);
                hinge.add(mir);
            }
            wDoors.push({
                hinge,
                sgn
            });
        }
        let wOpen = 0
          , wWant = 0;
        // stove: two-burner hob on the kitchen counter with a wok, flames and steam when you cook
        U.mesh(U.roundedBox(0.95, 0.06, 0.6, 0.02), U.M('#2c2620'), 6.6, 1.09, -5.3, kitG);
        for (const bx of [6.35, 6.85])
            U.mesh(U.cylGeo(0.13, 0.13, 0.03, 12), U.M('#5c5953'), bx, 1.13, -5.3, kitG);
        const wok = new THREE.Group();
        wok.position.set(6.35, 1.2, -5.3);
        kitG.add(wok);
        // kuali: a double-sided bowl (the old one-sided half sphere looked like a broken shell), steel rim, wooden handle and a helper loop
        {
            const bowl = U.mesh(new THREE.SphereGeometry(0.26,16,8,0,Math.PI * 2,Math.PI / 2,Math.PI / 2), new THREE.MeshToonMaterial({
                color: '#2c2620',
                gradientMap: U.grad,
                side: THREE.DoubleSide
            }), 0, 0.2, 0, wok);
            U.mesh(new THREE.TorusGeometry(0.26,0.018,6,20), U.M('#7a8494'), 0, 0.2, 0, wok).rotation.x = Math.PI / 2;
            U.mesh(U.cylGeo(0.022, 0.022, 0.34, 6), U.M('#6b4a2a'), 0.42, 0.22, 0, wok).rotation.z = Math.PI / 2;
            U.mesh(U.cylGeo(0.03, 0.03, 0.04, 8), U.M('#7a8494'), 0.26, 0.22, 0, wok).rotation.z = Math.PI / 2;
            U.mesh(new THREE.TorusGeometry(0.05,0.012,6,10,Math.PI), U.M('#7a8494'), -0.27, 0.22, 0, wok).rotation.y = -Math.PI / 2;
        }
        const food = U.mesh(U.cylGeo(0.2, 0.17, 0.05, 12), U.M('#f2c14e'), 0, 0.08, 0, wok);
        food.visible = false;
        const flameM = new THREE.MeshBasicMaterial({
            color: '#4fa3ff',
            transparent: true,
            opacity: 0.85
        })
          , flames = [];
        for (let k = 0; k < 8; k++) {
            const a = k / 8 * Math.PI * 2
              , f = new THREE.Mesh(new THREE.ConeGeometry(0.03,0.1,5),flameM);
            f.position.set(6.35 + Math.cos(a) * 0.11, 1.17, -5.3 + Math.sin(a) * 0.11);
            f.visible = false;
            kitG.add(f);
            flames.push(f);
        }
        const steamM = new THREE.MeshToonMaterial({
            color: '#ffffff',
            gradientMap: U.grad,
            transparent: true,
            opacity: 0.5
        })
          , steam = [];
        for (let k = 0; k < 7; k++) {
            const p = new THREE.Mesh(U.sphereGeo(0.09, 6),steamM.clone());
            p.visible = false;
            scene.add(p);
            steam.push({
                p,
                ph: k / 7
            });
        }
        const plate = new THREE.Group();
        plate.position.set(5.1, 1.06, -5.15);
        plate.visible = false;
        kitG.add(plate);
        U.mesh(U.cylGeo(0.22, 0.17, 0.04, 14), U.M('#ffffff'), 0, 0, 0, plate);
        const plateFood = U.mesh(U.sphereGeo(0.15, 10), U.M('#f2c14e'), 0, 0.06, 0, plate);
        plateFood.scale.y = 0.45;
        let cooking = false
          , cookT = 0;
        const _wv = new THREE.Vector3();
        // two-storey homes get a staircase (front right) up to the tingkat atas
        const twoStorey = ['teres', 'banglo'].includes(type);
        // (the Rumah Melayu is one floor, like the condo)
        // storage chest (Peti Simpanan) against the left wall: wood with brass corners and a padlock
        const chestG = new THREE.Group();
        scene.add(chestG);
        {
            const chest = new THREE.Group();
            chest.position.set(-7.05, 0, 0.8);
            chest.rotation.y = Math.PI / 2;
            chestG.add(chest);
            U.mesh(U.roundedBox(1.3, 0.6, 0.75, 0.05), U.M('#8a5a35'), 0, 0.3, 0, chest);
            const lid = U.mesh(new THREE.CylinderGeometry(0.375,0.375,1.3,14,1,false,0,Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), U.M('#9a6a40'), 0, 0.6, 0, chest);
            lid.scale.y = 0.5;
            for (const sx of [-0.6, 0.6])
                U.mesh(new THREE.BoxGeometry(0.08,0.62,0.78), U.M('#c9a24a'), sx, 0.31, 0, chest);
            U.mesh(new THREE.BoxGeometry(1.32,0.06,0.06), U.M('#c9a24a'), 0, 0.58, 0.37, chest);
            U.mesh(new THREE.BoxGeometry(0.14,0.16,0.05), U.M('#d9b44a'), 0, 0.5, 0.39, chest);
        }
        if (twoStorey) {
            const b = stairsUp(scene, 7.0, 1.2, 3.6, 0.2, 3.8, type === 'melayu' ? '#8a5a35' : '#c9a26a');
            colliders.push(Object.assign({
                type: 'box'
            }, b));
        }
        // meja makan: a free dining table by the kitchen with two chairs; cooked food is carried here and eaten sitting down
        const dineSeats = []
          , dineG = new THREE.Group();
        scene.add(dineG);
        {
            const tx = 2.9
              , tz = -3.2
              , wood = U.M('#8a5a35')
              , top = U.M('#c9a26a');
            U.mesh(U.roundedBox(1.3, 0.06, 1.0, 0.03), top, tx, 0.76, tz, dineG);
            for (const [lx,lz] of [[-0.55, -0.4], [0.55, -0.4], [-0.55, 0.4], [0.55, 0.4]])
                U.mesh(U.cylGeo(0.04, 0.04, 0.74, 6), wood, tx + lx, 0.37, tz + lz, dineG);
            U.mesh(U.cylGeo(0.09, 0.07, 0.12, 8), U.M('#fffaf0'), tx, 0.85, tz, dineG);
            U.mesh(U.sphereGeo(0.1, 8), U.M('#f2a0b5'), tx, 0.98, tz, dineG);
            // little vase
            for (const [cx,ry] of [[tx - 1.0, Math.PI / 2], [tx + 1.0, -Math.PI / 2]]) {
                const g = new THREE.Group();
                g.position.set(cx, 0, tz);
                g.rotation.y = ry;
                dineG.add(g);
                U.mesh(U.roundedBox(0.45, 0.06, 0.45, 0.03), wood, 0, 0.45, 0, g);
                U.mesh(U.roundedBox(0.45, 0.5, 0.05, 0.03), wood, 0, 0.7, -0.2, g);
                for (const [lx,lz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]])
                    U.mesh(U.cylGeo(0.02, 0.025, 0.45, 5), wood, lx, 0.22, lz, g);
                dineSeats.push({
                    x: cx,
                    z: tz,
                    yaw: ry,
                    y: 0.05,
                    table: {
                        x: tx,
                        z: tz,
                        y: 0.79
                    },
                    inside: true
                });
            }
        }
        const trophyG = new THREE.Group();
        scene.add(trophyG);
        {
            const ph = new THREE.Mesh(new THREE.BoxGeometry(2.9,1.9,0.65),new THREE.MeshBasicMaterial({
                visible: false
            }));
            ph.position.set(-3.0, 0.95, -5.42);
            trophyG.add(ph);
            trophyG.userData.ph = ph;
        }
        // furniture from Perabot Jaya: built hidden, shown when owned
        const FS = furnitureSet(scene)
          , F = FS.F;
        // built-ins: always there, but you can move / turn them (only the stairs and the garage door stay put)
        F.bed0 = bedG;
        F.ward0 = wardG;
        F.kitchen0 = kitG;
        F.chest0 = chestG;
        F.dine0 = dineG;
        F.trophy0 = trophyG;
        const BUILTIN = new Set(['bed0', 'ward0', 'kitchen0', 'chest0', 'dine0', 'trophy0']);
        const grow = growRoom(scene, colliders, SZ, 3, dineSeats);
        // the bigger homes: walls out, things along them with them
        // re-centre every piece on its own origin so it can be dragged and turned; keep a collider per piece
        const BOUND = {
            x0: -(R.hx - 0.4),
            x1: R.hx - 0.4,
            z0: R.back + 0.3,
            z1: 4.4
        };
        const FIXED = [{
            minX: -7.6,
            maxX: -6.3,
            minZ: 1.6,
            maxZ: 4.4
        }].concat(twoStorey ? [{
            minX: 6.2,
            maxX: 7.8,
            minZ: 0.2,
            maxZ: 3.6
        }] : []);
        // the garage doorway and the stairs
        for (const f of FIXED) {
            const [ax,az] = grow((f.minX + f.maxX) / 2, (f.minZ + f.maxZ) / 2);
            f.minX += ax;
            f.maxX += ax;
            f.minZ += az;
            f.maxZ += az;
        }
        const FOLLOW = {};
        const AR = arranger({
            scene,
            colliders,
            F,
            BUILTIN,
            BOUND,
            FIXED,
            spots: () => spots,
            FOLLOW
        })
          , {FI, place} = AR;
        const nGd = scene.children.length;
        // garage door in the right wall by the front: a roller shutter, a GARAJ sign and a key board with hooks
        {
            const sh = U.mesh(new THREE.BoxGeometry(0.08,2.6,2.6), U.M('#9aa3ad'), -7.95, 1.3, 3.0, scene);
            for (let k = 0; k < 8; k++)
                U.mesh(new THREE.BoxGeometry(0.1,0.04,2.6), U.M('#7a8494'), -7.94, 0.25 + k * 0.32, 3.0, scene);
            U.signMesh('GARAJ', '#2c2620', '#ffd34d', 1.4, 0.4, scene, -7.93, 2.95, 3.0, Math.PI / 2);
            U.mesh(new THREE.BoxGeometry(0.06,0.5,0.9), U.M('#8a5a35'), -7.95, 1.9, 4.9, scene);
            for (let k = 0; k < 4; k++)
                U.mesh(U.sphereGeo(0.035, 6), U.M('#c9a227'), -7.9, 1.8, 4.6 + k * 0.2, scene);
        }
        scene.children.slice(nGd).forEach(o => {
            o.position.x += grow(-7.9, 3)[0];
        }
        );
        // the garage door moves out with its wall
        const spots = [{
            id: 'sleep',
            x: -4.8,
            z: -4,
            r: 1.4,
            label: 'Tidur: rest to full HP & stamina'
        }, {
            id: 'wardrobe',
            x: 6.2,
            z: -1.2,
            r: 1.3,
            label: 'Almari baju: change your clothes'
        }, {
            id: 'cook',
            x: 6.0,
            z: -4.2,
            r: 1.4,
            label: 'Dapur: masak (Maggi, nasi goreng, mee goreng…)'
        }, {
            id: 'arrange',
            x: -3.6,
            z: 4.3,
            r: 1.3,
            label: 'Susun perabot: drag your furniture around'
        }, {
            id: 'stash',
            x: -6.0,
            z: 0.8,
            r: 1.1,
            label: '📦 Peti Simpanan: store things from your bag'
        }, {
            id: 'garageIn',
            x: -6.6,
            z: 3.0,
            r: 1.3,
            label: '🚗 Garaj: go through to the garage (2 cars + 2 motors)'
        }, ...(twoStorey ? [{
            id: 'floorUp',
            x: 5.9,
            z: 2.8,
            r: 2.1,
            label: 'Naik tangga · go upstairs'
        }] : []), // (a big circle: anywhere along the stairs)
        ];
        for (const q of spots) {
            const [ax,az] = grow(q.x, q.z);
            q.x += ax;
            q.z += az;
        }
        // what moves with each built-in: its spots, the dining seats, where you stand to cook
        const kitSpot = {
            x: 6.3,
            z: -4.45,
            yaw: Math.PI
        };
        {
            const [ax,az] = grow(kitSpot.x, kitSpot.z);
            kitSpot.x += ax;
            kitSpot.z += az;
        }
        const follow = (id, o, yaw) => {
            const d = FI[id].def;
            (FOLLOW[id] = FOLLOW[id] || []).push(Object.assign({
                o,
                ox: o.x - d.x,
                oz: o.z - d.z
            }, yaw ? {
                oyaw: o.yaw
            } : {}, o.table ? {
                t: true,
                tx: o.table.x - d.x,
                tz: o.table.z - d.z
            } : {}));
        }
        ;
        follow('kitchen0', spots.find(q => q.id === 'cook'));
        follow('kitchen0', kitSpot, true);
        follow('chest0', spots.find(q => q.id === 'stash'));
        for (const q of dineSeats)
            follow('dine0', q, true);
        return {
            kind: 'home_' + type,
            name: st.name,
            scene,
            colliders,
            resolve: resolver(colliders, scene, R.hx - 0.5),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            seats: dineSeats,
            spots,
            upKind: twoStorey ? 'up' : null,
            setFurniture: AR.setFurniture,
            setSurface: surfaceKit(R, floorTex, wallTex),
            furniture: AR.api({
                trophySlot: () => trophyG
            }),
            wardrobe(open) {
                wWant = open ? 1 : 0;
            },
            kitchen: {
                spot: kitSpot,
                wokPos: () => wok.getWorldPosition(new THREE.Vector3()),
                start(col) {
                    cooking = true;
                    cookT = 0;
                    food.visible = true;
                    food.material = U.M(col || '#f2c14e');
                    flames.forEach(f => (f.visible = true));
                    plate.visible = false;
                },
                stop(col) {
                    cooking = false;
                    food.visible = false;
                    flames.forEach(f => (f.visible = false));
                    steam.forEach(q => (q.p.visible = false));
                    wok.position.y = 1.2;
                    wok.rotation.set(0, 0, 0);
                    plateFood.material = U.M(col || '#f2c14e');
                    plate.visible = true;
                },
                clearPlate() {
                    plate.visible = false;
                },
            },
            update(dt, t) {
                FS.anim(dt, t);
                wOpen += (wWant - wOpen) * Math.min(1, dt * 6);
                for (const d of wDoors)
                    d.hinge.rotation.y = d.sgn * wOpen * 1.9;
                if (cooking) {
                    cookT += dt;
                    // toss the wok every so often, flames flicker, steam rises
                    const toss = Math.max(0, Math.sin(cookT * 5.5));
                    wok.position.y = 1.2 + toss * 0.05;
                    wok.rotation.z = toss * 0.12;
                    food.position.y = 0.05 + toss * 0.12;
                    flames.forEach( (f, k) => {
                        f.scale.y = 0.7 + Math.random() * 0.8;
                    }
                    );
                    for (const q of steam) {
                        const k = (cookT * 0.6 + q.ph) % 1;
                        q.p.visible = true;
                        const wp = wok.getWorldPosition(_wv);
                        q.p.position.set(wp.x + Math.sin(t * 2 + q.ph * 9) * 0.12 * k, 1.35 + k * 1.1, wp.z);
                        q.p.scale.setScalar(0.6 + k * 1.8);
                        q.p.material.opacity = 0.5 * (1 - k);
                    }
                }
            },
        };
    }

    // ---------------- Joya Grocer: upmarket supermarket ----------------
    // Layout from Jaya Grocer stores: fresh produce in wooden crates at the entrance under pendant lamps, bakery wall, deli & fish
    // counter at the back, dairy/drinks chillers, frozen island, gondola aisles with promo end-caps, two checkout lanes.
    function joya() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#f3f2ee';
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = '#e6e5e0';
            x.fillRect(0, 0, 32, 32);
            x.fillRect(32, 32, 32, 32);
            x.fillStyle = 'rgba(255,255,255,.5)';
            x.fillRect(4, 4, 10, 3);
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#fbfbf7';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#07864a';
            x.fillRect(0, 96, 64, 32);
            x.fillStyle = '#ec2028';
            x.fillRect(0, 92, 64, 4);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#16261c',
            matColor: '#07864a'
        });
        const {scene, colliders} = R;
        const PROD = ['#ec2028', '#ffd34d', '#3d7fd1', '#3fa66a', '#f08a3c', '#ffffff', '#8e6cc7', '#f2a0b5', '#2c2620', '#7cc8ef'];
        const steel = U.M('#dfe4e8')
          , steelD = U.M('#9aa3ad')
          , wood = U.M('#b07a42')
          , woodD = U.M('#8a5a2c')
          , green = U.M('#07864a')
          , red = U.M('#ec2028');
        const box = (x0, x1, z0, z1) => colliders.push({
            type: 'box',
            minX: x0,
            maxX: x1,
            minZ: z0,
            maxZ: z1
        });
        const label = (text, bg, fg, w, h, x, y, z, ry=0, both=false) => {
            const t = canvasTex(256, Math.round(256 * h / w), (c, W, H) => {
                c.fillStyle = bg;
                c.fillRect(0, 0, W, H);
                c.fillStyle = fg;
                c.font = `700 ${Math.round(H * 0.5)}px Fredoka, sans-serif`;
                c.textAlign = 'center';
                c.textBaseline = 'middle';
                c.fillText(text, W / 2, H / 2 + 2);
            }
            );
            for (const r of both ? [ry, ry + Math.PI] : [ry]) {
                const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({
                    map: t
                }));
                m.position.set(x + (both ? Math.sin(r) * 0.01 : 0), y, z + (both ? Math.cos(r) * 0.01 : 0));
                m.rotation.y = r;
                scene.add(m);
            }
        }
        ;
        // a "wood-look" floor under the fresh produce area, like the market-style entrance
        {
            const m = U.mesh(new THREE.BoxGeometry(5.6,0.02,3.6), U.M('#c9965e'), -4.9, 0.011, 3.0, scene);
            m.castShadow = false;
            for (let i = 0; i < 9; i++)
                U.mesh(new THREE.BoxGeometry(5.6,0.022,0.03), woodD, -4.9, 0.012, 1.3 + i * 0.4, scene);
        }

        // logo over the back wall
        const logo = canvasTex(512, 128, (x, w, h) => {
            x.fillStyle = '#ffffff';
            x.fillRect(0, 0, w, h);
            x.fillStyle = '#ec2028';
            x.font = 'italic 700 72px Georgia, serif';
            x.textBaseline = 'middle';
            x.fillText('Joya', 120, 66);
            x.fillStyle = '#07864a';
            x.font = '700 52px Fredoka, sans-serif';
            x.fillText('GROCER', 290, 70);
            x.strokeStyle = '#ec2028';
            x.lineWidth = 8;
            x.beginPath();
            x.moveTo(20, 34);
            x.lineTo(36, 34);
            x.lineTo(52, 86);
            x.lineTo(100, 86);
            x.lineTo(108, 50);
            x.lineTo(44, 50);
            x.stroke();
            x.fillStyle = '#ec2028';
            x.beginPath();
            x.arc(58, 102, 8, 0, 7);
            x.arc(94, 102, 8, 0, 7);
            x.fill();
            x.fillStyle = '#3fa66a';
            x.beginPath();
            x.arc(70, 42, 10, 0, 7);
            x.fill();
            x.fillStyle = '#ffd34d';
            x.beginPath();
            x.arc(88, 40, 9, 0, 7);
            x.fill();
        }
        );
        {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6,0.9),new THREE.MeshBasicMaterial({
                map: logo
            }));
            m.position.set(-4.4, 3.95, -5.98);
            scene.add(m);
        }

        // ---- back-left: multideck dairy & drinks chillers (open fronts, lit shelves, air curtain strip) ----
        const glow = new THREE.MeshBasicMaterial({
            color: '#e6f6ff'
        });
        for (let i = 0; i < 3; i++) {
            const cx = -6.55 + i * 1.95;
            U.mesh(U.roundedBox(1.9, 2.5, 0.9, 0.04), steel, cx, 1.25, -5.5, scene);
            U.mesh(new THREE.BoxGeometry(1.7,2.1,0.02), glow, cx, 1.3, -5.6, scene);
            for (let r = 0; r < 4; r++) {
                U.mesh(new THREE.BoxGeometry(1.7,0.03,0.55), steelD, cx, 0.42 + r * 0.5, -5.33 + r * 0.03, scene);
                for (let k = 0; k < 7; k++) {
                    const dairy = i === 0;
                    U.mesh(dairy ? new THREE.BoxGeometry(0.14,0.26,0.14) : U.cylGeo(0.06, 0.06, 0.32, 6), U.M(dairy ? ['#ffffff', '#7cc8ef', '#ffd34d', '#ffffff'][(k + r) % 4] : PROD[(k + r * 3) % 10]), cx - 0.72 + k * 0.24, 0.58 + r * 0.5, -5.25 + r * 0.03, scene);
                }
            }
            U.mesh(new THREE.BoxGeometry(1.8,0.12,0.05), green, cx, 2.45, -5.04, scene);
            U.mesh(new THREE.BoxGeometry(1.8,0.06,0.06), new THREE.MeshBasicMaterial({
                color: '#ffd34d'
            }), cx, 0.32, -5.04, scene);
            // price strip
        }
        box(-7.6, -1.7, -6.2, -4.95);
        label('SUSU · TELUR · MINUMAN SEJUK', '#07864a', '#ffffff', 3.4, 0.36, -4.6, 2.85, -5.02);
        // ---- back-right: deli, butcher & fishmonger counter (curved glass, meat, fish on ice), staff in white ----
        U.mesh(U.roundedBox(5.2, 0.95, 0.9, 0.06), U.M('#fbfbf7'), 4.6, 0.48, -4.5, scene);
        U.mesh(new THREE.BoxGeometry(5.2,0.1,0.92), green, 4.6, 0.12, -4.5, scene);
        const glassM = new THREE.MeshToonMaterial({
            color: '#dff3ff',
            gradientMap: U.grad,
            transparent: true,
            opacity: 0.35
        });
        {
            const gm = new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,5.1,12,1,true,0,Math.PI / 2),glassM);
            gm.rotation.z = Math.PI / 2;
            gm.position.set(4.6, 0.97, -4.55);
            scene.add(gm);
        }
        U.mesh(new THREE.BoxGeometry(5.0,0.04,0.7), U.M('#f4fbff'), 4.6, 0.98, -4.55, scene);
        // ice bed
        for (let k = 0; k < 10; k++) {
            const fish = k > 5
              , m = U.mesh(U.sphereGeo(fish ? 0.09 : 0.12, 8), U.M(fish ? ['#9fb0bd', '#c9d3db', '#f07a5a'][k % 3] : ['#c8402a', '#e8a0a0', '#b8483a', '#f2c9a0'][k % 4]), 2.4 + k * 0.48, 1.06, -4.55 + (k % 2) * 0.18, scene);
            m.scale.set(fish ? 2.6 : 1.4, 0.45, fish ? 0.8 : 1.1);
        }
        U.mesh(new THREE.BoxGeometry(5.4,0.06,1.2), steelD, 4.6, 2.2, -5.4, scene);
        // back shelf
        for (let k = 0; k < 8; k++)
            U.mesh(U.cylGeo(0.07, 0.07, 0.28, 8), U.M(PROD[k]), 2.4 + k * 0.6, 2.38, -5.5, scene);
        label('DELI · DAGING · IKAN SEGAR', '#ec2028', '#ffffff', 3.4, 0.4, 4.6, 3.0, -5.95);
        box(1.9, 7.3, -6.2, -4.0);
        const butcher = npc(scene, {
            skin: 4,
            hairStyle: 0,
            shirtStyle: 3,
            shirt: 0,
            pants: 0,
            headwear: 2
        }, 3.6, -5.2, 0);
        const fishmonger = npc(scene, {
            skin: 1,
            hairStyle: 3,
            gender: 1,
            shirtStyle: 0,
            shirt: 0,
            headwear: 2
        }, 5.8, -5.2, 0);

        // ---- left wall: bakery (timber shelves, baskets of bread, "fresh bakes" sign) ----
        U.mesh(U.roundedBox(0.75, 2.3, 3.6, 0.04), wood, -7.4, 1.15, -1.6, scene);
        box(-8, -6.95, -3.5, 0.3);
        for (let r = 0; r < 4; r++) {
            U.mesh(new THREE.BoxGeometry(0.62,0.04,3.5), woodD, -7.15, 0.4 + r * 0.5, -1.6, scene);
            for (let k = 0; k < 7; k++) {
                const b = U.mesh(U.sphereGeo(0.15, 8), U.M(['#d9a35a', '#c98a3a', '#e8c48a', '#a8632a'][(k + r) % 4]), -7.1, 0.52 + r * 0.5, -3.1 + k * 0.5, scene);
                b.scale.set(1, r === 3 ? 0.9 : 0.6, r === 0 ? 2.2 : 1.5);
            }
        }
        for (let k = 0; k < 3; k++) {
            const bk = U.mesh(U.cylGeo(0.28, 0.22, 0.2, 10), wood, -6.4, 0.95, -2.8 + k * 1.1, scene);
            for (let q = 0; q < 3; q++)
                U.mesh(U.sphereGeo(0.08, 6), U.M('#e8c48a'), -6.4 + (q - 1) * 0.1, 1.08, -2.8 + k * 1.1, scene);
        }
        U.mesh(U.roundedBox(0.8, 0.85, 3.4, 0.04), wood, -6.4, 0.43, -1.6, scene);
        box(-6.85, -5.95, -3.35, 0.15);
        label('FRESH BAKES · ROTI', '#6b4428', '#ffe9c2', 2.2, 0.45, -7.05, 2.75, -1.6, Math.PI / 2);
        const baker = npc(scene, {
            skin: 2,
            hairStyle: 1,
            shirtStyle: 0,
            shirt: 0,
            headwear: 2
        }, -7.0, 0.9, Math.PI / 2);

        // ---- centre: three gondola aisles with yellow price strips and promo end-caps; hanging aisle signs ----
        const AISLES = [['1 · BIJIRIN & SARAPAN', -3.8], ['2 · MAKANAN TIN & SOS', -1.1], ['3 · SNEK & MINUMAN', 1.6]];
        AISLES.forEach( ([lab,ax], ai) => {
            // gondola: thin back spine, a plinth, open shelves both sides full of stock
            U.mesh(new THREE.BoxGeometry(0.1,1.95,3.8), steel, ax, 0.98, -1.75, scene);
            U.mesh(new THREE.BoxGeometry(0.9,0.16,3.8), steelD, ax, 0.08, -1.75, scene);
            for (const end of [-1, 1])
                U.mesh(new THREE.BoxGeometry(0.9,1.95,0.05), steel, ax, 0.98, -1.75 + end * 1.9, scene);
            for (const side of [-1, 1])
                for (let r = 0; r < 4; r++) {
                    const sy = 0.16 + r * 0.44;
                    U.mesh(new THREE.BoxGeometry(0.38,0.03,3.72), U.M('#eef1f3'), ax + side * 0.24, sy, -1.75, scene);
                    U.mesh(new THREE.BoxGeometry(0.03,0.06,3.72), U.M('#ffd34d'), ax + side * 0.44, sy + 0.01, -1.75, scene);
                    for (let k = 0; k < 13; k++) {
                        const kind = (k + r + ai) % 3
                          , h = kind === 1 ? 0.32 : kind === 2 ? 0.24 : 0.28;
                        U.mesh(kind === 2 ? U.cylGeo(0.065, 0.065, h, 7) : new THREE.BoxGeometry(0.2,h,kind ? 0.13 : 0.24), U.M(PROD[(k * 3 + r * 2 + ai + (side > 0 ? 4 : 0)) % 10]), ax + side * 0.25, sy + 0.02 + h / 2, -3.5 + k * 0.29, scene);
                    }
                }
            // promo end-cap facing the shoppers, with a red price card
            U.mesh(U.roundedBox(1.0, 1.3, 0.6, 0.04), red, ax, 0.65, 0.45, scene);
            for (let r = 0; r < 3; r++)
                for (let k = 0; k < 4; k++)
                    U.mesh(new THREE.BoxGeometry(0.18,0.26,0.16), U.M(PROD[(k + r + ai * 2) % 10]), ax - 0.33 + k * 0.22, 0.27 + r * 0.4, 0.78, scene);
            label(['PROMO RM 9.90', 'BELI 1 PERCUMA 1', 'JIMAT 30%'][ai], '#ffd34d', '#ec2028', 0.9, 0.3, ax, 1.5, 0.76);
            box(ax - 0.55, ax + 0.55, -3.7, 0.8);
            label(lab, '#07864a', '#ffffff', 1.9, 0.38, ax, 3.15, -1.75, 0, true);
            U.mesh(U.cylGeo(0.006, 0.006, 1.3, 3), U.M('#3d3326'), ax, 3.95, -1.75, scene);
        }
        );
        // ---- right-middle: frozen food island (glass-lid chest freezers) ----
        U.mesh(U.roundedBox(1.4, 0.85, 3.2, 0.05), U.M('#ffffff'), 4.6, 0.43, -1.6, scene);
        U.mesh(new THREE.BoxGeometry(1.3,0.02,3.1), new THREE.MeshBasicMaterial({
            color: '#cfeeff'
        }), 4.6, 0.87, -1.6, scene);
        for (let k = 0; k < 12; k++)
            U.mesh(new THREE.BoxGeometry(0.28,0.12,0.2), U.M(['#7cc8ef', '#ffffff', '#ec2028', '#ffd34d'][k % 4]), 4.35 + (k % 2) * 0.5, 0.8, -2.9 + Math.floor(k / 2) * 0.5, scene);
        label('SEJUK BEKU · FROZEN', '#3d7fd1', '#ffffff', 1.6, 0.32, 4.6, 3.15, -1.6, 0, true);
        U.mesh(U.cylGeo(0.006, 0.006, 1.3, 3), U.M('#3d3326'), 4.6, 3.95, -1.6, scene);
        box(3.85, 5.35, -3.25, 0.05);

        // ---- front-left: fresh produce in tiered wooden crates, chalkboard signs, pendant lamps ----
        const PRODUCE = [['#ec2028', 'Epal Fuji', 'ball'], ['#9bd13a', 'Limau Nipis', 'ball'], ['#ffd34d', 'Pisang Berangan', 'banana'], ['#3fa66a', 'Sawi Hijau', 'leaf'], ['#f08a3c', 'Lobak Merah', 'carrot'], ['#8e3a8a', 'Terung', 'long'], ['#e0302a', 'Cili Merah', 'chili'], ['#f2ead0', 'Bawang', 'ball']];
        PRODUCE.forEach( ([col,nm,shape], i) => {
            const tx = -7.0 + (i % 4) * 1.25
              , tz = 1.9 + Math.floor(i / 4) * 1.45;
            // tilted crate on a stand
            U.mesh(new THREE.BoxGeometry(1.1,0.6,0.9), woodD, tx, 0.3, tz, scene);
            const crate = new THREE.Group();
            crate.position.set(tx, 0.72, tz);
            crate.rotation.x = 0.28;
            scene.add(crate);
            U.mesh(new THREE.BoxGeometry(1.1,0.08,0.9), wood, 0, 0, 0, crate);
            for (const [w,d,x,z] of [[1.1, 0.06, 0, 0.45], [1.1, 0.06, 0, -0.45], [0.06, 0.9, 0.55, 0], [0.06, 0.9, -0.55, 0]])
                U.mesh(new THREE.BoxGeometry(w,0.22,d), wood, x, 0.1, z, crate);
            for (let k = 0; k < 16; k++) {
                const px = -0.4 + (k % 4) * 0.27
                  , pz = -0.32 + Math.floor(k / 4) * 0.21;
                const geo = shape === 'banana' ? U.cylGeo(0.045, 0.04, 0.28, 6) : shape === 'carrot' ? new THREE.ConeGeometry(0.05,0.3,6) : shape === 'long' || shape === 'chili' ? U.cylGeo(shape === 'chili' ? 0.025 : 0.06, 0.04, shape === 'chili' ? 0.16 : 0.28, 6) : U.sphereGeo(shape === 'leaf' ? 0.12 : 0.1, 7);
                const m = U.mesh(geo, U.M(col), px, 0.14 + (k % 3) * 0.02, pz, crate);
                if (shape !== 'ball' && shape !== 'leaf')
                    m.rotation.z = Math.PI / 2 + (k % 3) * 0.3;
                if (shape === 'leaf')
                    m.scale.set(1, 0.6, 1.4);
            }
            // chalkboard price sign on a stick
            const tag = canvasTex(160, 96, (x, w, h) => {
                x.fillStyle = '#2c2f2a';
                x.fillRect(0, 0, w, h);
                x.strokeStyle = '#b07a42';
                x.lineWidth = 8;
                x.strokeRect(0, 0, w, h);
                x.fillStyle = '#fffaf0';
                x.font = '700 22px Fredoka, sans-serif';
                x.textAlign = 'center';
                x.fillText(nm, w / 2, 38);
                x.fillStyle = '#ffd34d';
                x.font = '700 26px Fredoka, sans-serif';
                x.fillText('RM ' + (1.9 + i * 0.6).toFixed(2), w / 2, 74);
            }
            );
            const tm = new THREE.Mesh(new THREE.PlaneGeometry(0.55,0.33),new THREE.MeshBasicMaterial({
                map: tag
            }));
            tm.position.set(tx, 1.32, tz - 0.42);
            scene.add(tm);
            U.mesh(U.cylGeo(0.012, 0.012, 0.5, 3), U.M('#3d3326'), tx, 1.05, tz - 0.44, scene);
            // Each row is continuous: the tiny gaps between crates cannot fit a body.
            if (i % 4 === 0)
                box(tx - 0.58, tx + 3 * 1.25 + 0.58, tz - 0.58, tz + 0.58);
        }
        );
        const warm = new THREE.MeshBasicMaterial({
            color: '#ffe2a8'
        });
        for (const [lx,lz] of [[-6.4, 1.9], [-4.0, 1.9], [-6.4, 3.35], [-4.0, 3.35]]) {
            U.mesh(U.cylGeo(0.006, 0.006, 1.4, 3), U.M('#3d3326'), lx, 3.95, lz, scene);
            U.mesh(U.cylGeo(0.1, 0.3, 0.26, 12, 1, true), green, lx, 3.2, lz, scene);
            U.mesh(U.sphereGeo(0.09, 8), warm, lx, 3.1, lz, scene);
        }
        label('SEGAR DARI LADANG · FARM FRESH', '#3fa66a', '#ffffff', 3.2, 0.4, -5.2, 3.6, 1.2, 0, true);

        // ---- front-right: two checkout lanes with lane lights, conveyor, impulse racks, card terminals ----
        const cashiers = [];
        [[2.9, 1], [5.6, 2], [0.2, 3]].forEach( ([cx,n]) => {
            // lane 3 (by the door) has no cashier: a part-timer opens it
            U.mesh(U.roundedBox(0.9, 0.95, 2.2, 0.05), green, cx, 0.48, 2.7, scene);
            U.mesh(new THREE.BoxGeometry(0.6,0.03,1.6), U.M('#2c2620'), cx, 0.97, 2.9, scene);
            U.mesh(U.roundedBox(0.4, 0.32, 0.35, 0.03), U.M('#3a3f4b'), cx - 0.15, 1.13, 1.95, scene);
            U.mesh(new THREE.BoxGeometry(0.3,0.2,0.02), new THREE.MeshBasicMaterial({
                color: '#9be37a'
            }), cx - 0.15, 1.24, 2.13, scene);
            U.mesh(U.cylGeo(0.03, 0.03, 2.3, 6), steelD, cx + 0.4, 1.15, 1.75, scene);
            const ll = canvasTex(64, 64, (x, w, h) => {
                x.fillStyle = '#07864a';
                x.beginPath();
                x.arc(32, 32, 30, 0, 7);
                x.fill();
                x.fillStyle = '#fff';
                x.font = '700 38px Fredoka, sans-serif';
                x.textAlign = 'center';
                x.textBaseline = 'middle';
                x.fillText(String(n), 32, 34);
            }
            );
            for (const ry of [0, Math.PI]) {
                const m = new THREE.Mesh(new THREE.CircleGeometry(0.22,18),new THREE.MeshBasicMaterial({
                    map: ll
                }));
                m.position.set(cx + 0.4, 2.45, 1.75 + (ry ? -0.01 : 0.01));
                m.rotation.y = ry;
                scene.add(m);
            }
            // impulse rack of sweets by the lane
            U.mesh(U.roundedBox(0.3, 1.1, 0.8, 0.03), steel, cx + 0.75, 0.55, 3.4, scene);
            for (let r = 0; r < 3; r++)
                for (let k = 0; k < 3; k++)
                    U.mesh(new THREE.BoxGeometry(0.08,0.14,0.2), U.M(PROD[(k + r * 2 + n) % 10]), cx + 0.62, 0.35 + r * 0.32, 3.15 + k * 0.25, scene);
            if (n < 3)
                cashiers.push(npc(scene, {
                    skin: n === 1 ? 2 : 5,
                    hairStyle: n === 1 ? 3 : 0,
                    gender: n === 1 ? 1 : 0,
                    shirtStyle: 0,
                    shirt: 2,
                    headwear: n === 1 ? 5 : 0
                }, cx - 0.75, 2.4, Math.PI / 2));
            box(cx - 0.5, cx + 0.95, 1.55, 3.85);
        }
        );
        // red baskets and trolleys by the door
        for (let k = 0; k < 5; k++)
            U.mesh(U.roundedBox(0.55, 0.16, 0.38, 0.03), red, 1.0, 0.08 + k * 0.11, 5.0, scene);
        const trolley = (x, z, ry, par) => {
            const tg = new THREE.Group();
            tg.position.set(x, 0, z);
            tg.rotation.y = ry;
            (par || scene).add(tg);
            const bx = new THREE.Mesh(new THREE.BoxGeometry(0.55,0.42,0.8),new THREE.MeshToonMaterial({
                color: '#c9ced6',
                gradientMap: U.grad,
                wireframe: true
            }));
            bx.position.y = 0.68;
            tg.add(bx);
            U.mesh(new THREE.BoxGeometry(0.5,0.03,0.75), steelD, 0, 0.47, 0, tg);
            U.mesh(U.cylGeo(0.022, 0.022, 0.6, 5), red, 0, 1.0, -0.45, tg).rotation.z = Math.PI / 2;
            for (const [wx,wz] of [[-0.22, -0.35], [0.22, -0.35], [-0.22, 0.35], [0.22, 0.35]])
                U.mesh(U.sphereGeo(0.055, 6), U.M('#2c2620'), wx, 0.055, wz, tg);
            return tg;
        }
        ;
        for (let k = 0; k < 3; k++)
            trolley(-1.6 - k * 0.22, 5.0, 0);
        box(-2.3, -1.3, 4.5, 5.5);
        box(0.7, 1.3, 4.8, 5.2);
        // drop-ceiling light panels and a couple of hanging promo banners
        const lp = new THREE.MeshBasicMaterial({
            color: '#fdfdf6'
        });
        for (const lx of [-3.8, -1.1, 1.6, 4.6])
            for (const lz of [-3.4, -0.2])
                U.mesh(new THREE.BoxGeometry(1.4,0.05,0.35), lp, lx, 4.5, lz, scene);
        label('JIMAT! HARGA ISTIMEWA MINGGU INI', '#ec2028', '#ffffff', 3.8, 0.42, 1.4, 3.7, 1.0, 0, true);

        // no shoppers any more: the two trolley pushers (and their trolleys' moving colliders) and the two browsers made the aisles
        // hard to walk through (players complained). Only the staff behind the counters are left.
        const walkers = []
          , browsers = [];
        const staff = [butcher, fishmonger, baker, ...cashiers];
        return {
            kind: 'joya',
            name: 'Joya Grocer',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            cashiers,
            // the two checkout staff (a part-timer takes lane 2's place, or lane 1's, or opens lane 3)
            lane3: {
                x: 0.2 - 0.75,
                z: 2.4
            },
            spawn: {
                x: 0,
                z: 4.6,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots: [{
                id: 'grocer',
                x: 2.2,
                z: 4.4,
                r: 1.2,
                label: 'Kaunter 1: bayar barang dapur (all groceries)'
            }, {
                id: 'grocer2',
                x: 4.8,
                z: 4.4,
                r: 1.2,
                label: 'Kaunter 2: bayar barang dapur · or ask for part-time work 💼'
            }, {
                id: 'bakery',
                x: -5.3,
                z: -1.6,
                r: 1.2,
                label: 'Bakery: roti & kaya'
            }, {
                id: 'produce',
                x: -4.5,
                z: 4.6,
                r: 1.6,
                label: 'Sayur, cili & buah segar'
            }, {
                id: 'deli',
                x: 4.6,
                z: -3.5,
                r: 1.4,
                label: 'Deli: ayam & daging segar'
            }, {
                id: 'dairy',
                x: -4.6,
                z: -4.4,
                r: 1.3,
                label: 'Chiller: telur, santan & susu'
            }, ],
            update(dt, t) {
                staff.forEach( (m, k) => {
                    m.animate(dt, 0, false);
                    m.head.rotation.y = Math.sin(t * 0.5 + k) * 0.45;
                }
                );
                browsers.forEach( (m, k) => {
                    m.animate(dt, 0, false);
                    m.head.rotation.x = 0.25 + Math.sin(t * 0.5 + k) * 0.15;
                    m.head.rotation.y = Math.sin(t * 0.3 + k * 2) * 0.5;
                }
                );
                for (const w of walkers) {
                    const a = w.path[w.seg]
                      , b = w.path[(w.seg + 1) % w.path.length]
                      , L = Math.hypot(b[0] - a[0], b[1] - a[1]);
                    w.f += w.speed * dt / L;
                    if (w.f >= 1) {
                        w.f = 0;
                        w.seg = (w.seg + 1) % w.path.length;
                    }
                    const x = a[0] + (b[0] - a[0]) * w.f
                      , z = a[1] + (b[1] - a[1]) * w.f;
                    w.m.group.position.set(x, 0, z);
                    w.m.group.rotation.y = U.angLerp(w.m.group.rotation.y, Math.atan2(b[0] - a[0], b[1] - a[1]), Math.min(1, dt * 5));
                    w.m.animate(dt, w.speed * 1.4, false);
                }
            },
        };
    }

    // ---------------- Perabot Jaya: furniture showroom (room-set vignettes on rugs, price tags, sales counter) ----------------
    function perabot() {
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = '#c9965e';
            x.fillRect(0, 0, 64, 64);
            for (let i = 0; i < 4; i++) {
                x.fillStyle = i % 2 ? '#bd8a52' : '#d4a26a';
                x.fillRect(0, i * 16, 64, 15);
                x.fillStyle = 'rgba(80,50,20,.25)';
                x.fillRect(((i * 23) % 64), i * 16, 2, 15);
            }
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = '#f6eedd';
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = '#8a5a35';
            x.fillRect(0, 104, 64, 24);
            x.fillStyle = '#c9a26a';
            x.fillRect(0, 100, 64, 4);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: '#2a1d14',
            matColor: '#8a5a35'
        });
        const {scene, colliders} = R;
        const FS = furnitureSet(scene)
          , F = FS.F
          , info = centreFurniture(F);
        // where each piece is shown: [x, z, rotation]; wall/ceiling pieces keep their own height
        const SPOT = {
            rak: [-6.4, -5.3, 0],
            tv: [-3.9, -5.0, 0],
            akuarium: [-1.4, -5.25, 0],
            lukisan: [-1.4, null, 0],
            peti: [1.2, -5.15, 0],
            almari: [3.3, -5.15, 0],
            karaoke: [5.6, -5.0, 0],
            sofa: [-4.4, -2.5, Math.PI],
            tikar: [-4.4, -1.4, 0],
            mejakopi: [-4.4, -1.1, 0],
            lampu: [-6.6, -2.6, 0],
            kucing: [-2.2, -0.6, 0],
            meja: [3.6, -1.7, 0],
            kipas: [3.6, -1.7, 0],
            pokok: [6.7, -2.6, 0],
            rotan: [1.0, -1.3, Math.PI],
        };
        const tagFor = (id) => {
            const f = MGC.FURNITURE.find(q => q.id === id);
            return canvasTex(256, 128, (x, w, h) => {
                x.fillStyle = '#fffaf0';
                x.fillRect(0, 0, w, h);
                x.fillStyle = '#8a5a35';
                x.fillRect(0, 0, w, 10);
                x.fillStyle = '#3d3326';
                x.font = '700 28px Fredoka, sans-serif';
                x.textAlign = 'center';
                x.fillText(f.name, w / 2, 52);
                x.fillStyle = '#e0473a';
                x.font = '700 36px Fredoka, sans-serif';
                x.fillText('RM ' + f.price, w / 2, 98);
                x.strokeStyle = '#3d3326';
                x.lineWidth = 6;
                x.strokeRect(3, 3, w - 6, h - 6);
            }
            );
        }
        ;
        const spots = [];
        for (const id in F) {
            const g = F[id]
              , I = info[id]
              , sp = SPOT[id] || [0, 0, 0];
            if (id.startsWith('pm_') || id.startsWith('pt_') || id.startsWith('ml_')) {
                g.visible = false;
                continue;
            }
            // pasar malam limited pieces and pet-shop items: not sold here
            g.visible = true;
            if (id === 'lukisan')
                g.position.x = sp[0];
            else if (id === 'kipas') {
                g.position.x = sp[0];
                g.position.z = sp[1];
            } else {
                g.position.set(sp[0], 0, sp[1]);
                g.rotation.y = sp[2];
                if (id !== 'tikar')
                    solid(colliders, g);
            }
            // price tag on a little stand in front of the piece (and a buy spot where you stand)
            const fz = (id === 'lukisan' ? -5.6 : id === 'kipas' ? sp[1] + 1.2 : sp[1] + I.d / 2) + 0.35
              , fx = id === 'kipas' ? sp[0] - 1.5 : id === 'tikar' ? sp[0] + 1.6 : sp[0];
            if (id === 'mejakopi' || id === 'tikar') {/* tags would clutter the rug: the sofa vignette has its own tags below */
            }
            const tg = new THREE.Group();
            tg.position.set(fx + (id === 'tikar' ? 0 : 0.0), 0, fz + (id === 'tikar' || id === 'mejakopi' ? 0.3 : 0));
            scene.add(tg);
            U.mesh(U.cylGeo(0.02, 0.02, 0.75, 4), U.M('#3d3326'), 0, 0.38, 0, tg);
            const tm = new THREE.Mesh(new THREE.PlaneGeometry(0.62,0.31),new THREE.MeshBasicMaterial({
                map: tagFor(id)
            }));
            tm.position.y = 0.9;
            tm.rotation.x = -0.25;
            tg.add(tm);
            if (id === 'mejakopi')
                tg.position.set(-2.9, 0, -0.1);
            if (id === 'tikar')
                tg.position.set(-5.9, 0, -0.1);
            if (id === 'kucing')
                tg.position.set(-2.2, 0, 0.2);
            if (id === 'rotan')
                tg.position.set(1.0, 0, -0.35);
            if (id === 'lampu')
                tg.position.set(-6.6, 0, -1.6);
            solid(colliders, tg);
            spots.push({
                id: 'buy:' + id,
                x: tg.position.x,
                z: tg.position.z + 0.55,
                r: 0.75,
                label: `Beli ${MGC.FURNITURE.find(q => q.id === id).name} · RM ${MGC.FURNITURE.find(q => q.id === id).price}`
            });
        }
        // rugs to frame the two room sets
        const rug = (x, z, w, d, col) => {
            const m = U.mesh(U.roundedBox(w, 0.03, d, 0.02), U.M(col), x, 0.015, z, scene);
            m.castShadow = false;
        }
        ;
        rug(3.6, -1.7, 4.0, 3.2, '#e9dcc0');
        // big shop sign + SALE banner
        const logo = canvasTex(512, 128, (x, w, h) => {
            x.fillStyle = '#8a5a35';
            x.fillRect(0, 0, w, h);
            x.fillStyle = '#fffaf0';
            x.font = '700 64px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('PERABOT JAYA', w / 2, h / 2 + 4);
        }
        );
        const lm = new THREE.Mesh(new THREE.PlaneGeometry(4.2,1.05),new THREE.MeshBasicMaterial({
            map: logo
        }));
        lm.position.set(3.6, 3.9, -5.98);
        scene.add(lm);
        const sale = canvasTex(256, 96, (x, w, h) => {
            x.fillStyle = '#e0473a';
            x.fillRect(0, 0, w, h);
            x.fillStyle = '#ffd34d';
            x.font = '700 34px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText('JUALAN MEGA!', w / 2, 38);
            x.fillStyle = '#fff';
            x.font = '700 22px Fredoka, sans-serif';
            x.fillText('Bayar ansuran 0%*', w / 2, 76);
        }
        );
        for (const sx of [-4.4, 0.2]) {
            const sm = new THREE.Mesh(new THREE.PlaneGeometry(1.8,0.68),new THREE.MeshBasicMaterial({
                map: sale,
                side: THREE.DoubleSide
            }));
            sm.position.set(sx, 3.7, 1.2);
            scene.add(sm);
            U.mesh(U.cylGeo(0.008, 0.008, 0.8, 3), U.M('#3d3326'), sx - 0.8, 4.4, 1.2, scene);
            U.mesh(U.cylGeo(0.008, 0.008, 0.8, 3), U.M('#3d3326'), sx + 0.8, 4.4, 1.2, scene);
        }
        // warm pendant lamps over the room sets
        const warm = new THREE.MeshBasicMaterial({
            color: '#ffd9a0'
        });
        for (const [lx,lz] of [[-4.4, -1.8], [-1.4, -3.6], [1.2, -3.6], [6.4, -0.4]]) {
            U.mesh(U.cylGeo(0.01, 0.01, 1.3, 3), U.M('#3d3326'), lx, 3.95, lz, scene);
            U.mesh(U.cylGeo(0.12, 0.32, 0.3, 12, 1, true), U.M('#2c2620'), lx, 3.2, lz, scene);
            U.mesh(U.sphereGeo(0.1, 8), warm, lx, 3.1, lz, scene);
        }
        // sales counter with a catalogue and the salesman
        U.mesh(U.roundedBox(2.4, 1.0, 0.8, 0.05), U.M('#6b4428'), 5.0, 0.5, 2.8, scene);
        U.mesh(U.roundedBox(2.5, 0.06, 0.9, 0.02), U.M('#c9a26a'), 5.0, 1.03, 2.8, scene);
        U.mesh(U.roundedBox(0.5, 0.05, 0.36, 0.01), U.M('#e0473a'), 4.6, 1.08, 2.8, scene);
        U.mesh(U.roundedBox(0.4, 0.3, 0.3, 0.03), U.M('#3a3f4b'), 5.7, 1.21, 2.7, scene);
        colliders.push({
            type: 'box',
            minX: 3.8,
            maxX: 6.2,
            minZ: 2.4,
            maxZ: 3.2
        });
        const boss = npc(scene, {
            skin: 3,
            hairStyle: 0,
            shirtStyle: 3,
            shirt: 6,
            pants: 1,
            glasses: 1,
            facialHair: 1
        }, 5.0, 2.0, 0);
        const browser = npc(scene, {
            skin: 2,
            hairStyle: 2,
            gender: 1,
            shirtStyle: 4,
            shirt: 8
        }, 2.4, -1.0, -Math.PI / 2);
        spots.push({
            id: 'furnitureMenu',
            x: 5.0,
            z: 3.7,
            r: 1.3,
            label: 'Kaunter: full catalogue (bayar sini)'
        });
        return {
            kind: 'perabot',
            name: 'Perabot Jaya',
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.6,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots,
            update(dt, t) {
                FS.anim(dt, t);
                boss.animate(dt, 0, false);
                boss.head.rotation.y = Math.sin(t * 0.5) * 0.5;
                browser.animate(dt, 0, false);
                browser.head.rotation.y = Math.sin(t * 0.4) * 0.6;
            },
        };
    }

    // ---------------- Luxury boutiques: Lui Vuitong & Gucci-ah (handbags in lit niches, mannequins, hat wall, cashier, guard) ----------------
    function boutique(brand) {
        const lv = brand === 'luivutong';
        const B = lv ? {
            name: 'Lui Vuitong',
            floor: ['#3a2a1e', '#4a3526'],
            wall: '#c9a26a',
            band: '#6b4428',
            accent: '#d9b45a',
            bg: '#1d140d',
            mat: '#6b4428'
        } : {
            name: 'Gucci-ah',
            floor: ['#f1ead8', '#1f4a32'],
            wall: '#1f4a32',
            band: '#b8202a',
            accent: '#d9b45a',
            bg: '#0f1f15',
            mat: '#b8202a'
        };
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = B.floor[0];
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = B.floor[1];
            if (lv) {
                for (let i = 0; i < 4; i++)
                    x.fillRect(0, i * 16, 64, 1);
                x.fillStyle = 'rgba(217,180,90,.35)';
                x.fillRect(30, 0, 4, 64);
            } else {
                x.fillRect(0, 0, 32, 32);
                x.fillRect(32, 32, 32, 32);
            }
        }
        , [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = B.wall;
            x.fillRect(0, 0, 64, 128);
            if (lv) {
                x.fillStyle = 'rgba(107,68,40,.35)';
                x.font = 'bold 14px serif';
                for (let i = 0; i < 4; i++)
                    for (let j = 0; j < 7; j++)
                        x.fillText((i + j) % 2 ? '✦' : 'LV', i * 16 + 1, j * 16 + 14);
            } else {
                x.fillStyle = '#d9b45a';
                x.fillRect(0, 60, 64, 2);
            }
            x.fillStyle = B.band;
            x.fillRect(0, 108, 64, 20);
            x.fillStyle = B.accent;
            x.fillRect(0, 106, 64, 2);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: B.bg,
            matColor: B.mat
        });
        const {scene, colliders} = R;
        const gold = U.M(B.accent)
          , marble = U.M('#f4f1ea')
          , dark = U.M('#1b1b20');
        const box = (x0, x1, z0, z1) => colliders.push({
            type: 'box',
            minX: x0,
            maxX: x1,
            minZ: z0,
            maxZ: z1
        });
        const plane = (tex, w, h, x, y, z, ry=0) => {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({
                map: tex
            }));
            m.position.set(x, y, z);
            m.rotation.y = ry;
            scene.add(m);
            return m;
        }
        ;
        const logo = canvasTex(512, 128, (x, w, h) => {
            x.fillStyle = lv ? '#3a2a1e' : '#14301f';
            x.fillRect(0, 0, w, h);
            x.fillStyle = B.accent;
            x.font = '700 64px Georgia, serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText(lv ? 'LUI VUITONG' : 'GUCCI-AH', w / 2, h / 2 + 4);
        }
        );
        plane(logo, 4.4, 1.1, 0, 3.9, -5.97);
        // back wall: 3 x 2 lit niches with a handbag each
        const glowM = new THREE.MeshBasicMaterial({
            color: '#fff3d6'
        });
        const BAGS = lv ? [1, 3, 5, 1, 4, 6] : [2, 6, 3, 2, 4, 5];
        const niches = [];
        for (let i = 0; i < 6; i++) {
            const nx = -3.2 + (i % 3) * 3.2
              , ny = 1.2 + Math.floor(i / 3) * 1.3;
            U.mesh(new THREE.BoxGeometry(1.5,1.05,0.05), dark, nx, ny, -5.95, scene);
            U.mesh(new THREE.BoxGeometry(1.36,0.92,0.02), glowM, nx, ny, -5.92, scene);
            U.mesh(new THREE.BoxGeometry(1.36,0.05,0.5), gold, nx, ny - 0.44, -5.7, scene);
            const bag = MGC.makeBag(BAGS[i], 1.6);
            bag.position.set(nx, ny - 0.4 + (BAGS[i] === 6 ? 0.32 : 0.3), -5.65);
            scene.add(bag);
            niches.push({
                x: nx,
                bag: BAGS[i]
            });
        }
        box(-7.6, 7.6, -6.2, -5.3);
        // mannequins in luxury outfits on plinths
        const MANN = lv ? [{
            shirtStyle: 3,
            shirt: 6,
            pants: 2,
            shoes: 4,
            glasses: 2,
            bag: 1
        }, {
            shirtStyle: 6,
            shirt: 1,
            pants: 1,
            shoes: 1,
            gender: 1,
            hairStyle: 3,
            bag: 3
        }, {
            shirtStyle: 2,
            shirt: 9,
            pants: 1,
            shoes: 0,
            headwear: 2
        }] : [{
            shirtStyle: 3,
            shirt: 2,
            pants: 1,
            shoes: 1,
            glasses: 2,
            bag: 2
        }, {
            shirtStyle: 4,
            shirt: 1,
            gender: 1,
            hairStyle: 2,
            shoes: 2,
            bag: 4
        }, {
            shirtStyle: 2,
            shirt: 8,
            pants: 5,
            shoes: 3,
            headwear: 3,
            bag: 6
        }];
        const manns = MANN.map( (a, k) => {
            const mx = -4.8 + k * 4.8
              , mz = -3.2;
            U.mesh(U.cylGeo(0.55, 0.6, 0.25, 18), marble, mx, 0.12, mz, scene);
            const m = npc(scene, Object.assign({
                skin: 0,
                hairStyle: 0,
                eyes: 0,
                mouth: 2,
                brows: 0
            }, a), mx, mz, 0);
            m.group.position.y = 0.25;
            box(mx - 0.55, mx + 0.55, mz - 0.55, mz + 0.55);
            return m;
        }
        );
        // hat wall on the left: hats on pegs
        U.mesh(U.roundedBox(0.3, 2.6, 4.2, 0.04), U.M(lv ? '#6b4428' : '#14301f'), -7.6, 1.6, 0.2, scene);
        box(-8, -7.3, -1.9, 2.3);
        const HATS = [[2, '#e0473a'], [3, '#2c2620'], [4, '#e8c48a'], [2, '#1f4a32'], [3, '#f2a0b5'], [4, '#c9a26a']];
        HATS.forEach( ([kind,c], k) => {
            const hx = -7.3
              , hy = 1.0 + Math.floor(k / 3) * 1.0
              , hz = -1.1 + (k % 3) * 1.3;
            U.mesh(U.cylGeo(0.02, 0.02, 0.2, 4), gold, hx, hy, hz, scene).rotation.z = Math.PI / 2;
            if (kind === 4) {
                U.mesh(U.cylGeo(0.3, 0.3, 0.02, 14), U.M(c), hx + 0.1, hy + 0.05, hz, scene);
                U.mesh(U.cylGeo(0.15, 0.16, 0.14, 12), U.M(c), hx + 0.1, hy + 0.12, hz, scene);
            } else {
                const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16,12,6,0,Math.PI * 2,0,Math.PI / 2),U.M(c));
                cap.position.set(hx + 0.1, hy, hz);
                scene.add(cap);
                U.mesh(new THREE.BoxGeometry(0.2,0.02,0.16), U.M(c), hx + 0.24, hy, hz, scene);
            }
        }
        );
        // centre table: folded pants & shirts, shoes on a low plinth
        U.mesh(U.roundedBox(2.6, 0.85, 1.2, 0.06), marble, 0, 0.43, 0.4, scene);
        U.mesh(new THREE.BoxGeometry(2.62,0.06,1.22), gold, 0, 0.88, 0.4, scene);
        box(-1.35, 1.35, -0.25, 1.05);
        ['#2e4a72', '#2c2620', '#c9b38a', '#e0473a', '#1f6f78', '#fffaf0'].forEach( (c, k) => {
            for (let q = 0; q < 3; q++)
                U.mesh(U.roundedBox(0.36, 0.06, 0.3, 0.02), U.M(c), -0.95 + (k % 3) * 0.95 + 0, 0.94 + q * 0.065, 0.1 + Math.floor(k / 3) * 0.6, scene);
        }
        );
        U.mesh(U.roundedBox(2.2, 0.3, 0.8, 0.05), marble, 4.6, 0.15, 1.4, scene);
        box(3.5, 5.7, 1.0, 1.8);
        for (let k = 0; k < 4; k++) {
            const sx = 3.9 + k * 0.48;
            U.mesh(U.roundedBox(0.16, 0.1, 0.3, 0.04), U.M(['#fffaf0', '#2c2620', '#e0473a', '#d9b45a'][k]), sx, 0.36, 1.35, scene);
            U.mesh(U.roundedBox(0.16, 0.1, 0.3, 0.04), U.M(['#fffaf0', '#2c2620', '#e0473a', '#d9b45a'][k]), sx, 0.36, 1.6, scene);
        }
        // cashier counter, sales assistant, security guard, mirror, chandelier, velvet ottoman
        U.mesh(U.roundedBox(2.4, 1.0, 0.8, 0.06), marble, 5.6, 0.5, -1.2, scene);
        U.mesh(new THREE.BoxGeometry(2.42,0.05,0.82), gold, 5.6, 1.02, -1.2, scene);
        box(4.35, 6.85, -1.65, -0.75);
        U.mesh(U.roundedBox(0.4, 0.06, 0.3, 0.02), U.M(lv ? '#d9b45a' : '#b8202a'), 5.2, 1.07, -1.2, scene);
        const sa = npc(scene, {
            skin: 1,
            hairStyle: 2,
            gender: 1,
            shirtStyle: 3,
            shirt: 6,
            pants: 1,
            glasses: 0
        }, 5.6, -1.9, 0);
        const guard = npc(scene, {
            skin: 5,
            hairStyle: 0,
            shirtStyle: 3,
            shirt: 6,
            pants: 1,
            glasses: 2,
            facialHair: 1
        }, 2.4, 4.6, -Math.PI / 2);
        U.mesh(U.roundedBox(1.0, 2.2, 0.08, 0.04), gold, 7.55, 1.2, 3.2, scene).rotation.y = Math.PI / 2;
        {
            const mir = new THREE.Mesh(new THREE.PlaneGeometry(0.85,2.0),new THREE.MeshBasicMaterial({
                color: '#dceef8'
            }));
            mir.rotation.y = -Math.PI / 2;
            mir.position.set(7.5, 1.2, 3.2);
            scene.add(mir);
        }
        U.mesh(U.roundedBox(1.4, 0.4, 0.8, 0.15), U.M(lv ? '#6b2a2a' : '#b8202a'), -3.4, 0.2, 2.6, scene);
        box(-4.1, -2.7, 2.2, 3.0);
        const ch = new THREE.Group();
        ch.position.set(0, 3.9, 0);
        scene.add(ch);
        U.mesh(U.cylGeo(0.01, 0.01, 0.6, 3), gold, 0, 0.3, 0, ch);
        for (let k = 0; k < 8; k++) {
            const a = k / 8 * Math.PI * 2;
            U.mesh(U.sphereGeo(0.07, 6), glowM, Math.cos(a) * 0.5, -0.1, Math.sin(a) * 0.5, ch);
        }
        U.mesh(new THREE.TorusGeometry(0.5,0.02,6,24), gold, 0, -0.05, 0, ch).rotation.x = Math.PI / 2;
        // a shopper browsing
        const shopper = npc(scene, {
            skin: 2,
            hairStyle: 3,
            gender: 1,
            shirtStyle: 6,
            shirt: 7,
            bag: lv ? 3 : 2,
            glasses: 2
        }, -1.6, -1.4, Math.PI);
        return {
            kind: 'boutique_' + brand,
            name: B.name,
            brand,
            scene,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.6,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots: [...niches.map( (n, k) => ({
                id: 'lux:bag:' + n.bag,
                x: n.x,
                z: -4.6,
                r: 1.1,
                label: `Handbag: ${MGC.BAGS[n.bag]}`
            })), {
                id: 'lux:hats',
                x: -6.5,
                z: 0.2,
                r: 1.5,
                label: 'Topi: try & buy hats'
            }, {
                id: 'lux:clothes',
                x: 0,
                z: -1.6,
                r: 1.4,
                label: 'Pakaian: shirts, pants & outfits'
            }, {
                id: 'lux:shoes',
                x: 4.6,
                z: 2.4,
                r: 1.2,
                label: 'Kasut: shoes'
            }, {
                id: 'lux:counter',
                x: 5.6,
                z: -0.2,
                r: 1.3,
                label: 'Kaunter: everything in the store'
            }, ],
            update(dt, t) {
                sa.animate(dt, 0, false);
                sa.head.rotation.y = Math.sin(t * 0.4) * 0.5;
                guard.animate(dt, 0, false);
                guard.head.rotation.y = Math.sin(t * 0.25) * 0.7;
                shopper.animate(dt, 0, false);
                shopper.head.rotation.x = 0.2 + Math.sin(t * 0.5) * 0.1;
                manns.forEach(m => m.animate(0, 0, false));
                ch.rotation.y += dt * 0.2;
            },
        };
    }

    // ---------------- Suria KLCC: one floor of the mall (1–5) ----------------
    // A long, bright corridor: six shopfronts along the back wall (brand-coloured fascia and sign, a counter and a display
    // for what they sell), a kiosk island, the lift in the middle, an escalator, planters and benches, a few shoppers.
    // Decor is merged into one vertex-coloured mesh per floor; signs and glass stay separate.
    function mallFloor(n) {
        const FL = (MGC.MALL || [])[n - 1] || {
            name: 'Level ' + n,
            shops: []
        };
        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#2b2f3a');
        scene.add(new THREE.HemisphereLight('#ffffff','#b8a890',0.85));
        const key = new THREE.DirectionalLight('#fff4e0',0.35);
        key.position.set(6, 12, 9);
        scene.add(key);
        const colliders = []
          , spots = []
          , W = 25
          , Dz = 7.5;
        // marble floor: warm beige in two tones (checkerboard of big tiles), visible grout and soft veins. The old near-white
        // (#f4efe6) glared under the mall lights and washed everything out
        const marble = canvasTex(128, 128, (x) => {
            for (const [tx,ty,c] of [[0, 0, '#c4b59d'], [64, 64, '#c4b59d'], [64, 0, '#b5a58b'], [0, 64, '#b5a58b']]) {
                x.fillStyle = c;
                x.fillRect(tx, ty, 64, 64);
            }
            x.strokeStyle = 'rgba(120,100,72,.12)';
            x.lineWidth = 1;
            let sd = 7;
            const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
            for (let k = 0; k < 5; k++) {
                const x0 = r() * 128;
                x.beginPath();
                x.moveTo(x0, 0);
                x.bezierCurveTo(x0 + 10 - r() * 20, 40, x0 + 10 - r() * 20, 90, x0 + 14 - r() * 28, 128);
                x.stroke();
            }
            x.strokeStyle = 'rgba(96,78,54,.38)';
            x.lineWidth = 2;
            x.strokeRect(1, 1, 126, 126);
            x.beginPath();
            x.moveTo(64, 0);
            x.lineTo(64, 128);
            x.moveTo(0, 64);
            x.lineTo(128, 64);
            x.stroke();
        }
        , [6, 2]);
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(W * 2,Dz * 2),texMat(marble));
        floor.rotation.x = -Math.PI / 2;
        scene.add(floor);
        const parts = []
          , cols = []
          , col = c => new THREE.Color(c);
        const B = (w, h, d, x, y, z, c, ry) => {
            const g = new THREE.BoxGeometry(w,h,d);
            if (ry)
                g.rotateY(ry);
            g.translate(x, y, z);
            parts.push(g);
            cols.push(col(c));
        }
        ;
        const C = (rt, rb, h, x, y, z, c, seg=10) => {
            const g = new THREE.CylinderGeometry(rt,rb,h,seg);
            g.translate(x, y, z);
            parts.push(g);
            cols.push(col(c));
        }
        ;
        const S = (r, x, y, z, c, sy=1) => {
            const g = new THREE.SphereGeometry(r,8,6);
            g.scale(1, sy, 1);
            g.translate(x, y, z);
            parts.push(g);
            cols.push(col(c));
        }
        ;
        const box = (x0, x1, z0, z1) => colliders.push({
            type: 'box',
            minX: x0,
            maxX: x1,
            minZ: z0,
            maxZ: z1
        });
        const glass = []
          , G = (w, h, d, x, y, z) => {
            const g = new THREE.BoxGeometry(w,h,d);
            g.translate(x, y, z);
            glass.push(g);
        }
        ;
        // walls (the front is open towards the camera)
        B(W * 2 + 0.6, 5, 0.3, 0, 2.5, -Dz - 0.15, '#efe9df');
        box(-W - 1, W + 1, -Dz - 1, -Dz);
        for (const s of [-1, 1]) {
            B(0.3, 5, Dz * 2, s * (W + 0.15), 2.5, 0, '#efe9df');
            box(s > 0 ? W : -W - 1, s > 0 ? W + 1 : -W, -Dz, Dz);
        }
        B(W * 2, 0.22, 0.4, 0, 0.11, -Dz + 0.2, '#b8a890');
        // skirting
        // floor name on the back wall, high up
        U.signMesh(`SURIA KLCC · ${FL.name.toUpperCase()}`, '#24304f', '#ffffff', 9, 0.7, scene, 0, 4.55, -Dz + 0.02);
        // ---- the shops along the back wall ----
        const SX = [-20.5, -13.5, -6.5, 6.5, 13.5, 20.5]
          , back = FL.shops.filter(s => !s.kiosk)
          , kiosk = FL.shops.find(s => s.kiosk)
          , FRONT = -3.8;
        const palette = ['#e0473a', '#3d7fd1', '#ffd34d', '#3fa66a', '#f2a0b5', '#8e6cc7', '#f08a3c', '#fffaf0', '#2c2620', '#1f6f78'];
        back.slice(0, 6).forEach( (sh, i) => {
            const cx = SX[i]
              , c = sh.color;
            const lite = col(c).lerp(col('#ffffff'), 0.55).getStyle()
              , dark = col(c).lerp(col('#1b1f2a'), 0.45).getStyle();
            for (const s of [-1, 1]) {
                const wx = cx + s * 3.4;
                // side walls, clad pillar at the front with a brass band
                B(0.25, 3.6, -FRONT - Dz + 0.3, wx, 1.8, (FRONT - Dz) / 2, '#ddd5c8');
                box(wx - 0.2, wx + 0.2, -Dz, FRONT);
                B(0.5, 4.3, 0.5, wx, 2.15, FRONT, '#f4efe6');
                B(0.54, 0.08, 0.54, wx, 3.35, FRONT, '#c9a24a');
                B(0.54, 0.16, 0.54, wx, 0.08, FRONT, '#8f8574');
            }
            B(6.5, 3.4, 0.1, cx, 1.7, -Dz + 0.08, c);
            // back panel in the brand colour
            B(6.4, 0.06, 0.12, cx, 3.25, -Dz + 0.16, '#fff8e0');
            // light strip along the back wall
            B(2.6, 0.62, 0.06, cx - 1.0, 2.75, -Dz + 0.16, lite);
            // logo light box over the display
            U.signMesh(sh.name.split(' · ')[0], lite, dark, 2.4, 0.42, scene, cx - 1.0, 2.75, -Dz + 0.2);
            // lit sign box: brand fascia with bright trim top & bottom
            B(6.4, 0.9, 0.4, cx, 3.85, FRONT, c);
            B(6.4, 0.06, 0.44, cx, 4.32, FRONT, '#fff8e0');
            B(6.4, 0.06, 0.44, cx, 3.38, FRONT, '#fff8e0');
            U.signMesh(sh.name, c, sh.fg || '#ffffff', 5.4, 0.62, scene, cx, 3.85, FRONT + 0.21);
            // glass shop front either side of the doorway: low bulkhead, thin frames, glass, transom
            for (const s of [-1, 1]) {
                const gx = cx + s * 2.3;
                B(1.9, 0.28, 0.16, gx, 0.14, FRONT, dark);
                G(1.86, 2.55, 0.05, gx, 1.56, FRONT);
                B(0.06, 3.0, 0.08, cx + s * 1.35, 1.5, FRONT, '#b8bec8');
                B(1.9, 0.06, 0.08, gx, 2.86, FRONT, '#b8bec8');
                box(gx - 0.95, gx + 0.95, FRONT - 0.1, FRONT + 0.1);
            }
            B(2.7, 0.06, 0.08, cx, 2.86, FRONT, '#b8bec8');
            G(6.2, 0.5, 0.05, cx, 3.14, FRONT);
            B(2.4, 0.015, 1.0, cx, 0.03, FRONT + 0.4, '#3a3f4b');
            // door mat
            B(6.5, 0.02, -FRONT - Dz, cx, 0.012, (FRONT - Dz) / 2, '#e6dccb');
            // shop floor
            B(6.5, 0.022, 0.12, cx, 0.014, FRONT - 0.3, '#c9a24a');
            // brass threshold strip
            B(2.2, 1.0, 0.7, cx + 2.0, 0.5, -6.6, '#fffaf0');
            B(2.25, 0.06, 0.75, cx + 2.0, 1.02, -6.6, c);
            box(cx + 0.85, cx + 3.15, -7.0, -6.2);
            // counter
            B(2.2, 0.18, 0.04, cx + 2.0, 0.6, -6.24, c);
            // counter front stripe
            B(0.36, 0.14, 0.3, cx + 2.6, 1.12, -6.65, '#2c2620');
            B(0.3, 0.22, 0.03, cx + 2.6, 1.32, -6.72, '#1b1f2a');
            B(0.26, 0.17, 0.01, cx + 2.6, 1.32, -6.70, '#7fd0ff');
            // till
            S(0.09, cx + 1.4, 1.14, -6.6, '#ffd34d');
            B(0.4, 0.02, 0.28, cx + 1.9, 1.06, -6.5, '#fffaf0');
            // bell & bags
            // wall shelves on the left side wall, stocked in the shop's colours
            for (let r = 0; r < 2; r++) {
                const sy = 1.0 + r * 0.65;
                B(0.32, 0.04, 2.0, cx - 3.1, sy, -5.8, '#fffaf0');
                for (let q = 0; q < 5; q++)
                    B(0.2, 0.26, 0.24, cx - 3.1, sy + 0.15, -6.6 + q * 0.4, [c, lite, '#fffaf0', dark, palette[(i + q) % palette.length]][(q + r) % 5]);
            }
            // a window display just behind the glass (right side), dressed for what the shop sells
            const wx = cx + 2.3
              , wz = FRONT - 0.65;
            B(1.3, 0.3, 0.7, wx, 0.15, wz, '#fffaf0');
            B(1.34, 0.04, 0.74, wx, 0.31, wz, c);
            box(wx - 0.7, wx + 0.7, wz - 0.4, wz + 0.4);
            const MANNEQUIN = () => {
                C(0.03, 0.03, 0.55, wx, 0.6, wz, '#9aa3ad', 6);
                C(0.2, 0.15, 0.55, wx, 1.15, wz, palette[(i * 2 + 1) % palette.length], 10);
                C(0.21, 0.21, 0.08, wx, 1.43, wz, palette[(i * 2 + 1) % palette.length], 10);
                C(0.05, 0.05, 0.1, wx, 1.52, wz, '#f4efe6', 6);
                S(0.13, wx, 1.68, wz, '#f4efe6');
                for (const s of [-1, 1])
                    C(0.04, 0.035, 0.45, wx + s * 0.24, 1.2, wz, '#f4efe6', 6);
            }
            ;
            const k = sh.cat;
            if (k === 'fashion')
                MANNEQUIN();
            else if (k === 'hats') {
                MANNEQUIN();
                S(0.17, wx, 1.79, wz, c, 0.55);
                C(0.27, 0.27, 0.02, wx, 1.75, wz, c, 14);
            } else if (k === 'bags') {
                MANNEQUIN();
                B(0.3, 0.26, 0.12, wx + 0.3, 1.05, wz + 0.08, '#8a1f2b');
            } else if (k === 'jewel') {
                B(0.7, 0.5, 0.4, wx, 0.57, wz, '#2c2620');
                C(0.04, 0.04, 0.3, wx, 0.97, wz, '#2c2620', 6);
                C(0.13, 0.04, 0.22, wx, 1.2, wz, '#2c2620', 8);
                C(0.11, 0.11, 0.02, wx, 1.22, wz + 0.06, '#ffd34d', 14);
                S(0.04, wx, 1.12, wz + 0.1, '#9fd7ff');
            } else if (k === 'shoes') {
                for (let q = 0; q < 3; q++) {
                    C(0.17, 0.17, 0.12 + q * 0.12, wx - 0.4 + q * 0.4, 0.38 + q * 0.06, wz, '#fffaf0', 12);
                    B(0.18, 0.12, 0.32, wx - 0.4 + q * 0.4, 0.5 + q * 0.12, wz, palette[(i + q * 3) % palette.length]);
                }
            } else if (k === 'toys' || k === 'cute') {
                S(0.3, wx, 0.6, wz, k === 'toys' ? '#b07a46' : '#f2a0b5');
                S(0.22, wx, 1.02, wz, k === 'toys' ? '#b07a46' : '#f2a0b5');
                for (const s of [-1, 1])
                    S(0.08, wx + s * 0.16, 1.2, wz, k === 'toys' ? '#8a5a35' : '#e07a95');
                S(0.07, wx, 0.98, wz + 0.2, '#2c2620');
                B(0.3, 0.3, 0.3, wx + 0.42, 0.47, wz + 0.1, palette[(i + 4) % palette.length]);
            } else if (k === 'books') {
                for (let q = 0; q < 6; q++)
                    B(0.32, 0.08, 0.24, wx - 0.2 + (q % 3) * 0.12, 0.36 + q * 0.08, wz + (q % 2) * 0.05, palette[(q * 3 + i) % palette.length], q * 0.3);
                B(0.25, 0.34, 0.04, wx + 0.35, 0.5, wz, c, -0.3);
            } else if (k === 'tech') {
                B(0.06, 0.4, 0.06, wx, 0.52, wz, '#5d6470');
                B(0.5, 0.3, 0.04, wx, 0.85, wz, '#1b1f2a', 0.2);
                B(0.44, 0.24, 0.01, wx + 0.005, 0.85, wz + 0.025, '#3d7fd1', 0.2);
                B(0.12, 0.24, 0.02, wx + 0.42, 0.45, wz, '#1b1f2a');
            } else if (k === 'home') {
                C(0.025, 0.025, 1.0, wx - 0.3, 0.8, wz, '#2c2620', 6);
                C(0.15, 0.24, 0.28, wx - 0.3, 1.38, wz, '#fff3c4', 12);
                B(0.5, 0.4, 0.4, wx + 0.25, 0.52, wz, '#3d6e8a');
            } else if (k === 'food') {
                C(0.05, 0.05, 0.3, wx, 0.47, wz, '#c9d1db', 8);
                C(0.35, 0.35, 0.03, wx, 0.63, wz, '#c9d1db', 16);
                C(0.24, 0.24, 0.22, wx, 0.76, wz, '#f2c8a0', 16);
                C(0.24, 0.24, 0.04, wx, 0.89, wz, '#fff0f4', 16);
                S(0.05, wx, 0.95, wz, '#c8302a');
            }
            const P = (k, x, z) => {
                const px = cx + x
                  , pz = z;
                // a display for what they sell
                if (k === 'fashion') {
                    B(2.4, 0.05, 0.05, px, 1.6, pz, '#9aa3ad');
                    for (const s of [-1.1, 1.1])
                        B(0.05, 1.6, 0.05, px + s, 0.8, pz, '#9aa3ad');
                    for (let q = 0; q < 6; q++)
                        B(0.32, 0.5, 0.1, px - 0.95 + q * 0.38, 1.3, pz, palette[(i * 3 + q) % palette.length]);
                    box(px - 1.25, px + 1.25, pz - 0.2, pz + 0.2);
                } else if (k === 'shoes') {
                    B(2.4, 1.8, 0.4, px, 0.9, pz, '#fffaf0');
                    for (let r = 0; r < 3; r++)
                        for (let q = 0; q < 4; q++) {
                            B(0.22, 0.12, 0.3, px - 0.8 + q * 0.55, 0.42 + r * 0.55, pz + 0.12, palette[(q + r + i) % palette.length]);
                            B(0.22, 0.12, 0.3, px - 0.55 + q * 0.55, 0.42 + r * 0.55, pz + 0.12, palette[(q + r + i) % palette.length]);
                        }
                    box(px - 1.25, px + 1.25, pz - 0.25, pz + 0.25);
                } else if (k === 'bags') {
                    B(2.4, 0.08, 0.3, px, 1.5, pz, '#c9a26a');
                    for (let q = 0; q < 4; q++) {
                        const bc = ['#8a1f2b', '#2c2620', '#c9a26a', '#f2a0b5'][q];
                        B(0.42, 0.34, 0.16, px - 0.9 + q * 0.6, 1.2, pz + 0.1, bc);
                        B(0.3, 0.04, 0.04, px - 0.9 + q * 0.6, 1.42, pz + 0.1, bc);
                    }
                    B(1.4, 0.8, 0.6, px, 0.4, pz + 1.0, '#fffaf0');
                    box(px - 0.75, px + 0.75, pz + 0.65, pz + 1.35);
                } else if (k === 'jewel') {
                    B(2.2, 0.9, 0.6, px, 0.45, pz + 0.6, '#2c2620');
                    for (let q = 0; q < 6; q++)
                        S(0.05, px - 0.8 + q * 0.32, 0.97, pz + 0.6, ['#ffd34d', '#c9d1db', '#f2a0b5'][q % 3]);
                    box(px - 1.15, px + 1.15, pz + 0.25, pz + 0.95);
                } else if (k === 'hats') {
                    B(2.4, 1.8, 0.1, px, 1.4, pz, '#2c2620');
                    for (let r = 0; r < 2; r++)
                        for (let q = 0; q < 4; q++) {
                            S(0.16, px - 0.8 + q * 0.53, 1.0 + r * 0.7, pz + 0.12, palette[(q * 2 + r) % palette.length], 0.6);
                            B(0.18, 0.02, 0.14, px - 0.8 + q * 0.53, 0.97 + r * 0.7, pz + 0.27, palette[(q * 2 + r) % palette.length]);
                        }
                } else if (k === 'toys') {
                    for (let q = 0; q < 6; q++)
                        B(0.55, 0.45, 0.45, px - 1.0 + (q % 3) * 0.7, 0.23 + Math.floor(q / 3) * 0.46, pz, palette[(q + 2) % palette.length]);
                    S(0.42, px + 1.4, 0.45, pz + 0.3, '#b07a46');
                    S(0.28, px + 1.4, 1.05, pz + 0.3, '#b07a46');
                    box(px - 1.35, px + 1.85, pz - 0.3, pz + 0.7);
                } else if (k === 'cute') {
                    B(2.4, 1.6, 0.4, px, 0.8, pz, '#fff0f4');
                    for (let r = 0; r < 3; r++)
                        for (let q = 0; q < 5; q++)
                            S(0.11, px - 0.9 + q * 0.45, 0.4 + r * 0.5, pz + 0.1, ['#f2a0b5', '#ffd34d', '#9fd7ff', '#c9b6ff', '#a8e6b0'][(q + r) % 5]);
                    box(px - 1.25, px + 1.25, pz - 0.25, pz + 0.25);
                } else if (k === 'books') {
                    B(2.4, 2.0, 0.4, px, 1.0, pz, '#6b4428');
                    for (let r = 0; r < 4; r++)
                        for (let q = 0; q < 12; q++)
                            B(0.14, 0.34, 0.26, px - 1.0 + q * 0.18, 0.3 + r * 0.48, pz + 0.05, palette[(q * 7 + r * 3) % palette.length]);
                    box(px - 1.25, px + 1.25, pz - 0.25, pz + 0.25);
                } else if (k === 'tech') {
                    for (let q = 0; q < 3; q++) {
                        B(1.1, 0.66, 0.06, px - 1.2 + q * 1.2, 1.9, pz - 0.2, '#1b1f2a');
                        const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.0,0.56),new THREE.MeshBasicMaterial({
                            color: ['#3d7fd1', '#3fa66a', '#e0473a'][q]
                        }));
                        sc.position.set(px - 1.2 + q * 1.2, 1.9, pz - 0.16);
                        scene.add(sc);
                    }
                    B(2.4, 0.8, 0.8, px, 0.4, pz + 0.8, '#fffaf0');
                    B(0.5, 0.03, 0.35, px - 0.5, 0.82, pz + 0.8, '#9aa3ad');
                    B(0.5, 0.03, 0.35, px + 0.5, 0.82, pz + 0.8, '#9aa3ad');
                    box(px - 1.25, px + 1.25, pz + 0.35, pz + 1.25);
                } else if (k === 'home') {
                    B(2.0, 0.45, 0.85, px, 0.3, pz + 0.3, '#3d6e8a');
                    B(2.0, 0.6, 0.25, px, 0.65, pz - 0.05, '#2f5a72');
                    B(1.8, 0.02, 1.2, px, 0.012, pz + 1.2, '#e8d6a8');
                    C(0.03, 0.03, 1.5, px + 1.3, 0.75, pz, '#2c2620');
                    C(0.18, 0.28, 0.32, px + 1.3, 1.55, pz, '#fff3c4');
                    box(px - 1.05, px + 1.05, pz - 0.2, pz + 0.75);
                } else if (k === 'food') {
                    B(3.2, 1.0, 0.7, px, 0.5, pz + 0.9, '#fffaf0');
                    B(3.25, 0.06, 0.75, px, 1.02, pz + 0.9, c);
                    for (let q = 0; q < 5; q++) {
                        C(0.17, 0.15, 0.06, px - 1.2 + q * 0.6, 1.08, pz + 0.9, '#fffaf0', 12);
                        S(0.11, px - 1.2 + q * 0.6, 1.14, pz + 0.9, ['#d9963a', '#f4ead2', '#c8302a', '#3fa66a', '#8a5a2a'][q], 0.5);
                    }
                    box(px - 1.65, px + 1.65, pz + 0.5, pz + 1.3);
                }
            }
            ;
            P(sh.cat, -1.0, -6.7);
            if (sh.cat === 'fashion' || sh.cat === 'toys' || sh.cat === 'tech')
                P(sh.cat === 'fashion' ? 'fashion' : sh.cat, -1.4, -5.1);
            spots.push({
                id: 'mshop:' + sh.id,
                x: cx,
                z: -3.6,
                r: 3.0,
                label: `${sh.name.split(' · ')[0]}: ${sh.blurb}`
            });
            // (it used to answer only from inside the shop doorway: walking past the shop front, the food hall's restaurants seemed to do nothing)
        }
        );
        // ---- the lift in the middle of the back wall ----
        B(3.0, 4.2, 1.6, 0, 2.1, -6.7, '#c9ced6');
        B(1.5, 2.4, 0.06, 0, 1.2, -5.88, '#9aa3ad');
        B(0.04, 2.4, 0.07, 0, 1.2, -5.86, '#5d6470');
        U.signMesh('LIF · LIFT', '#24304f', '#ffffff', 1.6, 0.36, scene, 0, 2.75, -5.85);
        box(-1.6, 1.6, -7.5, -5.85);
        U.signMesh(FL.name.split(' · ')[0].toUpperCase(), '#3fa66a', '#ffffff', 1.2, 0.3, scene, 1.25, 1.8, -5.85);
        spots.push({
            id: 'mall:lift',
            x: 0,
            z: -4.9,
            r: 1.6,
            label: 'Naik lif · take the lift (choose a floor)'
        });
        // directory board beside the lift
        B(1.2, 2.0, 0.12, -2.4, 1.0, -5.6, '#24304f');
        U.signMesh('DIREKTORI', '#24304f', '#ffd34d', 1.1, 0.25, scene, -2.4, 1.8, -5.53);
        box(-3.0, -1.8, -5.75, -5.45);
        spots.push({
            id: 'mall:dir',
            x: -2.4,
            z: -4.6,
            r: 1.2,
            label: 'Direktori · what is on each floor'
        });
        // ---- escalator (up), front right ----
        if (n < 5) {
            const ex0 = 8
              , ex1 = 16;
            for (let q = 0; q < 10; q++)
                B(0.85, 0.14, 1.2, ex0 + q * 0.85, 0.2 + q * 0.42, 2.4, '#9aa3ad');
            for (const s of [-1, 1]) {
                const g = new THREE.BoxGeometry(Math.hypot(ex1 - ex0, 4.2),0.9,0.12);
                g.rotateZ(Math.atan2(4.2, ex1 - ex0));
                g.translate((ex0 + ex1) / 2, 2.6, 2.4 + s * 0.7);
                parts.push(g);
                cols.push(col('#1b1f2a'));
            }
            box(ex0 - 0.1, ex1 + 0.5, 1.6, 3.2);
            spots.push({
                id: 'mall:up',
                x: ex0 - 0.9,
                z: 2.4,
                r: 1.3,
                label: `Eskalator naik ke ${((MGC.MALL || [])[n] || {
                    name: 'Level ' + n
                }).name}`
            });
        }
        // ---- kiosk island ----
        if (kiosk) {
            const kx = -12
              , kz = 2.3
              , c = kiosk.color;
            B(2.6, 1.0, 1.4, kx, 0.5, kz, '#fffaf0');
            B(2.7, 0.07, 1.5, kx, 1.03, kz, c);
            for (const s of [-1, 1])
                C(0.05, 0.05, 1.5, kx + s * 1.2, 1.8, kz, '#9aa3ad', 6);
            B(2.8, 0.5, 1.6, kx, 2.65, kz, c);
            U.signMesh(kiosk.name, c, kiosk.fg || '#fff', 2.5, 0.42, scene, kx, 2.65, kz + 0.81);
            box(kx - 1.35, kx + 1.35, kz - 0.75, kz + 0.75);
            if (kiosk.cat === 'food')
                for (let q = 0; q < 3; q++)
                    C(0.08, 0.07, 0.24, kx - 0.6 + q * 0.6, 1.18, kz, ['#8a5a2a', '#e8d6a8', '#8a5a2a'][q]);
            else
                for (let q = 0; q < 5; q++)
                    S(0.07, kx - 0.9 + q * 0.45, 1.12, kz, ['#ffd34d', '#2c2620', '#e0473a', '#c9d1db', '#3d7fd1'][q]);
            spots.push({
                id: 'mshop:' + kiosk.id,
                x: kx,
                z: kz + 1.2,
                r: 2.4,
                label: `${kiosk.name}: ${kiosk.blurb}`
            });
        }
        // ---- planters, benches, (food hall) tables ----
        const seats = [];
        // you can sit on the food hall stools (at the table) and on the benches (a takeaway goes on the bench beside you)
        for (const px of [-4.6, 4.6, -22, 22]) {
            C(0.7, 0.6, 0.6, px, 0.3, 4.6, '#c9b38a', 14);
            for (let k = 0; k < 7; k++)
                S(0.32, px + Math.cos(k) * 0.35, 0.9 + (k % 3) * 0.28, 4.6 + Math.sin(k) * 0.35, k % 2 ? '#3f8a4a' : '#2f7a3a');
            colliders.push({
                type: 'circle',
                x: px,
                z: 4.6,
                r: 0.75
            });
        }
        if (FL.theme === 'food') {
            for (const [tx,tz] of [[-20, 1.5], [-17, 4.2], [-7, 1.6], [-4, 4.3], [18, 1.2], [21, 4.6], [-20, 5.6]]) {
                C(0.55, 0.55, 0.05, tx, 0.75, tz, '#fffaf0', 16);
                C(0.06, 0.06, 0.72, tx, 0.37, tz, '#5d6470', 6);
                for (let k = 0; k < 3; k++) {
                    const a = k * 2.1;
                    C(0.2, 0.2, 0.06, tx + Math.cos(a) * 0.9, 0.45, tz + Math.sin(a) * 0.9, ['#e0473a', '#3d7fd1', '#ffd34d'][k], 10);
                    C(0.04, 0.04, 0.42, tx + Math.cos(a) * 0.9, 0.21, tz + Math.sin(a) * 0.9, '#5d6470', 5);
                    seats.push({
                        x: tx + Math.cos(a) * 0.9,
                        z: tz + Math.sin(a) * 0.9,
                        yaw: Math.atan2(-Math.cos(a), -Math.sin(a)),
                        y: 0.08,
                        table: {
                            x: tx,
                            z: tz,
                            y: 0.79
                        },
                        inside: true
                    });
                }
                colliders.push({
                    type: 'circle',
                    x: tx,
                    z: tz,
                    r: 0.6
                });
            }
        } else
            for (const bx of [-9, 9, -17]) {
                B(2.0, 0.12, 0.6, bx, 0.48, 5.4, '#8a5a35');
                for (const s of [-0.8, 0.8])
                    B(0.1, 0.45, 0.5, bx + s, 0.23, 5.4, '#5d6470');
                box(bx - 1.0, bx + 1.0, 5.1, 5.7);
                for (const s2 of [-1, 1])
                    seats.push({
                        x: bx + s2 * 0.5,
                        z: 5.4,
                        yaw: Math.PI,
                        y: 0.14,
                        table: {
                            x: bx + s2 * 0.95,
                            z: 5.4,
                            y: 0.56
                        },
                        inside: true,
                        bench: true
                    });
            }
        B(W * 2, 0.02, 0.18, 0, 0.011, FRONT + 1.6, '#c9b38a');
        B(W * 2, 0.02, 0.18, 0, 0.011, 6.6, '#c9b38a');
        // marble inlay bands
        for (let q = -3; q <= 3; q++)
            if (q)
                B(0.9, 0.021, 0.9, q * 7, 0.012, 2.6, '#d8c7a4', Math.PI / 4);
        // diamond inlays
        if (n > 1) {
            for (let q = -W; q <= W; q += 2.5)
                B(0.06, 1.05, 0.06, q, 0.52, Dz - 0.3, '#b8bec8');
            // glass balustrade: the floor's open edge
            B(W * 2, 0.06, 0.1, 0, 1.06, Dz - 0.3, '#c9a24a');
            B(W * 2, 0.1, 0.12, 0, 0.05, Dz - 0.3, '#b8bec8');
            G(W * 2, 0.95, 0.04, 0, 0.55, Dz - 0.3);
        }
        if (glass.length) {
            const gl = new THREE.Mesh(U.mergeGeos(glass, glass.map( () => col('#cfe8f2'))),new THREE.MeshBasicMaterial({
                vertexColors: true,
                transparent: true,
                opacity: 0.22,
                depthWrite: false
            }));
            gl.renderOrder = 2;
            gl.userData.noOcclude = true;
            scene.add(gl);
            glass.forEach(g => g.dispose());
        }
        const deco = new THREE.Mesh(U.mergeGeos(parts, cols),new THREE.MeshToonMaterial({
            vertexColors: true,
            gradientMap: U.grad
        }));
        scene.add(deco);
        parts.forEach(g => g.dispose());
        deco.userData.noOcclude = true;
        // one merged mesh for the whole floor: the see-through-walls trick must never hide it (everything went blank)
        // glass balustrade along the front (low, see-through) except the entrance gap on the ground floor
        // a few shoppers browsing (same people every visit)
        const rs = ( () => {
            let s = 77 + n * 13;
            return () => ((s = (s * 16807) % 2147483647) / 2147483647);
        }
        )();
        const shoppers = [[-17, 1.2], [-2.5, 2.6], [11, 5.4], [19, 3.4]].map( ([x,z], k) => {
            const m = npc(scene, Object.assign(MGC.randomAppearance(rs), k % 2 ? {
                bag: 2 + (k % 3)
            } : {}), x, z, rs() * 6.28);
            return m;
        }
        );
        if (n === 1)
            U.signMesh('PINTU MASUK · ENTRANCE', '#e0473a', '#fffaf0', 3.2, 0.4, scene, 0, 0.03, 6.6).rotation.x = -Math.PI / 2;
        return {
            kind: 'mall' + n,
            name: `Suria KLCC · ${FL.name}`,
            scene,
            wide: true,
            mallFloor: n,
            resolve: resolver(colliders, scene, W - 0.5, n === 1 ? Infinity : Dz - 0.75),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: n === 1 ? {
                x: 0,
                z: 6.2,
                yaw: Math.PI
            } : {
                x: 0,
                z: -4.2,
                yaw: 0
            },
            exitZ: n === 1 ? 7.1 : 99,
            spots,
            seats,
            update(dt, t) {
                shoppers.forEach( (m, k) => {
                    m.animate(dt, 0, false);
                    m.head.rotation.y = Math.sin(t * 0.4 + k) * 0.6;
                }
                );
            },
        };
    }

    // ---------------- Street shops in the shophouse rows: farmasi, kedai mainan, kedai emas, kedai gunting, tukang jahit ----------------
    // Styled after real Malaysian shophouse shops: the green-cross community pharmacy with its wall of medicine boxes, the toy shop
    // stacked to the ceiling, the red-and-gold kedai emas with glass counters and velvet trays, the old-school barber with hydraulic
    // chairs facing a wall of mirrors, and the tukang jahit with sewing machines, fabric rolls and dressed mannequins.
    // Static decor is merged into one vertex-coloured mesh (cheap to draw); glass is one transparent mesh.
    function streetShop(type, title) {
        const TH = {
            farmasi: {
                floor: ['#f4f6f2', '#e6ebe4'],
                wall: '#fbfdf9',
                band: '#1d9a52',
                bg: '#16261c',
                name: 'Farmasi'
            },
            mainan: {
                floor: ['#ffe9b8', '#ffd98a'],
                wall: '#fff6dd',
                band: '#e0473a',
                bg: '#2b1d10',
                name: 'Kedai Mainan'
            },
            emas: {
                floor: ['#3a1518', '#2e1013'],
                wall: '#7a1820',
                band: '#d4af37',
                bg: '#140708',
                name: 'Kedai Emas'
            },
            barber: {
                floor: ['#f2f2f2', '#2c2620'],
                wall: '#e9eef3',
                band: '#2e4a72',
                bg: '#141a24',
                name: 'Kedai Gunting'
            },
            jahit: {
                floor: ['#e8d6c0', '#d9c2a8'],
                wall: '#fff0f4',
                band: '#c2557a',
                bg: '#22141a',
                name: 'Tukang Jahit'
            },
        }[type];
        const checker = type === 'barber';
        const floorTex = canvasTex(64, 64, (x) => {
            x.fillStyle = TH.floor[0];
            x.fillRect(0, 0, 64, 64);
            x.fillStyle = TH.floor[1];
            if (checker) {
                x.fillRect(0, 0, 32, 32);
                x.fillRect(32, 32, 32, 32);
            } else
                for (let i = 0; i < 4; i++)
                    x.fillRect(0, i * 16, 64, 2);
        }
        , checker ? [10, 8] : [8, 6]);
        const wallTex = canvasTex(64, 128, (x) => {
            x.fillStyle = TH.wall;
            x.fillRect(0, 0, 64, 128);
            x.fillStyle = TH.band;
            x.fillRect(0, 100, 64, 28);
            x.fillStyle = 'rgba(255,255,255,.25)';
            x.fillRect(0, 96, 64, 4);
        }
        , [6, 1]);
        const R = room({
            floorTex,
            wallTex,
            bg: TH.bg,
            matColor: TH.band
        });
        const {scene, colliders} = R;
        const parts = []
          , cols = []
          , glass = []
          , col = c => new THREE.Color(c);
        const B = (w, h, d, x, y, z, c, ry=0) => {
            const g = new THREE.BoxGeometry(w,h,d);
            if (ry)
                g.rotateY(ry);
            g.translate(x, y, z);
            parts.push(g);
            cols.push(col(c));
        }
        ;
        const C = (rt, rb, h, x, y, z, c, seg=12, rx=0, rz=0) => {
            const g = new THREE.CylinderGeometry(rt,rb,h,seg);
            if (rx)
                g.rotateX(rx);
            if (rz)
                g.rotateZ(rz);
            g.translate(x, y, z);
            parts.push(g);
            cols.push(col(c));
        }
        ;
        const S = (r, x, y, z, c, sx=1, sy=1, sz=1) => {
            const g = new THREE.SphereGeometry(r,10,8);
            g.scale(sx, sy, sz);
            g.translate(x, y, z);
            parts.push(g);
            cols.push(col(c));
        }
        ;
        const T = (r, t, x, y, z, c, rx=0, ry=0, arc=Math.PI * 2) => {
            const g = new THREE.TorusGeometry(r,t,6,18,arc);
            if (rx)
                g.rotateX(rx);
            if (ry)
                g.rotateY(ry);
            g.translate(x, y, z);
            parts.push(g);
            cols.push(col(c));
        }
        ;
        const G = (w, h, d, x, y, z) => {
            const g = new THREE.BoxGeometry(w,h,d);
            g.translate(x, y, z);
            glass.push(g);
        }
        ;
        const box = (x0, x1, z0, z1) => colliders.push({
            type: 'box',
            minX: x0,
            maxX: x1,
            minZ: z0,
            maxZ: z1
        });
        const circle = (x, z, r) => colliders.push({
            type: 'circle',
            x,
            z,
            r
        });
        const PROD = ['#e0473a', '#3d7fd1', '#ffd34d', '#3fa66a', '#f2a0b5', '#8e6cc7', '#f08a3c', '#fffaf0', '#1f6f78', '#c9d1db'];
        const rnd = U.seeded(type.length * 131 + 7);
        const pick = a => a[Math.floor(rnd() * a.length)];
        // a wall shelf unit stocked with little boxes / bottles
        const shelfUnit = (x, z, w, h, rows, frame, stock, ry=0, deep=0.45) => {
            const ox = Math.cos(ry)
              , oz = -Math.sin(ry)
              , P = (u, v) => [x + u * ox + v * Math.sin(ry), z + u * oz + v * Math.cos(ry)];
            {
                const [a,b] = P(0, -deep / 2 + 0.02);
                B(w, h, 0.04, a, h / 2, b, frame, ry);
            }
            for (const u of [-w / 2, w / 2]) {
                const [a,b] = P(u, 0);
                B(0.05, h, deep, a, h / 2, b, frame, ry);
            }
            for (let r = 0; r < rows; r++) {
                const y = 0.12 + r * (h - 0.2) / rows;
                {
                    const [a,b] = P(0, 0);
                    B(w, 0.035, deep, a, y, b, frame, ry);
                }
                for (let u = -w / 2 + 0.12; u < w / 2 - 0.08; u += 0.17 + rnd() * 0.05) {
                    const hh = 0.12 + rnd() * 0.16
                      , [a,b] = P(u, 0.04);
                    stock(a, y + 0.02 + hh / 2, b, hh, ry);
                }
            }
        }
        ;
        const sign = (txt, bg, fg, w, h, x, y, z, ry=0) => U.signMesh(txt, bg, fg, w, h, scene, x, y, z, ry);
        const spots = []
          , npcs = [];
        let counterSpot = null;
        // ---------------------------------------------------------------- FARMASI
        if (type === 'farmasi') {
            sign(title.toUpperCase(), '#1d9a52', '#ffffff', 6, 0.6, 0, 3.55, -5.97);
            // glowing green cross over the counter
            {
                const gm = new THREE.MeshBasicMaterial({
                    color: '#2fd36b'
                });
                for (const [w,h] of [[0.9, 0.3], [0.3, 0.9]]) {
                    const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,0.08),gm);
                    m.position.set(3.0, 2.7, -5.9);
                    scene.add(m);
                }
            }
            // wall of medicine: four tall units along the back and two on the left
            for (const x of [-5.6, -3.4])
                shelfUnit(x, -5.6, 2.0, 2.6, 6, '#fbfdf9', (a, y, b, hh) => B(0.13, hh, 0.22, a, y, b, pick(PROD)));
            shelfUnit(-7.4, -2.6, 2.4, 2.4, 5, '#fbfdf9', (a, y, b, hh, ry) => B(0.13, hh, 0.2, a, y, b, pick(PROD), ry), Math.PI / 2);
            // (turned with the shelf: unturned they overlapped each other and flickered)
            shelfUnit(-7.4, 0.4, 2.4, 2.4, 5, '#fbfdf9', (a, y, b, hh) => C(0.05, 0.05, hh, a, y, b, pick(['#fffaf0', '#e0473a', '#3d7fd1', '#f08a3c']), 8), Math.PI / 2);
            // bottles: cough syrup, vitamins
            box(-6.7, -2.3, -6, -5.3);
            box(-8, -7.1, -4, 1.7);
            // dispensary counter with a glass front full of supplements, a till and a pharmacist in a white coat
            B(3.6, 1.0, 0.8, 3.0, 0.5, -3.9, '#fbfdf9');
            B(3.7, 0.06, 0.9, 3.0, 1.03, -3.9, '#1d9a52');
            G(3.4, 0.7, 0.04, 3.0, 0.5, -3.48);
            for (let k = 0; k < 10; k++)
                B(0.16, 0.18, 0.12, 1.5 + k * 0.33, 0.55 + (k % 2) * 0.22, -3.7, pick(PROD));
            B(0.36, 0.12, 0.3, 4.3, 1.12, -3.9, '#2c2620');
            B(0.3, 0.2, 0.03, 4.3, 1.3, -4.0, '#1b1f2a');
            // till
            B(3.4, 2.4, 0.4, 3.0, 1.2, -5.75, '#fbfdf9');
            for (let r = 0; r < 4; r++)
                for (let k = 0; k < 14; k++)
                    B(0.16, 0.2, 0.18, 1.5 + k * 0.22, 0.35 + r * 0.55, -5.6, pick(PROD));
            // the dispensary shelves behind
            box(1.1, 4.9, -4.35, -3.45);
            box(1.1, 4.9, -6, -5.5);
            npcs.push(npc(scene, {
                gender: 1,
                skin: 2,
                hairStyle: 3,
                shirtStyle: 3,
                shirt: 0,
                pants: 1,
                glasses: 1
            }, 3.0, -4.75, 0));
            // two low gondolas in the middle: plasters, masks, shampoo; a blood-pressure machine and a scale by the window
            for (const z of [-1.4, 1.0]) {
                B(3.2, 1.0, 0.9, -1.8, 0.5, z, '#e6ebe4');
                for (const sd of [-1, 1])
                    for (let r = 0; r < 2; r++)
                        for (let k = 0; k < 12; k++)
                            B(0.16, 0.16 + rnd() * 0.08, 0.14, -3.2 + k * 0.25, 0.3 + r * 0.42, z + sd * 0.43, pick(PROD));
                box(-3.45, -0.15, z - 0.5, z + 0.5);
            }
            B(0.6, 1.3, 0.6, 6.8, 0.65, -0.5, '#3d7fd1');
            B(0.5, 0.35, 0.05, 6.8, 1.1, -0.18, '#1b1f2a');
            B(0.4, 0.06, 0.4, 6.8, 0.03, 1.3, '#c9d1db');
            circle(6.8, -0.5, 0.45);
            sign('TEKANAN DARAH', '#3d7fd1', '#ffffff', 0.9, 0.18, 6.8, 1.5, -0.17);
            spots.push({
                id: 'stPharm',
                x: 3.0,
                z: -2.7,
                r: 1.4,
                label: '💊 Farmasi: ubat, vitamin & first aid kit'
            });
            counterSpot = {
                x: 3.0,
                z: -2.7
            };
        }
        // ---------------------------------------------------------------- KEDAI MAINAN
        if (type === 'mainan') {
            sign(title.toUpperCase(), '#ffd34d', '#d6312a', 6, 0.6, 0, 3.55, -5.97);
            // toy boxes stacked to the ceiling on every wall
            // a toy box with its white label on the front, both turned with the shelf (they used to face +z on the side walls too, overlapping and flickering)
            const toyBox = (a, y, b, hh, ry=0) => {
                const c = pick(PROD)
                  , fx = Math.sin(ry)
                  , fz = Math.cos(ry);
                B(0.15, hh, 0.22, a, y, b, c, ry);
                B(0.16, hh * 0.35, 0.05, a + fx * 0.1, y, b + fz * 0.1, '#fffaf0', ry);
            }
            ;
            for (const x of [-5.4, -3.2, 3.6, 5.8])
                shelfUnit(x, -5.6, 2.0, 2.8, 6, '#c2557a', toyBox);
            shelfUnit(-7.4, -1.8, 3.0, 2.6, 5, '#3d7fd1', toyBox, Math.PI / 2);
            shelfUnit(7.4, -1.8, 3.0, 2.6, 5, '#3fa66a', toyBox, -Math.PI / 2);
            box(-6.5, -2.1, -6, -5.3);
            box(2.5, 6.9, -6, -5.3);
            box(-8, -7.1, -3.4, -0.2);
            box(7.1, 8, -3.4, -0.2);
            // a giant teddy by the door, a train set going round a table, a gasing display, balloons and kites up high
            S(0.6, -5.6, 0.6, 3.2, '#b07a46', 1, 1.05, 0.9);
            S(0.45, -5.6, 1.45, 3.25, '#b07a46');
            for (const s2 of [-1, 1]) {
                S(0.16, -5.6 + s2 * 0.34, 1.82, 3.25, '#b07a46');
                S(0.2, -5.6 + s2 * 0.6, 0.75, 3.35, '#b07a46', 1, 1.3, 1);
                S(0.22, -5.6 + s2 * 0.32, 0.18, 3.55, '#b07a46', 1, 0.8, 1.3);
            }
            S(0.18, -5.6, 1.33, 3.62, '#e8c79a', 1, 0.8, 0.7);
            S(0.06, -5.6, 1.4, 3.76, '#2c2620');
            for (const s2 of [-1, 1])
                S(0.05, -5.6 + s2 * 0.15, 1.55, 3.64, '#1b1f2a');
            C(0.26, 0.26, 0.1, -5.6, 1.07, 3.3, '#e0473a');
            circle(-5.6, 3.2, 0.7);
            B(2.6, 0.8, 1.6, 0.4, 0.4, -1.0, '#6b4428');
            B(2.5, 0.04, 1.5, 0.4, 0.82, -1.0, '#3fa66a');
            T(0.55, 0.025, 0.4, 0.85, -1.0, '#5d6470', Math.PI / 2);
            box(-0.95, 1.75, -1.85, -0.15);
            B(0.32, 0.12, 0.42, 0.98, 0.94, -1.0, '#e0473a');
            C(0.05, 0.05, 0.12, 0.98, 1.06, -1.15, '#2c2620', 8);
            B(0.28, 0.1, 0.36, 0.95, 0.92, -0.45, '#3d7fd1');
            // the little train
            B(1.4, 0.9, 0.7, 4.8, 0.45, 1.6, '#fff6dd');
            for (let k = 0; k < 5; k++) {
                C(0.13, 0.03, 0.1, 4.25 + k * 0.28, 0.98, 1.6, pick(['#8a5a35', '#e0473a', '#3d7fd1']), 12);
                C(0.13, 0.13, 0.02, 4.25 + k * 0.28, 1.04, 1.6, pick(['#e0473a', '#ffd34d', '#3fa66a']), 12);
            }
            box(4.05, 5.55, 1.2, 2.0);
            sign('GASING · WAU · GURU', '#e0473a', '#fffaf0', 1.4, 0.24, 4.8, 1.25, 1.96);
            for (let k = 0; k < 9; k++) {
                const x = -6 + k * 1.5
                  , z = -3 + (k % 3) * 1.6;
                S(0.18, x, 3.4 + (k % 2) * 0.2, z, pick(['#e0473a', '#ffd34d', '#3d7fd1', '#f2a0b5', '#3fa66a']), 1, 1.15, 1);
                C(0.004, 0.004, 0.6, x, 3.0 + (k % 2) * 0.2, z, '#fffaf0', 3);
            }
            // counter by the door with a cashier
            B(2.4, 1.0, 0.8, 4.0, 0.5, 3.4, '#ffd34d');
            B(2.5, 0.06, 0.9, 4.0, 1.03, 3.4, '#e0473a');
            B(0.36, 0.12, 0.3, 4.6, 1.12, 3.4, '#2c2620');
            box(2.75, 5.25, 2.95, 3.85);
            for (let k = 0; k < 6; k++)
                S(0.06, 3.2 + k * 0.18, 1.12, 3.3, pick(PROD));
            // sweets in a jar line
            npcs.push(npc(scene, {
                gender: 0,
                skin: 1,
                hairStyle: 0,
                shirtStyle: 0,
                shirt: 4,
                pants: 0
            }, 4.0, 4.3, Math.PI));
            spots.push({
                id: 'stBuy:kedaimainan',
                x: 4.0,
                z: 2.4,
                r: 1.4,
                label: '🧸 Kaunter: beli mainan untuk rumah'
            });
            counterSpot = {
                x: 4.0,
                z: 2.4
            };
        }
        // ---------------------------------------------------------------- KEDAI EMAS
        if (type === 'emas') {
            sign('金 · ' + title.toUpperCase() + ' · 916', '#b3121b', '#f5c542', 6.4, 0.62, 0, 3.55, -5.96);
            const gold = '#e9b949'
              , velvet = '#7a0f1c'
              , wood = '#5a2a14';
            // gold panelled back wall with mirrors and red velvet boards of necklaces
            B(15.6, 2.8, 0.1, 0, 1.4, -5.92, '#a4741d');
            for (let k = -6; k <= 6; k += 2)
                B(0.08, 2.78, 0.12, k, 1.39, -5.88, gold);
            // (a hair lower than the panel: their tops sat in one plane and flickered)
            for (const x of [-4.5, -1.5, 1.5, 4.5]) {
                B(2.2, 1.3, 0.05, x, 2.0, -5.84, velvet);
                for (let k = 0; k < 4; k++) {
                    T(0.16 + k * 0.03, 0.012, x - 0.6 + k * 0.4, 2.35, -5.8, gold, 0, 0, Math.PI);
                    S(0.03, x - 0.6 + k * 0.4, 2.18 - k * 0.03, -5.8, '#d81b3c');
                }
            }
            for (const x of [-6.9, 6.9]) {
                B(1.0, 2.0, 0.04, x, 1.6, -5.84, '#cfe8f5');
                B(1.1, 2.1, 0.03, x, 1.6, -5.86, gold);
            }
            // L of glass display counters: wooden base, gold trim, glass top; rings, chains and bangles on velvet trays inside
            const counter = (x, z, w, d, ry) => {
                B(w, 0.8, d, x, 0.4, z, wood, ry);
                B(w + 0.04, 0.05, d + 0.04, x, 0.82, z, gold, ry);
                G(w, 0.4, d, x, 1.05, z);
                B(w + 0.04, 0.03, d + 0.04, x, 1.26, z, gold, ry);
                const n = Math.round(w / 0.55);
                for (let k = 0; k < n; k++) {
                    const u = -w / 2 + 0.3 + k * 0.55
                      , px = x + Math.cos(ry) * u
                      , pz = z - Math.sin(ry) * u;
                    B(0.45, 0.03, d * 0.7, px, 0.86, pz, velvet, ry);
                    for (let q = 0; q < 3; q++) {
                        const off = (q - 1) * 0.13;
                        const qx = px + Math.sin(ry) * off
                          , qz = pz + Math.cos(ry) * off;
                        if (k % 3 === 0)
                            T(0.035, 0.009, qx, 0.9, qz, gold, 0, 0);
                        else if (k % 3 === 1)
                            T(0.07, 0.012, qx, 0.88, qz, gold, Math.PI / 2);
                        else {
                            T(0.05, 0.007, qx, 0.88, qz, gold, Math.PI / 2);
                            S(0.016, qx, 0.89, qz + 0.05, '#d81b3c');
                        }
                    }
                }
            }
            ;
            counter(0, -3.4, 7.6, 0.8, 0);
            counter(-4.2, -0.9, 3.6, 0.8, Math.PI / 2);
            counter(4.2, -0.9, 3.6, 0.8, Math.PI / 2);
            box(-3.85, 3.85, -3.85, -2.95);
            box(-4.65, -3.75, -2.75, 0.95);
            box(3.75, 4.65, -2.75, 0.95);
            // the tauke behind the counter, a gold scale, stools for customers, a big safe and a guard at the door
            npcs.push(npc(scene, {
                gender: 0,
                skin: 1,
                hairStyle: 9,
                shirtStyle: 3,
                shirt: 0,
                pants: 1,
                glasses: 1
            }, 0.6, -4.3, 0));
            npcs.push(npc(scene, {
                gender: 1,
                skin: 2,
                hairStyle: 6,
                shirtStyle: 6,
                shirt: 1,
                pants: 1
            }, -2.4, -4.3, 0));
            B(0.3, 0.05, 0.22, 1.8, 1.3, -3.4, '#c9ced6');
            B(0.12, 0.1, 0.12, 1.8, 1.37, -3.4, '#2c2620');
            C(0.06, 0.06, 0.01, 1.8, 1.43, -3.4, '#c9ced6', 12);
            for (const x of [-1.6, 0, 1.6]) {
                C(0.2, 0.2, 0.06, x, 0.65, -2.4, '#b3121b', 12);
                C(0.04, 0.04, 0.62, x, 0.31, -2.4, gold, 6);
                circle(x, -2.4, 0.25);
            }
            B(1.0, 1.4, 0.8, 6.9, 0.7, -4.6, '#3a3f4b');
            C(0.18, 0.18, 0.05, 6.9, 0.9, -4.18, '#c9ced6', 16, Math.PI / 2);
            box(6.4, 7.4, -5.0, -4.2);
            npcs.push(npc(scene, {
                gender: 0,
                skin: 6,
                hairStyle: 0,
                shirtStyle: 3,
                shirt: 6,
                pants: 1,
                headwear: 0
            }, 6.6, 3.6, -Math.PI / 2));
            // chandelier
            {
                const cm = new THREE.MeshBasicMaterial({
                    color: '#fff3c4'
                });
                for (let k = 0; k < 8; k++) {
                    const a = k / 8 * Math.PI * 2
                      , m = new THREE.Mesh(U.sphereGeo(0.07, 8),cm);
                    m.position.set(Math.cos(a) * 0.5, 3.6, -1.2 + Math.sin(a) * 0.5);
                    scene.add(m);
                }
            }
            T(0.5, 0.03, 0, 3.65, -1.2, gold, Math.PI / 2);
            C(0.01, 0.01, 0.9, 0, 4.1, -1.2, gold, 4);
            spots.push({
                id: 'stBuy:kedaiemas',
                x: 0,
                z: -2.0,
                r: 1.6,
                label: '💍 Kaunter emas: cincin, rantai, gelang, subang'
            });
            counterSpot = {
                x: 0,
                z: -2.0
            };
        }
        // ---------------------------------------------------------------- KEDAI GUNTING (barber)
        if (type === 'barber') {
            sign(title.toUpperCase(), '#2e4a72', '#ffffff', 6, 0.6, 0, 3.55, -5.97);
            // wall of mirrors with a shelf of tonics and combs under each, two hydraulic chairs facing them
            for (const x of [-2.6, 1.0]) {
                B(2.2, 1.4, 0.04, x, 1.75, -5.9, '#cfe8f5');
                B(2.3, 1.5, 0.03, x, 1.75, -5.92, '#c9ced6');
                B(2.2, 0.05, 0.35, x, 0.95, -5.75, '#fffaf0');
                for (let k = 0; k < 6; k++)
                    C(0.04, 0.045, 0.16, x - 0.8 + k * 0.32, 1.06, -5.72, pick(['#3fa66a', '#3d7fd1', '#f08a3c', '#fffaf0', '#e0473a']), 8);
                // the chair: chrome base and pump, red leather seat, back and head rest, foot plate
                const cz = -4.3;
                C(0.3, 0.38, 0.08, x, 0.04, cz, '#c9ced6', 14);
                C(0.08, 0.08, 0.38, x, 0.25, cz, '#c9ced6', 10);
                B(0.6, 0.14, 0.6, x, 0.5, cz, '#b3121b');
                B(0.6, 0.75, 0.14, x, 0.92, cz + 0.3, '#b3121b');
                B(0.32, 0.18, 0.1, x, 1.38, cz + 0.32, '#b3121b');
                for (const s2 of [-1, 1])
                    B(0.08, 0.06, 0.5, x + s2 * 0.33, 0.72, cz, '#c9ced6');
                B(0.45, 0.04, 0.2, x, 0.2, cz - 0.45, '#c9ced6');
                circle(x, cz, 0.45);
            }
            // the barber at work on a customer in the first chair (the second chair is yours)
            const cust = npc(scene, MGC.randomAppearance(U.seeded(55)), -2.6, -4.3, Math.PI);
            cust.pose('sit');
            cust.group.position.y = 0.2;
            npcs.push(cust);
            {
                const cape = U.mesh(new THREE.ConeGeometry(0.42,0.7,12,1,true), new THREE.MeshToonMaterial({
                    color: '#fffaf0',
                    gradientMap: U.grad,
                    side: THREE.DoubleSide
                }), 0, 0.72, 0, cust.group);
                void cape;
            }
            const barber = npc(scene, {
                gender: 0,
                skin: 6,
                hairStyle: 9,
                shirtStyle: 3,
                shirt: 0,
                pants: 1,
                facialHair: 1
            }, -1.95, -4.75, -Math.PI * 0.75);
            npcs.push(barber);
            barber.snip = true;
            // barber pole, sink, a waiting bench with newspapers, hairstyle posters and a calendar
            C(0.12, 0.12, 1.0, 6.9, 2.0, -5.7, '#ffffff', 12);
            for (let k = 0; k < 5; k++)
                C(0.122, 0.122, 0.08, 6.9, 1.6 + k * 0.2, -5.7, k % 2 ? '#2e4a72' : '#e0473a', 12);
            S(0.13, 6.9, 2.55, -5.7, '#c9ced6');
            B(0.9, 0.8, 0.5, 4.6, 0.4, -5.6, '#fffaf0');
            C(0.28, 0.2, 0.12, 4.6, 0.86, -5.55, '#c9d1db', 14);
            C(0.015, 0.015, 0.25, 4.6, 1.0, -5.78, '#c9ced6', 6);
            box(4.1, 5.1, -6, -5.3);
            B(3.0, 0.45, 0.6, -4.6, 0.25, 3.2, '#8a5a35');
            B(3.0, 0.6, 0.12, -4.6, 0.75, 3.48, '#6b4428');
            B(0.5, 0.03, 0.35, -5.2, 0.5, 3.15, '#fffaf0');
            box(-6.15, -3.05, 2.85, 3.6);
            for (const [x,txt] of [[-7.97, 'GAYA RAMBUT'], [7.97, 'CUKUR · RM 15']])
                sign(txt, '#2c2620', '#ffd34d', 1.8, 0.3, x, 2.6, -1.5, x < 0 ? Math.PI / 2 : -Math.PI / 2);
            for (let k = 0; k < 4; k++) {
                const z = -3 + k * 0.9;
                B(0.03, 0.6, 0.5, -7.95, 1.8, z, '#fffaf0');
                S(0.12, -7.92, 1.86, z, pick(['#1f1a17', '#4a2f22', '#8a5a35']), 1, 1.1, 1);
            }
            spots.push({
                id: 'stBarber',
                x: 1.0,
                z: -3.2,
                r: 1.4,
                label: '💇 Abang Raj: potong rambut · or ask for part-time work 💼'
            });
            counterSpot = {
                x: 1.0,
                z: -3.2
            };
        }
        // ---------------------------------------------------------------- TUKANG JAHIT (tailor)
        if (type === 'jahit') {
            sign(title.toUpperCase(), '#f2a0b5', '#5a2a3a', 6, 0.6, 0, 3.55, -5.97);
            // fabric rolls stacked on the back wall, every colour you can choose
            B(6.0, 2.6, 0.5, -3.6, 1.3, -5.7, '#8a5a35');
            for (let r = 0; r < 4; r++) {
                B(5.9, 0.04, 0.48, -3.6, 0.3 + r * 0.6, -5.68, '#6b4428');
                for (let k = 0; k < 11; k++)
                    C(0.11, 0.11, 0.44, -6.25 + k * 0.53, 0.45 + r * 0.6, -5.65, PROD[(k + r * 3) % PROD.length], 10, Math.PI / 2);
            }
            box(-6.6, -0.6, -6, -5.4);
            // two sewing tables with machines; the tailor sewing at one, chalk and tape on the other
            for (const [x,busy] of [[1.6, true], [4.6, false], [-1.4, false]]) {
                // (the third: for a third part-timer)
                B(1.6, 0.06, 0.8, x, 0.78, -4.6, '#c9a26a');
                for (const [dx,dz] of [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]])
                    B(0.06, 0.76, 0.06, x + dx, 0.38, -4.6 + dz, '#2c2620');
                B(0.5, 0.22, 0.2, x, 0.92, -4.75, '#2c2620');
                B(0.14, 0.3, 0.18, x + 0.2, 1.05, -4.75, '#2c2620');
                B(0.4, 0.08, 0.18, x + 0.05, 1.22, -4.75, '#2c2620');
                C(0.06, 0.06, 0.04, x - 0.22, 1.04, -4.75, '#c9ced6', 12, 0, Math.PI / 2);
                B(0.01, 0.14, 0.01, x - 0.12, 1.08, -4.66, '#c9ced6');
                // the machine
                B(0.9, 0.01, 0.5, x - 0.1, 0.82, -4.5, PROD[busy ? 4 : 2]);
                // fabric under the needle
                box(x - 0.85, x + 0.85, -5.05, -4.15);
            }
            const tailor = npc(scene, {
                gender: 1,
                skin: 2,
                hairStyle: 3,
                shirtStyle: 4,
                shirt: 5,
                pants: 1,
                headwear: 5
            }, 1.6, -3.8, Math.PI);
            tailor.pose('sit');
            tailor.group.position.y = 0.05;
            npcs.push(tailor);
            tailor.sew = true;
            C(0.2, 0.2, 0.05, 1.6, 0.45, -3.75, '#5d6470', 12);
            C(0.04, 0.04, 0.42, 1.6, 0.22, -3.75, '#5d6470', 6);
            // her stool
            // cutting table with a bolt laid out, scissors and a measuring tape
            B(2.4, 0.06, 1.2, -2.2, 0.85, -1.6, '#c9a26a');
            for (const [dx,dz] of [[-1.1, -0.5], [1.1, -0.5], [-1.1, 0.5], [1.1, 0.5]])
                B(0.08, 0.84, 0.08, -2.2 + dx, 0.42, -1.6 + dz, '#6b4428');
            B(1.8, 0.012, 0.9, -2.3, 0.89, -1.6, '#3d7fd1');
            B(0.02, 0.012, 0.9, -1.6, 0.9, -1.6, '#fffaf0');
            B(0.25, 0.015, 0.06, -1.3, 0.9, -1.25, '#c9ced6', 0.4);
            T(0.08, 0.02, -3.1, 0.91, -1.2, '#ffd34d', Math.PI / 2);
            box(-3.45, -0.95, -2.25, -0.95);
            // dressed mannequins: baju kurung, baju melayu, a batik shirt
            for (const [x,c,c2] of [[4.8, '#f2a0b5', '#f2a0b5'], [6.2, '#1f6f78', '#1f6f78'], [3.4, '#f08a3c', '#2c2620']]) {
                C(0.18, 0.22, 0.04, x, 0.02, 1.4, '#2c2620', 12);
                C(0.025, 0.025, 0.8, x, 0.42, 1.4, '#c9ced6', 6);
                C(0.26, 0.17, 0.75, x, 1.18, 1.4, c, 12);
                C(0.3, 0.26, 0.5, x, 0.72, 1.4, c2, 12);
                C(0.06, 0.06, 0.12, x, 1.62, 1.4, '#f4efe6', 8);
                S(0.12, x, 1.78, 1.4, '#f4efe6');
                for (const s2 of [-1, 1])
                    C(0.05, 0.045, 0.5, x + s2 * 0.3, 1.2, 1.4, c, 8, 0, s2 * 0.15);
                circle(x, 1.4, 0.35);
            }
            // a rail of finished clothes waiting for pick-up, a long mirror and a fitting curtain
            C(0.02, 0.02, 2.4, 6.9, 1.8, -2.0, '#c9ced6', 6, Math.PI / 2);
            for (const z of [-3.1, -0.9])
                C(0.02, 0.02, 1.8, 6.9, 0.9, z, '#c9ced6', 6);
            for (let k = 0; k < 7; k++) {
                const z = -2.9 + k * 0.3;
                B(0.06, 0.8, 0.26, 6.9, 1.35, z, PROD[(k * 3 + 1) % PROD.length]);
                B(0.02, 0.1, 0.02, 6.9, 1.8, z, '#c9ced6');
            }
            box(6.6, 7.2, -3.2, -0.8);
            B(0.05, 2.0, 0.8, -7.95, 1.1, 1.6, '#cfe8f5');
            B(0.04, 2.1, 0.9, -7.97, 1.1, 1.6, '#c9a26a');
            C(0.02, 0.02, 1.4, -6.6, 2.5, 3.5, '#c9ced6', 6, 0, Math.PI / 2);
            B(1.3, 2.2, 0.04, -6.6, 1.35, 3.5, '#c2557a');
            spots.push({
                id: 'stTailor',
                x: 0.2,
                z: -3.2,
                r: 1.4,
                label: '🧵 Kak Siti: tukar warna baju & seluar · or ask for part-time work 💼'
            });
            counterSpot = {
                x: 0.2,
                z: -3.2
            };
        }
        // merge the decor; glass as one see-through mesh
        if (MGC.DEV)
            scene.userData.boxes = parts.map( (g, i) => {
                g.computeBoundingBox();
                const b = g.boundingBox;
                return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z, cols[i].getHexString()];
            }
            );
        // (QA: looks for faces that sit exactly on each other and flicker)
        if (parts.length) {
            const m = new THREE.Mesh(U.mergeGeos(parts, cols),new THREE.MeshToonMaterial({
                vertexColors: true,
                gradientMap: U.grad
            }));
            m.userData.noOcclude = true;
            scene.add(m);
            parts.forEach(g => g.dispose());
        }
        if (glass.length) {
            const gl = new THREE.Mesh(U.mergeGeos(glass, glass.map( () => col('#d8f0fa'))),new THREE.MeshBasicMaterial({
                vertexColors: true,
                transparent: true,
                opacity: 0.25,
                depthWrite: false
            }));
            gl.renderOrder = 2;
            gl.userData.noOcclude = true;
            scene.add(gl);
            glass.forEach(g => g.dispose());
        }
        return {
            kind: 'shop_' + type,
            name: title || TH.name,
            shopType: type,
            scene,
            tailor: npcs.find(m => m.sew) || null,
            resolve: resolver(colliders, scene),
            groundHeight: () => 0,
            cameraBlocked: () => false,
            spawn: {
                x: 0,
                z: 4.8,
                yaw: Math.PI
            },
            exitZ: 5.9,
            spots,
            counterSpot,
            update(dt, t) {
                npcs.forEach( (m, k) => {
                    m.animate(dt, 0, false);
                    if (m.snip) {
                        m.head.rotation.y = Math.sin(t * 1.3) * 0.25;
                        if (Math.floor(t * 2.2) % 2 === 0 && !m.stroking())
                            m.attack && m.attack();
                    } // snip snip
                    else if (m.sew)
                        m.head.rotation.x = 0.35 + Math.sin(t * 9) * 0.04;
                    else
                        m.head.rotation.y = Math.sin(t * (0.5 + k * 0.2)) * 0.45;
                }
                );
            },
        };
    }

    // one copy of every furniture piece, centred on its own origin, for the 3D preview in the bag / showroom
    let pvSet = null;
    MGC.previewFurniture = function(id) {
        if (!pvSet) {
            pvSet = furnitureSet(new THREE.Scene());
            centreFurniture(pvSet.F);
            for (const k in pvSet.F)
                pvSet.F[k].position.set(0, 0, 0);
        }
        const g = pvSet.F[id];
        if (!g)
            return null;
        g.visible = true;
        g.userData.tick = (dt, t) => pvSet.anim(dt, t);
        return g;
    }
    ;
    // the camera always looks in from the open front: beams, lintels and signs high up along the front edge only block the view
    // (on a phone, zoomed in, the front beam showed as a big grey bar across the screen)
    function hideFront(scene) {
        for (const o of scene.children)
            if ((o.isMesh || o.isGroup) && o.position.z > 5.5 && o.position.y > 2.3)
                o.visible = false;
    }
    const cache = {};
    MGC.getInterior = function(kind) {
        // upper floors: '<kind>@up' (a home's tingkat atas, the club's rooftop)
        if (kind.endsWith('@garage')) {
            const base = kind.slice(0, -7);
            if (!cache[kind]) {
                cache[kind] = garageRoom();
                cache[kind].kind = kind;
                cache[kind].base = base;
                hideFront(cache[kind].scene);
            }
            return cache[kind];
        }
        if (kind.endsWith('@up')) {
            const base = kind.slice(0, -3);
            if (!cache[kind]) {
                cache[kind] = base === 'club' ? clubRoof() : homeUp((MGC.HOME_TYPES || {})[base.slice(5)] || base.slice(5));
                cache[kind].kind = kind;
                cache[kind].base = base;
                hideFront(cache[kind].scene);
            }
            return cache[kind];
        }
        if (!cache[kind] && /^mall[1-5]$/.test(kind))
            cache[kind] = mallFloor(+kind.slice(4));
        if (!cache[kind])
            cache[kind] = kind === 'petshop' ? petshop() : kind === 'petpara' ? petpara() : kind === 'mamak' ? mamak() : kind === 'gym' ? gym() : kind === 'lokap' ? lokap() : kind === 'joya' ? joya() : kind.startsWith('boutique_') ? boutique(kind.slice(9)) : kind === 'perabot' ? perabot() : kind === 'bengkel' ? bengkel() : kind === 'jpj' ? jpj() : kind === 'masjid' ? masjid() : kind === 'tokong' ? tokong() : kind === 'kuil' ? kuil() : kind === 'proten' ? showroom() : kind === 'motorshop' ? motorshop() : kind === 'clothes' ? clothesShop() : kind === 'shoes' ? shoeShop() : kind === 'speedmart' ? speedmart() : kind === 'klinik' ? klinik() : kind.startsWith('home_') ? home((MGC.HOME_TYPES || {})[kind.slice(5)] || kind.slice(5)) : kind === 'club' ? nightclub() : kind.startsWith('shop_') ? streetShop(kind.split('_')[1], (MGC.SHOP_NAMES || {})[kind]) : kind.startsWith('eat_') ? eatery(kind.split('_')[1], (MGC.EATERY_NAMES || {})[kind]) : ['tealuv', 'boostz', 'chagii'].includes(kind) ? eatery(kind, {
                tealuv: 'TeaLuv',
                boostz: 'Boostz Juice',
                chagii: 'ChaGii'
            }[kind]) : ['badminton', 'pickleball', 'bowling', 'futsal', 'takraw'].includes(kind) ? sportsHall(kind) : fastFood(kind);
        cache[kind].kind = kind;
        // the room's id is its space: players only meet inside the very same shop / house (two kuih shops used to share one id, so friends in the same one landed in different scenes)
        if (!cache[kind].frontCut) {
            cache[kind].frontCut = true;
            hideFront(cache[kind].scene);
        }
        return cache[kind];
    }
    ;
}
)();
