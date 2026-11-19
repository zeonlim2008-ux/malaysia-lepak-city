// 🎤 Voice chat: hold to talk, heard by players near you (louder up close, fading out by ~35 m, only in the same place).
// Browsers connect straight to each other (WebRTC); players on networks that block that go through the relay (TURN) that
// the server describes at /api/voice/ice. The game server only passes the set-up messages along ('sig'), never the voice.
// Off until you switch it on (the first press asks for the microphone). Anyone can be muted from the voice panel.
(function () {
  const MGC = (window.MGC = window.MGC || {});
  const HEAR_FULL = 8, HEAR_MAX = 35, CONNECT = 40, DROP = 55, MAX_LINKS = 8;
  MGC.makeVoice = function (net, hud, getMe) {
    const V = { on: false, talking: false, links: new Map(), muted: new Set(), ice: null, relay: false };
    let mic = null, ctx = null, iceAt = 0, lastErr = '';
    const supported = !!(window.RTCPeerConnection && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    V.supported = supported;
    // say what actually stopped the microphone (they all used to show the same "allow the mic" line)
    const isMac = /Mac/.test(navigator.platform || navigator.userAgent), isWin = /Win/.test(navigator.platform || navigator.userAgent);
    function micWhy(e) {
      const n = e && e.name;
      if (n === 'NotAllowedError' || n === 'PermissionDeniedError' || n === 'SecurityError')
        return '🎤 The microphone is blocked. ' + (isMac ? 'Mac: System Settings → Privacy & Security → Microphone → switch on your browser (then quit and reopen the browser). ' : isWin ? 'Windows: Settings → Privacy → Microphone → allow apps and your browser. ' : '') + 'Also check the 🔒 / ⓘ icon next to the address → Microphone → Allow, then reload.';
      if (n === 'NotFoundError' || n === 'DevicesNotFoundError' || n === 'OverconstrainedError') return '🎤 No microphone found. Plug one in (or pick it in your computer\'s sound settings), then try again.';
      if (n === 'NotReadableError' || n === 'TrackStartError' || n === 'AbortError') return '🎤 The microphone is busy or switched off: close other apps using it (Zoom, Discord, Teams…) and try again.' + (isWin ? ' On Windows also check Settings → Privacy → Microphone.' : '');
      if (n === 'NotSupportedError' || n === 'TypeError') return '🎤 This browser won\'t open the mic here. Use the https:// site or http://localhost (not an IP address), in an up-to-date Chrome, Edge, Safari or Firefox.';
      return '🎤 Could not start the microphone (' + (n || 'unknown error') + '). Allow the mic for this site, then reload and try again.';
    }
    async function getIce() {
      if (V.ice && Date.now() - iceAt < 3 * 3600e3) return V.ice;
      try { const r = await fetch('/api/voice/ice', { cache: 'no-store' }); const j = await r.json(); V.ice = j.iceServers || []; V.relay = !!j.relay; }
      catch (e) { V.ice = [{ urls: ['stun:stun.l.google.com:19302'] }]; V.relay = false; }
      iceAt = Date.now(); return V.ice;
    }
    // switch voice on: microphone (with echo cancelling) + an audio context, both from a tap (browsers require it)
    V.enable = async () => {
      if (!window.isSecureContext) { hud.toast('🎤 Browsers only allow the mic on https:// or http://localhost. Open the game at http://localhost:PORT (not the 192.168… / IP address) or on your https site.', 'bad', { long: true }); return false; }
      if (!supported) { hud.toast('🎤 Voice chat does not work in this browser.', 'bad'); return false; }
      if (!net.online || !net.canSig()) { hud.toast('🎤 Voice chat needs the online game (play on the website with friends).', 'bad'); return false; }
      try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
      catch (e) { hud.toast(micWhy(e), 'bad', { long: true }); console.warn('[voice] getUserMedia', e && e.name, e && e.message); return false; }
      mic.getAudioTracks().forEach(t => (t.enabled = false));   // silent until you hold the button
      try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') await ctx.resume(); } catch (e) { }
      await getIce();
      V.on = true; hud.toast('🎤 Voice chat on. Hold the 🎤 button (or the ` key) to talk. Players near you will hear you.', 'good');
      return true;
    };
    V.disable = () => {
      V.on = false; V.talk(false);
      for (const id of [...V.links.keys()]) close(id);
      if (mic) { mic.getTracks().forEach(t => t.stop()); mic = null; }
    };
    V.talk = on => {
      on = !!on && V.on; if (on === V.talking) return; V.talking = on;
      if (mic) mic.getAudioTracks().forEach(t => (t.enabled = on));
      if (on && ctx && ctx.state === 'suspended') ctx.resume().catch(() => { });
    };
    V.mute = (peer, m) => { if (m) V.muted.add(peer); else V.muted.delete(peer); const L = V.links.get(peer); if (L && L.gain) L.gain.gain.value = 0; };
    // one link per nearby player; the lower id makes the offer so the two never both start
    function link(peer) {
      const pc = new RTCPeerConnection({ iceServers: V.ice || [], iceTransportPolicy: V.forceRelay ? 'relay' : 'all' });   // (forceRelay: a test of the relay path)
      const L = { pc, peer, gain: null, el: null, made: performance.now(), state: 'new' };
      V.links.set(peer, L);
      if (mic) mic.getAudioTracks().forEach(t => pc.addTrack(t, mic));
      pc.onicecandidate = e => { if (e.candidate) net.sig(peer, { k: 'ice', c: e.candidate.toJSON() }); };
      pc.ontrack = e => {
        const st = e.streams[0] || new MediaStream([e.track]);
        // Chrome only feeds a remote WebRTC stream into Web Audio once it is attached to a (muted) media element
        const el = new Audio(); el.muted = true; el.srcObject = st; el.play().catch(() => { }); L.el = el;
        try { const src = ctx.createMediaStreamSource(st), g = ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(ctx.destination); L.gain = g; L.src = src; }
        catch (err) { el.muted = false; L.el = el; }   // no Web Audio: play it straight (no distance fade)
      };
      pc.onconnectionstatechange = () => { L.state = pc.connectionState; if (pc.connectionState === 'failed' || pc.connectionState === 'closed') { close(peer); L.failedAt = performance.now(); failed.set(peer, performance.now()); } };
      return L;
    }
    const failed = new Map();
    function close(peer) {
      const L = V.links.get(peer); if (!L) return; V.links.delete(peer);
      try { L.pc.close(); } catch (e) { } try { if (L.src) L.src.disconnect(); if (L.gain) L.gain.disconnect(); } catch (e) { } if (L.el) { L.el.srcObject = null; }
    }
    async function call(peer) {
      const L = link(peer);
      try { const o = await L.pc.createOffer({ offerToReceiveAudio: true }); await L.pc.setLocalDescription(o); net.sig(peer, { k: 'offer', s: L.pc.localDescription.sdp }); }
      catch (e) { close(peer); }
    }
    net.onSig = async (from, d) => {
      if (!V.on || !d || typeof d !== 'object') return;
      let L = V.links.get(from);
      try {
        if (d.k === 'offer' && typeof d.s === 'string') {
          if (L && L.pc.signalingState !== 'stable') { if (net.myPeer < from) return; close(from); L = null; }   // both offered at once: the lower id's offer wins
          if (!L) L = link(from);
          await L.pc.setRemoteDescription({ type: 'offer', sdp: d.s });
          const a = await L.pc.createAnswer(); await L.pc.setLocalDescription(a);
          net.sig(from, { k: 'answer', s: L.pc.localDescription.sdp });
          for (const c of L.pending || []) L.pc.addIceCandidate(c).catch(() => { }); L.pending = null;
        } else if (d.k === 'answer' && L && typeof d.s === 'string' && L.pc.signalingState === 'have-local-offer') {
          await L.pc.setRemoteDescription({ type: 'answer', sdp: d.s });
          for (const c of L.pending || []) L.pc.addIceCandidate(c).catch(() => { }); L.pending = null;
        } else if (d.k === 'ice' && d.c && L) {
          if (!L.pc.remoteDescription) (L.pending || (L.pending = [])).push(d.c); else await L.pc.addIceCandidate(d.c).catch(() => { });
        } else if (d.k === 'bye') close(from);
      } catch (e) { lastErr = String(e && e.message || e); }
    };
    // every frame: link up with nearby voice players, drop far ones, and set each one's volume by distance
    let scanT = 0;
    V.tick = dt => {
      if (!V.on) return;
      const me = getMe(), rs = net.remotes();
      scanT -= dt;
      if (scanT <= 0) {
        scanT = 0.5;
        for (const [peer] of V.links) { const r = rs.find(q => q.peer === peer); if (!r || !r.vc || r.space !== me.space || Math.hypot(r.x - me.x, r.z - me.z) > DROP) { net.sig(peer, { k: 'bye' }); close(peer); } }
        const near = rs.filter(r => r.vc && r.space === me.space && !V.links.has(r.peer) && Math.hypot(r.x - me.x, r.z - me.z) < CONNECT && !(performance.now() - (failed.get(r.peer) || -1e9) < 30000))
          .sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
        for (const r of near) { if (V.links.size >= MAX_LINKS) break; if (net.myPeer < r.peer) call(r.peer); }   // (the other side calls when its id is lower)
      }
      for (const [peer, L] of V.links) {
        if (!L.gain) continue;
        const r = rs.find(q => q.peer === peer); let v = 0;
        if (r && !V.muted.has(peer) && !net.muted.has(peer) && r.space === me.space) { const d = Math.hypot(r.x - me.x, r.z - me.z); v = d <= HEAR_FULL ? 1 : Math.max(0, 1 - (d - HEAR_FULL) / (HEAR_MAX - HEAR_FULL)); }
        L.gain.gain.value += (v * 1.4 - L.gain.gain.value) * Math.min(1, dt * 8);
      }
    };
    V.info = () => ({ on: V.on, talking: V.talking, relay: V.relay, links: [...V.links.values()].map(L => ({ peer: L.peer, state: L.pc.connectionState, ice: L.pc.iceConnectionState, vol: L.gain ? +L.gain.gain.value.toFixed(2) : null })), err: lastErr });
    return V;
  };
})();
