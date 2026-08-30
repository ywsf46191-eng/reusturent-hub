import {
  requireDb,
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
} from './firestore.js'
import { listMenuItems } from './menu.js'

const LOCAL_PREFIX = 'rh_menu_categories_'

function readLocalCategories(restaurantId) {
  if (!restaurantId) return []
  try {
    const raw = localStorage.getItem(`${LOCAL_PREFIX}${restaurantId}`)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeLocalCategories(restaurantId, list) {
  if (!restaurantId) return
  localStorage.setItem(`${LOCAL_PREFIX}${restaurantId}`, JSON.stringify(list))
}

export function subscribeMenuCategories(restaurantId, callback) {
  if (!restaurantId) {
    callback([])
    return () => {}
  }

  let db
  try {
    db = requireDb()
  } catch {
    callback(readLocalCategories(restaurantId))
    return () => {}
  }

  const q = query(
    collection(db, 'menuCategories'),
    where('restaurantId', '==', restaurantId)
  )

  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
      callback(rows)
    },
    () => callback(readLocalCategories(restaurantId))
  )
}

export async function listMenuCategories(restaurantId) {
  if (!restaurantId) return []

  let db
  try {
    db = requireDb()
  } catch {
    return readLocalCategories(restaurantId)
  }

  const q = query(
    collection(db, 'menuCategories'),
    where('restaurantId', '==', restaurantId)
  )
  const snap = await getDocs(q)
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
}

export async function createMenuCategory(restaurantId, name) {
  const trimmed = String(name || '').trim()
  if (!trimmed) throw new Error('اسم القسم مطلوب')
  if (!restaurantId) throw new Error('معرف المطعم مطلوب')

  let db
  try {
    db = requireDb()
  } catch {
    const list = readLocalCategories(restaurantId)
    if (list.some((c) => c.name === trimmed)) {
      throw new Error('هذا القسم موجود مسبقاً')
    }
    const row = {
      id: `local-cat-${Date.now()}`,
      restaurantId,
      name: trimmed,
      sortOrder: list.length,
    }
    writeLocalCategories(restaurantId, [...list, row])
    return row
  }

  const existing = await listMenuCategories(restaurantId)
  if (existing.some((c) => c.name === trimmed)) {
    throw new Error('هذا القسم موجود مسبقاً')
  }

  const docRef = await addDoc(collection(db, 'menuCategories'), {
    restaurantId,
    name: trimmed,
    sortOrder: existing.length,
    createdAt: serverTimestamp(),
  })

  return { id: docRef.id, restaurantId, name: trimmed, sortOrder: existing.length }
}

export async function updateMenuCategory(categoryId, { name }) {
  const trimmed = String(name || '').trim()
  if (!trimmed) throw new Error('اسم القسم مطلوب')

  let db
  try {
    db = requireDb()
  } catch {
    throw new Error('فعّل Firebase لتعديل الأقسام')
  }

  await updateDoc(doc(db, 'menuCategories', categoryId), {
    name: trimmed,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteMenuCategory(categoryId, restaurantId) {
  if (!categoryId) return

  const items = await listMenuItems(restaurantId)
  if (items.some((item) => item.categoryId === categoryId)) {
    throw new Error('لا يمكن حذف قسم يحتوي على أصناف — انقل الأصناف أو احذفها أولاً')
  }

  let db
  try {
    db = requireDb()
  } catch {
    const list = readLocalCategories(restaurantId).filter((c) => c.id !== categoryId)
    writeLocalCategories(restaurantId, list)
    return
  }

  await deleteDoc(doc(db, 'menuCategories', categoryId))
}
