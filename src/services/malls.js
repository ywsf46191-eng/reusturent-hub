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

export async function listMalls() {
  const db = requireDb()
  const snap = await getDocs(collection(db, 'malls'))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export function subscribeMalls(callback) {
  let db
  try {
    db = requireDb()
  } catch {
    callback([])
    return () => {}
  }
  return onSnapshot(
    collection(db, 'malls'),
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    () => callback([])
  )
}

export async function getMall(id) {
  const db = requireDb()
  const snap = await getDoc(doc(db, 'malls', id))
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() }
}

export async function createMall(payload) {
  const db = requireDb()
  const ref = await addDoc(collection(db, 'malls'), {
    ...payload,
    category: payload.category || 'مول تجاري',
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  await ensureSubscriptionForPlace({
    type: 'mall',
    name: payload.name,
    mallId: ref.id,
  })
  return { id: ref.id }
}

export async function updateMall(mallId, patch) {
  const db = requireDb()
  await updateDoc(doc(db, 'malls', mallId), {
    ...patch,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteMall(mallId) {
  const db = requireDb()
  await deleteSubscriptionsForPlace({ mallId })
  const items = await getDocs(query(collection(db, 'mallItems'), where('mallId', '==', mallId)))
  await Promise.all(items.docs.map((d) => deleteDoc(d.ref)))
  await deleteDoc(doc(db, 'malls', mallId))
}

export async function listMallItems(mallId) {
  const db = requireDb()
  const q = query(collection(db, 'mallItems'), where('mallId', '==', mallId))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}
