// Item artwork for the inventory slots and the furniture tray: little hand-drawn canvas icons (cached as data URLs).
(function() {
    const MGC = window.MGC = window.MGC || {};
    const cache = {};
    const S = 96;
    function rr(x, X, y, w, h, r) {
        x.beginPath();
        x.moveTo(X + r, y);
        x.arcTo(X + w, y, X + w, y + h, r);
        x.arcTo(X + w, y + h, X, y + h, r);
        x.arcTo(X, y + h, X, y, r);
        x.arcTo(X, y, X + w, y, r);
        x.closePath();
    }
    const ink = '#3d3326';
    function outline(x, w=3) {
        x.lineWidth = w;
        x.strokeStyle = ink;
        x.stroke();
    }
    function fillO(x, c, w) {
        x.fillStyle = c;
        x.fill();
        outline(x, w);
    }
    function shine(x, cx, cy, r) {
        x.fillStyle = 'rgba(255,255,255,.55)';
        x.beginPath();
        x.ellipse(cx, cy, r, r * 0.55, -0.6, 0, 7);
        x.fill();
    }
    const DRAW = {
        // jewellery / watch and glasses (Suria KLCC): a gold piece on a pink cushion, a pair of glasses
        cl_acc(x, a) {
            rr(x, 14, 30, 68, 46, 12);
            fillO(x, '#f2c6d0');
            const n = +a;
            x.lineWidth = 5;
            x.strokeStyle = '#d9a520';
            if (n === 3) {
                x.beginPath();
                x.arc(48, 52, 14, 0, 7);
                x.fillStyle = '#fffaf0';
                x.fill();
                x.stroke();
                x.fillStyle = '#2c2620';
                x.fillRect(47, 42, 2, 10);
                x.fillRect(47, 51, 8, 2);
            } else if (n === 1) {
                for (let k = 0; k < 5; k++) {
                    x.beginPath();
                    x.arc(28 + k * 10, 52, 5, 0, 7);
                    x.fillStyle = '#fffaf0';
                    x.fill();
                }
            } else {
                x.beginPath();
                x.ellipse(48, 50, 22, 12, 0, 0, 7);
                x.stroke();
                if (n !== 4) {
                    x.fillStyle = '#e0473a';
                    x.beginPath();
                    x.arc(48, 62, 5, 0, 7);
                    x.fill();
                }
            }
        },
        cl_gls(x, a) {
            x.lineWidth = 5;
            x.strokeStyle = ink;
            x.fillStyle = +a === 2 ? '#2c2620' : 'rgba(160,210,240,.6)';
            for (const cx of [30, 66]) {
                x.beginPath();
                x.ellipse(cx, 50, 16, 13, 0, 0, 7);
                x.fill();
                x.stroke();
            }
            x.beginPath();
            x.moveTo(46, 48);
            x.quadraticCurveTo(48, 42, 50, 48);
            x.stroke();
        },
        // pet food: a pouch / tin / bag with what's inside drawn on it
        pf_cat_kering(x) {
            rr(x, 22, 18, 52, 66, 8);
            fillO(x, '#f08a3c');
            x.fillStyle = '#fffaf0';
            x.beginPath();
            x.ellipse(48, 50, 16, 9, 0, 0, 7);
            x.fill();
            x.fillStyle = '#c98a4a';
            for (const [a,b] of [[42, 48], [50, 52], [55, 46]]) {
                x.beginPath();
                x.arc(a, b, 3.5, 0, 7);
                x.fill();
            }
            shine(x, 32, 28, 6);
        },
        pf_cat_tuna(x) {
            rr(x, 20, 26, 56, 48, 10);
            fillO(x, '#3d7fd1');
            x.fillStyle = '#c9d6ea';
            x.beginPath();
            x.moveTo(30, 50);
            x.quadraticCurveTo(48, 36, 64, 50);
            x.quadraticCurveTo(48, 62, 30, 50);
            x.fill();
            x.beginPath();
            x.moveTo(64, 50);
            x.lineTo(72, 43);
            x.lineTo(72, 57);
            x.closePath();
            x.fill();
            shine(x, 30, 34, 6);
        },
        pf_cat_bilis(x) {
            rr(x, 18, 30, 60, 42, 8);
            fillO(x, '#fffaf0');
            x.strokeStyle = '#b8742a';
            x.lineWidth = 3;
            for (let k = 0; k < 5; k++) {
                x.beginPath();
                x.moveTo(28 + k * 9, 40);
                x.lineTo(34 + k * 9, 62);
                x.stroke();
            }
        },
        pf_cat_susu(x) {
            x.beginPath();
            x.moveTo(34, 20);
            x.lineTo(62, 20);
            x.lineTo(66, 34);
            x.lineTo(66, 84);
            x.lineTo(30, 84);
            x.lineTo(30, 34);
            x.closePath();
            fillO(x, '#fffaf0');
            x.fillStyle = '#f2a0b5';
            x.fillRect(32, 50, 32, 14);
            shine(x, 38, 30, 5);
        },
        pf_dog_biskut(x) {
            rr(x, 20, 18, 56, 66, 8);
            fillO(x, '#8a5a35');
            x.fillStyle = '#e8c48a';
            x.beginPath();
            x.ellipse(48, 52, 18, 8, 0, 0, 7);
            x.fill();
            for (const s of [-1, 1]) {
                x.beginPath();
                x.arc(48 + s * 18, 47, 5, 0, 7);
                x.arc(48 + s * 18, 57, 5, 0, 7);
                x.fill();
            }
            shine(x, 30, 28, 6);
        },
        pf_dog_tin(x) {
            rr(x, 24, 24, 48, 58, 8);
            fillO(x, '#c9ced6');
            x.fillStyle = '#b3261e';
            x.fillRect(26, 40, 44, 24);
            x.fillStyle = '#fffaf0';
            x.font = '700 14px sans-serif';
            x.textAlign = 'center';
            x.fillText('DAGING', 48, 57);
        },
        pf_dog_tulang(x) {
            x.fillStyle = '#f4ead2';
            x.strokeStyle = ink;
            x.lineWidth = 3;
            x.save();
            x.translate(48, 48);
            x.rotate(-0.6);
            x.fillRect(-22, -6, 44, 12);
            x.strokeRect(-22, -6, 44, 12);
            for (const sx of [-1, 1])
                for (const sy of [-1, 1]) {
                    x.beginPath();
                    x.arc(sx * 24, sy * 7, 8, 0, 7);
                    x.fill();
                    x.stroke();
                }
            x.restore();
        },
        // Pet Paradise food: a seed bag, a millet spray, a fruit bowl, pellets, a carrot, a hay bale, frozen mouse & chick packs
        pf_bird_biji(x) {
            rr(x, 22, 18, 52, 64, 8);
            fillO(x, '#3fa66a');
            x.fillStyle = '#f7e04a';
            x.beginPath();
            x.ellipse(48, 52, 15, 12, 0, 0, 7);
            x.fill();
            x.fillStyle = '#c98a4a';
            for (const [a,b] of [[42, 48], [50, 54], [54, 46], [46, 57]]) {
                x.beginPath();
                x.ellipse(a, b, 3, 2, 0.5, 0, 7);
                x.fill();
            }
            shine(x, 32, 28, 6);
        },
        pf_bird_milet(x) {
            x.strokeStyle = '#8a6a2f';
            x.lineWidth = 4;
            x.beginPath();
            x.moveTo(30, 84);
            x.quadraticCurveTo(46, 50, 60, 16);
            x.stroke();
            x.fillStyle = '#e9c46a';
            x.strokeStyle = ink;
            x.lineWidth = 2;
            for (let k = 0; k < 9; k++) {
                const t = k / 8
                  , px = 34 + t * 24
                  , py = 74 - t * 54;
                x.beginPath();
                x.ellipse(px + 5, py, 6, 4, -0.9, 0, 7);
                x.fill();
                x.stroke();
            }
        },
        pf_bird_buah(x) {
            x.beginPath();
            x.ellipse(48, 62, 30, 14, 0, 0, 7);
            fillO(x, '#3d7fd1');
            for (const [a,b,c] of [[38, 50, '#e0473a'], [52, 46, '#ffd34d'], [60, 54, '#3fa66a'], [44, 58, '#f08a3c']]) {
                x.fillStyle = c;
                x.fillRect(a - 6, b - 6, 12, 12);
                x.strokeStyle = ink;
                x.lineWidth = 2;
                x.strokeRect(a - 6, b - 6, 12, 12);
            }
        },
        pf_rab_pelet(x) {
            rr(x, 22, 18, 52, 64, 8);
            fillO(x, '#8e6cc7');
            x.fillStyle = '#fffaf0';
            x.beginPath();
            x.ellipse(44, 46, 9, 9, 0, 0, 7);
            x.ellipse(40, 32, 3, 9, -0.2, 0, 7);
            x.ellipse(48, 32, 3, 9, 0.2, 0, 7);
            x.fill();
            x.fillStyle = '#7a9a3a';
            for (let k = 0; k < 6; k++) {
                x.fillRect(32 + k * 6, 64, 4, 8);
            }
            shine(x, 32, 28, 6);
        },
        pf_rab_lobak(x) {
            x.save();
            x.translate(48, 50);
            x.rotate(0.6);
            x.beginPath();
            x.moveTo(-8, -20);
            x.lineTo(8, -20);
            x.lineTo(0, 30);
            x.closePath();
            fillO(x, '#f08a3c');
            x.fillStyle = '#3fa66a';
            for (const a of [-0.4, 0, 0.4]) {
                x.save();
                x.rotate(a);
                x.fillRect(-2.5, -38, 5, 18);
                x.restore();
            }
            x.restore();
        },
        pf_rab_rumput(x) {
            rr(x, 16, 34, 64, 40, 6);
            fillO(x, '#e8d38a');
            x.strokeStyle = '#b8a050';
            x.lineWidth = 2;
            for (let k = 0; k < 8; k++) {
                x.beginPath();
                x.moveTo(20 + k * 8, 38);
                x.lineTo(24 + k * 8, 70);
                x.stroke();
            }
            x.fillStyle = '#c1693c';
            x.fillRect(16, 50, 64, 5);
        },
        pf_snk_tikus(x) {
            rr(x, 18, 26, 60, 48, 8);
            fillO(x, '#cfe6f2');
            x.fillStyle = '#c9ced6';
            x.beginPath();
            x.ellipse(46, 52, 14, 9, 0, 0, 7);
            x.fill();
            x.beginPath();
            x.arc(60, 48, 6, 0, 7);
            x.fill();
            x.strokeStyle = '#f2a0b5';
            x.lineWidth = 2;
            x.beginPath();
            x.moveTo(32, 54);
            x.quadraticCurveTo(24, 62, 28, 66);
            x.stroke();
            x.fillStyle = '#3d7fd1';
            x.font = '700 11px sans-serif';
            x.fillText('❄', 24, 40);
        },
        pf_snk_anak(x) {
            rr(x, 18, 26, 60, 48, 8);
            fillO(x, '#cfe6f2');
            x.fillStyle = '#ffd34d';
            x.beginPath();
            x.arc(46, 54, 11, 0, 7);
            x.fill();
            x.beginPath();
            x.arc(56, 44, 7, 0, 7);
            x.fill();
            x.fillStyle = '#f08a3c';
            x.beginPath();
            x.moveTo(62, 44);
            x.lineTo(68, 46);
            x.lineTo(62, 48);
            x.fill();
            x.fillStyle = '#3d7fd1';
            x.font = '700 11px sans-serif';
            x.fillText('❄', 24, 40);
        },
        pf_dog_ayam(x) {
            x.beginPath();
            x.ellipse(52, 42, 22, 18, -0.5, 0, 7);
            fillO(x, '#e8b85a');
            x.fillStyle = '#fffaf0';
            x.fillRect(22, 58, 22, 8);
            x.strokeStyle = ink;
            x.lineWidth = 3;
            x.strokeRect(22, 58, 22, 8);
        },
        firstAid(x) {
            rr(x, 14, 30, 68, 50, 10);
            fillO(x, '#e0473a');
            rr(x, 34, 20, 28, 14, 5);
            outline(x);
            x.fillStyle = '#fff';
            x.fillRect(42, 42, 12, 30);
            x.fillRect(33, 51, 30, 12);
            shine(x, 26, 40, 7);
        },
        teh(x) {
            x.beginPath();
            x.moveTo(26, 28);
            x.lineTo(70, 28);
            x.lineTo(64, 84);
            x.lineTo(32, 84);
            x.closePath();
            fillO(x, '#c98a4a');
            x.fillStyle = '#f3e3c6';
            x.beginPath();
            x.ellipse(48, 30, 22, 6, 0, 0, 7);
            x.fill();
            outline(x, 2);
            x.strokeStyle = '#fffaf0';
            x.lineWidth = 4;
            x.beginPath();
            x.moveTo(56, 8);
            x.quadraticCurveTo(66, 16, 58, 24);
            x.stroke();
            shine(x, 36, 48, 5);
        },
        rubbish(x) {
            x.beginPath();
            x.moveTo(48, 30);
            x.bezierCurveTo(14, 34, 10, 86, 48, 86);
            x.bezierCurveTo(86, 86, 82, 34, 48, 30);
            fillO(x, '#2c2620');
            x.beginPath();
            x.moveTo(40, 32);
            x.lineTo(30, 12);
            x.lineTo(46, 24);
            x.lineTo(50, 10);
            x.lineTo(56, 32);
            fillO(x, '#3a332c', 2);
            x.fillStyle = '#ffd34d';
            x.fillRect(42, 28, 12, 5);
            shine(x, 34, 52, 8);
        },
        selipar(x) {
            x.save();
            x.translate(48, 50);
            x.rotate(-0.4);
            x.beginPath();
            x.ellipse(0, 0, 16, 36, 0, 0, 7);
            fillO(x, '#3d7fd1');
            x.beginPath();
            x.ellipse(0, 0, 12, 32, 0, 0, 7);
            x.fillStyle = '#fffaf0';
            x.fill();
            x.strokeStyle = '#e0473a';
            x.lineWidth = 5;
            x.beginPath();
            x.moveTo(-11, 2);
            x.lineTo(0, -20);
            x.lineTo(11, 2);
            x.stroke();
            x.restore();
        },
        payung(x) {
            x.beginPath();
            x.moveTo(10, 52);
            x.quadraticCurveTo(48, -6, 86, 52);
            x.quadraticCurveTo(76, 44, 67, 52);
            x.quadraticCurveTo(57, 44, 48, 52);
            x.quadraticCurveTo(39, 44, 29, 52);
            x.quadraticCurveTo(20, 44, 10, 52);
            fillO(x, '#e0473a');
            x.strokeStyle = ink;
            x.lineWidth = 4;
            x.beginPath();
            x.moveTo(48, 50);
            x.lineTo(48, 80);
            x.quadraticCurveTo(48, 90, 38, 88);
            x.stroke();
            x.fillStyle = '#ffd34d';
            x.beginPath();
            x.moveTo(48, 20);
            x.quadraticCurveTo(40, 34, 29, 50);
            x.lineTo(48, 50);
            x.fill();
        },
        durian(x) {
            x.fillStyle = '#7ea83a';
            x.beginPath();
            x.ellipse(48, 54, 30, 32, 0, 0, 7);
            x.fill();
            outline(x);
            x.fillStyle = '#5d7f24';
            for (let i = 0; i < 26; i++) {
                const a = i * 2.39
                  , r = 8 + (i % 4) * 7;
                const cx = 48 + Math.cos(a) * r
                  , cy = 54 + Math.sin(a) * r * 1.05;
                x.beginPath();
                x.moveTo(cx - 4, cy + 3);
                x.lineTo(cx, cy - 6);
                x.lineTo(cx + 4, cy + 3);
                x.fill();
            }
            x.fillStyle = '#6b4428';
            x.fillRect(45, 14, 6, 12);
        },
        tangan(x) {
            rr(x, 22, 30, 52, 44, 16);
            fillO(x, '#f1c9a0');
            for (let i = 0; i < 4; i++) {
                rr(x, 24 + i * 12, 22, 12, 22, 6);
                fillO(x, '#f1c9a0', 2);
            }
            rr(x, 16, 48, 18, 16, 8);
            fillO(x, '#f1c9a0', 2);
        },
        carKey(x) {
            rr(x, 14, 22, 36, 44, 12);
            fillO(x, '#e0473a');
            x.fillStyle = '#fffaf0';
            x.font = 'bold 14px sans-serif';
            x.textAlign = 'center';
            x.fillText('M', 32, 50);
            x.fillStyle = '#c9ced6';
            x.fillRect(48, 38, 34, 10);
            x.strokeStyle = ink;
            x.lineWidth = 2.5;
            x.strokeRect(48, 38, 34, 10);
            for (const k of [58, 66, 74])
                x.fillRect(k, 48, 4, 6);
        },
        motorKey(x) {
            rr(x, 14, 22, 36, 44, 12);
            fillO(x, '#3d7fd1');
            x.strokeStyle = '#fffaf0';
            x.lineWidth = 3;
            x.beginPath();
            x.arc(24, 52, 5, 0, 7);
            x.arc(40, 52, 5, 0, 7);
            x.stroke();
            x.fillStyle = '#c9ced6';
            x.fillRect(48, 38, 34, 10);
            x.strokeStyle = ink;
            x.lineWidth = 2.5;
            x.strokeRect(48, 38, 34, 10);
        },
        houseKey(x) {
            x.beginPath();
            x.arc(30, 46, 18, 0, 7);
            fillO(x, '#e6b422');
            x.beginPath();
            x.arc(30, 46, 7, 0, 7);
            x.fillStyle = '#fffaf0';
            x.fill();
            x.fillStyle = '#e6b422';
            x.fillRect(46, 41, 38, 10);
            x.strokeStyle = ink;
            x.lineWidth = 2.5;
            x.strokeRect(46, 41, 38, 10);
            x.fillRect(70, 51, 6, 10);
            x.fillRect(78, 51, 5, 7);
        },
        phone(x) {
            rr(x, 28, 10, 40, 76, 10);
            fillO(x, '#1b1f2a');
            rr(x, 32, 18, 32, 56, 4);
            x.fillStyle = '#7cc8ef';
            x.fill();
            x.fillStyle = '#00b14f';
            rr(x, 36, 24, 10, 10, 3);
            x.fill();
            x.fillStyle = '#ffd34d';
            rr(x, 50, 24, 10, 10, 3);
            x.fill();
        },
        wallet(x) {
            rr(x, 12, 26, 72, 48, 10);
            fillO(x, '#8a5a35');
            rr(x, 50, 40, 34, 20, 6);
            fillO(x, '#6b4428', 2);
            x.fillStyle = '#e6b422';
            x.beginPath();
            x.arc(62, 50, 4, 0, 7);
            x.fill();
            x.fillStyle = '#3fa66a';
            x.fillRect(20, 18, 40, 12);
        },
        sofa(x) {
            rr(x, 12, 30, 72, 26, 10);
            fillO(x, '#2f5a72');
            rr(x, 10, 48, 76, 24, 10);
            fillO(x, '#3d6e8a');
            rr(x, 6, 40, 16, 34, 8);
            fillO(x, '#2f5a72', 2);
            rr(x, 74, 40, 16, 34, 8);
            fillO(x, '#2f5a72', 2);
            x.fillStyle = ink;
            x.fillRect(16, 72, 6, 8);
            x.fillRect(74, 72, 6, 8);
        },
        tv(x) {
            rr(x, 8, 16, 80, 50, 6);
            fillO(x, '#1b1f2a');
            x.fillStyle = '#7cc8ef';
            x.fillRect(14, 22, 68, 38);
            x.fillStyle = '#ffd34d';
            x.beginPath();
            x.arc(64, 34, 6, 0, 7);
            x.fill();
            x.fillStyle = '#6fbf73';
            x.fillRect(14, 48, 68, 12);
            rr(x, 24, 70, 48, 12, 4);
            fillO(x, '#8a5a35', 2);
        },
        almari(x) {
            rr(x, 20, 8, 56, 80, 6);
            fillO(x, '#e9e2d0');
            x.strokeStyle = ink;
            x.lineWidth = 2;
            x.beginPath();
            x.moveTo(48, 12);
            x.lineTo(48, 84);
            x.stroke();
            x.fillStyle = '#c9a26a';
            x.fillRect(42, 44, 3, 10);
            x.fillRect(51, 44, 3, 10);
        },
        meja(x) {
            rr(x, 10, 38, 76, 12, 4);
            fillO(x, '#8a5a35');
            x.fillStyle = '#6b4428';
            for (const k of [16, 74]) {
                x.fillRect(k, 50, 6, 32);
                x.strokeRect(k, 50, 6, 32);
            }
            x.beginPath();
            x.ellipse(48, 34, 12, 5, 0, 0, 7);
            x.fillStyle = '#fffaf0';
            x.fill();
        },
        lukisan(x) {
            rr(x, 10, 16, 76, 60, 3);
            fillO(x, '#8a5a35');
            x.fillStyle = '#7cc8ef';
            x.fillRect(16, 22, 64, 30);
            x.fillStyle = '#3d7fd1';
            x.fillRect(16, 46, 64, 8);
            x.fillStyle = '#f4e19c';
            x.fillRect(16, 54, 64, 16);
            x.fillStyle = '#3f9a52';
            x.fillRect(28, 34, 4, 20);
            x.beginPath();
            x.arc(30, 32, 9, 0, 7);
            x.fill();
        },
        tikar(x) {
            x.save();
            x.translate(48, 50);
            x.rotate(-0.25);
            for (let i = 0; i < 6; i++)
                for (let j = 0; j < 4; j++) {
                    x.fillStyle = (i + j) % 2 ? '#d9b46a' : '#b8483a';
                    x.fillRect(-36 + i * 12, -24 + j * 12, 12, 12);
                }
            x.strokeStyle = ink;
            x.lineWidth = 3;
            x.strokeRect(-36, -24, 72, 48);
            x.restore();
        },
        pokok(x) {
            x.fillStyle = '#3f8a4a';
            for (const [a,l] of [[-1.2, 34], [-0.6, 38], [0, 36], [0.6, 38], [1.2, 32]]) {
                x.save();
                x.translate(48, 56);
                x.rotate(a);
                x.beginPath();
                x.ellipse(0, -l / 2 - 4, 10, l / 2, 0, 0, 7);
                x.fill();
                outline(x, 2);
                x.restore();
            }
            x.beginPath();
            x.moveTo(30, 56);
            x.lineTo(66, 56);
            x.lineTo(60, 86);
            x.lineTo(36, 86);
            x.closePath();
            fillO(x, '#e8e2d4');
        },
        kipas(x) {
            x.fillStyle = '#c9a26a';
            for (let k = 0; k < 3; k++) {
                x.save();
                x.translate(48, 50);
                x.rotate(k * 2.09);
                rr(x, 4, -7, 38, 14, 6);
                fillO(x, '#c9a26a', 2);
                x.restore();
            }
            x.beginPath();
            x.arc(48, 50, 9, 0, 7);
            fillO(x, '#fffaf0');
            x.fillStyle = ink;
            x.fillRect(46, 6, 4, 36);
        },
        food(x) {
            x.beginPath();
            x.ellipse(48, 62, 38, 18, 0, 0, 7);
            fillO(x, '#3fa66a');
            x.beginPath();
            x.ellipse(48, 52, 26, 18, 0, 0, 7);
            x.fillStyle = '#fffaf0';
            x.fill();
            x.fillStyle = '#e0473a';
            x.beginPath();
            x.arc(38, 48, 6, 0, 7);
            x.fill();
            x.fillStyle = '#ffd34d';
            x.beginPath();
            x.arc(56, 48, 7, 0, 7);
            x.fill();
            x.fillStyle = '#8a5a35';
            x.fillRect(46, 58, 14, 6);
        },
        rak(x) {
            rr(x, 18, 8, 60, 80, 4);
            fillO(x, '#8a5a35');
            for (let r = 0; r < 3; r++) {
                x.fillStyle = '#6b4428';
                x.fillRect(22, 32 + r * 24, 52, 3);
                ['#e0473a', '#3d7fd1', '#ffd34d', '#3fa66a', '#f2a0b5'].forEach( (c, k) => {
                    x.fillStyle = c;
                    x.fillRect(24 + k * 10, 14 + r * 24, 8, 18);
                }
                );
            }
        },
        lampu(x) {
            x.beginPath();
            x.moveTo(30, 36);
            x.lineTo(66, 36);
            x.lineTo(58, 12);
            x.lineTo(38, 12);
            x.closePath();
            fillO(x, '#ffe3a3');
            x.fillStyle = ink;
            x.fillRect(46, 36, 4, 42);
            rr(x, 30, 78, 36, 8, 4);
            fillO(x, '#2c2620');
        },
        akuarium(x) {
            rr(x, 10, 22, 76, 54, 6);
            fillO(x, '#7cc8ef');
            x.fillStyle = '#e8d6a8';
            x.fillRect(13, 66, 70, 8);
            [['#e0473a', 34, 40], ['#f08a3c', 60, 52]].forEach( ([c,X,Y]) => {
                x.beginPath();
                x.ellipse(X, Y, 9, 5, 0, 0, 7);
                x.fillStyle = c;
                x.fill();
            }
            );
            shine(x, 24, 32, 8);
        },
        kucing(x) {
            x.beginPath();
            x.ellipse(48, 68, 34, 12, 0, 0, 7);
            fillO(x, '#b8483a');
            x.beginPath();
            x.ellipse(46, 54, 22, 14, 0, 0, 7);
            fillO(x, '#f08a3c');
            x.beginPath();
            x.arc(66, 40, 12, 0, 7);
            fillO(x, '#f08a3c');
            x.fillStyle = ink;
            x.beginPath();
            x.arc(62, 40, 2, 0, 7);
            x.arc(70, 40, 2, 0, 7);
            x.fill();
        },
        rotan(x) {
            rr(x, 24, 14, 48, 42, 8);
            fillO(x, '#c9a26a');
            rr(x, 20, 52, 56, 12, 4);
            fillO(x, '#3fa66a');
            x.fillStyle = '#a07a48';
            x.fillRect(24, 64, 5, 22);
            x.fillRect(67, 64, 5, 22);
        },
        mejakopi(x) {
            rr(x, 12, 44, 72, 10, 4);
            fillO(x, '#6b4428');
            x.fillStyle = '#4a2f1a';
            x.fillRect(18, 54, 5, 26);
            x.fillRect(73, 54, 5, 26);
            rr(x, 54, 30, 14, 14, 3);
            fillO(x, '#ffffff');
        },
        peti(x) {
            rr(x, 26, 6, 44, 84, 6);
            fillO(x, '#e9edf2');
            x.strokeStyle = ink;
            x.lineWidth = 2;
            x.beginPath();
            x.moveTo(26, 36);
            x.lineTo(70, 36);
            x.stroke();
            x.fillStyle = '#9aa3ad';
            x.fillRect(32, 18, 4, 12);
            x.fillRect(32, 44, 4, 18);
        },
        karaoke(x) {
            rr(x, 16, 26, 34, 58, 6);
            fillO(x, '#1b1f2a');
            x.fillStyle = '#3a3f4b';
            x.beginPath();
            x.arc(33, 46, 9, 0, 7);
            x.arc(33, 70, 9, 0, 7);
            x.fill();
            x.fillStyle = ink;
            x.fillRect(66, 30, 4, 56);
            x.beginPath();
            x.arc(68, 24, 9, 0, 7);
            fillO(x, '#7a7f87');
        },
        groc(x) {
            x.beginPath();
            x.moveTo(18, 34);
            x.lineTo(78, 34);
            x.lineTo(72, 86);
            x.lineTo(24, 86);
            x.closePath();
            fillO(x, '#2f7d4f');
            x.fillStyle = '#ffd34d';
            x.beginPath();
            x.arc(38, 30, 10, 0, 7);
            x.fill();
            x.fillStyle = '#e0473a';
            x.beginPath();
            x.arc(58, 28, 9, 0, 7);
            x.fill();
            x.fillStyle = '#3fa66a';
            x.fillRect(46, 12, 6, 20);
            x.fillStyle = '#fffaf0';
            x.font = 'bold 16px sans-serif';
            x.textAlign = 'center';
            x.fillText('JOYA', 48, 68);
        },
        // ---- groceries: one picture each ----
        // scrap from bins (sell at the recycling centre)
        s_tin(x) {
            rr(x, 30, 22, 36, 58, 6);
            fillO(x, '#c9ced6');
            x.fillStyle = '#e0473a';
            x.fillRect(32, 40, 32, 18);
            x.fillStyle = '#fff';
            x.font = 'bold 11px sans-serif';
            x.textAlign = 'center';
            x.fillText('COLA', 48, 53);
            x.beginPath();
            x.ellipse(48, 24, 16, 5, 0, 0, 7);
            fillO(x, '#e4e8ee', 2);
        },
        s_botol(x) {
            x.beginPath();
            x.moveTo(40, 14);
            x.lineTo(56, 14);
            x.lineTo(56, 26);
            x.quadraticCurveTo(68, 32, 66, 46);
            x.lineTo(66, 84);
            x.lineTo(30, 84);
            x.lineTo(30, 46);
            x.quadraticCurveTo(28, 32, 40, 26);
            x.closePath();
            fillO(x, 'rgba(120,190,235,0.85)');
            x.fillStyle = '#3d7fd1';
            x.fillRect(32, 52, 32, 14);
            x.fillStyle = '#2a5ea8';
            x.fillRect(40, 8, 16, 8);
        },
        s_kotak(x) {
            x.beginPath();
            x.moveTo(16, 40);
            x.lineTo(48, 28);
            x.lineTo(80, 40);
            x.lineTo(80, 76);
            x.lineTo(48, 88);
            x.lineTo(16, 76);
            x.closePath();
            fillO(x, '#c49a6c');
            x.beginPath();
            x.moveTo(16, 40);
            x.lineTo(48, 52);
            x.lineTo(80, 40);
            x.moveTo(48, 52);
            x.lineTo(48, 88);
            outline(x, 2);
            x.fillStyle = '#a77a4a';
            x.fillRect(40, 30, 16, 6);
        },
        s_kaca(x) {
            x.beginPath();
            x.moveTo(42, 10);
            x.lineTo(54, 10);
            x.lineTo(54, 34);
            x.quadraticCurveTo(66, 40, 66, 52);
            x.lineTo(66, 86);
            x.lineTo(30, 86);
            x.lineTo(30, 52);
            x.quadraticCurveTo(30, 40, 42, 34);
            x.closePath();
            fillO(x, '#3f8a4a');
            x.fillStyle = '#f3e3c6';
            x.fillRect(32, 56, 32, 16);
            x.fillStyle = 'rgba(255,255,255,.4)';
            x.fillRect(36, 40, 5, 40);
        },
        s_surat(x) {
            rr(x, 14, 24, 68, 52, 3);
            fillO(x, '#f4f1ea');
            x.fillStyle = '#2c2620';
            x.font = 'bold 12px serif';
            x.fillText('BERITA', 22, 40);
            x.fillStyle = '#9aa1ab';
            for (let i = 0; i < 4; i++)
                x.fillRect(22, 48 + i * 6, 52, 3);
            x.fillStyle = '#c9ced6';
            x.fillRect(56, 30, 20, 14);
        },
        s_besi(x) {
            x.save();
            x.translate(48, 50);
            x.rotate(-0.6);
            rr(x, -34, -7, 68, 14, 4);
            fillO(x, '#8a5a3a');
            x.restore();
            x.beginPath();
            x.arc(36, 66, 14, 0, 7);
            fillO(x, '#7a7f87');
            x.beginPath();
            x.arc(36, 66, 5, 0, 7);
            fillO(x, '#c9ced6', 2);
        },
        s_tembaga(x) {
            x.strokeStyle = '#d9822b';
            x.lineWidth = 7;
            for (let i = 0; i < 3; i++) {
                x.beginPath();
                x.ellipse(48, 50, 30 - i * 7, 20 - i * 5, 0.2, 0, 7);
                x.stroke();
            }
            outline(x, 1);
            x.fillStyle = '#e0473a';
            x.fillRect(70, 30, 10, 8);
        },
        s_bateri(x) {
            rr(x, 26, 22, 44, 62, 6);
            fillO(x, '#2c2620');
            x.fillStyle = '#ffb000';
            x.fillRect(28, 24, 40, 20);
            x.fillStyle = '#c9ced6';
            x.fillRect(40, 14, 16, 8);
            x.fillStyle = '#fff';
            x.font = 'bold 14px sans-serif';
            x.textAlign = 'center';
            x.fillText('+', 48, 70);
        },
        s_phone(x) {
            rr(x, 30, 14, 36, 70, 7);
            fillO(x, '#3a3f4b');
            x.fillStyle = '#7fb7d9';
            x.fillRect(34, 22, 28, 50);
            x.strokeStyle = '#fff';
            x.lineWidth = 2;
            x.beginPath();
            x.moveTo(38, 28);
            x.lineTo(50, 44);
            x.lineTo(44, 50);
            x.lineTo(58, 66);
            x.stroke();
        },
        g_telur(x) {
            for (const [cx,cy] of [[36, 56], [60, 56], [48, 40]]) {
                x.beginPath();
                x.ellipse(cx, cy, 13, 17, 0, 0, 7);
                fillO(x, '#fff4dc');
            }
            rr(x, 14, 62, 68, 22, 6);
            fillO(x, '#c9a26a');
        },
        g_beras(x) {
            x.beginPath();
            x.moveTo(24, 24);
            x.lineTo(72, 24);
            x.lineTo(80, 86);
            x.lineTo(16, 86);
            x.closePath();
            fillO(x, '#f4ead2');
            x.fillStyle = '#e0473a';
            x.fillRect(28, 46, 40, 18);
            x.fillStyle = '#fff';
            x.font = 'bold 13px sans-serif';
            x.textAlign = 'center';
            x.fillText('BERAS', 48, 60);
            x.fillStyle = '#c9a26a';
            x.fillRect(30, 18, 36, 8);
        },
        g_mee(x) {
            rr(x, 14, 22, 68, 56, 8);
            fillO(x, '#ffd34d');
            x.strokeStyle = '#e8a83a';
            x.lineWidth = 3;
            for (let i = 0; i < 5; i++) {
                x.beginPath();
                x.moveTo(20, 34 + i * 8);
                x.bezierCurveTo(36, 26 + i * 8, 56, 42 + i * 8, 76, 34 + i * 8);
                x.stroke();
            }
        },
        g_sayur(x) {
            for (const [a,c] of [[-0.5, '#3f8a3a'], [0, '#58ad62'], [0.5, '#3f8a3a']]) {
                x.save();
                x.translate(48, 78);
                x.rotate(a);
                x.beginPath();
                x.ellipse(0, -28, 14, 30, 0, 0, 7);
                fillO(x, c);
                x.restore();
            }
            x.fillStyle = '#e8f6d6';
            x.fillRect(44, 60, 8, 24);
        },
        g_ayam(x) {
            x.beginPath();
            x.ellipse(42, 44, 24, 20, -0.5, 0, 7);
            fillO(x, '#d9963a');
            x.fillStyle = '#fffaf0';
            rr(x, 58, 58, 10, 26, 4);
            x.fill();
            outline(x, 2);
            x.beginPath();
            x.arc(63, 84, 7, 0, 7);
            fillO(x, '#fffaf0');
        },
        g_cili(x) {
            for (const [dx,c] of [[-10, '#e0302a'], [10, '#3fa66a']]) {
                x.save();
                x.translate(48 + dx, 50);
                x.rotate(dx * 0.03);
                x.beginPath();
                x.moveTo(-6, -26);
                x.quadraticCurveTo(10, 0, 0, 30);
                x.quadraticCurveTo(-12, 0, -6, -26);
                fillO(x, c);
                x.restore();
            }
        },
        g_roti(x) {
            rr(x, 16, 34, 64, 44, 18);
            fillO(x, '#d9a35a');
            rr(x, 20, 26, 56, 22, 12);
            fillO(x, '#e8c48a');
        },
        g_santan(x) {
            rr(x, 26, 18, 44, 64, 4);
            fillO(x, '#fffaf0');
            x.beginPath();
            x.arc(48, 48, 14, 0, 7);
            fillO(x, '#8a5a35');
            x.fillStyle = '#fffaf0';
            x.beginPath();
            x.arc(48, 48, 7, 0, 7);
            x.fill();
        },
        g_ikan(x) {
            x.beginPath();
            x.ellipse(44, 50, 28, 14, 0, 0, 7);
            fillO(x, '#9fb0bd');
            x.beginPath();
            x.moveTo(70, 50);
            x.lineTo(86, 36);
            x.lineTo(86, 64);
            x.closePath();
            fillO(x, '#9fb0bd');
            x.fillStyle = ink;
            x.beginPath();
            x.arc(28, 46, 3, 0, 7);
            x.fill();
        },
        g_udang(x) {
            x.strokeStyle = '#f07a5a';
            x.lineWidth = 14;
            x.lineCap = 'round';
            x.beginPath();
            x.arc(48, 46, 22, 0.3, 3.6);
            x.stroke();
            outline(x, 2);
            x.fillStyle = '#f07a5a';
            x.beginPath();
            x.moveTo(26, 40);
            x.lineTo(14, 30);
            x.lineTo(18, 46);
            x.fill();
        },
        g_sotong(x) {
            x.beginPath();
            x.ellipse(48, 36, 16, 22, 0, 0, 7);
            fillO(x, '#f2d0b0');
            x.strokeStyle = '#e8b890';
            x.lineWidth = 4;
            for (let i = -2; i <= 2; i++) {
                x.beginPath();
                x.moveTo(48 + i * 6, 56);
                x.quadraticCurveTo(48 + i * 9, 72, 48 + i * 7, 86);
                x.stroke();
            }
        },
        g_daging(x) {
            x.beginPath();
            x.ellipse(48, 50, 30, 22, 0.2, 0, 7);
            fillO(x, '#b8483a');
            x.strokeStyle = '#f2d0b0';
            x.lineWidth = 3;
            x.beginPath();
            x.ellipse(48, 50, 18, 10, 0.2, 0, 7);
            x.stroke();
        },
        g_tauhu(x) {
            rr(x, 22, 30, 52, 40, 6);
            fillO(x, '#f6efd6');
            x.fillStyle = '#e8dcb8';
            x.fillRect(24, 32, 48, 6);
        },
        g_kentang(x) {
            x.beginPath();
            x.ellipse(40, 54, 22, 16, 0.3, 0, 7);
            fillO(x, '#c9a26a');
            x.beginPath();
            x.ellipse(60, 44, 16, 12, -0.3, 0, 7);
            fillO(x, '#d9b47a');
        },
        g_tepung(x) {
            x.beginPath();
            x.moveTo(26, 24);
            x.lineTo(70, 24);
            x.lineTo(76, 84);
            x.lineTo(20, 84);
            x.closePath();
            fillO(x, '#fffaf0');
            x.fillStyle = '#3d7fd1';
            x.fillRect(28, 46, 40, 14);
            x.fillStyle = '#fff';
            x.font = 'bold 11px sans-serif';
            x.textAlign = 'center';
            x.fillText('TEPUNG', 48, 57);
        },
        g_pisang(x) {
            x.strokeStyle = '#ffd34d';
            x.lineWidth = 12;
            x.lineCap = 'round';
            for (let i = 0; i < 3; i++) {
                x.beginPath();
                x.arc(56, 30 + i * 6, 30, 1.8, 3.0);
                x.stroke();
            }
        },
        g_susu(x) {
            rr(x, 30, 24, 36, 60, 4);
            fillO(x, '#fffaf0');
            x.beginPath();
            x.moveTo(30, 24);
            x.lineTo(48, 10);
            x.lineTo(66, 24);
            x.closePath();
            fillO(x, '#7cc8ef');
            x.fillStyle = '#7cc8ef';
            x.fillRect(32, 50, 32, 12);
        },
        g_kopi(x) {
            rr(x, 28, 26, 40, 54, 6);
            fillO(x, '#6b3a1e');
            rr(x, 26, 20, 44, 10, 3);
            fillO(x, '#c9a26a');
            x.fillStyle = '#ffd34d';
            x.fillRect(32, 44, 32, 12);
        },
        g_ais(x) {
            rr(x, 16, 22, 64, 66, 14);
            fillO(x, 'rgba(200,232,255,.55)');
            for (const [cx,cy] of [[26, 50], [50, 46], [36, 66], [58, 66], [42, 30]]) {
                rr(x, cx, cy, 18, 18, 4);
                fillO(x, '#e8f6ff', 2);
                x.fillStyle = '#fff';
                x.fillRect(cx + 4, cy + 4, 5, 3);
            }
            x.fillStyle = '#3d7fd1';
            x.fillRect(34, 16, 28, 8);
        },
        g_kicap(x) {
            rr(x, 36, 26, 24, 58, 6);
            fillO(x, '#2c2620');
            rr(x, 40, 14, 16, 14, 3);
            fillO(x, '#e0473a');
            x.fillStyle = '#ffd34d';
            x.fillRect(38, 50, 20, 14);
        },
        // ---- clothes (parametric: 'cl_shirt:#color', 'cl_pants:#color', 'cl_hat:#color', 'cl_shoe:#color', 'cl_bag:N') ----
        cl_shirt(x, c) {
            x.beginPath();
            x.moveTo(30, 18);
            x.lineTo(18, 28);
            x.lineTo(10, 46);
            x.lineTo(24, 52);
            x.lineTo(28, 42);
            x.lineTo(28, 84);
            x.lineTo(68, 84);
            x.lineTo(68, 42);
            x.lineTo(72, 52);
            x.lineTo(86, 46);
            x.lineTo(78, 28);
            x.lineTo(66, 18);
            x.quadraticCurveTo(48, 30, 30, 18);
            fillO(x, c || '#3d7fd1');
        },
        cl_pants(x, c) {
            x.beginPath();
            x.moveTo(28, 14);
            x.lineTo(68, 14);
            x.lineTo(74, 86);
            x.lineTo(54, 86);
            x.lineTo(48, 40);
            x.lineTo(42, 86);
            x.lineTo(22, 86);
            x.closePath();
            fillO(x, c || '#2e4a72');
        },
        cl_hat(x, c) {
            x.beginPath();
            x.arc(48, 56, 26, Math.PI, 0);
            fillO(x, c || '#e0473a');
            rr(x, 40, 54, 46, 10, 5);
            fillO(x, c || '#e0473a');
        },
        cl_shoe(x, c) {
            x.beginPath();
            x.moveTo(14, 64);
            x.lineTo(14, 44);
            x.quadraticCurveTo(30, 40, 40, 52);
            x.quadraticCurveTo(72, 54, 84, 64);
            x.lineTo(84, 74);
            x.lineTo(14, 74);
            x.closePath();
            fillO(x, c || '#fffaf0');
            x.fillStyle = '#2c2620';
            x.fillRect(14, 72, 70, 4);
        },
        cl_bag(x, n) {
            const col = ['#6b4428', '#6b4428', '#e8dcc0', '#1b1b20', '#f2a0b5', '#c9a26a', '#2c2620', '#c9a77a', '#a8683a', '#6e1a22', '#232026', '#f4b8c8', '#e3d2ad'][+n || 1];
            rr(x, 18, 40, 60, 42, 8);
            fillO(x, col);
            x.strokeStyle = '#c9a26a';
            x.lineWidth = 5;
            x.beginPath();
            x.arc(48, 40, 16, Math.PI, 0);
            x.stroke();
            if (+n === 2) {
                x.fillStyle = '#2f6a3a';
                x.fillRect(18, 56, 60, 4);
                x.fillStyle = '#b8202a';
                x.fillRect(18, 60, 60, 4);
            }
        },
        // pet shop: toys, beds, collars and clothes
        pt_bola(x) {
            x.beginPath();
            x.arc(48, 50, 26, 0, 7);
            fillO(x, '#e0473a');
            x.strokeStyle = '#ffd34d';
            x.lineWidth = 4;
            x.beginPath();
            x.ellipse(48, 50, 26, 9, 0.4, 0, 7);
            x.stroke();
            shine(x, 40, 40, 6);
        },
        pt_tikus(x) {
            x.beginPath();
            x.ellipse(46, 56, 24, 15, 0, 0, 7);
            fillO(x, '#9aa3ad');
            for (const s of [-1, 1]) {
                x.beginPath();
                x.arc(58 + s * 6, 40, 7, 0, 7);
                fillO(x, '#f2a0b5', 2);
            }
            x.strokeStyle = '#f2a0b5';
            x.lineWidth = 3;
            x.beginPath();
            x.moveTo(22, 58);
            x.quadraticCurveTo(10, 70, 18, 80);
            x.stroke();
        },
        pt_tiang(x) {
            rr(x, 18, 78, 60, 8, 3);
            fillO(x, '#8e6cc7');
            rr(x, 34, 22, 12, 56, 4);
            fillO(x, '#d9b98a');
            rr(x, 56, 44, 10, 34, 4);
            fillO(x, '#d9b98a');
            rr(x, 24, 16, 32, 8, 3);
            fillO(x, '#8e6cc7');
            rr(x, 50, 38, 24, 7, 3);
            fillO(x, '#8e6cc7');
        },
        pt_tali(x) {
            x.strokeStyle = '#3d7fd1';
            x.lineWidth = 10;
            x.beginPath();
            x.moveTo(24, 60);
            x.quadraticCurveTo(48, 36, 72, 60);
            x.stroke();
            for (const cx of [22, 74]) {
                x.beginPath();
                x.arc(cx, 62, 9, 0, 7);
                fillO(x, '#e0473a');
            }
        },
        pt_katilk(x) {
            x.beginPath();
            x.ellipse(48, 60, 34, 16, 0, 0, 7);
            fillO(x, '#f2a0b5');
            x.beginPath();
            x.ellipse(48, 56, 24, 9, 0, 0, 7);
            x.fillStyle = '#fffaf0';
            x.fill();
        },
        pt_katila(x) {
            rr(x, 12, 44, 72, 34, 8);
            fillO(x, '#8a6a4a');
            rr(x, 20, 50, 56, 20, 6);
            fillO(x, '#c9a26a');
        },
        pa_collar(x, col) {
            x.lineWidth = 9;
            x.strokeStyle = ink;
            x.beginPath();
            x.arc(48, 46, 24, 0, 7);
            x.stroke();
            x.lineWidth = 6;
            x.strokeStyle = col || '#e0473a';
            x.beginPath();
            x.arc(48, 46, 24, 0, 7);
            x.stroke();
            x.beginPath();
            x.arc(48, 74, 7, 0, 7);
            fillO(x, '#e9c46a', 2);
        },
        // Pet Paradise pieces: a bow (tie / ribbon), a top hat, a party hat, a flower crown, a little crown
        pa_bow(x, col) {
            for (const sd of [-1, 1]) {
                x.beginPath();
                x.moveTo(48, 48);
                x.lineTo(48 + sd * 30, 30);
                x.lineTo(48 + sd * 30, 66);
                x.closePath();
                fillO(x, col || '#e0473a');
            }
            x.beginPath();
            x.arc(48, 48, 9, 0, 7);
            fillO(x, col || '#e0473a');
        },
        pa_hat(x, col) {
            rr(x, 14, 64, 68, 10, 5);
            fillO(x, col || '#2c2620');
            rr(x, 28, 22, 40, 46, 6);
            fillO(x, col || '#2c2620');
            x.fillStyle = '#e0473a';
            x.fillRect(29, 54, 38, 8);
        },
        pa_party(x, col) {
            x.beginPath();
            x.moveTo(48, 14);
            x.lineTo(72, 78);
            x.lineTo(24, 78);
            x.closePath();
            fillO(x, col || '#8e44ad');
            x.strokeStyle = '#ffd34d';
            x.lineWidth = 5;
            for (const y of [40, 60]) {
                x.beginPath();
                x.moveTo(48 - (y - 14) * 0.37, y);
                x.lineTo(48 + (y - 14) * 0.37, y);
                x.stroke();
            }
            x.beginPath();
            x.arc(48, 14, 8, 0, 7);
            fillO(x, '#ffffff', 2);
        },
        pa_flower(x) {
            x.strokeStyle = '#3f9a4a';
            x.lineWidth = 6;
            x.beginPath();
            x.ellipse(48, 52, 30, 18, 0, 0, 7);
            x.stroke();
            ['#f2a0b5', '#ffffff', '#ffd34d', '#c39bd3', '#f2a0b5', '#ffffff'].forEach( (c, k) => {
                const a = k / 6 * Math.PI * 2;
                x.beginPath();
                x.arc(48 + Math.cos(a) * 30, 52 + Math.sin(a) * 18, 9, 0, 7);
                fillO(x, c, 2);
            }
            );
        },
        pa_crown(x, col) {
            x.beginPath();
            x.moveTo(18, 70);
            x.lineTo(18, 34);
            x.lineTo(33, 50);
            x.lineTo(48, 24);
            x.lineTo(63, 50);
            x.lineTo(78, 34);
            x.lineTo(78, 70);
            x.closePath();
            fillO(x, col || '#e9b949');
            ['#e0473a', '#3d9df0', '#3fbf5f'].forEach( (c, k) => {
                x.beginPath();
                x.arc(30 + k * 18, 60, 5, 0, 7);
                fillO(x, c, 2);
            }
            );
        },
        pa_cloth(x, col) {
            x.beginPath();
            x.moveTo(26, 30);
            x.lineTo(40, 22);
            x.quadraticCurveTo(48, 30, 56, 22);
            x.lineTo(70, 30);
            x.lineTo(76, 50);
            x.lineTo(64, 52);
            x.lineTo(62, 78);
            x.lineTo(34, 78);
            x.lineTo(32, 52);
            x.lineTo(20, 50);
            x.closePath();
            fillO(x, col || '#ffd34d');
        },
        // pasar malam limited pieces
        pm_beruang(x) {
            const b = '#b07a46'
              , l = '#e8c49a';
            for (const s of [-1, 1]) {
                x.beginPath();
                x.arc(48 + s * 18, 22, 9, 0, 7);
                fillO(x, b);
            }
            x.beginPath();
            x.ellipse(48, 66, 22, 20, 0, 0, 7);
            fillO(x, b);
            x.beginPath();
            x.ellipse(48, 68, 12, 11, 0, 0, 7);
            x.fillStyle = l;
            x.fill();
            x.beginPath();
            x.arc(48, 36, 18, 0, 7);
            fillO(x, b);
            x.beginPath();
            x.ellipse(48, 42, 8, 6, 0, 0, 7);
            x.fillStyle = l;
            x.fill();
            x.fillStyle = ink;
            for (const s of [-1, 1]) {
                x.beginPath();
                x.arc(48 + s * 7, 32, 2.5, 0, 7);
                x.fill();
            }
            x.beginPath();
            x.arc(48, 40, 2.5, 0, 7);
            x.fill();
            x.fillStyle = '#e0473a';
            x.beginPath();
            x.moveTo(40, 52);
            x.lineTo(56, 52);
            x.lineTo(48, 58);
            x.closePath();
            x.fill();
        },
        pm_kereta(x) {
            rr(x, 14, 44, 68, 22, 7);
            fillO(x, '#e0473a');
            rr(x, 30, 32, 34, 16, 6);
            fillO(x, '#7cc8ef');
            for (const cx of [28, 68]) {
                x.beginPath();
                x.arc(cx, 68, 9, 0, 7);
                fillO(x, '#1b1f2a');
            }
            x.strokeStyle = ink;
            x.lineWidth = 2;
            x.beginPath();
            x.moveTo(60, 32);
            x.lineTo(70, 12);
            x.stroke();
            x.fillStyle = '#e0473a';
            x.beginPath();
            x.arc(70, 12, 3, 0, 7);
            x.fill();
        },
        pm_wau(x) {
            x.save();
            x.translate(48, 46);
            const lay = (k, c) => {
                x.beginPath();
                x.moveTo(0, -36 * k);
                x.quadraticCurveTo(40 * k, -20 * k, 40 * k, -2 * k);
                x.quadraticCurveTo(12 * k, 2 * k, 10 * k, 8 * k);
                x.quadraticCurveTo(30 * k, 24 * k, 20 * k, 36 * k);
                x.quadraticCurveTo(0, 22 * k, -20 * k, 36 * k);
                x.quadraticCurveTo(-30 * k, 24 * k, -10 * k, 8 * k);
                x.quadraticCurveTo(-12 * k, 2 * k, -40 * k, -2 * k);
                x.quadraticCurveTo(-40 * k, -20 * k, 0, -36 * k);
                x.fillStyle = c;
                x.fill();
                if (k === 1)
                    outline(x);
            }
            ;
            lay(1, '#b3121b');
            lay(0.75, '#ffd34d');
            lay(0.5, '#1f6f78');
            x.restore();
        },
        pm_belon(x) {
            const c = ['#e0473a', '#ffd34d', '#3d7fd1'];
            x.strokeStyle = ink;
            x.lineWidth = 1.5;
            [[30, 30], [50, 22], [68, 32]].forEach( ([bx,by], k) => {
                x.beginPath();
                x.moveTo(bx, by + 16);
                x.lineTo(48, 82);
                x.stroke();
                x.beginPath();
                x.ellipse(bx, by, 13, 16, 0, 0, 7);
                fillO(x, c[k], 2.5);
                shine(x, bx - 4, by - 6, 4);
            }
            );
        },
        pm_kucingemas(x) {
            const g = '#f2c230';
            rr(x, 22, 74, 52, 10, 3);
            fillO(x, '#c8202a');
            x.beginPath();
            x.ellipse(48, 60, 20, 18, 0, 0, 7);
            fillO(x, g);
            for (const s of [-1, 1]) {
                x.beginPath();
                x.moveTo(48 + s * 18, 30);
                x.lineTo(48 + s * 14, 14);
                x.lineTo(48 + s * 6, 24);
                fillO(x, g);
            }
            x.beginPath();
            x.arc(48, 34, 17, 0, 7);
            fillO(x, g);
            x.beginPath();
            x.ellipse(70, 34, 6, 12, 0.3, 0, 7);
            fillO(x, g);
            x.fillStyle = ink;
            for (const s of [-1, 1]) {
                x.beginPath();
                x.arc(48 + s * 6, 33, 2.2, 0, 7);
                x.fill();
            }
            x.fillStyle = '#c8202a';
            x.fillRect(32, 48, 32, 4);
            x.beginPath();
            x.arc(48, 56, 5, 0, 7);
            x.fillStyle = '#ffd34d';
            x.fill();
        },
        pm_galaksi(x) {
            x.fillStyle = '#24304f';
            x.beginPath();
            x.arc(48, 40, 34, 0, 7);
            x.fill();
            x.fillStyle = '#fff';
            for (let k = 0; k < 14; k++) {
                x.beginPath();
                x.arc(22 + (k * 37) % 52, 14 + (k * 23) % 44, k % 3 ? 1.3 : 2.4, 0, 7);
                x.fill();
            }
            x.beginPath();
            x.ellipse(48, 74, 20, 6, 0, 0, 7);
            fillO(x, '#2c2620');
            x.beginPath();
            x.arc(48, 70, 14, Math.PI, 0);
            fillO(x, '#b48cff');
        },
        pm_speaker(x) {
            rr(x, 26, 12, 44, 74, 8);
            fillO(x, '#1b1f2a');
            for (const [cy,r] of [[60, 13], [32, 9]]) {
                x.beginPath();
                x.arc(48, cy, r + 3, 0, 7);
                x.strokeStyle = '#ff3bd4';
                x.lineWidth = 4;
                x.stroke();
                x.beginPath();
                x.arc(48, cy, r, 0, 7);
                x.fillStyle = '#3a3f4b';
                x.fill();
            }
        },
        camera(x) {
            rr(x, 10, 28, 76, 50, 10);
            fillO(x, '#3a3f4b');
            x.beginPath();
            x.arc(48, 53, 17, 0, 7);
            fillO(x, '#7cc8ef');
            x.fillStyle = '#e0473a';
            x.fillRect(66, 34, 10, 6);
            rr(x, 30, 18, 24, 12, 4);
            fillO(x, '#3a3f4b', 2);
        },
    };
    const ML_EMO = {
        th_katilawan: '☁️',
        th_sofapink: '🛋️',
        th_solek: '💄',
        th_rakpelangi: '🌈',
        th_lampubulan: '🌙',
        th_permaidanihati: '💗',
        th_mejagaming: '🖥️',
        th_heksa: '⬡',
        th_rakfigura: '🦸',
        th_lampurgb: '🌈',
        th_beanbaggamer: '🎮',
        th_chesterfield: '🛋️',
        th_candelier: '💎',
        th_mejamarmar: '🫖',
        th_pasuemas: '🏺',
        th_cerminbarok: '🪞',
        th_piano: '🎹',
        th_sofajati: '🪑',
        th_tvkotak: '📺',
        th_radio: '📻',
        th_almarikaca: '🍽️',
        th_kipasmeja: '🌀',
        th_jambandul: '🕰️',
        th_rakpaip: '🗄️',
        th_sofakulit: '🛋️',
        th_edison: '💡',
        th_mejapalet: '🪵',
        th_kerusibar: '🪑',
        th_papanopen: '🔆',
        med_plaster: '🩹',
        med_panadol: '💊',
        med_batuk: '🧴',
        med_vitc: '🍊',
        med_minyak: '🫙',
        dk_sofajp: '🛋️',
        dk_mejarendah: '🍵',
        dk_lantern: '🏮',
        dk_cermin: '🪞',
        dk_bonsai: '🌳',
        dk_kerusitelur: '🪺',
        dk_terrazzo: '☕',
        dk_pendant: '💡',
        dk_pisang: '🌿',
        dk_permaidani: '🟤',
        dk_almariperanakan: '🗄️',
        dk_pangkin: '🪵',
        dk_tempayan: '🏺',
        dk_batik: '🌺',
        dk_songket: '🧣',
        dk_rakdinding: '🪴',
        dk_kabinettv: '📺',
        ml_teddy: '🧸',
        ml_gasing: '🪀',
        ml_rccar: '🏎️',
        ml_wau: '🪁',
        ml_robot: '🤖',
        ml_dino: '🦕',
        ml_rocket: '🚀',
        ml_train: '🚂',
        ml_ducky: '🦆',
        ml_castle: '🏰',
        ml_rubik: '🧩',
        ml_dollhouse: '🏠',
        ml_capybara: '🦫',
        ml_bunny: '🐰',
        ml_cloudlamp: '☁️',
        ml_panda: '🐼',
        ml_cactus: '🌵',
        ml_mushroom: '🍄',
        ml_snowglobe: '🔮',
        ml_candle: '🕯️',
        ml_globe: '🌍',
        ml_clock: '⏰',
        ml_photo: '🖼️',
        ml_books: '📚',
        ml_figure: '🧸',
        ml_tv75: '📺',
        ml_washer: '🫧',
        ml_aircond: '❄️',
        ml_laptopdesk: '💻',
        ml_speaker: '🔊',
        ml_console: '🎮',
        ml_robovac: '🧹',
        ml_ricecooker: '🍚',
        ml_microwave: '♨️',
        ml_airfryer: '🍟',
        ml_coffee: '☕',
        ml_fanstand: '🌀',
        ml_rug: '🟠',
        ml_mirror: '🪞',
        ml_plant: '🪴',
        ml_beanbag: '🛋️',
        ml_bed: '🛏️',
        ml_gamingchair: '💺',
        ml_neon: '💡'
    };
    if (MGC.MYSTERY)
        for (const d of MGC.MYSTERY.DECO)
            ML_EMO[d.id] = d.emoji;
    // 🎁 the mystery deco pieces
    MGC.itemIcon = function(id) {
        if (cache[id])
            return cache[id];
        const c = document.createElement('canvas');
        c.width = c.height = S;
        const x = c.getContext('2d');
        x.lineJoin = 'round';
        x.lineCap = 'round';
        const [kind,a1,a2] = String(id).split(':');
        if (kind === 'dish') {
            // food & drinks in the bag: a little 3D render of the real dish (falls back to a drawn plate / cup)
            const u = MGC.dishIcon && MGC.dishIcon(a1);
            if (u)
                return (cache[id] = u);
            return MGC.itemIcon(MGC.isDrink && MGC.isDrink(a1) ? 'teh' : 'food');
        }
        if (!DRAW[kind] && ML_EMO[kind]) {
            rr(x, 10, 10, 76, 76, 16);
            fillO(x, '#fff4e0');
            x.font = '52px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText(ML_EMO[kind], 48, 52);
            return (cache[id] = c.toDataURL());
        }
        // Suria KLCC mall items
        (DRAW[kind] || DRAW.wallet)(x, a1, a2);
        return (cache[id] = c.toDataURL());
    }
    ;
}
)();
