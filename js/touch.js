// Touch controls: left virtual joystick, right hold-buttons (Jump/Brake, Run), camera drag on the rest of the screen.
(function () {
  const MGC = (window.MGC = window.MGC || {});
  MGC.isTouch = matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0);

  // ---- phones: full screen where the browser allows it (hides the address bar); portrait and landscape both play ----
  MGC.landscape = (function () {
    if (!MGC.isTouch) return null;
    const ios = /iPhone|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1 && !/iPad/.test(navigator.userAgent) && screen.width < 700);
    const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true;
    // a text box (character name, chat, pet name, login…): iPad Safari won't type in full screen, so never go full screen
    // from a tap on one or while one is focused, and leave full screen when one gets focus (the next tap elsewhere goes back)
    const editable = el => !!el && el.nodeType === 1 && (el.isContentEditable || el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(button|submit|reset|checkbox|radio|range|color|file|image)$/i.test(el.type || '')));
    const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);   // iPadOS says it's a Mac
    const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
    // iPad / iPhone: full screen only from the "Jom main" tap, never again from every tap. iPad Chrome (and other iOS browsers)
    // drop out of full screen straight away, so asking again on each joystick release made the screen jump in and out
    // non-stop. Any browser that keeps dropping out within a few seconds gets left alone for the rest of the visit.
    const iosOther = /CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(navigator.userAgent);
    let fsAt = 0, flaps = 0, fsGaveUp = false;
    const onFsChange = () => { if (fsOn()) fsAt = performance.now(); else if (fsAt && performance.now() - fsAt < 3000 && ++flaps >= 2) fsGaveUp = true; };
    document.addEventListener('fullscreenchange', onFsChange); document.addEventListener('webkitfullscreenchange', onFsChange);
    const go = e => {
      if (fsGaveUp || (apple && (iosOther || e))) return;   // (e: a tap; the Jom main button calls go() itself)
      if (editable(e && e.target) || editable(document.activeElement)) return;
      const de = document.documentElement, rq = de.requestFullscreen || de.webkitRequestFullscreen;
      if (!standalone && rq && !fsOn()) {
        try { const r = rq.call(de, { navigationUI: 'hide' }); if (r && r.catch) r.catch(() => {}); } catch (e) {}
      }
    };
    const boot = () => {
      document.body.classList.add('touch');
      setTimeout(() => MGC.translateAll && MGC.translateAll(), 0);   // re-run the text pass so keyboard hints drop off
      // every tap tries again: browsers only allow full screen from a user gesture (and drop it after an app switch)
      addEventListener('pointerup', go, { passive: true });
      addEventListener('focusin', e => {
        if (!apple || !editable(e.target) || !fsOn()) return;   // Android types fine in full screen
        const ex = document.exitFullscreen || document.webkitExitFullscreen;
        try { const r = ex && ex.call(document); if (r && r.catch) r.catch(() => {}); } catch (err) {}
      });
      addEventListener('orientationchange', () => setTimeout(() => scrollTo(0, 0), 300));
      // iPhone Safari has no full-screen API: Add to Home Screen is the only way to lose the address bar
      if (ios && !standalone) {
        let seen = false; try { seen = localStorage.getItem('mgc_a2hs') === '1'; } catch (e) {}
        if (!seen) {
          const tip = document.createElement('div'); tip.id = 'a2hsTip';
          tip.innerHTML = '<b>Full screen on iPhone</b><span>Tap <i>Share ⬆︎</i> then <i>Add to Home Screen</i>, and open the game from its icon: no address bar, more room to play.</span><button>OK</button>';
          tip.querySelector('button').onclick = () => { tip.remove(); try { localStorage.setItem('mgc_a2hs', '1'); } catch (e) {} };
          setTimeout(() => { document.body.appendChild(tip); setTimeout(() => tip.isConnected && tip.querySelector('button').click(), 15000); }, 2500);
        }
      }
    };
    if (document.body) boot(); else addEventListener('DOMContentLoaded', boot);
    return { go, ios, standalone, editable, fsState: () => ({ flaps, gaveUp: fsGaveUp, apple, iosOther }) };
  })();

  // Phone joystick → car / motor controls. One stick does gas, brake and steering, so:
  //  · pushing sideways (or diagonally) keeps the gas on: you steer without slowing to a crawl (it used to cut the gas)
  //  · cruise speed: a full push holds about 50 km/h in town (80 km/h on the coast roads), so the car stays easy to place;
  //    hold 🏃 for full speed (opt.boost)
  //  · corners: a hard sideways push eases off and brakes a little down to a turning speed (~25 km/h at full lock), and the
  //    wheel turns less the faster you go, so junctions no longer spin you round (oversteer)
  //  · steering is gentle near the centre and full at the edge
  //  · pulling back brakes; it only goes into reverse after a short hold once you've stopped (a hard pull to turn used to reverse)
  // opt: { coast: on the coast ring road, boost: 🏃 held }
  MGC.TOUCH_CRUISE = { town: 50 / 3.6, coast: 80 / 3.6, corner: 25 / 3.6 };
  MGC.touchDrive = function (x, y, speed, dt, st, opt) {
    const o = opt || {}, C = MGC.TOUCH_CRUISE;
    const mag = Math.min(1, Math.hypot(x, y));
    if (mag < 0.12) { st.revT = 0; return { thr: 0, steer: 0 }; }
    const ax = Math.min(1, Math.abs(x)), curve = 0.25 * ax + 0.75 * ax * ax;
    const v = Math.abs(speed), calm = 1 - Math.min(0.45, Math.max(0, v - 6) * 0.035);   // from ~22 km/h, down to 55% from ~68 km/h
    const steer = Math.sign(x) * curve * calm;
    let thr;
    if (y > -0.35) {
      thr = speed < -0.5 ? Math.max(0, y) : Math.max(y, 0.75 * mag); st.revT = 0;   // (reversing: a sideways push doesn't slam the gas)
      if (speed >= 0 && !o.boost) {
        const cruise = o.coast ? C.coast : C.town;
        const turnAt = cruise + (C.corner - cruise) * Math.min(1, Math.max(0, (ax - 0.35) / 0.55));   // the harder the turn, the slower
        if (speed > turnAt + 0.3) thr = ax > 0.35 ? -Math.min(0.45, (speed - turnAt) * 0.12) : 0;   // too fast for the turn: brake gently / coast
        else if (speed > turnAt * 0.8) thr *= Math.max(0, (turnAt - speed) / (turnAt * 0.2));     // ease off the gas near the cruise speed
      }
    }
    else if (speed > 0.5) { thr = y; st.revT = 0; }   // brake
    else { st.revT = (st.revT || 0) + dt; thr = st.revT > 0.35 ? y : 0; }   // stopped: hold back a moment to reverse
    return { thr: Math.max(-1, Math.min(1, thr)), steer: Math.max(-1, Math.min(1, steer)) };
  };

  MGC.setupTouch = function (keys, press) {
    const state = { x: 0, y: 0, active: MGC.isTouch };
    if (!MGC.isTouch) return state;
    document.body.classList.add('touch');
    const root = document.createElement('div');
    root.id = 'touch';
    root.innerHTML = `
      <div class="stick" id="stick" aria-label="Joystick"><div class="knob" id="knob"></div></div>
      <div class="tbtns">
        <button class="tb atk" data-tap="KeyX" aria-label="Attack">👊</button>
        <button class="tb run" data-hold="ShiftLeft" aria-label="Run">🏃</button>
        <button class="tb jump" data-hold="Space" aria-label="Jump or handbrake">⤒</button>
      </div>
      <div class="dsteer" aria-label="Steering"><button class="db" data-d="L" aria-label="Left">◀</button><button class="db" data-d="R" aria-label="Right">▶</button></div>
      <div class="dpedal" aria-label="Pedals"><button class="db rev" data-d="B" aria-label="Brake and reverse">▼</button><button class="db gas" data-d="F" aria-label="Gas">▲</button></div>`;
    document.body.appendChild(root);
    // iOS Safari ignores user-scalable=no: double-tap zoom is stopped by touch-action in the CSS (rapid taps on buttons still count),
    // and pinch zoom on the page itself is blocked here
    { for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
      document.addEventListener('dblclick', e => e.preventDefault(), { passive: false }); }
    // 🚗 the drive buttons (◀ ▶ ▼ ▲) and the other thumb controls: iOS still zooms on two quick taps (tapping gas twice, or ◀ then ▶),
    // and on a tap in the gap between two buttons, whatever touch-action says. A touchstart that is cancelled can't start a zoom; the
    // buttons work on pointer events, which still fire. (The whole pad counts, gaps included.)
    { const noZoom = e => { if (e.cancelable) e.preventDefault(); };
      root.querySelectorAll('.dsteer, .dpedal, .tbtns, .tb, #stick').forEach(el => { el.addEventListener('touchstart', noZoom, { passive: false }); el.addEventListener('touchend', noZoom, { passive: false }); }); }
    const stick = root.querySelector('#stick'), knob = root.querySelector('#knob');
    let pid = null, cx = 0, cy = 0;
    const R = 46;
    const move = e => {
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const d = Math.hypot(dx, dy); if (d > R) { dx = dx / d * R; dy = dy / d * R; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      state.x = dx / R; state.y = -dy / R;
      // small dead zone
      if (Math.abs(state.x) < 0.12) state.x = 0; if (Math.abs(state.y) < 0.12) state.y = 0;
    };
    const begin = e => {
      e.preventDefault(); MGC.audio && MGC.audio.unlock();
      pid = e.pointerId; try { stick.setPointerCapture(pid); } catch (er) { }   // (capture can fail: the page-wide lift / cancel below still lets go)
      const r = stick.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      move(e);
    };
    stick.addEventListener('pointerdown', begin);
    // fixed joystick: it stays in its corner (it used to jump to wherever your thumb landed on the left side, which ate
    // the screen and the pinch-zoom). A touch just around the pad still grabs it, so it's easy to hit without looking.
    const floating = false;
    document.addEventListener('pointerdown', e => {
      if (pid !== null || e.pointerType === 'mouse') return;
      const tgt = e.target; if (!(tgt && tgt.tagName === 'CANVAS' && tgt.parentElement && tgt.parentElement.id === 'game')) return;
      if (document.body.classList.contains('arranging') || document.body.classList.contains('photo')) return;
      const r = stick.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      if (Math.hypot(dx, dy) > r.width * 0.8) return;   // anywhere else: camera drag / pinch zoom
      e.stopPropagation(); begin(e);
    }, true);
    const endFloat = () => { };
    stick.addEventListener('pointermove', e => { if (e.pointerId === pid) move(e); });
    MGC._stickDbg = () => ({ pid, floating, sx: state.x, sy: state.y });
    const end = e => { if (e && e.pointerId !== pid) return; pid = null; state.x = state.y = 0; knob.style.transform = ''; setTimeout(endFloat, 120); };
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
    // "The character walks forward on its own": a thumb that started just beside the pad (on the game canvas) or was
    // interrupted (a notification swipe, the phone menu, a popup) could lift without the pad ever hearing it, leaving the stick
    // held. Now the lift is caught anywhere on the page, a lost capture lets go, no fingers on the glass means no stick, and
    // the stick is let go whenever the page loses focus or is hidden.
    const release = () => { if (pid !== null) end(null); };
    stick.addEventListener('lostpointercapture', e => { if (e.pointerId === pid) end(e); });
    document.addEventListener('pointerup', e => { if (e.pointerId === pid) end(e); }, true);
    document.addEventListener('pointercancel', e => { if (e.pointerId === pid) end(e); }, true);
    const noFingers = e => { if (!e.touches || e.touches.length === 0) release(); };
    document.addEventListener('touchend', noFingers, true); document.addEventListener('touchcancel', noFingers, true);
    addEventListener('blur', release); addEventListener('pagehide', release);
    document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
    state.release = release;

    // driving a car or riding a kapchai: 4 buttons instead of the joystick: ◀ ▶ (left thumb) and ▼ brake / reverse, ▲ gas
    // (right thumb). They feed the same shaping as the stick (MGC.touchDrive: a town cruise speed, slowing for corners, and
    // ▼ brakes first, then reverses after a short hold). Steering eases in over a quarter second so a tap is a nudge.
    // Walking goes back to the joystick.
    const held = { L: false, R: false, F: false, B: false };
    let drive = false, steer = 0, steerT = 0;
    const dbtns = root.querySelectorAll('[data-d]');
    const dOff = b => { held[b.dataset.d] = false; b.classList.remove('on'); };
    dbtns.forEach(b => {
      b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (er) { } held[b.dataset.d] = true; b.classList.add('on'); MGC.audio && MGC.audio.unlock(); });
      b.addEventListener('pointerup', () => dOff(b)); b.addEventListener('pointercancel', () => dOff(b)); b.addEventListener('lostpointercapture', () => dOff(b));
    });
    const dAll = () => dbtns.forEach(dOff);
    document.addEventListener('touchend', e => { if (!e.touches || e.touches.length === 0) dAll(); }, true);
    addEventListener('blur', dAll); document.addEventListener('visibilitychange', () => { if (document.hidden) dAll(); });
    const dTick = () => {
      const now = performance.now(), dt = Math.min(0.1, (now - (steerT || now)) / 1000); steerT = now;
      if (!drive) return;
      const want = (held.R ? 1 : 0) - (held.L ? 1 : 0);
      steer = want ? Math.max(-1, Math.min(1, steer + Math.sign(want - steer) * Math.min(Math.abs(want - steer), dt * 4))) : (Math.abs(steer) < dt * 8 ? 0 : steer - Math.sign(steer) * dt * 8);
      state.x = steer * 0.9; state.y = held.F && !held.B ? 1 : held.B ? -1 : 0;
    };
    setInterval(dTick, 16);
    state.setDrive = on => {
      on = !!on; if (on === drive) return; drive = on;
      release(); dAll(); steer = 0; state.x = state.y = 0;
      document.body.classList.toggle('drive-btns', on);
    };
    state.driveHeld = () => Object.assign({}, held);
    root.querySelectorAll('[data-hold]').forEach(b => {
      const code = b.dataset.hold;
      const on = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); keys[code] = true; b.classList.add('on'); MGC.audio && MGC.audio.unlock(); };
      const off = () => { keys[code] = false; b.classList.remove('on'); };
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
      document.addEventListener('touchend', e => { if (!e.touches || e.touches.length === 0) off(); }, true);   // (same for 🏃 / ⤒: no finger, no hold)
    });
    root.querySelectorAll('[data-tap]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); if (press) press(b.dataset.tap); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 150); }));
    // stop iOS double-tap zoom / long-press menus on controls
    root.addEventListener('contextmenu', e => e.preventDefault());
    return state;
  };
})();

// ---------- Phone keyboard: keep the box you're typing in (chat, login email / password, suggestions…) above the keyboard ----------
(function () {
  const vv = window.visualViewport; if (!vv) return;
  const R = document.documentElement;
  const isText = e => !!e && (e.tagName === 'TEXTAREA' || (e.tagName === 'INPUT' && !/^(range|checkbox|radio|button|submit|color|file|hidden)$/i.test(e.type || '')));
  let shifted = null;
  function upd() {
    const el = document.activeElement, kb = Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)), on = kb > 60 && isText(el);
    R.style.setProperty('--kb', (on ? kb : 0) + 'px'); R.style.setProperty('--vvh', Math.round(vv.height) + 'px');
    if (document.body) document.body.classList.toggle('kb-open', on);
    if (shifted) { shifted.style.translate = ''; shifted = null; }
    if (!on) return;
    // still covered (a box anchored somewhere the CSS rule doesn't reach)? lift its fixed container by just the overlap
    const r = el.getBoundingClientRect(), bottom = vv.offsetTop + vv.height - 10;
    if (r.bottom <= bottom) return;
    let h = el; while (h && h !== document.body && getComputedStyle(h).position !== 'fixed') h = h.parentElement;
    if (!h || h === document.body) { el.scrollIntoView({ block: 'center' }); return; }
    if (getComputedStyle(h).overflowY === 'auto' && h.scrollHeight > h.clientHeight) { el.scrollIntoView({ block: 'center' }); if (el.getBoundingClientRect().bottom <= bottom) return; }
    h.style.translate = `0 ${-Math.min(r.bottom - bottom, Math.max(0, r.top - vv.offsetTop - 10))}px`; shifted = h;
  }
  vv.addEventListener('resize', upd); vv.addEventListener('scroll', upd);
  addEventListener('focusin', () => [60, 350, 700].forEach(t => setTimeout(upd, t)));   // the keyboard slides in over ~0.3 s
  addEventListener('focusout', () => setTimeout(() => { upd(); if (!isText(document.activeElement) && (scrollY || vv.offsetTop)) scrollTo(0, 0); }, 80));   // iOS leaves the page panned up after the keyboard goes
  (window.MGC = window.MGC || {}).kbUpdate = upd;
})();
