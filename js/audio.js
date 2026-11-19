// Tiny WebAudio synth: engine that follows RPM (exhaust type changes the tone) + simple sound effects.
(function () {
  const MGC = (window.MGC = window.MGC || {});
  let ctx = null, master = null, muted = false, sfxBus = null, ambBus = null, musBus = null;
  // volume settings (0..1 each), kept between sessions
  const VOL = { sfx: 1, amb: 1, music: 1 }; try { Object.assign(VOL, JSON.parse(localStorage.getItem('mgc-vol') || '{}')); } catch (e) {}
  let eng = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = VOL.sfx; sfxBus.connect(master);
    ambBus = ctx.createGain(); ambBus.gain.value = VOL.amb; ambBus.connect(master);
    musBus = ctx.createGain(); musBus.gain.value = VOL.music; musBus.connect(master);
    return ctx;
  }
  let noiseBuf = null;   // one shared half-second of noise (every slap used to allocate its own)
  function noiseBuffer() {
    if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
    const b = (noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate)), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  const EXHAUST = {
    stock: { cutoff: 700, gain: 0.05, drive: 0, sub: 0.6 },
    sport: { cutoff: 1300, gain: 0.07, drive: 20, sub: 0.8 },
    bising: { cutoff: 2200, gain: 0.1, drive: 60, sub: 1.0, crackle: true },
    // the Kilat Saetta V8: deeper and heavier (lower pitch, more growl), with crackles on lift-off
    v8: { cutoff: 1100, gain: 0.13, drive: 85, sub: 1.5, crackle: true, mul: 0.62 },
  };
  function shaper(amount) {
    const n = 1024, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = amount ? ((1 + amount) * x) / (1 + amount * Math.abs(x)) : x; }
    return c;
  }

  // the game in the background (another app, screen locked, another tab): the whole sound engine sleeps, and wakes when you come back
  let bgSuspended = false;
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) { if (ctx.state === 'running' && ctx.suspend) { bgSuspended = true; ctx.suspend().catch(() => {}); } }
    else if (bgSuspended && ctx.resume) { bgSuspended = false; ctx.resume().catch(() => {}); }
  });
  // ---- keeping the city from getting noisy ----
  // A street fight, two ambulances and a police escort used to stack dozens of the same one-shot on top of each other,
  // at full volume from anywhere on the map. Each sound kind now has a minimum gap and a cap on how many play at once.
  const LIM = {};
  function allow(key, gap, max, dur) {
    if (!ctx) return true;
    const now = ctx.currentTime, l = LIM[key] || (LIM[key] = { last: -1e9, ends: [] });
    l.ends = l.ends.filter(e => e > now);
    if (now - l.last < gap || l.ends.length >= max) return false;
    l.last = now; l.ends.push(now + dur); return true;
  }
  // where a sound out in the world is, for you: { vol, pan }, or null when it is too far to hear (or you're indoors and it's out on the street)
  // x == null: your own sound, full volume
  function place(x, z, maxD, ref) {
    if (x === null || x === undefined) return { vol: 1, pan: 0, d: 0 };
    if (!amb || !amb.L || amb.inside) return null;
    const sp = spatial(amb.L, x, z, ref); if (!(sp.d <= maxD)) return null;
    return { vol: sp.vol * (1 - sp.d / maxD), pan: sp.pan, d: sp.d };
  }
  function panned(node, pan) { if (!pan || !ctx.createStereoPanner) { node.connect(sfxBus); return; } const p = ctx.createStereoPanner(); p.pan.value = pan; node.connect(p); p.connect(sfxBus); }
  const A = (MGC.audio = {
    // must be called from a user gesture (keydown/click) once
    unlock() {
      const c = ensure(); if (c && c.state !== 'running' && c.resume) c.resume().catch(() => {});   // iOS also has an 'interrupted' state after a call / app switch
      // iPhone: play through the silent switch like a game, not like a ringtone
      try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
      if (c && !amb) A.ambStart();
    },
    get muted() { return muted; },
    toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.7; return muted; },
    get volumes() { return Object.assign({}, VOL); },
    setVolume(k, v) { if (!(k in VOL)) return; VOL[k] = Math.max(0, Math.min(1, +v || 0)); const b = { sfx: sfxBus, amb: ambBus, music: musBus }[k]; if (b) b.gain.setTargetAtTime(VOL[k], ctx.currentTime, 0.05); try { localStorage.setItem('mgc-vol', JSON.stringify(VOL)); } catch (e) {} },
    engineStart(type = 'stock', kind = 'car') {
      if (!ensure()) return;
      if (eng) A.engineStop();
      const ex = EXHAUST[type] || EXHAUST.stock;
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
      o1.type = 'sawtooth'; o2.type = 'square';
      const ws = ctx.createWaveShaper(); ws.curve = shaper(ex.drive);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = ex.cutoff; lp.Q.value = 2;
      const g = ctx.createGain(); g.gain.value = 0;
      const g2 = ctx.createGain(); g2.gain.value = ex.sub;
      o1.connect(ws); o2.connect(g2); g2.connect(ws); ws.connect(lp); lp.connect(g); g.connect(sfxBus);
      o1.start(); o2.start();
      eng = { o1, o2, g, lp, ex, lastThr: 0, mul: kind === 'bike' ? 1.7 : (ex.mul || 1), bike: kind === 'bike' };
      if (ex.mul) { lp.Q.value = 3.5; const o3 = ctx.createOscillator(); o3.type = 'sawtooth'; const g3 = ctx.createGain(); g3.gain.value = 0.55; o3.connect(g3); g3.connect(ws); o3.start(); eng.o3 = o3; }   // a third, lower voice: the V8 rumble
      if (eng.bike) { o2.type = 'sawtooth'; lp.Q.value = 4; }
      g.gain.setTargetAtTime(ex.gain, ctx.currentTime, 0.2);
    },
    engineSet(rpm, throttle) {
      if (!eng) return;
      const f = (28 + (rpm / 6500) * 110) * eng.mul;
      const t = ctx.currentTime;
      eng.o1.frequency.setTargetAtTime(f, t, 0.05);
      eng.o2.frequency.setTargetAtTime(f * 0.5, t, 0.05);
      if (eng.o3) eng.o3.frequency.setTargetAtTime(f * 0.25 * (1 + 0.04 * Math.sin(t * 31)), t, 0.05);   // lumpy low beat
      eng.lp.frequency.setTargetAtTime(eng.ex.cutoff * (eng.bike ? 1.6 : 1) * (0.6 + 0.6 * Math.max(0, throttle)), t, 0.08);
      eng.g.gain.setTargetAtTime(eng.ex.gain * (0.55 + 0.45 * Math.max(0, throttle)), t, 0.08);
      // "pop pop" on lift-off for a loud exhaust
      if (eng.ex.crackle && eng.lastThr > 0.5 && throttle <= 0 && rpm > 3000) { A.pop(); setTimeout(A.pop, 90); setTimeout(A.pop, 220); }
      eng.lastThr = throttle;
    },
    engineStop() {
      if (!eng) return;
      const e = eng; eng = null;
      e.g.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
      setTimeout(() => { try { e.o1.stop(); e.o2.stop(); if (e.o3) e.o3.stop(); } catch (_) { } }, 500);
    },
    pop() { A.noise(0.05, 900, 0.25); },
    // Electronic police siren (the PDRM patrol-car style): a slow "wail" sweep when the car is far,
    // a fast "yelp" when it is close, and a frantic "hyper-yelp" right on top of you. Sweeps run ~650 -> 1500 Hz.
    sirenStart() {
      if (!ensure() || A._siren) return;
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), lg2 = ctx.createGain();
      const ws = ctx.createWaveShaper(); ws.curve = shaper(8);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = 0.8;
      const g = ctx.createGain(); g.gain.value = 0;
      o.type = 'square'; o2.type = 'sawtooth'; o.frequency.value = 1050; o2.frequency.value = 1050;
      lfo.type = 'triangle'; lfo.frequency.value = 0.22; lg.gain.value = 420; lg2.gain.value = 420;
      lfo.connect(lg); lg.connect(o.frequency); lfo.connect(lg2); lg2.connect(o2.frequency);
      const mix = ctx.createGain(); mix.gain.value = 0.5;
      o.connect(mix); o2.connect(mix); mix.connect(ws); ws.connect(bp); bp.connect(g); g.connect(sfxBus);
      o.start(); o2.start(); lfo.start();
      g.gain.setTargetAtTime(0.04, ctx.currentTime, 0.3);
      A._siren = { o, o2, lfo, g, mode: 'wail' };
    },
    // d: distance to the nearest police car
    sirenSet(d) {
      const s = A._siren; if (!s) return;
      const mode = d < 9 ? 'hyper' : d < 28 ? 'yelp' : 'wail';
      const t = ctx.currentTime;
      if (mode !== s.mode) { s.mode = mode; s.lfo.type = mode === 'wail' ? 'triangle' : 'sawtooth'; s.lfo.frequency.setTargetAtTime(mode === 'wail' ? 0.22 : mode === 'yelp' ? 3.4 : 8, t, 0.05); }
      s.g.gain.setTargetAtTime(0.06 / (1 + Math.max(0, d - 6) / 25) * (amb && amb.inside ? 0.25 : 1), t, 0.2);   // muffled through the walls when you're inside
    },
    sirenStop() {
      const s = A._siren; if (!s) return; A._siren = null;
      s.g.gain.setTargetAtTime(0, ctx.currentTime, 0.25); setTimeout(() => { try { s.o.stop(); s.o2.stop(); s.lfo.stop(); } catch (_) { } }, 800);
    },
    noise(dur = 0.2, freq = 400, vol = 0.3, pan = 0) {
      if (!ensure() || !allow('noise', 0, 10, dur + 0.2)) return;   // never more than 10 noise bursts at once
      const s = ctx.createBufferSource(); s.buffer = noiseBuffer();
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
      const g = ctx.createGain(); g.gain.value = vol; g.gain.setTargetAtTime(0, ctx.currentTime + dur * 0.3, dur * 0.3);
      s.connect(f); f.connect(g); panned(g, pan); s.start(); s.stop(ctx.currentTime + dur + 0.2);
    },
    tone(freq, dur = 0.12, type = 'triangle', vol = 0.18, when = 0) {
      if (!ensure() || !allow('tone', 0, 18, when + dur + 0.05)) return;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      const t = ctx.currentTime + when;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + dur + 0.05);
    },
    // two-stroke kapchai revving past (mat rempit): a buzzy sawtooth that climbs and drops
    rev(vol = 0.12, when = 0) {
      if (!ensure()) return;
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + when;
      o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 1400;
      o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.45); o.frequency.exponentialRampToValueAtTime(180, t + 0.9);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 1);
      o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 1.05);
    },
    coin() { A.tone(988, 0.08, 'square', 0.08); A.tone(1319, 0.18, 'square', 0.08, 0.08); },
    success() { [523, 659, 784, 1047].forEach((f, i) => A.tone(f, 0.18, 'triangle', 0.16, i * 0.09)); },
    fail() { [392, 330, 262].forEach((f, i) => A.tone(f, 0.22, 'sawtooth', 0.08, i * 0.12)); },
    crash() { if (allow('crash', 0.09, 2, 0.4)) A.noise(0.35, 300, 0.5); },
    honk(long) { A.hornAt(null, null, long); },
    // a hit / door slam. x, z: where it happened (someone else's fight): quieter with distance, silent past 28 m.
    // At most 3 at once, 70 ms apart, so a brawl is a few smacks instead of a wall of noise.
    slap(x, z) { const p = place(x, z, 28, 7); if (!p || p.vol < 0.02 || !allow('slap', 0.07, 3, 0.15)) return; A.noise(0.08, 2500, 0.3 * Math.min(1, p.vol), p.pan); },
    // the hi-lo of an ambulance / police escort: from where the vehicle is, silent past 75 m, and only one beep at a time
    // however many are about (and softer while a patrol car's own siren is already wailing at you)
    sirenBeep(x, z, hi, kind) {
      if (!ensure()) return false; const p = place(x, z, 75, 24); if (!p || p.vol < 0.01) return false;
      const amb2 = kind === 'amb'; if (!allow('sirenBeep', amb2 ? 0.5 : 0.36, 1, amb2 ? 0.5 : 0.38)) return false;
      const vol = (amb2 ? 0.045 : 0.025) * Math.min(1, p.vol * 1.4) * (A._siren ? 0.4 : 1);
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime, dur = amb2 ? 0.5 : 0.38;
      o.type = amb2 ? 'sine' : 'square'; o.frequency.value = amb2 ? (hi ? 960 : 770) : (hi ? 1050 : 680);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); panned(g, p.pan); o.start(t); o.stop(t + dur + 0.05); return true;
    },
    debugLimits: () => Object.fromEntries(Object.entries(LIM).map(([k, l]) => [k, ctx ? l.ends.filter(e => e > ctx.currentTime).length : 0])),
    click() { A.tone(660, 0.05, 'square', 0.05); },
  });

  // ======================================================================
  // Soundscape: wind + gusts, leaves rustling near trees, fountain & lake water, sea waves at the coast,
  // city hum, birds, positional traffic engines and horns, footsteps, Animal Crossing-style NPC babble,
  // and interior beds (mamak chatter, gym beat, fast-food fryer, lokap drips). Everything goes through `master`, so M mutes it.
  // ======================================================================
  let amb = null;
  function loopNoise(color = 'white', secs = 3) {
    const n = Math.floor(ctx.sampleRate * secs), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (color === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else if (color === 'pink') { b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.95 * b2 + w * 0.048056; d[i] = (b0 + b1 + b2 + w * 0.05) * 2.2; }
      else d[i] = w;
    }
    // crossfade the loop seam
    const f = Math.floor(ctx.sampleRate * 0.05);
    for (let i = 0; i < f; i++) { const k = i / f; d[n - f + i] = d[n - f + i] * (1 - k) + d[i] * k; }
    return b;
  }
  // a looping filtered-noise layer with its own gain and stereo pan
  // The noise only plays while it can be heard: at zero volume for a couple of seconds the source is stopped, and a new one
  // starts the moment it's turned up again (the fountain, sea, market chatter… used to run all the time at volume 0 — about
  // fifteen filtered noise loops working the phone's audio thread for nothing)
  function layer(color, type, freq, q = 0.7, dest) {
    const buf = loopNoise(color, 2 + Math.random() * 2);
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    f.connect(g); if (pan) { g.connect(pan); pan.connect(dest || amb.bus); } else g.connect(dest || amb.bus);
    let src = null, offT = 0;
    const on = () => { if (src) return; src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(f); src.start(0, Math.random() * 2); };
    const off = () => { if (!src) return; try { src.stop(); src.disconnect(); } catch (e) { } src = null; };
    return { get src() { return src; }, get playing() { return !!src; }, f, g, pan,
      set(v, tc = 0.25) {
        g.gain.setTargetAtTime(v, ctx.currentTime, tc);
        if (v > 0.0005) { on(); if (offT) { clearTimeout(offT); offT = 0; } }
        else if (src && !offT) offT = setTimeout(() => { offT = 0; off(); }, Math.max(2000, tc * 8000));   // after the fade-out
      },
      panTo(p) { if (pan) pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, p)), ctx.currentTime, 0.1); } };
  }
  function engineVoice() {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(); o.type = 'sawtooth'; o2.type = 'triangle';
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = 1.5;
    const g = ctx.createGain(); g.gain.value = 0;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    o.connect(lp); o2.connect(lp); lp.connect(g); if (pan) { g.connect(pan); pan.connect(amb.bus); } else g.connect(amb.bus);
    o.start(); o2.start();
    return { o, o2, lp, g, pan };
  }
  // pan/attenuation of a world point for the listener (x,z,yaw = camera facing)
  function spatial(L, x, z, ref = 6) {
    const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz);
    const rx = Math.cos(L.yaw) * dx - Math.sin(L.yaw) * dz; // camera-right component
    return { d, vol: 1 / (1 + (d / ref) * (d / ref)), pan: d > 0.5 ? Math.max(-0.9, Math.min(0.9, rx / Math.max(d, 1))) : 0 };
  }
  function chirp(when, f0, f1, dur, vol, pan = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(f0, when); o.frequency.exponentialRampToValueAtTime(f1, when + dur);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + 0.01); g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    o.connect(g); if (p) { p.pan.value = pan; g.connect(p); p.connect(amb.bus); } else g.connect(amb.bus);
    o.start(when); o.stop(when + dur + 0.05);
  }
  function blip(when, freq, dur, vol, type = 'square', pan = 0, bp = 1400, dest) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, when); o.frequency.linearRampToValueAtTime(freq * (0.92 + Math.random() * 0.2), when + dur);
    f.type = 'bandpass'; f.frequency.value = bp; f.Q.value = 1.2;
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + 0.008); g.gain.setTargetAtTime(0, when + dur * 0.6, dur * 0.25);
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    o.connect(f); f.connect(g); if (p) { p.pan.value = pan; g.connect(p); p.connect(dest || master); } else g.connect(dest || master);
    o.start(when); o.stop(when + dur + 0.1);
  }
  function hit(when, freq, dur, vol, type = 'noise', dest) { // drum-ish one-shots for the gym beat / clinks
    if (type === 'noise') {
      const s = ctx.createBufferSource(); s.buffer = amb.white; const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = freq;
      const g = ctx.createGain(); g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.001, when + dur);
      s.connect(f); f.connect(g); g.connect(dest || amb.inBus); s.start(when, Math.random()); s.stop(when + dur + 0.02);
    } else {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
      o.frequency.setValueAtTime(freq, when); if (type === 'sine') o.frequency.exponentialRampToValueAtTime(freq * 0.35, when + dur);
      g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.001, when + dur);
      o.connect(g); g.connect(dest || amb.inBus); o.start(when); o.stop(when + dur + 0.02);
    }
  }

  // Animal Crossing-style babble: one blip per letter, voice pitch per character, stops on spaces/punctuation
  A.voiceFor = name => { let h = 0; for (const ch of String(name || 'x')) h = (h * 31 + ch.charCodeAt(0)) | 0; const r = (Math.abs(h) % 1000) / 1000; return { pitch: 170 + r * 260, type: ['square', 'triangle', 'sawtooth'][Math.abs(h) % 3], bp: 900 + r * 1600 }; };
  A.babble = function (text, voice, opts = {}) {
    if (!ensure() || muted) return 0;
    const v = typeof voice === 'string' || !voice ? A.voiceFor(voice) : voice;
    const s = String(text).slice(0, opts.max || 90);
    const t0 = ctx.currentTime + 0.03, step = opts.fast ? 0.055 : 0.068, vol = (opts.vol ?? 0.12);
    let t = t0;
    for (const ch of s) {
      if (/\s/.test(ch)) { t += step * 0.9; continue; }
      if (/[.,!?…]/.test(ch)) { t += step * 2.2; continue; }
      const c = ch.toLowerCase(), vowel = 'aeiou'.includes(c);
      const f = v.pitch * (vowel ? 1.12 : 0.94) * (1 + ((c.charCodeAt(0) * 7) % 11 - 5) * 0.028);
      blip(t, f, step * 0.85, vol * (opts.near ?? 1), v.type, opts.pan || 0, v.bp);
      t += step;
    }
    if (/\?\s*$/.test(s)) blip(t, v.pitch * 1.5, 0.12, vol, v.type, opts.pan || 0, v.bp); // rising question
    return t - t0;
  };
  A.babbleAt = function (text, voice, x, z) { if (!amb || !amb.L) return; const sp = spatial(amb.L, x, z, 5); if (sp.d > 18) return; A.babble(text, voice, { near: sp.vol, pan: sp.pan, max: 28, fast: true }); };
  // Most cars in Malaysia (Myvi, Axia, Saga...) carry a pair of cheap flat-diaphragm disc horns, about 440 Hz + 360 Hz.
  // The local habit is a quick double tap: "pin pin!"
  function hornNote(t, dur, vol, pan, pitch = 1) {
    if (!ensure()) return;
    const g = ctx.createGain(), bp = ctx.createBiquadFilter(), ws = ctx.createWaveShaper();
    ws.curve = shaper(30); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 0.7;
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.setValueAtTime(vol, t + dur - 0.02); g.gain.linearRampToValueAtTime(0, t + dur);
    for (const f of [440 * pitch, 360 * pitch]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(ws); o.start(t); o.stop(t + dur + 0.05); }
    ws.connect(bp); bp.connect(g); if (p) { p.pan.value = pan; g.connect(p); p.connect(sfxBus); } else g.connect(sfxBus);
  }
  A.hornAt = function (x, z, long) {
    if (!ensure()) return;
    if (ctx.state !== 'running' && ctx.resume) ctx.resume().catch(() => {});
    let vol = 0.11, pan = 0;
    if (x !== null && x !== undefined) { if (!amb || !amb.L || amb.inside) return; const sp = spatial(amb.L, x, z, 10); if (sp.d > 60) return; if (!allow('hornAt', 0.25, 2, 0.8)) return; vol *= sp.vol; pan = sp.pan; }
    const t = ctx.currentTime, pitch = 0.94 + Math.random() * 0.12;
    if (x === null || x === undefined) { vol = 0.16; if (navigator.vibrate) try { navigator.vibrate(30); } catch (e) {} }   // your own horn: loud and clear (phone speakers lose the low notes)
    if (long) hornNote(t, 0.7, vol, pan, pitch);
    else { hornNote(t, 0.13, vol, pan, pitch); hornNote(t + 0.21, 0.16, vol, pan, pitch); }
  };
  // police whistle: a pea-whistle trill (~2.8 kHz with a fast warble), two blasts
  A.whistle = function () {
    if (!ensure()) return;
    const t0 = ctx.currentTime;
    for (const [st, dur] of [[0, 0.35], [0.45, 0.6]]) {
      const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 2850; lfo.type = 'square'; lfo.frequency.value = 28; lg.gain.value = 120;
      lfo.connect(lg); lg.connect(o.frequency); o.connect(g); g.connect(sfxBus);
      const t = t0 + st; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 0.02); g.gain.setValueAtTime(0.06, t + dur - 0.05); g.gain.linearRampToValueAtTime(0, t + dur);
      o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
    }
  };
  A.honkAt = (x, z) => A.hornAt(x, z, Math.random() < 0.25);
  // UI click for menus and the character screen
  // phone camera shutter: two short filtered noise clicks
  A.shutter = function () {
    if (!ensure()) return; const t = ctx.currentTime;
    for (const [dt, f, v] of [[0, 3200, 0.35], [0.07, 2200, 0.28]]) {
      const n = ctx.createBufferSource(); n.buffer = noiseBuffer(); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.2;
      const g = ctx.createGain(); g.gain.setValueAtTime(v, t + dt); g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.05);
      n.connect(bp); bp.connect(g); g.connect(sfxBus); n.start(t + dt); n.stop(t + dt + 0.07);
    }
  };
  // a crowd roar for goals (filtered noise swelling up and fading), vol 0..1
  A.cheer = function (vol = 1) {
    if (!ensure() || muted || vol <= 0.01) return; const t = ctx.currentTime;
    for (const [f, q, v] of [[700, 0.8, 0.22], [1400, 1.2, 0.12]]) {
      const n = ctx.createBufferSource(); n.buffer = noiseBuffer(); n.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * vol, t + 0.35); g.gain.setValueAtTime(v * vol, t + 1.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
      n.connect(bp); bp.connect(g); g.connect(sfxBus); n.start(t); n.stop(t + 3.3);
    }
  };
  // ⚽ a real-sounding goal at the mamak: a crowd of synthesized voices yelling (formant-filtered, each with its own
  // pitch, vowel, timing and stereo spot), hands clapping and banging tables, a fan's whistle, and a "GOOOOOL!" shout.
  // home = our team scored (a rising roar); otherwise a groan ("aww…") that sinks away. vol 0..1 (distance).
  const VOWELS = { a: [800, 1250, 2600], o: [520, 880, 2500], u: [350, 700, 2400], e: [550, 1800, 2550] };
  function crowdVoice(t, dest, vol, opt) {
    // one person: a buzzy glottal source (sawtooth + a little noise) through three vowel formants
    const f0 = opt.f0, src = ctx.createOscillator(); src.type = 'sawtooth';
    src.frequency.setValueAtTime(f0 * opt.from, t); src.frequency.linearRampToValueAtTime(f0 * opt.peak, t + opt.att * 0.8);
    src.frequency.setValueAtTime(f0 * opt.peak, t + opt.att + opt.hold * 0.6); src.frequency.linearRampToValueAtTime(f0 * opt.to, t + opt.att + opt.hold + opt.rel);
    const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 5 + Math.random() * 2.5; vg.gain.value = f0 * 0.025; vib.connect(vg); vg.connect(src.frequency);
    const breath = ctx.createBufferSource(); breath.buffer = noiseBuffer(); breath.loop = true; const bg = ctx.createGain(); bg.gain.value = 0.35;
    const mix = ctx.createGain(); mix.gain.value = 1; src.connect(mix); breath.connect(bg); bg.connect(mix);
    const env = ctx.createGain(), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(vol, t + opt.att); env.gain.setValueAtTime(vol, t + opt.att + opt.hold);
    env.gain.exponentialRampToValueAtTime(0.0001, t + opt.att + opt.hold + opt.rel);
    const F = VOWELS[opt.vowel], F2 = VOWELS[opt.vowel2 || opt.vowel];
    F.forEach((fr, i) => { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(fr * opt.fs, t); bp.frequency.linearRampToValueAtTime(F2[i] * opt.fs, t + opt.att + opt.hold); bp.Q.value = [6, 9, 12][i];
      const fg = ctx.createGain(); fg.gain.value = [1, 0.55, 0.22][i]; mix.connect(bp); bp.connect(fg); fg.connect(env); });
    if (pan) { pan.pan.value = opt.pan; env.connect(pan); pan.connect(dest); } else env.connect(dest);
    const end = t + opt.att + opt.hold + opt.rel + 0.05;
    for (const n of [src, vib, breath]) { n.start(t); n.stop(end); }
  }
  function clap(t, dest, vol, pan) {
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1100 + Math.random() * 900; bp.Q.value = 1.4;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05 + Math.random() * 0.03);
    n.connect(bp); bp.connect(g); if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(dest); } else g.connect(dest);
    n.start(t, Math.random() * 0.3); n.stop(t + 0.1);
  }
  function tableBang(t, dest, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(160 + Math.random() * 60, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.12);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.18);
  }
  function fanWhistle(t, dest, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain(), tr = ctx.createOscillator(), tg = ctx.createGain(); o.type = 'sine'; o.frequency.value = 2900;
    tr.frequency.value = 22; tg.gain.value = 120; tr.connect(tg); tg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.setValueAtTime(vol, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    g.gain.setValueAtTime(0.0001, t + 0.7); g.gain.exponentialRampToValueAtTime(vol, t + 0.73); g.gain.setValueAtTime(vol, t + 1.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.65);
    o.connect(g); g.connect(dest); o.start(t); tr.start(t); o.stop(t + 1.7); tr.stop(t + 1.7);
  }
  // a real voice for the big shout, when the browser has one (Web Speech); our synthesized voices are the fallback
  function shout(text, vol, opts = {}) {
    try {
      const sy = window.speechSynthesis; if (!sy || !window.SpeechSynthesisUtterance) return false;
      const u = new SpeechSynthesisUtterance(text), vs = sy.getVoices();
      const v = vs.find(q => /^ms|^id/i.test(q.lang) && /male|man|ardi|rizwan|osman/i.test(q.name)) || vs.find(q => /^ms|^id/i.test(q.lang)) || vs.find(q => /^en/i.test(q.lang) && /male|daniel|fred|alex|google uk english male/i.test(q.name)) || null;
      if (v) u.voice = v; u.rate = opts.rate || 0.85; u.pitch = opts.pitch || 1.1; u.volume = Math.min(1, vol * (VOL.sfx || 1) * 1.4);
      sy.speak(u); return true;
    } catch (e) { return false; }
  }
  // 🏮 a busy night market: a murmur bed plus lots of short overlapping syllables (people talking all around you),
  // the odd laugh and a child's voice. level 0..1 (how close you are); pan = which side the market is on
  let mkt = null;
  A.marketTick = function (level, dt, pan = 0) {
    if (!amb || !ctx || muted) return;
    if (!mkt) { mkt = { bed: layer('pink', 'bandpass', 620, 0.8), bed2: layer('pink', 'bandpass', 1300, 1.2), t: 0, laughT: 3 }; }
    const L = Math.max(0, Math.min(1, level));
    mkt.bed.set(0.05 * L, 0.4); mkt.bed2.set(0.022 * L, 0.4); mkt.bed.panTo(pan * 0.5); mkt.bed2.panTo(pan * 0.5);
    if (L < 0.03) return;
    const now = ctx.currentTime;
    // talking: ~10 syllables a second when you're in the middle of it
    mkt.t -= dt * L;
    while (mkt.t <= 0) {
      mkt.t += 0.09 + Math.random() * 0.06;
      const woman = Math.random() < 0.45, kid = Math.random() < 0.08, f0 = kid ? 300 + Math.random() * 80 : woman ? 200 + Math.random() * 70 : 105 + Math.random() * 55;
      const vw = ['a', 'o', 'e', 'u'][Math.floor(Math.random() * 4)], vw2 = ['a', 'o', 'e', 'u'][Math.floor(Math.random() * 4)], len = 0.06 + Math.random() * 0.14;
      crowdVoice(now + Math.random() * 0.05, amb.bus, (0.006 + Math.random() * 0.012) * L, { f0, from: 1 + (Math.random() - 0.5) * 0.15, peak: 1 + (Math.random() - 0.3) * 0.2, to: 0.9 + Math.random() * 0.15, att: 0.02, hold: len, rel: 0.05, vowel: vw, vowel2: vw2, fs: kid ? 1.25 : woman ? 1.12 : 1, pan: Math.max(-1, Math.min(1, pan * 0.4 + (Math.random() * 1.6 - 0.8))) });
    }
    // someone laughs now and then
    if ((mkt.laughT -= dt) <= 0) {
      mkt.laughT = 3 + Math.random() * 6; const woman = Math.random() < 0.5, f0 = woman ? 230 : 130, n = 3 + Math.floor(Math.random() * 3), p = Math.random() * 1.4 - 0.7;
      for (let k = 0; k < n; k++) crowdVoice(now + k * 0.16, amb.bus, 0.018 * L * (1 - k * 0.12), { f0: f0 * (1.1 - k * 0.04), from: 1.1, peak: 1.15, to: 0.95, att: 0.015, hold: 0.07, rel: 0.06, vowel: 'a', fs: woman ? 1.12 : 1, pan: p });
    }
  };
  // ⚽ a goal at the mamak: a crowd ROAR made like a real one — many noise bands, each wobbling on its own (that
  // flutter is what many voices together sound like), swelling up as everyone jumps, then clapping, fists on the
  // tables and a whistle. No synthetic "voice". home = our team scored; otherwise a short disappointed groan.
  function roarBand(t, dest, f, q, peak, att, hold, rel, pan, wobble, rise) {
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(); n.loop = true; n.playbackRate.value = 0.9 + Math.random() * 0.2;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(f * (rise ? 0.8 : 1.05), t); bp.frequency.linearRampToValueAtTime(f, t + att + 0.3); bp.frequency.linearRampToValueAtTime(f * (rise ? 0.92 : 0.8), t + att + hold + rel);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + att); g.gain.setValueAtTime(peak, t + att + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + att + hold + rel);
    // the flutter: a slow random-ish tremolo (two detuned LFOs) on top of the envelope
    const am = ctx.createGain(); am.gain.value = 1;
    for (const r of [wobble, wobble * 1.37]) { const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = r * (0.8 + Math.random() * 0.4); og.gain.value = 0.22; o.connect(og); og.connect(am.gain); o.start(t); o.stop(t + att + hold + rel + 0.1); }
    n.connect(bp); bp.connect(am); am.connect(g);
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(dest); } else g.connect(dest);
    n.start(t, Math.random() * 0.4); n.stop(t + att + hold + rel + 0.1);
  }
  A.goalCheer = function (vol = 1, home = true) {
    if (!ensure() || muted || vol <= 0.02) return; const t = ctx.currentTime + 0.03;
    const bus = ctx.createGain(); bus.gain.value = 1;
    const warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = home ? 4200 : 2600;   // the room takes the hiss off
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3;
    bus.connect(warm); warm.connect(comp); comp.connect(sfxBus);
    if (home) {
      // the roar: low chest voices, the main "AAAH", and the higher shouts, spread left to right
      const bands = [[260, 1.1, 0.10], [480, 1.3, 0.13], [780, 1.6, 0.12], [1150, 2.0, 0.08], [1700, 2.4, 0.045], [2600, 3.0, 0.02]];
      bands.forEach(([f, q, pk], k) => { for (const pan of [-0.6, 0, 0.6]) roarBand(t + Math.random() * 0.12, bus, f * (0.95 + Math.random() * 0.1), q, pk * vol * (pan ? 0.75 : 1), 0.35 + Math.random() * 0.2, 1.8 + Math.random() * 0.6, 1.8 + k * 0.15, pan, 3 + Math.random() * 4, true); });
      // a second wave a moment later (people still celebrating), a bit quieter
      bands.slice(1, 4).forEach(([f, q, pk]) => roarBand(t + 2.3, bus, f, q, pk * 0.55 * vol, 0.4, 1.4, 1.6, Math.random() * 1.2 - 0.6, 5 + Math.random() * 3, false));
      for (let k = 0; k < 6; k++) tableBang(t + 0.15 + k * 0.28 + Math.random() * 0.06, bus, 0.16 * vol);              // fists on the mamak tables
      for (let k = 0; k < 110; k++) clap(t + 1.0 + Math.random() * 3.6, bus, (0.035 + Math.random() * 0.05) * vol, Math.random() * 1.6 - 0.8);   // applause
      fanWhistle(t + 0.9, bus, 0.03 * vol);
    } else {
      // "aaww…": a short groan that sinks, and a few sorry claps
      [[300, 1.2, 0.08], [520, 1.5, 0.09], [850, 1.8, 0.05]].forEach(([f, q, pk]) => { for (const pan of [-0.4, 0.4]) roarBand(t + Math.random() * 0.1, bus, f, q, pk * vol, 0.25, 0.5, 1.3, pan, 2 + Math.random() * 2, false); });
      for (let k = 0; k < 10; k++) clap(t + 1.6 + Math.random() * 1.2, bus, 0.025 * vol, Math.random() - 0.5);
    }
  };
  // night club: an original four-on-the-floor house groove (kick, off-beat hats, clap, a looping synth stab), 126 BPM
  let clubTimer = null, clubStep = 0;
  A.clubBeat = function (on) {
    if (!on) { if (clubTimer) clearInterval(clubTimer); clubTimer = null; return; }
    if (clubTimer || !ensure()) return;
    const stepDur = 60 / 126 / 4, CH = [[220, 277, 330], [196, 247, 294], [174, 220, 262], [196, 247, 294]];
    clubTimer = setInterval(() => {
      if (muted || !ctx) return;
      const t = ctx.currentTime + 0.02, st = clubStep % 16, bar = Math.floor(clubStep / 16) % 4;
      if (st % 4 === 0) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.25); }
      if (st % 4 === 2) blip(t, 9000, 0.03, 0.035, 'square', 0, 8000);
      if (st === 4 || st === 12) A.noise(0.09, 1600, 0.12);
      if (st === 0 || st === 3 || st === 6 || st === 10) for (const f of CH[bar]) blip(t, f * 2, 0.16, 0.022, 'sawtooth', 0, 1800);
      if (st % 2 === 0) blip(t, CH[bar][0] / 2, 0.12, 0.05, 'triangle', 0, 400);
      clubStep++;
    }, stepDur * 1000);
  };
  // rain: a looping hiss whose level follows the weather (muffled indoors by setInside), plus thunder rumbles
  // weather has its own bus: fully shut off indoors (setInside), independent of when the ambience started
  let rainSrc = null, rainGain = null, rumbleGain = null, dropT = 0, lastRainT = 0, wxBus = null, wxInside = false;
  function wx() { if (!wxBus) { wxBus = ctx.createGain(); wxBus.gain.value = wxInside ? 0 : 1; wxBus.connect(ambBus); } return wxBus; }
  A.rain = function (level) {
    if (!ensure()) return;
    A.rain.cur = level;
    if (!rainSrc && level > 0.01) {
      // smooth rain: long seamless loops of soft (pink) noise, a different one in each ear so it sounds wide instead of a
      // hiss in the middle, plus a deep (brown) wash for heavy rain. It used to loop half a second of harsh white noise,
      // which you could hear repeating ("chh-chh-chh") with a click at every seam.
      if (!A.rain.bufs) A.rain.bufs = { l: loopNoise('pink', 5), r: loopNoise('pink', 5.6), w: loopNoise('brown', 6) };
      const B = A.rain.bufs, srcs = [];
      rainGain = ctx.createGain(); rainGain.gain.value = 0;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 450;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.5;
      hp.connect(lp); lp.connect(rainGain); rainGain.connect(wx());
      for (const [buf, pan] of [[B.l, -0.55], [B.r, 0.55]]) {
        const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = 0.97 + Math.random() * 0.06;
        if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; s.connect(p); p.connect(hp); } else s.connect(hp);
        srcs.push(s);
      }
      // the heavy "whoosh" of a tropical downpour on roofs and roads
      const w = ctx.createBufferSource(); w.buffer = B.w; w.loop = true; srcs.push(w);
      const bp = ctx.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = 900; bp.Q.value = 0.4;
      rumbleGain = ctx.createGain(); rumbleGain.gain.value = 0;
      w.connect(bp); bp.connect(rumbleGain); rumbleGain.connect(wx());
      const t0 = ctx.currentTime; srcs.forEach(s => s.start(t0, Math.random() * 4));
      rainSrc = { stop: () => srcs.forEach(s => { try { s.stop(); } catch (e) { } }), disconnect: () => srcs.forEach(s => { try { s.disconnect(); } catch (e) { } }), srcs };
    }
    // dry again for a few seconds: stop the rain noise (it used to keep running at volume 0 after every shower); the next shower starts a new one
    if (rainSrc && level <= 0.01) { if (!A.rain.offT) A.rain.offT = setTimeout(() => { A.rain.offT = 0; if ((A.rain.cur || 0) > 0.01) return; try { rainSrc.stop(); rainSrc.disconnect(); } catch (e) { } rainSrc = null; rainGain = null; rumbleGain = null; }, 5000); }
    else if (A.rain.offT && level > 0.01) { clearTimeout(A.rain.offT); A.rain.offT = 0; }
    // (the level only moves slowly: re-aim the fades when it has changed, not 60 times a second; each call queues an automation event)
    if (rainGain && (Math.abs(level - (A.rain.lv === undefined ? -1 : A.rain.lv)) > 0.02 || ctx.currentTime - (A.rain.at || 0) > 1)) { A.rain.lv = level; A.rain.at = ctx.currentTime; rainGain.gain.setTargetAtTime(Math.min(1, level) * 0.3, ctx.currentTime, 1.6); rumbleGain.gain.setTargetAtTime(Math.pow(Math.min(1, level), 1.5) * 0.22, ctx.currentTime, 2.2); }   // slow fades: the shower swells and dies away
    // individual drips & splashes on awnings and puddles
    const now = ctx.currentTime, dt = Math.min(0.1, now - lastRainT); lastRainT = now;
    if (level > 0.15 && !muted && !wxInside) {
      dropT -= dt;
      if (dropT <= 0) {
        dropT = 0.07 + Math.random() * (0.45 - level * 0.3);   // (fewer, softer drips: the steady rain carries it)
        const t = now + Math.random() * 0.03, src = ctx.createBufferSource(); src.buffer = amb ? amb.white : noiseBuffer();
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400 + Math.random() * 2600; f.Q.value = 2.5;
        const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03 * level * (0.4 + Math.random()), t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        src.connect(f); f.connect(g); g.connect(wx()); src.start(t, Math.random() * 2); src.stop(t + 0.08);
      }
    }
  };
  A.weatherInside = function (on) { wxInside = !!on; if (ctx && wxBus) wxBus.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.25); };
  // thunder: a sharp crack when close, then a loud rolling boom in the range laptop & phone speakers can play (150-900 Hz), plus a sub rumble
  A.thunder = function (vol = 1) {
    if (!ensure() || muted || wxInside) return; const t = ctx.currentTime + 0.02, out = wx();
    const burst = (dur) => { const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { last = last * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = last; } const src = ctx.createBufferSource(); src.buffer = b; return src; };
    if (vol > 0.7) {   // close strike: crack + crackle
      for (const [dt, g0] of [[0, 0.7], [0.09, 0.45], [0.2, 0.3]]) {
        const c = burst(0.35), hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
        const cg = ctx.createGain(); cg.gain.setValueAtTime(0.0001, t + dt); cg.gain.exponentialRampToValueAtTime(g0 * vol, t + dt + 0.008); cg.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.3);
        c.connect(hp); hp.connect(cg); cg.connect(out); c.start(t + dt); c.stop(t + dt + 0.35);
      }
    }
    const len = 5.5, roll = burst(len), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.9;
    lp.frequency.setValueAtTime(1400, t); lp.frequency.exponentialRampToValueAtTime(260, t + 2.5); lp.frequency.exponentialRampToValueAtTime(140, t + len);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9 * vol, t + 0.12);
    let tt = t + 0.12; for (let k = 0; k < 4; k++) { tt += 0.45 + Math.random() * 0.6; g.gain.exponentialRampToValueAtTime((0.35 + Math.random() * 0.45) * vol, tt); }
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    roll.connect(lp); lp.connect(g); g.connect(out); roll.start(t); roll.stop(t + len);
    // sub rumble for headphones / good speakers
    const sub = burst(len), sl = ctx.createBiquadFilter(); sl.type = 'lowpass'; sl.frequency.value = 110; const sg = ctx.createGain(); sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(0.8 * vol, t + 0.3); sg.gain.exponentialRampToValueAtTime(0.0001, t + len);
    sub.connect(sl); sl.connect(sg); sg.connect(out); sub.start(t); sub.stop(t + len);
  };
  A.uiClick = function () { if (!ensure()) return; const t = ctx.currentTime; blip(t, 880, 0.05, 0.05, 'triangle', 0, 2000); blip(t + 0.035, 1320, 0.05, 0.035, 'triangle', 0, 2400); };
  A.chime = function () { if (!ensure()) return; const t = ctx.currentTime; blip(t, 1318, 0.5, 0.06, 'sine', 0, 1400); blip(t + 0.22, 1046, 0.7, 0.06, 'sine', 0, 1200); };
  A.step = function (surface = 'pave', vol = 1) {
    if (!ensure() || !amb) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = amb.white;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = surface === 'grass' ? 2600 : surface === 'wood' ? 500 : surface === 'tile' ? 1800 : 1100; f.Q.value = surface === 'grass' ? 0.6 : 1.4;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0, t); g.gain.linearRampToValueAtTime((surface === 'grass' ? 0.05 : 0.07) * vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + (surface === 'grass' ? 0.11 : 0.07));
    s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t, Math.random()); s.stop(t + 0.15);
  };

  // ======================================================================
  // Menu music: two ORIGINAL tunes written in Malaysian folk styles (not copies of existing songs):
  //  · "Joget Bunga Raya": lilting 6/8 joget with violin + accordion, rebana and a gong every 4 bars
  //  · "Zapin Senja": 4/4 zapin feel with a plucked gambus line in a Phrygian-dominant scale, marwas drums
  // ======================================================================
  const mus = { on: false, timer: null, bus: null, name: null };
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  function mnote(when, freq, dur, kind, vol) {
    const g = ctx.createGain(); g.connect(mus.bus);
    const env = (a, d, sus, r) => { g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + a); g.gain.setTargetAtTime(vol * sus, when + a, d); g.gain.setTargetAtTime(0, when + dur, r); };
    if (kind === 'violin') {
      const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), vib = ctx.createOscillator(), vg = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = freq; lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = 2;
      vib.frequency.value = 5.5; vg.gain.value = freq * 0.012; vib.connect(vg); vg.connect(o.frequency);
      o.connect(lp); lp.connect(g); env(0.04, 0.2, 0.8, 0.08); o.start(when); vib.start(when); o.stop(when + dur + 0.4); vib.stop(when + dur + 0.4);
    } else if (kind === 'accordion') {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600; lp.connect(g);
      for (const dt of [-4, 4]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = freq; o.detune.value = dt; o.connect(lp); o.start(when); o.stop(when + dur + 0.3); }
      env(0.03, 0.3, 0.7, 0.06);
    } else if (kind === 'gambus') {
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter();
      o.type = 'triangle'; o2.type = 'sawtooth'; o.frequency.value = freq; o2.frequency.value = freq * 2.001;
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, when); lp.frequency.exponentialRampToValueAtTime(500, when + 0.35);
      const g2 = ctx.createGain(); g2.gain.value = 0.25; o2.connect(g2); g2.connect(lp); o.connect(lp); lp.connect(g);
      g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.0008, when + Math.max(0.25, dur * 1.6));
      o.start(when); o2.start(when); o.stop(when + dur * 1.6 + 0.1); o2.stop(when + dur * 1.6 + 0.1);
    } else if (kind === 'bass') {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = freq; o.connect(g);
      g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.001, when + dur + 0.1); o.start(when); o.stop(when + dur + 0.15);
    } else if (kind === 'gong') {
      for (const [m, v] of [[1, 1], [1.48, 0.5], [2.03, 0.25]]) { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(freq * m * 1.02, when); o.frequency.exponentialRampToValueAtTime(freq * m, when + 0.4); const gg = ctx.createGain(); gg.gain.value = v; o.connect(gg); gg.connect(g); o.start(when); o.stop(when + 3); }
      g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.001, when + 2.8);
    } else if (kind === 'epiano') {   // soft electric-piano bell: sine + a quiet octave partial, gentle decay
      for (const [m, v] of [[1, 1], [2, 0.22], [3.01, 0.08]]) { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq * m; const og = ctx.createGain(); og.gain.value = v; o.connect(og); og.connect(g); o.start(when); o.stop(when + dur + 0.9); }
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + 0.01); g.gain.exponentialRampToValueAtTime(vol * 0.35, when + 0.3); g.gain.exponentialRampToValueAtTime(0.0008, when + dur + 0.8);
    } else if (kind === 'brush') {   // brushed snare / shaker
      const n = ctx.createBufferSource(); n.buffer = amb ? amb.white : noiseBuffer(); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5000; n.connect(hp); hp.connect(g);
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + 0.02); g.gain.exponentialRampToValueAtTime(0.001, when + 0.16); n.start(when, Math.random() * 0.3); n.stop(when + 0.2);
    } else if (kind === 'marimba') {   // wooden mallet: sine body + a fast-dying 4th partial
      for (const [m, v, d] of [[1, 1, 0.5], [4.0, 0.3, 0.06], [10, 0.08, 0.02]]) { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine'; o.frequency.value = freq * m; og.gain.setValueAtTime(v, when); og.gain.exponentialRampToValueAtTime(0.001, when + d + Math.min(dur, 0.4)); o.connect(og); og.connect(g); o.start(when); o.stop(when + d + Math.min(dur, 0.4) + 0.05); }
      g.gain.setValueAtTime(vol, when);
    } else if (kind === 'vibes') {   // vibraphone: soft sine with a slow tremolo
      const o = ctx.createOscillator(), tr = ctx.createOscillator(), tg = ctx.createGain(), am = ctx.createGain(); o.type = 'sine'; o.frequency.value = freq; tr.frequency.value = 5; tg.gain.value = 0.35; am.gain.value = 0.65;
      tr.connect(tg); tg.connect(am.gain); o.connect(am); am.connect(g);
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, when + dur + 1.0); o.start(when); tr.start(when); o.stop(when + dur + 1.1); tr.stop(when + dur + 1.1);
    } else if (kind === 'synth') {   // retro lead: two detuned saws through a closing low-pass
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.setValueAtTime(3600, when); lp.frequency.exponentialRampToValueAtTime(900, when + Math.max(0.15, dur)); lp.connect(g);
      for (const dt of [-7, 7]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = dt; o.connect(lp); o.start(when); o.stop(when + dur + 0.2); }
      env(0.01, 0.15, 0.6, 0.05);
    } else if (kind === 'sbass') {   // synth bass: square through a low-pass, short and punchy
      const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(); o.type = 'square'; o.frequency.value = freq; lp.type = 'lowpass'; lp.frequency.value = 420; o.connect(lp); lp.connect(g);
      g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.001, when + dur + 0.05); o.start(when); o.stop(when + dur + 0.1);
    } else if (kind === 'kick') {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(130, when); o.frequency.exponentialRampToValueAtTime(42, when + 0.14); o.connect(g);
      g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.001, when + 0.3); o.start(when); o.stop(when + 0.32);
    } else if (kind === 'hat' || kind === 'clap') {
      const n = ctx.createBufferSource(); n.buffer = amb ? amb.white : noiseBuffer(); const f = ctx.createBiquadFilter(); f.type = kind === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'hat' ? 8000 : 1500; f.Q.value = kind === 'hat' ? 0.7 : 1.2; n.connect(f); f.connect(g);
      const len = kind === 'hat' ? 0.05 : 0.14; g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.001, when + len); n.start(when, Math.random() * 0.3); n.stop(when + len + 0.02);
    } else if (kind === 'dum' || kind === 'tak') { // rebana / marwas hand drums
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(kind === 'dum' ? 150 : 420, when); o.frequency.exponentialRampToValueAtTime(kind === 'dum' ? 70 : 260, when + 0.12); o.connect(g);
      const n = ctx.createBufferSource(); n.buffer = amb ? amb.white : noiseBuffer(); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = kind === 'dum' ? 800 : 2500;
      const ng = ctx.createGain(); ng.gain.value = kind === 'dum' ? 0.25 : 0.6; n.connect(hp); hp.connect(ng); ng.connect(g);
      g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.001, when + (kind === 'dum' ? 0.3 : 0.12));
      o.start(when); o.stop(when + 0.35); n.start(when, Math.random() * 0.3); n.stop(when + 0.15);
    }
  }
  // degrees -> MIDI in a given scale
  const SCALES = { gmaj: [55, 57, 59, 60, 62, 64, 66], dhijaz: [50, 51, 54, 55, 57, 58, 60], fmaj: [53, 55, 57, 58, 60, 62, 64],
    dmin: [50, 52, 53, 55, 57, 58, 60], cmaj: [48, 50, 52, 53, 55, 57, 59], amin: [57, 59, 60, 62, 64, 65, 67], bbmaj: [58, 60, 62, 63, 65, 67, 69], ebmaj: [51, 53, 55, 56, 58, 60, 62], emix: [52, 54, 56, 57, 59, 61, 62] };
  const deg = (scale, d) => { const s = SCALES[scale], o = Math.floor(d / 7), i = ((d % 7) + 7) % 7; return s[i] + 12 * o; };
  const TUNES = {
    joget: {
      step: 0.15, steps: 6, scale: 'gmaj', bars: 16,
      // melody per bar: [step, degree, length-in-steps]  (degree 7 = high G)
      mel: [
        [[0, 9, 2], [2, 8, 1], [3, 7, 2], [5, 8, 1]], [[0, 9, 2], [2, 11, 1], [3, 9, 3]], [[0, 8, 2], [2, 7, 1], [3, 6, 2], [5, 7, 1]], [[0, 8, 3], [3, 4, 3]],
        [[0, 5, 2], [2, 6, 1], [3, 7, 2], [5, 9, 1]], [[0, 8, 2], [2, 7, 1], [3, 6, 3]], [[0, 7, 2], [2, 6, 1], [3, 5, 2], [5, 6, 1]], [[0, 7, 6]],
        [[0, 11, 2], [2, 10, 1], [3, 9, 2], [5, 10, 1]], [[0, 11, 2], [2, 12, 1], [3, 11, 3]], [[0, 10, 2], [2, 9, 1], [3, 8, 2], [5, 9, 1]], [[0, 10, 3], [3, 8, 3]],
        [[0, 9, 2], [2, 8, 1], [3, 7, 2], [5, 6, 1]], [[0, 5, 2], [2, 6, 1], [3, 8, 3]], [[0, 7, 1], [1, 6, 1], [2, 5, 1], [3, 4, 2], [5, 6, 1]], [[0, 7, 6]],
      ],
      chords: [0, 0, 4, 4, 3, 3, 4, 0, 0, 0, 4, 4, 3, 4, 4, 0],
      drums: [['dum', 0], ['tak', 2], ['tak', 3], ['dum', 4], ['tak', 5]], lead: 'violin', pad: 'accordion',
    },
    zapin: {
      step: 0.13, steps: 8, scale: 'dhijaz', bars: 16,
      mel: [
        [[0, 7, 2], [2, 8, 1], [3, 9, 1], [4, 10, 2], [6, 9, 2]], [[0, 8, 2], [2, 9, 2], [4, 8, 2], [6, 7, 2]], [[0, 6, 1], [1, 7, 1], [2, 8, 2], [4, 7, 2], [6, 6, 2]], [[0, 7, 6], [6, 4, 2]],
        [[0, 5, 2], [2, 6, 1], [3, 7, 1], [4, 8, 4]], [[0, 9, 2], [2, 8, 2], [4, 7, 1], [5, 8, 1], [6, 7, 2]], [[0, 6, 2], [2, 5, 2], [4, 4, 2], [6, 5, 2]], [[0, 4, 8]],
        [[0, 11, 2], [2, 10, 1], [3, 11, 1], [4, 12, 2], [6, 11, 2]], [[0, 10, 2], [2, 9, 2], [4, 10, 2], [6, 9, 2]], [[0, 8, 1], [1, 9, 1], [2, 10, 2], [4, 9, 2], [6, 8, 2]], [[0, 9, 4], [4, 7, 4]],
        [[0, 8, 2], [2, 9, 2], [4, 8, 1], [5, 7, 1], [6, 6, 2]], [[0, 7, 2], [2, 6, 2], [4, 5, 2], [6, 6, 2]], [[0, 5, 1], [1, 6, 1], [2, 5, 1], [3, 4, 1], [4, 5, 2], [6, 6, 2]], [[0, 7, 8]],
      ],
      chords: [0, 0, 6, 0, 3, 3, 6, 0, 0, 0, 6, 0, 3, 6, 6, 0],
      drums: [['dum', 0], ['tak', 3], ['dum', 4], ['tak', 6], ['tak', 7]], lead: 'gambus', pad: null,
    },
  };
  //  · "Petang di Kedai": an original easy-listening tune (electric piano, walking bass, brushes) for shops and homes
  TUNES.lounge = {
    step: 0.2, steps: 8, scale: 'fmaj', bars: 8,
    mel: [
      [[0, 9, 3], [3, 8, 1], [4, 7, 2], [6, 9, 2]], [[0, 11, 4], [4, 9, 4]], [[0, 8, 2], [2, 9, 1], [3, 8, 1], [4, 6, 4]], [[0, 7, 6], [6, 4, 2]],
      [[0, 5, 2], [2, 7, 2], [4, 9, 2], [6, 11, 2]], [[0, 12, 3], [3, 11, 1], [4, 9, 4]], [[0, 10, 2], [2, 9, 2], [4, 8, 2], [6, 6, 2]], [[0, 7, 8]],
    ],
    chords: [0, 3, 1, 4, 0, 5, 1, 4],
    drums: [['brush', 2], ['brush', 6], ['dum', 0]], lead: 'epiano', pad: 'epiano', soft: true,
  };
  // ---- one theme per kind of indoor place (all original). MGC.audio.tuneFor(kind) picks which.
  //  · "Malam di Rumah" (homes): slow lo-fi, electric piano in D minor, soft kick + hat
  TUNES.lofi = {
    step: 0.24, steps: 8, scale: 'dmin', bars: 8, vol: 0.5,
    mel: [
      [[0, 9, 3], [3, 7, 1], [4, 8, 4]], [[0, 6, 2], [2, 7, 2], [4, 4, 4]], [[0, 9, 2], [2, 10, 2], [4, 11, 3], [7, 10, 1]], [[0, 9, 8]],
      [[0, 7, 3], [3, 8, 1], [4, 9, 2], [6, 7, 2]], [[0, 6, 4], [4, 5, 4]], [[0, 4, 2], [2, 5, 2], [4, 6, 2], [6, 8, 2]], [[0, 7, 8]],
    ],
    chords: [0, 5, 3, 4, 0, 5, 4, 0],
    drums: [['kick', 0], ['kick', 5], ['clap', 4], ['hat', 2], ['hat', 6]], drumVol: 0.6, lead: 'epiano', pad: 'epiano', soft: true, leadVol: 0.06, gong: false,
  };
  //  · "Lepak Mall" (mall floors, boutiques, clothes/shoe shops, jewellers): bright marimba pop
  TUNES.mallpop = {
    step: 0.14, steps: 8, scale: 'cmaj', bars: 8, vol: 0.38,
    mel: [
      [[0, 11, 1], [1, 9, 1], [2, 7, 2], [4, 9, 1], [5, 11, 1], [6, 12, 2]], [[0, 11, 2], [2, 9, 2], [4, 8, 4]], [[0, 10, 1], [1, 8, 1], [2, 6, 2], [4, 8, 1], [5, 10, 1], [6, 11, 2]], [[0, 10, 2], [2, 8, 2], [4, 7, 4]],
      [[0, 7, 1], [1, 8, 1], [2, 9, 2], [4, 11, 2], [6, 12, 2]], [[0, 13, 2], [2, 12, 1], [3, 11, 1], [4, 12, 4]], [[0, 11, 1], [1, 10, 1], [2, 9, 1], [3, 8, 1], [4, 9, 2], [6, 8, 2]], [[0, 7, 6]],
    ],
    chords: [0, 5, 3, 4, 0, 3, 4, 0],
    drums: [['kick', 0], ['kick', 4], ['clap', 2], ['clap', 6], ['hat', 1], ['hat', 3], ['hat', 5], ['hat', 7]], drumVol: 0.7, lead: 'marimba', pad: 'epiano', leadVol: 0.1, padVol: 0.02, gong: false,
  };
  //  · "Makan Cepat" (fast food, juice and bubble-tea bars): bouncy synth jingle
  TUNES.ceria = {
    step: 0.12, steps: 8, scale: 'bbmaj', bars: 8, vol: 0.34,
    mel: [
      [[0, 4, 1], [1, 4, 1], [2, 5, 1], [3, 4, 1], [4, 2, 2], [6, 0, 2]], [[0, 1, 1], [1, 2, 1], [2, 4, 2], [4, 2, 4]], [[0, 4, 1], [1, 4, 1], [2, 5, 1], [3, 4, 1], [4, 7, 2], [6, 6, 2]], [[0, 5, 2], [2, 4, 2], [4, 2, 4]],
      [[0, 7, 1], [1, 7, 1], [2, 8, 1], [3, 7, 1], [4, 5, 2], [6, 4, 2]], [[0, 5, 1], [1, 4, 1], [2, 2, 2], [4, 4, 4]], [[0, 2, 1], [1, 3, 1], [2, 4, 1], [3, 5, 1], [4, 6, 2], [6, 1, 2]], [[0, 0, 4], [4, 7, 2], [6, 0, 2]],
    ],
    chords: [0, 0, 3, 4, 3, 0, 4, 0],
    drums: [['kick', 0], ['kick', 4], ['clap', 2], ['clap', 6], ['hat', 1], ['hat', 3], ['hat', 5], ['hat', 7]], drumVol: 0.75, lead: 'synth', pad: null, leadVol: 0.05, gong: false,
  };
  //  · "Semangat Gelanggang" (badminton, pickleball, bowling, futsal, takraw halls): driving stadium riff
  TUNES.arena = {
    step: 0.11, steps: 8, scale: 'amin', bars: 4, vol: 0.34,
    mel: [
      [[0, 0, 2], [2, 0, 1], [3, 2, 1], [4, 0, 2], [6, -2, 2]], [[0, -1, 2], [2, -1, 1], [3, 0, 1], [4, 2, 4]],
      [[0, 4, 2], [2, 4, 1], [3, 5, 1], [4, 4, 2], [6, 2, 2]], [[0, 1, 2], [2, 0, 2], [4, -1, 2], [6, -3, 2]],
    ],
    chords: [0, 5, 6, 4],
    drums: [['kick', 0], ['kick', 2], ['kick', 4], ['kick', 6], ['clap', 4], ['hat', 1], ['hat', 3], ['hat', 5], ['hat', 7]], drumVol: 0.8, lead: 'synth', pad: null, leadVol: 0.05, bassKind: 'sbass', bassEighths: true, bassVol: 0.09, gong: false,
  };
  //  · "Sila Tunggu Giliran" (JPJ counter): waiting-room bossa on vibraphone
  TUNES.lift = {
    step: 0.18, steps: 8, scale: 'ebmaj', bars: 8, vol: 0.45,
    mel: [
      [[0, 2, 3], [3, 1, 1], [4, 0, 2], [6, 1, 2]], [[0, 2, 6], [6, 4, 2]], [[0, 3, 3], [3, 2, 1], [4, 1, 2], [6, -1, 2]], [[0, 0, 8]],
      [[0, 4, 3], [3, 5, 1], [4, 4, 2], [6, 2, 2]], [[0, 3, 4], [4, 1, 4]], [[0, 2, 2], [2, 1, 2], [4, 0, 2], [6, -2, 2]], [[0, 0, 8]],
    ],
    chords: [0, 1, 4, 0, 3, 1, 4, 0],
    drums: [['dum', 0], ['dum', 3], ['brush', 2], ['brush', 6]], lead: 'vibes', pad: 'epiano', soft: true, leadVol: 0.07, gong: false,
  };
  //  · "Kucing Comel" (pet shop): playful 6/8 marimba
  TUNES.playful = {
    step: 0.15, steps: 6, scale: 'gmaj', bars: 4, vol: 0.4,
    mel: [
      [[0, 4, 1], [1, 6, 1], [2, 8, 1], [3, 7, 2], [5, 6, 1]], [[0, 5, 1], [1, 7, 1], [2, 9, 1], [3, 8, 3]],
      [[0, 8, 1], [1, 7, 1], [2, 6, 1], [3, 5, 1], [4, 4, 1], [5, 3, 1]], [[0, 4, 3], [3, 7, 3]],
    ],
    chords: [0, 3, 4, 0],
    drums: [['dum', 0], ['tak', 3], ['brush', 5]], drumVol: 0.6, lead: 'marimba', pad: null, leadVol: 0.1, gong: false,
  };
  //  · "Pecut Malam" (car & motorbike showrooms, bengkel, home garages): pulsing synth-bass cruise
  TUNES.drive = {
    step: 0.13, steps: 8, scale: 'emix', bars: 4, vol: 0.36,
    mel: [
      [[0, 4, 3], [3, 3, 1], [4, 4, 2], [6, 6, 2]], [[0, 7, 4], [4, 6, 2], [6, 4, 2]],
      [[0, 3, 3], [3, 2, 1], [4, 3, 2], [6, 4, 2]], [[0, 1, 4], [4, 0, 4]],
    ],
    chords: [0, 6, 3, 0],
    drums: [['kick', 0], ['kick', 3], ['kick', 4], ['clap', 2], ['clap', 6], ['hat', 1], ['hat', 3], ['hat', 5], ['hat', 7]], drumVol: 0.7, lead: 'synth', pad: null, leadVol: 0.045, bassKind: 'sbass', bassEighths: true, bassVol: 0.1, gong: false,
  };
  const DRUM_VOL = { kick: 0.22, hat: 0.035, clap: 0.08 };
  function schedule(tune, startAt) {
    const T = TUNES[tune], barLen = T.step * T.steps;
    let bar = 0, next = startAt;
    return () => {
      const now = ctx.currentTime;
      while (next < now + 0.6) {
        const b = bar % T.bars;
        for (const [st, d, len] of T.mel[b]) mnote(next + st * T.step, midi(deg(T.scale, d) + 12), len * T.step * 0.95, T.lead, T.leadVol || (T.lead === 'violin' ? 0.08 : T.soft ? 0.07 : 0.1));
        const root = deg(T.scale, T.chords[b]);
        if (T.bassEighths) for (let q = 0; q < T.steps; q++) mnote(next + q * T.step, midi(root - 12), T.step * 0.8, T.bassKind || 'bass', (T.bassVol || 0.1) * (q % 2 ? 0.7 : 1));
        else { mnote(next, midi(root - 12), T.step * 2, T.bassKind || 'bass', 0.16); mnote(next + T.step * (T.steps / 2), midi(root - 5), T.step * 2, T.bassKind || 'bass', 0.12); }
        if (T.pad) for (const off of [0, 2, 4, T.soft ? 6 : 4]) mnote(next + T.step * (T.soft ? 0 : T.steps / 2), midi(deg(T.scale, T.chords[b] + off)), T.step * (T.soft ? 3 : 1.2), T.pad, T.padVol || (T.soft ? 0.018 : 0.025));
        for (const [k, st] of T.drums) mnote(next + st * T.step, 0, 0.1, k, (DRUM_VOL[k] || (k === 'dum' ? (T.soft ? 0.12 : 0.3) : k === 'brush' ? 0.05 : 0.14)) * (T.lead === 'gambus' ? 0.9 : 1) * (T.drumVol || 1));
        if (b % 4 === 0 && !T.soft && T.gong !== false) mnote(next, midi(root - 24), 2.5, 'gong', 0.12);
        bar++; next += barLen;
      }
    };
  }
  A.music = {
    get playing() { return mus.on ? mus.name : null; },
    play(name = 'joget', vol = 0.85, xfade) {
      if (!ensure() || !TUNES[name]) return;
      A.music.stop(!xfade);   // xfade: the old tune fades out on its own bus while the new one fades in
      mus.bus = ctx.createGain(); mus.bus.gain.value = 0; mus.bus.connect(musBus);
      mus.bus.gain.setTargetAtTime(vol, ctx.currentTime, 0.6);
      mus.on = true; mus.name = name;
      const tick = schedule(name, ctx.currentTime + 0.1);
      tick(); mus.timer = setInterval(tick, 120);
    },
    stop(quick) {
      if (!mus.on) return; mus.on = false; clearInterval(mus.timer);
      const b = mus.bus; if (b && ctx) { b.gain.setTargetAtTime(0, ctx.currentTime, quick ? 0.05 : 0.6); setTimeout(() => b.disconnect(), quick ? 300 : 3000); }
    },
  };
  A._debug = () => ({ ctx, master, amb });
  A.splash = function () { if (!ensure()) return; A.noise(0.4, 1800, 0.18); };

  // Start the ambient layers (call after the audio is unlocked)
  A.debugPlaying = () => { if (!amb) return null; let total = 0, playing = 0; for (const k of Object.keys(amb)) { const v = amb[k]; if (v && typeof v.playing === 'boolean') { total++; if (v.playing) playing++; } } return { total, playing }; };
  A.debugLevels = () => { if (!amb) return null; const o = {}; for (const k of Object.keys(amb)) { const v = amb[k]; if (v && v.g && v.g.gain) o[k] = +v.g.gain.value.toFixed(4); } o.rain = rainGain ? +rainGain.gain.value.toFixed(4) : 0; o.rumble = rumbleGain ? +rumbleGain.gain.value.toFixed(4) : 0; o.bus = +amb.bus.gain.value.toFixed(2); o.state = ctx.state; return o; };
  A.ambStart = function () {
    if (!ensure() || amb) return;
    amb = { bus: ctx.createGain(), inBus: ctx.createGain(), t: 0, L: null, birdT: 2, inside: null, beatT: 0, clinkT: 0, chatterT: 0, dripT: 0, treeT: 0, treeAmt: 0, voices: [], white: loopNoise('white', 2) };
    amb.bus.gain.value = 1; amb.bus.connect(ambBus);
    amb.inBus.gain.value = 0; amb.inBus.connect(ambBus);
    amb.wind = layer('pink', 'lowpass', 420, 0.6);
    amb.gust = layer('pink', 'bandpass', 900, 0.9);
    amb.leaves = layer('white', 'bandpass', 4200, 0.8);
    amb.leaves2 = layer('white', 'highpass', 6500, 0.5);
    amb.fountain = layer('white', 'bandpass', 1500, 0.6);
    amb.fountainLo = layer('pink', 'lowpass', 500, 0.7);
    amb.sea = layer('brown', 'lowpass', 520, 0.6);
    amb.seaHiss = layer('white', 'bandpass', 2400, 0.5);
    amb.city = layer('brown', 'lowpass', 160, 0.7);
    amb.skid = layer('white', 'bandpass', 2800, 6);
    amb.voices = [engineVoice(), engineVoice(), engineVoice()];
    // interior beds
    amb.chatter = layer('pink', 'bandpass', 700, 1.4, amb.inBus);
    amb.fryer = layer('white', 'highpass', 3500, 0.7, amb.inBus);
    amb.hum = layer('brown', 'lowpass', 120, 1, amb.inBus);
  };
  // each kind of indoor place has its own background music (quiet). No music in the klinik or lokap, the gym and the club
  // have their own beats, and places of worship (masjid, tokong, kuil) stay quiet out of respect.
  A.tuneFor = function (kind) {
    if (!kind) return null;
    const base = String(kind).split('@')[0];
    if (/@garage$/.test(kind)) return 'drive';
    if (/^(club|klinik|lokap|gym|masjid|tokong|kuil)/.test(base)) return null;
    if (/^home_/.test(base)) return 'lofi';
    if (/^(tealuv|boostz|chagii|mcb|ktc)$/.test(base)) return 'ceria';
    if (/^(mamak|eat_|kopitiam|kandar|bkt|kuih)/.test(base)) return 'zapin';
    if (/^(badminton|pickleball|bowling|futsal|takraw)$/.test(base)) return 'arena';
    if (/^(mall\d|boutique_|clothes$|shoes$|joya$)/.test(base)) return 'mallpop';
    if (base === 'petshop' || base === 'petpara') return 'playful';
    if (/^(proten|motorshop|bengkel)$/.test(base)) return 'drive';
    if (base === 'jpj') return 'lift';
    return 'lounge';   // perabot, speedmart, street shops and anything new
  };
  A.tuneNames = () => Object.keys(TUNES);
  A.setInside = function (kind) {
    A.weatherInside(!!kind);
    if (!amb) return;
    amb.inside = kind || null;
    amb.bus.gain.setTargetAtTime(kind ? 0 : 1, ctx.currentTime, 0.4);   // indoors: the street, rain and wind are shut outside
    let pref = 'joget'; try { pref = localStorage.getItem('mgc-music') || 'joget'; } catch (e) { }
    const tune = pref === 'off' ? null : A.tuneFor(kind);
    if (tune) { if (A.music.playing !== tune) A.music.play(tune, TUNES[tune].vol || (tune === 'lounge' ? 0.5 : 0.32), true); } else if (A.music.playing) A.music.stop();
    amb.inBus.gain.setTargetAtTime(kind ? 1 : 0, ctx.currentTime, 0.4);
    amb.chatter.set(kind === 'mamak' ? 0.05 : kind === 'mcb' || kind === 'ktc' ? 0.035 : 0, 0.5);
    amb.fryer.set(kind === 'mcb' || kind === 'ktc' ? 0.012 : kind === 'mamak' ? 0.006 : 0, 0.5);
    amb.hum.set(kind === 'lokap' ? 0.06 : kind === 'gym' ? 0.03 : 0.02, 0.5);
  };

  /* Per-frame update.
     L: listener {x, z, yaw} (camera position/facing).
     env: { trees:[{x,z}], fountain:{x,z}, lake:{x,z,rx,rz}, ext, cars:[{x,z,speed}], walking, running, surface, skid, dt, peds:[{x,z,name}], driving } */
  A.ambUpdate = function (L, env) {
    if (!amb || !ctx || ctx.state !== 'running') return;
    const dt = env.dt || 0.016; amb.t += dt; amb.L = L;
    const T = amb.t, now = ctx.currentTime;
    // --- wind with slow gusts; shared with the tree-sway shader so leaves move with what you hear
    const gust = MGC.gust ? MGC.gust(env.time ?? T) : 0.5;
    amb.gustLevel = gust;
    const edge = env.coast ? Math.max(0, env.coast.at(L.x, L.z) - Math.hypot(L.x, L.z)) : env.ext ? Math.max(0, env.ext - Math.max(Math.abs(L.x), Math.abs(L.z))) : 50;   // open to the wind by the sea
    const open = 1 + Math.max(0, 1 - edge / 30) * 0.8;
    amb.wind.set(0.011 * open * (0.25 + gust * 0.95));   /* a soft breeze that comes and goes (it used to be a constant hiss) */ amb.wind.f.frequency.setTargetAtTime(300 + gust * 350, now, 0.4);
    amb.gust.set(0.007 * gust * gust * gust * open); amb.gust.f.frequency.setTargetAtTime(600 + gust * 900, now, 0.5);
    // --- trees: rustle scales with nearby tree count and the gusts
    amb.treeT -= dt;
    if (amb.treeT <= 0 && env.trees) {
      amb.treeT = 0.3; let w = 0, px = 0;
      for (const t of env.trees) { const sp = spatial(L, t.x, t.z, 7); if (sp.d < 22) { w += sp.vol; px += sp.pan * sp.vol; } }
      amb.treeAmt = Math.min(1.6, w); amb.treePan = w ? px / w : 0;
    }
    const rust = amb.treeAmt * (0.25 + gust * 0.9);
    amb.leaves.set(0.011 * rust); amb.leaves2.set(0.003 * rust * gust); amb.leaves.panTo(amb.treePan || 0);
    // --- fountain + lake water
    if (env.fountain) {
      const sp = spatial(L, env.fountain.x, env.fountain.z, 7);
      const jitter = 0.85 + Math.random() * 0.3;
      amb.fountain.set(0.07 * sp.vol * jitter, 0.05); amb.fountainLo.set(0.04 * sp.vol, 0.2); amb.fountain.panTo(sp.pan); amb.fountainLo.panTo(sp.pan);
    }
    // --- sea: waves swell near the coast of the island
    const coast = 0;   // no sea any more: the city is fenced in
    const swell = 0.5 + 0.5 * Math.sin(T * 0.55) * Math.sin(T * 0.23 + 2);
    amb.sea.set(0.07 * coast * (0.4 + swell)); amb.seaHiss.set(0.015 * coast * swell * swell);
    // --- city hum (quieter by the sea and in the park)
    amb.city.set(0.018 * (1 - Math.min(1, amb.treeAmt) * 0.3));
    // --- tyre squeal while drifting
    amb.skid.set(0.03 * Math.min(1, env.skid || 0), 0.05);
    // --- birds chirp near trees in the daytime
    amb.birdT -= dt;
    if (amb.birdT <= 0) {
      amb.birdT = 1.5 + Math.random() * 4;
      if (!amb.inside && amb.treeAmt > 0.25) {
        const base = 2400 + Math.random() * 1600, n = 2 + Math.floor(Math.random() * 4), pan = (Math.random() * 2 - 1) * 0.7, v = 0.02 * Math.min(1, amb.treeAmt);
        for (let i = 0; i < n; i++) chirp(now + i * 0.11, base * (1 + Math.random() * 0.2), base * (1.3 + Math.random() * 0.4), 0.08, v, pan);
      }
    }
    // --- traffic: 3 engine voices follow the nearest NPC cars
    const cars = (env.cars || []).map(c => ({ c, sp: spatial(L, c.x, c.z, 9) })).filter(o => o.sp.d < 45).sort((a, b) => a.sp.d - b.sp.d);
    amb.voices.forEach((v, i) => {
      const o = cars[i];
      if (!o) { v.g.gain.setTargetAtTime(0, now, 0.3); return; }
      const sp = Math.abs(o.c.speed || 0), f = 34 + sp * 5.5;
      v.o.frequency.setTargetAtTime(f, now, 0.1); v.o2.frequency.setTargetAtTime(f * 0.5, now, 0.1);
      v.lp.frequency.setTargetAtTime(260 + sp * 45, now, 0.1);
      v.g.gain.setTargetAtTime(0.045 * o.sp.vol * (0.45 + Math.min(1, sp / 10) * 0.55), now, 0.15);
      if (v.pan) v.pan.pan.setTargetAtTime(o.sp.pan, now, 0.1);
    });
    // --- footsteps on foot
    if (env.walking > 0.3 && !env.driving) {
      // same cadence as the walk animation (one footfall every half leg swing)
      amb.stepD = (amb.stepD || 0) + dt * (4 + env.walking * 1.6);
      if (amb.stepD > Math.PI) { amb.stepD -= Math.PI; A.step(env.surface, env.walking > 6 ? 1.2 : 0.9); }
    } else amb.stepD = Math.PI * 0.8;
    // --- pedestrians mumble when you walk past
    amb.chatterT -= dt;
    if (amb.chatterT <= 0 && env.peds && !amb.inside) {
      amb.chatterT = 2.5 + Math.random() * 4;
      const near = env.peds.filter(p => Math.hypot(p.x - L.x, p.z - L.z) < 9);
      if (near.length) { const p = near[Math.floor(Math.random() * near.length)]; A.babbleAt(['Hai!', 'Eh, makan dah?', 'Panas gila hari ni', 'Jom lepak mamak', 'Wah, cantik kereta', 'Haiya, jam lagi'][Math.floor(Math.random() * 6)], p.name, p.x, p.z); }
    }
    // --- interior one-shots
    if (amb.inside) {
      amb.clinkT -= dt;
      if ((amb.inside === 'mamak' || amb.inside === 'mcb' || amb.inside === 'ktc') && amb.clinkT <= 0) {
        amb.clinkT = 0.6 + Math.random() * 1.8;
        if (Math.random() < 0.55) hit(now, 2200 + Math.random() * 1800, 0.25, 0.02, 'sine'); // spoon on glass
        else { const nm = 'npc' + Math.floor(Math.random() * 9); A.babble(['Teh tarik satu!', 'Roti kosong dua', 'Boss, kira!', 'Milo ais ah', 'Tapau ya'][Math.floor(Math.random() * 5)], nm, { near: 0.35, pan: Math.random() * 1.4 - 0.7, fast: true, max: 20 }); }
      }
      if (amb.inside === 'gym') { // 120 bpm beat
        amb.beatT -= dt;
        if (amb.beatT <= 0) {
          amb.beatT += 0.5; amb.bar = ((amb.bar || 0) + 1) % 8;
          hit(now, 110, 0.25, 0.2, 'sine'); hit(now + 0.25, 7000, 0.05, 0.03);
          if (amb.bar % 2 === 1) hit(now, 1800, 0.12, 0.04);
          const bass = [55, 55, 65.4, 49][Math.floor(amb.bar / 2)]; hit(now + 0.25, bass, 0.22, 0.05, 'triangle');
        }
      }
      if (amb.inside === 'lokap') { amb.dripT -= dt; if (amb.dripT <= 0) { amb.dripT = 1.8 + Math.random() * 3; hit(now, 1400 + Math.random() * 500, 0.12, 0.03, 'sine'); } }
    }
  };
})();
