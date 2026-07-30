import {
  requireDb,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from './firestore.js'

export async function listMalls() {
  const db = requireDb()
  const snap = await getDocs(collection(db, 'malls'))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function getMall(id) {
  const db = requireDb()
  const snap = await getDoc(doc(db, 'malls', id))
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() }
}

export async function listMallItems(mallId) {
  const db = requireDb()
  const q = query(collection(db, 'mallItems'), where('mallId', '==', mallId))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}
