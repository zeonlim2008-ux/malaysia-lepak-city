// Little 3D models of every dish and drink you can order at a table (mamak, Jalan Alor stalls).
// MGC.makeDish(id) returns a THREE.Group sitting on y = 0 (put it on a table top); g.userData.eat(k) shrinks the food as you eat (k: 0..1 eaten).
(function() {
    const MGC = (window.MGC = window.MGC || {});
    // what you drink (vs eat): used for the menus, prompts and the eating/drinking animation text
    MGC.DRINK_IDS = new Set(['katira', 'airjagung', 'matakucing', 'teh', 'tehoais', 'milodino', 'milo', 'luohan', 'tebu', 'tigerbeer', 'tigger', 'carlsbird', 'tower', 'whisky', 'tehmartini', 'lychee', 'sirapfizz', 'bandung', 'air', 'kopio', 'kopic', 'tehc', 'kopiais', 'pepsi', 'bsboba', 'tehboba', 'matcha', 'mango', 'mmagic', 'berry', 'green', 'banana', 'jasmine', 'oolong', 'peach', 'puer', 'pot']);
    MGC.isDrink = f => !!(f && (f.alc || MGC.DRINK_IDS.has(f.id || f)));
    MGC.makeDish = function(id) {
        const U = MGC.util
          , M = U.M
          , mesh = U.mesh;
        const g = new THREE.Group()
          , food = new THREE.Group();
        g.add(food);
        const plate = (r=0.17, col='#ffffff') => mesh(U.cylGeo(r, r * 0.8, 0.03, 16), M(col), 0, 0.015, 0, g);
        const bowl = (r=0.12, col='#ffffff') => {
            const b = new THREE.Mesh(new THREE.SphereGeometry(r,14,6,0,Math.PI * 2,Math.PI / 2,Math.PI / 2),new THREE.MeshToonMaterial({
                color: col,
                gradientMap: U.grad,
                side: THREE.DoubleSide
            }));
            b.position.y = r;
            g.add(b);
            return b;
        }
        ;
        // open side up
        const glass = (h=0.16, liquid='#c98a4a', r=0.05) => {
            const gl = new THREE.Mesh(U.cylGeo(r, r * 0.85, h, 12),new THREE.MeshToonMaterial({
                color: '#e8f6ff',
                gradientMap: U.grad,
                transparent: true,
                opacity: 0.35
            }));
            gl.position.y = h / 2;
            g.add(gl);
            const lq = mesh(U.cylGeo(r * 0.9, r * 0.78, h * 0.85, 12), M(liquid), 0, h * 0.43, 0, food);
            return lq;
        }
        ;
        const leaf = (w=0.36, d=0.3) => {
            const l = mesh(new THREE.BoxGeometry(w,0.012,d), M('#3f8a3a'), 0, 0.03, 0, g);
            l.rotation.y = 0.3;
        }
        ;
        const has = (...k) => k.some(q => id.includes(q));
        // home-cooked dishes from the dapur
        const rice = (x=-0.04, z=0) => {
            const r = mesh(U.sphereGeo(0.075, 10), M('#fbf7ec'), x, 0.04, z, food);
            r.scale.y = 0.6;
            return r;
        }
        ;
        const chunks = (n, col, r=0.03, spread=0.06, x0=0.05, z0=0) => {
            for (let k = 0; k < n; k++) {
                const c = mesh(U.sphereGeo(r, 6), M(col), x0 + Math.cos(k * 2.3) * spread * (0.4 + (k % 3) * 0.3), 0.045 + (k % 2) * 0.012, z0 + Math.sin(k * 2.3) * spread * (0.4 + (k % 3) * 0.3), food);
                c.scale.y = 0.7;
            }
        }
        ;
        const soup = (col) => {
            bowl(0.12, '#ffffff');
            mesh(U.cylGeo(0.105, 0.105, 0.02, 14), M(col), 0, 0.095, 0, food);
        }
        ;
        const egg = (x, z) => {
            const e = mesh(U.cylGeo(0.05, 0.05, 0.01, 12), M('#fffaf0'), x, 0.036, z, food);
            mesh(U.sphereGeo(0.02, 6), M('#ffcf3a'), x, 0.045, z, food);
            return e;
        }
        ;
        // ---------- drinks, each modelled on how it is really served ----------
        const clearM = () => new THREE.MeshToonMaterial({
            color: '#e8f6ff',
            gradientMap: U.grad,
            transparent: true,
            opacity: 0.2,
            depthWrite: false
        });
        const ice = (n, r, y, spread=0.025) => {
            for (let k = 0; k < n; k++) {
                const c = mesh(new THREE.BoxGeometry(0.026,0.026,0.026), new THREE.MeshToonMaterial({
                    color: '#f2fbff',
                    gradientMap: U.grad,
                    transparent: true,
                    opacity: 0.8
                }), Math.cos(k * 2.1) * spread, y + (k % 2) * 0.02, Math.sin(k * 2.1) * spread, food);
                c.rotation.set(k, k * 0.7, 0);
            }
        }
        ;
        // tall glass / cup with stacked liquid layers [[height fraction, colour], ...] from the bottom up
        const tall = (h, r, layers, opts={}) => {
            const gl = new THREE.Mesh(U.cylGeo(r, r * (opts.taper || 0.82), h, 14),clearM());
            gl.position.y = h / 2;
            g.add(gl);
            let y = 0.006;
            const fill = h * (opts.fill || 0.88);
            for (const [f,col] of layers) {
                const lh = fill * f
                  , rb = r * (opts.taper || 0.82) * 0.92 + (r * 0.92 - r * (opts.taper || 0.82) * 0.92) * (y / h)
                  , rt = r * (opts.taper || 0.82) * 0.92 + (r * 0.92 - r * (opts.taper || 0.82) * 0.92) * ((y + lh) / h);
                mesh(U.cylGeo(rt, rb, lh, 14), M(col), 0, y + lh / 2, 0, food);
                y += lh;
            }
            return {
                top: y,
                h
            };
        }
        ;
        const lid = (r, h, col='#e8f6ff', dome=false) => {
            if (dome) {
                const d = new THREE.Mesh(new THREE.SphereGeometry(r,14,6,0,Math.PI * 2,0,Math.PI / 2),clearM());
                d.position.y = h;
                d.scale.y = 0.55;
                g.add(d);
            } else
                mesh(U.cylGeo(r * 1.04, r * 1.04, 0.01, 14), M(col), 0, h + 0.004, 0, g);
        }
        ;
        const straw = (h, col='#2c2620', w=0.007, x=0.012) => {
            const st = mesh(U.cylGeo(w, w, 0.24, 6), M(col), x, h - 0.02, 0, g);
            st.rotation.z = 0.12;
        }
        ;
        const pearls = (n, r, col='#2c1a10') => {
            for (let k = 0; k < n; k++)
                mesh(U.sphereGeo(0.011, 5), M(col), Math.cos(k * 1.3) * r * (0.3 + (k % 3) * 0.2), 0.016 + Math.floor(k / 6) * 0.016, Math.sin(k * 1.3) * r * (0.3 + (k % 3) * 0.2), food);
        }
        ;
        // kopitiam cup & saucer (hot drinks): thick white/green rim china
        const kopiCup = (col, froth) => {
            mesh(U.cylGeo(0.075, 0.07, 0.01, 16), M('#ffffff'), 0, 0.005, 0, g);
            mesh(U.cylGeo(0.045, 0.034, 0.065, 14), M('#ffffff'), 0, 0.043, 0, g);
            mesh(new THREE.TorusGeometry(0.045,0.004,4,16), M('#3fa66a'), 0, 0.075, 0, g).rotation.x = Math.PI / 2;
            const hd = mesh(new THREE.TorusGeometry(0.016,0.005,5,10), M('#ffffff'), 0.05, 0.045, 0, g);
            hd.rotation.y = 0;
            mesh(U.cylGeo(0.041, 0.041, 0.006, 14), M(col), 0, 0.071, 0, food);
            if (froth) {
                const f = mesh(U.sphereGeo(0.035, 10), M(froth), 0, 0.072, 0, food);
                f.scale.y = 0.25;
            }
        }
        ;
        // branded takeaway cup (bubble tea / juice bars): clear PP cup with sealed or dome lid
        const brandCup = (layers, opts={}) => {
            const t = tall(0.2, 0.052, layers, {
                taper: 0.78,
                fill: 0.92
            });
            if (opts.band)
                mesh(U.cylGeo(0.0535, 0.05, 0.035, 14), M(opts.band), 0, 0.11, 0, g);
            lid(0.052, 0.2, opts.lidCol || '#e8f6ff', opts.dome);
            straw(0.2 + (opts.dome ? 0.03 : 0), opts.straw || '#2c2620', opts.wide ? 0.011 : 0.007);
            return t;
        }
        ;
        const DRINKS = {
            teh() {
                kopiCup('#c98a4a', '#ead2a8');
            },
            tehoais() {
                tall(0.17, 0.05, [[1, '#b0561c']]);
                ice(4, 0.05, 0.12);
                const l = mesh(U.cylGeo(0.022, 0.022, 0.006, 10), M('#9bd13a'), 0.042, 0.165, 0, g);
                l.rotation.z = 1.3;
            },
            milodino() {
                tall(0.17, 0.05, [[1, '#6b4026']]);
                const p = mesh(U.sphereGeo(0.055, 10), M('#7a4e2e'), 0, 0.17, 0, food);
                p.scale.y = 0.85;
                mesh(U.cylGeo(0.004, 0.004, 0.2, 4), M('#c9ced6'), 0.02, 0.2, 0.01, food).rotation.z = 0.3;
            },
            milo() {
                tall(0.16, 0.05, [[1, '#6b4026']]);
                ice(3, 0.05, 0.11);
                const p = mesh(U.sphereGeo(0.04, 8), M('#7a4e2e'), 0, 0.155, 0, food);
                p.scale.y = 0.5;
            },
            luohan() {
                tall(0.16, 0.05, [[1, '#5a3418']]);
                ice(3, 0.05, 0.11);
                for (let k = 0; k < 5; k++)
                    mesh(U.sphereGeo(0.01, 5), M('#f1e6c8'), Math.cos(k * 1.7) * 0.025, 0.03 + k * 0.022, Math.sin(k * 1.7) * 0.025, food);
                mesh(U.sphereGeo(0.018, 6), M('#3a2010'), 0.012, 0.025, -0.01, food);
            },
            tebu() {
                tall(0.17, 0.05, [[0.9, '#c9d98a'], [0.1, '#eef2cc']]);
                ice(2, 0.05, 0.13);
            },
            tigerbeer() {
                // the plastic jug of teh O ais shared at the hawker table
                const j = new THREE.Mesh(U.cylGeo(0.075, 0.07, 0.22, 14),clearM());
                j.position.y = 0.11;
                g.add(j);
                mesh(U.cylGeo(0.068, 0.064, 0.19, 14), M('#a8521e'), 0, 0.1, 0, food);
                ice(5, 0.06, 0.17, 0.035);
                const hd = mesh(new THREE.TorusGeometry(0.05,0.01,5,10,Math.PI), clearM(), 0.075, 0.12, 0, g);
                hd.rotation.z = -Math.PI / 2;
                mesh(new THREE.ConeGeometry(0.02,0.04,4), clearM(), -0.08, 0.215, 0, g).rotation.z = Math.PI / 2;
            },
            tigger() {
                tall(0.18, 0.05, [[0.86, '#e8a830'], [0.14, '#fffaf0']], {
                    taper: 0.75
                });
            },
            carlsbird() {
                DRINKS.tigger();
            },
            tower() {
                const t = new THREE.Mesh(U.cylGeo(0.07, 0.07, 0.42, 14),clearM());
                t.position.y = 0.27;
                g.add(t);
                mesh(U.cylGeo(0.063, 0.063, 0.36, 14), M('#e8a830'), 0, 0.24, 0, food);
                mesh(U.cylGeo(0.063, 0.063, 0.04, 14), M('#fffaf0'), 0, 0.44, 0, food);
                mesh(U.cylGeo(0.1, 0.11, 0.05, 14), M('#2b2f36'), 0, 0.025, 0, g);
                mesh(U.cylGeo(0.012, 0.012, 0.06, 6), M('#c9ced6'), 0.085, 0.08, 0, g).rotation.z = Math.PI / 2;
            },
            whisky() {
                tall(0.08, 0.045, [[0.7, '#b8742a']], {
                    taper: 0.95,
                    fill: 0.8
                });
                mesh(U.roundedBox(0.05, 0.05, 0.05, 0.01), new THREE.MeshToonMaterial({
                    color: '#f2fbff',
                    gradientMap: U.grad,
                    transparent: true,
                    opacity: 0.75
                }), 0, 0.05, 0, food);
            },
            tehmartini() {
                const cone = new THREE.Mesh(new THREE.ConeGeometry(0.075,0.08,16,1,true),new THREE.MeshToonMaterial({
                    color: '#e8f6ff',
                    gradientMap: U.grad,
                    transparent: true,
                    opacity: 0.38,
                    side: THREE.DoubleSide
                }));
                cone.rotation.x = Math.PI;
                cone.position.y = 0.15;
                g.add(cone);
                mesh(U.cylGeo(0.005, 0.005, 0.1, 5), clearM(), 0, 0.06, 0, g);
                mesh(U.cylGeo(0.04, 0.04, 0.006, 12), clearM(), 0, 0.005, 0, g);
                const l = mesh(new THREE.ConeGeometry(0.066,0.06,16), M('#c98a4a'), 0, 0.155, 0, food);
                l.rotation.x = Math.PI;
                mesh(U.cylGeo(0.066, 0.066, 0.006, 16), M('#ead2a8'), 0, 0.186, 0, food);
            },
            lychee() {
                tall(0.18, 0.045, [[1, '#f4efe4']]);
                ice(3, 0.045, 0.12);
                for (let k = 0; k < 3; k++)
                    mesh(new THREE.BoxGeometry(0.03,0.004,0.018), M('#3fa66a'), (k - 1) * 0.02, 0.165, 0.01, food);
                mesh(U.sphereGeo(0.016, 7), M('#fff6ee'), 0.01, 0.05, 0, food);
                straw(0.18, '#3fa66a');
            },
            sirapfizz() {
                tall(0.18, 0.045, [[1, '#f07aa0']]);
                for (let k = 0; k < 8; k++)
                    mesh(U.sphereGeo(0.005, 4), M('#ffd6e4'), Math.cos(k) * 0.02, 0.03 + k * 0.016, Math.sin(k * 1.9) * 0.02, food);
                ice(2, 0.045, 0.13);
                straw(0.18, '#ffffff');
            },
            bandung() {
                tall(0.17, 0.05, [[1, '#f2a7bd']]);
                ice(3, 0.05, 0.12);
            },
            air() {
                const b = new THREE.Mesh(U.cylGeo(0.035, 0.035, 0.18, 12),new THREE.MeshToonMaterial({
                    color: '#d6efff',
                    gradientMap: U.grad,
                    transparent: true,
                    opacity: 0.5
                }));
                b.position.y = 0.09;
                g.add(b);
                mesh(U.cylGeo(0.02, 0.035, 0.04, 12), clearM(), 0, 0.2, 0, g);
                mesh(U.cylGeo(0.016, 0.016, 0.02, 10), M('#3d7fd1'), 0, 0.228, 0, g);
                mesh(U.cylGeo(0.036, 0.036, 0.05, 12), M('#3d7fd1'), 0, 0.1, 0, food);
            },
            kopio() {
                kopiCup('#2a1a10');
            },
            kopic() {
                tall(0.16, 0.05, [[1, '#9a6a40']]);
                ice(3, 0.05, 0.11);
            },
            tehc() {
                tall(0.18, 0.05, [[0.28, '#6b3a14'], [0.3, '#f4ead6'], [0.42, '#c27a3a']]);
                ice(2, 0.05, 0.15);
            },
            // Teh C special: gula melaka, evaporated milk, tea
            kopiais() {
                tall(0.16, 0.05, [[1, '#9a6a40']]);
                ice(3, 0.05, 0.11);
            },
            pepsi() {
                mesh(U.cylGeo(0.055, 0.045, 0.19, 14), M('#ffffff'), 0, 0.095, 0, g);
                mesh(U.cylGeo(0.0555, 0.05, 0.06, 14), M('#1f4fa8'), 0, 0.12, 0, g);
                mesh(U.cylGeo(0.0555, 0.055, 0.015, 14), M('#e0302a'), 0, 0.1, 0, g);
                lid(0.055, 0.19, '#ffffff');
                straw(0.19, '#e0302a');
                mesh(U.cylGeo(0.04, 0.04, 0.002, 4), M('#3a2416'), 0, 0.001, 0, food);
            },
            // bubble tea (TeaLuv): brown sugar "tiger" stripes down the side, chewy pearls at the bottom
            bsboba() {
                brandCup([[0.22, '#4a2a14'], [0.78, '#efe0c4']], {
                    wide: true,
                    lidCol: '#5f259f'
                });
                for (let k = 0; k < 5; k++) {
                    const sx = mesh(new THREE.BoxGeometry(0.008,0.12,0.006), M('#8a4a1c'), Math.cos(k * 1.25) * 0.047, 0.11, Math.sin(k * 1.25) * 0.047, food);
                    sx.rotation.set(0, -k * 1.25, 0.2);
                }
                pearls(14, 0.045);
            },
            tehboba() {
                brandCup([[0.2, '#2c1a10'], [0.8, '#c98a4a']], {
                    wide: true,
                    lidCol: '#5f259f'
                });
                pearls(12, 0.045);
            },
            matcha() {
                brandCup([[0.55, '#f4f1ea'], [0.45, '#7fae5a']], {
                    lidCol: '#5f259f'
                });
            },
            mango() {
                brandCup([[1, '#ffb43a']], {
                    dome: true,
                    straw: '#ffffff'
                });
            },
            // Boostz juice bar: thick smoothies in a big cup with a domed lid
            mmagic() {
                brandCup([[1, '#ffa42a']], {
                    dome: true,
                    band: '#e5007d',
                    straw: '#e5007d',
                    wide: true
                });
            },
            berry() {
                brandCup([[1, '#b8306a']], {
                    dome: true,
                    band: '#e5007d',
                    straw: '#e5007d',
                    wide: true
                });
            },
            green() {
                brandCup([[1, '#8fbf4a']], {
                    dome: true,
                    band: '#e5007d',
                    straw: '#e5007d',
                    wide: true
                });
            },
            banana() {
                brandCup([[1, '#f2df9a']], {
                    dome: true,
                    band: '#e5007d',
                    straw: '#e5007d',
                    wide: true
                });
            },
            // ChaGii (Chinese tea house style): tall clear cup, milky tea, sealed top, a burgundy brand band
            jasmine() {
                brandCup([[1, '#e9d3a0']], {
                    band: '#7a1f2b',
                    lidCol: '#f6efe2',
                    straw: '#7a1f2b'
                });
            },
            oolong() {
                brandCup([[1, '#c48f5a']], {
                    band: '#7a1f2b',
                    lidCol: '#f6efe2',
                    straw: '#7a1f2b'
                });
            },
            peach() {
                brandCup([[1, '#ee8a5a']], {
                    band: '#7a1f2b',
                    lidCol: '#f6efe2',
                    straw: '#7a1f2b'
                });
                ice(3, 0.045, 0.16);
            },
            puer() {
                brandCup([[1, '#7e5236']], {
                    band: '#7a1f2b',
                    lidCol: '#f6efe2',
                    straw: '#7a1f2b'
                });
            },
            pot() {
                mesh(U.sphereGeo(0.08, 12), M('#e8dcc0'), 0, 0.08, 0, g).scale.y = 0.85;
                mesh(U.cylGeo(0.012, 0.018, 0.08, 6), M('#e8dcc0'), 0.09, 0.1, 0, g).rotation.z = -0.8;
                mesh(U.sphereGeo(0.02, 6), M('#8a5a35'), 0, 0.15, 0, g);
                for (const x of [0.12, -0.12]) {
                    mesh(U.cylGeo(0.026, 0.02, 0.035, 10), M('#e8dcc0'), x, 0.018, 0.07, g);
                    mesh(U.cylGeo(0.022, 0.022, 0.004, 10), M('#b8742a'), x, 0.034, 0.07, food);
                }
            },
        };
        // desserts that are eaten with a spoon
        const DESSERTS = {
            milomek() {
                mesh(U.cylGeo(0.055, 0.042, 0.11, 14), M('#ffffff'), 0, 0.055, 0, g);
                mesh(U.cylGeo(0.056, 0.05, 0.03, 14), M('#2f7d4f'), 0, 0.07, 0, g);
                const s2 = mesh(U.sphereGeo(0.05, 10), M('#f4ead6'), 0, 0.12, 0, food);
                s2.scale.y = 0.8;
                for (let k = 0; k < 6; k++)
                    mesh(U.sphereGeo(0.009, 4), M('#6b4026'), Math.cos(k) * 0.03, 0.15, Math.sin(k * 1.3) * 0.03, food);
                mesh(U.cylGeo(0.004, 0.004, 0.14, 4), M('#e0473a'), 0.02, 0.17, 0, food).rotation.z = 0.4;
            },
        };
        if (DRINKS[id])
            DRINKS[id]();
        else if (DESSERTS[id])
            DESSERTS[id]();
        const SPECIAL = {
            tapauair() {
                const bag = mesh(U.sphereGeo(0.07, 10), new THREE.MeshToonMaterial({
                    color: '#d6efff',
                    gradientMap: U.grad,
                    transparent: true,
                    opacity: 0.55
                }), 0, 0.08, 0, food);
                bag.scale.set(1, 1.35, 1);
                mesh(U.sphereGeo(0.062, 10), M('#b0561c'), 0, 0.065, 0, food).scale.set(1, 1.1, 1);
                mesh(U.cylGeo(0.012, 0.03, 0.05, 8), new THREE.MeshToonMaterial({
                    color: '#d6efff',
                    gradientMap: U.grad,
                    transparent: true,
                    opacity: 0.6
                }), 0, 0.18, 0, food);
                mesh(U.cylGeo(0.005, 0.005, 0.2, 5), M('#e0473a'), 0.008, 0.2, 0, food).rotation.z = 0.15;
                mesh(new THREE.TorusGeometry(0.02,0.005,4,10), M('#e0a83a'), 0, 0.17, 0, food).rotation.x = Math.PI / 2;
            },
            nlbungkus() {
                leaf(0.26, 0.22);
                const w = mesh(new THREE.ConeGeometry(0.1,0.1,4), M('#3f8a3a'), 0, 0.08, 0, food);
                w.rotation.y = Math.PI / 4;
                mesh(new THREE.BoxGeometry(0.15,0.004,0.02), M('#f4ead6'), 0, 0.07, 0.072, food);
            },
            tapau() {
                const bag = mesh(U.sphereGeo(0.09, 10), new THREE.MeshToonMaterial({
                    color: '#f2a0b5',
                    gradientMap: U.grad,
                    transparent: true,
                    opacity: 0.8
                }), 0, 0.09, 0, food);
                bag.scale.set(1, 1.1, 0.8);
                mesh(U.roundedBox(0.11, 0.06, 0.08, 0.01), M('#fffaf0'), 0, 0.08, 0, food);
                for (const s2 of [-1, 1]) {
                    const h = mesh(new THREE.TorusGeometry(0.03,0.008,5,10,Math.PI), new THREE.MeshToonMaterial({
                        color: '#f2a0b5',
                        gradientMap: U.grad,
                        transparent: true,
                        opacity: 0.85
                    }), s2 * 0.035, 0.19, 0, food);
                }
            },
            toast() {
                plate(0.16);
                for (let k = 0; k < 2; k++) {
                    const t = mesh(U.roundedBox(0.11, 0.025, 0.11, 0.01), M('#d9a35a'), -0.04 + k * 0.08, 0.04 + k * 0.02, -0.01 + k * 0.02, food);
                    t.rotation.y = k * 0.5;
                    mesh(new THREE.BoxGeometry(0.09,0.006,0.09), M('#7a9a2a'), -0.04 + k * 0.08, 0.055 + k * 0.02, -0.01 + k * 0.02, food).rotation.y = k * 0.5;
                }
            },
            telurmata() {
                plate();
                rice(-0.04);
                egg(0.06, 0.02);
            },
            nasigorengk() {
                plate();
                const r = mesh(U.sphereGeo(0.09, 10), M('#d9963a'), -0.01, 0.04, 0, food);
                r.scale.y = 0.55;
                chunks(6, '#3f8a3a', 0.015, 0.06, -0.01, 0);
                egg(0.07, 0.05);
                mesh(new THREE.BoxGeometry(0.04,0.01,0.015), M('#c8302a'), -0.07, 0.07, -0.02, food);
            },
            ayammerah() {
                plate();
                rice(-0.05);
                chunks(3, '#c8302a', 0.04, 0.04, 0.06, 0.01);
            },
            ayamkicap() {
                plate();
                rice(-0.05);
                chunks(3, '#5a3018', 0.038, 0.04, 0.06, 0.0);
                chunks(3, '#e8c48a', 0.02, 0.05, 0.05, 0.05);
            },
            rendang() {
                plate();
                rice(-0.05);
                chunks(5, '#6b2a14', 0.032, 0.05, 0.06, 0.0);
                mesh(U.cylGeo(0.06, 0.06, 0.008, 10), M('#8a4a1e'), 0.06, 0.034, 0, food);
            },
            sambalsotong() {
                plate();
                rice(-0.05);
                for (let k = 0; k < 5; k++) {
                    const r = mesh(new THREE.TorusGeometry(0.022,0.009,5,10), M('#e85a3a'), 0.05 + Math.cos(k) * 0.03, 0.045, Math.sin(k * 1.7) * 0.04, food);
                    r.rotation.x = Math.PI / 2;
                }
            },
            asampedas() {
                soup('#d9502a');
                const f = mesh(U.sphereGeo(0.05, 8), M('#c9a07a'), 0, 0.11, 0, food);
                f.scale.set(1.8, 0.5, 0.7);
                mesh(new THREE.ConeGeometry(0.03,0.05,4), M('#c9a07a'), 0.1, 0.11, 0, food).rotation.z = Math.PI / 2;
            },
            supayam() {
                soup('#e8d49a');
                chunks(3, '#e8c48a', 0.025, 0.05, 0, 0);
                chunks(2, '#c98a4a', 0.03, 0.04, -0.02, 0.02);
                mesh(new THREE.BoxGeometry(0.05,0.01,0.02), M('#3f8a3a'), 0.03, 0.12, -0.03, food);
            },
            meeudang() {
                soup('#e0603a');
                for (let k = 0; k < 8; k++) {
                    const n = mesh(U.cylGeo(0.005, 0.005, 0.14, 4), M('#f2c14e'), Math.cos(k) * 0.03, 0.11, Math.sin(k * 1.7) * 0.03, food);
                    n.rotation.set(Math.PI / 2, k * 0.6, 0);
                }
                for (let k = 0; k < 2; k++) {
                    const p = mesh(new THREE.TorusGeometry(0.028,0.012,5,8,Math.PI * 1.4), M('#f07a5a'), -0.04 + k * 0.08, 0.125, 0.02, food);
                    p.rotation.x = Math.PI / 2;
                }
                egg(0, -0.05).position.y = 0.12;
            },
            cucur() {
                plate();
                for (let k = 0; k < 5; k++) {
                    const c = mesh(U.sphereGeo(0.04, 7), M('#d9a35a'), -0.05 + (k % 3) * 0.045, 0.045, -0.03 + Math.floor(k / 3) * 0.06, food);
                    c.scale.y = 0.6;
                    mesh(new THREE.TorusGeometry(0.012,0.005,4,6,Math.PI), M('#f07a5a'), -0.05 + (k % 3) * 0.045, 0.065, -0.03 + Math.floor(k / 3) * 0.06, food);
                }
                mesh(U.cylGeo(0.03, 0.025, 0.02, 10), M('#c8302a'), 0.1, 0.035, 0.06, food);
            },
            pisanggoreng() {
                plate();
                for (let k = 0; k < 4; k++) {
                    const b = mesh(U.sphereGeo(0.035, 7), M(k % 2 ? '#e0a83a' : '#d9963a'), -0.06 + k * 0.04, 0.045, (k % 2) * 0.03, food);
                    b.scale.set(0.8, 0.6, 2.2);
                    b.rotation.y = 0.3 + k * 0.2;
                }
            },
            tauhusumbat() {
                plate();
                for (let k = 0; k < 3; k++) {
                    const t = mesh(new THREE.CylinderGeometry(0.05,0.05,0.05,3), M('#e8c48a'), -0.05 + k * 0.05, 0.05, (k % 2) * 0.04, food);
                    t.rotation.y = k;
                    mesh(new THREE.BoxGeometry(0.04,0.015,0.03), M('#9bd13a'), -0.05 + k * 0.05, 0.08, (k % 2) * 0.04, food);
                }
                mesh(U.cylGeo(0.035, 0.03, 0.02, 10), M('#b8652a'), 0.1, 0.035, -0.05, food);
            },
        };
        // ---------- food, modelled on how each dish is really served (chibi scale, a few dozen parts each) ----------
        const DS = c => new THREE.MeshToonMaterial({
            color: c,
            gradientMap: U.grad,
            side: THREE.DoubleSide
        });
        const TAU = Math.PI * 2;
        // melamine plate with a coloured rim (white rice no longer vanishes into a white plate)
        const dish = (r=0.17, rim='#3fa66a', col) => {
            col = col || '#' + new THREE.Color(rim).lerp(new THREE.Color('#ffffff'), 0.6).getHexString();
            /* pastel melamine, so white rice still shows */
            mesh(U.cylGeo(r, r * 0.78, 0.028, 22), M(col), 0, 0.014, 0, g);
            const t = mesh(new THREE.TorusGeometry(r * 0.97,0.008,5,28), M(rim), 0, 0.03, 0, g);
            t.rotation.x = Math.PI / 2;
            mesh(U.cylGeo(r * 0.92, r * 0.92, 0.003, 22), M('#' + new THREE.Color(rim).lerp(new THREE.Color('#ffffff'), 0.5).getHexString()), 0, 0.03, 0, g);
            return 0.03;
        }
        ;
        // an open bowl you can see into (lower half-sphere, both faces drawn), rim and foot ring; returns the rim height
        const deep = (r=0.12, col='#ffffff', rim='#3d7fd1') => {
            const b = new THREE.Mesh(new THREE.SphereGeometry(r,18,8,0,TAU,Math.PI / 2,Math.PI / 2),DS(col));
            b.position.y = r;
            g.add(b);
            const t = mesh(new THREE.TorusGeometry(r,0.006,5,26), M(rim), 0, r, 0, g);
            t.rotation.x = Math.PI / 2;
            mesh(U.cylGeo(r * 0.45, r * 0.5, 0.014, 16), M(col), 0, 0.007, 0, g);
            return r;
        }
        ;
        const broth = (r, y, col) => mesh(U.cylGeo(r, r, 0.006, 22), M(col), 0, y, 0, food);
        const claypot = (r=0.12) => {
            mesh(U.cylGeo(r, r * 0.8, r * 0.95, 18), M('#5a3420'), 0, r * 0.47, 0, g);
            const t = mesh(new THREE.TorusGeometry(r,0.012,5,22), M('#3a2014'), 0, r * 0.95, 0, g);
            t.rotation.x = Math.PI / 2;
            for (const s of [-1, 1]) {
                const h = mesh(new THREE.TorusGeometry(0.025,0.008,5,10,Math.PI), M('#3a2014'), s * (r + 0.01), r * 0.8, 0, g);
                h.rotation.z = s * Math.PI / 2;
            }
            return r * 0.85;
        }
        ;
        const shade = (hex, k) => {
            const c = new THREE.Color(hex);
            c.multiplyScalar(k);
            return '#' + c.getHexString();
        }
        ;
        const R = (k, s=1) => {
            const x = Math.sin(k * 12.9898 + s * 78.233) * 43758.5453;
            return x - Math.floor(x);
        }
        ;
        // stable pseudo-random per part
        const bananaLeaf = (w=0.3, d=0.26, y=0.032) => {
            const l = mesh(new THREE.BoxGeometry(w,0.006,d), M('#3f8a3a'), 0, y, 0, g);
            l.rotation.y = 0.35;
            const rib = mesh(new THREE.BoxGeometry(w * 0.95,0.008,0.008), M('#7fbf5a'), 0, y + 0.002, 0, g);
            rib.rotation.y = 0.35;
            for (let k = -2; k <= 2; k++) {
                const v = mesh(new THREE.BoxGeometry(0.004,0.007,d * 0.42), M('#5aa64a'), Math.cos(0.35) * k * 0.05, y + 0.002, -Math.sin(0.35) * k * 0.05, g);
                v.rotation.y = 0.35 + 0.5;
            }
            return y + 0.004;
        }
        ;
        const riceMound = (x, z, r=0.075, y=0.03, cone=false, col='#ffffff') => {
            const m = cone ? mesh(new THREE.ConeGeometry(r,r * 1.3,12), M(col), x, y + r * 0.65, z, food) : mesh(U.sphereGeo(r, 12), M(col), x, y + r * 0.2, z, food);
            if (!cone)
                m.scale.y = 0.62;
            for (let k = 0; k < 9; k++) {
                const a = k * 2.4
                  , rr = r * (0.25 + R(k) * 0.55)
                  , gr = mesh(U.sphereGeo(0.009, 4), M('#ffffff'), x + Math.cos(a) * rr, y + (cone ? r * 0.7 * (1 - rr / r) + 0.01 : r * 0.62 * Math.sqrt(1 - (rr / r) ** 2) + 0.004), z + Math.sin(a) * rr, food);
                gr.scale.set(1.6, 0.8, 0.8);
                gr.rotation.y = a;
            }
            return m;
        }
        ;
        const shallots = (x, z, y, n=8, s=0.04) => {
            for (let k = 0; k < n; k++)
                mesh(U.sphereGeo(0.006, 4), M('#b8742a'), x + (R(k, 2) - 0.5) * s, y, z + (R(k, 3) - 0.5) * s, food);
        }
        ;
        const sambal = (x, z, y=0.032, r=0.035) => {
            const s = mesh(U.sphereGeo(r, 10), M('#c8302a'), x, y, z, food);
            s.scale.y = 0.45;
            for (let k = 0; k < 5; k++)
                mesh(U.sphereGeo(0.006, 4), M('#7a1a14'), x + (R(k, 4) - 0.5) * r * 1.2, y + r * 0.35, z + (R(k, 5) - 0.5) * r * 1.2, food);
        }
        ;
        const ikanBilis = (x, z, y=0.034, n=7) => {
            for (let k = 0; k < n; k++) {
                const f = mesh(U.cylGeo(0.005, 0.003, 0.03, 4), M('#d9963a'), x + (R(k, 6) - 0.5) * 0.05, y, z + (R(k, 7) - 0.5) * 0.04, food);
                f.rotation.set(Math.PI / 2, 0, k * 1.3);
            }
        }
        ;
        const peanuts = (x, z, y=0.036, n=7) => {
            for (let k = 0; k < n; k++) {
                const p = mesh(U.sphereGeo(0.008, 5), M('#c98a4a'), x + (R(k, 8) - 0.5) * 0.045, y, z + (R(k, 9) - 0.5) * 0.04, food);
                p.scale.set(1.3, 0.8, 1);
            }
        }
        ;
        const cucumber = (x, z, y=0.034, n=3) => {
            for (let k = 0; k < n; k++) {
                const c = mesh(U.cylGeo(0.022, 0.022, 0.008, 12), M('#2f7d4f'), x + k * 0.018, y + k * 0.004, z + k * 0.006, food);
                c.rotation.set(0.25, 0, 0.1);
                const f = mesh(U.cylGeo(0.018, 0.018, 0.009, 12), M('#d8efc0'), x + k * 0.018, y + k * 0.004, z + k * 0.006, food);
                f.rotation.copy(c.rotation);
            }
        }
        ;
        const halfEgg = (x, z, y=0.034) => {
            const w = mesh(new THREE.SphereGeometry(0.03,10,6,0,TAU,0,Math.PI / 2), M('#fffaf0'), x, y, z, food);
            w.scale.y = 0.9;
            w.rotation.x = Math.PI;
            w.position.y = y + 0.026;
            const yk = mesh(U.cylGeo(0.016, 0.016, 0.004, 10), M('#f2a71b'), x, y + 0.028, z, food);
            return yk;
        }
        ;
        const friedEgg = (x, z, y=0.034, r=0.05) => {
            const w = mesh(U.cylGeo(r, r * 1.05, 0.008, 14), M('#fffaf0'), x, y, z, food);
            w.scale.z = 0.85;
            const fr = mesh(new THREE.TorusGeometry(r * 0.98,0.007,4,18), M('#c98a3a'), x, y + 0.002, z, food);
            fr.rotation.x = Math.PI / 2;
            fr.scale.y = 0.85;
            const yk = mesh(U.sphereGeo(r * 0.38, 10), M('#ffb21a'), x + r * 0.15, y + 0.006, z, food);
            yk.scale.y = 0.55;
            return w;
        }
        ;
        const lime = (x, z, y=0.034) => {
            const l = mesh(new THREE.SphereGeometry(0.022,10,6,0,TAU,0,Math.PI / 2), M('#5aa64a'), x, y, z, food);
            l.rotation.x = -Math.PI / 2;
            l.position.y = y + 0.02;
            mesh(U.cylGeo(0.019, 0.019, 0.003, 10), M('#d8f0a0'), x, y + 0.02, z + 0.001, food).rotation.x = Math.PI / 2;
        }
        ;
        const chiliRings = (x, z, y, n=4, s=0.05) => {
            for (let k = 0; k < n; k++) {
                const c = mesh(new THREE.TorusGeometry(0.008,0.003,4,8), M('#e0302a'), x + (R(k, 10) - 0.5) * s, y, z + (R(k, 11) - 0.5) * s, food);
                c.rotation.x = Math.PI / 2;
            }
        }
        ;
        const springOnion = (x, z, y, n=6, s=0.06) => {
            for (let k = 0; k < n; k++) {
                const c = mesh(U.cylGeo(0.005, 0.005, 0.008, 6), M('#5aa64a'), x + (R(k, 12) - 0.5) * s, y, z + (R(k, 13) - 0.5) * s, food);
                c.rotation.z = k;
            }
        }
        ;
        const greens = (x, z, y, n=6, s=0.07, col='#3f8a3a') => {
            for (let k = 0; k < n; k++) {
                const l = mesh(U.sphereGeo(0.024, 7), M(k % 3 ? col : shade(col, 0.8)), x + (R(k, 14) - 0.5) * s, y + (k % 2) * 0.006, z + (R(k, 15) - 0.5) * s, food);
                l.scale.set(1.6, 0.35, 0.8);
                l.rotation.y = k * 1.1;
            }
        }
        ;
        const sprouts = (x, z, y, n=8, s=0.07) => {
            for (let k = 0; k < n; k++) {
                const b = mesh(U.cylGeo(0.003, 0.003, 0.04, 4), M('#f4f1e2'), x + (R(k, 16) - 0.5) * s, y, z + (R(k, 17) - 0.5) * s, food);
                b.rotation.set(Math.PI / 2, 0, k * 0.8);
            }
        }
        ;
        // curly noodles: little arcs heaped into a mound
        const noodles = (x, z, y, col, n=22, s=0.08, thick=0.0045, h=0.04) => {
            for (let k = 0; k < n; k++) {
                const a = R(k, 18) * TAU
                  , rr = Math.sqrt(R(k, 19)) * s * 0.5
                  , n2 = mesh(new THREE.TorusGeometry(0.02 + R(k, 20) * 0.02,thick,4,10,Math.PI * (0.8 + R(k, 21) * 0.8)), M(k % 4 ? col : shade(col, 0.8)), x + Math.cos(a) * rr, y + (1 - rr / (s * 0.5)) * h * R(k, 22) + 0.006, z + Math.sin(a) * rr, food);
                n2.rotation.set(R(k, 23) * 3, R(k, 24) * 3, R(k, 25) * 3);
            }
        }
        ;
        const prawn = (x, y, z, s=1, rot=0, col='#f0703a') => {
            const p = new THREE.Group();
            p.position.set(x, y, z);
            p.rotation.y = rot;
            p.scale.setScalar(s);
            food.add(p);
            const b = mesh(new THREE.TorusGeometry(0.025,0.011,6,12,Math.PI * 1.25), M(col), 0, 0, 0, p);
            b.rotation.x = Math.PI / 2;
            for (let k = 0; k < 3; k++) {
                const st = mesh(new THREE.TorusGeometry(0.025,0.0115,4,6,0.12), M('#ffffff'), 0, 0.001, 0, p);
                st.rotation.set(Math.PI / 2, 0, 0.6 + k * 0.9);
            }
            const t = mesh(new THREE.ConeGeometry(0.012,0.02,4), M('#e0502a'), 0.025, 0, -0.01, p);
            t.rotation.set(0, 0, -Math.PI / 2);
            return p;
        }
        ;
        // a piece of fried chicken: lumpy crispy coating and a bone end
        const chicken = (x, y, z, s=1, col='#c8742a', rot=0) => {
            const p = new THREE.Group();
            p.position.set(x, y, z);
            p.rotation.y = rot;
            p.scale.setScalar(s);
            food.add(p);
            for (let k = 0; k < 6; k++) {
                const c = mesh(U.sphereGeo(0.024 + R(k, 26) * 0.01, 7), M(k % 2 ? col : shade(col, 0.82)), (R(k, 27) - 0.5) * 0.05, 0.018 + R(k, 28) * 0.012, (k - 2.5) * 0.012, p);
                c.scale.y = 0.75;
            }
            mesh(U.cylGeo(0.007, 0.007, 0.04, 6), M('#f4ead6'), 0, 0.02, -0.055, p).rotation.x = Math.PI / 2;
            mesh(U.sphereGeo(0.011, 6), M('#f4ead6'), 0, 0.02, -0.076, p);
            return p;
        }
        ;
        const chunksOf = (x, z, y, n, col, r=0.022, s=0.07) => {
            for (let k = 0; k < n; k++) {
                const c = mesh(U.roundedBox(r * 1.8, r * 1.3, r * 1.6, r * 0.45), M(k % 3 ? col : shade(col, 0.8)), x + (R(k, 29) - 0.5) * s, y + (k % 2) * 0.008, z + (R(k, 30) - 0.5) * s, food);
                c.rotation.set(R(k, 31), R(k, 32) * 3, R(k, 33));
            }
        }
        ;
        const squidRings = (x, z, y, n=6, col='#f2d0b0', s=0.07) => {
            for (let k = 0; k < n; k++) {
                const r = mesh(new THREE.TorusGeometry(0.016,0.006,5,10), M(col), x + (R(k, 34) - 0.5) * s, y, z + (R(k, 35) - 0.5) * s, food);
                r.rotation.set(Math.PI / 2 + (R(k, 36) - 0.5), 0, 0);
            }
        }
        ;
        const friedEggLike = (x, z) => {
            const e = mesh(U.cylGeo(0.04, 0.04, 0.01, 12), M('#fffaf0'), x, 0.04, z, food);
            mesh(U.sphereGeo(0.016, 6), M('#ffcf3a'), x, 0.048, z, food);
            return e;
        }
        ;
        const pool = (x, z, y, r, col) => {
            const p = mesh(U.cylGeo(r, r, 0.005, 18), M(col), x, y, z, food);
            p.scale.z = 0.8;
            return p;
        }
        ;
        const smallBowl = (x, z, liquid, r=0.035, col='#ffffff') => {
            const b = new THREE.Mesh(new THREE.SphereGeometry(r,12,6,0,TAU,Math.PI / 2,Math.PI / 2),DS(col));
            b.position.set(x, r, z);
            g.add(b);
            mesh(U.cylGeo(r * 0.9, r * 0.9, 0.004, 12), M(liquid), x, r * 0.8, z, food);
        }
        ;
        const fish = (x, z, y, s=1, col='#b8742a') => {
            const f = new THREE.Group();
            f.position.set(x, y, z);
            f.scale.setScalar(s);
            food.add(f);
            const body = mesh(U.sphereGeo(0.05, 10), M(col), 0, 0.012, 0, f);
            body.scale.set(1.9, 0.45, 0.8);
            const tail = mesh(new THREE.ConeGeometry(0.03,0.04,4), M(shade(col, 0.85)), 0.11, 0.012, 0, f);
            tail.rotation.z = Math.PI / 2;
            tail.scale.z = 0.4;
            for (let k = -2; k <= 2; k++) {
                const m2 = mesh(new THREE.BoxGeometry(0.006,0.004,0.06), M('#3a2014'), k * 0.03, 0.035, 0, f);
                m2.rotation.y = 0.5;
            }
            mesh(U.sphereGeo(0.007, 5), M('#f4f1ea'), -0.075, 0.025, 0.02, f);
            return f;
        }
        ;
        const FOODS = {
            nasilemak() {
                dish(0.18, '#3fa66a');
                const y = bananaLeaf(0.3, 0.26);
                riceMound(-0.035, 0, 0.07, y, true);
                shallots(-0.035, 0, y + 0.09, 5, 0.02);
                sambal(0.06, -0.04, y + 0.006);
                ikanBilis(0.06, 0.035, y + 0.006);
                peanuts(0.07, 0.07, y + 0.006, 5);
                cucumber(-0.09, 0.07, y + 0.004);
                halfEgg(0.02, 0.07, y);
            },
            nasi() {
                FOODS.nasilemak();
            },
            nlbungkus() {
                const y = bananaLeaf(0.28, 0.24, 0.006);
                const w = mesh(new THREE.ConeGeometry(0.1,0.11,4), M('#d9c08a'), 0, y + 0.055, 0, food);
                w.rotation.y = Math.PI / 4;
                const lf = mesh(new THREE.ConeGeometry(0.103,0.06,4), M('#3f8a3a'), 0, y + 0.03, 0, food);
                lf.rotation.y = Math.PI / 4;
                const band = mesh(new THREE.TorusGeometry(0.07,0.005,4,4), M('#e0302a'), 0, y + 0.045, 0, food);
                band.rotation.set(Math.PI / 2, 0, Math.PI / 4);
                for (let k = 0; k < 4; k++)
                    mesh(new THREE.BoxGeometry(0.05,0.003,0.006), M('#5a4a3a'), -0.02 + k * 0.01, y + 0.07 - k * 0.01, 0.04 + k * 0.006, food);
            },
            roti() {
                dish(0.17, '#3d7fd1');
                for (let s = 0; s < 2; s++) {
                    const r = mesh(U.cylGeo(0.1 - s * 0.01, 0.1 - s * 0.01, 0.014, 18), M(s ? '#e8b85a' : '#d9a24a'), -0.025 + s * 0.012, 0.04 + s * 0.013, 0.01, food);
                    r.scale.z = 0.9;
                    for (let k = 0; k < 3; k++) {
                        const sw = mesh(new THREE.TorusGeometry(0.025 + k * 0.022,0.004,4,20,Math.PI * 1.5), M('#b8742a'), -0.025 + s * 0.012, 0.048 + s * 0.013, 0.01, food);
                        sw.rotation.set(Math.PI / 2, 0, k * 1.7 + s);
                    }
                }
                smallBowl(0.11, -0.07, '#e8b830');
                smallBowl(0.11, 0.06, '#b8541e');
            },
            rotitelur() {
                dish(0.17, '#3d7fd1');
                for (let k = 0; k < 4; k++) {
                    const x = -0.06 + (k % 2) * 0.075
                      , z = -0.035 + Math.floor(k / 2) * 0.075
                      , p = mesh(U.roundedBox(0.068, 0.028, 0.068, 0.01), M('#d9a24a'), x, 0.046, z, food);
                    p.rotation.y = 0.05 * k;
                    mesh(new THREE.BoxGeometry(0.07,0.008,0.07), M('#f2c14e'), x, 0.046, z, food);
                    mesh(U.sphereGeo(0.006, 4), M('#5aa64a'), x + 0.01, 0.062, z, food);
                }
                smallBowl(0.12, -0.06, '#e8b830');
                smallBowl(0.12, 0.07, '#b8541e');
            },
            rotitisu() {
                dish(0.17, '#3d7fd1');
                const c = mesh(new THREE.ConeGeometry(0.075,0.3,14,1,true), DS('#e8b85a'), -0.01, 0.18, 0, food);
                for (let k = 0; k < 14; k++) {
                    const a = k * 0.9
                      , h = 0.06 + R(k, 40) * 0.2;
                    mesh(U.sphereGeo(0.006, 4), M('#fff6e0'), -0.01 + Math.cos(a) * 0.075 * (1 - h / 0.33), 0.03 + h, Math.sin(a) * 0.075 * (1 - h / 0.33), food);
                }
                const d = mesh(new THREE.TorusGeometry(0.06,0.007,4,18,Math.PI), M('#fff2c8'), -0.01, 0.12, 0.02, food);
                d.rotation.x = 1.1;
                smallBowl(0.12, 0.08, '#f4ead6');
            },
            tosai() {
                dish(0.19, '#3d7fd1');
                const r = mesh(U.cylGeo(0.028, 0.028, 0.3, 12), M('#d9a24a'), -0.02, 0.06, 0.02, food);
                r.rotation.set(0, 0.35, Math.PI / 2);
                const tip = mesh(new THREE.ConeGeometry(0.03,0.04,12), M('#c98a3a'), 0.12, 0.06, -0.03, food);
                tip.rotation.set(0, 0.35, -Math.PI / 2);
                for (const [x,c] of [[-0.09, '#f4f1ea'], [-0.02, '#d9302a'], [0.05, '#5aa64a']])
                    smallBowl(x, -0.1, c, 0.026, '#c9ced6');
                smallBowl(0.11, 0.08, '#d9702a', 0.04, '#c9ced6');
            },
            murtabak() {
                dish(0.18, '#3d7fd1');
                for (let k = 0; k < 6; k++) {
                    const x = -0.08 + (k % 3) * 0.06
                      , z = -0.03 + Math.floor(k / 3) * 0.06;
                    mesh(U.roundedBox(0.055, 0.04, 0.055, 0.008), M('#d9a24a'), x, 0.05, z, food);
                    mesh(new THREE.BoxGeometry(0.057,0.016,0.057), M('#8a5a35'), x, 0.05, z, food);
                    mesh(U.sphereGeo(0.005, 4), M('#5aa64a'), x + 0.01, 0.052, z + 0.029, food);
                }
                const b = smallBowl(0.11, 0.08, '#b8541e');
                for (let k = 0; k < 4; k++) {
                    const o = mesh(new THREE.TorusGeometry(0.014,0.004,4,10), M('#c25a8a'), 0.11 + (k % 2) * 0.02 - 0.01, 0.035, -0.07 + Math.floor(k / 2) * 0.02, food);
                    o.rotation.x = Math.PI / 2;
                }
            },
            maggi() {
                dish(0.17, '#e0473a');
                noodles(0, 0, 0.03, '#d9822a', 26, 0.17, 0.005, 0.05);
                greens(-0.06, 0.05, 0.05, 4, 0.05, '#4f9a3a');
                friedEgg(0.03, -0.02, 0.085, 0.045);
                lime(0.11, 0.05);
                for (let k = 0; k < 2; k++) {
                    const t = mesh(U.cylGeo(0.016, 0.016, 0.006, 10), M('#e0473a'), -0.05 + k * 0.03, 0.07, -0.05, food);
                    t.rotation.x = 0.4;
                }
            },
            meegoreng() {
                dish(0.17, '#e0473a');
                noodles(0, 0, 0.03, '#e0932a', 26, 0.17, 0.005, 0.05);
                for (let k = 0; k < 3; k++)
                    mesh(U.roundedBox(0.022, 0.018, 0.022, 0.004), M('#e8c48a'), -0.05 + k * 0.035, 0.07, 0.04 - k * 0.02, food);
                sprouts(0, -0.03, 0.075, 6);
                prawn(0.04, 0.075, 0.03, 0.9, 1);
                lime(0.11, -0.06);
                chiliRings(-0.03, 0, 0.08, 3);
            },
            // nasi kandar: rice flooded with mixed curries (banjir), the chosen lauk and cucumber
            kandar(lauk) {
                dish(0.19, '#e6b422');
                riceMound(-0.03, 0, 0.08, 0.03);
                pool(0.0, 0.01, 0.034, 0.13, '#c86a2a');
                pool(-0.05, -0.04, 0.036, 0.06, '#8a4a1e');
                pool(0.05, 0.05, 0.036, 0.05, '#e0a83a');
                cucumber(-0.12, 0.07, 0.035, 2);
                lauk();
            },
            kandarayam() {
                FOODS.kandar( () => {
                    chicken(0.06, 0.035, -0.02, 1.1, '#b8541e', 0.6);
                }
                );
            },
            kandardaging() {
                FOODS.kandar( () => {
                    chunksOf(0.06, -0.01, 0.045, 5, '#5a2414', 0.02, 0.06);
                }
                );
            },
            kandarsotong() {
                FOODS.kandar( () => {
                    squidRings(0.06, -0.01, 0.045, 6, '#e05a2a');
                    for (let k = 0; k < 4; k++) {
                        const t = mesh(U.cylGeo(0.004, 0.002, 0.04, 4), M('#e05a2a'), 0.08 + k * 0.008, 0.045, 0.03, food);
                        t.rotation.set(1.3, 0, k * 0.4 - 0.6);
                    }
                }
                );
            },
            kandarikan() {
                FOODS.kandar( () => {
                    fish(0.05, -0.01, 0.04, 0.8, '#a8642a');
                }
                );
            },
            kandarsayur() {
                FOODS.kandar( () => {
                    greens(0.07, -0.03, 0.045, 5, 0.06);
                    friedEgg(0.05, 0.04, 0.045, 0.04);
                }
                );
            },
            nkayam() {
                FOODS.kandarayam();
            },
            nksotong() {
                FOODS.kandar( () => {
                    squidRings(0.06, -0.03, 0.045, 5, '#e05a2a');
                    halfEgg(0.07, 0.04, 0.04);
                }
                );
            },
            nkkambing() {
                FOODS.kandar( () => {
                    pool(0.06, -0.01, 0.038, 0.06, '#7a3a14');
                    chunksOf(0.06, -0.01, 0.048, 4, '#6b3a1e', 0.022, 0.05);
                    chunksOf(0.07, 0.04, 0.045, 2, '#e8c48a', 0.018, 0.03);
                }
                );
            },
            kuahcampur() {
                dish(0.18, '#e6b422');
                riceMound(-0.02, 0, 0.085, 0.03);
                pool(0.02, 0.01, 0.034, 0.14, '#c86a2a');
                pool(-0.06, 0.05, 0.036, 0.06, '#e8b830');
                pool(0.07, -0.05, 0.036, 0.05, '#8a4a1e');
                greens(0.08, 0.06, 0.04, 2, 0.03);
            },
            satay(meat) {
                dish(0.19, '#3fa66a');
                for (let k = 0; k < 6; k++) {
                    const s = new THREE.Group();
                    s.position.set(-0.04, 0.045, -0.09 + k * 0.032);
                    s.rotation.y = 0.35;
                    food.add(s);
                    mesh(U.cylGeo(0.004, 0.004, 0.27, 5), M('#d9b07a'), 0, 0, 0, s).rotation.z = Math.PI / 2;
                    for (let q = 0; q < 4; q++) {
                        const c = mesh(U.roundedBox(0.03, 0.022, 0.024, 0.008), M(q % 2 ? meat : shade(meat, 0.78)), -0.075 + q * 0.03, 0.004, 0, s);
                        c.rotation.x = q * 0.4;
                        mesh(new THREE.BoxGeometry(0.012,0.003,0.02), M('#2c1a10'), -0.07 + q * 0.03, 0.017, 0, s);
                    }
                }
                smallBowl(0.11, 0.07, '#b8652a', 0.042);
                for (let k = 0; k < 4; k++)
                    mesh(U.sphereGeo(0.005, 4), M('#7a3a14'), 0.1 + (R(k, 50) - 0.5) * 0.04, 0.038, 0.07 + (R(k, 51) - 0.5) * 0.04, food);
                cucumber(0.1, -0.09, 0.035, 2);
                for (let k = 0; k < 2; k++) {
                    mesh(U.roundedBox(0.035, 0.035, 0.035, 0.006), M('#f4f1e2'), 0.13, 0.05, -0.02 + k * 0.04, food);
                    mesh(new THREE.BoxGeometry(0.037,0.01,0.037), M('#5aa64a'), 0.13, 0.05, -0.02 + k * 0.04, food);
                }
                mesh(new THREE.BoxGeometry(0.03,0.02,0.025), M('#f0e0f0'), 0.08, 0.042, -0.04, food);
            },
            satayayam() {
                FOODS.satay('#b8642a');
            },
            sataydaging() {
                FOODS.satay('#6b2a14');
            },
            wings(n) {
                dish(0.18, '#e0473a');
                for (let k = 0; k < n; k++) {
                    const a = k / n * TAU
                      , x = Math.cos(a) * 0.075
                      , z = Math.sin(a) * 0.065;
                    if (k % 2) {
                        const w = mesh(U.sphereGeo(0.035, 9), M('#a8481a'), x, 0.05, z, food);
                        w.scale.set(1.6, 0.55, 0.9);
                        w.rotation.y = -a;
                        mesh(U.sphereGeo(0.008, 5), M('#e8a050'), x, 0.065, z, food);
                    } else {
                        chicken(x, 0.035, z, 0.8, '#a8481a', a);
                    }
                }
                lime(0.0, 0.0, 0.04);
                smallBowl(0.12, -0.11, '#e0302a', 0.03);
            },
            wings6() {
                FOODS.wings(6);
            },
            wings3() {
                FOODS.wings(3);
            },
            kangkung() {
                dish(0.18, '#3fa66a');
                for (let k = 0; k < 16; k++) {
                    const s = mesh(U.cylGeo(0.005, 0.005, 0.1, 5), M('#7fbf5a'), (R(k, 52) - 0.5) * 0.17, 0.04 + (k % 3) * 0.008, (R(k, 53) - 0.5) * 0.15, food);
                    s.rotation.set(Math.PI / 2, 0, R(k, 54) * 3);
                }
                greens(0, 0, 0.055, 10, 0.16, '#2f7a2a');
                chiliRings(0, 0, 0.07, 5, 0.12);
                pool(0, 0, 0.033, 0.12, '#8a5a35');
            },
            nasihimpit() {
                dish(0.18, '#e6b422');
                for (let k = 0; k < 6; k++) {
                    const x = -0.08 + (k % 3) * 0.05
                      , z = -0.04 + Math.floor(k / 3) * 0.055;
                    mesh(U.roundedBox(0.044, 0.044, 0.044, 0.006), M('#f6f3ea'), x, 0.055, z, food);
                }
                smallBowl(0.1, 0.06, '#b8652a', 0.045);
                cucumber(0.08, -0.08, 0.035, 2);
            },
            ckt() {
                dish(0.18, '#e0473a');
                for (let k = 0; k < 16; k++) {
                    const n = mesh(new THREE.BoxGeometry(0.13,0.006,0.02), M(k % 3 ? '#8a5a2a' : '#6b3a1e'), (R(k, 55) - 0.5) * 0.08, 0.035 + R(k, 56) * 0.03, (R(k, 57) - 0.5) * 0.1, food);
                    n.rotation.set((R(k, 58) - 0.5) * 0.5, R(k, 59) * 3, (R(k, 60) - 0.5) * 0.4);
                }
                sprouts(0, 0, 0.07, 8, 0.1);
                for (let k = 0; k < 5; k++) {
                    const c = mesh(U.cylGeo(0.0035, 0.0035, 0.06, 4), M('#3f8a3a'), (R(k, 61) - 0.5) * 0.1, 0.072, (R(k, 62) - 0.5) * 0.1, food);
                    c.rotation.set(Math.PI / 2, 0, k);
                }
                prawn(0.04, 0.075, -0.02, 0.9, 0.5);
                prawn(-0.04, 0.075, 0.03, 0.9, 2.5);
                for (let k = 0; k < 4; k++)
                    mesh(U.sphereGeo(0.009, 5), M('#7a3a2a'), (R(k, 63) - 0.5) * 0.1, 0.07, (R(k, 64) - 0.5) * 0.1, food);
                for (let k = 0; k < 3; k++)
                    mesh(U.sphereGeo(0.01, 5), M('#f2d060'), (R(k, 65) - 0.5) * 0.1, 0.072, (R(k, 66) - 0.5) * 0.1, food);
            },
            lala() {
                const y = deep(0.13, '#ffffff', '#e0473a');
                broth(0.115, y * 0.75, '#e8c070');
                for (let k = 0; k < 9; k++) {
                    const a = k * 0.7
                      , x = Math.cos(a) * 0.06 * (0.4 + (k % 3) * 0.3)
                      , z = Math.sin(a) * 0.06 * (0.4 + (k % 3) * 0.3);
                    for (const s of [-1, 1]) {
                        const sh = mesh(new THREE.SphereGeometry(0.022,8,5,0,TAU,0,Math.PI / 2), DS(k % 2 ? '#e8dcc0' : '#d9c8a0'), x, y * 0.78, z, food);
                        sh.rotation.set(s * 0.9, a, 0);
                    }
                    mesh(U.sphereGeo(0.009, 5), M('#f2c8a0'), x, y * 0.8, z, food);
                }
                chiliRings(0, 0, y * 0.84, 4, 0.12);
                springOnion(0, 0, y * 0.84, 6, 0.12);
            },
            udang() {
                dish(0.18, '#3d7fd1');
                for (let k = 0; k < 4; k++) {
                    const p = prawn(-0.06 + k * 0.04, 0.05, (k % 2) * 0.03 - 0.01, 1.5, 0.3 + k * 0.2, '#e0602a');
                    for (let q = 0; q < 2; q++)
                        mesh(new THREE.BoxGeometry(0.004,0.003,0.03), M('#3a2014'), (q - 0.5) * 0.02, 0.014, 0, p);
                }
                lime(0.1, 0.08);
                sambal(-0.1, 0.08, 0.034, 0.025);
            },
            abc() {
                const y = deep(0.12, '#ffffff', '#3d7fd1');
                const ice = mesh(U.sphereGeo(0.105, 14), M('#f6f8fa'), 0, y * 0.9, 0, food);
                ice.scale.y = 0.9;
                for (const [c,a] of [['#e0473a', 0], ['#8a4a1e', 2.1], ['#f4ead6', 4.2]]) {
                    const s = mesh(new THREE.TorusGeometry(0.07,0.012,4,14,Math.PI * 0.7), M(c), 0, y * 0.9 + 0.06, 0, food);
                    s.rotation.set(Math.PI / 2 - 0.5, 0, a);
                }
                for (let k = 0; k < 6; k++)
                    mesh(U.sphereGeo(0.009, 5), M('#ffd34d'), Math.cos(k * 1.1) * 0.05, y * 0.9 + 0.08, Math.sin(k * 1.1) * 0.05, food);
                for (let k = 0; k < 4; k++)
                    mesh(U.roundedBox(0.018, 0.018, 0.018, 0.004), M(k % 2 ? '#3fa66a' : '#c8302a'), Math.cos(k * 1.6 + 0.5) * 0.04, y * 0.9 + 0.09, Math.sin(k * 1.6 + 0.5) * 0.04, food);
                peanuts(0, 0, y * 0.9 + 0.1, 5);
            },
            cendol() {
                const y = deep(0.12, '#ffffff', '#3fa66a');
                broth(0.11, y * 0.8, '#f4ead6');
                const ice = mesh(U.sphereGeo(0.07, 12), M('#f6f8fa'), 0, y * 0.85, 0, food);
                ice.scale.y = 0.7;
                for (let k = 0; k < 12; k++) {
                    const c = mesh(new THREE.TorusGeometry(0.02,0.005,4,8,Math.PI), M('#4fae4a'), Math.cos(k * 0.6) * 0.08 * (0.5 + (k % 2) * 0.4), y * 0.83, Math.sin(k * 0.6) * 0.08 * (0.5 + (k % 2) * 0.4), food);
                    c.rotation.set(Math.PI / 2, 0, k);
                }
                for (let k = 0; k < 6; k++)
                    mesh(U.sphereGeo(0.008, 5), M('#7a2a1e'), Math.cos(k * 1.3) * 0.04, y * 0.85 + 0.04, Math.sin(k * 1.3) * 0.04, food);
                const d = mesh(new THREE.TorusGeometry(0.04,0.008,4,14), M('#6b3a1e'), 0, y * 0.85 + 0.045, 0, food);
                d.rotation.x = Math.PI / 2;
                const du = mesh(U.sphereGeo(0.025, 7), M('#f2d060'), 0.02, y * 0.85 + 0.05, -0.02, food);
                du.scale.set(1.3, 0.8, 1);
            },
            kaya() {
                dish(0.16, '#3d7fd1');
                for (let k = 0; k < 2; k++) {
                    const s = new THREE.Group();
                    s.position.set(-0.04 + k * 0.08, 0.04 + k * 0.012, -0.01 + k * 0.03);
                    s.rotation.y = k * 0.6 - 0.3;
                    food.add(s);
                    const tri = (y, col, h) => {
                        const t = mesh(new THREE.CylinderGeometry(0.075,0.075,h,3), M(col), 0, y, 0, s);
                        t.rotation.y = Math.PI / 6;
                    }
                    ;
                    tri(0, '#e8c48a', 0.014);
                    tri(0.012, '#7a9a2a', 0.008);
                    tri(0.016, '#fff2a8', 0.004);
                    tri(0.026, '#e8c48a', 0.014);
                    const cr = mesh(new THREE.TorusGeometry(0.075,0.004,3,3), M('#a86a2a'), 0, 0.034, 0, s);
                    cr.rotation.set(Math.PI / 2, 0, Math.PI / 6);
                }
            },
            telur() {
                dish(0.13, '#3d7fd1');
                mesh(U.cylGeo(0.08, 0.07, 0.03, 16), M('#dfe9f6'), 0, 0.045, 0, g);
                for (let k = 0; k < 2; k++) {
                    const w = mesh(U.cylGeo(0.035, 0.035, 0.006, 12), M('#f6f1e0'), -0.02 + k * 0.04, 0.062, (k - 0.5) * 0.02, food);
                    w.scale.z = 0.8;
                    const yk = mesh(U.sphereGeo(0.017, 8), M('#ffb21a'), -0.02 + k * 0.04, 0.066, (k - 0.5) * 0.02, food);
                    yk.scale.y = 0.6;
                }
                for (let k = 0; k < 4; k++)
                    mesh(U.sphereGeo(0.008, 4), M('#2c1a10'), (R(k, 70) - 0.5) * 0.08, 0.063, (R(k, 71) - 0.5) * 0.06, food);
                for (let k = 0; k < 8; k++)
                    mesh(U.sphereGeo(0.002, 3), M('#2c2620'), (R(k, 72) - 0.5) * 0.06, 0.068, (R(k, 73) - 0.5) * 0.05, food);
            },
            hailam() {
                const y = deep(0.13, '#ffffff', '#e6b422');
                broth(0.12, y * 0.76, '#5a3a24');
                noodles(0, 0, y * 0.76, '#f2c14e', 22, 0.17, 0.006, 0.03);
                greens(0.04, 0.04, y * 0.82, 3, 0.04, '#3f8a3a');
                prawn(-0.04, y * 0.84, 0.02, 1);
                for (let k = 0; k < 3; k++)
                    mesh(U.cylGeo(0.016, 0.016, 0.005, 10), M('#f4ead6'), 0.02 + k * 0.02, y * 0.84, -0.04, food);
            },
            telurdadar() {
                dish(0.16, '#e6b422');
                const o = mesh(new THREE.SphereGeometry(0.09,16,6,0,Math.PI), M('#f2c14e'), 0, 0.03, 0, food);
                o.rotation.x = -Math.PI / 2;
                o.scale.set(1, 1, 0.3);
                for (let k = 0; k < 8; k++)
                    mesh(U.sphereGeo(0.012, 5), M('#c8862a'), (R(k, 74) - 0.5) * 0.14, 0.05 + R(k, 75) * 0.01, (R(k, 76) - 0.5) * 0.07, food).scale.y = 0.3;
                chiliRings(0, 0, 0.058, 3, 0.1);
                springOnion(0, 0, 0.058, 5, 0.1);
            },
            bkt(dry) {
                const y = claypot(0.12);
                if (!dry)
                    broth(0.11, y, '#4a2a18');
                else {
                    const s = mesh(U.sphereGeo(0.105, 12), M('#3a1e10'), 0, y - 0.01, 0, food);
                    s.scale.y = 0.3;
                }
                for (let k = 0; k < 4; k++) {
                    const a = k * 1.6
                      , x = Math.cos(a) * 0.05
                      , z = Math.sin(a) * 0.05
                      , rb = mesh(U.roundedBox(0.04, 0.022, 0.03, 0.008), M(dry ? '#5a2a14' : '#8a5a35'), x, y + 0.012, z, food);
                    rb.rotation.y = a;
                    mesh(U.cylGeo(0.006, 0.006, 0.05, 5), M('#f4ead6'), x, y + 0.025, z, food).rotation.set(Math.PI / 2, 0, a);
                }
                if (dry) {
                    for (let k = 0; k < 5; k++) {
                        const c = mesh(U.cylGeo(0.006, 0.003, 0.04, 5), M('#a01a10'), (R(k, 77) - 0.5) * 0.12, y + 0.025, (R(k, 78) - 0.5) * 0.12, food);
                        c.rotation.set(Math.PI / 2, 0, k);
                    }
                    for (let k = 0; k < 3; k++) {
                        const ok = mesh(new THREE.CylinderGeometry(0.01,0.006,0.05,5), M('#3f8a3a'), (R(k, 79) - 0.5) * 0.1, y + 0.02, (R(k, 80) - 0.5) * 0.1, food);
                        ok.rotation.set(Math.PI / 2, 0, k * 1.2);
                    }
                } else {
                    for (let k = 0; k < 3; k++)
                        mesh(U.roundedBox(0.03, 0.03, 0.03, 0.008), M('#e0a83a'), -0.04 + k * 0.04, y + 0.012, 0.06 - k * 0.03, food);
                    for (let k = 0; k < 3; k++) {
                        const m2 = mesh(new THREE.SphereGeometry(0.02,8,4,0,TAU,0,Math.PI / 2), M('#5a3a24'), 0.05 - k * 0.03, y + 0.008, -0.06 + k * 0.02, food);
                        m2.scale.y = 0.6;
                    }
                    greens(-0.05, -0.04, y + 0.015, 2, 0.03, '#7fbf5a');
                }
                for (let k = 0; k < 4; k++)
                    mesh(U.sphereGeo(0.008, 5), M('#f4f1e2'), (R(k, 81) - 0.5) * 0.12, y + 0.02, (R(k, 82) - 0.5) * 0.12, food);
            },
            drybkt() {
                FOODS.bkt(true);
            },
            yauchar() {
                dish(0.17, '#e6b422');
                for (let k = 0; k < 2; k++) {
                    const p = new THREE.Group();
                    p.position.set(0, 0.05 + k * 0.03, -0.03 + k * 0.05);
                    p.rotation.y = 0.3 - k * 0.5;
                    food.add(p);
                    for (const s of [-1, 1]) {
                        const st = mesh(U.roundedBox(0.22, 0.032, 0.032, 0.014), M(k ? '#d9963a' : '#c8862a'), 0, 0, s * 0.016, p);
                        for (let q = 0; q < 5; q++)
                            mesh(U.sphereGeo(0.008, 4), M('#e8b05a'), -0.08 + q * 0.04, 0.014, s * 0.016, p);
                    }
                }
                smallBowl(0.11, 0.08, '#d9a24a', 0.03);
            },
            rice() {
                const y = deep(0.09, '#cfe0f4', '#3d7fd1');
                riceMound(0, 0, 0.08, y * 0.7, false);
                shallots(0, 0, y * 0.7 + 0.045, 10, 0.07);
                mesh(U.cylGeo(0.004, 0.004, 0.2, 5), M('#2c2620'), 0.05, y + 0.02, 0.05, g).rotation.set(0.3, 0, 1.2);
            },
            lapis() {
                const y = bananaLeaf(0.26, 0.2, 0.006);
                for (let k = 0; k < 3; k++) {
                    const s = new THREE.Group();
                    s.position.set(-0.07 + k * 0.07, y, (k % 2) * 0.03);
                    s.rotation.y = k * 0.3;
                    food.add(s);
                    for (let l = 0; l < 7; l++)
                        mesh(new THREE.BoxGeometry(0.05,0.008,0.035), M(l % 2 ? '#f6f1ea' : ['#e0473a', '#f07aa0', '#c8302a'][k]), 0, 0.004 + l * 0.008, 0, s);
                }
            },
            onde() {
                const y = bananaLeaf(0.24, 0.2, 0.006);
                for (let k = 0; k < 5; k++) {
                    const x = -0.06 + (k % 3) * 0.05
                      , z = -0.025 + Math.floor(k / 3) * 0.05;
                    mesh(U.sphereGeo(0.024, 10), M('#5aa64a'), x + (k > 2 ? 0.025 : 0), y + 0.024, z, food);
                    for (let q = 0; q < 6; q++) {
                        const c = mesh(new THREE.BoxGeometry(0.012,0.003,0.003), M('#fffdf2'), x + (k > 2 ? 0.025 : 0) + Math.cos(q) * 0.018, y + 0.03 + Math.sin(q * 2) * 0.012, z + Math.sin(q) * 0.018, food);
                        c.rotation.set(q, q * 2, 0);
                    }
                }
            },
            serimuka() {
                const y = bananaLeaf(0.26, 0.2, 0.006);
                for (let k = 0; k < 3; k++) {
                    const x = -0.07 + k * 0.07;
                    mesh(U.roundedBox(0.055, 0.03, 0.055, 0.006), M('#f4f1e8'), x, y + 0.015, 0, food);
                    for (let q = 0; q < 4; q++)
                        mesh(U.sphereGeo(0.006, 4), M('#ffffff'), x + (q % 2 - 0.5) * 0.03, y + 0.031, (Math.floor(q / 2) - 0.5) * 0.03, food);
                    mesh(U.roundedBox(0.055, 0.026, 0.055, 0.006), M('#7fc45a'), x, y + 0.043, 0, food);
                }
            },
            karipap() {
                dish(0.15, '#e6b422');
                for (let k = 0; k < 3; k++) {
                    const x = -0.05 + k * 0.05
                      , z = (k % 2) * 0.04 - 0.02
                      , c = mesh(new THREE.SphereGeometry(0.04,12,6,0,Math.PI), M('#e0a83a'), x, 0.032, z, food);
                    c.rotation.set(-Math.PI / 2, 0, 0);
                    c.scale.set(1, 1, 0.75);
                    c.rotation.y = k;
                    for (let q = 0; q < 7; q++) {
                        const sp = mesh(new THREE.TorusGeometry(0.006,0.003,4,6), M('#c8862a'), x + Math.cos(q * 0.45 + k) * 0.04, 0.034, z + Math.sin(q * 0.45 + k) * 0.04 * 0.75 * (q % 2 ? 1 : 1), food);
                        sp.rotation.y = q;
                    }
                }
            },
            // fast food (MCB / KTC)
            burger(dbl) {
                dish(0.15, '#e0302a', '#f4ead6');
                const b = (y, h, r, c) => mesh(U.cylGeo(r, r, h, 16), M(c), 0, y, 0, food);
                b(0.045, 0.025, 0.082, '#d9963a');
                b(0.064, 0.022, 0.085, '#5a3018');
                const ch = mesh(new THREE.BoxGeometry(0.14,0.006,0.14), M('#ffc22a'), 0, 0.078, 0, food);
                ch.rotation.y = 0.4;
                b(0.085, 0.01, 0.09, '#7fbf3a');
                for (let k = 0; k < 3; k++)
                    mesh(U.cylGeo(0.022, 0.022, 0.006, 10), M('#e0473a'), Math.cos(k * 2.1) * 0.04, 0.093, Math.sin(k * 2.1) * 0.04, food);
                let top = 0.11;
                if (dbl) {
                    b(0.11, 0.022, 0.085, '#5a3018');
                    b(0.126, 0.012, 0.083, '#d9963a');
                    top = 0.145;
                }
                const t = mesh(U.sphereGeo(0.088, 14), M('#d9963a'), 0, top, 0, food);
                t.scale.y = 0.6;
                for (let k = 0; k < 12; k++) {
                    const a = R(k, 83) * TAU
                      , rr = R(k, 84) * 0.06;
                    mesh(U.sphereGeo(0.005, 4), M('#fff6e0'), Math.cos(a) * rr, top + 0.052 * Math.sqrt(1 - (rr / 0.088) ** 2), Math.sin(a) * rr, food).scale.set(1.5, 0.6, 0.8);
                }
            },
            bigmek() {
                FOODS.burger(true);
            },
            pedas() {
                FOODS.burger(false);
                const s = mesh(new THREE.TorusGeometry(0.07,0.006,4,16), M('#e0302a'), 0, 0.09, 0, food);
                s.rotation.x = Math.PI / 2;
            },
            fries(wedge) {
                const box = mesh(new THREE.BoxGeometry(0.1,0.12,0.06), M('#e0302a'), 0, 0.06, 0, g);
                const f = mesh(new THREE.BoxGeometry(0.1,0.012,0.062), M('#ffd34d'), 0, 0.105, 0, g);
                for (let k = 0; k < 14; k++) {
                    const fr = mesh(new THREE.BoxGeometry(wedge ? 0.024 : 0.013,0.11 + R(k, 85) * 0.04,wedge ? 0.018 : 0.013), M(k % 3 ? '#f2c14e' : '#e8a83a'), (R(k, 86) - 0.5) * 0.08, 0.14, (R(k, 87) - 0.5) * 0.04, food);
                    fr.rotation.set((R(k, 88) - 0.5) * 0.4, R(k, 89), (R(k, 90) - 0.5) * 0.5);
                }
                if (wedge) {
                    const c = mesh(U.sphereGeo(0.035, 8), M('#ffc22a'), 0.01, 0.2, 0, food);
                    c.scale.y = 0.4;
                }
            },
            wedges() {
                FOODS.fries(true);
            },
            ayammek() {
                dish(0.16, '#e0302a', '#f4ead6');
                chicken(-0.04, 0.035, 0, 1.1, '#c8742a', 0.4);
                chicken(0.05, 0.035, 0.02, 1.1, '#b8642a', 2);
                chicken(0, 0.06, -0.03, 1, '#d08a3a', 1);
            },
            ayam2() {
                dish(0.16, '#e0302a', '#f4ead6');
                chicken(-0.03, 0.035, 0, 1.15, '#c8742a', 0.4);
                chicken(0.05, 0.035, 0.02, 1.15, '#b8642a', 2);
            },
            coleslaw() {
                mesh(U.cylGeo(0.05, 0.04, 0.06, 14), M('#ffffff'), 0, 0.03, 0, g);
                mesh(U.cylGeo(0.051, 0.05, 0.02, 14), M('#e0302a'), 0, 0.03, 0, g);
                const m2 = mesh(U.sphereGeo(0.048, 10), M('#e8eec0'), 0, 0.06, 0, food);
                m2.scale.y = 0.45;
                for (let k = 0; k < 10; k++) {
                    const s = mesh(new THREE.BoxGeometry(0.02,0.003,0.003), M(k % 3 ? '#9bd13a' : '#f08a3c'), (R(k, 91) - 0.5) * 0.06, 0.075, (R(k, 92) - 0.5) * 0.06, food);
                    s.rotation.y = k;
                }
            },
            sundae() {
                const cup = mesh(U.cylGeo(0.05, 0.035, 0.07, 14), M('#ffffff'), 0, 0.035, 0, g);
                mesh(U.cylGeo(0.051, 0.048, 0.02, 14), M('#e0302a'), 0, 0.055, 0, g);
                for (let k = 0; k < 4; k++) {
                    const s = mesh(new THREE.TorusGeometry(0.04 - k * 0.009,0.016 - k * 0.002,6,16), M('#fff6e0'), 0, 0.08 + k * 0.018, 0, food);
                    s.rotation.x = Math.PI / 2;
                }
                mesh(U.sphereGeo(0.01, 6), M('#fff6e0'), 0, 0.15, 0, food);
                for (let k = 0; k < 3; k++) {
                    const d = mesh(new THREE.TorusGeometry(0.03 - k * 0.006,0.006,4,12,Math.PI * 1.2), M('#f2c84a'), 0, 0.1 + k * 0.016, 0, food);
                    d.rotation.set(Math.PI / 2, 0, k * 2);
                }
                mesh(U.cylGeo(0.004, 0.004, 0.1, 4), M('#c9ced6'), 0.02, 0.13, 0, food).rotation.z = 0.4;
            },
            // home-cooked from the dapur
            toast() {
                FOODS.kaya();
            },
            telurmata() {
                dish(0.17, '#3d7fd1');
                riceMound(-0.05, 0, 0.07, 0.03);
                friedEgg(0.06, 0.01, 0.034, 0.055);
                const s = mesh(U.sphereGeo(0.006, 4), M('#2c1a10'), 0.06, 0.042, 0.01, food);
            },
            nasigorengk() {
                dish(0.17, '#e0473a');
                const r = mesh(U.sphereGeo(0.09, 12), M('#d9963a'), -0.01, 0.035, 0, food);
                r.scale.y = 0.5;
                /* fried rice */
                for (let k = 0; k < 20; k++)
                    mesh(U.sphereGeo(0.008, 4), M(['#e8a84a', '#c8742a', '#f2d060'][k % 3]), (R(k, 93) - 0.5) * 0.14, 0.06 + R(k, 94) * 0.01, (R(k, 95) - 0.5) * 0.12, food).scale.set(1.6, 0.8, 0.8);
                greens(-0.02, -0.02, 0.07, 3, 0.06, '#4f9a3a');
                for (let k = 0; k < 4; k++)
                    mesh(U.roundedBox(0.01, 0.01, 0.01, 0.002), M('#f08a3c'), (R(k, 96) - 0.5) * 0.1, 0.07, (R(k, 97) - 0.5) * 0.1, food);
                friedEgg(0.05, 0.04, 0.075, 0.045);
                cucumber(-0.11, 0.06, 0.035, 2);
            },
            ayammerah() {
                dish(0.17, '#e0473a');
                riceMound(-0.06, 0, 0.065, 0.03);
                pool(0.05, 0.01, 0.033, 0.08, '#c8302a');
                chicken(0.05, 0.035, -0.01, 1, '#c8402a', 0.4);
                chicken(0.07, 0.035, 0.04, 0.9, '#b8302a', 2);
                for (let k = 0; k < 3; k++)
                    mesh(U.cylGeo(0.013, 0.013, 0.004, 8), M('#5aa64a'), 0.03 + k * 0.02, 0.07, 0.0, food);
            },
            ayamkicap() {
                dish(0.17, '#e6b422');
                riceMound(-0.06, 0, 0.065, 0.03);
                pool(0.05, 0.01, 0.033, 0.08, '#3a1e10');
                chicken(0.05, 0.035, -0.01, 1, '#5a2a14', 0.4);
                chunksOf(0.06, 0.05, 0.04, 3, '#e8c48a', 0.016, 0.04);
                for (let k = 0; k < 4; k++)
                    mesh(new THREE.TorusGeometry(0.01,0.003,4,8), M('#e8d0e8'), 0.03 + k * 0.02, 0.065, -0.02, food).rotation.x = Math.PI / 2;
            },
            rendang() {
                dish(0.17, '#e6b422');
                riceMound(-0.06, 0, 0.065, 0.03);
                pool(0.05, 0, 0.033, 0.08, '#6b2a14');
                chunksOf(0.05, 0, 0.045, 6, '#4a1e0e', 0.02, 0.07);
                for (let k = 0; k < 8; k++)
                    mesh(U.sphereGeo(0.005, 4), M('#a86a2a'), 0.05 + (R(k, 98) - 0.5) * 0.08, 0.06, (R(k, 99) - 0.5) * 0.08, food);
                const lf = mesh(new THREE.BoxGeometry(0.05,0.003,0.012), M('#3f8a3a'), 0.06, 0.07, 0.03, food);
                lf.rotation.y = 0.6;
                cucumber(-0.1, 0.08, 0.035, 2);
            },
            sambalsotong() {
                dish(0.17, '#e0473a');
                riceMound(-0.06, 0, 0.065, 0.03);
                pool(0.05, 0, 0.033, 0.08, '#c8302a');
                squidRings(0.05, 0, 0.045, 7, '#e85a3a');
                for (let k = 0; k < 3; k++) {
                    const o = mesh(new THREE.TorusGeometry(0.012,0.003,4,8), M('#e8d0e8'), 0.04 + k * 0.02, 0.055, 0.04, food);
                    o.rotation.x = Math.PI / 2;
                }
            },
            pisanggoreng() {
                dish(0.17, '#e6b422');
                for (let k = 0; k < 4; k++) {
                    const b = mesh(U.sphereGeo(0.035, 10), M(k % 2 ? '#e0a83a' : '#d9963a'), -0.06 + k * 0.04, 0.045, (k % 2) * 0.03 - 0.015, food);
                    b.scale.set(0.8, 0.55, 2.3);
                    b.rotation.y = 0.3 + k * 0.2;
                    for (let q = 0; q < 5; q++)
                        mesh(U.sphereGeo(0.008, 4), M('#f2c14e'), -0.06 + k * 0.04 + (R(q + k * 5, 100) - 0.5) * 0.03, 0.062, (k % 2) * 0.03 - 0.015 + (R(q + k * 5, 101) - 0.5) * 0.12, food);
                }
                smallBowl(0.12, 0.08, '#e0302a', 0.025);
            },
            // ---- Ramadan bazaar ----
            murtabak() {
                dish(0.17, '#3fa66a');
                for (let k = 0; k < 4; k++) {
                    const p = mesh(U.roundedBox(0.07, 0.03, 0.07, 0.008), M(k % 2 ? '#d9963a' : '#e0a83a'), -0.04 + (k % 2) * 0.075, 0.04, -0.035 + Math.floor(k / 2) * 0.075, food);
                    p.rotation.y = 0.1 * k;
                    mesh(new THREE.BoxGeometry(0.05,0.004,0.05), M('#f2d27a'), p.position.x, 0.057, p.position.z, food);
                }
                // golden folded squares, egg-and-meat filling showing
                const c = bowl(0.04, '#ffffff');
                c.position.set(0.11, 0.03, 0.08);
                for (let k = 0; k < 5; k++)
                    mesh(U.sphereGeo(0.01, 5), M(k % 2 ? '#c8302a' : '#f4d7e6'), 0.105 + (k % 3) * 0.008, 0.05, 0.075 + (k % 2) * 0.01, food);
            },
            // acar bawang
            rotijohn() {
                dish(0.17, '#e6b422');
                const r = mesh(U.roundedBox(0.26, 0.05, 0.08, 0.025), M('#e0a83a'), 0, 0.05, 0, food);
                mesh(new THREE.BoxGeometry(0.25,0.012,0.07), M('#f2d27a'), 0, 0.078, 0, food);
                // long bun, eggy topping
                for (let k = 0; k < 6; k++)
                    mesh(new THREE.BoxGeometry(0.008,0.004,0.06), M(k % 2 ? '#e0473a' : '#ffd34d'), -0.1 + k * 0.04, 0.086, 0, food);
                for (let k = 0; k < 5; k++)
                    mesh(U.sphereGeo(0.008, 4), M('#3fa66a'), -0.09 + k * 0.045, 0.088, 0.015, food);
            },
            // chilli & mayo zigzag, spring onion
            ayampercik() {
                dish(0.17, '#e0473a');
                for (let k = 0; k < 2; k++) {
                    const st = mesh(U.cylGeo(0.004, 0.004, 0.3, 4), M('#c9a26a'), 0, 0.055, -0.03 + k * 0.06, food);
                    st.rotation.z = Math.PI / 2;
                    chicken(0.0, 0.04, -0.03 + k * 0.06, 1.0, '#c8502a', 0.2);
                }
                // grilled thigh on bamboo skewers
                pool(0.03, 0, 0.032, 0.11, '#e06a2a');
                for (let k = 0; k < 6; k++)
                    mesh(U.sphereGeo(0.012, 5), M('#2c1a10'), -0.06 + k * 0.025, 0.07, (k % 2) * 0.04 - 0.02, food);
            },
            // percik gravy, char marks
            ayamgolek() {
                dish(0.18, '#e6b422');
                const b = mesh(U.sphereGeo(0.09, 14), M('#b8542a'), 0, 0.075, 0, food);
                b.scale.set(1.2, 0.75, 0.95);
                for (const sx of [-1, 1]) {
                    const l = mesh(U.sphereGeo(0.035, 8), M('#a8461e'), sx * 0.07, 0.06, 0.07, food);
                    l.scale.set(0.8, 0.8, 1.4);
                    mesh(U.cylGeo(0.008, 0.008, 0.04, 5), M('#f4ead2'), sx * 0.07, 0.07, 0.11, food).rotation.x = Math.PI / 2;
                }
                for (let k = 0; k < 5; k++)
                    mesh(new THREE.BoxGeometry(0.1,0.004,0.01), M('#6b2a14'), 0, 0.14, -0.04 + k * 0.02, food);
            },
            // whole roast chicken off the spit, glaze stripes
            lemang() {
                dish(0.17, '#3fa66a');
                for (let k = 0; k < 3; k++) {
                    const l = mesh(U.cylGeo(0.026, 0.026, 0.07, 12), M('#fbf7ec'), -0.06 + k * 0.06, 0.06, -0.02, food);
                    l.rotation.z = Math.PI / 2;
                    const ring = mesh(U.cylGeo(0.029, 0.029, 0.012, 12), M('#3f6a2a'), -0.06 + k * 0.06 - 0.032, 0.06, -0.02, food);
                    ring.rotation.z = Math.PI / 2;
                    mesh(U.cylGeo(0.022, 0.022, 0.072, 10), M('#f4f0e2'), -0.06 + k * 0.06, 0.065, -0.02, food).rotation.z = Math.PI / 2;
                }
                // glutinous rice log slices with banana-leaf skin
                pool(0.02, 0.07, 0.032, 0.06, '#6b2a14');
                chunksOf(0.02, 0.07, 0.042, 5, '#4a1e0e', 0.02, 0.06);
            },
            // rendang on the side
            nasikerabu() {
                dish(0.17, '#3d7fd1');
                riceMound(-0.04, 0, 0.075, 0.03, false, '#6a8fe0');
                for (let k = 0; k < 6; k++)
                    mesh(new THREE.BoxGeometry(0.03,0.004,0.006), M('#3fa66a'), 0.06 + (k % 3) * 0.01, 0.045, -0.04 + k * 0.012, food);
                // blue rice, ulam
                friedEggLike(0.06, 0.05);
            },
            putupiring() {
                leaf(0.32, 0.26);
                for (let k = 0; k < 4; k++) {
                    const x = -0.07 + (k % 2) * 0.1
                      , z = -0.05 + Math.floor(k / 2) * 0.1;
                    const p = mesh(U.cylGeo(0.042, 0.04, 0.03, 16), M('#fbf7ec'), x, 0.05, z, food);
                    mesh(U.cylGeo(0.018, 0.018, 0.031, 10), M('#6b3a14'), x, 0.051, z, food);
                }
                // steamed rice-flour discs with gula melaka
                for (let k = 0; k < 10; k++)
                    mesh(U.sphereGeo(0.008, 4), M('#fffaf0'), -0.1 + (k * 0.023), 0.04, 0.1, food);
            },
            // grated coconut
            tepungpelita() {
                dish(0.17, '#3fa66a');
                for (let k = 0; k < 4; k++) {
                    const x = -0.07 + (k % 2) * 0.1
                      , z = -0.05 + Math.floor(k / 2) * 0.1;
                    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.03,0.04,4,1,true),new THREE.MeshToonMaterial({
                        color: '#3f8a3a',
                        gradientMap: U.grad,
                        side: THREE.DoubleSide
                    }));
                    cup.position.set(x, 0.05, z);
                    food.add(cup);
                    // pandan-leaf cups
                    mesh(U.cylGeo(0.028, 0.026, 0.02, 4), M('#7fc96a'), x, 0.045, z, food).rotation.y = Math.PI / 4;
                    mesh(U.cylGeo(0.029, 0.029, 0.012, 4), M('#fffaf0'), x, 0.062, z, food).rotation.y = Math.PI / 4;
                }
            },
            // green pandan layer, white santan top
            akok() {
                dish(0.17, '#e6b422');
                for (let k = 0; k < 5; k++) {
                    const a = k / 5 * Math.PI * 2
                      , x = Math.cos(a) * 0.07
                      , z = Math.sin(a) * 0.07;
                    const c = mesh(U.cylGeo(0.035, 0.03, 0.03, 8), M('#b8742a'), x, 0.045, z, food);
                    mesh(U.cylGeo(0.026, 0.026, 0.004, 8), M('#e8b85a'), x, 0.061, z, food);
                }
            },
            // Kelantan flower-mould egg cakes, caramel tops
            katira() {
                tall(0.18, 0.05, [[0.85, '#f4e6e0'], [0.15, '#fdf6f2']]);
                for (let k = 0; k < 12; k++)
                    mesh(U.sphereGeo(0.005, 4), M('#2c2620'), (Math.random() - 0.5) * 0.06, 0.03 + Math.random() * 0.1, (Math.random() - 0.5) * 0.06, food);
                ice(2, 0.05, 0.14);
                straw(0.18, '#e0473a');
            },
            // milky rose with selasih & cream bits
            airjagung() {
                tall(0.18, 0.05, [[0.9, '#f2d27a'], [0.1, '#fbf0c8']]);
                for (let k = 0; k < 8; k++)
                    mesh(U.sphereGeo(0.007, 4), M('#ffcf3a'), (Math.random() - 0.5) * 0.06, 0.04 + Math.random() * 0.08, (Math.random() - 0.5) * 0.06, food);
                ice(2, 0.05, 0.14);
                straw(0.18, '#3fa66a');
            },
            matakucing() {
                tall(0.18, 0.05, [[0.9, '#8a5a2a'], [0.1, '#a87a4a']]);
                for (let k = 0; k < 6; k++)
                    mesh(U.sphereGeo(0.009, 5), M('#e8d6a8'), (Math.random() - 0.5) * 0.05, 0.03 + Math.random() * 0.1, (Math.random() - 0.5) * 0.05, food);
                ice(3, 0.05, 0.14);
                straw(0.18, '#2c2620');
            },
            // longan & winter melon
            ramly() {
                dish(0.15, '#e0473a');
                const b = mesh(U.sphereGeo(0.075, 12), M('#d9a24a'), 0, 0.075, 0, food);
                b.scale.y = 0.45;
                mesh(U.cylGeo(0.072, 0.072, 0.02, 14), M('#5a2a14'), 0, 0.05, 0, food);
                mesh(U.cylGeo(0.076, 0.076, 0.006, 14), M('#ffd34d'), 0, 0.062, 0, food);
                mesh(U.cylGeo(0.074, 0.074, 0.004, 14), M('#4f9a3a'), 0, 0.043, 0, food);
                const bt = mesh(U.sphereGeo(0.074, 12), M('#e8b85a'), 0, 0.035, 0, food);
                bt.scale.y = 0.25;
            },
            ramlyspecial() {
                FOODS.ramly();
                for (let k = 0; k < 4; k++)
                    mesh(new THREE.BoxGeometry(0.15,0.004,0.012), M(k % 2 ? '#e0473a' : '#ffd34d'), 0, 0.11 + k * 0.001, -0.03 + k * 0.02, food);
            },
            ramlyayam() {
                dish(0.15, '#e0473a');
                const b = mesh(U.roundedBox(0.2, 0.05, 0.07, 0.02), M('#d9a24a'), 0, 0.06, 0, food);
                mesh(U.roundedBox(0.19, 0.02, 0.06, 0.008), M('#c98a4a'), 0, 0.04, 0, food);
            },
            buahmangga() {
                dish(0.15, '#e9b949');
                for (let k = 0; k < 6; k++) {
                    const p = mesh(U.roundedBox(0.04, 0.03, 0.04, 0.01), M('#ffb020'), -0.06 + (k % 3) * 0.05, 0.04, -0.02 + Math.floor(k / 3) * 0.05, food);
                    p.rotation.y = k;
                }
                mesh(U.sphereGeo(0.015, 6), M('#b3261e'), 0.07, 0.04, 0.05, food);
            },
            buahjambu() {
                dish(0.15, '#3fa66a');
                for (let k = 0; k < 5; k++)
                    mesh(U.roundedBox(0.045, 0.03, 0.045, 0.01), M('#c9e08a'), -0.06 + (k % 3) * 0.05, 0.04, -0.02 + Math.floor(k / 3) * 0.05, food);
            },
            buahnenas() {
                dish(0.15, '#e9b949');
                for (let k = 0; k < 5; k++) {
                    const p = mesh(new THREE.CylinderGeometry(0.03,0.03,0.08,3), M('#ffd34d'), -0.06 + k * 0.03, 0.04, (k % 2) * 0.03, food);
                    p.rotation.z = Math.PI / 2;
                }
            },
            keropoklekor() {
                dish(0.17, '#e0473a');
                for (let k = 0; k < 6; k++) {
                    const l = mesh(U.cylGeo(0.017, 0.019, 0.1, 8), M(k % 2 ? '#c99a5a' : '#b8864a'), -0.05 + (k % 3) * 0.04, 0.05 + Math.floor(k / 3) * 0.022, -0.02 + Math.floor(k / 3) * 0.02, food);
                    l.rotation.set(Math.PI / 2, 0, 0.3 + k * 0.2);
                }
                smallBowl(0.09, 0.06, '#c8302a', 0.03);
            },
            kuihkeria() {
                dish(0.15, '#3fa66a');
                for (let k = 0; k < 3; k++) {
                    const d = mesh(new THREE.TorusGeometry(0.03,0.016,8,14), M('#a8662a'), -0.05 + k * 0.05, 0.05, (k % 2) * 0.04 - 0.02, food);
                    d.rotation.x = Math.PI / 2;
                    for (let q = 0; q < 6; q++)
                        mesh(U.sphereGeo(0.006, 4), M('#fff6e0'), -0.05 + k * 0.05 + Math.cos(q) * 0.03, 0.068, (k % 2) * 0.04 - 0.02 + Math.sin(q) * 0.03, food);
                }
            },
            cempedakgoreng() {
                dish(0.17, '#e6b422');
                for (let k = 0; k < 5; k++) {
                    const b = mesh(U.sphereGeo(0.03, 8), M(k % 2 ? '#d99a3a' : '#e8b04a'), -0.07 + k * 0.035, 0.045, (k % 2) * 0.03 - 0.015, food);
                    b.scale.set(1.2, 0.8, 1.6);
                }
            },
            apambalik() {
                dish(0.17, '#e0473a');
                const h = mesh(new THREE.CylinderGeometry(0.11,0.11,0.05,18,1,false,0,Math.PI), M('#d9a24a'), 0, 0.06, 0.02, food);
                h.rotation.y = Math.PI / 2;
                mesh(new THREE.BoxGeometry(0.2,0.012,0.012), M('#a8662a'), 0, 0.06, 0.021, food);
                for (let k = 0; k < 8; k++)
                    mesh(U.sphereGeo(0.008, 4), M('#c98a4a'), -0.08 + k * 0.022, 0.07, 0.024, food);
            },
            apamjagung() {
                FOODS.apambalik();
                for (let k = 0; k < 6; k++)
                    mesh(U.sphereGeo(0.009, 5), M('#ffd34d'), -0.07 + k * 0.028, 0.072, 0.026, food);
            },
            apamnipis() {
                dish(0.15, '#e0473a');
                for (let k = 0; k < 2; k++) {
                    const r = mesh(U.cylGeo(0.022, 0.022, 0.16, 10), M('#e8b85a'), -0.03 + k * 0.06, 0.05, 0, food);
                    r.rotation.z = Math.PI / 2;
                    mesh(U.cylGeo(0.012, 0.012, 0.162, 8), M('#b8742a'), -0.03 + k * 0.06, 0.05, 0, food).rotation.z = Math.PI / 2;
                }
            },
            cucur() {
                dish(0.17, '#e6b422');
                for (let k = 0; k < 5; k++) {
                    const x = -0.06 + (k % 3) * 0.05
                      , z = -0.03 + Math.floor(k / 3) * 0.06
                      , c = mesh(U.sphereGeo(0.035, 9), M('#d9a35a'), x, 0.045, z, food);
                    c.scale.set(1, 0.6, 1);
                    for (let q = 0; q < 4; q++)
                        mesh(U.sphereGeo(0.009, 4), M('#c8862a'), x + Math.cos(q * 1.6) * 0.022, 0.06, z + Math.sin(q * 1.6) * 0.022, food);
                    prawn(x, 0.066, z, 0.5, k);
                }
                smallBowl(0.11, 0.07, '#c8302a', 0.03);
            },
            meeudang() {
                const y = deep(0.13, '#ffffff', '#e0473a');
                broth(0.12, y * 0.76, '#e0603a');
                noodles(0, 0, y * 0.76, '#f2c14e', 20, 0.16, 0.006, 0.025);
                prawn(-0.04, y * 0.84, 0.02, 1.4, 0.5);
                prawn(0.04, y * 0.84, 0.03, 1.4, 2.4);
                halfEgg(0.0, -0.05, y * 0.8);
                springOnion(0, 0, y * 0.86, 6, 0.1);
                lime(0.07, -0.04, y * 0.8);
            },
            tauhusumbat() {
                dish(0.17, '#3fa66a');
                for (let k = 0; k < 3; k++) {
                    const x = -0.06 + k * 0.055
                      , t = mesh(new THREE.CylinderGeometry(0.045,0.045,0.05,3), M('#e8b05a'), x, 0.055, (k % 2) * 0.03, food);
                    t.rotation.set(Math.PI / 2, 0, 0);
                    t.rotation.z = k;
                    sprouts(x, (k % 2) * 0.03, 0.085, 4, 0.02);
                    mesh(U.cylGeo(0.012, 0.012, 0.03, 6), M('#7fbf5a'), x + 0.01, 0.085, (k % 2) * 0.03, food).rotation.x = 0.4;
                }
                smallBowl(0.11, -0.07, '#b8652a', 0.035);
                for (let k = 0; k < 4; k++)
                    mesh(U.sphereGeo(0.005, 4), M('#7a3a14'), 0.11 + (R(k, 102) - 0.5) * 0.03, 0.033, -0.07 + (R(k, 103) - 0.5) * 0.03, food);
            },
            asampedas() {
                const y = deep(0.13, '#ffffff', '#e6b422');
                broth(0.12, y * 0.76, '#d9502a');
                fish(0, -0.01, y * 0.74, 0.85, '#c9a07a');
                for (let k = 0; k < 3; k++) {
                    const ok = mesh(new THREE.CylinderGeometry(0.012,0.008,0.06,5), M('#3f8a3a'), -0.05 + k * 0.04, y * 0.82, 0.06, food);
                    ok.rotation.set(Math.PI / 2, 0, k);
                }
                for (let k = 0; k < 2; k++) {
                    const t = mesh(new THREE.SphereGeometry(0.02,8,5,0,TAU,0,Math.PI / 2), M('#e0302a'), 0.06, y * 0.8, -0.05 + k * 0.03, food);
                    t.rotation.x = k;
                }
            },
            supayam() {
                const y = deep(0.13, '#ffffff', '#3d7fd1');
                broth(0.12, y * 0.76, '#e8d49a');
                chunksOf(-0.03, 0.01, y * 0.78, 3, '#f0d8b0', 0.02, 0.05);
                chunksOf(0.04, -0.03, y * 0.78, 3, '#f08a3c', 0.012, 0.05);
                chunksOf(0.03, 0.05, y * 0.78, 2, '#f2e0a0', 0.018, 0.04);
                springOnion(0, 0, y * 0.82, 6, 0.12);
                shallots(0, 0, y * 0.82, 8, 0.1);
            },
        };
        // Suria KLCC Food Hall (Level 4): one model for every item on its menus (js/mall.js; js/game.js MALL_DISH maps the names)
        const wedge = (r, h, col, y, a0=0, a=0.9) => mesh(new THREE.CylinderGeometry(r,r,h,14,1,false,a0,a), M(col), 0, y + h / 2, 0, food);
        const scoop = (x, y, z, col, r=0.042) => {
            const s2 = mesh(U.sphereGeo(r, 10), M(col), x, y, z, food);
            s2.scale.y = 0.9;
            return s2;
        }
        ;
        const lemon = (x, y, z) => {
            const l = mesh(U.cylGeo(0.022, 0.022, 0.006, 12), M('#f6e04a'), x, y, z, g);
            l.rotation.z = 1.3;
            return l;
        }
        ;
        const MALL = {
            nasibojari() {
                dish(0.18, '#e6b422');
                riceMound(-0.06, 0.0, 0.05, 0.03, false, '#e0473a');
                riceMound(0.0, -0.04, 0.05, 0.03, false, '#ffd34d');
                riceMound(0.02, 0.05, 0.05, 0.03, false, '#ffffff');
                for (let k = 0; k < 3; k++) {
                    const c = mesh(U.sphereGeo(0.035, 8), M(k % 2 ? '#b8541e' : '#8a3a14'), 0.08, 0.05, -0.04 + k * 0.04, food);
                    c.scale.y = 0.7;
                }
                lemon(-0.1, 0.05, 0.08).material = M('#7fbf5a');
            },
            chocslice() {
                dish(0.13, '#6b4428', '#fffaf0');
                wedge(0.12, 0.09, '#4a2a18', 0.03);
                wedge(0.122, 0.014, '#2c1a10', 0.12);
                wedge(0.121, 0.012, '#8a5a35', 0.07);
                scoop(0.035, 0.145, 0.06, '#fffaf0', 0.018);
            },
            cheesecake() {
                dish(0.13, '#6b4428', '#fffaf0');
                wedge(0.12, 0.022, '#c9a06a', 0.03);
                wedge(0.118, 0.07, '#fbf2dc', 0.052);
                wedge(0.12, 0.012, '#4a3a9a', 0.122);
                for (let k = 0; k < 4; k++)
                    scoop(0.03 + (k % 2) * 0.02, 0.14, 0.04 + k * 0.012, '#3a2a7a', 0.012);
            },
            icedlemontea() {
                tall(0.18, 0.05, [[1, '#c8761e']]);
                ice(3, 0.05, 0.12);
                lemon(0.045, 0.16, 0);
                straw(0.18, '#ffd34d');
            },
            caramellatte() {
                brandCup([[0.15, '#c8862a'], [0.45, '#f4ead6'], [0.4, '#8a5a35']], {
                    lidCol: '#00704a',
                    straw: '#00704a'
                });
                ice(3, 0.045, 0.15);
            },
            matchafrappe() {
                brandCup([[1, '#8fbf4a']], {
                    dome: true,
                    band: '#00704a',
                    straw: '#00704a',
                    wide: true
                });
                const c = mesh(U.sphereGeo(0.045, 10), M('#fffaf0'), 0, 0.205, 0, food);
                c.scale.y = 0.6;
            },
            croissant() {
                dish(0.13, '#00704a', '#fffaf0');
                const c = mesh(new THREE.TorusGeometry(0.06,0.03,8,14,Math.PI * 1.25), M('#d99a3a'), 0, 0.055, 0, food);
                c.rotation.x = -Math.PI / 2;
                c.rotation.z = 0.9;
                c.scale.z = 0.8;
                for (let k = 0; k < 4; k++) {
                    const r = mesh(new THREE.TorusGeometry(0.06,0.031,4,10,0.12), M('#b8742a'), 0, 0.056, 0, food);
                    r.rotation.x = -Math.PI / 2;
                    r.rotation.z = 1.2 + k * 0.7;
                }
            },
            pretzel(cin) {
                dish(0.14, '#1f4e9c', '#fffaf0');
                const col = '#b8642a';
                const ring = (x, z, r, a) => {
                    const t = mesh(new THREE.TorusGeometry(r,0.016,8,18), M(col), x, 0.05, z, food);
                    t.rotation.x = -Math.PI / 2;
                    t.rotation.z = a;
                    return t;
                }
                ;
                ring(-0.035, 0.01, 0.045, 0);
                ring(0.035, 0.01, 0.045, 0);
                ring(0, -0.035, 0.06, 0).scale.set(1, 0.6, 1);
                for (let k = 0; k < 10; k++)
                    mesh(U.sphereGeo(cin ? 0.006 : 0.004, 4), M(cin ? '#7a4a1e' : '#ffffff'), Math.cos(k * 1.9) * 0.06, 0.068, Math.sin(k * 1.9) * 0.04, food);
            },
            pretzelcin() {
                MALL.pretzel(true);
            },
            lemonade() {
                tall(0.18, 0.05, [[1, '#f6ec9a']]);
                ice(4, 0.05, 0.13);
                lemon(0.045, 0.16, 0);
                straw(0.18, '#1f4e9c');
            },
            scoop1() {
                const c = mesh(new THREE.ConeGeometry(0.035,0.12,12), M('#d9a24a'), 0, 0.06, 0, g);
                c.rotation.x = Math.PI;
                scoop(0, 0.13, 0, '#f2a0b5');
                for (let k = 0; k < 6; k++)
                    mesh(new THREE.BoxGeometry(0.012,0.004,0.004), M(['#e0473a', '#3d7fd1', '#ffd34d'][k % 3]), Math.cos(k * 1.1) * 0.03, 0.155 + (k % 2) * 0.01, Math.sin(k * 1.1) * 0.03, food).rotation.y = k;
            },
            scoop2() {
                const c = mesh(new THREE.ConeGeometry(0.038,0.12,12), M('#d9a24a'), 0, 0.06, 0, g);
                c.rotation.x = Math.PI;
                scoop(0, 0.13, 0, '#6b4026');
                scoop(0, 0.195, 0, '#f6f0dc');
            },
            bananasplit() {
                const b = mesh(U.cylGeo(0.13, 0.11, 0.035, 18), M('#e8f6ff'), 0, 0.018, 0, g);
                b.scale.z = 0.55;
                for (const z of [-0.035, 0.035]) {
                    const h = mesh(U.cylGeo(0.022, 0.018, 0.22, 8), M('#f6e7a8'), 0, 0.05, z, food);
                    h.rotation.z = Math.PI / 2;
                    h.scale.z = 0.6;
                }
                ['#f2a0b5', '#6b4026', '#f6f0dc'].forEach( (col, k) => scoop(-0.06 + k * 0.06, 0.085, 0, col, 0.035));
                for (let k = 0; k < 3; k++)
                    mesh(U.sphereGeo(0.012, 6), M('#c8102e'), -0.06 + k * 0.06, 0.125, 0, food);
            },
            popcorn() {
                const bx = mesh(U.cylGeo(0.06, 0.045, 0.14, 4), M('#ffffff'), -0.04, 0.07, 0, g);
                bx.rotation.y = Math.PI / 4;
                for (let k = 0; k < 4; k++) {
                    const st = mesh(new THREE.BoxGeometry(0.012,0.141,0.087), M('#c8102e'), -0.04, 0.07, 0, g);
                    st.rotation.y = Math.PI / 4 + k * Math.PI / 2;
                    st.position.x += Math.cos(k * Math.PI / 2) * 0.035;
                    st.position.z += Math.sin(k * Math.PI / 2) * 0.035;
                    st.scale.set(1, 1, 0.25);
                }
                for (let k = 0; k < 16; k++)
                    mesh(U.sphereGeo(0.016, 5), M(k % 4 ? '#fff6d6' : '#f2d27a'), -0.04 + Math.cos(k * 2.1) * 0.035 * (k % 3) / 2, 0.15 + (k % 4) * 0.01, Math.sin(k * 2.1) * 0.035 * (k % 3) / 2, food);
                mesh(U.cylGeo(0.035, 0.03, 0.15, 12), M('#c8102e'), 0.07, 0.075, 0.02, g);
                mesh(U.cylGeo(0.036, 0.036, 0.008, 12), M('#ffffff'), 0.07, 0.152, 0.02, g);
                const st = mesh(U.cylGeo(0.005, 0.005, 0.08, 5), M('#ffd34d'), 0.075, 0.19, 0.02, g);
                st.rotation.z = 0.15;
            },
            nachos() {
                dish(0.15, '#c8102e', '#fffaf0');
                for (let k = 0; k < 12; k++) {
                    const t = mesh(new THREE.CylinderGeometry(0.035,0.035,0.006,3), M(k % 3 ? '#e8b84a' : '#d9a03a'), Math.cos(k * 1.7) * 0.06 * (0.4 + (k % 3) * 0.3), 0.04 + (k % 4) * 0.008, Math.sin(k * 1.7) * 0.06 * (0.4 + (k % 3) * 0.3), food);
                    t.rotation.set(0.3 * (k % 3), k, 0.2);
                }
                const ch = mesh(U.cylGeo(0.035, 0.03, 0.03, 12), M('#ffffff'), 0.09, 0.045, 0.06, g);
                mesh(U.cylGeo(0.031, 0.031, 0.006, 12), M('#ffb020'), 0.09, 0.058, 0.06, food);
            },
            kopikenang() {
                brandCup([[0.25, '#5a2e12'], [0.75, '#d9b48a']], {
                    lidCol: '#b0703a',
                    straw: '#3a2010'
                });
                ice(3, 0.045, 0.15);
            },
            arenlatte() {
                brandCup([[0.2, '#7a3a14'], [0.4, '#f4ead6'], [0.4, '#a8703a']], {
                    lidCol: '#b0703a',
                    straw: '#3a2010'
                });
                ice(2, 0.045, 0.16);
            },
            popcorncombo() {
                MALL.popcorn();
            },
        };
        MGC.MALL_DISH_IDS = Object.keys(MALL);
        if (DRINKS[id] || DESSERTS[id]) {} else if (FOODS[id])
            FOODS[id]();
        else if (MALL[id])
            MALL[id]();
        else if (SPECIAL[id])
            SPECIAL[id]();
        else if (has('teh', 'kopi') && !has('jug')) {
            glass(0.15, has('ais', 'peng') ? '#b4783a' : '#c98a4a');
            mesh(U.cylGeo(0.046, 0.046, 0.02, 12), M('#f4ead6'), 0, 0.14, 0, food);
            if (has('ais', 'limau')) {
                for (let k = 0; k < 3; k++)
                    mesh(new THREE.BoxGeometry(0.03,0.03,0.03), M('#e8f6ff'), (k - 1) * 0.025, 0.12, 0.01, food);
                if (has('limau'))
                    mesh(U.cylGeo(0.025, 0.025, 0.006, 10), M('#9bd13a'), 0.03, 0.155, 0, food).rotation.z = 1.2;
            }
        } else if (has('milo')) {
            glass(0.19, '#5a3a24');
            const p = mesh(U.sphereGeo(0.05, 8), M('#7a5034'), 0, 0.19, 0, food);
            p.scale.y = 0.7;
        } else if (has('jug', 'tigerbeer')) {
            glass(0.24, '#b4783a', 0.08);
        } else if (has('tebu'))
            glass(0.17, '#c9d98a');
        else if (has('luohan', 'mata'))
            glass(0.16, '#8a5a2a');
        else if (has('abc')) {
            bowl(0.12, '#ffffff');
            const ice = mesh(U.sphereGeo(0.11, 10), M('#f6f6f6'), 0, 0.12, 0, food);
            ice.scale.y = 0.9;
            ['#e0473a', '#f2a0b5', '#3fa66a', '#ffd34d'].forEach( (c, k) => mesh(U.sphereGeo(0.035, 6), M(c), Math.cos(k * 1.6) * 0.06, 0.2, Math.sin(k * 1.6) * 0.06, food));
        } else if (has('cendol')) {
            bowl(0.12, '#ffffff');
            mesh(U.cylGeo(0.11, 0.11, 0.03, 12), M('#f4ead6'), 0, 0.1, 0, food);
            for (let k = 0; k < 7; k++)
                mesh(U.cylGeo(0.008, 0.008, 0.12, 4), M('#3fa66a'), -0.06 + k * 0.02, 0.12, 0, food).rotation.x = Math.PI / 2;
            mesh(U.sphereGeo(0.03, 6), M('#6b3a1e'), 0.03, 0.13, 0.03, food);
        } else if (has('durian', 'msk', 'd24', 'kampung')) {
            plate(0.2, '#d9b47a');
            U.durian(0.13, food, 0, 0.13, 0, {
                open: true
            });
        } else if (has('wings')) {
            plate();
            for (let k = 0; k < (has('6') ? 6 : 3); k++) {
                const w = mesh(U.sphereGeo(0.05, 7), M(k % 2 ? '#b8541e' : '#8a3a14'), Math.cos(k * 1.1) * 0.08, 0.05, Math.sin(k * 1.1) * 0.08, food);
                w.scale.set(1.5, 0.6, 0.9);
                w.rotation.y = k;
            }
            mesh(new THREE.BoxGeometry(0.05,0.02,0.03), M('#9bd13a'), 0.1, 0.04, -0.08, food);
        } else if (has('satay')) {
            plate(0.18);
            for (let k = 0; k < 5; k++) {
                const s = new THREE.Group();
                s.position.set(-0.05, 0.05, -0.08 + k * 0.04);
                s.rotation.y = 0.4;
                food.add(s);
                mesh(U.cylGeo(0.005, 0.005, 0.26, 4), M('#d9b07a'), 0, 0, 0, s).rotation.z = Math.PI / 2;
                for (let q = 0; q < 3; q++)
                    mesh(U.sphereGeo(0.022, 6), M(has('daging') ? '#6b2a14' : '#9a4a1e'), -0.06 + q * 0.04, 0.01, 0, s);
            }
            const sb = mesh(U.cylGeo(0.05, 0.04, 0.03, 10), M('#ffffff'), 0.1, 0.03, 0.06, g);
            mesh(U.cylGeo(0.042, 0.042, 0.01, 10), M('#b8652a'), 0.1, 0.045, 0.06, food);
        } else if (has('kangkung')) {
            plate();
            for (let k = 0; k < 9; k++) {
                const l = mesh(U.sphereGeo(0.035, 6), M(k % 3 ? '#3f8a3a' : '#2f6a2a'), Math.cos(k) * 0.07, 0.04, Math.sin(k * 1.3) * 0.07, food);
                l.scale.set(1.5, 0.5, 0.8);
            }
        } else if (has('nasihimpit')) {
            plate();
            for (let k = 0; k < 6; k++)
                mesh(new THREE.BoxGeometry(0.045,0.045,0.045), M('#f6f3ea'), -0.05 + (k % 3) * 0.05, 0.05, -0.03 + Math.floor(k / 3) * 0.06, food);
        } else if (has('ckt', 'kuey')) {
            plate(0.18);
            for (let k = 0; k < 10; k++) {
                const n = mesh(new THREE.BoxGeometry(0.16,0.012,0.025), M(k % 3 ? '#8a5a2a' : '#6b3a1e'), 0, 0.035 + (k % 3) * 0.012, -0.08 + k * 0.017, food);
                n.rotation.y = k * 0.5;
            }
            mesh(U.sphereGeo(0.025, 6), M('#f07a5a'), 0.05, 0.07, 0.03, food);
        } else if (has('lala')) {
            bowl(0.13, '#ffffff');
            for (let k = 0; k < 9; k++) {
                const sh = mesh(U.sphereGeo(0.035, 6), M('#e8dcc0'), Math.cos(k * 0.7) * 0.07, 0.11, Math.sin(k * 0.7) * 0.07, food);
                sh.scale.y = 0.5;
            }
        } else if (has('udang')) {
            plate(0.18);
            for (let k = 0; k < 4; k++) {
                const p = mesh(U.cylGeo(0.022, 0.012, 0.14, 6), M('#e0603a'), -0.06 + k * 0.04, 0.04, 0, food);
                p.rotation.x = Math.PI / 2;
                p.rotation.z = 0.3;
            }
        } else if (has('roti', 'tosai', 'murtabak')) {
            plate(0.17);
            const b = mesh(U.cylGeo(0.035, 0.03, 0.025, 10), M('#ffffff'), 0.11, 0.03, -0.06, g);
            mesh(U.cylGeo(0.03, 0.03, 0.01, 10), M('#f2c14e'), 0.11, 0.045, -0.06, food);
            if (has('tisu')) {
                const c = mesh(new THREE.ConeGeometry(0.08,0.3,10), M('#e8b85a'), -0.02, 0.17, 0.01, food);
            } else if (has('tosai')) {
                const r = mesh(U.cylGeo(0.03, 0.03, 0.28, 8), M('#e8c48a'), -0.02, 0.05, 0.02, food);
                r.rotation.z = Math.PI / 2;
            } else if (has('murtabak', 'telur')) {
                for (let k = 0; k < 4; k++)
                    mesh(new THREE.BoxGeometry(0.07,0.03,0.07), M('#d9a35a'), -0.04 + (k % 2) * 0.075, 0.045, -0.035 + Math.floor(k / 2) * 0.075, food);
            } else {
                const r = mesh(U.cylGeo(0.11, 0.11, 0.02, 14), M('#e8b85a'), -0.02, 0.04, 0.01, food);
            }
        } else if (has('nasi', 'kandar', 'lemak')) {
            if (has('bungkus')) {
                leaf();
                const w = mesh(new THREE.ConeGeometry(0.11,0.11,4), M('#3f8a3a'), 0, 0.08, 0, food);
                w.rotation.y = Math.PI / 4;
            } else {
                plate(0.18);
                const rice = mesh(U.sphereGeo(0.08, 10), M('#fbf7ec'), -0.03, 0.04, 0, food);
                rice.scale.y = 0.6;
                if (has('kandar')) {
                    const k = mesh(U.cylGeo(0.12, 0.12, 0.01, 12), M('#c86a2a'), 0, 0.035, 0, food);
                    mesh(U.sphereGeo(0.045, 7), M(has('sotong') ? '#f2d0b0' : has('ikan') ? '#c9a07a' : has('daging') ? '#6b2a14' : has('sayur') ? '#3f8a3a' : '#b8541e'), 0.07, 0.06, 0.02, food);
                } else {
                    mesh(U.sphereGeo(0.03, 6), M('#c8302a'), 0.07, 0.04, -0.03, food);
                    const e = mesh(U.sphereGeo(0.035, 7), M('#fffaf0'), 0.06, 0.04, 0.05, food);
                    mesh(U.sphereGeo(0.018, 6), M('#ffcf3a'), 0.06, 0.06, 0.05, food);
                    mesh(new THREE.BoxGeometry(0.05,0.01,0.02), M('#9bd13a'), -0.08, 0.035, 0.07, food);
                    for (let k = 0; k < 5; k++)
                        mesh(U.sphereGeo(0.01, 4), M('#b8865a'), -0.1 + k * 0.012, 0.035, -0.06, food);
                }
            }
        } else if (has('maggi', 'mee')) {
            plate(0.17);
            for (let k = 0; k < 12; k++) {
                const n = mesh(U.cylGeo(0.006, 0.006, 0.14, 4), M(has('maggi') ? '#e8a83a' : '#d9702a'), Math.cos(k) * 0.03, 0.04 + (k % 3) * 0.01, Math.sin(k * 1.7) * 0.03, food);
                n.rotation.set(Math.PI / 2, k * 0.6, 0.2);
            }
            const e = mesh(U.sphereGeo(0.04, 7), M('#fffaf0'), 0.05, 0.07, 0.02, food);
            e.scale.y = 0.4;
            mesh(U.sphereGeo(0.02, 6), M('#ffcf3a'), 0.05, 0.08, 0.02, food);
        } else if (has('bigmek', 'pedas', 'burger')) {
            plate(0.15, '#f4ead6');
            const b = (y, h, r, c) => {
                const m = mesh(U.cylGeo(r, r, h, 14), M(c), 0, y, 0, food);
                return m;
            }
            ;
            const top = mesh(U.sphereGeo(0.085, 12), M('#d9963a'), 0, 0.12, 0, food);
            top.scale.y = 0.6;
            b(0.09, 0.012, 0.09, '#9bd13a');
            b(0.075, 0.025, 0.083, '#5a3018');
            b(0.06, 0.008, 0.088, '#ffd34d');
            b(0.045, 0.025, 0.082, '#d9963a');
            if (has('bigmek')) {
                b(0.105, 0.02, 0.08, '#5a3018');
                top.position.y = 0.135;
            }
        } else if (has('fries', 'wedges')) {
            const box = mesh(U.cylGeo(0.07, 0.05, 0.12, 4), M('#e0302a'), 0, 0.06, 0, g);
            box.rotation.y = Math.PI / 4;
            for (let k = 0; k < 9; k++) {
                const f = mesh(new THREE.BoxGeometry(has('wedges') ? 0.025 : 0.014,0.12,has('wedges') ? 0.02 : 0.014), M('#f2c14e'), (k % 3 - 1) * 0.022, 0.15, (Math.floor(k / 3) - 1) * 0.02, food);
                f.rotation.z = (k % 3 - 1) * 0.15;
            }
        } else if (has('ayammek', 'ayam2', 'nkayam', 'ayamgoreng')) {
            plate();
            for (let k = 0; k < (has('2') ? 2 : 3); k++) {
                const c = mesh(U.sphereGeo(0.05, 8), M(k % 2 ? '#b8541e' : '#c86a2a'), -0.04 + k * 0.05, 0.05, (k % 2) * 0.04, food);
                c.scale.set(1.2, 0.8, 1.5);
                mesh(U.cylGeo(0.01, 0.01, 0.06, 4), M('#f4ead6'), -0.04 + k * 0.05, 0.07, (k % 2) * 0.04 - 0.07, food).rotation.x = Math.PI / 2;
            }
            if (has('nkayam')) {
                const r = mesh(U.sphereGeo(0.07, 10), M('#fbf7ec'), 0.06, 0.04, -0.06, food);
                r.scale.y = 0.6;
            }
        } else if (has('boba', 'latte', 'matcha', 'smoothie', 'mango', 'berry', 'green', 'banana', 'magic')) {
            const col = has('matcha', 'green') ? '#9bc46a' : has('mango', 'magic') ? '#ffb43a' : has('berry') ? '#c8507a' : has('banana') ? '#f2df7a' : has('bs') ? '#b9845a' : '#d9b48a';
            glass(0.2, col, 0.055);
            mesh(U.cylGeo(0.058, 0.058, 0.012, 12), M('#e8f6ff'), 0, 0.205, 0, food);
            const st = mesh(U.cylGeo(0.008, 0.008, 0.16, 6), M(has('boba') ? '#2c2620' : '#e0473a'), 0.015, 0.25, 0, food);
            st.rotation.z = 0.15;
            if (has('boba'))
                for (let k = 0; k < 8; k++)
                    mesh(U.sphereGeo(0.012, 5), M('#2c2620'), Math.cos(k) * 0.03, 0.02 + (k % 2) * 0.012, Math.sin(k * 1.7) * 0.03, food);
        } else if (has('tigger', 'carlsbird', 'beer', 'tower')) {
            if (has('tower')) {
                const t = new THREE.Mesh(U.cylGeo(0.07, 0.07, 0.42, 12),new THREE.MeshToonMaterial({
                    color: '#e8f6ff',
                    gradientMap: U.grad,
                    transparent: true,
                    opacity: 0.35
                }));
                t.position.y = 0.25;
                g.add(t);
                mesh(U.cylGeo(0.06, 0.06, 0.36, 12), M('#e0a83a'), 0, 0.22, 0, food);
                mesh(U.cylGeo(0.09, 0.1, 0.04, 12), M('#3a3f4b'), 0, 0.02, 0, g);
                mesh(U.cylGeo(0.012, 0.012, 0.05, 6), M('#c9ced6'), 0.08, 0.05, 0, g).rotation.z = Math.PI / 2;
            } else
                glass(0.18, '#e0a83a', 0.055);
            mesh(U.cylGeo(0.052, 0.052, 0.03, 12), M('#fffaf0'), 0, has('tower') ? 0.41 : 0.17, 0, food);
        } else if (has('whisky', 'martini', 'mojito', 'lychee', 'sirapfizz', 'pepsi', 'air', 'bandung')) {
            const col = has('whisky') ? '#b8742a' : has('martini') ? '#d9a35a' : has('sirap', 'bandung') ? '#f2a0b5' : has('pepsi') ? '#3a2416' : has('lychee') ? '#f4eadf' : '#e8f6ff';
            if (has('martini')) {
                const cone = new THREE.Mesh(new THREE.ConeGeometry(0.07,0.07,14,1,true),new THREE.MeshToonMaterial({
                    color: '#e8f6ff',
                    gradientMap: U.grad,
                    transparent: true,
                    opacity: 0.4,
                    side: THREE.DoubleSide
                }));
                cone.rotation.x = Math.PI;
                cone.position.y = 0.15;
                g.add(cone);
                mesh(U.cylGeo(0.006, 0.006, 0.1, 5), M('#e8f6ff'), 0, 0.06, 0, g);
                mesh(U.cylGeo(0.05, 0.002, 0.05, 12), M(col), 0, 0.16, 0, food);
            } else {
                glass(has('whisky') ? 0.08 : 0.16, col, has('whisky') ? 0.04 : 0.05);
                if (has('mojito', 'lychee'))
                    mesh(new THREE.BoxGeometry(0.03,0.005,0.02), M('#3fa66a'), 0.01, 0.15, 0, food);
            }
        } else if (has('lapis', 'onde', 'serimuka', 'karipap', 'kuih')) {
            plate(0.15);
            for (let k = 0; k < 4; k++) {
                const x = -0.05 + (k % 2) * 0.07
                  , z = -0.03 + Math.floor(k / 2) * 0.06;
                if (has('onde')) {
                    mesh(U.sphereGeo(0.025, 7), M('#5aa64a'), x, 0.05, z, food);
                    mesh(U.sphereGeo(0.01, 4), M('#fffaf0'), x, 0.075, z, food);
                } else if (has('karipap')) {
                    const c = mesh(new THREE.SphereGeometry(0.035,8,6,0,Math.PI), M('#e0a83a'), x, 0.035, z, food);
                    c.rotation.x = -Math.PI / 2;
                } else
                    for (let l = 0; l < 4; l++)
                        mesh(new THREE.BoxGeometry(0.05,0.01,0.04), M(has('serimuka') ? (l < 2 ? '#fffaf0' : '#3fa66a') : ['#e0473a', '#ffffff', '#3fa66a', '#e0473a'][l]), x, 0.035 + l * 0.01, z, food);
            }
        } else if (has('bkt', 'sup')) {
            soup(has('bkt') ? '#5a3a24' : '#e8d49a');
            chunks(4, '#8a5a35', 0.03, 0.05, 0, 0);
            if (has('dry'))
                food.children[0].material = M('#3a2416');
        } else if (has('yauchar')) {
            plate();
            for (let k = 0; k < 2; k++) {
                const y = mesh(U.roundedBox(0.2, 0.035, 0.04, 0.015), M('#d9963a'), 0, 0.04 + k * 0.03, -0.02 + k * 0.04, food);
                y.rotation.y = 0.3;
            }
        } else if (has('pot')) {
            mesh(U.sphereGeo(0.08, 10), M('#e8dcc0'), 0, 0.08, 0, g).scale.y = 0.85;
            mesh(U.cylGeo(0.012, 0.018, 0.08, 6), M('#e8dcc0'), 0.09, 0.1, 0, g).rotation.z = -0.8;
            mesh(U.sphereGeo(0.02, 6), M('#8a5a35'), 0, 0.15, 0, g);
            mesh(U.cylGeo(0.03, 0.025, 0.035, 10), M('#e8dcc0'), 0.13, 0.02, 0.07, food);
        } else if (has('kaya'))
            SPECIAL.toast();
        else if (has('hailam', 'rice', 'telurdadar', 'kuahcampur', 'kambing', 'sotong', 'coleslaw', 'sundae', 'telur')) {
            plate();
            if (has('hailam')) {
                for (let k = 0; k < 10; k++) {
                    const n = mesh(U.cylGeo(0.006, 0.006, 0.14, 4), M('#f2c14e'), Math.cos(k) * 0.03, 0.04, Math.sin(k * 1.7) * 0.03, food);
                    n.rotation.set(Math.PI / 2, k * 0.6, 0.2);
                }
                mesh(U.cylGeo(0.12, 0.12, 0.01, 12), M('#5a3a24'), 0, 0.03, 0, food);
            } else if (has('sundae')) {
                mesh(U.cylGeo(0.05, 0.035, 0.07, 12), M('#e8f6ff'), 0, 0.06, 0, food);
                mesh(U.sphereGeo(0.05, 8), M('#fff6e0'), 0, 0.11, 0, food);
                mesh(U.sphereGeo(0.03, 6), M('#e0c04a'), 0, 0.15, 0, food);
            } else if (has('coleslaw'))
                chunks(8, '#f2f2e0', 0.02, 0.05, 0, 0);
            else if (has('telur')) {
                egg(-0.03, 0);
                egg(0.05, 0.03);
            } else {
                rice(-0.02);
                if (has('kambing', 'sotong', 'kuah'))
                    mesh(U.cylGeo(0.11, 0.11, 0.008, 12), M('#c86a2a'), 0.02, 0.03, 0, food);
                if (has('kambing'))
                    chunks(3, '#6b2a14', 0.035, 0.04, 0.05, 0);
                if (has('sotong'))
                    chunks(3, '#f2d0b0', 0.03, 0.04, 0.05, 0);
            }
        } else {
            plate();
            const f = mesh(U.sphereGeo(0.09, 10), M('#e8a83a'), 0, 0.05, 0, food);
            f.scale.y = 0.5;
        }
        g.userData.eat = k => {
            food.scale.setScalar(Math.max(0.01, 1 - k));
            food.visible = k < 0.98;
        }
        ;
        g.traverse(o => {
            if (o.isMesh)
                o.castShadow = true;
        }
        );
        return g;
    }
    ;
    // a 96×96 3D picture of a dish for the bag / peti / trade slots (rendered once per dish, then cached as an image)
    const iconCache = {};
    let IR = null
      , isc = null
      , icam = null;
    MGC.dishIcon = function(id) {
        if (iconCache[id] !== undefined)
            return iconCache[id];
        try {
            if (!IR) {
                IR = new THREE.WebGLRenderer({
                    antialias: true,
                    alpha: true,
                    preserveDrawingBuffer: true
                });
                IR.setPixelRatio(1);
                IR.setSize(96, 96);
                IR.setClearColor(0x000000, 0);
                isc = new THREE.Scene();
                isc.add(new THREE.HemisphereLight('#fff6e0','#a08870',1.0));
                const d = new THREE.DirectionalLight('#ffffff',0.6);
                d.position.set(2, 4, 3);
                isc.add(d);
                icam = new THREE.PerspectiveCamera(30,1,0.01,50);
            }
            const g = MGC.makeDish(id);
            isc.add(g);
            const box = new THREE.Box3().setFromObject(g)
              , c = box.getCenter(new THREE.Vector3())
              , sz = box.getSize(new THREE.Vector3())
              , r = Math.max(0.08, sz.length() * 0.5);
            const dist = r / Math.sin(THREE.MathUtils.degToRad(15)) * 0.78;
            // (fills the slot)
            icam.position.set(c.x + dist * 0.62, c.y + dist * 0.55, c.z + dist * 0.62);
            icam.lookAt(c);
            IR.render(isc, icam);
            const url = IR.domElement.toDataURL();
            isc.remove(g);
            g.traverse(o => {
                if (o.geometry)
                    o.geometry.dispose();
            }
            );
            return (iconCache[id] = url);
        } catch (e) {
            return (iconCache[id] = null);
        }
    }
    ;
}
)();
