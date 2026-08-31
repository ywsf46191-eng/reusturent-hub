import { RESTAURANTS, MENU_ITEMS } from '../data/mock.js'
import {
  requireDb,
  getFunctionsApi,
  httpsCallable,
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  setDoc,
  query,
  where,
  onSnapshot,
  orderBy,
  serverTimestamp,
} from './firestore.js'
import { syncAllSubscriptions } from './subscriptions.js'

export {
  renewSubscription,
  getSubscriptionForRestaurant,
  SUBSCRIPTION_TYPE_LABELS,
} from './subscriptions.js'

export async function createManagedAccountViaFunction(payload) {
  const fn = httpsCallable(getFunctionsApi(), 'createManagedAccount')
  const result = await fn(payload)
  return result.data
}

export async function seedInitialDataViaFunction() {
  const fn = httpsCallable(getFunctionsApi(), 'seedInitialData')
  const result = await fn()
  return result.data
}

/** Seeds restaurants + menu from mock data without Cloud Functions. */
export async function seedInitialDataClient() {
  const db = requireDb()
  let restaurants = 0
  let menuItems = 0

  for (const restaurant of RESTAURANTS) {
    const { id, ...rest } = restaurant
    await setDoc(
      doc(db, 'restaurants', id),
      {
        ...rest,
        active: true,
        image: typeof rest.image === 'string' ? rest.image : rest.logoUrl || '',
        logoUrl: typeof rest.logoUrl === 'string' ? rest.logoUrl : '',
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      },
      { merge: true }
    )
    restaurants += 1
  }

  for (const item of MENU_ITEMS) {
    const { id, image, ...rest } = item
    await setDoc(
      doc(db, 'menuItems', id),
      {
        ...rest,
        image: typeof image === 'string' ? image : '',
        available: true,
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      },
      { merge: true }
    )
    menuItems += 1
  }

  return { restaurants, menuItems }
}

export async function seedInitialData() {
  try {
    return await seedInitialDataViaFunction()
  } catch {
    return seedInitialDataClient()
  }
}

export async function listUsers() {
  const db = requireDb()
  const snap = await getDocs(collection(db, 'users'))
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }))
}

export async function deleteUserDoc(uid) {
  const db = requireDb()
  await deleteDoc(doc(db, 'users', uid))
}

async function deleteWhere(colName, field, value) {
  if (!value) return
  const db = requireDb()
  const snap = await getDocs(query(collection(db, colName), where(field, '==', value)))
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)))
}

async function safeDeleteWhere(colName, field, value) {
  try {
    await deleteWhere(colName, field, value)
  } catch {
    // لا نوقف الحذف إذا فشل تنظيف مجموعة واحدة
  }
}

export async function purgeUserDataClient(
  uid,
  { email, restaurantId, mallId, storeId } = {}
) {
  const { removeAccountEmail, removeAccountEmailsForUid } = await import('./accountEmails.js')
  if (email) await removeAccountEmail(email).catch(() => {})
  await removeAccountEmailsForUid(uid).catch(() => {})
  await safeDeleteWhere('orders', 'customerId', uid)
  await safeDeleteWhere('notifications', 'userId', uid)
  await safeDeleteWhere('reviews', 'customerId', uid)
  await safeDeleteWhere('subscriptions', 'userId', uid)

  if (restaurantId) {
    await safeDeleteWhere('orders', 'restaurantId', restaurantId)
    await safeDeleteWhere('reviews', 'restaurantId', restaurantId)
    await safeDeleteWhere('menuItems', 'restaurantId', restaurantId)
    await safeDeleteWhere('menuCategories', 'restaurantId', restaurantId)
    await safeDeleteWhere('subscriptions', 'restaurantId', restaurantId)
    const { deleteRestaurant } = await import('./restaurants.js')
    await deleteRestaurant(restaurantId).catch(() => {})
  }
  if (mallId) {
    await safeDeleteWhere('orders', 'restaurantId', mallId)
    await safeDeleteWhere('mallItems', 'mallId', mallId)
    await safeDeleteWhere('menuItems', 'restaurantId', mallId)
    await safeDeleteWhere('menuCategories', 'restaurantId', mallId)
    const { deleteMall } = await import('./malls.js')
    await deleteMall(mallId).catch(() => {})
  }
  if (storeId) {
    await safeDeleteWhere('orders', 'restaurantId', storeId)
    await safeDeleteWhere('storeItems', 'storeId', storeId)
    await safeDeleteWhere('menuItems', 'restaurantId', storeId)
    await safeDeleteWhere('menuCategories', 'restaurantId', storeId)
    const { deleteStore } = await import('./stores.js')
    await deleteStore(storeId).catch(() => {})
  }

  const db = requireDb()
  if (!restaurantId || !mallId || !storeId) {
    const [ownedRestaurants, ownedMalls, ownedStores] = await Promise.all([
      getDocs(query(collection(db, 'restaurants'), where('ownerId', '==', uid))).catch(() => null),
      getDocs(query(collection(db, 'malls'), where('ownerId', '==', uid))).catch(() => null),
      getDocs(query(collection(db, 'stores'), where('ownerId', '==', uid))).catch(() => null),
    ])
    const { deleteRestaurant } = await import('./restaurants.js')
    const { deleteMall } = await import('./malls.js')
    const { deleteStore } = await import('./stores.js')
    await Promise.all([
      ...(ownedRestaurants?.docs || []).map((d) => deleteRestaurant(d.id).catch(() => {})),
      ...(ownedMalls?.docs || []).map((d) => deleteMall(d.id).catch(() => {})),
      ...(ownedStores?.docs || []).map((d) => deleteStore(d.id).catch(() => {})),
    ])
  }

  await deleteDoc(doc(db, 'wallets', uid)).catch(() => {})
  await deleteUserDoc(uid)
}

export async function updateUserDoc(uid, patch) {
  const db = requireDb()
  await updateDoc(doc(db, 'users', uid), {
    ...patch,
    updatedAt: new Date().toISOString(),
  })
}

function isCallableUnavailable(err) {
  const code = String(err?.code || '')
  const msg = String(err?.message || '')
  return (
    code.includes('not-found') ||
    code.includes('unavailable') ||
    code.includes('internal') ||
    msg.includes('CORS') ||
    msg.includes('Failed to fetch') ||
    msg.includes('Access-Control-Allow-Origin')
  )
}

export async function deleteManagedAccountViaFunction(uid, email = '') {
  const fn = httpsCallable(getFunctionsApi(), 'deleteManagedAccount')
  const result = await fn({ uid: uid || '', email: String(email || '').trim().toLowerCase() })
  return result.data
}

export async function deleteManagedAccountFully(uid, extra = {}) {
  const email = String(extra.email || '').trim().toLowerCase()
  try {
    return await deleteManagedAccountViaFunction(uid, email)
  } catch (err) {
    await purgeUserDataClient(uid, {
      email,
      restaurantId: extra.restaurantId,
      mallId: extra.mallId,
      storeId: extra.storeId,
    }).catch(() => {})
    const detail = String(err?.message || err?.code || '')
    throw new Error(
      detail.includes('لا يمكن حذف حسابك')
        ? detail
        : 'تم حذف بيانات الحساب من الموقع، لكن تعذر حذفه من Firebase Authentication. أعد المحاولة بعد قليل حتى يمكن استخدام نفس الإيميل.'
    )
  }
}

export { isCallableUnavailable }

export function subscribeReviews(restaurantId, callback) {
  const db = requireDb()
  const q = query(
    collection(db, 'reviews'),
    where('restaurantId', '==', restaurantId),
    orderBy('createdAt', 'desc')
  )
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    () => callback([])
  )
}

export async function listReviews(restaurantId) {
  const db = requireDb()
  const q = query(
    collection(db, 'reviews'),
    where('restaurantId', '==', restaurantId)
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export function subscribeNotifications(userId, callback) {
  const db = requireDb()
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  )
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    () => callback([])
  )
}

export async function markNotificationsRead(items) {
  const db = requireDb()
  const unread = (items || []).filter((n) => n.id && n.unread)
  await Promise.all(
    unread.map((n) => updateDoc(doc(db, 'notifications', n.id), { unread: false }))
  )
}

export async function createSupportTicket({ userId, subject, body, email, name }) {
  const db = requireDb()
  await addDoc(collection(db, 'supportTickets'), {
    userId,
    subject,
    body,
    email: email || '',
    name: name || '',
    status: 'open',
    createdAt: serverTimestamp(),
  })
}

export async function listSubscriptions() {
  return syncAllSubscriptions()
}

async function resolveSubscriptionOwnerUserId(subscription) {
  const db = requireDb()

  if (subscription.userId) return subscription.userId

  if (subscription.restaurantId) {
    const restaurantSnap = await getDoc(doc(db, 'restaurants', subscription.restaurantId))
    if (restaurantSnap.exists() && restaurantSnap.data().ownerId) {
      return restaurantSnap.data().ownerId
    }

    const owners = await getDocs(
      query(
        collection(db, 'users'),
        where('restaurantId', '==', subscription.restaurantId)
      )
    )
    if (!owners.empty) return owners.docs[0].id
  }

  if (subscription.mallId || subscription.storeId) {
    return subscription.userId || null
  }

  return null
}

export async function sendSubscriptionReminder(subscription) {
  const db = requireDb()
  const userId = await resolveSubscriptionOwnerUserId(subscription)
  if (!userId) {
    throw new Error('تعذر إيجاد صاحب الاشتراك لإرسال التذكير')
  }

  const endsLabel = subscription.endsAt
    ? new Date(subscription.endsAt).toLocaleDateString('ar')
    : subscription.renew || 'قريباً'

  await addDoc(collection(db, 'notifications'), {
    userId,
    title: 'تذكير بتجديد الاشتراك',
    body: `اشتراك ${subscription.name || 'منشأتك'} يحتاج تجديداً. تاريخ التجديد: ${endsLabel}`,
    type: 'subscription',
    unread: true,
    subscriptionId: subscription.id || null,
    createdAt: serverTimestamp(),
  })

  return { userId }
}

export async function listWallets() {
  const db = requireDb()
  const [walletSnap, userSnap] = await Promise.all([
    getDocs(collection(db, 'wallets')),
    getDocs(collection(db, 'users')),
  ])
  const usersById = Object.fromEntries(
    userSnap.docs.map((d) => [d.id, { uid: d.id, ...d.data() }])
  )
  return walletSnap.docs.map((d) => {
    const data = d.data()
    const uid = data.userId || d.id
    const user = usersById[uid]
    return {
      id: d.id,
      ...data,
      userId: uid,
      userName: user?.businessName || user?.name || '—',
      userEmail: user?.email || '—',
      role: user?.role || '—',
    }
  })
}

export async function listSupportTickets() {
  const db = requireDb()
  const snap = await getDocs(collection(db, 'supportTickets'))
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
  rows.sort((a, b) => {
    const ta = a.createdAt?.toMillis?.() || new Date(a.createdAt || 0).getTime() || 0
    const tb = b.createdAt?.toMillis?.() || new Date(b.createdAt || 0).getTime() || 0
    return tb - ta
  })
  return rows
}
