// Malaysia time (UTC+8, no daylight saving), day/night sky keyframes and a Kuala Lumpur temperature.
// The real KL weather is fetched from Open-Meteo when the page is allowed to; otherwise the temperature follows a typical KL day.
(function() {
    const MGC = window.MGC = window.MGC || {};
    const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
    const BULAN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
    let offsetH = 0;
    // test hook: shift the clock by hours
    function myNow() {
        const d = new Date(Date.now() + (8 + offsetH) * 3600e3);
        // read with getUTC* = Malaysia wall clock
        const h = d.getUTCHours()
          , m = d.getUTCMinutes()
          , s = d.getUTCSeconds();
        return {
            d,
            h,
            m,
            hour: h + m / 60 + s / 3600,
            day: HARI[d.getUTCDay()],
            date: d.getUTCDate(),
            month: BULAN[d.getUTCMonth()],
            year: d.getUTCFullYear()
        };
    }
    // sky keyframes by hour
    const K = [[0, {
        top: '#0b1530',
        mid: '#1d2b55',
        bot: '#2c3866',
        sun: '#9fb4ff',
        sunI: 0.2,
        hemiSky: '#7f93d6',
        hemiGround: '#2a3350',
        hemiI: 0.5,
        night: 1
    }], [5.6, {
        top: '#0e1a3a',
        mid: '#25336a',
        bot: '#3a3f72',
        sun: '#9fb4ff',
        sunI: 0.18,
        hemiSky: '#7f93d6',
        hemiGround: '#2a3350',
        hemiI: 0.5,
        night: 1
    }], [6.9, {
        top: '#4a6fb5',
        mid: '#f2a675',
        bot: '#ffd3a0',
        sun: '#ffb37a',
        sunI: 0.42,
        hemiSky: '#ffd9b0',
        hemiGround: '#7f9a70',
        hemiI: 0.62,
        night: 0.35
    }], [8.3, {
        top: '#6cc4ef',
        mid: '#bfe6f5',
        bot: '#fdf3dc',
        sun: '#fff1d6',
        sunI: 0.72,
        hemiSky: '#fff6e0',
        hemiGround: '#8fbf7a',
        hemiI: 0.78,
        night: 0
    }], [16.8, {
        top: '#6cc4ef',
        mid: '#bfe6f5',
        bot: '#fdf3dc',
        sun: '#fff1d6',
        sunI: 0.72,
        hemiSky: '#fff6e0',
        hemiGround: '#8fbf7a',
        hemiI: 0.78,
        night: 0
    }], [18.7, {
        top: '#3d5aa0',
        mid: '#ff9a6a',
        bot: '#ffcf8a',
        sun: '#ff9e6a',
        sunI: 0.45,
        hemiSky: '#ffc9a0',
        hemiGround: '#7a8a68',
        hemiI: 0.64,
        night: 0.3
    }], [19.6, {
        top: '#1a2350',
        mid: '#5a4a80',
        bot: '#a0607a',
        sun: '#b9a0ff',
        sunI: 0.22,
        hemiSky: '#a092d0',
        hemiGround: '#3a3550',
        hemiI: 0.54,
        night: 0.8
    }], [20.6, {
        top: '#0b1530',
        mid: '#1d2b55',
        bot: '#2c3866',
        sun: '#9fb4ff',
        sunI: 0.2,
        hemiSky: '#7f93d6',
        hemiGround: '#2a3350',
        hemiI: 0.5,
        night: 1
    }], [24, {
        top: '#0b1530',
        mid: '#1d2b55',
        bot: '#2c3866',
        sun: '#9fb4ff',
        sunI: 0.2,
        hemiSky: '#7f93d6',
        hemiGround: '#2a3350',
        hemiI: 0.5,
        night: 1
    }], ];
    const ca = new THREE.Color()
      , cb = new THREE.Color();
    const mixC = (a, b, f) => '#' + ca.set(a).lerp(cb.set(b), f).getHexString();
    function sky(hour) {
        let i = 0;
        while (i < K.length - 2 && K[i + 1][0] <= hour)
            i++;
        const [h0,A] = K[i]
          , [h1,B] = K[i + 1]
          , f = Math.min(1, Math.max(0, (hour - h0) / (h1 - h0)));
        const out = {};
        for (const k in A)
            out[k] = typeof A[k] === 'number' ? A[k] + (B[k] - A[k]) * f : mixC(A[k], B[k], f);
        // sun arc: rises in the east (+x) about 7:05, sets in the west about 19:15, a little to the south (+z)
        const a = Math.PI * (hour - 7.1) / 12.15;
        out.day = a > 0 && a < Math.PI;
        out.sunDir = out.day ? [Math.cos(a), Math.max(0.15, Math.sin(a)), 0.28] : ( () => {
            const m = Math.PI * (((hour + 12) % 24) - 7.1) / 12.15;
            return [Math.cos(m), Math.max(0.25, Math.sin(m) || 0.25), -0.2];
        }
        )();
        return out;
    }
    // a typical Kuala Lumpur day: ~24-25 °C before dawn, ~32-33 °C mid-afternoon, a little different every day
    function modelTemp(t) {
        const seed = Math.sin(t.year * 372 + t.date * 31 + BULAN.indexOf(t.month) * 12.9898) * 43758.5453
          , day = (seed - Math.floor(seed)) * 2 - 1;
        return 28.6 + day * 0.9 + 4.1 * Math.cos(2 * Math.PI * (t.hour - 14.5) / 24);
    }
    let real = null
      , lastFetch = 0
      , daily = null;
    function fetchReal() {
        lastFetch = Date.now();
        try {
            fetch('https://api.open-meteo.com/v1/forecast?latitude=3.139&longitude=101.687&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=7&timezone=Asia%2FKuala_Lumpur', {
                signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined
            }).then(r => r.ok ? r.json() : null).then(j => {
                if (j && j.daily && Array.isArray(j.daily.time))
                    daily = {
                        d: j.daily,
                        at: Date.now()
                    };
                if (j && j.current && Number.isFinite(j.current.temperature_2m))
                    real = {
                        t: j.current.temperature_2m,
                        code: j.current.weather_code,
                        at: Date.now()
                    };
            }
            ).catch( () => {}
            );
        } catch (e) {/* blocked: keep the model */
        }
    }
    function icon(code, hour) {
        const night = hour < 7 || hour >= 19.3;
        if (code === undefined || code === null)
            return night ? '🌙' : hour < 8.3 || hour > 18.3 ? '🌅' : '☀️';
        if (code >= 95)
            return '⛈️';
        if (code >= 80)
            return '🌦️';
        if (code >= 51)
            return '🌧️';
        if (code >= 45)
            return '🌫️';
        if (code >= 2)
            return night ? '☁️' : '⛅';
        return night ? '🌙' : '☀️';
    }
    // rain: live KL weather when we have it; otherwise a typical KL day (afternoon/evening thunderstorms on most days, more in the monsoon months)
    let rainOverride = null;
    function rainModel(t) {
        const day = t.year * 400 + BULAN.indexOf(t.month) * 32 + t.date;
        const rnd = k => {
            const x = Math.sin(day * 12.9898 + k * 78.233) * 43758.5453;
            return x - Math.floor(x);
        }
        ;
        const wetMonth = ['Mac', 'Apr', 'Okt', 'Nov', 'Dis'].includes(t.month);
        if (rnd(1) > (wetMonth ? 0.7 : 0.5))
            return {
                level: 0,
                thunder: false
            };
        const start = 14.5 + rnd(2) * 4
          , len = 0.8 + rnd(3) * 1.6
          , peak = 0.5 + rnd(4) * 0.5;
        const h = t.hour;
        if (h < start || h > start + len)
            return {
                level: 0,
                thunder: false
            };
        const k = Math.min(1, (h - start) / 0.25, (start + len - h) / 0.35);
        return {
            level: peak * k,
            thunder: peak > 0.75
        };
    }
    function rain() {
        if (rainOverride !== null)
            return {
                level: rainOverride,
                thunder: rainOverride > 0.7
            };
        const fresh = real && Date.now() - real.at < 60 * 60e3;
        if (fresh) {
            const c = real.code;
            if (c >= 95)
                return {
                    level: 1,
                    thunder: true
                };
            if (c >= 80)
                return {
                    level: c >= 82 ? 0.9 : 0.6,
                    thunder: false
                };
            if (c >= 61)
                return {
                    level: c >= 65 ? 0.9 : 0.6,
                    thunder: false
                };
            if (c >= 51)
                return {
                    level: 0.3,
                    thunder: false
                };
            return {
                level: 0,
                thunder: false
            };
        }
        return rainModel(myNow());
    }
    MGC.clock = {
        now: myNow,
        sky,
        rain,
        setRain(v) {
            rainOverride = v;
        },
        weather() {
            const t = myNow();
            if (Date.now() - lastFetch > 15 * 60e3)
                fetchReal();
            const fresh = real && Date.now() - real.at < 60 * 60e3;
            const r = rain()
              , base = fresh ? real.t : modelTemp(t) - (r.level > 0.2 ? 3 : 0);
            return {
                temp: Math.round(base),
                icon: r.level > 0.2 ? (r.thunder ? '⛈️' : '🌧️') : icon(fresh ? real.code : null, t.hour),
                live: !!fresh,
                rain: r.level
            };
        },
        label() {
            const t = myNow()
              , h12 = ((t.h + 11) % 12) + 1;
            return {
                time: `${h12}:${String(t.m).padStart(2, '0')} ${t.h < 12 ? 'AM' : 'PM'}`,
                date: `${t.day}, ${t.date} ${t.month} ${t.year}`
            };
        },
        setOffset(h) {
            offsetH = h;
        },
        // 7-day forecast: live Open-Meteo daily data when we have it, otherwise the same model the in-game weather uses
        forecast(days=7) {
            const out = []
              , base = myNow();
            for (let i = 0; i < days; i++) {
                const d = new Date(base.d.getTime() + i * 864e5)
                  , t = {
                    year: d.getUTCFullYear(),
                    month: BULAN[d.getUTCMonth()],
                    date: d.getUTCDate(),
                    day: HARI[d.getUTCDay()]
                };
                const label = i === 0 ? 'Hari ini' : i === 1 ? 'Esok' : t.day;
                const L = daily && Date.now() - daily.at < 6 * 3600e3 ? daily.d : null;
                if (L && L.time[i] !== undefined) {
                    const code = L.weather_code[i]
                      , pr = L.precipitation_probability_max ? L.precipitation_probability_max[i] : null;
                    out.push({
                        label,
                        date: `${t.date} ${t.month}`,
                        max: Math.round(L.temperature_2m_max[i]),
                        min: Math.round(L.temperature_2m_min[i]),
                        icon: icon(code, 13),
                        rain: pr === null ? (code >= 51 ? 70 : 10) : pr,
                        storm: code >= 95,
                        live: true,
                        desc: code >= 95 ? 'Ribut petir' : code >= 80 ? 'Hujan lebat' : code >= 51 ? 'Hujan' : code >= 3 ? 'Mendung' : code >= 1 ? 'Cerah berawan' : 'Cerah'
                    });
                    continue;
                }
                const dayN = t.year * 400 + BULAN.indexOf(t.month) * 32 + t.date
                  , rnd = k => {
                    const x = Math.sin(dayN * 12.9898 + k * 78.233) * 43758.5453;
                    return x - Math.floor(x);
                }
                ;
                const wet = ['Mac', 'Apr', 'Okt', 'Nov', 'Dis'].includes(t.month)
                  , rains = !(rnd(1) > (wet ? 0.7 : 0.5));
                const start = 14.5 + rnd(2) * 4
                  , peak = 0.5 + rnd(4) * 0.5
                  , storm = rains && peak > 0.75;
                const tt = Object.assign({}, t, {
                    hour: 14.5
                })
                  , mx = Math.round(modelTemp(tt))
                  , mn = Math.round(modelTemp(Object.assign({}, t, {
                    hour: 4.5
                })));
                const hh = Math.floor(start)
                  , at = `${((hh + 11) % 12) + 1}${start % 1 >= 0.5 ? ':30' : ''} PM`;
                out.push({
                    label,
                    date: `${t.date} ${t.month}`,
                    max: mx,
                    min: mn,
                    icon: rains ? (storm ? '⛈️' : '🌦️') : (rnd(5) > 0.5 ? '☀️' : '⛅'),
                    rain: rains ? Math.round(55 + peak * 40) : Math.round(5 + rnd(6) * 20),
                    storm,
                    at: rains ? at : null,
                    live: false,
                    desc: rains ? (storm ? `Ribut petir petang (~${at})` : `Hujan petang (~${at})`) : (rnd(5) > 0.5 ? 'Cerah & panas' : 'Cerah berawan')
                });
            }
            return out;
        },
    };
}
)();
