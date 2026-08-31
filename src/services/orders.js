import {
  requireDb,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from './firestore.js'
import { applyKnownDiscount, resolvePlace } from './places.js'

export const ORDER_STATUS = {
  new: 'new',
  preparing: 'preparing',
  ready: 'ready',
  delivering: 'delivering',
  delivered: 'delivered',
  rejected: 'rejected',
  canceled: 'canceled',
}

export const ORDER_STATUS_LABELS = {
  new: 'جديدة',
  preparing: 'قيد التحضير',
  ready: 'جاهز للتوصيل',
  delivering: 'قيد التوصيل',
  delivered: 'تم التسليم',
  rejected: 'مرفوض',
  canceled: 'ملغي',
}

export const PAYMENT_METHOD_LABELS = {
  transfer: 'تحويل بنكي',
  jawwal: 'جوال بي',
  palpay: 'بال بي',
  cash: 'نقدًا',
}

export function subscribeRestaurantOrders(restaurantId, callback) {
  if (!restaurantId) {
    callback([])
    return () => {}
  }
  const db = requireDb()
  const q = query(
    collection(db, 'orders'),
    where('restaurantId', '==', restaurantId),
    orderBy('createdAt', 'desc')
  )
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    () => callback([])
  )
}

export async function listRestaurantOrders(restaurantId) {
  if (!restaurantId) return []
  const db = requireDb()
  const q = query(
    collection(db, 'orders'),
    where('restaurantId', '==', restaurantId),
    orderBy('createdAt', 'desc')
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

async function catalogItem(db, placeType, placeId, itemId) {
  if (!itemId) return null
  if (placeType === 'mall') {
    const snap = await getDoc(doc(db, 'mallItems', itemId))
    if (snap.exists() && snap.data().mallId === placeId) {
      return { id: snap.id, ...snap.data() }
    }
  } else if (placeType === 'store') {
    const snap = await getDoc(doc(db, 'storeItems', itemId))
    if (snap.exists() && snap.data().storeId === placeId) {
      return { id: snap.id, ...snap.data() }
    }
  }
  const snap = await getDoc(doc(db, 'menuItems', itemId))
  if (!snap.exists() || snap.data().restaurantId !== placeId) return null
  return { id: snap.id, ...snap.data() }
}

export async function createOrder({
  customerId,
  customer,
  restaurantId,
  restaurantName,
  items,
  deliveryFee = 0,
  discountCode = '',
  address,
  notes = '',
  paymentMethod = 'transfer',
  paymentNote = '',
  receiptUrl = '',
}) {
  if (!restaurantId) {
    throw new Error('معرف المطعم مطلوب — لا يمكن إرسال الطلب بدون مطعم محدد')
  }
  if (!customerId) {
    throw new Error('يجب تسجيل الدخول لإرسال الطلب')
  }
  const list = Array.isArray(items) ? items : []
  if (!list.length) {
    throw new Error('السلة فارغة')
  }
  const foreign = list.find(
    (item) => item?.restaurantId && item.restaurantId !== restaurantId
  )
  if (foreign) {
    throw new Error('أصناف السلة من مطاعم مختلفة — أفرغ السلة وأعد الطلب من مطعم واحد')
  }

  const place = await resolvePlace(restaurantId)
  if (!place || place.active === false) {
    throw new Error('هذا المكان لم يعد متاحاً — أفرغ السلة واختر مكاناً آخر')
  }

  const db = requireDb()
  const scopedItems = []
  for (const item of list) {
    const live = await catalogItem(db, place.placeType, restaurantId, item.id)
    if (!live) {
      throw new Error(`الصنف «${item.name || item.id}» غير صالح أو لم يعد متاحاً`)
    }
    if (live.available === false) {
      throw new Error(`الصنف «${live.name}» غير متاح`)
    }
    scopedItems.push({
      id: live.id,
      name: live.name || item.name || '',
      price: Number(live.price) || 0,
      qty: Math.max(1, Math.min(99, Number(item.qty) || 1)),
      restaurantId,
    })
  }

  const subtotal = scopedItems.reduce((sum, item) => sum + item.price * item.qty, 0)
  const safeDeliveryFee = Number(place.fee != null ? place.fee : deliveryFee) || 0
  const discount = applyKnownDiscount(discountCode, subtotal)
  const total = Math.max(0, subtotal + safeDeliveryFee - discount)
  const ownerId = place.ownerId || ''

  const docRef = await addDoc(collection(db, 'orders'), {
    customerId,
    customerName: customer?.name || customer,
    customerPhone: customer?.phone || '',
    restaurantId,
    restaurantOwnerId: ownerId || null,
    restaurantName: restaurantName || place.name || '',
    placeType: place.placeType,
    items: scopedItems,
    subtotal,
    deliveryFee: safeDeliveryFee,
    discount,
    discountCode: String(discountCode || '').trim(),
    notes: notes || '',
    paymentMethod: paymentMethod || 'transfer',
    paymentNote: paymentNote || '',
    receiptUrl: receiptUrl || '',
    paymentConfirmed: false,
    total,
    address: address || '',
    status: ORDER_STATUS.new,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  if (ownerId) {
    await addDoc(collection(db, 'notifications'), {
      userId: ownerId,
      title: 'طلب جديد',
      body: `طلب جديد بقيمة ${total} شيكل`,
      type: 'order',
      unread: true,
      orderId: docRef.id,
      restaurantId,
      createdAt: serverTimestamp(),
    }).catch(() => {})
  }

  return { id: docRef.id }
}

export async function updateOrderStatus(orderId, status, extra = {}) {
  const db = requireDb()
  await updateDoc(doc(db, 'orders', orderId), {
    status,
    ...extra,
    updatedAt: serverTimestamp(),
  })
}

/** تأكيد استلام الطلب (مع إثبات التحويل إن وُجد) والبدء بالتحضير */
export async function confirmOrderReceived(orderId) {
  await updateOrderStatus(orderId, ORDER_STATUS.preparing, {
    paymentConfirmed: true,
    confirmedAt: serverTimestamp(),
  })
}

export async function cancelCustomerOrder(orderId) {
  if (!orderId) throw new Error('معرف الطلب مطلوب')
  await updateOrderStatus(orderId, ORDER_STATUS.canceled)
}

function orderCreatedMs(order) {
  if (!order?.createdAt) return 0
  if (typeof order.createdAt.toMillis === 'function') return order.createdAt.toMillis()
  if (typeof order.createdAt === 'number') return order.createdAt
  const parsed = Date.parse(order.createdAt)
  return Number.isNaN(parsed) ? 0 : parsed
}

function mapPlaceStats(snap, byPlace, fallbackName) {
  return snap.docs
    .map((d) => {
      const data = d.data()
      const stats = byPlace[d.id] || { orderCount: 0, revenue: 0 }
      return {
        id: d.id,
        name: data.name || fallbackName,
        orderCount: stats.orderCount,
        revenue: stats.revenue,
      }
    })
    .sort((a, b) => b.orderCount - a.orderCount)
}

/** إحصائيات طلبات المطاعم والمولات والمتاجر خلال مدة معيّنة (للمدير فقط) */
export async function getPlaceOrderStats({ days = 7 } = {}) {
  const db = requireDb()
  const [restaurantsSnap, mallsSnap, storesSnap, ordersSnap] = await Promise.all([
    getDocs(collection(db, 'restaurants')),
    getDocs(collection(db, 'malls')),
    getDocs(collection(db, 'stores')),
    getDocs(collection(db, 'orders')),
  ])

  const since = Date.now() - Number(days) * 24 * 60 * 60 * 1000
  const byPlace = {}

  ordersSnap.docs.forEach((d) => {
    const data = d.data()
    if (orderCreatedMs(data) < since) return
    const rid = data.restaurantId || 'unknown'
    if (!byPlace[rid]) {
      byPlace[rid] = { orderCount: 0, revenue: 0 }
    }
    byPlace[rid].orderCount += 1
    byPlace[rid].revenue += Number(data.total) || 0
  })

  return {
    restaurants: mapPlaceStats(restaurantsSnap, byPlace, 'مطعم'),
    malls: mapPlaceStats(mallsSnap, byPlace, 'مول'),
    stores: mapPlaceStats(storesSnap, byPlace, 'متجر'),
  }
}

export async function getRestaurantOrderStats({ days = 7 } = {}) {
  const all = await getPlaceOrderStats({ days })
  return all.restaurants
}

export async function listCustomerOrders(customerId) {
  if (!customerId) return []
  const db = requireDb()

  const mapDocs = (snap) =>
    snap.docs.map((d) => normalizeCustomerOrder({ id: d.id, ...d.data() }))

  try {
    const q = query(
      collection(db, 'orders'),
      where('customerId', '==', customerId),
      orderBy('createdAt', 'desc')
    )
    const snap = await getDocs(q)
    return mapDocs(snap)
  } catch {
    const q = query(collection(db, 'orders'), where('customerId', '==', customerId))
    const snap = await getDocs(q)
    return mapDocs(snap).sort((a, b) => orderCreatedMs(b) - orderCreatedMs(a))
  }
}

/** يحوّل items من نص أو أي شكل إلى مصفوفة للعرض والفواتير */
export function normalizeOrderItems(items) {
  if (Array.isArray(items)) return items
  if (typeof items === 'string' && items.trim()) {
    return items
      .split(/[،,]/)
      .map((name) => ({ name: name.trim(), qty: 1, price: 0 }))
      .filter((item) => item.name)
  }
  return []
}

export function normalizeCustomerOrder(order) {
  if (!order) return order
  return {
    ...order,
    items: normalizeOrderItems(order.items),
  }
}

export function formatOrderForMerchant(order) {
  const status = ORDER_STATUS_LABELS[order.status] || order.status
  return {
    id: order.id,
    status,
    rawStatus: order.status,
    total: order.total,
    customer: order.customerName,
    orderNumber: order.id.slice(-4).toUpperCase(),
    phone: order.customerPhone,
    address: order.address || '',
    notes: order.notes || '',
    paymentMethod: order.paymentMethod || 'cash',
    paymentMethodLabel:
      PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod || 'نقدًا',
    paymentNote: order.paymentNote || '',
    receiptUrl: order.receiptUrl || '',
    paymentConfirmed: Boolean(order.paymentConfirmed),
    items: (order.items || []).map((item) =>
      typeof item === 'string' ? item : `${item.name} × ${item.qty || 1}`
    ),
  }
}
