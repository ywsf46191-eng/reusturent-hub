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
    throw new Error('Firebase ??? ????')
  }
  return db
}

export function getFunctionsApi() {
  if (!app) throw new Error('Firebase ??? ????')
  return getFunctions(app)
}

export async function uploadMenuImage(restaurantId, file) {
  if (!storage) throw new Error('Storage ??? ????')
  const safeName = `${Date.now()}-${file.name.replace(/\s+/g, '-')}`
  const storageRef = ref(storage, `menu/${restaurantId}/${safeName}`)
  await uploadBytes(storageRef, file)
  return getDownloadURL(storageRef)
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
