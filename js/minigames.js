// Overlay mini games and menus. Each opens in #mini and calls onDone(result | null).
(function() {
    const MGC = (window.MGC = window.MGC || {});
    const A = () => MGC.audio;
    const esc = s => String(s).replace(/[&<>"]/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;'
    })[c]);
    const root = () => document.getElementById('mini');

    // every overlay gets a ✕ close button in its corner: it presses OK/Done if there is one, else the game's own quit (card.onX)
    function open(html) {
        // something opened over a menu that was still up (a duel starting while the Geng page was open): finish that menu
        // properly first, or its keys stay hooked and its own close never runs (the game stayed paused: frozen for you and
        // invisible to everyone else)
        {
            const prev = root().querySelector('.mini-card');
            if (prev && prev.onAbort && !root().hidden) {
                const f = prev.onAbort;
                prev.onAbort = null;
                try {
                    f();
                } catch (e) {
                    console.error(e);
                }
            }
        }
        const r = root();
        r.hidden = false;
        r.innerHTML = `<div class="mini-wrap"><div class="mini-card">${html}</div><button class="mg-x" aria-label="Close" title="Close (Esc)">✕</button></div>`;
        const card = r.querySelector('.mini-card');
        r.querySelector('.mg-x').onclick = () => {
            const ok = card.querySelector('#mgOk, #shopClose');
            if (ok) {
                ok.click();
                return;
            }
            if (card.onX)
                card.onX();
        }
        ;
        return card;
    }
    // a big on-screen action button under the canvas (thumb-friendly on phones, clickable on desktop)
    function tapPad(card, labels, onPress) {
        const pad = document.createElement('div');
        pad.className = 'mg-pad';
        pad.innerHTML = labels.map( (l, i) => `<button class="mg-tap" data-i="${i}">${l}</button>`).join('');
        card.appendChild(pad);
        pad.querySelectorAll('.mg-tap').forEach(b => b.addEventListener('pointerdown', e => {
            e.preventDefault();
            b.classList.add('on');
            setTimeout( () => b.classList.remove('on'), 110);
            onPress(+b.dataset.i);
        }
        ));
        return pad;
    }
    function close() {
        const r = root();
        r.hidden = true;
        r.innerHTML = '';
    }

    // Generic keyboard + pointer hook that cleans itself up
    function hook(onKey, onTap, el) {
        const k = e => {
            if (e.repeat)
                return;
            onKey(e);
        }
        ;
        addEventListener('keydown', k, true);
        if (el && onTap)
            el.addEventListener('pointerdown', onTap);
        return () => {
            removeEventListener('keydown', k, true);
            if (el && onTap)
                el.removeEventListener('pointerdown', onTap);
        }
        ;
    }

    // ---------------- Roti Canai Challenge ----------------
    MGC.mini = {};
    MGC.mini.roti = function(onDone) {
        const FX = k => {
            try {
                MGC.workFx && MGC.workFx(k);
            } catch (e) {}
        }
        ;
        // the character behind the card acts it out
        const card = open(`<header><h2>Roti Canai Challenge</h2><small><span>Press</span> <kbd>Space</kbd> <span>or tap when the needle is in the green. ✕ or Esc to quit.</span></small></header>
      <canvas id="mgCanvas" width="560" height="340"></canvas>`);
        const cv = card.querySelector('#mgCanvas')
          , x = cv.getContext('2d');
        const STEPS = [['Tebar', 'Spin & stretch'], ['Terbalik', 'Flip it'], ['Lipat', 'Fold into a square']];
        const ROTIS = 5;
        let roti = 0
          , step = 0
          , needle = 0
          , dirN = 1
          , speed = 1.1
          , zone = 0.22
          , zoneC = 0.5
          , score = 0
          , perfect = 0
          , good = 0;
        let anim = 0
          , msg = ''
          , msgT = 0
          , done = false
          , last = performance.now()
          , spin = 0;
        const newZone = () => {
            zoneC = 0.2 + Math.random() * 0.6;
            zone = Math.max(0.1, 0.24 - roti * 0.025);
            speed = 1.0 + roti * 0.18 + step * 0.08;
        }
        ;
        newZone();
        function press() {
            if (done)
                return;
            const d = Math.abs(needle - zoneC);
            if (d < zone * 0.25) {
                score += 3;
                perfect++;
                msg = 'PERFECT!';
                A().success();
                FX('flip');
                setTimeout( () => FX('happy'), 900);
            } else if (d < zone / 2) {
                score += 2;
                good++;
                msg = 'Bagus!';
                A().slap();
                FX('flip');
            } else {
                msg = 'Alamak, koyak!';
                A().fail();
                FX('sad');
            }
            msgT = 0.8;
            anim = 1;
            step++;
            if (step >= 3) {
                step = 0;
                roti++;
            }
            if (roti >= ROTIS) {
                finish();
                return;
            }
            newZone();
        }
        const unhook = hook(e => {
            if (e.code === 'Space' || e.code === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                press();
            }
            if (e.code === 'Escape') {
                e.stopPropagation();
                quit();
            }
        }
        , () => press(), cv);
        let result = null
          , ended = false;
        function quit() {
            if (ended)
                return;
            ended = true;
            if (!done)
                unhook();
            done = true;
            close();
            onDone(result);
        }
        // closing after the last roti still pays you
        card.onX = quit;
        tapPad(card, ['🫓 TEBAR!'], () => press());
        function finish() {
            done = true;
            unhook();
            const pct = Math.round(score / (ROTIS * 9) * 100);
            const served = Math.round((perfect + good) / 3);
            const pay = Math.round((served * 2 + perfect * 0.5 + 3) * 100) / 100;
            result = {
                score: pct,
                pay,
                perfect,
                good
            };
            setTimeout( () => {
                if (ended)
                    return;
                card.innerHTML = `<header><h2>Shift done!</h2></header>
          <div class="mg-result"><b>${pct}%</b><span>${perfect} perfect · ${good} good · ${15 - perfect - good} torn</span>
          <p>Anneh pays you <strong>RM ${pay.toFixed(2)}</strong>${pct >= 80 ? ' and says you have "tangan emas"!' : pct >= 50 ? '. Not bad, boss!' : '. Practice more, ya.'}</p>
          <button id="mgOk">OK</button></div>`;
                card.querySelector('#mgOk').onclick = () => quit();
            }
            , 600);
        }
        function frame(now) {
            if (done && !root().contains(cv))
                return;
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            if (!done) {
                needle += dirN * speed * dt;
                if (needle > 1) {
                    needle = 1;
                    dirN = -1;
                }
                if (needle < 0) {
                    needle = 0;
                    dirN = 1;
                }
            }
            anim = Math.max(0, anim - dt * 2.5);
            msgT -= dt;
            spin += dt * (step === 0 ? 6 : 1);
            x.fillStyle = '#2b2230';
            x.fillRect(0, 0, 560, 340);
            // griddle
            x.fillStyle = '#1b1f2a';
            x.beginPath();
            x.roundRect ? x.roundRect(80, 120, 400, 200, 20) : x.rect(80, 120, 400, 200);
            x.fill();
            x.fillStyle = '#3a3f4b';
            x.fillRect(96, 136, 368, 168);
            // dough
            x.save();
            x.translate(280, 220);
            const stretch = 0.6 + Math.min(1, roti * 0 + step * 0.35 + 0.3) * 0.6;
            if (step === 1)
                x.scale(1, Math.cos(anim * Math.PI));
            x.rotate(spin * 0.2);
            x.fillStyle = '#f3d29b';
            x.strokeStyle = '#d9a95e';
            x.lineWidth = 3;
            if (step === 2 && anim > 0) {
                x.beginPath();
                x.rect(-50, -50, 100, 100);
                x.fill();
                x.stroke();
            } else {
                x.beginPath();
                x.ellipse(0, 0, 70 * stretch, 62 * stretch, 0, 0, 7);
                x.fill();
                x.stroke();
                x.fillStyle = 'rgba(255,255,255,.25)';
                x.beginPath();
                x.ellipse(-15, -12, 25 * stretch, 14 * stretch, 0.5, 0, 7);
                x.fill();
            }
            x.restore();
            // served stack
            for (let i = 0; i < roti; i++) {
                x.fillStyle = '#e8c27a';
                x.fillRect(490, 300 - i * 12, 52, 9);
            }
            x.fillStyle = '#fffaf0';
            x.font = '600 13px Nunito, sans-serif';
            x.fillText('Served', 492, 324);
            // timing bar
            const bx = 60
              , by = 40
              , bw = 440;
            x.fillStyle = '#fffaf0';
            x.fillRect(bx, by, bw, 26);
            x.fillStyle = '#9fd59a';
            x.fillRect(bx + (zoneC - zone / 2) * bw, by, zone * bw, 26);
            x.fillStyle = '#3fa66a';
            x.fillRect(bx + (zoneC - zone / 8) * bw, by, zone / 4 * bw, 26);
            x.fillStyle = '#e0473a';
            x.fillRect(bx + needle * bw - 3, by - 6, 6, 38);
            x.fillStyle = '#ffd34d';
            x.font = '700 20px Fredoka, sans-serif';
            x.textAlign = 'left';
            if (!done)
                x.fillText(`Roti ${roti + 1}/${ROTIS} · ${STEPS[step][0]}: ${STEPS[step][1]}`, 60, 100);
            x.textAlign = 'right';
            x.fillStyle = '#fffaf0';
            x.fillText('Score ' + score, 500, 100);
            x.textAlign = 'left';
            if (msgT > 0) {
                x.fillStyle = msg === 'PERFECT!' ? '#ffd34d' : msg === 'Bagus!' ? '#9fd59a' : '#f0a39b';
                x.font = '700 34px Fredoka, sans-serif';
                x.textAlign = 'center';
                x.fillText(msg, 280, 180 - (0.8 - msgT) * 30);
                x.textAlign = 'left';
            }
            requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }
    ;

    // ---------------- Workouts ----------------
    // kind: 'lift' (mash Space to push the bar up) | 'run' (alternate ← → / A D in rhythm)
    // opts.view3d: your own character does it in the gym (the game animates it from opts.onTick); the card only shows the meters
    MGC.mini.workout = function(kind, onDone, opts={}) {
        const lift = kind === 'lift'
          , v3 = !!opts.view3d;
        const card = open(`<header><h2>${lift ? 'Bench press' : 'Treadmill run'}</h2><small>${lift ? (MGC.isTouch ? '<span>Tap</span> 👆 <span>fast to push the bar to the top.</span>' : '<span>Tap</span> <kbd>Space</kbd> <span>fast to push the bar to the top.</span>') : (MGC.isTouch ? '<span>Tap</span> 👆 <span>fast to keep running.</span>' : '<span>Alternate</span> <kbd>←</kbd> <kbd>→</kbd> <span>(or A / D) to keep running.</span>')} <span>30 seconds. Esc to stop early.</span></small></header>
      <canvas id="mgCanvas" width="560" height="${v3 ? 120 : 320}"></canvas>`);
        const cv = card.querySelector('#mgCanvas')
          , x = cv.getContext('2d');
        const DUR = 30;
        let t = 0
          , power = 0
          , reps = 0
          , weight = 1
          , done = false
          , last = performance.now()
          , lastKey = ''
          , speed = 0
          , dist = 0
          , legs = 0;
        const unhook = hook(e => {
            if (e.code === 'Escape') {
                e.stopPropagation();
                finish();
                return;
            }
            if (lift && (e.code === 'Space' || e.code === 'Enter')) {
                e.preventDefault();
                e.stopPropagation();
                power += 0.085 / weight;
                A().click();
            }
            if (!lift && ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) {
                e.preventDefault();
                e.stopPropagation();
                const side = e.code === 'ArrowLeft' || e.code === 'KeyA' ? 'L' : 'R';
                if (side !== lastKey) {
                    speed = Math.min(16, speed + 1.3);
                    A().click();
                } else
                    speed = Math.max(0, speed - 1.5);
                lastKey = side;
            }
        }
        , () => {
            if (lift)
                power += 0.085 / weight;
            else {
                speed = Math.min(16, speed + 1);
            }
        }
        , cv);
        // ✕ stops early: the seconds you already did still count
        card.onX = () => {
            if (done)
                return;
            done = true;
            unhook();
            close();
            onDone({
                seconds: Math.round(t),
                reps,
                dist,
                early: true
            });
        }
        ;
        if (lift)
            tapPad(card, ['💪 TOLAK!'], () => {
                if (!done) {
                    power += 0.085 / weight;
                    A().click();
                }
            }
            );
        else
            tapPad(card, ['🦶 Kiri', 'Kanan 🦶'], i => {
                if (done)
                    return;
                const side = i ? 'R' : 'L';
                if (side !== lastKey) {
                    speed = Math.min(16, speed + 1.3);
                    A().click();
                } else
                    speed = Math.max(0, speed - 1.5);
                lastKey = side;
            }
            );
        function finish() {
            if (done)
                return;
            done = true;
            unhook();
            const secs = Math.round(t);
            card.innerHTML = `<header><h2>Workout done!</h2></header><div class="mg-result">
        <b>${lift ? reps + ' reps' : (dist / 1000).toFixed(2) + ' km'}</b><span>${secs} seconds of real exercise counted toward your ${lift ? 'Strength' : 'Stamina and Lung capacity'} stars</span>
        <p>${lift ? (reps >= 12 ? 'Coach Ah Meng: "Kuat gila!"' : 'Coach Ah Meng: "Lagi! Again tomorrow."') : (dist > 120 ? 'Coach Ah Meng: "Laju macam Mat Rempit!"' : 'Coach Ah Meng: "Slowly build up, ok."')}</p>
        <button id="mgOk">OK</button></div>`;
            let sent = false;
            const ok = () => {
                if (sent)
                    return;
                sent = true;
                un2();
                close();
                onDone({
                    seconds: secs,
                    reps,
                    dist
                });
            }
            ;
            const un2 = hook(e => {
                if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space') {
                    e.preventDefault();
                    e.stopPropagation();
                    ok();
                }
            }
            );
            // Esc / Enter on the result also counts the workout
            card.querySelector('#mgOk').onclick = ok;
        }
        function frame(now) {
            if (done)
                return;
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            t += dt;
            if (t >= DUR) {
                finish();
                return;
            }
            x.fillStyle = '#1b1f2a';
            x.fillRect(0, 0, 560, 320);
            if (v3) {
                // just the numbers; the 3D you is on the bench / treadmill behind the card
                if (lift) {
                    power = Math.max(0, power - dt * 0.35 * weight);
                    if (power >= 1) {
                        power = 0;
                        reps++;
                        weight = Math.min(2.2, weight + 0.08);
                        A().success();
                    }
                } else {
                    speed = Math.max(0, speed - dt * 3.2);
                    dist += speed * dt;
                }
                if (opts.onTick)
                    opts.onTick({
                        power,
                        speed,
                        reps,
                        dist,
                        t
                    });
                x.fillStyle = '#fffaf0';
                x.font = '700 24px Fredoka, sans-serif';
                x.fillText(lift ? `Reps: ${reps}` : `${(speed * 1.5).toFixed(1)} km/h`, 24, 38);
                x.font = '600 14px Nunito, sans-serif';
                x.fillText(lift ? `Weight ${Math.round(20 + weight * 20)} kg` : `Distance ${Math.round(dist)} m`, 24, 60);
                const m = lift ? power : speed / 16;
                x.fillStyle = '#3a4152';
                x.fillRect(220, 22, 310, 22);
                x.fillStyle = m > 0.8 ? '#ffd34d' : '#3fa66a';
                x.fillRect(220, 22, 310 * Math.min(1, m), 22);
                x.fillStyle = '#3a4152';
                x.fillRect(24, 96, 506, 10);
                x.fillStyle = '#7cc6e8';
                x.fillRect(24, 96, 506 * (1 - t / DUR), 10);
                requestAnimationFrame(frame);
                return;
            }
            if (lift) {
                power = Math.max(0, power - dt * 0.35 * weight);
                if (power >= 1) {
                    power = 0;
                    reps++;
                    weight = Math.min(2.2, weight + 0.08);
                    A().success();
                }
                // bench + lifter + bar
                const barY = 220 - power * 110;
                x.fillStyle = '#e0473a';
                x.fillRect(180, 240, 200, 26);
                x.fillStyle = '#f3c9a0';
                x.beginPath();
                x.arc(200, 228, 18, 0, 7);
                x.fill();
                x.strokeStyle = '#f3c9a0';
                x.lineWidth = 10;
                x.beginPath();
                x.moveTo(250, 240);
                x.lineTo(250, barY);
                x.moveTo(310, 240);
                x.lineTo(310, barY);
                x.stroke();
                x.fillStyle = '#c9ced6';
                x.fillRect(150, barY - 4, 260, 8);
                x.fillStyle = '#2c2620';
                x.fillRect(140, barY - 28, 18, 56);
                x.fillRect(402, barY - 28, 18, 56);
                // power meter
                x.fillStyle = '#3a4152';
                x.fillRect(480, 40, 30, 240);
                x.fillStyle = power > 0.8 ? '#ffd34d' : '#3fa66a';
                x.fillRect(480, 280 - power * 240, 30, power * 240);
                x.fillStyle = '#fffaf0';
                x.font = '700 24px Fredoka, sans-serif';
                x.fillText(`Reps: ${reps}`, 30, 46);
                x.font = '600 14px Nunito, sans-serif';
                x.fillText(`Weight ${Math.round(20 + weight * 20)} kg`, 30, 70);
            } else {
                speed = Math.max(0, speed - dt * 3.2);
                dist += speed * dt;
                legs += speed * dt * 1.4;
                x.fillStyle = '#4a5568';
                x.fillRect(120, 250, 320, 20);
                x.fillStyle = 'rgba(255,255,255,.15)';
                for (let i = 0; i < 10; i++)
                    x.fillRect(120 + ((i * 36 - dist * 30) % 320 + 320) % 320, 252, 12, 16);
                const cx = 280
                  , hip = 190;
                x.strokeStyle = '#2e4a72';
                x.lineWidth = 12;
                x.lineCap = 'round';
                x.beginPath();
                x.moveTo(cx, hip);
                x.lineTo(cx + Math.sin(legs) * 30, 245);
                x.moveTo(cx, hip);
                x.lineTo(cx - Math.sin(legs) * 30, 245);
                x.stroke();
                x.strokeStyle = '#e0473a';
                x.lineWidth = 26;
                x.beginPath();
                x.moveTo(cx, hip);
                x.lineTo(cx + 6, 130);
                x.stroke();
                x.fillStyle = '#f3c9a0';
                x.beginPath();
                x.arc(cx + 8, 104, 24, 0, 7);
                x.fill();
                x.fillStyle = '#fffaf0';
                x.font = '700 24px Fredoka, sans-serif';
                x.fillText(`${(speed * 1.5).toFixed(1)} km/h`, 30, 46);
                x.font = '600 14px Nunito, sans-serif';
                x.fillText(`Distance ${Math.round(dist)} m`, 30, 70);
            }
            // timer
            x.fillStyle = '#3a4152';
            x.fillRect(30, 296, 500, 10);
            x.fillStyle = '#7cc6e8';
            x.fillRect(30, 296, 500 * (1 - t / DUR), 10);
            requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }
    ;

    // ---------------- Menus & shops ----------------
    // items: [{id,name,desc,price,owned?,equipped?,swatch?}] in sections; onPick(item) returns true to keep open
    // opts.preview(item) → a THREE object to show in a rotating 3D preview: the first tap previews, the button (or a second tap) confirms
    MGC.mini.shop = function(title, subtitle, sections, onPick, onClose, opts={}) {
        const card = open('');
        let selId = null;
        // The big buy / wear button next to the 3D model: label on the left, price in its own chip on the right,
        // green when it will spend money, calm when the item is already yours, grey when it can't be bought.
        const goButton = it => {
            const txt = String((opts.confirm && opts.confirm(it)) || 'OK')
              , m = txt.match(/^(.*?)\s*·\s*(RM\s*[\d.,]+)\s*$/);
            const kind = it.disabled ? 'off' : m ? 'buy' : (it.equipped || it.owned) ? 'have' : 'act';
            return `<button class="go pv-go ${kind}" id="pvGo"${it.disabled ? ' disabled' : ''}><span class="lb">${esc(m ? m[1] : txt)}</span>${m ? `<span class="pr">${esc(m[2])}</span>` : ''}</button>` + (it.disabled ? `<small class="pv-why">${esc(it.disabledText || 'Not available')}</small>` : `<small class="pv-key">Enter ↵ to ${m ? 'buy' : 'confirm'}</small>`);
        }
        ;
        const render = () => {
            const selIt = selId && sections().flatMap(s => s.items).find(i => i.id === selId);
            card.innerHTML = `<header><h2>${esc(title)}</h2><small>${esc(typeof subtitle === "function" ? subtitle() : subtitle)}</small></header>
        ${opts.preview ? `<div class="pv-pane${selIt ? '' : ' empty'}"><div class="pv3d" id="pv3d"></div><div class="pv-info">${selIt ? `<b>${esc(selIt.name)}</b><small>${esc(selIt.desc || '')}</small><small class="pv-hint">Drag to turn · pinch / scroll to zoom</small>${goButton(selIt)}` : `<small>${esc(opts.hint || 'Tap an item to see it in 3D')}</small>`}</div></div>` : ''}
        <div class="shop${opts.food ? ' food' : ''}${opts.cls ? ' ' + esc(opts.cls) : ''}">${sections().map(s => `<section><h3>${esc(s.name)}</h3><div class="items">${s.items.map(it => `
          <button class="item ${it.equipped ? 'eq' : ''} ${it.disabled ? 'off' : ''}" data-id="${esc(it.id)}" ${it.disabled ? 'aria-disabled="true"' : ''}>
            ${it.img ? `<img class="ic" src="${it.img}" alt="">` : ''}${it.swatch ? `<i style="background:${it.swatch}"></i>` : ''}<b>${esc(it.name)}</b>
            ${it.tags ? `<span class="tags">${it.tags.map(t => `<span class="tg ${t[1] || ''}">${esc(t[0])}</span>`).join('')}</span>` : ''}<small>${esc(it.desc || '')}</small><em>${it.disabled ? esc(it.disabledText || 'Not available') : it.em !== undefined ? esc(it.em) : it.equipped ? 'Equipped' : it.owned ? 'Owned' : it.price ? 'RM ' + it.price.toFixed(2) : 'Free'}</em></button>`).join('')}</div></section>`).join('')}</div>
        ${opts.noDone ? '' : '<footer><button id="shopClose">Done</button></footer>'}`;
            if (selId) {
                const b = card.querySelector(`.item[data-id="${CSS.escape(selId)}"]`);
                if (b)
                    b.classList.add('sel');
            }
            // re-rendering wipes the 3D pane: put the selected item's model back (it used to stay empty after buying / wearing)
            if (selIt && opts.preview) {
                const pv = card.querySelector('#pv3d');
                const obj = pv && opts.preview(selIt);
                if (obj)
                    MGC.preview3d.mount(pv, obj, opts.view ? opts.view(selIt) : {});
            }
            const pick = it => {
                if (it && onPick(it))
                    render();
            }
            ;
            card.querySelectorAll('.item').forEach(b => b.onclick = () => {
                const all = sections().flatMap(s => s.items);
                const it = all.find(i => i.id === b.dataset.id);
                if (it && it.disabled && !opts.preview) {
                    if (MGC.audio && MGC.audio.fail)
                        MGC.audio.fail();
                    return;
                }
                const obj = opts.preview && it && it.id !== selId ? opts.preview(it) : null;
                if (obj) {
                    selId = it.id;
                    if (MGC.audio && MGC.audio.click)
                        MGC.audio.click();
                    render();
                    const pp = card.querySelector('.pv-pane');
                    if (pp)
                        pp.scrollIntoView({
                            block: 'nearest'
                        });
                    return;
                }
                if (it && it.disabled) {
                    if (MGC.audio && MGC.audio.fail)
                        MGC.audio.fail();
                    return;
                }
                pick(it);
            }
            );
            const go = card.querySelector('#pvGo');
            if (go) {
                const it = sections().flatMap(s => s.items).find(i => i.id === selId);
                if (it && it.disabled)
                    go.disabled = true;
                go.onclick = () => {
                    const it2 = sections().flatMap(s => s.items).find(i => i.id === selId);
                    if (it2 && !it2.disabled) {
                        const keep = selId;
                        pick(it2);
                        if (opts.preview && card.isConnected && keep === selId && card.querySelector('#pv3d')) {
                            const o = opts.preview(it2);
                            if (o)
                                MGC.preview3d.mount(card.querySelector('#pv3d'), o, opts.view ? opts.view(it2) : {});
                        }
                    }
                }
                ;
            }
            const done = card.querySelector('#shopClose');
            if (done)
                done.onclick = finish;
        }
        ;
        if (opts.noDone) {
            const x = root().querySelector('.mg-x');
            if (x)
                x.hidden = true;
        }
        // a choice you must make (e.g. the room): no Done / ✕
        const unhook = hook(e => {
            if (e.code === 'Escape') {
                e.stopPropagation();
                finish();
            } // Enter buys / confirms the item shown beside the 3D model (not while typing in a text box)
            else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '') && card.querySelector('#pvGo:not([disabled])')) {
                e.stopPropagation();
                e.preventDefault();
                card.querySelector('#pvGo').click();
            }
        }
        );
        let ended = false;
        function finish() {
            if (ended)
                return;
            ended = true;
            card.onAbort = null;
            unhook();
            close();
            if (onClose)
                onClose();
        }
        card.onAbort = () => {
            if (ended)
                return;
            ended = true;
            unhook();
            if (onClose)
                onClose();
        }
        ;
        // replaced by another overlay
        render();
        return {
            refresh: render,
            close: () => {
                if (root().contains(card))
                    finish();
                else if (!ended)
                    card.onAbort();
            }
        };
    }
    ;

    MGC.mini.talk = function(name, lines, onDone) {
        let i = 0;
        const card = open('');
        const render = () => {
            card.innerHTML = `<div class="talk"><b>${esc(name)}</b><p>${esc(lines[i])}</p><button id="talkNext">${i < lines.length - 1 ? 'Next ▸' : 'OK'}</button></div>`;
            card.querySelector('#talkNext').onclick = next;
            if (MGC.audio && MGC.audio.babble)
                MGC.audio.babble(lines[i], name);
        }
        ;
        const next = () => {
            i++;
            if (i >= lines.length) {
                unhook();
                close();
                if (onDone)
                    onDone();
            } else
                render();
        }
        ;
        const unhook = hook(e => {
            if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
                e.preventDefault();
                e.stopPropagation();
                next();
            }
            if (e.code === 'Escape') {
                e.stopPropagation();
                i = lines.length;
                next();
            }
        }
        );
        card.onX = () => {
            i = lines.length;
            next();
        }
        ;
        render();
    }
    ;

    // a line of dialogue with buttons: choices = [{ id, label, sub }], onPick(id) (Escape / X picks the last choice)
    // a number picker: how many (1 … max), with − / + , quick buttons and a box to type in. onPick(n) or onPick(null) on cancel
    MGC.mini.amount = function(title, text, max, onPick, opts={}) {
        const card = open('');
        max = Math.max(1, Math.floor(max));
        let n = Math.min(max, Math.max(1, Math.floor(opts.start || 1)));
        const quick = [...new Set([1, 5, 10, Math.floor(max / 2), max].filter(q => q >= 1 && q <= max))];
        card.innerHTML = `<div class="talk amt-pick"><b>${esc(title)}</b><p>${esc(text)}</p>
      <div class="amt-row"><button class="amt-step" data-d="-1">−</button><input id="amtIn" type="number" inputmode="numeric" min="1" max="${max}" step="1" value="${n}"><button class="amt-step" data-d="1">+</button><small>/ ${max}</small></div>
      <div class="amt-quick">${quick.map(q => `<button data-q="${q}">${q === max ? `All (${q})` : q}</button>`).join('')}</div>
      <div class="choices"><button id="amtOk"><span>${esc(opts.ok || 'OK')}</span></button><button id="amtNo"><span>${esc(opts.cancel || 'Batal · cancel')}</span></button></div></div>`;
        const inp = card.querySelector('#amtIn')
          , set = v => {
            n = Math.min(max, Math.max(1, Math.floor(+v || 1)));
            inp.value = n;
            card.querySelector('#amtOk span').textContent = (opts.okFor ? opts.okFor(n) : opts.ok || 'OK');
        }
        ;
        set(n);
        card.querySelectorAll('[data-d]').forEach(b => b.onclick = () => set(n + +b.dataset.d));
        card.querySelectorAll('[data-q]').forEach(b => b.onclick = () => set(+b.dataset.q));
        inp.oninput = () => {
            const v = Math.floor(+inp.value);
            if (v >= 1) {
                n = Math.min(max, v);
                card.querySelector('#amtOk span').textContent = (opts.okFor ? opts.okFor(n) : opts.ok || 'OK');
            }
        }
        ;
        inp.onkeydown = e => {
            e.stopPropagation();
            if (e.key === 'Enter') {
                set(inp.value);
                finish(n);
            }
        }
        ;
        let ended = false;
        const finish = v => {
            if (ended)
                return;
            ended = true;
            unhook();
            close();
            onPick && onPick(v);
        }
        ;
        card.querySelector('#amtOk').onclick = () => {
            set(inp.value);
            finish(n);
        }
        ;
        card.querySelector('#amtNo').onclick = () => finish(null);
        const unhook = hook(e => {
            if (e.code === 'Escape') {
                e.stopPropagation();
                finish(null);
            }
        }
        );
        card.onX = () => finish(null);
        setTimeout( () => {
            try {
                inp.focus();
                inp.select();
            } catch (e) {}
        }
        , 50);
    }
    ;

    MGC.mini.choose = function(name, text, choices, onPick) {
        const card = open('');
        card.innerHTML = `<div class="talk"><b>${esc(name)}</b><p>${esc(text).replace(/\n/g, '<br>')}</p><div class="choices">${choices.map(c => `<button data-c="${esc(c.id)}"><span>${esc(c.label)}</span>${c.sub ? `<small>${esc(c.sub)}</small>` : ''}</button>`).join('')}</div></div>`;
        const done = id => {
            unhook();
            close();
            onPick && onPick(id);
        }
        ;
        card.querySelectorAll('[data-c]').forEach(b => (b.onclick = () => done(b.dataset.c)));
        // ✕ / Esc = "no thanks": the choice marked cancel (or a no / x / cancel one), never just the last button (closing the pet menu sent it home)
        const cx = (choices.find(c => c.cancel) || choices.find(c => /^(no|x|cancel|none|back)$/.test(String(c.id))) || {}).id ?? null;
        const unhook = hook(e => {
            if (e.code === 'Escape') {
                e.stopPropagation();
                done(cx);
            }
        }
        );
        card.onX = () => done(cx);
        if (MGC.audio && MGC.audio.babble)
            MGC.audio.babble(text, name);
    }
    ;

    // ---------------- Teh Tarik Duel: 5 pulls; stop the pour in the green band (higher band = more foam, but narrower) ----------------
    // opts: { seed, opp: name, oppScore: () => number|null }   onDone({ score }) or onDone(null) if you quit
    MGC.mini.tehTarik = function(opts, onDone) {
        opts = opts || {};
        const card = open(`<header><h2>🫖 Teh Tarik Duel${opts.opp ? ' vs ' + esc(opts.opp) : ''}</h2><small>${KEYTXT('to stop the pull when the stream is in the green. Higher = more foam, but harder. 5 pulls, best total wins.')}</small></header><canvas id="mgCanvas" width="560" height="340"></canvas>`);
        const cv = card.querySelector('#mgCanvas')
          , x = cv.getContext('2d');
        if (opts.compact) {
            card.classList.add('tt-compact');
            card.parentElement.classList.add('tt-compact-wrap');
        }
        // split-screen duel: a small panel at the bottom, the two duellists fill the screen
        let sd = (opts.seed | 0) || 7;
        const rnd = () => {
            sd = (sd * 9301 + 49297) % 233280;
            return sd / 233280;
        }
        ;
        const PULLS = 5
          , pulls = [];
        for (let i = 0; i < PULLS; i++) {
            const w = 0.2 - i * 0.025
              , c = 0.45 + rnd() * 0.35;
            pulls.push({
                lo: Math.max(0.12, c - w / 2),
                hi: Math.min(0.97, c + w / 2),
                sp: 1.5 + i * 0.35 + rnd() * 0.5,
                ph: rnd() * 6
            });
        }
        let i = 0
          , t = 0
          , h = 0
          , score = 0
          , foam = 0
          , done = false
          , fin = false
          , last = performance.now()
          , msg = 'Tarik!'
          , msgT = 1
          , wait = 0
          , spill = 0;
        const press = () => {
            if (done || fin || wait > 0)
                return;
            const P = pulls[i];
            if (h >= P.lo && h <= P.hi) {
                const mid = (P.lo + P.hi) / 2
                  , close = 1 - Math.abs(h - mid) / ((P.hi - P.lo) / 2)
                  , pts = Math.round(12 + close * 4 + h * 4);
                score += pts;
                foam = Math.min(1, foam + 0.12 + h * 0.1);
                msg = close > 0.7 ? `Perfect! +${pts}` : `Bagus +${pts}`;
                A().success();
            } else {
                msg = h > P.hi ? 'Terlalu tinggi! Tumpah…' : 'Too low: no foam';
                spill = h > P.hi ? 1 : 0;
                A().fail();
            }
            msgT = 1;
            wait = 0.8;
            FX();
        }
        ;
        const FX = () => {}
        ;
        // (the character's 'tarik' pose already pumps the jug)
        const finish = res => {
            if (done)
                return;
            done = true;
            unhook();
            close();
            onDone && onDone(res);
        }
        ;
        const unhook = hook(e => {
            if (e.code === 'Space' || e.code === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                press();
            } else if (e.code === 'Escape') {
                e.stopPropagation();
                finish(null);
            }
        }
        , e => {
            e.preventDefault();
            press();
        }
        , cv);
        tapPad(card, ['🫖 TARIK!'], press);
        card.onX = () => finish(null);
        const draw = () => {
            const W = 560
              , H = 340;
            x.clearRect(0, 0, W, H);
            const g = x.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#3a2a1f');
            g.addColorStop(1, '#6b4a33');
            x.fillStyle = g;
            x.fillRect(0, 0, W, H);
            // the height meter
            const mx = 470
              , my0 = 300
              , mh = 250
              , P = pulls[Math.min(i, PULLS - 1)];
            x.fillStyle = '#2a1d15';
            x.fillRect(mx, my0 - mh, 34, mh);
            x.fillStyle = '#3fa66a';
            x.fillRect(mx, my0 - P.hi * mh, 34, (P.hi - P.lo) * mh);
            x.fillStyle = '#ffd34d';
            x.fillRect(mx - 6, my0 - h * mh - 2, 46, 4);
            x.fillStyle = '#fffaf0';
            x.font = '700 13px Fredoka, sans-serif';
            x.textAlign = 'center';
            x.fillText('TINGGI', mx + 17, my0 + 18);
            // jug up top, glass below, the stream between them
            const gx = 230
              , top = 300 - (60 + h * 190);
            x.fillStyle = '#c9ced6';
            x.beginPath();
            x.roundRect ? x.roundRect(gx - 50, top - 46, 64, 46, 8) : x.rect(gx - 50, top - 46, 64, 46);
            x.fill();
            x.fillRect(gx + 10, top - 34, 16, 8);
            if (!done && wait <= 0) {
                x.strokeStyle = '#c98a4a';
                x.lineWidth = 6;
                x.beginPath();
                x.moveTo(gx + 22, top - 30);
                x.quadraticCurveTo(gx + 26, (top + 240) / 2, gx, 240);
                x.stroke();
            }
            x.fillStyle = 'rgba(255,255,255,.35)';
            x.fillRect(gx - 32, 240, 64, 70);
            x.fillStyle = '#b8743c';
            x.fillRect(gx - 30, 248 + (1 - Math.min(1, (i + 1) / PULLS)) * 40, 60, 60 - (1 - Math.min(1, (i + 1) / PULLS)) * 40);
            x.fillStyle = '#f6e7c8';
            x.fillRect(gx - 30, 246 + (1 - Math.min(1, (i + 1) / PULLS)) * 40 - foam * 18, 60, foam * 18 + 2);
            if (spill > 0) {
                x.fillStyle = `rgba(184,116,60,${spill})`;
                x.beginPath();
                x.ellipse(gx, 314, 70, 9, 0, 0, 7);
                x.fill();
            }
            // scores
            x.textAlign = 'left';
            x.fillStyle = '#ffd34d';
            x.font = '700 22px Fredoka, sans-serif';
            x.fillText(`You ${score}`, 22, 38);
            const os = opts.oppScore ? opts.oppScore() : null;
            if (opts.opp) {
                x.fillStyle = '#9fd3f0';
                x.fillText(`${opts.opp.slice(0, 12)} ${os == null ? '…' : os}`, 22, 68);
            }
            x.fillStyle = '#fffaf0';
            x.font = '600 15px Nunito, sans-serif';
            x.fillText(`Pull ${Math.min(i + 1, PULLS)}/${PULLS}`, 22, 96);
            if (msgT > 0) {
                x.globalAlpha = Math.min(1, msgT * 1.5);
                x.textAlign = 'center';
                x.font = '700 26px Fredoka, sans-serif';
                x.fillStyle = '#fffaf0';
                x.fillText(msg, 250, 150);
                x.globalAlpha = 1;
            }
        }
        ;
        const tick = now => {
            if (opts.onH) {
                try {
                    opts.onH(done || fin ? null : h, {
                        pull: i,
                        wait: wait > 0
                    });
                } catch (e) {}
            }
            if (done)
                return;
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            t += dt;
            msgT -= dt;
            spill = Math.max(0, spill - dt);
            if (wait > 0) {
                wait -= dt;
                if (wait <= 0) {
                    i++;
                    if (i >= PULLS) {
                        draw();
                        fin = true;
                        setTimeout( () => finish({
                            score
                        }), 700);
                        return;
                    }
                    t = 0;
                }
            } else {
                const P = pulls[i];
                h = 0.5 + 0.47 * Math.sin(t * P.sp + P.ph);
            }
            draw();
            requestAnimationFrame(tick);
        }
        ;
        requestAnimationFrame(tick);
    }
    ;

    // ---------------- Sports (Pusat Sukan Jaguh) ----------------
    // kind: badminton | pickleball (rally, first to 5) · bowling (5 frames) · futsal (5 penalties)
    const KEYTXT = (t) => MGC.isTouch ? `<span>Tap</span> 👆 <span>${t}</span>` : `<span>Press</span> <kbd>Space</kbd> <span>${t}</span>`;
    MGC.mini.sport = function(kind, onDone) {
        const TITLES = {
            badminton: 'Badminton vs Coach Lee',
            pickleball: 'Pickleball vs Auntie Mei',
            bowling: 'Bowling · 5 frames',
            futsal: 'Futsal penalty shootout'
        };
        const HELP = {
            badminton: KEYTXT('when the shuttle reaches the green zone. First to 5 points. ✕ or Esc to quit.'),
            pickleball: KEYTXT('after the ball bounces in your green zone. Watch for soft dinks! First to 5. ✕ or Esc to quit.'),
            bowling: KEYTXT('once to lock your aim, then again to set power. ✕ or Esc to quit.'),
            futsal: KEYTXT('to shoot where the target is. Beat the keeper! ✕ or Esc to quit.'),
        };
        const card = open(`<header><h2>${TITLES[kind]}</h2><small>${HELP[kind]}</small></header><canvas id="mgCanvas" width="560" height="340"></canvas>`);
        const cv = card.querySelector('#mgCanvas')
          , x = cv.getContext('2d');
        let done = false
          , last = performance.now()
          , msg = ''
          , msgT = 0
          , T = 0;
        const say = (m, good) => {
            msg = m;
            msgT = 1;
            if (good === true)
                A().success();
            else if (good === false)
                A().fail();
            else
                A().slap();
        }
        ;
        const unhook = hook(e => {
            if (e.code === 'Space' || e.code === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                press();
            }
            if (e.code === 'Escape') {
                e.stopPropagation();
                finish(true);
            }
        }
        , () => press(), cv);
        function finish(quit, result) {
            if (done)
                return;
            done = true;
            unhook();
            if (quit) {
                close();
                onDone(null);
                return;
            }
            card.innerHTML = `<header><h2>${result.win ? 'Menang! You win!' : 'Kalah… Good game!'}</h2></header><div class="mg-result"><b>${result.big}</b><span>${result.small}</span>
        <p>${result.win ? 'The crowd cheers. Jaguh kampung!' : 'Practice makes perfect. Jom main lagi!'}</p><button id="mgOk">OK</button></div>`;
            card.querySelector('#mgOk').onclick = () => {
                close();
                onDone(result);
            }
            ;
        }
        card.onX = () => finish(true);
        tapPad(card, [{
            badminton: '🏸 PUKUL!',
            pickleball: '🏓 PUKUL!',
            bowling: '🎳 GOLEK!',
            futsal: '⚽ SEPAK!'
        }[kind]], () => press());
        const text = (t, px, py, size=20, col='#fffaf0', align='left') => {
            x.fillStyle = col;
            x.font = `700 ${size}px Fredoka, sans-serif`;
            x.textAlign = align;
            x.fillText(t, px, py);
            x.textAlign = 'left';
        }
        ;
        let press = () => {}
          , draw = () => {}
        ;

        if (kind === 'badminton' || kind === 'pickleball') {
            const pb = kind === 'pickleball';
            let me = 0
              , cpu = 0
              , b = 0
              , dir = 1
              , speed = 0.9
              , rally = 0
              , state = 'serve'
              , dink = false
              , hitWin = false
              , wait = 0.8;
            // b: 0 = at the CPU (left), 1 = at me (right); zone where I must hit: 0.82..0.97 (pickleball: after the bounce at 0.78)
            const zone = () => pb ? [0.84, 0.98] : [0.8, 0.96];
            press = () => {
                if (done || state !== 'flying' || dir !== 1)
                    return;
                const [a,z] = zone();
                if (b >= a && b <= z) {
                    const sweet = Math.abs(b - (a + z) / 2) < 0.03;
                    rally++;
                    dir = -1;
                    speed = Math.min(2.4, speed + 0.1);
                    hitWin = sweet;
                    say(sweet ? (pb ? 'Drive!' : 'SMASH!') : 'Nice!', null);
                } else {
                    cpu++;
                    say(b < a ? 'Too early!' : 'Too late!', false);
                    state = 'point';
                    wait = 1.1;
                }
            }
            ;
            draw = dt => {
                if (state === 'serve' || state === 'point') {
                    wait -= dt;
                    if (wait <= 0) {
                        if (me >= 5 || cpu >= 5) {
                            finish(false, {
                                win: me > cpu,
                                big: `${me} – ${cpu}`,
                                small: `Longest rally: ${rally} hits`,
                                score: me * 20,
                                seconds: Math.round(T)
                            });
                            return;
                        }
                        state = 'flying';
                        b = 0;
                        dir = 1;
                        speed = 0.85 + (me + cpu) * 0.04;
                        dink = false;
                    }
                }
                if (state === 'flying') {
                    b += dir * speed * (dink ? 0.6 : 1) * dt;
                    if (dir === 1 && b > 1.02) {
                        cpu++;
                        say('Missed!', false);
                        state = 'point';
                        wait = 1.1;
                    }
                    if (dir === -1 && b <= 0.05) {
                        // CPU returns unless your shot was a sweet-spot winner (or it just misses sometimes)
                        const miss = Math.random() < (hitWin ? 0.55 : 0.12 + rally * 0.015);
                        if (miss) {
                            me++;
                            say('Point!', true);
                            state = 'point';
                            wait = 1.1;
                        } else {
                            dir = 1;
                            dink = pb && Math.random() < 0.3;
                            hitWin = false;
                            A().click();
                        }
                    }
                }
                // court (side view)
                x.fillStyle = pb ? '#2d6a9f' : '#2f8f5a';
                x.fillRect(0, 0, 560, 340);
                x.fillStyle = pb ? '#f08a3c' : '#3fa66a';
                x.fillRect(0, 280, 560, 60);
                x.fillStyle = '#fffaf0';
                x.fillRect(20, 278, 520, 4);
                x.fillRect(278, 200, 4, 82);
                x.fillStyle = 'rgba(255,255,255,.5)';
                x.fillRect(280, 200, 2, 80);
                if (pb) {
                    x.fillStyle = 'rgba(255,255,255,.25)';
                    x.fillRect(200, 278, 160, 4);
                    text('kitchen', 248, 300, 12);
                }
                const [za,zz] = zone();
                x.fillStyle = 'rgba(155,227,122,.35)';
                x.fillRect(20 + za * 520, 120, (zz - za) * 520, 158);
                // players
                const fig = (px, col, swing) => {
                    x.fillStyle = col;
                    x.fillRect(px - 12, 210, 24, 50);
                    x.fillStyle = '#f3c9a0';
                    x.beginPath();
                    x.arc(px, 196, 15, 0, 7);
                    x.fill();
                    x.strokeStyle = '#2c2620';
                    x.lineWidth = 4;
                    x.beginPath();
                    x.moveTo(px, 225);
                    x.lineTo(px + swing * 26, 190);
                    x.stroke();
                    x.fillStyle = '#2c2620';
                    x.fillRect(px - 10, 260, 8, 20);
                    x.fillRect(px + 2, 260, 8, 20);
                }
                ;
                fig(60, '#e0473a', dir === 1 ? 0.6 : -0.6);
                fig(500, '#3d7fd1', dir === -1 ? -0.8 : 0.4);
                // projectile: high arc for a shuttle, bounce for pickleball
                const px = 20 + b * 520;
                let py;
                if (pb) {
                    const bounceAt = dir === 1 ? 0.78 : 0.22;
                    const t1 = dir === 1 ? b / bounceAt : (1 - b) / (1 - bounceAt);
                    py = (dir === 1 ? b < bounceAt : b > bounceAt) ? 270 - Math.sin(Math.min(1, t1) * Math.PI) * (dink ? 50 : 120) : 270 - Math.sin(((dir === 1 ? (b - bounceAt) / (1 - bounceAt) : (bounceAt - b) / bounceAt)) * Math.PI * 0.5) * 70;
                } else
                    py = 220 - Math.sin(b * Math.PI) * 150;
                if (state === 'flying') {
                    if (pb) {
                        x.fillStyle = '#ffd34d';
                        x.beginPath();
                        x.arc(px, py, 8, 0, 7);
                        x.fill();
                        x.fillStyle = '#c99a1a';
                        for (const [ox,oy] of [[-3, -2], [2, 3], [3, -3]]) {
                            x.beginPath();
                            x.arc(px + ox, py + oy, 1.4, 0, 7);
                            x.fill();
                        }
                    } else {
                        x.save();
                        x.translate(px, py);
                        x.rotate(dir === 1 ? 0.3 : Math.PI - 0.3);
                        x.fillStyle = '#fffaf0';
                        x.beginPath();
                        x.moveTo(0, 0);
                        x.lineTo(-18, -8);
                        x.lineTo(-18, 8);
                        x.closePath();
                        x.fill();
                        x.fillStyle = '#e0473a';
                        x.beginPath();
                        x.arc(2, 0, 5, 0, 7);
                        x.fill();
                        x.restore();
                    }
                }
                text(`You ${me}`, 520, 36, 24, '#fffaf0', 'right');
                text(`${pb ? 'Auntie Mei' : 'Coach Lee'} ${cpu}`, 40, 36, 24);
                text(`Rally ${rally}`, 280, 36, 16, '#ffd34d', 'center');
            }
            ;
        }

        if (kind === 'bowling') {
            let frameN = 0
              , ball = 1
              , pins = 10
              , total = 0
              , strikes = 0
              , phase = 'aim'
              , aim = 0
              , aimDir = 1
              , power = 0
              , powDir = 1
              , lockedAim = 0
              , roll = 0
              , standing = Array(10).fill(true)
              , wait = 0;
            const PIN = [[0, 0], [-1, 1], [1, 1], [-2, 2], [0, 2], [2, 2], [-3, 3], [-1, 3], [1, 3], [3, 3]];
            press = () => {
                if (done)
                    return;
                if (phase === 'aim') {
                    lockedAim = aim;
                    phase = 'power';
                    A().click();
                } else if (phase === 'power') {
                    phase = 'roll';
                    roll = 0;
                    A().click();
                }
            }
            ;
            function knock() {
                const acc = 1 - Math.min(1, Math.abs(lockedAim) * 1.6)
                  , pw = 1 - Math.abs(power - 0.8) * 1.5;
                const q = Math.max(0, acc * 0.7 + pw * 0.3);
                let down = 0;
                PIN.forEach( ([px], i) => {
                    if (!standing[i])
                        return;
                    const near = 1 - Math.min(1, Math.abs(px / 3 - lockedAim * 1.2) * 0.9);
                    if (Math.random() < q * 0.75 + near * 0.35 - 0.05) {
                        standing[i] = false;
                        down++;
                    }
                }
                );
                pins -= down;
                if (pins === 0 && ball === 1) {
                    strikes++;
                    total += 15;
                    say('STRIKE!', true);
                } else if (pins === 0) {
                    total += 12;
                    say('Spare!', true);
                } else {
                    total += down;
                    say(down ? `${down} pins` : 'Longkang! Gutter!', down ? null : false);
                }
                if (pins === 0 || ball === 2) {
                    frameN++;
                    ball = 1;
                    pins = 10;
                    standing = Array(10).fill(true);
                } else
                    ball = 2;
                if (frameN >= 5) {
                    wait = 1.2;
                    phase = 'end';
                } else {
                    phase = 'aim';
                }
            }
            draw = dt => {
                if (phase === 'aim') {
                    aim += aimDir * dt * 1.4;
                    if (Math.abs(aim) > 1) {
                        aim = Math.sign(aim);
                        aimDir = -aimDir;
                    }
                }
                if (phase === 'power') {
                    power += powDir * dt * 1.3;
                    if (power > 1 || power < 0) {
                        power = Math.max(0, Math.min(1, power));
                        powDir = -powDir;
                    }
                }
                if (phase === 'roll') {
                    roll += dt * (0.5 + power);
                    if (roll >= 1)
                        knock();
                }
                if (phase === 'end') {
                    wait -= dt;
                    if (wait <= 0) {
                        finish(false, {
                            win: total >= 45,
                            big: `${total} pts`,
                            small: `${strikes} strike${strikes === 1 ? '' : 's'} in 5 frames (45+ wins)`,
                            score: total,
                            seconds: Math.round(T)
                        });
                        return;
                    }
                }
                // lane (top-down, ball rolls up)
                x.fillStyle = '#2b2230';
                x.fillRect(0, 0, 560, 340);
                x.fillStyle = '#d9a86a';
                x.fillRect(200, 20, 160, 310);
                x.fillStyle = 'rgba(0,0,0,.08)';
                for (let i = 0; i < 8; i++)
                    x.fillRect(200 + i * 20, 20, 2, 310);
                x.fillStyle = '#3a3330';
                x.fillRect(184, 20, 16, 310);
                x.fillRect(360, 20, 16, 310);
                PIN.forEach( ([px,py], i) => {
                    if (!standing[i])
                        return;
                    const cx = 280 + px * 14
                      , cy = 50 + py * 14;
                    x.fillStyle = '#fffaf0';
                    x.beginPath();
                    x.arc(cx, cy, 6, 0, 7);
                    x.fill();
                    x.fillStyle = '#e0473a';
                    x.fillRect(cx - 4, cy - 1, 8, 2);
                }
                );
                const bx = 280 + (phase === 'aim' ? aim : lockedAim) * 70
                  , by = phase === 'roll' ? 300 - roll * 250 : 300;
                x.fillStyle = '#5b3fa0';
                x.beginPath();
                x.arc(bx + (phase === 'roll' ? lockedAim * 20 * roll : 0), by, 11, 0, 7);
                x.fill();
                if (phase === 'aim') {
                    x.strokeStyle = '#ffd34d';
                    x.setLineDash([6, 6]);
                    x.beginPath();
                    x.moveTo(bx, 290);
                    x.lineTo(280 + aim * 40, 80);
                    x.stroke();
                    x.setLineDash([]);
                }
                // power meter
                x.fillStyle = '#3a4152';
                x.fillRect(420, 60, 26, 220);
                x.fillStyle = Math.abs(power - 0.8) < 0.08 ? '#ffd34d' : '#3fa66a';
                x.fillRect(420, 280 - power * 220, 26, power * 220);
                x.fillStyle = 'rgba(255,211,77,.5)';
                x.fillRect(416, 280 - 0.88 * 220, 34, 0.16 * 220);
                text(`Frame ${Math.min(5, frameN + 1)}/5 · Ball ${ball}`, 24, 40, 18);
                text(`Score ${total}`, 24, 66, 22, '#ffd34d');
                text(phase === 'aim' ? 'Lock your aim' : phase === 'power' ? 'Set the power' : '', 24, 100, 14);
            }
            ;
        }

        if (kind === 'futsal') {
            let shot = 0
              , goals = 0
              , tx = 0
              , ty = 0
              , phase = 'aim'
              , fly = 0
              , sx = 0
              , sy = 0
              , keeper = 0
              , kTarget = 0
              , wait = 0;
            press = () => {
                if (done || phase !== 'aim')
                    return;
                sx = tx;
                sy = ty;
                phase = 'fly';
                fly = 0;
                A().click();
                // keeper guesses: dives toward a side, slightly favouring where you aim
                kTarget = Math.random() < 0.45 ? Math.sign(sx) * (0.4 + Math.random() * 0.5) : (Math.random() * 2 - 1) * 0.9;
            }
            ;
            draw = dt => {
                if (phase === 'aim') {
                    T;
                    tx = Math.sin(T * 1.7) * 1.05;
                    ty = 0.5 + Math.sin(T * 2.6 + 1) * 0.55;
                }
                if (phase === 'fly') {
                    fly += dt * 2.2;
                    keeper += (kTarget - keeper) * Math.min(1, dt * 6);
                    if (fly >= 1) {
                        shot++;
                        const inGoal = Math.abs(sx) < 1 && sy < 1;
                        const saved = inGoal && Math.abs(sx - keeper) < 0.32 && sy < 0.85;
                        if (!inGoal)
                            say('Tinggi sangat! Miss!', false);
                        else if (saved)
                            say('Saved!', false);
                        else {
                            goals++;
                            say('GOOOL!', true);
                        }
                        phase = 'wait';
                        wait = 1.1;
                    }
                }
                if (phase === 'wait') {
                    wait -= dt;
                    if (wait <= 0) {
                        keeper = 0;
                        if (shot >= 5) {
                            finish(false, {
                                win: goals >= 3,
                                big: `${goals} / 5 goals`,
                                small: '3 or more goals wins',
                                score: goals * 20,
                                seconds: Math.round(T)
                            });
                            return;
                        }
                        phase = 'aim';
                    }
                }
                x.fillStyle = '#7cc6e8';
                x.fillRect(0, 0, 560, 340);
                x.fillStyle = '#2f8f5a';
                x.fillRect(0, 230, 560, 110);
                x.fillStyle = 'rgba(255,255,255,.08)';
                for (let i = 0; i < 6; i++)
                    x.fillRect(i * 100, 230, 50, 110);
                // goal frame
                const gx = 140
                  , gw = 280
                  , gy = 90
                  , gh = 140;
                x.fillStyle = 'rgba(255,255,255,.25)';
                for (let i = 0; i <= 14; i++)
                    x.fillRect(gx + i * 20, gy, 1, gh);
                for (let i = 0; i <= 7; i++)
                    x.fillRect(gx, gy + i * 20, gw, 1);
                x.fillStyle = '#fffaf0';
                x.fillRect(gx - 6, gy - 6, gw + 12, 8);
                x.fillRect(gx - 6, gy, 8, gh);
                x.fillRect(gx + gw - 2, gy, 8, gh);
                // keeper
                const kx = 280 + keeper * 140;
                x.fillStyle = '#ffd34d';
                x.fillRect(kx - 16, 160, 32, 50);
                x.fillStyle = '#f3c9a0';
                x.beginPath();
                x.arc(kx, 148, 13, 0, 7);
                x.fill();
                x.fillStyle = '#ffd34d';
                x.fillRect(kx - 40, 168, 24, 8);
                x.fillRect(kx + 16, 168, 24, 8);
                // target / ball
                const mx = 280 + (phase === 'aim' ? tx : sx) * 140
                  , my = gy + (phase === 'aim' ? ty : sy) * gh;
                if (phase === 'aim') {
                    x.strokeStyle = '#e0473a';
                    x.lineWidth = 3;
                    x.beginPath();
                    x.arc(mx, my, 14, 0, 7);
                    x.moveTo(mx - 20, my);
                    x.lineTo(mx + 20, my);
                    x.moveTo(mx, my - 20);
                    x.lineTo(mx, my + 20);
                    x.stroke();
                }
                const bx = 280 + (mx - 280) * (phase === 'fly' ? fly : 0)
                  , by = 310 + (my - 310) * (phase === 'fly' ? fly : 0)
                  , br = 16 - (phase === 'fly' ? fly * 8 : 0);
                x.fillStyle = '#fffaf0';
                x.beginPath();
                x.arc(bx, by, br, 0, 7);
                x.fill();
                x.fillStyle = '#2c2620';
                x.beginPath();
                x.arc(bx, by, br * 0.35, 0, 7);
                x.fill();
                text(`Shot ${Math.min(5, shot + 1)}/5`, 24, 36, 18);
                text(`Goals ${goals}`, 536, 36, 22, '#2c2620', 'right');
            }
            ;
        }

        function frame(now) {
            if (done)
                return;
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            T += dt;
            draw(dt);
            if (done)
                return;
            msgT -= dt;
            if (msgT > 0)
                text(msg, 280, 150 - (1 - msgT) * 20, 34, '#ffd34d', 'center');
            requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }
    ;

    // ---------------- ATM ----------------
    // getState() -> {wallet, bank}; onDo('dep'|'wd', amount) returns a message
    MGC.mini.atm = function(bankName, color, getState, onDo, onClose, extra) {
        const card = open('');
        let note = '';
        const render = () => {
            const st = getState();
            card.innerHTML = `<header><h2>${esc(bankName)} ATM</h2><small>Money in the bank is safe from pickpockets and fainting bills.</small></header>
        <div class="atm" style="--bank:${color}"><dl><dt>Wallet</dt><dd>RM ${st.wallet.toFixed(2)}</dd><dt>Bank balance</dt><dd>RM ${st.bank.toFixed(2)}</dd></dl>
        <div class="atm-btns"><button data-a="dep" data-v="50">Deposit RM 50</button><button data-a="dep" data-v="all">Deposit all</button>
        <button data-a="wd" data-v="50">Withdraw RM 50</button><button data-a="wd" data-v="all">Withdraw all</button></div>
        <div class="atm-custom"><label><span>RM</span><input id="atmAmt" type="number" inputmode="decimal" min="0.01" step="0.01" placeholder="Other amount"></label><button data-c="dep">Deposit</button><button data-c="wd">Withdraw</button></div>
        ${extra ? `<button class="atm-loan" id="atmExtra">${esc(extra.label)}</button>` : ''}<p class="atm-note">${esc(note)}</p></div>
        <footer><button id="shopClose">Done</button></footer>`;
            card.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
                note = onDo(b.dataset.a, b.dataset.v === 'all' ? Infinity : +b.dataset.v) || '';
                A().coin();
                render();
            }
            );
            // any amount you type (to the sen): more than you have is refused with a message, not quietly cut down
            const amt = card.querySelector('#atmAmt');
            card.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
                const v = Math.round(parseFloat(String(amt.value).replace(',', '.')) * 100) / 100;
                if (!(v > 0) || !isFinite(v)) {
                    note = 'Type an amount first (like 25 or 12.50).';
                    render();
                    setTimeout( () => {
                        const i = card.querySelector('#atmAmt');
                        if (i)
                            i.focus();
                    }
                    , 0);
                    return;
                }
                note = onDo(b.dataset.c, v, true) || '';
                A().coin();
                render();
            }
            );
            amt.onkeydown = e => {
                e.stopPropagation();
            }
            ;
            // typing digits never moves you or presses game keys
            card.querySelector('#shopClose').onclick = finish;
            const ex = card.querySelector('#atmExtra');
            if (ex)
                ex.onclick = () => {
                    finish();
                    extra.run();
                }
                ;
        }
        ;
        const unhook = hook(e => {
            if (e.code === 'Escape') {
                e.stopPropagation();
                finish();
            }
        }
        );
        function finish() {
            unhook();
            close();
            if (onClose)
                onClose();
        }
        render();
    }
    ;

    // ---------------- Phone gallery (IndexedDB, per browser) ----------------
    MGC.gallery = (function() {
        let dbp = null;
        const mem = [];
        // fallback when IndexedDB is blocked
        function db() {
            if (dbp)
                return dbp;
            dbp = new Promise( (res, rej) => {
                try {
                    const rq = indexedDB.open('mgc-gallery', 1);
                    rq.onupgradeneeded = () => rq.result.createObjectStore('photos', {
                        keyPath: 'id'
                    });
                    rq.onsuccess = () => res(rq.result);
                    rq.onerror = () => rej(rq.error);
                } catch (e) {
                    rej(e);
                }
            }
            ).catch( () => null);
            return dbp;
        }
        const tx = (d, mode, fn) => new Promise( (res, rej) => {
            try {
                const t = d.transaction('photos', mode);
                const r = fn(t.objectStore('photos'));
                t.oncomplete = () => res(r && r.result);
                t.onerror = () => rej(t.error);
            } catch (e) {
                rej(e);
            }
        }
        );
        return {
            async add(data) {
                const p = {
                    id: Date.now() + '-' + Math.floor(Math.random() * 1e4),
                    t: Date.now(),
                    data
                };
                const d = await db();
                if (!d) {
                    mem.unshift(p);
                    return p;
                }
                try {
                    await tx(d, 'readwrite', s => s.put(p));
                } catch (e) {
                    mem.unshift(p);
                }
                return p;
            },
            async list() {
                const d = await db();
                let out = [];
                if (d) {
                    try {
                        out = await tx(d, 'readonly', s => s.getAll()) || [];
                    } catch (e) {
                        out = [];
                    }
                }
                return mem.concat(out).sort( (a, b) => b.t - a.t);
            },
            async del(id) {
                const i = mem.findIndex(p => p.id === id);
                if (i >= 0) {
                    mem.splice(i, 1);
                    return;
                }
                const d = await db();
                if (d) {
                    try {
                        await tx(d, 'readwrite', s => s.delete(id));
                    } catch (e) {}
                }
            },
        };
    }
    )();

    // ---------------- Part-time shift: a run of quick tasks (timing needle, tap-in-order, hold-and-release) ----------------
    // cfg: { title, boss, icon, rounds: [{ name, tasks: [{ type: 'timing'|'seq'|'hold', label, items?, target?, unit?, max? }] }], basePay, perRound }
    MGC.mini.shift = function(cfg, onDone) {
        const FX = k => {
            try {
                MGC.workFx && MGC.workFx(k);
            } catch (e) {}
        }
        ;
        // the character behind the card acts it out
        const card = open(`<header><h2>${cfg.icon || '💼'} ${esc(cfg.title)}</h2><small>${esc(cfg.help || 'Space / tap to act · keys 1-4 for buttons · Esc to quit')}</small></header>
      <div class="sh-wrap"><div class="sh-top"><b id="shRound"></b><span id="shScore"></span></div><div class="sh-task" id="shTask"></div><div class="sh-stage" id="shStage"></div><div class="sh-msg" id="shMsg"></div></div>`);
        card.classList.add('shift-card');
        const $ = id => card.querySelector('#' + id);
        const flat = [];
        cfg.rounds.forEach( (r, ri) => r.tasks.forEach( (t, ti) => flat.push(Object.assign({
            round: ri,
            rname: r.name,
            first: ti === 0
        }, t))));
        let i = -1
          , T = null
          , pts = 0
          , maxPts = flat.length * 3
          , done = false
          , last = performance.now()
          , msgT = 0
          , held = false;
        const say = (m, good) => {
            const el = $('shMsg');
            el.textContent = m;
            el.className = 'sh-msg show ' + (good ? 'good' : 'bad');
            msgT = 0.9;
        }
        ;
        function grade(q, txt) {
            if (cfg.anim)
                FX(q >= 3 ? 'happy' : q >= 1 ? cfg.anim : 'sad');
            pts += q;
            q >= 3 ? A().success() : q >= 2 ? A().coin && A().coin() : A().fail();
            say(txt || (q >= 3 ? 'PERFECT!' : q >= 2 ? 'Bagus!' : q >= 1 ? 'Boleh la…' : 'Alamak!'), q >= 2);
            setTimeout(next, 650);
            T.over = true;
        }
        function next() {
            if (done)
                return;
            i++;
            if (i >= flat.length)
                return finish();
            T = Object.assign({
                t: 0,
                over: false
            }, flat[i]);
            $('shRound').textContent = `${T.rname} (${T.round + 1}/${cfg.rounds.length})`;
            $('shScore').textContent = `⭐ ${pts}`;
            $('shTask').innerHTML = `<b>${esc(T.label)}</b>`;
            const st = $('shStage');
            if (T.type === 'timing') {
                T.n = 0;
                T.dir = 1;
                T.speed = 0.9 + T.round * 0.18 + Math.random() * 0.3;
                T.zc = 0.2 + Math.random() * 0.6;
                T.zw = Math.max(0.1, 0.22 - T.round * 0.03);
                st.innerHTML = `<div class="sh-bar"><i class="sh-zone" style="left:${(T.zc - T.zw / 2) * 100}%;width:${T.zw * 100}%"></i><i class="sh-zone2" style="left:${(T.zc - T.zw / 8) * 100}%;width:${T.zw / 4 * 100}%"></i><i class="sh-needle" id="shN"></i></div><button class="sh-big" data-act>${esc(T.btn || 'GO!')}</button>`;
            } else if (T.type === 'seq') {
                const items = T.items.slice(0, 4);
                T.order = items.map( (_, k) => k).sort( () => Math.random() - 0.5);
                T.k = 0;
                T.miss = 0;
                T.limit = 6 - T.round * 0.5;
                st.innerHTML = `<div class="sh-order">${T.order.map( (o, k) => `<span class="${k === 0 ? 'cur' : ''}">${items[o]}</span>`).join('<em>›</em>')}</div><div class="sh-btns">${items.map( (it, k) => `<button data-b="${k}"><small>${k + 1}</small>${it}</button>`).join('')}</div><div class="sh-timer"><i id="shTm"></i></div>`;
            } else {
                T.v = 0;
                T.goal = T.target || (0.4 + Math.random() * 0.5);
                T.rate = 0.28 + T.round * 0.05;
                st.innerHTML = `<div class="sh-gauge"><i id="shFill"></i><i class="sh-goal" style="bottom:${T.goal * 100}%"></i><span>${esc(T.unit ? T.unit(T.goal) : '')}</span></div><div class="sh-read" id="shRead"></div><button class="sh-big" data-hold>${esc(T.btn || 'HOLD')}</button>`;
            }
        }
        function act() {
            if (!T || T.over)
                return;
            if (cfg.anim)
                FX(cfg.anim);
            if (T.type === 'timing') {
                const d = Math.abs(T.n - T.zc);
                grade(d < T.zw / 8 ? 3 : d < T.zw / 2 ? 2 : d < T.zw ? 1 : 0);
            }
        }
        function tapB(k) {
            if (!T || T.over || T.type !== 'seq')
                return;
            if (k === T.order[T.k]) {
                T.k++;
                A().slap && A().slap();
                const sp = card.querySelectorAll('.sh-order span');
                sp.forEach( (e, j) => e.className = j < T.k ? 'ok' : j === T.k ? 'cur' : '');
                if (T.k >= T.order.length)
                    grade(T.miss ? (T.miss > 1 ? 1 : 2) : T.t < T.limit * 0.6 ? 3 : 2);
            } else {
                T.miss++;
                A().fail();
                say('Salah!', false);
            }
        }
        function holdStart() {
            if (!T || T.over || T.type !== 'hold')
                return;
            held = true;
            if (cfg.anim)
                FX(cfg.anim);
        }
        function holdEnd() {
            if (!T || T.over || T.type !== 'hold' || !held)
                return;
            held = false;
            const d = Math.abs(T.v - T.goal);
            grade(d < 0.025 ? 3 : d < 0.06 ? 2 : d < 0.12 ? 1 : 0, d < 0.025 ? 'Tepat! PERFECT!' : T.v > T.goal ? 'Terlebih!' : undefined);
        }
        const kd = e => {
            if (e.code === 'Escape') {
                e.stopPropagation();
                quit();
                return;
            }
            if (/^Digit[1-4]$/.test(e.code)) {
                e.stopPropagation();
                tapB(+e.code.slice(5) - 1);
                return;
            }
            if (e.code === 'Space' || e.code === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                if (e.repeat)
                    return;
                T && T.type === 'hold' ? holdStart() : act();
            }
        }
        ;
        const ku = e => {
            if (e.code === 'Space' || e.code === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                holdEnd();
            }
        }
        ;
        addEventListener('keydown', kd, true);
        addEventListener('keyup', ku, true);
        const pd = e => {
            const b = e.target.closest('button');
            if (!b)
                return;
            e.preventDefault();
            if (b.dataset.b !== undefined)
                tapB(+b.dataset.b);
            else if (b.hasAttribute('data-act'))
                act();
            else if (b.hasAttribute('data-hold'))
                holdStart();
        }
        ;
        const pu = () => holdEnd();
        card.addEventListener('pointerdown', pd);
        addEventListener('pointerup', pu, true);
        const unhook = () => {
            removeEventListener('keydown', kd, true);
            removeEventListener('keyup', ku, true);
            removeEventListener('pointerup', pu, true);
            card.removeEventListener('pointerdown', pd);
        }
        ;
        function quit() {
            if (done)
                return;
            done = true;
            unhook();
            close();
            onDone(null);
        }
        card.onX = quit;
        function finish() {
            done = true;
            unhook();
            const pct = Math.round(pts / maxPts * 100)
              , pay = Math.round((cfg.basePay + cfg.perRound * cfg.rounds.length * pct / 100) * 100) / 100;
            card.innerHTML = `<header><h2>Shift done!</h2></header><div class="mg-result"><b>${pct}%</b><span>${cfg.rounds.length} ${esc(cfg.unitName || 'jobs')} done</span>
        <p>${esc(cfg.boss)} pays you <strong>RM ${pay.toFixed(2)}</strong>${pct >= 85 ? `. "${esc(cfg.praise || 'Terror la you!')}"` : pct >= 50 ? '. Not bad!' : '. Hmm… practice more ya.'}</p><button id="mgOk">OK</button></div>`;
            card.querySelector('#mgOk').onclick = () => {
                close();
                onDone({
                    score: pct,
                    pay
                });
            }
            ;
        }
        function frame(now) {
            if (done)
                return;
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            if (msgT > 0 && (msgT -= dt) <= 0)
                $('shMsg').className = 'sh-msg';
            if (T && !T.over) {
                T.t += dt;
                if (T.type === 'timing') {
                    T.n += T.dir * T.speed * dt;
                    if (T.n > 1) {
                        T.n = 1;
                        T.dir = -1;
                    }
                    if (T.n < 0) {
                        T.n = 0;
                        T.dir = 1;
                    }
                    const n = $('shN');
                    if (n)
                        n.style.left = (T.n * 100) + '%';
                } else if (T.type === 'seq') {
                    const tm = $('shTm');
                    if (tm)
                        tm.style.width = Math.max(0, 100 - T.t / T.limit * 100) + '%';
                    if (T.t > T.limit)
                        grade(0, 'Lambat!');
                } else {
                    if (held) {
                        T.v = Math.min(1.05, T.v + T.rate * dt * (T.v > T.goal - 0.15 ? 0.55 : 1));
                        if (T.v >= 1.05)
                            holdEnd();
                    }
                    const f = $('shFill');
                    if (f)
                        f.style.height = Math.min(100, T.v * 100) + '%';
                    const r = $('shRead');
                    if (r)
                        r.textContent = T.unit ? T.unit(T.v) : '';
                }
            }
            requestAnimationFrame(frame);
        }
        next();
        requestAnimationFrame(frame);
    }
    ;

    // ---------------- Phone ----------------
    // opts: { name, contacts:[{name, number}], bank(): {wallet, bank}, onCall(number) -> {name, lines, choices:[{label, run}]} | null, onApp(id) }
    MGC.mini.phone = function(opts, onClose, startApp) {
        const card = open('');
        card.classList.add('phone-card');
        card.parentElement.classList.add('no-x');
        let trSel = 0
          , num = ''
          , screen = startApp || 'home'
          , call = null
          , callT = 0
          , photos = []
          , viewIdx = 0
          , grobTab = 'ride'
          , dmWith = ''
          , dmErr = '';
        const now = () => {
            const d = new Date();
            return d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0');
        }
        ;
        const fmt = n => n.replace(/^(1300)(\d{0,2})(\d{0,4})$/, (m, a, b, c) => [a, b, c].filter(Boolean).join('-'));
        const shell = inner => `<div class="phone"><div class="ph-status"><b>${now()}</b><span>Celcom-ish 4G ▂▄▆ 🔋</span></div><div class="ph-screen">${screen !== 'home' ? '<button class="ph-back" data-nav="home" aria-label="Back to home screen">‹ Back</button>' : ''}${inner}</div><div class="ph-home"><button data-nav="home" aria-label="Home"></button></div></div>`;
        const render = () => {
            if (screen === 'home')
                card.innerHTML = shell(`<div class="ph-wall"><small>${esc(opts.name)}'s phone</small><h3>${now()}</h3></div>
        <div class="ph-apps">${[['dial', '📞', 'Phone'], ['contacts', '👥', 'Contacts'], ['bank', '💳', 'Bank'], ['grob', '🛵', 'Grob'], ['camera', '📷', 'Camera'], ['gallery', '🖼️', 'Gallery'], ['friends', '👫', 'Kawan'], ['weather', '🌦️', 'Cuaca'], ['aktiviti', '🎪', 'Aktiviti'], ['trofi', '🏆', 'Trofi'], ['kerja', '💼', 'Kerjaya'], ['geng', '⚑', 'Geng'], ['msg', '💬', 'Mesej'], ['guide', '📖', 'Guide'], ['close', '✕', 'Close']].map( ([id,ic,n]) => {
                    const badge = id === 'msg' && opts.messages ? opts.messages.unread() : 0;
                    return `<button data-app="${id}"><i${id === 'grob' ? ' class="ph-grob"' : ''}>${ic}${badge ? `<em class="ph-badge">${badge > 9 ? '9+' : badge}</em>` : ''}</i><small>${n}</small></button>`;
                }
                ).join('')}</div>`);
            if (screen === 'dial')
                card.innerHTML = shell(`<div class="ph-num">${esc(fmt(num)) || '<span>Enter a number</span>'}</div>
        <div class="ph-keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '⌫'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div>
        <button class="ph-call" data-callnow ${num ? '' : 'disabled'}>📞 Call</button><p class="ph-tip">Numbers are in the Guide (H)</p>`);
            if (screen === 'contacts')
                card.innerHTML = shell(`<h4>Contacts</h4><div class="ph-list">${opts.contacts.map( (c, i) => `<button data-c="${i}"><b>${esc(c.name)}</b><small>${esc(c.number)}</small></button>`).join('')}</div>`);
            if (screen === 'bank') {
                const b = opts.bank();
                card.innerHTML = shell(`<h4>Bank app</h4><dl class="ph-bank"><dt>Wallet</dt><dd>RM ${b.wallet.toFixed(2)}</dd><dt>Bank balance</dt><dd>RM ${b.bank.toFixed(2)}</dd></dl><p class="ph-tip">Deposit and withdraw at any bank ATM on Jalan Bank.</p>`);
            }
            if (screen === 'friends') {
                const F = opts.friends ? opts.friends() : {
                    list: [],
                    online: []
                };
                card.innerHTML = shell(`<h4>👫 Kawan</h4>
          <div class="ph-fr-add"><input id="frIn" maxlength="18" placeholder="Search IGN…" autocomplete="off" list="frOnline"><datalist id="frOnline">${F.online.map(n => `<option value="${esc(n)}">`).join('')}</datalist><button data-fradd>+ Add</button></div>
          <small class="ph-tip" id="frMsg">${F.online.length ? `Online now: ${F.online.slice(0, 6).map(esc).join(', ')}` : 'Type a friend\'s exact IGN'}</small>
          <div class="ph-fr-list">${F.list.length ? F.list.map( (f, i) => `<div class="ph-fr ${f.online ? 'on' : ''}"><i></i><div><b>${esc(f.name)}</b><small>${esc(f.where)}${f.level ? ' · Lv ' + f.level : ''}${f.dist !== null ? ' · ' + f.dist + ' m' : ''}</small></div>${f.online && f.dist !== null ? `<button data-frgo="${i}" title="Route">📍</button>` : ''}<button data-frdel="${i}" title="Remove">✕</button></div>`).join('') : '<p class="ph-tip">No friends yet. Add someone by their IGN!</p>'}</div>`);
                const inp = card.querySelector('#frIn');
                if (inp)
                    inp.addEventListener('keydown', e => {
                        e.stopPropagation();
                        if (e.key === 'Enter')
                            card.querySelector('[data-fradd]').click();
                    }
                    );
            }
            // 💬 Mesej: chats with other players by IGN (they get it even when they're offline)
            if (screen === 'msg' || screen === 'msgchat') {
                const M = opts.messages
                  , keep = card.querySelector('#dmText') ? card.querySelector('#dmText').value : ''
                  , keepTo = card.querySelector('#dmTo') ? card.querySelector('#dmTo').value : '';
                const when = t => {
                    const d = new Date(t)
                      , td = new Date();
                    return d.toDateString() === td.toDateString() ? d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0') : d.getDate() + '/' + (d.getMonth() + 1);
                }
                ;
                if (!M || !M.ready())
                    card.innerHTML = shell(`<h4>💬 Mesej</h4><p class="ph-tip ph-empty">💬<br>Messages need the online game server. Play online to message other players.</p>`);
                else if (screen === 'msg') {
                    const T = M.threads();
                    card.innerHTML = shell(`<h4>💬 Mesej</h4>
            <div class="ph-fr-add"><input id="dmTo" maxlength="18" placeholder="Message a player (IGN)…" autocomplete="off" list="dmNames" value="${esc(keepTo)}"><datalist id="dmNames">${M.names().map(n => `<option value="${esc(n)}">`).join('')}</datalist><button data-dmnew>Chat</button></div>
            <small class="ph-tip" id="dmMsg">${esc(dmErr) || 'They get it even if they are offline.'}</small>
            <div class="ph-list ph-dm-threads">${T.length ? T.map( (c, i) => `<button data-dmthread="${i}" class="${c.unread ? 'unread' : ''}"><b>${esc(c.name)}${c.unread ? ` <em class="ph-badge in">${c.unread}</em>` : ''}</b><small>${c.lastMine ? 'You: ' : ''}${esc(c.last)} · ${when(c.at)}</small></button>`).join('') : '<p class="ph-tip ph-empty">No messages yet. Type a player\'s IGN above to start a chat.</p>'}</div>`);
                } else {
                    const L = M.thread(dmWith)
                      , blocked = M.blocked(dmWith);
                    card.innerHTML = shell(`<div class="ph-dm-head"><button data-dmback>‹ Mesej</button><b>${esc(dmWith)}</b><span class="ph-dm-actions"><button data-dmreport class="ph-dm-report">🚩 Report</button><button data-dmblock class="ph-dm-block">${blocked ? 'Unblock' : '🔇 Block'}</button></span></div>
            <div class="ph-dm-list" id="dmList">${L.length ? L.map(m => `<div class="ph-dm ${m.mine ? 'me' : 'them'}"><p>${esc(m.body)}</p><small>${when(m.at)}${m.mine && m.read ? ' · ✓✓' : ''}</small></div>`).join('') : `<p class="ph-tip ph-empty">Say hi to ${esc(dmWith)}! They will see it next time they play if they are offline.</p>`}</div>
            ${blocked ? '<p class="ph-tip">You blocked this player: their messages are hidden.</p>' : `<div class="ph-fr-add ph-dm-send"><input id="dmText" maxlength="200" placeholder="Type a message…" autocomplete="off" value="${esc(keep)}"><button data-dmsend>Send</button></div><small class="ph-tip" id="dmErr">${esc(dmErr)}</small>`}`);
                    const list = card.querySelector('#dmList');
                    if (list)
                        list.scrollTop = list.scrollHeight;
                }
                for (const id of ['dmTo', 'dmText']) {
                    const inp = card.querySelector('#' + id);
                    if (inp)
                        inp.addEventListener('keydown', e => {
                            e.stopPropagation();
                            if (e.key === 'Enter') {
                                const b = card.querySelector(id === 'dmTo' ? '[data-dmnew]' : '[data-dmsend]');
                                if (b)
                                    b.click();
                            }
                        }
                        );
                }
                const focus = card.querySelector(screen === 'msgchat' ? '#dmText' : null);
                if (focus && keep) {
                    focus.focus();
                    focus.setSelectionRange(keep.length, keep.length);
                }
            }
            if (screen === 'weather') {
                const w = MGC.clock.weather()
                  , f = MGC.clock.forecast(7)
                  , lb = MGC.clock.label();
                card.innerHTML = shell(`<div class="ph-wx"><div class="ph-wx-now"><span class="ph-wx-ic">${w.icon}</span><div><b>${w.temp}°C</b><small>Kuala Lumpur · ${esc(lb.time)}</small><small>${w.rain > 0.2 ? 'Tengah hujan · bawa payung!' : 'Tak hujan sekarang'}${w.live ? ' · live' : ''}</small></div></div>
          <h4>Ramalan 7 hari</h4><div class="ph-wx-list">${f.map(d => `<div class="ph-wx-row${d.storm ? ' storm' : ''}"><b>${esc(d.label)}<small>${esc(d.date)}</small></b><span class="ph-wx-ic2">${d.icon}</span><span class="ph-wx-desc">${esc(d.desc)}<small>💧 ${d.rain}%</small></span><span class="ph-wx-t"><b>${d.max}°</b><small>${d.min}°</small></span></div>`).join('')}</div>
          <p class="ph-tip">${f.some(d => !d.live) ? 'Forecast from MetMalaysia-ish model · KL afternoons often storm' : 'Live forecast · Open-Meteo'}</p></div>`);
            }
            if (screen === 'aktiviti') {
                const L = opts.activities ? opts.activities() : [];
                card.innerHTML = shell(`<h4>🎪 Aktiviti</h4><div class="ph-act">${L.map( (a, i) => `<div class="ph-act-row${a.on ? ' on' : ''}"><span class="ic">${a.icon}</span><div><b>${esc(a.name)}</b><small>${esc(a.when)}</small><small class="st">${esc(a.status)}</small></div>${a.route ? `<button data-actgo="${i}">📍 Pergi</button>` : ''}</div>`).join('') || '<p class="ph-tip">Tiada aktiviti sekarang.</p>'}</div><p class="ph-tip">Special events around the city · Malaysia time</p>`);
            }
            if (screen === 'trofi') {
                const L = opts.trophies ? opts.trophies() : {
                    list: [],
                    fame: 0
                }
                  , sel = L.list[trSel] || L.list[0];
                card.innerHTML = shell(`<h4>🏆 Trofi</h4><div class="ph-tr-top"><div class="ph-tr-pv${sel && sel.owned ? ' own' : ''}" id="trPv"></div><div class="ph-tr-info">${sel ? `<b>${esc(sel.name)}</b><small>${sel.owned ? esc(sel.desc) : sel.cat === 'special' ? `${sel.icon || '🏆'} ${esc(sel.how)}` : `Reach ${sel.fame.toLocaleString('en-US')} fame to unlock`}</small>${!sel.owned && sel.prog ? `<div class="ph-tr-prog"><i style="width:${Math.round(sel.prog[0] / sel.prog[1] * 100)}%"></i><span>${sel.prog[0]} / ${sel.prog[1]}</span></div>` : ''}<small>${sel.owned ? '✓ Won · RM ' + sel.reward + ' bonus' : '🔒 Prize RM ' + sel.reward}</small>` : ''}</div></div>
          <div class="ph-tr-bar"><i style="width:${Math.min(100, L.fame / (L.max || 100) * 100)}%"></i><span>Fame ${MGC.fameShort(L.fame)} / ${MGC.fameShort(L.max || 100)}${L.next ? ' · next at ' + MGC.fameShort(L.next) : ''}</span></div>
          <div class="ph-tr-grid">${L.list.map( (t, i) => `<button data-tr="${i}" class="${t.owned ? 'own' : 'lock'}${i === trSel ? ' on' : ''}">${t.img ? `<img src="${t.img}" alt="">` : '🏆'}<small>${t.cat === 'special' ? (t.owned ? t.icon : t.prog ? t.prog[0] + '/' + t.prog[1] : t.icon) : t.fame >= 1000 ? Math.round(t.fame / 1000) + 'k' : t.fame}</small></button>`).join('')}</div>
          <p class="ph-tip">Fame trophies come with fame. ★ Special trophies are won by doing things around town (${L.special || 0} / ${L.list.filter(t => t.cat === 'special').length} won). All of them go in the glass cabinet at your house.</p>`);
                const pv = card.querySelector('#trPv');
                if (pv && sel && MGC.preview3d && MGC.makeTrophy) {
                    const o = MGC.makeTrophy(sel.id);
                    if (!sel.owned && o.userData.sparkles)
                        o.userData.sparkles.visible = false;
                    if (!sel.owned)
                        o.traverse(m => {
                            if (m.material) {
                                m.material = m.material.clone();
                                m.material.color && m.material.color.set('#444');
                                m.material.emissive && m.material.emissive.set('#000');
                            }
                        }
                        );
                    MGC.preview3d.mount(pv, o, {
                        zoom: 0.9,
                        pitch: 0.2
                    });
                }
            }
            if (screen === 'gallery') {
                card.innerHTML = shell(`<h4>Gallery</h4><div class="ph-gal" id="phGal"><p class="ph-tip ph-empty">Loading…</p></div>`);
                MGC.gallery.list().then(ps => {
                    photos = ps;
                    const g = card.querySelector('#phGal');
                    if (!g || screen !== 'gallery')
                        return;
                    g.innerHTML = ps.length ? ps.map( (p, i) => `<button data-ph="${i}" aria-label="Photo ${i + 1}"><img src="${p.data}" alt=""></button>`).join('') : '<p class="ph-tip ph-empty">📷<br>No photos yet. Open the Camera and tap the shutter!</p>';
                }
                );
            }
            if (screen === 'photo') {
                const p = photos[viewIdx];
                if (!p) {
                    screen = 'gallery';
                    return render();
                }
                card.innerHTML = shell(`<h4>Photo</h4><img class="ph-view" src="${p.data}" alt="Screenshot"><small class="ph-tip">${new Date(p.t).toLocaleString()}</small>
          <div class="ph-choices"><a class="ph-dl" href="${p.data}" download="mgc-${p.t}.jpg">⬇ Save to device</a><button data-phdel>🗑 Delete</button><button data-app="gallery">◀ Back</button></div>`);
            }
            if (screen === 'grob') {
                const g = opts.grob ? opts.grob() : {
                    places: [],
                    foods: []
                };
                card.innerHTML = shell(`<div class="ph-grobbar"><b>Grob</b><span>${g.status ? esc(g.status) : 'Where to, boss?'}</span></div>
          <div class="ph-tabs four"><button data-gtab="ride" class="${grobTab === 'ride' ? 'on' : ''}">🚗 Ride</button><button data-gtab="food" class="${grobTab === 'food' ? 'on' : ''}">🍜 Food</button><button data-gtab="job" class="${grobTab === 'job' ? 'on' : ''}">🛵 Rider</button><button data-gtab="drive" class="${grobTab === 'drive' ? 'on' : ''}">🚖 Driver</button></div>
          ${grobTab === 'drive' ? (g.drive && g.drive.cur ? `<div class="ph-job"><b>${esc(g.drive.cur.title)}</b><p>${esc(g.drive.cur.text)}</p></div><button class="ph-end" data-gdcancel>Cancel trip</button>` : `<p class="ph-tip">Drive passengers in your own car. Accept a trip, get into your car, pick up the passenger and drop them off. Smooth and fast = 5 ⭐ and a tip!</p>
                 ${g.drive && g.drive.noCar ? `<p class="ph-tip">⚠️ You don't own a car yet. Buy one at the Proten 3S Centre to drive for Grob.</p>` : ''}
                 <div class="ph-list">${((g.drive && g.drive.offers) || []).map( (o, i) => `<button data-gdrive="${i}" ${g.drive.noCar ? 'disabled' : ''}><b>${esc(o.name)}: ${esc(o.from)} → ${esc(o.to)}</b><small>${o.km.toFixed(1)} km · fare RM ${o.pay.toFixed(2)} + tip</small></button>`).join('')}</div>
                 <p class="ph-tip">Trips done: ${(g.drive && g.drive.done) || 0} · rating ${(g.drive && g.drive.rating) || '–'} ⭐ · earned RM ${((g.drive && g.drive.earned) || 0).toFixed(2)}</p>`) : grobTab === 'job' ? (g.job ? `<div class="ph-job"><b>${esc(g.job.title)}</b><p>${esc(g.job.text)}</p></div><button class="ph-end" data-gjobcancel>Cancel job</button>` : `<p class="ph-tip">Earn money delivering food. Pick up the order, then bring it to the customer before the timer runs out for a tip. Faster on a motor!</p>
                 <div class="ph-list">${(g.offers || []).map( (o, i) => `<button data-gjob="${i}"><b>${esc(o.from)} → ${esc(o.to)}</b><small>${o.km.toFixed(1)} km · pays RM ${o.pay.toFixed(2)} + tip</small></button>`).join('')}</div>
                 <p class="ph-tip">Deliveries done: ${g.done || 0} · earned RM ${(g.earned || 0).toFixed(2)}</p>`) : g.busy ? `<p class="ph-tip">${esc(g.busy)}</p><button class="ph-end" data-gcancel>Cancel</button>` : grobTab === 'ride' ? `<div class="ph-list">${g.places.map( (p, i) => `<button data-gride="${i}" ${p.disabled ? 'disabled' : ''}><b>${esc(p.name)}</b><small>${p.km.toFixed(1)} km · RM ${p.fare.toFixed(2)}</small></button>`).join('')}</div>` : `<div class="ph-list">${g.foods.length ? '' : '<small>No restaurants deliver here right now.</small>'}${g.foods.map( (f, i) => `${f.shop && (!i || g.foods[i - 1].shop !== f.shop) ? `<div class="ph-sec" style="font-weight:800;font-size:12px;opacity:.75;margin:8px 2px 2px">🍽️ ${esc(f.shop)}</div>` : ''}<button data-gfood="${i}"><b>${esc(f.name)}</b><small>${esc(f.desc.replace(f.shop + ' · ', ''))} · RM ${f.price.toFixed(2)}</small></button>`).join('')}</div>`}
          <p class="ph-tip">Wallet RM ${opts.bank().wallet.toFixed(2)}</p>`);
            }
            if (screen === 'call') {
                const r = call;
                card.innerHTML = shell(`<div class="ph-calling"><div class="ph-avatar">${r ? '📞' : '❌'}</div><b>${esc(r ? r.name : fmt(num))}</b><small>${callT > 0 ? 'Calling…' : r ? 'Connected' : ''}</small>
          ${callT > 0 ? '' : r ? r.lines.map(l => `<p>${esc(l)}</p>`).join('') : '<p>Nombor yang anda dail tidak wujud. The number you dialled does not exist.</p>'}
          ${callT > 0 || !r || !r.choices ? '' : `<div class="ph-choices">${r.choices.map( (c, i) => `<button data-ch="${i}" ${c.disabled ? 'disabled' : ''}>${esc(c.label)}</button>`).join('')}</div>`}
          <button class="ph-end" data-nav="home">End call</button></div>`);
            }
        }
        ;
        const dial = n => {
            num = n;
            call = opts.onCall(n.replace(/\D/g, ''));
            callT = 1.1;
            screen = 'call';
            render();
            A().tone(440, 0.4, 'sine', 0.06);
            A().tone(440, 0.4, 'sine', 0.06, 0.6);
            const myCall = call
              , myNum = n;
            setTimeout( () => {
                if (screen !== 'call' || num !== myNum || call !== myCall || !card.isConnected)
                    return;
                callT = 0;
                render();
                if (call)
                    A().babble(call.lines.join(' '), call.name);
                else
                    A().fail();
            }
            , 1100);
            // hung up already: stay quiet
        }
        ;
        const press = k => {
            if (screen !== 'dial')
                return;
            if (k === '⌫')
                num = num.slice(0, -1);
            else if (num.length < 14)
                num += k;
            A().tone(700 + (k.charCodeAt(0) % 10) * 40, 0.08, 'sine', 0.05);
            render();
        }
        ;
        card.addEventListener('click', e => {
            const dl = e.target.closest('.ph-dl');
            if (dl && window.claude && typeof window.claude.use === 'function') {
                // inside the Claude page, files go through the downloads capability (the viewer confirms the save)
                e.preventDefault();
                const name = dl.getAttribute('download')
                  , href = dl.getAttribute('href');
                window.claude.use('downloads').then(d => {
                    if (!d) {
                        MGC.toast && MGC.toast('Saving is not available here. Long-press the photo to save it.');
                        return;
                    }
                    return fetch(href).then(r => r.blob()).then(blob => d.save({
                        filename: name,
                        data: blob
                    }));
                }
                ).catch(err => {
                    if (err && err.code !== 'declined' && MGC.toast)
                        MGC.toast('Could not save the photo.');
                }
                );
                return;
            }
            const t = e.target.closest('button');
            if (!t)
                return;
            if (t.dataset.nav) {
                screen = 'home';
                num = '';
                render();
                return;
            }
            if (t.dataset.app) {
                const id = t.dataset.app;
                if (id === 'close')
                    return finish();
                if (id === 'camera' || id === 'guide' || id === 'kerja' || id === 'geng') {
                    finish();
                    opts.onApp(id);
                    return;
                }
                if (id === 'trofi' && opts.trophies)
                    trSel = Math.max(0, opts.trophies().list.filter(q => q.owned).length - 1);
                screen = id;
                render();
                return;
            }
            if (t.hasAttribute && t.hasAttribute('data-fradd')) {
                const F = opts.friends()
                  , inp = card.querySelector('#frIn')
                  , msg = card.querySelector('#frMsg');
                if (t.disabled)
                    return;
                t.disabled = true;
                msg.textContent = 'Searching…';
                F.add(inp.value).then(m => {
                    t.disabled = false;
                    if (m.startsWith('✓')) {
                        render();
                        const m2 = card.querySelector('#frMsg');
                        if (m2)
                            m2.textContent = m;
                    } else
                        msg.textContent = m;
                }
                );
                return;
            }
            if (t.dataset.frdel !== undefined) {
                if (!t.classList.contains('sure')) {
                    card.querySelectorAll('[data-frdel].sure').forEach(b => {
                        b.classList.remove('sure');
                        b.textContent = '✕';
                    }
                    );
                    t.classList.add('sure');
                    t.textContent = 'Buang?';
                    setTimeout( () => {
                        if (t.isConnected) {
                            t.classList.remove('sure');
                            t.textContent = '✕';
                        }
                    }
                    , 3000);
                    return;
                }
                const F = opts.friends();
                F.remove(F.list[+t.dataset.frdel].name);
                render();
                return;
            }
            // tap twice to remove
            if (t.dataset.frgo !== undefined) {
                const F = opts.friends();
                if (F.route(F.list[+t.dataset.frgo].name)) {
                    finish();
                }
                return;
            }
            if (t.dataset.actgo !== undefined) {
                const a = (opts.activities ? opts.activities() : [])[+t.dataset.actgo];
                finish();
                if (a && a.route)
                    a.route();
                return;
            }
            if (t.dataset.tr !== undefined) {
                trSel = +t.dataset.tr;
                render();
                return;
            }
            if (t.hasAttribute('data-dmnew')) {
                const v = (card.querySelector('#dmTo') || {}).value || '';
                if (!v.trim()) {
                    dmErr = 'Type their IGN first.';
                    render();
                    return;
                }
                t.disabled = true;
                opts.messages.find(v.trim()).then(name => {
                    dmErr = '';
                    if (name) {
                        dmWith = name;
                        screen = 'msgchat';
                        opts.messages.open(name);
                    } else
                        dmErr = `No player called "${v.trim().slice(0, 18)}".`;
                    render();
                }
                );
                return;
            }
            if (t.dataset.dmthread !== undefined) {
                const c = opts.messages.threads()[+t.dataset.dmthread];
                if (c) {
                    dmWith = c.name;
                    dmErr = '';
                    screen = 'msgchat';
                    opts.messages.open(c.name);
                    render();
                }
                return;
            }
            if (t.hasAttribute('data-dmback')) {
                screen = 'msg';
                dmErr = '';
                render();
                return;
            }
            if (t.hasAttribute('data-dmblock')) {
                opts.messages.block(dmWith, !opts.messages.blocked(dmWith));
                render();
                return;
            }
            if (t.hasAttribute('data-dmreport')) {
                if (t.dataset.arm !== '1') {
                    t.dataset.arm = '1';
                    t.textContent = 'Report?';
                    setTimeout( () => {
                        if (t.isConnected && t.dataset.arm === '1') {
                            t.dataset.arm = '';
                            t.textContent = '🚩 Report';
                        }
                    }
                    , 4000);
                    return;
                }
                t.dataset.arm = '';
                t.disabled = true;
                opts.messages.report(dmWith).then(r => {
                    if (r && r.ok) {
                        dmErr = '';
                        if (MGC.toast)
                            MGC.toast('Thanks, we received your report.', 'good');
                    } else {
                        dmErr = (r && r.error) || 'Could not send the report.';
                    }
                    render();
                }
                );
                return;
            }
            if (t.hasAttribute('data-dmsend')) {
                const inp = card.querySelector('#dmText')
                  , v = inp ? inp.value.trim() : '';
                if (!v || t.disabled)
                    return;
                t.disabled = true;
                opts.messages.send(dmWith, v).then(r => {
                    if (r && r.ok) {
                        dmErr = '';
                        inp.value = '';
                    } else
                        dmErr = (r && r.error) || 'Could not send.';
                    render();
                }
                );
                return;
            }
            if (t.dataset.ph) {
                viewIdx = +t.dataset.ph;
                screen = 'photo';
                render();
                return;
            }
            if (t.hasAttribute('data-phdel')) {
                const p = photos[viewIdx];
                if (p)
                    MGC.gallery.del(p.id).then( () => {
                        screen = 'gallery';
                        render();
                    }
                    );
                return;
            }
            if (t.dataset.gtab) {
                grobTab = t.dataset.gtab;
                render();
                return;
            }
            if (t.dataset.gride) {
                const g = opts.grob();
                finish();
                g.ride(+t.dataset.gride);
                return;
            }
            if (t.dataset.gfood) {
                const g = opts.grob();
                finish();
                g.food(+t.dataset.gfood);
                return;
            }
            if (t.hasAttribute('data-gcancel')) {
                opts.grob().cancel();
                render();
                return;
            }
            if (t.dataset.gdrive) {
                const g = opts.grob();
                finish();
                g.drive.accept(+t.dataset.gdrive);
                return;
            }
            if (t.hasAttribute('data-gdcancel')) {
                opts.grob().drive.cancel();
                render();
                return;
            }
            if (t.dataset.gjob) {
                const g = opts.grob();
                finish();
                g.jobAccept(+t.dataset.gjob);
                return;
            }
            if (t.hasAttribute('data-gjobcancel')) {
                opts.grob().jobCancel();
                render();
                return;
            }
            if (t.dataset.k)
                return press(t.dataset.k);
            if (t.hasAttribute('data-callnow'))
                return dial(num);
            if (t.dataset.c)
                return dial(opts.contacts[+t.dataset.c].number);
            if (t.dataset.ch) {
                const ch = call.choices[+t.dataset.ch];
                finish();
                ch.run();
            }
        }
        );
        const unhook = hook(e => {
            if (e.code === 'Escape') {
                e.stopPropagation();
                if (screen === 'home')
                    finish();
                else {
                    screen = 'home';
                    render();
                }
                return;
            }
            if (screen === 'dial') {
                const m = e.key && /^[0-9*]$/.test(e.key) ? e.key : null;
                if (m) {
                    e.preventDefault();
                    e.stopPropagation();
                    press(m);
                } else if (e.code === 'Backspace') {
                    e.preventDefault();
                    e.stopPropagation();
                    press('⌫');
                } else if (e.code === 'Enter' && num) {
                    e.preventDefault();
                    e.stopPropagation();
                    dial(num);
                }
            }
        }
        );
        function finish() {
            unhook();
            if (opts.messages)
                opts.messages.onRender = null;
            card.classList.remove('phone-card');
            close();
            if (onClose)
                onClose();
        }
        if (opts.messages)
            opts.messages.onRender = () => {
                if (card.isConnected && (screen === 'msg' || screen === 'msgchat' || screen === 'home')) {
                    if (screen === 'msgchat')
                        opts.messages.open(dmWith, true);
                    render();
                }
            }
            ;
        // a new message arrived while the phone is open
        render();
    }
    ;

    MGC.mini.isOpen = () => {
        const r = root();
        return r && !r.hidden;
    }
    ;
}
)();
