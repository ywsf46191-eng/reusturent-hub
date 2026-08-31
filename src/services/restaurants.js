import { isFirebaseConfigured } from '../lib/firebase.js'
import {
  requireDb,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  updateDoc,
  setDoc,
  deleteDoc,
  serverTimestamp,
  onSnapshot,
} from './firestore.js'

const SUPPORT_STORAGE_KEY = 'rh_support_settings'
const PAYMENT_STORAGE_PREFIX = 'rh_payment_'

export function loadLocalPaymentInfo(restaurantId) {
  if (!restaurantId) return null
  try {
    const raw = localStorage.getItem(`${PAYMENT_STORAGE_PREFIX}${restaurantId}`)
    if (!raw) return null
    return normalizePaymentInfo(JSON.parse(raw))
  } catch {
    return null
  }
}

export function saveLocalPaymentInfo(restaurantId, paymentInfo) {
  if (!restaurantId) return
  localStorage.setItem(
    `${PAYMENT_STORAGE_PREFIX}${restaurantId}`,
    JSON.stringify(normalizePaymentInfo(paymentInfo))
  )
}

export const emptyPaymentMethod = () => ({
  accountName: '',
  phone: '',
  barcodeUrl: '',
})

export const emptyPaymentInfo = () => ({
  enableTransfer: true,
  enableJawwal: true,
  enablePalPay: true,
  transfer: emptyPaymentMethod(),
  jawwal: emptyPaymentMethod(),
  palpay: emptyPaymentMethod(),
})

function normalizeMethod(raw = {}, legacy = {}) {
  return {
    accountName: raw.accountName || legacy.accountName || '',
    phone: raw.phone || legacy.phone || '',
    barcodeUrl: raw.barcodeUrl || legacy.barcodeUrl || '',
  }
}

export function normalizePaymentInfo(data = {}) {
  const source = data.paymentInfo && typeof data.paymentInfo === 'object' ? data.paymentInfo : data

  const transfer = normalizeMethod(source.transfer, {
    accountName: source.bankName || source.transferAccountName || '',
    phone: source.transferPhone || source.bankNumber || '',
    barcodeUrl: source.barcodeUrl || source.transferBarcodeUrl || '',
  })
  const jawwal = normalizeMethod(source.jawwal, {
    accountName: source.jawwalAccountName || '',
    phone: source.jawwalPay || source.jawwalPhone || '',
    barcodeUrl: source.jawwalBarcodeUrl || '',
  })
  const palpay = normalizeMethod(source.palpay, {
    accountName: source.palPayAccountName || source.palpayAccountName || '',
    phone: source.palPay || source.palpayPhone || '',
    barcodeUrl: source.palPayBarcodeUrl || source.palpayBarcodeUrl || '',
  })

  const hasTransfer = Boolean(transfer.accountName || transfer.phone || transfer.barcodeUrl)
  const hasJawwal = Boolean(jawwal.accountName || jawwal.phone || jawwal.barcodeUrl)
  const hasPal = Boolean(palpay.accountName || palpay.phone || palpay.barcodeUrl)

  return {
    enableTransfer:
      source.enableTransfer === undefined
        ? hasTransfer || (!hasJawwal && !hasPal)
        : Boolean(source.enableTransfer),
    enableJawwal:
      source.enableJawwal === undefined ? hasJawwal : Boolean(source.enableJawwal),
    enablePalPay:
      source.enablePalPay === undefined ? hasPal : Boolean(source.enablePalPay),
    transfer,
    jawwal,
    palpay,
  }
}

export function getPaymentMethodDetails(paymentInfo, methodId) {
  const info = normalizePaymentInfo(paymentInfo || {})
  const titles = {
    transfer: 'بيانات التحويل البنكي',
    jawwal: 'بيانات جوال بي',
    palpay: 'بيانات بال بي',
  }
  const method = info[methodId] || emptyPaymentMethod()
  return {
    title: titles[methodId] || 'بيانات الدفع',
    accountName: method.accountName || '',
    phone: method.phone || '',
    barcodeUrl: method.barcodeUrl || '',
  }
}

export function enabledPaymentMethods(paymentInfo) {
  const info = normalizePaymentInfo(paymentInfo || {})
  const list = []
  if (info.enableTransfer) list.push({ id: 'transfer', label: 'تحويل بنكي' })
  if (info.enableJawwal) list.push({ id: 'jawwal', label: 'جوال بي' })
  if (info.enablePalPay) list.push({ id: 'palpay', label: 'بال بي' })
  return list.length ? list : [{ id: 'transfer', label: 'تحويل بنكي' }]
}

const RESTAURANTS_CACHE_KEY = 'rh_restaurants_cache'
let restaurantsMemoryCache = null
let restaurantsInflight = null

export function getRestaurantsCache() {
  if (restaurantsMemoryCache?.length) return restaurantsMemoryCache
  try {
    const raw = sessionStorage.getItem(RESTAURANTS_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    restaurantsMemoryCache = Array.isArray(parsed) ? parsed : null
    return restaurantsMemoryCache
  } catch {
    return null
  }
}

export function setRestaurantsCache(rows) {
  restaurantsMemoryCache = rows
  try {
    sessionStorage.setItem(RESTAURANTS_CACHE_KEY, JSON.stringify(rows))
  } catch {
    /* ignore quota errors */
  }
}

export function prefetchRestaurants() {
  if (!isFirebaseConfigured) return Promise.resolve([])
  if (restaurantsInflight) return restaurantsInflight

  restaurantsInflight = listRestaurants()
    .then((rows) => {
      const visible = preferOwnedPlaceDuplicates(rows)
      setRestaurantsCache(visible)
      return visible
    })
    .catch(() => getRestaurantsCache() || [])
    .finally(() => {
      restaurantsInflight = null
    })

  return restaurantsInflight
}

export function placeNameKey(name) {
  return String(name || '').trim().toLowerCase()
}

/** يخفي النسخ بدون صاحب إذا وُجد مطعم بنفس الاسم مربوط بحساب */
export function preferOwnedPlaceDuplicates(rows) {
  const groups = new Map()
  const leftover = []
  for (const row of rows || []) {
    const key = placeNameKey(row.name)
    if (!key) {
      leftover.push(row)
      continue
    }
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(row)
  }
  const unique = [...leftover]
  for (const list of groups.values()) {
    const owned = list.filter((row) => row.ownerId)
    unique.push(...(owned.length ? owned : [list[0]]))
  }
  return unique
}

export function subscribeRestaurants(callback, { publicListing = false } = {}) {
  if (!isFirebaseConfigured) {
    callback([])
    return () => {}
  }

  let db
  try {
    db = requireDb()
  } catch {
    callback([])
    return () => {}
  }

  const cached = getRestaurantsCache()
  if (cached?.length) callback(cached)

  return onSnapshot(
    collection(db, 'restaurants'),
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      const visible = publicListing ? preferOwnedPlaceDuplicates(rows) : rows
      setRestaurantsCache(visible)
      callback(visible)
    },
    () => {
      /* أبقِ آخر لقطة ناجحة بدل إعادة كاش قديم بعد حذف */
    }
  )
}

export function subscribeRestaurant(restaurantId, callback) {
  if (!restaurantId || !isFirebaseConfigured) {
    callback(null)
    return () => {}
  }

  let db
  try {
    db = requireDb()
  } catch {
    callback(null)
    return () => {}
  }

  return onSnapshot(
    doc(db, 'restaurants', restaurantId),
    (snap) => {
      if (!snap.exists()) {
        callback(null)
        return
      }
      const data = snap.data()
      callback({
        id: snap.id,
        ...data,
        paymentInfo: normalizePaymentInfo(data),
      })
    },
    () => callback(null)
  )
}

export async function listRestaurants() {
  const db = requireDb()
  const snap = await getDocs(collection(db, 'restaurants'))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export function clearRestaurantsCache() {
  restaurantsMemoryCache = null
  try {
    sessionStorage.removeItem(RESTAURANTS_CACHE_KEY)
  } catch {
    /* ignore */
  }
}

export async function hideUnownedNameDuplicates() {
  const rows = await listRestaurants()
  const byName = new Map()
  for (const row of rows) {
    const key = placeNameKey(row.name)
    if (!key) continue
    if (!byName.has(key)) byName.set(key, [])
    byName.get(key).push(row)
  }

  const toHide = []
  for (const group of byName.values()) {
    if (group.length < 2) continue
    if (!group.some((row) => row.ownerId)) continue
    for (const row of group) {
      if (!row.ownerId && row.active !== false) toHide.push(row)
    }
  }

  await Promise.all(toHide.map((row) => updateRestaurant(row.id, { active: false })))
  if (toHide.length) clearRestaurantsCache()
  return toHide.length
}

export async function deleteRestaurant(restaurantId) {
  const db = requireDb()
  const { deleteSubscriptionsForPlace } = await import('./subscriptions.js')
  await deleteSubscriptionsForPlace({ restaurantId })

  const [menuSnap, catSnap] = await Promise.all([
    getDocs(query(collection(db, 'menuItems'), where('restaurantId', '==', restaurantId))),
    getDocs(query(collection(db, 'menuCategories'), where('restaurantId', '==', restaurantId))),
  ])
  await Promise.all([
    ...menuSnap.docs.map((d) => deleteDoc(d.ref)),
    ...catSnap.docs.map((d) => deleteDoc(d.ref)),
  ])

  await deleteDoc(doc(db, 'restaurants', restaurantId))
  clearRestaurantsCache()
}

export async function getRestaurant(id) {
  const db = requireDb()
  const snap = await getDoc(doc(db, 'restaurants', id))
  if (!snap.exists()) return null
  const data = snap.data()
  return {
    id: snap.id,
    ...data,
    paymentInfo: normalizePaymentInfo(data),
  }
}

export async function getRestaurantByOwner(ownerId) {
  const db = requireDb()
  const q = query(collection(db, 'restaurants'), where('ownerId', '==', ownerId))
  const snap = await getDocs(q)
  if (snap.empty) return null
  const first = snap.docs[0]
  const data = first.data()
  return {
    id: first.id,
    ...data,
    paymentInfo: normalizePaymentInfo(data),
  }
}

export async function updateRestaurant(restaurantId, patch) {
  const db = requireDb()
  await updateDoc(doc(db, 'restaurants', restaurantId), {
    ...patch,
    updatedAt: serverTimestamp(),
  })
}

export async function updateRestaurantPaymentInfo(restaurantId, paymentInfo) {
  await updateRestaurant(restaurantId, {
    paymentInfo: normalizePaymentInfo(paymentInfo),
  })
}

export const defaultSupportSettings = () => ({
  title: 'الدعم',
  subtitle: 'كيف يمكننا مساعدتك؟ نحن هنا على مدار الساعة',
  phone: '050-123-4567',
  email: 'support@restauranthub.com',
  faqTitle: 'الأسئلة الشائعة',
  faqText: 'إجابات سريعة لأكثر المشاكل',
  formTitle: 'أرسل رسالة',
  formSubtitle: 'صف مشكلتك وسنرد عليك خلال 24 ساعة',
})

export async function getSupportSettings() {
  if (isFirebaseConfigured) {
    try {
      const db = requireDb()
      const snap = await getDoc(doc(db, 'settings', 'support'))
      if (snap.exists()) return { ...defaultSupportSettings(), ...snap.data() }
    } catch {
      /* fall through to local */
    }
  }
  try {
    const raw = localStorage.getItem(SUPPORT_STORAGE_KEY)
    if (raw) return { ...defaultSupportSettings(), ...JSON.parse(raw) }
  } catch {
    /* ignore */
  }
  return defaultSupportSettings()
}

export async function saveSupportSettings(payload) {
  const data = {
    ...defaultSupportSettings(),
    ...payload,
  }
  if (isFirebaseConfigured) {
    try {
      const db = requireDb()
      await setDoc(
        doc(db, 'settings', 'support'),
        { ...data, updatedAt: serverTimestamp() },
        { merge: true }
      )
      return data
    } catch {
      /* fall through to local */
    }
  }
  localStorage.setItem(SUPPORT_STORAGE_KEY, JSON.stringify(data))
  return data
}
