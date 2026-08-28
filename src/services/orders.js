import {
  requireDb,
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from './firestore.js'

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
  const db = requireDb()
  const q = query(
    collection(db, 'orders'),
    where('restaurantId', '==', restaurantId),
    orderBy('createdAt', 'desc')
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function createOrder({
  customerId,
  customer,
  restaurantId,
  restaurantName,
  items,
  subtotal,
  deliveryFee = 0,
  discount = 0,
  discountCode = '',
  total,
  address,
  notes = '',
  paymentMethod = 'transfer',
  paymentNote = '',
  receiptUrl = '',
}) {
  const db = requireDb()
  const docRef = await addDoc(collection(db, 'orders'), {
    customerId,
    customerName: customer?.name || customer,
    customerPhone: customer?.phone || '',
    restaurantId,
    restaurantName,
    items,
    subtotal: Number(subtotal ?? total),
    deliveryFee: Number(deliveryFee) || 0,
    discount: Number(discount) || 0,
    discountCode: discountCode || '',
    notes: notes || '',
    paymentMethod: paymentMethod || 'transfer',
    paymentNote: paymentNote || '',
    receiptUrl: receiptUrl || '',
    paymentConfirmed: false,
    total: Number(total),
    address: address || '',
    status: ORDER_STATUS.new,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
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

function orderCreatedMs(order) {
  if (!order?.createdAt) return 0
  if (typeof order.createdAt.toMillis === 'function') return order.createdAt.toMillis()
  if (typeof order.createdAt === 'number') return order.createdAt
  const parsed = Date.parse(order.createdAt)
  return Number.isNaN(parsed) ? 0 : parsed
}

/** إحصائيات طلبات كل مطعم خلال مدة معيّنة (للمدير فقط — بدون تفاصيل الطلبات) */
export async function getRestaurantOrderStats({ days = 7 } = {}) {
  const db = requireDb()
  const [restaurantsSnap, ordersSnap] = await Promise.all([
    getDocs(collection(db, 'restaurants')),
    getDocs(collection(db, 'orders')),
  ])

  const since = Date.now() - Number(days) * 24 * 60 * 60 * 1000
  const byRestaurant = {}

  ordersSnap.docs.forEach((d) => {
    const data = d.data()
    if (orderCreatedMs(data) < since) return
    const rid = data.restaurantId || 'unknown'
    if (!byRestaurant[rid]) {
      byRestaurant[rid] = { orderCount: 0, revenue: 0 }
    }
    byRestaurant[rid].orderCount += 1
    byRestaurant[rid].revenue += Number(data.total) || 0
  })

  return restaurantsSnap.docs
    .map((d) => {
      const data = d.data()
      const stats = byRestaurant[d.id] || { orderCount: 0, revenue: 0 }
      return {
        id: d.id,
        name: data.name || 'مطعم',
        orderCount: stats.orderCount,
        revenue: stats.revenue,
      }
    })
    .sort((a, b) => b.orderCount - a.orderCount)
}

export async function listCustomerOrders(customerId) {
  const db = requireDb()
  const q = query(
    collection(db, 'orders'),
    where('customerId', '==', customerId),
    orderBy('createdAt', 'desc')
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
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
