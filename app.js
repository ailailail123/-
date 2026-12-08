/* عمّال العراق 🇮🇶 — app.js (v13: التتبع المباشر لحركة العامل على خريطة الزبون + سحب الأرباح + لوحة الإدارة) */
(function () {
  'use strict';

  const SUPABASE_URL = 'https://iprkevhpfunqtfhxubot.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_2w0ZhTbVxKuUEhB-VW2Uvg_xWaZ5uZz';

  const GPS_LOC_STORAGE_KEY = 'iraq_workers_verified_gps_v2';
  const PREF_GOV_STORAGE_KEY = 'iraq_workers_pref_gov_v2';
  const SUPPORT_CHAT_STORAGE_KEY = 'iraq_workers_support_chat_v1';
  const SUPPORT_TICKETS_LOCAL_KEY = 'iraq_workers_support_tickets_v1';
  const PAYOUTS_LOCAL_KEY = 'iraq_workers_payouts_v1';
  const LIVE_TRACK_LOCAL_KEY = 'iraq_workers_live_loc_v1';
  const MIN_PAYOUT_IQD = 10000;
  const ADMIN_PASSCODE = '2026';

  const STREET_TILE_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
  const SAT_TILE_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

  const WCOLS = 'id,user_id,name,gov,area,specialties,doc_path,verified,suspended,is_available,rating_sum,rating_count';
  const GOVS = ['بغداد','البصرة','نينوى','أربيل','السليمانية','دهوك','كركوك','الأنبار','بابل','كربلاء','النجف','ديالى','واسط','صلاح الدين','ذي قار','ميسان','الديوانية','المثنى']
    .map((n, i) => ({
      name: n,
      lat: [33.3152,30.5085,36.3489,36.1911,35.5613,36.8669,35.4681,33.4258,32.4637,32.616,32.0,33.754,32.5128,34.5978,31.0439,31.8356,31.9879,31.3188][i],
      lng: [44.3661,47.7804,43.1577,44.0092,45.4309,42.9503,44.3922,43.2992,44.4196,44.0249,44.336,44.6052,45.8182,43.6793,46.2573,47.1448,44.9247,45.2806][i]
    }));

  const GOV_ALIASES = {
    'بغداد': 'بغداد', 'baghdad': 'بغداد',
    'البصرة': 'البصرة', 'بصرة': 'البصرة', 'basra': 'البصرة', 'al basrah': 'البصرة', 'basrah': 'البصرة', 'الزبير': 'البصرة', 'الفاو': 'البصرة',
    'نينوى': 'نينوى', 'الموصل': 'نينوى', 'nineveh': 'نينوى', 'ninawa': 'نينوى', 'mosul': 'نينوى',
    'أربيل': 'أربيل', 'اربيل': 'أربيل', 'erbil': 'أربيل', 'arbil': 'أربيل', 'hawler': 'أربيل',
    'السليمانية': 'السليمانية', 'سليمانية': 'السليمانية', 'sulaymaniyah': 'السليمانية', 'as sulaymaniyah': 'السليمانية', 'sulaimaniyah': 'السليمانية',
    'دهوك': 'دهوك', 'زاخو': 'دهوك', 'duhok': 'دهوك', 'dohuk': 'دهوك', 'zakho': 'دهوك',
    'كركوك': 'كركوك', 'kirkuk': 'كركوك',
    'الأنبار': 'الأنبار', 'الانبار': 'الأنبار', 'الرمادي': 'الأنبار', 'الفلوجة': 'الأنبار', 'anbar': 'الأنبار', 'al anbar': 'الأنبار', 'ramadi': 'الأنبار', 'fallujah': 'الأنبار',
    'بابل': 'بابل', 'الحلة': 'بابل', 'babylon': 'بابل', 'babil': 'بابل', 'hillah': 'بابل', 'al hillah': 'بابل',
    'كربلاء': 'كربلاء', 'كربلاء المقدسة': 'كربلاء', 'karbala': 'كربلاء',
    'النجف': 'النجف', 'النجف الأشرف': 'النجف', 'الكوفة': 'النجف', 'najaf': 'النجف', 'an najaf': 'النجف', 'kufa': 'النجف',
    'ديالى': 'ديالى', 'بعقوبة': 'ديالى', 'diyala': 'ديالى', 'baqubah': 'ديالى',
    'واسط': 'واسط', 'الكوت': 'واسط', 'wasit': 'واسط', 'kut': 'واسط', 'al kut': 'واسط',
    'صلاح الدين': 'صلاح الدين', 'تكريت': 'صلاح الدين', 'سامراء': 'صلاح الدين', 'saladin': 'صلاح الدين', 'salah ad din': 'صلاح الدين', 'tikrit': 'صلاح الدين', 'samarra': 'صلاح الدين',
    'ذي قار': 'ذي قار', 'الناصرية': 'ذي قار', 'dhi qar': 'ذي قار', 'nasiriyah': 'ذي قار', 'an nasiriyah': 'ذي قار',
    'ميسان': 'ميسان', 'العمارة': 'ميسان', 'maysan': 'ميسان', 'amarah': 'ميسان', 'al amarah': 'ميسان',
    'الديوانية': 'الديوانية', 'القادسية': 'الديوانية', 'diwaniyah': 'الديوانية', 'al qadisiyyah': 'الديوانية', 'qadisiyah': 'الديوانية',
    'المثنى': 'المثنى', 'السماوة': 'المثنى', 'سماوة': 'المثنى', 'الرميثة': 'المثنى', 'الخضر': 'المثنى', 'الوركاء': 'المثنى', 'muthanna': 'المثنى', 'al muthanna': 'المثنى', 'al-muthanna': 'المثنى', 'samawah': 'المثنى', 'as samawah': 'المثنى', 'rumaytha': 'المثنى'
  };

  const OFFLINE_PLACES = [
    ...GOVS.map(g => ({ name: g.name, lat: g.lat, lng: g.lng, major: true })),
    { name: 'السماوة', lat: 31.3188, lng: 45.2806 },
    { name: 'الرميثة', lat: 31.5283, lng: 45.2039 },
    { name: 'الخضر', lat: 31.1925, lng: 45.4361 },
    { name: 'الكرادة', lat: 33.3033, lng: 44.4267 },
    { name: 'المنصور', lat: 33.3175, lng: 44.3422 },
    { name: 'الأعظمية', lat: 33.3719, lng: 44.3622 },
    { name: 'الكاظمية', lat: 33.3792, lng: 44.3389 },
    { name: 'مدينة الصدر', lat: 33.3894, lng: 44.4564 },
    { name: 'الدورة', lat: 33.2439, lng: 44.3931 },
    { name: 'الزبير', lat: 30.3917, lng: 47.7019 },
    { name: 'الفلوجة', lat: 33.3491, lng: 43.7859 },
    { name: 'سامراء', lat: 34.1983, lng: 43.8742 },
    { name: 'الكوفة', lat: 32.0297, lng: 44.4008 },
    { name: 'الفاو', lat: 29.9744, lng: 48.4731 },
    { name: 'زاخو', lat: 37.1444, lng: 42.6819 }
  ];

  const SPECS = [
    ['electric','كهربائي منازل','⚡',15000,50000],['plumbing','سباك وتأسيسات صحية','🚰',15000,60000],
    ['ac','تبريد وتكييف (سبلت)','❄️',20000,75000],['cleaning','تنظيف منازل ومكاتب','🧹',25000,80000],
    ['appliances','تصليح أجهزة منزلية','🧺',15000,55000],['construction','بناء وترميم وسيراميك','🧱',35000,150000],
    ['metalwork','حدادة وألمنيوم','🔩',25000,120000],['carpentry','نجارة وأثاث','🪚',20000,90000],
    ['moving','نقل أثاث وحمّالين','🚚',40000,150000],['painting','صباغة وديكور','🎨',30000,120000],
    ['security','ستلايت وكاميرات مراقبة','📡',15000,65000],['car','كهرباء وميكانيك متنقل','🚗',20000,75000],
    ['garden','تنسيق حدائق','🌿',20000,70000],['tech','صيانة حاسبات وشبكات','💻',15000,50000],
    ['general','أعمال يدوية ومساعدة','🛠️',15000,45000]
  ].map(a => ({ id: a[0], name: a[1], icon: a[2], min: a[3], max: a[4] }));

  const STATUS = {
    open: ['بانتظار العروض', 'bg-amber-100 text-amber-900 border-amber-200'],
    assigned: ['تم اختيار العامل', 'bg-sky-100 text-sky-900 border-sky-200'],
    in_progress: ['قيد التنفيذ', 'bg-indigo-100 text-indigo-900 border-indigo-200'],
    completed: ['مكتمل', 'bg-emerald-100 text-emerald-900 border-emerald-200'],
    disputed: ['نزاع قيد المراجعة', 'bg-rose-100 text-rose-900 border-rose-200'],
    cancelled: ['ملغي', 'bg-slate-200 text-slate-700 border-slate-300']
  };
  const PAYOUT_STATUS = {
    pending: ['قيد المراجعة', 'bg-amber-100 text-amber-900 border-amber-200'],
    paid: ['تم التحويل ✔', 'bg-emerald-100 text-emerald-900 border-emerald-200'],
    rejected: ['مرفوض', 'bg-rose-100 text-rose-900 border-rose-200']
  };
  const QUICK_REPLIES_CUSTOMER = ['متى تكدر توصل؟', 'السعر شامل المواد؟', 'أني جاهز حالياً', 'ممكن تفاصيل أكثر؟'];
  const QUICK_REPLIES_WORKER = ['أصل خلال 30 دقيقة', 'السعر أجور عمل فقط', 'ممكن صورة للعطل؟', 'تم، بالخدمة'];
  const ALLOWED_DOC_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  const ALLOWED_DOC_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'pdf'];

  const SUPPORT_CHIPS_CUSTOMER = [
    'كيف أتتبع موقع العامل مباشرة؟',
    'كيف أربط حسابي السحابي؟',
    'ما فائدة رمز البدء ورمز الإنجاز؟',
    'الخريطة لا تحدد موقعي الدقيق',
    'لدي مشكلة في طلب حالي'
  ];
  const SUPPORT_CHIPS_WORKER = [
    'كيف أشارك موقعي المباشر مع الزبون؟',
    'كيف أسحب أرباحي من المحفظة؟',
    'كيف أقدّم عرض سعر على طلب؟',
    'كيف أحصل على شارة التوثيق؟',
    'لدي مشكلة في طلب أعمل عليه'
  ];

  let sb = null, chan = null, loadTimer = null, pickerMap = null, pickerMarker = null, pickerTiles = null, tileErrorCount = 0;
  let inAppMap = null, inAppTiles = null, inAppTargetMarker = null, inAppMyMarker = null, inAppTrackedWorkerMarker = null, inAppRouteLine = null, inAppWatchId = null;
  let workerBroadcastWatchId = null, workerBroadcastChan = null, lastBroadcastSentAt = 0;
  let customerTrackChan = null, customerTrackPollTimer = null, customerTrackAgeTimer = null;
  let pickerWatchId = null, gpsRequestToken = 0;
  let verifiedDeviceLocation = null, nonBaghdadIpLocation = null, savedPreferredGov = '', userManuallyPicked = false;
  let supportMessages = [];
  let lastSupportTicketSummary = '';
  const prewarmedCoords = new Set();
  const activeLocks = new Set();

  const S = {
    user: null, profile: null, me: null, myWorkerPhone: '',
    orders: [], offers: [], msgs: [], priv: {}, secrets: {}, workers: {}, ledger: [], payouts: [],
    commission: 10, paymentInfo: ''
  };
  const ui = {
    role: null, tab: 'portal', cFilter: 'all', wScope: 'available', wFilter: 'all', adminTab: 'workers', adminUnlocked: false,
    chat: null, chatWorkerId: null, chatIsCustomer: false, edit: null, offer: null,
    rate: null, stars: 5, pin: null, pinType: null, dispute: null, pick: null,
    sat: false, offlineMap: false, pickerExpanded: false,
    inAppMode: 'static', inAppOrderId: null, inAppTarget: null, inAppMyPos: null,
    trackedWorkerPos: null, broadcastOrderId: null
  };

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeId = id => /^[a-zA-Z0-9_-]{1,64}$/.test(String(id || '')) ? String(id) : '';
  const iqd = n => Math.round(Number(n) || 0).toLocaleString('en-US') + ' د.ع';
  const dt = v => { const d = new Date(v); return !v || isNaN(d) ? 'غير محدد' : d.toLocaleString('ar-IQ', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); };

  function toEnglishDigits(str) {
    return String(str || '')
      .replace(/[٠-٩]/g, d => '0123456789'['٠١٢٣٤٥٦٧٨٩'.indexOf(d)])
      .replace(/[۰-۹]/g, d => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]);
  }
  function normalizeDigitsInput(el) {
    if (!el) return;
    el.value = toEnglishDigits(el.value).replace(/\D/g, '');
  }

  const phoneOk = p => /^07[3-9]\d{8}$/.test(toEnglishDigits(p).trim());
  const validCoords = (lat, lng) => {
    const la = Number(lat), ln = Number(lng);
    return Number.isFinite(la) && Number.isFinite(ln) && la >= -90 && la <= 90 && ln >= -180 && ln <= 180;
  };
  const isInsideIraq = (lat, lng) => Number(lat) >= 29.0 && Number(lat) <= 37.5 && Number(lng) >= 38.7 && Number(lng) <= 48.7;
  const spec = n => SPECS.find(s => s.name === n) || SPECS[SPECS.length - 1];
  const specById = id => SPECS.find(s => s.id === id) || null;

  function resolveGovName(...candidates) {
    for (const raw of candidates) {
      if (!raw) continue;
      const cleaned = String(raw)
        .trim()
        .toLowerCase()
        .replace(/^muhafazat\s+/i, '')
        .replace(/\s+governorate$/i, '')
        .replace(/^محافظة\s+/, '');
      if (GOV_ALIASES[cleaned]) return GOV_ALIASES[cleaned];
      for (const [k, v] of Object.entries(GOV_ALIASES)) {
        if (cleaned.includes(k)) return v;
      }
    }
    return '';
  }

  function govOf(n) {
    const resolved = resolveGovName(n) || String(n || '').trim();
    return GOVS.find(g => g.name === resolved) || GOVS[0];
  }

  function calcDistanceMeters(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const rad = d => (d * Math.PI) / 180;
    const dLat = rad(lat2 - lat1);
    const dLng = rad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function nearestGov(lat, lng) {
    let bestGov = GOVS[0];
    let bestDist = Infinity;
    for (const g of GOVS) {
      const d = calcDistanceMeters(lat, lng, g.lat, g.lng);
      if (d < bestDist) {
        bestDist = d;
        bestGov = g;
      }
    }
    return bestGov;
  }

  function savePreferredGov(govName) {
    const resolved = resolveGovName(govName);
    if (!resolved) return;
    savedPreferredGov = resolved;
    try {
      localStorage.setItem(PREF_GOV_STORAGE_KEY, resolved);
    } catch (_) {}
  }

  function saveVerifiedDeviceLocation(lat, lng, sourceType, explicitGov, areaLabel) {
    if (!validCoords(lat, lng)) return;
    const gov = resolveGovName(explicitGov) || nearestGov(lat, lng).name;
    const payload = {
      lat: Number(lat),
      lng: Number(lng),
      gov,
      area: areaLabel || '',
      source: sourceType || 'gps',
      ts: Date.now()
    };
    verifiedDeviceLocation = payload;
    savePreferredGov(gov);
    try {
      localStorage.setItem(GPS_LOC_STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function loadStoredLocationState() {
    try {
      const pref = localStorage.getItem(PREF_GOV_STORAGE_KEY);
      if (pref) savedPreferredGov = resolveGovName(pref) || '';
    } catch (_) {}

    try {
      localStorage.removeItem('iraq_workers_last_loc_v1');
      const raw = localStorage.getItem(GPS_LOC_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || !validCoords(parsed.lat, parsed.lng)) return;
      if (Date.now() - (parsed.ts || 0) > 30 * 24 * 3600 * 1000) return;
      verifiedDeviceLocation = parsed;
      if (parsed.gov && !savedPreferredGov) savedPreferredGov = parsed.gov;
    } catch (_) {}
  }

  function getEffectiveUserGov() {
    if (verifiedDeviceLocation && verifiedDeviceLocation.gov) return verifiedDeviceLocation.gov;
    if (S.profile && S.profile.gov && resolveGovName(S.profile.gov)) return resolveGovName(S.profile.gov);
    if (S.me && S.me.gov && resolveGovName(S.me.gov)) return resolveGovName(S.me.gov);
    if (savedPreferredGov) return savedPreferredGov;
    if (nonBaghdadIpLocation && nonBaghdadIpLocation.gov) return nonBaghdadIpLocation.gov;
    return 'بغداد';
  }

  function resolveInitialOrderLocation(explicitFilterGov) {
    if (explicitFilterGov) {
      const g = govOf(explicitFilterGov);
      if (verifiedDeviceLocation && verifiedDeviceLocation.gov === g.name) {
        return {
          lat: verifiedDeviceLocation.lat,
          lng: verifiedDeviceLocation.lng,
          gov: g.name,
          area: verifiedDeviceLocation.area || '',
          label: `📍 موقعك المحفوظ في ${g.name}`,
          isFallbackCenter: false
        };
      }
      return {
        lat: g.lat,
        lng: g.lng,
        gov: g.name,
        area: '',
        label: `🏛️ مركز ${g.name} — جاري التقاط موقعك الدقيق GPS...`,
        isFallbackCenter: true
      };
    }

    if (verifiedDeviceLocation && validCoords(verifiedDeviceLocation.lat, verifiedDeviceLocation.lng)) {
      return {
        lat: verifiedDeviceLocation.lat,
        lng: verifiedDeviceLocation.lng,
        gov: verifiedDeviceLocation.gov,
        area: verifiedDeviceLocation.area || '',
        label: `📍 موقعك الدقيق المحفوظ (${verifiedDeviceLocation.gov})`,
        isFallbackCenter: false
      };
    }

    const profileGov = resolveGovName((S.profile && S.profile.gov) || (S.me && S.me.gov) || savedPreferredGov);
    if (profileGov) {
      const g = govOf(profileGov);
      return {
        lat: g.lat,
        lng: g.lng,
        gov: g.name,
        area: '',
        label: `🏛️ محافظتك المسجّلة (${g.name}) — جاري التقاط موقعك الدقيق GPS...`,
        isFallbackCenter: true
      };
    }

    if (nonBaghdadIpLocation) {
      return {
        lat: nonBaghdadIpLocation.lat,
        lng: nonBaghdadIpLocation.lng,
        gov: nonBaghdadIpLocation.gov,
        area: nonBaghdadIpLocation.city || '',
        label: `🌐 موقعك التقريبي (${nonBaghdadIpLocation.gov}) — جاري تحسين الدقة عبر GPS...`,
        isFallbackCenter: false
      };
    }

    const fallback = govOf('بغداد');
    return {
      lat: fallback.lat,
      lng: fallback.lng,
      gov: fallback.name,
      area: '',
      label: '⚠️ اختر محافظتك أو اضغط «تحديد موقعي الدقيق GPS» (بوابات الإنترنت تمر عبر بغداد)',
      isFallbackCenter: true
    };
  }

  const toLocalInput = v => { const d = new Date(v); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  const uid = () => S.user && S.user.id;
  const myOrders = () => S.orders.filter(o => o.customer_id === uid());
  const offersOf = id => S.offers.filter(o => o.order_id === id);

  let toastT;
  function toast(msg) {
    const el = $('toast'); if (!el) return;
    el.textContent = msg; el.classList.remove('hidden');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.add('hidden'), 4200);
  }
  const fail = e => toast((e && e.message) || 'حدث خطأ غير متوقع');

  function syncBodyModalLock() {
    const anyOpen = ['payoutModal', 'adminPinModal', 'supportModal', 'inAppMapModal', 'orderChatModal', 'workerReviewsModal', 'editOrderModal', 'offerModal', 'ratingModal', 'pinVerifyModal', 'disputeModal', 'orderModal']
      .some(id => { const el = $(id); return el && !el.classList.contains('hidden'); });
    document.body.classList.toggle('modal-open', anyOpen);
  }
  const show = id => { const el = $(id); if (el) { el.classList.remove('hidden'); syncBodyModalLock(); } };
  const hide = id => { const el = $(id); if (el) { el.classList.add('hidden'); syncBodyModalLock(); } };

  async function withLock(key, btnEl, fn) {
    if (activeLocks.has(key)) return;
    activeLocks.add(key);
    const prevDisabled = btnEl ? btnEl.disabled : false;
    if (btnEl) btnEl.disabled = true;
    try {
      return await fn();
    } finally {
      activeLocks.delete(key);
      if (btnEl) btnEl.disabled = prevDisabled;
    }
  }

  function notifySound() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx(), osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(740, ctx.currentTime);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.18);
    } catch (_) {}
  }

  function requireLogin() {
    if (S.user) return true;
    toast('سجّل دخولك أولاً من «الإعدادات».');
    openSettingsTab();
    return false;
  }
  function requireWorker() {
    if (!requireLogin()) return false;
    if (!S.me) { toast('أنشئ ملفك المهني أولاً.'); switchTab('worker-profile'); return false; }
    if (S.me.suspended) { toast('ملفك المهني موقوف من الإدارة.'); return false; }
    return true;
  }

  /* ------------------------------ إدارة بيانات المحفظة وسحب الأرباح ------------------------------ */
  function readLocalPayouts() {
    try {
      const raw = localStorage.getItem(PAYOUTS_LOCAL_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeLocalPayouts(list) {
    try {
      localStorage.setItem(PAYOUTS_LOCAL_KEY, JSON.stringify((list || []).slice(0, 100)));
    } catch (_) {}
  }

  function mergePayoutLists(cloudList, localList) {
    const map = new Map();
    (localList || []).forEach(p => { if (p && p.id) map.set(p.id, p); });
    (cloudList || []).forEach(p => { if (p && p.id) map.set(p.id, p); });
    return Array.from(map.values()).sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  }

  function getWorkerBalances() {
    const netTotal = S.ledger.reduce((s, t) => s + (Number(t.net) || 0), 0);
    const myWid = S.me ? S.me.id : '';
    const myUid = uid() || '';
    const myPayouts = S.payouts.filter(p => (myWid && p.worker_id === myWid) || (myUid && p.user_id === myUid));
    const reserved = myPayouts
      .filter(p => p.status !== 'rejected')
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const available = Math.max(0, netTotal - reserved);
    return { netTotal, reserved, available, myPayouts };
  }

  /* ------------------------------ تحميل البيانات ------------------------------ */
  async function loadAll() {
    if (!sb || !S.user) return;
    const id = uid();
    const q = t => sb.from(t);
    const r = await Promise.all([
      q('profiles').select('*').eq('id', id).maybeSingle(),
      q('workers').select(WCOLS),
      q('orders').select('*').order('created_at', { ascending: false }),
      q('offers').select('*'),
      q('messages').select('*').order('created_at'),
      q('order_private').select('*'),
      q('order_secrets').select('order_id,start_pin,complete_pin'),
      q('wallet_ledger').select('*').order('created_at', { ascending: false }),
      q('app_settings').select('commission_rate,payment_info').eq('id', 'global').maybeSingle(),
      sb.rpc('get_my_worker_phone')
    ]);
    const bad = r.slice(0, 9).find(x => x.error);
    if (bad) { toast('تعذر تحميل البيانات: ' + bad.error.message); return; }
    S.profile = r[0].data;
    S.workers = {}; (r[1].data || []).forEach(w => { S.workers[w.id] = w; });
    S.me = (r[1].data || []).find(w => w.user_id === id) || null;
    S.myWorkerPhone = (r[9] && !r[9].error && r[9].data) ? r[9].data : '';
    S.orders = r[2].data || []; S.offers = r[3].data || []; S.msgs = r[4].data || [];
    S.priv = {}; (r[5].data || []).forEach(p => { S.priv[p.order_id] = p; });
    S.secrets = {}; (r[6].data || []).forEach(p => { S.secrets[p.order_id] = p; });
    S.ledger = r[7].data || [];
    if (r[8].data) {
      S.commission = r[8].data.commission_rate;
      S.paymentInfo = r[8].data.payment_info || '';
    }

    let cloudPayouts = [];
    try {
      const pr = await sb.from('payout_requests').select('*').order('created_at', { ascending: false });
      if (!pr.error && Array.isArray(pr.data)) cloudPayouts = pr.data;
    } catch (_) {}
    S.payouts = mergePayoutLists(cloudPayouts, readLocalPayouts());

    if (ui.broadcastOrderId) {
      const activeBroadcastOrder = S.orders.find(o => o.id === ui.broadcastOrderId);
      if (!activeBroadcastOrder || !['assigned', 'in_progress'].includes(activeBroadcastOrder.status)) {
        stopWorkerLiveBroadcast(true);
      }
    }

    if (S.profile && S.profile.gov && resolveGovName(S.profile.gov)) {
      savePreferredGov(S.profile.gov);
    } else if (S.me && S.me.gov && resolveGovName(S.me.gov)) {
      savePreferredGov(S.me.gov);
    }

    const pastOrder = myOrders().find(o => o.gov && resolveGovName(o.gov));
    if (pastOrder && !savedPreferredGov) {
      savePreferredGov(pastOrder.gov);
    }

    refresh();
    const effGov = govOf(getEffectiveUserGov());
    prewarmTilesAt(effGov.lat, effGov.lng, [13, 15]);
  }
  const scheduleLoad = () => { clearTimeout(loadTimer); loadTimer = setTimeout(loadAll, 350); };

  function subscribe() {
    if (chan || !sb) return;
    chan = sb.channel('app-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, scheduleLoad)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'workers' }, scheduleLoad)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'offers' }, p => {
        if (p.eventType === 'INSERT' && p.new && myOrders().some(o => o.id === p.new.order_id)) {
          toast('وصلك عرض سعر جديد على طلبك 💰');
          notifySound();
        }
        scheduleLoad();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, p => {
        if (p.new && p.new.sender_id !== uid() && p.new.sender_role !== 'system' && S.orders.some(o => o.id === p.new.order_id)) {
          toast('رسالة جديدة 💬');
          notifySound();
        }
        scheduleLoad();
      })
      .subscribe(st => {
        if (st === 'SUBSCRIBED') setBadge('☁️ متصل');
        else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') setBadge('⚠️ إعادة الربط');
        else setBadge('⏳ جاري الربط');
      });
  }

  function setBadge(t) { const b = $('cloudSyncBadge'); if (b) b.textContent = t; }

  async function afterAuth() {
    if (S.user) {
      setBadge('⏳ جاري الربط');
      await loadAll();
      subscribe();
    } else {
      stopWorkerLiveBroadcast(true);
      if (chan && sb) { sb.removeChannel(chan); chan = null; }
      Object.assign(S, { profile: null, me: null, myWorkerPhone: '', orders: [], offers: [], msgs: [], priv: {}, secrets: {}, workers: {}, ledger: [], payouts: readLocalPayouts() });
      setBadge('🔒 غير مسجّل');
      refresh();
    }
  }

  /* ------------------------------ التنقل ------------------------------ */
  const VIEWS = ['view-portal', 'view-customer-home', 'view-customer-orders', 'view-customer-account', 'view-worker-jobs', 'view-worker-profile', 'view-worker-earnings', 'view-admin'];

  function header() {
    const mb = $('modeBadge'), cb = $('changeModeBtn');
    hide('nav-customer'); hide('nav-worker');
    if (!ui.role) { mb.classList.add('hidden'); cb.classList.add('hidden'); return; }
    mb.classList.remove('hidden'); cb.classList.remove('hidden');
    if (ui.role === 'admin') { mb.textContent = 'وضع الإدارة 🛡️'; return; }
    if (ui.role === 'customer') { mb.textContent = 'وضع الزبون 🙋‍♂️'; show('nav-customer'); }
    else { mb.textContent = S.me ? S.me.name : 'وضع العامل 👷'; show('nav-worker'); }
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === ui.tab));
    badges();
  }

  function badges() {
    const cb = $('badge-customer-orders'), wb = $('badge-worker-jobs');
    const c = myOrders().filter(o => o.status === 'open' && offersOf(o.id).length).length;
    if (cb) { cb.textContent = c; cb.classList.toggle('hidden', !c); }
    const w = S.me ? S.orders.filter(o => o.customer_id !== uid() && (
      o.status === 'open'
        ? (S.me.is_available && !offersOf(o.id).some(x => x.worker_id === S.me.id))
        : (o.assigned_worker_id === S.me.id && ['assigned', 'in_progress'].includes(o.status))
    )).length : 0;
    if (wb) { wb.textContent = w; wb.classList.toggle('hidden', !w); }
  }

  function openPortalSelector() { ui.role = null; ui.tab = 'portal'; VIEWS.forEach(hide); show('view-portal'); header(); }
  function enterPortal(role) {
    ui.role = role;
    switchTab(role === 'customer' ? 'customer-home' : (S.me ? 'worker-jobs' : 'worker-profile'));
    if (role === 'worker' && !S.me) toast(S.user ? 'أنشئ ملفك المهني أولاً.' : 'سجّل دخولك من «الإعدادات» ثم أنشئ ملفك المهني.');
  }
  function openSettingsTab() {
    if (!ui.role) ui.role = 'customer';
    switchTab('customer-account');
  }
  function switchTab(t) {
    ui.tab = t; VIEWS.forEach(hide); show('view-' + t); header();
    ({ 'customer-home': renderCategories, 'customer-orders': renderCustomerOrders, 'customer-account': renderAccount,
       'worker-jobs': renderWorkerJobs, 'worker-profile': renderWorkerProfile, 'worker-earnings': renderEarnings,
       'admin': renderAdminDashboard }[t] || (() => {}))();
  }
  function refresh() {
    header();
    if (ui.chat) renderChat();
    ({ 'customer-home': renderCategories, 'customer-orders': renderCustomerOrders, 'customer-account': renderAccount,
       'worker-jobs': renderWorkerJobs, 'worker-profile': renderWorkerProfile, 'worker-earnings': renderEarnings,
       'admin': renderAdminDashboard }[ui.tab] || (() => {}))();
  }

  /* ------------------------------ خدمة العملاء الذكية + التحويل للدعم البشري ------------------------------ */
  function normalizeArabicForAI(text) {
    return toEnglishDigits(String(text || ''))
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .trim();
  }

  function loadSupportMessagesFromSession() {
    try {
      const raw = sessionStorage.getItem(SUPPORT_CHAT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          supportMessages = parsed;
          return;
        }
      }
    } catch (_) {}
    supportMessages = [];
  }

  function saveSupportMessagesToSession() {
    try {
      sessionStorage.setItem(SUPPORT_CHAT_STORAGE_KEY, JSON.stringify(supportMessages.slice(-30)));
    } catch (_) {}
  }

  function buildSupportWelcomeMessage() {
    const isWorker = ui.role === 'worker';
    const userName = (S.profile && S.profile.name) || (S.me && S.me.name) || 'بك';
    const roleLabel = isWorker ? 'العامل' : 'الزبون';
    return `أهلاً ${userName} في خدمة عملاء **عمّال العراق** 🇮🇶\nأنا مساعدك الذكي لوضع ${roleLabel}. اسألني عن أي خطوة أو مشكلة في الطلبات، التتبع المباشر، الحساب، الخريطة أو الأرباح، وإذا احتجت موظف دعم بشري اضغط زر التحويل بالأسفل.`;
  }

  function generateAiSupportReply(rawQuestion) {
    const q = normalizeArabicForAI(rawQuestion);
    const isWorker = ui.role === 'worker';
    const activeCustOrder = myOrders().find(o => ['assigned', 'in_progress'].includes(o.status));
    const bal = getWorkerBalances();

    if (/^(هلا|هلو|مرحبا|السلام|اهلا|صباح|مساء)/.test(q) && q.length < 25) {
      return `يا هلا بيك! 👋 كيف أقدر أساعدك اليوم في تطبيق عمّال العراق؟ اختر أحد الأسئلة السريعة بالأسفل أو اكتب سؤالك مباشرة.`;
    }

    if (/(بشري|موظف|اداره|مدير|واتساب|تيليجرام|رقم دعم|اتصل|شكوي|لم تحل)/.test(q)) {
      setTimeout(() => toggleHumanEscalationBox(true), 150);
      return `بكل سرور! 🎧 فتحت لك نموذج التحويل المباشر إلى **فريق الدعم البشري** بالأسفل.\nأكد رقم هاتفك واضغط **«إرسال التذكرة للدعم»** وسيتم إرفاق محادثتنا تلقائياً ليراجعها الفريق ويتواصل معك.`;
    }

    if (/(تتبع|مباشر|حرك|مسار|وصول|eta|بث)/.test(q)) {
      if (isWorker) {
        return `مشاركة موقعك المباشر مع الزبون:\n1. افتح تبويب **«الطلبات»** ثم **«💼 أعمالي وعروضي»**.\n2. في بطاقة الطلب النشط اضغط **«📡 بث موقعي المباشر للزبون»** (كما يبدأ البث تلقائياً عند فتحك خريطة الطلب).\n3. سيشاهد الزبون تحركك والوقت المتبقي لوصولك حتى إتمام العمل.`;
      }
      return `لتتبع حركة العامل مباشرة على الخريطة:\n1. بعد قبولك لعرض العامل، افتح تبويب **«طلباتي»**.\n2. اضغط على زر **«🛰️ تتبع موقع العامل مباشرة»** في بطاقة الطلب.\n3. ستظهر لك خريطة حية توضح موقع العامل (👷)، المسافة المتبقية، ووقت الوصول التقديري بالدقائق.`;
    }

    if (/(حساب|تسجيل|دخول|ربط|كلمه مرور|باسورد|ايميل|بريد|مزامن)/.test(q)) {
      if (S.user) {
        return `حسابك مرتبط حالياً بالسحابة بنجاح ✅\n• البريد: ${S.user.email}\n• جميع طلباتك وبياناتك محفوظة تلقائياً ويمكنك فتحها من أي هاتف أندرويد أو آيباد بنفس البريد.`;
      }
      return `لربط حسابك وحفظ بياناتك على جميع أجهزتك:\n1. اذهب إلى تبويب **⚙️ الإعدادات**.\n2. في قسم **ربط الحساب السحابي**، اكتب بريدك الإلكتروني وكلمة مرور (6 أحرف أو أكثر).\n3. اضغط **«حساب جديد»** إذا كانت أول مرة، أو **«تسجيل الدخول»**، كما يمكنك استخدام **«رابط دخول سريع»** بدون حفظ كلمة مرور.`;
    }

    if (/(رمز|كود|pin|بدء|انجاز|تحقق)/.test(q)) {
      if (isWorker) {
        return `آلية الرموز السرية للعامل:\n• **رمز البدء (4 أرقام):** تطلبه من الزبون فور وصولك لموقع العمل لإثبات الحضور وبدء التنفيذ.\n• **رمز الإنجاز (4 أرقام):** تطلبه من الزبون بعد إتمام العمل بالكامل؛ وفور إدخاله يُغلق الطلب وتُضاف أرباحك الصافية لمحفظتك فوراً.`;
      }
      if (activeCustOrder && S.secrets[activeCustOrder.id]) {
        const sec = S.secrets[activeCustOrder.id];
        return `لديك طلب نشط حالياً (${activeCustOrder.specialty}):\n• **رمز بدء العمل:** ${sec.start_pin} (أعطه للعامل عند وصوله لمنزلك).\n• **رمز الإنجاز:** ${sec.complete_pin} (**تنبيه:** لا تعطه للعامل إلا بعد التأكد من إتمام العمل بالكامل).`;
      }
      return `كل طلب يوافق عليه عامل يولّد تلقائياً رمزين في تبويب **«طلباتي»**:\n1. **رمز البدء:** يُعطى للعامل عند وصوله.\n2. **رمز الإنجاز:** يُعطى للعامل فقط بعد انتهاء العمل تماماً لضمان حقك.`;
    }

    if (/(ربح|ارباح|محفظ|فلوس|مال|عمول|دفع|زين كاش|zaincash|fib|wayl|سحب)/.test(q)) {
      if (isWorker) {
        return `طريقة سحب أرباحك من المحفظة:\n• رصيدك المتاح للسحب حالياً: **${iqd(bal.available)}** (الحد الأدنى للسحب **${iqd(MIN_PAYOUT_IQD)}**).\n• اذهب إلى تبويب **💳 المحفظة** واضغط زر **«💸 طلب سحب الأرباح»**.\n• اختر طريقة الاستلام (**زين كاش** أو **FIB** أو **ماستركارد/كي كارد**) وأدخل رقم محفظتك وسيتم التحويل خلال 24 ساعة.`;
      }
      return `طرق الدفع المتاحة للزبون:\n• **نقداً عند الإنجاز:** تدفع للعامل مباشرة بعد انتهاء العمل.\n• **الدفع الإلكتروني بضمان (ZainCash / FIB / Wayl):** يُحجز المبلغ بأمان ولا يُسلّم للعامل إلا بعد إدخال رمز الإنجاز من قبلك.`;
    }

    if (/(خريط|موقع|gps|محافظ|سماوه|مثني|بغداد|دبوس|تحديد)/.test(q)) {
      const locInfo = verifiedDeviceLocation
        ? `آخر موقع محفوظ لجهازك هو **${verifiedDeviceLocation.gov}** (${verifiedDeviceLocation.lat.toFixed(4)}, ${verifiedDeviceLocation.lng.toFixed(4)}).`
        : 'لم يتم التقاط إحداثيات GPS دقيقة من جهازك بعد.';
      return `${locInfo}\n\nلضمان أدق تحديد للموقع على الأندرويد والآيباد:\n1. تأكد من تفعيل **الموقع (Location / GPS)** من شريط الإشعارات في هاتفك.\n2. داخل نافذة الطلب، اضغط زر **«🎯 تحديد موقعي الدقيق (GPS)»**.\n3. يمكنك أيضاً سحب الدبوس الأخضر بإصبعك فوق منزلك مباشرة أو تكبير الخريطة.`;
    }

    if (/(توثيق|موثق|هويه|بطاق|شاره|ملفي|مهني|متاح)/.test(q)) {
      if (S.me) {
        const vStatus = S.me.suspended
          ? 'موقوف حالياً من الإدارة'
          : S.me.verified
            ? 'موثّق ويحمل الشارة الخضراء ✔'
            : S.me.doc_path
              ? 'نشط وظاهر للزبائن، ووثيقتك قيد المراجعة لشارة التوثيق'
              : 'نشط وظاهر للزبائن (يمكنك رفع البطاقة الوطنية للحصول على شارة التوثيق)';
        return `حالة ملفك المهني (**${S.me.name}**): ${vStatus}.\n• لاستقبال الطلبات أو إيقافها مؤقتاً، استخدم زر **«🟢 متاح للعمل / 🔴 غير متاح»** في أعلى صفحة الطلبات.`;
      }
      return `لإنشاء ملفك المهني كعامل:\n1. ادخل إلى **«دخول العامل»** ثم تبويب **«ملفي المهني»**.\n2. أدخل اسمك، رقم هاتفك العراقي، محافظتك، واختر اختصاصاتك.\n3. يظهر ملفك للزبائن فور الحفظ، ورفع البطاقة الوطنية يمنحك شارة التوثيق الإضافية.`;
    }

    if (/(طلب|عرض|اسعار|سعر|تعديل|الغاء|كيف اطلب)/.test(q)) {
      if (isWorker) {
        return `خطوات العمل وتقديم العروض للعامل:\n1. افتح تبويب **«الطلبات»** واختر **«🆕 الطلبات المتاحة»**.\n2. اضغط **«💰 قدّم عرض سعر»** وحدد السعر المناسب وملاحظتك.\n3. فور قبول الزبون لعرضك سيظهر لك رقمه وموقعه الدقيق على الخريطة داخل التطبيق.`;
      }
      return `خطوات طلب خدمة كزبون:\n1. من **«الرئيسية»** اختر الاختصاص أو اضغط **«+ اطلب خدمة الآن»**.\n2. حدد موقعك وتفاصيل العمل وانشر الطلب مجاناً.\n3. ستصلك عروض الأسعار في تبويب **«طلباتي»**؛ قارن بين الأسعار وتقييمات العمال واضغط **«قبول العرض ✔»**.`;
    }

    if (/(نزاع|مشكل|شكو|تأخر|ما اجا|غالي|تقييم)/.test(q)) {
      return `إذا واجهت أي مشكلة في طلب قيد التنفيذ:\n• افتح تبويب **«طلباتي»** (أو **«أعمالي»** للعامل) واضغط زر **«⚠️ نزاع»** لإيقاف التسوية وإحالة الطلب للإدارة.\n• كما يمكنك الضغط على زر **«🎧 تحويل للدعم البشري»** بالأسفل للتواصل المباشر مع فريقنا وحل المشكلة فوراً.`;
    }

    return `فهمت استفسارك بخصوص: «${rawQuestion}».\nللحصول على مساعدة دقيقة ومباشرة من فريقنا حول هذه الحالة، اضغط على زر **«🎧 لم تُحل مشكلتي — تحويل للدعم البشري»** بالأسفل وسنراجع محادثتك ونتواصل معك فوراً.`;
  }

  function openSupportModal(openEscalationDirectly) {
    loadSupportMessagesFromSession();
    if (!supportMessages.length) {
      supportMessages.push({
        sender: 'ai',
        text: buildSupportWelcomeMessage(),
        time: new Date().toISOString()
      });
      saveSupportMessagesToSession();
    }

    const isWorker = ui.role === 'worker';
    $('supportRoleTag').textContent = isWorker ? 'وضع العامل 👷' : 'وضع الزبون 🙋‍♂️';
    const chips = isWorker ? SUPPORT_CHIPS_WORKER : SUPPORT_CHIPS_CUSTOMER;
    $('supportQuickChips').innerHTML = chips.map((txt, idx) =>
      `<button type="button" onclick="askSupportQuickChip(${idx})" class="text-[11px] bg-slate-100 hover:bg-teal-50 text-slate-800 hover:text-teal-900 font-bold px-2.5 py-1.5 rounded-lg shrink-0 border border-slate-200 whitespace-nowrap">${esc(txt)}</button>`
    ).join('');

    const knownPhone = (S.profile && S.profile.phone) || S.myWorkerPhone || '';
    if ($('supportContactPhone') && !$('supportContactPhone').value) {
      $('supportContactPhone').value = knownPhone;
    }

    hide('humanTicketSuccessBox');
    toggleHumanEscalationBox(!!openEscalationDirectly);
    renderSupportChat();
    show('supportModal');
  }

  function closeSupportModal() {
    hide('supportModal');
  }

  function resetSupportChat() {
    supportMessages = [{
      sender: 'ai',
      text: buildSupportWelcomeMessage(),
      time: new Date().toISOString()
    }];
    saveSupportMessagesToSession();
    hide('humanTicketSuccessBox');
    toggleHumanEscalationBox(false);
    renderSupportChat();
  }

  function toggleHumanEscalationBox(showBox) {
    const box = $('humanEscalationBox');
    if (!box) return;
    if (showBox) {
      box.classList.remove('hidden');
      const knownPhone = (S.profile && S.profile.phone) || S.myWorkerPhone || '';
      if ($('supportContactPhone') && !$('supportContactPhone').value && knownPhone) {
        $('supportContactPhone').value = knownPhone;
      }
      setTimeout(() => $('supportExtraNote') && $('supportExtraNote').focus(), 100);
    } else {
      box.classList.add('hidden');
    }
  }

  function formatSupportTextHtml(text) {
    return esc(text)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/\n/g, '<br>');
  }

  function renderSupportChat() {
    const box = $('supportChatMessages');
    if (!box) return;
    box.innerHTML = supportMessages.map(m => {
      const isUser = m.sender === 'user';
      const t = new Date(m.time || Date.now()).toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' });
      return `<div class="flex flex-col ${isUser ? 'items-start' : 'items-end'}">
        <div class="max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs shadow-sm ${isUser ? 'bg-teal-800 text-white' : 'bg-white text-slate-800 border border-slate-200'}">
          <div class="text-[10px] font-extrabold mb-1 ${isUser ? 'text-teal-200' : 'text-teal-800'}">
            ${isUser ? 'أنت' : '🤖 المساعد الذكي — عمّال العراق'}
          </div>
          <div class="leading-relaxed break-words">${formatSupportTextHtml(m.text)}</div>
          <div class="text-[9px] mt-1 ${isUser ? 'text-teal-200/80' : 'text-slate-400'}">${t}</div>
        </div>
      </div>`;
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  function askSupportQuickChip(idx) {
    const chips = ui.role === 'worker' ? SUPPORT_CHIPS_WORKER : SUPPORT_CHIPS_CUSTOMER;
    const text = chips[Number(idx)];
    if (!text) return;
    pushSupportConversation(text);
  }

  function sendSupportMessage(e) {
    if (e && e.preventDefault) e.preventDefault();
    const inp = $('supportChatInput');
    if (!inp) return;
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    pushSupportConversation(text);
  }

  function pushSupportConversation(userText) {
    supportMessages.push({
      sender: 'user',
      text: userText,
      time: new Date().toISOString()
    });
    const aiReply = generateAiSupportReply(userText);
    supportMessages.push({
      sender: 'ai',
      text: aiReply,
      time: new Date().toISOString()
    });
    saveSupportMessagesToSession();
    renderSupportChat();
  }

  async function submitHumanSupportTicket(e) {
    e.preventDefault();
    const phone = toEnglishDigits($('supportContactPhone')?.value || '').trim();
    const note = ($('supportExtraNote')?.value || '').trim();
    if (phone && !phoneOk(phone)) {
      return toast('أدخل رقم هاتف عراقي صحيح (11 رقماً يبدأ بـ 07) أو اتركه فارغاً.');
    }

    const ticketCode = 'SUP-' + Math.floor(10000 + Math.random() * 90000);
    const roleName = ui.role === 'worker' ? 'عامل' : 'زبون';
    const userName = (S.profile && S.profile.name) || (S.me && S.me.name) || 'مستخدم';
    const userGov = getEffectiveUserGov();
    const transcript = supportMessages
      .slice(-8)
      .map(m => `${m.sender === 'user' ? 'المستخدم' : 'المساعد'}: ${m.text}`)
      .join('\n');

    const fullSummary = [
      `تذكرة دعم فني: ${ticketCode}`,
      `الاسم: ${userName} (${roleName})`,
      `البريد: ${S.user ? S.user.email : 'غير مسجّل'}`,
      `الهاتف: ${phone || 'غير محدد'}`,
      `المحافظة: ${userGov}`,
      note ? `ملاحظة المستخدم: ${note}` : '',
      '--- ملخص المحادثة ---',
      transcript
    ].filter(Boolean).join('\n');

    lastSupportTicketSummary = fullSummary;

    await withLock('supportTicket', $('btnSubmitSupportTicket'), async () => {
      let savedInCloud = false;
      if (sb && S.user && navigator.onLine) {
        try {
          const { error } = await sb.from('support_tickets').insert({
            ticket_code: ticketCode,
            user_id: uid(),
            user_role: ui.role || 'customer',
            user_name: userName,
            phone: phone || null,
            gov: userGov,
            note: note || null,
            transcript
          });
          if (!error) savedInCloud = true;
        } catch (_) {}
      }

      try {
        const existing = JSON.parse(localStorage.getItem(SUPPORT_TICKETS_LOCAL_KEY) || '[]');
        existing.unshift({ ticketCode, createdAt: new Date().toISOString(), savedInCloud, summary: fullSummary });
        localStorage.setItem(SUPPORT_TICKETS_LOCAL_KEY, JSON.stringify(existing.slice(0, 20)));
      } catch (_) {}

      toggleHumanEscalationBox(false);
      if ($('supportExtraNote')) $('supportExtraNote').value = '';
      if ($('humanTicketRefText')) {
        $('humanTicketRefText').textContent = savedInCloud
          ? `✔ تم إرسال تذكرتك (${ticketCode}) إلى فريق الدعم البشري`
          : `✔ تم حفظ تذكرتك (${ticketCode}) — انسخها وأرسلها للدعم`;
      }
      show('humanTicketSuccessBox');
      supportMessages.push({
        sender: 'ai',
        text: `تم تحويل طلبك إلى **الدعم البشري** برقم التذكرة **${ticketCode}** 🎧\nسيتواصل معك فريقنا على الرقم ${phone || 'المسجّل في حسابك'} في أقرب وقت.`,
        time: new Date().toISOString()
      });
      saveSupportMessagesToSession();
      renderSupportChat();
      toast(`تم إنشاء تذكرة الدعم ${ticketCode} ✔`);
    });
  }

  function copyLastSupportTicket() {
    if (!lastSupportTicketSummary) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lastSupportTicketSummary)
        .then(() => toast('تم نسخ ملخص التذكرة للحافظة 📋'))
        .catch(() => toast('تعذر النسخ التلقائي.'));
    } else {
      toast('تم حفظ التذكرة في جهازك.');
    }
  }

  /* ------------------------------ عناصر الاختيار والتخصصات ------------------------------ */
  function populateSelects() {
    ['filterGov', 'profGov', 'wGov', 'oGov', 'editOGov'].forEach(id => {
      const el = $(id); if (!el) return;
      el.innerHTML = (id === 'filterGov' ? '<option value="">كل محافظات العراق (18 محافظة)</option>' : '') + GOVS.map(g => `<option value="${esc(g.name)}">${esc(g.name)}</option>`).join('');
    });
    ['oSpecialty', 'editOSpecialty'].forEach(id => { const el = $(id); if (!el) return; el.innerHTML = SPECS.map(s => `<option value="${esc(s.name)}">${s.icon} ${esc(s.name)}</option>`).join(''); });
    const box = $('wSpecialtiesCheckboxes');
    if (box) box.innerHTML = SPECS.map(s => `<label class="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-bold cursor-pointer min-w-0"><input type="checkbox" name="wSpec" value="${esc(s.name)}" class="accent-teal-700 w-4 h-4 shrink-0" /><span class="leading-snug">${s.icon} ${esc(s.name)}</span></label>`).join('');
  }

  function onFilterGovChange(govName) {
    if (govName) {
      savePreferredGov(govName);
      const g = govOf(govName);
      prewarmTilesAt(g.lat, g.lng, [13, 15]);
    }
    renderCategories();
  }

  function renderCategories() {
    const q = ($('searchSpecialty')?.value || '').trim(), g = $('filterGov')?.value || '', grid = $('categoriesGrid');
    if (!grid) return;
    const list = SPECS.filter(s => !q || s.name.includes(q));
    if ($('catCount')) $('catCount').textContent = list.length + ' تخصص';
    grid.innerHTML = list.map(s => {
      const n = Object.values(S.workers).filter(w => !w.suspended && w.is_available && w.specialties.includes(s.name) && (!g || w.gov === g)).length;
      return `<button type="button" onclick="openOrderModalBySpec('${esc(s.id)}')" class="bg-white hover:border-teal-600 border border-slate-200/90 rounded-2xl p-3.5 text-right shadow-sm transition flex flex-col justify-between gap-2 min-w-0">
        <div class="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center text-xl shrink-0">${s.icon}</div>
        <div class="min-w-0 w-full"><div class="font-extrabold text-xs sm:text-sm text-slate-900 leading-snug break-words">${esc(s.name)}</div>
        <div class="text-[11px] text-slate-500 mt-0.5 leading-snug">${n ? n + ' عامل متاح' : 'اطلب واستقبل العروض'}</div></div></button>`;
    }).join('');
  }

  /* ------------------------------ الخرائط السريعة وتحديد الموقع والتتبع المباشر ------------------------------ */
  function latLngToTileXY(lat, lng, z) {
    const n = Math.pow(2, z);
    const x = Math.floor(((lng + 180) / 360) * n);
    const rad = (lat * Math.PI) / 180;
    const y = Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n);
    return { x, y };
  }

  function prewarmTilesAt(lat, lng, zooms) {
    if (!navigator.onLine || !validCoords(lat, lng)) return;
    const key = `${lat.toFixed(2)}_${lng.toFixed(2)}_${zooms.join(',')}`;
    if (prewarmedCoords.has(key)) return;
    prewarmedCoords.add(key);

    const urls = [];
    zooms.forEach(z => {
      const center = latLngToTileXY(lat, lng, z);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const tx = center.x + dx;
          const ty = center.y + dy;
          urls.push(
            STREET_TILE_URL
              .replace('{z}', String(z))
              .replace('{y}', String(ty))
              .replace('{x}', String(tx))
          );
        }
      }
    });

    urls.forEach((url, idx) => {
      setTimeout(() => {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
      }, idx * 25);
    });
  }

  async function reverseGeocodeIraq(lat, lng) {
    if (!navigator.onLine || !validCoords(lat, lng)) return null;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4500);
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&accept-language=ar&zoom=16`;
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) return null;
      const data = await res.json();
      const addr = data && data.address ? data.address : {};
      const gov = resolveGovName(addr.state, addr.province, addr.county, addr.city) || nearestGov(lat, lng).name;
      const city = addr.city || addr.town || addr.village || addr.county || '';
      const hood = addr.suburb || addr.neighbourhood || addr.quarter || addr.road || '';
      const areaText = [city, hood].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' - ');
      return { gov, areaText };
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function detectNonBaghdadIPHint() {
    if (!navigator.onLine) return null;
    const fetchWithTimeout = async (url, parseFn) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 4000);
      try {
        const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        const parsed = parseFn(data);
        if (!parsed || !validCoords(parsed.lat, parsed.lng) || !isInsideIraq(parsed.lat, parsed.lng)) {
          throw new Error('Invalid');
        }
        return parsed;
      } finally {
        clearTimeout(timer);
      }
    };

    const providers = [
      () => fetchWithTimeout('https://get.geojs.io/v1/ip/geo.json', d => ({
        lat: Number(d.latitude), lng: Number(d.longitude), city: d.city || '', region: d.region || ''
      })),
      () => fetchWithTimeout('https://ipwho.is/', d => d.success === false ? null : ({
        lat: Number(d.latitude), lng: Number(d.longitude), city: d.city || '', region: d.region || ''
      }))
    ];

    for (const run of providers) {
      try {
        const hit = await run();
        if (!hit) continue;
        const gov = resolveGovName(hit.region, hit.city) || nearestGov(hit.lat, hit.lng).name;
        if (gov === 'بغداد') return null;
        nonBaghdadIpLocation = { lat: hit.lat, lng: hit.lng, gov, city: hit.city };
        return nonBaghdadIpLocation;
      } catch (_) {}
    }
    return null;
  }

  async function syncAutoDetectedGovToProfile(govName) {
    if (!sb || !S.user || !govName) return;
    if (S.profile && S.profile.gov && S.profile.gov !== 'بغداد') return;
    try {
      await sb.from('profiles').update({ gov: govName }).eq('id', uid());
      if (S.profile) S.profile.gov = govName;
    } catch (_) {}
  }

  function balyPinIcon() {
    return L.divIcon({
      className: '',
      html: '<div class="baly-pin-wrap"><div class="baly-pin-pulse"></div><div class="baly-pin-core"></div></div>',
      iconSize: [38, 38],
      iconAnchor: [19, 19]
    });
  }

  function workerLiveIcon() {
    return L.divIcon({
      className: '',
      html: '<div class="worker-live-wrap"><div class="worker-live-pulse"></div><div class="worker-live-core"></div></div>',
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });
  }

  function workerTrackerPinIcon() {
    return L.divIcon({
      className: '',
      html: '<div class="worker-tracker-pin"><div class="worker-tracker-pulse"></div><div class="worker-tracker-core">👷</div></div>',
      iconSize: [44, 44],
      iconAnchor: [22, 22]
    });
  }

  function createOfflineIraqLayer() {
    const OfflineLayer = L.GridLayer.extend({
      createTile: function (coords) {
        const tile = document.createElement('canvas');
        const size = this.getTileSize();
        tile.width = size.x;
        tile.height = size.y;
        const ctx = tile.getContext('2d');
        const n = Math.pow(2, coords.z);
        const west = (coords.x / n) * 360 - 180;
        const east = ((coords.x + 1) / n) * 360 - 180;
        const north = Math.atan(Math.sinh(Math.PI * (1 - (2 * coords.y) / n))) * (180 / Math.PI);
        const south = Math.atan(Math.sinh(Math.PI * (1 - (2 * (coords.y + 1)) / n))) * (180 / Math.PI);

        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(0, 0, size.x, size.y);

        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        for (let i = 0; i <= size.x; i += 64) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size.y); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size.x, i); ctx.stroke();
        }
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, 128); ctx.lineTo(size.x, 128); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(128, 0); ctx.lineTo(128, size.y); ctx.stroke();

        OFFLINE_PLACES.forEach(p => {
          if (p.lng < west - 0.8 || p.lng > east + 0.8 || p.lat < south - 0.8 || p.lat > north + 0.8) return;
          if (!p.major && coords.z < 10) return;
          const px = ((p.lng - west) / (east - west)) * size.x;
          const py = ((north - p.lat) / (north - south)) * size.y;

          ctx.fillStyle = p.major ? '#0f766e' : '#64748b';
          ctx.beginPath();
          ctx.arc(px, py, p.major ? 5 : 3.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(px, py, p.major ? 2 : 1.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = p.major ? 'bold 12px Cairo, sans-serif' : '600 11px Cairo, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#0f172a';
          ctx.fillText(p.name, px, py - 9);
        });

        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${north.toFixed(2)}°, ${west.toFixed(2)}°`, 8, size.y - 8);
        return tile;
      }
    });
    return new OfflineLayer({ maxZoom: 19 });
  }

  function updateMapBadges() {
    const pairs = [
      [$('mapLayerBadge'), $('mapLayerToggleBtn')],
      [$('inAppMapBadge'), $('inAppMapToggleLayerBtn')]
    ];
    pairs.forEach(([badge, btn]) => {
      if (!badge) return;
      if (ui.offlineMap) {
        badge.textContent = '📴 خريطة بدون نت (GPS يعمل)';
        badge.className = 'text-[10px] font-extrabold bg-amber-100 text-amber-900 px-2.5 py-1 rounded-full shrink-0';
        if (btn) btn.textContent = '🌐 محاولة الاتصال';
      } else if (ui.sat) {
        badge.textContent = '🛰️ تصوير فضائي مباشر';
        badge.className = 'text-[10px] font-extrabold bg-slate-800 text-white px-2.5 py-1 rounded-full shrink-0';
        if (btn) btn.textContent = '🗺️ خريطة الشوارع';
      } else {
        badge.textContent = '🗺️ خريطة الشوارع السريعة';
        badge.className = 'text-[10px] font-extrabold bg-teal-100 text-teal-900 px-2.5 py-1 rounded-full shrink-0';
        if (btn) btn.textContent = '🛰️ ستلايت / شوارع';
      }
    });
  }

  function buildTileLayer() {
    if (ui.offlineMap || !navigator.onLine) {
      ui.offlineMap = true;
      updateMapBadges();
      return createOfflineIraqLayer();
    }
    updateMapBadges();
    const opts = {
      maxZoom: 19,
      maxNativeZoom: 18,
      detectRetina: false,
      keepBuffer: 4,
      updateWhenIdle: false,
      updateWhenZooming: false
    };
    const layer = L.tileLayer(ui.sat ? SAT_TILE_URL : STREET_TILE_URL, opts);

    layer.on('tileerror', () => {
      tileErrorCount++;
      if (!navigator.onLine || tileErrorCount >= 6) {
        tileErrorCount = 0;
        switchToOfflineMap(true);
      }
    });
    layer.on('tileload', () => { tileErrorCount = 0; });
    return layer;
  }

  function switchToOfflineMap(isOffline) {
    ui.offlineMap = isOffline;
    if (pickerMap && window.L) {
      if (pickerTiles) pickerMap.removeLayer(pickerTiles);
      pickerTiles = buildTileLayer().addTo(pickerMap);
    }
    if (inAppMap && window.L) {
      if (inAppTiles) inAppMap.removeLayer(inAppTiles);
      inAppTiles = buildTileLayer().addTo(inAppMap);
    }
    updateMapBadges();
  }

  function stopPickerWatch() {
    if (pickerWatchId != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(pickerWatchId);
      pickerWatchId = null;
    }
  }

  function setCustomerPickedLocation(lat, lng, centerMap, label, isManual) {
    if (!validCoords(lat, lng)) return;
    if (isManual) {
      userManuallyPicked = true;
      gpsRequestToken++;
      stopPickerWatch();
      const matchedGov = nearestGov(lat, lng);
      if ($('oGov') && matchedGov) $('oGov').value = matchedGov.name;
      saveVerifiedDeviceLocation(lat, lng, 'manual', matchedGov ? matchedGov.name : '', '');
      if (matchedGov) syncAutoDetectedGovToProfile(matchedGov.name);
      reverseGeocodeIraq(lat, lng).then(geo => {
        if (!geo) return;
        if ($('oGov') && geo.gov) $('oGov').value = geo.gov;
        if ($('oArea') && !$('oArea').value.trim() && geo.areaText) $('oArea').value = geo.areaText;
        saveVerifiedDeviceLocation(lat, lng, 'manual', geo.gov, geo.areaText);
      });
    }
    ui.pick = { lat: Number(lat), lng: Number(lng) };
    if (pickerMarker) pickerMarker.setLatLng([ui.pick.lat, ui.pick.lng]);
    if (pickerMap && centerMap) {
      pickerMap.invalidateSize(false);
      pickerMap.setView([ui.pick.lat, ui.pick.lng], Math.max(pickerMap.getZoom() || 15, 15), { animate: false });
    }
    const prefix = label || 'موقعك المحدد';
    if ($('orderPinStatus')) {
      $('orderPinStatus').textContent = `${prefix} (${ui.pick.lat.toFixed(5)}, ${ui.pick.lng.toFixed(5)})`;
    }
  }

  function initPicker(lat, lng, initialLabel) {
    if (!window.L) {
      if ($('orderPinStatus')) $('orderPinStatus').textContent = 'تعذر تحميل الخريطة — سيُستخدم مركز المحافظة.';
      return;
    }
    ui.offlineMap = !navigator.onLine;
    if (!pickerMap) {
      pickerMap = L.map('orderPickerMap', { zoomControl: true, attributionControl: false, fadeAnimation: false }).setView([lat, lng], 15);
      pickerTiles = buildTileLayer().addTo(pickerMap);
      pickerMarker = L.marker([lat, lng], { draggable: true, icon: balyPinIcon() }).addTo(pickerMap);

      pickerMarker.on('dragend', () => {
        const p = pickerMarker.getLatLng();
        setCustomerPickedLocation(p.lat, p.lng, false, '📌 تم تثبيت الدبوس يدوياً', true);
      });
      pickerMap.on('click', e => {
        setCustomerPickedLocation(e.latlng.lat, e.latlng.lng, false, '📌 تم تحديد الموقع على الخريطة', true);
      });

      if (window.ResizeObserver && $('orderPickerMap')) {
        new ResizeObserver(() => {
          if (pickerMap && !$('orderModal')?.classList.contains('hidden')) {
            pickerMap.invalidateSize(false);
          }
        }).observe($('orderPickerMap'));
      }
    } else {
      switchToOfflineMap(!navigator.onLine);
    }

    setCustomerPickedLocation(lat, lng, true, initialLabel || 'موقعك المحدد', false);

    const syncSize = () => {
      if (!pickerMap || !ui.pick) return;
      pickerMap.invalidateSize(false);
      pickerMap.setView([ui.pick.lat, ui.pick.lng], 15, { animate: false });
    };
    requestAnimationFrame(syncSize);
    setTimeout(syncSize, 130);
  }

  function toggleExpandPickerMap() {
    ui.pickerExpanded = !ui.pickerExpanded;
    const mapEl = $('orderPickerMap');
    const btn = $('expandPickerMapBtn');
    if (mapEl) mapEl.classList.toggle('map-expanded', ui.pickerExpanded);
    if (btn) btn.textContent = ui.pickerExpanded ? '✓ تصغير الخريطة' : '⛶ تكبير الخريطة';
    if (pickerMap) {
      setTimeout(() => {
        pickerMap.invalidateSize(false);
        if (ui.pick) pickerMap.setView([ui.pick.lat, ui.pick.lng], pickerMap.getZoom(), { animate: false });
      }, 210);
    }
  }

  function toggleOrderMapLayer() {
    if (ui.offlineMap) {
      if (!navigator.onLine) return toast('أنت بدون إنترنت حالياً — الخريطة تعمل بوضع بدون نت.');
      ui.offlineMap = false;
    } else {
      ui.sat = !ui.sat;
    }
    if (pickerMap && window.L) {
      if (pickerTiles) pickerMap.removeLayer(pickerTiles);
      pickerTiles = buildTileLayer().addTo(pickerMap);
    }
  }

  function locateCustomerGPS(silent) {
    if (!silent) {
      userManuallyPicked = false;
      toast('جاري تحديد موقعك الدقيق من GPS الجهاز...');
      if ($('orderPinStatus')) $('orderPinStatus').textContent = '⏳ جاري التقاط موقعك الدقيق عبر GPS و Wi-Fi...';
    }

    if (!navigator.geolocation) {
      if ($('orderPinStatus')) {
        $('orderPinStatus').textContent = '⚠️ المتصفح لا يدعم GPS — اختر محافظتك من القائمة أعلاه واسحب الدبوس لمكانك.';
      }
      if (!silent) toast('اختر محافظتك من القائمة أعلاه واسحب الدبوس لمكانك.');
      return;
    }

    const token = ++gpsRequestToken;
    let bestAccuracy = Infinity;
    let gotAnyFix = false;

    const handlePositionFix = async (pos) => {
      if (token !== gpsRequestToken || $('orderModal')?.classList.contains('hidden')) return;
      if (silent && userManuallyPicked) return;

      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      if (!validCoords(lat, lng)) return;

      const acc = Math.round(pos.coords.accuracy || 999);
      if (gotAnyFix && acc > bestAccuracy + 50) return;
      bestAccuracy = Math.min(bestAccuracy, acc);
      gotAnyFix = true;

      const quickGov = nearestGov(lat, lng).name;
      if ($('oGov')) $('oGov').value = quickGov;
      saveVerifiedDeviceLocation(lat, lng, 'gps', quickGov, $('oArea')?.value?.trim() || '');
      syncAutoDetectedGovToProfile(quickGov);

      setCustomerPickedLocation(lat, lng, true, `🛰️ موقعك الدقيق (${quickGov} — دقة ${acc}م) ✔`, false);
      if (!silent) toast(`تم تحديد موقعك في ${quickGov} بدقة ${acc} متر ✔`);

      if (acc <= 80) stopPickerWatch();

      const geo = await reverseGeocodeIraq(lat, lng);
      if (token !== gpsRequestToken || $('orderModal')?.classList.contains('hidden')) return;
      if (geo) {
        if ($('oGov') && geo.gov) $('oGov').value = geo.gov;
        if ($('oArea') && !$('oArea').value.trim() && geo.areaText) {
          $('oArea').value = geo.areaText;
        }
        saveVerifiedDeviceLocation(lat, lng, 'gps', geo.gov || quickGov, geo.areaText);
        if ($('orderPinStatus')) {
          const areaNote = geo.areaText ? ` — ${geo.areaText}` : '';
          $('orderPinStatus').textContent = `🛰️ موقعك الدقيق: ${geo.gov || quickGov}${areaNote} (دقة ${acc}م) ✔`;
        }
      }
    };

    const handlePositionError = (err) => {
      if (token !== gpsRequestToken || $('orderModal')?.classList.contains('hidden') || gotAnyFix) return;
      const currentGov = $('oGov')?.value || getEffectiveUserGov();
      if (err && err.code === 1) {
        if ($('orderPinStatus')) {
          $('orderPinStatus').textContent = `⚠️ إذن الموقع (GPS) مغلق — فعّل الموقع من إعدادات الجهاز أو اسحب الدبوس في (${currentGov}).`;
        }
        if (!silent) {
          toast('إذن الموقع مغلق: فعّل Location من إعدادات الجهاز ثم أعد المحاولة.');
        }
      } else {
        if ($('orderPinStatus')) {
          $('orderPinStatus').textContent = `📍 تعذر التقاط إشارة GPS حالياً — اسحب الدبوس يدوياً في (${currentGov}) أو اضغط «تحديد موقعي الدقيق» مجدداً.`;
        }
        if (!silent) {
          toast('تأكد من تفعيل خدمة الموقع (GPS) في جهازك أو اسحب الدبوس يدوياً.');
        }
      }
    };

    stopPickerWatch();

    navigator.geolocation.getCurrentPosition(
      handlePositionFix,
      () => {},
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
    );

    navigator.geolocation.getCurrentPosition(
      handlePositionFix,
      handlePositionError,
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );

    pickerWatchId = navigator.geolocation.watchPosition(
      handlePositionFix,
      () => {},
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  /* ------------------------------ نظام التتبع المباشر لحركة العامل (Live Worker Tracking) ------------------------------ */
  function saveLocalLiveLocation(orderId, payload) {
    try {
      const raw = localStorage.getItem(LIVE_TRACK_LOCAL_KEY);
      const map = raw ? JSON.parse(raw) : {};
      map[orderId] = payload;
      localStorage.setItem(LIVE_TRACK_LOCAL_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function readLocalLiveLocation(orderId) {
    try {
      const raw = localStorage.getItem(LIVE_TRACK_LOCAL_KEY);
      const map = raw ? JSON.parse(raw) : {};
      return map[orderId] || null;
    } catch (_) {
      return null;
    }
  }

  async function publishWorkerLivePosition(orderId, lat, lng, accuracy) {
    if (!orderId || !S.me || !validCoords(lat, lng)) return;
    const nowIso = new Date().toISOString();
    const payload = {
      order_id: orderId,
      worker_id: S.me.id,
      worker_name: S.me.name,
      lat: Number(lat),
      lng: Number(lng),
      accuracy: Math.round(Number(accuracy) || 20),
      updated_at: nowIso
    };

    saveVerifiedDeviceLocation(lat, lng, 'gps', '', '');
    saveLocalLiveLocation(orderId, payload);

    if (workerBroadcastChan) {
      try {
        workerBroadcastChan.send({
          type: 'broadcast',
          event: 'worker_location',
          payload
        });
      } catch (_) {}
    }

    if (sb && S.user && navigator.onLine) {
      try {
        await sb.from('worker_live_locations').upsert({
          order_id: orderId,
          worker_id: S.me.id,
          lat: payload.lat,
          lng: payload.lng,
          accuracy: payload.accuracy,
          updated_at: nowIso
        }, { onConflict: 'order_id' });
      } catch (_) {}
    }
  }

  function toggleWorkerLiveBroadcast(orderId) {
    const cleanOid = safeId(orderId);
    if (!cleanOid || !requireWorker()) return;
    if (ui.broadcastOrderId === cleanOid) {
      stopWorkerLiveBroadcast(false);
    } else {
      startWorkerLiveBroadcast(cleanOid, false);
    }
  }

  function startWorkerLiveBroadcast(orderId, silent) {
    const cleanOid = safeId(orderId);
    if (!cleanOid || !S.me) return;
    if (!navigator.geolocation) {
      if (!silent) toast('متصفحك لا يدعم GPS لمشاركة الموقع المباشر.');
      return;
    }

    if (ui.broadcastOrderId && ui.broadcastOrderId !== cleanOid) {
      stopWorkerLiveBroadcast(true);
    }

    ui.broadcastOrderId = cleanOid;
    lastBroadcastSentAt = 0;

    if (sb && S.user && !workerBroadcastChan) {
      workerBroadcastChan = sb.channel('live-track-' + cleanOid)
        .on('broadcast', { event: 'ping_worker_location' }, () => {
          if (verifiedDeviceLocation && validCoords(verifiedDeviceLocation.lat, verifiedDeviceLocation.lng)) {
            publishWorkerLivePosition(cleanOid, verifiedDeviceLocation.lat, verifiedDeviceLocation.lng, 15);
          }
          navigator.geolocation.getCurrentPosition(
            p => publishWorkerLivePosition(cleanOid, p.coords.latitude, p.coords.longitude, p.coords.accuracy),
            () => {},
            { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
          );
        })
        .subscribe();
    }

    if (verifiedDeviceLocation && validCoords(verifiedDeviceLocation.lat, verifiedDeviceLocation.lng)) {
      publishWorkerLivePosition(cleanOid, verifiedDeviceLocation.lat, verifiedDeviceLocation.lng, 25);
    }

    if (workerBroadcastWatchId != null) {
      navigator.geolocation.clearWatch(workerBroadcastWatchId);
    }

    workerBroadcastWatchId = navigator.geolocation.watchPosition(
      pos => {
        const now = Date.now();
        if (now - lastBroadcastSentAt < 2500) return;
        lastBroadcastSentAt = now;
        publishWorkerLivePosition(cleanOid, pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
      },
      err => {
        if (!silent) {
          if (err && err.code === 1) toast('فعّل إذن الموقع (GPS) لمشاركة موقعك المباشر مع الزبون.');
          else toast('تعذر التقاط إشارة GPS حالياً — سيتم إعادة المحاولة تلقائياً.');
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );

    if (!silent) toast('تم تفعيل البث المباشر لموقعك مع الزبون 📡');
    renderWorkerJobs();
  }

  function stopWorkerLiveBroadcast(silent) {
    if (workerBroadcastWatchId != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(workerBroadcastWatchId);
      workerBroadcastWatchId = null;
    }
    if (workerBroadcastChan && sb) {
      sb.removeChannel(workerBroadcastChan);
      workerBroadcastChan = null;
    }
    ui.broadcastOrderId = null;
    if (!silent) toast('تم إيقاف البث المباشر للموقع.');
    renderWorkerJobs();
  }

  function formatRelativeSeconds(isoTime) {
    if (!isoTime) return '';
    const diffSec = Math.max(0, Math.round((Date.now() - new Date(isoTime).getTime()) / 1000));
    if (diffSec < 10) return 'الآن';
    if (diffSec < 60) return `منذ ${diffSec} ثانية`;
    const mins = Math.floor(diffSec / 60);
    return `منذ ${mins} دقيقة`;
  }

  function estimateEtaArabic(meters) {
    if (meters <= 70) return 'وصل إلى موقعك 📍';
    const mins = Math.max(1, Math.round(meters / 500)); // ~30 كم/ساعة داخل المدن
    return `⏱️ ~${mins} دقيقة`;
  }

  function updateLiveTrackingOverlay() {
    if (ui.inAppMode !== 'track_worker' || !ui.inAppTarget) return;
    const statusEl = $('liveTrackingStatusText');
    const etaEl = $('liveTrackingEtaBadge');
    const dotEl = $('liveTrackingPulseDot');
    const distEl = $('inAppMapDistance');

    if (!ui.trackedWorkerPos || !validCoords(ui.trackedWorkerPos.lat, ui.trackedWorkerPos.lng)) {
      if (statusEl) statusEl.textContent = '⏳ بانتظار إشارة GPS المباشرة من العامل...';
      if (etaEl) etaEl.textContent = '⏱️ جاري الحساب...';
      return;
    }

    const wPos = ui.trackedWorkerPos;
    const meters = calcDistanceMeters(wPos.lat, wPos.lng, ui.inAppTarget.lat, ui.inAppTarget.lng);
    const distLabel = meters >= 1000 ? `${(meters / 1000).toFixed(2)} كم` : `${Math.round(meters)} متر`;
    const relTime = formatRelativeSeconds(wPos.updated_at);

    if (distEl) distEl.textContent = `📏 المسافة بين العامل ومنزلك: ${distLabel}`;
    if (etaEl) etaEl.textContent = estimateEtaArabic(meters);
    if (statusEl) {
      statusEl.textContent = `👷 ${wPos.worker_name || 'العامل'} يتحرك الآن • آخر تحديث: ${relTime}`;
    }
    if (dotEl) {
      dotEl.className = 'w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping shrink-0';
    }
  }

  function applyTrackedWorkerPosition(payload, shouldFit) {
    if (!payload || !validCoords(payload.lat, payload.lng) || !inAppMap || !ui.inAppTarget) return;
    ui.trackedWorkerPos = {
      lat: Number(payload.lat),
      lng: Number(payload.lng),
      worker_name: payload.worker_name || 'العامل',
      updated_at: payload.updated_at || new Date().toISOString()
    };

    if (!inAppTrackedWorkerMarker) {
      inAppTrackedWorkerMarker = L.marker([ui.trackedWorkerPos.lat, ui.trackedWorkerPos.lng], {
        icon: workerTrackerPinIcon()
      }).addTo(inAppMap);
    } else {
      inAppTrackedWorkerMarker.setLatLng([ui.trackedWorkerPos.lat, ui.trackedWorkerPos.lng]);
    }

    const lineCoords = [
      [ui.trackedWorkerPos.lat, ui.trackedWorkerPos.lng],
      [ui.inAppTarget.lat, ui.inAppTarget.lng]
    ];
    if (!inAppRouteLine) {
      inAppRouteLine = L.polyline(lineCoords, { color: '#f59e0b', weight: 4.5, dashArray: '8, 8' }).addTo(inAppMap);
    } else {
      inAppRouteLine.setLatLngs(lineCoords);
    }

    updateLiveTrackingOverlay();

    if (shouldFit) {
      inAppMap.fitBounds(L.latLngBounds(lineCoords), { padding: [60, 60], maxZoom: 16, animate: false });
    }
  }

  async function fetchLatestWorkerLocationForOrder(orderId, shouldFit) {
    if (!orderId || ui.inAppMode !== 'track_worker') return;
    let best = readLocalLiveLocation(orderId);

    if (sb && S.user && navigator.onLine) {
      try {
        const { data, error } = await sb
          .from('worker_live_locations')
          .select('*')
          .eq('order_id', orderId)
          .maybeSingle();
        if (!error && data && validCoords(data.lat, data.lng)) {
          if (!best || new Date(data.updated_at || 0) >= new Date(best.updated_at || 0)) {
            const w = S.workers[data.worker_id];
            best = { ...data, worker_name: w ? w.name : 'العامل' };
          }
        }
      } catch (_) {}
    }

    if (best && validCoords(best.lat, best.lng)) {
      applyTrackedWorkerPosition(best, shouldFit);
    }
  }

  function requestWorkerLocationPing() {
    if (!ui.inAppOrderId) return;
    toast('تم إرسال طلب تحديث فوري لموقع العامل 📡');
    if (customerTrackChan) {
      try {
        customerTrackChan.send({
          type: 'broadcast',
          event: 'ping_worker_location',
          payload: { order_id: ui.inAppOrderId, ts: Date.now() }
        });
      } catch (_) {}
    }
    fetchLatestWorkerLocationForOrder(ui.inAppOrderId, true);
  }

  function openLiveTrackOrder(orderId) {
    const id = safeId(orderId);
    const o = S.orders.find(x => x.id === id);
    if (!o) return toast('الطلب غير موجود.');
    const pv = S.priv[id];
    const hasPriv = pv && validCoords(pv.lat, pv.lng);
    const hasOrderCoords = validCoords(o.lat, o.lng);
    if (!hasPriv && !hasOrderCoords) return toast('إحداثيات موقع الطلب غير متوفرة.');

    const lat = Number(hasPriv ? pv.lat : o.lat);
    const lng = Number(hasPriv ? pv.lng : o.lng);
    const w = S.workers[o.assigned_worker_id];
    const workerName = w ? w.name : 'العامل';

    openInAppMapModal(lat, lng, `تتبع: ${workerName}`, `${o.specialty} • ${o.gov} - ${o.area}`, {
      mode: 'track_worker',
      orderId: id,
      workerName
    });
  }

  function openInAppMapByOrder(orderId) {
    const id = safeId(orderId);
    const o = S.orders.find(x => x.id === id);
    if (!o) return toast('الطلب غير موجود.');
    const pv = S.priv[id];
    const hasPriv = pv && validCoords(pv.lat, pv.lng);
    const hasOrderCoords = validCoords(o.lat, o.lng);
    if (!hasPriv && !hasOrderCoords) return toast('إحداثيات الموقع غير متوفرة لهذا الطلب.');

    const lat = Number(hasPriv ? pv.lat : o.lat);
    const lng = Number(hasPriv ? pv.lng : o.lng);
    const title = hasPriv && pv.customer_name ? pv.customer_name : o.specialty;
    const subtitle = `${o.gov} - ${o.area}`;

    if (S.me && o.assigned_worker_id === S.me.id && ['assigned', 'in_progress'].includes(o.status)) {
      startWorkerLiveBroadcast(id, true);
    }

    openInAppMapModal(lat, lng, title, subtitle, { mode: 'static', orderId: id });
  }

  function updateInAppMyPosition(myLat, myLng, shouldFit) {
    if (!ui.inAppTarget || !inAppMap || !validCoords(myLat, myLng)) return;
    saveVerifiedDeviceLocation(myLat, myLng, 'gps', '', '');
    ui.inAppMyPos = { lat: myLat, lng: myLng };

    if (!inAppMyMarker) {
      inAppMyMarker = L.marker([myLat, myLng], { icon: workerLiveIcon() }).addTo(inAppMap);
    } else {
      inAppMyMarker.setLatLng([myLat, myLng]);
    }

    if (ui.inAppMode !== 'track_worker') {
      const lineCoords = [[myLat, myLng], [ui.inAppTarget.lat, ui.inAppTarget.lng]];
      if (!inAppRouteLine) {
        inAppRouteLine = L.polyline(lineCoords, { color: '#0f766e', weight: 4, dashArray: '8, 8' }).addTo(inAppMap);
      } else {
        inAppRouteLine.setLatLngs(lineCoords);
      }

      const meters = calcDistanceMeters(myLat, myLng, ui.inAppTarget.lat, ui.inAppTarget.lng);
      const distLabel = meters >= 1000 ? `${(meters / 1000).toFixed(2)} كم` : `${Math.round(meters)} متر`;
      if ($('inAppMapDistance')) $('inAppMapDistance').textContent = `📏 المسافة المباشرة: ${distLabel}`;

      if (shouldFit) {
        inAppMap.fitBounds(L.latLngBounds(lineCoords), { padding: [55, 55], maxZoom: 16, animate: false });
      }
    }
  }

  function cleanupCustomerTrackingSession() {
    if (customerTrackPollTimer) {
      clearInterval(customerTrackPollTimer);
      customerTrackPollTimer = null;
    }
    if (customerTrackAgeTimer) {
      clearInterval(customerTrackAgeTimer);
      customerTrackAgeTimer = null;
    }
    if (customerTrackChan && sb) {
      sb.removeChannel(customerTrackChan);
      customerTrackChan = null;
    }
  }

  function openInAppMapModal(lat, lng, title, subtitle, opts) {
    if (!window.L) return toast('تعذر تحميل الخريطة حالياً.');
    if (!validCoords(lat, lng)) return toast('إحداثيات الموقع غير صالحة.');
    const mode = (opts && opts.mode) || 'static';
    const orderId = (opts && opts.orderId) || null;

    cleanupCustomerTrackingSession();
    ui.inAppMode = mode;
    ui.inAppOrderId = orderId;
    ui.inAppTarget = { lat: Number(lat), lng: Number(lng) };
    ui.inAppMyPos = null;
    ui.trackedWorkerPos = null;
    ui.offlineMap = !navigator.onLine;

    const isTrack = mode === 'track_worker';
    $('inAppMapTitle').textContent = isTrack ? ('🛰️ ' + (title || 'تتبع العامل مباشرة')) : ('🗺️ موقع الطلب: ' + (title || 'الزبون'));
    $('inAppMapSub').textContent = subtitle || `${ui.inAppTarget.lat.toFixed(5)}, ${ui.inAppTarget.lng.toFixed(5)}`;
    $('inAppMapDistance').textContent = isTrack ? '⏳ جاري تحديد المسافة عن العامل...' : '📍 موقع الطلب محدّد على الخريطة';

    if ($('inAppLiveTrackingBar')) $('inAppLiveTrackingBar').classList.toggle('hidden', !isTrack);
    if ($('btnFocusTrackedWorker')) $('btnFocusTrackedWorker').classList.toggle('hidden', !isTrack);
    if ($('inAppMapLegend')) {
      $('inAppMapLegend').innerHTML = isTrack
        ? '<span>🟢 موقع منزلك • 👷 موقع العامل المباشر</span><span>تتبع حي لحظة بلحظة</span>'
        : '<span>🟢 دبوس موقع الزبون • 🔵 نقطتك المباشرة</span><span>الخريطة مفتوحة داخل التطبيق</span>';
    }

    show('inAppMapModal');

    if (!inAppMap) {
      inAppMap = L.map('inAppMapCanvas', { zoomControl: true, attributionControl: false, fadeAnimation: false }).setView([ui.inAppTarget.lat, ui.inAppTarget.lng], 15);
      inAppTiles = buildTileLayer().addTo(inAppMap);
      inAppTargetMarker = L.marker([ui.inAppTarget.lat, ui.inAppTarget.lng], { icon: balyPinIcon() }).addTo(inAppMap);

      if (window.ResizeObserver && $('inAppMapCanvas')) {
        new ResizeObserver(() => {
          if (inAppMap && !$('inAppMapModal')?.classList.contains('hidden')) {
            inAppMap.invalidateSize(false);
          }
        }).observe($('inAppMapCanvas'));
      }
    } else {
      if (inAppTiles) inAppMap.removeLayer(inAppTiles);
      inAppTiles = buildTileLayer().addTo(inAppMap);
      inAppTargetMarker.setLatLng([ui.inAppTarget.lat, ui.inAppTarget.lng]);
      if (inAppMyMarker) { inAppMap.removeLayer(inAppMyMarker); inAppMyMarker = null; }
      if (inAppTrackedWorkerMarker) { inAppMap.removeLayer(inAppTrackedWorkerMarker); inAppTrackedWorkerMarker = null; }
      if (inAppRouteLine) { inAppMap.removeLayer(inAppRouteLine); inAppRouteLine = null; }
      inAppMap.setView([ui.inAppTarget.lat, ui.inAppTarget.lng], 15, { animate: false });
    }

    const syncInAppSize = () => {
      if (!inAppMap || !ui.inAppTarget) return;
      inAppMap.invalidateSize(false);
      if (!ui.inAppMyPos && !ui.trackedWorkerPos) {
        inAppMap.setView([ui.inAppTarget.lat, ui.inAppTarget.lng], 15, { animate: false });
      }
    };
    requestAnimationFrame(syncInAppSize);
    setTimeout(syncInAppSize, 130);

    if (isTrack && orderId) {
      if ($('liveTrackingStatusText')) {
        $('liveTrackingStatusText').textContent = `⏳ بانتظار إشارة GPS المباشرة من ${(opts && opts.workerName) || 'العامل'}...`;
      }
      if ($('liveTrackingEtaBadge')) {
        $('liveTrackingEtaBadge').textContent = '⏱️ --';
      }

      if (sb && S.user) {
        customerTrackChan = sb.channel('live-track-' + orderId)
          .on('broadcast', { event: 'worker_location' }, msg => {
            if (msg && msg.payload) {
              applyTrackedWorkerPosition(msg.payload, !ui.trackedWorkerPos);
            }
          })
          .subscribe(status => {
            if (status === 'SUBSCRIBED') {
              try {
                customerTrackChan.send({
                  type: 'broadcast',
                  event: 'ping_worker_location',
                  payload: { order_id: orderId, ts: Date.now() }
                });
              } catch (_) {}
            }
          });
      }

      fetchLatestWorkerLocationForOrder(orderId, true);
      customerTrackPollTimer = setInterval(() => fetchLatestWorkerLocationForOrder(orderId, false), 4000);
      customerTrackAgeTimer = setInterval(updateLiveTrackingOverlay, 1000);
      return;
    }

    if (verifiedDeviceLocation && validCoords(verifiedDeviceLocation.lat, verifiedDeviceLocation.lng)) {
      updateInAppMyPosition(verifiedDeviceLocation.lat, verifiedDeviceLocation.lng, true);
    }

    if (navigator.geolocation) {
      if (inAppWatchId != null) navigator.geolocation.clearWatch(inAppWatchId);
      inAppWatchId = navigator.geolocation.watchPosition(
        pos => updateInAppMyPosition(pos.coords.latitude, pos.coords.longitude, !ui.inAppMyPos),
        () => {},
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 5000 }
      );
    }
  }

  function closeInAppMapModal() {
    cleanupCustomerTrackingSession();
    if (inAppWatchId != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(inAppWatchId);
      inAppWatchId = null;
    }
    ui.inAppTarget = null;
    ui.inAppOrderId = null;
    ui.inAppMode = 'static';
    ui.trackedWorkerPos = null;
    hide('inAppMapModal');
  }

  function focusTrackedWorker() {
    if (inAppMap && ui.trackedWorkerPos && validCoords(ui.trackedWorkerPos.lat, ui.trackedWorkerPos.lng)) {
      inAppMap.invalidateSize(false);
      inAppMap.setView([ui.trackedWorkerPos.lat, ui.trackedWorkerPos.lng], 16, { animate: false });
    } else {
      toast('بانتظار وصول إحداثيات العامل المباشرة...');
      requestWorkerLocationPing();
    }
  }

  function focusInAppTarget() {
    if (inAppMap && ui.inAppTarget) {
      inAppMap.invalidateSize(false);
      inAppMap.setView([ui.inAppTarget.lat, ui.inAppTarget.lng], 16, { animate: false });
    }
  }

  function focusInAppMyLocation() {
    if (!inAppMap) return;
    if (ui.inAppMyPos) {
      inAppMap.invalidateSize(false);
      inAppMap.setView([ui.inAppMyPos.lat, ui.inAppMyPos.lng], 16, { animate: false });
    }
    if (!navigator.geolocation) {
      return toast('المتصفح لا يدعم GPS.');
    }
    toast('جاري التقاط موقعك الدقيق GPS...');
    navigator.geolocation.getCurrentPosition(
      pos => {
        updateInAppMyPosition(pos.coords.latitude, pos.coords.longitude, false);
        if (inAppMap && ui.inAppMyPos) {
          inAppMap.invalidateSize(false);
          inAppMap.setView([ui.inAppMyPos.lat, ui.inAppMyPos.lng], 16, { animate: false });
        }
        toast('تم تحديد موقعك الدقيق GPS ✔');
      },
      err => {
        if (err && err.code === 1) toast('إذن الموقع مغلق — فعّل Location من إعدادات الجهاز.');
        else toast('تعذر التقاط إشارة GPS حالياً.');
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }

  function toggleInAppMapLayer() {
    if (ui.offlineMap) {
      if (!navigator.onLine) return toast('أنت بدون إنترنت حالياً — الخريطة تعمل بوضع بدون نت.');
      ui.offlineMap = false;
    } else {
      ui.sat = !ui.sat;
    }
    if (inAppMap && window.L) {
      if (inAppTiles) inAppMap.removeLayer(inAppTiles);
      inAppTiles = buildTileLayer().addTo(inAppMap);
    }
  }

  function openOrderModalBySpec(specId) {
    const found = specById(specId);
    openOrderModal(found ? found.name : '');
  }

  function openOrderModal(sp) {
    if (!requireLogin()) return;
    userManuallyPicked = false;
    const p = S.profile || {};
    const filterGovVal = $('filterGov')?.value || '';
    const initial = resolveInitialOrderLocation(filterGovVal);

    $('oCustomer').value = p.name || '';
    $('oPhone').value = p.phone || '';
    $('oGov').value = initial.gov;
    if (sp) $('oSpecialty').value = sp;
    onOrderSpecialtyChange($('oSpecialty').value);
    $('oTime').value = toLocalInput(Date.now() + 3600000);
    $('oDetails').value = '';
    $('oArea').value = initial.area || '';
    ui.pickerExpanded = false;
    if ($('orderPickerMap')) $('orderPickerMap').classList.remove('map-expanded');
    if ($('expandPickerMapBtn')) $('expandPickerMapBtn').textContent = '⛶ تكبير الخريطة';
    show('orderModal');

    initPicker(initial.lat, initial.lng, initial.label);
    locateCustomerGPS(true);
  }

  const closeOrderModal = () => {
    gpsRequestToken++;
    stopPickerWatch();
    hide('orderModal');
  };

  function onOrderSpecialtyChange(v) { const s = spec(v); $('priceGuideHint').textContent = `السعر الاسترشادي: ${iqd(s.min)} – ${iqd(s.max)}`; }
  function onOrderGovChange(n) {
    savePreferredGov(n);
    const c = govOf(n);
    prewarmTilesAt(c.lat, c.lng, [15]);
    setCustomerPickedLocation(c.lat, c.lng, true, `🏛️ مركز ${n}`, true);
  }

  async function submitOrder(e) {
    e.preventDefault();
    if (!requireLogin()) return;
    if (!navigator.onLine) return toast('تم حفظ إحداثيات موقعك — يرجى الاتصال بالإنترنت لإرسال الطلب.');
    const phone = toEnglishDigits($('oPhone').value).trim();
    if (!phoneOk(phone)) return toast('أدخل رقم هاتف عراقي صحيح (11 رقماً يبدأ بـ 07).');
    const sched = new Date($('oTime').value);
    if (isNaN(sched.getTime())) return toast('اختر موعداً صحيحاً للطلب.');
    const g = $('oGov').value, c = (ui.pick && validCoords(ui.pick.lat, ui.pick.lng)) ? ui.pick : govOf(g);

    savePreferredGov(g);

    await withLock('submitOrder', $('oSubmitBtn'), async () => {
      const { error } = await sb.rpc('create_order', {
        p_name: $('oCustomer').value.trim(), p_phone: phone, p_specialty: $('oSpecialty').value, p_gov: g,
        p_area: $('oArea').value.trim(), p_time: sched.toISOString(), p_payment: $('oPaymentMethod').value,
        p_details: $('oDetails').value.trim(), p_lat: c.lat, p_lng: c.lng
      });
      if (error) return fail(error);
      syncAutoDetectedGovToProfile(g);
      closeOrderModal(); await loadAll(); switchTab('customer-orders'); toast(`تم نشر طلبك في ${g}! ستصلك عروض العمال قريباً.`);
    });
  }

  /* ------------------------------ تعديل وإلغاء الطلب ------------------------------ */
  function openEditOrderModal(id) {
    const cleanId = safeId(id);
    const o = S.orders.find(x => x.id === cleanId);
    if (!o || o.status !== 'open') return toast('لا يمكن تعديل الطلب بعد اختيار العامل.');
    ui.edit = cleanId;
    $('editOrderModalSub').textContent = '#' + cleanId.slice(-5);
    $('editOSpecialty').value = o.specialty; $('editOGov').value = o.gov; $('editOArea').value = o.area;
    $('editOTime').value = toLocalInput(o.scheduled_at); $('editOPaymentMethod').value = o.payment_method; $('editODetails').value = o.details;
    show('editOrderModal');
  }
  const closeEditOrderModal = () => { ui.edit = null; hide('editOrderModal'); };
  async function submitEditOrder(e) {
    e.preventDefault();
    if (!ui.edit) return;
    const sched = new Date($('editOTime').value);
    if (isNaN(sched.getTime())) return toast('اختر موعداً صحيحاً.');
    await withLock('editOrder', $('editOSubmitBtn'), async () => {
      const { error } = await sb.from('orders').update({
        specialty: $('editOSpecialty').value, gov: $('editOGov').value, area: $('editOArea').value.trim(),
        scheduled_at: sched.toISOString(), payment_method: $('editOPaymentMethod').value, details: $('editODetails').value.trim()
      }).eq('id', ui.edit);
      if (error) return fail(error);
      closeEditOrderModal(); await loadAll(); toast('تم حفظ التعديلات ✔');
    });
  }
  async function cancelCustomerOrder(id) {
    const cleanId = safeId(id);
    if (!cleanId) return;
    await withLock('cancel_' + cleanId, null, async () => {
      const { error } = await sb.rpc('cancel_order', { p_order: cleanId });
      if (error) return fail(error);
      await loadAll(); toast('تم إلغاء الطلب.');
    });
  }

  /* ------------------------------ تقييمات العامل السابقة ------------------------------ */
  async function openWorkerReviewsModal(workerId) {
    const cleanId = safeId(workerId);
    const w = S.workers[cleanId];
    if (!w) return;
    $('workerReviewsTitle').textContent = 'تقييمات: ' + w.name;
    $('workerReviewsSub').textContent = w.rating_count
      ? `متوسط التقييم ${(w.rating_sum / w.rating_count).toFixed(1)} من 5 (${w.rating_count} تقييم)`
      : 'عامل جديد بدون تقييمات سابقة';
    $('workerReviewsList').innerHTML = '<p class="text-center text-slate-400 py-6">جاري التحميل...</p>';
    show('workerReviewsModal');
    const { data, error } = await sb.rpc('get_worker_reviews', { p_worker: cleanId });
    if (error) { $('workerReviewsList').innerHTML = '<p class="text-center text-rose-600 py-4">تعذر تحميل التقييمات.</p>'; return; }
    if (!data || !data.length) {
      $('workerReviewsList').innerHTML = '<p class="text-center text-slate-500 py-6">لا توجد تعليقات مكتوبة بعد.</p>';
      return;
    }
    $('workerReviewsList').innerHTML = data.map(rv => {
      const starsCount = Math.max(1, Math.min(5, Math.round(Number(rv.rating) || 5)));
      return `<div class="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1">
        <div class="flex items-center justify-between gap-2">
          <span class="font-bold text-amber-600">${'⭐'.repeat(starsCount)}</span>
          <span class="text-[10px] text-slate-400">${esc(rv.specialty)} • ${dt(rv.created_at)}</span>
        </div>
        <p class="text-slate-700 leading-relaxed break-words">${rv.rating_comment ? '«' + esc(rv.rating_comment) + '»' : 'تقييم بدون تعليق'}</p>
      </div>`;
    }).join('');
  }
  const closeWorkerReviewsModal = () => hide('workerReviewsModal');

  /* ------------------------------ واجهة الزبون: طلباتي ------------------------------ */
  function setCustomerStatusFilter(f) { ui.cFilter = f; renderCustomerOrders(); }

  function renderCustomerOrders() {
    const fe = $('customerStatusFilters'), le = $('customerOrdersList'); if (!fe || !le) return;
    fe.innerHTML = [['all', 'الكل'], ['open', 'بانتظار العروض'], ['active', 'قيد التنفيذ'], ['completed', 'المكتملة']].map(([id, l]) =>
      `<button type="button" onclick="setCustomerStatusFilter('${id}')" class="px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 border whitespace-nowrap ${ui.cFilter === id ? 'bg-teal-800 text-white border-teal-800' : 'bg-white text-slate-600 border-slate-200'}">${l}</button>`).join('');
    if (!S.user) { le.innerHTML = '<div class="bg-white rounded-2xl border p-8 text-center text-sm font-bold text-slate-700">سجّل دخولك من «الإعدادات» لعرض طلباتك.</div>'; return; }
    const list = myOrders().filter(o => ({ all: true, open: o.status === 'open', active: ['assigned', 'in_progress', 'disputed'].includes(o.status), completed: ['completed', 'cancelled'].includes(o.status) }[ui.cFilter]));
    if (!list.length) { le.innerHTML = '<div class="bg-white rounded-2xl border p-8 text-center space-y-2"><div class="text-3xl">📋</div><p class="font-extrabold text-sm">لا توجد طلبات في هذا القسم</p></div>'; return; }
    le.innerHTML = list.map(o => {
      const oid = safeId(o.id);
      const st = STATUS[o.status] || STATUS.open, offs = offersOf(oid), sec = S.secrets[oid], pv = S.priv[oid];
      const hasCoords = (pv && validCoords(pv.lat, pv.lng)) || validCoords(o.lat, o.lng);
      const isActiveAssigned = ['assigned', 'in_progress'].includes(o.status);
      let offersHtml = '';
      if (o.status === 'open') {
        offersHtml = !offs.length
          ? `<div class="bg-amber-50/70 border border-amber-200/80 rounded-xl p-3 text-xs text-amber-900 leading-relaxed">⏳ بانتظار عروض الأسعار في <b>${esc(o.gov)}</b>...</div>`
          : `<div class="space-y-2"><div class="text-xs font-extrabold">عروض العمال (${offs.length}):</div>${offs.map(f => {
              const fid = safeId(f.id), wid = safeId(f.worker_id);
              const w = S.workers[wid];
              const r = w && w.rating_count ? `⭐ ${(w.rating_sum / w.rating_count).toFixed(1)} (${w.rating_count})` : 'جديد';
              const msgCount = S.msgs.filter(m => m.order_id === oid && m.worker_id === wid).length;
              return `<div class="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0">
                <div class="space-y-0.5 min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="font-extrabold text-xs">👷 ${esc(w ? w.name : 'عامل')}</span>
                    <button type="button" onclick="openWorkerReviewsModal('${wid}')" class="text-[11px] font-bold text-amber-700 underline bg-transparent border-0 p-0">${r}</button>
                    ${w && w.verified ? '<span class="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-bold">موثّق ✔</span>' : ''}
                  </div>
                  <div class="text-sm font-extrabold text-teal-800">${iqd(f.price)}</div>
                  ${f.note ? `<p class="text-[11px] text-slate-600 leading-relaxed break-words">«${esc(f.note)}»</p>` : ''}
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button type="button" onclick="openOrderChatModal('${oid}','${wid}')" class="bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold px-3 py-2 rounded-xl whitespace-nowrap">💬 محادثة${msgCount ? ' (' + msgCount + ')' : ''}</button>
                  <button type="button" onclick="acceptWorkerOffer('${oid}','${fid}')" class="bg-teal-700 hover:bg-teal-600 text-white text-xs font-extrabold px-4 py-2 rounded-xl whitespace-nowrap">قبول العرض ✔</button>
                </div>
              </div>`;
            }).join('')}</div>`;
      }
      let active = '';
      if (isActiveAssigned) {
        const w = S.workers[o.assigned_worker_id];
        active = `<div class="bg-teal-50 border border-teal-200 rounded-xl p-3 space-y-2.5 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2"><span class="font-extrabold">العامل: 👷 ${esc(w ? w.name : '')}</span><span class="font-extrabold text-emerald-800">${iqd(o.agreed_price)}</span></div>
          ${sec ? `<div class="grid grid-cols-2 gap-2"><div class="bg-white rounded-lg p-2 border text-center"><div class="text-[10px] text-slate-500">رمز بدء العمل</div><div class="text-base font-extrabold tracking-widest">${esc(sec.start_pin)}</div></div>
          <div class="bg-white rounded-lg p-2 border text-center"><div class="text-[10px] text-slate-500">رمز الإنجاز</div><div class="text-base font-extrabold tracking-widest text-emerald-800">${esc(sec.complete_pin)}</div></div></div>
          <p class="text-[11px] text-teal-800 leading-relaxed">أعطِ <b>رمز الإنجاز</b> للعامل فقط بعد إتمام العمل بالكامل.</p>` : ''}
          ${o.escrow_status === 'unpaid' ? `<div class="text-[11px] text-amber-950 bg-amber-100 border border-amber-300 px-3 py-2 rounded-lg space-y-1">
            <div class="font-extrabold">⏳ بانتظار إتمام وتأكيد الدفع الإلكتروني (${iqd(o.agreed_price)})</div>
            <p class="leading-relaxed break-words">${esc(S.paymentInfo)}</p>
            <div class="font-mono text-[10px] text-amber-900">رمز الطلب للملاحظات: #${esc(oid.slice(-5))}</div>
          </div>`
            : o.escrow_status === 'funded' ? '<div class="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1.5 rounded-lg">✔ المبلغ مؤكَّد في الضمان</div>' : ''}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            ${hasCoords ? `<button type="button" onclick="openLiveTrackOrder('${oid}')" class="w-full bg-amber-400 hover:bg-amber-300 text-teal-950 font-extrabold py-2.5 px-3 rounded-xl shadow-sm transition">🛰️ تتبع موقع العامل مباشرة</button>` : ''}
            <button type="button" onclick="callWorker('${oid}')" class="w-full bg-white border border-teal-300 text-teal-900 font-bold py-2.5 px-3 rounded-xl">📞 الاتصال بالعامل</button>
          </div></div>`;
      }
      const btns = [];
      if (hasCoords) {
        btns.push(`<button type="button" onclick="openInAppMapByOrder('${oid}')" class="bg-teal-50 hover:bg-teal-100 text-teal-900 text-xs font-extrabold px-3.5 py-2 rounded-xl whitespace-nowrap">🗺️ موقع الطلب</button>`);
      }
      if (o.assigned_worker_id) {
        btns.push(`<button type="button" onclick="openOrderChatModal('${oid}','${safeId(o.assigned_worker_id)}')" class="bg-teal-50 hover:bg-teal-100 text-teal-900 text-xs font-extrabold px-3.5 py-2 rounded-xl whitespace-nowrap">💬 محادثة العامل</button>`);
      }
      if (o.status === 'open') btns.push(`<button type="button" onclick="openEditOrderModal('${oid}')" class="bg-slate-100 text-slate-800 text-xs font-bold px-3.5 py-2 rounded-xl whitespace-nowrap">✏️ تعديل</button>`,
        `<button type="button" onclick="cancelCustomerOrder('${oid}')" class="bg-rose-50 text-rose-700 text-xs font-bold px-3.5 py-2 rounded-xl whitespace-nowrap">إلغاء الطلب</button>`);
      if (isActiveAssigned) btns.push(`<button type="button" onclick="openDisputeModal('${oid}')" class="bg-rose-50 text-rose-700 text-xs font-bold px-3.5 py-2 rounded-xl whitespace-nowrap">⚠️ نزاع</button>`);
      if (o.status === 'completed') {
        const starsVal = Math.max(1, Math.min(5, Math.round(Number(o.rating) || 0)));
        btns.push(starsVal ? `<span class="text-xs font-bold text-amber-700">تقييمك: ${'⭐'.repeat(starsVal)}</span>`
          : `<button type="button" onclick="openRatingModal('${oid}')" class="bg-amber-400 text-teal-950 text-xs font-extrabold px-3.5 py-2 rounded-xl whitespace-nowrap">⭐ قيّم العامل</button>`);
      }
      return `<article class="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm space-y-3 min-w-0">
        <div class="flex items-start justify-between gap-2 min-w-0"><div class="min-w-0"><div class="flex items-center gap-2 flex-wrap"><h3 class="font-extrabold text-sm sm:text-base">${esc(o.specialty)}</h3><span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${st[1]}">${st[0]}</span></div>
        <p class="text-xs text-slate-500 mt-1 leading-relaxed break-words">📍 ${esc(o.gov)} - ${esc(o.area)} • 🕒 ${dt(o.scheduled_at)}</p></div><span class="text-[11px] text-slate-400 font-mono shrink-0">#${esc(oid.slice(-5))}</span></div>
        <p class="text-xs sm:text-sm text-slate-700 bg-slate-50 p-3 rounded-xl leading-relaxed break-words">${esc(o.details)}</p>${offersHtml}${active}
        ${o.status === 'disputed' ? `<div class="text-xs bg-rose-50 border border-rose-200 rounded-xl p-3 text-rose-900 leading-relaxed break-words">النزاع قيد مراجعة الإدارة: ${esc(o.dispute_reason)}</div>` : ''}
        <div class="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">${btns.join('')}</div></article>`;
    }).join('');
  }

  async function acceptWorkerOffer(oid, fid) {
    const cleanOid = safeId(oid), cleanFid = safeId(fid);
    if (!cleanOid || !cleanFid) return;
    await withLock('accept_' + cleanOid, null, async () => {
      const { error } = await sb.rpc('accept_offer', { p_order: cleanOid, p_offer: cleanFid });
      if (error) return fail(error);
      await loadAll(); toast('تم اختيار العامل ✔');
    });
  }
  async function callWorker(oid) {
    const cleanOid = safeId(oid);
    if (!cleanOid) return;
    await withLock('call_' + cleanOid, null, async () => {
      const { data, error } = await sb.rpc('get_worker_contact', { p_order: cleanOid });
      if (error || !data || !phoneOk(data)) return toast('تعذر جلب رقم العامل.');
      location.href = 'tel:' + toEnglishDigits(data).trim();
    });
  }

  /* ------------------------------ واجهة العامل ------------------------------ */
  function setWorkerScope(s) { ui.wScope = s; renderWorkerJobs(); }
  function setWorkerStatusFilter(f) { ui.wFilter = f; renderWorkerJobs(); }

  async function toggleWorkerAvailability() {
    if (!requireWorker()) return;
    await withLock('toggleAvail', null, async () => {
      const next = !S.me.is_available;
      const { error } = await sb.from('workers').update({ is_available: next }).eq('id', S.me.id);
      if (error) return fail(error);
      await loadAll();
      toast(next ? 'تم تفعيل حالة الاستعداد للعمل 🟢' : 'تم تحويل حالتك إلى غير متاح مؤقتاً 🔴');
    });
  }

  function renderWorkerJobs() {
    const le = $('workerOrdersList'); if (!le) return;
    const me = S.me;
    $('activeWorkerBanner').textContent = me
      ? `الملف: ${me.name} (${me.gov} - ${me.area}) • ${me.suspended ? 'موقوف' : me.verified ? 'موثّق ✔' : 'نشط وظاهر للزبائن'}`
      : 'أنشئ ملفك المهني لتقديم العروض.';
    const qBox = $('workerAvailabilityQuickBox');
    if (qBox) {
      qBox.innerHTML = me
        ? `<button type="button" onclick="toggleWorkerAvailability()" class="text-xs font-extrabold px-3.5 py-2 rounded-xl shadow-sm transition whitespace-nowrap ${me.is_available ? 'bg-emerald-900 text-white' : 'bg-rose-800 text-white'}">${me.is_available ? '🟢 متاح للعمل' : '🔴 غير متاح مؤقتاً'}</button>`
        : '';
    }
    $('workerScopeBar').innerHTML = [['available', '🆕 الطلبات المتاحة'], ['mine', '💼 أعمالي وعروضي']].map(([id, l]) =>
      `<button type="button" onclick="setWorkerScope('${id}')" class="py-2 px-3 rounded-xl text-xs font-extrabold whitespace-nowrap ${ui.wScope === id ? 'bg-teal-800 text-white' : 'text-slate-600'}">${l}</button>`).join('');
    $('workerStatusFilters').innerHTML = [['all', 'الكل'], ['same_gov', 'محافظتي فقط'], ['my_spec', 'اختصاصاتي']].map(([id, l]) =>
      `<button type="button" onclick="setWorkerStatusFilter('${id}')" class="px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 border whitespace-nowrap ${ui.wFilter === id ? 'bg-amber-400 text-teal-950 border-amber-400' : 'bg-white text-slate-600 border-slate-200'}">${l}</button>`).join('');
    if (!S.user || !me) { le.innerHTML = '<div class="bg-white rounded-2xl border p-8 text-center text-sm font-bold text-slate-700">سجّل دخولك وأنشئ ملفك المهني لعرض الطلبات.</div>'; return; }

    const list = S.orders.filter(o => {
      if (o.customer_id === uid()) return false;
      if (ui.wScope === 'available') { if (o.status !== 'open') return false; }
      else if (!(o.assigned_worker_id === me.id || offersOf(o.id).some(f => f.worker_id === me.id))) return false;
      if (ui.wFilter === 'same_gov' && o.gov !== me.gov) return false;
      if (ui.wFilter === 'my_spec' && !me.specialties.includes(o.specialty)) return false;
      return true;
    });
    if (!list.length) { le.innerHTML = '<div class="bg-white rounded-2xl border p-8 text-center space-y-2"><div class="text-3xl">🛠️</div><p class="font-extrabold text-sm">لا توجد طلبات مطابقة حالياً</p></div>'; return; }

    le.innerHTML = list.map(o => {
      const oid = safeId(o.id), meId = safeId(me.id);
      const st = STATUS[o.status] || STATUS.open, mine = o.assigned_worker_id === meId, my = offersOf(oid).find(f => f.worker_id === meId), pv = S.priv[oid];
      const canChat = mine || (o.status === 'open' && !!my);
      const safePhone = pv && phoneOk(pv.phone) ? toEnglishDigits(pv.phone).trim() : '';
      const hasMapCoords = pv && validCoords(pv.lat, pv.lng);
      const isBroadcasting = ui.broadcastOrderId === oid;
      const box = mine && pv
        ? `<div class="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs space-y-2"><div class="font-extrabold text-emerald-950">🔓 بيانات الزبون (لك فقط):</div>
           <div class="leading-relaxed break-words">الزبون: <b>${esc(pv.customer_name)}</b> • ${safePhone ? `<a href="tel:${esc(safePhone)}" class="font-extrabold text-teal-800 underline">${esc(safePhone)}</a>` : esc(pv.phone || '')}</div>
           <div class="flex flex-wrap items-center gap-2 pt-0.5">
             ${hasMapCoords ? `<button type="button" onclick="openInAppMapByOrder('${oid}')" class="inline-flex items-center gap-1.5 bg-teal-800 hover:bg-teal-700 text-white font-bold px-3.5 py-2 rounded-xl shadow-sm">🗺️ فتح الخريطة داخل التطبيق</button>` : ''}
             ${['assigned', 'in_progress'].includes(o.status) ? `<button type="button" onclick="toggleWorkerLiveBroadcast('${oid}')" class="inline-flex items-center gap-1.5 font-extrabold px-3.5 py-2 rounded-xl shadow-sm transition ${isBroadcasting ? 'bg-amber-400 text-teal-950 ring-2 ring-amber-500' : 'bg-white border border-emerald-400 text-emerald-900 hover:bg-emerald-100'}">${isBroadcasting ? '🟢 البث المباشر مفعّل (إيقاف)' : '📡 بث موقعي المباشر للزبون'}</button>` : ''}
           </div></div>`
        : '<div class="text-[11px] text-slate-500 bg-slate-50 px-3 py-2 rounded-xl border leading-relaxed">🔒 يظهر الموقع الدقيق ورقم الزبون فور اختياره لعرضك.</div>';
      let act = '';
      if (o.status === 'open') act = my
        ? `<div class="bg-amber-50 border border-amber-200 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs w-full"><span>عرضك: <b>${iqd(my.price)}</b></span><div class="flex gap-1.5">
           <button type="button" onclick="openOfferModal('${oid}')" class="bg-white border border-slate-300 font-bold px-2.5 py-1 rounded-lg">تعديل</button>
           <button type="button" onclick="withdrawWorkerOffer('${safeId(my.id)}')" class="bg-rose-100 text-rose-800 font-bold px-2.5 py-1 rounded-lg">سحب</button></div></div>`
        : `<button type="button" onclick="openOfferModal('${oid}')" class="bg-teal-700 hover:bg-teal-600 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl whitespace-nowrap">💰 قدّم عرض سعر</button>`;
      else if (mine && o.status === 'assigned') act = o.escrow_status === 'unpaid'
        ? '<span class="text-xs font-bold text-amber-800 bg-amber-100 px-3 py-2 rounded-xl">⏳ بانتظار تأكيد الدفع من الإدارة</span>'
        : `<button type="button" onclick="openPinVerifyModal('${oid}','start')" class="bg-sky-700 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl">▶️ وصلت — إدخال رمز البدء</button>`;
      else if (mine && o.status === 'in_progress') act = `<button type="button" onclick="openPinVerifyModal('${oid}','complete')" class="bg-emerald-700 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl">✅ إتمام العمل — رمز الإنجاز</button>`;
      if (mine && ['assigned', 'in_progress'].includes(o.status)) act += `<button type="button" onclick="openDisputeModal('${oid}')" class="bg-rose-50 text-rose-700 text-xs font-bold px-3.5 py-2.5 rounded-xl whitespace-nowrap">⚠️ نزاع</button>`;
      return `<article class="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm space-y-3 min-w-0">
        <div class="flex items-start justify-between gap-2 min-w-0"><div class="min-w-0"><div class="flex items-center gap-2 flex-wrap"><h3 class="font-extrabold text-sm sm:text-base">${esc(o.specialty)}</h3><span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${st[1]}">${st[0]}</span></div>
        <p class="text-xs text-slate-500 mt-1 leading-relaxed break-words">📍 ${esc(o.gov)} - ${esc(o.area)} • 🕒 ${dt(o.scheduled_at)}</p></div><span class="text-[11px] text-slate-400 font-mono shrink-0">#${esc(oid.slice(-5))}</span></div>
        <p class="text-xs sm:text-sm text-slate-700 bg-slate-50 p-3 rounded-xl leading-relaxed break-words">${esc(o.details)}</p>${box}
        <div class="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">${act}
        ${canChat ? `<button type="button" onclick="openOrderChatModal('${oid}','${meId}')" class="bg-teal-50 hover:bg-teal-100 text-teal-900 text-xs font-extrabold px-3.5 py-2.5 rounded-xl whitespace-nowrap">💬 محادثة الزبون</button>` : ''}</div></article>`;
    }).join('');
  }

  function openOfferModal(oid) {
    if (!requireWorker()) return;
    const cleanOid = safeId(oid);
    const o = S.orders.find(x => x.id === cleanOid); if (!o || o.status !== 'open') return;
    const sp = spec(o.specialty), ex = offersOf(cleanOid).find(f => f.worker_id === S.me.id);
    ui.offer = cleanOid;
    $('offerModalSub').textContent = `${o.specialty} — ${o.gov}`;
    $('offerPriceInput').value = ex ? ex.price : sp.min; $('offerNoteInput').value = ex ? ex.note : '';
    $('offerGuideHint').textContent = `السعر المعتاد: ${iqd(sp.min)} – ${iqd(sp.max)}`;
    show('offerModal');
  }
  const closeOfferModal = () => { ui.offer = null; hide('offerModal'); };
  async function submitWorkerOffer(e) {
    e.preventDefault();
    if (!requireWorker() || !ui.offer) return;
    const price = Number($('offerPriceInput').value);
    if (!Number.isFinite(price) || price < 5000 || price > 10000000) return toast('أدخل سعراً صحيحاً (بين 5,000 و 10,000,000 د.ع).');
    await withLock('offer_' + ui.offer, $('offerSubmitBtn'), async () => {
      const { error } = await sb.from('offers').upsert({ order_id: ui.offer, worker_id: S.me.id, price, note: $('offerNoteInput').value.trim() }, { onConflict: 'order_id,worker_id' });
      if (error) return fail(error);
      closeOfferModal(); await loadAll(); toast('تم إرسال عرض السعر ✔');
    });
  }
  async function withdrawWorkerOffer(fid) {
    const cleanFid = safeId(fid);
    if (!cleanFid) return;
    await withLock('withdraw_' + cleanFid, null, async () => {
      const { error } = await sb.from('offers').delete().eq('id', cleanFid);
      if (error) return fail(error);
      await loadAll(); toast('تم سحب عرضك.');
    });
  }

  /* ------------------------------ رموز التحقق (بالسيرفر) ------------------------------ */
  function openPinVerifyModal(oid, type) {
    const cleanOid = safeId(oid);
    if (!cleanOid || !['start', 'complete'].includes(type)) return;
    ui.pin = cleanOid; ui.pinType = type;
    $('pinVerifyTitle').textContent = type === 'start' ? 'تأكيد بدء العمل' : 'تأكيد إنجاز العمل';
    $('pinVerifyDesc').textContent = type === 'start' ? 'اطلب رمز بدء العمل (4 أرقام) من الزبون عند وصولك:' : 'اطلب رمز الإنجاز (4 أرقام) من الزبون بعد فحص العمل:';
    $('orderPinInput').value = ''; show('pinVerifyModal');
  }
  const closePinVerifyModal = () => { ui.pin = null; hide('pinVerifyModal'); };
  async function submitOrderPinVerification(e) {
    e.preventDefault();
    if (!ui.pin) return;
    const pin = toEnglishDigits($('orderPinInput').value).trim();
    if (!/^\d{4}$/.test(pin)) return toast('أدخل رمزاً مكوّناً من 4 أرقام.');
    await withLock('pin_' + ui.pin, $('pinSubmitBtn'), async () => {
      const { data, error } = await sb.rpc(ui.pinType === 'start' ? 'verify_start' : 'verify_complete', { p_order: ui.pin, p_pin: pin });
      if (error) return fail(error);
      if (data === 'wrong') return toast('الرمز غير صحيح.');
      if (data === 'locked') return toast('تم تجاوز عدد المحاولات — تواصل مع الإدارة.');
      const t = ui.pinType;
      const targetOrder = ui.pin;
      closePinVerifyModal();
      if (t === 'complete' && ui.broadcastOrderId === targetOrder) {
        stopWorkerLiveBroadcast(true);
      }
      await loadAll();
      toast(t === 'start' ? 'تم تأكيد الوصول وبدء العمل ✔' : 'تم إتمام العمل وإضافة الأرباح لمحفظتك 🎉');
    });
  }

  /* ------------------------------ التقييم والنزاعات ------------------------------ */
  function openRatingModal(id) {
    const cleanId = safeId(id);
    if (!cleanId) return;
    ui.rate = cleanId; ui.stars = 5; $('ratingCommentInput').value = ''; stars(); show('ratingModal');
  }
  const closeRatingModal = () => { ui.rate = null; hide('ratingModal'); };
  function setRatingStars(n) { ui.stars = Math.max(1, Math.min(5, Number(n) || 5)); stars(); }
  function stars() { $('starPickerRow').innerHTML = [1, 2, 3, 4, 5].map(n => `<button type="button" onclick="setRatingStars(${n})" class="text-2xl ${n <= ui.stars ? '' : 'opacity-30'}">⭐</button>`).join(''); }
  async function submitWorkerRating(e) {
    e.preventDefault();
    if (!ui.rate) return;
    await withLock('rate_' + ui.rate, $('ratingSubmitBtn'), async () => {
      const { error } = await sb.rpc('rate_order', { p_order: ui.rate, p_stars: ui.stars, p_comment: $('ratingCommentInput').value.trim() });
      if (error) return fail(error);
      closeRatingModal(); await loadAll(); toast('شكراً لتقييمك ⭐');
    });
  }
  function openDisputeModal(id) {
    const cleanId = safeId(id);
    if (!cleanId) return;
    ui.dispute = cleanId; $('disputeReasonInput').value = ''; show('disputeModal');
  }
  const closeDisputeModal = () => { ui.dispute = null; hide('disputeModal'); };
  async function submitDisputeTicket(e) {
    e.preventDefault();
    if (!ui.dispute) return;
    await withLock('dispute_' + ui.dispute, $('disputeSubmitBtn'), async () => {
      const { error } = await sb.rpc('open_dispute', { p_order: ui.dispute, p_reason: $('disputeReasonInput').value.trim() });
      if (error) return fail(error);
      closeDisputeModal(); await loadAll(); toast('تم إرسال البلاغ للإدارة.');
    });
  }

  /* ------------------------------ المحادثة المعزولة لكل عامل ------------------------------ */
  function openOrderChatModal(orderId, workerId) {
    const cleanOid = safeId(orderId), cleanWid = safeId(workerId);
    const o = S.orders.find(x => x.id === cleanOid); if (!o) return;
    const asCustomer = o.customer_id === uid();
    const targetWorker = asCustomer ? (cleanWid || safeId(o.assigned_worker_id)) : (S.me && safeId(S.me.id));
    if (!targetWorker) return toast('لا يمكن فتح المحادثة حالياً.');
    ui.chat = cleanOid;
    ui.chatWorkerId = targetWorker;
    ui.chatIsCustomer = asCustomer;
    const w = S.workers[targetWorker];
    $('orderChatTitle').textContent = asCustomer ? ('💬 محادثة مع: ' + (w ? w.name : 'العامل')) : ('💬 محادثة: ' + o.specialty);
    $('orderChatSub').textContent = `${o.gov} - ${o.area} (#${cleanOid.slice(-5)})`;
    const chips = asCustomer ? QUICK_REPLIES_CUSTOMER : QUICK_REPLIES_WORKER;
    $('orderChatQuickReplies').innerHTML = chips.map((txt, idx) =>
      `<button type="button" onclick="useQuickReply(${idx})" class="text-[11px] bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-900 font-bold px-2.5 py-1 rounded-lg shrink-0 border border-slate-200 whitespace-nowrap">${esc(txt)}</button>`
    ).join('');
    renderChat(); show('orderChatModal');
    setTimeout(() => $('orderChatInput') && $('orderChatInput').focus(), 100);
  }
  function useQuickReply(idx) {
    const chips = ui.chatIsCustomer ? QUICK_REPLIES_CUSTOMER : QUICK_REPLIES_WORKER;
    const txt = chips[Number(idx)];
    const inp = $('orderChatInput');
    if (inp && txt) { inp.value = txt; inp.focus(); }
  }
  function closeOrderChatModal() { ui.chat = null; ui.chatWorkerId = null; hide('orderChatModal'); }
  function renderChat() {
    const box = $('orderChatMessages'); if (!box || !ui.chat || !ui.chatWorkerId) return;
    const ms = S.msgs.filter(m => m.order_id === ui.chat && m.worker_id === ui.chatWorkerId);
    if (!ms.length) { box.innerHTML = '<div class="text-center text-xs text-slate-400 py-10">ابدأ المحادثة الخاصة للاستفسار أو تأكيد الموعد.</div>'; return; }
    box.innerHTML = ms.map(m => {
      if (m.sender_role === 'system') return `<div class="text-center text-[11px] text-slate-500 bg-slate-200/70 rounded-xl px-3 py-1.5 mx-auto max-w-[90%] leading-relaxed">${esc(m.body)}</div>`;
      const mine = m.sender_id === uid();
      return `<div class="flex flex-col ${mine ? 'items-start' : 'items-end'}"><div class="max-w-[84%] rounded-2xl px-3.5 py-2 text-xs shadow-sm ${mine ? 'bg-teal-800 text-white' : 'bg-white text-slate-800 border border-slate-200'}">
        <div class="text-[10px] font-bold mb-0.5 ${mine ? 'text-teal-200' : 'text-teal-700'}">${esc(m.sender_name)} (${m.sender_role === 'worker' ? '👷 عامل' : '🙋‍♂️ زبون'})</div>
        <p class="leading-relaxed break-words">${esc(m.body)}</p>
        <div class="text-[9px] mt-1 ${mine ? 'text-teal-200/80' : 'text-slate-400'}">${new Date(m.created_at).toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' })}</div></div></div>`;
    }).join('');
    box.scrollTop = box.scrollHeight;
  }
  async function sendOrderChatMessage(e) {
    if (e && e.preventDefault) e.preventDefault();
    const o = S.orders.find(x => x.id === ui.chat), input = $('orderChatInput');
    const body = input.value.trim(); if (!o || !ui.chatWorkerId || !body) return;
    await withLock('chat_' + o.id, $('orderChatSendBtn'), async () => {
      const asCustomer = o.customer_id === uid();
      const { error } = await sb.from('messages').insert({
        order_id: o.id, worker_id: ui.chatWorkerId, sender_id: uid(),
        sender_role: asCustomer ? 'customer' : 'worker',
        sender_name: asCustomer ? ((S.profile && S.profile.name) || 'الزبون') : (S.me ? S.me.name : 'عامل'),
        body
      });
      if (error) return fail(error);
      input.value = ''; await loadAll();
    });
  }

  /* ------------------------------ ملف العامل والمحفظة وسحب الأرباح ------------------------------ */
  async function registerWorker(e) {
    e.preventDefault();
    if (!requireLogin()) return;
    const phone = toEnglishDigits($('wPhone').value).trim();
    if (!phoneOk(phone)) return toast('أدخل رقم هاتف عراقي صحيح يبدأ بـ 07.');
    const specs = [...document.querySelectorAll('input[name="wSpec"]:checked')].map(x => x.value);
    if (!specs.length) return toast('اختر اختصاصاً واحداً على الأقل.');

    await withLock('registerWorker', $('wSubmitBtn'), async () => {
      try {
        let doc_path;
        const f = $('wDocFile').files[0];
        if (f) {
          if (f.size > 5 * 1024 * 1024) throw new Error('حجم الملف أكبر من 5 ميغابايت.');
          const ext = (f.name.split('.').pop() || '').toLowerCase();
          if (!ALLOWED_DOC_EXTS.includes(ext) || (f.type && !ALLOWED_DOC_TYPES.includes(f.type))) {
            throw new Error('يُسمح فقط بملفات الصور (JPG, PNG, WEBP) أو PDF.');
          }
          doc_path = `${uid()}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
          const up = await sb.storage.from('worker-docs').upload(doc_path, f, { contentType: f.type || undefined });
          if (up.error) throw up.error;
        }
        const selectedGov = $('wGov').value;
        savePreferredGov(selectedGov);
        const row = { name: $('wName').value.trim(), phone, gov: selectedGov, area: $('wArea').value.trim(), specialties: specs };
        if (doc_path) row.doc_path = doc_path;
        const r = S.me ? await sb.from('workers').update(row).eq('id', S.me.id) : await sb.from('workers').insert({ ...row, user_id: uid() });
        if (r.error) throw r.error;
        $('wDocFile').value = '';
        await loadAll();
        toast(doc_path
          ? 'تم حفظ ملفك المهني وهو ظاهر للزبائن الآن، وستُراجع الإدارة وثيقة التوثيق قريباً 👷'
          : 'تم حفظ ملفك المهني وأصبح نشطاً وظاهراً للزبائن فوراً 👷');
      } catch (err) { fail(err); }
    });
  }

  function renderWorkerProfile() {
    const l = $('workersList'); if (!l) return;
    const w = S.me;
    l.innerHTML = w ? `<div class="border-2 border-teal-600 bg-teal-50/40 rounded-2xl p-4 space-y-2.5 min-w-0">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="font-extrabold text-sm">👷 ${esc(w.name)}</div>
          <div class="text-[11px] text-slate-500 leading-relaxed break-words">${esc(w.gov)} - ${esc(w.area)} ${w.rating_count ? '• ⭐ ' + (w.rating_sum / w.rating_count).toFixed(1) + ' (' + w.rating_count + ')' : ''}</div>
        </div>
        <div class="flex items-center gap-1.5 flex-wrap">
          <button type="button" onclick="toggleWorkerAvailability()" class="text-[11px] font-extrabold px-2.5 py-1 rounded-full whitespace-nowrap ${w.is_available ? 'bg-emerald-700 text-white' : 'bg-slate-200 text-slate-700'}">
            ${w.is_available ? '🟢 متاح' : '🔴 غير متاح'}
          </button>
          ${w.suspended
            ? '<span class="text-[10px] bg-rose-100 text-rose-800 px-2 py-0.5 rounded-full font-bold">موقوف</span>'
            : w.verified
              ? '<span class="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">موثّق ✔</span>'
              : w.doc_path
                ? '<span class="text-[10px] bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full font-bold">نشط وظاهر • بانتظار شارة التوثيق</span>'
                : '<span class="text-[10px] bg-teal-100 text-teal-800 px-2 py-0.5 rounded-full font-bold">نشط وظاهر للزبائن ✔</span>'}
        </div>
      </div>
      <div class="flex flex-wrap gap-1.5">${w.specialties.map(s => `<span class="text-[11px] bg-white border px-2.5 py-0.5 rounded-lg">${esc(s)}</span>`).join('')}</div>
    </div>`
      : '<p class="text-xs text-slate-500">لا يوجد ملف مهني بعد — املأ النموذج أدناه.</p>';

    if ($('wFormTitle')) $('wFormTitle').textContent = w ? 'تعديل بيانات ملفي المهني' : 'إعداد الملف المهني';
    if (w) {
      if ($('wName')) $('wName').value = w.name || '';
      if ($('wPhone')) $('wPhone').value = S.myWorkerPhone || '';
      if ($('wGov')) $('wGov').value = w.gov || getEffectiveUserGov();
      if ($('wArea')) $('wArea').value = w.area || '';
      document.querySelectorAll('input[name="wSpec"]').forEach(cb => {
        cb.checked = w.specialties.includes(cb.value);
      });
    } else if ($('wGov')) {
      $('wGov').value = getEffectiveUserGov();
    }
  }

  function renderEarnings() {
    const bal = getWorkerBalances();
    if ($('workerAvailableBalance')) $('workerAvailableBalance').textContent = iqd(bal.available);
    if ($('workerNetTotal')) $('workerNetTotal').textContent = iqd(bal.netTotal);
    if ($('workerWithdrawnTotal')) $('workerWithdrawnTotal').textContent = iqd(bal.reserved);
    if ($('workerPaidCount')) $('workerPaidCount').textContent = S.ledger.length + ' طلب';

    const pList = $('workerPayoutsList');
    if (pList) {
      pList.innerHTML = bal.myPayouts.length
        ? bal.myPayouts.map(p => {
            const st = PAYOUT_STATUS[p.status] || PAYOUT_STATUS.pending;
            return `<div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border min-w-0">
              <div class="min-w-0">
                <div class="font-extrabold truncate">${esc(p.method)} • <span class="font-mono text-slate-700">${esc(p.account_number)}</span></div>
                <div class="text-[10px] text-slate-500">${dt(p.created_at)}${p.note ? ' • ' + esc(p.note) : ''}</div>
              </div>
              <div class="flex flex-col items-end gap-1 shrink-0">
                <span class="font-extrabold text-teal-900">${iqd(p.amount)}</span>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full border ${st[1]}">${st[0]}</span>
              </div>
            </div>`;
          }).join('')
        : '<p class="text-slate-400 text-center py-3">لم تقم بأي طلب سحب أرباح بعد.</p>';
    }

    if ($('walletLedgerList')) {
      $('walletLedgerList').innerHTML = S.ledger.length
        ? S.ledger.map(t => `<div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border min-w-0">
          <div class="min-w-0"><div class="font-extrabold truncate">${esc(t.specialty)}</div><div class="text-[10px] text-slate-500">${dt(t.created_at)} • عمولة: ${iqd(t.commission)}</div></div>
          <div class="font-extrabold text-emerald-700 shrink-0">+${iqd(t.net)}</div></div>`).join('')
        : '<p class="text-slate-400 text-center py-4">لا توجد حركات مالية بعد.</p>';
    }
  }

  function openPayoutModal() {
    if (!requireWorker()) return;
    const bal = getWorkerBalances();
    if (bal.available < MIN_PAYOUT_IQD) {
      return toast(`الحد الأدنى للسحب ${iqd(MIN_PAYOUT_IQD)} — رصيدك المتاح حالياً ${iqd(bal.available)}.`);
    }
    if ($('payoutModalAvailableText')) {
      $('payoutModalAvailableText').textContent = `الرصيد المتاح للسحب: ${iqd(bal.available)}`;
    }
    if ($('payoutAccountNumber') && !$('payoutAccountNumber').value && S.myWorkerPhone) {
      $('payoutAccountNumber').value = S.myWorkerPhone;
    }
    if ($('payoutAmountInput')) {
      $('payoutAmountInput').max = String(Math.floor(bal.available));
      $('payoutAmountInput').value = String(Math.floor(bal.available));
    }
    if ($('payoutNoteInput')) $('payoutNoteInput').value = '';
    show('payoutModal');
  }

  function closePayoutModal() {
    hide('payoutModal');
  }

  function fillMaxPayoutAmount() {
    const bal = getWorkerBalances();
    if ($('payoutAmountInput')) {
      $('payoutAmountInput').value = String(Math.floor(bal.available));
    }
  }

  async function submitPayoutRequest(e) {
    e.preventDefault();
    if (!requireWorker()) return;
    const bal = getWorkerBalances();
    const method = $('payoutMethod')?.value || 'زين كاش (ZainCash)';
    const accountNumber = toEnglishDigits($('payoutAccountNumber')?.value || '').trim();
    const amount = Number($('payoutAmountInput')?.value);
    const note = ($('payoutNoteInput')?.value || '').trim();

    if (accountNumber.length < 8) return toast('أدخل رقم محفظة أو بطاقة صحيح.');
    if (!Number.isFinite(amount) || amount < MIN_PAYOUT_IQD) {
      return toast(`الحد الأدنى للسحب هو ${iqd(MIN_PAYOUT_IQD)}.`);
    }
    if (amount > bal.available) {
      return toast(`المبلغ المطلوب أكبر من رصيدك المتاح (${iqd(bal.available)}).`);
    }

    await withLock('submitPayout', $('btnSubmitPayout'), async () => {
      const payoutRow = {
        id: 'pay_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        worker_id: S.me.id,
        user_id: uid(),
        worker_name: S.me.name,
        method,
        account_number: accountNumber,
        amount: Math.round(amount),
        note,
        status: 'pending',
        created_at: new Date().toISOString()
      };

      if (sb && S.user && navigator.onLine) {
        try {
          const { data, error } = await sb.from('payout_requests').insert({
            worker_id: payoutRow.worker_id,
            user_id: payoutRow.user_id,
            worker_name: payoutRow.worker_name,
            method: payoutRow.method,
            account_number: payoutRow.account_number,
            amount: payoutRow.amount,
            note: payoutRow.note || null,
            status: 'pending'
          }).select().maybeSingle();
          if (!error && data && data.id) payoutRow.id = data.id;
        } catch (_) {}
      }

      const localList = readLocalPayouts();
      localList.unshift(payoutRow);
      writeLocalPayouts(localList);
      S.payouts = mergePayoutLists([], localList);

      closePayoutModal();
      renderEarnings();
      toast('تم إرسال طلب سحب الأرباح بنجاح وسيتم التحويل خلال 24 ساعة ✔');
    });
  }

  /* ------------------------------ الإعدادات وربط الحساب (Supabase Auth) ------------------------------ */
  function renderAccount() {
    const p = S.profile || {};
    const effGov = (p.gov && resolveGovName(p.gov)) ? resolveGovName(p.gov) : getEffectiveUserGov();
    if ($('profName')) {
      $('profName').value = p.name || '';
      $('profPhone').value = p.phone || '';
      $('profGov').value = effGov;
    }
    if ($('settingsAccountStatusPill')) {
      $('settingsAccountStatusPill').textContent = S.user ? '☁️ الحساب مرتبط بالسحابة' : '🔒 وضع محلي (غير مسجّل)';
    }
    if ($('btnManualSync')) {
      $('btnManualSync').classList.toggle('hidden', !S.user);
    }
    $('authLoggedOutBox').classList.toggle('hidden', !!S.user);
    $('authLoggedInBox').classList.toggle('hidden', !S.user);
    if (S.user) {
      $('authLoggedInLabel').textContent = 'مسجّل الدخول: ' + S.user.email + ' ✔';
      if ($('authLoggedInId')) $('authLoggedInId').textContent = 'معرّف الحساب: #' + String(S.user.id || '').slice(0, 8);
    }
  }
  async function manualCloudSync() {
    if (!requireLogin()) return;
    await withLock('manualSync', $('btnManualSync'), async () => {
      await loadAll();
      toast('تمت مزامنة بياناتك مع السحابة بنجاح ✔');
    });
  }
  function creds() {
    const email = $('authEmail').value.trim(), password = $('authPassword').value;
    if (!sb) { toast('التطبيق غير مربوط بالسحابة بعد.'); return null; }
    if (!email || password.length < 6) { toast('أدخل بريداً صحيحاً وكلمة مرور من 6 أحرف على الأقل.'); return null; }
    return { email, password };
  }
  async function signInCloud() {
    const c = creds(); if (!c) return;
    await withLock('signIn', $('btnSignIn'), async () => {
      const { error } = await sb.auth.signInWithPassword(c);
      if (error) return fail(error);
      toast('تم تسجيل الدخول ✔');
    });
  }
  async function signUpCloud() {
    const c = creds(); if (!c) return;
    await withLock('signUp', $('btnSignUp'), async () => {
      const { data, error } = await sb.auth.signUp(c);
      if (error) return fail(error);
      toast(data.session ? 'تم إنشاء الحساب ✔' : 'تم إنشاء الحساب — فعّله من الرابط المرسل لبريدك ثم سجّل الدخول.');
    });
  }
  async function sendMagicLinkCloud() {
    const email = $('authEmail').value.trim();
    if (!sb || !email) return toast('اكتب بريدك الإلكتروني أولاً.');
    await withLock('magicLink', $('btnMagicLink'), async () => {
      const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
      if (error) return fail(error);
      toast('تم إرسال رابط الدخول إلى ' + email + ' ✉️');
    });
  }
  async function resetPasswordCloud() {
    const email = $('authEmail').value.trim();
    if (!sb || !email) return toast('اكتب بريدك الإلكتروني أولاً.');
    await withLock('resetPass', $('btnResetPass'), async () => {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      if (error) return fail(error);
      toast('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك 🔑');
    });
  }
  async function signOutCloud() {
    if (!sb) return;
    await withLock('signOut', $('btnSignOut'), async () => {
      await sb.auth.signOut();
      toast('تم تسجيل الخروج.');
    });
  }
  async function saveAccountProfile(e) {
    e.preventDefault();
    if (!requireLogin()) return;
    const name = $('profName').value.trim();
    const phone = toEnglishDigits($('profPhone').value).trim();
    const chosenGov = $('profGov').value;
    if (name && name.length < 2) return toast('أدخل اسماً من حرفين على الأقل.');
    if (phone && !phoneOk(phone)) return toast('أدخل رقم هاتف عراقي صحيح يبدأ بـ 07.');
    savePreferredGov(chosenGov);
    await withLock('saveProfile', $('btnSaveProfile'), async () => {
      const { error } = await sb.from('profiles').update({ name, phone, gov: chosenGov }).eq('id', uid());
      if (error) return fail(error);
      await loadAll(); toast(`تم حفظ معلوماتك ومحافظتك (${chosenGov}) ✔`);
    });
  }

  /* ------------------------------ لوحة تحكم الإدارة ------------------------------ */
  function openAdminGate() {
    if (ui.adminUnlocked) {
      ui.role = 'admin';
      switchTab('admin');
      return;
    }
    if ($('adminPinInput')) $('adminPinInput').value = '';
    show('adminPinModal');
    setTimeout(() => $('adminPinInput') && $('adminPinInput').focus(), 100);
  }

  function closeAdminPinModal() {
    hide('adminPinModal');
  }

  function submitAdminPin(e) {
    e.preventDefault();
    const entered = toEnglishDigits($('adminPinInput')?.value || '').trim();
    if (entered !== ADMIN_PASSCODE) {
      return toast('الرمز السري للإدارة غير صحيح.');
    }
    ui.adminUnlocked = true;
    closeAdminPinModal();
    ui.role = 'admin';
    switchTab('admin');
    toast('مرحباً بك في لوحة الإدارة 🛡️');
  }

  function setAdminTab(tab) {
    ui.adminTab = tab;
    renderAdminDashboard();
  }

  function renderAdminDashboard() {
    const statsEl = $('adminStatsGrid'), tabsEl = $('adminTabsBar'), contentEl = $('adminTabContent');
    if (!statsEl || !tabsEl || !contentEl) return;

    const allWorkers = Object.values(S.workers);
    const pendingVerify = allWorkers.filter(w => !w.verified && !w.suspended);
    const pendingPayouts = S.payouts.filter(p => p.status === 'pending');
    const unpaidEscrow = S.orders.filter(o => o.escrow_status === 'unpaid' && ['assigned', 'in_progress'].includes(o.status));
    const disputes = S.orders.filter(o => o.status === 'disputed');
    let localTickets = [];
    try { localTickets = JSON.parse(localStorage.getItem(SUPPORT_TICKETS_LOCAL_KEY) || '[]'); } catch (_) {}

    statsEl.innerHTML = [
      ['العمال المسجلون', allWorkers.length + ' عامل', 'text-teal-800 border-teal-200'],
      ['طلبات سحب معلّقة', pendingPayouts.length + ' طلب', 'text-indigo-800 border-indigo-200'],
      ['ضمان بانتظار التأكيد', unpaidEscrow.length + ' طلب', 'text-amber-800 border-amber-200'],
      ['نزاعات نشطة', disputes.length + ' نزاع', 'text-rose-800 border-rose-200']
    ].map(([label, val, cls]) => `<div class="bg-white p-3.5 rounded-2xl border ${cls} shadow-sm">
      <p class="text-[11px] text-slate-500">${label}</p>
      <p class="text-base sm:text-lg font-extrabold mt-0.5">${val}</p>
    </div>`).join('');

    const tabs = [
      ['workers', `👷 العمال (${allWorkers.length})`],
      ['payouts', `💸 طلبات السحب (${pendingPayouts.length})`],
      ['escrow', `💳 الضمان المالي (${unpaidEscrow.length})`],
      ['disputes', `⚠️ النزاعات (${disputes.length})`],
      ['tickets', `🎧 تذاكر الدعم (${localTickets.length})`],
      ['settings', '⚙️ إعدادات المنصة']
    ];
    tabsEl.innerHTML = tabs.map(([id, label]) =>
      `<button type="button" onclick="setAdminTab('${id}')" class="px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 border whitespace-nowrap ${ui.adminTab === id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'}">${label}</button>`
    ).join('');

    if (!S.user && ui.adminTab !== 'payouts' && ui.adminTab !== 'tickets') {
      contentEl.innerHTML = '<div class="bg-white rounded-2xl border p-6 text-center text-xs font-bold text-slate-700">سجّل دخولك بحساب الإدارة السحابي من «الإعدادات» لتفعيل الصلاحيات الكاملة.</div>';
      return;
    }

    if (ui.adminTab === 'workers') {
      if (!allWorkers.length) {
        contentEl.innerHTML = '<div class="bg-white rounded-2xl border p-8 text-center text-xs text-slate-500">لا يوجد عمال مسجلون حالياً.</div>';
        return;
      }
      contentEl.innerHTML = allWorkers.map(w => {
        const wid = safeId(w.id);
        return `<article class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-extrabold text-sm">👷 ${esc(w.name)}</span>
                ${w.verified ? '<span class="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">موثّق ✔</span>' : `<span class="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold">${pendingVerify.some(x => x.id === w.id) ? 'غير موثّق' : 'موقوف'}</span>`}
                ${w.suspended ? '<span class="text-[10px] bg-rose-100 text-rose-800 px-2 py-0.5 rounded-full font-bold">موقوف</span>' : ''}
              </div>
              <p class="text-xs text-slate-500 mt-0.5">${esc(w.gov)} - ${esc(w.area)} • ${w.specialties.map(esc).join('، ')}</p>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              ${w.doc_path ? `<button type="button" onclick="adminOpenWorkerDoc('${wid}')" class="bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-bold px-3 py-1.5 rounded-xl border border-sky-200">📄 الوثيقة</button>` : ''}
              <button type="button" onclick="adminVerifyWorker('${wid}', ${!w.verified})" class="${w.verified ? 'bg-slate-100 text-slate-700' : 'bg-emerald-700 text-white'} text-xs font-extrabold px-3 py-1.5 rounded-xl">
                ${w.verified ? 'إلغاء التوثيق' : 'منح شارة التوثيق ✔'}
              </button>
              <button type="button" onclick="adminToggleSuspendWorker('${wid}', ${!w.suspended})" class="${w.suspended ? 'bg-teal-700 text-white' : 'bg-rose-50 text-rose-700 border border-rose-200'} text-xs font-bold px-3 py-1.5 rounded-xl">
                ${w.suspended ? 'رفع الإيقاف' : 'إيقاف الحساب'}
              </button>
            </div>
          </div>
        </article>`;
      }).join('');
      return;
    }

    if (ui.adminTab === 'payouts') {
      if (!S.payouts.length) {
        contentEl.innerHTML = '<div class="bg-white rounded-2xl border p-8 text-center text-xs text-slate-500">لا توجد طلبات سحب أرباح حالياً.</div>';
        return;
      }
      contentEl.innerHTML = S.payouts.map(p => {
        const pid = safeId(p.id);
        const st = PAYOUT_STATUS[p.status] || PAYOUT_STATUS.pending;
        return `<article class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div class="space-y-1 min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-extrabold text-sm">👷 ${esc(p.worker_name || 'عامل')}</span>
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-full border ${st[1]}">${st[0]}</span>
            </div>
            <div class="text-xs text-slate-600">${esc(p.method)} • رقم الحساب: <b class="font-mono">${esc(p.account_number)}</b></div>
            ${p.note ? `<div class="text-[11px] text-slate-500">ملاحظة: ${esc(p.note)}</div>` : ''}
            <div class="text-sm font-extrabold text-teal-800">المبلغ: ${iqd(p.amount)} <span class="text-[10px] font-normal text-slate-400">(${dt(p.created_at)})</span></div>
          </div>
          ${p.status === 'pending' ? `<div class="flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="adminProcessPayout('${pid}', 'paid')" class="bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl">تم التحويل ✔</button>
            <button type="button" onclick="adminProcessPayout('${pid}', 'rejected')" class="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold px-3 py-2 rounded-xl">رفض</button>
          </div>` : ''}
        </article>`;
      }).join('');
      return;
    }

    if (ui.adminTab === 'escrow') {
      if (!unpaidEscrow.length) {
        contentEl.innerHTML = '<div class="bg-white rounded-2xl border p-8 text-center text-xs text-slate-500">لا توجد حوالات ضمان بانتظار التأكيد حالياً ✔</div>';
        return;
      }
      contentEl.innerHTML = unpaidEscrow.map(o => {
        const oid = safeId(o.id);
        const w = S.workers[o.assigned_worker_id];
        return `<article class="bg-white rounded-2xl border border-amber-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div class="space-y-1 min-w-0">
            <div class="font-extrabold text-sm">${esc(o.specialty)} <span class="font-mono text-xs text-slate-400">#${esc(oid.slice(-5))}</span></div>
            <div class="text-xs text-slate-600">العامل: <b>${esc(w ? w.name : 'غير محدد')}</b> • طريقة الدفع: <b>${esc(o.payment_method)}</b></div>
            <div class="text-sm font-extrabold text-teal-800">المبلغ المطلوب تأكيده: ${iqd(o.agreed_price)}</div>
          </div>
          <button type="button" onclick="adminConfirmEscrow('${oid}')" class="bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl shadow-sm">
            تأكيد استلام المبلغ ✔
          </button>
        </article>`;
      }).join('');
      return;
    }

    if (ui.adminTab === 'disputes') {
      if (!disputes.length) {
        contentEl.innerHTML = '<div class="bg-white rounded-2xl border p-8 text-center text-xs text-slate-500">لا توجد نزاعات مفتوحة حالياً ✔</div>';
        return;
      }
      contentEl.innerHTML = disputes.map(o => {
        const oid = safeId(o.id);
        return `<article class="bg-white rounded-2xl border border-rose-200 p-4 shadow-sm space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="font-extrabold text-sm text-rose-900">⚠️ نزاع على طلب: ${esc(o.specialty)}</span>
            <span class="font-mono text-xs text-slate-400">#${esc(oid.slice(-5))}</span>
          </div>
          <p class="text-xs bg-rose-50 text-rose-950 p-3 rounded-xl border border-rose-100 leading-relaxed">السبب: ${esc(o.dispute_reason || 'غير مذكور')}</p>
          <div class="flex flex-wrap gap-2">
            <button type="button" onclick="adminResolveDispute('${oid}', 'completed')" class="bg-emerald-700 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl">إنهاء لصالح العامل (مكتمل)</button>
            <button type="button" onclick="adminResolveDispute('${oid}', 'cancelled')" class="bg-slate-800 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl">إلغاء الطلب وإعادة المبلغ للزبون</button>
          </div>
        </article>`;
      }).join('');
      return;
    }

    if (ui.adminTab === 'tickets') {
      if (!localTickets.length) {
        contentEl.innerHTML = '<div class="bg-white rounded-2xl border p-8 text-center text-xs text-slate-500">لا توجد تذاكر دعم مسجلة على هذا الجهاز.</div>';
        return;
      }
      contentEl.innerHTML = localTickets.map(t => `<article class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <span class="font-extrabold text-xs text-teal-900">🎫 ${esc(t.ticketCode)}</span>
          <span class="text-[10px] text-slate-400">${dt(t.createdAt)}</span>
        </div>
        <pre class="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl whitespace-pre-wrap font-sans leading-relaxed">${esc(t.summary)}</pre>
      </article>`).join('');
      return;
    }

    if (ui.adminTab === 'settings') {
      contentEl.innerHTML = `<form onsubmit="adminSaveSettings(event)" class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
        <h3 class="font-extrabold text-sm text-slate-900">⚙️ إعدادات العمولة والدفع الإلكتروني</h3>
        <div>
          <label for="adminCommissionInput" class="block text-xs font-bold mb-1">نسبة عمولة المنصة (%)</label>
          <input id="adminCommissionInput" type="number" min="0" max="50" step="1" value="${Number(S.commission) || 10}"
            class="w-full sm:w-48 px-3.5 py-2 rounded-xl border border-slate-200 font-extrabold" />
        </div>
        <div>
          <label for="adminPaymentInfoInput" class="block text-xs font-bold mb-1">معلومات التحويل الإلكتروني للزبائن (رقم زين كاش / حساب FIB)</label>
          <textarea id="adminPaymentInfoInput" rows="3" placeholder="مثال: حوّل المبلغ على زين كاش 07800000000 واكتب رمز الطلب بالملاحظات"
            class="w-full px-3.5 py-2 rounded-xl border border-slate-200">${esc(S.paymentInfo)}</textarea>
        </div>
        <button type="submit" id="btnAdminSaveSettings" class="bg-teal-700 hover:bg-teal-600 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl">
          حفظ الإعدادات ✔
        </button>
      </form>`;
    }
  }

  async function adminProcessPayout(payoutId, nextStatus) {
    const pid = safeId(payoutId);
    if (!pid || !['paid', 'rejected'].includes(nextStatus)) return;
    await withLock('adm_payout_' + pid, null, async () => {
      if (sb && S.user && navigator.onLine && !pid.startsWith('pay_')) {
        try {
          await sb.from('payout_requests').update({ status: nextStatus }).eq('id', pid);
        } catch (_) {}
      }
      const localList = readLocalPayouts();
      const idx = localList.findIndex(x => x.id === pid);
      if (idx !== -1) {
        localList[idx].status = nextStatus;
        writeLocalPayouts(localList);
      }
      const sIdx = S.payouts.findIndex(x => x.id === pid);
      if (sIdx !== -1) S.payouts[sIdx].status = nextStatus;

      renderAdminDashboard();
      toast(nextStatus === 'paid' ? 'تم تأكيد تحويل أرباح العامل ✔' : 'تم رفض طلب السحب وإعادة المبلغ لرصيد العامل.');
    });
  }

  async function adminVerifyWorker(workerId, verified) {
    const wid = safeId(workerId);
    if (!wid) return;
    await withLock('adm_verify_' + wid, null, async () => {
      const { error } = await sb.from('workers').update({ verified: !!verified }).eq('id', wid);
      if (error) return fail(error);
      await loadAll();
      toast(verified ? 'تم منح شارة التوثيق للعامل ✔' : 'تم إلغاء شارة التوثيق.');
    });
  }

  async function adminToggleSuspendWorker(workerId, suspended) {
    const wid = safeId(workerId);
    if (!wid) return;
    await withLock('adm_susp_' + wid, null, async () => {
      const { error } = await sb.from('workers').update({ suspended: !!suspended }).eq('id', wid);
      if (error) return fail(error);
      await loadAll();
      toast(suspended ? 'تم إيقاف حساب العامل.' : 'تم إعادة تفعيل حساب العامل ✔');
    });
  }

  async function adminOpenWorkerDoc(workerId) {
    const w = S.workers[safeId(workerId)];
    if (!w || !w.doc_path) return toast('لا توجد وثيقة مرفوعة.');
    const { data, error } = await sb.storage.from('worker-docs').createSignedUrl(w.doc_path, 120);
    if (error || !data || !data.signedUrl) return fail(error || { message: 'تعذر فتح الوثيقة.' });
    window.open(data.signedUrl, '_blank', 'noopener');
  }

  async function adminConfirmEscrow(orderId) {
    const oid = safeId(orderId);
    if (!oid) return;
    await withLock('adm_escrow_' + oid, null, async () => {
      const { error } = await sb.from('orders').update({ escrow_status: 'funded' }).eq('id', oid);
      if (error) return fail(error);
      await loadAll();
      toast('تم تأكيد استلام المبلغ في الضمان ✔');
    });
  }

  async function adminResolveDispute(orderId, targetStatus) {
    const oid = safeId(orderId);
    if (!oid || !['completed', 'cancelled'].includes(targetStatus)) return;
    await withLock('adm_disp_' + oid, null, async () => {
      const { error } = await sb.from('orders').update({ status: targetStatus }).eq('id', oid);
      if (error) return fail(error);
      await loadAll();
      toast('تم حسم النزاع وتحديث حالة الطلب ✔');
    });
  }

  async function adminSaveSettings(e) {
    e.preventDefault();
    const rate = Number($('adminCommissionInput')?.value);
    const info = ($('adminPaymentInfoInput')?.value || '').trim();
    if (!Number.isFinite(rate) || rate < 0 || rate > 50) return toast('أدخل نسبة عمولة بين 0 و 50%.');
    await withLock('adm_settings', $('btnAdminSaveSettings'), async () => {
      const { error } = await sb.from('app_settings').upsert({ id: 'global', commission_rate: rate, payment_info: info });
      if (error) return fail(error);
      await loadAll();
      toast('تم حفظ إعدادات المنصة ✔');
    });
  }

  /* ------------------------------ التهيئة ------------------------------ */
  async function init() {
    loadStoredLocationState();
    S.payouts = readLocalPayouts();
    populateSelects();
    renderCategories();
    header();

    window.addEventListener('online', () => {
      hide('networkBanner');
      switchToOfflineMap(false);
    });
    window.addEventListener('offline', () => {
      show('networkBanner');
      switchToOfflineMap(true);
    });
    if (!navigator.onLine) show('networkBanner');

    setTimeout(async () => {
      const eff = govOf(getEffectiveUserGov());
      prewarmTilesAt(eff.lat, eff.lng, [13, 15]);
      detectNonBaghdadIPHint().catch(() => {});

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(p => {
          if (validCoords(p.coords.latitude, p.coords.longitude)) {
            const g = nearestGov(p.coords.latitude, p.coords.longitude);
            saveVerifiedDeviceLocation(p.coords.latitude, p.coords.longitude, 'gps', g.name, '');
            prewarmTilesAt(p.coords.latitude, p.coords.longitude, [14, 15, 16]);
          }
        }, () => {}, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
      }
    }, 400);

    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      closePayoutModal(); closeAdminPinModal(); closeSupportModal(); closeInAppMapModal(); closeOrderChatModal(); closeWorkerReviewsModal(); closeEditOrderModal(); closeOfferModal(); closeRatingModal(); closePinVerifyModal(); closeDisputeModal(); closeOrderModal();
    });
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !window.supabase) { setBadge('⚠️ غير مهيأ'); toast('ضع SUPABASE_URL و SUPABASE_ANON_KEY في أول ملف app.js'); return; }
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    sb.auth.onAuthStateChange((_ev, session) => { S.user = session ? session.user : null; setTimeout(afterAuth, 0); });
    const { data } = await sb.auth.getSession();
    S.user = data.session ? data.session.user : null;
    await afterAuth();
  }

  Object.assign(window, {
    normalizeDigitsInput, openPortalSelector, enterPortal, openSettingsTab, openAccountTab: openSettingsTab, switchTab, onFilterGovChange, renderCategories,
    openSupportModal, closeSupportModal, resetSupportChat, toggleHumanEscalationBox, askSupportQuickChip, sendSupportMessage, submitHumanSupportTicket, copyLastSupportTicket,
    openOrderModal, openOrderModalBySpec, closeOrderModal, onOrderSpecialtyChange, onOrderGovChange, toggleOrderMapLayer, toggleExpandPickerMap, locateCustomerGPS, submitOrder,
    openLiveTrackOrder, toggleWorkerLiveBroadcast, requestWorkerLocationPing, focusTrackedWorker,
    openInAppMapByOrder, openInAppMapModal, closeInAppMapModal, focusInAppTarget, focusInAppMyLocation, toggleInAppMapLayer,
    openEditOrderModal, closeEditOrderModal, submitEditOrder, cancelCustomerOrder, setCustomerStatusFilter, acceptWorkerOffer, callWorker,
    openWorkerReviewsModal, closeWorkerReviewsModal, toggleWorkerAvailability,
    setWorkerScope, setWorkerStatusFilter, openOfferModal, closeOfferModal, submitWorkerOffer, withdrawWorkerOffer,
    openPinVerifyModal, closePinVerifyModal, submitOrderPinVerification,
    openRatingModal, closeRatingModal, setRatingStars, submitWorkerRating, openDisputeModal, closeDisputeModal, submitDisputeTicket,
    openOrderChatModal, closeOrderChatModal, useQuickReply, sendOrderChatMessage, registerWorker,
    openPayoutModal, closePayoutModal, fillMaxPayoutAmount, submitPayoutRequest,
    manualCloudSync, signInCloud, signUpCloud, sendMagicLinkCloud, resetPasswordCloud, signOutCloud, saveAccountProfile,
    openAdminGate, closeAdminPinModal, submitAdminPin, setAdminTab, adminProcessPayout, adminVerifyWorker, adminToggleSuspendWorker, adminOpenWorkerDoc, adminConfirmEscrow, adminResolveDispute, adminSaveSettings
  });

  document.addEventListener('DOMContentLoaded', init);
})();
