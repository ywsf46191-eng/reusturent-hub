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

const callableOptions = { cors: true }

async function deleteAuthUsers({ uid, email }) {
  const ids = new Set()
  if (uid) ids.add(String(uid))
  const normalizedEmail = String(email || '').trim().toLowerCase()
  if (normalizedEmail) {
    try {
      const rec = await auth.getUserByEmail(normalizedEmail)
      ids.add(rec.uid)
    } catch (err) {
      if (err.code !== 'auth/user-not-found' && err.code !== 'user-not-found') throw err
    }
  }
  for (const id of ids) {
    try {
      await auth.deleteUser(id)
    } catch (err) {
      if (err.code !== 'auth/user-not-found' && err.code !== 'user-not-found') throw err
    }
  }
}

async function createAuthUser({ email, password, displayName, phoneNumber }) {
  try {
    return await auth.createUser({ email, password, displayName, phoneNumber })
  } catch (err) {
    if (err.code !== 'auth/email-already-exists' && err.code !== 'email-already-exists') throw err
    const existing = await auth.getUserByEmail(email)
    const userSnap = await db.collection('users').doc(existing.uid).get()
    if (userSnap.exists) {
      throw new HttpsError('already-exists', 'هذا الإيميل مستخدم مسبقاً')
    }
    await auth.deleteUser(existing.uid)
    return auth.createUser({ email, password, displayName, phoneNumber })
  }
}

export const createManagedAccount = onCall(callableOptions, async (request) => {
  await assertAdmin(request)

  const { name, email, password, phone, role, businessName = '', placePatch = {} } = request.data || {}

  if (!name || !email || !password || !phone || !role) {
    throw new HttpsError('invalid-argument', 'جميع الحقول مطلوبة')
  }

  if (!['restaurant', 'delivery', 'mall', 'store'].includes(role)) {
    throw new HttpsError('invalid-argument', 'الدور غير صالح')
  }

  const normalizedEmail = String(email).trim().toLowerCase()
  const userRecord = await createAuthUser({
    email: normalizedEmail,
    password: String(password),
    displayName: name,
    phoneNumber: phone.startsWith('+') ? phone : undefined,
  })

  const profile = {
    name,
    email: normalizedEmail,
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

  if (role === 'restaurant' || role === 'mall' || role === 'store') {
    const collectionName = role === 'restaurant' ? 'restaurants' : role === 'mall' ? 'malls' : 'stores'
    const placeRef = db.collection(collectionName).doc()
    await placeRef.set({
      name: businessName || name,
      ownerId: userRecord.uid,
      category: placePatch.category || (role === 'mall' ? 'مول تجاري' : role === 'store' ? 'متجر' : 'متنوع'),
      categoryId: placePatch.categoryId || 'mixed',
      cuisineType: role === 'restaurant' ? 'mixed' : undefined,
      rating: placePatch.rating ?? 4.5,
      time: placePatch.time || '30-45 دقيقة',
      fee: placePatch.fee ?? 10,
      minOrder: placePatch.minOrder ?? 50,
      badge: role === 'restaurant' ? null : undefined,
      image: placePatch.image || '',
      logoUrl: placePatch.logoUrl || '',
      active: true,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    profile.restaurantId = placeRef.id
    if (role === 'mall') profile.mallId = placeRef.id
    if (role === 'store') profile.storeId = placeRef.id

    await db.collection('subscriptions').add({
      restaurantId: role === 'restaurant' ? placeRef.id : null,
      mallId: role === 'mall' ? placeRef.id : null,
      storeId: role === 'store' ? placeRef.id : null,
      userId: userRecord.uid,
      name: businessName || name,
      type: role,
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
    mallId: profile.mallId || null,
    storeId: profile.storeId || null,
  }
})

export const seedInitialData = onCall(callableOptions, async (request) => {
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

export const deleteManagedAccount = onCall(callableOptions, async (request) => {
  await assertAdmin(request)
  let uid = String(request.data?.uid || '')
  const requestedEmail = String(request.data?.email || '').trim().toLowerCase()
  if (!uid && !requestedEmail) {
    throw new HttpsError('invalid-argument', 'معرف المستخدم أو الإيميل مطلوب')
  }
  if (uid && uid === request.auth.uid) {
    throw new HttpsError('failed-precondition', 'لا يمكن حذف حسابك الحالي')
  }

  if (!uid && requestedEmail) {
    try {
      uid = (await auth.getUserByEmail(requestedEmail)).uid
    } catch {
      const emailDoc = await db.collection('accountEmails').doc(requestedEmail).get()
      uid = String(emailDoc.data()?.uid || '')
    }
  }

  let data = {}
  if (uid) {
    const userSnap = await db.collection('users').doc(uid).get()
    if (userSnap.exists) data = userSnap.data() || {}
  }

  let email = String(data.email || requestedEmail || '').trim().toLowerCase()
  if (!email && uid) {
    try {
      email = String((await auth.getUser(uid)).email || '').trim().toLowerCase()
    } catch {
      /* Auth user may already be gone */
    }
  }

  let restaurantId = data.restaurantId || ''
  let mallId = data.mallId || ''
  let storeId = data.storeId || ''
  if (uid && !restaurantId) {
    const owned = await db.collection('restaurants').where('ownerId', '==', uid).get()
    if (!owned.empty) restaurantId = owned.docs[0].id
  }
  if (uid && !mallId) {
    const owned = await db.collection('malls').where('ownerId', '==', uid).get()
    if (!owned.empty) mallId = owned.docs[0].id
  }
  if (uid && !storeId) {
    const owned = await db.collection('stores').where('ownerId', '==', uid).get()
    if (!owned.empty) storeId = owned.docs[0].id
  }

  const placeIds = [...new Set([restaurantId, mallId, storeId].filter(Boolean))]
  for (const placeId of placeIds) {
    await deleteByField('subscriptions', 'restaurantId', placeId)
    await deleteByField('subscriptions', 'mallId', placeId)
    await deleteByField('subscriptions', 'storeId', placeId)
    await deleteByField('menuItems', 'restaurantId', placeId)
    await deleteByField('menuCategories', 'restaurantId', placeId)
    await deleteByField('mallItems', 'mallId', placeId)
    await deleteByField('storeItems', 'storeId', placeId)
    await deleteByField('orders', 'restaurantId', placeId)
    await deleteByField('reviews', 'restaurantId', placeId)
    await db.collection('restaurants').doc(placeId).delete().catch(() => {})
    await db.collection('malls').doc(placeId).delete().catch(() => {})
    await db.collection('stores').doc(placeId).delete().catch(() => {})
  }

  if (uid) {
    await deleteByField('orders', 'customerId', uid)
    await deleteByField('reviews', 'customerId', uid)
    await deleteByField('notifications', 'userId', uid)
    await deleteByField('subscriptions', 'userId', uid)
    await deleteByField('accountEmails', 'uid', uid)
    await db.collection('wallets').doc(uid).delete().catch(() => {})
    await db.collection('users').doc(uid).delete().catch(() => {})
  }
  if (email) {
    await db.collection('accountEmails').doc(email).delete().catch(() => {})
  }

  await deleteAuthUsers({ uid, email })

  return { ok: true, uid, email }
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
