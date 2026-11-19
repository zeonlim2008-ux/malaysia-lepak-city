// After a server wipe, this browser may still hold the old character (local save + cloud code)
// and a login token for a deleted account. When the epoch changes, drop those so a new
// sign-in starts a fresh game. Language and settings are kept.
(function () {
  const EPOCH = '2026-11-15-wipe';
  const KEY = 'mgc-data-epoch';
  try {
    if (localStorage.getItem(KEY) === EPOCH) return;
    ['mgc-save-v1', 'mgc-cloud-code', 'mgc-auth', 'mgc-pending-char', 'mgc-after-login'].forEach(function (k) {
      localStorage.removeItem(k);
    });
    try { sessionStorage.removeItem('mgc-welcome'); } catch (e) {}
    localStorage.setItem(KEY, EPOCH);
  } catch (e) {}
})();
