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

async function uploadImage(path, file) {
  if (!storage) throw new Error('Storage غير متاح')
  const safeName = `${Date.now()}-${file.name.replace(/\s+/g, '-')}`
  const storageRef = ref(storage, `${path}/${safeName}`)
  await uploadBytes(storageRef, file)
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
