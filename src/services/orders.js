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
  new: '?????',
  preparing: '??? ???????',
  ready: '???? ???????',
  delivering: '??? ???????',
  delivered: '??????',
  rejected: '?????',
  canceled: '????',
  cash: '?????',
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
    total: Number(total),
    address: address || '',
    status: ORDER_STATUS.new,
    paymentMethod: 'cash',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return { id: docRef.id }
}

export async function updateOrderStatus(orderId, status) {
  const db = requireDb()
  await updateDoc(doc(db, 'orders', orderId), {
    status,
    updatedAt: serverTimestamp(),
  })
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
    items: (order.items || []).map((item) =>
      typeof item === 'string' ? item : `${item.name} � ${item.qty || 1}`
    ),
  }
}
