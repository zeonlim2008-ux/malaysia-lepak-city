// Where multiplayer connects when the game is opened from your own website.
// 'auto' = the same server that serves the game (server/server.js, e.g. on Render).
// GitHub Pages only hosts files (no game server), so there the game plays solo,
// unless you paste your Render address here, e.g. 'wss://malaysia-gta-city.onrender.com/ws'.
window.MGC_SERVER = location.hostname.endsWith('github.io') ? '' : 'auto';

// ❤️ Donate button (bottom menu bar). Players donate to you to help pay the server.
//   link:      your online donation link (Stripe Payment Link, ToyyibPay / Billplz bill, Ko-fi, Buy Me a Coffee…), must start with https://
//   linkLabel: text on that button
//   qr:        your DuitNow QR image saved in the game folder, e.g. 'donate-qr.png' (any Malaysian bank app or TNG eWallet can scan it)
//   cost:      optional, shown in the popup, e.g. 'about RM 40 a month'
// With nothing set, the popup says donations open soon.
window.MGC_SUPPORT = {
  link: '',
  linkLabel: '💳 Donate online (card / FPX / e-wallet)',
  qr: '',
  cost: '',
};
