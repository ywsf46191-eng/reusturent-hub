import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'
import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { onDocumentCreated } from 'firebase-functions/v2/firestore'

initializeApp()

const db = getFirestore()
const auth = getAuth()

async function assertAdmin(request) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'يجب تسجيل الدخول')
  }
  if (request.auth.uid === 'ndUMQC6q5DMiNtL0QPz2TA5iRmu2') return
  const userSnap = await db.collection('users').doc(request.auth.uid).get()
  if (!userSnap.exists || userSnap.data().role !== 'admin') {
    throw new HttpsError('permission-denied', 'صلاحيات المدير مطلوبة')
  }
}

export const createManagedAccount = onCall(async (request) => {
  await assertAdmin(request)

  const { name, email, password, phone, role, businessName = '' } = request.data || {}

  if (!name || !email || !password || !phone || !role) {
    throw new HttpsError('invalid-argument', '?????? ?????? ??? ??????')
  }

  if (role !== 'restaurant' && role !== 'delivery') {
    throw new HttpsError('invalid-argument', '????? ??? ?????')
  }

  const userRecord = await auth.createUser({
    email: String(email).trim().toLowerCase(),
    password: String(password),
    displayName: name,
    phoneNumber: phone.startsWith('+') ? phone : undefined,
  })

  const profile = {
    name,
    email: String(email).trim().toLowerCase(),
    phone,
    role,
    businessName,
    region: '',
    subRegion: '',
    address: '',
    createdAt: new Date().toISOString(),
    createdByAdmin: true,
    mustChangePassword: true,
    status: 'active',
  }

  if (role === 'restaurant') {
    const restaurantRef = db.collection('restaurants').doc()
    await restaurantRef.set({
      name: businessName || name,
      ownerId: userRecord.uid,
      category: '??????',
      categoryId: 'grills',
      rating: 5,
      time: '30-45 ?????',
      fee: 10,
      minOrder: 50,
      badge: null,
      image: '',
      active: true,
      createdAt: FieldValue.serverTimestamp(),
    })
    profile.restaurantId = restaurantRef.id

    await db.collection('subscriptions').add({
      restaurantId: restaurantRef.id,
      name: businessName || name,
      type: 'restaurant',
      renew: '????',
      status: 'active',
      endsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: FieldValue.serverTimestamp(),
    })
  }

  await db.collection('users').doc(userRecord.uid).set(profile)

  await db.collection('wallets').doc(userRecord.uid).set({
    userId: userRecord.uid,
    balance: 0,
    currency: 'ILS',
    updatedAt: FieldValue.serverTimestamp(),
  })

  return {
    uid: userRecord.uid,
    email: profile.email,
    role,
    restaurantId: profile.restaurantId || null,
  }
})

export const seedInitialData = onCall(async (request) => {
  await assertAdmin(request)

  const restaurants = [
    {
      id: 'r1',
      name: '???? ??????',
      category: '??????',
      categoryId: 'grills',
      rating: 4.8,
      time: '30-45 ?????',
      fee: 10,
      minOrder: 50,
      badge: '??? 20%',
      image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80',
    },
    {
      id: 'r2',
      name: '???? ?????',
      category: '????',
      categoryId: 'burger',
      rating: 4.6,
      time: '25-40 ?????',
      fee: 8,
      minOrder: 40,
      badge: null,
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&q=80',
    },
  ]

  const batch = db.batch()
  for (const restaurant of restaurants) {
    batch.set(db.collection('restaurants').doc(restaurant.id), {
      ...restaurant,
      active: true,
      createdAt: FieldValue.serverTimestamp(),
    })
  }

  const menuItems = [
    { id: 'm1', restaurantId: 'r1', categoryId: 'grills', name: '???? ???? ????', description: '???? ???? ???? ?? ????? ??????? ?????', price: 85, available: true },
    { id: 'm2', restaurantId: 'r1', categoryId: 'grills', name: '???? ????', description: '?????? ???? ??? ????? ?? ???? ?????', price: 95, available: true },
    { id: 'm3', restaurantId: 'r1', categoryId: 'drinks', name: '???? ????? ????????', description: '???? ???? ????', price: 12, available: true },
  ]

  for (const item of menuItems) {
    batch.set(db.collection('menuItems').doc(item.id), {
      ...item,
      image: item.image || '',
      createdAt: FieldValue.serverTimestamp(),
    })
  }

  await batch.commit()
  return { restaurants: restaurants.length, menuItems: menuItems.length }
})

export const deleteManagedAccount = onCall(async (request) => {
  await assertAdmin(request)
  const uid = String(request.data?.uid || '')
  if (!uid) throw new HttpsError('invalid-argument', 'معرف المستخدم مطلوب')
  if (uid === request.auth.uid) {
    throw new HttpsError('failed-precondition', 'لا يمكن حذف حسابك الحالي')
  }

  const userRef = db.collection('users').doc(uid)
  const userSnap = await userRef.get()
  if (userSnap.exists) {
    const data = userSnap.data()
    if (data.restaurantId) {
      await db.collection('restaurants').doc(data.restaurantId).delete().catch(() => {})
    }
    await userRef.delete()
  }

  try {
    await auth.deleteUser(uid)
  } catch {
    // Auth user may already be gone
  }

  return { ok: true, uid }
})

export const onOrderCreated = onDocumentCreated('orders/{orderId}', async (event) => {
  const order = event.data?.data()
  if (!order) return

  await db.collection('notifications').add({
    userId: order.restaurantOwnerId || order.restaurantId,
    title: '??? ????',
    body: `??? ???? ????? ${order.total} ????`,
    type: 'delivery',
    unread: true,
    orderId: event.params.orderId,
    createdAt: FieldValue.serverTimestamp(),
  })
})
