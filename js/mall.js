// Suria KLCC: the 5-floor mall under the Twin Petro Towers. Data only: the floors, the shops on each (parody names) and
// what each one sells. interior.js builds the floors from this; game.js runs the shops.
// Item entries:  fit {st:[shirtStyle…], cols:[shirt colour…], p}  · pants {cols, p} · bot {b:[bottom…], p} · hat {h:[…], p}
//                shoe {cols, p} · sst {st:[shoeStyle…], p} · bag {b:[…], p:[…]} · acc {a:[…], p:[…]} · gls {g:[…], p:[…]}
//                furn {ids:[…]} (home items, see MGC.FURNITURE 'ml_*' / 'dk_*') · food {list:[[name, price, hp, drink?]]}
//                deco {walls:[…], floors:[…]} (wall paint / wallpaper and floor tiles, see MGC.HOME_WALLS / HOME_FLOORS)
(function() {
    const MGC = (window.MGC = window.MGC || {});
    const F = (name, theme, shops) => ({
        name,
        theme,
        shops
    });
    MGC.MALL = [F('Concourse · Fashion', 'fashion', [{
        id: 'padina',
        name: 'PADINA',
        color: '#1b1f2a',
        fg: '#ffffff',
        cat: 'fashion',
        blurb: 'Smart local basics',
        items: [{
            k: 'fit',
            st: [0, 3, 7],
            cols: [0, 6, 3, 11],
            p: 49.9
        }, {
            k: 'pants',
            cols: [0, 1, 2],
            p: 79.9
        }, {
            k: 'bot',
            b: [1, 2],
            p: 69.9
        }]
    }, {
        id: 'uniklo',
        name: 'UNIKLO',
        color: '#e60012',
        fg: '#ffffff',
        cat: 'fashion',
        blurb: 'Every colour of tee',
        items: [{
            k: 'fit',
            st: [0, 2],
            cols: [0, 1, 2, 3, 4, 6, 8, 9],
            p: 39.9
        }, {
            k: 'pants',
            cols: [0, 1, 3],
            p: 99.9
        }]
    }, {
        id: 'zarra',
        name: 'ZARRA',
        color: '#111111',
        fg: '#ffffff',
        cat: 'fashion',
        blurb: 'Runway looks',
        items: [{
            k: 'fit',
            st: [3, 6, 11, 13],
            cols: [6, 0, 5, 7],
            p: 159
        }, {
            k: 'bot',
            b: [0, 1],
            p: 179
        }, {
            k: 'hat',
            h: [4, 10],
            p: 89
        }]
    }, {
        id: 'hn',
        name: 'H&N',
        color: '#e50010',
        fg: '#ffffff',
        cat: 'fashion',
        blurb: 'Cheap & cheerful',
        items: [{
            k: 'fit',
            st: [0, 2, 8],
            cols: [1, 4, 5, 9],
            p: 35.9
        }, {
            k: 'hat',
            h: [2, 3],
            p: 29.9
        }]
    }, {
        id: 'cottonup',
        name: 'COTTON UP',
        color: '#2a5d8f',
        fg: '#ffffff',
        cat: 'fashion',
        blurb: 'Comfy everyday',
        items: [{
            k: 'fit',
            st: [0, 2],
            cols: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
            p: 29.9
        }, {
            k: 'bot',
            b: [2],
            p: 49.9
        }, {
            k: 'gls',
            g: [2],
            p: [39.9]
        }]
    }, {
        id: 'batiklane',
        name: 'BATIK LANE',
        color: '#8a3b12',
        fg: '#ffe7b0',
        cat: 'fashion',
        blurb: 'Baju raya & batik',
        items: [{
            k: 'fit',
            st: [1, 4, 7, 9, 11, 12],
            cols: [1, 3, 8, 9],
            p: 129
        }, {
            k: 'hat',
            h: [1, 7],
            p: 35
        }]
    }, {
        id: 'sunnyhut',
        name: 'SUNNY HUT',
        color: '#f0a23c',
        fg: '#24304f',
        cat: 'jewel',
        kiosk: true,
        blurb: 'Sunglasses & specs',
        items: [{
            k: 'gls',
            g: [2, 1],
            p: [249, 189]
        }]
    }, ]), F('Level 1 · Shoes, Bags & Accessories', 'accessories', [{
        id: 'charliekate',
        name: 'CHARLIE & KATE',
        color: '#c9a26a',
        fg: '#2c2620',
        cat: 'bags',
        blurb: 'Heels, loafers & bags',
        items: [{
            k: 'sst',
            st: [3, 4, 0],
            p: 159
        }, {
            k: 'bag',
            b: [11, 12],
            p: [299, 359]
        }]
    }, // (their own bags: 11 bow mini, 12 woven shoulder)
    {
        id: 'vinchi',
        name: 'VINCHI',
        color: '#e46a8c',
        fg: '#ffffff',
        cat: 'shoes',
        blurb: 'Pretty shoes, nice price',
        items: [{
            k: 'sst',
            st: [3, 1, 0],
            p: 79.9
        }, {
            k: 'shoe',
            cols: [0, 1, 2, 3, 4],
            p: 69.9
        }]
    }, {
        id: 'bota',
        name: 'BOTA',
        color: '#c8102e',
        fg: '#ffffff',
        cat: 'shoes',
        blurb: 'School shoes to capal',
        items: [{
            k: 'sst',
            st: [0, 2, 4, 1],
            p: 89.9
        }, {
            k: 'shoe',
            cols: [1, 4, 0],
            p: 99.9
        }]
    }, {
        id: 'couch',
        name: 'COUCH',
        color: '#3b2a20',
        fg: '#f2d9a6',
        cat: 'bags',
        blurb: 'Leather handbags',
        items: [{
            k: 'bag',
            b: [7, 8, 9, 10],
            p: [1290, 1590, 1890, 1490]
        }]
    }, // (their own designs 7-10: not the Lui Vuitong / Gucci-ah bags)
    {
        id: 'pandoro',
        name: 'PANDORO',
        color: '#f2c6d0',
        fg: '#5a2a3a',
        cat: 'jewel',
        blurb: 'Charms & gold',
        items: [{
            k: 'acc',
            a: [5, 4, 6, 1],
            p: [329, 459, 899, 59]
        }]
    }, {
        id: 'nowera',
        name: 'NOW ERA',
        color: '#1b1f2a',
        fg: '#ffd34d',
        cat: 'hats',
        blurb: 'Caps & bucket hats',
        items: [{
            k: 'hat',
            h: [2, 3, 10],
            p: 129
        }]
    }, {
        id: 'tisso',
        name: 'TISSO',
        color: '#b8202a',
        fg: '#ffffff',
        cat: 'jewel',
        kiosk: true,
        blurb: 'Swiss-ish watches',
        items: [{
            k: 'acc',
            a: [3],
            p: [1290]
        }]
    }, ]), F('Level 2 · Toys & Cute Things', 'toys', [{
        id: 'toyzarus',
        name: 'TOYZ ARE US',
        color: '#2a6fd6',
        fg: '#ffd34d',
        cat: 'toys',
        blurb: 'Every kid’s dream',
        items: [{
            k: 'furn',
            ids: ['ml_robot', 'ml_dino', 'ml_rocket', 'ml_train', 'ml_ducky']
        }]
    }, {
        id: 'brikko',
        name: 'BRIKKO',
        color: '#ffd34d',
        fg: '#c8102e',
        cat: 'toys',
        blurb: 'Build anything',
        items: [{
            k: 'furn',
            ids: ['ml_castle', 'ml_rubik', 'ml_dollhouse']
        }]
    }, {
        id: 'minisu',
        name: 'MINISU',
        color: '#e2231a',
        fg: '#ffffff',
        cat: 'cute',
        blurb: 'Kawaii everything',
        items: [{
            k: 'furn',
            ids: ['ml_capybara', 'ml_bunny', 'ml_cloudlamp', 'ml_panda', 'th_katilawan', 'th_sofapink', 'th_solek', 'th_rakpelangi', 'th_lampubulan', 'th_permaidanihati']
        }, {
            k: 'deco',
            walls: ['awanpastel', 'jalur', 'lavender'],
            floors: ['pastelkayu', 'marmarpink']
        }]
    }, {
        id: 'daisu',
        name: 'DAISU · RM5.90',
        color: '#d6006f',
        fg: '#ffffff',
        cat: 'cute',
        blurb: 'Everything RM 5.90',
        items: [{
            k: 'furn',
            ids: ['ml_cactus', 'ml_mushroom', 'ml_snowglobe', 'ml_candle']
        }]
    }, {
        id: 'smiggy',
        name: 'SMIGGY',
        color: '#7a3ec2',
        fg: '#ffffff',
        cat: 'cute',
        blurb: 'Desk & room fun',
        items: [{
            k: 'furn',
            ids: ['ml_globe', 'ml_clock', 'ml_photo']
        }]
    }, {
        id: 'kinokuniyo',
        name: 'KINOKUNIYO BOOKS',
        color: '#1f4e9c',
        fg: '#ffffff',
        cat: 'books',
        blurb: 'Books & manga',
        items: [{
            k: 'furn',
            ids: ['ml_books']
        }]
    }, {
        id: 'popmarto',
        name: 'POPMARTO',
        color: '#111111',
        fg: '#ff3fa4',
        cat: 'cute',
        kiosk: true,
        blurb: 'Blind-box figures',
        items: [{
            k: 'furn',
            ids: ['ml_figure']
        }]
    }, ]), F('Level 3 · Home & Electronics', 'home', [{
        id: 'harveynormal',
        name: 'HARVEY NORMAL',
        color: '#c8102e',
        fg: '#ffffff',
        cat: 'tech',
        blurb: 'Big TVs, big deals',
        items: [{
            k: 'furn',
            ids: ['ml_tv75', 'ml_washer', 'ml_aircond']
        }]
    }, {
        id: 'machinez',
        name: 'MACHINEZ',
        color: '#4a4f58',
        fg: '#ffffff',
        cat: 'tech',
        blurb: 'Laptops, speakers & 🎮 gamer rooms',
        items: [{
            k: 'furn',
            ids: ['ml_laptopdesk', 'ml_speaker', 'th_mejagaming', 'th_heksa', 'th_rakfigura', 'th_lampurgb', 'th_beanbaggamer']
        }, {
            k: 'deco',
            walls: ['gelapneon', 'langit', 'geometri'],
            floors: ['karpetgamer', 'terrazzogelap']
        }]
    }, {
        id: 'samsong',
        name: 'SAMSONG',
        color: '#1428a0',
        fg: '#ffffff',
        cat: 'tech',
        blurb: 'Game & clean',
        items: [{
            k: 'furn',
            ids: ['ml_console', 'ml_robovac']
        }]
    }, {
        id: 'senhang',
        name: 'SENHANG',
        color: '#e2231a',
        fg: '#ffffff',
        cat: 'tech',
        blurb: 'Kitchen appliances',
        items: [{
            k: 'furn',
            ids: ['ml_ricecooker', 'ml_microwave', 'ml_airfryer', 'ml_coffee']
        }]
    }, {
        id: 'mooji',
        name: 'MOOJI',
        color: '#7a1f1f',
        fg: '#ffffff',
        cat: 'home',
        blurb: 'Simple living',
        items: [{
            k: 'furn',
            ids: ['ml_rug', 'ml_mirror', 'ml_plant', 'dk_sofajp', 'dk_mejarendah', 'dk_lantern', 'dk_cermin', 'dk_bonsai']
        }, {
            k: 'deco',
            walls: ['putih', 'beige', 'sage', 'konkrit', 'panelkayu', 'jubindapur', 'geometri'],
            floors: ['oak', 'herringbone', 'simen', 'marmar', 'heksagon', 'kayukelabu', 'karpetkelabu']
        }]
    }, {
        id: 'hommie',
        name: 'HOMMIE LIVING',
        color: '#f2c230',
        fg: '#24304f',
        cat: 'home',
        blurb: 'Comfy rooms',
        items: [{
            k: 'furn',
            ids: ['ml_beanbag', 'ml_bed', 'ml_gamingchair', 'ml_neon', 'dk_kerusitelur', 'dk_terrazzo', 'dk_pendant', 'dk_pisang', 'dk_permaidani', 'th_rakpaip', 'th_sofakulit', 'th_edison', 'th_mejapalet', 'th_kerusibar', 'th_papanopen']
        }, {
            k: 'deco',
            walls: ['bata'],
            floors: []
        }, {
            k: 'deco',
            walls: ['terracotta', 'biru', 'mustard', 'pink', 'tropika', 'coral', 'bunga'],
            floors: ['terrazzo', 'teraco', 'walnut', 'buluh', 'mozekbiru', 'chevron']
        }]
    }, {
        id: 'dyzon',
        name: 'DYZON',
        color: '#6b2a8e',
        fg: '#ffffff',
        cat: 'tech',
        kiosk: true,
        blurb: 'Bladeless fans',
        items: [{
            k: 'furn',
            ids: ['ml_fanstand']
        }]
    }, ]), F('Level 4 · Food Hall', 'food', [{
        id: 'madamkuan',
        name: "MADAM KUAN'S",
        color: '#6b8e23',
        fg: '#ffffff',
        cat: 'food',
        blurb: 'Malaysian classics',
        items: [{
            k: 'food',
            list: [['Nasi Lemak Special', 18.9, 70], ['Nasi Bojari', 24.9, 85], ['Rendang Ayam + Nasi', 22.9, 80], ['Cendol', 9.9, 20, 1]]
        }]
    }, {
        id: 'secretresipi',
        name: 'SECRET RESIPI',
        color: '#6b4428',
        fg: '#ffe7b0',
        cat: 'food',
        blurb: 'Cakes & tea',
        items: [{
            k: 'food',
            list: [['Chocolate Indulgence slice', 14.5, 30], ['Blueberry Cheesecake', 15.5, 30], ['Iced Lemon Tea', 7.9, 10, 1]]
        }]
    }, {
        id: 'starbak',
        name: 'STARBAK COFFEE',
        color: '#00704a',
        fg: '#ffffff',
        cat: 'food',
        blurb: 'Coffee & frappes',
        items: [{
            k: 'food',
            list: [['Iced Caramel Latte', 17.9, 15, 1], ['Matcha Frappe', 19.9, 15, 1], ['Butter Croissant', 9.5, 20]]
        }]
    }, {
        id: 'uncleann',
        name: "UNCLE ANN'S",
        color: '#1f4e9c',
        fg: '#ffd34d',
        cat: 'food',
        blurb: 'Warm pretzels',
        items: [{
            k: 'food',
            list: [['Original Pretzel', 8.9, 25], ['Cinnamon Sugar Pretzel', 9.9, 25], ['Lemonade', 7.5, 10, 1]]
        }]
    }, {
        id: 'baskinrobin',
        name: 'BASKIN ROBIN',
        color: '#e0447a',
        fg: '#ffffff',
        cat: 'food',
        blurb: '31 flavours-ish',
        items: [{
            k: 'food',
            list: [['Single scoop', 9.9, 10, 1], ['Double scoop', 16.9, 20, 1], ['Banana split', 22.9, 30]]
        }]
    }, {
        id: 'tgb',
        name: 'TGB CINEMAS',
        color: '#c8102e',
        fg: '#ffd34d',
        cat: 'food',
        blurb: 'Movies coming soon · popcorn now',
        items: [{
            k: 'food',
            list: [['Popcorn + drink combo', 18.0, 25, 1], ['Nachos', 12.0, 20]]
        }]
    }, {
        id: 'kopikenang',
        name: 'KOPI KENANG',
        color: '#b0703a',
        fg: '#ffffff',
        cat: 'food',
        kiosk: true,
        blurb: 'Kopi susu gula aren',
        items: [{
            k: 'food',
            list: [['Kopi Kenang Mantan', 13.9, 12, 1], ['Aren Latte', 14.9, 12, 1]]
        }]
    }, ]), ];
    // street shops outside the mall (shophouse rows) that sell the same kinds of things; game.js browses them like a mall shop
    MGC.STREET_SHOPS = {
        kedaimainan: {
            id: 'kedaimainan',
            name: 'Kedai Mainan',
            blurb: 'Mainan budak-budak & kenangan zaman kecil',
            items: [{
                k: 'furn',
                ids: ['ml_teddy', 'ml_gasing', 'ml_rccar', 'ml_wau', 'ml_ducky', 'ml_rubik', 'ml_robot', 'ml_dino']
            }]
        },
        kedaiemas: {
            id: 'kedaiemas',
            name: 'Kedai Emas',
            blurb: 'Emas 916 · cincin, rantai, gelang · 👑 Koleksi Rumah Mewah',
            items: [{
                k: 'acc',
                a: [7, 8, 4, 5, 6, 3],
                p: [389, 299, 1290, 459, 2190, 690]
            }, {
                k: 'furn',
                ids: ['th_chesterfield', 'th_candelier', 'th_mejamarmar', 'th_pasuemas', 'th_cerminbarok', 'th_piano']
            }, {
                k: 'deco',
                walls: ['damask', 'songketdinding', 'kayugelap'],
                floors: ['marmarhitam', 'marmarpink', 'maroko']
            }]
        },
    };
    MGC.mallShop = id => {
        if (MGC.STREET_SHOPS[id])
            return Object.assign({
                floor: 0,
                street: true
            }, MGC.STREET_SHOPS[id]);
        for (let f = 0; f < MGC.MALL.length; f++) {
            const s = MGC.MALL[f].shops.find(q => q.id === id);
            if (s)
                return Object.assign({
                    floor: f + 1
                }, s);
        }
        return null;
    }
    ;
}
)();
