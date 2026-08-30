import {
  requireDb,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
} from './firestore.js'
import { ensureSubscriptionForPlace, deleteSubscriptionsForPlace } from './subscriptions.js'

export async function listStores() {
  const db = requireDb()
  const snap = await getDocs(collection(db, 'stores'))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export function subscribeStores(callback) {
  let db
  try {
    db = requireDb()
  } catch {
    callback([])
    return () => {}
  }
  return onSnapshot(
    collection(db, 'stores'),
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    () => callback([])
  )
}

export async function getStore(id) {
  const db = requireDb()
  const snap = await getDoc(doc(db, 'stores', id))
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() }
}

export async function createStore(payload) {
  const db = requireDb()
  const ref = await addDoc(collection(db, 'stores'), {
    ...payload,
    category: payload.category || 'متجر',
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  await ensureSubscriptionForPlace({
    type: 'store',
    name: payload.name,
    storeId: ref.id,
  })
  return { id: ref.id }
}

export async function updateStore(storeId, patch) {
  const db = requireDb()
  await updateDoc(doc(db, 'stores', storeId), {
    ...patch,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteStore(storeId) {
  const db = requireDb()
  await deleteSubscriptionsForPlace({ storeId })
  const items = await getDocs(query(collection(db, 'storeItems'), where('storeId', '==', storeId)))
  await Promise.all(items.docs.map((d) => deleteDoc(d.ref)))
  await deleteDoc(doc(db, 'stores', storeId))
}

export async function listStoreItems(storeId) {
  const db = requireDb()
  const q = query(collection(db, 'storeItems'), where('storeId', '==', storeId))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}
