// Cloud saves, so progress follows you between phone and computer.
// - On the Claude play link: the artifact's private per-person database (data/users/<your id>/saves/main), when you are signed in.
// - On your own server (server/server.js): /api/save with a personal save code you can type on another device.
// - Otherwise (GitHub Pages, opened from a file): local browser save only.
(function () {
  const MGC = (window.MGC = window.MGC || {});
  const CODE_KEY = 'mgc-cloud-code';
  const timeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
  let dbRef = null, uid = null;
  let mode = null, ref = null, code = null, lastJson = '', pending = null, pushT = null;
  let suspended = false, warnedBig = false;
  // syncedAt: the savedAt of the cloud copy this device last loaded or wrote. Every write says which copy it builds on
  // (&base=), so a device that wasn't told another one took over (a phone tab asleep in the background, an old tab)
  // can't overwrite newer progress from elsewhere: the server refuses it (409 stale) and this game reloads the newer one.
  let syncedAt = 0, takeUntil = 0;   // takeUntil: "Play here" was chosen: for a short while this page's writes win over another copy
  function suspend() { suspended = true; pending = null; if (pushT) clearTimeout(pushT); pushT = null; }
  const randCode = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 8; i++) s += a[Math.floor(Math.random() * a.length)]; return s.slice(0, 4) + '-' + s.slice(4); };
  const serverBase = () => (window.MGC_SERVER === 'auto' && /^https?:$/.test(location.protocol)) ? '' : null;

  async function init() {
    // 1) Claude play link: per-person private database
    try {
      if (window.claude && typeof window.claude.use === 'function') {
        const [db, user] = await timeout(Promise.all([window.claude.use('db'), window.claude.use('user')]), 6000) || [];
        if (db && user) {
          const id = await timeout(user.id(), 4000);
          if (id) { ref = db.doc('data/users/' + id + '/saves/main'); dbRef = db; uid = id; mode = 'claude'; return mode; }
        }
      }
    } catch (e) { /* no database here */ }
    // 2) own server
    if (serverBase() !== null) {
      try {
        const r = await timeout(fetch('/api/ping'), 3000);
        if (r && r.ok) {
          try { code = localStorage.getItem(CODE_KEY); } catch (e) { }
          if (!code) { code = randCode(); try { localStorage.setItem(CODE_KEY, code); } catch (e) { } }
          mode = 'server'; return mode;
        }
      } catch (e) { }
    }
    return null;
  }
  async function load() {
    try {
      if (mode === 'claude') {
        const snap = await timeout(ref.get(), 6000);
        if (snap && snap.exists) { const d = snap.data(); return d && d.json ? JSON.parse(d.json) : null; }
      } else if (mode === 'server') {
        const r = await timeout(fetch('/api/save?code=' + encodeURIComponent(code)), 5000);
        if (r && r.ok) { const j = await r.json(); if (j && j.v === 1) { syncedAt = +j.savedAt || 0; return j; } return null; }
        if (r && r.status === 404) syncedAt = 0;
      }
    } catch (e) { }
    return null;
  }
  let writes = Promise.resolve();
  function write(json, opts) {
    const targetCode = code;
    writes = writes.then(() => performWrite(json, targetCode, opts));
    return writes;
  }
  async function performWrite(json, targetCode, opts) {
    try {
      if (mode === 'claude') await ref.set({ json, at: Date.now() });
      else if (mode === 'server') {
        let at = 0; try { at = +JSON.parse(json).savedAt || 0; } catch (e) { }
        const q = '/api/save?code=' + encodeURIComponent(targetCode) + (opts && opts.reset ? '&reset=1' : '') + (syncedAt && !(opts && opts.reset) ? '&base=' + syncedAt : '') + (Date.now() < takeUntil ? '&take=1' : '') + (MGC.VERSION ? '&cv=' + encodeURIComponent(MGC.VERSION) : '');   // &cv= this game's version: the server holds an older game to the old business rules
        const response = await fetch(q, { method: 'POST', headers: { 'content-type': 'application/json' }, body: json });
        // the server cut back values that aren't possible in play (an edited save): take its numbers, or the edit
        // would creep back in a little with every autosave
        if (response.ok) { syncedAt = at; try { const j = await response.json(); if (j && j.fix && MGC.onSaveFix) MGC.onSaveFix(j.fix); } catch (e) { } }
        // a save with a character reached the server: link it to the account when the account has no real game yet (js/account.js)
        if (response.ok && MGC.account && MGC.account.linkCloud) MGC.account.linkCloud(targetCode, json);
        // the owner reset this save: this game is the old one, so stop saving it and load the reset one
        else if (response.status === 409) { try { const j = await response.json(); if (j && j.reset) { suspended = true; if (MGC.onSaveReset) MGC.onSaveReset(); } else if (j && j.stale) { suspended = true; if (MGC.onSaveStale) MGC.onSaveStale(); } } catch (e) { } }
        return response.ok;
      }
      return true;
    } catch (e) { return false; }
  }
  // debounced: at most one cloud write every 20 s, and only when the save changed
  function push(state) {
    if (!mode || suspended) return;
    const json = JSON.stringify(state);
    if (json.length > 200000) { if (!warnedBig) { warnedBig = true; if (MGC.onCloudWarn) MGC.onCloudWarn('Your save is too big for cloud sync, so it is only saved on this device. Sell or store some items to shrink it.'); } return; }
    warnedBig = false;
    if (json === lastJson) return;
    pending = json;
    if (pushT) return;
    pushT = setTimeout(async () => { pushT = null; const j = pending; pending = null; if (j && j !== lastJson && await write(j)) lastJson = j; }, 20000);
  }
  function flush() { if (pending && mode && !suspended) { const j = pending; pending = null; write(j).then(ok => { if (ok) lastJson = j; }); } }
  // ---------- unique in-game names (IGN) ----------
  // checked against: players online right now, the game server's name registry (own server), and the shared igns/ table (Claude link)
  const ignKey = n => String(n || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 18);
  const ignDoc = n => 'igns/' + ignKey(n).replace(/[^a-z0-9]+/g, '_');
  MGC.ign = {
    key: ignKey,
    async check(name) {
      const k = ignKey(name); if (!k) return { ok: false, msg: 'Enter a name first' };
      if (k.length < 2) return { ok: false, msg: 'Name needs at least 2 letters' };
      if (MGC.chatFilter && MGC.chatFilter.clean(String(name).trim()) !== String(name).trim()) return { ok: false, msg: 'Please pick a polite name.' };
      if ((MGC.onlineNames ? MGC.onlineNames() : []).some(n => ignKey(n) === k)) return { ok: false, msg: `"${name}" is being used by a player online. Pick another name.` };
      try {
        if (mode === 'server') { const r = await timeout(fetch('/api/ign?name=' + encodeURIComponent(name) + '&code=' + encodeURIComponent(code || '')), 4000); if (r && r.ok) { const j = await r.json(); if (j.taken) return { ok: false, msg: `"${name}" is already taken. Try another IGN.` }; } }
        else if (mode === 'claude' && dbRef) { const snap = await timeout(dbRef.doc(ignDoc(name)).get(), 4000); if (snap && snap.exists && (snap.data() || {}).uid !== uid) return { ok: false, msg: `"${name}" is already taken. Try another IGN.` }; }
      } catch (e) { /* offline: allow */ }
      return { ok: true };
    },
    async claim(name) {
      try {
        if (mode === 'server') await timeout(fetch('/api/ign', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, code }) }), 4000);
        else if (mode === 'claude' && dbRef) await timeout(dbRef.doc(ignDoc(name)).set({ uid, name: String(name).slice(0, 18), at: Date.now() }), 4000);
      } catch (e) { /* not allowed here (view-only) or offline */ }
    },
    // does this IGN exist (for adding friends who are offline)?
    async exists(name) {
      const k = ignKey(name); if (!k) return false;
      if ((MGC.onlineNames ? MGC.onlineNames() : []).some(n => ignKey(n) === k)) return true;
      try {
        if (mode === 'server') { const r = await timeout(fetch('/api/ign?name=' + encodeURIComponent(name) + '&code=-'), 4000); if (r && r.ok) return !!(await r.json()).taken; }
        else if (mode === 'claude' && dbRef) { const snap = await timeout(dbRef.doc(ignDoc(name)).get(), 4000); return !!(snap && snap.exists); }
      } catch (e) { }
      return null;   // unknown (no registry here)
    },
    // the IGN as its owner wrote it ("bala" -> "Bala"), or null when there's no such player (server only)
    async lookup(name) {
      const k = ignKey(name); if (!k) return null;
      const on = (MGC.onlineNames ? MGC.onlineNames() : []).find(n => ignKey(n) === k); if (on) return on;
      try { if (mode === 'server') { const r = await timeout(fetch('/api/ign?name=' + encodeURIComponent(name) + '&code=-'), 4000); if (r && r.ok) { const j = await r.json(); return j.taken ? (j.name || String(name).trim().slice(0, 18)) : null; } } } catch (e) { }
      return null;
    },
  };
  // 📱 Mesej: direct messages by IGN (server/dm.js). Only on our own server (the save code is who you are there).
  const postJ = (url, body) => timeout(fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), 6000);
  MGC.dm = {
    get ready() { return mode === 'server' && !!code; },
    async list(since = 0) {
      if (mode !== 'server' || !code) return null;
      try { const r = await timeout(fetch('/api/dm?code=' + encodeURIComponent(code) + '&since=' + (+since || 0)), 6000); return r && r.ok ? await r.json() : null; } catch (e) { return null; }
    },
    async send(to, text) {
      if (mode !== 'server' || !code) return { ok: false, error: 'Messages need the online server.' };
      try { const r = await postJ('/api/dm', { code, to, text }); if (!r) return { ok: false, error: 'No connection. Try again.' }; const j = await r.json().catch(() => ({})); return r.ok ? j : { ok: false, error: j.error || 'Could not send.' }; }
      catch (e) { return { ok: false, error: 'No connection. Try again.' }; }
    },
    async read(withName) { if (mode !== 'server' || !code) return; try { await postJ('/api/dm/read', { code, with: withName }); } catch (e) { } },
    async block(name, on) { if (mode !== 'server' || !code) return; try { await postJ('/api/dm/block', { code, name, on: !!on }); } catch (e) { } },
    async report(name) {
      if (mode !== 'server' || !code) return { ok: false, error: 'Messages need the online server.' };
      try { const r = await postJ('/api/dm/report', { code, name }); if (!r) return { ok: false, error: 'No connection. Try again.' }; const j = await r.json().catch(() => ({})); return r.ok ? j : { ok: false, error: j.error || 'Could not send the report.' }; }
      catch (e) { return { ok: false, error: 'No connection. Try again.' }; }
    },
  };
  MGC.cloud = {
    init, load, push, flush,
    stop() { suspend(); },
    takeOver(ms) { takeUntil = Date.now() + (ms || 60000); },   // this device was taken over by another sign-in: never write its (now stale) save again
    async payBail(peer, target, state, amount) {
      if (mode !== 'server' || suspended) return { ok: false, error: 'Friend bail requires a connected game server.' };
      suspend(); let uncertain = false;
      try {
        if (!await write(JSON.stringify(state))) return { ok: false, error: 'Could not save your wallet. Payment cancelled.' };
        const requestId = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
        const body = JSON.stringify({ code, peer, target, amount, requestId });
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const response = await fetch('/api/bail', { method: 'POST', headers: { 'content-type': 'application/json' }, body });
            return await response.json();
          } catch (e) { if (attempt < 2) await new Promise(r => setTimeout(r, 1000)); }
        }
        uncertain = true;
        return { ok: false, uncertain: true, error: 'Reconnecting to confirm the payment…' };
      } finally { if (!uncertain) suspended = false; }
    },
    // a new game: overwrite the cloud copy so it is not restored on the next visit
    async reset() {
      suspend();
      if (!mode) return true;
      const j = JSON.stringify({ v: 1, savedAt: Date.now() });
      // Serialized behind any in-flight save so old progress cannot win the reset.
      const ok = await write(j, { reset: true });
      if (ok) lastJson = j; else suspended = false;
      return ok;
    },
    get mode() { return mode; },
    get syncedAt() { return syncedAt; },
    get code() { return code; },
    // server mode: switch to another device's code (then reload to pick up that save)
    async useCode(c) {
      c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (mode !== 'server' || c.length !== 8) return false;
      const nextCode = c.slice(0, 4) + '-' + c.slice(4);
      try {
        const r = await timeout(fetch('/api/save?code=' + encodeURIComponent(nextCode)), 5000);
        if (!r || !r.ok) return false;
        const nextSave = await r.json();
        if (!nextSave || nextSave.v !== 1 || !nextSave.app || !nextSave.car || !nextSave.player) return false;
        localStorage.setItem(CODE_KEY, nextCode);
      } catch (e) { return false; }
      // Discard this session's queued writes before adopting the destination code.
      suspend(); code = nextCode;
      return true;
    },
  };
})();
