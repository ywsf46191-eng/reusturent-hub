import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { httpsCallable, getFunctions } from 'firebase/functions'
import { db, storage, isFirebaseConfigured, app } from '../lib/firebase'
import { compressImageFile } from '../utils/compressImage.js'

export function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase غير مفعّل')
  }
  return db
}

export function getFunctionsApi() {
  if (!app) throw new Error('Firebase غير مفعّل')
  return getFunctions(app)
}

async function withTimeout(promise, ms, message) {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms)
  })
  try {
    return await Promise.race([promise, timeout])
  } finally {
    clearTimeout(timer)
  }
}

async function uploadImage(path, file) {
  if (!storage) {
    throw new Error(
      'Firebase Storage غير مفعّل. من Firebase Console → Storage → Get Started، ثم أعد المحاولة.'
    )
  }
  const optimized = await compressImageFile(file, { maxWidth: 1200, quality: 0.82 })
  const safeName = `${Date.now()}-${optimized.name.replace(/\s+/g, '-')}`
  const storageRef = ref(storage, `${path}/${safeName}`)
  const contentType = optimized.type?.startsWith('image/') ? optimized.type : 'image/jpeg'
  await withTimeout(
    uploadBytes(storageRef, optimized, {
      contentType,
      cacheControl: 'public,max-age=31536000,immutable',
    }),
    45000,
    'انتهت مهلة رفع الصورة — تحقق من الاتصال وأعد المحاولة.'
  )
  return getDownloadURL(storageRef)
}

export async function uploadMenuImage(restaurantId, file) {
  return uploadImage(`menu/${restaurantId}`, file)
}

export async function uploadRestaurantAsset(restaurantId, file) {
  return uploadImage(`restaurants/${restaurantId}`, file)
}

export async function uploadOrderReceipt(customerId, file) {
  return uploadImage(`receipts/${customerId}`, file)
}

export {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  httpsCallable,
}
