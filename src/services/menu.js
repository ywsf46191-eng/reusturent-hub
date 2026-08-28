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
  uploadMenuImage,
} from './firestore.js'

export function subscribeMenuItems(restaurantId, callback) {
  const db = requireDb()
  const q = query(
    collection(db, 'menuItems'),
    where('restaurantId', '==', restaurantId)
  )
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
  })
}

export async function listMenuItems(restaurantId) {
  const db = requireDb()
  const q = query(
    collection(db, 'menuItems'),
    where('restaurantId', '==', restaurantId)
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function createMenuItem(restaurantId, payload) {
  const db = requireDb()
  let imageUrl = payload.image || ''

  if (payload.imageFile) {
    imageUrl = await uploadMenuImage(restaurantId, payload.imageFile)
  }

  const docRef = await addDoc(collection(db, 'menuItems'), {
    restaurantId,
    name: payload.name,
    description: payload.description || '',
    price: Number(payload.price),
    categoryId: payload.categoryId,
    image: imageUrl,
    available: payload.available !== false,
    availableFrom: payload.availableFrom || '',
    availableTo: payload.availableTo || '',
    createdAt: serverTimestamp(),
  })

  return { id: docRef.id }
}

export async function updateMenuItem(itemId, payload) {
  const db = requireDb()
  const updates = { ...payload, updatedAt: serverTimestamp() }
  delete updates.imageFile
  if (payload.imageFile && payload.restaurantId) {
    updates.image = await uploadMenuImage(payload.restaurantId, payload.imageFile)
  }
  await updateDoc(doc(db, 'menuItems', itemId), updates)
}

export async function toggleMenuItemAvailability(itemId, available) {
  const db = requireDb()
  await updateDoc(doc(db, 'menuItems', itemId), {
    available,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteMenuItem(itemId) {
  const db = requireDb()
  await deleteDoc(doc(db, 'menuItems', itemId))
}
