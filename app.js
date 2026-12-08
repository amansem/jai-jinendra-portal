(() => {
  'use strict';

  const IST = 'Asia/Kolkata';

  const $ = (id) => document.getElementById(id);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };

  /* ================= खगोलीय गणना ================= */
  const rad = (d) => d * Math.PI / 180;
  const deg = (r) => r * 180 / Math.PI;
  const norm = (d) => ((d % 360) + 360) % 360;
  const jdOf = (ms) => ms / 86400000 + 2440587.5;
  const centuries = (ms) => (jdOf(ms) - 2451545.0) / 36525.0;

  // सूर्य का स्पष्ट भोगांश (Meeus)
  function sunLon(T) {
    const L0 = 280.46646 + T * (36000.76983 + T * 0.0003032);
    const M = rad(357.52911 + T * (35999.05029 - 0.0001537 * T));
    const C = Math.sin(M) * (1.914602 - T * (0.004817 + 0.000014 * T))
      + Math.sin(2 * M) * (0.019993 - 0.000101 * T) + Math.sin(3 * M) * 0.000289;
    return norm(L0 + C - 0.00569);
  }

  // चंद्रमा का भोगांश (Meeus, अध्याय 47 — मुख्य पद)
  const MOON_TERMS = [
    [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618],
    [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332], [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066],
    [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720],
    [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528], [0, 0, 1, -2, 10980],
    [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034], [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888],
    [2, 1, 0, 0, -6766], [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036],
    [2, 0, 2, 0, 3994], [4, 0, 0, 0, 3861], [2, 0, -3, 0, 3665], [0, 1, -2, 0, -2689],
    [2, 0, -1, 2, -2602], [2, -1, -2, 0, 2390], [1, 0, 1, 0, -2348], [2, -2, 0, 0, 2236],
    [0, 1, 2, 0, -2120], [0, 2, 0, 0, -2069], [2, -2, -1, 0, 2048], [2, 0, 1, -2, -1773],
    [2, 0, 0, 2, -1595], [4, -1, -1, 0, 1215], [0, 0, 2, 2, -1110], [3, 0, -1, 0, -892],
    [2, 1, 1, 0, -810], [4, -1, -2, 0, 759], [0, 2, -1, 0, -713], [2, 2, -1, 0, -700],
    [2, 1, -2, 0, 691], [2, -1, 0, -2, 596], [4, 0, 1, 0, 549], [0, 0, 4, 0, 537],
    [4, -1, 0, 0, 520], [1, 0, -2, 0, -487], [2, 1, 0, -2, -399], [0, 0, 2, -2, -381],
    [1, 1, 1, 0, 351], [3, 0, -2, 0, -340], [4, 0, -3, 0, 330], [2, -1, 2, 0, 327],
    [0, 2, 1, 0, -323], [1, 1, -1, 0, 299], [2, 0, 3, 0, 294]
  ];
  function moonLon(T) {
    const T2 = T * T, T3 = T2 * T, T4 = T3 * T;
    const Lp = norm(218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000);
    const D = norm(297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000);
    const M = norm(357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000);
    const Mp = norm(134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000);
    const F = norm(93.2720950 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000);
    const A1 = rad(norm(119.75 + 131.849 * T));
    const A2 = rad(norm(53.09 + 479264.290 * T));
    const E = 1 - 0.002516 * T - 0.0000074 * T2;
    let s = 0;
    for (const [d, m, mp, f, c] of MOON_TERMS) {
      const arg = rad(d * D + m * M + mp * Mp + f * F);
      const am = Math.abs(m);
      s += c * (am === 1 ? E : am === 2 ? E * E : 1) * Math.sin(arg);
    }
    s += 3958 * Math.sin(A1) + 1962 * Math.sin(rad(Lp - F)) + 318 * Math.sin(A2);
    return norm(Lp + s / 1e6);
  }

  const TITHI = ['प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी', 'षष्ठी', 'सप्तमी', 'अष्टमी',
    'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी'];

  function getTithi(date) {
    const T = centuries(date.getTime());
    const idx = Math.floor(norm(moonLon(T) - sunLon(T)) / 12); // 0..29
    if (idx === 14) return 'पूर्णिमा';
    if (idx === 29) return 'अमावस्या';
    return (idx < 15 ? 'शुक्ल ' : 'कृष्ण ') + TITHI[idx % 15];
  }

  // सूर्य का झुकाव और समय-समीकरण (NOAA)
  function solar(ms) {
    const T = centuries(ms);
    const L0 = norm(280.46646 + T * (36000.76983 + T * 0.0003032));
    const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
    const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    const Mr = rad(M);
    const C = Math.sin(Mr) * (1.914602 - T * (0.004817 + 0.000014 * T))
      + Math.sin(2 * Mr) * (0.019993 - 0.000101 * T) + Math.sin(3 * Mr) * 0.000289;
    const omega = 125.04 - 1934.136 * T;
    const lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(rad(omega));
    const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
    const eps = eps0 + 0.00256 * Math.cos(rad(omega));
    const decl = Math.asin(Math.sin(rad(eps)) * Math.sin(rad(lambda)));
    const yy = Math.pow(Math.tan(rad(eps / 2)), 2);
    const L0r = rad(L0);
    const eq = 4 * deg(yy * Math.sin(2 * L0r) - 2 * e * Math.sin(Mr)
      + 4 * e * yy * Math.sin(Mr) * Math.cos(2 * L0r) - 0.5 * yy * yy * Math.sin(4 * L0r)
      - 1.25 * e * e * Math.sin(2 * Mr));
    return { decl, eq };
  }
  function hourAngle(decl, lat) {
    const latr = rad(lat);
    const c = Math.cos(rad(90.833)) / (Math.cos(latr) * Math.cos(decl)) - Math.tan(latr) * Math.tan(decl);
    return deg(Math.acos(Math.max(-1, Math.min(1, c))));
  }
  // सूर्योदय / सूर्यास्त (सूर्य का ऊपरी किनारा, वायुमंडलीय अपवर्तन सहित; पुनरावृत्ति से सटीक)
  function sunTimes(y, m, d, lat, lon) {
    const base = Date.UTC(y, m, d);
    let rise = base + (720 - 4 * lon) * 60000;
    let set = rise;
    for (let i = 0; i < 4; i++) {
      const pr = solar(rise), ps = solar(set);
      rise = base + (720 - 4 * (lon + hourAngle(pr.decl, lat)) - pr.eq) * 60000;
      set = base + (720 - 4 * (lon - hourAngle(ps.decl, lat)) - ps.eq) * 60000;
    }
    return { rise: new Date(rise), set: new Date(set) };
  }

  /* ================= समय सहायक ================= */
  function fmtTime(date, tz) {
    return new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: true })
      .format(date).toUpperCase();
  }
  function ymdKey(date, tz) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  }
  function addDays(key, n) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
  }

  /* ================= चौघड़िया ================= */
  const VARA = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
  const CHOG_DAY = [
    ['उद्वेग', 'चर', 'लाभ', 'अमृत', 'काल', 'शुभ', 'रोग', 'उद्वेग'],
    ['अमृत', 'काल', 'शुभ', 'रोग', 'उद्वेग', 'चर', 'लाभ', 'अमृत'],
    ['रोग', 'उद्वेग', 'चर', 'लाभ', 'अमृत', 'काल', 'शुभ', 'रोग'],
    ['लाभ', 'अमृत', 'काल', 'शुभ', 'रोग', 'उद्वेग', 'चर', 'लाभ'],
    ['शुभ', 'रोग', 'उद्वेग', 'चर', 'लाभ', 'अमृत', 'काल', 'शुभ'],
    ['चर', 'लाभ', 'अमृत', 'काल', 'शुभ', 'रोग', 'उद्वेग', 'चर'],
    ['काल', 'शुभ', 'रोग', 'उद्वेग', 'चर', 'लाभ', 'अमृत', 'काल']
  ];
  const CHOG_NIGHT = [
    ['शुभ', 'अमृत', 'चर', 'रोग', 'काल', 'लाभ', 'उद्वेग', 'शुभ'],
    ['चर', 'रोग', 'काल', 'लाभ', 'उद्वेग', 'शुभ', 'अमृत', 'चर'],
    ['काल', 'लाभ', 'उद्वेग', 'शुभ', 'अमृत', 'चर', 'रोग', 'काल'],
    ['उद्वेग', 'शुभ', 'अमृत', 'चर', 'रोग', 'काल', 'लाभ', 'उद्वेग'],
    ['अमृत', 'चर', 'रोग', 'काल', 'लाभ', 'उद्वेग', 'शुभ', 'अमृत'],
    ['रोग', 'काल', 'लाभ', 'उद्वेग', 'शुभ', 'अमृत', 'चर', 'रोग'],
    ['लाभ', 'उद्वेग', 'शुभ', 'अमृत', 'चर', 'रोग', 'काल', 'लाभ']
  ];
  const CHOG_KIND = {
    'अमृत': ['good', 'शुभ'], 'शुभ': ['good', 'शुभ'], 'लाभ': ['good', 'शुभ'],
    'चर': ['mid', 'सामान्य'],
    'उद्वेग': ['bad', 'अशुभ'], 'रोग': ['bad', 'अशुभ'], 'काल': ['bad', 'अशुभ']
  };

  /* ================= स्थिति ================= */
  const DEFAULT_LOC = { n: 'पुणे', lat: 18.52, lon: 73.86, tz: IST }; // पुणे
  let loc = store.get('loc', null) || DEFAULT_LOC;
  let dateKey = ymdKey(new Date(), loc.tz);
  let current = null;   // संदेश के लिए
  let chog = null;      // चौघड़िया के लिए
  let chogTab = 'day';

  /* ================= स्थान चयन (राज्य → शहर) ================= */
  const stateSel = $('state'), citySel = $('city');
  stateSel.add(new Option('📡 मेरा वर्तमान स्थान (GPS)', 'gps'));
  INDIA.forEach((st, i) => stateSel.add(new Option(st.s, i)));

  function fillCities(si) {
    citySel.innerHTML = '';
    INDIA[si].c.forEach((c, j) => citySel.add(new Option(c[0], j)));
    citySel.disabled = false;
  }

  function syncSelects() {
    if (!loc.gps) {
      for (let si = 0; si < INDIA.length; si++) {
        const j = INDIA[si].c.findIndex((c) => c[0] === loc.n && Math.abs(c[1] - loc.lat) < 0.01);
        if (j >= 0) { stateSel.value = si; fillCities(si); citySel.value = j; return; }
      }
    }
    // GPS या सूची से बाहर का स्थान
    stateSel.value = 'gps';
    citySel.innerHTML = '';
    citySel.add(new Option(loc.n, '0'));
    citySel.disabled = true;
  }

  function setLoc(l, keepDate) {
    loc = l;
    store.set('loc', loc);
    if (!keepDate) dateKey = ymdKey(new Date(), loc.tz);
    syncSelects();
    render(false);
  }

  async function reverseName(lat, lon) {
    try {
      const r = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + lat + '&longitude=' + lon + '&localityLanguage=hi');
      const j = await r.json();
      return j.city || j.locality || j.principalSubdivision || 'मेरा स्थान';
    } catch (e) { return 'मेरा स्थान'; }
  }

  function useGPS(silent) {
    if (!navigator.geolocation) { if (!silent) toast('इस ब्राउज़र में GPS उपलब्ध नहीं है'); syncSelects(); return; }
    if (!silent) toast('आपका स्थान खोजा जा रहा है...');
    navigator.geolocation.getCurrentPosition(async (p) => {
      const lat = p.coords.latitude, lon = p.coords.longitude;
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || IST;
      const n = await reverseName(lat, lon);
      setLoc({ n, lat, lon, tz, gps: true });
      toast('📍 ' + n + ' के अनुसार जानकारी दिखाई जा रही है');
    }, () => { if (!silent) toast('स्थान की अनुमति नहीं मिली'); syncSelects(); },
    { timeout: 10000, maximumAge: 3600000 });
  }

  stateSel.addEventListener('change', () => {
    const v = stateSel.value;
    if (v === 'gps') { useGPS(false); return; }
    const si = Number(v);
    fillCities(si);
    const c = INDIA[si].c[0];
    setLoc({ n: c[0], lat: c[1], lon: c[2], tz: IST });
  });

  citySel.addEventListener('change', () => {
    if (stateSel.value === 'gps') return;
    const c = INDIA[Number(stateSel.value)].c[Number(citySel.value)];
    setLoc({ n: c[0], lat: c[1], lon: c[2], tz: IST });
  });

  /* ================= सुविचार (कभी दोहराव नहीं) ================= */
  function randInt(n) {
    if (window.crypto && crypto.getRandomValues) {
      const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n;
    }
    return Math.floor(Math.random() * n);
  }
  function available() {
    const seen = new Set(store.get('seen', []));
    return QUOTES.filter((q) => !seen.has(q));
  }
  function pickNew(avoid) {
    let av = available();
    if (av.length === 0) { store.set('seen', avoid ? [avoid] : []); av = available(); }
    if (av.length === 0) av = QUOTES.slice();
    const q = av[randInt(av.length)];
    const seen = store.get('seen', []);
    seen.push(q);
    store.set('seen', seen);
    return q;
  }
  function quoteFor(key, forceNew) {
    const map = store.get('dayQuotes', {});
    if (!forceNew && map[key] && QUOTES.includes(map[key])) return map[key];
    const q = pickNew(map[key]);
    map[key] = q;
    const keys = Object.keys(map).sort();
    while (keys.length > 90) delete map[keys.shift()];
    store.set('dayQuotes', map);
    return q;
  }

  /* ================= संदेश ================= */
  function buildMessage() {
    return [
      '🙏 जय जिनेन्द्र 🙏',
      '📅 तिथि : ' + current.tithi,
      '☀️ सूर्योदय : ' + current.rise,
      '🌇 सूर्यास्त : ' + current.set,
      '🌅 आज का सुविचार',
      current.quote,
      '🌸 मंगलमय दिवस की शुभकामनाएँ 🌸'
    ].join('\n\n');
  }

  /* ================= चौघड़िया दिखाना ================= */
  function renderChog() {
    if (!chog) return;
    const now = Date.now();
    const isDay = chogTab === 'day';
    const names = (isDay ? CHOG_DAY : CHOG_NIGHT)[chog.vara];
    const start = (isDay ? chog.rise : chog.set).getTime();
    const end = (isDay ? chog.set : chog.nextRise).getTime();
    const part = (end - start) / 8;
    const wrap = $('chogGrid');
    wrap.innerHTML = '';
    names.forEach((nm, i) => {
      const s = new Date(start + part * i), e = new Date(start + part * (i + 1));
      const [kind, label] = CHOG_KIND[nm];
      const live = now >= s.getTime() && now < e.getTime();
      const div = document.createElement('div');
      div.className = 'slot ' + kind + (live ? ' live' : '');
      div.innerHTML = '<div class="nm">' + nm + '</div><div class="tm">' + fmtTime(s, loc.tz) + ' – ' + fmtTime(e, loc.tz)
        + '</div><div class="tag">' + label + '</div>' + (live ? '<div class="now">● अभी</div>' : '');
      wrap.appendChild(div);
    });
    $('tabDay').classList.toggle('active', isDay);
    $('tabNight').classList.toggle('active', !isDay);
    $('chogVara').textContent = 'वार: ' + VARA[chog.vara] + ' • ' + loc.n;
  }
  $('tabDay').addEventListener('click', () => { chogTab = 'day'; renderChog(); });
  $('tabNight').addEventListener('click', () => { chogTab = 'night'; renderChog(); });
  setInterval(renderChog, 30000);

  /* ================= मुख्य रेंडर ================= */
  function render(forceNew, animate, keepTab) {
    const [y, m, d] = dateKey.split('-').map(Number);
    const st = sunTimes(y, m - 1, d, loc.lat, loc.lon);
    const nx = sunTimes(y, m - 1, d + 1, loc.lat, loc.lon);
    current = {
      quote: quoteFor(dateKey, forceNew),
      tithi: getTithi(st.rise),
      rise: fmtTime(st.rise, loc.tz),
      set: fmtTime(st.set, loc.tz)
    };
    chog = { rise: st.rise, set: st.set, nextRise: nx.rise, vara: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
    if (!keepTab) chogTab = (dateKey === ymdKey(new Date(), loc.tz) && Date.now() >= st.set.getTime()) ? 'night' : 'day';

    $('sTithi').textContent = current.tithi;
    $('sRise').textContent = current.rise;
    $('sSet').textContent = current.set;
    $('date').value = dateKey;
    const b = $('bubble');
    b.textContent = buildMessage();
    if (animate !== false) { b.classList.remove('swap'); void b.offsetWidth; b.classList.add('swap'); }
    $('left').textContent = 'सुविचार क्रमांक: ' + (QUOTES.length - available().length) + ' / ' + QUOTES.length;
    const today = ymdKey(new Date(), loc.tz);
    $('btnToday').classList.toggle('active', dateKey === today);
    $('btnTomorrow').classList.toggle('active', dateKey === addDays(today, 1));
    renderChog();
  }

  /* ================= toast / copy ================= */
  let tt;
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2200);
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { /* ignore */ }
      ta.remove(); return ok;
    }
  }

  /* ================= इवेंट ================= */
  $('btnNew').addEventListener('click', () => render(true, true, true));
  $('btnCopy').addEventListener('click', async () => {
    toast((await copyText(buildMessage())) ? '✅ संदेश कॉपी हो गया' : 'कॉपी नहीं हो सका');
  });
  $('btnWa').addEventListener('click', () => {
    window.open('https://wa.me/?text=' + encodeURIComponent(buildMessage()), '_blank');
  });
  $('date').addEventListener('change', (e) => { if (e.target.value) { dateKey = e.target.value; render(false); } });
  $('btnToday').addEventListener('click', () => { dateKey = ymdKey(new Date(), loc.tz); render(false); });
  $('btnTomorrow').addEventListener('click', () => { dateKey = addDays(ymdKey(new Date(), loc.tz), 1); render(false); });

  /* ================= शुरुआत ================= */
  const petals = $('petals');
  const icons = ['🌸', '🌼', '🪷', '✨', '🌺'];
  for (let i = 0; i < 16; i++) {
    const s = document.createElement('span');
    s.textContent = icons[i % icons.length];
    s.style.left = Math.random() * 100 + '%';
    s.style.fontSize = 14 + Math.random() * 16 + 'px';
    s.style.animationDuration = 12 + Math.random() * 14 + 's';
    s.style.animationDelay = -Math.random() * 20 + 's';
    petals.appendChild(s);
  }

  syncSelects();
  render(false);

  // पहली बार आने वाले उपयोगकर्ता का स्थान अपने आप पहचानें (अनुमति मिलने पर); वरना पुणे
  if (!store.get('loc', null) && !store.get('geoAsked', false)) {
    store.set('geoAsked', true);
    useGPS(true);
  }
})();
