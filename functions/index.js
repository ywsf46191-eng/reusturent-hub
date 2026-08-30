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
  const adminEmails = ['superadmin@gmail.com', 'ywsf46191@gmail.com']
  const email = String(request.auth.token?.email || '').trim().toLowerCase()
  if (request.auth.uid === 'jJj6guIVEGWOu5P1yl3gedZv67v1') return
  if (adminEmails.includes(email)) return
  const userSnap = await db.collection('users').doc(request.auth.uid).get()
  if (!userSnap.exists || userSnap.data().role !== 'admin') {
    throw new HttpsError('permission-denied', 'صلاحيات المدير مطلوبة')
  }
}

export const createManagedAccount = onCall(async (request) => {
  await assertAdmin(request)

  const { name, email, password, phone, role, businessName = '' } = request.data || {}

  if (!name || !email || !password || !phone || !role) {
    throw new HttpsError('invalid-argument', 'جميع الحقول مطلوبة')
  }

  if (role !== 'restaurant' && role !== 'delivery') {
    throw new HttpsError('invalid-argument', 'الدور غير صالح')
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
      category: 'متنوع',
      categoryId: 'mixed',
      rating: 5,
      time: '30-45 دقيقة',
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
      renew: 'بعد شهر',
      status: 'active',
      endsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: FieldValue.serverTimestamp(),
    })
  }

  await db.collection('users').doc(userRecord.uid).set(profile)

  const emailKey = String(profile.email || '').trim().toLowerCase()
  if (emailKey) {
    await db.collection('accountEmails').doc(emailKey).set({
      uid: userRecord.uid,
      email: emailKey,
      updatedAt: new Date().toISOString(),
    })
  }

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

async function deleteByField(col, field, value) {
  const snap = await db.collection(col).where(field, '==', value).get()
  await Promise.all(snap.docs.map((d) => d.ref.delete()))
}

export const deleteManagedAccount = onCall(async (request) => {
  await assertAdmin(request)
  const uid = String(request.data?.uid || '')
  if (!uid) throw new HttpsError('invalid-argument', 'معرف المستخدم مطلوب')
  if (uid === request.auth.uid) {
    throw new HttpsError('failed-precondition', 'لا يمكن حذف حسابك الحالي')
  }

  const userRef = db.collection('users').doc(uid)
  const userSnap = await userRef.get()
  const data = userSnap.exists ? userSnap.data() : {}

  let email = String(data.email || '').trim().toLowerCase()
  if (!email) {
    try {
      const rec = await auth.getUser(uid)
      email = String(rec.email || '').trim().toLowerCase()
    } catch {
      /* Auth user may already be gone */
    }
  }

  let restaurantId = data.restaurantId || ''
  if (!restaurantId) {
    const owned = await db.collection('restaurants').where('ownerId', '==', uid).get()
    if (!owned.empty) restaurantId = owned.docs[0].id
  }

  if (restaurantId) {
    await deleteByField('subscriptions', 'restaurantId', restaurantId)
    await deleteByField('menuItems', 'restaurantId', restaurantId)
    await deleteByField('menuCategories', 'restaurantId', restaurantId)
    await deleteByField('orders', 'restaurantId', restaurantId)
    await deleteByField('reviews', 'restaurantId', restaurantId)
    await db.collection('restaurants').doc(restaurantId).delete().catch(() => {})
  }

  await deleteByField('orders', 'customerId', uid)
  await deleteByField('reviews', 'customerId', uid)
  await deleteByField('notifications', 'userId', uid)

  if (email) {
    await db.collection('accountEmails').doc(email).delete().catch(() => {})
  }
  await deleteByField('accountEmails', 'uid', uid)
  await db.collection('wallets').doc(uid).delete().catch(() => {})
  await userRef.delete().catch(() => {})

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

  let ownerId = order.restaurantOwnerId || ''
  if (!ownerId && order.restaurantId) {
    const restaurantSnap = await db.collection('restaurants').doc(order.restaurantId).get()
    if (restaurantSnap.exists) ownerId = restaurantSnap.data().ownerId || ''
    if (!ownerId) {
      const mallSnap = await db.collection('malls').doc(order.restaurantId).get()
      if (mallSnap.exists) ownerId = mallSnap.data().ownerId || ''
    }
    if (!ownerId) {
      const storeSnap = await db.collection('stores').doc(order.restaurantId).get()
      if (storeSnap.exists) ownerId = storeSnap.data().ownerId || ''
    }
  }
  if (!ownerId) return

  await db.collection('notifications').add({
    userId: ownerId,
    title: 'طلب جديد',
    body: `طلب جديد بقيمة ${order.total} شيكل`,
    type: 'order',
    unread: true,
    orderId: event.params.orderId,
    restaurantId: order.restaurantId || null,
    createdAt: FieldValue.serverTimestamp(),
  })
})
