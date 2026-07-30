import {
  requireDb,
  getFunctionsApi,
  httpsCallable,
  collection,
  getDocs,
  query,
  where,
  onSnapshot,
  orderBy,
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
