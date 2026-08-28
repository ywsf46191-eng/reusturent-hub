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

export async function deleteManagedAccountViaFunction(uid) {
  const fn = httpsCallable(getFunctionsApi(), 'deleteManagedAccount')
  const result = await fn({ uid })
  return result.data
}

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

export async function listSubscriptions() {
  const db = requireDb()
  const snap = await getDocs(collection(db, 'subscriptions'))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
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

export async function renewSubscription(subscriptionId, { days = 30 } = {}) {
  const db = requireDb()
  const endsAt = new Date(Date.now() + Number(days) * 24 * 60 * 60 * 1000)
  const renewLabel = endsAt.toLocaleDateString('ar', {
    day: 'numeric',
    month: 'long',
  })

  await updateDoc(doc(db, 'subscriptions', subscriptionId), {
    status: 'active',
    endsAt: endsAt.toISOString(),
    renew: renewLabel,
    renewedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  return { endsAt: endsAt.toISOString(), renew: renewLabel }
}

export async function getSubscriptionForRestaurant(restaurantId) {
  const db = requireDb()
  const q = query(
    collection(db, 'subscriptions'),
    where('restaurantId', '==', restaurantId)
  )
  const snap = await getDocs(q)
  if (snap.empty) return null
  const d = snap.docs[0]
  return { id: d.id, ...d.data() }
}
