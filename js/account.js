// 👤 Accounts (email / Google), the RM 15.90 special characters and ✨ Kedai Lepak (real-money cosmetic bundles).
// Talks to server/accounts.js and server/shop.js. Only active when the game runs on its own server (MGC_SERVER 'auto');
// on GitHub Pages / the Claude preview everything stays free and no login is asked.
(function() {
    const MGC = window.MGC = window.MGC || {};
    // Stripe checkout popup: open synchronously from the click (so phones don't block it), then set the URL once the API answers.
    MGC.payWindow = () => {
        try {
            return window.open('', 'lepak-pay', 'width=480,height=720');
        } catch (e) {
            return null;
        }
    }
    ;
    MGC.payWatch = (w, onDone) => {
        let done = false;
        const finish = (info, source) => {
            if (done)
                return;
            done = true;
            clearInterval(tick);
            removeEventListener('message', onMsg);
            onDone && onDone(Object.assign({
                source
            }, info || {}));
        }
        ;
        const onMsg = ev => {
            if (ev.origin !== location.origin)
                return;
            const d = ev.data;
            if (!d || d.type !== 'lepak-pay')
                return;
            finish({
                status: d.status === 'ok' ? 'ok' : 'cancel',
                kind: d.kind,
                ref: d.ref,
                sku: d.sku
            }, 'message');
        }
        ;
        addEventListener('message', onMsg);
        const tick = setInterval( () => {
            if (!w || w.closed)
                finish({
                    status: 'close'
                }, 'close');
        }
        , 400);
        setTimeout( () => {
            if (!done) {
                clearInterval(tick);
                removeEventListener('message', onMsg);
            }
        }
        , 10 * 60 * 1000);
    }
    ;
    const KEY = 'mgc-auth'
      , PEND = 'mgc-pending-char'
      , AFTER = 'mgc-after-login';
    const PAID_CHARS = ['datuk', 'rempit', 'ahbeng', 'ahlian', 'polis', 'anneh', 'ahlong', 'grob', 'makcik', 'uncle', 'bomba', 'cikgu', 'kakviral', 'mekanik', 'jaguh', 'guard', 'backpacker', 'nurse'];
    // same list as server/shop.js
    const PAID_CHARS_2 = ['bomba', 'cikgu', 'kakviral', 'mekanik', 'jaguh', 'guard', 'backpacker', 'nurse'];
    // RM 18.90 (the rest RM 15.90)
    const ls = {
        get: k => {
            try {
                return localStorage.getItem(k);
            } catch (e) {
                return null;
            }
        }
        ,
        set: (k, v) => {
            try {
                v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
            } catch (e) {}
        }
    };
    const ss = {
        get: k => {
            try {
                return sessionStorage.getItem(k);
            } catch (e) {
                return null;
            }
        }
        ,
        set: (k, v) => {
            try {
                v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v);
            } catch (e) {}
        }
    };
    // (automated browser tests skip the login wall unless they set MGC_FORCE_LOGIN)
    const server = window.MGC_SERVER === 'auto' && /^https?:$/.test(location.protocol) && !(navigator.webdriver && !window.MGC_FORCE_LOGIN);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;'
    }[c]));
    let token = ls.get(KEY)
      , me = null
      , cfg = null
      , shop = null;
    const listeners = [];
    const api = async (path, opts={}) => {
        const r = await fetch(path, Object.assign({}, opts, {
            headers: Object.assign({
                'content-type': 'application/json'
            }, token ? {
                authorization: 'Bearer ' + token
            } : {}, opts.headers || {})
        }));
        const j = await r.json().catch( () => ({}));
        if (!r.ok) {
            const e = new Error(j.error || 'Something went wrong. Try again.');
            e.status = r.status;
            e.useGoogle = !!j.useGoogle;
            e.taken = !!j.taken;
            throw e;
        }
        return j;
    }
    ;
    const changed = () => {
        listeners.forEach(f => {
            try {
                f(me);
            } catch (e) {}
        }
        );
    }
    ;
    const A = MGC.account = {
        server,
        get me() {
            return me;
        },
        get loggedIn() {
            return !!me;
        },
        authHeaders() {
            return token ? {
                authorization: 'Bearer ' + token
            } : {};
        },
        onChange: f => listeners.push(f),
        // ownership: the server's list, plus what a combo includes
        owns(sku) {
            if (!server)
                return true;
            const own = me ? me.owned || [] : [];
            if (own.includes(sku))
                return true;
            return !!(shop && shop.items.some(c => c.includes && c.includes.includes(sku) && own.includes(c.sku)));
        },
        // the price shows even before the catalog arrives (or while card payments are still being set up): Mat Rempit and Lala Ah Beng are free
        charPrice(id) {
            if (!server)
                return 0;
            const c = shop && shop.items.find(x => x.sku === 'char_' + id);
            return c ? c.price : PAID_CHARS_2.includes(id) ? 18.90 : PAID_CHARS.includes(id) ? 15.90 : 0;
        },
        get payReady() {
            return !!(shop && shop.enabled);
        },
        needsPay(id) {
            return !!A.charPrice(id) && !A.owns('char_' + id);
        },
        async refresh() {
            if (!server)
                return null;
            try {
                shop = await api('/api/shop');
            } catch (e) {}
            if (token) {
                try {
                    me = await api('/api/auth/me');
                } catch (e) {
                    if (e.status === 401) {
                        token = null;
                        ls.set(KEY, null);
                    }
                    me = null;
                }
            }
            changed();
            return me;
        },
        // log out: this device forgets the account and its game (the save stays in the account for next time)
        async logout(reload=true) {
            try {
                await api('/api/auth/logout', {
                    method: 'POST'
                });
            } catch (e) {}
            token = null;
            me = null;
            ls.set(KEY, null);
            ls.set('mgc-cloud-code', null);
            changed();
            if (reload)
                location.reload();
        },
        // set right before a reload that follows a login: the next load skips the "tap to play" screen and drops straight in
        takeAfterLogin() {
            const v = ss.get(AFTER);
            ss.set(AFTER, null);
            return !!v;
        },
        get pendingPaid() {
            return !!ss.get(PEND) && /[?&]shop=ok/.test(location.search);
        },
        require: () => (!server || me) ? Promise.resolve(me) : new Promise(res => openAuth(res)),
        notice,
        openShop,
        payPrompt,
        buy,
    };

    // ---------- small notice (works before the HUD exists, e.g. in the character creator) ----------
    function notice(text, warn) {
        const n = document.createElement('div');
        n.className = 'acc-notice' + (warn ? ' warn' : '');
        n.textContent = text;
        document.body.appendChild(n);
        setTimeout( () => n.classList.add('out'), 3200);
        setTimeout( () => n.remove(), 3700);
    }

    // ---------- 👤 login / register ----------
    async function finish(j) {
        token = j.token;
        ls.set(KEY, token);
        me = j.me;
        await linkSave();
        changed();
    }
    // one game (one normal character) per account: an account that already has a character brings it to this device;
    // otherwise this device's game joins the account. Only a game that has a character is ever linked (a device that has not
    // made one yet must not take the account over), and a game with progress is never replaced by an empty one.
    // The cloud copy of a code: null = no character there, undefined = could not tell (offline), otherwise the save.
    async function cloudGame(code) {
        if (!code)
            return null;
        try {
            const r = await fetch('/api/save?code=' + encodeURIComponent(code));
            if (r.status === 404)
                return null;
            if (!r.ok)
                return undefined;
            const sv = await r.json();
            return sv && sv.app ? sv : null;
        } catch (e) {
            return undefined;
        }
    }
    // real play, not just a new character (the same rule as hasProgress in server/accounts.js; tests/account-link.cjs keeps them equal)
    const progressOf = s => {
        if (!s || !s.app)
            return false;
        const n = v => +v || 0
          , len = v => Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : 0;
        return n(s.xp) > 0 || n(s.bank) > 0 || n(s.fame) > 0 || !!s.house || len(s.biz) > 0 || len(s.questDone) > 0 || len(s.trophies) > 0 || n(s.loan) > 0;
    }
    ;
    async function linkSave() {
        const local = ls.get('mgc-cloud-code');
        const mine = local ? await cloudGame(local) : null;
        if (mine === undefined)
            return;
        // offline: change nothing now (the next login or the next save links it)
        if (me.code && me.code !== local) {
            const theirs = await cloudGame(me.code);
            if (theirs === undefined)
                return;
            if (theirs) {
                // this device's own game has progress and the account's is just a fresh character: the device's game is the real one
                if (mine && progressOf(mine) && !progressOf(theirs)) {
                    try {
                        me = await api('/api/auth/save', {
                            method: 'POST',
                            body: JSON.stringify({
                                code: local
                            })
                        });
                    } catch (e) {
                        takenCard(e);
                    }
                    return;
                }
                ss.set('mgc-welcome', String(theirs.app.name || '').slice(0, 18) || '1');
                // (the loading screen says whose character is coming)
                if (mine && progressOf(mine)) {
                    // both games have progress: the account's loads (that is the one the account is tied to), and this device's game is kept:
                    // its name stays claimed and its save code is shown after the reload (never deleted or overwritten here)
                    ls.set('mgc-kept-game', JSON.stringify({
                        code: local,
                        name: String(mine.app.name || '').slice(0, 18),
                        xp: +mine.xp || 0
                    }));
                } else if (local && local !== me.code) {
                    // the character just made on this device is dropped for the account's own one: free the name it took (the server only frees an empty one)
                    try {
                        await api('/api/ign', {
                            method: 'DELETE',
                            body: JSON.stringify({
                                code: local
                            })
                        });
                    } catch (e) {}
                }
                ls.set('mgc-cloud-code', me.code);
                A.reloadForSave = true;
                return;
            }
        }
        // only a game that has a character joins the account (a brand-new device's code is linked after its first save: A.linkCloud)
        if (mine && me.code !== local) {
            try {
                me = await api('/api/auth/save', {
                    method: 'POST',
                    body: JSON.stringify({
                        code: local
                    })
                });
            } catch (e) {
                takenCard(e);
            }
        }
    }
    // logged in already (a token from an earlier visit) but this device has no character: bring the account's one here instead of
    // asking for a new character. Returns true when the page is reloading into it.
    A.reconcile = async function() {
        if (!server || !me)
            return false;
        await linkSave();
        if (!A.reloadForSave)
            return false;
        ss.set(AFTER, '1');
        ss.set(PEND, null);
        notice('👋 Welcome back! Loading your character…');
        setTimeout( () => location.reload(), 700);
        return true;
    }
    ;
    // called by js/cloud.js after a save that has a character reached the server: link it to the account when the account has no
    // real game yet (the first save of a character made on a device that logged in before it had one)
    let linkTried = '';
    A.linkCloud = async function(code, json) {
        if (!server || !token || !me || !code || me.code === code || linkTried === code)
            return;
        let game = null;
        try {
            game = typeof json === 'string' ? JSON.parse(json) : json;
        } catch (e) {}
        if (!game || !game.app)
            return;
        linkTried = code;
        try {
            if (me.code) {
                const theirs = await cloudGame(me.code);
                if (theirs === undefined) {
                    linkTried = '';
                    return;
                }
                if (theirs && (progressOf(theirs) || !progressOf(game)))
                    return;
            }
            me = await api('/api/auth/save', {
                method: 'POST',
                body: JSON.stringify({
                    code
                })
            });
        } catch (e) {
            if (e.status !== 409)
                linkTried = '';
            else
                takenCard(e);
        }
        // (a 409 is the server's "no": not asked again on every autosave)
    }
    ;
    // the save code box (Bag): this device now plays that code, so the account follows it
    A.adoptCode = async function(code) {
        if (!server || !token || !me || !code)
            return null;
        try {
            me = await api('/api/auth/save', {
                method: 'POST',
                body: JSON.stringify({
                    code
                })
            });
        } catch (e) {
            if (e.taken)
                return {
                    taken: true,
                    message: e.message
                };
        }
        return null;
    }
    ;
    // the server said this character already belongs to another account (two people on one device): say so once, in words
    let takenShown = false;
    function takenCard(e) {
        if (!e || !e.taken || takenShown)
            return;
        takenShown = true;
        const ov = document.createElement('div');
        ov.className = 'acc-ov';
        ov.innerHTML = `<div class="acc-card" role="dialog" aria-label="Character belongs to another account"><div class="acc-brand"><span>🔒</span><b>This character is not on your account</b>
      <small>${esc(e.message)}</small></div>
      <p class="acc-hint">You can keep playing it on this device, but it will not be saved to the account you just logged in with. To get a character of your own, log out (☰ Menu → Log out) and make a new one.</p>
      <button class="acc-go" type="button">OK</button></div>`;
        document.body.appendChild(ov);
        ov.querySelector('button').onclick = () => ov.remove();
    }
    // a game that was kept when the account's own loaded (both had progress): say so once, with the code to get it back
    A.keptNotice = function() {
        let k = null;
        try {
            k = JSON.parse(ls.get('mgc-kept-game') || 'null');
        } catch (e) {}
        ls.set('mgc-kept-game', null);
        if (!k || !k.code)
            return;
        const ov = document.createElement('div');
        ov.className = 'acc-ov';
        ov.innerHTML = `<div class="acc-card" role="dialog" aria-label="Your other character"><div class="acc-brand"><span>💾</span><b>Your other character is safe</b>
      <small>This phone had its own game${k.name ? ' (' + esc(k.name) + ')' : ''} with progress, and your account already has a game, so your account's game loaded.</small></div>
      <p class="acc-hint">To play the other one, open 🎒 Bag → ☁ Save code and type:</p><p class="acc-hint"><b style="font-size:1.4em;letter-spacing:2px">${esc(k.code)}</b></p>
      <button class="acc-go" type="button">OK</button></div>`;
        document.body.appendChild(ov);
        ov.querySelector('button').onclick = () => ov.remove();
    }
    ;
    // name@domain.tld: the same rule the server uses
    const emailValid = e => e.length <= 254 && !/\.\./.test(e) && /^[a-z0-9._%+-]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(e) && !/^\.|\.@|@[-.]/.test(e);

    const EMAIL_TYPO = {
        'gamil.com': 'gmail.com',
        'gmai.com': 'gmail.com',
        'gmial.com': 'gmail.com',
        'gmal.com': 'gmail.com',
        'gmil.com': 'gmail.com',
        'gmail.con': 'gmail.com',
        'gmail.co': 'gmail.com',
        'gmail.cm': 'gmail.com',
        'gmail.om': 'gmail.com',
        'gmail.cmo': 'gmail.com',
        'gmail.comm': 'gmail.com',
        'gmail.vom': 'gmail.com',
        'gnail.com': 'gmail.com',
        'gmaill.com': 'gmail.com',
        'g.mail.com': 'gmail.com',
        'emel.com': 'gmail.com',
        'email.com': 'gmail.com',
        'hotmial.com': 'hotmail.com',
        'hotmai.com': 'hotmail.com',
        'hotmal.com': 'hotmail.com',
        'hotamil.com': 'hotmail.com',
        'hotmail.con': 'hotmail.com',
        'hotmail.co': 'hotmail.com',
        'hotmail.cm': 'hotmail.com',
        'yaho.com': 'yahoo.com',
        'yahooo.com': 'yahoo.com',
        'yahho.com': 'yahoo.com',
        'yaoo.com': 'yahoo.com',
        'yahoo.con': 'yahoo.com',
        'yahoo.co': 'yahoo.com',
        'yahoo.cm': 'yahoo.com',
        'outlok.com': 'outlook.com',
        'outloo.com': 'outlook.com',
        'outlokk.com': 'outlook.com',
        'outlook.con': 'outlook.com',
        'outlook.co': 'outlook.com',
        'iclod.com': 'icloud.com',
        'icoud.com': 'icloud.com',
        'icloud.con': 'icloud.com',
        'icloud.co': 'icloud.com'
    };
    const typoMsg = e => {
        const at = String(e || '').trim().toLowerCase().lastIndexOf('@');
        if (at < 1)
            return '';
        const d = EMAIL_TYPO[String(e).trim().toLowerCase().slice(at + 1)];
        return d ? 'Did you mean ' + String(e).trim().toLowerCase().slice(0, at + 1) + d + '?' : '';
    }
    ;
    function openAuth(done) {
        const ov = document.createElement('div');
        ov.className = 'acc-ov';
        ov.id = 'accAuth';
        ov.innerHTML = `<div class="acc-card" role="dialog" aria-label="Log in">
      <div class="acc-brand"><span>🏙️</span><b>Malaysia Lepak City</b><small>Log in or create a free account to save your game and play on any device</small></div>
      <p class="acc-gmail-callout" hidden>Gmail is delaying our codes right now. Tap Sign in with Google, it's instant.</p>
      <div class="acc-google" id="accGoogle"></div>
      <div class="acc-or" hidden><span>or</span></div>
      <div class="acc-tabs">
        <button type="button" data-t="login" aria-pressed="true">Log in</button>
        <button type="button" data-t="register" aria-pressed="false">Create account</button>
      </div>
      <p class="acc-hint" hidden></p>
      <form class="acc-form" novalidate>
        <label data-f="email"><span>Email</span><input name="email" type="email" autocomplete="email" required placeholder="you@email.com"></label>
        <label data-f="code" class="acc-code" hidden><span>6-digit code</span><input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"></label>
        <label data-f="password"><span>Password</span><input name="password" type="password" autocomplete="current-password" required minlength="8" placeholder="At least 8 characters"></label>
        <button type="button" class="acc-forgot" data-f="forgot">Forgot password?</button>
        <ul class="acc-rules" data-f="rules" hidden><li data-r="len">8+ characters</li><li data-r="up">A capital letter (A-Z)</li><li data-r="low">A small letter (a-z)</li><li data-r="num">A number (0-9)</li><li data-r="sym">A symbol (! @ # $ %…)</li></ul>
        <label data-f="password2" class="acc-reg" hidden><span>Confirm password</span><input name="password2" type="password" autocomplete="new-password" minlength="8" placeholder="Type it again"></label>
        <p class="acc-err" aria-live="polite"></p>
        <p class="acc-mail-help">Code not arriving? Check Spam/Promotions, or sign in with Google.</p>
        <button class="acc-go" type="submit">Log in</button>
        <button type="button" class="acc-ghost" data-f="resend" hidden>Resend code</button>
        <button type="button" class="acc-forgot" data-f="back" hidden>Back to log in</button>
      </form>
      <small class="acc-fine">Your email is only used for your account and purchases. Your progress stays tied to your account.<br>By continuing you agree to the <a href="/legal/terms.html" target="_blank" rel="noopener">Terms</a> · <a href="/legal/privacy.html" target="_blank" rel="noopener">Privacy</a> · <a href="/legal/refund.html" target="_blank" rel="noopener">Refunds</a>.</small>
    </div>`;
        document.body.appendChild(ov);
        const form = ov.querySelector('form')
          , err = ov.querySelector('.acc-err')
          , go = ov.querySelector('.acc-go');
        const hint = ov.querySelector('.acc-hint')
          , tabs = ov.querySelector('.acc-tabs');
        const resendBtn = ov.querySelector('[data-f="resend"]')
          , forgotBtn = ov.querySelector('[data-f="forgot"]');
        const backBtn = ov.querySelector('[data-f="back"]');
        let mode = 'login';
        // login | register | forgot | code
        let purpose = 'signup';
        // signup | reset
        let pendingEmail = '';
        let resendLeft = 0
          , resendTimer = 0;
        const show = (sel, on) => {
            const el = ov.querySelector(sel);
            if (el)
                el.hidden = !on;
        }
        ;
        const close = () => {
            clearInterval(resendTimer);
            ov.remove();
            if (A.reloadForSave) {
                // this account already has a character: load it and drop straight in (no landing page again)
                ss.set(AFTER, '1');
                ss.set(PEND, null);
                notice('👋 Welcome back! Loading your character…');
                setTimeout( () => location.reload(), 700);
                return;
            }
            done(me);
        }
        ;
        const RULES = {
            len: p => p.length >= 8,
            up: p => /[A-Z]/.test(p),
            low: p => /[a-z]/.test(p),
            num: p => /[0-9]/.test(p),
            sym: p => /[^A-Za-z0-9]/.test(p)
        };
        const RULE_MSG = {
            len: 'Password needs at least 8 characters.',
            up: 'Password needs at least 1 capital letter (A-Z).',
            low: 'Password needs at least 1 small letter (a-z).',
            num: 'Password needs at least 1 number (0-9).',
            sym: 'Password needs at least 1 symbol (like ! @ # $ %).'
        };
        function rules() {
            const p = form.password.value;
            ov.querySelectorAll('.acc-rules li').forEach(li => li.classList.toggle('ok', RULES[li.dataset.r](p)));
        }
        form.password.addEventListener('input', rules);
        form.code.addEventListener('input', () => {
            form.code.value = form.code.value.replace(/\D/g, '').slice(0, 6);
        }
        );
        function setResendLabel() {
            if (resendLeft > 0) {
                resendBtn.textContent = 'Resend in ' + resendLeft + 's';
                resendBtn.disabled = true;
            } else {
                resendBtn.textContent = 'Resend code';
                resendBtn.disabled = false;
            }
        }
        function startResendWait() {
            clearInterval(resendTimer);
            resendLeft = 60;
            setResendLabel();
            resendTimer = setInterval( () => {
                resendLeft -= 1;
                if (resendLeft <= 0) {
                    clearInterval(resendTimer);
                    resendLeft = 0;
                }
                setResendLabel();
            }
            , 1000);
        }
        const GMAIL_MSG = "Gmail is delaying our codes right now. Tap Sign in with Google, it's instant.";
        const isGmailAddr = e => {
            const x = String(e || '').trim().toLowerCase();
            const at = x.lastIndexOf('@');
            return at > 0 && (x.slice(at + 1) === 'gmail.com' || x.slice(at + 1) === 'googlemail.com');
        }
        ;
        function setGooglePromo(on, msg) {
            const callout = ov.querySelector('.acc-gmail-callout');
            const host = ov.querySelector('#accGoogle');
            if (callout) {
                callout.hidden = !on;
                if (on)
                    callout.textContent = msg || GMAIL_MSG;
            }
            if (host) {
                host.classList.toggle('acc-google-promo', !!on);
                if (on) {
                    try {
                        (callout && !callout.hidden ? callout : host).scrollIntoView({
                            block: 'nearest',
                            behavior: 'smooth'
                        });
                    } catch (e) {}
                }
            }
            const help = ov.querySelector('.acc-mail-help');
            if (help)
                help.classList.toggle('acc-mail-help-dim', !!on);
        }
        function maybeGmailPrompt() {
            const skip = cfg && cfg.gmailCodes === false;
            const email = (mode === 'code' ? pendingEmail : form.email.value).trim();
            if (skip && isGmailAddr(email) && (mode === 'register' || mode === 'forgot' || (mode === 'code' && purpose === 'reset'))) {
                setGooglePromo(true, GMAIL_MSG);
                return true;
            }
            setGooglePromo(false);
            return false;
        }
        form.email.addEventListener('input', maybeGmailPrompt);
        function setMode(next, opts) {
            mode = next;
            err.textContent = '';
            if (opts && opts.email)
                pendingEmail = opts.email;
            if (opts && opts.purpose)
                purpose = opts.purpose;
            const isLogin = mode === 'login'
              , isReg = mode === 'register'
              , isForgot = mode === 'forgot'
              , isCode = mode === 'code';
            ov.querySelector('[data-t="login"]').setAttribute('aria-pressed', String(isLogin || isForgot || (isCode && purpose === 'reset')));
            ov.querySelector('[data-t="register"]').setAttribute('aria-pressed', String(isReg || (isCode && purpose === 'signup')));
            tabs.hidden = isCode || isForgot;
            hint.hidden = !(isCode || isForgot);
            if (isForgot)
                hint.textContent = 'Enter your email and we will send a 6-digit code.';
            if (isCode)
                hint.textContent = 'If that email can be used, we sent a 6-digit code. Check your inbox. It expires in 45 minutes.';
            show('[data-f="email"]', !isCode);
            show('[data-f="password"]', isLogin || isReg || (isCode && purpose === 'reset'));
            show('[data-f="forgot"]', isLogin);
            show('[data-f="code"]', isCode);
            show('[data-f="rules"]', isReg || (isCode && purpose === 'reset'));
            show('[data-f="password2"]', isReg || (isCode && purpose === 'reset'));
            show('[data-f="resend"]', isCode);
            show('[data-f="back"]', isForgot || isCode);
            form.password.autocomplete = isReg || (isCode && purpose === 'reset') ? 'new-password' : 'current-password';
            form.password2.autocomplete = 'new-password';
            const pwLab = form.querySelector('[data-f="password"] span');
            const pw2Lab = form.querySelector('[data-f="password2"] span');
            if (isCode && purpose === 'reset') {
                pwLab.textContent = 'New password';
                form.password.placeholder = 'At least 8 characters';
                pw2Lab.textContent = 'Confirm new password';
                form.password2.placeholder = 'Type it again';
            } else {
                pwLab.textContent = 'Password';
                form.password.placeholder = 'At least 8 characters';
                pw2Lab.textContent = 'Confirm password';
                form.password2.placeholder = 'Type it again';
            }
            if (isLogin)
                go.textContent = 'Log in';
            else if (isReg)
                go.textContent = 'Create account';
            else if (isForgot)
                go.textContent = 'Send reset code';
            else
                go.textContent = purpose === 'reset' ? 'Verify and reset password' : 'Verify and create account';
            if (isCode && pendingEmail)
                form.email.value = pendingEmail;
            rules();
            maybeGmailPrompt();
        }
        ov.querySelectorAll('[data-t]').forEach(b => b.onclick = () => setMode(b.dataset.t));
        forgotBtn.onclick = () => setMode('forgot');
        backBtn.onclick = () => setMode('login');
        form.onsubmit = async e => {
            e.preventDefault();
            err.textContent = '';
            const email = (pendingEmail && mode === 'code') ? pendingEmail : form.email.value.trim();
            const pw = form.password.value;
            if (mode !== 'code' && typoMsg(email)) {
                err.textContent = typoMsg(email);
                return;
            }
            if (mode !== 'code' && !emailValid(email)) {
                err.textContent = 'Please enter a valid email (like name@gmail.com).';
                return;
            }
            if (mode === 'register' || (mode === 'code' && purpose === 'reset')) {
                const src = mode === 'register' ? pw : form.password.value;
                const bad = Object.keys(RULES).find(k => !RULES[k](src));
                if (bad) {
                    err.textContent = RULE_MSG[bad];
                    return;
                }
                if (src !== form.password2.value) {
                    err.textContent = 'The two passwords are different.';
                    return;
                }
            } else if (mode === 'login' && pw.length < 8) {
                err.textContent = 'Password needs at least 8 characters.';
                return;
            }
            go.disabled = true;
            const prevLabel = go.textContent;
            go.textContent = 'Please wait…';
            try {
                if (mode === 'login') {
                    await finish(await api('/api/auth/login', {
                        method: 'POST',
                        body: JSON.stringify({
                            email,
                            password: pw
                        })
                    }));
                    close();
                } else if (mode === 'register') {
                    await api('/api/auth/register', {
                        method: 'POST',
                        body: JSON.stringify({
                            email,
                            password: pw
                        })
                    });
                    pendingEmail = email;
                    purpose = 'signup';
                    startResendWait();
                    setMode('code', {
                        email,
                        purpose: 'signup'
                    });
                } else if (mode === 'forgot') {
                    const j = await api('/api/auth/forgot', {
                        method: 'POST',
                        body: JSON.stringify({
                            email
                        })
                    });
                    pendingEmail = email;
                    purpose = 'reset';
                    startResendWait();
                    setMode('code', {
                        email,
                        purpose: 'reset'
                    });
                    if (j.useGoogle)
                        setGooglePromo(true, GMAIL_MSG);
                } else if (mode === 'code' && purpose === 'signup') {
                    await finish(await api('/api/auth/confirm', {
                        method: 'POST',
                        body: JSON.stringify({
                            email,
                            code: form.code.value.trim()
                        })
                    }));
                    notice('Account created. You are signed in.');
                    close();
                } else if (mode === 'code' && purpose === 'reset') {
                    await finish(await api('/api/auth/reset', {
                        method: 'POST',
                        body: JSON.stringify({
                            email,
                            code: form.code.value.trim(),
                            password: form.password.value
                        })
                    }));
                    notice('Your password has been reset. You are signed in.');
                    close();
                }
            } catch (x) {
                err.textContent = x.message;
                if (x.useGoogle)
                    setGooglePromo(true, x.message || GMAIL_MSG);
            } finally {
                go.disabled = false;
                if (mode !== 'code' || err.textContent)
                    go.textContent = prevLabel;
                else
                    go.textContent = purpose === 'reset' ? 'Verify and reset password' : 'Verify and create account';
            }
        }
        ;
        resendBtn.onclick = async () => {
            if (resendLeft > 0)
                return;
            err.textContent = '';
            resendBtn.disabled = true;
            try {
                await api('/api/auth/resend', {
                    method: 'POST',
                    body: JSON.stringify({
                        email: pendingEmail || form.email.value.trim(),
                        purpose
                    })
                });
                startResendWait();
            } catch (x) {
                err.textContent = x.message;
                if (x.useGoogle)
                    setGooglePromo(true, x.message || GMAIL_MSG);
                if (resendLeft <= 0)
                    resendBtn.disabled = false;
            }
        }
        ;
        setMode('login');
        // Continue with Google (only when the server has a GOOGLE_CLIENT_ID). Stays on every screen, including sign-up and code entry.
        (async () => {
            try {
                cfg = cfg || await api('/api/auth/config');
                maybeGmailPrompt();
            } catch (e) {
                return;
            }
            if (!cfg.google)
                return;
            ov.querySelector('.acc-or').hidden = false;
            const draw = () => {
                try {
                    google.accounts.id.initialize({
                        client_id: cfg.google,
                        callback: async resp => {
                            err.textContent = '';
                            try {
                                const j = await api('/api/auth/google', {
                                    method: 'POST',
                                    body: JSON.stringify({
                                        credential: resp.credential
                                    })
                                });
                                await finish(j);
                                close();
                                notice(j.linked ? 'Signed in with Google. This is linked to your existing account.' : 'Signed in with Google.');
                            } catch (x) {
                                err.textContent = x.message;
                            }
                        }
                    });
                    const host = ov.querySelector('#accGoogle');
                    host.innerHTML = '';
                    google.accounts.id.renderButton(host, {
                        theme: 'outline',
                        size: 'large',
                        shape: 'pill',
                        text: 'continue_with',
                        width: Math.min(320, ov.querySelector('.acc-card').clientWidth - 40)
                    });
                } catch (e) {}
            }
            ;
            if (window.google && google.accounts && google.accounts.id) {
                draw();
                return;
            }
            let s = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
            if (!s) {
                s = document.createElement('script');
                s.src = 'https://accounts.google.com/gsi/client';
                s.async = true;
                document.head.appendChild(s);
            }
            s.addEventListener('load', draw);
        }
        )();
        setTimeout( () => form.email.focus(), 60);
    }

    // ---------- 💳 a special character that isn't owned: pay before playing (nothing is saved until it's paid) ----------
    function payPrompt(app, onOther, onPaid) {
        const sp = (MGC.SPECIALS || []).find(s => s.id === app.traits.special) || {
            name: app.traits.special,
            skill: ''
        }
          , price = A.charPrice(sp.id);
        const ov = document.createElement('div');
        ov.className = 'acc-ov pay';
        ov.id = 'accPay';
        ov.innerHTML = `<div class="acc-card pay-card" role="dialog" aria-label="Unlock character">
      <div class="pay-hero"><span class="pay-badge">SPECIAL EDITION</span><b>${esc(sp.name)}</b><small>${esc(app.name || '')}</small></div>
      <ul class="pay-list"><li>⭐ <span>${esc(sp.skill)}</span></li><li>🎨 <span>Signature look, yours to keep</span></li><li>☁️ <span>Saved to your account on every device</span></li></ul>
      <div class="pay-price"><b>RM ${price.toFixed(2)}</b><small>one-time · no subscription</small></div>
      <button class="acc-go" id="payNow" ${A.payReady ? '' : 'disabled'}>${A.payReady ? `💳 Pay RM ${price.toFixed(2)} &amp; play` : '🔒 Payments open soon'}</button>
      <button class="acc-ghost" id="payOther">Choose a free character instead</button>
      <p class="acc-err" aria-live="polite"></p>
      <small class="acc-fine">Secure payment page (card, FPX or e-wallet). Your character is only saved once the payment goes through.<br><a href="/legal/terms.html" target="_blank" rel="noopener">Terms</a> · <a href="/legal/privacy.html" target="_blank" rel="noopener">Privacy</a> · <a href="/legal/refund.html" target="_blank" rel="noopener">Refunds</a></small>
    </div>`;
        document.body.appendChild(ov);
        ov.querySelector('#payNow').onclick = async () => {
            const b = ov.querySelector('#payNow')
              , err = ov.querySelector('.acc-err');
            b.disabled = true;
            b.textContent = 'Opening the payment page…';
            ss.set(PEND, JSON.stringify(app));
            // brought back after the payment page (?shop=ok); a normal refresh throws it away
            const w = MGC.payWindow();
            // open inside the tap, before the API call
            try {
                const sku = 'char_' + sp.id;
                const j = await api('/api/shop/buy', {
                    method: 'POST',
                    body: JSON.stringify({
                        sku,
                        popup: w ? 1 : 0
                    })
                });
                if (w) {
                    w.location = j.url;
                    MGC.payWatch(w, async info => {
                        if (info.status === 'cancel') {
                            ss.set(PEND, null);
                            err.textContent = '';
                            notice('Payment cancelled. No money was taken.');
                            b.disabled = false;
                            b.textContent = `💳 Pay RM ${price.toFixed(2)} & play`;
                            return;
                        }
                        for (let i = 0; i < 12 && !A.owns(sku); i++) {
                            await new Promise(r => setTimeout(r, 2500));
                            await A.refresh();
                        }
                        if (A.owns(sku)) {
                            ss.set(PEND, null);
                            ov.remove();
                            notice('✨ Terima kasih! Your purchase is unlocked.');
                            if (onPaid)
                                onPaid(app);
                            else if (window.hud && hud.toast)
                                hud.toast('✨ Terima kasih! Your purchase is unlocked.', 'good');
                        } else {
                            notice('If you paid, your item will unlock in a moment.');
                            b.disabled = false;
                            b.textContent = `💳 Pay RM ${price.toFixed(2)} & play`;
                        }
                    }
                    );
                } else
                    location.href = j.url;
            } catch (x) {
                if (w && !w.closed)
                    try {
                        w.close();
                    } catch (e) {}
                ss.set(PEND, null);
                err.textContent = x.message;
                b.disabled = false;
                b.textContent = `💳 Pay RM ${price.toFixed(2)} & play`;
            }
        }
        ;
        ov.querySelector('#payOther').onclick = () => {
            ss.set(PEND, null);
            ov.remove();
            onOther && onOther();
        }
        ;
    }
    // back from the payment page: the pending character (only on ?shop=ok, and only once the server says it's paid)
    A.takePending = async () => {
        const q = new URLSearchParams(location.search)
          , sku = q.get('shop') ? q.get('sku') : null
          , raw = ss.get(PEND);
        ss.set(PEND, null);
        if (!raw || !sku || q.get('shop') !== 'ok')
            return null;
        let app;
        try {
            app = JSON.parse(raw);
        } catch (e) {
            return null;
        }
        for (let i = 0; i < 12 && !A.owns(sku); i++) {
            await new Promise(r => setTimeout(r, 2500));
            await A.refresh();
        }
        // the payment confirmation can take a few seconds
        return A.owns(sku) ? app : null;
    }
    ;

    // ---------- ✨ Kedai Lepak ----------
    const fmt = n => 'RM ' + (+n).toFixed(2);
    const left = iso => {
        const ms = Date.parse(iso) - Date.now();
        if (!(ms > 0))
            return 'Ended';
        const d = Math.floor(ms / 864e5)
          , h = Math.floor(ms % 864e5 / 36e5)
          , m = Math.floor(ms % 36e5 / 6e4)
          , s = Math.floor(ms % 6e4 / 1e3);
        return `${d}d ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    ;
    // ---------- 3D showcase models: the shop dresses YOUR character / paints a Myvvi with each item ----------
    const myApp = () => Object.assign({}, (MGC.currentApp && MGC.currentApp()) || MGC.defaultAppearance());
    let stash0 = null;
    const stashScene = () => (stash0 = stash0 || new THREE.Scene());
    const MODEL = {
        // the Kilat Saetta V8 sports car that comes with the pack, in each of the three spray jobs
        spray: id => {
            const sp = MGC.SPRAYS[id];
            const c = MGC.makeCar(stashScene(), sp.base, 'KILAT', {
                model: 'kilat',
                color: sp.base,
                pattern: id,
                rims: id === 'wind' ? 'black' : 'gold',
                tint: 1,
                exhaust: 'sport'
            });
            stashScene().remove(c.group);
            c.group.position.set(0, 0, 0);
            c.group.rotation.set(0, 0, 0);
            const g = new THREE.Group();
            g.add(c.group);
            return g;
        }
        ,
        outfit: id => {
            const app = Object.assign(myApp(), {
                shirtStyle: +id,
                pattern: 0
            });
            delete app.uniform;
            if (MGC.specialOf(app.traits))
                Object.assign(app, {
                    traits: null
                });
            return MGC.makeCharacter(app).group;
        }
        ,
        char: id => {
            const sp = MGC.SPECIALS.find(q => q.id === id);
            const m = MGC.makeCharacter(Object.assign(MGC.specialLook(sp), {
                name: sp.name
            }));
            return m.group;
        }
        ,
        // 🎪 Pet Carnival: the breed on its glowing ring, wagging / grooming / taking a few steps (the game's own pet rig)
        pet: id => {
            const B = MGC.BREEDS[id];
            const m = MGC.makePet(B.sp, 0, id);
            let t = 0;
            m.g.userData.tick = dt => {
                t += dt;
                const ph = (t % 9) / 9
                  , mode = ph < 0.3 ? 'sit' : ph < 0.5 ? 'walk' : ph < 0.75 ? (B.sp === 'dog' ? 'sit' : 'groom') : 'lie';
                m.happy = ph > 0.75 && B.sp === 'dog' ? 1 : 0;
                MGC.petAnim(m, dt, mode === 'walk' ? 0.4 : 0, mode);
                m.g.position.y = 0;
            }
            ;
            for (let k = 0; k < 20; k++)
                MGC.petAnim(m, 0.05, 0, 'sit');
            const g = new THREE.Group();
            g.add(m.g);
            return g;
        }
        ,
        // (posed sitting first: the still thumbnails too)
    };
    const VIEW = {
        spray: {
            yaw: 1.0,
            pitch: 0.2,
            zoom: 0.82
        },
        outfit: {
            yaw: 0.35,
            pitch: 0.1,
            zoom: 1.3
        },
        char: {
            yaw: 0.35,
            pitch: 0.1,
            zoom: 1.3
        },
        pet: {
            yaw: 0.7,
            pitch: 0.2,
            zoom: 1.0
        }
    };
    const thumbOf = (type, id) => {
        try {
            return MGC.preview3d.thumb('shop:' + type + ':' + id + ':' + (type === 'outfit' ? JSON.stringify(myApp()).length : ''), () => {
                const g = MODEL[type](id);
                if (type === 'pet') {
                    const fx = g.getObjectByName('petGlow');
                    if (fx)
                        fx.parent.remove(fx);
                }
                return g;
            }
            , /* (a pet's picture: without the glow, which the card draws itself) */
            type === 'spray' ? {
                yaw: 1.0,
                pitch: 0.25
            } : {
                yaw: 0.35,
                pitch: 0.15
            });
        } catch (e) {
            return '';
        }
    }
    ;
    let liveStage = null;
    function show(stage, type, id) {
        // one live (turnable) 3D view at a time; the other stage keeps a still picture
        if (!stage)
            return;
        if (liveStage && liveStage !== stage) {
            const old = liveStage;
            const im = old.querySelector('img');
            if (im)
                im.hidden = false;
        }
        const im = stage.querySelector('img');
        if (im) {
            im.src = thumbOf(type, id);
            im.hidden = true;
        }
        liveStage = stage;
        try {
            MGC.preview3d.mount(stage, MODEL[type](id), VIEW[type]);
        } catch (e) {
            if (im)
                im.hidden = false;
        }
    }
    async function buy(sku) {
        if (!server)
            return;
        if (!me) {
            await A.require();
            await A.refresh();
        }
        const isBox = /^mbox_/.test(sku)
          , boxes0 = isBox ? boxCount() : 0;
        if (!isBox && A.owns(sku)) {
            notice('You already own this. ✓');
            renderShop();
            return;
        }
        // the Kereta Kilat pack brings a sports car: there has to be room for it (sell a car first when your cars are full)
        if ((sku === 'bundle_car_launch' || sku === 'bundle_launch_combo') && MGC.carRoom) {
            const r = MGC.carRoom();
            if (!r.ok) {
                notice(`🏎️ This pack comes with the Kilat Saetta V8, but you already own ${r.cars} car${r.cars > 1 ? 's' : ''} (the most you can keep). Sell one at the Proten 3S Centre first, then buy the pack.`);
                return;
            }
        }
        const w = MGC.payWindow();
        // open inside the Buy tap, before the API call
        try {
            const j = await api('/api/shop/buy', {
                method: 'POST',
                body: JSON.stringify({
                    sku,
                    popup: w ? 1 : 0
                })
            });
            if (w) {
                w.location = j.url;
                MGC.payWatch(w, async info => {
                    if (info.status === 'cancel') {
                        notice('Payment cancelled. No money was taken.');
                        renderShop();
                        return;
                    }
                    if (isBox) {
                        for (let i = 0; i < 16 && boxCount() <= boxes0; i++) {
                            await new Promise(r => setTimeout(r, 2500));
                            await A.refresh();
                        }
                        renderShop();
                        if (boxCount() > boxes0)
                            revealNew();
                        else
                            notice('If you paid, your mystery box opens in a moment.');
                        return;
                    }
                    for (let i = 0; i < 12 && sku && !A.owns(sku); i++) {
                        await new Promise(r => setTimeout(r, 2500));
                        await A.refresh();
                    }
                    renderShop();
                    notice(A.owns(sku) ? '✨ Terima kasih! Your purchase is unlocked.' : 'If you paid, your item will unlock in a moment.');
                    if (A.owns(sku) && window.hud && hud.toast)
                        hud.toast('✨ Terima kasih! Your purchase is unlocked.', 'good');
                }
                );
            } else
                location.href = j.url;
        } catch (x) {
            if (w && !w.closed)
                try {
                    w.close();
                } catch (e) {}
            throw x;
        }
    }
    let shopOv = null
      , tick = null
      , shopTab = 'launch'
      , petSel = null;
    function renderShop() {
        if (!shopOv)
            return;
        liveStage = null;
        const items = (shop && shop.items) || []
          , bundles = items.filter(c => c.kind === 'bundle' && c.live)
          , chars = items.filter(c => c.kind === 'char');
        const ends = bundles.map(b => b.ends).filter(Boolean).sort()[0];
        const enabled = server && shop && shop.enabled;
        const packs = bundles.filter(b => b.items)
          , combo = bundles.find(b => b.includes);
        const typeOf = b => b.items && b.items[0] ? b.items[0].type : 'spray';
        const pets = items.filter(c => c.kind === 'pet' && MGC.BREEDS && MGC.BREEDS[c.breed] && MGC.makePet).map(c => Object.assign({}, c, {
            owned: c.owned || A.owns(c.sku)
        })).filter(c => c.live || c.owned)
          , petEnds = (pets.find(c => c.live) || {}).ends;
        if (shopTab === 'pets' && !pets.length)
            shopTab = 'launch';
        const tabs = `<nav class="sh-tabs" role="tablist"><button role="tab" data-tab="launch" aria-selected="${shopTab === 'launch'}">🔥 Limited launch${ends ? ` <em>${left(ends).split(' ')[0]}</em>` : ''}</button>${pets.length ? `<button role="tab" data-tab="pets" class="sh-pettab" aria-selected="${shopTab === 'pets'}">🎪 Pet Carnival${petEnds ? ` <em>${left(petEnds).split(' ')[0]}</em>` : ''}</button>` : ''}<button role="tab" data-tab="chars" aria-selected="${shopTab === 'chars'}">⭐ Special characters</button>${MGC.MYSTERY ? `<button role="tab" data-tab="mystery" class="mb-tab" aria-selected="${shopTab === 'mystery'}">🎁 Kotak Misteri${MY && Date.now() < Date.parse(MY.ENDS) ? ` <em>${left(MY.ENDS).split(' ')[0]}</em>` : ''}</button>` : ''}</nav>`;
        // 🎪 Pet Carnival: three dog breeds and three cat breeds, one week only. Bought ones come straight into 🐾 Pets in the game.
        const petState = c => c.owned && MGC.carnival ? MGC.carnival.state(c.breed) : null;
        const petBtn = c => {
            const st = petState(c);
            return c.owned ? (st === 'away' ? `<button class="sh-buy sm pc-home" data-home="${esc(c.breed)}">🐾 Bring home</button>` : `<button class="sh-buy sm" disabled>${st === 'have' ? 'In your pets ✓' : 'Owned ✓'}</button>`) : `<button class="sh-buy sm" data-buy="${esc(c.sku)}" ${!enabled || !c.live ? 'disabled' : ''}>${c.live ? fmt(c.price) : 'Ended'}</button>`;
        }
        ;
        if (!petSel || !pets.some(c => c.breed === petSel))
            petSel = pets[0] && pets[0].breed;
        const petCard = c => {
            const B = MGC.BREEDS[c.breed];
            return `<article class="sh-char pc-card${c.owned ? ' own' : ''}${c.breed === petSel ? ' on' : ''}" data-pet="${esc(c.breed)}" style="--g:${esc(B.glow)}"><div class="sh-cpic pc-pic"><img alt="" src="${thumbOf('pet', c.breed)}"></div><b>${B.sp === 'dog' ? '🐶' : '🐱'} ${esc(B.name)}</b><small>${esc(B.blurb)}</small>${petBtn(c)}</article>`;
        }
        ;
        const petTab = !pets.length ? '' : `
      <div class="sh-hero pc-hero"><div><small>🎪 PET CARNIVAL · ONE WEEK ONLY</small><b>Pet Carnival</b><span>Six special breeds with their own look and a glow everyone can see. They come straight into your 🐾 Pets and follow you like the strays you adopt.</span></div>${petEnds ? `<div class="ks-timer"><small>Ends in</small><b data-ends="${esc(petEnds)}">${left(petEnds)}</b></div>` : ''}</div>
      <div class="sh-cview"><div class="ks-stage big pc-stage" data-type="pet" data-id="${esc(petSel || '')}"><img alt="" src="${petSel ? thumbOf('pet', petSel) : ''}"><span class="sh-drag">⟲ drag to turn</span></div>
        <div class="sh-cinfo"><small>✨ SPECIAL BREED · RM 15.90</small><b class="ci-name"></b><p class="ci-skill"></p><p class="sh-note">Buy once, keep forever. It never runs away (it just sulks when hungry). Feed it cat or dog food like any pet. Let it go and it waits for you here: tap 🐾 Bring home.</p></div></div>
      <h3 class="sh-sub">🐶 Anjing · dogs</h3><div class="sh-chars pc-row">${pets.filter(c => c.sp === 'dog').map(petCard).join('')}</div>
      <h3 class="sh-sub">🐱 Kucing · cats</h3><div class="sh-chars pc-row">${pets.filter(c => c.sp === 'cat').map(petCard).join('')}</div>`;
        const launch = `
      <div class="sh-hero"><div><small>LAUNCH WEEK · LIMITED</small><b>✨ Kedai Lepak</b><span>A sports car with three spray jobs, and outfits shown on your own character. Gone when the timer ends.</span></div>${ends ? `<div class="ks-timer"><small>Ends in</small><b data-ends="${esc(ends)}">${left(ends)}</b></div>` : ''}</div>
      <div class="sh-show">${packs.map( (b, bi) => {
            const ty = typeOf(b);
            return `<article class="sh-pack${b.owned ? ' own' : ''}" data-pack="${bi}">
        ${b.tag ? `<em class="sh-tag">${esc(b.tag)}</em>` : ''}
        <div class="ks-stage" data-type="${ty}" data-id="${esc(b.items[0].id)}"><img alt="" src="${thumbOf(ty, b.items[0].id)}"><span class="sh-drag">⟲ drag to turn</span></div>
        <div class="sh-vars">${b.items.map( (it, i) => `<button class="sh-var${i ? '' : ' on'}" data-type="${ty}" data-id="${esc(it.id)}"><img alt="" src="${thumbOf(ty, it.id)}"><span>${esc(it.name)}</span></button>`).join('')}</div>
        <div class="sh-info"><h3>${esc(b.name)}</h3><p>${esc(b.desc)}</p>
        <div class="sh-price"><b>${fmt(b.price)}</b>${b.worth ? `<s>${fmt(b.worth)}</s><em>-${Math.round((1 - b.price / b.worth) * 100)}%</em>` : ''}</div>
        <button class="sh-buy" data-buy="${esc(b.sku)}" ${b.owned || !enabled ? 'disabled' : ''}>${b.owned ? 'Owned ✓' : 'Buy · ' + fmt(b.price)}</button></div>
      </article>`;
        }
        ).join('')}</div>
      ${combo ? `<div class="sh-combo${combo.owned ? ' own' : ''}"><div><em class="sh-tag">${esc(combo.tag || 'BEST VALUE')}</em><b>${esc(combo.name)}</b><span>${esc(combo.desc)}</span></div><div class="sh-price"><b>${fmt(combo.price)}</b>${combo.worth ? `<s>${fmt(combo.worth)}</s>` : ''}</div><button class="sh-buy" data-buy="${esc(combo.sku)}" ${combo.owned || !enabled ? 'disabled' : ''}>${combo.owned ? 'Owned ✓' : 'Get both · ' + fmt(combo.price)}</button></div>` : ''}`;
        const freeChars = (MGC.SPECIALS || []).filter(sp => !chars.some(c => c.char === sp.id));
        const charCard = (sp, c) => `<article class="sh-char${c && c.owned ? ' own' : ''}" data-char="${esc(sp.id)}"><div class="sh-cpic"><img alt="" src="${thumbOf('char', sp.id)}"></div><b>${esc(sp.name)}</b><small class="up">⭐ ${esc(sp.skill)}</small><small class="down">⚠ ${esc(sp.drawback)}</small>${c ? `<button class="sh-buy sm" data-buy="${esc(c.sku)}" ${c.owned || !enabled ? 'disabled' : ''}>${c.owned ? 'Owned ✓' : fmt(c.price)}</button>` : '<span class="sh-free">Free for everyone</span>'}</article>`;
        const first = chars[0] ? chars[0].char : freeChars[0] && freeChars[0].id;
        const charTab = `
      <div class="sh-cview"><div class="ks-stage big" data-type="char" data-id="${esc(first || '')}"><img alt="" src="${first ? thumbOf('char', first) : ''}"><span class="sh-drag">⟲ drag to turn</span></div>
        <div class="sh-cinfo"><small>SPECIAL EDITION</small><b class="ci-name"></b><p class="ci-skill"></p><p class="ci-down"></p><p class="sh-note">Buy once, keep forever. Switch between your normal character and the specials you own any time: ☰ Menu → 🔁 Switch character. Same money, house and rides.</p></div></div>
      <div class="sh-chars">${chars.map(c => charCard((MGC.SPECIALS || []).find(s => s.id === c.char) || {
            id: c.char,
            name: c.char,
            skill: '',
            drawback: ''
        }, c)).join('')}${freeChars.map(sp => charCard(sp, null)).join('')}</div>`;
        shopOv.querySelector('.sh-body').innerHTML = `${tabs}${!enabled ? '<p class="sh-off">Card payments open soon. You can look around now!</p>' : ''}<div class="sh-pane">${shopTab === 'launch' ? launch : shopTab === 'pets' ? petTab : shopTab === 'mystery' ? mysteryHtml(items, enabled) : charTab}</div>
      <footer class="sh-foot"><span>🔒 Secure payment · card, FPX or e-wallet</span><span>Cosmetic only, no pay-to-win</span><span><a href="/legal/terms.html" target="_blank" rel="noopener">Terms</a> · <a href="/legal/privacy.html" target="_blank" rel="noopener">Privacy</a> · <a href="/legal/refund.html" target="_blank" rel="noopener">Refunds</a></span>${me ? '' : '<span><a href="#" data-login>Log in</a></span>'}</footer>`;
        // who is logged in and Log out live in the game menu now
        shopOv.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
            shopTab = b.dataset.tab;
            renderShop();
        }
        );
        shopOv.querySelectorAll('[data-buy]').forEach(b => b.onclick = async e => {
            e.stopPropagation();
            const t = b.textContent;
            b.disabled = true;
            b.textContent = 'Opening…';
            try {
                await buy(b.dataset.buy);
            } catch (x) {
                notice(x.message, true);
                b.disabled = false;
                b.textContent = t;
            }
        }
        );
        // launch: pick a variant → it shows on the stage of that pack
        shopOv.querySelectorAll('.sh-pack').forEach(card => {
            const stage = card.querySelector('.ks-stage');
            card.querySelectorAll('.sh-var').forEach(v => v.onclick = () => {
                card.querySelectorAll('.sh-var').forEach(o => o.classList.toggle('on', o === v));
                stage.dataset.id = v.dataset.id;
                show(stage, v.dataset.type, v.dataset.id);
            }
            );
            stage.onpointerenter = stage.onclick = () => {
                if (liveStage !== stage)
                    show(stage, stage.dataset.type, stage.dataset.id);
            }
            ;
        }
        );
        // characters: tap a card to see them in 3D
        // pet carnival: tap a card to see that breed in 3D; Bring home puts a released one back in your pets
        if (shopTab === 'pets') {
            const st = shopOv.querySelector('.pc-stage');
            const pickPet = id => {
                const B = MGC.BREEDS[id];
                if (!B || !st)
                    return;
                petSel = id;
                st.dataset.id = id;
                show(st, 'pet', id);
                shopOv.querySelector('.ci-name').textContent = (B.sp === 'dog' ? '🐶 ' : '🐱 ') + B.name;
                shopOv.querySelector('.ci-skill').textContent = B.blurb;
                shopOv.querySelectorAll('.pc-card').forEach(c => c.classList.toggle('on', c.dataset.pet === id));
            }
            ;
            shopOv.querySelectorAll('.pc-card').forEach(c => c.onclick = () => pickPet(c.dataset.pet));
            shopOv.querySelectorAll('[data-home]').forEach(b => b.onclick = e => {
                e.stopPropagation();
                const r = MGC.carnival && MGC.carnival.bringHome(b.dataset.home);
                if (r === 'ok')
                    notice('🐾 It\'s back in your pets!');
                renderShop();
            }
            );
            if (petSel)
                pickPet(petSel);
        }
        const big = shopTab === 'chars' ? shopOv.querySelector('.ks-stage.big') : null;
        const pick = id => {
            const sp = (MGC.SPECIALS || []).find(q => q.id === id);
            if (!sp || !big)
                return;
            big.dataset.id = id;
            show(big, 'char', id);
            shopOv.querySelector('.ci-name').textContent = sp.name;
            shopOv.querySelector('.ci-skill').textContent = '⭐ ' + sp.skill;
            shopOv.querySelector('.ci-down').textContent = '⚠ Drawback: ' + sp.drawback;
            shopOv.querySelectorAll('.sh-char').forEach(c => c.classList.toggle('on', c.dataset.char === id));
        }
        ;
        shopOv.querySelectorAll('.sh-char[data-char]').forEach(c => c.onclick = () => pick(c.dataset.char));
        // (only the character cards: the carnival pet cards are .sh-char too and keep their own tap)
        if (big && first)
            pick(first);
        if (shopTab === 'mystery')
            bindMystery();
        const st0 = shopOv.querySelector('.sh-pack .ks-stage');
        if (st0)
            show(st0, st0.dataset.type, st0.dataset.id);
        const li = shopOv.querySelector('[data-login]');
        if (li)
            li.onclick = async e => {
                e.preventDefault();
                await A.require();
                await A.refresh();
                renderShop();
            }
            ;
    }
    // ---------- 🎁 Kotak Misteri ----------
    // two boxes (js/mystery.js), RM 8.90 each; the server picks the prize. A box you just bought opens with a little show, and
    // the collection below lets you wear (or take off) the style prizes you own; deco prizes go into your bag in the game.
    const MY = MGC.MYSTERY;
    const myOwned = () => (server && me ? me.owned || [] : []);
    const boxCount = () => (me && me.boxes ? me.boxes.length : 0);
    const SEEN = 'mgc-box-seen'
      , seenList = () => {
        try {
            return JSON.parse(localStorage.getItem(SEEN) || '[]');
        } catch (e) {
            return [];
        }
    }
    ;
    const boxKey = b => b.at + '|' + b.prize;
    const unseenBoxes = () => (me && me.boxes ? me.boxes : []).filter(b => b.prize && MY && MY.info(b.prize) && !seenList().includes(boxKey(b)));
    const markSeen = b => {
        try {
            const l = seenList();
            l.push(boxKey(b));
            localStorage.setItem(SEEN, JSON.stringify(l.slice(-60)));
        } catch (e) {}
    }
    ;
    MODEL.mb = sku => {
        const it = MY.info(sku);
        if (!it)
            return new THREE.Group();
        if (it.kind === 'deco')
            return MGC.previewFurniture ? MGC.previewFurniture(it.id) : new THREE.Group();
        const app = Object.assign(myApp(), {
            [it.key]: it.id
        });
        delete app.uniform;
        if (MGC.specialOf && MGC.specialOf(app.traits))
            Object.assign(app, {
                traits: null
            });
        return MGC.makeCharacter(app).group;
    }
    ;
    VIEW.mb = {
        yaw: 0.35,
        pitch: 0.12,
        zoom: 1.3
    };
    // the collection's little pictures show the part that matters: the head for glasses, the legs for pants and shoes
    MODEL.mbt = sku => {
        const it = MY.info(sku);
        if (!it || it.kind === 'deco' || it.kind === 'costume')
            return MODEL.mb(sku);
        const app = Object.assign(myApp(), {
            [it.key]: it.id
        });
        delete app.uniform;
        if (MGC.specialOf && MGC.specialOf(app.traits))
            Object.assign(app, {
                traits: null
            });
        const m = MGC.makeCharacter(app)
          , g = new THREE.Group();
        m.group.updateMatrixWorld(true);
        const parts = it.kind === 'glasses' ? [m.head] : m.legs.map(l => l.parent && l.parent.isGroup && l.parent !== m.rig ? l.parent : l);
        for (const p of parts) {
            const wp = new THREE.Vector3();
            p.getWorldPosition(wp);
            const q = p.clone();
            q.position.copy(wp);
            g.add(q);
        }
        return g;
    }
    ;
    const wearing = it => !!(MGC.mystery && MGC.mystery.wearing(it.kind) === it.id);
    function mysteryHtml(items, enabled) {
        if (!MY)
            return '';
        const own = myOwned();
        const live = Date.now() < Date.parse(MY.ENDS);
        // 30 days only: after that the boxes can't be bought (the collection stays)
        const box = (key, art, blurb) => {
            const B = MY.BOXES[key]
              , c = items.find(x => x.sku === B.sku) || {
                price: B.price
            }
              , got = B.prizes.filter(p => own.includes(p)).length
              , all = got >= B.prizes.length;
            return `<article class="mb-box mb-${key}"><div class="mb-art"><span class="mb-gift">${art}</span><i></i><i></i><i></i></div><div class="mb-info"><small>🎁 KOTAK MISTERI</small><h3>${esc(B.name.split(' · ')[1] || B.name)}</h3><p>${blurb}</p><div class="mb-prog"><b style="width:${Math.round(got / B.prizes.length * 100)}%"></b></div><small class="mb-got">${got} / ${B.prizes.length} collected${all ? ' · complete! 🎉' : ''}</small>
        <button class="sh-buy" data-buy="${esc(B.sku)}" ${!enabled || all || !live ? 'disabled' : ''}>${all ? 'All collected ✓' : !live ? 'Event ended' : 'Buy · ' + fmt(c.price)}</button></div></article>`;
        }
        ;
        const tile = sku => {
            const it = MY.info(sku)
              , have = own.includes(sku)
              , on = have && it.kind !== 'deco' && wearing(it);
            return `<button class="mb-tile${have ? ' have' : ''}${on ? ' on' : ''}" data-mb="${esc(sku)}" ${have ? '' : 'disabled'}>${have ? `<img alt="" src="${thumbOf('mbt', sku)}">` : '<span class="mb-q">?</span>'}<small>${have ? esc(it.name) : esc(MY.KIND_NAME[it.kind])}</small>${on ? '<em>Pakai ✓</em>' : ''}</button>`;
        }
        ;
        const group = (title, list) => `<h3 class="sh-sub">${title}</h3><div class="mb-grid">${list.map(tile).join('')}</div>`;
        return `<div class="sh-hero mb-hero"><div><small>🎁 LIMITED · 30 DAYS ONLY · RM 8.90 SETIAP KOTAK</small><b>Kotak Misteri</b><span>Every box has one shiny prize inside, picked at random from the ones you don't have yet, so you never get the same one twice. Prizes are yours to keep after the event.</span></div>${live ? `<div class="ks-timer"><small>Ends in</small><b data-ends="${esc(MY.ENDS)}">${left(MY.ENDS)}</b></div>` : '<div class="ks-timer"><small>Event</small><b>Ended</b></div>'}</div>
      <div class="mb-boxes">${box('style', '👗', '10 costumes, 10 pants, 10 shoes or 10 glasses. Shiny, sparkly, and they shimmer as you move.')}${box('deco', '🏠', '10 shiny pieces for your house: a disco ball, a glowing aquarium, a gold throne and more.')}</div>
      <p class="sh-note">Tap a prize you own to wear it (or take it off). Deco prizes are in your 🎒 bag: place them at home with "Susun perabot".</p>
      ${MY.KINDS.map(k => group(`${{
            costume: '✨ Kostum',
            pants: '👖 Seluar',
            shoes: '👟 Kasut',
            glasses: '🕶️ Cermin mata'
        }[k]}`, MY.STYLE[k].map(it => MY.prizeSku(k, it.id)))).join('')}
      ${group('🏠 Deko rumah', MY.DECO.map(d => MY.prizeSku('deco', d.id)))}`;
    }
    function bindMystery() {
        shopOv.querySelectorAll('[data-mb]').forEach(b => b.onclick = () => {
            const it = MY.info(b.dataset.mb);
            if (!it || !myOwned().includes(it.sku))
                return;
            if (it.kind === 'deco') {
                if (MGC.mystery)
                    MGC.mystery.syncDeco();
                notice(`${it.emoji} ${it.name} is in your 🎒 bag. Place it at home with "Susun perabot".`);
                return;
            }
            if (!MGC.mystery) {
                notice('Open the game to wear it.');
                return;
            }
            const on = wearing(it);
            MGC.mystery.wear(it.kind, on ? 0 : it.id);
            renderShop();
        }
        );
    }
    // the opening: the box shakes and glows, bursts, and the prize appears in 3D
    let revealing = false;
    function revealNew() {
        const list = unseenBoxes();
        if (!list.length || revealing || !MY)
            return;
        const b = list[0]
          , it = MY.info(b.prize);
        markSeen(b);
        revealing = true;
        if (MGC.mystery) {
            MGC.mystery.syncDeco();
            MGC.mystery.syncStyle && MGC.mystery.syncStyle();
        }
        const ov = document.createElement('div');
        ov.className = 'acc-ov mb-reveal';
        ov.innerHTML = `<div class="mb-rcard"><div class="mb-rbox"><span>🎁</span></div><div class="mb-rprize" hidden><div class="ks-stage big mb-rstage"><img alt="" hidden></div><small>${esc(MY.KIND_NAME[it.kind])} · ✨ SHINY</small><b>${esc(it.name)}</b>
      <div class="mb-ract">${it.kind === 'deco' ? '<button class="sh-buy" data-ok>🎒 It\'s in your bag!</button>' : '<button class="sh-buy" data-wear>✨ Pakai sekarang</button><button class="sh-buy alt" data-ok>Later</button>'}</div></div></div>`;
        document.body.appendChild(ov);
        const done = () => {
            ov.remove();
            revealing = false;
            try {
                MGC.preview3d.stop();
            } catch (e) {}
            if (shopOv)
                renderShop();
            setTimeout(revealNew, 300);
        }
        ;
        setTimeout( () => {
            ov.querySelector('.mb-rbox').classList.add('pop');
            setTimeout( () => {
                ov.querySelector('.mb-rbox').hidden = true;
                const pz = ov.querySelector('.mb-rprize');
                pz.hidden = false;
                const st = ov.querySelector('.mb-rstage');
                try {
                    MGC.preview3d.mount(st, MODEL.mb(b.prize), it.kind === 'deco' ? {
                        yaw: 0.6,
                        pitch: 0.3,
                        zoom: 1.1
                    } : VIEW.mb);
                } catch (e) {
                    const im = st.querySelector('img');
                    im.src = thumbOf('mb', b.prize);
                    im.hidden = false;
                }
                if (window.hud && hud.toast)
                    hud.toast(`🎁 You got ${it.name}!`, 'good');
            }
            , 900);
        }
        , 1300);
        ov.querySelectorAll('[data-ok]').forEach(x => x.onclick = done);
        const w = ov.querySelector('[data-wear]');
        if (w)
            w.onclick = () => {
                if (MGC.mystery)
                    MGC.mystery.wear(it.kind, it.id);
                done();
            }
            ;
    }
    A.revealBoxes = revealNew;
    A.unseenBoxes = () => unseenBoxes().length;
    async function openShop(tab) {
        if (tab === 'chars' || tab === 'launch' || tab === 'pets' || tab === 'mystery')
            shopTab = tab;
        if (shopOv) {
            renderShop();
            return;
        }
        shopOv = document.createElement('div');
        shopOv.className = 'acc-ov sh-ov';
        shopOv.id = 'shop';
        shopOv.innerHTML = `<div class="sh-card-wrap" role="dialog" aria-label="Shop"><button class="sh-x" aria-label="Close">✕</button><div class="sh-body"><p class="sh-off">Loading…</p></div></div>`;
        document.body.appendChild(shopOv);
        const close = () => {
            clearInterval(tick);
            MGC.preview3d && MGC.preview3d.stop();
            liveStage = null;
            shopOv.remove();
            shopOv = null;
            if (A.onShopClose)
                A.onShopClose();
        }
        ;
        shopOv.querySelector('.sh-x').onclick = close;
        shopOv.addEventListener('click', e => {
            if (e.target === shopOv)
                close();
        }
        );
        addEventListener('keydown', function k(e) {
            if (!shopOv)
                return removeEventListener('keydown', k, true);
            if (e.code === 'Escape') {
                e.stopPropagation();
                close();
                removeEventListener('keydown', k, true);
            }
        }, true);
        await A.refresh();
        renderShop();
        tick = setInterval( () => {
            const t = shopOv && shopOv.querySelector('[data-ends]');
            if (t)
                t.textContent = left(t.dataset.ends);
        }
        , 1000);
    }
    // back from a shop payment: thank-you, then the new items show up once confirmed
    A.shopReturn = async () => {
        const q = new URLSearchParams(location.search)
          , st = q.get('shop')
          , sku = q.get('sku');
        if (!st)
            return;
        try {
            history.replaceState(null, '', location.pathname + location.hash);
        } catch (e) {}
        if (st !== 'ok') {
            notice('Payment cancelled. No money was taken.');
            return;
        }
        if (/^mbox_/.test(sku || '')) {
            const n0 = boxCount();
            for (let i = 0; i < 16 && !unseenBoxes().length; i++) {
                await new Promise(r => setTimeout(r, 2500));
                await A.refresh();
            }
            if (unseenBoxes().length)
                revealNew();
            else if (boxCount() <= n0)
                notice('Payment received. Your mystery box opens in a moment.');
            return;
        }
        for (let i = 0; i < 12 && sku && !A.owns(sku); i++) {
            await new Promise(r => setTimeout(r, 2500));
            await A.refresh();
        }
        notice(A.owns(sku) ? '✨ Terima kasih! Your purchase is unlocked.' : 'Payment received. Your item will unlock in a moment.');
    }
    ;
    if (server)
        A.ready = A.refresh();
    else
        A.ready = Promise.resolve(null);
}
)();
