// ==================== إعدادات Supabase ====================
const SUPABASE_URL = 'https://iprkevhpfunqtfhxubot.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_2w0ZhTbVxKuUEhB-VW2Uvg_xWaZ5uZz';

let sb = null;
let cloudReady = false;
let currentUser = null;
let isAdminVerified = false;
let realtimeChannel = null;
let liveBroadcastTimer = null;
let liveBroadcastInFlight = false;
let liveTrackingPollTimer = null;
let isFlushingQueue = false;
let isPullingCloud = false;

// ==================== الثوابت والبيانات الأساسية ====================
const IRAQ_GOVS = [
  { name: 'بغداد', lat: 33.3152, lng: 44.3661 },
  { name: 'البصرة', lat: 30.5085, lng: 47.7804 },
  { name: 'نينوى', lat: 36.3489, lng: 43.1577 },
  { name: 'أربيل', lat: 36.1911, lng: 44.0092 },
  { name: 'النجف', lat: 32.0000, lng: 44.3360 },
  { name: 'كربلاء', lat: 32.6160, lng: 44.0249 },
  { name: 'السليمانية', lat: 35.5613, lng: 45.4306 },
  { name: 'ذي قار', lat: 31.0439, lng: 46.2573 },
  { name: 'بابل', lat: 32.4637, lng: 44.4196 },
  { name: 'الأنبار', lat: 33.4258, lng: 43.2992 },
  { name: 'ديالى', lat: 33.7733, lng: 45.1495 },
  { name: 'كركوك', lat: 35.4681, lng: 44.3922 },
  { name: 'صلاح الدين', lat: 34.5975, lng: 43.6793 },
  { name: 'واسط', lat: 32.5128, lng: 45.8182 },
  { name: 'القادسية', lat: 31.9879, lng: 44.9255 },
  { name: 'ميسان', lat: 31.8356, lng: 47.1448 },
  { name: 'المثنى', lat: 31.3320, lng: 45.2944 },
  { name: 'دهوك', lat: 36.8669, lng: 42.9503 }
];

const SPECIALTIES = [
  { id: 'electrician', name: 'كهربائي منازل', icon: '⚡', guide: '25,000 - 60,000 د.ع' },
  { id: 'plumber', name: 'سباك وتأسيسات', icon: '🚰', guide: '25,000 - 55,000 د.ع' },
  { id: 'ac', name: 'تبريد وتكييف', icon: '❄️', guide: '30,000 - 75,000 د.ع' },
  { id: 'cleaning', name: 'تنظيف منازل', icon: '🧹', guide: '35,000 - 80,000 د.ع' },
  { id: 'carpenter', name: 'نجار وأثاث', icon: '🪚', guide: '30,000 - 90,000 د.ع' },
  { id: 'painter', name: 'صبغ وديكور', icon: '🎨', guide: '40,000 - 150,000 د.ع' },
  { id: 'builder', name: 'بنّاء وترميم', icon: '🧱', guide: '45,000 - 120,000 د.ع' },
  { id: 'moving', name: 'نقل أثاث وعمالة', icon: '🚚', guide: '50,000 - 150,000 د.ع' },
  { id: 'satellite', name: 'ستلايت وكاميرات', icon: '📡', guide: '20,000 - 50,000 د.ع' },
  { id: 'appliances', name: 'صيانة أجهزة منزلية', icon: '🧺', guide: '25,000 - 65,000 د.ع' }
];

const MAP_STYLE_DEFS = {
  streets: {
    key: 'streets',
    shortLabel: '🗺️ شوارع',
    fullLabel: '🗺️ خريطة الشوارع والأماكن (عربي)',
    url: 'https://mt{s}.google.com/vt/lyrs=m&hl=ar&gl=IQ&x={x}&y={y}&z={z}',
    fallbackUrl: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    subdomains: ['0', '1', '2', '3'],
    maxZoom: 21
  },
  hybrid: {
    key: 'hybrid',
    shortLabel: '🛰️ ستلايت + أسماء',
    fullLabel: '🛰️ ستلايت هجين مع أسماء الشوارع والأماكن',
    url: 'https://mt{s}.google.com/vt/lyrs=y&hl=ar&gl=IQ&x={x}&y={y}&z={z}',
    fallbackUrl: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    subdomains: ['0', '1', '2', '3'],
    maxZoom: 21
  },
  terrain: {
    key: 'terrain',
    shortLabel: '⛰️ تضاريس',
    fullLabel: '⛰️ خريطة التضاريس والطرق الرئيسية (عربي)',
    url: 'https://mt{s}.google.com/vt/lyrs=p&hl=ar&gl=IQ&x={x}&y={y}&z={z}',
    fallbackUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    subdomains: ['0', '1', '2', '3'],
    maxZoom: 20
  }
};

function normalizeMapStyleKey(raw) {
  if (raw === 'sat' || raw === 'hybrid') return 'hybrid';
  if (raw === 'terrain') return 'terrain';
  return 'streets';
}

const DEFAULT_PREFS = {
  soundEnabled: true,
  inAppToasts: true,
  autoGpsOnOrder: true,
  defaultMapLayer: 'streets',
  darkMode: false,
  fontScale: 'normal'
};

// مفاتيح التخزين (الحفاظ على v14 لعدم فقدان بيانات الحسابات الحالية + مفاتيح جديدة للطابور والهوية)
const STORAGE_KEYS = {
  role: 'iw_role_v14',
  profile: 'iw_profile_v14',
  prefs: 'iw_prefs_v14',
  savedGps: 'iw_saved_gps_v14',
  workers: 'iw_workers_v14',
  orders: 'iw_orders_v14',
  payouts: 'iw_payouts_v14',
  tickets: 'iw_tickets_v14',
  liveLocs: 'iw_live_locs_v14',
  supportChat: 'iw_support_chat_v14'
};

const ACTIVE_WORKER_ID_KEY = 'iw_active_worker_id_v15';
const PENDING_ORDERS_KEY = 'iw_pending_orders_v15';
const PENDING_OPS_KEY = 'iw_pending_order_patches_v15';
const PENDING_WORKERS_KEY = 'iw_pending_workers_v15';
const MY_LOCAL_ORDER_IDS_KEY = 'iw_my_order_ids_v15';

function safeJsonParse(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    console.warn('localStorage parse failed for', key, err);
    return fallback;
  }
}

let state = {
  role: localStorage.getItem(STORAGE_KEYS.role) || '',
  activeTab: 'portal',
  profile: safeJsonParse(STORAGE_KEYS.profile, { name: '', phone: '', gov: 'بغداد' }),
  prefs: Object.assign({}, DEFAULT_PREFS, safeJsonParse(STORAGE_KEYS.prefs, {})),
  savedGps: safeJsonParse(STORAGE_KEYS.savedGps, null),
  workers: safeJsonParse(STORAGE_KEYS.workers, []),
  orders: safeJsonParse(STORAGE_KEYS.orders, []),
  payouts: safeJsonParse(STORAGE_KEYS.payouts, []),
  tickets: safeJsonParse(STORAGE_KEYS.tickets, []),
  liveLocs: safeJsonParse(STORAGE_KEYS.liveLocs, {}),
  filterGov: '',
  customerStatusFilter: 'all',
  workerScope: 'available',
  workerStatusFilter: 'all',
  adminTab: 'workers',
  activeBroadcastOrderId: null,
  activeTrackingOrderId: null
};

// مراجع الخرائط والنوافذ النشطة
let pickerMap = null;
let pickerMarker = null;
let pickerLayers = {};
let pickerLayerType = normalizeMapStyleKey(state.prefs.defaultMapLayer);
let pickerCoords = { lat: 33.3152, lng: 44.3661 };
let pickerLastResolvedAddress = '';
let reverseGeocodeTimer = null;
let placeSearchTimer = null;
let placeSearchAbort = null;
let lastPlaceSearchResults = [];

let inAppMap = null;
let inAppTargetMarker = null;
let inAppMyMarker = null;
let inAppWorkerMarker = null;
let inAppRouteLine = null;
let inAppLayers = {};
let inAppLayerType = normalizeMapStyleKey(state.prefs.defaultMapLayer);
let inAppTargetCoords = null;
let inAppMyCoords = null;

let activeOfferOrderId = null;
let activeRatingOrderId = null;
let selectedRatingStars = 5;
let activePinVerifyOrderId = null;
let activePinVerifyAction = null;
let activeDisputeOrderId = null;
let activeEditOrderId = null;
let activeChatOrderId = null;
let lastRenderedWorkerId = null;
let lastSupportTicketText = '';
let supportMessages = safeJsonParse(STORAGE_KEYS.supportChat, []);

// ==================== أدوات مساعدة عامة ====================
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsSingle(str) {
  return String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '')
    .replace(/\n/g, ' ');
}

function normalizeDigits(val) {
  const map = {
    '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
    '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
    '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
    '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9'
  };
  return String(val || '').replace(/[٠-٩۰-۹]/g, d => map[d] || d);
}

function normalizeDigitsInput(el) {
  if (!el) return;
  const pos = el.selectionStart;
  el.value = normalizeDigits(el.value);
  try { el.setSelectionRange(pos, pos); } catch (_) {}
}

function formatIQD(num) {
  return Math.round(Number(num) || 0).toLocaleString('en-US') + ' د.ع';
}

function genId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return prefix + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
}

function genPin4() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function isValidLatLng(lat, lng) {
  const la = Number(lat);
  const ln = Number(lng);
  return Number.isFinite(la) && Number.isFinite(ln) && la >= -90 && la <= 90 && ln >= -180 && ln <= 180;
}

function getGovCoords(govName) {
  const found = IRAQ_GOVS.find(g => g.name === govName);
  return found ? { lat: found.lat, lng: found.lng } : { lat: 33.3152, lng: 44.3661 };
}

function haversineKm(lat1, lon1, lat2, lon2) {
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

function saveLocalState() {
  try {
    localStorage.setItem(STORAGE_KEYS.role, state.role || '');
    localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(state.profile));
    localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(state.prefs));
    localStorage.setItem(STORAGE_KEYS.savedGps, JSON.stringify(state.savedGps));
    localStorage.setItem(STORAGE_KEYS.workers, JSON.stringify(state.workers));
    localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(state.orders));
    localStorage.setItem(STORAGE_KEYS.payouts, JSON.stringify(state.payouts));
    localStorage.setItem(STORAGE_KEYS.tickets, JSON.stringify(state.tickets));
    localStorage.setItem(STORAGE_KEYS.liveLocs, JSON.stringify(state.liveLocs));
  } catch (err) {
    console.warn('saveLocalState failed:', err);
    showToast('تعذر حفظ البيانات محلياً (قد تكون ذاكرة المتصفح ممتلئة)', 'error');
  }
}

function getMyLocalOrderIds() {
  const arr = safeJsonParse(MY_LOCAL_ORDER_IDS_KEY, []);
  return new Set(Array.isArray(arr) ? arr : []);
}

function trackMyLocalOrderId(orderId) {
  if (!orderId) return;
  const set = getMyLocalOrderIds();
  set.add(orderId);
  localStorage.setItem(MY_LOCAL_ORDER_IDS_KEY, JSON.stringify(Array.from(set)));
}

function untrackMyLocalOrderId(orderId) {
  const set = getMyLocalOrderIds();
  set.delete(orderId);
  localStorage.setItem(MY_LOCAL_ORDER_IDS_KEY, JSON.stringify(Array.from(set)));
}

function isMyCustomerOrder(order) {
  if (!order) return false;
  if (currentUser && order.customerId && order.customerId === currentUser.id) return true;
  if (getMyLocalOrderIds().has(order.id)) return true;
  if (!currentUser && order.customerId === 'local_customer') return true;
  return false;
}

// ==================== طابور العمل دون إنترنت والمزامنة الآمنة ====================
function getPendingOrdersQueue() {
  const list = safeJsonParse(PENDING_ORDERS_KEY, []);
  return Array.isArray(list) ? list : [];
}

function savePendingOrdersQueue(list) {
  localStorage.setItem(PENDING_ORDERS_KEY, JSON.stringify(list));
}

function enqueuePendingOrder(orderObj) {
  const queue = getPendingOrdersQueue();
  const idx = queue.findIndex(item => item.id === orderObj.id);
  if (idx >= 0) queue[idx] = orderObj;
  else queue.push(orderObj);
  savePendingOrdersQueue(queue);
}

function removePendingOrder(orderId) {
  const next = getPendingOrdersQueue().filter(item => item.id !== orderId);
  savePendingOrdersQueue(next);
}

function isOrderPendingCreate(orderId) {
  return getPendingOrdersQueue().some(item => item.id === orderId);
}

function getPendingOrderPatches() {
  const map = safeJsonParse(PENDING_OPS_KEY, {});
  return map && typeof map === 'object' ? map : {};
}

function savePendingOrderPatches(map) {
  localStorage.setItem(PENDING_OPS_KEY, JSON.stringify(map));
}

function enqueueOrderPatch(orderId, patch) {
  if (isOrderPendingCreate(orderId)) {
    const queue = getPendingOrdersQueue();
    const pending = queue.find(item => item.id === orderId);
    if (pending) {
      if ('specialty' in patch) pending.specialty = patch.specialty;
      if ('gov' in patch) pending.gov = patch.gov;
      if ('area' in patch) pending.area = patch.area;
      if ('scheduled_time' in patch) pending.time = patch.scheduled_time;
      if ('payment_method' in patch) pending.paymentMethod = patch.payment_method;
      if ('details' in patch) pending.details = patch.details;
      if ('offers' in patch) pending.offers = patch.offers;
      if ('status' in patch) pending.status = patch.status;
      if ('assigned_worker_id' in patch) pending.assignedWorkerId = patch.assigned_worker_id;
      if ('assigned_worker_name' in patch) pending.assignedWorkerName = patch.assigned_worker_name;
      if ('assigned_worker_phone' in patch) pending.assignedWorkerPhone = patch.assigned_worker_phone;
      if ('agreed_price' in patch) pending.agreedPrice = patch.agreed_price;
      if ('messages' in patch) pending.messages = patch.messages;
      if ('rated' in patch) pending.rated = patch.rated;
      if ('dispute_reason' in patch) pending.disputeReason = patch.dispute_reason;
      savePendingOrdersQueue(queue);
    }
    return;
  }
  const patches = getPendingOrderPatches();
  patches[orderId] = Object.assign({}, patches[orderId] || {}, patch);
  savePendingOrderPatches(patches);
}

function clearOrderPatch(orderId) {
  const patches = getPendingOrderPatches();
  if (orderId in patches) {
    delete patches[orderId];
    savePendingOrderPatches(patches);
  }
}

function getPendingWorkersQueue() {
  const list = safeJsonParse(PENDING_WORKERS_KEY, []);
  return Array.isArray(list) ? list : [];
}

function enqueuePendingWorker(workerObj) {
  const queue = getPendingWorkersQueue();
  const idx = queue.findIndex(w => w.id === workerObj.id);
  if (idx >= 0) queue[idx] = workerObj;
  else queue.push(workerObj);
  localStorage.setItem(PENDING_WORKERS_KEY, JSON.stringify(queue));
}

function orderToDbPayload(order) {
  return {
    id: order.id,
    customer_id: currentUser?.id || (order.customerId && order.customerId !== 'local_customer' ? order.customerId : null),
    customer_name: order.customerName,
    phone: order.phone,
    specialty: order.specialty,
    gov: order.gov,
    area: order.area,
    scheduled_time: order.time,
    details: order.details,
    payment_method: order.paymentMethod,
    lat: Number(order.lat),
    lng: Number(order.lng),
    status: order.status || 'open',
    offers: Array.isArray(order.offers) ? order.offers : [],
    assigned_worker_id: order.assignedWorkerId || null,
    assigned_worker_name: order.assignedWorkerName || '',
    assigned_worker_phone: order.assignedWorkerPhone || '',
    agreed_price: Number(order.agreedPrice || 0),
    completion_pin: order.completionPin || genPin4(),
    messages: Array.isArray(order.messages) ? order.messages : [],
    rated: !!order.rated,
    dispute_reason: order.disputeReason || ''
  };
}

function workerToDbPayload(worker) {
  return {
    id: worker.id,
    user_id: currentUser?.id || (worker.userId && worker.userId !== 'local_worker' ? worker.userId : null),
    name: worker.name,
    phone: worker.phone,
    gov: worker.gov,
    area: worker.area,
    specialties: Array.isArray(worker.specialties) ? worker.specialties : [],
    available: worker.available !== false,
    verified: !!worker.verified,
    rating: Number(worker.rating || 5.0),
    reviews_count: Number(worker.reviewsCount || 0),
    reviews: Array.isArray(worker.reviews) ? worker.reviews : []
  };
}

async function flushPendingQueue() {
  if (!sb || !navigator.onLine || isFlushingQueue) return;
  isFlushingQueue = true;

  try {
    // 1) رفع ملفات العمال المعلقة محلياً
    const workerQueue = getPendingWorkersQueue();
    if (workerQueue.length) {
      const remainingWorkers = [];
      for (const worker of workerQueue) {
        const { error } = await sb.from('workers').upsert(workerToDbPayload(worker), { onConflict: 'id' });
        if (error) {
          console.warn('Pending worker sync failed:', error.message);
          remainingWorkers.push(worker);
        }
      }
      localStorage.setItem(PENDING_WORKERS_KEY, JSON.stringify(remainingWorkers));
    }

    // 2) رفع الطلبات المنشأة محلياً باستخدام upsert لمنع التكرار
    const orderQueue = getPendingOrdersQueue();
    if (orderQueue.length) {
      const remainingOrders = [];
      for (const order of orderQueue) {
        const { error } = await sb.from('orders').upsert(orderToDbPayload(order), { onConflict: 'id' });
        if (error) {
          console.warn('Pending order sync failed:', error.message);
          remainingOrders.push(order);
        }
      }
      savePendingOrdersQueue(remainingOrders);
    }

    // 3) رفع تحديثات الطلبات المعلقة
    const patches = getPendingOrderPatches();
    const patchIds = Object.keys(patches);
    if (patchIds.length) {
      const nextPatches = Object.assign({}, patches);
      for (const oid of patchIds) {
        const { error } = await sb.from('orders').update(patches[oid]).eq('id', oid);
        if (!error) delete nextPatches[oid];
        else console.warn('Pending patch sync failed for', oid, error.message);
      }
      savePendingOrderPatches(nextPatches);
    }
  } finally {
    isFlushingQueue = false;
  }
}

function getPendingSyncCount() {
  return (
    getPendingOrdersQueue().length +
    Object.keys(getPendingOrderPatches()).length +
    getPendingWorkersQueue().length
  );
}

// ==================== الإشعارات والأصوات ====================
function playTone(type = 'notify') {
  if (!state.prefs.soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.11);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.36);
    } else if (type === 'error') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.setValueAtTime(190, now + 0.12);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.32);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(784, now + 0.09);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  } catch (_) {}
}

let toastTimeout = null;
function showToast(msg, type = 'info') {
  if (type === 'success' || type === 'notify') playTone(type);
  if (!state.prefs.inAppToasts && type === 'info') return;

  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden', 'bg-slate-900', 'bg-emerald-900', 'bg-rose-900');
  if (type === 'success') el.classList.add('bg-emerald-900');
  else if (type === 'error') el.classList.add('bg-rose-900');
  else el.classList.add('bg-slate-900');

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.add('hidden'), 3400);
}

function sendSystemNotification(title, body) {
  if ('Notification' in window && Notification.permission === 'granted') {
    try { new Notification(title, { body, icon: './icon-192.png' }); } catch (_) {}
  }
}

// ==================== تطبيق تفضيلات المظهر والإعدادات ====================
function applyAppPreferences() {
  document.body.classList.toggle('dark-mode', !!state.prefs.darkMode);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', state.prefs.darkMode ? '#0b1220' : '#115e59');
  document.documentElement.classList.toggle('font-large', state.prefs.fontScale === 'large');

  const switchMap = {
    toggleSoundPref: !!state.prefs.soundEnabled,
    toggleToastPref: !!state.prefs.inAppToasts,
    toggleAutoGpsPref: !!state.prefs.autoGpsOnOrder,
    toggleDarkModePref: !!state.prefs.darkMode
  };
  Object.entries(switchMap).forEach(([id, isOn]) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.classList.toggle('on', isOn);
    btn.setAttribute('aria-checked', String(isOn));
  });

  const normalBtn = document.getElementById('fontScaleNormalBtn');
  const largeBtn = document.getElementById('fontScaleLargeBtn');
  if (normalBtn && largeBtn) {
    const isLarge = state.prefs.fontScale === 'large';
    normalBtn.className = !isLarge
      ? 'px-3 py-1.5 rounded-lg text-xs font-extrabold bg-white text-teal-900 shadow-sm'
      : 'px-3 py-1.5 rounded-lg text-xs font-extrabold text-slate-600';
    largeBtn.className = isLarge
      ? 'px-3 py-1.5 rounded-lg text-xs font-extrabold bg-white text-teal-900 shadow-sm'
      : 'px-3 py-1.5 rounded-lg text-xs font-extrabold text-slate-600';
  }

  const normalizedStyle = normalizeMapStyleKey(state.prefs.defaultMapLayer);
  state.prefs.defaultMapLayer = normalizedStyle;
  pickerLayerType = normalizedStyle;
  inAppLayerType = normalizedStyle;

  const mapSelect = document.getElementById('selectDefaultMapLayer');
  if (mapSelect) {
    if (!mapSelect.querySelector('option[value="hybrid"]')) {
      mapSelect.innerHTML = `
        <option value="streets">🗺️ شوارع وأماكن (عربي حديث)</option>
        <option value="hybrid">🛰️ ستلايت + أسماء الشوارع</option>
        <option value="terrain">⛰️ تضاريس وطرق رئيسية</option>
      `;
    }
    mapSelect.value = normalizedStyle;
  }

  const notifText = document.getElementById('browserNotifStatusText');
  if (notifText) {
    if (!('Notification' in window)) notifText.textContent = 'متصفحك لا يدعم إشعارات النظام المباشرة';
    else if (Notification.permission === 'granted') notifText.textContent = '✅ إشعارات النظام مفعّلة على هذا الجهاز';
    else if (Notification.permission === 'denied') notifText.textContent = '⚠️ تم حظر الإشعارات من إعدادات المتصفح';
    else notifText.textContent = 'استقبال إشعارات المتصفح حتى في الخلفية';
  }

  const gpsBadge = document.getElementById('settingsSavedGpsBadge');
  if (gpsBadge) {
    if (state.savedGps && isValidLatLng(state.savedGps.lat, state.savedGps.lng)) {
      gpsBadge.textContent = `📍 ${Number(state.savedGps.lat).toFixed(4)}, ${Number(state.savedGps.lng).toFixed(4)}`;
      gpsBadge.className = 'text-[11px] text-emerald-700 font-extrabold';
    } else {
      gpsBadge.textContent = 'غير محفوظ';
      gpsBadge.className = 'text-[11px] text-slate-500 font-bold';
    }
  }

  renderSettingsHeaderCard();
}

function toggleAppPreference(key) {
  state.prefs[key] = !state.prefs[key];
  saveLocalState();
  applyAppPreferences();
  showToast('تم حفظ الإعداد ✔', 'success');
}

function setFontScalePref(scale) {
  state.prefs.fontScale = scale === 'large' ? 'large' : 'normal';
  saveLocalState();
  applyAppPreferences();
  showToast(scale === 'large' ? 'تم تكبير خط الواجهة 🔠' : 'تمت استعادة حجم الخط العادي', 'success');
}

function changeDefaultMapLayerPref(val) {
  state.prefs.defaultMapLayer = normalizeMapStyleKey(val);
  saveLocalState();
  applyAppPreferences();
  showToast('تم تحديث نوع الخريطة الافتراضي 🗺️', 'success');
}

function testNotificationSound() {
  const prev = state.prefs.soundEnabled;
  state.prefs.soundEnabled = true;
  playTone('success');
  state.prefs.soundEnabled = prev;
  showToast('🔊 تم تشغيل نغمة التنبيه التجريبية');
}

function requestSystemNotifications() {
  if (!('Notification' in window)) return showToast('متصفحك لا يدعم إشعارات النظام', 'error');
  Notification.requestPermission().then(perm => {
    applyAppPreferences();
    if (perm === 'granted') {
      showToast('تم تفعيل إشعارات النظام بنجاح 🔔', 'success');
      sendSystemNotification('عمّال العراق 🇮🇶', 'تم تفعيل الإشعارات الفورية بنجاح!');
    } else {
      showToast('لم يتم منح إذن الإشعارات من المتصفح', 'error');
    }
  });
}

function refreshSavedLocationFromSettings() {
  if (!navigator.geolocation) return showToast('جهازك لا يدعم تحديد الموقع GPS', 'error');
  showToast('جاري التقاط موقعك الدقيق عبر GPS...');
  navigator.geolocation.getCurrentPosition(
    pos => {
      state.savedGps = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        updatedAt: new Date().toISOString()
      };
      saveLocalState();
      applyAppPreferences();
      showToast('تم تحديث وحفظ موقعك الدقيق بنجاح 📍', 'success');
    },
    () => showToast('تعذر الوصول إلى GPS، تأكد من تفعيل الموقع في جهازك', 'error'),
    { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
  );
}

function clearSavedLocationFromSettings() {
  state.savedGps = null;
  saveLocalState();
  applyAppPreferences();
  showToast('تم مسح الموقع المحفوظ');
}

function toggleSettingsGuideBox() {
  const body = document.getElementById('settingsGuideBody');
  const arrow = document.getElementById('settingsGuideArrow');
  if (!body) return;
  const hidden = body.classList.toggle('hidden');
  if (arrow) arrow.textContent = hidden ? '▼' : '▲';
}

function shareIraqWorkersApp() {
  const shareData = {
    title: 'عمّال العراق 🇮🇶',
    text: 'اطلب أفضل المهنيين في جميع محافظات العراق بضغطة زر عبر منصة عمّال العراق!',
    url: window.location.href
  };
  if (navigator.share) {
    navigator.share(shareData).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(window.location.href);
    showToast('تم نسخ رابط التطبيق للمشاركة 📋', 'success');
  }
}

async function clearAppLocalCache() {
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r => r.update()));
    }
    showToast('تم تحديث ملفات التطبيق وتنظيف الكاش ✨', 'success');
    setTimeout(() => window.location.reload(), 900);
  } catch (err) {
    console.warn('clearAppLocalCache error:', err);
    window.location.reload();
  }
}

function renderSettingsHeaderCard() {
  const name = state.profile.name || (currentUser?.email ? currentUser.email.split('@')[0] : 'مستخدم عمّال العراق');
  const avatar = document.getElementById('settingsUserAvatar');
  const hName = document.getElementById('settingsHeaderName');
  const hSub = document.getElementById('settingsHeaderSub');
  const roleBadge = document.getElementById('settingsRoleBadge');
  const statusPill = document.getElementById('settingsAccountStatusPill');
  const switchLabel = document.getElementById('settingsSwitchRoleLabel');

  if (avatar) avatar.textContent = name.trim().charAt(0) || 'ع';
  if (hName) hName.textContent = name;
  if (hSub) {
    hSub.textContent = currentUser
      ? `${currentUser.email} • ${state.profile.gov || 'بغداد'}`
      : `${state.profile.phone || 'بدون رقم هاتف'} • ${state.profile.gov || 'بغداد'}`;
  }

  const isWorker = state.role === 'worker';
  if (roleBadge) roleBadge.textContent = isWorker ? 'وضع العامل 👷' : 'وضع الزبون 🙋‍♂️';
  if (switchLabel) switchLabel.textContent = isWorker ? 'التبديل إلى وضع الزبون' : 'التبديل إلى وضع العامل';

  if (statusPill) {
    if (currentUser) {
      statusPill.textContent = '☁️ حساب سحابي موثّق';
      statusPill.className = 'text-[11px] font-extrabold bg-emerald-400/25 text-emerald-100 px-3 py-1 rounded-full whitespace-nowrap shrink-0';
    } else if (cloudReady && navigator.onLine) {
      statusPill.textContent = '🌐 متصل بالسحابة';
      statusPill.className = 'text-[11px] font-extrabold bg-sky-400/25 text-sky-100 px-3 py-1 rounded-full whitespace-nowrap shrink-0';
    } else {
      statusPill.textContent = '🔒 وضع محلي';
      statusPill.className = 'text-[11px] font-extrabold bg-white/15 px-3 py-1 rounded-full whitespace-nowrap shrink-0';
    }
  }
}

// ==================== تهيئة Supabase والمصادقة السحابية ====================
async function initSupabase() {
  if (
    typeof window.supabase === 'undefined' ||
    !SUPABASE_URL ||
    SUPABASE_URL.includes('YOUR_PROJECT_ID')
  ) {
    updateCloudBadge(false);
    return;
  }

  try {
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const { data, error } = await sb.auth.getSession();
    if (error) console.warn('getSession warning:', error.message);
    currentUser = data?.session?.user || null;
    cloudReady = true;
    updateCloudBadge(true);
    updateAuthUI();

    sb.auth.onAuthStateChange(async (_event, session) => {
      const prevUserId = currentUser?.id || null;
      currentUser = session?.user || null;
      if (prevUserId !== (currentUser?.id || null)) {
        isAdminVerified = false;
        lastRenderedWorkerId = null;
        if (state.activeTab === 'admin' || !document.getElementById('view-admin')?.classList.contains('hidden')) {
          openPortalSelector();
        }
      }
      updateAuthUI();
      renderSettingsHeaderCard();
      if (currentUser) {
        await pullAllFromCloud();
      } else {
        renderAll();
      }
    });

    await pullAllFromCloud();
    setupRealtimeSync();
  } catch (err) {
    console.warn('Supabase init fallback:', err);
    updateCloudBadge(false);
  }
}

function updateCloudBadge(online) {
  const badge = document.getElementById('cloudSyncBadge');
  if (!badge) return;
  const pendingCount = getPendingSyncCount();
  if (online && navigator.onLine) {
    if (pendingCount > 0) {
      badge.textContent = `⏳ مزامنة (${pendingCount})`;
      badge.className = 'text-[11px] bg-amber-500/30 text-amber-100 border border-amber-400/50 px-2.5 py-1 rounded-full font-bold whitespace-nowrap';
    } else {
      badge.textContent = currentUser ? '☁️ متزامن' : '🌐 متصل';
      badge.className = 'text-[11px] bg-emerald-500/25 text-emerald-100 border border-emerald-400/40 px-2.5 py-1 rounded-full font-bold whitespace-nowrap';
    }
  } else {
    badge.textContent = pendingCount > 0 ? `📴 محلي (${pendingCount})` : '📴 محلي';
    badge.className = 'text-[11px] bg-white/15 px-2.5 py-1 rounded-full font-bold whitespace-nowrap';
  }
}

function updateAuthUI() {
  const outBox = document.getElementById('authLoggedOutBox');
  const inBox = document.getElementById('authLoggedInBox');
  const label = document.getElementById('authLoggedInLabel');
  const idEl = document.getElementById('authLoggedInId');
  const info = document.getElementById('authUserInfo');

  if (currentUser) {
    outBox?.classList.add('hidden');
    inBox?.classList.remove('hidden');
    if (label) label.textContent = `متصل بحسابك: ${currentUser.email}`;
    if (idEl) idEl.textContent = `معرّف الحساب: ${currentUser.id.slice(0, 8)}...`;
    if (info) info.textContent = 'بياناتك وطلباتك محفوظة ومزامنة سحابياً';
  } else {
    outBox?.classList.remove('hidden');
    inBox?.classList.add('hidden');
    if (info) info.textContent = 'لحفظ طلباتك ومحفظتك عند تغيير الجهاز';
  }
  updateCloudBadge(cloudReady);
  renderSettingsHeaderCard();
}

async function signInCloud() {
  if (!sb) return showToast('الربط السحابي غير مفعّل بعد — تعمل حالياً بالوضع المحلي', 'error');
  const email = document.getElementById('authEmail')?.value.trim();
  const password = document.getElementById('authPassword')?.value;
  if (!email || !password) return showToast('أدخل البريد الإلكتروني وكلمة المرور', 'error');

  const btn = document.getElementById('btnSignIn');
  if (btn) btn.disabled = true;
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (btn) btn.disabled = false;

  if (error) return showToast('خطأ في الدخول: ' + error.message, 'error');
  showToast('تم تسجيل الدخول بنجاح ✔', 'success');
}

async function signUpCloud() {
  if (!sb) return showToast('الربط السحابي غير مفعّل بعد', 'error');
  const email = document.getElementById('authEmail')?.value.trim();
  const password = document.getElementById('authPassword')?.value;
  if (!email || !password || password.length < 6) {
    return showToast('أدخل بريداً صحيحاً وكلمة مرور من 6 أحرف على الأقل', 'error');
  }

  const btn = document.getElementById('btnSignUp');
  if (btn) btn.disabled = true;
  const { error } = await sb.auth.signUp({ email, password });
  if (btn) btn.disabled = false;

  if (error) return showToast('تعذر إنشاء الحساب: ' + error.message, 'error');
  showToast('تم إنشاء الحساب! تحقق من بريدك أو سجّل الدخول ✔', 'success');
}

async function sendMagicLinkCloud() {
  if (!sb) return showToast('الربط السحابي غير مفعّل بعد', 'error');
  const email = document.getElementById('authEmail')?.value.trim();
  if (!email) return showToast('اكتب بريدك الإلكتروني أولاً', 'error');

  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin + window.location.pathname }
  });
  if (error) return showToast('خطأ: ' + error.message, 'error');
  showToast('تم إرسال رابط الدخول السريع إلى بريدك الإلكتروني ✉️', 'success');
}

async function resetPasswordCloud() {
  if (!sb) return showToast('الربط السحابي غير مفعّل بعد', 'error');
  const email = (document.getElementById('authEmail')?.value || currentUser?.email || '').trim();
  if (!email) return showToast('اكتب بريدك الإلكتروني لإرسال رابط الاستعادة', 'error');

  const { error } = await sb.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + window.location.pathname
  });
  if (error) return showToast('تعذر إرسال الرابط: ' + error.message, 'error');
  showToast('تم إرسال رابط إعادة تعيين كلمة المرور لبريدك 🔑', 'success');
}

function resetPasswordFromSettings() {
  if (currentUser?.email) {
    resetPasswordCloud();
  } else {
    document.getElementById('authEmail')?.focus();
    showToast('أدخل بريدك الإلكتروني في قسم ربط الحساب ثم اضغط نسيت كلمة المرور');
  }
}

async function signOutCloud() {
  stopWorkerLiveBroadcast();
  closeOrderChatModal();
  closeInAppMapModal();
  isAdminVerified = false;
  lastRenderedWorkerId = null;
  if (sb) {
    const { error } = await sb.auth.signOut();
    if (error) console.warn('signOut warning:', error.message);
  }
  currentUser = null;
  updateAuthUI();
  renderAll();
  if (!document.getElementById('view-admin')?.classList.contains('hidden')) {
    openPortalSelector();
  }
  showToast('تم تسجيل الخروج');
}

async function manualCloudSync() {
  const btn = document.getElementById('btnManualSync');
  if (btn) btn.disabled = true;
  if (sb && navigator.onLine) {
    await pullAllFromCloud();
    const pending = getPendingSyncCount();
    if (pending > 0) {
      showToast(`تمت المزامنة الجزئية — ما زالت ${pending} عملية بانتظار الرفع`, 'info');
    } else {
      showToast('تمت مزامنة جميع البيانات مع السحابة ☁️', 'success');
    }
  } else {
    saveLocalState();
    updateCloudBadge(false);
    renderAll();
    showToast('تم حفظ البيانات محلياً — ستتم المزامنة فور عودة الإنترنت ✔', 'info');
  }
  if (btn) btn.disabled = false;
}

async function pullAllFromCloud() {
  if (!sb || !navigator.onLine || isPullingCloud) return;
  isPullingCloud = true;

  try {
    // نرفع التغييرات المحلية أولاً قبل السحب لمنع ضياعها أو الكتابة فوقها
    await flushPendingQueue();

    const [wRes, oRes, pRes] = await Promise.all([
      sb.from('workers').select('*').order('created_at', { ascending: false }),
      sb.from('orders').select('*').order('created_at', { ascending: false }),
      sb.from('payout_requests').select('*').order('created_at', { ascending: false })
    ]);

    if (wRes.error) console.warn('Pull workers error:', wRes.error.message);
    if (oRes.error) console.warn('Pull orders error:', oRes.error.message);
    if (pRes.error) console.warn('Pull payouts error:', pRes.error.message);

    if (!wRes.error && Array.isArray(wRes.data)) {
      const cloudWorkers = wRes.data.map(mapDbWorker);
      const cloudWorkerIds = new Set(cloudWorkers.map(w => w.id));
      const pendingWorkers = getPendingWorkersQueue().filter(w => !cloudWorkerIds.has(w.id));
      const localOnlyWorkers = state.workers.filter(
        w => w.userId === 'local_worker' && !cloudWorkerIds.has(w.id) && !pendingWorkers.some(pw => pw.id === w.id)
      );
      state.workers = [...pendingWorkers, ...localOnlyWorkers, ...cloudWorkers];
    }

    if (!oRes.error && Array.isArray(oRes.data)) {
      const existingPinById = new Map(state.orders.map(o => [o.id, o.completionPin]));
      const pendingPatches = getPendingOrderPatches();
      const cloudOrders = oRes.data.map(row => {
        const mapped = mapDbOrder(row, existingPinById.get(row.id) || '');
        const patch = pendingPatches[mapped.id];
        if (patch) applyPatchToLocalOrder(mapped, patch);
        return mapped;
      });
      const cloudOrderIds = new Set(cloudOrders.map(o => o.id));
      const pendingCreates = getPendingOrdersQueue().filter(o => !cloudOrderIds.has(o.id));
      const deduped = new Map();
      [...pendingCreates, ...cloudOrders].forEach(o => {
        if (o && o.id && !deduped.has(o.id)) deduped.set(o.id, o);
      });
      state.orders = Array.from(deduped.values());
    }

    if (!pRes.error && Array.isArray(pRes.data)) {
      const cloudPayoutIds = new Set(pRes.data.map(p => p.id));
      const unsyncedLocalPayouts = state.payouts.filter(
        p => p._pendingSync && !cloudPayoutIds.has(p.id)
      );
      state.payouts = [...unsyncedLocalPayouts, ...pRes.data];
    }

    saveLocalState();
    updateCloudBadge(cloudReady);
    renderAll();

    // تحديث رسائل المحادثة المفتوحة إن وجدت
    if (activeChatOrderId) renderOrderChatMessages();
    if (state.activeTab === 'admin' && isAdminVerified) renderAdminDashboard();
  } catch (err) {
    console.warn('Cloud pull warning:', err);
  } finally {
    isPullingCloud = false;
  }
}

function applyPatchToLocalOrder(order, patch) {
  if ('specialty' in patch) order.specialty = patch.specialty;
  if ('gov' in patch) order.gov = patch.gov;
  if ('area' in patch) order.area = patch.area;
  if ('scheduled_time' in patch) order.time = patch.scheduled_time;
  if ('payment_method' in patch) order.paymentMethod = patch.payment_method;
  if ('details' in patch) order.details = patch.details;
  if ('offers' in patch) order.offers = Array.isArray(patch.offers) ? patch.offers : [];
  if ('status' in patch) order.status = patch.status;
  if ('assigned_worker_id' in patch) order.assignedWorkerId = patch.assigned_worker_id;
  if ('assigned_worker_name' in patch) order.assignedWorkerName = patch.assigned_worker_name;
  if ('assigned_worker_phone' in patch) order.assignedWorkerPhone = patch.assigned_worker_phone;
  if ('agreed_price' in patch) order.agreedPrice = Number(patch.agreed_price || 0);
  if ('messages' in patch) order.messages = Array.isArray(patch.messages) ? patch.messages : [];
  if ('rated' in patch) order.rated = !!patch.rated;
  if ('dispute_reason' in patch) order.disputeReason = patch.dispute_reason;
}

function mapDbWorker(row) {
  return {
    id: row.id,
    userId: row.user_id || '',
    name: row.name,
    phone: row.phone,
    gov: row.gov,
    area: row.area,
    specialties: Array.isArray(row.specialties) ? row.specialties : [],
    available: row.available !== false,
    verified: !!row.verified,
    rating: Number(row.rating || 5.0),
    reviewsCount: Number(row.reviews_count || 0),
    reviews: Array.isArray(row.reviews) ? row.reviews : []
  };
}

function mapDbOrder(row, fallbackPin = '') {
  const latOk = row.lat !== null && row.lat !== undefined && row.lat !== '' && Number.isFinite(Number(row.lat));
  const lngOk = row.lng !== null && row.lng !== undefined && row.lng !== '' && Number.isFinite(Number(row.lng));
  return {
    id: row.id,
    customerId: row.customer_id || '',
    customerName: row.customer_name || 'زبون',
    phone: row.phone || '',
    specialty: row.specialty || 'كهربائي منازل',
    gov: row.gov || 'بغداد',
    area: row.area || '',
    time: row.scheduled_time || '',
    details: row.details || '',
    paymentMethod: row.payment_method || 'نقداً عند الإنجاز',
    lat: latOk ? Number(row.lat) : 33.3152,
    lng: lngOk ? Number(row.lng) : 44.3661,
    status: row.status || 'open',
    offers: Array.isArray(row.offers) ? row.offers : [],
    assignedWorkerId: row.assigned_worker_id || null,
    assignedWorkerName: row.assigned_worker_name || '',
    assignedWorkerPhone: row.assigned_worker_phone || '',
    agreedPrice: Number(row.agreed_price || 0),
    completionPin: row.completion_pin || fallbackPin || '',
    messages: Array.isArray(row.messages) ? row.messages : [],
    rated: !!row.rated,
    disputeReason: row.dispute_reason || '',
    createdAt: row.created_at || new Date().toISOString()
  };
}

function setupRealtimeSync() {
  if (!sb || realtimeChannel) return;
  realtimeChannel = sb
    .channel('iraq-workers-v15-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => pullAllFromCloud())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'workers' }, () => pullAllFromCloud())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'payout_requests' }, () => pullAllFromCloud())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'worker_live_locations' }, payload => {
      const row = payload.new;
      if (row && row.order_id && isValidLatLng(row.lat, row.lng)) {
        state.liveLocs[row.order_id] = row;
        saveLocalState();
        if (state.activeTrackingOrderId === row.order_id) {
          updateTrackedWorkerMarkerOnMap(row);
        }
      }
    })
    .subscribe();
}

// ==================== التنقل والأدوار ====================
function openPortalSelector() {
  state.activeTab = 'portal';
  document.getElementById('view-portal')?.classList.remove('hidden');
  hideAllMainViewsExcept('view-portal');
  document.getElementById('nav-customer')?.classList.add('hidden');
  document.getElementById('nav-worker')?.classList.add('hidden');
  document.getElementById('modeBadge')?.classList.add('hidden');
  document.getElementById('changeModeBtn')?.classList.add('hidden');
}

function enterPortal(role) {
  state.role = role === 'worker' ? 'worker' : 'customer';
  saveLocalState();
  updateRoleHeaderAndNav();
  if (state.role === 'worker') switchTab('worker-jobs');
  else switchTab('customer-home');
}

function switchActivePortalRole() {
  const nextRole = state.role === 'worker' ? 'customer' : 'worker';
  enterPortal(nextRole);
  showToast(nextRole === 'worker' ? 'تم التبديل إلى واجهة العامل 👷' : 'تم التبديل إلى واجهة الزبون 🙋‍♂️', 'success');
}

function openSettingsTab() {
  if (!state.role) {
    state.role = 'customer';
    saveLocalState();
  }
  updateRoleHeaderAndNav();
  switchTab('customer-account');
}

function updateRoleHeaderAndNav() {
  const badge = document.getElementById('modeBadge');
  const switchBtn = document.getElementById('changeModeBtn');
  const navCust = document.getElementById('nav-customer');
  const navWork = document.getElementById('nav-worker');

  if (badge) {
    badge.classList.remove('hidden');
    badge.textContent = state.role === 'worker' ? '👷 وضع العامل' : '🙋‍♂️ وضع الزبون';
  }
  if (switchBtn) switchBtn.classList.remove('hidden');

  if (state.role === 'worker') {
    navCust?.classList.add('hidden');
    navWork?.classList.remove('hidden');
  } else {
    navWork?.classList.add('hidden');
    navCust?.classList.remove('hidden');
  }
  renderSettingsHeaderCard();
}

function hideAllMainViewsExcept(keepId) {
  const views = [
    'view-portal',
    'view-customer-home',
    'view-customer-orders',
    'view-customer-account',
    'view-worker-jobs',
    'view-worker-profile',
    'view-worker-earnings',
    'view-admin'
  ];
  views.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (id === keepId) el.classList.remove('hidden');
    else el.classList.add('hidden');
  });
}

function switchTab(tabId) {
  state.activeTab = tabId;
  hideAllMainViewsExcept('view-' + tabId);

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });

  if (tabId === 'customer-account') {
    populateProfileForm();
    applyAppPreferences();
  }
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==================== الملف الشخصي (متوافق مع صلاحية UPDATE(name, phone, gov) فقط) ====================
function populateProfileForm() {
  const nameEl = document.getElementById('profName');
  const phoneEl = document.getElementById('profPhone');
  const govEl = document.getElementById('profGov');
  if (nameEl) nameEl.value = state.profile.name || '';
  if (phoneEl) phoneEl.value = state.profile.phone || '';
  if (govEl && state.profile.gov) govEl.value = state.profile.gov;
}

async function saveAccountProfile(e) {
  e.preventDefault();
  const name = document.getElementById('profName')?.value.trim() || '';
  const phone = normalizeDigits(document.getElementById('profPhone')?.value.trim() || '');
  const gov = document.getElementById('profGov')?.value || 'بغداد';

  if (phone && !/^07[3-9][0-9]{8}$/.test(phone)) {
    showToast('يرجى إدخال رقم عراقي صحيح من 11 رقماً يبدأ بـ 07', 'error');
    return;
  }

  state.profile = { name, phone, gov };
  saveLocalState();
  renderSettingsHeaderCard();

  // نحدّث حصراً الأعمدة المسموح بها (name, phone, gov) دون إرسال role أو لمس الصلاحيات
  if (sb && currentUser && navigator.onLine) {
    const btn = document.getElementById('btnSaveProfile');
    if (btn) btn.disabled = true;
    const { error } = await sb
      .from('profiles')
      .update({ name, phone, gov })
      .eq('id', currentUser.id);
    if (btn) btn.disabled = false;

    if (error) {
      console.warn('profiles update warning:', error.message);
      showToast('تم حفظ بياناتك محلياً، وتعذر تحديث الملف السحابي حالياً', 'info');
      return;
    }
  }

  showToast('تم حفظ معلوماتك الشخصية بنجاح ✔', 'success');
}

// ==================== التخصصات والمحافظات ====================
function populateSelects() {
  const govOptions = IRAQ_GOVS.map(g => `<option value="${escapeHtml(g.name)}">${escapeHtml(g.name)}</option>`).join('');
  ['profGov', 'wGov', 'oGov', 'editOGov'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.innerHTML = govOptions;
      if (state.profile.gov) el.value = state.profile.gov;
    }
  });

  const filterGovEl = document.getElementById('filterGov');
  if (filterGovEl) {
    filterGovEl.innerHTML = `<option value="">كل محافظات العراق (18 محافظة)</option>` + govOptions;
  }

  const specOptions = SPECIALTIES.map(s => `<option value="${escapeHtml(s.name)}">${s.icon} ${escapeHtml(s.name)}</option>`).join('');
  ['oSpecialty', 'editOSpecialty'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = specOptions;
  });

  const wSpecBox = document.getElementById('wSpecialtiesCheckboxes');
  if (wSpecBox) {
    wSpecBox.innerHTML = SPECIALTIES.map(
      s => `
      <label class="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 cursor-pointer hover:border-teal-600 text-xs font-bold">
        <input type="checkbox" name="wSpec" value="${escapeHtml(s.name)}" class="accent-teal-700 w-4 h-4" />
        <span>${s.icon} ${escapeHtml(s.name)}</span>
      </label>`
    ).join('');
  }
}

function renderCategories() {
  const grid = document.getElementById('categoriesGrid');
  const countEl = document.getElementById('catCount');
  if (!grid) return;

  const q = (document.getElementById('searchSpecialty')?.value || '').trim();
  const list = SPECIALTIES.filter(s => !q || s.name.includes(q));
  if (countEl) countEl.textContent = `${list.length} اختصاص`;

  grid.innerHTML = list
    .map(
      s => `
      <button type="button" onclick="openOrderModal('${escapeJsSingle(s.name)}')"
        class="bg-white hover:border-teal-600 border border-slate-200 rounded-2xl p-3.5 text-center shadow-sm hover:shadow transition flex flex-col items-center gap-1.5">
        <span class="text-2xl sm:text-3xl">${s.icon}</span>
        <span class="font-extrabold text-xs sm:text-sm text-slate-900">${escapeHtml(s.name)}</span>
        <span class="text-[10px] text-teal-700 font-bold bg-teal-50 px-2 py-0.5 rounded-full">${escapeHtml(s.guide)}</span>
      </button>`
    )
    .join('');
}

function onFilterGovChange(val) {
  state.filterGov = val;
  renderCategories();
}

// ==================== بناء طبقات الخريطة الحديثة الثلاث وأدوات البحث ====================
function createFastTileLayer(styleKey) {
  const def = MAP_STYLE_DEFS[styleKey] || MAP_STYLE_DEFS.streets;
  let switchedToFallback = false;

  const layer = L.tileLayer(def.url, {
    subdomains: def.subdomains,
    maxZoom: def.maxZoom,
    keepBuffer: 4,
    updateWhenIdle: false,
    updateWhenZooming: false,
    crossOrigin: true
  });

  layer.on('tileerror', () => {
    if (!switchedToFallback && def.fallbackUrl) {
      switchedToFallback = true;
      layer.setUrl(def.fallbackUrl);
    }
  });

  return layer;
}

function injectModernMapControls() {
  const pickerMapEl = document.getElementById('orderPickerMap');
  if (pickerMapEl && !document.getElementById('proPickerToolbar')) {
    const toolbar = document.createElement('div');
    toolbar.id = 'proPickerToolbar';
    toolbar.dir = 'rtl';
    toolbar.className = 'mb-2 space-y-2';
    toolbar.innerHTML = `
      <div class="relative">
        <div class="flex items-center gap-1.5 bg-white border border-slate-300 focus-within:border-teal-700 rounded-xl px-3 py-2 shadow-sm">
          <span class="text-sm">🔍</span>
          <input id="iraqMapPlaceSearchInput" type="text" autocomplete="off"
            placeholder="ابحث عن شارع، حي، أو معلم في العراق (مثلاً: المنصور، الكرادة...)"
            oninput="onIraqPlaceSearchInput(this.value)"
            class="w-full text-xs font-bold bg-transparent outline-none text-slate-900 placeholder:text-slate-400" />
          <button type="button" id="clearPlaceSearchBtn" onclick="clearIraqPlaceSearch()"
            class="hidden text-xs text-slate-400 hover:text-slate-700 px-1 font-extrabold">✕</button>
        </div>
        <div id="iraqMapPlaceResults"
          class="hidden absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-[1200] max-h-48 overflow-y-auto divide-y divide-slate-100">
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-1.5">
        <div class="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 gap-1" id="pickerStyleSwitcher">
          <button type="button" data-map-style="streets" onclick="setOrderMapLayer('streets')"
            class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition">🗺️ شوارع</button>
          <button type="button" data-map-style="hybrid" onclick="setOrderMapLayer('hybrid')"
            class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition">🛰️ ستلايت + أسماء</button>
          <button type="button" data-map-style="terrain" onclick="setOrderMapLayer('terrain')"
            class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition">⛰️ تضاريس</button>
        </div>
        <span id="pickerAccuracyPill" class="text-[10px] font-extrabold bg-teal-50 text-teal-900 border border-teal-200 px-2.5 py-1 rounded-full">
          🎯 دقة عالية
        </span>
      </div>
    `;
    pickerMapEl.parentNode.insertBefore(toolbar, pickerMapEl);
  }

  const inAppCanvas = document.getElementById('inAppMapCanvas');
  if (inAppCanvas && !document.getElementById('inAppStyleSwitcherBar')) {
    const bar = document.createElement('div');
    bar.id = 'inAppStyleSwitcherBar';
    bar.dir = 'rtl';
    bar.className = 'mb-2 flex flex-wrap items-center justify-between gap-1.5';
    bar.innerHTML = `
      <div class="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 gap-1" id="inAppStyleSwitcher">
        <button type="button" data-inapp-style="streets" onclick="setInAppMapLayer('streets')"
          class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition">🗺️ شوارع</button>
        <button type="button" data-inapp-style="hybrid" onclick="setInAppMapLayer('hybrid')"
          class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition">🛰️ ستلايت + أسماء</button>
        <button type="button" data-inapp-style="terrain" onclick="setInAppMapLayer('terrain')"
          class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition">⛰️ تضاريس</button>
      </div>
      <span class="text-[11px] font-bold text-slate-500">أسماء الشوارع والمعالم مفعّلة ✔</span>
    `;
    inAppCanvas.parentNode.insertBefore(bar, inAppCanvas);
  }
}

function onIraqPlaceSearchInput(val) {
  const clearBtn = document.getElementById('clearPlaceSearchBtn');
  const resultsBox = document.getElementById('iraqMapPlaceResults');
  const q = val.trim();

  if (clearBtn) clearBtn.classList.toggle('hidden', !q);
  clearTimeout(placeSearchTimer);

  if (q.length < 2) {
    if (resultsBox) resultsBox.classList.add('hidden');
    return;
  }

  placeSearchTimer = setTimeout(() => searchIraqPlaces(q), 350);
}

function clearIraqPlaceSearch() {
  const inp = document.getElementById('iraqMapPlaceSearchInput');
  const resultsBox = document.getElementById('iraqMapPlaceResults');
  const clearBtn = document.getElementById('clearPlaceSearchBtn');
  if (inp) inp.value = '';
  if (resultsBox) resultsBox.classList.add('hidden');
  if (clearBtn) clearBtn.classList.add('hidden');
  lastPlaceSearchResults = [];
}

async function searchIraqPlaces(query) {
  const resultsBox = document.getElementById('iraqMapPlaceResults');
  if (!resultsBox) return;
  if (!navigator.onLine) {
    resultsBox.classList.remove('hidden');
    resultsBox.innerHTML = `<div class="p-3 text-xs text-slate-500 text-center">البحث غير متاح دون إنترنت — اسحب الدبوس يدوياً.</div>`;
    return;
  }

  resultsBox.classList.remove('hidden');
  resultsBox.innerHTML = `<div class="p-3 text-xs text-slate-500 font-bold text-center">🔍 جاري البحث في خرائط العراق...</div>`;

  try {
    if (placeSearchAbort) placeSearchAbort.abort();
    placeSearchAbort = new AbortController();

    const gov = document.getElementById('oGov')?.value || '';
    const fullQuery = gov && !query.includes(gov) ? `${query} ${gov} العراق` : `${query} العراق`;
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=iq&accept-language=ar&limit=6&q=${encodeURIComponent(fullQuery)}`;

    const res = await fetch(url, { signal: placeSearchAbort.signal });
    const data = await res.json();

    if (!Array.isArray(data) || !data.length) {
      lastPlaceSearchResults = [];
      resultsBox.innerHTML = `<div class="p-3 text-xs text-slate-500 text-center">لم يتم العثور على نتائج مطابقة — جرّب اسم الحي أو اسحب الدبوس يدوياً.</div>`;
      return;
    }

    lastPlaceSearchResults = data;
    resultsBox.innerHTML = data
      .map((item, idx) => {
        const shortName = String(item.display_name || '').split('،').slice(0, 3).join('، ');
        return `
          <button type="button" onclick="selectIraqSearchResultByIndex(${idx})"
            class="w-full text-right px-3 py-2.5 hover:bg-teal-50 transition flex items-start gap-2">
            <span class="text-teal-700 text-xs mt-0.5">📍</span>
            <span class="text-xs font-bold text-slate-800 leading-snug">${escapeHtml(shortName)}</span>
          </button>`;
      })
      .join('');
  } catch (err) {
    if (err.name !== 'AbortError') {
      console.warn('Place search error:', err);
      resultsBox.classList.add('hidden');
    }
  }
}

function selectIraqSearchResultByIndex(idx) {
  const item = lastPlaceSearchResults[idx];
  if (!item) return;
  const lat = Number(item.lat);
  const lng = Number(item.lon);
  if (!isValidLatLng(lat, lng)) return;

  const label = String(item.display_name || '').split('،').slice(0, 3).join('، ');
  clearIraqPlaceSearch();
  pickerCoords = { lat, lng };
  if (pickerMap && pickerMarker) {
    pickerMap.flyTo([lat, lng], 16, { duration: 0.8 });
    pickerMarker.setLatLng([lat, lng]);
  }
  const areaInput = document.getElementById('oArea');
  if (areaInput && label) {
    areaInput.value = label;
    areaInput.dataset.autoFilled = '1';
  }
  pickerLastResolvedAddress = label;
  updatePickerStatusText();
  showToast(`تم الانتقال إلى: ${label}`, 'success');
}

function scheduleReverseGeocode(lat, lng) {
  if (!navigator.onLine || !isValidLatLng(lat, lng)) return;
  clearTimeout(reverseGeocodeTimer);
  reverseGeocodeTimer = setTimeout(async () => {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=ar&zoom=18&lat=${lat}&lon=${lng}`;
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.address) {
        const a = data.address;
        const parts = [
          a.road || a.pedestrian || a.residential,
          a.suburb || a.neighbourhood || a.quarter || a.city_district,
          a.city || a.town || a.state
        ].filter(Boolean);
        const readable = parts.slice(0, 3).join('، ');
        if (readable) {
          pickerLastResolvedAddress = readable;
          const areaEl = document.getElementById('oArea');
          if (areaEl && (!areaEl.value.trim() || areaEl.dataset.autoFilled === '1')) {
            areaEl.value = readable;
            areaEl.dataset.autoFilled = '1';
          }
          updatePickerStatusText();
        }
      }
    } catch (err) {
      console.warn('Reverse geocode skipped:', err);
    }
  }, 450);
}

// ==================== إنشاء الطلب وخريطة تحديد الموقع (orderPickerMap) ====================
function openOrderModal(preselectSpecialty = '') {
  const modal = document.getElementById('orderModal');
  if (!modal) return;

  pickerLastResolvedAddress = '';
  injectModernMapControls();
  document.body.classList.add('modal-open');
  modal.classList.remove('hidden');

  if (state.profile.name) document.getElementById('oCustomer').value = state.profile.name;
  if (state.profile.phone) document.getElementById('oPhone').value = state.profile.phone;
  if (state.filterGov || state.profile.gov) {
    document.getElementById('oGov').value = state.filterGov || state.profile.gov;
  }
  if (preselectSpecialty) {
    document.getElementById('oSpecialty').value = preselectSpecialty;
  }
  onOrderSpecialtyChange(document.getElementById('oSpecialty').value);

  const areaEl = document.getElementById('oArea');
  if (areaEl) {
    areaEl.dataset.autoFilled = '0';
    areaEl.oninput = () => { areaEl.dataset.autoFilled = '0'; };
  }

  const nextHour = new Date(Date.now() + 3600 * 1000);
  nextHour.setMinutes(nextHour.getMinutes() - nextHour.getTimezoneOffset());
  document.getElementById('oTime').value = nextHour.toISOString().slice(0, 16);

  const initCoords = state.savedGps && isValidLatLng(state.savedGps.lat, state.savedGps.lng)
    ? { lat: Number(state.savedGps.lat), lng: Number(state.savedGps.lng) }
    : getGovCoords(document.getElementById('oGov').value);

  setTimeout(() => {
    initOrderPickerMap(initCoords.lat, initCoords.lng);
    if (state.prefs.autoGpsOnOrder) locateCustomerGPS(true);
    else scheduleReverseGeocode(initCoords.lat, initCoords.lng);
  }, 160);
}

function closeOrderModal() {
  clearTimeout(reverseGeocodeTimer);
  clearTimeout(placeSearchTimer);
  if (placeSearchAbort) {
    placeSearchAbort.abort();
    placeSearchAbort = null;
  }
  document.getElementById('orderModal')?.classList.add('hidden');
  document.getElementById('orderPickerMap')?.classList.remove('map-expanded');
  clearIraqPlaceSearch();
  document.body.classList.remove('modal-open');
}

function onOrderSpecialtyChange(specName) {
  const found = SPECIALTIES.find(s => s.name === specName);
  const hint = document.getElementById('priceGuideHint');
  if (hint) hint.textContent = found ? `💡 السعر التقديري المعتاد: ${found.guide}` : '';
}

function onOrderGovChange(govName) {
  const coords = getGovCoords(govName);
  pickerCoords = coords;
  pickerLastResolvedAddress = '';
  if (pickerMap && pickerMarker) {
    pickerMap.flyTo([coords.lat, coords.lng], 14, { duration: 0.7 });
    pickerMarker.setLatLng([coords.lat, coords.lng]);
    scheduleReverseGeocode(coords.lat, coords.lng);
    updatePickerStatusText();
  }
}

function initOrderPickerMap(lat, lng) {
  if (!isValidLatLng(lat, lng)) {
    const fallback = getGovCoords(document.getElementById('oGov')?.value || 'بغداد');
    lat = fallback.lat;
    lng = fallback.lng;
  }
  pickerCoords = { lat, lng };
  const container = document.getElementById('orderPickerMap');
  if (!container || typeof L === 'undefined') return;

  if (!pickerMap) {
    pickerMap = L.map('orderPickerMap', { zoomControl: true, preferCanvas: true }).setView([lat, lng], 16);
    pickerLayers = {
      streets: createFastTileLayer('streets'),
      hybrid: createFastTileLayer('hybrid'),
      terrain: createFastTileLayer('terrain')
    };

    const startStyle = normalizeMapStyleKey(pickerLayerType);
    pickerLayerType = startStyle;
    pickerLayers[startStyle].addTo(pickerMap);

    const pinIcon = L.divIcon({
      className: '',
      html: '<div class="baly-pin-wrap"><div class="baly-pin-pulse"></div><div class="baly-pin-core"></div></div>',
      iconSize: [38, 38],
      iconAnchor: [19, 19]
    });

    pickerMarker = L.marker([lat, lng], { draggable: true, icon: pinIcon }).addTo(pickerMap);
    pickerMarker.on('dragend', () => {
      const pos = pickerMarker.getLatLng();
      pickerCoords = { lat: pos.lat, lng: pos.lng };
      scheduleReverseGeocode(pos.lat, pos.lng);
      updatePickerStatusText();
    });
    pickerMap.on('click', e => {
      pickerCoords = { lat: e.latlng.lat, lng: e.latlng.lng };
      pickerMarker.setLatLng(e.latlng);
      scheduleReverseGeocode(e.latlng.lat, e.latlng.lng);
      updatePickerStatusText();
    });
  } else {
    pickerMap.setView([lat, lng], 16);
    pickerMarker.setLatLng([lat, lng]);
  }

  updatePickerLayerUI();
  updatePickerStatusText();
  setTimeout(() => pickerMap && pickerMap.invalidateSize(), 200);
}

function setOrderMapLayer(styleKey) {
  const nextStyle = normalizeMapStyleKey(styleKey);
  if (!pickerMap || !pickerLayers[nextStyle]) return;

  Object.values(pickerLayers).forEach(layer => {
    if (pickerMap.hasLayer(layer)) pickerMap.removeLayer(layer);
  });
  pickerLayers[nextStyle].addTo(pickerMap);
  pickerLayerType = nextStyle;
  updatePickerLayerUI();
}

function toggleOrderMapLayer() {
  const order = ['streets', 'hybrid', 'terrain'];
  const next = order[(order.indexOf(pickerLayerType) + 1) % order.length];
  setOrderMapLayer(next);
}

function updatePickerLayerUI() {
  const def = MAP_STYLE_DEFS[pickerLayerType] || MAP_STYLE_DEFS.streets;
  const badge = document.getElementById('mapLayerBadge');
  if (badge) badge.textContent = def.fullLabel;

  document.querySelectorAll('#pickerStyleSwitcher [data-map-style]').forEach(btn => {
    const active = btn.dataset.mapStyle === pickerLayerType;
    btn.className = active
      ? 'px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-teal-800 text-white shadow-sm transition'
      : 'px-2.5 py-1 rounded-lg text-[11px] font-extrabold text-slate-600 hover:text-slate-900 transition';
  });
}

function toggleExpandPickerMap() {
  const mapEl = document.getElementById('orderPickerMap');
  const btn = document.getElementById('expandPickerMapBtn');
  if (!mapEl) return;
  const expanded = mapEl.classList.toggle('map-expanded');
  if (btn) btn.textContent = expanded ? '🗗 تصغير الخريطة' : '⛶ تكبير الخريطة';
  setTimeout(() => pickerMap && pickerMap.invalidateSize(), 220);
}

function locateCustomerGPS(silent = false) {
  if (!navigator.geolocation) {
    if (!silent) showToast('جهازك لا يدعم GPS', 'error');
    return;
  }
  const statusEl = document.getElementById('orderPinStatus');
  if (statusEl) statusEl.textContent = '📡 جاري التقاط موقعك الدقيق عبر الأقمار الصناعية...';

  navigator.geolocation.getCurrentPosition(
    pos => {
      if (!isValidLatLng(pos.coords.latitude, pos.coords.longitude)) return;
      pickerCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      const acc = Math.round(pos.coords.accuracy || 10);
      state.savedGps = { lat: pickerCoords.lat, lng: pickerCoords.lng, updatedAt: new Date().toISOString() };
      saveLocalState();

      const accPill = document.getElementById('pickerAccuracyPill');
      if (accPill) accPill.textContent = `🎯 دقة GPS: ±${acc} م`;

      if (pickerMap && pickerMarker) {
        pickerMap.flyTo([pickerCoords.lat, pickerCoords.lng], 17, { duration: 0.8 });
        pickerMarker.setLatLng([pickerCoords.lat, pickerCoords.lng]);
      }
      scheduleReverseGeocode(pickerCoords.lat, pickerCoords.lng);
      updatePickerStatusText();
      if (!silent) showToast(`تم تحديد موقعك بدقة ±${acc} متر 📍`, 'success');
    },
    () => {
      updatePickerStatusText();
      if (!silent) showToast('تعذر تحديد الموقع تلقائياً — ابحث عن منطقتك أو اسحب الدبوس', 'error');
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
  );
}

function updatePickerStatusText() {
  const el = document.getElementById('orderPinStatus');
  if (!el) return;
  if (pickerLastResolvedAddress) {
    el.textContent = `📍 العنوان: ${pickerLastResolvedAddress} (${pickerCoords.lat.toFixed(5)}, ${pickerCoords.lng.toFixed(5)})`;
  } else {
    el.textContent = `📍 الإحداثيات: ${pickerCoords.lat.toFixed(5)}, ${pickerCoords.lng.toFixed(5)} (اسحب الدبوس أو اضغط على الشارع)`;
  }
}

async function submitOrder(e) {
  e.preventDefault();
  const submitBtn = document.getElementById('oSubmitBtn');
  if (submitBtn) submitBtn.disabled = true;

  try {
    const customerName = document.getElementById('oCustomer').value.trim();
    const phone = normalizeDigits(document.getElementById('oPhone').value.trim());
    const specialty = document.getElementById('oSpecialty').value;
    const gov = document.getElementById('oGov').value;
    const area = document.getElementById('oArea').value.trim();
    const time = document.getElementById('oTime').value;
    const paymentMethod = document.getElementById('oPaymentMethod').value;
    const details = document.getElementById('oDetails').value.trim();

    if (!/^07[3-9][0-9]{8}$/.test(phone)) {
      return showToast('يرجى إدخال رقم هاتف عراقي صحيح (07xxxxxxxxx)', 'error');
    }

    const fallback = getGovCoords(gov);
    const lat = isValidLatLng(pickerCoords.lat, pickerCoords.lng) ? Number(pickerCoords.lat) : fallback.lat;
    const lng = isValidLatLng(pickerCoords.lng, pickerCoords.lng) ? Number(pickerCoords.lng) : fallback.lng;

    state.profile = { name: customerName, phone, gov };
    const newOrder = {
      id: genId('ord'),
      customerId: currentUser?.id || 'local_customer',
      customerName,
      phone,
      specialty,
      gov,
      area,
      time,
      details,
      paymentMethod,
      lat,
      lng,
      status: 'open',
      offers: [],
      assignedWorkerId: null,
      assignedWorkerName: '',
      assignedWorkerPhone: '',
      agreedPrice: 0,
      completionPin: genPin4(),
      messages: [],
      rated: false,
      disputeReason: '',
      createdAt: new Date().toISOString()
    };

    trackMyLocalOrderId(newOrder.id);
    state.orders.unshift(newOrder);
    saveLocalState();
    closeOrderModal();
    switchTab('customer-orders');

    if (sb && navigator.onLine) {
      const { error } = await sb.from('orders').upsert(orderToDbPayload(newOrder), { onConflict: 'id' });
      if (error) {
        console.warn('Order upload failed, queued locally:', error.message);
        enqueuePendingOrder(newOrder);
        updateCloudBadge(cloudReady);
        showToast('تم حفظ طلبك محلياً وسيتم رفعه تلقائياً عند توفر الاتصال 📴', 'info');
      } else {
        updateCloudBadge(cloudReady);
        showToast('تم نشر طلبك بنجاح! بانتظار عروض العمال 🎉', 'success');
      }
    } else {
      enqueuePendingOrder(newOrder);
      updateCloudBadge(false);
      showToast('تم حفظ طلبك محلياً دون إنترنت وسيُرفع تلقائياً عند عودة الاتصال 📴', 'info');
    }
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

// ==================== عرض طلبات الزبون وإدارتها ====================
function renderCustomerOrders() {
  const filtersBox = document.getElementById('customerStatusFilters');
  const listBox = document.getElementById('customerOrdersList');
  if (!filtersBox || !listBox) return;

  const statuses = [
    { key: 'all', label: 'الكل' },
    { key: 'open', label: 'بانتظار العروض' },
    { key: 'assigned', label: 'قيد التنفيذ' },
    { key: 'completed', label: 'منجزة' }
  ];

  filtersBox.innerHTML = statuses
    .map(
      st => `
      <button type="button" onclick="state.customerStatusFilter='${st.key}'; renderCustomerOrders();"
        class="px-3.5 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap border transition ${
          state.customerStatusFilter === st.key
            ? 'bg-teal-800 text-white border-teal-800'
            : 'bg-white text-slate-600 border-slate-200'
        }">
        ${st.label}
      </button>`
    )
    .join('');

  const myOrders = state.orders.filter(isMyCustomerOrder);
  const filtered = myOrders.filter(o => {
    if (state.customerStatusFilter === 'all') return true;
    if (state.customerStatusFilter === 'assigned') return o.status === 'assigned' || o.status === 'in_progress';
    return o.status === state.customerStatusFilter;
  });

  if (!filtered.length) {
    listBox.innerHTML = `
      <div class="bg-white rounded-2xl border border-slate-100 p-8 text-center space-y-2">
        <div class="text-3xl">📋</div>
        <p class="font-extrabold text-sm text-slate-800">لا توجد طلبات في هذا القسم حالياً</p>
        <p class="text-xs text-slate-500">اضغط على (+ طلب جديد) لنشر طلبك واستقبال عروض الأسعار.</p>
      </div>`;
    return;
  }

  listBox.innerHTML = filtered
    .map(o => {
      const statusLabels = {
        open: { text: 'بانتظار العروض', cls: 'bg-amber-100 text-amber-900' },
        assigned: { text: 'تم اختيار العامل', cls: 'bg-sky-100 text-sky-900' },
        in_progress: { text: 'جاري العمل', cls: 'bg-indigo-100 text-indigo-900' },
        completed: { text: 'مكتمل ✔', cls: 'bg-emerald-100 text-emerald-900' },
        disputed: { text: 'قيد المراجعة ⚠️', cls: 'bg-rose-100 text-rose-900' }
      };
      const st = statusLabels[o.status] || statusLabels.open;
      const pendingBadge = isOrderPendingCreate(o.id)
        ? `<span class="text-[10px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">📴 بانتظار المزامنة</span>`
        : '';

      const offersHtml =
        o.status === 'open'
          ? o.offers.length
            ? `<div class="pt-2 border-t border-slate-100 space-y-2">
                <p class="text-xs font-extrabold text-teal-900">💰 عروض الأسعار المستلمة (${o.offers.length}):</p>
                ${o.offers
                  .map(
                    off => `
                  <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5">
                        <span class="font-extrabold text-xs text-slate-900">👷 ${escapeHtml(off.workerName)}</span>
                        <span class="text-[11px] text-amber-600 font-bold">⭐ ${Number(off.rating || 5).toFixed(1)}</span>
                      </div>
                      <p class="text-xs font-extrabold text-teal-800 mt-0.5">${formatIQD(off.price)}</p>
                      ${off.note ? `<p class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(off.note)}</p>` : ''}
                    </div>
                    <div class="flex items-center gap-1.5">
                      <button type="button" onclick="openWorkerReviewsModal('${escapeJsSingle(off.workerId)}')"
                        class="text-[11px] font-bold bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg">
                        التقييمات
                      </button>
                      <button type="button" onclick="acceptWorkerOffer('${escapeJsSingle(o.id)}', '${escapeJsSingle(off.id)}')"
                        class="text-xs font-extrabold bg-teal-700 hover:bg-teal-600 text-white px-3.5 py-1.5 rounded-lg">
                        قبول العرض ✔
                      </button>
                    </div>
                  </div>`
                  )
                  .join('')}
              </div>`
            : `<p class="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl">⏳ بانتظار تقديم عروض الأسعار من العمال في ${escapeHtml(o.gov)}...</p>`
          : '';

      const assignedHtml =
        o.status === 'assigned' || o.status === 'in_progress'
          ? `<div class="bg-teal-50/70 border border-teal-200 rounded-xl p-3 space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span class="text-xs font-extrabold text-teal-950">👷 العامل المختار: ${escapeHtml(o.assignedWorkerName)}</span>
                  <span class="block text-[11px] text-teal-800 font-bold">السعر المتفق عليه: ${formatIQD(o.agreedPrice)}</span>
                </div>
                <span class="text-xs font-extrabold bg-amber-400 text-teal-950 px-3 py-1 rounded-xl">
                  🔐 رمز الإنجاز: ${escapeHtml(o.completionPin || '----')}
                </span>
              </div>
              <p class="text-[11px] text-teal-900">⚠️ لا تعطِ رمز الإنجاز للعامل إلا بعد إتمام العمل بالكامل.</p>
              <div class="flex flex-wrap gap-2">
                <button type="button" onclick="openInAppMapModal('${escapeJsSingle(o.id)}', true)"
                  class="bg-amber-400 hover:bg-amber-300 text-teal-950 font-extrabold text-xs px-3.5 py-2 rounded-xl">
                  🛰️ تتبع موقع العامل مباشرة
                </button>
                <button type="button" onclick="openOrderChatModal('${escapeJsSingle(o.id)}')"
                  class="bg-teal-800 hover:bg-teal-700 text-white font-extrabold text-xs px-3.5 py-2 rounded-xl">
                  💬 محادثة العامل (${o.messages?.length || 0})
                </button>
                <button type="button" onclick="openDisputeModal('${escapeJsSingle(o.id)}')"
                  class="bg-rose-50 text-rose-800 border border-rose-200 font-bold text-xs px-3 py-2 rounded-xl">
                  ⚠️ إبلاغ عن مشكلة
                </button>
              </div>
            </div>`
          : '';

      const completedHtml =
        o.status === 'completed'
          ? `<div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <span class="text-xs font-extrabold text-emerald-800">✅ تم الإنجاز مع ${escapeHtml(o.assignedWorkerName)} (${formatIQD(o.agreedPrice)})</span>
              ${
                !o.rated
                  ? `<button type="button" onclick="openRatingModal('${escapeJsSingle(o.id)}')"
                      class="bg-amber-400 hover:bg-amber-300 text-teal-950 font-extrabold text-xs px-3.5 py-1.5 rounded-xl">
                      ⭐ قيّم العامل الآن
                    </button>`
                  : `<span class="text-xs font-bold text-amber-600">⭐ تم التقييم</span>`
              }
            </div>`
          : '';

      return `
        <article class="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm space-y-3">
          <div class="flex items-start justify-between gap-2">
            <div>
              <span class="font-extrabold text-sm sm:text-base text-slate-900">${escapeHtml(o.specialty)}</span>
              <p class="text-xs text-slate-500 mt-0.5">📍 ${escapeHtml(o.gov)} — ${escapeHtml(o.area)}</p>
            </div>
            <div class="flex flex-col items-end gap-1">
              <span class="text-[11px] font-extrabold px-2.5 py-1 rounded-full ${st.cls}">${st.text}</span>
              ${pendingBadge}
            </div>
          </div>

          <p class="text-xs text-slate-700 leading-relaxed">${escapeHtml(o.details)}</p>

          <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>💳 ${escapeHtml(o.paymentMethod)}</span>
            <div class="flex items-center gap-2">
              <button type="button" onclick="openInAppMapModal('${escapeJsSingle(o.id)}', false)"
                class="text-teal-800 font-bold underline bg-transparent border-0 p-0">
                🗺️ الموقع
              </button>
              ${
                o.status === 'open'
                  ? `<button type="button" onclick="openEditOrderModal('${escapeJsSingle(o.id)}')"
                      class="text-sky-800 font-bold underline bg-transparent border-0 p-0">
                      ✏️ تعديل
                    </button>
                    <button type="button" onclick="deleteCustomerOrder('${escapeJsSingle(o.id)}')"
                      class="text-rose-700 font-bold underline bg-transparent border-0 p-0">
                      🗑️ حذف
                    </button>`
                  : ''
              }
            </div>
          </div>

          ${offersHtml}
          ${assignedHtml}
          ${completedHtml}
        </article>`;
    })
    .join('');
}

async function acceptWorkerOffer(orderId, offerId) {
  const order = state.orders.find(o => o.id === orderId);
  if (!order) return;
  if (!isMyCustomerOrder(order)) return showToast('لا يمكنك قبول عروض طلب لا يخصك', 'error');
  if (order.status !== 'open') return showToast('هذا الطلب لم يعد متاحاً لقبول العروض', 'error');
  const offer = order.offers.find(of => of.id === offerId);
  if (!offer) return;

  const patch = {
    status: 'assigned',
    assigned_worker_id: offer.workerId,
    assigned_worker_name: offer.workerName,
    assigned_worker_phone: offer.workerPhone || '',
    agreed_price: Number(offer.price || 0)
  };

  if (sb && navigator.onLine && !isOrderPendingCreate(order.id)) {
    const { error } = await sb.from('orders').update(patch).eq('id', order.id);
    if (error) {
      console.warn('acceptWorkerOffer error:', error.message);
      return showToast('تعذر قبول العرض حالياً: ' + error.message, 'error');
    }
  } else {
    enqueueOrderPatch(order.id, patch);
  }

  applyPatchToLocalOrder(order, patch);
  saveLocalState();
  updateCloudBadge(cloudReady);
  renderAll();
  showToast(`تم اختيار العامل ${offer.workerName} بنجاح 🎉`, 'success');
}

async function deleteCustomerOrder(orderId) {
  const order = state.orders.find(o => o.id === orderId);
  if (!order || !isMyCustomerOrder(order)) return showToast('لا يمكنك حذف هذا الطلب', 'error');
  if (order.status !== 'open') return showToast('لا يمكن حذف طلب قيد التنفيذ أو مكتمل', 'error');

  if (isOrderPendingCreate(orderId)) {
    removePendingOrder(orderId);
  } else if (sb && navigator.onLine) {
    const { error } = await sb.from('orders').delete().eq('id', orderId);
    if (error) {
      console.warn('deleteCustomerOrder error:', error.message);
      return showToast('تعذر حذف الطلب من الخادم: ' + error.message, 'error');
    }
  } else {
    return showToast('يجب الاتصال بالإنترنت لحذف طلب منشور على السحابة', 'error');
  }

  clearOrderPatch(orderId);
  untrackMyLocalOrderId(orderId);
  state.orders = state.orders.filter(o => o.id !== orderId);
  saveLocalState();
  updateCloudBadge(cloudReady);
  renderAll();
  showToast('تم حذف الطلب');
}

// ==================== تعديل الطلب ====================
function openEditOrderModal(orderId) {
  const order = state.orders.find(o => o.id === orderId);
  if (!order || !isMyCustomerOrder(order)) return showToast('لا يمكنك تعديل هذا الطلب', 'error');
  if (order.status !== 'open') return showToast('لا يمكن تعديل الطلب بعد اختيار العامل', 'error');
  activeEditOrderId = orderId;

  document.getElementById('editOSpecialty').value = order.specialty;
  document.getElementById('editOGov').value = order.gov;
  document.getElementById('editOArea').value = order.area;
  document.getElementById('editOTime').value = order.time || '';
  document.getElementById('editOPaymentMethod').value = order.paymentMethod;
  document.getElementById('editODetails').value = order.details;

  document.body.classList.add('modal-open');
  document.getElementById('editOrderModal')?.classList.remove('hidden');
}

function closeEditOrderModal() {
  document.getElementById('editOrderModal')?.classList.add('hidden');
  document.body.classList.remove('modal-open');
  activeEditOrderId = null;
}

async function submitEditOrder(e) {
  e.preventDefault();
  const order = state.orders.find(o => o.id === activeEditOrderId);
  if (!order || !isMyCustomerOrder(order) || order.status !== 'open') return;

  const patch = {
    specialty: document.getElementById('editOSpecialty').value,
    gov: document.getElementById('editOGov').value,
    area: document.getElementById('editOArea').value.trim(),
    scheduled_time: document.getElementById('editOTime').value,
    payment_method: document.getElementById('editOPaymentMethod').value,
    details: document.getElementById('editODetails').value.trim(),
    offers: []
  };

  if (sb && navigator.onLine && !isOrderPendingCreate(order.id)) {
    const { error } = await sb.from('orders').update(patch).eq('id', order.id);
    if (error) {
      console.warn('submitEditOrder error:', error.message);
      enqueueOrderPatch(order.id, patch);
      showToast('تم حفظ التعديلات محلياً وستُرفع عند عودة الاتصال', 'info');
    } else {
      showToast('تم حفظ تعديلات الطلب ✔', 'success');
    }
  } else {
    enqueueOrderPatch(order.id, patch);
    showToast('تم حفظ تعديلات الطلب محلياً وستُرفع عند المزامنة ✔', 'info');
  }

  applyPatchToLocalOrder(order, patch);
  saveLocalState();
  closeEditOrderModal();
  updateCloudBadge(cloudReady);
  renderAll();
}

// ==================== واجهة العامل: الهوية الآمنة والملف المهني والطلبات ====================
function getActiveWorkerProfile() {
  if (!state.workers.length) return null;

  // عند تسجيل الدخول السحابي: نطابق العامل حصراً عبر user_id الخاص بالحساب
  if (currentUser && currentUser.id) {
    const mine = state.workers.find(w => w.userId === currentUser.id);
    if (mine) {
      localStorage.setItem(ACTIVE_WORKER_ID_KEY, mine.id);
      return mine;
    }
    return null;
  }

  // في الوضع المحلي (بدون تسجيل دخول): نطابق معرّف العامل المحلي المحفوظ فقط
  const savedWorkerId = localStorage.getItem(ACTIVE_WORKER_ID_KEY);
  if (savedWorkerId) {
    const localMatch = state.workers.find(w => w.id === savedWorkerId && w.userId === 'local_worker');
    if (localMatch) return localMatch;
  }

  // لدعم الحسابات المحلية القديمة (ملف محلي وحيد أنشئ قبل v15): نقبله فقط إذا كان ملفاً محلياً وحيداً
  const localOnlyWorkers = state.workers.filter(w => w.userId === 'local_worker');
  if (localOnlyWorkers.length === 1) {
    localStorage.setItem(ACTIVE_WORKER_ID_KEY, localOnlyWorkers[0].id);
    return localOnlyWorkers[0];
  }

  // لا نختار عاملاً عشوائياً أبداً ولا نعتمد على رقم الهاتف وحده لتحديد الهوية
  return null;
}

async function registerWorker(e) {
  e.preventDefault();
  const submitBtn = document.getElementById('wSubmitBtn');
  if (submitBtn) submitBtn.disabled = true;

  try {
    const name = document.getElementById('wName').value.trim();
    const phone = normalizeDigits(document.getElementById('wPhone').value.trim());
    const gov = document.getElementById('wGov').value;
    const area = document.getElementById('wArea').value.trim();
    const specs = Array.from(document.querySelectorAll('input[name="wSpec"]:checked')).map(el => el.value);
    const docInput = document.getElementById('wDocFile');

    if (!/^07[3-9][0-9]{8}$/.test(phone)) {
      return showToast('يرجى إدخال رقم عراقي صحيح (07xxxxxxxxx)', 'error');
    }
    if (!specs.length) {
      return showToast('اختر اختصاصاً واحداً على الأقل', 'error');
    }

    if (docInput && docInput.files && docInput.files.length > 0) {
      showToast('ملاحظة: تم حفظ ملفك المهني؛ رفع الوثائق الشخصية معطّل مؤقتاً لحمايتها حتى تفعيل تخزين خاص ومشفّر', 'info');
      docInput.value = '';
    }

    let worker = getActiveWorkerProfile();
    if (worker) {
      worker.name = name;
      worker.phone = phone;
      worker.gov = gov;
      worker.area = area;
      worker.specialties = specs;
      if (currentUser?.id) worker.userId = currentUser.id;
    } else {
      worker = {
        id: genId('wrk'),
        userId: currentUser?.id || 'local_worker',
        name,
        phone,
        gov,
        area,
        specialties: specs,
        available: true,
        verified: false,
        rating: 5.0,
        reviewsCount: 0,
        reviews: []
      };
      state.workers.unshift(worker);
    }

    localStorage.setItem(ACTIVE_WORKER_ID_KEY, worker.id);
    lastRenderedWorkerId = worker.id;
    state.profile = { name, phone, gov };
    saveLocalState();

    if (sb && navigator.onLine && currentUser) {
      const { error } = await sb.from('workers').upsert(workerToDbPayload(worker), { onConflict: 'id' });
      if (error) {
        console.warn('Worker upsert failed, queued locally:', error.message);
        enqueuePendingWorker(worker);
        showToast('تم حفظ ملفك المهني محلياً وسيُرفع عند توفر الاتصال', 'info');
      } else {
        showToast('تم حفظ ملفك المهني ومزامنته بنجاح 👷', 'success');
      }
    } else {
      if (currentUser) enqueuePendingWorker(worker);
      showToast('تم حفظ ملفك المهني محلياً بنجاح 👷', 'success');
    }
    updateCloudBadge(cloudReady);
    renderAll();
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

async function toggleWorkerAvailability() {
  const worker = getActiveWorkerProfile();
  if (!worker) return showToast('أنشئ ملفك المهني أولاً', 'error');

  worker.available = !worker.available;
  saveLocalState();
  renderAll();
  showToast(worker.available ? 'أنت الآن متاح لاستقبال الطلبات 🟢' : 'تم إيقاف استقبال الطلبات مؤقتاً 🔴');

  if (sb && navigator.onLine && currentUser) {
    const { error } = await sb.from('workers').update({ available: worker.available }).eq('id', worker.id);
    if (error) {
      console.warn('toggleWorkerAvailability error:', error.message);
      enqueuePendingWorker(worker);
    }
  } else if (currentUser) {
    enqueuePendingWorker(worker);
  }
}

function renderWorkerProfileSection() {
  const box = document.getElementById('workersList');
  if (!box) return;
  const worker = getActiveWorkerProfile();
  const wName = document.getElementById('wName');
  const wPhone = document.getElementById('wPhone');
  const wGov = document.getElementById('wGov');
  const wArea = document.getElementById('wArea');

  if (!worker) {
    if (lastRenderedWorkerId !== null) {
      if (wName) wName.value = '';
      if (wPhone) wPhone.value = '';
      if (wArea) wArea.value = '';
      document.querySelectorAll('input[name="wSpec"]').forEach(cb => { cb.checked = false; });
      lastRenderedWorkerId = null;
    }
    box.innerHTML = `<p class="text-xs text-slate-500">لم تقم بإنشاء ملف مهني لهذا الحساب بعد. املأ النموذج أدناه للبدء.</p>`;
    return;
  }

  if (lastRenderedWorkerId !== worker.id) {
    if (wName) wName.value = worker.name || '';
    if (wPhone) wPhone.value = worker.phone || '';
    if (wGov && worker.gov) wGov.value = worker.gov;
    if (wArea) wArea.value = worker.area || '';
    document.querySelectorAll('input[name="wSpec"]').forEach(cb => {
      cb.checked = worker.specialties.includes(cb.value);
    });
    lastRenderedWorkerId = worker.id;
  }

  box.innerHTML = `
    <div class="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
      <div class="space-y-1">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="font-extrabold text-sm text-slate-900">👷 ${escapeHtml(worker.name)}</span>
          ${worker.verified ? '<span class="text-[10px] font-extrabold bg-sky-100 text-sky-900 px-2 py-0.5 rounded-full">موثّق ✔</span>' : ''}
          <span class="text-xs font-bold text-amber-600">⭐ ${Number(worker.rating || 5).toFixed(1)} (${worker.reviewsCount || 0})</span>
        </div>
        <p class="text-xs text-slate-600">📍 ${escapeHtml(worker.gov)} — ${escapeHtml(worker.area)} • 📞 ${escapeHtml(worker.phone)}</p>
        <div class="flex flex-wrap gap-1 pt-1">
          ${worker.specialties.map(sp => `<span class="text-[10px] font-bold bg-teal-50 text-teal-900 px-2 py-0.5 rounded-lg">${escapeHtml(sp)}</span>`).join('')}
        </div>
      </div>

      <button type="button" onclick="toggleWorkerAvailability()"
        class="px-4 py-2 rounded-xl text-xs font-extrabold transition ${
          worker.available ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-800'
        }">
        ${worker.available ? '🟢 متاح للعمل' : '🔴 غير متاح'}
      </button>
    </div>`;
}

function renderWorkerJobs() {
  const worker = getActiveWorkerProfile();
  const banner = document.getElementById('activeWorkerBanner');
  const quickBox = document.getElementById('workerAvailabilityQuickBox');
  const scopeBar = document.getElementById('workerScopeBar');
  const listBox = document.getElementById('workerOrdersList');
  if (!listBox) return;

  if (banner) {
    banner.textContent = worker
      ? `مرحباً ${worker.name} (${worker.gov}) — يمكنك تقديم عروض الأسعار للطلبات المتاحة.`
      : 'أنشئ ملفك المهني من تبويب (ملفي المهني) لتقديم عروض الأسعار.';
  }

  if (quickBox) {
    quickBox.innerHTML = worker
      ? `<button type="button" onclick="toggleWorkerAvailability()"
          class="text-xs font-extrabold px-3.5 py-2 rounded-xl shadow-sm ${
            worker.available ? 'bg-teal-950 text-amber-300' : 'bg-white text-slate-800'
          }">
          ${worker.available ? '🟢 نشط ومتاح' : '🔴 متوقف مؤقتاً'}
        </button>`
      : `<button type="button" onclick="switchTab('worker-profile')"
          class="text-xs font-extrabold bg-teal-950 text-white px-3.5 py-2 rounded-xl">
          + إنشاء ملفي
        </button>`;
  }

  if (scopeBar) {
    scopeBar.innerHTML = `
      <button type="button" onclick="state.workerScope='available'; renderWorkerJobs();"
        class="py-2 rounded-xl text-xs font-extrabold transition ${
          state.workerScope === 'available' ? 'bg-teal-800 text-white' : 'text-slate-600'
        }">
        📢 طلبات متاحة للعروض
      </button>
      <button type="button" onclick="state.workerScope='mine'; renderWorkerJobs();"
        class="py-2 rounded-xl text-xs font-extrabold transition ${
          state.workerScope === 'mine' ? 'bg-teal-800 text-white' : 'text-slate-600'
        }">
        🛠️ أعمالي المقبولة
      </button>`;
  }

  const jobs = state.orders.filter(o => {
    if (state.workerScope === 'available') return o.status === 'open';
    return worker && o.assignedWorkerId === worker.id;
  });

  if (!jobs.length) {
    listBox.innerHTML = `
      <div class="bg-white rounded-2xl border border-slate-100 p-8 text-center space-y-2">
        <div class="text-3xl">🛠️</div>
        <p class="font-extrabold text-sm text-slate-800">لا توجد طلبات في هذا القسم حالياً</p>
        <p class="text-xs text-slate-500">سيتم تحديث القائمة تلقائياً فور نشر طلبات جديدة.</p>
      </div>`;
    return;
  }

  listBox.innerHTML = jobs
    .map(o => {
      const myOffer = worker ? o.offers.find(of => of.workerId === worker.id) : null;
      const isBroadcasting = state.activeBroadcastOrderId === o.id;

      let actionHtml = '';
      if (o.status === 'open') {
        actionHtml = myOffer
          ? `<div class="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 flex items-center justify-between text-xs">
              <span class="font-extrabold text-emerald-900">✔ عرضك المرسل: ${formatIQD(myOffer.price)}</span>
              <button type="button" onclick="openOfferModal('${escapeJsSingle(o.id)}')" class="text-teal-800 font-bold underline">تعديل السعر</button>
            </div>`
          : `<button type="button" onclick="openOfferModal('${escapeJsSingle(o.id)}')"
              class="w-full sm:w-auto bg-teal-700 hover:bg-teal-600 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl">
              💰 تقديم عرض سعر
            </button>`;
      } else if (o.status === 'assigned' || o.status === 'in_progress') {
        actionHtml = `
          <div class="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span class="font-extrabold text-teal-950">الزبون: ${escapeHtml(o.customerName)} (${escapeHtml(o.phone)})</span>
              <span class="font-extrabold text-emerald-800">${formatIQD(o.agreedPrice)}</span>
            </div>
            <div class="flex flex-wrap gap-2">
              <button type="button" onclick="toggleWorkerLiveBroadcast('${escapeJsSingle(o.id)}')"
                class="text-xs font-extrabold px-3.5 py-2 rounded-xl ${
                  isBroadcasting ? 'bg-rose-600 text-white' : 'bg-amber-400 text-teal-950'
                }">
                ${isBroadcasting ? '⏹️ إيقاف بث موقعي المباشر' : '📡 بث موقعي المباشر للزبون'}
              </button>
              <button type="button" onclick="openInAppMapModal('${escapeJsSingle(o.id)}', false)"
                class="bg-white border border-slate-300 text-slate-800 font-extrabold text-xs px-3 py-2 rounded-xl">
                🗺️ موقع الزبون
              </button>
              <button type="button" onclick="openOrderChatModal('${escapeJsSingle(o.id)}')"
                class="bg-teal-800 text-white font-extrabold text-xs px-3 py-2 rounded-xl">
                💬 محادثة (${o.messages?.length || 0})
              </button>
              <button type="button" onclick="openPinVerifyModal('${escapeJsSingle(o.id)}', 'complete')"
                class="bg-emerald-700 hover:bg-emerald-600 text-white font-extrabold text-xs px-3.5 py-2 rounded-xl">
                ✅ إتمام العمل (رمز PIN)
              </button>
            </div>
          </div>`;
      } else if (o.status === 'disputed') {
        actionHtml = `<span class="text-xs font-extrabold text-rose-700">⚠️ الطلب قيد مراجعة الإدارة بسبب بلاغ</span>`;
      } else if (o.status === 'completed') {
        actionHtml = `<span class="text-xs font-extrabold text-emerald-700">✅ عمل مكتمل • أرباحك: ${formatIQD(o.agreedPrice)}</span>`;
      }

      return `
        <article class="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm space-y-2.5">
          <div class="flex items-start justify-between gap-2">
            <div>
              <span class="font-extrabold text-sm text-slate-900">${escapeHtml(o.specialty)}</span>
              <p class="text-xs text-slate-500">📍 ${escapeHtml(o.gov)} — ${escapeHtml(o.area)}</p>
            </div>
            <span class="text-[11px] font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">${escapeHtml(o.paymentMethod)}</span>
          </div>
          <p class="text-xs text-slate-700 leading-relaxed">${escapeHtml(o.details)}</p>
          ${actionHtml}
        </article>`;
    })
    .join('');
}

// ==================== تقديم عرض السعر من العامل ====================
function openOfferModal(orderId) {
  const worker = getActiveWorkerProfile();
  if (!worker) {
    switchTab('worker-profile');
    return showToast('أنشئ ملفك المهني أولاً قبل تقديم العروض', 'error');
  }
  const order = state.orders.find(o => o.id === orderId);
  if (!order || order.status !== 'open') return showToast('هذا الطلب لم يعد متاحاً للعروض', 'error');

  activeOfferOrderId = orderId;
  const spec = SPECIALTIES.find(s => s.name === order.specialty);
  document.getElementById('offerModalSub').textContent = `${order.specialty} • ${order.gov}`;
  document.getElementById('offerGuideHint').textContent = spec ? `السعر الاسترشادي: ${spec.guide}` : '';

  const existing = order.offers.find(of => of.workerId === worker.id);
  document.getElementById('offerPriceInput').value = existing ? existing.price : 30000;
  document.getElementById('offerNoteInput').value = existing ? existing.note : '';

  document.body.classList.add('modal-open');
  document.getElementById('offerModal')?.classList.remove('hidden');
}

function closeOfferModal() {
  document.getElementById('offerModal')?.classList.add('hidden');
  document.body.classList.remove('modal-open');
  activeOfferOrderId = null;
}

async function submitWorkerOffer(e) {
  e.preventDefault();
  const worker = getActiveWorkerProfile();
  const order = state.orders.find(o => o.id === activeOfferOrderId);
  if (!worker || !order) return;
  if (order.status !== 'open') return showToast('هذا الطلب لم يعد متاحاً للعروض', 'error');

  const price = Number(document.getElementById('offerPriceInput').value || 0);
  const note = document.getElementById('offerNoteInput').value.trim();
  if (price < 5000) return showToast('الحد الأدنى للسعر 5,000 د.ع', 'error');

  const submitBtn = document.getElementById('offerSubmitBtn');
  if (submitBtn) submitBtn.disabled = true;

  try {
    let baseOffers = Array.isArray(order.offers) ? [...order.offers] : [];

    // عند توفر الاتصال نقرأ أحدث العروض لتفادي مسح عرض عامل آخر
    if (sb && navigator.onLine && !isOrderPendingCreate(order.id)) {
      const { data: latest, error: fetchErr } = await sb
        .from('orders')
        .select('offers, status')
        .eq('id', order.id)
        .maybeSingle();
      if (!fetchErr && latest) {
        if (latest.status !== 'open') {
          order.status = latest.status;
          saveLocalState();
          closeOfferModal();
          renderAll();
          return showToast('تم قبول عرض عامل آخر لهذا الطلب', 'error');
        }
        if (Array.isArray(latest.offers)) baseOffers = [...latest.offers];
      }
    }

    const existingIdx = baseOffers.findIndex(of => of.workerId === worker.id);
    const offerObj = {
      id: existingIdx >= 0 ? baseOffers[existingIdx].id : genId('off'),
      workerId: worker.id,
      workerName: worker.name,
      workerPhone: worker.phone,
      rating: worker.rating || 5.0,
      price,
      note,
      createdAt: new Date().toISOString()
    };

    if (existingIdx >= 0) baseOffers[existingIdx] = offerObj;
    else baseOffers.push(offerObj);

    if (sb && navigator.onLine && !isOrderPendingCreate(order.id)) {
      const { error } = await sb.from('orders').update({ offers: baseOffers }).eq('id', order.id);
      if (error) {
        console.warn('submitWorkerOffer error:', error.message);
        return showToast('تعذر إرسال العرض حالياً: ' + error.message, 'error');
      }
    } else {
      enqueueOrderPatch(order.id, { offers: baseOffers });
    }

    order.offers = baseOffers;
    saveLocalState();
    closeOfferModal();
    updateCloudBadge(cloudReady);
    renderAll();
    showToast('تم إرسال عرض السعر للزبون بنجاح ✔', 'success');
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

// ==================== رمز التحقق PIN وإتمام العمل ====================
function openPinVerifyModal(orderId, action) {
  const worker = getActiveWorkerProfile();
  const order = state.orders.find(o => o.id === orderId);
  if (!order) return;
  if (!worker || order.assignedWorkerId !== worker.id) {
    return showToast('إتمام الطلب متاح فقط للعامل المعيّن لهذا الطلب', 'error');
  }
  activePinVerifyOrderId = orderId;
  activePinVerifyAction = action;
  document.getElementById('pinVerifyTitle').textContent = 'تأكيد إنجاز العمل برمز الزبون';
  document.getElementById('pinVerifyDesc').textContent = 'اطلب من الزبون رمز الإنجاز المكون من 4 أرقام لإغلاق الطلب وإضافة الأرباح إلى محفظتك.';
  document.getElementById('orderPinInput').value = '';
  document.body.classList.add('modal-open');
  document.getElementById('pinVerifyModal')?.classList.remove('hidden');
}

function closePinVerifyModal() {
  document.getElementById('pinVerifyModal')?.classList.add('hidden');
  document.body.classList.remove('modal-open');
  activePinVerifyOrderId = null;
}

async function submitOrderPinVerification(e) {
  e.preventDefault();
  const worker = getActiveWorkerProfile();
  const order = state.orders.find(o => o.id === activePinVerifyOrderId);
  if (!order) return;
  if (!worker || order.assignedWorkerId !== worker.id) {
    return showToast('غير مصرّح لك بإغلاق هذا الطلب', 'error');
  }
  if (order.status !== 'assigned' && order.status !== 'in_progress') {
    closePinVerifyModal();
    return showToast('حالة هذا الطلب لا تسمح بالإغلاق حالياً', 'error');
  }

  const entered = normalizeDigits(document.getElementById('orderPinInput').value.trim());
  if (!order.completionPin || entered !== String(order.completionPin)) {
    return showToast('رمز التحقق غير صحيح! تأكد من الرقم لدى الزبون', 'error');
  }

  if (sb && navigator.onLine && !isOrderPendingCreate(order.id)) {
    const { error } = await sb.from('orders').update({ status: 'completed' }).eq('id', order.id);
    if (error) {
      console.warn('submitOrderPinVerification error:', error.message);
      enqueueOrderPatch(order.id, { status: 'completed' });
      showToast('تم تأكيد الإنجاز محلياً وستتم المزامنة عند توفر الاتصال', 'info');
    } else {
      showToast('تم تأكيد إنجاز العمل وإضافة المبلغ إلى محفظتك 🎉', 'success');
    }
  } else {
    enqueueOrderPatch(order.id, { status: 'completed' });
    showToast('تم تأكيد الإنجاز محلياً وستتم المزامنة عند عودة الاتصال 🎉', 'info');
  }

  order.status = 'completed';
  if (state.activeBroadcastOrderId === order.id) stopWorkerLiveBroadcast();

  saveLocalState();
  closePinVerifyModal();
  updateCloudBadge(cloudReady);
  renderAll();
}

// ==================== تقييم العامل ====================
function openRatingModal(orderId) {
  const order = state.orders.find(o => o.id === orderId);
  if (!order || !isMyCustomerOrder(order) || order.status !== 'completed' || order.rated) return;
  activeRatingOrderId = orderId;
  selectedRatingStars = 5;
  renderStarPicker();
  document.getElementById('ratingCommentInput').value = '';
  document.body.classList.add('modal-open');
  document.getElementById('ratingModal')?.classList.remove('hidden');
}

function closeRatingModal() {
  document.getElementById('ratingModal')?.classList.add('hidden');
  document.body.classList.remove('modal-open');
  activeRatingOrderId = null;
}

function renderStarPicker() {
  const row = document.getElementById('starPickerRow');
  if (!row) return;
  row.innerHTML = [1, 2, 3, 4, 5]
    .map(
      n => `
      <button type="button" onclick="selectedRatingStars=${n}; renderStarPicker();"
        class="text-3xl transition transform hover:scale-110 bg-transparent border-0 p-1">
        ${n <= selectedRatingStars ? '⭐' : '☆'}
      </button>`
    )
    .join('');
}

async function submitWorkerRating(e) {
  e.preventDefault();
  const order = state.orders.find(o => o.id === activeRatingOrderId);
  if (!order || order.rated || order.status !== 'completed') return;

  const comment = document.getElementById('ratingCommentInput').value.trim();
  order.rated = true;

  const worker = state.workers.find(w => w.id === order.assignedWorkerId);
  if (worker) {
    const prevTotal = Number(worker.rating || 5) * Number(worker.reviewsCount || 0);
    worker.reviewsCount = Number(worker.reviewsCount || 0) + 1;
    worker.rating = Number(((prevTotal + selectedRatingStars) / worker.reviewsCount).toFixed(1));
    worker.reviews = Array.isArray(worker.reviews) ? worker.reviews : [];
    worker.reviews.unshift({
      customerName: order.customerName,
      stars: selectedRatingStars,
      comment: comment || 'خدمة ممتازة',
      date: new Date().toLocaleDateString('ar-IQ')
    });
    if (sb && navigator.onLine) {
      const { error } = await sb
        .from('workers')
        .update({ rating: worker.rating, reviews_count: worker.reviewsCount, reviews: worker.reviews })
        .eq('id', worker.id);
      if (error) console.warn('Worker rating update failed:', error.message);
    }
  }

  if (sb && navigator.onLine && !isOrderPendingCreate(order.id)) {
    const { error } = await sb.from('orders').update({ rated: true }).eq('id', order.id);
    if (error) {
      console.warn('Order rated update failed:', error.message);
      enqueueOrderPatch(order.id, { rated: true });
    }
  } else {
    enqueueOrderPatch(order.id, { rated: true });
  }

  saveLocalState();
  closeRatingModal();
  renderAll();
  showToast('شكراً لتقييمك! ⭐', 'success');
}

function openWorkerReviewsModal(workerId) {
  const worker = state.workers.find(w => w.id === workerId);
  const list = document.getElementById('workerReviewsList');
  if (!list) return;

  document.getElementById('workerReviewsTitle').textContent = worker ? `تقييمات ${worker.name}` : 'تقييمات العامل';
  document.getElementById('workerReviewsSub').textContent = worker
    ? `التقييم العام: ⭐ ${Number(worker.rating || 5).toFixed(1)} (${worker.reviewsCount || 0} تقييم)`
    : '';

  const reviews = worker?.reviews || [];
  list.innerHTML = reviews.length
    ? reviews
        .map(
          r => `
        <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1">
          <div class="flex items-center justify-between font-extrabold">
            <span>${escapeHtml(r.customerName)}</span>
            <span class="text-amber-600">${'⭐'.repeat(Math.min(5, Math.max(1, Number(r.stars || 5))))}</span>
          </div>
          <p class="text-slate-600">${escapeHtml(r.comment)}</p>
        </div>`
        )
        .join('')
    : `<p class="text-center text-slate-500 py-6">لا توجد تعليقات نصية سابقة بعد.</p>`;

  document.body.classList.add('modal-open');
  document.getElementById('workerReviewsModal')?.classList.remove('hidden');
}

function closeWorkerReviewsModal() {
  document.getElementById('workerReviewsModal')?.classList.add('hidden');
  document.body.classList.remove('modal-open');
}

// ==================== المحادثة الخاصة داخل الطلب (مع حماية طرفي الطلب) ====================
function canAccessOrderChat(order) {
  if (!order) return false;
  const worker = getActiveWorkerProfile();
  const isOrderCustomer = isMyCustomerOrder(order);
  const isOrderWorker = !!(worker && order.assignedWorkerId && order.assignedWorkerId === worker.id);
  return isOrderCustomer || isOrderWorker;
}

function openOrderChatModal(orderId) {
  const order = state.orders.find(o => o.id === orderId);
  if (!order) return;
  if (!canAccessOrderChat(order)) {
    return showToast('المحادثة متاحة فقط للزبون والعامل المرتبطين بهذا الطلب 🚫', 'error');
  }
  activeChatOrderId = orderId;

  document.getElementById('orderChatTitle').textContent = `💬 محادثة الطلب: ${order.specialty}`;
  document.getElementById('orderChatSub').textContent =
    state.role === 'worker' ? `مع الزبون: ${order.customerName}` : `مع العامل: ${order.assignedWorkerName}`;

  const chips = state.role === 'worker'
    ? ['أنا في الطريق إليك 🚗', 'وصلت أمام المنزل 📍', 'هل تتوفر مواد العمل؟']
    : ['بانتظارك 📍', 'أرسلت لك الموقع الدقيق', 'متى تصل تقريباً؟'];

  const chipsBox = document.getElementById('orderChatQuickReplies');
  if (chipsBox) {
    chipsBox.innerHTML = chips
      .map(
        txt => `
        <button type="button" onclick="sendQuickOrderChat('${escapeJsSingle(txt)}')"
          class="text-[11px] font-bold bg-teal-50 hover:bg-teal-100 text-teal-900 px-2.5 py-1 rounded-full whitespace-nowrap border border-teal-200">
          ${escapeHtml(txt)}
        </button>`
      )
      .join('');
  }

  renderOrderChatMessages();
  document.body.classList.add('modal-open');
  document.getElementById('orderChatModal')?.classList.remove('hidden');
}

function closeOrderChatModal() {
  document.getElementById('orderChatModal')?.classList.add('hidden');
  document.body.classList.remove('modal-open');
  activeChatOrderId = null;
}

function renderOrderChatMessages() {
  const order = state.orders.find(o => o.id === activeChatOrderId);
  const box = document.getElementById('orderChatMessages');
  if (!order || !box) return;
  if (!canAccessOrderChat(order)) {
    closeOrderChatModal();
    return;
  }

  const worker = getActiveWorkerProfile();
  const mySenderId = state.role === 'worker' ? (worker?.id || '') : (currentUser?.id || 'local_customer');
  const msgs = order.messages || [];

  box.innerHTML = msgs.length
    ? msgs
        .map(m => {
          const isMine = m.senderId ? m.senderId === mySenderId : m.senderRole === state.role;
          return `
            <div class="flex flex-col ${isMine ? 'items-start' : 'items-end'}">
              <div class="max-w-[82%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-sm ${
                isMine ? 'bg-teal-800 text-white' : 'bg-white border border-slate-200 text-slate-800'
              }">
                <span class="block text-[10px] opacity-75 font-bold mb-0.5">${escapeHtml(m.senderName)}</span>
                <span>${escapeHtml(m.text)}</span>
              </div>
            </div>`;
        })
        .join('')
    : `<p class="text-center text-xs text-slate-400 py-8">ابدأ المحادثة للتنسيق حول موعد ومكان العمل.</p>`;

  box.scrollTop = box.scrollHeight;
}

function sendQuickOrderChat(text) {
  const input = document.getElementById('orderChatInput');
  if (input) input.value = text;
  sendOrderChatMessage(null);
}

async function sendOrderChatMessage(e) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const order = state.orders.find(o => o.id === activeChatOrderId);
  const input = document.getElementById('orderChatInput');
  if (!order || !input) return;
  if (!canAccessOrderChat(order)) {
    return showToast('غير مصرّح لك بالإرسال في هذه المحادثة', 'error');
  }

  const text = input.value.trim();
  if (!text) return;
  input.value = '';

  const worker = getActiveWorkerProfile();
  const nextMessages = Array.isArray(order.messages) ? [...order.messages] : [];
  nextMessages.push({
    senderId: state.role === 'worker' ? (worker?.id || 'local_worker') : (currentUser?.id || 'local_customer'),
    senderRole: state.role || 'customer',
    senderName: state.role === 'worker' ? order.assignedWorkerName || 'العامل' : order.customerName || 'الزبون',
    text,
    at: new Date().toISOString()
  });

  order.messages = nextMessages;
  saveLocalState();
  renderOrderChatMessages();

  if (sb && navigator.onLine && !isOrderPendingCreate(order.id)) {
    const { error } = await sb.from('orders').update({ messages: nextMessages }).eq('id', order.id);
    if (error) {
      console.warn('sendOrderChatMessage error:', error.message);
      enqueueOrderPatch(order.id, { messages: nextMessages });
    }
  } else {
    enqueueOrderPatch(order.id, { messages: nextMessages });
  }
  updateCloudBadge(cloudReady);
}

// ==================== الخريطة التفاعلية والتتبع المباشر (liveTrackingMap / inAppMapCanvas) ====================
function openInAppMapModal(orderId, enableLiveTracking = false) {
  const order = state.orders.find(o => o.id === orderId);
  if (!order) return;

  injectModernMapControls();
  state.activeTrackingOrderId = enableLiveTracking ? order.id : null;

  const fallback = getGovCoords(order.gov);
  const lat = isValidLatLng(order.lat, order.lng) ? Number(order.lat) : fallback.lat;
  const lng = isValidLatLng(order.lat, order.lng) ? Number(order.lng) : fallback.lng;
  inAppTargetCoords = { lat, lng };

  document.getElementById('inAppMapTitle').textContent = enableLiveTracking
    ? `🛰️ التتبع المباشر للعامل (${order.assignedWorkerName || 'العامل'})`
    : `🗺️ موقع الطلب: ${order.specialty}`;
  document.getElementById('inAppMapSub').textContent = `${order.gov} — ${order.area}`;

  const distEl = document.getElementById('inAppMapDistance');
  if (distEl) distEl.textContent = '📍 موقع الطلب محدّد على الخريطة';
  const statusText = document.getElementById('liveTrackingStatusText');
  const etaBadge = document.getElementById('liveTrackingEtaBadge');
  if (statusText) statusText.textContent = '⏳ بانتظار تحديث موقع العامل المباشر...';
  if (etaBadge) etaBadge.textContent = '⏱️ --';

  const liveBar = document.getElementById('inAppLiveTrackingBar');
  const workerBtn = document.getElementById('btnFocusTrackedWorker');
  if (enableLiveTracking) {
    liveBar?.classList.remove('hidden');
    workerBtn?.classList.remove('hidden');
  } else {
    liveBar?.classList.add('hidden');
    workerBtn?.classList.add('hidden');
  }

  document.body.classList.add('modal-open');
  document.getElementById('inAppMapModal')?.classList.remove('hidden');

  setTimeout(() => {
    initInAppMapCanvas();
    if (enableLiveTracking) startLiveTrackingWatcher(order.id);
  }, 160);
}

function closeInAppMapModal() {
  document.getElementById('inAppMapModal')?.classList.add('hidden');
  document.body.classList.remove('modal-open');
  state.activeTrackingOrderId = null;
  clearInterval(liveTrackingPollTimer);
  liveTrackingPollTimer = null;
  if (inAppMap) {
    if (inAppWorkerMarker) { inAppMap.removeLayer(inAppWorkerMarker); inAppWorkerMarker = null; }
    if (inAppRouteLine) { inAppMap.removeLayer(inAppRouteLine); inAppRouteLine = null; }
    if (inAppMyMarker) { inAppMap.removeLayer(inAppMyMarker); inAppMyMarker = null; }
  }
}

function initInAppMapCanvas() {
  if (!inAppTargetCoords || typeof L === 'undefined') return;
  const { lat, lng } = inAppTargetCoords;

  if (!inAppMap) {
    inAppMap = L.map('inAppMapCanvas', { zoomControl: true, preferCanvas: true }).setView([lat, lng], 16);
    inAppLayers = {
      streets: createFastTileLayer('streets'),
      hybrid: createFastTileLayer('hybrid'),
      terrain: createFastTileLayer('terrain')
    };

    const startStyle = normalizeMapStyleKey(inAppLayerType);
    inAppLayerType = startStyle;
    inAppLayers[startStyle].addTo(inAppMap);
  } else {
    inAppMap.setView([lat, lng], 16);
    if (inAppWorkerMarker) { inAppMap.removeLayer(inAppWorkerMarker); inAppWorkerMarker = null; }
    if (inAppRouteLine) { inAppMap.removeLayer(inAppRouteLine); inAppRouteLine = null; }
    if (inAppMyMarker) { inAppMap.removeLayer(inAppMyMarker); inAppMyMarker = null; }
  }

  if (inAppTargetMarker) inAppMap.removeLayer(inAppTargetMarker);
  const targetIcon = L.divIcon({
    className: '',
    html: '<div class="baly-pin-wrap"><div class="baly-pin-pulse"></div><div class="baly-pin-core"></div></div>',
    iconSize: [38, 38],
    iconAnchor: [19, 19]
  });
  inAppTargetMarker = L.marker([lat, lng], { icon: targetIcon }).addTo(inAppMap);

  updateInAppLayerUI();
  setTimeout(() => inAppMap && inAppMap.invalidateSize(), 200);
}

function setInAppMapLayer(styleKey) {
  const nextStyle = normalizeMapStyleKey(styleKey);
  if (!inAppMap || !inAppLayers[nextStyle]) return;

  Object.values(inAppLayers).forEach(layer => {
    if (inAppMap.hasLayer(layer)) inAppMap.removeLayer(layer);
  });
  inAppLayers[nextStyle].addTo(inAppMap);
  inAppLayerType = nextStyle;
  updateInAppLayerUI();
}

function toggleInAppMapLayer() {
  const order = ['streets', 'hybrid', 'terrain'];
  const next = order[(order.indexOf(inAppLayerType) + 1) % order.length];
  setInAppMapLayer(next);
}

function updateInAppLayerUI() {
  const def = MAP_STYLE_DEFS[inAppLayerType] || MAP_STYLE_DEFS.streets;
  const badge = document.getElementById('inAppMapBadge');
  if (badge) badge.textContent = def.fullLabel;

  document.querySelectorAll('#inAppStyleSwitcher [data-inapp-style]').forEach(btn => {
    const active = btn.dataset.inappStyle === inAppLayerType;
    btn.className = active
      ? 'px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-teal-800 text-white shadow-sm transition'
      : 'px-2.5 py-1 rounded-lg text-[11px] font-extrabold text-slate-600 hover:text-slate-900 transition';
  });
}

function focusInAppTarget() {
  if (inAppMap && inAppTargetCoords) {
    inAppMap.flyTo([inAppTargetCoords.lat, inAppTargetCoords.lng], 17, { duration: 0.7 });
  }
}

function focusInAppMyLocation() {
  if (!navigator.geolocation) return showToast('GPS غير مدعوم', 'error');
  navigator.geolocation.getCurrentPosition(
    pos => {
      if (!isValidLatLng(pos.coords.latitude, pos.coords.longitude)) return;
      inAppMyCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      if (inAppMap) {
        if (inAppMyMarker) inAppMap.removeLayer(inAppMyMarker);
        const myIcon = L.divIcon({
          className: '',
          html: '<div class="worker-live-wrap"><div class="worker-live-pulse"></div><div class="worker-live-core"></div></div>',
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        });
        inAppMyMarker = L.marker([inAppMyCoords.lat, inAppMyCoords.lng], { icon: myIcon }).addTo(inAppMap);
        inAppMap.flyTo([inAppMyCoords.lat, inAppMyCoords.lng], 16, { duration: 0.7 });
      }
      if (inAppTargetCoords) {
        const km = haversineKm(inAppMyCoords.lat, inAppMyCoords.lng, inAppTargetCoords.lat, inAppTargetCoords.lng);
        const distEl = document.getElementById('inAppMapDistance');
        if (distEl) distEl.textContent = `📏 المسافة بينك وبين موقع الطلب: ${km.toFixed(1)} كم`;
      }
    },
    () => showToast('تعذر التقاط GPS', 'error'),
    { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 }
  );
}

function focusTrackedWorker() {
  if (inAppMap && inAppWorkerMarker) {
    inAppMap.flyTo(inAppWorkerMarker.getLatLng(), 17, { duration: 0.7 });
  } else {
    showToast('لا يوجد موقع مباشر للعامل حتى الآن');
  }
}

function startLiveTrackingWatcher(orderId) {
  clearInterval(liveTrackingPollTimer);
  requestWorkerLocationPing();
  liveTrackingPollTimer = setInterval(() => {
    if (state.activeTrackingOrderId === orderId) requestWorkerLocationPing();
  }, 5000);
}

async function requestWorkerLocationPing() {
  const requestedOrderId = state.activeTrackingOrderId;
  if (!requestedOrderId) return;

  if (sb && navigator.onLine) {
    const { data, error } = await sb
      .from('worker_live_locations')
      .select('*')
      .eq('order_id', requestedOrderId)
      .maybeSingle();

    if (state.activeTrackingOrderId !== requestedOrderId) return;
    if (error) {
      console.warn('worker_live_locations read warning:', error.message);
    } else if (data && isValidLatLng(data.lat, data.lng)) {
      state.liveLocs[requestedOrderId] = data;
      saveLocalState();
    }
  }

  const loc = state.liveLocs[requestedOrderId];
  if (loc && isValidLatLng(loc.lat, loc.lng)) {
    updateTrackedWorkerMarkerOnMap(loc);
  }
}

function updateTrackedWorkerMarkerOnMap(loc) {
  if (!inAppMap || !loc || !isValidLatLng(loc.lat, loc.lng)) return;
  const wLat = Number(loc.lat);
  const wLng = Number(loc.lng);

  if (inAppWorkerMarker) inAppMap.removeLayer(inAppWorkerMarker);
  const workerIcon = L.divIcon({
    className: '',
    html: '<div class="worker-tracker-pin"><div class="worker-tracker-pulse"></div><div class="worker-tracker-core">👷</div></div>',
    iconSize: [44, 44],
    iconAnchor: [22, 22]
  });
  inAppWorkerMarker = L.marker([wLat, wLng], { icon: workerIcon }).addTo(inAppMap);

  if (inAppTargetCoords) {
    if (inAppRouteLine) inAppMap.removeLayer(inAppRouteLine);
    inAppRouteLine = L.polyline(
      [
        [wLat, wLng],
        [inAppTargetCoords.lat, inAppTargetCoords.lng]
      ],
      { color: '#0f766e', weight: 4, dashArray: '8, 8' }
    ).addTo(inAppMap);

    const km = haversineKm(wLat, wLng, inAppTargetCoords.lat, inAppTargetCoords.lng);
    const etaMins = Math.max(2, Math.round((km / 30) * 60));
    const statusText = document.getElementById('liveTrackingStatusText');
    const etaBadge = document.getElementById('liveTrackingEtaBadge');
    const distBadge = document.getElementById('inAppMapDistance');

    if (statusText) statusText.textContent = `🟢 العامل يتحرك نحوك الآن (${km.toFixed(1)} كم)`;
    if (etaBadge) etaBadge.textContent = `⏱️ ~${etaMins} دقيقة`;
    if (distBadge) distBadge.textContent = `📍 المسافة المتبقية لوصول العامل: ${km.toFixed(1)} كم`;
  }
}

function toggleWorkerLiveBroadcast(orderId) {
  if (state.activeBroadcastOrderId === orderId) {
    stopWorkerLiveBroadcast();
    showToast('تم إيقاف البث المباشر للموقع');
    return;
  }

  const worker = getActiveWorkerProfile();
  const order = state.orders.find(o => o.id === orderId);
  if (!worker || !order || order.assignedWorkerId !== worker.id) {
    return showToast('البث المباشر متاح فقط للعامل المعيّن لهذا الطلب', 'error');
  }

  if (!navigator.geolocation) {
    return showToast('جهازك لا يدعم GPS للبث المباشر', 'error');
  }

  state.activeBroadcastOrderId = orderId;
  renderWorkerJobs();
  showToast('بدأ بث موقعك المباشر للزبون 📡', 'success');

  const sendPosition = () => {
    if (liveBroadcastInFlight || state.activeBroadcastOrderId !== orderId) return;
    liveBroadcastInFlight = true;

    navigator.geolocation.getCurrentPosition(
      async pos => {
        try {
          if (!isValidLatLng(pos.coords.latitude, pos.coords.longitude)) return;
          const payload = {
            order_id: orderId,
            worker_id: worker.id,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: Math.round(pos.coords.accuracy || 15),
            updated_at: new Date().toISOString()
          };
          state.liveLocs[orderId] = payload;
          saveLocalState();
          if (sb && navigator.onLine) {
            const { error } = await sb.from('worker_live_locations').upsert(payload);
            if (error) console.warn('Live location upsert error:', error.message);
          }
        } finally {
          liveBroadcastInFlight = false;
        }
      },
      err => {
        liveBroadcastInFlight = false;
        console.warn('Geolocation broadcast error:', err?.message || err);
        if (err && err.code === 1) {
          stopWorkerLiveBroadcast();
          showToast('تم رفض إذن الموقع GPS — توقف البث المباشر', 'error');
        }
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 }
    );
  };

  sendPosition();
  clearInterval(liveBroadcastTimer);
  liveBroadcastTimer = setInterval(sendPosition, 5000);
}

function stopWorkerLiveBroadcast() {
  state.activeBroadcastOrderId = null;
  liveBroadcastInFlight = false;
  clearInterval(liveBroadcastTimer);
  liveBroadcastTimer = null;
  renderWorkerJobs();
}

// ==================== المحفظة وسحب الأرباح (مقيّدة بالعامل النشط فقط) ====================
function getWorkerWalletStats() {
  const worker = getActiveWorkerProfile();
  if (!worker) {
    return { completed: [], myPayouts: [], grossTotal: 0, withdrawnOrPending: 0, available: 0 };
  }

  const completed = state.orders.filter(
    o => o.status === 'completed' && o.assignedWorkerId === worker.id
  );
  const grossTotal = completed.reduce((acc, o) => acc + Number(o.agreedPrice || 0), 0);

  const myPayouts = state.payouts.filter(p => p.worker_id === worker.id);
  const activePayouts = myPayouts.filter(p => p.status !== 'rejected');
  const withdrawnOrPending = activePayouts.reduce((acc, p) => acc + Number(p.amount || 0), 0);
  const available = Math.max(0, grossTotal - withdrawnOrPending);

  return { completed, myPayouts, grossTotal, withdrawnOrPending, available };
}

function renderWorkerWallet() {
  const stats = getWorkerWalletStats();
  const availEl = document.getElementById('workerAvailableBalance');
  const netEl = document.getElementById('workerNetTotal');
  const withEl = document.getElementById('workerWithdrawnTotal');
  const countEl = document.getElementById('workerPaidCount');
  const payoutsList = document.getElementById('workerPayoutsList');
  const ledgerList = document.getElementById('walletLedgerList');

  if (availEl) availEl.textContent = formatIQD(stats.available);
  if (netEl) netEl.textContent = formatIQD(stats.grossTotal);
  if (withEl) withEl.textContent = formatIQD(stats.withdrawnOrPending);
  if (countEl) countEl.textContent = `${stats.completed.length} طلب`;

  if (payoutsList) {
    payoutsList.innerHTML = stats.myPayouts.length
      ? stats.myPayouts
          .map(p => {
            const badge =
              p.status === 'paid'
                ? 'bg-emerald-100 text-emerald-800'
                : p.status === 'rejected'
                ? 'bg-rose-100 text-rose-800'
                : 'bg-amber-100 text-amber-900';
            const label = p.status === 'paid' ? 'تم التحويل ✔' : p.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة';
            return `
              <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <span class="font-extrabold text-slate-900">${formatIQD(p.amount)}</span>
                  <span class="block text-[11px] text-slate-500">${escapeHtml(p.method)} • ${escapeHtml(p.account_number)}</span>
                </div>
                <span class="text-[11px] font-extrabold px-2.5 py-1 rounded-full ${badge}">${label}</span>
              </div>`;
          })
          .join('')
      : `<p class="text-slate-400 py-2">لا توجد طلبات سحب سابقة.</p>`;
  }

  if (ledgerList) {
    ledgerList.innerHTML = stats.completed.length
      ? stats.completed
          .map(
            o => `
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
              <div>
                <span class="font-extrabold text-slate-900">${escapeHtml(o.specialty)} (${escapeHtml(o.customerName)})</span>
                <span class="block text-[11px] text-slate-500">${escapeHtml(o.gov)} — ${escapeHtml(o.area)}</span>
              </div>
              <span class="font-extrabold text-emerald-700">+${formatIQD(o.agreedPrice)}</span>
            </div>`
          )
          .join('')
      : `<p class="text-slate-400 py-2">ستظهر هنا أرباح الطلبات المنجزة.</p>`;
  }
}

function openPayoutModal() {
  const worker = getActiveWorkerProfile();
  if (!worker) return showToast('أنشئ ملفك المهني أولاً قبل سحب الأرباح', 'error');
  const stats = getWorkerWalletStats();
  if (stats.available < 10000) return showToast('الحد الأدنى للسحب هو 10,000 د.ع', 'error');

  document.getElementById('payoutModalAvailableText').textContent = `الرصيد المتاح: ${formatIQD(stats.available)}`;
  document.getElementById('payoutAmountInput').value = stats.available;
  document.getElementById('payoutAmountInput').max = stats.available;

  document.body.classList.add('modal-open');
  document.getElementById('payoutModal')?.classList.remove('hidden');
}

function closePayoutModal() {
  document.getElementById('payoutModal')?.classList.add('hidden');
  document.body.classList.remove('modal-open');
}

function fillMaxPayoutAmount() {
  const stats = getWorkerWalletStats();
  const inp = document.getElementById('payoutAmountInput');
  if (inp) inp.value = stats.available;
}

async function submitPayoutRequest(e) {
  e.preventDefault();
  const worker = getActiveWorkerProfile();
  if (!worker) return showToast('أنشئ ملفك المهني أولاً', 'error');
  const stats = getWorkerWalletStats();
  const method = document.getElementById('payoutMethod').value;
  const accountNumber = normalizeDigits(document.getElementById('payoutAccountNumber').value.trim());
  const amount = Number(document.getElementById('payoutAmountInput').value || 0);
  const note = document.getElementById('payoutNoteInput').value.trim();

  if (amount < 10000 || amount > stats.available) {
    return showToast('يرجى إدخال مبلغ صحيح ضمن الرصيد المتاح', 'error');
  }

  const reqObj = {
    id: genId('pay'),
    worker_id: worker.id,
    user_id: currentUser?.id || 'local_user',
    worker_name: worker.name || state.profile.name || 'عامل',
    method,
    account_number: accountNumber,
    amount,
    note,
    status: 'pending',
    created_at: new Date().toISOString(),
    _pendingSync: true
  };

  if (sb && currentUser && navigator.onLine) {
    const { data, error } = await sb
      .from('payout_requests')
      .insert({
        worker_id: worker.id,
        user_id: currentUser.id,
        worker_name: reqObj.worker_name,
        method: reqObj.method,
        account_number: reqObj.account_number,
        amount: reqObj.amount,
        note: reqObj.note,
        status: 'pending'
      })
      .select()
      .maybeSingle();

    if (error) {
      console.warn('submitPayoutRequest error:', error.message);
      return showToast('تعذر إرسال طلب السحب حالياً: ' + error.message, 'error');
    }
    if (data && data.id) reqObj.id = data.id;
    reqObj._pendingSync = false;
  }

  state.payouts.unshift(reqObj);
  saveLocalState();
  closePayoutModal();
  renderWorkerWallet();
  showToast('تم إرسال طلب سحب الأرباح بنجاح 💸', 'success');
}

// ==================== فتح النزاعات ====================
function openDisputeModal(orderId) {
  const order = state.orders.find(o => o.id === orderId);
  if (!order || !canAccessOrderChat(order)) return showToast('غير مصرّح لك بفتح بلاغ لهذا الطلب', 'error');
  activeDisputeOrderId = orderId;
  document.getElementById('disputeReasonInput').value = '';
  document.body.classList.add('modal-open');
  document.getElementById('disputeModal')?.classList.remove('hidden');
}

function closeDisputeModal() {
  document.getElementById('disputeModal')?.classList.add('hidden');
  document.body.classList.remove('modal-open');
  activeDisputeOrderId = null;
}

async function submitDisputeTicket(e) {
  e.preventDefault();
  const order = state.orders.find(o => o.id === activeDisputeOrderId);
  if (!order || !canAccessOrderChat(order)) return;

  const reason = document.getElementById('disputeReasonInput').value.trim();
  const patch = { status: 'disputed', dispute_reason: reason };

  if (sb && navigator.onLine && !isOrderPendingCreate(order.id)) {
    const { error } = await sb.from('orders').update(patch).eq('id', order.id);
    if (error) {
      console.warn('submitDisputeTicket error:', error.message);
      enqueueOrderPatch(order.id, patch);
      showToast('تم حفظ البلاغ محلياً وسيُرفع تلقائياً عند توفر الاتصال', 'info');
    } else {
      showToast('تم رفع البلاغ إلى الإدارة للمراجعة 🛡️', 'success');
    }
  } else {
    enqueueOrderPatch(order.id, patch);
    showToast('تم حفظ البلاغ محلياً وسيُرفع عند عودة الاتصال 🛡️', 'info');
  }

  applyPatchToLocalOrder(order, patch);
  saveLocalState();
  closeDisputeModal();
  updateCloudBadge(cloudReady);
  renderAll();
}

// ==================== المساعد الذكي وخدمة العملاء ====================
function openSupportModal(openEscalation = false) {
  const modal = document.getElementById('supportModal');
  if (!modal) return;

  document.getElementById('supportRoleTag').textContent = state.role === 'worker' ? 'وضع العامل' : 'وضع الزبون';
  if (state.profile.phone) document.getElementById('supportContactPhone').value = state.profile.phone;

  if (!supportMessages.length) {
    supportMessages.push({
      from: 'bot',
      text: 'أهلاً بك في خدمة عملاء عمّال العراق 🇮🇶! كيف أقدر أساعدك اليوم؟ اختر سؤالاً سريعاً أو اكتب استفسارك.'
    });
  }

  const chips = [
    'كيف أضمن حقي عند الدفع؟',
    'كيف أسحب أرباحي كعامل؟',
    'تغيير المحافظة أو البيانات',
    'تتبع العامل على الخريطة'
  ];
  document.getElementById('supportQuickChips').innerHTML = chips
    .map(
      q => `
      <button type="button" onclick="askSupportQuick('${escapeJsSingle(q)}')"
        class="text-[11px] font-bold bg-slate-100 hover:bg-teal-50 text-slate-800 px-3 py-1 rounded-full whitespace-nowrap">
        ${escapeHtml(q)}
      </button>`
    )
    .join('');

  renderSupportMessages();
  toggleHumanEscalationBox(!!openEscalation);
  document.body.classList.add('modal-open');
  modal.classList.remove('hidden');
}

function closeSupportModal() {
  document.getElementById('supportModal')?.classList.add('hidden');
  document.body.classList.remove('modal-open');
}

function resetSupportChat() {
  supportMessages = [{ from: 'bot', text: 'تم بدء محادثة جديدة. اكتب استفسارك وسأجيبك فوراً 🤖' }];
  localStorage.setItem(STORAGE_KEYS.supportChat, JSON.stringify(supportMessages));
  renderSupportMessages();
}

function renderSupportMessages() {
  const box = document.getElementById('supportChatMessages');
  if (!box) return;
  box.innerHTML = supportMessages
    .map(
      m => `
      <div class="flex ${m.from === 'user' ? 'justify-start' : 'justify-end'}">
        <div class="max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
          m.from === 'user' ? 'bg-teal-800 text-white' : 'bg-white border border-slate-200 text-slate-800'
        }">
          ${escapeHtml(m.text)}
        </div>
      </div>`
    )
    .join('');
  box.scrollTop = box.scrollHeight;
}

function askSupportQuick(q) {
  document.getElementById('supportChatInput').value = q;
  sendSupportMessage(null);
}

function generateSupportReply(q) {
  if (q.includes('حق') || q.includes('دفع') || q.includes('رمز')) {
    return 'لحماية حقك: لا تُعطِ (رمز الإنجاز المكون من 4 أرقام) للعامل إلا بعد معاينة العمل والتأكد من إتمامه بالكامل. وفي حال وجود أي خلاف يمكنك فتح بلاغ نزاع من بطاقة الطلب.';
  }
  if (q.includes('سحب') || q.includes('أرباح') || q.includes('محفظ')) {
    return 'يمكن للعامل سحب أرباحه من تبويب (المحفظة) بمجرد وصول الرصيد إلى 10,000 د.ع عبر زين كاش (ZainCash) أو مصرف العراق الأول (FIB) أو ماستركارد.';
  }
  if (q.includes('تتبع') || q.includes('خريطة') || q.includes('موقع')) {
    return 'بعد اختيار العامل، يفعّل العامل (بث موقعي المباشر)، ويمكنك الضغط على (تتبع موقع العامل مباشرة) لمشاهدة حركته والمسافة ووقت الوصول التقديري.';
  }
  if (q.includes('محافظة') || q.includes('بيانات') || q.includes('إعدادات')) {
    return 'يمكنك تعديل اسمك، رقم هاتفك، محافظتك الدائمة، وتفعيل الوضع الليلي من زر (⚙️ الإعدادات) في أعلى أو أسفل الشاشة.';
  }
  return 'فهمت استفسارك! إذا احتجت مساعدة مخصصة من موظف الدعم الفني، اضغط على زر (تحويل للدعم البشري) بالأسفل وسنتواصل معك فوراً.';
}

function sendSupportMessage(e) {
  if (e && typeof e.preventDefault === 'function') e.preventDefault();
  const input = document.getElementById('supportChatInput');
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;
  input.value = '';

  supportMessages.push({ from: 'user', text });
  supportMessages.push({ from: 'bot', text: generateSupportReply(text) });
  localStorage.setItem(STORAGE_KEYS.supportChat, JSON.stringify(supportMessages));
  renderSupportMessages();
}

function toggleHumanEscalationBox(show) {
  document.getElementById('humanEscalationBox')?.classList.toggle('hidden', !show);
}

async function submitHumanSupportTicket(e) {
  e.preventDefault();
  const phone = normalizeDigits(document.getElementById('supportContactPhone').value.trim());
  const noteInput = document.getElementById('supportExtraNote');
  const note = noteInput ? noteInput.value.trim() : '';
  const code = 'SUP-' + Math.floor(10000 + Math.random() * 90000);
  const transcript = supportMessages.map(m => `${m.from}: ${m.text}`).join('\n');

  const ticket = {
    id: genId('tkt'),
    ticket_code: code,
    user_id: currentUser?.id || null,
    user_role: state.role || 'customer',
    user_name: state.profile.name || 'مستخدم',
    phone,
    gov: state.profile.gov || 'بغداد',
    note,
    transcript,
    created_at: new Date().toISOString()
  };

  let uploaded = false;
  if (sb && currentUser && navigator.onLine) {
    const { error } = await sb.from('support_tickets').insert({
      ticket_code: ticket.ticket_code,
      user_id: currentUser.id,
      user_role: ticket.user_role,
      user_name: ticket.user_name,
      phone: ticket.phone,
      gov: ticket.gov,
      note: ticket.note,
      transcript: ticket.transcript
    });
    if (error) console.warn('support_tickets insert warning:', error.message);
    else uploaded = true;
  }

  state.tickets.unshift(ticket);
  saveLocalState();
  if (noteInput) noteInput.value = '';

  lastSupportTicketText = `رقم التذكرة: ${code} | الهاتف: ${phone} | الملاحظة: ${note}`;
  document.getElementById('humanEscalationBox')?.classList.add('hidden');
  document.getElementById('humanTicketSuccessBox')?.classList.remove('hidden');
  document.getElementById('humanTicketRefText').textContent = uploaded
    ? `✔ تم تسجيل تذكرتك برقم (${code}) وإرسالها للدعم الفني.`
    : `✔ تم حفظ تذكرتك محلياً برقم (${code}) — سجّل الدخول لإرسالها سحابياً.`;
}

function copyLastSupportTicket() {
  if (lastSupportTicketText && navigator.clipboard) {
    navigator.clipboard.writeText(lastSupportTicketText);
    showToast('تم نسخ تفاصيل التذكرة 📋', 'success');
  }
}

// ==================== لوحة الإدارة المحمية عبر is_admin() في Supabase ====================
async function verifyIsAdmin() {
  if (!sb || !currentUser || !navigator.onLine) return false;
  try {
    const { data, error } = await sb.rpc('is_admin');
    if (error) {
      console.warn('is_admin rpc error:', error.message);
      return false;
    }
    return data === true;
  } catch (err) {
    console.warn('is_admin check failed:', err);
    return false;
  }
}

async function openAdminGate() {
  if (!sb || !currentUser) {
    showToast('يجب تسجيل الدخول بحساب المدير أولاً من الإعدادات', 'error');
    openSettingsTab();
    return;
  }
  if (!navigator.onLine) {
    return showToast('يجب الاتصال بالإنترنت للتحقق من صلاحية الإدارة', 'error');
  }

  showToast('جاري التحقق من صلاحية الإدارة...');
  const allowed = await verifyIsAdmin();
  isAdminVerified = allowed;

  if (!allowed) {
    showToast('ليس لديك صلاحية الوصول إلى لوحة الإدارة 🚫', 'error');
    return;
  }

  state.activeTab = 'admin';
  hideAllMainViewsExcept('view-admin');
  document.getElementById('nav-customer')?.classList.add('hidden');
  document.getElementById('nav-worker')?.classList.add('hidden');
  document.getElementById('changeModeBtn')?.classList.remove('hidden');

  await pullAdminTickets();
  renderAdminDashboard();
}

function closeAdminPinModal() {
  isAdminVerified = false;
}

async function pullAdminTickets() {
  if (!sb || !isAdminVerified || !navigator.onLine) return;
  const { data, error } = await sb
    .from('support_tickets')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    console.warn('Admin tickets pull warning:', error.message);
    return;
  }
  if (Array.isArray(data)) {
    state.tickets = data;
    saveLocalState();
  }
}

function renderAdminDashboard() {
  const statsGrid = document.getElementById('adminStatsGrid');
  const tabsBar = document.getElementById('adminTabsBar');
  const content = document.getElementById('adminTabContent');
  if (!statsGrid || !tabsBar || !content) return;

  if (!isAdminVerified) {
    statsGrid.innerHTML = '';
    tabsBar.innerHTML = '';
    content.innerHTML = `<p class="bg-white p-6 rounded-2xl text-center text-xs font-bold text-rose-700">🚫 غير مصرّح لك بعرض لوحة الإدارة.</p>`;
    return;
  }

  const pendingPayouts = state.payouts.filter(p => p.status === 'pending').length;
  const disputedOrders = state.orders.filter(o => o.status === 'disputed').length;

  statsGrid.innerHTML = `
    <div class="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm">
      <span class="text-[11px] text-slate-500">العمال المسجلون</span>
      <p class="text-lg font-extrabold text-teal-900 mt-0.5">${state.workers.length}</p>
    </div>
    <div class="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm">
      <span class="text-[11px] text-slate-500">إجمالي الطلبات</span>
      <p class="text-lg font-extrabold text-slate-900 mt-0.5">${state.orders.length}</p>
    </div>
    <div class="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm">
      <span class="text-[11px] text-slate-500">طلبات السحب المعلقة</span>
      <p class="text-lg font-extrabold text-amber-600 mt-0.5">${pendingPayouts}</p>
    </div>
    <div class="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm">
      <span class="text-[11px] text-slate-500">نزاعات مفتوحة</span>
      <p class="text-lg font-extrabold text-rose-700 mt-0.5">${disputedOrders}</p>
    </div>`;

  const adminTabs = [
    { key: 'workers', label: '👷 العمال والتوثيق' },
    { key: 'payouts', label: `💸 السحوبات (${pendingPayouts})` },
    { key: 'disputes', label: `⚠️ النزاعات (${disputedOrders})` },
    { key: 'tickets', label: `🎧 تذاكر الدعم (${state.tickets.length})` }
  ];

  tabsBar.innerHTML = adminTabs
    .map(
      t => `
      <button type="button" onclick="state.adminTab='${t.key}'; renderAdminDashboard();"
        class="px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap border ${
          state.adminTab === t.key ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'
        }">
        ${t.label}
      </button>`
    )
    .join('');

  if (state.adminTab === 'workers') {
    content.innerHTML = state.workers.length
      ? state.workers
          .map(
            w => `
          <div class="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="font-extrabold text-sm">${escapeHtml(w.name)} (${escapeHtml(w.gov)})</span>
              <span class="block text-xs text-slate-500">📞 ${escapeHtml(w.phone)} • ${escapeHtml(w.specialties.join('، '))}</span>
            </div>
            <button type="button" onclick="adminToggleVerifyWorker('${escapeJsSingle(w.id)}')"
              class="text-xs font-extrabold px-3.5 py-2 rounded-xl ${
                w.verified ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-400 text-teal-950'
              }">
              ${w.verified ? '✔ موثّق (إلغاء)' : 'توثيق العامل ✔'}
            </button>
          </div>`
          )
          .join('')
      : `<p class="bg-white p-6 rounded-2xl text-center text-xs text-slate-500">لا يوجد عمال مسجلون بعد.</p>`;
  } else if (state.adminTab === 'payouts') {
    content.innerHTML = state.payouts.length
      ? state.payouts
          .map(
            p => `
          <div class="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="font-extrabold text-sm">${escapeHtml(p.worker_name)} — ${formatIQD(p.amount)}</span>
              <span class="block text-xs text-slate-500">${escapeHtml(p.method)} • ${escapeHtml(p.account_number)}</span>
            </div>
            <div class="flex gap-1.5">
              ${
                p.status === 'pending'
                  ? `<button type="button" onclick="adminResolvePayout('${escapeJsSingle(p.id)}', 'paid')"
                      class="bg-emerald-700 text-white text-xs font-extrabold px-3 py-1.5 rounded-xl">اعتماد ✔</button>
                    <button type="button" onclick="adminResolvePayout('${escapeJsSingle(p.id)}', 'rejected')"
                      class="bg-rose-100 text-rose-800 text-xs font-extrabold px-3 py-1.5 rounded-xl">رفض</button>`
                  : `<span class="text-xs font-extrabold">${p.status === 'paid' ? '✅ مدفوع' : '❌ مرفوض'}</span>`
              }
            </div>
          </div>`
          )
          .join('')
      : `<p class="bg-white p-6 rounded-2xl text-center text-xs text-slate-500">لا توجد طلبات سحب.</p>`;
  } else if (state.adminTab === 'disputes') {
    const disps = state.orders.filter(o => o.status === 'disputed');
    content.innerHTML = disps.length
      ? disps
          .map(
            o => `
          <div class="bg-white p-4 rounded-2xl border border-rose-200 space-y-2">
            <div class="font-extrabold text-sm text-rose-900">⚠️ نزاع على طلب: ${escapeHtml(o.specialty)} (${escapeHtml(o.gov)})</div>
            <p class="text-xs text-slate-700">السبب: ${escapeHtml(o.disputeReason)}</p>
            <button type="button" onclick="adminResolveDispute('${escapeJsSingle(o.id)}')"
              class="bg-teal-800 text-white text-xs font-extrabold px-4 py-2 rounded-xl">إغلاق النزاع وإعادة الطلب للعمل</button>
          </div>`
          )
          .join('')
      : `<p class="bg-white p-6 rounded-2xl text-center text-xs text-slate-500">لا توجد نزاعات مفتوحة حالياً.</p>`;
  } else {
    content.innerHTML = state.tickets.length
      ? state.tickets
          .map(
            t => `
          <div class="bg-white p-4 rounded-2xl border border-slate-200 space-y-1">
            <div class="font-extrabold text-xs text-teal-900">🎫 ${escapeHtml(t.ticket_code)} • 📞 ${escapeHtml(t.phone)}</div>
            <p class="text-xs text-slate-700">${escapeHtml(t.note || 'بدون ملاحظة إضافية')}</p>
          </div>`
          )
          .join('')
      : `<p class="bg-white p-6 rounded-2xl text-center text-xs text-slate-500">لا توجد تذاكر دعم محوّلة.</p>`;
  }
}

async function adminToggleVerifyWorker(workerId) {
  if (!(await verifyIsAdmin())) {
    isAdminVerified = false;
    renderAdminDashboard();
    return showToast('غير مصرّح لك بتنفيذ هذا الإجراء 🚫', 'error');
  }
  const w = state.workers.find(item => item.id === workerId);
  if (!w) return;
  const nextVal = !w.verified;
  const { error } = await sb.from('workers').update({ verified: nextVal }).eq('id', w.id);
  if (error) {
    console.warn('adminToggleVerifyWorker error:', error.message);
    return showToast('تعذر تحديث التوثيق: ' + error.message, 'error');
  }
  w.verified = nextVal;
  saveLocalState();
  renderAdminDashboard();
  showToast(w.verified ? 'تم توثيق العامل ✔' : 'تم إلغاء التوثيق');
}

async function adminResolvePayout(payoutId, status) {
  if (!(await verifyIsAdmin())) {
    isAdminVerified = false;
    renderAdminDashboard();
    return showToast('غير مصرّح لك بتنفيذ هذا الإجراء 🚫', 'error');
  }
  const p = state.payouts.find(item => item.id === payoutId);
  if (!p) return;
  const { error } = await sb.from('payout_requests').update({ status }).eq('id', p.id);
  if (error) {
    console.warn('adminResolvePayout error:', error.message);
    return showToast('تعذر تحديث طلب السحب: ' + error.message, 'error');
  }
  p.status = status;
  saveLocalState();
  renderAdminDashboard();
  showToast(status === 'paid' ? 'تم اعتماد التحويل ✔' : 'تم رفض الطلب');
}

async function adminResolveDispute(orderId) {
  if (!(await verifyIsAdmin())) {
    isAdminVerified = false;
    renderAdminDashboard();
    return showToast('غير مصرّح لك بتنفيذ هذا الإجراء 🚫', 'error');
  }
  const o = state.orders.find(item => item.id === orderId);
  if (!o) return;
  const { error } = await sb.from('orders').update({ status: 'assigned' }).eq('id', o.id);
  if (error) {
    console.warn('adminResolveDispute error:', error.message);
    return showToast('تعذر معالجة النزاع: ' + error.message, 'error');
  }
  o.status = 'assigned';
  saveLocalState();
  renderAdminDashboard();
  showToast('تمت معالجة النزاع وإعادة الطلب للعمل ✔', 'success');
}

// ==================== تحديث الشارات والواجهات ====================
function updateBadges() {
  const openCustomerOffers = state.orders.filter(
    o => isMyCustomerOrder(o) && o.status === 'open' && o.offers.length > 0
  ).length;
  const custBadge = document.getElementById('badge-customer-orders');
  if (custBadge) {
    custBadge.textContent = openCustomerOffers;
    custBadge.classList.toggle('hidden', openCustomerOffers === 0);
  }

  const openJobs = state.orders.filter(o => o.status === 'open').length;
  const workBadge = document.getElementById('badge-worker-jobs');
  if (workBadge) {
    workBadge.textContent = openJobs;
    workBadge.classList.toggle('hidden', openJobs === 0);
  }
}

function renderAll() {
  renderCategories();
  renderCustomerOrders();
  renderWorkerProfileSection();
  renderWorkerJobs();
  renderWorkerWallet();
  renderSettingsHeaderCard();
  updateBadges();
}

// ==================== تشغيل التطبيق عند التحميل ====================
window.addEventListener('online', () => {
  document.getElementById('networkBanner')?.classList.add('hidden');
  updateCloudBadge(cloudReady);
  pullAllFromCloud();
});

window.addEventListener('offline', () => {
  document.getElementById('networkBanner')?.classList.remove('hidden');
  updateCloudBadge(false);
});

document.addEventListener('DOMContentLoaded', () => {
  populateSelects();
  populateProfileForm();
  applyAppPreferences();
  renderAll();

  if (!navigator.onLine) {
    document.getElementById('networkBanner')?.classList.remove('hidden');
  }

  if (state.role) enterPortal(state.role);
  else openPortalSelector();

  initSupabase();
});
