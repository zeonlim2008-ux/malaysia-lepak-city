// Gamepad: left stick walks / drives, right stick looks around, A = action (E), B = jump / handbrake, X = attack / horn,
// Y = get in or out (F), bumpers = run, Start = phone, Back = quests, D-pad up = map guide, D-pad down = meme wheel.
(function () {
  const MGC = (window.MGC = window.MGC || {});
  MGC.setupGamepad = function (keys, pressKey) {
    const st = { x: 0, y: 0, cx: 0, cy: 0, active: false, name: '' };
    if (!navigator.getGamepads) return st;
    const held = {};   // button index -> key code held while pressed
    const HOLD = { 4: 'ShiftLeft', 5: 'ShiftLeft', 1: 'Space', 7: 'ShiftLeft' };
    const TAP = { 0: 'KeyE', 2: 'KeyX', 3: 'KeyF', 9: 'KeyO', 8: 'KeyJ', 12: 'KeyM_map', 13: 'KeyC', 14: 'KeyY', 15: 'KeyI' };
    const was = {};
    const dz = (v, d = 0.18) => Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d);
    // Some devices show up as a "gamepad" with an axis resting far off centre (a racing pedal or throttle at -1, some RGB
    // keyboards and drawing tablets), which walked the character forward on its own. Each axis's resting value is noted when
    // the pad appears; an axis that rests off centre counts only once it moves well away from that rest.
    const rest = {};
    const axis = (gp, i, d) => { const v = gp.axes[i] || 0, key = gp.index + ':' + i; if (!(key in rest)) rest[key] = { v, live: Math.abs(v) < 0.5 };
      const r = rest[key]; if (!r.live && Math.abs(v - r.v) > 0.35) r.live = true; return r.live ? dz(v, d) : 0; };
    addEventListener('gamepadconnected', e => { st.name = ((e.gamepad && e.gamepad.id) || 'Gamepad').replace(/\(.*$/, '').trim().slice(0, 40); st.active = true; if (MGC.toast) MGC.toast(`🎮 ${st.name || 'Gamepad'} connected`); });
    addEventListener('gamepaddisconnected', () => { st.active = false; st.x = st.y = st.cx = st.cy = 0; for (const b in held) { keys[held[b]] = false; delete held[b]; } });
    st.poll = () => {
      const on = MGC.settings ? MGC.settings.gamepad !== false : true;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      let gp = null; for (const p of pads) if (p && p.connected) { gp = p; break; }
      if (!gp || !on) { if (st.x || st.y || st.cx || st.cy) st.x = st.y = st.cx = st.cy = 0; for (const b in held) { keys[held[b]] = false; delete held[b]; } return; }
      st.active = true;
      st.x = axis(gp, 0); st.y = -axis(gp, 1);
      st.cx = axis(gp, 2, 0.2); st.cy = axis(gp, 3, 0.2);
      // d-pad / left stick also drive the menus? keep it to the game: buttons
      gp.buttons.forEach((b, i) => {
        const down = b.pressed || b.value > 0.5;
        if (HOLD[i]) { if (down && !held[i]) { held[i] = HOLD[i]; keys[HOLD[i]] = true; } else if (!down && held[i]) { keys[held[i]] = false; delete held[i]; } }
        if (TAP[i]) { if (down && !was[i]) { const k = TAP[i]; if (k === 'KeyM_map') { const mm = document.getElementById('minimap'); if (mm) mm.click(); } else pressKey(k); } was[i] = down; }
      });
      // triggers: right trigger = run / accelerate boost, left trigger = brake (S)
      const rt = gp.buttons[7] && gp.buttons[7].value > 0.3, lt = gp.buttons[6] && gp.buttons[6].value > 0.3;
      keys.ShiftRight = !!rt; if (lt) st.y = Math.min(st.y, -0.8);
    };
    return st;
  };
})();
