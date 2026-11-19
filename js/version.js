// Build version (shown in Settings and sent with crash reports). Each release: npm run release (0.5.9 → 0.5.10 → 0.5.11 …; it updates package.json too).
(function() {
    const MGC = (window.MGC = window.MGC || {});
    MGC.VERSION = '0.6.12';
    // developer mode: only when served from this computer (local server or browser smoke tests)
    MGC.DEV = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
    // crash reports: the first few JavaScript errors per session go to the game server (if there is one), so the owner can see what players hit
    let sent = 0;
    const post = (msg, stack, where) => {
        if (sent >= 5 || !/^https?:/.test(location.protocol) || location.hostname.endsWith('github.io'))
            return;
        sent++;
        try {
            fetch('/api/err', {
                method: 'POST',
                headers: {
                    'content-type': 'application/json'
                },
                body: JSON.stringify({
                    v: MGC.VERSION,
                    ua: navigator.userAgent,
                    msg: String(msg).slice(0, 300),
                    stack: String(stack || '').slice(0, 600),
                    where
                }),
                keepalive: true
            }).catch( () => {}
            );
        } catch (e) {}
    }
    ;
    addEventListener('error', e => post(e.message, e.error && e.error.stack, (e.filename || '').split('/').pop() + ':' + e.lineno));
    addEventListener('unhandledrejection', e => post('promise: ' + (e.reason && e.reason.message || e.reason), e.reason && e.reason.stack, 'promise'));
    MGC.reportError = post;
}
)();
