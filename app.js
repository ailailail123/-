/* ==========================================================================
   عمّال العراق 🇮🇶 — app.js (الإصدار السحابي المتكامل)
   يتضمن:
   - المزامنة السحابية اللحظية عبر Supabase (Realtime + Postgres + Auth)
   - دمج ذكي للعروض والرسائل لمنع تضارب البيانات بين الأجهزة
   - تعديل الطلب وسحب العرض + المحادثة السريعة + الخرائط + المحفظة + الإدارة
   ========================================================================== */

(function () {
  'use strict';

  // ضع رابط ومفتاح Supabase هنا ليعمل الربط تلقائياً على جميع الأجهزة فوراً:
  const DEFAULT_SUPABASE_CONFIG = {
    url: '', // مثال: 'https://your-project.supabase.co'
    anonKey: '' // مثال: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
  };

  const STORAGE_KEY = 'iraq_workers_app_state_v3';
  const CLOUD_CFG_KEY = 'iraq_workers_supabase_cfg_v1';
  const ADMIN_PIN_CODES = ['2026', '1234'];
  const SYNC_CHANNEL_NAME = 'iraq_workers_realtime_v3';

  const GOVERNORATES = [
    { name: 'بغداد', lat: 33.3152, lng: 44.3661 },
    { name: 'البصرة', lat: 30.5085, lng: 47.7804 },
    { name: 'نينوى', lat: 36.3489, lng: 43.1577 },
    { name: 'أربيل', lat: 36.1911, lng: 44.0092 },
    { name: 'السليمانية', lat: 35.5613, lng: 45.4309 },
    { name: 'دهوك', lat: 36.8669, lng: 42.9503 },
    { name: 'كركوك', lat: 35.4681, lng: 44.3922 },
    { name: 'الأنبار', lat: 33.4258, lng: 43.2992 },
    { name: 'بابل', lat: 32.4637, lng: 44.4196 },
    { name: 'كربلاء', lat: 32.6160, lng: 44.0249 },
    { name: 'النجف', lat: 32.0000, lng: 44.3360 },
    { name: 'ديالى', lat: 33.7540, lng: 44.6052 },
    { name: 'واسط', lat: 32.5128, lng: 45.8182 },
    { name: 'صلاح الدين', lat: 34.5978, lng: 43.6793 },
    { name: 'ذي قار', lat: 31.0439, lng: 46.2573 },
    { name: 'ميسان', lat: 31.8356, lng: 47.1448 },
    { name: 'الديوانية', lat: 31.9879, lng: 44.9247 },
    { name: 'المثنى', lat: 31.3188, lng: 45.2806 }
  ];

  const SPECIALTIES = [
    { id: 'electric', name: 'كهربائي منازل', icon: '⚡', min: 15000, max: 50000 },
    { id: 'plumbing', name: 'سباك وتأسيسات صحية', icon: '🚰', min: 15000, max: 60000 },
    { id: 'ac', name: 'تبريد وتكييف (سبلت)', icon: '❄️', min: 20000, max: 75000 },
    { id: 'cleaning', name: 'تنظيف منازل ومكاتب', icon: '🧹', min: 25000, max: 80000 },
    { id: 'appliances', name: 'تصليح أجهزة منزلية', icon: '🧺', min: 15000, max: 55000 },
    { id: 'construction', name: 'بناء وترميم وسيراميك', icon: '🧱', min: 35000, max: 150000 },
    { id: 'metalwork', name: 'حدادة وألمنيوم', icon: '🔩', min: 25000, max: 120000 },
    { id: 'carpentry', name: 'نجارة وأثاث', icon: '🪚', min: 20000, max: 90000 },
    { id: 'moving', name: 'نقل أثاث وحمّالين', icon: '🚚', min: 40000, max: 150000 },
    { id: 'painting', name: 'صباغة وديكور', icon: '🎨', min: 30000, max: 120000 },
    { id: 'security', name: 'ستلايت وكاميرات مراقبة', icon: '📡', min: 15000, max: 65000 },
    { id: 'car', name: 'كهرباء وميكانيك متنقل', icon: '🚗', min: 20000, max: 75000 },
    { id: 'garden', name: 'تنسيق حدائق', icon: '🌿', min: 20000, max: 70000 },
    { id: 'tech', name: 'صيانة حاسبات وشبكات', icon: '💻', min: 15000, max: 50000 },
    { id: 'general', name: 'أعمال يدوية ومساعدة', icon: '🛠️', min: 15000, max: 45000 }
  ];

  const STATUS_META = {
    open: { label: 'بانتظار العروض', badge: 'bg-amber-100 text-amber-900 border-amber-200' },
    assigned: { label: 'تم اختيار العامل', badge: 'bg-sky-100 text-sky-900 border-sky-200' },
    in_progress: { label: 'قيد التنفيذ', badge: 'bg-indigo-100 text-indigo-900 border-indigo-200' },
    completed: { label: 'مكتمل', badge: 'bg-emerald-100 text-emerald-900 border-emerald-200' },
    disputed: { label: 'نزاع قيد المراجعة', badge: 'bg-rose-100 text-rose-900 border-rose-200' },
    cancelled: { label: 'ملغي', badge: 'bg-slate-200 text-slate-700 border-slate-300' }
  };

  let state = loadState();
  let ui = {
    role: null,
    activeTab: 'portal',
    adminUnlocked: false,
    soundEnabled: true,
    cloudConnected: false,
    customerFilter: 'all',
    workerScope: 'available',
    workerFilter: 'all',
    workerCoords: null,
    liveWatchId: null,
    lastGpsCloudPush: 0,
    activeChatOrderId: null,
    editingOrderId: null,
    offeringOrderId: null,
    escrowOrderId: null,
    ratingOrderId: null,
    ratingStars: 5,
    pinOrderId: null,
    pinActionType: null,
    disputeOrderId: null,
    trackingOrderId: null,
    pickerCoords: null,
    pickerSatellite: false,
    trackingSatellite: false
  };

  let pickerMap = null;
  let pickerMarker = null;
  let pickerTileLayer = null;
  let trackingMap = null;
  let trackingTileLayer = null;
  let trackingLayers = [];
  let syncChannel = null;
  let supabaseClient = null;
  let supabaseRealtimeChannel = null;

  function defaultState() {
    return {
      commissionRate: 10,
      userAccount: {
        email: '',
        loggedIn: false,
        name: '',
        phone: '',
        gov: 'بغداد'
      },
      savedAddresses: [],
      workers: [],
      activeWorkerId: null,
      orders: [],
      walletLedger: []
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed, {
        userAccount: Object.assign(defaultState().userAccount, parsed.userAccount || {}),
        savedAddresses: Array.isArray(parsed.savedAddresses) ? parsed.savedAddresses : [],
        workers: Array.isArray(parsed.workers) ? parsed.workers : [],
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        walletLedger: Array.isArray(parsed.walletLedger) ? parsed.walletLedger : []
      });
    } catch (_) {
      return defaultState();
    }
  }

  function saveState(broadcastLocal = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (broadcastLocal && syncChannel) {
        syncChannel.postMessage({ type: 'state_updated', ts: Date.now() });
      }
    } catch (_) {
      showToast('تعذر حفظ البيانات محلياً — تأكد من مساحة المتصفح.');
    }
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatIQD(amount) {
    const n = Math.round(Number(amount) || 0);
    return n.toLocaleString('en-US') + ' د.ع';
  }

  function formatDateTime(dtStr) {
    if (!dtStr) return 'غير محدد';
    try {
      const d = new Date(dtStr);
      if (Number.isNaN(d.getTime())) return esc(dtStr);
      return d.toLocaleString('ar-IQ', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return esc(dtStr);
    }
  }

  function isValidIraqiPhone(phone) {
    return /^07[3-9]\d{8}$/.test(String(phone || '').trim());
  }

  function genId(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  function genPin4() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  function getGovCoords(govName) {
    return GOVERNORATES.find(g => g.name === govName) || GOVERNORATES[0];
  }

  function getSpecialtyMeta(nameOrId) {
    return SPECIALTIES.find(s => s.name === nameOrId || s.id === nameOrId) || SPECIALTIES[SPECIALTIES.length - 1];
  }

  function getActiveWorker() {
    if (!state.workers.length) return null;
    return state.workers.find(w => w.id === state.activeWorkerId) || state.workers[0];
  }

  function calcDistanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function playAlertTone() {
    if (!ui.soundEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(740, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(980, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.23);
    } catch (_) {}
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3400);
  }

  window.toggleSoundNotifications = function () {
    ui.soundEnabled = !ui.soundEnabled;
    const btn = document.getElementById('soundToggleBtn');
    if (btn) btn.textContent = ui.soundEnabled ? '🔔' : '🔕';
    if (ui.soundEnabled) playAlertTone();
    showToast(ui.soundEnabled ? 'تم تفعيل التنبيهات الصوتية' : 'تم كتم التنبيهات الصوتية');
  };

  /* ==========================================================================
     محرك المزامنة السحابية اللحظية (Supabase Realtime + Postgres + Auth)
     ========================================================================== */
  function getCloudConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(CLOUD_CFG_KEY) || '{}');
      const url = (saved.url || DEFAULT_SUPABASE_CONFIG.url || '').trim();
      const anonKey = (saved.anonKey || DEFAULT_SUPABASE_CONFIG.anonKey || '').trim();
      if (url && anonKey) return { url, anonKey };
    } catch (_) {}
    return null;
  }

  function updateCloudSyncBadge(status, label) {
    const badge = document.getElementById('cloudSyncBadge');
    const adminText = document.getElementById('adminCloudStatusText');
    if (badge) {
      badge.textContent = label;
      badge.className = 'text-[11px] px-2.5 py-1 rounded-full font-bold ' + (
        status === 'connected'
          ? 'bg-emerald-500/25 text-emerald-100 border border-emerald-400/40'
          : status === 'syncing'
          ? 'bg-amber-400/25 text-amber-100 border border-amber-300/40'
          : 'bg-white/15 text-teal-100'
      );
    }
    if (adminText) {
      adminText.textContent = label;
    }
  }

  let supabaseSdkPromise = null;
  function ensureSupabaseSdkLoaded() {
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      return Promise.resolve(window.supabase);
    }
    if (supabaseSdkPromise) return supabaseSdkPromise;

    supabaseSdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
      script.onload = () => resolve(window.supabase);
      script.onerror = () => reject(new Error('Supabase SDK load failed'));
      document.head.appendChild(script);
    });
    return supabaseSdkPromise;
  }

  // دمج ذكي لبيانات الطلب لمنع فقدان أي عرض أو رسالة عند التعديل المتزامن من جهازين
  function mergeOrderRecord(localOrder, remoteOrder) {
    if (!localOrder) return remoteOrder;
    if (!remoteOrder) return localOrder;

    const offersMap = new Map();
    (localOrder.offers || []).forEach(o => offersMap.set(o.id, o));
    (remoteOrder.offers || []).forEach(o => offersMap.set(o.id, o));

    const msgsMap = new Map();
    (localOrder.messages || []).forEach(m => msgsMap.set(m.id, m));
    (remoteOrder.messages || []).forEach(m => {
      const prev = msgsMap.get(m.id);
      msgsMap.set(
        m.id,
        prev
          ? Object.assign({}, prev, m, {
              readByCustomer: Boolean(prev.readByCustomer || m.readByCustomer),
              readByWorker: Boolean(prev.readByWorker || m.readByWorker)
            })
          : m
      );
    });

    const mergedMessages = Array.from(msgsMap.values()).sort(
      (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
    );

    return Object.assign({}, localOrder, remoteOrder, {
      offers: Array.from(offersMap.values()),
      messages: mergedMessages
    });
  }

  async function initSupabaseCloud() {
    const cfg = getCloudConfig();
    if (!cfg) {
      ui.cloudConnected = false;
      updateCloudSyncBadge('local', '📴 محلي');
      return;
    }

    updateCloudSyncBadge('syncing', '⏳ جاري الربط...');

    try {
      const sdk = await ensureSupabaseSdkLoaded();
      if (supabaseRealtimeChannel && supabaseClient) {
        await supabaseClient.removeChannel(supabaseRealtimeChannel);
        supabaseRealtimeChannel = null;
      }

      supabaseClient = sdk.createClient(cfg.url, cfg.anonKey, {
        realtime: { params: { eventsPerSecond: 10 } }
      });

      const { data: sessionData } = await supabaseClient.auth.getSession();
      if (sessionData?.session?.user?.email) {
        state.userAccount.email = sessionData.session.user.email;
        state.userAccount.loggedIn = true;
      }

      await pullAllFromCloud();
      subscribeToCloudRealtime();

      ui.cloudConnected = true;
      updateCloudSyncBadge('connected', '☁️ متصل سحابياً');
    } catch (_) {
      ui.cloudConnected = false;
      updateCloudSyncBadge('local', '⚠️ تعذر الربط');
    }
  }

  async function pullAllFromCloud() {
    if (!supabaseClient) return;

    const [ordersRes, workersRes, ledgerRes, settingsRes] = await Promise.all([
      supabaseClient.from('orders').select('id, data, updated_at'),
      supabaseClient.from('workers').select('id, data, updated_at'),
      supabaseClient.from('wallet_ledger').select('id, data, updated_at'),
      supabaseClient.from('app_settings').select('id, commission_rate').eq('id', 'global').maybeSingle()
    ]);

    if (!ordersRes.error && Array.isArray(ordersRes.data)) {
      const remoteIds = new Set();
      ordersRes.data.forEach(row => {
        if (!row?.data?.id) return;
        remoteIds.add(row.data.id);
        const idx = state.orders.findIndex(o => o.id === row.data.id);
        if (idx >= 0) {
          state.orders[idx] = mergeOrderRecord(state.orders[idx], row.data);
        } else {
          state.orders.push(row.data);
        }
      });
      state.orders.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }

    if (!workersRes.error && Array.isArray(workersRes.data)) {
      workersRes.data.forEach(row => {
        if (!row?.data?.id) return;
        const idx = state.workers.findIndex(w => w.id === row.data.id);
        if (idx >= 0) {
          state.workers[idx] = Object.assign({}, state.workers[idx], row.data);
        } else {
          state.workers.push(row.data);
        }
      });
    }

    if (!ledgerRes.error && Array.isArray(ledgerRes.data)) {
      ledgerRes.data.forEach(row => {
        if (!row?.data?.id) return;
        const idx = state.walletLedger.findIndex(t => t.id === row.data.id);
        if (idx >= 0) {
          state.walletLedger[idx] = row.data;
        } else {
          state.walletLedger.push(row.data);
        }
      });
      state.walletLedger.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }

    if (!settingsRes.error && settingsRes.data && typeof settingsRes.data.commission_rate === 'number') {
      state.commissionRate = settingsRes.data.commission_rate;
    }

    saveState(false);
    refreshCurrentView();
  }

  function subscribeToCloudRealtime() {
    if (!supabaseClient) return;

    supabaseRealtimeChannel = supabaseClient
      .channel('iraq-workers-cloud-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, payload => {
        if (payload.eventType === 'DELETE' && payload.old?.id) {
          state.orders = state.orders.filter(o => o.id !== payload.old.id);
        } else if (payload.new?.data?.id) {
          const incoming = payload.new.data;
          const idx = state.orders.findIndex(o => o.id === incoming.id);
          if (idx >= 0) {
            const prevMsgsLen = (state.orders[idx].messages || []).length;
            const prevOffersLen = (state.orders[idx].offers || []).length;
            state.orders[idx] = mergeOrderRecord(state.orders[idx], incoming);
            if (
              (state.orders[idx].messages || []).length > prevMsgsLen ||
              (state.orders[idx].offers || []).length > prevOffersLen
            ) {
              playAlertTone();
            }
          } else {
            state.orders.unshift(incoming);
            playAlertTone();
          }
        }
        saveState(false);
        refreshCurrentView();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'workers' }, payload => {
        if (payload.eventType === 'DELETE' && payload.old?.id) {
          state.workers = state.workers.filter(w => w.id !== payload.old.id);
        } else if (payload.new?.data?.id) {
          const incoming = payload.new.data;
          const idx = state.workers.findIndex(w => w.id === incoming.id);
          if (idx >= 0) state.workers[idx] = incoming;
          else state.workers.unshift(incoming);
        }
        saveState(false);
        refreshCurrentView();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wallet_ledger' }, payload => {
        if (payload.new?.data?.id) {
          const incoming = payload.new.data;
          const idx = state.walletLedger.findIndex(t => t.id === incoming.id);
          if (idx >= 0) state.walletLedger[idx] = incoming;
          else state.walletLedger.unshift(incoming);
          saveState(false);
          refreshCurrentView();
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_settings' }, payload => {
        if (payload.new && typeof payload.new.commission_rate === 'number') {
          state.commissionRate = payload.new.commission_rate;
          saveState(false);
          refreshCurrentView();
        }
      })
      .subscribe(status => {
        if (status === 'SUBSCRIBED') {
          ui.cloudConnected = true;
          updateCloudSyncBadge('connected', '☁️ متصل سحابياً');
        }
      });
  }

  async function syncOrderToCloud(order) {
    if (!supabaseClient || !ui.cloudConnected || !order) return;
    try {
      await supabaseClient.from('orders').upsert({
        id: order.id,
        data: order,
        updated_at: new Date().toISOString()
      });
    } catch (_) {}
  }

  async function deleteOrderFromCloud(orderId) {
    if (!supabaseClient || !ui.cloudConnected || !orderId) return;
    try {
      await supabaseClient.from('orders').delete().eq('id', orderId);
    } catch (_) {}
  }

  async function syncWorkerToCloud(worker) {
    if (!supabaseClient || !ui.cloudConnected || !worker) return;
    try {
      await supabaseClient.from('workers').upsert({
        id: worker.id,
        data: worker,
        updated_at: new Date().toISOString()
      });
    } catch (_) {}
  }

  async function deleteWorkerFromCloud(workerId) {
    if (!supabaseClient || !ui.cloudConnected || !workerId) return;
    try {
      await supabaseClient.from('workers').delete().eq('id', workerId);
    } catch (_) {}
  }

  async function syncLedgerToCloud(tx) {
    if (!supabaseClient || !ui.cloudConnected || !tx) return;
    try {
      await supabaseClient.from('wallet_ledger').upsert({
        id: tx.id,
        data: tx,
        updated_at: new Date().toISOString()
      });
    } catch (_) {}
  }

  async function syncSettingsToCloud() {
    if (!supabaseClient || !ui.cloudConnected) return;
    try {
      await supabaseClient.from('app_settings').upsert({
        id: 'global',
        commission_rate: Number(state.commissionRate) || 10,
        updated_at: new Date().toISOString()
      });
    } catch (_) {}
  }

  window.pushAllLocalToCloud = async function () {
    if (!supabaseClient || !ui.cloudConnected) {
      showToast('يرجى ربط Supabase أولاً قبل رفع البيانات.');
      return;
    }
    showToast('جاري مزامنة جميع البيانات للسحابة...');
    try {
      if (state.orders.length) {
        await supabaseClient.from('orders').upsert(
          state.orders.map(o => ({ id: o.id, data: o, updated_at: new Date().toISOString() }))
        );
      }
      if (state.workers.length) {
        await supabaseClient.from('workers').upsert(
          state.workers.map(w => ({ id: w.id, data: w, updated_at: new Date().toISOString() }))
        );
      }
      if (state.walletLedger.length) {
        await supabaseClient.from('wallet_ledger').upsert(
          state.walletLedger.map(t => ({ id: t.id, data: t, updated_at: new Date().toISOString() }))
        );
      }
      await syncSettingsToCloud();
      showToast('تمت مزامنة جميع البيانات المحلية مع السحابة بنجاح ☁️✔');
    } catch (_) {
      showToast('حدث خطأ أثناء رفع البيانات — تأكد من تنفيذ كود SQL في Supabase.');
    }
  };

  window.saveSupabaseSettingsFromAdmin = async function () {
    const url = document.getElementById('sbUrlInput')?.value.trim();
    const anonKey = document.getElementById('sbKeyInput')?.value.trim();
    if (!url || !anonKey) {
      showToast('أدخل Project URL و anon public key أولاً.');
      return;
    }
    localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify({ url, anonKey }));
    await initSupabaseCloud();
    if (ui.cloudConnected) {
      showToast('تم الربط السحابي بنجاح! البيانات تتزامن الآن بين الأجهزة ☁️✔');
    } else {
      showToast('تعذر الاتصال — تحقق من صحة الرابط والمفتاح.');
    }
  };

  window.disconnectSupabaseCloud = async function () {
    localStorage.removeItem(CLOUD_CFG_KEY);
    if (supabaseRealtimeChannel && supabaseClient) {
      await supabaseClient.removeChannel(supabaseRealtimeChannel);
    }
    supabaseClient = null;
    supabaseRealtimeChannel = null;
    ui.cloudConnected = false;
    updateCloudSyncBadge('local', '📴 محلي');
    showToast('تم فصل الربط السحابي والعودة للوضع المحلي.');
  };

  /* -------------------- تحميل خرائط Leaflet تلقائياً -------------------- */
  let leafletPromise = null;
  function ensureLeafletLoaded() {
    if (window.L) return Promise.resolve(window.L);
    if (leafletPromise) return leafletPromise;

    leafletPromise = new Promise((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);

      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = () => resolve(window.L);
      script.onerror = () => reject(new Error('Leaflet load failed'));
      document.head.appendChild(script);
    });
    return leafletPromise;
  }

  function createTileLayer(L, isSatellite) {
    if (isSatellite) {
      return L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 19, attribution: 'Esri Satellite' }
      );
    }
    return L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: 'OpenStreetMap'
    });
  }

  /* -------------------- التنقل بين البوابات والأقسام -------------------- */
  const ALL_VIEWS = [
    'view-portal',
    'view-customer-home',
    'view-customer-orders',
    'view-customer-account',
    'view-worker-jobs',
    'view-worker-profile',
    'view-worker-earnings',
    'view-admin'
  ];

  function hideAllViews() {
    ALL_VIEWS.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
  }

  function updateHeaderAndNav() {
    const modeBadge = document.getElementById('modeBadge');
    const changeBtn = document.getElementById('changeModeBtn');
    const navCust = document.getElementById('nav-customer');
    const navWork = document.getElementById('nav-worker');

    navCust.classList.add('hidden');
    navWork.classList.add('hidden');

    if (!ui.role) {
      modeBadge.classList.add('hidden');
      changeBtn.classList.add('hidden');
      return;
    }

    modeBadge.classList.remove('hidden');
    changeBtn.classList.remove('hidden');

    if (ui.role === 'customer') {
      modeBadge.textContent = 'وضع الزبون 🙋‍♂️';
      navCust.classList.remove('hidden');
    } else if (ui.role === 'worker') {
      const aw = getActiveWorker();
      modeBadge.textContent = aw ? `العامل: ${aw.name}` : 'وضع العامل 👷';
      navWork.classList.remove('hidden');
    } else if (ui.role === 'admin') {
      modeBadge.textContent = 'الإدارة 🔒';
    }

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === ui.activeTab);
    });

    updateBadges();
  }

  function updateBadges() {
    const custBadge = document.getElementById('badge-customer-orders');
    const workBadge = document.getElementById('badge-worker-jobs');

    const custActionCount = state.orders.filter(o => {
      const unread = (o.messages || []).filter(m => m.senderRole === 'worker' && !m.readByCustomer).length;
      return (o.status === 'open' && (o.offers || []).length > 0) || unread > 0;
    }).length;

    if (custBadge) {
      custBadge.textContent = String(custActionCount);
      custBadge.classList.toggle('hidden', custActionCount === 0);
    }

    const aw = getActiveWorker();
    const workActionCount = state.orders.filter(o => {
      const unread = (o.messages || []).filter(m => m.senderRole === 'customer' && !m.readByWorker).length;
      const relevantOpen = o.status === 'open' && (!aw || !aw.gov || o.gov === aw.gov);
      const isMine = aw && o.assignedWorkerId === aw.id && ['assigned', 'in_progress'].includes(o.status);
      return relevantOpen || isMine || unread > 0;
    }).length;

    if (workBadge) {
      workBadge.textContent = String(workActionCount);
      workBadge.classList.toggle('hidden', workActionCount === 0);
    }
  }

  window.openPortalSelector = function () {
    ui.role = null;
    ui.activeTab = 'portal';
    hideAllViews();
    document.getElementById('view-portal').classList.remove('hidden');
    updateHeaderAndNav();
  };

  window.enterPortal = function (role) {
    ui.role = role;
    if (role === 'customer') {
      switchTab('customer-home');
    } else if (role === 'worker') {
      const aw = getActiveWorker();
      switchTab(aw ? 'worker-jobs' : 'worker-profile');
      if (!aw) showToast('أهلاً بك! أنشئ ملفك المهني أولاً لتتمكن من تقديم العروض.');
    }
  };

  window.openAccountTab = function () {
    switchTab('customer-account');
  };

  window.switchTab = function (tabName) {
    ui.activeTab = tabName;
    hideAllViews();
    const target = document.getElementById('view-' + tabName);
    if (target) target.classList.remove('hidden');
    updateHeaderAndNav();

    if (tabName === 'customer-home') {
      renderSavedAddresses();
      renderCategories();
    } else if (tabName === 'customer-orders') {
      renderCustomerOrders();
    } else if (tabName === 'customer-account') {
      renderAccountView();
    } else if (tabName === 'worker-jobs') {
      renderWorkerJobs();
    } else if (tabName === 'worker-profile') {
      renderWorkerProfileView();
    } else if (tabName === 'worker-earnings') {
      renderWorkerEarnings();
    } else if (tabName === 'admin') {
      renderAdminView();
    }
  };

  /* -------------------- واجهة الزبون: الرئيسية والعناوين -------------------- */
  function populateSelects() {
    const govSelectIds = ['filterGov', 'profGov', 'wGov', 'oGov', 'editOGov'];
    govSelectIds.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const keepFirst = id === 'filterGov';
      el.innerHTML = keepFirst ? '<option value="">كل محافظات العراق (18 محافظة)</option>' : '';
      GOVERNORATES.forEach(g => {
        const opt = document.createElement('option');
        opt.value = g.name;
        opt.textContent = g.name;
        el.appendChild(opt);
      });
    });

    ['oSpecialty', 'editOSpecialty'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.innerHTML = '';
      SPECIALTIES.forEach(sp => {
        const opt = document.createElement('option');
        opt.value = sp.name;
        opt.textContent = `${sp.icon} ${sp.name}`;
        el.appendChild(opt);
      });
    });

    const wSpecsBox = document.getElementById('wSpecialtiesCheckboxes');
    if (wSpecsBox) {
      wSpecsBox.innerHTML = SPECIALTIES.map(
        sp => `
        <label class="flex items-center gap-2 p-2 rounded-xl border border-slate-200 hover:border-teal-500 bg-slate-50/70 text-xs font-bold cursor-pointer">
          <input type="checkbox" name="wSpec" value="${esc(sp.name)}" class="accent-teal-700 w-4 h-4" />
          <span>${sp.icon} ${esc(sp.name)}</span>
        </label>`
      ).join('');
    }
  }

  window.renderCategories = function () {
    const q = (document.getElementById('searchSpecialty')?.value || '').trim().toLowerCase();
    const gov = document.getElementById('filterGov')?.value || '';
    const grid = document.getElementById('categoriesGrid');
    const countEl = document.getElementById('catCount');
    if (!grid) return;

    const filtered = SPECIALTIES.filter(sp => !q || sp.name.toLowerCase().includes(q));
    if (countEl) countEl.textContent = `${filtered.length} تخصص`;

    grid.innerHTML = filtered
      .map(sp => {
        const workersCount = state.workers.filter(
          w => !w.suspended && (w.specialties || []).includes(sp.name) && (!gov || w.gov === gov)
        ).length;
        return `
        <button type="button" onclick="openOrderModal('${esc(sp.name)}')"
          class="bg-white hover:border-teal-600 border border-slate-200/90 rounded-2xl p-3.5 text-right shadow-sm hover:shadow transition flex flex-col justify-between gap-2">
          <div class="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center text-xl">
            ${sp.icon}
          </div>
          <div>
            <div class="font-extrabold text-xs sm:text-sm text-slate-900 leading-snug">${esc(sp.name)}</div>
            <div class="text-[10px] text-slate-500 mt-0.5">
              ${workersCount > 0 ? `${workersCount} عامل متاح` : 'اطلب واستقبل العروض'}
            </div>
          </div>
        </button>`;
      })
      .join('');
  };

  function renderSavedAddresses() {
    const bar = document.getElementById('savedAddressesBar');
    const list = document.getElementById('savedAddressesList');
    if (!bar || !list) return;

    if (!state.savedAddresses.length) {
      bar.classList.add('hidden');
      return;
    }

    bar.classList.remove('hidden');
    list.innerHTML = state.savedAddresses
      .map(
        (addr, idx) => `
      <div class="inline-flex items-center gap-1.5 bg-teal-50 border border-teal-200 text-teal-900 rounded-xl px-2.5 py-1.5 text-xs font-bold">
        <button type="button" onclick="quickOrderFromSavedAddress(${idx})" class="hover:underline">
          📍 ${esc(addr.gov)} - ${esc(addr.area)}
        </button>
        <button type="button" onclick="deleteSavedAddress(${idx})" aria-label="حذف" class="text-teal-600 hover:text-rose-600 px-1">&times;</button>
      </div>`
      )
      .join('');
  }

  window.quickOrderFromSavedAddress = function (idx) {
    const addr = state.savedAddresses[idx];
    if (!addr) return;
    openOrderModal();
    document.getElementById('oGov').value = addr.gov;
    document.getElementById('oArea').value = addr.area;
    if (addr.lat && addr.lng) {
      ui.pickerCoords = { lat: addr.lat, lng: addr.lng };
      updatePickerMarker(addr.lat, addr.lng, true);
    }
  };

  window.deleteSavedAddress = function (idx) {
    state.savedAddresses.splice(idx, 1);
    saveState();
    renderSavedAddresses();
  };

  /* -------------------- نافذة إنشاء طلب جديد + الخريطة -------------------- */
  window.openOrderModal = function (preselectedSpecialty) {
    const modal = document.getElementById('orderModal');
    if (!modal) return;

    const prof = state.userAccount;
    const filterGov = document.getElementById('filterGov')?.value;
    document.getElementById('oCustomer').value = prof.name || '';
    document.getElementById('oPhone').value = prof.phone || '';

    const chosenGov = filterGov || prof.gov || 'بغداد';
    document.getElementById('oGov').value = chosenGov;

    if (preselectedSpecialty) {
      document.getElementById('oSpecialty').value = preselectedSpecialty;
    }
    onOrderSpecialtyChange(document.getElementById('oSpecialty').value);

    const nowPlus1h = new Date(Date.now() + 60 * 60 * 1000);
    const localIso = new Date(nowPlus1h.getTime() - nowPlus1h.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    document.getElementById('oTime').value = localIso;
    document.getElementById('oDetails').value = '';
    document.getElementById('oAttachment').value = '';

    modal.classList.remove('hidden');

    const govObj = getGovCoords(chosenGov);
    ui.pickerCoords = { lat: govObj.lat, lng: govObj.lng };
    initOrderPickerMap(govObj.lat, govObj.lng);
  };

  window.closeOrderModal = function () {
    document.getElementById('orderModal')?.classList.add('hidden');
  };

  window.onOrderSpecialtyChange = function (val) {
    const sp = getSpecialtyMeta(val);
    const hint = document.getElementById('priceGuideHint');
    if (hint) {
      hint.textContent = `السعر الاسترشادي: ${formatIQD(sp.min)} – ${formatIQD(sp.max)}`;
    }
  };

  window.onOrderGovChange = function (govName) {
    const govObj = getGovCoords(govName);
    ui.pickerCoords = { lat: govObj.lat, lng: govObj.lng };
    updatePickerMarker(govObj.lat, govObj.lng, true);
  };

  function initOrderPickerMap(lat, lng) {
    ensureLeafletLoaded()
      .then(L => {
        const container = document.getElementById('orderPickerMap');
        if (!container) return;

        if (!pickerMap) {
          pickerMap = L.map('orderPickerMap', { zoomControl: true }).setView([lat, lng], 13);
          pickerTileLayer = createTileLayer(L, ui.pickerSatellite).addTo(pickerMap);
          pickerMarker = L.marker([lat, lng], { draggable: true }).addTo(pickerMap);

          pickerMarker.on('dragend', () => {
            const pos = pickerMarker.getLatLng();
            ui.pickerCoords = { lat: pos.lat, lng: pos.lng };
            updatePinStatusText(pos.lat, pos.lng);
          });

          pickerMap.on('click', e => {
            ui.pickerCoords = { lat: e.latlng.lat, lng: e.latlng.lng };
            updatePickerMarker(e.latlng.lat, e.latlng.lng, false);
          });
        } else {
          updatePickerMarker(lat, lng, true);
        }

        setTimeout(() => pickerMap && pickerMap.invalidateSize(), 180);
      })
      .catch(() => {
        const status = document.getElementById('orderPinStatus');
        if (status) status.textContent = 'تم حفظ المحافظة والمنطقة (تعذر تحميل الخريطة التفاعلية).';
      });
  }

  function updatePickerMarker(lat, lng, recenter) {
    if (pickerMarker) pickerMarker.setLatLng([lat, lng]);
    if (pickerMap && recenter) pickerMap.setView([lat, lng], 14);
    updatePinStatusText(lat, lng);
  }

  function updatePinStatusText(lat, lng) {
    const status = document.getElementById('orderPinStatus');
    if (status) {
      status.textContent = `تم تحديد الإحداثيات: ${lat.toFixed(5)}, ${lng.toFixed(5)} ✔`;
    }
  }

  window.toggleOrderMapLayer = function () {
    ui.pickerSatellite = !ui.pickerSatellite;
    if (pickerMap && window.L) {
      if (pickerTileLayer) pickerMap.removeLayer(pickerTileLayer);
      pickerTileLayer = createTileLayer(window.L, ui.pickerSatellite).addTo(pickerMap);
    }
  };

  window.locateCustomerGPS = function () {
    if (!navigator.geolocation) {
      showToast('المتصفح لا يدعم تحديد الموقع التلقائي.');
      return;
    }
    showToast('جاري تحديد موقعك بدقة...');
    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude, longitude } = pos.coords;
        ui.pickerCoords = { lat: latitude, lng: longitude };
        updatePickerMarker(latitude, longitude, true);
        showToast('تم التقاط موقعك بنجاح ✔');
      },
      () => showToast('تعذر الوصول إلى GPS — يمكنك النقر مباشرة على الخريطة.')
    );
  };

  window.submitOrder = function (e) {
    e.preventDefault();
    const customerName = document.getElementById('oCustomer').value.trim();
    const phone = document.getElementById('oPhone').value.trim();
    const specialty = document.getElementById('oSpecialty').value;
    const gov = document.getElementById('oGov').value;
    const area = document.getElementById('oArea').value.trim();
    const time = document.getElementById('oTime').value;
    const paymentMethod = document.getElementById('oPaymentMethod').value;
    const details = document.getElementById('oDetails').value.trim();
    const fileInput = document.getElementById('oAttachment');

    if (!isValidIraqiPhone(phone)) {
      showToast('يرجى إدخال رقم هاتف عراقي صحيح (11 رقماً يبدأ بـ 07).');
      return;
    }

    const attachmentName = fileInput?.files?.[0]?.name || '';
    const coords = ui.pickerCoords || getGovCoords(gov);

    const newOrder = {
      id: genId('ord'),
      customerName,
      phone,
      specialty,
      gov,
      area,
      time,
      paymentMethod,
      details,
      attachmentName,
      coords: { lat: coords.lat, lng: coords.lng },
      status: 'open',
      offers: [],
      messages: [],
      assignedWorkerId: null,
      assignedWorkerName: '',
      agreedPrice: 0,
      escrowStatus: paymentMethod.includes('نقداً') ? 'cash' : 'unpaid',
      startPin: genPin4(),
      completePin: genPin4(),
      rating: null,
      dispute: null,
      workerLiveCoords: null,
      createdAt: new Date().toISOString()
    };

    state.orders.unshift(newOrder);

    if (!state.userAccount.name) state.userAccount.name = customerName;
    if (!state.userAccount.phone) state.userAccount.phone = phone;
    state.userAccount.gov = gov;

    const existsAddr = state.savedAddresses.some(a => a.gov === gov && a.area === area);
    if (!existsAddr && area) {
      state.savedAddresses.unshift({ gov, area, lat: coords.lat, lng: coords.lng });
      state.savedAddresses = state.savedAddresses.slice(0, 5);
    }

    saveState();
    syncOrderToCloud(newOrder);
    closeOrderModal();
    showToast('تم نشر طلبك بنجاح! ستصلك عروض العمال قريباً.');
    switchTab('customer-orders');
  };

  /* -------------------- تعديل الطلب من قبل الزبون -------------------- */
  window.openEditOrderModal = function (orderId) {
    const order = state.orders.find(o => o.id === orderId);
    if (!order || order.status !== 'open') {
      showToast('لا يمكن تعديل الطلب بعد اختيار العامل.');
      return;
    }

    ui.editingOrderId = orderId;
    document.getElementById('editOrderModalSub').textContent = `رقم الطلب: #${order.id.slice(-5)}`;
    document.getElementById('editOSpecialty').value = order.specialty;
    document.getElementById('editOGov').value = order.gov;
    document.getElementById('editOArea').value = order.area;
    document.getElementById('editOTime').value = order.time;
    document.getElementById('editOPaymentMethod').value = order.paymentMethod;
    document.getElementById('editODetails').value = order.details;

    document.getElementById('editOrderModal').classList.remove('hidden');
  };

  window.closeEditOrderModal = function () {
    ui.editingOrderId = null;
    document.getElementById('editOrderModal')?.classList.add('hidden');
  };

  window.submitEditOrder = function (e) {
    e.preventDefault();
    const order = state.orders.find(o => o.id === ui.editingOrderId);
    if (!order || order.status !== 'open') {
      closeEditOrderModal();
      return;
    }

    order.specialty = document.getElementById('editOSpecialty').value;
    order.gov = document.getElementById('editOGov').value;
    order.area = document.getElementById('editOArea').value.trim();
    order.time = document.getElementById('editOTime').value;
    order.paymentMethod = document.getElementById('editOPaymentMethod').value;
    order.details = document.getElementById('editODetails').value.trim();
    order.escrowStatus = order.paymentMethod.includes('نقداً') ? 'cash' : 'unpaid';
    order.editedAt = new Date().toISOString();

    order.messages = order.messages || [];
    order.messages.push({
      id: genId('msg'),
      senderRole: 'system',
      senderName: 'النظام',
      text: 'قام الزبون بتحديث تفاصيل الطلب.',
      createdAt: new Date().toISOString(),
      readByCustomer: true,
      readByWorker: false
    });

    saveState();
    syncOrderToCloud(order);
    closeEditOrderModal();
    renderCustomerOrders();
    showToast('تم حفظ تعديلات الطلب بنجاح ✔');
  };

  window.cancelCustomerOrder = function (orderId) {
    const order = state.orders.find(o => o.id === orderId);
    if (!order || order.status !== 'open') return;
    order.status = 'cancelled';
    saveState();
    syncOrderToCloud(order);
    renderCustomerOrders();
    showToast('تم إلغاء الطلب.');
  };

  /* -------------------- عرض طلبات الزبون وقبول العروض -------------------- */
  window.setCustomerStatusFilter = function (f) {
    ui.customerFilter = f;
    renderCustomerOrders();
  };

  function renderCustomerOrders() {
    const filtersEl = document.getElementById('customerStatusFilters');
    const listEl = document.getElementById('customerOrdersList');
    if (!filtersEl || !listEl) return;

    const tabs = [
      { id: 'all', label: 'الكل' },
      { id: 'open', label: 'بانتظار العروض' },
      { id: 'active', label: 'قيد التنفيذ' },
      { id: 'completed', label: 'المكتملة' }
    ];

    filtersEl.innerHTML = tabs
      .map(t => {
        const active = ui.customerFilter === t.id;
        return `<button type="button" onclick="setCustomerStatusFilter('${t.id}')"
          class="px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 border transition ${
            active ? 'bg-teal-800 text-white border-teal-800' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }">${t.label}</button>`;
      })
      .join('');

    const orders = state.orders.filter(o => {
      if (ui.customerFilter === 'all') return true;
      if (ui.customerFilter === 'open') return o.status === 'open';
      if (ui.customerFilter === 'active') return ['assigned', 'in_progress', 'disputed'].includes(o.status);
      if (ui.customerFilter === 'completed') return ['completed', 'cancelled'].includes(o.status);
      return true;
    });

    if (!orders.length) {
      listEl.innerHTML = `
        <div class="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-2">
          <div class="text-3xl">📋</div>
          <p class="font-extrabold text-sm text-slate-800">لا توجد طلبات في هذا القسم حالياً</p>
          <p class="text-xs text-slate-500">انشر طلبك الأول واستقبل عروض الأسعار من العمال.</p>
        </div>`;
      return;
    }

    listEl.innerHTML = orders
      .map(order => {
        const st = STATUS_META[order.status] || STATUS_META.open;
        const offers = order.offers || [];
        const unreadCount = (order.messages || []).filter(m => m.senderRole === 'worker' && !m.readByCustomer).length;

        let offersHtml = '';
        if (order.status === 'open') {
          if (!offers.length) {
            offersHtml = `
              <div class="bg-amber-50/70 border border-amber-200/80 rounded-xl p-3 text-xs text-amber-900">
                ⏳ بانتظار عروض الأسعار من العمال المتاحين في <b>${esc(order.gov)}</b>...
              </div>`;
          } else {
            offersHtml = `
              <div class="space-y-2 pt-1">
                <div class="text-xs font-extrabold text-slate-800">عروض العمال المستلمة (${offers.length}):</div>
                ${offers
                  .map(off => {
                    const worker = state.workers.find(w => w.id === off.workerId);
                    const ratingStr = worker && worker.ratingCount ? `⭐ ${worker.ratingAvg.toFixed(1)}` : 'جديد';
                    const verifiedBadge = worker?.verified
                      ? '<span class="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-bold">موثّق ✔</span>'
                      : '';
                    return `
                    <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div class="space-y-0.5">
                        <div class="flex items-center gap-1.5 flex-wrap">
                          <span class="font-extrabold text-xs text-slate-900">👷 ${esc(off.workerName)}</span>
                          <span class="text-[11px] font-bold text-amber-700">${ratingStr}</span>
                          ${verifiedBadge}
                        </div>
                        <div class="text-sm font-extrabold text-teal-800">${formatIQD(off.price)}</div>
                        ${off.note ? `<p class="text-[11px] text-slate-600">«${esc(off.note)}»</p>` : ''}
                      </div>
                      <button type="button" onclick="acceptWorkerOffer('${order.id}', '${off.id}')"
                        class="bg-teal-700 hover:bg-teal-600 text-white text-xs font-extrabold px-4 py-2 rounded-xl shrink-0 transition">
                        قبول العرض ✔
                      </button>
                    </div>`;
                  })
                  .join('')}
              </div>`;
          }
        }

        let activeControlsHtml = '';
        if (['assigned', 'in_progress'].includes(order.status)) {
          const needsEscrow = !order.paymentMethod.includes('نقداً') && order.escrowStatus !== 'funded';
          activeControlsHtml = `
            <div class="bg-teal-50 border border-teal-200 rounded-xl p-3 space-y-2 text-xs">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-extrabold text-teal-950">العامل المختار: 👷 ${esc(order.assignedWorkerName)}</span>
                <span class="font-extrabold text-emerald-800">السعر المتفق: ${formatIQD(order.agreedPrice)}</span>
              </div>
              <div class="grid grid-cols-2 gap-2 pt-1">
                <div class="bg-white rounded-lg p-2 border border-teal-100 text-center">
                  <div class="text-[10px] text-slate-500">رمز بدء العمل</div>
                  <div class="text-base font-extrabold tracking-widest text-teal-900">${esc(order.startPin)}</div>
                </div>
                <div class="bg-white rounded-lg p-2 border border-teal-100 text-center">
                  <div class="text-[10px] text-slate-500">رمز الإنجاز النهائي</div>
                  <div class="text-base font-extrabold tracking-widest text-emerald-800">${esc(order.completePin)}</div>
                </div>
              </div>
              <p class="text-[11px] text-teal-800">
                أعطِ <b>رمز الإنجاز</b> للعامل فقط بعد إتمام العمل بالكامل.
              </p>
              ${
                needsEscrow
                  ? `<button type="button" onclick="openEscrowPayModal('${order.id}')"
                      class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-2 rounded-xl transition">
                      💳 تأمين المبلغ عبر ${esc(order.paymentMethod)}
                    </button>`
                  : order.escrowStatus === 'funded'
                  ? `<div class="text-[11px] font-bold text-emerald-800 bg-emerald-100/80 px-2.5 py-1.5 rounded-lg">✔ المبلغ مؤمّن في الضمان</div>`
                  : ''
              }
            </div>`;
        }

        return `
        <article class="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm space-y-3">
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="font-extrabold text-sm sm:text-base text-slate-900">${esc(order.specialty)}</h3>
                <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${st.badge}">${st.label}</span>
              </div>
              <p class="text-xs text-slate-500 mt-0.5">📍 ${esc(order.gov)} - ${esc(order.area)} • 🕒 ${formatDateTime(order.time)}</p>
            </div>
            <span class="text-[11px] text-slate-400 font-mono">#${order.id.slice(-5)}</span>
          </div>

          <p class="text-xs sm:text-sm text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl">${esc(order.details)}</p>

          ${offersHtml}
          ${activeControlsHtml}

          <div class="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
            <button type="button" onclick="openOrderChatModal('${order.id}')"
              class="relative bg-teal-50 hover:bg-teal-100 text-teal-900 text-xs font-extrabold px-3.5 py-2 rounded-xl transition">
              💬 محادثة سريعة
              ${
                unreadCount > 0
                  ? `<span class="mr-1 bg-rose-600 text-white text-[10px] px-1.5 py-0.5 rounded-full">${unreadCount}</span>`
                  : ''
              }
            </button>

            ${
              order.status === 'open'
                ? `<button type="button" onclick="openEditOrderModal('${order.id}')"
                    class="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3.5 py-2 rounded-xl transition">
                    ✏️ تعديل الطلب
                  </button>
                  <button type="button" onclick="cancelCustomerOrder('${order.id}')"
                    class="bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold px-3.5 py-2 rounded-xl transition">
                    إلغاء الطلب
                  </button>`
                : ''
            }

            ${
              ['assigned', 'in_progress'].includes(order.status)
                ? `<button type="button" onclick="openLiveTrackingModal('${order.id}')"
                    class="bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-bold px-3.5 py-2 rounded-xl transition">
                    🗺️ تتبع العامل
                  </button>
                  <button type="button" onclick="openDisputeModal('${order.id}')"
                    class="bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold px-3.5 py-2 rounded-xl transition">
                    ⚠️ نزاع
                  </button>`
                : ''
            }

            ${
              order.status === 'completed' && !order.rating
                ? `<button type="button" onclick="openRatingModal('${order.id}')"
                    class="bg-amber-400 hover:bg-amber-300 text-teal-950 text-xs font-extrabold px-3.5 py-2 rounded-xl transition">
                    ⭐ قيّم العامل
                  </button>`
                : order.rating
                ? `<span class="text-xs font-bold text-amber-700">تقييمك: ${'⭐'.repeat(order.rating.stars)}</span>`
                : ''
            }
          </div>
        </article>`;
      })
      .join('');
  }

  window.acceptWorkerOffer = function (orderId, offerId) {
    const order = state.orders.find(o => o.id === orderId);
    if (!order || order.status !== 'open') return;
    const offer = (order.offers || []).find(of => of.id === offerId);
    if (!offer) return;

    order.status = 'assigned';
    order.assignedWorkerId = offer.workerId;
    order.assignedWorkerName = offer.workerName;
    order.agreedPrice = offer.price;

    order.messages = order.messages || [];
    order.messages.push({
      id: genId('msg'),
      senderRole: 'system',
      senderName: 'النظام',
      text: `تم اختيار العامل ${offer.workerName} بسعر ${formatIQD(offer.price)}. الموقع الدقيق متاح الآن للعامل.`,
      createdAt: new Date().toISOString(),
      readByCustomer: true,
      readByWorker: false
    });

    saveState();
    syncOrderToCloud(order);
    playAlertTone();
    renderCustomerOrders();
    showToast(`تم اختيار العامل ${offer.workerName} بنجاح ✔`);
  };

  /* -------------------- واجهة العامل: الطلبات وتقديم/سحب العرض -------------------- */
  window.setWorkerScope = function (scope) {
    ui.workerScope = scope;
    renderWorkerJobs();
  };

  window.setWorkerStatusFilter = function (f) {
    ui.workerFilter = f;
    renderWorkerJobs();
  };

  window.refreshWorkerProximity = function () {
    if (!navigator.geolocation) {
      showToast('المتصفح لا يدعم تحديد الموقع.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        ui.workerCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        renderWorkerJobs();
        showToast('تم ترتيب الطلبات حسب الأقرب لموقعك 📍');
      },
      () => showToast('تعذر تحديد موقعك — تأكد من تفعيل GPS.')
    );
  };

  window.toggleLiveLocationSharing = function () {
    const btn = document.getElementById('liveShareToggleBtn');
    if (ui.liveWatchId !== null) {
      navigator.geolocation.clearWatch(ui.liveWatchId);
      ui.liveWatchId = null;
      if (btn) btn.textContent = '📡 بث موقعي';
      showToast('تم إيقاف بث الموقع المباشر.');
      return;
    }

    if (!navigator.geolocation) {
      showToast('المتصفح لا يدعم البث المباشر للموقع.');
      return;
    }

    ui.liveWatchId = navigator.geolocation.watchPosition(
      pos => {
        const aw = getActiveWorker();
        if (!aw) return;
        const now = Date.now();
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude, updatedAt: now };
        ui.workerCoords = coords;

        const shouldCloudPush = now - ui.lastGpsCloudPush > 5000;
        if (shouldCloudPush) ui.lastGpsCloudPush = now;

        state.orders.forEach(o => {
          if (o.assignedWorkerId === aw.id && ['assigned', 'in_progress'].includes(o.status)) {
            o.workerLiveCoords = coords;
            if (shouldCloudPush) syncOrderToCloud(o);
          }
        });
        saveState();
      },
      () => showToast('تعذر بث الموقع — يرجى السماح بصلاحية الموقع.')
    );

    if (btn) btn.textContent = '🟢 البث نشط';
    showToast('تم تفعيل بث موقعك المباشر للزبائن الذين اختاروك.');
  };

  function renderWorkerJobs() {
    const banner = document.getElementById('activeWorkerBanner');
    const scopeBar = document.getElementById('workerScopeBar');
    const filtersEl = document.getElementById('workerStatusFilters');
    const listEl = document.getElementById('workerOrdersList');
    if (!listEl) return;

    const aw = getActiveWorker();
    if (banner) {
      banner.textContent = aw
        ? `الملف النشط: ${aw.name} (${aw.gov} - ${aw.area})`
        : 'لم تنشئ ملفاً مهنياً بعد — أنشئ ملفك لتقديم العروض.';
    }

    if (scopeBar) {
      scopeBar.innerHTML = [
        { id: 'available', label: '🆕 الطلبات المتاحة' },
        { id: 'mine', label: '💼 أعمالي وعروضي' }
      ]
        .map(
          s => `<button type="button" onclick="setWorkerScope('${s.id}')"
          class="py-2 px-3 rounded-xl text-xs font-extrabold transition ${
            ui.workerScope === s.id ? 'bg-teal-800 text-white' : 'text-slate-600 hover:bg-slate-100'
          }">${s.label}</button>`
        )
        .join('');
    }

    if (filtersEl) {
      const fTabs = [
        { id: 'all', label: 'الكل' },
        { id: 'same_gov', label: 'محافظتي فقط' },
        { id: 'my_spec', label: 'اختصاصاتي' }
      ];
      filtersEl.innerHTML = fTabs
        .map(
          t => `<button type="button" onclick="setWorkerStatusFilter('${t.id}')"
          class="px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 border transition ${
            ui.workerFilter === t.id ? 'bg-amber-400 text-teal-950 border-amber-400' : 'bg-white text-slate-600 border-slate-200'
          }">${t.label}</button>`
        )
        .join('');
    }

    let orders = state.orders.filter(o => {
      if (ui.workerScope === 'available') {
        if (o.status !== 'open') return false;
      } else {
        if (!aw) return false;
        const offered = (o.offers || []).some(of => of.workerId === aw.id);
        const assigned = o.assignedWorkerId === aw.id;
        if (!offered && !assigned) return false;
      }

      if (aw && ui.workerFilter === 'same_gov' && o.gov !== aw.gov) return false;
      if (aw && ui.workerFilter === 'my_spec' && !(aw.specialties || []).includes(o.specialty)) return false;
      return true;
    });

    if (ui.workerCoords) {
      orders = orders.slice().sort((a, b) => {
        const da = a.coords ? calcDistanceKm(ui.workerCoords.lat, ui.workerCoords.lng, a.coords.lat, a.coords.lng) : 9999;
        const db = b.coords ? calcDistanceKm(ui.workerCoords.lat, ui.workerCoords.lng, b.coords.lat, b.coords.lng) : 9999;
        return da - db;
      });
    }

    if (!orders.length) {
      listEl.innerHTML = `
        <div class="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-2">
          <div class="text-3xl">🛠️</div>
          <p class="font-extrabold text-sm text-slate-800">لا توجد طلبات مطابقة حالياً</p>
          <p class="text-xs text-slate-500">جرّب تغيير الفلتر أو انتظر نشر طلبات جديدة من الزبائن.</p>
        </div>`;
      return;
    }

    listEl.innerHTML = orders
      .map(order => {
        const st = STATUS_META[order.status] || STATUS_META.open;
        const isAssignedToMe = aw && order.assignedWorkerId === aw.id;
        const myOffer = aw ? (order.offers || []).find(of => of.workerId === aw.id) : null;
        const unreadCount = (order.messages || []).filter(m => m.senderRole === 'customer' && !m.readByWorker).length;

        let distBadge = '';
        if (ui.workerCoords && order.coords) {
          const km = calcDistanceKm(ui.workerCoords.lat, ui.workerCoords.lng, order.coords.lat, order.coords.lng);
          distBadge = `<span class="text-[11px] bg-teal-50 text-teal-800 px-2 py-0.5 rounded-lg font-bold">يبعد ~${km.toFixed(1)} كم</span>`;
        }

        const privateLocationBox = isAssignedToMe
          ? `<div class="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs space-y-1.5">
              <div class="font-extrabold text-emerald-950">🔓 بيانات الزبون والموقع الدقيق (متاحة لك فقط):</div>
              <div>الزبون: <b>${esc(order.customerName)}</b> • الهاتف: <a href="tel:${esc(order.phone)}" class="font-extrabold text-teal-800 underline">${esc(order.phone)}</a></div>
              <div class="flex flex-wrap gap-2 pt-1">
                <button type="button" onclick="openLiveTrackingModal('${order.id}')"
                  class="bg-teal-800 hover:bg-teal-700 text-white font-bold px-3 py-1.5 rounded-lg">
                  🗺️ فتح الخريطة والتوجه للزبون
                </button>
              </div>
            </div>`
          : `<div class="text-[11px] text-slate-500 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/70">
              🔒 يظهر الموقع الدقيق ورقم هاتف الزبون فور اختياره لعرضك.
            </div>`;

        let actionButtons = '';
        if (order.status === 'open') {
          if (myOffer) {
            actionButtons = `
              <div class="bg-amber-50 border border-amber-200 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span>عرضك الحالي: <b class="text-teal-900">${formatIQD(myOffer.price)}</b></span>
                <div class="flex items-center gap-1.5">
                  <button type="button" onclick="openOfferModal('${order.id}')"
                    class="bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold px-2.5 py-1 rounded-lg">
                    تعديل السعر
                  </button>
                  <button type="button" onclick="withdrawWorkerOffer('${order.id}', '${myOffer.id}')"
                    class="bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold px-2.5 py-1 rounded-lg">
                    سحب العرض
                  </button>
                </div>
              </div>`;
          } else {
            actionButtons = `
              <button type="button" onclick="openOfferModal('${order.id}')"
                class="bg-teal-700 hover:bg-teal-600 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl transition">
                💰 قدّم عرض سعر
              </button>`;
          }
        } else if (isAssignedToMe && order.status === 'assigned') {
          actionButtons = `
            <button type="button" onclick="openPinVerifyModal('${order.id}', 'start')"
              class="bg-sky-700 hover:bg-sky-600 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl transition">
              ▶️ وصلت للموقع — إدخال رمز البدء
            </button>`;
        } else if (isAssignedToMe && order.status === 'in_progress') {
          actionButtons = `
            <button type="button" onclick="openPinVerifyModal('${order.id}', 'complete')"
              class="bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl transition">
              ✅ إتمام العمل — إدخال رمز الإنجاز
            </button>`;
        }

        return `
        <article class="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm space-y-3">
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="font-extrabold text-sm sm:text-base text-slate-900">${esc(order.specialty)}</h3>
                <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${st.badge}">${st.label}</span>
                ${distBadge}
              </div>
              <p class="text-xs text-slate-500 mt-0.5">📍 ${esc(order.gov)} - ${esc(order.area)} • 🕒 ${formatDateTime(order.time)}</p>
            </div>
            <span class="text-[11px] text-slate-400 font-bold">${(order.offers || []).length} عروض</span>
          </div>

          <p class="text-xs sm:text-sm text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl">${esc(order.details)}</p>

          ${privateLocationBox}

          <div class="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
            ${actionButtons}
            <button type="button" onclick="openOrderChatModal('${order.id}')"
              class="bg-teal-50 hover:bg-teal-100 text-teal-900 text-xs font-extrabold px-3.5 py-2.5 rounded-xl transition">
              💬 محادثة سريعة
              ${
                unreadCount > 0
                  ? `<span class="mr-1 bg-rose-600 text-white text-[10px] px-1.5 py-0.5 rounded-full">${unreadCount}</span>`
                  : ''
              }
            </button>
          </div>
        </article>`;
      })
      .join('');
  }

  /* -------------------- تقديم وسحب عرض السعر -------------------- */
  window.openOfferModal = function (orderId) {
    const aw = getActiveWorker();
    if (!aw) {
      showToast('أنشئ ملفك المهني أولاً من تبويب «ملفي المهني».');
      switchTab('worker-profile');
      return;
    }
    if (aw.suspended) {
      showToast('هذا الملف المهني موقوف مؤقتاً من الإدارة.');
      return;
    }

    const order = state.orders.find(o => o.id === orderId);
    if (!order || order.status !== 'open') return;

    ui.offeringOrderId = orderId;
    const sp = getSpecialtyMeta(order.specialty);
    const existing = (order.offers || []).find(of => of.workerId === aw.id);

    document.getElementById('offerModalSub').textContent = `${order.specialty} — ${order.gov}`;
    document.getElementById('offerPriceInput').value = existing ? existing.price : sp.min;
    document.getElementById('offerNoteInput').value = existing ? existing.note : '';
    document.getElementById('offerGuideHint').textContent = `السعر المعتاد: ${formatIQD(sp.min)} – ${formatIQD(sp.max)}`;
    document.getElementById('offerModal').classList.remove('hidden');
  };

  window.closeOfferModal = function () {
    ui.offeringOrderId = null;
    document.getElementById('offerModal')?.classList.add('hidden');
  };

  window.submitWorkerOffer = function (e) {
    e.preventDefault();
    const aw = getActiveWorker();
    const order = state.orders.find(o => o.id === ui.offeringOrderId);
    if (!aw || !order || order.status !== 'open') {
      closeOfferModal();
      return;
    }

    const price = Number(document.getElementById('offerPriceInput').value);
    const note = document.getElementById('offerNoteInput').value.trim();

    if (!Number.isFinite(price) || price < 5000) {
      showToast('يرجى إدخال سعر صحيح (5,000 د.ع فأكثر).');
      return;
    }

    order.offers = order.offers || [];
    const idx = order.offers.findIndex(of => of.workerId === aw.id);
    const offerPayload = {
      id: idx >= 0 ? order.offers[idx].id : genId('off'),
      workerId: aw.id,
      workerName: aw.name,
      price,
      note,
      createdAt: new Date().toISOString()
    };

    if (idx >= 0) {
      order.offers[idx] = offerPayload;
    } else {
      order.offers.push(offerPayload);
    }

    saveState();
    syncOrderToCloud(order);
    closeOfferModal();
    renderWorkerJobs();
    showToast('تم إرسال عرض السعر للزبون ✔');
  };

  window.withdrawWorkerOffer = function (orderId, offerId) {
    const order = state.orders.find(o => o.id === orderId);
    if (!order || order.status !== 'open') {
      showToast('لا يمكن سحب العرض بعد قبول الزبون له.');
      return;
    }

    order.offers = (order.offers || []).filter(of => of.id !== offerId);
    saveState();
    syncOrderToCloud(order);
    renderWorkerJobs();
    showToast('تم سحب عرضك بنجاح.');
  };

  /* -------------------- المحادثة السريعة داخل الطلب -------------------- */
  window.openOrderChatModal = function (orderId) {
    const order = state.orders.find(o => o.id === orderId);
    if (!order) return;

    ui.activeChatOrderId = orderId;
    order.messages = order.messages || [];

    const isWorker = ui.role === 'worker';
    let changedRead = false;
    order.messages.forEach(m => {
      if (isWorker && !m.readByWorker) {
        m.readByWorker = true;
        changedRead = true;
      } else if (!isWorker && !m.readByCustomer) {
        m.readByCustomer = true;
        changedRead = true;
      }
    });
    saveState();
    if (changedRead) syncOrderToCloud(order);
    updateBadges();

    document.getElementById('orderChatTitle').textContent = `💬 محادثة: ${order.specialty}`;
    document.getElementById('orderChatSub').textContent = `${order.gov} - ${order.area} (#${order.id.slice(-5)})`;

    const quickReplies = isWorker
      ? [
          'أصل خلال 20 دقيقة بإذن الله',
          'هل قطع الغيار والمواد متوفرة؟',
          'ممكن توضيح أكثر لحجم العطل؟',
          'أنا قريب من منطقتك وجاهز الآن'
        ]
      : [
          'أهلاً بك، متى يمكنك الحضور؟',
          'نعم، المواد متوفرة وجاهزة',
          'يرجى إحضار المعدات اللازمة معك',
          'تم إرسال الموقع، بانتظارك'
        ];

    const quickBox = document.getElementById('orderChatQuickReplies');
    if (quickBox) {
      quickBox.innerHTML = quickReplies
        .map(
          txt => `<button type="button" onclick="sendQuickChatReply('${esc(txt)}')"
            class="shrink-0 text-[11px] font-bold bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 px-2.5 py-1 rounded-full transition">
            ${esc(txt)}
          </button>`
        )
        .join('');
    }

    renderOrderChatMessages();
    document.getElementById('orderChatModal').classList.remove('hidden');
    setTimeout(() => document.getElementById('orderChatInput')?.focus(), 100);
  };

  window.closeOrderChatModal = function () {
    ui.activeChatOrderId = null;
    document.getElementById('orderChatModal')?.classList.add('hidden');
    if (ui.role === 'customer') renderCustomerOrders();
    if (ui.role === 'worker') renderWorkerJobs();
  };

  function renderOrderChatMessages() {
    const order = state.orders.find(o => o.id === ui.activeChatOrderId);
    const box = document.getElementById('orderChatMessages');
    if (!order || !box) return;

    const msgs = order.messages || [];
    if (!msgs.length) {
      box.innerHTML = `
        <div class="text-center text-xs text-slate-400 py-10 space-y-1">
          <div class="text-2xl">💬</div>
          <p>ابدأ المحادثة السريعة للاستفسار أو تأكيد الموعد.</p>
        </div>`;
      return;
    }

    const myRole = ui.role === 'worker' ? 'worker' : 'customer';

    box.innerHTML = msgs
      .map(m => {
        if (m.senderRole === 'system') {
          return `<div class="text-center text-[11px] text-slate-500 bg-slate-200/70 rounded-xl px-3 py-1.5 mx-auto max-w-[90%]">${esc(m.text)}</div>`;
        }
        const isMine = m.senderRole === myRole;
        const roleTag = m.senderRole === 'worker' ? '👷 عامل' : '🙋‍♂️ زبون';
        const timeStr = new Date(m.createdAt).toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' });
        return `
        <div class="flex flex-col ${isMine ? 'items-start' : 'items-end'}">
          <div class="max-w-[84%] rounded-2xl px-3.5 py-2 text-xs shadow-sm ${
            isMine ? 'bg-teal-800 text-white rounded-br-sm' : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
          }">
            <div class="text-[10px] font-bold mb-0.5 ${isMine ? 'text-teal-200' : 'text-teal-700'}">
              ${esc(m.senderName)} (${roleTag})
            </div>
            <p class="leading-relaxed break-words">${esc(m.text)}</p>
            <div class="text-[9px] mt-1 text-left ${isMine ? 'text-teal-200/80' : 'text-slate-400'}">${timeStr}</div>
          </div>
        </div>`;
      })
      .join('');

    box.scrollTop = box.scrollHeight;
  }

  window.sendQuickChatReply = function (text) {
    const input = document.getElementById('orderChatInput');
    if (input) input.value = text;
    sendOrderChatMessage(new Event('submit'));
  };

  window.sendOrderChatMessage = function (e) {
    if (e && e.preventDefault) e.preventDefault();
    const order = state.orders.find(o => o.id === ui.activeChatOrderId);
    const input = document.getElementById('orderChatInput');
    if (!order || !input) return;

    const text = input.value.trim();
    if (!text) return;

    const isWorker = ui.role === 'worker';
    const aw = getActiveWorker();
    const senderName = isWorker
      ? aw?.name || 'عامل'
      : order.customerName || state.userAccount.name || 'الزبون';

    order.messages = order.messages || [];
    order.messages.push({
      id: genId('msg'),
      senderRole: isWorker ? 'worker' : 'customer',
      senderName,
      text,
      createdAt: new Date().toISOString(),
      readByCustomer: !isWorker,
      readByWorker: isWorker
    });

    input.value = '';
    saveState();
    syncOrderToCloud(order);
    renderOrderChatMessages();
  };

  /* -------------------- الضمان المالي، رموز PIN، التقييم، والنزاعات -------------------- */
  window.openEscrowPayModal = function (orderId) {
    const order = state.orders.find(o => o.id === orderId);
    if (!order) return;
    ui.escrowOrderId = orderId;
    document.getElementById('escrowPaySub').textContent = `الطلب #${order.id.slice(-5)}`;
    document.getElementById('escrowGatewayName').textContent = order.paymentMethod;
    document.getElementById('escrowAmountDisplay').textContent = formatIQD(order.agreedPrice);
    document.getElementById('escrowPayModal').classList.remove('hidden');
  };

  window.closeEscrowPayModal = function () {
    ui.escrowOrderId = null;
    document.getElementById('escrowPayModal')?.classList.add('hidden');
  };

  window.confirmEscrowPayment = function (e) {
    e.preventDefault();
    const order = state.orders.find(o => o.id === ui.escrowOrderId);
    if (!order) return;
    order.escrowStatus = 'funded';
    saveState();
    syncOrderToCloud(order);
    closeEscrowPayModal();
    renderCustomerOrders();
    showToast('تم تأمين المبلغ في الضمان بنجاح ✔');
  };

  window.openPinVerifyModal = function (orderId, actionType) {
    const order = state.orders.find(o => o.id === orderId);
    if (!order) return;
    ui.pinOrderId = orderId;
    ui.pinActionType = actionType;
    document.getElementById('pinVerifyTitle').textContent =
      actionType === 'start' ? 'تأكيد بدء العمل' : 'تأكيد إنجاز العمل';
    document.getElementById('pinVerifyDesc').textContent =
      actionType === 'start'
        ? 'اطلب رمز بدء العمل المكون من 4 أرقام من الزبون عند وصولك للموقع:'
        : 'اطلب رمز الإنجاز النهائي المكون من 4 أرقام من الزبون بعد فحص العمل:';
    document.getElementById('orderPinInput').value = '';
    document.getElementById('pinVerifyModal').classList.remove('hidden');
  };

  window.closePinVerifyModal = function () {
    ui.pinOrderId = null;
    ui.pinActionType = null;
    document.getElementById('pinVerifyModal')?.classList.add('hidden');
  };

  window.submitOrderPinVerification = function (e) {
    e.preventDefault();
    const order = state.orders.find(o => o.id === ui.pinOrderId);
    if (!order) return;
    const entered = document.getElementById('orderPinInput').value.trim();

    if (ui.pinActionType === 'start') {
      if (entered !== order.startPin) {
        showToast('رمز بدء العمل غير صحيح — تأكد من الرقم لدى الزبون.');
        return;
      }
      order.status = 'in_progress';
      saveState();
      syncOrderToCloud(order);
      closePinVerifyModal();
      renderWorkerJobs();
      showToast('تم تأكيد الوصول وبدء العمل ✔');
    } else if (ui.pinActionType === 'complete') {
      if (entered !== order.completePin) {
        showToast('رمز الإنجاز غير صحيح — تأكد من الرقم لدى الزبون.');
        return;
      }
      completeOrderSettlement(order);
      closePinVerifyModal();
      renderWorkerJobs();
      showToast('مبارك! تم إتمام العمل وإضافة الأرباح لمحفظتك 🎉');
    }
  };

  function completeOrderSettlement(order) {
    order.status = 'completed';
    order.completedAt = new Date().toISOString();
    const gross = Number(order.agreedPrice) || 0;
    const commission = Math.round((gross * (Number(state.commissionRate) || 10)) / 100);
    const net = Math.max(0, gross - commission);

    const tx = {
      id: genId('tx'),
      orderId: order.id,
      workerId: order.assignedWorkerId,
      specialty: order.specialty,
      gross,
      commission,
      net,
      createdAt: new Date().toISOString()
    };

    state.walletLedger.unshift(tx);
    saveState();
    syncOrderToCloud(order);
    syncLedgerToCloud(tx);
  }

  /* -------------------- التقييم والنزاعات -------------------- */
  window.openRatingModal = function (orderId) {
    ui.ratingOrderId = orderId;
    ui.ratingStars = 5;
    document.getElementById('ratingCommentInput').value = '';
    renderStarPicker();
    document.getElementById('ratingModal').classList.remove('hidden');
  };

  window.closeRatingModal = function () {
    ui.ratingOrderId = null;
    document.getElementById('ratingModal')?.classList.add('hidden');
  };

  window.setRatingStars = function (n) {
    ui.ratingStars = n;
    renderStarPicker();
  };

  function renderStarPicker() {
    const row = document.getElementById('starPickerRow');
    if (!row) return;
    row.innerHTML = [1, 2, 3, 4, 5]
      .map(
        n => `<button type="button" onclick="setRatingStars(${n})"
        class="text-2xl transition transform hover:scale-110 ${n <= ui.ratingStars ? 'opacity-100' : 'opacity-30'}">⭐</button>`
      )
      .join('');
  }

  window.submitWorkerRating = function (e) {
    e.preventDefault();
    const order = state.orders.find(o => o.id === ui.ratingOrderId);
    if (!order) return;

    const comment = document.getElementById('ratingCommentInput').value.trim();
    order.rating = { stars: ui.ratingStars, comment, createdAt: new Date().toISOString() };

    const worker = state.workers.find(w => w.id === order.assignedWorkerId);
    if (worker) {
      const prevTotal = (worker.ratingAvg || 0) * (worker.ratingCount || 0);
      worker.ratingCount = (worker.ratingCount || 0) + 1;
      worker.ratingAvg = (prevTotal + ui.ratingStars) / worker.ratingCount;
      syncWorkerToCloud(worker);
    }

    saveState();
    syncOrderToCloud(order);
    closeRatingModal();
    renderCustomerOrders();
    showToast('شكراً لتقييمك! تم تحديث تقييم العامل ⭐');
  };

  window.openDisputeModal = function (orderId) {
    ui.disputeOrderId = orderId;
    document.getElementById('disputeReasonInput').value = '';
    document.getElementById('disputeModal').classList.remove('hidden');
  };

  window.closeDisputeModal = function () {
    ui.disputeOrderId = null;
    document.getElementById('disputeModal')?.classList.add('hidden');
  };

  window.submitDisputeTicket = function (e) {
    e.preventDefault();
    const order = state.orders.find(o => o.id === ui.disputeOrderId);
    if (!order) return;
    const reason = document.getElementById('disputeReasonInput').value.trim();
    order.status = 'disputed';
    order.dispute = {
      reason,
      openedBy: ui.role || 'customer',
      createdAt: new Date().toISOString()
    };
    saveState();
    syncOrderToCloud(order);
    closeDisputeModal();
    renderCustomerOrders();
    showToast('تم إرسال البلاغ للإدارة وسيتم مراجعته فوراً.');
  };

  /* -------------------- التتبع المباشر على الخريطة -------------------- */
  window.openLiveTrackingModal = function (orderId) {
    const order = state.orders.find(o => o.id === orderId);
    if (!order) return;

    const aw = getActiveWorker();
    const isCustomer = ui.role === 'customer';
    const isAssignedWorker = ui.role === 'worker' && aw && order.assignedWorkerId === aw.id;

    if (!isCustomer && !isAssignedWorker && ui.role !== 'admin') {
      showToast('الموقع الدقيق متاح فقط للزبون والعامل المختار.');
      return;
    }

    ui.trackingOrderId = orderId;
    document.getElementById('liveTrackSubtitle').textContent = `${order.specialty} — ${order.gov} (${order.area})`;
    document.getElementById('liveTrackingModal').classList.remove('hidden');

    renderLiveTrackingMap(order);
  };

  window.closeLiveTrackingModal = function () {
    ui.trackingOrderId = null;
    document.getElementById('liveTrackingModal')?.classList.add('hidden');
  };

  window.toggleTrackingMapLayer = function () {
    ui.trackingSatellite = !ui.trackingSatellite;
    if (trackingMap && window.L) {
      if (trackingTileLayer) trackingMap.removeLayer(trackingTileLayer);
      trackingTileLayer = createTileLayer(window.L, ui.trackingSatellite).addTo(trackingMap);
    }
  };

  function renderLiveTrackingMap(order) {
    const cCoords = order.coords || getGovCoords(order.gov);
    const wCoords = order.workerLiveCoords;
    const metricsEl = document.getElementById('liveTrackMetrics');
    const actionsEl = document.getElementById('liveTrackActions');

    if (metricsEl) {
      if (wCoords) {
        const km = calcDistanceKm(wCoords.lat, wCoords.lng, cCoords.lat, cCoords.lng);
        const mins = Math.max(2, Math.round(km * 2.5));
        metricsEl.textContent = `المسافة بين العامل والزبون: ${km.toFixed(1)} كم (~${mins} دقيقة)`;
      } else {
        metricsEl.textContent = 'موقع الزبون محدد بدقة (العامل لم يفعّل البث المباشر بعد)';
      }
    }

    if (actionsEl) {
      const gmapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${cCoords.lat},${cCoords.lng}`;
      actionsEl.innerHTML = `
        <a href="${gmapsUrl}" target="_blank" rel="noopener noreferrer"
          class="bg-teal-700 hover:bg-teal-600 text-white text-xs font-extrabold px-4 py-2 rounded-xl">
          🧭 فتح المسار في خرائط Google
        </a>
        <span class="text-[11px] text-slate-500">إحداثيات: ${cCoords.lat.toFixed(4)}, ${cCoords.lng.toFixed(4)}</span>`;
    }

    ensureLeafletLoaded().then(L => {
      if (!trackingMap) {
        trackingMap = L.map('liveTrackingMap').setView([cCoords.lat, cCoords.lng], 14);
        trackingTileLayer = createTileLayer(L, ui.trackingSatellite).addTo(trackingMap);
      }

      trackingLayers.forEach(layer => trackingMap.removeLayer(layer));
      trackingLayers = [];

      const custMarker = L.marker([cCoords.lat, cCoords.lng])
        .addTo(trackingMap)
        .bindPopup('📍 موقع الزبون');
      trackingLayers.push(custMarker);

      if (wCoords) {
        const workMarker = L.marker([wCoords.lat, wCoords.lng])
          .addTo(trackingMap)
          .bindPopup('👷 موقع العامل المباشر');
        const line = L.polyline(
          [
            [wCoords.lat, wCoords.lng],
            [cCoords.lat, cCoords.lng]
          ],
          { color: '#0f766e', weight: 4, dashArray: '6,6' }
        ).addTo(trackingMap);
        trackingLayers.push(workMarker, line);
        trackingMap.fitBounds(line.getBounds(), { padding: [35, 35] });
      } else {
        trackingMap.setView([cCoords.lat, cCoords.lng], 15);
      }

      setTimeout(() => trackingMap && trackingMap.invalidateSize(), 180);
    });
  }

  /* -------------------- ملف العامل والمحفظة -------------------- */
  window.registerWorker = function (e) {
    e.preventDefault();
    const name = document.getElementById('wName').value.trim();
    const phone = document.getElementById('wPhone').value.trim();
    const gov = document.getElementById('wGov').value;
    const area = document.getElementById('wArea').value.trim();
    const docName = document.getElementById('wDocFile')?.files?.[0]?.name || '';
    const specs = Array.from(document.querySelectorAll('input[name="wSpec"]:checked')).map(el => el.value);

    if (!isValidIraqiPhone(phone)) {
      showToast('يرجى إدخال رقم هاتف عراقي صحيح يبدأ بـ 07.');
      return;
    }
    if (!specs.length) {
      showToast('اختر اختصاصاً واحداً على الأقل.');
      return;
    }

    const newWorker = {
      id: genId('wrk'),
      name,
      phone,
      gov,
      area,
      docName,
      specialties: specs,
      verified: Boolean(docName),
      suspended: false,
      ratingAvg: 0,
      ratingCount: 0,
      createdAt: new Date().toISOString()
    };

    state.workers.unshift(newWorker);
    state.activeWorkerId = newWorker.id;
    saveState();
    syncWorkerToCloud(newWorker);

    e.target.reset();
    renderWorkerProfileView();
    updateHeaderAndNav();
    showToast('تم حفظ ملفك المهني بنجاح! يمكنك الآن تقديم العروض 👷');
  };

  window.selectActiveWorker = function (workerId) {
    state.activeWorkerId = workerId;
    saveState();
    renderWorkerProfileView();
    updateHeaderAndNav();
    showToast('تم تفعيل الملف المهني.');
  };

  window.deleteWorkerProfile = function (workerId) {
    state.workers = state.workers.filter(w => w.id !== workerId);
    if (state.activeWorkerId === workerId) {
      state.activeWorkerId = state.workers[0]?.id || null;
    }
    saveState();
    deleteWorkerFromCloud(workerId);
    renderWorkerProfileView();
    updateHeaderAndNav();
    showToast('تم حذف الملف المهني.');
  };

  function renderWorkerProfileView() {
    const list = document.getElementById('workersList');
    if (!list) return;

    if (!state.workers.length) {
      list.innerHTML = `<p class="text-xs text-slate-500 col-span-full">لا يوجد ملف مهني محفوظ بعد — املأ النموذج أدناه للبدء.</p>`;
      return;
    }

    const activeId = getActiveWorker()?.id;
    list.innerHTML = state.workers
      .map(w => {
        const isActive = w.id === activeId;
        return `
        <div class="border-2 rounded-2xl p-3.5 space-y-2 ${isActive ? 'border-teal-600 bg-teal-50/40' : 'border-slate-200 bg-white'}">
          <div class="flex items-center justify-between gap-2">
            <div>
              <div class="font-extrabold text-sm text-slate-900">👷 ${esc(w.name)}</div>
              <div class="text-[11px] text-slate-500">${esc(w.gov)} - ${esc(w.area)} • ${esc(w.phone)}</div>
            </div>
            ${
              w.verified
                ? '<span class="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">موثّق ✔</span>'
                : '<span class="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold">قيد المراجعة</span>'
            }
          </div>
          <div class="flex flex-wrap gap-1">
            ${(w.specialties || []).map(s => `<span class="text-[10px] bg-white border border-slate-200 px-2 py-0.5 rounded-lg">${esc(s)}</span>`).join('')}
          </div>
          <div class="flex items-center justify-between pt-1">
            <button type="button" onclick="selectActiveWorker('${w.id}')"
              class="text-xs font-bold px-3 py-1.5 rounded-xl ${isActive ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'}">
              ${isActive ? 'نشط حالياً ✔' : 'تفعيل هذا الملف'}
            </button>
            <button type="button" onclick="deleteWorkerProfile('${w.id}')"
              class="text-xs text-rose-600 hover:underline font-bold">
              حذف
            </button>
          </div>
        </div>`;
      })
      .join('');
  }

  function renderWorkerEarnings() {
    const aw = getActiveWorker();
    const txs = aw ? state.walletLedger.filter(t => t.workerId === aw.id) : state.walletLedger;

    const totalNet = txs.reduce((s, t) => s + (t.net || 0), 0);
    const totalComm = txs.reduce((s, t) => s + (t.commission || 0), 0);

    document.getElementById('workerWalletBalance').textContent = formatIQD(totalNet);
    document.getElementById('workerNetTotal').textContent = formatIQD(totalNet);
    document.getElementById('workerCommissionTotal').textContent = formatIQD(totalComm);
    document.getElementById('workerPaidCount').textContent = `${txs.length} طلب`;

    const list = document.getElementById('walletLedgerList');
    if (!list) return;
    if (!txs.length) {
      list.innerHTML = '<p class="text-slate-400 text-center py-4">لا توجد حركات مالية مسجلة بعد.</p>';
      return;
    }

    list.innerHTML = txs
      .map(
        t => `
      <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
        <div>
          <div class="font-extrabold text-slate-800">${esc(t.specialty)}</div>
          <div class="text-[10px] text-slate-500">${formatDateTime(t.createdAt)} • عمولة: ${formatIQD(t.commission)}</div>
        </div>
        <div class="font-extrabold text-emerald-700">+${formatIQD(t.net)}</div>
      </div>`
      )
      .join('');
  }

  /* -------------------- حسابي (يدعم Supabase Auth الحقيقي + المحلي) -------------------- */
  function renderAccountView() {
    const acc = state.userAccount;
    document.getElementById('profName').value = acc.name || '';
    document.getElementById('profPhone').value = acc.phone || '';
    document.getElementById('profGov').value = acc.gov || 'بغداد';

    const outBox = document.getElementById('authLoggedOutBox');
    const inBox = document.getElementById('authLoggedInBox');
    const inLabel = document.getElementById('authLoggedInLabel');

    if (acc.loggedIn && acc.email) {
      outBox?.classList.add('hidden');
      inBox?.classList.remove('hidden');
      if (inLabel) {
        inLabel.textContent = ui.cloudConnected
          ? `مسجّل الدخول سحابياً: ${acc.email} ☁️✔`
          : `مسجّل الدخول محلياً: ${acc.email} ✔`;
      }
    } else {
      outBox?.classList.remove('hidden');
      inBox?.classList.add('hidden');
    }
  }

  window.signInCloud = async function () {
    const email = document.getElementById('authEmail')?.value.trim();
    const pass = document.getElementById('authPassword')?.value || '';
    if (!email || pass.length < 6) {
      showToast('أدخل بريداً إلكترونياً صحيحاً وكلمة مرور من 6 أحرف على الأقل.');
      return;
    }

    if (supabaseClient && ui.cloudConnected) {
      const { error } = await supabaseClient.auth.signInWithPassword({ email, password: pass });
      if (error) {
        showToast('تعذر تسجيل الدخول: ' + error.message);
        return;
      }
    }

    state.userAccount.email = email;
    state.userAccount.loggedIn = true;
    saveState();
    renderAccountView();
    showToast('تم تسجيل الدخول بنجاح ✔');
  };

  window.signUpCloud = async function () {
    const email = document.getElementById('authEmail')?.value.trim();
    const pass = document.getElementById('authPassword')?.value || '';
    if (!email || pass.length < 6) {
      showToast('أدخل بريداً إلكترونياً صحيحاً وكلمة مرور من 6 أحرف على الأقل.');
      return;
    }

    if (supabaseClient && ui.cloudConnected) {
      const { error } = await supabaseClient.auth.signUp({ email, password: pass });
      if (error) {
        showToast('تعذر إنشاء الحساب: ' + error.message);
        return;
      }
    }

    state.userAccount.email = email;
    state.userAccount.loggedIn = true;
    saveState();
    renderAccountView();
    showToast('تم إنشاء الحساب وتفعيله بنجاح ✔');
  };

  window.sendMagicLinkCloud = async function () {
    const email = document.getElementById('authEmail')?.value.trim();
    if (!email) {
      showToast('اكتب بريدك الإلكتروني أولاً.');
      return;
    }

    if (supabaseClient && ui.cloudConnected) {
      const { error } = await supabaseClient.auth.signInWithOtp({ email });
      if (error) {
        showToast('تعذر إرسال الرابط: ' + error.message);
        return;
      }
      showToast(`تم إرسال رابط الدخول السريع إلى ${email} ✉️`);
      return;
    }

    state.userAccount.email = email;
    state.userAccount.loggedIn = true;
    saveState();
    renderAccountView();
    showToast(`تم تفعيل الدخول السريع للبريد ${email} ✔`);
  };

  window.signOutCloud = async function () {
    if (supabaseClient && ui.cloudConnected) {
      await supabaseClient.auth.signOut().catch(() => {});
    }
    state.userAccount.loggedIn = false;
    saveState();
    renderAccountView();
    showToast('تم تسجيل الخروج.');
  };

  window.saveAccountProfile = function (e) {
    e.preventDefault();
    const name = document.getElementById('profName').value.trim();
    const phone = document.getElementById('profPhone').value.trim();
    const gov = document.getElementById('profGov').value;

    if (phone && !isValidIraqiPhone(phone)) {
      showToast('يرجى إدخال رقم هاتف عراقي صحيح يبدأ بـ 07.');
      return;
    }

    state.userAccount.name = name;
    state.userAccount.phone = phone;
    state.userAccount.gov = gov;
    saveState();
    showToast('تم حفظ معلوماتك الشخصية ✔');
  };

  /* -------------------- لوحة الإدارة والنسخ الاحتياطي -------------------- */
  window.openAdminPinModal = function () {
    if (ui.adminUnlocked) {
      ui.role = 'admin';
      switchTab('admin');
      return;
    }
    document.getElementById('adminPinInput').value = '';
    document.getElementById('adminPinModal').classList.remove('hidden');
  };

  window.closeAdminPinModal = function () {
    document.getElementById('adminPinModal')?.classList.add('hidden');
  };

  window.verifyAdminPin = function (e) {
    e.preventDefault();
    const pin = document.getElementById('adminPinInput').value.trim();
    if (!ADMIN_PIN_CODES.includes(pin)) {
      showToast('الرمز السري غير صحيح (الرمز الافتراضي: 2026).');
      return;
    }
    ui.adminUnlocked = true;
    ui.role = 'admin';
    closeAdminPinModal();
    switchTab('admin');
  };

  window.lockAdminSession = function () {
    ui.adminUnlocked = false;
    openPortalSelector();
    showToast('تم قفل جلسة الإدارة.');
  };

  window.updateCommissionRate = function (val) {
    const num = Math.max(0, Math.min(50, Number(val) || 0));
    state.commissionRate = num;
    saveState();
    syncSettingsToCloud();
    showToast(`تم تحديث نسبة العمولة إلى ${num}%`);
  };

  function renderAdminView() {
    document.getElementById('commissionRateInput').value = state.commissionRate;

    const cfg = getCloudConfig();
    const urlInput = document.getElementById('sbUrlInput');
    const keyInput = document.getElementById('sbKeyInput');
    if (urlInput && cfg && !urlInput.value) urlInput.value = cfg.url;
    if (keyInput && cfg && !keyInput.value) keyInput.value = cfg.anonKey;

    const totalOrders = state.orders.length;
    const openOrders = state.orders.filter(o => o.status === 'open').length;
    const completedOrders = state.orders.filter(o => o.status === 'completed').length;
    const totalRevenue = state.walletLedger.reduce((s, t) => s + (t.commission || 0), 0);

    document.getElementById('adminSummary').innerHTML = `
      <div class="bg-slate-50 p-3 rounded-xl border border-slate-200">
        <div class="text-[11px] text-slate-500">إجمالي الطلبات</div>
        <div class="text-lg font-extrabold text-slate-900">${totalOrders}</div>
      </div>
      <div class="bg-amber-50 p-3 rounded-xl border border-amber-200">
        <div class="text-[11px] text-amber-800">طلبات مفتوحة</div>
        <div class="text-lg font-extrabold text-amber-900">${openOrders}</div>
      </div>
      <div class="bg-emerald-50 p-3 rounded-xl border border-emerald-200">
        <div class="text-[11px] text-emerald-800">طلبات مكتملة</div>
        <div class="text-lg font-extrabold text-emerald-900">${completedOrders}</div>
      </div>
      <div class="bg-teal-50 p-3 rounded-xl border border-teal-200">
        <div class="text-[11px] text-teal-800">أرباح العمولات</div>
        <div class="text-lg font-extrabold text-teal-900">${formatIQD(totalRevenue)}</div>
      </div>`;

    const disputes = state.orders.filter(o => o.status === 'disputed');
    document.getElementById('adminDisputesList').innerHTML = disputes.length
      ? disputes
          .map(
            d => `
          <div class="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs space-y-2">
            <div class="font-extrabold text-rose-900">طلب #${d.id.slice(-5)} — ${esc(d.specialty)}</div>
            <p class="text-rose-800">السبب: ${esc(d.dispute?.reason || 'غير محدد')}</p>
            <div class="flex gap-2">
              <button type="button" onclick="resolveAdminDispute('${d.id}', 'worker')"
                class="bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg">إتمام لصالح العامل</button>
              <button type="button" onclick="resolveAdminDispute('${d.id}', 'customer')"
                class="bg-slate-700 text-white font-bold px-3 py-1.5 rounded-lg">إلغاء لصالح الزبون</button>
            </div>
          </div>`
          )
          .join('')
      : '<p class="text-xs text-slate-400">لا توجد نزاعات مفتوحة حالياً.</p>';

    document.getElementById('adminOrdersList').innerHTML = state.orders.length
      ? state.orders
          .map(
            o => `
          <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <div>
              <b>#${o.id.slice(-5)} ${esc(o.specialty)}</b> • ${esc(o.gov)} (${STATUS_META[o.status]?.label || o.status})
            </div>
            <button type="button" onclick="adminDeleteOrder('${o.id}')" class="text-rose-600 font-bold hover:underline">حذف</button>
          </div>`
          )
          .join('')
      : '<p class="text-xs text-slate-400">لا توجد طلبات مسجلة.</p>';

    document.getElementById('adminWorkersList').innerHTML = state.workers.length
      ? state.workers
          .map(
            w => `
          <div class="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <div>
              <b>${esc(w.name)}</b> (${esc(w.gov)}) • ${w.verified ? 'موثّق ✔' : 'غير موثّق'} ${w.suspended ? '• موقوف ⛔' : ''}
            </div>
            <div class="flex gap-1.5">
              <button type="button" onclick="toggleWorkerVerified('${w.id}')"
                class="px-2.5 py-1 rounded-lg bg-teal-100 text-teal-900 font-bold">
                ${w.verified ? 'إلغاء التوثيق' : 'توثيق'}
              </button>
              <button type="button" onclick="toggleWorkerSuspended('${w.id}')"
                class="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 font-bold">
                ${w.suspended ? 'رفع الإيقاف' : 'إيقاف'}
              </button>
            </div>
          </div>`
          )
          .join('')
      : '<p class="text-xs text-slate-400">لا يوجد عمال مسجلون.</p>';
  }

  window.resolveAdminDispute = function (orderId, winner) {
    const order = state.orders.find(o => o.id === orderId);
    if (!order) return;
    if (winner === 'worker') {
      completeOrderSettlement(order);
    } else {
      order.status = 'cancelled';
      saveState();
      syncOrderToCloud(order);
    }
    renderAdminView();
    showToast('تم حسم النزاع بنجاح ✔');
  };

  window.adminDeleteOrder = function (orderId) {
    state.orders = state.orders.filter(o => o.id !== orderId);
    saveState();
    deleteOrderFromCloud(orderId);
    renderAdminView();
    showToast('تم حذف الطلب.');
  };

  window.toggleWorkerVerified = function (workerId) {
    const w = state.workers.find(x => x.id === workerId);
    if (!w) return;
    w.verified = !w.verified;
    saveState();
    syncWorkerToCloud(w);
    renderAdminView();
  };

  window.toggleWorkerSuspended = function (workerId) {
    const w = state.workers.find(x => x.id === workerId);
    if (!w) return;
    w.suspended = !w.suspended;
    saveState();
    syncWorkerToCloud(w);
    renderAdminView();
  };

  window.exportBackupJSON = function () {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `omal-iraq-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  window.importBackupJSON = function (e) {
    const file = e.target?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        state = Object.assign(defaultState(), parsed);
        saveState();
        renderAdminView();
        showToast('تم استيراد النسخة الاحتياطية بنجاح ✔');
      } catch (_) {
        showToast('ملف النسخة الاحتياطية غير صالح.');
      }
    };
    reader.readAsText(file);
  };

  window.clearAllAppData = function () {
    localStorage.removeItem(STORAGE_KEY);
    state = defaultState();
    renderAdminView();
    showToast('تم مسح جميع البيانات المحلية.');
  };

  /* -------------------- التهيئة والمزامنة الفورية -------------------- */
  function initRealtimeSync() {
    if ('BroadcastChannel' in window) {
      syncChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      syncChannel.onmessage = () => {
        state = loadState();
        refreshCurrentView();
      };
    }

    window.addEventListener('storage', ev => {
      if (ev.key === STORAGE_KEY) {
        state = loadState();
        refreshCurrentView();
      }
    });

    window.addEventListener('online', () => {
      document.getElementById('networkBanner')?.classList.add('hidden');
      initSupabaseCloud();
    });
    window.addEventListener('offline', () => {
      document.getElementById('networkBanner')?.classList.remove('hidden');
      updateCloudSyncBadge('local', '📴 غير متصل');
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        closeOrderChatModal();
        closeEditOrderModal();
        closeOfferModal();
        closeEscrowPayModal();
        closeRatingModal();
        closeAdminPinModal();
        closePinVerifyModal();
        closeDisputeModal();
        closeOrderModal();
        closeLiveTrackingModal();
      }
    });
  }

  function refreshCurrentView() {
    updateBadges();
    if (ui.activeChatOrderId) renderOrderChatMessages();
    if (ui.trackingOrderId) {
      const trOrder = state.orders.find(o => o.id === ui.trackingOrderId);
      if (trOrder) renderLiveTrackingMap(trOrder);
    }
    if (ui.activeTab === 'customer-orders') renderCustomerOrders();
    if (ui.activeTab === 'worker-jobs') renderWorkerJobs();
    if (ui.activeTab === 'worker-profile') renderWorkerProfileView();
    if (ui.activeTab === 'worker-earnings') renderWorkerEarnings();
    if (ui.activeTab === 'admin') renderAdminView();
  }

  document.addEventListener('DOMContentLoaded', () => {
    populateSelects();
    renderCategories();
    renderSavedAddresses();
    initRealtimeSync();
    updateHeaderAndNav();
    initSupabaseCloud();
  });
})();
