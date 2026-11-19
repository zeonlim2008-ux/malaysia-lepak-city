// Heads-up display: bars, money, crime stars, minimap, prompts, toasts, panels.
(function() {
    const MGC = (window.MGC = window.MGC || {});
    const $ = (s, r=document) => r.querySelector(s);

    const HTML = `
  <div class="hud-tl">
    <div class="lvl" id="hudLvl" title="Level">1</div>
    <div class="bars">
      <em class="bl hp" title="HP: your health. At 0 you faint" data-trt="HP: your health. At 0 you faint">HP</em><div class="bar hp" title="HP: your health. At 0 you faint" data-trt="HP: your health. At 0 you faint"><i id="hudHp"></i><span id="hudHpTxt">100</span></div>
      <em class="bl st" title="Stamina: running uses it, it refills when you walk or rest" data-trt="Stamina: running uses it, it refills when you walk or rest">STA</em><div class="bar st" title="Stamina: running uses it, it refills when you walk or rest" data-trt="Stamina: running uses it, it refills when you walk or rest"><i id="hudSt"></i></div>
      <em class="bl xp" title="EXP: fills up to the next level" data-trt="EXP: fills up to the next level">EXP</em><div class="bar xp" title="EXP: fills up to the next level" data-trt="EXP: fills up to the next level"><i id="hudXp"></i></div>
      <div class="row2"><b id="hudMoney"></b><span class="stars" id="hudStars" aria-label="Crime stars"></span></div>
    </div>
  </div>
  <div class="hud-tr">
    <canvas id="minimap" width="360" height="360" aria-label="Minimap (tap for the big map)"></canvas>
    <button class="mm-legend" id="mmLegend" aria-label="Map icon guide">?</button>
    <button class="shop-fab" id="btnShop" aria-label="Shop: limited cosmetic bundles"><i class="sf-ring"></i><i class="sf-gem">✨</i><b>SHOP</b><em class="sf-new">NEW</em><i class="sf-spark s1"></i><i class="sf-spark s2"></i><i class="sf-spark s3"></i></button>
    <div class="district">KLCC · District 01</div>
    <div class="clock-chip" id="clockChip" aria-live="off"><b><span id="clkTime">--:--</span><i id="clkTemp"></i></b><small id="clkDate"></small></div>
    <div class="online" id="online" hidden>👥 <b id="onlineN">1</b></div>
    <div class="netinfo" id="netInfo" hidden aria-live="off"><span id="niPing">-- ms</span><i>·</i><span id="niFps">-- fps</span></div>
  </div>
  <div class="hud-bl">
    <button class="tracker" id="tracker" aria-label="Quest: tap for GPS route"><small id="trkTitle"></small><span id="trkStep"></span><em id="trkGps">📍 Tap for GPS route</em></button>
    <div class="btnrow">
      <button class="hb hb-fold" id="btnFold" data-icon="◀" aria-label="Hide quest and menu" aria-expanded="true"></button>
      <button class="hb" id="btnQuest" data-icon="📜" aria-label="Quest"><b>J</b> <span>Quest</span></button>
      <button class="hb" id="btnNews" data-icon="📢" aria-label="Announcements"><b>📢</b> <span>Pengumuman</span><i class="pet-n news-n" id="newsN" hidden>0</i></button>
      <button class="hb" id="btnLeader" data-icon="🏆" aria-label="Leaderboard: top 3 players"><b>🏆</b> <span>Ranking</span></button>
      <button class="hb" id="btnInv" data-icon="🎒" aria-label="Inventory"><b>I</b> <span>Inventory</span></button>
      <button class="hb" id="btnStats" data-icon="📊" aria-label="Stats"><b>📊</b> <span>Stats</span></button>
      <button class="hb" id="btnVeh" data-icon="🚗" aria-label="Vehicle"><b>🚗</b> <span>Vehicle</span></button>
      <button class="hb" id="btnChat" data-icon="💬" aria-label="Chat"><b>↵</b> <span>Chat</span></button>
      <button class="hb" id="btnHelp" data-icon="❓" aria-label="Help"><b>H</b> <span>Help</span></button>
      <button class="hb" id="btnSettings" data-icon="⚙️" aria-label="Settings"><b>⚙</b> <span>Settings</span></button>
      <button class="hb" id="btnSound" data-icon="🔊" aria-label="Sound"><b>M</b> <span>Sound</span></button>
      <button class="hb" id="btnEmote" data-icon="😄" aria-label="Emotes"><b>Y</b> <span>Emote</span></button>
      <button class="hb" id="btnPets" data-icon="🐾" aria-label="Pets"><b>U</b> <span>Pets</span><i class="pet-n" id="petN" hidden>0</i></button>
      <button class="hb" id="btnStuck" data-icon="🆘" aria-label="I'm stuck: move me to the starting spot"><b>🆘</b> <span>I'm stuck</span></button>
      <button class="hb" id="btnIdea" data-icon="💡" aria-label="Send a suggestion or report a bug"><b>💡</b> <span>Suggest</span></button>
      <button class="hb hb-donate" id="btnSupport" data-icon="❤️" aria-label="Donate to help pay the server"><b>❤</b> <span>Donate</span></button>
      <button class="hb" id="btnRoom" data-icon="🌐" aria-label="Change room"><b>🌐</b> <span>Change room</span></button>
      <button class="hb" id="btnSwapChar" data-icon="🔁" aria-label="Switch character"><b>🔁</b> <span>Switch character</span></button>
      <button class="hb hb-newgame" id="btnNewGame" data-icon="🗑️" aria-label="Start a new game"><b>🗑</b> <span>New game</span></button>
      <div class="hb-who" id="menuWho" hidden>👤 <span>Logged in as</span> <b id="menuWhoEmail"></b></div>
      <button class="hb hb-logout" id="btnLogout" data-icon="🚪" aria-label="Log out" hidden><b>⏏</b> <span>Log out</span></button>
    </div>
  </div>
  <div class="hud-br">
    <div class="car" id="carHud" hidden>
      <div class="kmh"><b id="carKmh">0</b><small>km/h</small><em id="carGear">N</em></div>
      <div class="meter"><label>RPM</label><div class="bar rpm"><i id="carRpm"></i></div></div>
      <div class="meter"><label>Petrol</label><div class="bar fuel"><i id="carFuel"></i></div><span id="carFuelTxt"></span></div>
      <div class="meter"><label>Car HP</label><div class="bar chp"><i id="carHp"></i></div></div>
    </div>
    <div class="quick">
      <button class="weapon sm" id="phoneBtn" title="Phone (O)" aria-label="Phone"><span>📱</span><small>O</small></button>
      <button class="weapon sm" id="chatQuick" title="Chat (Enter)" aria-label="Chat"><span>💬</span><small>↵</small></button>
      <button class="weapon sm" id="micBtn" title="Voice chat: tap to switch on, then hold to talk (\` key)" aria-label="Voice chat"><span>🎤</span><small>\`</small></button>
      <button class="weapon sm" id="memeBtn" title="Meme chat wheel (C)" aria-label="Meme chat wheel"><span>🗯️</span><small>C</small></button>
      <button class="weapon sm" id="crimeBtn" title="Jahat menu: crimes (V)" aria-label="Crime menu"><span>😈</span><small>V</small></button>
    </div>
    <button class="weapon" id="weaponBtn" title="Hold Q for weapon wheel"><span id="weaponIcon"></span><small>Q</small></button>
  </div>
  <div class="bleed-fx" id="bleedFx" hidden></div>
  <div class="drunk-badge" id="drunkBadge" hidden><b>🍺 Mabuk <span id="drunkLv">1</span>/6</b><i><em id="drunkBar"></em></i><span id="drunkTxt">Sober in 1:00</span></div>
  <button class="bleed-badge" id="bleedBadge" hidden><b>🩸 Berdarah!</b><span id="bleedTxt">Bleeding · go to a klinik</span></button>
  <div class="prompt" id="prompt" hidden></div>
  <div class="toasts" id="toasts" aria-live="polite"></div>
  <div class="wheel" id="wheel" hidden></div>
  <div class="wheel meme" id="memeWheel" hidden></div>
  <div class="wheel crime" id="crimeMenu" hidden></div>

  <section class="panel" id="panelQuest" hidden>
    <header><h2>Quests</h2><button class="x" data-close>Close</button></header>
    <div id="questBody"></div>
  </section>
  <section class="panel" id="panelInv" hidden>
    <header><h2 id="invTitle">Inventory</h2><button class="x" data-close>Close</button></header>
    <div id="invBody"></div>
  </section>
  <section class="panel chat" id="panelChat" hidden>
    <header><h2>Chat · KLCC</h2><button class="x" data-close>Close</button></header>
    <div class="voice-bar" id="voiceBar" hidden></div>
    <div class="msgs" id="chatMsgs"></div>
    <form id="chatForm"><input id="chatInput" maxlength="120" placeholder="Say something, then press Enter" autocomplete="off"><button>Send</button></form>
  </section>
  <section class="panel bigmap" id="panelMap" hidden>
    <header><h2>🗺️ Peta</h2><button class="x" data-close>Close</button></header>
    <div class="bm-wrap" id="bmWrap"><canvas id="bmCv" aria-label="Map: drag to move, pinch or +/− to zoom, tap a place"></canvas>
      <div class="bm-zoom"><button type="button" data-z="1" aria-label="Zoom in">+</button><button type="button" data-z="-1" aria-label="Zoom out">−</button><button type="button" data-z="0" aria-label="Back to me">◎</button></div>
      <div class="bm-card" id="bmCard" hidden></div></div>
    <p class="lg-hint">Tap a place on the map, or a kind of place below (the nearest one), for its name and a route.</p>
    <div class="bm-strip"><button type="button" class="bm-arr" data-s="-1" aria-label="Scroll left">‹</button><div class="legend-grid bm-legend" id="legendGrid"></div><button type="button" class="bm-arr" data-s="1" aria-label="Scroll right">›</button></div>
    <p class="bm-note"><b style="color:#e0473a">●</b> <span>flashing dot: police chasing you</span> · <b style="color:#ffd34d">◆</b> <span>yellow marker: your quest</span></p>
  </section>
  <section class="panel settings" id="panelSettings" hidden>
    <header><h2>Settings</h2><button class="x" data-close>Close</button></header>
    <div class="set-grp"><h3>Graphics</h3>
      <div class="seg" data-set="gfx"><button data-v="auto">Auto</button><button data-v="high">High</button><button data-v="medium">Medium</button><button data-v="low">Low</button></div>
      <label class="slider"><span>🔍 Resolution</span><input type="range" min="50" max="100" step="5" data-set-range="res"><b></b></label>
      <label class="check"><input type="checkbox" data-set-check="fps60"><span>Cap at 60 fps (cooler phone, longer battery)</span></label>
      <label class="check"><input type="checkbox" data-set-check="saver"><span>🔋 Battery saver: 30 fps &amp; lighter graphics (much cooler phone)</span></label>
      <label class="check"><input type="checkbox" data-set-check="netInfo"><span>Show ping &amp; FPS (under the players online)</span></label>
      <small class="set-hint" id="gfxHint">Auto picks a level for your device and lowers it if the game runs slow.</small></div>
    <div class="set-grp"><h3>Sound</h3>
      <label class="slider"><span>🔔 Effects</span><input type="range" min="0" max="100" data-vol="sfx"><b></b></label>
      <label class="slider"><span>🌧️ City &amp; weather</span><input type="range" min="0" max="100" data-vol="amb"><b></b></label>
      <label class="slider"><span>🎵 Music</span><input type="range" min="0" max="100" data-vol="music"><b></b></label>
      <div class="seg" data-set="music"><button data-v="joget">Joget</button><button data-v="zapin">Zapin</button><button data-v="off">No music</button></div></div>
    <div class="set-grp"><h3>Controls</h3>
      <label class="slider"><span>🎥 Camera speed</span><input type="range" min="30" max="200" data-set-range="sens"><b></b></label>
      <label class="check"><input type="checkbox" data-set-check="invertY"><span>Invert camera up/down</span></label>
      <label class="check"><input type="checkbox" data-set-check="autoCam"><span>Auto-centre the camera behind you (walking forward &amp; driving)</span></label>
      <label class="check touch-only"><input type="checkbox" data-set-check="bigBtns"><span>Bigger phone buttons</span></label>
      <label class="check touch-only"><input type="checkbox" data-set-check="leftHand"><span>Left-handed: buttons on the left, joystick on the right</span></label>
      <label class="check"><input type="checkbox" data-set-check="gamepad" checked><span>Gamepad (when one is plugged in)</span></label>
      <small class="set-hint" id="padHint"></small></div>
    <div class="set-grp"><h3>Language</h3><div class="lang-row"><span data-picker></span></div></div>
    <div class="set-grp"><button class="hb" id="btnTutorial" data-icon="🎓"><span>Show the tutorial again</span></button><small class="set-hint" id="verHint"></small><small class="set-hint"><a href="/legal/terms.html" target="_blank" rel="noopener">Terms</a> · <a href="/legal/privacy.html" target="_blank" rel="noopener">Privacy</a> · <a href="/legal/refund.html" target="_blank" rel="noopener">Refunds</a></small></div>
  </section>
  <section class="panel suggest support" id="panelSupport" hidden>
    <header><h2>❤️ Donate to the developer</h2><button class="x" data-close>Close</button></header>
    <p class="sg-intro sp-why">Lepak City is free to play with no ads. Running the game server costs money every month, and donations from players keep it online for everyone.</p>
    <p class="sp-cost" id="spCost" hidden></p>
    <p class="sp-mine" id="spMine" hidden></p>
    <small class="sp-perks">Every donation gives you a ❤ Supporter badge on your name tag: 🥉 Bronze RM 2+ · 🥈 Silver RM 10+ · 🥇 Gold RM 50+ · 💠 Platinum RM 500+ · 💎 Diamond RM 1,000+ (adds up), and your name on the thank-you board by the monorail.</small>
    <div class="sp-online" id="spOnline" hidden>
      <div class="seg sp-amts" id="spAmts"></div>
      <label class="sp-row"><span>RM</span><input id="spAmt" type="number" inputmode="decimal" min="2" step="1" value="10"></label>
      <input id="spName" maxlength="24" placeholder="Your name (optional, for the thank-you)">
      <input id="spMsg" maxlength="120" placeholder="A message for the developer (optional)">
      <button class="sg-send" id="spPay">💳 Donate RM 10</button>
      <small class="sp-methods">Secure payment page · card, FPX online banking or e-wallet</small>
      <small class="sg-status" id="spStatus"></small>
    </div>
    <figure class="sp-qr" id="spQrBox" hidden><img id="spQr" alt="DuitNow QR"><figcaption>Scan with any Malaysian bank app or TNG eWallet (DuitNow QR)</figcaption></figure>
    <a class="sg-send sp-coffee" id="spCoffee" target="_blank" rel="noopener" hidden></a>
    <p class="sp-soon" id="spSoon" hidden>Donations open soon. Terima kasih for wanting to help!</p>
    <div class="sp-wall" id="spWall" hidden><b>❤ Recent supporters</b><div id="spWallList"></div></div>
    <small class="sp-legal"><a href="/legal/terms.html" target="_blank" rel="noopener">Terms</a> · <a href="/legal/privacy.html" target="_blank" rel="noopener">Privacy</a> · <a href="/legal/refund.html" target="_blank" rel="noopener">Refunds</a></small>
    <small class="sg-status">Every ringgit goes to the server bill. Terima kasih for keeping the lepak going! 🙏</small>
  </section>
  <section class="panel suggest leader" id="panelLeader" hidden>
    <header><h2>🏆 Ranking</h2><button class="x" data-close>Close</button></header>
    <div class="lb-cols">
      <div class="lb-col lv"><h3>👑 Top Level</h3><ol class="lb-list" id="lbLv"></ol></div>
      <div class="lb-col fm"><h3>🌟 Top Fame</h3><ol class="lb-list" id="lbFm"></ol></div>
    </div>
    <p class="lb-me" id="lbMe"></p>
    <div class="lb-col lb-on"><h3>👥 Online now · by fame</h3><small class="lb-onsub">Players on this server right now</small><ol class="lb-list lb-online" id="lbOnline"></ol></div>
    <small class="lb-how">The top 3 players get a purple 👑 / 🌟 ribbon above their name tag for everyone to see. It shows together with ✨ special character and ❤ supporter badges. Updates every few minutes.</small>
  </section>
  <section class="panel suggest news" id="panelNews" hidden>
    <header><h2>📢 Pengumuman</h2><button class="x" data-close>Close</button></header>
    <div class="news-list" id="newsList"></div>
    <details class="news-owner" id="newsOwner" hidden>
      <summary>🔑 Owner: post an announcement</summary>
      <input id="nwKey" type="password" autocomplete="off" maxlength="200" placeholder="ADMIN_KEY (kept for this tab only)">
      <div class="seg" id="nwKind"><button data-v="news" aria-pressed="true">📢 News</button><button data-v="festival">🎉 Festival</button><button data-v="update">🆕 Update</button><button data-v="event">📅 Event</button></div>
      <input id="nwEmoji" maxlength="8" placeholder="Emoji (e.g. 🌙 🧧 🪔 🎄)">
      <input id="nwTitle" maxlength="80" placeholder="Title (English)">
      <textarea id="nwText" maxlength="1000" rows="3" placeholder="Message (English)"></textarea>
      <input id="nwTitleMs" maxlength="80" placeholder="Tajuk (BM, optional)">
      <textarea id="nwTextMs" maxlength="1000" rows="2" placeholder="Mesej (BM, optional)"></textarea>
      <input id="nwTitleZh" maxlength="80" placeholder="标题 (中文, optional)">
      <textarea id="nwTextZh" maxlength="1000" rows="2" placeholder="内容 (中文, optional)"></textarea>
      <label class="news-row"><span>Show for</span><input id="nwDays" type="number" min="0" max="365" value="0"><span>days (0 = keep)</span><label><input id="nwPin" type="checkbox"> 📌 Pin on top</label></label>
      <button class="sg-send" id="nwPost">📢 Post</button>
      <small class="sg-status" id="nwStatus"></small>
      <div class="news-reports">
        <h4>🚩 Mesej reports</h4>
        <button class="sg-send" id="nwRepLoad" type="button">Load reports</button>
        <div id="nwRepList"></div>
        <small class="sg-status" id="nwRepStatus"></small>
      </div>
    </details>
  </section>
  <section class="panel suggest" id="panelSuggest" hidden>
    <header><h2>💡 Suggestion box</h2><button class="x" data-close>Close</button></header>
    <p class="sg-intro">Got an idea, found a bug, or something feels off? Tell us here. Every message is read by the developer.</p>
    <div class="seg" id="sgCat"><button data-v="idea" aria-pressed="true">💡 Idea</button><button data-v="bug">🐞 Bug</button><button data-v="other">💬 Other</button></div>
    <textarea id="sgText" maxlength="1000" rows="6" placeholder="Write your idea, or what went wrong and where…"></textarea>
    <div class="sg-row"><small id="sgCount">0 / 1000</small></div>
    <input id="sgContact" type="email" inputmode="email" autocomplete="email" maxlength="80" placeholder="Your email (needed, so the developer can reply)">
    <small class="sg-acc" id="sgAcc" hidden></small>
    <button class="sg-send" id="sgSend">Send</button>
    <small class="sg-status" id="sgStatus"></small>
  </section>
  <section class="panel help" id="panelHelp" hidden>
    <header><h2>Controls</h2><button class="x" data-close>Close</button></header>
    <div class="lang-row"><span>Language</span><span data-picker></span></div>
    <dl>
      <dt>W A S D</dt><dd>Walk, or drive the Myvvi</dd>
      <dt>Shift</dt><dd>Sprint (uses stamina)</dd>
      <dt>Space</dt><dd>Jump · handbrake in the car</dd>
      <dt>F</dt><dd>Get in or out of the Myvvi</dd>
      <dt>E</dt><dd>Interact (order food, fill petrol, repair)</dd>
      <dt>O · T</dt><dd>Phone (T opens the dialer straight away)</dd>
      <dt>R</dt><dd>Second action: eat what you carry, or customise the Myvvi at Bengkel Ah Seng</dd>
      <dt>M</dt><dd>Sound on / off</dd>
      <dt>P</dt><dd>Photo mode: hide the HUD for screenshots and clips</dd>
      <dt>Drag mouse</dt><dd>Turn the camera · scroll to zoom</dd>
      <dt>Q (hold)</dt><dd>Weapon wheel</dd>
      <dt>K</dt><dd>Use a first aid kit (stops bleeding)</dd>
      <dt>C</dt><dd>Meme chat wheel (1–9, 0, - and = to send fast)</dd>
      <dt>V</dt><dd>Jahat menu: litter, spit, graffiti, pickpocket</dd>
      <dt>G · Z · N · B</dt><dd>Throw rubbish · spit · graffiti · pickpocket (all crimes!)</dd>
      <dt>X / click</dt><dd>Attack with your weapon</dd>
      <dt>J · I · Enter</dt><dd>Quests · Inventory · Chat</dd>
    </dl>
    <h3 class="numbers-h">Important numbers</h3>
    <dl class="numbers">
      <dt translate="no">1300-88-2020</dt><dd>Bengkel Ah Seng tow hotline (24 jam). Broken down or out of petrol? Call this.</dd>
      <dt translate="no">999</dt><dd>Balai Polis. Turn yourself in and pay a fine to clear your stars.</dd>
    </dl>
    <p class="guide-note">Jail: 1 min the first time, 2 min the second time, 5 min after that, counting arrests in the last 24 hours. A friend can bail you out at the Balai Polis counter.</p>
    <p class="guide-note">Crime stars only count when a polis sees you: a cop on foot, a patrol car or a chasing unit nearby.</p>
    <p class="guide-note">Two districts: KLCC and Bukit Bintang. Take the monorail (RM 2.10) from the station by the mamak (KLCC) or by Jalan Alor (Bukit Bintang). Your money, bag, home and vehicles come with you; each district has its own quests.</p>
    <p class="guide-note">Food: walk into any mamak, kopitiam, nasi kandar, bak kut teh, kuih shop or drinks bar (E at the door) and order at the counter. At the mamak's outdoor tables you can sit (E) and watch football on the big TV.</p>
    <p class="guide-note">Night life: Zooq Club on the shophouse row south of the mamak. Cover charge includes 1 drink. Alcohol makes you mabuk; drunk driving is a crime and too many drinks knock you out (ambulans!).</p>
    <p class="guide-note">Parked cars and motors along the kerb can be broken into with F (a crime if polis see). Hurting people makes bystanders whip out their phones and record you.</p>
    <p class="guide-note">Phone apps: <b translate="no">Grob</b> books a ride to any place or orders food to your spot. <b>Camera</b> snaps a photo (shutter or Space) into your <b>Gallery</b>, where you can save it to your device.</p>
  </section>`;

    MGC.makeHud = function(root) {
        root.innerHTML = HTML;
        const hud = {};
        const els = {
            lvl: $('#hudLvl'),
            hp: $('#hudHp'),
            hpTxt: $('#hudHpTxt'),
            st: $('#hudSt'),
            xp: $('#hudXp'),
            money: $('#hudMoney'),
            stars: $('#hudStars'),
            carHud: $('#carHud'),
            kmh: $('#carKmh'),
            gear: $('#carGear'),
            rpm: $('#carRpm'),
            fuel: $('#carFuel'),
            fuelTxt: $('#carFuelTxt'),
            chp: $('#carHp'),
            prompt: $('#prompt'),
            toasts: $('#toasts'),
            trkTitle: $('#trkTitle'),
            trkStep: $('#trkStep'),
            tracker: $('#tracker'),
            wheel: $('#wheel'),
            weaponIcon: $('#weaponIcon'),
            mm: $('#minimap'),
        };
        document.body.appendChild(els.toasts);
        // the quest chip / ☰ menu sit just under the status card, whatever height it ends up (fonts, stars row, phone sizes)
        {
            const tl = root.querySelector('.hud-tl');
            const put = () => {
                const r = tl.getBoundingClientRect();
                if (!r.height)
                    return;
                let b = r.bottom;
                tl.querySelectorAll('*').forEach(e => {
                    const q = e.getBoundingClientRect();
                    if (q.height && q.bottom > b)
                        b = q.bottom;
                }
                );
                document.documentElement.style.setProperty('--tlB', Math.round(b) + 'px');
            }
            ;
            // includes anything poking out (stars row)
            if (tl) {
                if (window.ResizeObserver)
                    new ResizeObserver(put).observe(tl);
                addEventListener('resize', put);
                setTimeout(put, 300);
                setInterval(put, 1000);
                if (document.fonts && document.fonts.ready)
                    document.fonts.ready.then(put);
            }
        }
        // outside #hud so toasts still show over menus, in photo mode and while arranging
        for (let i = 0; i < 5; i++)
            els.stars.insertAdjacentHTML('beforeend', '<i>★</i>');
        root.querySelectorAll('[data-picker]').forEach(el => (el.outerHTML = MGC.langPicker()));
        const starEls = [...els.stars.children];

        let last = {};
        hud.setStats = s => {
            const key = JSON.stringify(s);
            if (key === last.stats)
                return;
            last.stats = key;
            els.lvl.textContent = s.level;
            els.hp.style.width = (100 * s.hp / s.hpMax) + '%';
            els.hpTxt.textContent = Math.ceil(s.hp) + ' / ' + s.hpMax;
            els.st.style.width = (100 * s.stamina / s.staminaMax) + '%';
            els.st.parentElement.classList.toggle('tired', s.tired);
            els.xp.style.width = (100 * s.xpFrac) + '%';
            if (s.xpDay)
                xpDayShow(s.xpDay);
            els.money.textContent = 'RM ' + s.money.toFixed(2);
            starEls.forEach( (e, i) => e.classList.toggle('on', i < s.crime));
        }
        ;
        // ⏳ the daily XP limit on the bar itself (js/game.js xpToday): full rate up to 12,000 XP a day, a quarter up to 18,000, then none
        // until 12 AM (Malaysia time). The label says "EXP ¼" / "EXP 💤" and the bar changes colour, so a bar that barely moves (or not at
        // all) never looks broken; a tap on it says why.
        let xpDayNow = null;
        const fmtN = n => Math.round(n).toLocaleString('en-US');
        hud.xpDayMsg = (d=xpDayNow) => !d ? '' : d.state === 'full' ? `😴 Full XP for today (${fmtN(d.n)} / ${fmtN(d.max)}). It starts again at 12 AM (Malaysia time). Money and fame still count.` : d.state === 'quarter' ? `⏳ Big day! XP today: ${fmtN(d.n)} / ${fmtN(d.max)}. It counts a quarter until 12 AM (Malaysia time).` : `EXP today: ${fmtN(d.n)} / ${fmtN(d.full)} at full rate. After that it counts a quarter, up to ${fmtN(d.max)} a day.`;
        function xpDayShow(d) {
            xpDayNow = d;
            const lbl = $('#hud .bl.xp')
              , bar = els.xp.parentElement;
            if (!lbl || !bar)
                return;
            const txt = d.state === 'full' ? 'EXP 💤' : d.state === 'quarter' ? 'EXP ¼' : 'EXP';
            if (lbl.dataset.st !== d.state) {
                lbl.dataset.st = d.state;
                lbl.textContent = MGC.tr ? MGC.tr(txt) : txt;
            }
            bar.classList.toggle('xp-slow', d.state === 'quarter');
            bar.classList.toggle('xp-full', d.state === 'full');
            const tip = hud.xpDayMsg(d);
            lbl.title = tip;
            bar.title = tip;
        }
        for (const el of [$('#hud .bl.xp'), els.xp && els.xp.parentElement])
            if (el)
                el.addEventListener('click', () => {
                    if (xpDayNow)
                        hud.toast(hud.xpDayMsg(), xpDayNow.state === 'ok' ? '' : 'warn');
                }
                );
        hud.setCar = car => {
            els.carHud.hidden = !car;
            document.body.classList.toggle('in-car', !!car);
            if (!car)
                return;
            els.kmh.textContent = Math.round(car.kmh);
            els.gear.textContent = car.gear;
            els.rpm.style.width = (100 * car.rpm / car.specs.maxRpm) + '%';
            els.rpm.parentElement.classList.toggle('red', car.rpm > car.specs.maxRpm * 0.86);
            els.fuel.style.width = (100 * car.petrol / car.specs.tank) + '%';
            els.fuelTxt.textContent = car.petrol.toFixed(1) + ' L';
            els.fuel.parentElement.classList.toggle('low', car.petrol < car.specs.tank * 0.17);
            els.chp.style.width = car.health + '%';
        }
        ;
        // items: [[key, text], ...]
        hud.prompt = items => {
            const key = JSON.stringify(items || []);
            if (last.prompt === key)
                return;
            last.prompt = key;
            els.prompt.hidden = !items || !items.length;
            els.prompt.innerHTML = '';
            (items || []).forEach( ([k,t]) => {
                const s = document.createElement('button');
                s.className = 'pk';
                s.dataset.key = k;
                s.innerHTML = '<kbd></kbd> ';
                s.querySelector('kbd').textContent = k;
                s.appendChild(document.createTextNode(t));
                s.addEventListener('click', () => hud.onPromptKey && hud.onPromptKey(k));
                els.prompt.appendChild(s);
            }
            );
        }
        ;
        // big alert when another player hits, pickpockets or carjacks you: banner, coloured screen edge, phone buzz
        let alertEl = null
          , alertT = null;
        hud.pvpAlert = (kind, icon, title, sub) => {
            if (!alertEl) {
                alertEl = document.createElement('div');
                alertEl.className = 'pvp-alert';
                document.body.appendChild(alertEl);
            }
            alertEl.className = 'pvp-alert ' + kind;
            alertEl.innerHTML = `<i>${icon}</i><div><b></b><span></span></div>`;
            alertEl.querySelector('b').textContent = title;
            alertEl.querySelector('span').textContent = sub;
            void alertEl.offsetWidth;
            alertEl.classList.add('on');
            clearTimeout(alertT);
            alertT = setTimeout( () => alertEl.classList.remove('on'), 2600);
            if (kind === 'peace')
                return;
            // the calm "no fighting here" card: no red flash, no buzz
            const edge = document.createElement('div');
            edge.className = 'pvp-edge ' + kind;
            document.body.appendChild(edge);
            setTimeout( () => edge.remove(), 900);
            try {
                if (navigator.vibrate)
                    navigator.vibrate(kind === 'hit' ? 120 : [80, 60, 80]);
            } catch (e) {}
        }
        ;
        // arrow on the screen edge pointing at an attacker who is off screen
        let arrowEl = null;
        hud.pvpArrow = (show, x, y, ang, kind, label) => {
            if (!arrowEl) {
                arrowEl = document.createElement('div');
                arrowEl.className = 'pvp-arrow';
                arrowEl.innerHTML = '<i>➤</i><small></small>';
                document.body.appendChild(arrowEl);
            }
            arrowEl.hidden = !show;
            if (!show)
                return;
            arrowEl.className = 'pvp-arrow ' + kind;
            arrowEl.style.left = x + 'px';
            arrowEl.style.top = y + 'px';
            arrowEl.querySelector('i').style.transform = `rotate(${ang}rad)`;
            arrowEl.querySelector('small').textContent = label;
        }
        ;
        hud.toast = (text, kind='') => {
            for (const o of [...els.toasts.children])
                if (o.dataset.src === text)
                    o.remove();
            // the same message again: no duplicate
            const t = document.createElement('div');
            t.className = 'toast ' + kind + (text.length > 90 ? ' long' : '');
            t.textContent = text;
            t.dataset.src = text;
            t.addEventListener('click', () => {
                t.classList.add('out');
                setTimeout( () => t.remove(), 300);
            }
            );
            // tap to close
            els.toasts.appendChild(t);
            const touch = document.body.classList.contains('touch');
            const life = touch ? Math.min(9000, 2800 + text.length * 35) : Math.min(9000, 3800 + text.length * 30);
            // longer messages stay long enough to read (tap to close sooner)
            setTimeout( () => t.classList.add('out'), life);
            setTimeout( () => t.remove(), life + 500);
            while (els.toasts.children.length > 4)
                els.toasts.firstChild.remove();
        }
        ;
        hud.setTracker = (title, step, anywhere) => {
            els.tracker.hidden = !title;
            els.trkTitle.textContent = title || '';
            els.trkStep.textContent = step || '';
            const any = anywhere ? '1' : '';
            if (els.tracker.dataset.any !== any) {
                els.tracker.dataset.any = any;
                if (!els.tracker.classList.contains('gps-on'))
                    root.querySelector('#trkGps').textContent = anywhere ? '✨ Do it anywhere' : '📍 Tap for GPS route';
            }
            // a step with no place: no GPS to offer
        }
        ;
        els.tracker.addEventListener('click', () => {
            if (hud.onTracker)
                hud.onTracker();
        }
        );
        hud.setGps = on => {
            els.tracker.classList.toggle('gps-on', !!on);
            root.querySelector('#trkGps').textContent = on ? '📍 GPS on · tap to stop' : els.tracker.dataset.any ? '✨ Do it anywhere' : '📍 Tap for GPS route';
            const qb = root.querySelector('#questGpsBtn');
            if (qb)
                qb.textContent = on ? '📍 Stop GPS' : '📍 Show route to target';
        }
        ;
        hud.setClock = (time, date, temp, icon) => {
            root.querySelector('#clkTime').textContent = time;
            root.querySelector('#clkDate').textContent = date;
            root.querySelector('#clkTemp').textContent = `${icon} ${temp}°C`;
        }
        ;
        hud.setWeapon = icon => {
            els.weaponIcon.innerHTML = `<img src="${MGC.itemIcon(icon)}" alt="">`;
        }
        ;
        hud.setTouchHelp = () => {
            root.querySelector('#panelHelp dl').innerHTML = `<dt>🕹</dt><dd>Move and drive</dd><dt>👆</dt><dd>Drag the right side</dd><dt></dt><dd>Turn the camera</dd>
        <dt>⤒</dt><dd>Jump · handbrake</dd><dt>🏃</dt><dd>Run (hold)</dd><dt>👊</dt><dd>Attack with your weapon</dd><dt>E · F · R</dt><dd>Tap the action buttons that pop up</dd>`;
            root.querySelector('#panelHelp h2').textContent = 'Touch controls';
        }
        ;
        // ping (round trip to the game server) and frames per second, under the players-online chip; Settings can hide it
        hud.setNet = (ping, fps) => {
            const el = root.querySelector('#netInfo');
            if (!el)
                return;
            el.hidden = MGC.settings && MGC.settings.netInfo === false;
            if (el.hidden)
                return;
            const p = root.querySelector('#niPing')
              , f = root.querySelector('#niFps');
            p.textContent = Number.isFinite(ping) ? Math.round(ping) + ' ms' : '-- ms';
            p.className = !Number.isFinite(ping) ? '' : ping < 80 ? 'good' : ping < 160 ? 'ok' : 'bad';
            f.textContent = Number.isFinite(fps) ? Math.round(fps) + ' fps' : '-- fps';
            f.className = !Number.isFinite(fps) ? '' : fps >= 50 ? 'good' : fps >= 30 ? 'ok' : 'bad';
        }
        ;
        hud.setOnline = n => {
            const el = root.querySelector('#online');
            el.hidden = n < 1;
            root.querySelector('#onlineN').textContent = n;
        }
        ;
        let distName = ''
          , roomSuffix = '';
        hud.setDistrict = name => {
            distName = name;
            root.querySelector('.district').textContent = name + roomSuffix;
        }
        ;
        hud.setRoom = n => {
            roomSuffix = n ? ` · Bilik ${n}` : '';
            root.querySelector('.district').textContent = distName + roomSuffix;
        }
        ;
        // which room (server copy) you're in, online

        // ---------- Panels ----------
        const panels = {
            quest: $('#panelQuest'),
            inv: $('#panelInv'),
            chat: $('#panelChat'),
            help: $('#panelHelp'),
            map: $('#panelMap'),
            settings: $('#panelSettings'),
            suggest: $('#panelSuggest'),
            news: $('#panelNews'),
            support: $('#panelSupport'),
            leader: $('#panelLeader')
        };
        hud.isOpen = name => !panels[name].hidden;
        hud.anyOpen = () => Object.values(panels).some(p => !p.hidden);
        hud.toggle = (name, force) => {
            const open = force !== undefined ? force : panels[name].hidden;
            Object.entries(panels).forEach( ([k,p]) => {
                if (k !== name)
                    p.hidden = true;
            }
            );
            panels[name].hidden = !open;
            if (name === 'map') {
                if (open)
                    bmOpen();
                else {
                    bm.open = false;
                    document.body.classList.remove('bigmap-open');
                }
            }
            if (open && hud.onOpen)
                hud.onOpen(name);
            if (name === 'chat' && open)
                setTimeout( () => $('#chatInput').focus(), 0);
            if (!open && document.activeElement && document.activeElement.blur)
                document.activeElement.blur();
            dropFocus();
            // another panel opened over the chat: the hidden chat box lets go of the keyboard too
        }
        ;
        // closing (✕, Esc, another button): the chat box must let go of the keyboard too, or your W/A/S/D keep typing into a hidden chat
        const dropFocus = () => {
            const a = document.activeElement;
            if (a && a !== document.body && a.blur && (Object.values(panels).some(p => p.hidden && p.contains(a)) || a.offsetParent === null))
                a.blur();
        }
        ;
        hud.closeAll = () => {
            try {
                bm.open = false;
            } catch (e) {}
            document.body.classList.remove('bigmap-open');
            Object.values(panels).forEach(p => (p.hidden = true));
            const mw = document.getElementById('memeWheel');
            if (mw)
                mw.hidden = true;
            dropFocus();
        }
        ;
        root.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => hud.closeAll()));
        $('#btnQuest').onclick = () => hud.toggle('quest');
        // a little number on the Quest button: daily missions still to do today
        hud.setQuestBadge = n => {
            const b = $('#btnQuest');
            if (!b)
                return;
            let e = b.querySelector('.q-n');
            if (!e) {
                e = document.createElement('em');
                e.className = 'q-n';
                b.appendChild(e);
            }
            e.textContent = n;
            e.hidden = !n;
        }
        ;
        // ---------- Settings ----------
        MGC.settings = MGC.settings || {};
        const SET = Object.assign({
            gfx: 'auto',
            music: 'joget',
            sens: 100,
            invertY: false,
            autoCam: true,
            bigBtns: false,
            leftHand: false,
            gamepad: true,
            res: 100,
            fps60: false,
            saver: false,
            netInfo: true
        }, ( () => {
            try {
                return JSON.parse(localStorage.getItem('mgc-settings') || '{}');
            } catch (e) {
                return {};
            }
        }
        )());
        try {
            SET.music = localStorage.getItem('mgc-music') || SET.music;
        } catch (e) {}
        MGC.settings = SET;
        const saveSet = () => {
            try {
                localStorage.setItem('mgc-settings', JSON.stringify(SET));
                localStorage.setItem('mgc-music', SET.music);
            } catch (e) {}
            if (hud.onSettings)
                hud.onSettings(SET);
        }
        ;
        const sp = $('#panelSettings');
        const refreshSet = () => {
            sp.querySelectorAll('.seg').forEach(seg => seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(SET[seg.dataset.set] === b.dataset.v))));
            sp.querySelectorAll('[data-set-check]').forEach(c => {
                c.checked = !!SET[c.dataset.setCheck];
            }
            );
            sp.querySelectorAll('[data-set-range]').forEach(r => {
                r.value = SET[r.dataset.setRange];
                r.nextElementSibling.textContent = Math.round(r.value) + '%';
            }
            );
            const vol = MGC.audio && MGC.audio.volumes ? MGC.audio.volumes : {
                sfx: 1,
                amb: 1,
                music: 1
            };
            sp.querySelectorAll('[data-vol]').forEach(r => {
                r.value = Math.round(vol[r.dataset.vol] * 100);
                r.nextElementSibling.textContent = r.value + '%';
            }
            );
        }
        ;
        sp.addEventListener('click', e => {
            const b = e.target.closest('.seg button');
            if (!b)
                return;
            SET[b.closest('.seg').dataset.set] = b.dataset.v;
            saveSet();
            refreshSet();
            if (MGC.audio && MGC.audio.uiClick)
                MGC.audio.uiClick();
        }
        );
        sp.addEventListener('input', e => {
            const t = e.target;
            if (t.dataset.vol) {
                MGC.audio.setVolume(t.dataset.vol, t.value / 100);
                t.nextElementSibling.textContent = t.value + '%';
                if (t.dataset.vol === 'sfx')
                    MGC.audio.uiClick && MGC.audio.uiClick();
            }
            if (t.dataset.setRange) {
                SET[t.dataset.setRange] = +t.value;
                t.nextElementSibling.textContent = Math.round(t.value) + '%';
                saveSet();
            }
            if (t.dataset.setCheck) {
                SET[t.dataset.setCheck] = t.checked;
                saveSet();
            }
        }
        );
        sp.querySelectorAll('input[type=range]').forEach(r => {
            r.addEventListener('keydown', e => e.stopPropagation());
            r.addEventListener('pointerdown', e => e.stopPropagation());
        }
        );
        $('#btnSettings').onclick = () => {
            refreshSet();
            hud.toggle('settings');
        }
        ;
        $('#btnTutorial').onclick = () => {
            hud.closeAll();
            if (hud.onTutorial)
                hud.onTutorial();
        }
        ;
        // ---------- Suggestion box: goes to the server (/api/suggest), which saves it and emails the developer ----------
        let sgCat = 'idea'
          , sgBusy = false
          , sgSentAt = 0;
        const sgSt = (t, ok) => {
            const e = $('#sgStatus');
            e.textContent = t;
            e.className = 'sg-status' + (ok === true ? ' ok' : ok === false ? ' bad' : '');
        }
        ;
        $('#sgCat').querySelectorAll('button').forEach(b => b.onclick = () => {
            sgCat = b.dataset.v;
            $('#sgCat').querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', o === b ? 'true' : 'false'));
        }
        );
        $('#sgText').addEventListener('input', () => {
            $('#sgCount').textContent = `${$('#sgText').value.length} / 1000`;
        }
        );
        // a reply needs an email: signed in, your account email is filled in (change it if you like); otherwise you must type one
        const sgEmailOk = e => e.length <= 80 && /^[a-z0-9._%+-]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(e) && !/\.\./.test(e);
        const sgAccEmail = () => {
            const A = window.MGC && MGC.account
              , me = A && A.me;
            return me && me.email && sgEmailOk(me.email) ? me.email : '';
        }
        ;
        hud.openSuggest = () => {
            hud.toggle('suggest', true);
            sgSt('');
            const ae = sgAccEmail()
              , c = $('#sgContact')
              , note = $('#sgAcc');
            if (ae && !c.value.trim())
                c.value = ae;
            note.hidden = !ae;
            if (ae)
                note.textContent = `📧 Replies go to your account email (${ae}). You can type another email instead.`;
            setTimeout( () => $('#sgText').focus(), 0);
        }
        ;
        $('#btnIdea').onclick = () => hud.openSuggest();
        // ---------- 🏆 Ranking: top 3 by level and by fame (from the server's checked cloud saves). The same list puts a ribbon
        // on those players' name tags (MGC.leaderRank, read by net.js; MGC.leadersVer changes only when the list does). ----------
        {
            const M = window.MGC = window.MGC || {}
              , online = () => window.MGC_SERVER === 'auto' && /^https?:$/.test(location.protocol);
            const key = n => String(n == null ? '' : n).trim().toLowerCase().replace(/\s+/g, ' ');
            const escL = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;'
            }[c]));
            let LB = {
                lv: [],
                fame: []
            }
              , loaded = false
              , sig = ''
              , ranks = new Map()
              , myWas = null;
            M.leadersVer = M.leadersVer || 0;
            M.leaderRank = n => ranks.get(key(n)) || null;
            M.leaders = () => LB;
            hud.setLeaders = j => {
                LB = {
                    lv: Array.isArray(j && j.lv) ? j.lv.slice(0, 3) : [],
                    fame: Array.isArray(j && j.fame) ? j.fame.slice(0, 3) : []
                };
                loaded = true;
                const m = new Map();
                LB.lv.forEach( (e, i) => {
                    const k = key(e.name);
                    if (k)
                        m.set(k, Object.assign(m.get(k) || {}, {
                            lv: i + 1
                        }));
                }
                );
                LB.fame.forEach( (e, i) => {
                    const k = key(e.name);
                    if (k)
                        m.set(k, Object.assign(m.get(k) || {}, {
                            fm: i + 1
                        }));
                }
                );
                const s2 = JSON.stringify([...m]);
                if (s2 !== sig) {
                    sig = s2;
                    ranks = m;
                    M.leadersVer++;
                }
                // you just made it onto the board (or moved up): one toast
                const me = hud.meInfo ? hud.meInfo() : null
                  , mine = me ? m.get(key(me.name)) || null : null
                  , was = myWas;
                if (mine && was !== null)
                    for (const [k,what] of [['lv', 'Level'], ['fm', 'Fame']])
                        if (mine[k] && (!was || !was[k] || mine[k] < was[k]))
                            hud.toast(`${k === 'lv' ? '👑' : '🌟'} You're #${mine[k]} in ${what} on the 🏆 Ranking! Everyone sees the ribbon on your name.`, 'good');
                myWas = mine || false;
                if (!$('#panelLeader').hidden)
                    render();
            }
            ;
            const render = () => {
                const row = (e, i, val) => `<li class="r${i + 1}"><span class="lb-medal">${['🥇', '🥈', '🥉'][i]}</span><span class="lb-who"><b class="lb-name"></b><span class="lb-val">${val}</span></span></li>`;
                const empty = `<li class="lb-empty">${!online() ? 'Ranking shows on the online version of the game.' : !loaded ? 'Loading…' : 'No one yet. Be the first!'}</li>`;
                const fill = (el, L, val) => {
                    el.innerHTML = L.length ? L.map( (e, i) => row(e, i, val(e))).join('') : empty;
                    el.querySelectorAll('.lb-name').forEach( (b, i) => {
                        b.textContent = L[i].name;
                    }
                    );
                }
                ;
                // names as plain text
                fill($('#lbLv'), LB.lv, e => `Lv ${+e.level || 1}`);
                fill($('#lbFm'), LB.fame, e => `🌟 ${MGC.fameShort(e.fame)}`);
                const me = hud.meInfo ? hud.meInfo() : null
                  , mk = me && ranks.get(key(me.name));
                // 👥 who's online right now (this server), by fame: plain numbers; the 👑 / 🌟 tags show who is in the Ranking above
                const on = hud.onlineFame ? hud.onlineFame() : []
                  , ol = $('#lbOnline');
                ol.innerHTML = on.length ? on.map( (p, i) => {
                    const r = ranks.get(key(p.name));
                    return `<li class="${p.me ? 'me' : ''}"><span class="lb-num">${i + 1}.</span><span class="lb-who"><b class="lb-name"></b><span class="lb-val">${p.geng ? '⚑ ' + escL(p.geng) : 'no geng'}</span></span>${r ? `<span class="lb-tag">${r.lv ? '👑#' + r.lv : ''}${r.lv && r.fm ? ' ' : ''}${r.fm ? '🌟#' + r.fm : ''}</span>` : ''}<span class="lb-val">${escL(p.fameTxt)} fame</span></li>`;
                }
                ).join('') : '<li class="lb-empty">Just you here right now.</li>';
                ol.querySelectorAll('.lb-name').forEach( (b, i) => {
                    b.textContent = on[i].name + (on[i].me ? ' (you)' : '');
                }
                );
                $('#lbMe').innerHTML = me ? `You: <b>Lv ${escL(me.level)}</b> · <b>${MGC.fameShort(me.fame)} fame</b>${mk ? ` · ${mk.lv ? `👑 #${mk.lv} Level ` : ''}${mk.fm ? `🌟 #${mk.fm} Fame` : ''}` : ''}` : '';
            }
            ;
            hud.loadLeaders = async () => {
                if (!online()) {
                    loaded = true;
                    render();
                    return LB;
                }
                try {
                    const r = await fetch('/api/leaderboard', {
                        cache: 'no-store'
                    });
                    if (r.ok)
                        hud.setLeaders(await r.json());
                } catch (e) {}
                return LB;
            }
            ;
            hud.openLeaders = () => {
                hud.toggle('leader', true);
                render();
                hud.loadLeaders();
            }
            ;
            setInterval( () => {
                if (!$('#panelLeader').hidden)
                    render();
            }
            , 3000);
            // the online list moves while it's open
            $('#btnLeader').onclick = () => hud.openLeaders();
            setTimeout( () => hud.loadLeaders(), 3000);
            setInterval( () => hud.loadLeaders(), 2 * 60e3);
        }
        // ---------- 📢 Pengumuman: server news & festival greetings from the owner (saved on the server) ----------
        {
            const online = () => window.MGC_SERVER === 'auto' && /^https?:$/.test(location.protocol);
            const lsGet = k => {
                try {
                    return localStorage.getItem(k);
                } catch (e) {
                    return null;
                }
            }
              , lsSet = (k, v) => {
                try {
                    localStorage.setItem(k, v);
                } catch (e) {}
            }
            ;
            const ssGet = k => {
                try {
                    return sessionStorage.getItem(k);
                } catch (e) {
                    return null;
                }
            }
              , ssSet = (k, v) => {
                try {
                    v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k);
                } catch (e) {}
            }
            ;
            const escN = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;'
            }[c]));
            const KIND = {
                news: ['📢', 'News'],
                festival: ['🎉', 'Festival'],
                update: ['🆕', 'Update'],
                event: ['📅', 'Event']
            };
            let list = []
              , loaded = false
              , toasted = lsGet('mgc-news-toast') || '';
            const seenAt = () => +lsGet('mgc-news-seen') || 0;
            const inLang = a => {
                const l = (window.MGC && MGC.lang) || 'en'
                  , t = (l === 'ms' || l === 'zh') && a[l];
                return {
                    title: (t && t.title) || a.title,
                    text: (t && t.text) || a.text
                };
            }
            ;
            const badge = () => {
                const n = list.filter(a => a.at > seenAt()).length
                  , e = $('#newsN');
                e.hidden = !n;
                e.textContent = n > 9 ? '9+' : String(n);
            }
            ;
            const when = t => {
                const d = new Date(t);
                return d.toLocaleDateString(undefined, {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric'
                });
            }
            ;
            const render = () => {
                const box = $('#newsList')
                  , owner = !!ssGet('mgc-admin');
                box.innerHTML = !online() ? '<p class="news-none">📢 Announcements show on the online version of the game.</p>' : !loaded ? '<p class="news-none">Loading…</p>' : !list.length ? '<p class="news-none">No announcements right now. Check back soon!</p>' : list.map(a => {
                    const k = KIND[a.kind] || KIND.news
                      , t = inLang(a);
                    return `<article class="news-card ${escN(a.kind)}${a.pin ? ' pin' : ''}${a.at > seenAt() ? ' new' : ''}" data-id="${escN(a.id)}">
              <div class="nc-top"><span class="nc-emo">${escN(a.emoji || k[0])}</span><b class="nc-title"></b>${owner ? '<button class="nc-del" title="Delete">✕</button>' : ''}</div>
              <small class="nc-meta">${a.pin ? '📌 ' : ''}${k[0]} ${k[1]} · ${when(a.at)}${a.at > seenAt() ? ' · <em>NEW</em>' : ''}</small><p class="nc-text"></p></article>`;
                }
                ).join('');
                // the owner's words go in as plain text (never HTML)
                box.querySelectorAll('.news-card').forEach(c => {
                    const a = list.find(q => q.id === c.dataset.id);
                    if (!a)
                        return;
                    const t = inLang(a);
                    c.querySelector('.nc-title').textContent = t.title;
                    c.querySelector('.nc-text').textContent = t.text;
                }
                );
                box.querySelectorAll('.nc-del').forEach(b => b.onclick = async () => {
                    const id = b.closest('.news-card').dataset.id;
                    if (!confirmDel(id))
                        return;
                    const r = await fetch('/api/admin/announce/delete', {
                        method: 'POST',
                        headers: {
                            'content-type': 'application/json'
                        },
                        body: JSON.stringify({
                            key: ssGet('mgc-admin'),
                            id
                        })
                    }).catch( () => null);
                    if (r && r.ok) {
                        list = list.filter(q => q.id !== id);
                        render();
                        badge();
                    } else
                        hud.toast('Could not delete it (key?).', 'bad');
                }
                );
            }
            ;
            let delArm = '';
            const confirmDel = id => {
                if (delArm === id) {
                    delArm = '';
                    return true;
                }
                delArm = id;
                hud.toast('Tap ✕ again to delete this announcement.');
                setTimeout( () => {
                    if (delArm === id)
                        delArm = '';
                }
                , 4000);
                return false;
            }
            ;
            hud.loadNews = async () => {
                if (!online()) {
                    loaded = true;
                    render();
                    return list;
                }
                try {
                    const r = await fetch('/api/announcements', {
                        cache: 'no-store'
                    });
                    if (r.ok) {
                        const j = await r.json();
                        list = Array.isArray(j.list) ? j.list : [];
                    }
                } catch (e) {}
                loaded = true;
                badge();
                if (!$('#panelNews').hidden)
                    render();
                // something new and important (a festival greeting or a pinned notice): one toast pointing at 📢
                const hot = list.find(a => a.at > seenAt() && (a.kind === 'festival' || a.pin));
                if (hot && toasted !== hot.id) {
                    toasted = hot.id;
                    lsSet('mgc-news-toast', hot.id);
                    hud.toast(`${hot.emoji || (KIND[hot.kind] || KIND.news)[0]} ${inLang(hot).title} · open 📢 Pengumuman in the menu`, 'good');
                }
                return list;
            }
            ;
            hud.openNews = () => {
                hud.toggle('news', true);
                render();
                const top = list.reduce( (m, a) => Math.max(m, a.at || 0), 0);
                if (top)
                    lsSet('mgc-news-seen', String(top));
                setTimeout(badge, 50);
                if (!loaded)
                    hud.loadNews();
            }
            ;
            $('#btnNews').onclick = () => hud.openNews();
            setTimeout( () => hud.loadNews(), 2500);
            setInterval( () => hud.loadNews(), 5 * 60e3);
            // owner: post one (the key is checked by the server and kept for this tab only, never in the code). Players never see the
            // form: it shows only when the game is opened with ?owner=1 (or #owner), or this tab already holds the owner's key
            const ownerMode = () => /[?&#]owner(=1)?(&|$)/.test(location.search + '&') || /#owner\b/.test(location.hash) || !!ssGet('mgc-admin');
            $('#newsOwner').hidden = !ownerMode();
            let nwKind = 'news';
            $('#nwKind').querySelectorAll('button').forEach(b => b.onclick = () => {
                nwKind = b.dataset.v;
                $('#nwKind').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
            }
            );
            $('#newsOwner').addEventListener('toggle', () => {
                if (ssGet('mgc-admin'))
                    $('#nwKey').value = ssGet('mgc-admin');
            }
            );
            $('#nwPost').onclick = async () => {
                const st = (t, ok) => {
                    const e = $('#nwStatus');
                    e.textContent = t;
                    e.className = 'sg-status' + (ok === true ? ' ok' : ok === false ? ' bad' : '');
                }
                ;
                const key = $('#nwKey').value.trim()
                  , title = $('#nwTitle').value.trim()
                  , text = $('#nwText').value.trim();
                if (!key) {
                    st('Enter your ADMIN_KEY first.', false);
                    return;
                }
                if (!title || !text) {
                    st('A title and a message, please.', false);
                    return;
                }
                if (!online()) {
                    st('Announcements are posted on the online version of the game.', false);
                    return;
                }
                st('Posting…');
                const body = {
                    key,
                    kind: nwKind,
                    emoji: $('#nwEmoji').value.trim(),
                    title,
                    text,
                    days: +$('#nwDays').value || 0,
                    pin: $('#nwPin').checked,
                    ms: {
                        title: $('#nwTitleMs').value.trim(),
                        text: $('#nwTextMs').value.trim()
                    },
                    zh: {
                        title: $('#nwTitleZh').value.trim(),
                        text: $('#nwTextZh').value.trim()
                    }
                };
                try {
                    const r = await fetch('/api/admin/announce', {
                        method: 'POST',
                        headers: {
                            'content-type': 'application/json'
                        },
                        body: JSON.stringify(body)
                    });
                    if (r.status === 403) {
                        ssSet('mgc-admin', '');
                        st('Wrong key.', false);
                        return;
                    }
                    if (!r.ok) {
                        const j = await r.json().catch( () => ({}));
                        st(j.error || 'Could not post.', false);
                        return;
                    }
                    ssSet('mgc-admin', key);
                    ['#nwTitle', '#nwText', '#nwTitleMs', '#nwTextMs', '#nwTitleZh', '#nwTextZh', '#nwEmoji'].forEach(s => {
                        $(s).value = '';
                    }
                    );
                    st('📢 Posted! Everyone sees it within 5 minutes (or when they open 📢).', true);
                    await hud.loadNews();
                    render();
                } catch (e) {
                    st('No connection.', false);
                }
            }
            ;
            const rst = (t, ok) => {
                const e = $('#nwRepStatus');
                e.textContent = t;
                e.className = 'sg-status' + (ok === true ? ' ok' : ok === false ? ' bad' : '');
            }
            ;
            const adminKey = () => ($('#nwKey').value.trim() || ssGet('mgc-admin') || '');
            const loadReports = async () => {
                const box = $('#nwRepList')
                  , key = adminKey();
                if (!key) {
                    rst('Enter your ADMIN_KEY first.', false);
                    return;
                }
                if (!online()) {
                    rst('Reports are listed on the online version of the game.', false);
                    return;
                }
                rst('Loading…');
                box.textContent = '';
                try {
                    const r = await fetch('/api/admin/reports?key=' + encodeURIComponent(key), {
                        cache: 'no-store'
                    });
                    if (r.status === 403) {
                        ssSet('mgc-admin', '');
                        rst('Wrong key.', false);
                        return;
                    }
                    if (!r.ok) {
                        rst('Could not load reports.', false);
                        return;
                    }
                    const j = await r.json();
                    ssSet('mgc-admin', key);
                    const list = Array.isArray(j.list) ? j.list : [];
                    if (!list.length) {
                        box.textContent = 'No reports right now.';
                        rst('No reports right now.', true);
                        return;
                    }
                    list.forEach(item => {
                        const el = document.createElement('article');
                        el.className = 'news-rep';
                        const meta = document.createElement('p');
                        meta.className = 'news-rep-meta';
                        const when = item.at ? new Date(item.at).toLocaleString() : '';
                        meta.textContent = `${item.reporter || '?'} → ${item.reported || '?'} · ${when} · ${item.n || 0} messages`;
                        const snap = document.createElement('div');
                        snap.className = 'news-rep-snap';
                        (item.snapshot || []).forEach(m => {
                            const p = document.createElement('p');
                            p.textContent = `${m.from || ''}: ${m.body || ''}`;
                            snap.appendChild(p);
                        }
                        );
                        const actions = document.createElement('div');
                        actions.className = 'news-rep-actions';
                        const del = document.createElement('button');
                        del.type = 'button';
                        del.textContent = 'Delete this chat';
                        del.onclick = async () => {
                            const res = await fetch('/api/admin/dm/delete', {
                                method: 'POST',
                                headers: {
                                    'content-type': 'application/json'
                                },
                                body: JSON.stringify({
                                    key: adminKey(),
                                    report: item.id
                                })
                            }).catch( () => null);
                            if (res && res.ok) {
                                const out = await res.json().catch( () => ({}));
                                rst(`Removed ${out.removed || 0} messages.`, true);
                                loadReports();
                            } else
                                rst('Could not delete.', false);
                        }
                        ;
                        const ban = document.createElement('button');
                        ban.type = 'button';
                        ban.textContent = 'Block from DMs';
                        ban.onclick = async () => {
                            const res = await fetch('/api/admin/dm/ban', {
                                method: 'POST',
                                headers: {
                                    'content-type': 'application/json'
                                },
                                body: JSON.stringify({
                                    key: adminKey(),
                                    name: item.reported,
                                    on: true
                                })
                            }).catch( () => null);
                            if (res && res.ok) {
                                rst(`${item.reported} can no longer send DMs.`, true);
                            } else
                                rst('Could not block.', false);
                        }
                        ;
                        actions.appendChild(del);
                        actions.appendChild(ban);
                        el.appendChild(meta);
                        el.appendChild(snap);
                        el.appendChild(actions);
                        box.appendChild(el);
                    }
                    );
                    rst(`${list.length} report${list.length === 1 ? '' : 's'}.`, true);
                } catch (e) {
                    rst('No connection.', false);
                }
            }
            ;
            $('#nwRepLoad').onclick = loadReports;
            $('#newsOwner').addEventListener('toggle', () => {
                if ($('#newsOwner').open && adminKey())
                    loadReports();
            }
            );
        }
        // the ✨ Shop gem sits against the minimap, whatever size the minimap is on this screen
        {
            const fab = $('#btnShop')
              , mm = els.mm || document.getElementById('minimap');
            const fit = () => {
                if (mm && mm.offsetHeight)
                    fab.style.setProperty('--mmH', mm.offsetHeight + 'px');
            }
            ;
            fit();
            addEventListener('resize', fit);
            setInterval(fit, 1500);
        }
        // ✨ Kedai Lepak (js/account.js): only on the game's own server
        $('#btnShop').onclick = () => {
            hud.closeAll();
            if (MGC.account && MGC.account.server)
                MGC.account.openShop();
            else
                hud.toast('✨ The Shop opens on the online version of the game (your website on the game server). It is not available in this offline / preview copy.');
        }
        ;
        // 🚪 log out (only with an account on the game's own server): the game flies you back up into the clouds first
        {
            const lo = $('#btnLogout')
              , sync = () => {
                const on = !!(MGC.account && MGC.account.server && MGC.account.loggedIn);
                lo.hidden = !on;
                // who is logged in, shown in the menu next to Log out
                const who = $('#menuWho')
                  , me = on && MGC.account.me;
                if (who) {
                    who.hidden = !me;
                    $('#menuWhoEmail').textContent = me ? (me.email || me.name || '') : '';
                    who.title = who.textContent.trim();
                }
            }
            ;
            if (MGC.account) {
                MGC.account.onChange(sync);
                (MGC.account.ready || Promise.resolve()).then(sync);
            }
            sync();
            // 🚪 Log out: a popup asks first (it was "tap again", which on phones only turned the icon red)
            lo.onclick = () => {
                hud.closeAll();
                if (MGC.mini.isOpen && MGC.mini.isOpen())
                    return;
                const me = MGC.account && MGC.account.me
                  , who = me ? (me.email || me.name || '') : '';
                MGC.mini.choose('🚪 Log out?', `${who ? `Log out of ${who}? ` : ''}Your game is saved to your account: log in again any time to carry on.`, [{
                    id: 'no',
                    label: 'Cancel',
                    sub: 'Stay logged in',
                    cancel: true
                }, {
                    id: 'out',
                    label: '🚪 Yes, log out'
                }], id => {
                    if (id === 'out')
                        hud.onLogout ? hud.onLogout() : MGC.account.logout();
                }
                );
            }
            ;
        }
        // ---------- Support the developer: links set in js/config.js (MGC_SUPPORT); the button only shows when something is set ----------
        {
            const SP = window.MGC_SUPPORT || {}
              , link = SP.link || SP.coffee || '';
            if (/^https:\/\//.test(link)) {
                const a = $('#spCoffee');
                a.href = link;
                a.textContent = SP.linkLabel || '💳 Donate online (card / FPX / e-wallet)';
                a.hidden = false;
            }
            if (SP.qr) {
                $('#spQr').src = SP.qr;
                $('#spQrBox').hidden = false;
            }
            if (SP.cost) {
                $('#spCost').textContent = `🖥️ Server cost: ${SP.cost}`;
                $('#spCost').hidden = false;
            }
            $('#spSoon').hidden = !!(SP.qr || /^https:\/\//.test(link));
            // online donation through the server's payment gateway (Stripe now, Billplz later: the server decides, see server/payments.js)
            const onServer = window.MGC_SERVER === 'auto' && /^https?:$/.test(location.protocol);
            let online = null
              , spBusy = false;
            const spSt = (t, ok) => {
                const e = $('#spStatus');
                e.textContent = t;
                e.className = 'sg-status' + (ok === true ? ' ok' : ok === false ? ' bad' : '');
            }
            ;
            const amt = () => Math.round((+$('#spAmt').value || 0) * 100) / 100;
            const payLbl = () => {
                $('#spPay').textContent = `💳 Donate RM ${amt() % 1 ? amt().toFixed(2) : amt()}`;
                $('#spAmts').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === amt() ? 'true' : 'false'));
            }
            ;
            $('#spAmt').addEventListener('input', payLbl);
            const loadOnline = () => {
                if (!onServer || online)
                    return;
                fetch('/api/donate/info').then(r => r.json()).then(j => {
                    online = j;
                    if (!j.enabled)
                        return;
                    $('#spAmts').innerHTML = j.presets.map(v => `<button data-v="${v}">RM ${v}</button>`).join('');
                    $('#spAmts').querySelectorAll('button').forEach(b => b.onclick = () => {
                        $('#spAmt').value = b.dataset.v;
                        payLbl();
                    }
                    );
                    $('#spAmt').min = j.min;
                    $('#spOnline').hidden = false;
                    $('#spSoon').hidden = true;
                    payLbl();
                }
                ).catch( () => {}
                );
            }
            ;
            $('#spPay').onclick = async () => {
                if (spBusy || !online || !online.enabled)
                    return;
                const a = amt();
                if (!(a >= online.min && a <= online.max)) {
                    spSt(`Amount must be RM ${online.min} – RM ${online.max}.`, false);
                    return;
                }
                spBusy = true;
                $('#spPay').disabled = true;
                spSt('Opening the payment page…');
                const w = (MGC.payWindow || ( () => {
                    try {
                        return window.open('', 'lepak-pay', 'width=480,height=720');
                    } catch (e) {
                        return null;
                    }
                }
                ))();
                // inside the tap so phones don't block it
                try {
                    const r = await fetch('/api/donate', {
                        method: 'POST',
                        headers: Object.assign({
                            'content-type': 'application/json'
                        }, (MGC.account && MGC.account.authHeaders && MGC.account.authHeaders()) || {}),
                        body: JSON.stringify({
                            amount: a,
                            name: $('#spName').value.trim(),
                            msg: $('#spMsg').value.trim(),
                            popup: w ? 1 : 0
                        })
                    });
                    const j = await r.json().catch( () => ({}));
                    if (r.ok && j.url) {
                        if (j.ref && hud.onDonateRef)
                            hud.onDonateRef(j.ref);
                        if (w) {
                            w.location = j.url;
                            spSt('Payment page opened in the popup. The game stays here. Terima kasih! 🙏', true);
                            const watch = MGC.payWatch || null;
                            const after = info => {
                                if (info && info.status === 'cancel') {
                                    spSt('Donation cancelled. No money was taken.', false);
                                    hud.toast('Donation cancelled. No money was taken.');
                                    return;
                                }
                                spSt('Checking your donation…', true);
                                if (hud.pollSupporter)
                                    hud.pollSupporter(true);
                                if (hud.refreshThanks)
                                    hud.refreshThanks();
                                if (info && info.status === 'ok')
                                    hud.toast('❤️ Terima kasih for your donation! It helps keep the server running.', 'good');
                            }
                            ;
                            if (watch)
                                watch(w, after);
                            else {
                                const tick = setInterval( () => {
                                    if (!w || w.closed) {
                                        clearInterval(tick);
                                        after({
                                            status: 'close'
                                        });
                                    }
                                }
                                , 400);
                            }
                        } else
                            location.href = j.url;
                    } else {
                        if (w)
                            w.close();
                        spSt(j.error || 'Could not open the payment page. Try again later.', false);
                    }
                } catch (e) {
                    if (w)
                        w.close();
                    spSt('No connection. Try again later.', false);
                }
                spBusy = false;
                $('#spPay').disabled = false;
            }
            ;
            // back from the payment page: ?donate=ok / ?donate=cancel
            {
                const q = new URLSearchParams(location.search).get('donate');
                if (q) {
                    setTimeout( () => hud.toast(q === 'ok' ? '❤️ Terima kasih for your donation! It helps keep the server running.' : 'Donation cancelled. No money was taken.', q === 'ok' ? 'good' : ''), 2500);
                    try {
                        history.replaceState(null, '', location.pathname + location.hash);
                    } catch (e) {}
                }
            }
            hud.openSupport = () => {
                loadOnline();
                hud.toggle('support', true);
                if (hud.refreshThanks)
                    hud.refreshThanks();
            }
            ;
            // the supporters list is fresh whenever you open it
            // supporter badge (verified by the server) and the recent supporters list
            const SUPN = ['', '🥉 Bronze', '🥈 Silver', '🥇 Gold', '💠 Platinum', '💎 Diamond'];
            hud.setSupporter = (tier, total) => {
                const lv = $('#hudLvl');
                if (lv)
                    lv.classList.toggle('sup', !!tier),
                    lv.dataset.sup = tier || '';
                const m = $('#spMine');
                if (tier) {
                    m.textContent = `Your badge: ${SUPN[tier]} Supporter · RM ${(+total || 0).toFixed(2)} donated. Terima kasih!`;
                    m.hidden = false;
                } else
                    m.hidden = true;
            }
            ;
            hud.setSupporterWall = list => {
                const L = (list || []).slice(0, 30);
                // all of them: the list scrolls
                $('#spWall').hidden = !L.length;
                $('#spWallList').innerHTML = L.map(n => `<span class="t${n.tier || 1}">${['', '🥉', '🥈', '🥇', '💠', '💎'][n.tier || 1]} ${String(n.name).replace(/[<>&"]/g, '')}${n.amount ? ` <b>RM ${+n.amount % 1 ? (+n.amount).toFixed(2) : +n.amount}</b>` : ''}</span>`).join('');
            }
            ;
            $('#btnSupport').onclick = () => hud.openSupport();
        }
        $('#sgSend').onclick = async () => {
            const text = $('#sgText').value.trim();
            if (sgBusy)
                return;
            if (text.length < 5) {
                sgSt('Please write a little more first.', false);
                return;
            }
            if (Date.now() - sgSentAt < 20000) {
                sgSt('Sent already! Give it a moment before the next one.', false);
                return;
            }
            const contact = $('#sgContact').value.trim() || sgAccEmail();
            if (!sgEmailOk(contact)) {
                sgSt(contact ? 'That email doesn\'t look right (like name@email.com).' : 'Please enter your email so the developer can reply to you.', false);
                $('#sgContact').focus();
                return;
            }
            if (!(window.MGC_SERVER === 'auto' && /^https?:$/.test(location.protocol))) {
                sgSt('The suggestion box works on the online version of the game (the multiplayer site).', false);
                return;
            }
            sgBusy = true;
            $('#sgSend').disabled = true;
            sgSt('Sending…');
            const ctx = hud.suggestCtx ? hud.suggestCtx() : {};
            try {
                let tok = null;
                try {
                    tok = localStorage.getItem('mgc-auth');
                } catch (e) {}
                const r = await fetch('/api/suggest', {
                    method: 'POST',
                    headers: Object.assign({
                        'content-type': 'application/json'
                    }, tok ? {
                        authorization: 'Bearer ' + tok
                    } : {}),
                    body: JSON.stringify(Object.assign({
                        cat: sgCat,
                        text,
                        contact,
                        dev: navigator.userAgent.slice(0, 160)
                    }, ctx))
                });
                const j = await r.json().catch( () => ({}));
                if (r.ok) {
                    sgSentAt = Date.now();
                    $('#sgText').value = '';
                    $('#sgCount').textContent = '0 / 1000';
                    sgSt('Terima kasih! Your message was sent to the developer. 🙏', true);
                    hud.toast('💡 Suggestion sent. Terima kasih!', 'good');
                } else
                    sgSt(j.error || 'Could not send right now. Try again later.', false);
            } catch (e) {
                sgSt('No connection. Try again later.', false);
            }
            sgBusy = false;
            $('#sgSend').disabled = false;
        }
        ;
        hud.setPadHint = txt => {
            $('#padHint').textContent = txt;
        }
        ;
        hud.setGfxHint = txt => {
            $('#gfxHint').textContent = txt;
        }
        ;
        {
            const v = (window.MGC && MGC.VERSION) || '';
            const vh = $('#verHint');
            if (vh)
                vh.textContent = `Malaysia Lepak City v${v} · ${MGC.isTouch ? 'phone' : 'computer'} build`;
            const lv = document.getElementById('ldVer');
            if (lv)
                lv.textContent = 'v' + v;
        }
        hud.openSettings = () => {
            refreshSet();
            hud.toggle('settings', true);
        }
        ;
        setTimeout( () => {
            if (hud.onSettings)
                hud.onSettings(SET);
        }
        , 0);
        // 🎒 Inventory, 📊 Stats and 🚗 Vehicle each have their own button in the menu (Stats and Vehicle used to be tabs inside
        // the bag); they share one panel. The same button again closes it.
        const INV_TITLE = {
            items: 'Inventory',
            stats: '📊 Stats',
            car: '🚗 Vehicle'
        };
        hud.openInvTab = t => {
            const same = hud.isOpen('inv') && tab === t;
            tab = t;
            $('#invTitle').textContent = MGC.tr ? MGC.tr(INV_TITLE[t]) : INV_TITLE[t];
            if (same) {
                hud.toggle('inv', false);
                return;
            }
            if (hud.isOpen('inv')) {
                if (hud.onOpen)
                    hud.onOpen('inv');
            } else
                hud.toggle('inv', true);
        }
        ;
        $('#btnInv').onclick = () => hud.openInvTab('items');
        $('#btnStats').onclick = () => hud.openInvTab('stats');
        $('#btnVeh').onclick = () => hud.openInvTab('car');
        $('#btnPets').onclick = () => {
            if (hud.onPets)
                hud.onPets();
        }
        ;
        hud.setPetCount = n => {
            const e = $('#petN');
            if (e) {
                e.hidden = !n;
                e.textContent = n;
            }
        }
        ;
        $('#btnChat').onclick = () => hud.toggle('chat');
        $('#chatQuick').onclick = () => {
            hud.showMeme(false);
            hud.toggle('chat');
        }
        ;
        // 🎤 voice chat: the first tap switches it on (asks for the mic); after that hold to talk
        {
            const b = $('#micBtn');
            let held = false;
            const down = e => {
                e.preventDefault();
                if (!hud.onMic)
                    return;
                held = true;
                try {
                    b.setPointerCapture(e.pointerId);
                } catch (_) {}
                hud.onMic(true);
            }
            ;
            const up = e => {
                if (!held)
                    return;
                held = false;
                if (hud.onMic)
                    hud.onMic(false);
            }
            ;
            b.addEventListener('pointerdown', down);
            b.addEventListener('pointerup', up);
            b.addEventListener('pointercancel', up);
            b.addEventListener('lostpointercapture', up);
            b.addEventListener('contextmenu', e => e.preventDefault());
        }
        hud.setMic = (on, talking) => {
            const b = $('#micBtn');
            b.classList.toggle('on', !!on);
            b.classList.toggle('talking', !!talking);
        }
        ;
        // the voice row in the chat panel: who you can hear right now, a mute button each, and voice off
        const escV = t => String(t).replace(/[&<>"']/g, c => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[c]));
        hud.setVoice = (st) => {
            const el = $('#voiceBar');
            if (!st || !st.on) {
                el.hidden = true;
                el.innerHTML = '';
                return;
            }
            el.hidden = false;
            el.innerHTML = `<b>🎤 Voice on</b>${st.relay ? '' : ' <small>(no relay set up: some networks can\'t connect)</small>'} ` + (st.people.length ? st.people.map(p => `<button class="vp${p.muted ? ' muted' : ''}" data-vp="${p.peer}">${p.talking ? '🔊' : '🙂'} ${escV(p.name)} ${p.muted ? '🔇' : ''}</button>`).join('') : '<small>Nobody near you has voice on.</small>') + ' <button class="voff">Turn voice off</button>';
            el.querySelectorAll('[data-vp]').forEach(x => x.onclick = () => hud.onVoiceMute && hud.onVoiceMute(x.dataset.vp));
            el.querySelector('.voff').onclick = () => hud.onVoiceOff && hud.onVoiceOff();
        }
        ;
        $('#btnHelp').onclick = () => hud.toggle('help');
        // (the Photo button left the menu: the camera is in the phone 📱, and P still works on a keyboard)
        // phones: fold the quest card and the menu row away to see more of the street (remembered on this device)
        // (computers too: the menu sits behind one ☰ Menu button and opens as a grid, instead of one very long row)
        const FOLD_KEY = MGC.isTouch || document.body.classList.contains('touch') ? 'mgc-hudfold' : 'mgc-hudfold-pc';
        const setFold = on => {
            document.body.classList.toggle('hud-fold', on);
            const b = $('#btnFold');
            b.dataset.icon = on ? '☰' : '◀';
            b.setAttribute('aria-expanded', String(!on));
            b.setAttribute('aria-label', on ? 'Show quest and menu' : 'Hide quest and menu');
            try {
                localStorage.setItem(FOLD_KEY, on ? '1' : '0');
            } catch (e) {}
        }
        ;
        // phones start with the menu folded into one ☰ button (the quest chip stays); tapping a menu button folds it again
        let foldInit = true;
        try {
            const v = localStorage.getItem(FOLD_KEY);
            if (v !== null)
                foldInit = v === '1';
        } catch (e) {}
        setFold(foldInit);
        $('#btnFold').onclick = () => setFold(!document.body.classList.contains('hud-fold'));
        document.querySelectorAll('.btnrow .hb:not(.hb-fold)').forEach(b => b.addEventListener('click', () => {
            setTimeout( () => {
                if (b.dataset.sure === '1' || b.dataset.armed)
                    return;
                setFold(true);
            }
            , 60);
        }
        ));
        // checked after the button's own handler: a first tap that arms it (New game, Log out) keeps the menu open   // a "tap again" button stays open for the second tap
        $('#btnSound').onclick = () => {
            MGC.audio.unlock();
            hud.toast(MGC.audio.toggleMute() ? 'Sound off' : 'Sound on');
        }
        ;
        hud.setQuestHtml = html => {
            $('#questBody').innerHTML = html;
        }
        ;
        hud.setInvHtml = html => {
            $('#invBody').innerHTML = html;
        }
        ;
        let tab = 'items';
        hud.tab = () => tab;

        // chat
        const msgs = $('#chatMsgs');
        hud.chat = (who, text, sys, peer) => {
            const d = document.createElement('div');
            d.className = sys ? 'sys' : '';
            d.innerHTML = sys ? '' : '<b></b> ';
            if (!sys)
                d.querySelector('b').textContent = who + ':';
            if (sys)
                d.appendChild(document.createTextNode(text));
            else {
                const sp = document.createElement('span');
                sp.setAttribute('translate', 'no');
                sp.textContent = text;
                d.appendChild(sp);
            }
            if (peer && hud.onReport) {
                const rb = document.createElement('button');
                rb.className = 'report';
                rb.title = 'Report & mute ' + who;
                rb.setAttribute('aria-label', 'Report and mute ' + who);
                rb.textContent = '⚑';
                rb.onclick = () => {
                    rb.disabled = true;
                    hud.onReport(peer, who, text);
                }
                ;
                d.appendChild(rb);
            }
            msgs.appendChild(d);
            msgs.scrollTop = msgs.scrollHeight;
        }
        ;
        $('#chatForm').addEventListener('submit', e => {
            e.preventDefault();
            const v = $('#chatInput').value.trim();
            if (v && hud.onChat)
                hud.onChat(v);
            $('#chatInput').value = '';
        }
        );

        // ---------- Weapon wheel ----------
        // same pictures as the bag; picking here or in the bag equips the same weapon
        const WEAPONS = [['tangan', 'Tangan'], ['selipar', 'Selipar'], ['payung', 'Payung'], ['durian', 'Durian']];
        const wImg = id => `<img src="${MGC.itemIcon(id)}" alt="">`;
        els.wheel.innerHTML = '<div class="ring">' + WEAPONS.map( ([ic,n], i) => `<button data-w="${i}" style="--a:${i * 90 - 90}deg"><span>${wImg(ic)}</span><small>${n} · ∞</small></button>`).join('') + '<p>Click / X to attack</p></div>';
        let wheelSel = 0;
        els.wheel.querySelectorAll('[data-w]').forEach(b => {
            b.addEventListener('mouseenter', () => {
                wheelSel = +b.dataset.w;
                mark();
            }
            );
            b.addEventListener('click', () => {
                wheelSel = +b.dataset.w;
                hud.showWheel(false);
            }
            );
        }
        );
        const mark = () => els.wheel.querySelectorAll('[data-w]').forEach(b => b.classList.toggle('sel', +b.dataset.w === wheelSel));
        hud.showWheel = on => {
            els.wheel.hidden = !on;
            mark();
            if (!on) {
                hud.setWeapon(WEAPONS[wheelSel][0]);
                if (hud.onWeapon)
                    hud.onWeapon(WEAPONS[wheelSel][1]);
            }
        }
        ;
        // equip from elsewhere (the bag): keep the wheel and the button in step
        hud.selectWeapon = name => {
            const i = WEAPONS.findIndex(w => w[1] === name);
            if (i < 0)
                return;
            wheelSel = i;
            mark();
            hud.setWeapon(WEAPONS[i][0]);
        }
        ;
        $('#weaponBtn').onclick = () => hud.showWheel(els.wheel.hidden);
        els.wheel.addEventListener('click', e => {
            if (!e.target.closest('[data-w]'))
                hud.showWheel(false);
        }
        );
        // tap outside the ring closes it (touch)

        // ---------- Map guide (legend) ----------
        // the first rows follow the district you're in (KLCC: the towers and the park; Bukit Bintang: Pavilyun and Jalan Alor)
        const BB = MGC.DISTRICT === 'bb';
        const LEGEND = [].concat(BB ? [['tower', '#8a6a2f', 'Landmark: Pavilyun Bukit Bintang (and Lot 10)'], ['alor', '#b3121b', 'Jalan Alor food street: hawker stalls, satay, durian']] : [['tower', '#7a8494', 'Landmark: twin towers · Suria KLCC mall 9 AM – 4 AM'], ['fountain', '#3d7fd1', 'KLCC Park fountain']], [['car', '#e0473a', 'Your car (gold pin)'], ['motor', '#3d7fd1', 'Your kapchai (gold pin)'], ['car', '#00b14f', 'Your Grob ride or food rider (green pin)'], ['pump', '#00a19c', 'Petrona: petrol · 24 hours'], ['wrench', '#b8860b', 'Bengkel Ah Seng: repair, modify, tow · 24 hours'], ['mamak', '#2f7d4f', 'Mamak 24 jam: teh tarik, roti canai, Mamak Rush · 24 hours'], ['bowl', '#3fa66a', 'Kedai makan: kopitiam, roti bakar, nasi kandar & bak kut teh · 9 AM – 4 AM'], ['gerai', '#c0392b', 'Gerai tepi jalan · 9 AM – 9 PM: pisang goreng, cucur, apam balik'], ['pasar', '#e0473a', 'Pasar malam · Sundays 7 PM – 12 AM (on the map only while it\'s on)'], ['durian', '#5f8f2a', 'Pesta Durian · coast promenade, every day 8 AM – 11 PM'], ['bazaar', '#1e8449', 'Bazar Ramadan · daily 3 PM – 8 PM (on the map only while it\'s on)'], ['carmeet', '#8e44ad', 'Car meet · Fridays 8 PM – 10 PM (on the map only while it\'s on)'], ['aes', '#e9b949', 'Kamera AES: 60 km/h, flash = saman RM 150'], ['disco', '#b03ad8', 'Zooq Club: night club, dance & drinks · 6 PM – 4 AM'], ['monorail', '#3d7fd1', 'Monorail: KLCC ⇄ Bukit Bintang (RM 2.10) · any time'], ['burger', '#da291c', 'MCB · 24 hours'], ['drumstick', '#c8102e', 'KTC · 9 AM – 4 AM'], ['cup', '#5f259f', 'Drinks: TeaLuv, Boostz, ChaGii · 9 AM – 4 AM'], ['dumbbell', '#6a2c91', 'Anytune Fitness gym · 24 hours'], ['shirt', '#d0688a', 'Kedai Baju Aisyah: everyday clothes · 9 AM – 4 AM'], ['shoe', '#b8860b', 'Kedai Kasut Ah Lek: shoes · 9 AM – 4 AM'], ['heart', '#e0473a', 'Thank-you board: names of players who donated (❤ Donate to get yours on it)'], ['paw', '#2bb3a3', 'Meow Woof Pet Shop: toys, beds, collars, pet clothes & food · 9 AM – 4 AM'], ['bird', '#1fa59a', 'Pet Paradise (by the coast): birds, rabbits, snakes, pet food, collars & toys · 9 AM – 4 AM'], ['grocer', '#07864a', 'Joya Grocer: bahan dapur, groceries for cooking at home · 9 AM – 4 AM'], ['mart', '#e0231c', '88 Speedmart: snacks, ice cream, groceries, cat food · 9 AM – 4 AM'], ['pill', '#1d9a52', 'Farmasi: ubat, vitamin & first aid kits · 9 AM – 4 AM'], ['star', '#e0473a', 'Kedai Mainan: toys for your home · 9 AM – 4 AM'], ['ring', '#d4af37', 'Kedai Emas: gold rings, chains, earrings, bangles · 9 AM – 4 AM'], ['scissors', '#2e4a72', 'Kedai Gunting: haircut, hair colour, misai · 9 AM – 4 AM'], ['needle', '#c2557a', 'Tukang Jahit: re-colour your shirt & pants · 9 AM – 4 AM'], ['sofa', '#8a5a35', 'Furniture shop · 9 AM – 4 AM'], ['bag', '#3a2a1e', 'Boutiques & Pavilyun · 9 AM – 4 AM'], ['bank', '#ffc72c', 'Bank & ATM: deposit, home loans · 9 AM – 4 AM'], ['ball', '#1f3d6b', 'Pusat Sukan: badminton, pickleball, bowling, futsal · 9 AM – 4 AM'], ['cross', '#1d7a46', 'Klinik: treatment & first aid kits · 24 hours'], ['house', '#9a6338', 'Homes for sale (your own home: gold pin)'], ['myhome', '#e6b422', 'My house: route home (home in the other district? goes to the monorail)'], ['recycle', '#2f9e4f', 'Pusat Kitar Semula: sell scrap from rubbish bins · 9 AM – 4 AM'], ['police', '#2e4a72', 'Balai Polis (lokap, bail, WANTED board) · 24 hours'], ['card', '#1f4e9c', 'Pejabat JPJ: licence tests, road tax, insurance · 9 AM – 4 AM'], ['mosque', '#1f8a6a', 'Masjid Al-Hidayah: wuduk, solat, baca Quran · 24 hours'], ['pagoda', '#b3261e', 'Tokong Guan Yin: joss sticks, kau chim, offerings · 24 hours'], ['kuil', '#e58a2b', 'Kuil Sri Ganesar: bell, archanai, vibhuti · 24 hours'], ['showroom', '#1b5fb6', 'Proten 3S Centre: buy & trade in cars · 9 AM – 4 AM'], ['motoshop', '#d6312a', 'Kedai Motor Ah Keong: buy & trade in motorbikes · 9 AM – 4 AM'], ['dot', '#ff3b30', 'Flashing dot: police car chasing you'], ['quest', '#ffd34d', 'Yellow marker: your quest target']]);
        const legendIcon = (kind, col) => {
            const c = document.createElement('canvas');
            c.width = c.height = 40;
            const x = c.getContext('2d');
            x.translate(20, 20);
            x.fillStyle = '#fffaf0';
            x.beginPath();
            x.arc(0, 0, 17, 0, 7);
            x.fill();
            x.strokeStyle = col;
            x.lineWidth = 3;
            x.stroke();
            if (kind === 'dot') {
                x.fillStyle = col;
                x.beginPath();
                x.arc(0, 0, 7, 0, 7);
                x.fill();
            } else if (kind === 'quest') {
                x.fillStyle = col;
                x.beginPath();
                x.moveTo(0, -11);
                x.lineTo(8, 0);
                x.lineTo(0, 11);
                x.lineTo(-8, 0);
                x.closePath();
                x.fill();
            } else
                drawIcon(x, kind, 0, 0, col);
            return c;
        }
        ;
        hud.LEGEND = LEGEND;
        // (the Grob ride app offers every place in the map guide)
        // ---------- Big map (tap the minimap or ?): the whole city, every place on it; tap one for its name and a route ----------
        // Drawn only while open and only when something changed (a drag, a zoom, a tap, or once a second for your position), from
        // the same ready-made picture and icon badges as the minimap, so it costs a low-end phone next to nothing.
        let legendBuilt = false;
        const legendRows = [];
        const shortName = t => t.split(':')[0].split(' · ')[0].split(' (')[0].trim();
        const legendOf = kind => LEGEND.find(l => l[0] === kind);
        const bm = {
            cv: null,
            ctx: null,
            cx: 0,
            cz: 0,
            k: 1,
            dirty: true,
            sel: null,
            hits: [],
            open: false,
            ptrs: new Map(),
            moved: 0,
            raf: 0
        };
        const bmMinK = () => {
            const W = bm.cv.width;
            return W / ((EXT + 10) * 2);
        }
          , bmMaxK = () => bm.cv.width / 50;
        const bmClamp = () => {
            bm.k = Math.max(bmMinK(), Math.min(bmMaxK(), bm.k));
            const half = bm.cv.width / 2 / bm.k
              , lim = EXT + 10;
            bm.cx = Math.max(-lim + half * 0.3, Math.min(lim - half * 0.3, bm.cx));
            bm.cz = Math.max(-lim + half * 0.3, Math.min(lim - half * 0.3, bm.cz));
        }
        ;
        const bmDirty = () => {
            bm.dirty = true;
            if (!bm.raf && bm.open)
                bm.raf = requestAnimationFrame(bmDraw);
        }
        ;
        const bmState = () => (hud.mapState ? hud.mapState() : null) || {
            me: {
                x: 0,
                z: 0
            },
            heading: 0,
            pois: {},
            vehicles: [],
            route: null
        };
        function bmSize() {
            const r = bm.cv.getBoundingClientRect()
              , dpr = Math.min(2, window.devicePixelRatio || 1);
            // (the canvas itself: the box around it has a border)
            const w = Math.max(200, Math.round(r.width * dpr))
              , h = Math.max(200, Math.round(r.height * dpr));
            if (bm.cv.width !== w || bm.cv.height !== h) {
                const keepView = bm.cv.width ? bm.cv.width / bm.k : 0;
                bm.cv.width = w;
                bm.cv.height = h;
                if (keepView)
                    bm.k = w / keepView;
            }
        }
        function bmDraw() {
            bm.raf = 0;
            if (!bm.open || !bm.dirty)
                return;
            bm.dirty = false;
            const t0 = performance.now();
            const c = bm.ctx
              , W = bm.cv.width
              , H = bm.cv.height
              , k = bm.k
              , st = bmState()
              , dpr = Math.min(2, window.devicePixelRatio || 1);
            const toS = (x, z) => [W / 2 + (x - bm.cx) * k, H / 2 + (z - bm.cz) * k];
            c.fillStyle = '#7fc4e8';
            c.fillRect(0, 0, W, H);
            // the ready-made map picture: base pixel = (world + EXT + 10) × PX
            const bx0 = (bm.cx - W / 2 / k + EXT + 10) * PX
              , bz0 = (bm.cz - H / 2 / k + EXT + 10) * PX;
            // only the part of the picture that exists: a source rectangle past its edge (zoomed out, or near the coast) is drawn
            // squashed by some browsers (Safari, older Chrome), so the map slid away from its own icons
            {
                const sw = W / k * PX
                  , sh = H / k * PX
                  , x0 = Math.max(0, bx0)
                  , z0 = Math.max(0, bz0)
                  , x1 = Math.min(SIZE, bx0 + sw)
                  , z1 = Math.min(SIZE, bz0 + sh);
                c.imageSmoothingEnabled = true;
                if (x1 > x0 && z1 > z0)
                    c.drawImage(base, x0, z0, x1 - x0, z1 - z0, (x0 - bx0) / PX * k, (z0 - bz0) / PX * k, (x1 - x0) / PX * k, (z1 - z0) / PX * k);
            }
            if (st.route && st.route.length > 1) {
                c.lineJoin = 'round';
                c.lineCap = 'round';
                for (const [w,col] of [[9 * dpr, 'rgba(61,51,38,.7)'], [5.5 * dpr, '#ffd34d']]) {
                    c.strokeStyle = col;
                    c.lineWidth = w;
                    c.beginPath();
                    st.route.forEach( (p, i) => {
                        const [x,y] = toS(p.x, p.z);
                        i ? c.lineTo(x, y) : c.moveTo(x, y);
                    }
                    );
                    c.stroke();
                }
            }
            // places: the same badges as the minimap; far out, the small ones step aside so the big ones stay readable
            bm.hits = [];
            const zoomedOut = k < bm.cv.width / 330
              , base0 = 30 * dpr * Math.max(0.75, Math.min(1.25, k / (bm.cv.width / 220)));
            // badges that would sit on top of each other (a row of shophouses seen from far) become one badge with a count:
            // the stacks of half-hidden icons looked like the same shop many times, and hid shops like the tailor under them.
            // The selected place, then the big landmarks, keep their spot; zoom in (or tap the group) to see each one.
            const cand = [];
            for (const id in st.pois) {
                const p = st.pois[id];
                if (!p || p.hidden || !Number.isFinite(p.x))
                    continue;
                const small = POI_SMALL.has(p.icon);
                if (small && zoomedOut)
                    continue;
                const [x,y] = toS(p.x, p.z);
                if (x < -30 || y < -30 || x > W + 30 || y > H + 30)
                    continue;
                cand.push({
                    id,
                    p,
                    x,
                    y,
                    sz: small ? base0 * 0.72 : base0,
                    sel: !!(bm.sel && bm.sel.id === id),
                    small
                });
            }
            cand.sort( (a, b) => (b.sel - a.sel) || (a.small - b.small) || ((POI_SMALL.has(a.p.icon) ? 1 : 0) - (POI_SMALL.has(b.p.icon) ? 1 : 0)));
            const placed = [];
            for (const q of cand) {
                const hit = !q.sel && placed.find(o => Math.hypot(o.x - q.x, o.y - q.y) < (o.sz + q.sz) * 0.36);
                if (hit) {
                    hit.more.push(q);
                    continue;
                }
                q.more = [];
                placed.push(q);
            }
            for (const q of placed) {
                const {x, y, sz} = q;
                if (q.sel) {
                    c.fillStyle = 'rgba(255,211,77,.75)';
                    c.strokeStyle = '#3d3326';
                    c.lineWidth = 3 * dpr;
                    c.beginPath();
                    c.arc(x, y, sz * 0.95, 0, 7);
                    c.fill();
                    c.stroke();
                }
                if (q.more.length) {
                    // a group: a second badge peeking out behind, and how many places are here
                    const o = q.more.find(m => m.p.icon !== q.p.icon) || q.more[0];
                    c.globalAlpha = 0.9;
                    c.drawImage(poiSprite(o.p.icon, o.p.color), x - sz * 0.2, y - sz * 0.62, sz * 0.82, sz * 0.82);
                    c.globalAlpha = 1;
                }
                c.drawImage(poiSprite(q.p.icon, q.p.color), x - sz / 2, y - sz / 2, sz, sz);
                if (q.more.length) {
                    const n = String(q.more.length + 1)
                      , bx = x + sz * 0.42
                      , by = y + sz * 0.36
                      , br = Math.max(8 * dpr, sz * 0.24);
                    c.fillStyle = '#3d3326';
                    c.beginPath();
                    c.arc(bx, by, br + 1.5 * dpr, 0, 7);
                    c.fill();
                    c.fillStyle = '#ffd34d';
                    c.beginPath();
                    c.arc(bx, by, br, 0, 7);
                    c.fill();
                    c.fillStyle = '#3d3326';
                    c.font = `800 ${Math.round(br * 1.25)}px system-ui, sans-serif`;
                    c.textAlign = 'center';
                    c.textBaseline = 'middle';
                    c.fillText(n, bx, by + 0.5 * dpr);
                }
                bm.hits.push({
                    id: q.id,
                    p: q.p,
                    x,
                    y,
                    r: Math.max(sz / 2, 16 * dpr),
                    group: q.more.length ? [q, ...q.more] : null
                });
            }
            bm.groups = placed.filter(q => q.more.length).length;
            // your vehicles and home: gold pins
            for (const v of st.vehicles || []) {
                const [x,y] = toS(v.x, v.z);
                c.fillStyle = '#3d3326';
                c.beginPath();
                c.arc(x, y, 13 * dpr, 0, 7);
                c.fill();
                c.fillStyle = v.grob ? '#00b14f' : '#ffb800';
                c.beginPath();
                c.arc(x, y, 11 * dpr, 0, 7);
                c.fill();
                c.fillStyle = '#fffaf0';
                c.beginPath();
                c.arc(x, y, 8.5 * dpr, 0, 7);
                c.fill();
                c.save();
                c.translate(x, y);
                c.scale(0.62 * dpr, 0.62 * dpr);
                drawIcon(c, v.kind === 'bike' ? 'motor' : v.kind === 'house' ? 'house' : 'car', 0, 0, v.color && v.color !== '#ffffff' ? v.color : '#7a7f87');
                c.restore();
            }
            if (bm.sel && bm.sel.free) {
                const [x,y] = toS(bm.sel.x, bm.sel.z);
                c.fillStyle = 'rgba(255,211,77,.6)';
                c.beginPath();
                c.arc(x, y, 18 * dpr, 0, 7);
                c.fill();
            }
            // you: an arrow
            const [mx,my] = toS(st.me.x, st.me.z);
            c.save();
            c.translate(mx, my);
            c.rotate(-(st.heading || 0));
            c.fillStyle = '#e0473a';
            c.strokeStyle = '#fffaf0';
            c.lineWidth = 3 * dpr;
            // (like the minimap: heading 0 = +z = down)
            c.beginPath();
            c.moveTo(0, 13 * dpr);
            c.lineTo(9 * dpr, -8 * dpr);
            c.lineTo(0, -3 * dpr);
            c.lineTo(-9 * dpr, -8 * dpr);
            c.closePath();
            c.stroke();
            c.fill();
            c.restore();
            bm.draws = (bm.draws || 0) + 1;
            bm.ms = (bm.ms || 0) + performance.now() - t0;
        }
        const fmtDist = d => d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km';
        function bmCard(t) {
            const card = $('#bmCard');
            bm.sel = t;
            bmDirty();
            if (!t) {
                card.hidden = true;
                return;
            }
            const st = bmState()
              , d = Math.hypot(t.x - st.me.x, t.z - st.me.z)
              , L = t.icon && legendOf(t.icon);
            const T = s => (MGC.tr ? MGC.tr(s) : s)
              , full = t.desc || (L ? L[2] : '')
              , fullT = T(full)
              , cut = fullT.match(/^(.*?)(?:[:：]| · )/);
            const desc = shortName(full) === t.name ? (cut ? fullT.slice(cut[0].length).replace(/^[\s:：·]+/, '') : '') : fullT;
            // (in your language; no name twice: 'Petrona: petrol · 24 hours' → 'petrol · 24 hours')
            card.innerHTML = '';
            const ic = document.createElement('div');
            ic.className = 'bm-ic';
            if (t.icon)
                ic.appendChild(legendIcon(t.icon, t.color || (L && L[1]) || '#3d3326'));
            const tx = document.createElement('div');
            tx.className = 'bm-tx';
            const h = document.createElement('b');
            h.textContent = t.name;
            const p = document.createElement('small');
            if (desc)
                p.append(document.createTextNode(desc), document.createTextNode(' · '));
            p.append(document.createTextNode(fmtDist(d) + ' away'));
            // (the distance on its own, so it is translated too)
            tx.append(h, p);
            const go = document.createElement('div');
            go.className = 'bm-go';
            const mk = (label, mode) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.textContent = label;
                b.dataset.go = mode;
                b.onclick = () => {
                    if (hud.onMapGo)
                        hud.onMapGo({
                            x: t.goX !== undefined ? t.goX : t.x,
                            z: t.goZ !== undefined ? t.goZ : t.z
                        }, t.name, mode, t);
                }
                ;
                return b;
            }
            ;
            go.append(mk('📍 GPS route', 'gps'));
            // (🚶 auto-walk / 🚗 auto-drive are off for now)
            const x = document.createElement('button');
            x.type = 'button';
            x.className = 'bm-x';
            x.textContent = '✕';
            x.setAttribute('aria-label', 'Close');
            x.onclick = () => bmCard(null);
            card.append(ic, tx, go, x);
            card.hidden = false;
        }
        hud.mapPick = bmCard;
        // (QA)
        const buildLegend = () => {
            if (legendBuilt)
                return;
            legendBuilt = true;
            const g = $('#legendGrid');
            LEGEND.forEach( ([k,col,txt], i) => {
                if (k === 'dot' || k === 'quest')
                    return;
                // (explained in the note under the list: nothing to route to)
                const row = document.createElement('button');
                row.type = 'button';
                row.className = 'lg';
                row.title = txt;
                row.appendChild(legendIcon(k, col));
                const sp = document.createElement('span');
                sp.className = 'lg-t';
                const nm = document.createElement('b');
                nm.textContent = shortName(txt);
                const dt = document.createElement('small');
                dt.className = 'lg-d';
                sp.append(nm, dt);
                row.appendChild(sp);
                row.onclick = () => {
                    if (row.classList.contains('lg-off'))
                        return;
                    const t = hud.legendWhere ? hud.legendWhere(k, txt) : null;
                    if (!t) {
                        if (hud.onLegendGo)
                            hud.onLegendGo(k, txt, col, i);
                        return;
                    }
                    // that place's badge lights up: the one at the spot, else the nearest badge of this kind (the route may go to a door
                    // that has no badge of its own, e.g. the bengkel's: the circle used to light up beside the wrench instead of on it)
                    const P0 = bmState().pois || {}
                      , shown = Object.keys(P0).filter(q => P0[q] && !P0[q].hidden && Number.isFinite(P0[q].x));
                    let id = shown.find(q => Math.abs(P0[q].x - t.x) < 0.5 && Math.abs(P0[q].z - t.z) < 0.5);
                    if (!id) {
                        let bd = 30;
                        for (const q of shown) {
                            if (P0[q].icon !== k)
                                continue;
                            const d = Math.hypot(P0[q].x - t.x, P0[q].z - t.z);
                            if (d < bd) {
                                bd = d;
                                id = q;
                            }
                        }
                    }
                    const at = id ? P0[id] : t;
                    bm.k = Math.max(bm.k, bm.cv.width / 180);
                    bm.cx = at.x;
                    bm.cz = at.z;
                    if (bm.cv.width > bm.cv.height * 1.3)
                        bm.cx += bm.cv.width * 0.2 / bm.k;
                    else
                        bm.cz += bm.cv.height * 0.15 / bm.k;
                    // (the place sits clear of the card)
                    bmClamp();
                    bmCard({
                        id,
                        x: at.x,
                        z: at.z,
                        goX: t.x,
                        goZ: t.z,
                        name: (id && P0[id].name) || t.name || shortName(txt),
                        icon: k,
                        color: col,
                        desc: txt,
                        free: !id
                    });
                }
                ;
                legendRows.push({
                    row,
                    k,
                    txt,
                    dt
                });
                g.appendChild(row);
            }
            );
            // the list scrolls left and right: ‹ › buttons, the mouse wheel, or a swipe on a phone
            const arrows = $('#panelMap').querySelectorAll('.bm-arr')
              , ends = () => {
                const m = g.scrollWidth - g.clientWidth;
                arrows[0].disabled = g.scrollLeft <= 2;
                arrows[1].disabled = g.scrollLeft >= m - 2;
            }
            ;
            arrows.forEach(b => b.onclick = () => {
                g.scrollBy({
                    left: +b.dataset.s * Math.max(120, g.clientWidth * 0.8),
                    behavior: 'smooth'
                });
            }
            );
            g.addEventListener('wheel', e => {
                if (g.scrollWidth <= g.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY))
                    return;
                e.preventDefault();
                g.scrollLeft += e.deltaY;
            }
            , {
                passive: false
            });
            g.addEventListener('scroll', ends, {
                passive: true
            });
            setTimeout(ends, 50);
            hud._bmEnds = ends;
        }
        ;
        // kinds with nothing to go to right now (no Myvvi / kapchai owned, no Grob booked, pasar malam not on) are dimmed
        const legendCount = (k, P0) => {
            let n = 0;
            for (const id in P0) {
                const p = P0[id];
                if (p && !p.hidden && p.icon === k)
                    n++;
            }
            return n;
        }
        ;
        const refreshLegend = () => {
            const st0 = bmState()
              , me = st0.me || {
                x: 0,
                z: 0
            }
              , P0 = st0.pois || {};
            for (const r of legendRows) {
                if (!r.dt)
                    continue;
                const w = hud.legendWhere ? hud.legendWhere(r.k, r.txt) : null
                  , n = legendCount(r.k, P0)
                  , T = s2 => (MGC.tr ? MGC.tr(s2) : s2);
                const d = w ? fmtDist(Math.hypot(w.x - me.x, w.z - me.z)) : '';
                r.dt.textContent = !w ? T('Not here now') : n > 1 ? `${n} ${T('places')} · ${T('nearest')} ${d}` : d;
            }
            for (const r of legendRows) {
                const on = !hud.legendAvail || hud.legendAvail(r.k, r.txt);
                r.row.classList.toggle('lg-off', !on);
                r.row.title = MGC.tr ? MGC.tr(on ? r.txt : 'Not available right now') : (on ? r.txt : 'Not available right now');
            }
        }
        ;
        function bmOpen() {
            buildLegend();
            bm.open = true;
            document.body.classList.add('bigmap-open');
            if (!bm.cv) {
                bm.cv = $('#bmCv');
                bm.ctx = bm.cv.getContext('2d');
                bmInput();
            }
            refreshLegend();
            bmSize();
            const st = bmState();
            bm.cx = st.me.x;
            bm.cz = st.me.z;
            bm.k = bm.cv.width / 240;
            bmClamp();
            bmCard(null);
            bmDirty();
        }
        function bmInput() {
            const cv = bm.cv
              , pt = e => {
                const r = cv.getBoundingClientRect();
                return {
                    x: (e.clientX - r.left) * cv.width / r.width,
                    y: (e.clientY - r.top) * cv.height / r.height
                };
            }
            ;
            const zoomAt = (f, sx, sy) => {
                const W = cv.width
                  , H = cv.height
                  , wx = bm.cx + (sx - W / 2) / bm.k
                  , wz = bm.cz + (sy - H / 2) / bm.k;
                bm.k *= f;
                bmClamp();
                bm.cx = wx - (sx - W / 2) / bm.k;
                bm.cz = wz - (sy - H / 2) / bm.k;
                bmClamp();
                bmDirty();
            }
            ;
            cv.addEventListener('pointerdown', e => {
                e.preventDefault();
                try {
                    cv.setPointerCapture(e.pointerId);
                } catch (er) {}
                bm.ptrs.set(e.pointerId, pt(e));
                bm.moved = 0;
                bm.pinch = bm.ptrs.size === 2 ? null : bm.pinch;
            }
            );
            cv.addEventListener('pointermove', e => {
                if (!bm.ptrs.has(e.pointerId))
                    return;
                const a = bm.ptrs.get(e.pointerId)
                  , b2 = pt(e);
                if (bm.ptrs.size === 1) {
                    bm.cx -= (b2.x - a.x) / bm.k;
                    bm.cz -= (b2.y - a.y) / bm.k;
                    bm.moved += Math.hypot(b2.x - a.x, b2.y - a.y);
                    bmClamp();
                    bmDirty();
                } else if (bm.ptrs.size === 2) {
                    const [o] = [...bm.ptrs].filter( ([id]) => id !== e.pointerId).map( ([,v]) => v);
                    const d0 = Math.hypot(a.x - o.x, a.y - o.y)
                      , d1 = Math.hypot(b2.x - o.x, b2.y - o.y);
                    if (d0 > 4)
                        zoomAt(d1 / d0, (b2.x + o.x) / 2, (b2.y + o.y) / 2);
                    bm.moved = 99;
                }
                bm.ptrs.set(e.pointerId, b2);
            }
            );
            const up = e => {
                if (!bm.ptrs.has(e.pointerId))
                    return;
                const p0 = bm.ptrs.get(e.pointerId);
                bm.ptrs.delete(e.pointerId);
                if (e.type === 'pointerup' && !bm.ptrs.size && bm.moved < 10 * Math.min(2, window.devicePixelRatio || 1)) {
                    let best = null
                      , bd = 1e9;
                    for (const h of bm.hits) {
                        const d = Math.hypot(h.x - p0.x, h.y - p0.y);
                        if (d < h.r * 1.15 && d < bd) {
                            bd = d;
                            best = h;
                        }
                    }
                    if (best && best.group && bm.k < bmMaxK() * 0.98) {
                        // a group of places: zoom in on it so they come apart
                        const gx = best.group.reduce( (t, q) => t + q.p.x, 0) / best.group.length
                          , gz = best.group.reduce( (t, q) => t + q.p.z, 0) / best.group.length;
                        bm.k = Math.min(bmMaxK(), bm.k * 2.2);
                        bm.cx = gx;
                        bm.cz = gz;
                        bmClamp();
                        bmCard(null);
                        bmDirty();
                        return;
                    }
                    bmCard(best ? {
                        id: best.id,
                        x: best.p.x,
                        z: best.p.z,
                        name: best.p.name || shortName((legendOf(best.p.icon) || [, , 'Place'])[2]),
                        icon: best.p.icon,
                        color: best.p.color
                    } : null);
                }
            }
            ;
            cv.addEventListener('pointerup', up);
            cv.addEventListener('pointercancel', up);
            cv.addEventListener('wheel', e => {
                e.preventDefault();
                const q = pt(e);
                zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, q.x, q.y);
            }
            , {
                passive: false
            });
            $('#panelMap').querySelector('.bm-zoom').addEventListener('click', e => {
                const b = e.target.closest('[data-z]');
                if (!b)
                    return;
                const z = +b.dataset.z;
                if (z)
                    zoomAt(z > 0 ? 1.5 : 1 / 1.5, cv.width / 2, cv.height / 2);
                else {
                    const st = bmState();
                    bm.cx = st.me.x;
                    bm.cz = st.me.z;
                    bmClamp();
                    bmDirty();
                }
            }
            );
            addEventListener('resize', () => {
                if (bm.open) {
                    bmSize();
                    bmClamp();
                    bmDirty();
                }
            }
            );
            // the map box changes size after it opens (the list of places fills in, the phone turns): match the canvas to it, or
            // the picture is stretched and the icons and your finger drift away from the places
            if (window.ResizeObserver)
                new ResizeObserver( () => {
                    if (bm.open) {
                        bmSize();
                        bmClamp();
                        bmDirty();
                    }
                }
                ).observe($('#bmWrap'));
        }
        setInterval( () => {
            if (bm.open) {
                if (panels.map.hidden) {
                    bm.open = false;
                    document.body.classList.remove('bigmap-open');
                    return;
                }
                refreshLegend();
                bmDirty();
            }
        }
        , 1000);
        hud.openMap = () => {
            if (!panels.map.hidden) {
                hud.toggle('map', false);
                return;
            }
            hud.toggle('map', true);
        }
        ;
        hud.debugBigMapGroups = () => bm.open ? {
            groups: bm.hits.filter(h => h.group).map(h => ({
                x: h.x,
                y: h.y,
                n: h.group.length
            })),
            hits: bm.hits.length,
            k: bm.k
        } : null;
        hud.debugBigMap = () => bm.open ? {
            cssW: Math.round(bm.cv.getBoundingClientRect().width * 100) / 100,
            cssH: Math.round(bm.cv.getBoundingClientRect().height * 100) / 100,
            k: bm.k,
            cx: bm.cx,
            cz: bm.cz,
            w: bm.cv.width,
            h: bm.cv.height,
            hits: bm.hits.length,
            sel: bm.sel && bm.sel.name,
            selId: bm.sel && bm.sel.id,
            selFree: !!(bm.sel && bm.sel.free),
            selXY: bm.sel && [bm.sel.x, bm.sel.z],
            card: !$('#bmCard').hidden,
            cardText: $('#bmCard').innerText,
            draws: bm.draws || 0,
            ms: +(bm.ms || 0).toFixed(1),
            hitList: bm.hits.slice(0, 400).map(h => ({
                id: h.id,
                x: h.x,
                y: h.y
            }))
        } : null;
        $('#mmLegend').onclick = () => hud.openMap();
        els.mm.addEventListener('click', () => hud.openMap());
        // ---------- Bleeding status ----------
        hud.setBleeding = (on, kits) => {
            $('#bleedFx').hidden = !on;
            $('#bleedBadge').hidden = !on;
            if (on)
                $('#bleedTxt').textContent = kits > 0 ? `Tap or press K: use first aid kit (${kits})` : 'Go to a Klinik (green + on the map)';
        }
        ;
        $('#bleedBadge').onclick = () => hud.onFirstAid && hud.onFirstAid();
        // 🍺 mabuk: level, a bar that empties, and the countdown until fully sober
        hud.setDrunk = (lv, secs, total) => {
            const b = $('#drunkBadge')
              , on = lv > 0 && secs > 0;
            b.hidden = !on;
            document.body.classList.toggle('is-drunk', on);
            if (!on)
                return;
            $('#drunkLv').textContent = lv;
            const s2 = Math.ceil(secs);
            $('#drunkTxt').textContent = `Sober in ${Math.floor(s2 / 60)}:${String(s2 % 60).padStart(2, '0')}${lv >= 2 ? ' · don\'t drive!' : ''}`;
            $('#drunkBar').style.width = Math.max(0, Math.min(100, secs / (total || 360) * 100)) + '%';
            b.classList.toggle('heavy', lv >= 3);
        }
        ;
        // ---------- Meme chat wheel ----------
        // Malaysian meme phrases are sent as-is in every language (they are not translated).
        hud.MEMES = ['Walaoeh!', 'Apa lanjiao?', 'Alamak!', 'Aiyoh, siao liao', 'Boleh lah!', 'Jom mamak!', 'Gostan sikit!', 'Steady bom bom', 'Cincai lah', 'Kantoi!', 'Haiya, sabar je la', 'Mantap!'];
        const memeEl = $('#memeWheel');
        const keyOf = i => ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='][i];
        memeEl.innerHTML = '<div class="ring">' + hud.MEMES.map( (m, i) => `<button data-m="${i}" translate="no" style="--a:${i * 30 - 90}deg"><kbd>${keyOf(i)}</kbd><small>${m}</small></button>`).join('') + '<p>Meme chat</p></div>';
        memeEl.addEventListener('click', e => {
            const b = e.target.closest('[data-m]');
            if (b) {
                hud.showMeme(false);
                if (hud.onChat)
                    hud.onChat(hud.MEMES[+b.dataset.m]);
            } else if (e.target === memeEl)
                hud.showMeme(false);
        }
        );
        hud.showMeme = on => {
            memeEl.hidden = !on;
        }
        ;
        hud.memeOpen = () => !memeEl.hidden;
        hud.memeKey = code => {
            const map = {
                Digit1: 0,
                Digit2: 1,
                Digit3: 2,
                Digit4: 3,
                Digit5: 4,
                Digit6: 5,
                Digit7: 6,
                Digit8: 7,
                Digit9: 8,
                Digit0: 9,
                Minus: 10,
                Equal: 11
            };
            if (!(code in map))
                return false;
            hud.showMeme(false);
            if (hud.onChat)
                hud.onChat(hud.MEMES[map[code]]);
            return true;
        }
        ;
        $('#memeBtn').onclick = () => hud.showMeme(memeEl.hidden);
        $('#phoneBtn').onclick = () => hud.onPhone && hud.onPhone();
        // ---------- Jahat (crime) menu ----------
        const crimeEl = $('#crimeMenu');
        hud.showCrime = items => {
            if (!items) {
                crimeEl.hidden = true;
                return;
            }
            crimeEl.innerHTML = `<div class="list"><h3>Jahat menu <small>Every crime adds a ★</small></h3>${items.map( (it, i) => `<button data-c="${i}" ${it.disabled ? 'disabled' : ''}><kbd>${it.key}</kbd><b>${it.name}</b><small>${it.desc}</small></button>`).join('')}<button class="close">Cancel</button></div>`;
            crimeEl.hidden = false;
            crimeEl.onclick = e => {
                const b = e.target.closest('[data-c]');
                if (b && !b.disabled) {
                    crimeEl.hidden = true;
                    items[+b.dataset.c].run();
                } else if (e.target === crimeEl || e.target.closest('.close'))
                    crimeEl.hidden = true;
            }
            ;
        }
        ;
        hud.crimeOpen = () => !crimeEl.hidden;
        $('#crimeBtn').onclick = () => {
            if (!crimeEl.hidden)
                crimeEl.hidden = true;
            else if (hud.onCrimeMenu)
                hud.onCrimeMenu();
        }
        ;

        // ---------- Minimap ----------
        const PX = 2
          , EXT = MGC.WORLD.MAPEXT || MGC.WORLD.EXT
          , CORE = MGC.WORLD.EXT
          , SIZE = (EXT + 10) * 2 * PX;
        // the whole island, out to the coast
        const base = document.createElement('canvas');
        base.width = base.height = SIZE;
        hud.buildMinimap = world => {
            const c = base.getContext('2d');
            const tx = x => (x + EXT + 10) * PX;
            // the sea, the island (beach, then the city out to the sea wall), then the old square with its green ground
            c.fillStyle = '#7fc4e8';
            c.fillRect(0, 0, SIZE, SIZE);
            const coast = world.mapShapes.find(q => q.kind === 'coast' && q.pts);
            const poly = (pts, grow) => {
                c.beginPath();
                pts.forEach( ([x,z], i) => {
                    const d = Math.hypot(x, z) || 1
                      , k = (d + grow) / d;
                    i ? c.lineTo(tx(x * k), tx(z * k)) : c.moveTo(tx(x * k), tx(z * k));
                }
                );
                c.closePath();
            }
            ;
            if (coast) {
                c.fillStyle = '#efdcaa';
                poly(coast.pts, 9);
                c.fill();
                c.fillStyle = '#d6d0c2';
                poly(coast.pts, 0);
                c.fill();
                c.strokeStyle = '#8f8a7e';
                c.lineWidth = PX;
                poly(coast.pts, 0);
                c.stroke();
            } else {
                c.fillStyle = '#b9b6ae';
                c.fillRect(0, 0, SIZE, SIZE);
            }
            c.fillStyle = '#9ad97a';
            c.fillRect(tx(-CORE - 0.4), tx(-CORE - 0.4), (CORE + 0.4) * 2 * PX, (CORE + 0.4) * 2 * PX);
            for (const q of world.mapShapes)
                if (q.kind === 'ring' && q.pts) {
                    c.strokeStyle = q.color || '#cfd3dc';
                    c.lineWidth = q.w * PX;
                    c.lineJoin = 'round';
                    c.beginPath();
                    q.pts.forEach( ([x,z], i) => i ? c.lineTo(tx(x), tx(z)) : c.moveTo(tx(x), tx(z)));
                    c.closePath();
                    c.stroke();
                }
            const order = ['coast', 'road', 'rail', 'block', 'bld', 'ellipse', 'tower', 'tree'];
            const shapes = world.mapShapes.slice().sort( (a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
            for (const s of shapes) {
                if (s.kind === 'coast' || s.kind === 'ring')
                    continue;
                if (s.kind === 'rail') {
                    c.fillStyle = '#9aa3ad';
                    c.fillRect(tx(s.x - s.w / 2), tx(s.z - s.d / 2), s.w * PX, s.d * PX);
                    c.fillStyle = '#6b7280';
                    for (let x = s.x - s.w / 2; x < s.x + s.w / 2; x += 6)
                        c.fillRect(tx(x), tx(s.z - 0.9), 0.6 * PX, 1.8 * PX);
                    continue;
                }
                c.fillStyle = s.color || '#4f9f58';
                if (s.kind === 'tree') {
                    c.fillStyle = '#5fb35a';
                    c.beginPath();
                    c.arc(tx(s.x), tx(s.z), 1.6 * PX, 0, 7);
                    c.fill();
                    continue;
                }
                if (s.kind === 'ellipse') {
                    c.beginPath();
                    c.ellipse(tx(s.x), tx(s.z), s.rx * PX, s.rz * PX, 0, 0, 7);
                    c.fill();
                    continue;
                }
                if (s.kind === 'tower') {
                    c.beginPath();
                    c.arc(tx(s.x), tx(s.z), s.r * PX, 0, 7);
                    c.fill();
                    continue;
                }
                c.fillRect(tx(s.x - s.w / 2), tx(s.z - s.d / 2), s.w * PX, s.d * PX);
            }
        }
        ;
        const ctx = els.mm.getContext('2d');
        // little vector icons for the minimap (drawn in a ~20px box around x,y)
        function drawIcon(c, kind, x, y, col) {
            c.save();
            c.translate(x, y);
            c.fillStyle = col;
            c.strokeStyle = col;
            c.lineWidth = 2.4;
            c.lineCap = 'round';
            c.lineJoin = 'round';
            const rr = (x0, y0, w, h, r) => {
                c.beginPath();
                c.roundRect ? c.roundRect(x0, y0, w, h, r) : c.rect(x0, y0, w, h);
            }
            ;
            switch (kind) {
            case 'cup':
                c.beginPath();
                c.moveTo(-6, -5);
                c.lineTo(6, -5);
                c.lineTo(4, 9);
                c.lineTo(-4, 9);
                c.closePath();
                c.fill();
                rr(-7.5, -8, 15, 3.5, 1.5);
                c.fill();
                c.beginPath();
                c.moveTo(2, -8);
                c.lineTo(5, -13);
                c.stroke();
                c.fillStyle = '#fffaf0';
                for (const [bx,by] of [[-2, 5], [1.5, 6], [0, 2.5]]) {
                    c.beginPath();
                    c.arc(bx, by, 1.3, 0, 7);
                    c.fill();
                }
                break;
            case 'bazaar':
                c.beginPath();
                c.arc(-1, 0, 9, 0.6, Math.PI * 2 - 0.6);
                c.arc(3, -1, 7.5, Math.PI * 2 - 0.9, 0.9, true);
                c.closePath();
                c.fill();
                c.beginPath();
                for (let k = 0; k < 10; k++) {
                    const a = -Math.PI / 2 + k * Math.PI / 5
                      , r = k % 2 ? 1.6 : 4;
                    c.lineTo(8 + Math.cos(a) * r, -5 + Math.sin(a) * r);
                }
                c.closePath();
                c.fill();
                break;
            case 'carmeet':
                c.beginPath();
                c.moveTo(-11, 3);
                c.lineTo(-9, -2);
                c.lineTo(-4, -6);
                c.lineTo(5, -6);
                c.lineTo(10, -1);
                c.lineTo(11, 3);
                c.closePath();
                c.fill();
                c.fillStyle = '#fffaf0';
                c.beginPath();
                c.arc(-6, 4, 2.8, 0, 7);
                c.arc(6, 4, 2.8, 0, 7);
                c.fill();
                c.fillRect(-3, -4.5, 3.2, 3);
                c.fillRect(1, -4.5, 3.2, 3);
                break;
            case 'durian':
                c.beginPath();
                c.arc(0, 1, 8, 0, 7);
                c.fill();
                c.fillStyle = '#fffaf0';
                for (let k = 0; k < 8; k++) {
                    const a = k / 8 * Math.PI * 2;
                    c.beginPath();
                    c.arc(Math.cos(a) * 5, 1 + Math.sin(a) * 5, 1.4, 0, 7);
                    c.fill();
                }
                c.fillRect(-1, -10, 2, 4);
                break;
            case 'pasar':
                c.beginPath();
                c.moveTo(-11, -2);
                c.lineTo(0, -10);
                c.lineTo(11, -2);
                c.closePath();
                c.fill();
                c.fillRect(-9, -2, 2.5, 11);
                c.fillRect(6.5, -2, 2.5, 11);
                c.fillStyle = '#fffaf0';
                for (let k = 0; k < 3; k++) {
                    c.beginPath();
                    c.arc(-5 + k * 5, 2, 1.6, 0, 7);
                    c.fill();
                }
                break;
            case 'aes':
                c.fillRect(-1.5, -2, 3, 12);
                rr(-8, -10, 16, 9, 2);
                c.fill();
                c.fillStyle = '#2c2620';
                c.beginPath();
                c.arc(0, -5.5, 2.8, 0, 7);
                c.fill();
                break;
            case 'alor':
            case 'gerai':
            case 'bowl':
                c.beginPath();
                c.arc(0, 1, 9, 0, Math.PI);
                c.closePath();
                c.fill();
                c.fillRect(-4, 9, 8, 2.5);
                c.beginPath();
                for (const sx of [-4, 0, 4]) {
                    c.moveTo(sx, -2);
                    c.quadraticCurveTo(sx + 2.5, -6, sx, -10);
                }
                c.stroke();
                break;
            case 'burger':
                c.beginPath();
                c.arc(0, -1, 9, Math.PI, 0);
                c.closePath();
                c.fill();
                c.fillStyle = '#6b3a1e';
                rr(-9, 0, 18, 3.5, 1.5);
                c.fill();
                c.fillStyle = '#3fa66a';
                c.fillRect(-9, 3.5, 18, 2);
                c.fillStyle = col;
                rr(-9, 5.5, 18, 4, 2);
                c.fill();
                break;
            case 'drumstick':
                c.save();
                c.rotate(-0.7);
                c.beginPath();
                c.ellipse(0, -3, 6.5, 7.5, 0, 0, 7);
                c.fill();
                c.fillStyle = '#e9e4dc';
                c.fillRect(-1.5, 3, 3, 7);
                c.beginPath();
                c.arc(-1.8, 10.5, 2, 0, 7);
                c.arc(1.8, 10.5, 2, 0, 7);
                c.fill();
                c.restore();
                break;
            case 'dumbbell':
                c.fillRect(-7, -1.5, 14, 3);
                rr(-11, -6, 4.5, 12, 1.5);
                c.fill();
                rr(6.5, -6, 4.5, 12, 1.5);
                c.fill();
                rr(-13, -3.5, 2.5, 7, 1);
                c.fill();
                rr(10.5, -3.5, 2.5, 7, 1);
                c.fill();
                break;
            case 'tower':
                rr(-7, -6, 4.5, 16, 1.5);
                c.fill();
                rr(2.5, -6, 4.5, 16, 1.5);
                c.fill();
                c.fillRect(-3, 0, 6, 2);
                c.beginPath();
                c.moveTo(-4.75, -12);
                c.lineTo(-4.75, -6);
                c.moveTo(4.75, -12);
                c.lineTo(4.75, -6);
                c.stroke();
                break;
            case 'pump':
                rr(-7, -8, 10, 17, 2);
                c.fill();
                c.fillStyle = '#fffaf0';
                c.fillRect(-5, -5.5, 6, 4);
                c.beginPath();
                c.moveTo(3, -4);
                c.lineTo(7, -4);
                c.lineTo(7, 5);
                c.stroke();
                break;
            case 'wrench':
                c.save();
                c.rotate(-0.8);
                rr(-1.8, -2, 3.6, 13, 1.5);
                c.fill();
                c.beginPath();
                c.arc(0, -5, 5.5, 0, 7);
                c.fill();
                c.fillStyle = '#fffaf0';
                c.fillRect(-1.5, -11, 3, 6);
                c.restore();
                break;
            case 'police':
                c.fillStyle = '#e0473a';
                c.beginPath();
                c.arc(-1, 2, 7, Math.PI, 1.5 * Math.PI);
                c.lineTo(-1, 2);
                c.fill();
                c.fillStyle = '#3d7fd1';
                c.beginPath();
                c.arc(1, 2, 7, 1.5 * Math.PI, 0);
                c.lineTo(1, 2);
                c.fill();
                c.fillStyle = col;
                rr(-9, 2, 18, 5, 1.5);
                c.fill();
                break;
            case 'shirt':
                c.beginPath();
                c.moveTo(-4, -8);
                c.lineTo(-11, -4);
                c.lineTo(-8, 1);
                c.lineTo(-6, 0);
                c.lineTo(-6, 9);
                c.lineTo(6, 9);
                c.lineTo(6, 0);
                c.lineTo(8, 1);
                c.lineTo(11, -4);
                c.lineTo(4, -8);
                c.quadraticCurveTo(0, -4, -4, -8);
                c.fill();
                break;
            case 'scissors':
                c.lineWidth = 2.2;
                c.beginPath();
                c.arc(-5, 6, 3.5, 0, 7);
                c.moveTo(8.5, 6);
                c.arc(5, 6, 3.5, 0, 7);
                c.moveTo(-3, 3);
                c.lineTo(5, -10);
                c.moveTo(3, 3);
                c.lineTo(-5, -10);
                c.stroke();
                break;
            case 'sofa':
                rr(-10, -6, 20, 8, 3);
                c.fill();
                rr(-12, -1, 5, 9, 2);
                c.fill();
                rr(7, -1, 5, 9, 2);
                c.fill();
                c.fillRect(-7, 2, 14, 5);
                c.fillRect(-9, 8, 2.5, 3);
                c.fillRect(6.5, 8, 2.5, 3);
                break;
            case 'fountain':
                c.fillRect(-9, 5, 18, 4);
                c.beginPath();
                c.moveTo(0, 5);
                c.lineTo(0, -6);
                c.moveTo(0, -6);
                c.quadraticCurveTo(-6, -10, -7, 3);
                c.moveTo(0, -6);
                c.quadraticCurveTo(6, -10, 7, 3);
                c.stroke();
                break;
            case 'bag':
                rr(-7, -4, 14, 13, 2);
                c.fill();
                c.beginPath();
                c.arc(0, -4, 4, Math.PI, 0);
                c.stroke();
                break;
            case 'bank':
                c.beginPath();
                c.moveTo(-10, -3);
                c.lineTo(0, -10);
                c.lineTo(10, -3);
                c.closePath();
                c.fill();
                for (const bx of [-7, -2, 3])
                    c.fillRect(bx, -1, 3.2, 8);
                c.fillRect(-10, 8, 20, 2.5);
                break;
            case 'ball':
                c.beginPath();
                c.arc(0, 0, 9, 0, 7);
                c.fill();
                c.fillStyle = '#fffaf0';
                c.beginPath();
                for (let k = 0; k < 5; k++) {
                    const a = -Math.PI / 2 + k * 2 * Math.PI / 5;
                    c.lineTo(Math.cos(a) * 3.6, Math.sin(a) * 3.6);
                }
                c.closePath();
                c.fill();
                break;
            case 'shuttle':
                c.beginPath();
                c.moveTo(-6, -8);
                c.lineTo(6, -8);
                c.lineTo(2.5, 4);
                c.lineTo(-2.5, 4);
                c.closePath();
                c.fill();
                c.beginPath();
                c.arc(0, 6.5, 3.5, 0, 7);
                c.fill();
                break;
            case 'paddle':
                c.beginPath();
                c.ellipse(0, -3, 6.5, 8, 0, 0, 7);
                c.fill();
                c.fillRect(-1.8, 4, 3.6, 7);
                break;
            case 'pin':
                c.beginPath();
                c.arc(0, -7, 3.2, 0, 7);
                c.fill();
                c.beginPath();
                c.moveTo(-2, -4);
                c.quadraticCurveTo(-7, 4, -3, 10);
                c.lineTo(3, 10);
                c.quadraticCurveTo(7, 4, 2, -4);
                c.fill();
                c.fillStyle = '#e0473a';
                c.fillRect(-2.6, -4.5, 5.2, 1.6);
                break;
            case 'myhome':
                c.beginPath();
                c.moveTo(-10, -1);
                c.lineTo(0, -10);
                c.lineTo(10, -1);
                c.closePath();
                c.fill();
                c.fillRect(-7, -1, 14, 10);
                c.fillStyle = '#fffaf0';
                c.beginPath();
                c.moveTo(0, 0.5);
                c.bezierCurveTo(-5, -3.5, -5, 3, 0, 7);
                c.bezierCurveTo(5, 3, 5, -3.5, 0, 0.5);
                c.fill();
                break;
            case 'house':
                c.beginPath();
                c.moveTo(-10, -1);
                c.lineTo(0, -10);
                c.lineTo(10, -1);
                c.closePath();
                c.fill();
                c.fillRect(-7, -1, 14, 10);
                c.fillStyle = '#fffaf0';
                c.fillRect(-2, 3, 4, 6);
                break;
            case 'monorail':
                rr(-9, -8, 18, 12, 4);
                c.fill();
                c.fillStyle = '#fffaf0';
                c.fillRect(-6, -5, 5, 4);
                c.fillRect(1, -5, 5, 4);
                c.fillStyle = col;
                c.fillRect(-11, 6, 22, 3);
                break;
            case 'disco':
                c.beginPath();
                c.arc(0, 0, 9, 0, 7);
                c.fill();
                c.fillStyle = '#fffaf0';
                for (const [a,b] of [[-4, -4], [3, -5], [-1, 1], [5, 2], [-5, 4], [1, 6]])
                    c.fillRect(a - 1.5, b - 1.5, 3, 3);
                c.fillStyle = col;
                c.fillRect(-1, -14, 2, 5);
                break;
            case 'car':
                rr(-10, -3, 20, 8, 3);
                c.fill();
                c.beginPath();
                c.moveTo(-6, -3);
                c.lineTo(-3, -9);
                c.lineTo(5, -9);
                c.lineTo(8, -3);
                c.closePath();
                c.fill();
                c.fillStyle = '#2c2620';
                c.beginPath();
                c.arc(-5.5, 6, 3, 0, 7);
                c.arc(5.5, 6, 3, 0, 7);
                c.fill();
                c.fillStyle = '#cfe8f5';
                c.fillRect(-2.5, -7.5, 6, 4);
                break;
            case 'motor':
                c.lineWidth = 2.6;
                c.beginPath();
                c.arc(-7, 5, 4.5, 0, 7);
                c.moveTo(11.5, 5);
                c.arc(7, 5, 4.5, 0, 7);
                c.stroke();
                c.beginPath();
                c.moveTo(-7, 5);
                c.lineTo(-1, -1);
                c.lineTo(6, -1);
                c.lineTo(7, 5);
                c.moveTo(5, -1);
                c.lineTo(3, -8);
                c.lineTo(7, -8);
                c.stroke();
                rr(-5, -4, 8, 4, 2);
                c.fill();
                break;
            case 'recycle':
                c.lineWidth = 2.6;
                for (let k = 0; k < 3; k++) {
                    c.save();
                    c.rotate(k * Math.PI * 2 / 3);
                    c.beginPath();
                    c.arc(0, 0, 7.5, -Math.PI / 2 - 0.15, Math.PI / 6 - 0.35);
                    c.stroke();
                    c.beginPath();
                    const ax = Math.cos(Math.PI / 6 - 0.35) * 7.5
                      , ay = Math.sin(Math.PI / 6 - 0.35) * 7.5;
                    c.moveTo(ax + 4, ay - 3);
                    c.lineTo(ax - 1, ay + 1);
                    c.lineTo(ax + 4.5, ay + 3.5);
                    c.closePath();
                    c.fill();
                    c.restore();
                }
                break;
            case 'cross':
                c.fillRect(-3, -9, 6, 18);
                c.fillRect(-9, -3, 18, 6);
                break;
            case 'showroom':
                rr(-10, -1, 20, 10, 2);
                c.fill();
                c.fillStyle = '#fffaf0';
                rr(-8, 1, 16, 6, 1.5);
                c.fill();
                c.fillStyle = col;
                c.beginPath();
                c.moveTo(-11, -1);
                c.lineTo(0, -10);
                c.lineTo(11, -1);
                c.closePath();
                c.fill();
                rr(-5, 2, 10, 4, 2);
                c.fill();
                break;
            case 'motoshop':
                c.lineWidth = 2.4;
                c.beginPath();
                c.arc(-6, 6, 3.6, 0, 7);
                c.moveTo(9.6, 6);
                c.arc(6, 6, 3.6, 0, 7);
                c.stroke();
                c.beginPath();
                c.moveTo(-6, 6);
                c.lineTo(-1, 0);
                c.lineTo(5, 0);
                c.lineTo(6, 6);
                c.stroke();
                rr(-4, -3, 8, 3, 1.5);
                c.fill();
                rr(-10, -11, 20, 4, 1.5);
                c.fill();
                break;
            case 'shoe':
                c.beginPath();
                c.moveTo(-10, 4);
                c.lineTo(-9, -3);
                c.lineTo(-3, -5);
                c.lineTo(2, -1);
                c.lineTo(10, 1);
                c.lineTo(10, 6);
                c.lineTo(-10, 6);
                c.closePath();
                c.fill();
                c.fillStyle = '#fffaf0';
                c.fillRect(-10, 4, 20, 2);
                break;
            case 'pill':
                c.save();
                c.rotate(-0.7);
                c.beginPath();
                c.arc(-4, 0, 5, Math.PI / 2, Math.PI * 1.5);
                c.lineTo(4, -5);
                c.arc(4, 0, 5, -Math.PI / 2, Math.PI / 2);
                c.closePath();
                c.fill();
                c.fillStyle = 'rgba(255,255,255,.75)';
                c.fillRect(-0.8, -5, 1.6, 10);
                c.restore();
                break;
            case 'needle':
                c.fillRect(-7, -9, 14, 3);
                c.fillRect(-7, 6, 14, 3);
                c.fillRect(-4.5, -6, 9, 12);
                c.fillStyle = 'rgba(255,255,255,.7)';
                for (let k = -4; k <= 4; k += 2.6)
                    c.fillRect(-4.5, k - 0.6, 9, 1.2);
                break;
            case 'ring':
                c.lineWidth = 3.2;
                c.strokeStyle = c.fillStyle;
                c.beginPath();
                c.arc(0, 2, 7, 0, Math.PI * 2);
                c.stroke();
                c.beginPath();
                c.moveTo(-4, -6);
                c.lineTo(0, -11);
                c.lineTo(4, -6);
                c.closePath();
                c.fill();
                break;
            case 'star':
                c.beginPath();
                for (let k = 0; k < 10; k++) {
                    const a = -Math.PI / 2 + k * Math.PI / 5
                      , r = k % 2 ? 4.5 : 10;
                    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
                }
                c.closePath();
                c.fill();
                break;
            case 'heart':
                c.beginPath();
                c.moveTo(0, 8);
                c.bezierCurveTo(-13, -1, -7, -12, 0, -5);
                c.bezierCurveTo(7, -12, 13, -1, 0, 8);
                c.fill();
                break;
            case 'bird':
                c.beginPath();
                c.ellipse(-1, 2, 7.5, 5.5, -0.2, 0, 7);
                c.fill();
                c.beginPath();
                c.arc(5, -4, 4.2, 0, 7);
                c.fill();
                c.beginPath();
                c.moveTo(8.5, -5);
                c.lineTo(12.5, -3.5);
                c.lineTo(8.5, -2);
                c.closePath();
                c.fill();
                c.beginPath();
                c.moveTo(-7, 2);
                c.lineTo(-12, -1);
                c.lineTo(-11, 5);
                c.closePath();
                c.fill();
                c.fillStyle = '#fffaf0';
                c.beginPath();
                c.arc(6, -5, 1.3, 0, 7);
                c.fill();
                c.beginPath();
                c.ellipse(-2, 1, 3.5, 2, -0.4, 0, 7);
                c.fill();
                break;
            case 'paw':
                c.beginPath();
                c.ellipse(0, 3, 6, 5, 0, 0, 7);
                c.fill();
                for (const [px,py] of [[-7, -3], [-2.5, -7], [2.5, -7], [7, -3]]) {
                    c.beginPath();
                    c.ellipse(px, py, 2.4, 3, 0, 0, 7);
                    c.fill();
                }
                break;
            case 'grocer':
                c.lineWidth = 2.2;
                c.strokeStyle = c.fillStyle;
                c.beginPath();
                c.moveTo(-11, -8);
                c.lineTo(-7, -8);
                c.lineTo(-4, 4);
                c.lineTo(8, 4);
                c.stroke();
                c.beginPath();
                c.moveTo(-6, -5);
                c.lineTo(11, -5);
                c.lineTo(9, 1);
                c.lineTo(-5, 1);
                c.closePath();
                c.fill();
                c.beginPath();
                c.arc(-2, 8, 2.2, 0, 7);
                c.arc(6, 8, 2.2, 0, 7);
                c.fill();
                break;
                // a shopping trolley (Joya Grocer)
            case 'mart':
                rr(-10, -2, 20, 11, 2);
                c.fill();
                c.beginPath();
                c.moveTo(-12, -2);
                c.lineTo(-8, -9);
                c.lineTo(8, -9);
                c.lineTo(12, -2);
                c.closePath();
                c.fill();
                c.fillStyle = '#fffaf0';
                c.fillRect(-7, 1, 5, 6);
                c.fillRect(1, 1, 6, 4);
                break;
            case 'card':
                rr(-10, -7, 20, 14, 2.5);
                c.fill();
                c.fillStyle = '#fffaf0';
                c.beginPath();
                c.arc(-5, -1, 2.6, 0, 7);
                c.fill();
                c.fillRect(-7.5, 3, 5, 2);
                c.fillRect(0, -4, 8, 2);
                c.fillRect(0, 0, 8, 2);
                c.fillRect(0, 4, 6, 2);
                break;
            case 'mosque':
                c.beginPath();
                c.arc(0, 1, 6.5, Math.PI, 0);
                c.fill();
                c.fillRect(-8, 1, 16, 8);
                c.fillRect(8.5, -8, 2.5, 17);
                c.fillStyle = '#fffaf0';
                c.beginPath();
                c.arc(0, -8.5, 2.6, 0, 7);
                c.fill();
                c.fillStyle = col;
                c.beginPath();
                c.arc(1.2, -9, 2.2, 0, 7);
                c.fill();
                c.fillStyle = '#fffaf0';
                c.fillRect(-1.5, 4, 3, 5);
                break;
            case 'pagoda':
                c.beginPath();
                c.moveTo(-12, -2);
                c.quadraticCurveTo(0, -6, 12, -2);
                c.lineTo(8, -6);
                c.quadraticCurveTo(0, -11, -8, -6);
                c.closePath();
                c.fill();
                c.fillRect(-7, -2, 14, 3);
                c.beginPath();
                c.moveTo(-11, 4);
                c.quadraticCurveTo(0, 1, 11, 4);
                c.lineTo(8, 1);
                c.lineTo(-8, 1);
                c.closePath();
                c.fill();
                c.fillRect(-6, 4, 2.5, 6);
                c.fillRect(3.5, 4, 2.5, 6);
                break;
            case 'kuil':
                for (let k = 0; k < 4; k++) {
                    const w = 18 - k * 4;
                    c.fillRect(-w / 2, 7 - k * 4.2, w, 3.4);
                }
                c.beginPath();
                c.arc(0, -10, 2.2, 0, 7);
                c.fill();
                c.fillStyle = '#fffaf0';
                c.fillRect(-1.6, 6, 3.2, 4);
                break;
            case 'mamak':
                c.beginPath();
                c.moveTo(-7, -9);
                c.lineTo(7, -9);
                c.lineTo(5, 10);
                c.lineTo(-5, 10);
                c.closePath();
                c.fill();
                c.fillStyle = '#fffaf0';
                c.fillRect(-6.5, -9, 13, 4);
                c.font = '800 9px Fredoka, Nunito, sans-serif';
                c.textAlign = 'center';
                c.textBaseline = 'middle';
                c.fillText('24', 0, 3);
                c.fillStyle = col;
                c.beginPath();
                c.moveTo(9, -14);
                c.lineTo(9.5, -10);
                c.lineWidth = 2;
                c.stroke();
                break;
                // Mamak 24 jam: a glass of teh tarik with "24" on it
            case 'parking':
                c.font = '700 20px Fredoka, Nunito, sans-serif';
                c.textAlign = 'center';
                c.textBaseline = 'middle';
                c.fillText('P', 0, 1);
                break;
            default:
                c.font = '700 18px Fredoka, Nunito, sans-serif';
                c.textAlign = 'center';
                c.textBaseline = 'middle';
                c.fillText(String(kind || '•').slice(0, 2), 0, 1);
            }
            c.restore();
        }
        // a POI badge (white disc, coloured ring, icon) drawn once per icon + colour into a little canvas, then stamped with drawImage
        const POI_SPR = 40
          , POI_SMALL = new Set(['cup', 'shirt', 'scissors', 'sofa'])
          , poiSprites = new Map();
        function poiSprite(icon, color) {
            const key = icon + '|' + color;
            let c = poiSprites.get(key);
            if (c)
                return c;
            c = document.createElement('canvas');
            c.width = c.height = POI_SPR;
            const g = c.getContext('2d');
            g.translate(POI_SPR / 2, POI_SPR / 2);
            g.font = '700 22px Fredoka, Nunito, sans-serif';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillStyle = '#fffaf0';
            g.beginPath();
            g.arc(0, 0, 16, 0, 7);
            g.fill();
            g.strokeStyle = color;
            g.lineWidth = 3;
            g.stroke();
            drawIcon(g, icon, 0, 0, color);
            poiSprites.set(key, c);
            return c;
        }
        if (document.fonts && document.fonts.ready)
            document.fonts.ready.then( () => poiSprites.clear());
        // the letter badges (P…) redrawn in the real font
        const VIEW = 58;
        // metres from centre to edge
        hud.drawMinimap = (cx, cz, heading, camYaw, car, pois, target, dots, route) => {
            const W = els.mm.width
              , k = W / 2 / VIEW;
            ctx.save();
            ctx.clearRect(0, 0, W, W);
            ctx.beginPath();
            ctx.arc(W / 2, W / 2, W / 2 - 4, 0, 7);
            ctx.clip();
            ctx.fillStyle = '#7fc4e8';
            ctx.fillRect(0, 0, W, W);
            const sx = (cx + EXT + 10) * PX - VIEW * PX
              , sz = (cz + EXT + 10) * PX - VIEW * PX;
            ctx.imageSmoothingEnabled = true;
            {
                const sw = VIEW * 2 * PX
                  , x0 = Math.max(0, sx)
                  , z0 = Math.max(0, sz)
                  , x1 = Math.min(SIZE, sx + sw)
                  , z1 = Math.min(SIZE, sz + sw)
                  , f = W / sw;
                // (only the part that exists: see the big map)
                if (x1 > x0 && z1 > z0)
                    ctx.drawImage(base, x0, z0, x1 - x0, z1 - z0, (x0 - sx) * f, (z0 - sz) * f, (x1 - x0) * f, (z1 - z0) * f);
            }
            const toMap = (x, z) => [W / 2 + (x - cx) * k, W / 2 + (z - cz) * k];
            // GPS route: thick yellow road line with a dark casing
            if (route && route.length > 1) {
                ctx.lineJoin = 'round';
                ctx.lineCap = 'round';
                for (const [w,c] of [[16, 'rgba(61,51,38,.75)'], [10, '#ffd34d']]) {
                    ctx.strokeStyle = c;
                    ctx.lineWidth = w;
                    ctx.beginPath();
                    route.forEach( (p, i) => {
                        const [mx,my] = toMap(p.x, p.z);
                        i ? ctx.lineTo(mx, my) : ctx.moveTo(mx, my);
                    }
                    );
                    ctx.stroke();
                }
                // moving dashes along the route
                ctx.strokeStyle = '#fffaf0';
                ctx.lineWidth = 3;
                ctx.setLineDash([8, 14]);
                ctx.lineDashOffset = -(performance.now() / 40) % 22;
                ctx.beginPath();
                route.forEach( (p, i) => {
                    const [mx,my] = toMap(p.x, p.z);
                    i ? ctx.lineTo(mx, my) : ctx.moveTo(mx, my);
                }
                );
                ctx.stroke();
                ctx.setLineDash([]);
            }
            // POIs
            ctx.font = '700 22px Fredoka, Nunito, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (const id in pois) {
                const p = pois[id];
                if (p.hidden)
                    continue;
                let[mx,my] = toMap(p.x, p.z);
                const d = Math.hypot(mx - W / 2, my - W / 2)
                  , lim = W / 2 - 22;
                if (d > lim) {
                    mx = W / 2 + (mx - W / 2) * lim / d;
                    my = W / 2 + (my - W / 2) * lim / d;
                }
                const small = POI_SMALL.has(p.icon)
                  , spr = poiSprite(p.icon, p.color)
                  , sz = small ? POI_SPR * 0.68 : POI_SPR;
                ctx.drawImage(spr, mx - sz / 2, my - sz / 2, sz, sz);
                // (a ready-drawn badge: 118 icons drawn path by path every map frame cost phones a lot)
            }
            // your own vehicles: big pulsing pins with a coloured car / motor badge and a name tag; on the rim with distance when far away
            const pulse = (performance.now() % 1400) / 1400;
            for (const veh of [].concat(car || [])) {
                let[mx,my] = toMap(veh.x, veh.z);
                const dd = Math.hypot(mx - W / 2, my - W / 2)
                  , lim = W / 2 - 34
                  , far = dd > lim;
                const ang = Math.atan2(my - W / 2, mx - W / 2);
                if (far) {
                    mx = W / 2 + (mx - W / 2) * lim / dd;
                    my = W / 2 + (my - W / 2) * lim / dd;
                }
                const ring = veh.grob ? '#00b14f' : '#ffb800';
                ctx.save();
                ctx.translate(mx, my);
                // halo
                ctx.globalAlpha = 0.55 * (1 - pulse);
                ctx.fillStyle = ring;
                ctx.beginPath();
                ctx.arc(0, 0, 22 + pulse * 16, 0, 7);
                ctx.fill();
                ctx.globalAlpha = 1;
                // pointer toward the vehicle when it is off the map edge
                if (far) {
                    ctx.save();
                    ctx.rotate(ang);
                    ctx.fillStyle = ring;
                    ctx.strokeStyle = '#3d3326';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.moveTo(34, 0);
                    ctx.lineTo(20, -11);
                    ctx.lineTo(20, 11);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                    ctx.restore();
                }
                // badge: dark outline, bright ring, vehicle-colour disc with a white glyph
                const col = veh.color === '#ffffff' || veh.color === '#fffaf0' ? '#7a7f87' : veh.color;
                ctx.fillStyle = '#3d3326';
                ctx.beginPath();
                ctx.arc(0, 0, 23, 0, 7);
                ctx.fill();
                ctx.fillStyle = ring;
                ctx.beginPath();
                ctx.arc(0, 0, 20.5, 0, 7);
                ctx.fill();
                ctx.fillStyle = '#fffaf0';
                ctx.beginPath();
                ctx.arc(0, 0, 16.5, 0, 7);
                ctx.fill();
                ctx.save();
                ctx.scale(1.25, 1.25);
                drawIcon(ctx, veh.kind === 'bike' ? 'motor' : veh.kind === 'house' ? 'house' : 'car', 0, 0, col);
                ctx.restore();
                if (veh.label) {
                    const txt = far ? `${veh.label} ${Math.round(veh.dist || 0)}m` : veh.label;
                    ctx.font = '800 16px Fredoka, Nunito, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    const tw = ctx.measureText(txt).width + 12
                      , ly = my < 50 ? 38 : -38;
                    ctx.fillStyle = '#3d3326';
                    ctx.beginPath();
                    ctx.roundRect ? ctx.roundRect(-tw / 2, ly - 10, tw, 20, 10) : ctx.rect(-tw / 2, ly - 10, tw, 20);
                    ctx.fill();
                    ctx.strokeStyle = ring;
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.fillStyle = '#fffaf0';
                    ctx.fillText(txt, 0, ly + 1);
                }
                ctx.restore();
            }
            for (const d of dots || []) {
                let[mx,my] = toMap(d.x, d.z);
                const dd = Math.hypot(mx - W / 2, my - W / 2)
                  , lim = W / 2 - 14;
                if (dd > lim) {
                    mx = W / 2 + (mx - W / 2) * lim / dd;
                    my = W / 2 + (my - W / 2) * lim / dd;
                }
                ctx.fillStyle = d.color;
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(mx, my, 9, 0, 7);
                ctx.fill();
                ctx.stroke();
            }
            if (target) {
                let[mx,my] = toMap(target.x, target.z);
                const d = Math.hypot(mx - W / 2, my - W / 2)
                  , lim = W / 2 - 18;
                if (d > lim) {
                    mx = W / 2 + (mx - W / 2) * lim / d;
                    my = W / 2 + (my - W / 2) * lim / d;
                }
                ctx.fillStyle = '#ffd34d';
                ctx.strokeStyle = '#3d3326';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(mx, my - 14);
                ctx.lineTo(mx + 11, my);
                ctx.lineTo(mx, my + 14);
                ctx.lineTo(mx - 11, my);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }
            // player arrow (heading measured like yaw: 0 = +z = down on the map)
            ctx.translate(W / 2, W / 2);
            ctx.rotate(-heading);
            ctx.fillStyle = '#e0473a';
            ctx.strokeStyle = '#fffaf0';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(0, 16);
            ctx.lineTo(11, -10);
            ctx.lineTo(0, -4);
            ctx.lineTo(-11, -10);
            ctx.closePath();
            ctx.stroke();
            ctx.fill();
            ctx.restore();
            // north marker
            ctx.fillStyle = '#3d3326';
            ctx.font = '700 20px Fredoka, Nunito, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('N', W / 2, 20);
        }
        ;
        return hud;
    }
    ;
}
)();
