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

export async function listRestaurants() {
  const db = requireDb()
  const snap = await getDocs(collection(db, 'restaurants'))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function deleteRestaurant(restaurantId) {
  const db = requireDb()
  await deleteDoc(doc(db, 'restaurants', restaurantId))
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
