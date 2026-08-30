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
  if (!restaurantId) {
    callback([])
    return () => {}
  }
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
  if (!restaurantId) return []
  const db = requireDb()
  const q = query(
    collection(db, 'menuItems'),
    where('restaurantId', '==', restaurantId)
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function createMenuItem(restaurantId, payload) {
  if (!restaurantId) {
    throw new Error('معرف المطعم مطلوب لإضافة صنف')
  }
  const db = requireDb()
  let imageUrl = payload.image || ''
  let imageWarning = ''

  if (payload.imageFile) {
    try {
      imageUrl = await uploadMenuImage(restaurantId, payload.imageFile)
    } catch (err) {
      if (payload.skipImageOnUploadError) {
        imageWarning =
          err.message ||
          'تعذر رفع الصورة — تم حفظ الصنف بدون صورة. فعّل Firebase Storage ثم عدّل الصنف لإضافة صورة.'
      } else {
        throw err
      }
    }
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

  return { id: docRef.id, imageWarning }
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
