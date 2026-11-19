// Hidden skills & drawbacks. Custom characters roll one of each; special editions have fixed ones.
(function() {
    const MGC = (window.MGC = window.MGC || {});

    // mods are multipliers (or flags) read by the game: see MGC.traitMods
    MGC.PERKS = [{
        id: 'lidah_mamak',
        name: 'Lidah Mamak',
        text: 'Food and drinks heal 50% more HP',
        mods: {
            foodHeal: 1.5
        }
    }, {
        id: 'jimat_minyak',
        name: 'Jimat Minyak',
        text: 'Your car and motor use 25% less petrol',
        mods: {
            petrolUse: 0.75
        }
    }, {
        id: 'tangan_emas',
        name: 'Tangan Emas',
        text: 'Car and motor repairs cost half price',
        mods: {
            repairPrice: 0.5
        }
    }, {
        id: 'kaki_lari',
        name: 'Kaki Lari',
        text: 'Sprinting drains stamina 30% slower',
        mods: {
            sprintDrain: 0.7
        }
    }, {
        id: 'mulut_manis',
        name: 'Mulut Manis',
        text: 'Sweet talker: crime stars fade twice as fast',
        mods: {
            crimeDecay: 2
        }
    }, {
        id: 'rezeki',
        name: 'Rezeki Murah',
        text: 'You sometimes find coins on the pavement',
        mods: {
            coins: 1
        }
    }, {
        id: 'pandai_tawar',
        name: 'Pandai Tawar',
        text: 'Expert haggler: everything costs 15% less',
        mods: {
            prices: 0.85
        }
    }, {
        id: 'rempit_reflex',
        name: 'Rempit Reflex',
        text: 'Car and motor top speed +10%',
        mods: {
            topSpeed: 1.1
        }
    }, {
        id: 'kereta_kebal',
        name: 'Kereta Kebal',
        text: 'Your car takes 40% less crash damage',
        mods: {
            carDamage: 0.6
        }
    }, {
        id: 'otak_geliga',
        name: 'Otak Geliga',
        text: 'Quick learner: +20% XP from quests',
        mods: {
            xp: 1.2
        }
    }, {
        id: 'orang_dalam',
        name: 'Ada Orang Dalam',
        text: 'Knows people: bail costs 50% less',
        mods: {
            bail: 0.5
        }
    }, {
        id: 'lompat_kijang',
        name: 'Lompat Kijang',
        text: 'Jump 40% higher',
        mods: {
            jump: 1.4
        }
    }, ];
    MGC.DRAWBACKS = [{
        id: 'kaki_bangku',
        name: 'Kaki Bangku',
        text: 'Couch potato: max stamina −25%',
        mods: {
            staminaMax: 0.75
        }
    }, {
        id: 'selalu_lapar',
        name: 'Selalu Lapar',
        text: 'Always hungry: lose 1 HP every 30 s until you eat',
        mods: {
            hunger: 1
        }
    }, {
        id: 'kaki_tekan',
        name: 'Kaki Tekan',
        text: 'Lead foot: your car uses 25% more petrol',
        mods: {
            petrolUse: 1.25
        }
    }, {
        id: 'muka_suspek',
        name: 'Muka Suspek',
        text: 'Suspicious face: crime stars fade half as fast',
        mods: {
            crimeDecay: 0.5
        }
    }, {
        id: 'boros',
        name: 'Boros',
        text: 'Big spender: everything costs 15% more',
        mods: {
            prices: 1.15
        }
    }, {
        id: 'sial_parking',
        name: 'Sial Parking',
        text: 'Parking curse: your car takes 40% more crash damage',
        mods: {
            carDamage: 1.4
        }
    }, {
        id: 'lambat_faham',
        name: 'Lambat Faham',
        text: 'Slow learner: −15% XP from quests',
        mods: {
            xp: 0.85
        }
    }, {
        id: 'tak_pandai_drive',
        name: 'Lesen Terbang',
        text: '"Flying licence": stiffer steering, driving stars grow 50% slower',
        mods: {
            drivingSkill: 0.5,
            steer: 0.75
        }
    }, {
        id: 'lupa_dompet',
        name: 'Lupa Dompet',
        text: 'Forgot your wallet: start with only RM 1,000 instead of RM 2,000',
        mods: {
            startMoney: 0.5
        }
    }, {
        id: 'magnet_saman',
        name: 'Magnet Saman',
        text: 'Speed-trap magnet: the speed camera catches you above 65 km/h instead of 80 (85 instead of 100 by the coast)',
        mods: {
            speedTrap: 1
        }
    }, ];

    // Special edition characters: a fixed skill + drawback (instead of random traits), a signature look and a starting bonus.
    MGC.SPECIALS = [{
        id: 'datuk',
        name: 'Datuk Bossman',
        skill: 'Kebal Lokap: never goes to the lokap. When caught, pay RM 1 "duit kopi" in the patrol car and walk free (short of cash: lokap)',
        drawback: 'Bad reputation: fame from quests −50%',
        mods: {
            noJail: 1,
            fameGain: 0.5
        },
        look: {
            shirtStyle: 1,
            shirt: 6,
            pants: 1,
            headwear: 1,
            glasses: 1,
            body: 2,
            facialHair: 1
        }
    }, {
        id: 'rempit',
        name: 'Mat Rempit',
        skill: 'Raja Jalan: any motor you ride is 15% faster and takes 30% less crash damage',
        drawback: 'Magnet Saman: the speed camera catches you above 65 km/h instead of 80 (85 instead of 100 by the coast)',
        mods: {
            speedTrap: 1,
            bikeTop: 1.15,
            bikeDamage: 0.7
        },
        /* (was max HP −20%: with HP now +2 a level that cut too deep) */
        look: {
            shirtStyle: 2,
            shirt: 1,
            pants: 0,
            headwear: 3,
            glasses: 2
        }
    }, // no starter bike look: it clashed with the bike you had when you switched character
    {
        id: 'ahbeng',
        name: 'Lala Ah Beng',
        skill: 'Kaki Modify: car paint, rims, ekzos, body kits and tint at the bengkel are 40% off',
        drawback: 'Kaki Tekan: revs too much, your car and motor use 25% more petrol',
        mods: {
            modPrice: 0.6,
            petrolUse: 1.25
        },
        look: {
            shirtStyle: 0,
            shirt: 4,
            pants: 2,
            hairStyle: 1,
            hairColor: 3,
            glasses: 2
        },
        enforce: ['hairStyle', 'hairColor']
    }, {
        id: 'ahlian',
        name: 'Ah Lian',
        skill: 'Loves to gossip: lung capacity starts maxed (3 stars)',
        drawback: 'Stops to gossip: walks 10% slower',
        mods: {
            walk: 0.9
        },
        look: {
            gender: 1,
            shirtStyle: 0,
            shirt: 5,
            pants: 5,
            hairStyle: 3,
            hairColor: 4,
            glasses: 2
        },
        start: {
            skills: {
                lung: 2
            }
        }
    }, {
        id: 'polis',
        name: 'Polis',
        skill: 'Side income: press E beside a stopped car to issue a saman (RM 20–50)',
        drawback: 'Cannot commit any crime',
        mods: {
            noCrime: 1,
            saman: 1
        },
        look: {
            uniform: 'polis'
        }
    }, {
        id: 'anneh',
        name: 'Mamak Anneh',
        skill: 'Earns +20% wages working the roti canai shift at the mamak',
        drawback: 'Always at the tawa: fame from quests −20%',
        mods: {
            mamakPay: 1.2,
            fameGain: 0.8
        },
        look: {
            skin: 7,
            shirtStyle: 0,
            shirt: 0,
            pants: 3,
            facialHair: 1,
            hairStyle: 0,
            hairColor: 0,
            brows: 1
        },
        enforce: ['skin']
    }, {
        id: 'ahlong',
        name: 'Ah Long',
        skill: 'Debt collector: pickpocketing takes more money (towards the RM 10 top) and works more often',
        drawback: 'Every crime earns double stars',
        mods: {
            pickpocket: 1.25,
            pickAmount: 1.5,
            doubleStars: 1
        },
        look: {
            shirtStyle: 3,
            shirt: 6,
            pants: 1,
            glasses: 2,
            hairStyle: 7
        }
    }, {
        id: 'grob',
        name: 'Grob Rider',
        skill: 'Driving starts at 3 stars, and Grob delivery jobs pay +30%',
        drawback: 'None',
        mods: {
            grobPay: 1.3
        },
        look: {
            shirtStyle: 2,
            shirt: 2,
            pants: 1,
            headwear: 6,
            helmetColor: '#00b14f'
        },
        start: {
            skills: {
                driving: 2
            }
        }
    }, {
        id: 'makcik',
        name: 'Mak Cik Bawang',
        skill: 'Hears all the gossip: every polis on foot shows on your minimap',
        drawback: 'Stops to chat: walks 15% slower',
        mods: {
            seeCops: 1,
            walk: 0.85
        },
        look: {
            gender: 1,
            shirtStyle: 4,
            shirt: 8,
            pants: 3,
            headwear: 5,
            glasses: 1,
            body: 2
        }
    }, {
        id: 'uncle',
        name: 'Uncle Kopitiam',
        skill: 'Knows every stall: food and drinks are half price',
        drawback: 'Too much kopi-O: max stamina −20%',
        mods: {
            foodPrice: 0.5,
            staminaMax: 0.8
        },
        look: {
            shirtStyle: 0,
            shirt: 0,
            pants: 3,
            hairStyle: 5,
            hairColor: 6,
            glasses: 1,
            body: 2
        }
    }, // ✨ the 8 newer special editions (RM 18.90 each): their signature props are in character.js addSignature
    {
        id: 'bomba',
        name: 'Abang Bomba',
        skill: 'Wira Api: max HP +30%',
        drawback: 'Pegawai beruniform: bail costs 2×',
        mods: {
            hpMax: 1.3,
            bail: 2
        },
        look: {
            shirtStyle: 0,
            shirt: 6,
            pants: 6,
            hairStyle: 4,
            hairColor: 0,
            brows: 1,
            pattern: 0,
            bottom: 0,
            acc: 0,
            shoeStyle: 4,
            shoes: 1
        }
    }, {
        id: 'cikgu',
        name: 'Cikgu Disiplin',
        skill: 'Rotan Sakti: +25% XP from everything',
        drawback: 'Garang: fame from quests −20%',
        mods: {
            xp: 1.25,
            fameGain: 0.8
        },
        look: {
            shirtStyle: 7,
            shirt: 9,
            pants: 1,
            glasses: 1,
            hairStyle: 0,
            hairColor: 7,
            facialHair: 1,
            shoeStyle: 4,
            shoes: 1,
            bottom: 0,
            acc: 3
        }
    }, {
        id: 'kakviral',
        name: 'Kak Viral',
        skill: 'FYP: fame from quests +50%',
        drawback: 'Shopaholic: everything costs 15% more',
        mods: {
            fameGain: 1.5,
            prices: 1.15
        },
        look: {
            gender: 1,
            shirtStyle: 0,
            shirt: 5,
            pants: 5,
            hairStyle: 6,
            hairColor: 3,
            glasses: 2,
            eyes: 1,
            pattern: 0,
            bottom: 1,
            acc: 8,
            shoeStyle: 0,
            shoes: 0
        }
    }, {
        id: 'mekanik',
        name: 'Abang Mekanik',
        skill: 'Tangan Bengkel: repairs 50% off and 20% less crash damage',
        drawback: 'Kasut besi: walks 10% slower',
        mods: {
            repairPrice: 0.5,
            carDamage: 0.8,
            walk: 0.9
        },
        look: {
            shirtStyle: 0,
            shirt: 1,
            pants: 0,
            headwear: 3,
            hairStyle: 0,
            hairColor: 0,
            pattern: 0,
            bottom: 0,
            acc: 0,
            shoeStyle: 0,
            shoes: 1
        }
    }, {
        id: 'jaguh',
        name: 'Jaguh Kampung',
        skill: 'Stamina kuda: max stamina +30% and sprinting uses 25% less',
        drawback: 'Diet: food heals 25% less',
        mods: {
            staminaMax: 1.3,
            sprintDrain: 0.75,
            foodHeal: 0.75
        },
        look: {
            shirtStyle: 8,
            shirt: 4,
            pants: 1,
            bottom: 2,
            shoes: 2,
            shoeStyle: 0,
            hairStyle: 1,
            hairColor: 0,
            body: 0,
            pattern: 0,
            acc: 0
        }
    }, {
        id: 'guard',
        name: 'Pak Guard',
        skill: 'Mata Helang: wanted stars fade twice as fast',
        drawback: 'Kena saman: bail costs 50% more',
        mods: {
            crimeDecay: 2,
            bail: 1.5
        },
        look: {
            shirtStyle: 3,
            shirt: 11,
            pants: 1,
            headwear: 2,
            shoeStyle: 4,
            shoes: 1,
            facialHair: 1,
            hairColor: 7,
            pattern: 0,
            bottom: 0,
            acc: 3
        }
    }, {
        id: 'backpacker',
        name: 'Mat Salleh Backpacker',
        skill: 'Kaki Jalan: walks 15% faster and jumps 20% higher',
        drawback: 'Harga pelancong: everything costs 20% more',
        mods: {
            walk: 1.15,
            jump: 1.2,
            prices: 1.2
        },
        look: {
            skin: 0,
            hairColor: 3,
            hairStyle: 0,
            headwear: 10,
            shirtStyle: 3,
            shirt: 9,
            pattern: 3,
            pants: 2,
            bottom: 2,
            shoeStyle: 1,
            shoes: 4,
            height: 2,
            acc: 0
        }
    }, {
        id: 'nurse',
        name: 'Kakak Nurse',
        skill: 'Rawatan Pantas: food and medicine heal 50% more',
        drawback: 'Syif malam: max stamina −15%',
        mods: {
            foodHeal: 1.5,
            medHeal: 1.5,
            staminaMax: 0.85
        },
        look: {
            gender: 1,
            shirtStyle: 3,
            shirt: 0,
            pants: 5,
            hairStyle: 3,
            hairColor: 0,
            pattern: 0,
            bottom: 0,
            acc: 0,
            shoeStyle: 0,
            shoes: 0
        }
    }, ];
    // the full fixed look of a special: their signature pieces over a base that is the same for everyone who picks them
    MGC.specialLook = function(sp) {
        let h = 7;
        for (const c of sp.id)
            h = (h * 31 + c.charCodeAt(0)) >>> 0;
        const rnd = () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296);
        const a = MGC.randomAppearance(rnd, {
            gender: sp.look.gender || 0
        });
        a.facialHair = 0;
        a.headwear = 0;
        a.glasses = 0;
        if ((sp.look.gender || 0) === 1)
            a.hairStyle = 2;
        delete a.name;
        delete a.traits;
        delete a.uniform;
        return Object.assign(a, sp.look, {
            sig: MGC.SPECIALS.indexOf(sp) + 1
        });
        // sig: their signature props + golden aura (character.js)
    }
    ;
    MGC.specialOf = t => (t && t.special ? MGC.SPECIALS.find(s => s.id === t.special) : null);

    const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];
    MGC.rollTraits = function(rnd=Math.random) {
        const perk = pick(MGC.PERKS, rnd);
        let drawback;
        // never pair two traits that touch the same stat
        for (let i = 0; i < 20; i++) {
            drawback = pick(MGC.DRAWBACKS, rnd);
            if (!Object.keys(drawback.mods).some(k => k in perk.mods))
                break;
        }
        return {
            perk: perk.id,
            drawback: drawback.id
        };
    }
    ;
    MGC.traitInfo = t => {
        const sp = MGC.specialOf(t);
        if (sp)
            return {
                special: sp,
                perk: {
                    name: sp.name,
                    text: sp.skill,
                    mods: {}
                },
                drawback: {
                    name: sp.drawback === 'None' ? 'None' : 'Drawback',
                    text: sp.drawback,
                    mods: {}
                }
            };
        return {
            perk: MGC.PERKS.find(p => p.id === (t && t.perk)) || MGC.PERKS[0],
            drawback: MGC.DRAWBACKS.find(d => d.id === (t && t.drawback)) || MGC.DRAWBACKS[0]
        };
    }
    ;
    // combined modifiers; get(key, default)
    MGC.traitMods = function(t) {
        const info = MGC.traitInfo(t)
          , m = {};
        for (const tr of [info.perk, info.drawback, info.special])
            if (tr)
                for (const k in tr.mods)
                    m[k] = (m[k] || 1) * tr.mods[k];
        if (info.special)
            m.lookLock = 1;
        // special edition characters keep their signature look and gender for good (only the name can change)
        return {
            get: (k, d=1) => (k in m ? m[k] : d),
            has: k => k in m
        };
    }
    ;
}
)();
