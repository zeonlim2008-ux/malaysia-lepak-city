// Multiplayer through the artifact "room": every player shares their state as presence (~10 times a second).
// Remote players are drawn with their own character and car; chat and attacks also travel in presence.
// Works for everyone the play link is shared with (signed-in). Falls back to single player when unavailable.
(function() {
    const MGC = (window.MGC = window.MGC || {});
    const U = MGC.util;
    const APP_KEYS = ['skin', 'hairColor', 'hairStyle', 'eyes', 'brows', 'mouth', 'facialHair', 'body', 'height', 'glasses', 'headwear', 'shirt', 'shirtStyle', 'pants', 'shoes', 'gender', 'bag'];
    const APP_KEYS2 = ['pattern', 'bottom', 'shoeStyle', 'acc', 'sig', 'mbC', 'mbP', 'mbS', 'mbG'];
    // (mb*: 🎁 Kotak Misteri prizes being worn, js/mystery.js)   // sent after the police flag (sig: which special edition, for their signature look)
    // which special edition I am, from my traits (a leftover app.sig from trying a special on in the creator used to put the
    // DATUK BOSSMAN tag and aura on a normal character in normal clothes); a look with no traits (another player's) keeps its sig
    const sigOf = app => app.traits ? (app.traits.special && MGC.SPECIALS ? MGC.SPECIALS.findIndex(q => q.id === app.traits.special) + 1 : 0) : (+app.sig || 0);
    // names and gang names go through the same swear filter as chat
    const politeName = s => MGC.chatFilter ? MGC.chatFilter.clean(s) : s;
    const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁯﻿]/g, '').slice(0, n);

    const SUP_COL = [null, '#c98a4a', '#9aa6b5', '#e9b949', '#8fc3dc', '#4fd6ff'];
    // supporter heart: bronze, silver, gold, platinum, diamond
    // Name tag. Top to bottom: [🏆 leaderboard ribbon: 👑 #n LEVEL · 🌟 #n FAME] above the plate (only for the top 3), then
    // the plate: ⚑ geng tab, the name line (✨ special, ❤ supporter, name, level) and ONE row of chips laid side by side:
    // special edition name · SUPPORTER · wanted stars. Every piece is measured and placed in its own spot, so a top-3 special
    // supporter shows all three badges together without anything overlapping. c.boxes lists where each piece went (tests).
    const RANK_COL = [null, '#ffd34d', '#e6edf5', '#f0b27a'];
    // ribbon text: #1 gold, #2 silver, #3 bronze
    function tagTexture(name, level, stars, me, geng, sup, sp, rank) {
        const rk = rank && (rank.lv || rank.fm) ? rank : null
          , TOPH = rk ? 30 : 0;
        const c = document.createElement('canvas');
        c.width = 320;
        c.height = 80 + TOPH;
        c.dataset.notr = '1';
        const x = c.getContext('2d')
          , boxes = [];
        c.boxes = boxes;
        const F = (w, px) => `${w} ${px}px Fredoka, Nunito, sans-serif`;
        const rr = (X, Y, W, H, R) => {
            x.beginPath();
            x.roundRect ? x.roundRect(X, Y, W, H, R) : x.rect(X, Y, W, H);
        }
        ;
        const fit = (parts, w0, px, min, max, gap) => {
            let w;
            for (; ; px--) {
                w = parts.reduce( (a, p) => {
                    x.font = F(800, p.big ? px + 4 : px);
                    return a + x.measureText(p.t).width + (p.pad || 0) * 2;
                }
                , 0) + gap * (parts.length - 1);
                x.font = F(800, px);
                if (w <= max || px <= min)
                    return {
                        px,
                        w
                    };
            }
        }
        ;
        x.textBaseline = 'middle';
        if (rk) {
            // 🏆 the ribbon: purple, its own row above everything else
            const parts = [];
            if (rk.lv)
                parts.push({
                    t: `👑 #${rk.lv} LEVEL`,
                    c: RANK_COL[rk.lv]
                });
            if (rk.fm)
                parts.push({
                    t: `🌟 #${rk.fm} FAME`,
                    c: RANK_COL[rk.fm]
                });
            const {px, w} = fit(parts, 0, 16, 10, 268, 16)
              , W = w + 30
              , X0 = 160 - W / 2;
            const g = x.createLinearGradient(0, 1, 0, 27);
            g.addColorStop(0, '#7a4be0');
            g.addColorStop(1, '#3b1f8a');
            x.fillStyle = g;
            rr(X0, 1, W, 26, 13);
            x.fill();
            x.strokeStyle = RANK_COL[Math.min(rk.lv || 9, rk.fm || 9)];
            x.lineWidth = 2.5;
            x.stroke();
            let cx = 160 - w / 2;
            x.textAlign = 'left';
            for (const p of parts) {
                const pw = x.measureText(p.t).width;
                x.fillStyle = p.c;
                x.fillText(p.t, cx, 14.5);
                boxes.push({
                    k: 'rank',
                    x: cx,
                    y: 14.5 - px / 2,
                    w: pw,
                    h: px
                });
                cx += pw + 16;
            }
            boxes.push({
                k: 'ribbon',
                x: X0,
                y: 1,
                w: W,
                h: 26,
                frame: true
            });
        }
        x.save();
        x.translate(0, TOPH);
        if (sp) {
            // ✨ special edition: a gold plate with a shine, so they stand out in a crowd
            const g = x.createLinearGradient(0, 8, 0, 72);
            g.addColorStop(0, '#fff3c4');
            g.addColorStop(0.45, '#f2c94c');
            g.addColorStop(1, '#c8902a');
            x.fillStyle = g;
            rr(4, 8, 312, 64, 30);
            x.fill();
            x.strokeStyle = me ? '#3fa66a' : '#7a5a10';
            x.lineWidth = 4;
            x.stroke();
        } else {
            x.fillStyle = me ? 'rgba(63,166,106,.92)' : 'rgba(255,250,240,.92)';
            rr(4, 8, 312, 64, 30);
            x.fill();
        }
        if (sup) {
            x.strokeStyle = SUP_COL[sup];
            x.lineWidth = 5;
            rr(6, 10, 308, 60, 28);
            x.stroke();
        }
        // ❤ supporter: a bronze / silver / gold ring
        boxes.push({
            k: 'plate',
            x: 4,
            y: 8 + TOPH,
            w: 312,
            h: 64,
            frame: true
        });
        // the chips row: each chip in its own pill, side by side
        const chips = [];
        if (sp)
            chips.push({
                t: String(sp).toUpperCase(),
                c: '#ffe9a8',
                bg: '#6b4a10',
                pad: 7,
                k: 'sp'
            });
        if (sup)
            chips.push({
                t: ['', 'SUPPORTER', 'SUPPORTER ★', 'SUPPORTER ★★', 'PLATINUM ★★★', 'DIAMOND 💎'][sup],
                c: '#2b2116',
                bg: SUP_COL[sup],
                pad: 7,
                k: 'sup'
            });
        if (stars)
            chips.push({
                t: '★'.repeat(stars),
                c: '#e0473a',
                k: 'stars',
                big: true
            });
        const g0 = geng && geng[0]
          , nameY = chips.length ? (g0 ? 36 : 31) : (g0 ? 42 : 40)
          , chipY = g0 ? 60 : 57;
        // name line, shrunk to fit when it's long
        const label = `${sp ? '✨' : ''}${sup ? '❤' : ''}${sp || sup ? ' ' : ''}${name}  Lv${level}`;
        let npx = 30;
        x.font = F(700, npx);
        while (x.measureText(label).width > 290 && npx > 18) {
            npx--;
            x.font = F(700, npx);
        }
        // drawn piece by piece so the ❤ takes its supporter colour (bronze / silver / gold) with a dark edge
        const nw = x.measureText(label).width
          , pre = sp ? '✨' : ''
          , heart = sup ? '❤' : ''
          , rest = label.slice(pre.length + heart.length);
        let lx = 160 - nw / 2;
        x.textAlign = 'left';
        const txtCol = sp ? '#4a2e05' : me ? '#fff' : '#3d3326';
        if (pre) {
            x.fillStyle = txtCol;
            x.fillText(pre, lx, nameY);
            lx += x.measureText(pre).width;
        }
        if (heart) {
            x.lineWidth = 3;
            x.strokeStyle = sp ? '#5a3a08' : '#3d3326';
            x.strokeText(heart, lx, nameY);
            x.fillStyle = SUP_COL[sup];
            x.fillText(heart, lx, nameY);
            lx += x.measureText(heart).width;
        }
        x.fillStyle = txtCol;
        x.fillText(rest, lx, nameY);
        boxes.push({
            k: 'name',
            x: 160 - nw / 2,
            y: nameY - npx * 0.42 + TOPH,
            w: nw,
            h: npx * 0.84
        });
        if (chips.length) {
            const {px, w} = fit(chips, 0, 13, 9, 276, 6);
            let cx = 160 - w / 2;
            x.textAlign = 'left';
            for (const ch of chips) {
                x.font = F(800, ch.big ? px + 4 : px);
                const tw = x.measureText(ch.t).width
                  , cw = tw + (ch.pad || 0) * 2
                  , ch_h = px + 5;
                if (ch.bg) {
                    x.fillStyle = ch.bg;
                    rr(cx, chipY - ch_h / 2, cw, ch_h, ch_h / 2);
                    x.fill();
                    if (sp && ch.k === 'sup') {
                        x.strokeStyle = '#6b4a10';
                        x.lineWidth = 2;
                        x.stroke();
                    }
                }
                // (a gold chip on the gold plate gets a dark edge)
                x.fillStyle = ch.c;
                x.fillText(ch.t, cx + (ch.pad || 0), chipY + 0.5);
                boxes.push({
                    k: ch.k,
                    t: ch.t,
                    x: cx,
                    y: chipY - ch_h / 2 + TOPH,
                    w: cw,
                    h: ch_h
                });
                cx += cw + 6;
            }
        }
        if (g0) {
            // ⚑ geng tab on top of the plate
            x.font = F(800, 15);
            const gt = `⚑ ${String(geng[0]).slice(0, 16).toUpperCase()}`;
            x.fillStyle = /^#[0-9a-f]{6}$/i.test(geng[1]) ? geng[1] : '#888';
            rr(60, 0, 200, 22, 10);
            x.fill();
            x.fillStyle = '#fff';
            x.textAlign = 'center';
            x.fillText(gt, 160, 12);
            boxes.push({
                k: 'geng',
                x: 60,
                y: 0 + TOPH,
                w: 200,
                h: 22
            });
        }
        x.restore();
        const t = new THREE.CanvasTexture(c);
        t.minFilter = THREE.LinearFilter;
        return t;
    }
    MGC.tagCanvas = (...a) => tagTexture(...a).image;
    // (tests: draw a tag and read c.boxes)
    // Chat bubble sized to its text: wraps (and breaks very long words), at most 4 lines with "…", tail at the bottom
    function bubbleCanvas(text) {
        const c = document.createElement('canvas')
          , x = c.getContext('2d');
        c.dataset.notr = '1';
        // players' own words are never translated
        const FONT = '700 30px Nunito, sans-serif'
          , MAXW = 420
          , LH = 36
          , PAD = 22
          , TAIL = 18;
        x.font = FONT;
        const words = String(text).trim().split(/\s+/)
          , lines = [];
        let cur = '';
        const push = l => {
            lines.push(l);
        }
        ;
        for (let w of words) {
            while (x.measureText(w).width > MAXW) {
                // split a very long word
                let k = w.length;
                while (k > 1 && x.measureText(w.slice(0, k)).width > MAXW)
                    k--;
                if (cur) {
                    push(cur);
                    cur = '';
                }
                push(w.slice(0, k));
                w = w.slice(k);
            }
            const t = cur ? cur + ' ' + w : w;
            if (x.measureText(t).width > MAXW && cur) {
                push(cur);
                cur = w;
            } else
                cur = t;
        }
        if (cur)
            push(cur);
        if (lines.length > 4) {
            lines.length = 4;
            let l = lines[3];
            while (l && x.measureText(l + '…').width > MAXW)
                l = l.slice(0, -1);
            lines[3] = l + '…';
        }
        const bw = Math.max(90, Math.ceil(Math.max(...lines.map(l => x.measureText(l).width))) + PAD * 2)
          , bh = lines.length * LH + PAD * 1.4;
        c.width = bw + 8;
        c.height = bh + TAIL + 8;
        x.font = FONT;
        x.fillStyle = '#fffaf0';
        x.strokeStyle = '#3d3326';
        x.lineWidth = 4;
        x.beginPath();
        x.roundRect ? x.roundRect(4, 4, bw, bh, 20) : x.rect(4, 4, bw, bh);
        x.fill();
        x.stroke();
        const mx = 4 + bw / 2;
        x.beginPath();
        x.moveTo(mx - 14, bh + 2);
        x.lineTo(mx, bh + TAIL + 4);
        x.lineTo(mx + 14, bh + 2);
        x.closePath();
        x.fill();
        x.beginPath();
        x.moveTo(mx - 14, bh + 4);
        x.lineTo(mx, bh + TAIL + 4);
        x.lineTo(mx + 14, bh + 4);
        x.stroke();
        x.fillStyle = '#3d3326';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        lines.forEach( (l, i) => x.fillText(l, mx, 4 + PAD * 0.7 + LH / 2 + i * LH));
        return c;
    }
    // world size: 1 canvas px = 0.0052 m, so a one-line bubble is ~0.4 m tall. userData.h lets callers sit it just above the head.
    function bubbleSprite(text) {
        const c = bubbleCanvas(text)
          , t = new THREE.CanvasTexture(c);
        t.minFilter = THREE.LinearFilter;
        const k = 0.0052
          , s = sprite(t, c.width * k, c.height * k);
        s.userData.h = c.height * k;
        return s;
    }
    const TAG_FAR = 55
      , TAG_XRAY = 14
      , ANIM_FAR = 60;
    // ANIM_FAR: further than this, other players' arms and legs animate ~8×/s   // metres: name tags vanish beyond TAG_FAR; beyond TAG_XRAY walls hide them
    const sprite = (tex, w, h) => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({
            map: tex,
            depthTest: false,
            transparent: true
        }));
        s.scale.set(w, h, 1);
        s.renderOrder = 10;
        return s;
    }
    ;
    MGC.bubbleSprite = text => bubbleSprite(String(text).slice(0, 120));

    // 'auto' = the same website that served the game (our Node server), otherwise a ws(s):// URL
    function serverUrl(cfg) {
        if (cfg === 'auto')
            return /^https?:$/.test(location.protocol) ? (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws' : null;
        return /^wss?:\/\//.test(cfg) ? cfg : null;
    }
    // WebSocket room with the same shape as the Claude room API (presence / peers / onPeers)
    function makeWsRoom(url, onCount, onBailPaid, onReplaced, hooks={}) {
        let ws = null
          , me = null
          , myPres = {}
          , backoff = 1000
          , snap = Object.freeze([])
          , pingTimer = 0;
        // homes on this district server: { houseKey: { n: ownerName, mine } }; claims wait for the server's answer
        let roomName = null
          , homes = null
          , wantRoom = +MGC.wantRoom || 0
          , onWelcome = null;
        const claims = new Map();
        // wantRoom: the room number to (re)join
        const others = new Map()
          , listeners = [];
        const mk = (peer, presence) => Object.freeze({
            peer,
            by: null,
            isMe: false,
            sameTab: false,
            kind: 'viewer',
            guest: false,
            presence: Object.freeze(presence || {}),
            updatedAt: Date.now()
        });
        const rebuild = (joined, left) => {
            const arr = [];
            if (me)
                arr.push(Object.freeze({
                    peer: me,
                    by: null,
                    isMe: true,
                    sameTab: true,
                    kind: 'viewer',
                    guest: false,
                    presence: Object.freeze({
                        ...myPres
                    }),
                    updatedAt: Date.now()
                }));
            for (const o of others.values())
                arr.push(o);
            snap = Object.freeze(arr);
            if (joined || left)
                listeners.forEach(f => f({
                    peers: snap,
                    joined: joined || [],
                    left: left || [],
                    updated: []
                }));
        }
        ;
        MGC.serverNow = () => Date.now() + (MGC.serverOff || 0);
        let replaced = false
          , idleOut = false
          , retryT = 0
          , wasFull = false;
        // wasFull: turned away because every room was full (until a welcome)   // retryT: the one pending reconnect (never two sockets from one tab)
        // the server's clock: shared things that run on a timetable (the monorail) use it, so every player sees the same moment
        // even when a phone's own clock is a few seconds (or minutes) off
        const clockSync = st => {
            const off = st - Date.now();
            MGC.serverOff = MGC.serverOff === undefined || Math.abs(off - MGC.serverOff) > 2000 ? off : MGC.serverOff * 0.8 + off * 0.2;
        }
        ;
        // One socket per tab. A reconnect timer still pending when you picked a room used to open a second socket next to the
        // first: both said hello with the same save code, the server kicked the older one, and this tab showed "Signed in on
        // another device" although the player never played anywhere else. Now there is only ever one pending reconnect, an
        // old socket's events are ignored, and a "replaced" only counts on the socket this tab is really using.
        function open() {
            clearTimeout(retryT);
            retryT = 0;
            if (replaced)
                return;
            if (ws && ws.readyState <= 1)
                return;
            // already connecting / connected
            let sock;
            try {
                sock = ws = new WebSocket(url);
            } catch (e) {
                return;
            }
            const cur = () => sock === ws;
            ws.onopen = () => {
                if (!cur()) {
                    try {
                        sock.close();
                    } catch (e) {}
                    return;
                }
                backoff = 1000;
                ws.send(JSON.stringify({
                    t: 'hello',
                    room: MGC.DISTRICT || 'klcc',
                    code: MGC.cloud && MGC.cloud.code,
                    want: wantRoom || undefined
                }));
                // ping: a tiny message every 3 s that the server sends straight back; the round trip shows in the ping & FPS chip
                clearInterval(pingTimer);
                const sock = ws;
                pingTimer = setInterval( () => {
                    if (sock.readyState === 1)
                        sock.send(JSON.stringify({
                            t: 'ping',
                            i: Math.round(performance.now())
                        }));
                }
                , 3000);
            }
            ;
            ws.onmessage = e => {
                if (!cur())
                    return;
                let m;
                try {
                    m = JSON.parse(e.data);
                } catch (_) {
                    return;
                }
                // this save is now playing on another tab/device: stop reconnecting so the two don't keep kicking each other
                if (m.t === 'pong') {
                    const rtt = performance.now() - (+m.i || 0);
                    if (rtt >= 0 && rtt < 10000) {
                        MGC.netPing = MGC.netPing ? MGC.netPing * 0.6 + rtt * 0.4 : rtt;
                        if (+m.st)
                            clockSync(+m.st + rtt / 2);
                    }
                    return;
                }
                if (m.t === 'replaced') {
                    replaced = true;
                    if (onReplaced)
                        onReplaced();
                    return;
                }
                if (m.t === 'idle') {
                    idleOut = true;
                    return;
                }
                // the server closed this asleep session: reconnect once the game is in front again
                if (m.t === 'full') {
                    backoff = 60000;
                    wasFull = true;
                    if (hooks.onFull)
                        hooks.onFull(m.copies);
                    return;
                }
                // every server in this district is full: try again in a minute
                if (m.t === 'homes') {
                    homes = m.homes || {};
                    if (hooks.onHomes)
                        hooks.onHomes(homes, roomName, false);
                    return;
                }
                if (m.t === 'homeRes') {
                    const f = claims.get(m.k);
                    claims.delete(m.k);
                    if (f)
                        f({
                            ok: !!m.ok,
                            why: m.why,
                            by: m.by
                        });
                    return;
                }
                if (m.t === 'sig') {
                    if (hooks.onSig && m.from)
                        hooks.onSig(m.from, m.d);
                    return;
                }
                // voice chat set-up from another player
                if (m.t === 'bailPaid') {
                    if (onBailPaid)
                        onBailPaid(m.amount, {
                            peer: m.peer,
                            name: m.name
                        });
                    return;
                }
                if (m.t === 'dm') {
                    if (window.MGC && MGC.onDmPush)
                        MGC.onDmPush(m);
                    return;
                }
                // 📱 a new message for you (server/dm.js)
                if (m.t === 'welcome') {
                    if (+m.st)
                        clockSync(+m.st);
                    if (typeof m.ver === 'string' && hooks.onVersion)
                        setTimeout( () => hooks.onVersion(m.ver, m.min), 0);
                    // the server's game version (a tab left open over an update)
                    me = m.you;
                    others.clear();
                    roomName = m.room || null;
                    homes = m.homes || null;
                    if (wasFull) {
                        wasFull = false;
                        if (hooks.onJoinAfterFull)
                            setTimeout( () => hooks.onJoinAfterFull(roomName), 0);
                    }
                    // a place opened up
                    {
                        const k = /-(\d+)$/.exec(roomName || '');
                        wantRoom = k ? +k[1] : 0;
                    }
                    // a dropped connection comes back to this same room
                    if (onWelcome) {
                        const f = onWelcome;
                        onWelcome = null;
                        setTimeout( () => f(roomName), 0);
                    }
                    if (hooks.onHomes && homes)
                        setTimeout( () => hooks.onHomes(homes, roomName, true), 0);
                    const joined = (m.peers || []).map(p => {
                        const o = mk(p.peer, p.presence);
                        others.set(p.peer, o);
                        return o;
                    }
                    );
                    ws.send(JSON.stringify({
                        t: 'p',
                        d: myPres
                    }));
                    rebuild(joined, []);
                } else if (m.t === 'join') {
                    const o = mk(m.peer, m.presence);
                    others.set(m.peer, o);
                    rebuild([o], []);
                } else if (m.t === 'p') {
                    const old = others.get(m.peer);
                    others.set(m.peer, mk(m.peer, Object.assign({}, old ? old.presence : {}, m.d)));
                    rebuild();
                } else if (m.t === 'pb') {
                    for (const [peer,d] of m.u || []) {
                        const old = others.get(peer);
                        if (old)
                            others.set(peer, mk(peer, Object.assign({}, old.presence, d)));
                    }
                    rebuild();
                } // one movement tick, many players
                else if (m.t === 'leave') {
                    const o = others.get(m.peer);
                    others.delete(m.peer);
                    rebuild([], o ? [o] : []);
                }
            }
            ;
            ws.onclose = () => {
                if (!cur())
                    return;
                // an old socket closing: the current one carries on
                clearInterval(pingTimer);
                MGC.netPing = undefined;
                const left = [...others.values()];
                others.clear();
                me = null;
                rebuild([], left);
                for (const f of claims.values())
                    f({
                        ok: false,
                        why: 'Lost connection. Try again.'
                    });
                claims.clear();
                if (replaced)
                    return;
                if (idleOut) {
                    const back = () => {
                        if (document.hidden)
                            return;
                        document.removeEventListener('visibilitychange', back);
                        idleOut = false;
                        backoff = 1000;
                        open();
                    }
                    ;
                    document.addEventListener('visibilitychange', back);
                    back();
                    return;
                }
                clearTimeout(retryT);
                retryT = setTimeout(open, backoff);
                backoff = Math.min(15000, backoff * 2);
            }
            ;
        }
        open();
        return {
            presence(patch) {
                myPres = Object.assign({}, myPres, patch);
                if (ws && ws.readyState === 1)
                    ws.send(JSON.stringify({
                        t: 'p',
                        d: patch
                    }));
                return Promise.resolve();
            },
            peers: () => snap,
            onPeers(fn) {
                listeners.push(fn);
                setTimeout( () => fn({
                    peers: snap,
                    joined: snap,
                    left: [],
                    updated: []
                }), 0);
                return () => {}
                ;
            },
            connected: () => !!ws && ws.readyState === 1,
            ready: () => !!me,
            // true after the welcome: don't send presence (or only a movement tick) before that
            get roomName() {
                return roomName;
            },
            // move to another room of this district: reconnect asking for room n (the server puts you elsewhere if it filled up)
            switchRoom(n) {
                return new Promise(res => {
                    wantRoom = n;
                    backoff = 150;
                    onWelcome = res;
                    setTimeout( () => {
                        if (onWelcome === res) {
                            onWelcome = null;
                            res(null);
                        }
                    }
                    , 12000);
                    if (ws && ws.readyState <= 1)
                        ws.close();
                    else
                        open();
                    // (open() cancels a pending reconnect first: one socket only)
                }
                );
            },
            get homes() {
                return homes;
            },
            claimHome(k) {
                if (!ws || ws.readyState !== 1 || !me)
                    return Promise.resolve({
                        ok: false,
                        why: 'Not connected to the game server. Try again in a moment.'
                    });
                return new Promise(res => {
                    claims.set(k, res);
                    ws.send(JSON.stringify({
                        t: 'home',
                        k
                    }));
                    setTimeout( () => {
                        if (claims.get(k) === res) {
                            claims.delete(k);
                            res({
                                ok: false,
                                why: 'The server did not answer. Try again.'
                            });
                        }
                    }
                    , 8000);
                }
                );
            },
            freeHome() {
                if (ws && ws.readyState === 1)
                    ws.send(JSON.stringify({
                        t: 'homeFree'
                    }));
            },
            sig(to, d) {
                if (ws && ws.readyState === 1 && me)
                    ws.send(JSON.stringify({
                        t: 'sig',
                        to,
                        d
                    }));
            },
        };
    }

    MGC.makeNet = function(worldScene, hud, cb) {
        const net = {
            online: false,
            count: 1,
            myPeer: null,
            peerNames: []
        };
        const remotes = new Map();
        let room = null
          , sendT = 0
          , last = {}
          , msgSeq = 0
          , swingSeq = 0
          , atkSeq = 0
          , pendingMsg = null
          , pendingAtk = null
          , pkSeq = 0
          , pendingPk = null
          , ltSeq = 0
          , pendingLt = null
          , jkSeq = 0
          , pendingJk = null
          , blSeq = 0
          , pendingBl = null
          , frSeq = 0
          , pendingFr = null;
        const announced = new Set();

        // space = '<district>:<room>' outside KLCC; the outdoor part of a district is the world scene
        const sceneFor = space => {
            const room = String(space || '').replace(/^[a-z]+:/, '').replace(/#.*$/, '');
            return room && MGC.getInterior ? MGC.getInterior(room).scene : worldScene;
        }
        ;
        function drawHpBar(r) {
            if (!r.hpBar) {
                const c = document.createElement('canvas');
                c.width = 128;
                c.height = 20;
                c.dataset.notr = '1';
                r.hpCanvas = c;
                r.hpBar = sprite(new THREE.CanvasTexture(c), 1.0, 0.16);
                const sc = sceneFor(r.space || '');
                sc.add(r.hpBar);
            }
            const c = r.hpCanvas
              , x = c.getContext('2d')
              , f = Math.max(0, Math.min(1, r.hp / r.hpMax));
            x.clearRect(0, 0, 128, 20);
            x.fillStyle = 'rgba(36,48,79,.85)';
            x.beginPath();
            x.roundRect ? x.roundRect(0, 0, 128, 20, 8) : x.rect(0, 0, 128, 20);
            x.fill();
            x.fillStyle = f > 0.5 ? '#3fa66a' : f > 0.25 ? '#f0a23c' : '#e0473a';
            x.beginPath();
            x.roundRect ? x.roundRect(3, 3, 122 * f, 14, 6) : x.rect(3, 3, 122 * f, 14);
            x.fill();
            r.hpBar.material.map.needsUpdate = true;
        }

        async function connect() {
            // each district is its own room: KLCC uses the lobby, other districts join a named room
            const dist = MGC.DISTRICT || 'klcc';
            if (window.claude && typeof window.claude.use === 'function') {
                try {
                    room = await window.claude.use('room');
                } catch (e) {
                    room = null;
                }
                if (room && dist !== 'klcc' && typeof room.join === 'function') {
                    try {
                        room = await room.join('district-' + dist);
                    } catch (e) {/* named rooms unavailable: stay in the lobby (districts still hide each other) */
                    }
                }
            }
            if (!room && window.MGC_SERVER) {
                const url = serverUrl(window.MGC_SERVER);
                if (url)
                    room = makeWsRoom(url, n => {
                        if (cb.onCount)
                            cb.onCount(n);
                    }
                    , cb.onBailPaid, () => {
                        if (cb.onReplaced)
                            cb.onReplaced();
                        else
                            hud.toast('You are now playing on another tab or device. Reload here to play multiplayer again.', 'bad');
                    }
                    , {
                        onHomes: cb.onHomes,
                        onSig: (from, d) => {
                            if (net.onSig)
                                net.onSig(from, d);
                        }
                        ,
                        onVersion: v => {
                            if (cb.onVersion)
                                cb.onVersion(v);
                        }
                        ,
                        onFull: n => {
                            if (cb.onFull)
                                cb.onFull(n);
                            else
                                hud.toast(`All ${n} servers in this district are full (30 players each). Playing solo for now; we'll keep trying.`, 'bad');
                        }
                        ,
                        onJoinAfterFull: rn => {
                            if (cb.onJoinAfterFull)
                                cb.onJoinAfterFull(rn);
                        }
                    });
            }
            if (!room)
                return;
            net.online = true;
            room.onPeers(ch => {
                net.count = ch.peers.length;
                net.peerNames = ch.peers.filter(p => !p.sameTab && !p.isMe && p.presence && p.presence.n).map(p => String(p.presence.n));
                for (const p of ch.left) {
                    const r = remotes.get(p.peer);
                    if (r) {
                        if (r.name)
                            hud.chat('', `${r.name} left`, true);
                        destroy(r);
                        remotes.delete(p.peer);
                    }
                }
                if (cb.onCount)
                    cb.onCount(net.count);
            }
            , () => {
                net.online = false;
                remotes.forEach(destroy);
                remotes.clear();
                if (cb.onCount)
                    cb.onCount(1);
            }
            );
            hud.chat('', 'Multiplayer is on: everyone who has this page open plays here with you.', true);
        }
        connect();

        // free a remote player's model / ride / name tag for good. Taking it out of the scene doesn't give back the GPU memory it
        // holds: a busy room (players joining, leaving, changing clothes) piled that up until a phone ran out and Safari reloaded
        // the page (the "jumps to the loading page in a 29/30 room"). Shared pieces (fabric / decal / prism caches) are marked and
        // kept; anything disposed that is still in use somewhere is simply uploaded again by three.js.
        const shared = x => !!(x.userData && x.userData.shared);
        const freeObj = o => {
            if (!o || !o.traverse)
                return;
            if (o.parent)
                o.parent.remove(o);
            o.traverse(m => {
                if (m.geometry && !m.isSprite && !shared(m.geometry))
                    m.geometry.dispose();
                for (const mat of [].concat(m.material || [])) {
                    if (!mat || shared(mat))
                        continue;
                    for (const k of ['map', 'alphaMap', 'emissiveMap'])
                        if (mat[k] && mat[k].dispose && !shared(mat[k]))
                            mat[k].dispose();
                    mat.dispose();
                }
            }
            );
        }
        ;
        const freeVeh = v => {
            if (!v)
                return;
            if (v.hideFx)
                v.hideFx();
            if (v.dispose)
                v.dispose();
            freeObj(v.group);
        }
        ;
        net.debugFreeObj = freeObj;
        function destroy(r) {
            freeObj(r.model && r.model.group);
            freeVeh(r.car);
            freeVeh(r.bike);
            for (const o of [r.tag, r.bubble, r.hpBar, r.vtS])
                freeObj(o);
        }
        // a full room used to build every player's character + car + motor in the frame you joined (29 of each: a second-long
        // freeze on a phone and a big jump in memory). Now at most a few characters a frame, and a ride only once they use it.
        const BUILD_PER_FRAME = 3;
        let buildBudget = BUILD_PER_FRAME;
        const carOf = r => {
            if (!r.car && r.look) {
                r.car = MGC.makeCar(worldScene, r.look.color, 'KAWAN', r.look);
                worldScene.remove(r.car.group);
            }
            return r.car;
        }
        ;
        const bikeOf = r => {
            if (!r.bike && r.bikeLook) {
                r.bike = MGC.makeBike(worldScene, r.bikeLook.color, 'KAWAN', r.bikeLook);
                worldScene.remove(r.bike.group);
            }
            return r.bike;
        }
        ;

        // passenger seats on another player's vehicle (cars: front-left, back-left, back-right; motors: pillion)
        net.seatPos = (b, bike, seat) => {
            const [f,l,h] = bike ? [-0.86, 0, 0.7] : [[0.15, 0.42, 0.32], [-0.85, 0.42, 0.32], [-0.85, -0.42, 0.32]][Math.min(2, seat || 0)];
            const sy = Math.sin(b.yaw)
              , cy = Math.cos(b.yaw);
            return {
                x: b.x + sy * f + cy * l,
                z: b.z + cy * f - sy * l,
                y: (b.y || 0) + h,
                yaw: b.yaw
            };
        }
        ;
        // ---------- send ----------
        const LOOK_KEYS = ['n', 'a', 'l', 'h', 'hl', 'g', 'lv', 'fm'];
        let lookT = 20;
        function send(self) {
            if (!room)
                return;
            // a dropped socket (server restart, wifi blip): forget the last snapshot so the first
            // presence we send after we are welcomed back includes our outfit, not just a movement tick
            if (typeof room.connected === 'function' && !room.connected()) {
                last = {};
                lookT = 20;
                return;
            }
            if (typeof room.ready === 'function' && !room.ready())
                return;
            const p = {
                n: clean(self.name, 18),
                // old keys, then the police flag at its old position, then the newer outfit keys (older game versions just ignore them)
                a: APP_KEYS.map(k => +self.app[k] || 0).concat([self.app.uniform === 'polis' ? 1 : 0], APP_KEYS2.map(k => k === 'sig' ? sigOf(self.app) : +self.app[k] || 0)),
                p: [Math.round(self.x * 100) / 100, Math.round(self.z * 100) / 100, Math.round(self.yaw * 100) / 100, Math.round(self.y * 100) / 100],
                m: self.inCar ? 1 : 0,
                vb: self.bike ? 1 : 0,
                v: Math.round(self.speed * 10) / 10,
                l: [self.look.color, self.look.rims, self.look.spoiler, self.look.tint ? 1 : 0, self.look.model || (self.bike ? 'kapchai' : 'myvi'), self.look.exhaust || 'stock', self.look.kit || 0, self.look.pattern || 0],
                s: self.space || '',
                lv: self.level,
                w: self.crime,
                sw: [swingSeq, self.weapon],
                jl: Math.round(+self.jail || 0),
                st: [self.seated ? 1 : 0, self.dancing ? 1 : 0, self.fainted ? 1 : 0, Math.round(+self.drunk || 0), +self.act || 0],
                sp: self.spitSeq || 0,
                ps: self.ride ? [self.ride.peer, self.ride.seat] : 0,
                h: String(self.home || '').slice(0, 40),
                hl: Array.isArray(self.homeLook) ? self.homeLook.slice(0, 3) : 0,
                hb: Math.floor(+self.hb || 0),
                pw: Math.max(0, Math.min(9999, Math.round(+self.pw || 0))),
                vc: self.vc ? 1 : 0,
                vt: self.vt ? 1 : 0,
                pu: Array.isArray(self.pu) ? self.pu : 0,
                nx: Array.isArray(self.nx) ? self.nx : 0,
                ct: Array.isArray(self.ct) ? self.ct : 0,
                ad: Array.isArray(self.ad) ? self.ad : 0,
                hl: Array.isArray(self.hl) ? self.hl : 0,
                th: +self.th || 0,
                vh: self.vh === undefined ? 100 : Math.max(0, Math.min(100, Math.round(+self.vh) || 0)),
                // my vehicle's condition: others (and my passenger) see the smoke and the burnt-out wreck too   // voice chat on / talking now (the 🔊 over your head)
                tk: Array.isArray(self.tk) ? self.tk : 0,
                // [n, sid]: the host traffic car I just carjacked (the host drops its copy)   // how strong this device is: the stronger one runs the room's traffic & people
                pt: Array.isArray(self.pt) ? self.pt.slice(0, 6) : 0,
                td: Array.isArray(self.td) ? self.td.slice(0, 4) : 0,
                sr: Array.isArray(self.sr) && self.sr.length ? self.sr.slice(0, 5) : 0,
                // my donation refs: the server turns them into a verified supporter tier (su)   // my plates on tables (see dishPresence in game.js)   // my pets: [mode, x×10, z×10, codes…] (see petPresence in game.js)
                rb: Array.isArray(self.rb) ? self.rb : 0,
                rt: Array.isArray(self.rt) ? self.rt : 0,
                // the roadblock officer's conversation (traffic host)   // my roadblock, while it stands (so players who arrive later see it too)
                bb: Array.isArray(self.bb) ? self.bb : 0,
                // a mat rempit bust at a roadblock, while it plays
                ar: self.ar ? 1 : 0,
                // being taken to the balai in a patrol car
                rc: self.race && typeof self.race === 'object' ? self.race : 0,
                tf: Array.isArray(self.tf) ? self.tf : 0,
                pd: Array.isArray(self.pd) ? self.pd : 0,
                wt: Array.isArray(self.wt) ? self.wt : 0,
                sn: Array.isArray(self.sn) ? self.sn.slice(0, 4) : 0,
                // sn: the court / lane / machine / work station I use (or wait for)   // wt: the mamak waiters (whoever runs them)
                g: self.geng ? [clean(self.geng.name, 16), String(self.geng.color || '').slice(0, 7)] : 0,
                fm: Math.round(+self.fame || 0),
                hp: [Math.max(0, Math.round(+self.hp || 0)), Math.round(+self.hpMax || 100)],
                ev: evQ.length ? evQ : 0,
                al: Math.floor(performance.now() / 4000) % 1000,
                // I'm here: a tick every 4 s, so others can tell a live game from a hidden / sleeping tab
            };
            if (pendingMsg)
                p.msg = pendingMsg;
            if (pendingAtk)
                p.atk = pendingAtk;
            if (pendingPk)
                p.pk = pendingPk;
            if (pendingLt)
                p.lt = pendingLt;
            if (pendingJk)
                p.jk = pendingJk;
            if (pendingBl)
                p.bl = pendingBl;
            if (pendingFr)
                p.fr = pendingFr;
            // safety net: outfit, car look, home and gang are only sent when they change, so send them again every 20 s
            lookT -= 0.1;
            if (lookT <= 0) {
                lookT = 20;
                for (const k of LOOK_KEYS)
                    delete last[k];
            }
            const patch = {};
            for (const k in p) {
                const js = JSON.stringify(p[k]);
                if (last[k] !== js) {
                    patch[k] = p[k];
                    last[k] = js;
                }
            }
            if (patch.p)
                patch.ts = Math.floor(performance.now()) % 1e9;
            // when I moved (my own clock): others line my moves up by it, not by when they happened to arrive
            if (Object.keys(patch).length)
                room.presence(patch).catch( () => {}
                );
        }
        net.muted = new Set();
        net.say = text => {
            msgSeq++;
            pendingMsg = {
                i: msgSeq,
                t: clean(text, 120)
            };
        }
        ;
        net.swing = () => {
            swingSeq++;
        }
        ;
        net.attack = (peer, weapon, str) => {
            atkSeq++;
            pendingAtk = {
                to: peer,
                i: atkSeq,
                w: weapon,
                s: Math.max(1, Math.min(3, Math.round(+str) || 1))
            };
        }
        ;
        // s: my strength stars (1–3)
        // pickpocket: ask the target to hand over a share of their wallet; they answer with loot addressed to me
        net.pick = (peer, pct) => {
            pkSeq++;
            pendingPk = {
                to: peer,
                i: pkSeq,
                f: Math.round(pct * 100) / 100
            };
        }
        ;
        // hijack: pull another player out of their vehicle
        net.jack = peer => {
            jkSeq++;
            pendingJk = {
                to: peer,
                i: jkSeq
            };
        }
        ;
        // pay a jailed friend's bail: they release themselves when they see it
        // tell another player you added them as a friend
        // generic one-off events between players (trade offers, geng invites, co-op, house visits): the last 4 ride along in presence
        let evSeq = 0;
        const evQ = [];
        net.sig = (to, d) => {
            if (room && room.sig)
                room.sig(to, d);
        }
        ;
        // voice chat set-up, straight to one player (WebSocket server only)
        net.canSig = () => !!(room && room.sig);
        net.event = (to, type, data) => {
            evSeq++;
            evQ.push({
                i: evSeq,
                to,
                t: String(type).slice(0, 8),
                d: data === undefined ? 0 : data
            });
            while (evQ.length > 8)
                evQ.shift();
        }
        ;
        net.friend = peer => {
            frSeq++;
            pendingFr = {
                to: peer,
                i: frSeq
            };
        }
        ;
        net.payBail = (peer, state, amount) => MGC.cloud.payBail(net.myPeer, peer, state, amount);
        net.loot = (peer, amt) => {
            ltSeq++;
            pendingLt = {
                to: peer,
                i: ltSeq,
                a: Math.round(amt * 100) / 100
            };
        }
        ;

        // ---------- receive ----------
        function ensure(peer, pr, mySpace) {
            let r = remotes.get(peer.peer);
            if (!r) {
                r = {
                    peer: peer.peer,
                    x: pr.p[0],
                    z: pr.p[1],
                    y: pr.p[3] || 0,
                    yaw: pr.p[2],
                    lastMsg: pr.msg ? pr.msg.i : 0,
                    lastAtk: pr.atk ? pr.atk.i : 0,
                    lastPk: pr.pk ? pr.pk.i : 0,
                    lastLt: pr.lt ? pr.lt.i : 0,
                    lastJk: pr.jk ? pr.jk.i : 0,
                    lastBl: pr.bl ? pr.bl.i : 0,
                    lastFr: pr.fr ? pr.fr.i : 0,
                    lastSw: pr.sw ? pr.sw[0] : 0,
                    bubbleT: 0
                };
                remotes.set(peer.peer, r);
            }
            // the keys only need recomputing when this peer's presence object changes (not every frame)
            // when their 4-second 'al' tick last moved on (a relayed copy of their last presence doesn't count): a hidden / asleep game stops ticking
            if (pr.al !== r.alV) {
                r.alV = pr.al;
                r.updatedAt = Date.now();
            } else if (pr.al === undefined && !r.updatedAt)
                r.updatedAt = Date.now();
            // JSON.stringify(undefined) is undefined, not a string: a first tick with a position but
            // no outfit (common just after a reconnect, before the full presence arrives) used to
            // leave appKey unset, skip makeCharacter, then crash on r.model.group
            if (r.presObj !== pr) {
                r.presObj = pr;
                r.appKeyNew = JSON.stringify(pr.a || []);
                r.lookKeyNew = JSON.stringify(pr.l || []);
                r.tagKeyNew = [pr.n, pr.lv, pr.w, JSON.stringify(pr.g || 0), pr.su || 0, (pr.a || [])[APP_KEYS.length + 1 + APP_KEYS2.indexOf('sig')] || 0].join('|');
            }
            const appKey = r.appKeyNew
              , lookKey = r.lookKeyNew
              , tagKey = r.tagKeyNew + '|' + (MGC.leadersVer || 0);
            // a new leaderboard redraws the tags once
            const noModel = !r.model || !r.model.group;
            if ((noModel || r.appKey !== appKey) && buildBudget <= 0) {
                if (noModel)
                    return r;
            } // over this frame's budget: next frame (an outfit change keeps the old look till then)
            else if (noModel || r.appKey !== appKey) {
                buildBudget--;
                if (r.model && r.model.group) {
                    if (r.bike && r.model.group.parent === r.bike.lean)
                        r.posed = undefined;
                    freeObj(r.model.group);
                }
                const app = {};
                APP_KEYS.forEach( (k, i) => (app[k] = (pr.a || [])[i] || 0));
                if ((pr.a || [])[APP_KEYS.length] === 1)
                    app.uniform = 'polis';
                APP_KEYS2.forEach( (k, i) => (app[k] = (pr.a || [])[APP_KEYS.length + 1 + i] || 0));
                r.model = MGC.makeCharacter(app);
                r.appKey = appKey;
                r.space = null;
                r.posed = undefined;
                r.eatT = 0;
                // a fresh model: re-apply sit/dance/emote poses
            }
            if (r.lookKey !== lookKey) {
                const l = pr.l || [];
                const look = r.look = {
                    color: /^#[0-9a-f]{6}$/i.test(l[0]) ? l[0] : '#7cc6e8',
                    rims: ['stock', 'sport', 'gold', 'black'].includes(l[1]) ? l[1] : 'stock',
                    spoiler: [0, 1, 2].includes(l[2]) ? l[2] : 0,
                    tint: !!l[3],
                    model: ['myvi', 'saga', 'vios', 'city', 'kilat'].includes(l[4]) ? l[4] : 'myvi',
                    exhaust: ['stock', 'sport', 'bising'].includes(l[5]) ? l[5] : 'stock',
                    pattern: MGC.SPRAYS && MGC.SPRAYS[l[7]] ? l[7] : null
                };
                // ✨ spray livery
                if (r.car)
                    r.car.setLook(look);
                /* no car yet: built the first time they drive (carOf) */
                const bikeLook = {
                    color: look.color,
                    rims: look.rims,
                    model: ['kapchai', 'y16', 'rsx', 'ninja'].includes(l[4]) ? l[4] : 'kapchai',
                    exhaust: look.exhaust,
                    kit: l[6] === 1 ? 1 : 0,
                    pattern: look.pattern
                };
                r.bikeLook = bikeLook;
                if (r.bike)
                    r.bike.setLook(bikeLook);
                /* no motor yet: built the first time they ride (bikeOf) */
                r.lookKey = lookKey;
            }
            if (r.tagKey !== tagKey || !r.tag) {
                freeObj(r.tag);
                r.name = politeName(clean(pr.n, 18)) || 'Kawan';
                r.level = Math.max(1, Math.min(150, Math.round(+pr.lv) || 1));
                /* top level is 150 */
                const tagTex = tagTexture(r.name, r.level, Math.min(5, +pr.w || 0), peer.isMe, Array.isArray(pr.g) ? [politeName(clean(pr.g[0], 16)), pr.g[1]] : null, Math.max(0, Math.min(5, +pr.su || 0)), ( () => {
                    const k = +(pr.a || [])[APP_KEYS.length + 1 + APP_KEYS2.indexOf('sig')] || 0
                      , sp = MGC.SPECIALS && MGC.SPECIALS[k - 1];
                    return sp ? sp.name : null;
                }
                )(), MGC.leaderRank ? MGC.leaderRank(pr.n) : null);
                // a 🏆 ribbon makes the tag taller: it grows upward, the plate stays put
                const tagH = 0.5 * (((tagTex.image || {}).height) || 80) / 80;
                r.tag = sprite(tagTex, 2.0, tagH);
                r.tagLift = (tagH - 0.5) / 2;
                r.supporter = Math.max(0, Math.min(5, +pr.su || 0));
                r.tagKey = tagKey;
                r.space = null;
                if (!announced.has(peer.peer)) {
                    announced.add(peer.peer);
                    if (!peer.isMe)
                        hud.chat('', `${r.name} joined`, true);
                }
            }
            // a player we were carrying in an ambulance that no longer exists (van gone, we went indoors…): put them back on their feet
            if (r.ambCarry && r.model && r.model.group && !(cb.carrying && cb.carrying(r))) {
                r.ambCarry = false;
                r.space = null;
                r.model.group.rotation.set(0, 0, 0);
                r.model.group.scale.setScalar(1);
            }
            // place objects in the right scene
            const sp = pr.s || '';
            if (r.model && r.model.group && r.space !== sp && !r.ambCarry) {
                const sc = sceneFor(sp);
                sc.add(r.model.group);
                if (r.tag)
                    sc.add(r.tag);
                if (r.hpBar)
                    sc.add(r.hpBar);
                if (r.bubble)
                    sc.add(r.bubble);
                r.space = sp;
            }
            return r;
        }

        net.update = (dt, self, t) => {
            sendT -= dt;
            if (room && sendT <= 0) {
                sendT = 0.1;
                send(self);
            }
            if (!room)
                return;
            const mySpace = self.space || '';
            buildBudget = BUILD_PER_FRAME;
            for (const peer of room.peers()) {
                if (peer.sameTab) {
                    net.myPeer = peer.peer;
                    continue;
                }
                const pr = peer.presence || {};
                if (!Array.isArray(pr.p) || pr.p.length < 3 || !pr.p.every(Number.isFinite))
                    continue;
                const r = ensure(peer, pr, mySpace);
                if (!r.model || !r.model.group)
                    continue;
                // still no model: skip this frame; the next tick will rebuild
                // two peers with my name, or the same name as another peer: the older one is a ghost of a dropped connection; keep it out of sight
                if (pr.n && pr.n === (self.name || '')) {
                    r.ghost = true;
                } else if (pr.n) {
                    let newest = r;
                    for (const [,o] of remotes)
                        if (o !== r && o.presObj && o.presObj.n === pr.n && (o.rawT || 0) > (r.rawT || 0))
                            newest = o;
                    r.ghost = newest !== r;
                }
                // away: their heartbeat hasn't moved for 35 s (tab in the background, phone locked, laptop asleep): hide them until it does
                if (pr.hb !== undefined && pr.hb !== r.hbV) {
                    r.hbV = pr.hb;
                    r.hbAt = performance.now();
                }
                r.away = r.hbV !== undefined && performance.now() - r.hbAt > 35000;
                if (r.ghost || r.away) {
                    r.model.group.visible = false;
                    r.tag.visible = false;
                    if (r.car && r.car.group.parent)
                        r.car.group.parent.remove(r.car.group);
                    if (r.bike && r.bike.group.parent)
                        r.bike.group.parent.remove(r.bike.group);
                    r.visible = false;
                    continue;
                }
                // smooth movement: estimate their velocity from the last two updates and predict a little ahead
                // (presence arrives ~10 times a second, sometimes in bursts), then ease towards that; big jumps snap
                // snapshot interpolation: keep the last few samples and draw them 130 ms in the past, sliding between the two samples around that
                // moment. Presence comes ~10 times a second (less on a throttled phone); the old predict-then-ease made them stutter and overshoot.
                const now = performance.now();
                if (r.rawX !== pr.p[0] || r.rawZ !== pr.p[1] || r.rawYaw !== pr.p[2]) {
                    // the sample's time: the sender's own send time mapped onto my clock (offset = the quickest delivery seen, slowly relaxed for
                    // clock drift). Arrival times bunch up and spread out with network jitter, which made a car you ride in surge and stall.
                    let st = now;
                    const ts = +pr.ts;
                    if (Number.isFinite(ts) && ts > 0) {
                        if (r.lastTs !== undefined && ts < r.lastTs) {
                            r.tsOff = undefined;
                            r.buf = [];
                        }
                        // their clock wrapped or they reloaded
                        r.lastTs = ts;
                        const off = now - ts;
                        r.tsOff = r.tsOff === undefined ? off : Math.min(r.tsOff + Math.max(0, now - (r.rawT || now)) * 0.002, off);
                        st = ts + r.tsOff;
                    }
                    if (r.rawT)
                        r.gap = (r.gap || 100) * 0.7 + Math.min(1500, now - r.rawT) * 0.3;
                    // far players update less often: draw them further in the past
                    r.rawX = pr.p[0];
                    r.rawZ = pr.p[1];
                    r.rawYaw = pr.p[2];
                    r.rawT = now;
                    r.buf = r.buf || [];
                    r.buf.push({
                        t: st,
                        x: pr.p[0],
                        z: pr.p[1],
                        y: pr.p[3] || 0,
                        yaw: pr.p[2]
                    });
                    if (r.buf.length > 6)
                        r.buf.shift();
                }
                let tx = pr.p[0]
                  , tz = pr.p[1]
                  , ty = pr.p[3] || 0
                  , tyaw = pr.p[2];
                if (r.buf && r.buf.length >= 2) {
                    const rt = now - Math.max(130, Math.min(900, (r.gap || 100) * 1.3));
                    let a = r.buf[0]
                      , b = r.buf[r.buf.length - 1];
                    for (let i = 1; i < r.buf.length; i++)
                        if (r.buf[i].t >= rt) {
                            a = r.buf[i - 1];
                            b = r.buf[i];
                            break;
                        }
                    const span = Math.max(1, b.t - a.t)
                      , fr = (rt - a.t) / span
                      , f = Math.max(0, Math.min(1, fr));
                    if (Math.hypot(b.x - a.x, b.z - a.z) < 20) {
                        // ran past the newest sample (the next one is late): keep going at their last speed for up to 0.3 s instead of
                        // stopping dead and then jumping forward when it lands (that stop-and-jump was the "spiking" when you ride along)
                        const ex = fr > 1 ? Math.min(fr - 1, 300 / span) : 0;
                        tx = U.lerp(a.x, b.x, f) + (b.x - a.x) * ex;
                        tz = U.lerp(a.z, b.z, f) + (b.z - a.z) * ex;
                        ty = U.lerp(a.y, b.y, f);
                        tyaw = U.angLerp(a.yaw, b.yaw, f);
                    } else {
                        tx = b.x;
                        tz = b.z;
                        ty = b.y;
                        tyaw = b.yaw;
                    }
                }
                if (Math.hypot(tx - r.x, tz - r.z) > 20) {
                    r.x = tx;
                    r.z = tz;
                    r.y = ty;
                    r.yaw = tyaw;
                }
                // teleport (monorail, klinik, jail…)
                const k = Math.min(1, dt * 20);
                r.x = U.lerp(r.x, tx, k);
                r.z = U.lerp(r.z, tz, k);
                r.y = U.lerp(r.y, ty, k);
                r.yaw = U.angLerp(r.yaw, tyaw, Math.min(1, dt * 14));
                const outdoors = !String(pr.s || '').replace(/^[a-z]+:/, '');
                const onBike = pr.m === 1 && pr.vb === 1 && outdoors;
                const inCar = pr.m === 1 && outdoors && !onBike;
                const visible = (pr.s || '') === mySpace;
                if (inCar && visible)
                    carOf(r);
                if (onBike && visible)
                    bikeOf(r);
                const hideTag = !!(cb.hideTag && cb.hideTag(r));
                // the driver you're riding with: no name tag in your face
                // name tags: hidden past TAG_FAR, and past TAG_XRAY they're hidden by buildings like everything else (they used to
                // draw on top of everything, so far-away players' names floated through walls); close by they still show through a car or a tree
                const tagD = Math.hypot(r.x - self.x, r.z - self.z)
                  , xray = tagD < TAG_XRAY;
                r.model.group.visible = visible && !inCar;
                r.tag.visible = visible && !hideTag && tagD < TAG_FAR;
                if (r.tag.material && r.tag.material.depthTest === xray) {
                    r.tag.material.depthTest = !xray;
                    r.tag.material.needsUpdate = true;
                }
                for (const [veh,on] of [[r.car, inCar], [r.bike, onBike]]) {
                    if (!veh)
                        continue;
                    if (on && visible) {
                        r.dropHide = false;
                        if (r.jackHide && performance.now() - r.jackHide > 6000)
                            r.jackHide = 0;
                        if (!veh.group.parent)
                            worldScene.add(veh.group);
                        veh.x = r.x;
                        veh.z = r.z;
                        veh.y = r.y;
                        veh.yaw = r.yaw;
                        veh.speed = pr.v || 0;
                        veh.health = r.vh === undefined ? 100 : r.vh;
                        veh.sync(dt);
                        veh.shownAt = true;
                    } else if (veh.group.parent && (!visible || !veh.shownAt || r.dropHide || r.jackHide)) {
                        /* jackHide: I just hijacked it from them (I'm driving the one copy) */
                        veh.group.parent.remove(veh.group);
                        veh.shownAt = false;
                        if (veh.hideFx)
                            veh.hideFx();
                    } else if (!veh.group.parent && veh.hideFx)
                        veh.hideFx();
                    else if (veh.group.parent) {
                        veh.speed = 0;
                        if (veh.setLights)
                            veh.setLights(false);
                    }
                    // they got out: their ride stays parked where they left it (it used to vanish for everyone else)
                }
                // riders sit on the bike's seat
                if (onBike && visible && r.bike) {
                    if (r.model.group.parent !== r.bike.lean) {
                        r.bike.lean.add(r.model.group);
                        r.model.pose('ride');
                        r.posed = 'ride';
                    }
                    r.model.group.position.set(0, r.bike.seat.y, r.bike.seat.z);
                    r.model.group.rotation.y = 0;
                } else {
                    if (r.bike && r.model.group.parent === r.bike.lean) {
                        r.bike.lean.remove(r.model.group);
                        sceneFor(r.space).add(r.model.group);
                        r.model.pose(null);
                        r.posed = null;
                    }
                    if (!r.ambCarry) {
                        r.model.group.position.set(r.x, r.y, r.z);
                        r.model.group.rotation.y = r.yaw;
                    }
                }
                // riding along on someone's car / motor: sit them in the right seat of that vehicle
                r.ps = Array.isArray(pr.ps) && typeof pr.ps[0] === 'string' ? pr.ps : null;
                if (r.ps && visible) {
                    const meDrv = r.ps[0] === net.myPeer
                      , d = meDrv ? null : remotes.get(r.ps[0]);
                    const base = meDrv ? (self.inCar ? {
                        x: self.x,
                        z: self.z,
                        y: self.y,
                        yaw: self.yaw,
                        bike: !!self.bike
                    } : null) : d && d.inCar && d.visible ? {
                        x: d.x,
                        z: d.z,
                        y: d.y,
                        yaw: d.yaw,
                        bike: d.onBike
                    } : null;
                    if (base) {
                        const sp = net.seatPos(base, base.bike, +r.ps[1] || 0);
                        r.x = sp.x;
                        r.z = sp.z;
                        r.y = sp.y;
                        r.yaw = sp.yaw;
                        if (r.model.group.parent && r.model.group.parent !== worldScene && !(r.bike && r.model.group.parent === r.bike.lean)) {
                            r.model.group.parent.remove(r.model.group);
                            worldScene.add(r.model.group);
                        }
                        r.model.group.position.set(sp.x, sp.y - (base.bike ? 0 : 0), sp.z);
                        r.model.group.rotation.y = sp.yaw;
                        const pw = base.bike ? 'ride' : 'sit';
                        if (r.posed !== pw) {
                            r.posed = pw;
                            r.model.pose(pw);
                        }
                        if (!base.bike) {
                            r.model.group.visible = false;
                            r.tag.visible = false;
                        }
                        // car passengers sit behind the tinted glass like the driver
                        if (meDrv && !r.toldRide && cb.onPassenger) {
                            r.toldRide = true;
                            cb.onPassenger(r, base.bike);
                        }
                    }
                } else if (r.toldRide) {
                    r.toldRide = false;
                    if (cb.onPassengerLeft && r.ps === null)
                        cb.onPassengerLeft(r);
                }
                // what they're doing: sitting at the mamak, dancing at the club, fainted on the road, drunk
                const st = Array.isArray(pr.st) ? pr.st : [0, 0, 0, 0];
                // st[4]: what they are doing right now (1 cooking, 2 twirling in new clothes, 3 eating at a table)
                const act = +st[4] || 0;
                const emo = act >= 10 && MGC.EMOTES ? MGC.EMOTES[act - 10] : null;
                if (act !== (r.lastAct || 0)) {
                    if (emo && visible && cb.onRemoteEmote)
                        cb.onRemoteEmote(r, emo);
                    r.lastAct = act;
                }
                r.seated = !!st[0];
                const want = inCar || onBike ? (onBike ? 'ride' : null) : act === 1 ? 'cook' : act === 2 ? 'twirl' : act === 4 ? 'tarik' : act === 5 ? 'cook' : act === 6 ? 'serve' : emo ? emo.id : st[0] ? 'sit' : st[1] ? 'dance' : null;
                if (act === 3 && st[0] && r.model.eat && !(r.eatT > 0)) {
                    r.model.eat(1.2);
                    r.eatT = 1.1;
                }
                if (r.eatT > 0)
                    r.eatT -= dt;
                if (!onBike && !r.ps && r.posed !== want) {
                    r.posed = want;
                    r.model.pose(want);
                }
                if (!r.ambCarry) {
                    const flat = (st[2] || act === 7) && !inCar;
                    r.model.group.rotation.x = flat ? -Math.PI / 2 : 0;
                    if (flat)
                        r.model.group.position.y = r.y + 0.25;
                }
                // act 7: knocked flat (run over / pulled out)
                // fainted on the street: this viewer's ambulans comes for them too
                if (st[2] && !r.wasFaint && visible && !inCar && cb.onRemoteFaint)
                    cb.onRemoteFaint(r);
                r.wasFaint = !!st[2];
                // eating (seated or standing): chew animation and the odd 😋
                if (act === 3 && !st[0] && r.model.eat && !(r.eatT > 0)) {
                    r.model.eat(1.2);
                    r.eatT = 1.1;
                    if (cb.onRemoteEat && Math.random() < 0.35)
                        cb.onRemoteEat(r);
                }
                // HP: a bar under the name tag, with −N / +N pops when it changes
                if (Array.isArray(pr.hp)) {
                    const hp = Math.max(0, +pr.hp[0] || 0)
                      , mx = Math.max(1, +pr.hp[1] || 100);
                    if (r.hp !== undefined && hp !== r.hp && cb.onRemoteHp)
                        cb.onRemoteHp(r, hp - r.hp);
                    if (hp !== r.hp || mx !== r.hpMax || !r.hpBar) {
                        r.hp = hp;
                        r.hpMax = mx;
                        drawHpBar(r);
                    }
                }
                if (r.hpBar) {
                    r.hpBar.visible = visible && !r.ambCarry && !hideTag && !(r.ps && !r.model.group.visible);
                    r.hpBar.position.set(r.x, r.y + (inCar ? 2.55 : r.ps ? 1.85 : 1.95), r.z);
                }
                r.model.group.rotation.z = st[3] >= 3 && !st[2] ? Math.sin(performance.now() / 400) * 0.08 : 0;
                if ((pr.sp || 0) !== (r.lastSp ?? (pr.sp || 0))) {
                    if (visible && cb.onRemoteSpit)
                        cb.onRemoteSpit(r);
                }
                r.lastSp = pr.sp || 0;
                // limb animation: none while you can't see them (in a car, indoors elsewhere, hidden); far away (past 60 m) about 8 times
                // a second instead of every frame. Where they are is still updated every frame, exactly as before.
                if (!r.model.group.visible)
                    r.animAcc = 0;
                else {
                    r.animAcc = (r.animAcc || 0) + dt;
                    if (r.animAcc >= (tagD > ANIM_FAR ? 0.12 : 0)) {
                        r.model.animate(Math.min(r.animAcc, 0.15), inCar || onBike || st[0] || st[1] || st[2] ? 0 : Math.abs(pr.v || 0), false);
                        r.animAcc = 0;
                    }
                }
                r.tag.position.set(r.x, r.y + (inCar ? 2.9 : r.ps ? 2.2 : 2.3) + (r.tagLift || 0), r.z);
                // 🔊 over someone who is talking on voice chat right now
                if (r.vt && visible && !hideTag) {
                    if (!r.vtS) {
                        r.vtS = MGC.bubbleSprite('🔊');
                    }
                    if (r.vtS.parent !== r.tag.parent && r.tag.parent)
                        r.tag.parent.add(r.vtS);
                    r.vtS.visible = true;
                    r.vtS.position.set(r.x, r.y + (inCar ? 3.45 : r.ps ? 2.75 : 2.85) + 2 * (r.tagLift || 0), r.z);
                } else if (r.vtS)
                    r.vtS.visible = false;
                r.home = typeof pr.h === 'string' ? pr.h : '';
                r.homeLook = Array.isArray(pr.hl) ? pr.hl : null;
                r.rb = Array.isArray(pr.rb) && pr.rb.length === 4 ? pr.rb : null;
                r.rt = Array.isArray(pr.rt) && pr.rt.length === 5 ? pr.rt : null;
                r.bb = Array.isArray(pr.bb) && pr.bb.length === 7 ? pr.bb : null;
                r.ar = pr.ar === 1;
                r.rc = pr.rc && typeof pr.rc === 'object' && typeof pr.rc.i === 'number' ? pr.rc : null;
                r.inCar = inCar || onBike;
                r.onBike = onBike;
                r.speed = pr.v || 0;
                r.visible = visible;
                r.space = pr.s || '';
                // swings & thrown items
                // weapons this player has visibly held recently: a hit can only claim one of these
                if (pr.sw && typeof pr.sw[1] === 'string') {
                    r.heldAt = r.heldAt || {};
                    r.heldAt[pr.sw[1]] = performance.now();
                }
                if (r.model.hold && pr.sw)
                    r.model.hold(onBike || inCar ? null : pr.sw[1] === 'Payung' && outdoors && cb.raining && cb.raining() ? 'Umbrella' : pr.sw[1]);
                if (pr.sw && pr.sw[0] !== r.lastSw) {
                    r.lastSw = pr.sw[0];
                    if (outdoors) {
                        r.model.attack();
                        if (cb.onRemoteSwing && visible)
                            cb.onRemoteSwing(r, pr.sw[1]);
                    }
                }
                // indoors: no fighting, so no swing / durian / selipar from an old copy of the game either
                // chat
                if (pr.msg && pr.msg.i !== r.lastMsg) {
                    r.lastMsg = pr.msg.i;
                    const text = MGC.chatFilter ? MGC.chatFilter.clean(clean(pr.msg.t, 120)) : clean(pr.msg.t, 120);
                    if (text && !net.muted.has(r.peer)) {
                        hud.chat(r.name, text, false, r.peer);
                        if (MGC.audio.babbleAt)
                            MGC.audio.babbleAt(text, r.name, r.x, r.z);
                        freeObj(r.bubble);
                        r.bubble = bubbleSprite(text);
                        sceneFor(r.space).add(r.bubble);
                        r.bubbleT = 6;
                    }
                }
                if (r.bubble) {
                    r.bubbleT -= dt;
                    r.bubble.visible = visible && r.bubbleT > 0;
                    r.bubble.position.set(r.x, r.y + (inCar ? 2.9 : 2.55) + 2 * (r.tagLift || 0) + r.bubble.userData.h / 2, r.z);
                }
                // pickpocket attempts on me, and loot sent back to me
                if (pr.pk && pr.pk.i !== r.lastPk) {
                    r.lastPk = pr.pk.i;
                    if (pr.pk.to === net.myPeer && visible && Math.hypot(pr.p[0] - self.x, pr.p[1] - self.z) < 7 && cb.onPicked) {
                        const amt = cb.onPicked(Math.max(0.05, Math.min(0.2, +pr.pk.f || 0.1)), r);
                        net.loot(r.peer, amt);
                    }
                }
                if (pr.jk && pr.jk.i !== r.lastJk) {
                    r.lastJk = pr.jk.i;
                    if (pr.jk.to === net.myPeer && Math.hypot(pr.p[0] - self.x, pr.p[1] - self.z) < 7 && cb.onJacked)
                        cb.onJacked(r);
                }
                {
                    const j = Math.max(0, Math.min(1e5, +pr.jl || 0));
                    if (r.jail > 0 && j === 0 && cb.onRemoteRelease)
                        setTimeout( () => cb.onRemoteRelease(r), 1500);
                    r.jail = j;
                }
                r.pw = Math.max(0, +pr.pw || 0);
                r.tk = Array.isArray(pr.tk) ? pr.tk : null;
                r.vc = !!pr.vc;
                r.vt = !!pr.vt;
                r.pu = Array.isArray(pr.pu) ? pr.pu : null;
                r.nx = Array.isArray(pr.nx) ? pr.nx : null;
                r.hl = Array.isArray(pr.hl) ? pr.hl : null;
                r.th = +pr.th || 0;
                if (pr.ct !== r.ctRaw) {
                    r.ctRaw = pr.ct;
                    r.ct = Array.isArray(pr.ct) ? pr.ct : null;
                    r.ctAt = performance.now();
                }
                r.ad = Array.isArray(pr.ad) ? pr.ad : null;
                r.vh = pr.vh === undefined ? 100 : Math.max(0, Math.min(100, +pr.vh || 0));
                if (pr.tf !== r.tfRaw) {
                    r.tfRaw = pr.tf;
                    r.tf = Array.isArray(pr.tf) ? pr.tf : null;
                    r.tfAt = performance.now();
                }
                r.sn = Array.isArray(pr.sn) ? pr.sn : null;
                if (pr.wt !== r.wtRaw) {
                    r.wtRaw = pr.wt;
                    r.wt = Array.isArray(pr.wt) ? pr.wt : null;
                }
                if (pr.pd !== r.pdRaw) {
                    r.pdRaw = pr.pd;
                    r.pd = Array.isArray(pr.pd) ? pr.pd : null;
                    r.pdAt = performance.now();
                }
                r.geng = Array.isArray(pr.g) ? {
                    name: String(pr.g[0] || '').slice(0, 16),
                    color: /^#[0-9a-f]{6}$/i.test(pr.g[1]) ? pr.g[1] : '#888888'
                } : null;
                r.fame = Math.max(0, Math.min(1000000, Math.round(+pr.fm) || 0));
                // what another client claims is capped: the server checks the rest
                if (r.lastEv === undefined)
                    r.lastEv = Array.isArray(pr.ev) ? Math.max(0, ...pr.ev.map(e => +e.i || 0)) : 0;
                // events already queued before we met are old news
                if (Array.isArray(pr.ev)) {
                    for (const e of pr.ev) {
                        if (!e || !(+e.i > r.lastEv))
                            continue;
                        r.lastEv = +e.i;
                        if ((e.to === net.myPeer || e.to === '*') && cb.onEvent)
                            try {
                                cb.onEvent(r, e.t, e.d);
                            } catch (err) {
                                console.warn(err);
                            }
                    }
                }
                if (pr.fr && pr.fr.i !== r.lastFr) {
                    r.lastFr = pr.fr.i;
                    if (pr.fr.to === net.myPeer && cb.onFriended)
                        cb.onFriended(r);
                }
                if (pr.lt && pr.lt.i !== r.lastLt) {
                    r.lastLt = pr.lt.i;
                    if (pr.lt.to === net.myPeer && cb.onLoot)
                        cb.onLoot(Math.max(0, Math.min(1e6, +pr.lt.a || 0)), r);
                }
                // attacks aimed at me
                if (pr.atk && pr.atk.i !== r.lastAtk) {
                    r.lastAtk = pr.atk.i;
                    if (pr.atk.to === net.myPeer && visible && Math.hypot(pr.p[0] - self.x, pr.p[1] - self.z) < 7 && cb.onHit)
                        cb.onHit(pr.atk.w, r, pr.atk.s);
                }
            }
        }
        ;
        // other players near a point in my space (combat targets)
        net.targets = space => [...remotes.values()].filter(r => r.visible && !r.inCar && (r.space || '') === (space || ''));
        net.remotes = () => [...remotes.values()].filter(r => !r.ghost);
        // home registry of this district server (game server only; null on the Claude play link or when solo)
        net.serverHomes = () => (room && room.homes) || null;
        net.roomName = () => (room && room.roomName) || null;
        net.canSwitchRoom = () => !!(room && room.switchRoom);
        net.switchRoom = n => room && room.switchRoom ? room.switchRoom(n) : Promise.resolve(null);
        net.claimHome = k => room && room.claimHome ? room.claimHome(k) : Promise.resolve({
            ok: true,
            local: true
        });
        net.freeHome = () => {
            if (room && room.freeHome)
                room.freeHome();
        }
        ;
        return net;
    }
    ;
}
)();
