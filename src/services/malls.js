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

export async function getMallByOwner(ownerId) {
  if (!ownerId) return null
  const db = requireDb()
  const snap = await getDocs(query(collection(db, 'malls'), where('ownerId', '==', ownerId)))
  if (snap.empty) return null
  const first = snap.docs[0]
  return { id: first.id, ...first.data() }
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

function mergePlaceItems(primary, secondary) {
  const seen = new Set()
  return [...primary, ...secondary].filter((item) => {
    if (seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
}

export async function listMallItems(mallId) {
  if (!mallId) return []
  const db = requireDb()
  const [mallSnap, menuSnap] = await Promise.all([
    getDocs(query(collection(db, 'mallItems'), where('mallId', '==', mallId))),
    getDocs(query(collection(db, 'menuItems'), where('restaurantId', '==', mallId))),
  ])
  const fromMall = mallSnap.docs.map((d) => ({ id: d.id, ...d.data(), mallId }))
  const fromMenu = menuSnap.docs.map((d) => ({ id: d.id, ...d.data(), mallId: d.data().mallId || mallId }))
  return mergePlaceItems(fromMall, fromMenu)
}

export function subscribeMallItems(mallId, callback) {
  if (!mallId) {
    callback([])
    return () => {}
  }

  let db
  try {
    db = requireDb()
  } catch {
    callback([])
    return () => {}
  }

  let mallRows = []
  let menuRows = []
  const emit = () => callback(mergePlaceItems(mallRows, menuRows))

  const unsubMall = onSnapshot(
    query(collection(db, 'mallItems'), where('mallId', '==', mallId)),
    (snap) => {
      mallRows = snap.docs.map((d) => ({ id: d.id, ...d.data(), mallId }))
      emit()
    },
    () => {
      mallRows = []
      emit()
    }
  )
  const unsubMenu = onSnapshot(
    query(collection(db, 'menuItems'), where('restaurantId', '==', mallId)),
    (snap) => {
      menuRows = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        mallId: d.data().mallId || mallId,
      }))
      emit()
    },
    () => {
      menuRows = []
      emit()
    }
  )

  return () => {
    unsubMall()
    unsubMenu()
  }
}
