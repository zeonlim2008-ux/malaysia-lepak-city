// Character creator: rotating 3D preview, grouped appearance options, hidden-trait roll.
(function() {
    const MGC = (window.MGC = window.MGC || {});
    const U = MGC.util;
    const esc = s => String(s).replace(/[&<>"]/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;'
    })[c]);

    // isNew: first creation (rolls traits). Editing later keeps traits.
    // opts (shop mode): { sections: ['outfit','head'], eyebrow, title, goLabel }
    MGC.openCreator = function(root, initial, onDone, opts={}) {
        const shop = !!opts.sections;
        const O = MGC.OPTIONS;
        const isNew = !initial && !shop;
        const app = Object.assign(MGC.defaultAppearance(), initial || {});
        if (app.glasses === true)
            app.glasses = 1;
        if (app.glasses === false)
            app.glasses = 0;
        if (!app.traits)
            app.traits = MGC.rollTraits();
        let rerolls = isNew ? 2 : 0;
        // the random traits you've rolled so far: picking a special edition and going back restores these
        // (it used to roll fresh ones, a free unlimited reroll)
        let rolled = app.traits && !app.traits.special ? app.traits : MGC.rollTraits();

        root.hidden = false;
        root.innerHTML = `
      <div class="cr-card">
        <div class="cr-preview"><canvas id="crCanvas"></canvas><p>Drag to rotate</p>
          ${shop ? '' : '<div class="cr-music" role="group" aria-label="Music"><span>🎵</span><button data-mu="joget">Joget</button><button data-mu="zapin">Zapin</button><button data-mu="off" aria-label="Music off">🔇</button></div>'}</div>
        <div class="cr-opts">
          <div class="eyebrow">${esc(shop ? opts.eyebrow : isNew ? 'New resident · Kuala Lumpur' : 'Edit your look')}</div>
          <h2>${esc(shop ? opts.title : isNew ? 'Create your character' : 'Change your look')}</h2>
          <label class="field" ${shop ? 'hidden' : ''}>Name<input id="crName" maxlength="18" placeholder="Type your name" autocomplete="off"></label>
          <div class="cr-gender" ${shop ? 'hidden' : ''} role="group" aria-label="Gender"><button data-g="0">👦 <span>Boy</span></button><button data-g="1">👧 <span>Girl</span></button></div>
          <nav class="cr-tabs" id="crTabs">${(opts.sections || ['face', 'hair', 'body', 'outfit', 'head']).map( (k, i) => `<button data-sec="${k}" aria-pressed="${i === 0}">${{
            face: 'Face',
            hair: 'Hair',
            body: 'Body',
            outfit: 'Outfit',
            head: 'Headwear',
            barber: 'Haircut'
        }[k]}</button>`).join('')}</nav>
          <div id="crRows"></div>
          <p class="sp-lock" id="crLock" hidden>🔒 Special edition look: appearance and gender are locked. You can only change the name.${isNew ? '<button type="button" class="sp-back" id="crSpBack">↩ Back to my own character</button>' : ''}</p>
          <section class="fortune" id="crFortune" ${shop ? 'hidden' : ''}></section>
          <details class="specials" ${shop || !isNew ? 'hidden' : ''}><summary>Special edition characters <span>New</span></summary>
            <p class="sp-note">Pick one to play as them: a fixed skill and drawback (instead of random traits), their signature look and a starting bonus. Their look and gender are locked for good · only the name is yours to choose.</p>
            <ul>${MGC.SPECIALS.map(s => `<li><button data-sp="${s.id}" aria-pressed="false"><b>${esc(s.name)}</b>${MGC.account && MGC.account.charPrice(s.id) ? `<em class="sp-price${MGC.account.owns('char_' + s.id) ? ' own' : ''}">${MGC.account.owns('char_' + s.id) ? 'Owned ✓' : 'RM ' + MGC.account.charPrice(s.id).toFixed(2)}</em>` : '<em class="sp-price free">Free</em>'}<small class="up">Hidden skill · ${esc(s.skill)}</small><small class="down">Drawback · ${esc(s.drawback)}</small></button></li>`).join('')}</ul>
          </details>
          <div class="cr-actions">${shop ? '<button id="crCancel" class="ghost">Leave</button>' : '<button id="crRandom" class="ghost">Randomise look</button>'}<button id="crGo" class="go">${esc(shop ? opts.goLabel : isNew ? 'Masuk KL →' : 'Save look')}</button></div>
        </div>
      </div>`;
        const nameIn = root.querySelector('#crName');
        nameIn.value = isNew ? '' : app.name;
        const goBtn = root.querySelector('#crGo');
        // a name is required before the character can be created
        const checkName = () => {
            if (shop)
                return;
            const ok = nameIn.value.trim().length > 0;
            goBtn.disabled = !ok;
            goBtn.title = ok ? '' : 'Enter a name first';
            nameIn.classList.toggle('need', !ok);
        }
        ;
        nameIn.addEventListener('input', () => {
            checkName();
            const m = root.querySelector('#crNameMsg');
            if (m)
                m.textContent = '';
        }
        );
        checkName();
        if (isNew)
            setTimeout( () => nameIn.focus(), 50);
        const gBtns = root.querySelectorAll('[data-g]');
        const markG = () => gBtns.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.g === (app.gender || 0))));
        // special edition: only the name can change (gender, look and randomise are locked)
        const isLocked = () => !shop && !!MGC.specialOf(app.traits);
        const lockUI = () => {
            const L = isLocked();
            gBtns.forEach(b => {
                b.disabled = L;
            }
            );
            root.querySelector('#crTabs').hidden = L;
            root.querySelector('#crRows').hidden = L;
            root.querySelector('#crLock').hidden = !L;
            const rnd = root.querySelector('#crRandom');
            if (rnd)
                rnd.hidden = L;
            if (!isNew && !shop && goBtn)
                goBtn.textContent = L ? 'Save name' : 'Save look';
        }
        ;
        gBtns.forEach(b => b.onclick = () => {
            if (isLocked())
                return;
            const g = +b.dataset.g;
            if (g === (app.gender || 0))
                return;
            app.gender = g;
            // sensible starting look for the chosen gender (everything can still be changed)
            if (g === 1) {
                if ([0, 1, 4, 7].includes(app.hairStyle))
                    app.hairStyle = 2;
                app.facialHair = 0;
                if ([1, 7].includes(app.headwear))
                    app.headwear = 0;
                if ([1, 9].includes(app.shirtStyle))
                    app.shirtStyle = 4;
                if (app.bottom >= 3)
                    app.bottom = 0;
            } else {
                if ([2, 3, 6, 8].includes(app.hairStyle))
                    app.hairStyle = 0;
                if ([5, 8, 9].includes(app.headwear))
                    app.headwear = 0;
                if ([4, 5, 6, 11, 12].includes(app.shirtStyle))
                    app.shirtStyle = 1;
                if (app.shoeStyle === 3)
                    app.shoeStyle = 0;
                if ([1, 2].includes(app.acc))
                    app.acc = 0;
            }
            markG();
            rebuild();
        }
        );
        markG();
        const rows = root.querySelector('#crRows');
        // ✨ shop items: shown with a sparkle, locked (tap → opens the shop) until the account owns them
        const premSku = (key, i) => (MGC.PREMIUM && MGC.PREMIUM[key] || {})[i];
        const premLocked = (key, i) => {
            const s2 = premSku(key, i);
            return !!s2 && !(MGC.account && MGC.account.owns(s2));
        }
        ;
        const premCls = (key, i) => premSku(key, i) ? ` class="prem${premLocked(key, i) ? ' locked' : ''}"` : '';
        const swatch = (label, key) => `<div class="opt"><span>${label}</span><div class="sw">${O[key].map( (c, i) => `<button data-k="${key}" data-v="${i}"${premCls(key, i)} style="--c:${c}" aria-label="${label} ${i + 1}"></button>`).join('')}</div></div>`;
        // in a shop (Kedai Baju Aisyah) the ✨ Kedai Lepak pieces aren't sold: an owned pack puts them straight into your bag (js/game.js givePremiumOutfits)
        const chips = (label, key) => `<div class="opt"><span>${label}</span><div class="chips">${O[key].map( (n, i) => shop && premSku(key, i) ? '' : `<button data-k="${key}" data-v="${i}"${premCls(key, i)}>${premSku(key, i) ? '✨ ' : ''}${n}</button>`).join('')}</div></div>`;
        const SECTIONS = {
            face: chips('Eyes', 'eyes') + chips('Eyebrows', 'brows') + chips('Mouth', 'mouth') + chips('Facial hair', 'facialHair') + chips('Glasses', 'glasses'),
            hair: chips('Style', 'hairStyle') + swatch('Colour', 'hairColor'),
            body: swatch('Skin', 'skin') + chips('Build', 'body') + chips('Height', 'height'),
            outfit: chips('Top', 'shirtStyle') + chips('Pattern', 'pattern') + swatch('Main colour', 'shirt') + chips('Bottom', 'bottom') + swatch('Pants / kain', 'pants') + chips('Shoe style', 'shoeStyle') + swatch('Shoes', 'shoes') + '<p class="hint">Main colour (and its pattern) also dyes caps and tudung. Pants / kain colours the samping, kain, sarong, dupatta and saree blouse. Bottom applies to shirt-and-trouser tops.</p>',
            head: chips('Headwear', 'headwear') + chips('Accessories', 'acc'),
            barber: chips('Style', 'hairStyle') + swatch('Colour', 'hairColor') + chips('Facial hair', 'facialHair') + chips('Eyebrows', 'brows'),
        };
        let sec = (opts.sections || ['face'])[0];
        const renderRows = () => {
            rows.innerHTML = SECTIONS[sec];
            mark();
        }
        ;
        const mark = () => rows.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === app[b.dataset.k])));
        root.querySelector('#crTabs').addEventListener('click', e => {
            const b = e.target.closest('[data-sec]');
            if (!b)
                return;
            sec = b.dataset.sec;
            root.querySelectorAll('[data-sec]').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
            renderRows();
        }
        );

        // fortune card
        const fortune = root.querySelector('#crFortune');
        const markSp = () => root.querySelectorAll('[data-sp]').forEach(b => b.setAttribute('aria-pressed', String(!!(app.traits && app.traits.special === b.dataset.sp))));
        // your own look is kept while you try on specials, and comes back with "Back to my own character" (or tapping the card again)
        let ownLook = null;
        const backToOwn = () => {
            app.traits = rolled;
            delete app.uniform;
            delete app.sig;
            /* the special's signature (name tag, props, aura) must not stay on your own character */
            if (ownLook)
                Object.assign(app, ownLook, {
                    name: app.name
                });
            ownLook = null;
            markSp();
            renderFortune();
            rebuild();
            markG();
            lockUI();
        }
        ;
        root.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => {
            const sp = MGC.SPECIALS.find(q => q.id === b.dataset.sp);
            if (app.traits && app.traits.special === sp.id) {
                backToOwn();
                return;
            }
            if (!MGC.specialOf(app.traits)) {
                ownLook = JSON.parse(JSON.stringify(app));
                delete ownLook.traits;
                delete ownLook.name;
            }
            app.traits = {
                special: sp.id
            };
            delete app.uniform;
            Object.assign(app, MGC.specialLook(sp));
            markSp();
            renderFortune();
            rebuild();
            markG();
            lockUI();
        }
        );
        {
            const bk = root.querySelector('#crSpBack');
            if (bk)
                bk.onclick = () => backToOwn();
        }
        const renderFortune = () => {
            const t = MGC.traitInfo(app.traits);
            markSp();
            if (t.special) {
                fortune.innerHTML = `<div class="ft-head"><b>Special edition · ${esc(t.special.name)}</b><small>Fixed traits · no random roll</small></div>
          <div class="ft up"><small>Hidden skill</small><b>${esc(t.special.name)}</b><span>${esc(t.special.skill)}</span></div>
          <div class="ft down"><small>Drawback</small><b>${esc(t.special.drawback === 'None' ? 'None' : 'Drawback')}</b><span>${esc(t.special.drawback)}</span></div>`;
                // a special edition has its own fixed skill and drawback: the random-traits roll isn't offered here
                // (to go back to a normal character, tap the special edition card again in the list above)
                return;
            }
            fortune.innerHTML = `<div class="ft-head"><b>Your hidden traits</b>${isNew ? `<button id="crReroll" ${rerolls ? '' : 'disabled'}>Reroll · ${rerolls} left</button>` : '<small>Fixed for this character</small>'}</div>
        <div class="ft up"><small>Hidden skill</small><b>${esc(t.perk.name)}</b><span>${esc(t.perk.text)}</span></div>
        <div class="ft down"><small>Drawback</small><b>${esc(t.drawback.name)}</b><span>${esc(t.drawback.text)}</span></div>`;
            const rb = fortune.querySelector('#crReroll');
            if (rb)
                rb.onclick = () => {
                    if (rerolls > 0) {
                        rerolls--;
                        app.traits = rolled = MGC.rollTraits();
                        renderFortune();
                    }
                }
                ;
        }
        ;
        renderFortune();

        // preview renderer
        const canvas = root.querySelector('#crCanvas');
        const r = new THREE.WebGLRenderer({
            canvas,
            antialias: true,
            alpha: true
        });
        r.setPixelRatio(MGC.previewPR ? MGC.previewPR() : Math.min(devicePixelRatio, 2));
        r.shadowMap.enabled = true;
        const scene = new THREE.Scene();
        const cam = new THREE.PerspectiveCamera(28,1,0.1,50);
        cam.position.set(0, 1.45, 6.2);
        cam.lookAt(0, 1.0, 0);
        scene.add(new THREE.HemisphereLight('#fff6e0','#9ad97a',0.8));
        const sun = new THREE.DirectionalLight('#fff1d6',0.7);
        sun.position.set(3, 6, 4);
        sun.castShadow = true;
        scene.add(sun);
        const ped = U.mesh(U.cylGeo(1.1, 1.2, 0.3, 32), U.M('#9ad97a'), 0, -0.15, 0, scene);
        U.mesh(U.cylGeo(1.15, 1.25, 0.12, 32), U.M('#b9875a'), 0, -0.34, 0, scene);
        for (let i = 0; i < 5; i++) {
            const a = i * 1.3;
            U.mesh(U.sphereGeo(0.07, 8), U.M('#e0473a'), Math.cos(a) * 0.85, 0.03, Math.sin(a) * 0.85, ped);
        }
        let model = null
          , rotY = 0.4
          , dragging = false
          , lastX = 0
          , alive = true
          , lastInput = -9;
        const rebuild = () => {
            if (model)
                scene.remove(model.group);
            model = MGC.makeCharacter(app);
            model.group.rotation.y = rotY;
            scene.add(model.group);
            mark();
        }
        ;
        rows.addEventListener('click', e => {
            const b = e.target.closest('[data-k]');
            if (!b || isLocked())
                return;
            if (premLocked(b.dataset.k, +b.dataset.v)) {
                if (MGC.account && MGC.account.notice)
                    MGC.account.notice('✨ This is from the Gaya Raya Launch Pack. Get it in the ✨ Shop (menu bar).', true);
                return;
            }
            app[b.dataset.k] = +b.dataset.v;
            // face the camera when changing the face or headwear
            if (['face', 'head', 'hair', 'barber'].includes(sec)) {
                rotY = 0;
                lastInput = performance.now() / 1000;
            }
            rebuild();
        }
        );
        if (shop)
            root.querySelector('#crCancel').onclick = () => {
                alive = false;
                r.dispose();
                root.hidden = true;
                root.innerHTML = '';
                onDone(null, false, true);
            }
            ;
        lockUI();
        if (!shop)
            root.querySelector('#crRandom').onclick = () => {
                if (isLocked())
                    return;
                Object.assign(app, MGC.randomAppearance(Math.random, {
                    name: app.name,
                    traits: app.traits,
                    gender: app.gender || 0
                }));
                rebuild();
            }
            ;
        canvas.addEventListener('pointerdown', e => {
            dragging = true;
            lastX = e.clientX;
            canvas.setPointerCapture(e.pointerId);
        }
        );
        canvas.addEventListener('pointermove', e => {
            if (dragging) {
                rotY += (e.clientX - lastX) * 0.012;
                lastX = e.clientX;
                lastInput = performance.now() / 1000;
            }
        }
        );
        canvas.addEventListener('pointerup', () => {
            dragging = false;
        }
        );
        const size = () => {
            const w = canvas.clientWidth || 300
              , h = canvas.clientHeight || 360;
            if (canvas.width !== Math.round(w * r.getPixelRatio()) || canvas.height !== Math.round(h * r.getPixelRatio())) {
                r.setSize(w, h, false);
                cam.aspect = w / h;
                cam.updateProjectionMatrix();
            }
        }
        ;
        let tPrev = performance.now();
        const gate = {};
        const loop = now => {
            if (!alive)
                return;
            const dt = Math.min(0.05, (now - tPrev) / 1000);
            tPrev = now;
            if (!dragging && now / 1000 - lastInput > 2.5)
                rotY += dt * 0.5;
            if (model) {
                model.group.rotation.y = rotY;
                model.animate(dt, 0, false);
            }
            ped.rotation.y = rotY;
            gate.el = canvas;
            if (!MGC.previewDraw || MGC.previewDraw(gate, now, true)) {
                size();
                r.render(scene, cam);
            }
            // 30 fps on phones; nothing while hidden
            requestAnimationFrame(loop);
        }
        ;
        renderRows();
        rebuild();
        requestAnimationFrame(loop);

        // menu music (original joget / zapin tunes) + click sounds; browsers only allow audio after the first tap
        let musicPref = 'joget';
        try {
            musicPref = localStorage.getItem('mgc-music') || 'joget';
        } catch (e) {}
        const muBtns = root.querySelectorAll('[data-mu]');
        const markMu = () => muBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mu === musicPref)));
        const startMusic = () => {
            if (!alive || shop)
                return;
            if (musicPref === 'off')
                MGC.audio.music.stop();
            else if (MGC.audio.music.playing !== musicPref)
                MGC.audio.music.play(musicPref);
        }
        ;
        muBtns.forEach(b => b.onclick = () => {
            musicPref = b.dataset.mu;
            try {
                localStorage.setItem('mgc-music', musicPref);
            } catch (e) {}
            markMu();
            startMusic();
        }
        );
        markMu();
        root.addEventListener('pointerdown', () => {
            MGC.audio.unlock();
            startMusic();
        }
        , {
            once: true
        });
        root.addEventListener('keydown', () => {
            MGC.audio.unlock();
            startMusic();
        }
        , {
            once: true
        });
        root.addEventListener('click', e => {
            if (e.target.closest('button'))
                MGC.audio.uiClick();
        }
        );
        // already unlocked (the loading screen's Jom main! click, or editing your look later): play straight away
        {
            const c = MGC.audio._debug().ctx;
            if (c && c.state === 'running')
                setTimeout(startMusic, 0);
            else if (c && c.addEventListener)
                c.addEventListener('statechange', () => {
                    if (c.state === 'running')
                        startMusic();
                }
                );
        }
        const stopMusic = () => {
            if (!shop)
                MGC.audio.music.stop();
        }
        ;
        const name0 = isNew ? '' : (app.name || '');
        let busy = false;
        root.querySelector('#crGo').onclick = async () => {
            if (busy)
                return;
            if (!shop && !nameIn.value.trim()) {
                checkName();
                nameIn.focus();
                return;
            }
            // in-game names are unique: check before creating (or renaming) the character
            const want = nameIn.value.trim();
            if (!shop && MGC.ign && MGC.ign.key(want) !== MGC.ign.key(name0)) {
                busy = true;
                goBtn.disabled = true;
                const old = goBtn.textContent;
                goBtn.textContent = 'Checking name…';
                const res = await MGC.ign.check(want);
                busy = false;
                goBtn.disabled = false;
                goBtn.textContent = old;
                let msg = root.querySelector('#crNameMsg');
                if (!msg) {
                    msg = document.createElement('small');
                    msg.id = 'crNameMsg';
                    msg.className = 'name-msg';
                    nameIn.parentElement.appendChild(msg);
                }
                if (!res.ok) {
                    msg.textContent = '✗ ' + res.msg;
                    nameIn.classList.add('need');
                    nameIn.focus();
                    return;
                }
                msg.textContent = '';
                MGC.ign.claim(want);
            }
            stopMusic();
            app.name = nameIn.value.trim() || app.name || 'Abang Kacak';
            alive = false;
            r.dispose();
            root.hidden = true;
            root.innerHTML = '';
            onDone(app, isNew);
        }
        ;
    }
    ;
}
)();
