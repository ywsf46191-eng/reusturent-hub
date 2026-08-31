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

export async function getStoreByOwner(ownerId) {
  if (!ownerId) return null
  const db = requireDb()
  const snap = await getDocs(query(collection(db, 'stores'), where('ownerId', '==', ownerId)))
  if (snap.empty) return null
  const first = snap.docs[0]
  return { id: first.id, ...first.data() }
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

function mergePlaceItems(primary, secondary) {
  const seen = new Set()
  return [...primary, ...secondary].filter((item) => {
    if (seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
}

export async function listStoreItems(storeId) {
  if (!storeId) return []
  const db = requireDb()
  const [storeSnap, menuSnap] = await Promise.all([
    getDocs(query(collection(db, 'storeItems'), where('storeId', '==', storeId))),
    getDocs(query(collection(db, 'menuItems'), where('restaurantId', '==', storeId))),
  ])
  const fromStore = storeSnap.docs.map((d) => ({ id: d.id, ...d.data(), storeId }))
  const fromMenu = menuSnap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    storeId: d.data().storeId || storeId,
  }))
  return mergePlaceItems(fromStore, fromMenu)
}

export function subscribeStoreItems(storeId, callback) {
  if (!storeId) {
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

  let storeRows = []
  let menuRows = []
  const emit = () => callback(mergePlaceItems(storeRows, menuRows))

  const unsubStore = onSnapshot(
    query(collection(db, 'storeItems'), where('storeId', '==', storeId)),
    (snap) => {
      storeRows = snap.docs.map((d) => ({ id: d.id, ...d.data(), storeId }))
      emit()
    },
    () => {
      storeRows = []
      emit()
    }
  )
  const unsubMenu = onSnapshot(
    query(collection(db, 'menuItems'), where('restaurantId', '==', storeId)),
    (snap) => {
      menuRows = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        storeId: d.data().storeId || storeId,
      }))
      emit()
    },
    () => {
      menuRows = []
      emit()
    }
  )

  return () => {
    unsubStore()
    unsubMenu()
  }
}
