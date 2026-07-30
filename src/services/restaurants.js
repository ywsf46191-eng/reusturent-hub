import {
  requireDb,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from './firestore.js'

export async function listRestaurants() {
  const db = requireDb()
  const snap = await getDocs(collection(db, 'restaurants'))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function getRestaurant(id) {
  const db = requireDb()
  const snap = await getDoc(doc(db, 'restaurants', id))
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() }
}

export async function getRestaurantByOwner(ownerId) {
  const db = requireDb()
  const q = query(collection(db, 'restaurants'), where('ownerId', '==', ownerId))
  const snap = await getDocs(q)
  if (snap.empty) return null
  const first = snap.docs[0]
  return { id: first.id, ...first.data() }
}
