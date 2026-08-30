import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase'

export function normalizeAccountEmail(email) {
  return String(email || '').trim().toLowerCase()
}

export async function syncAccountEmail(uid, email) {
  if (!isFirebaseConfigured || !db || !uid) return
  const normalized = normalizeAccountEmail(email)
  if (!normalized) return
  await setDoc(
    doc(db, 'accountEmails', normalized),
    { uid, email: normalized, updatedAt: new Date().toISOString() },
    { merge: true }
  )
}

export async function removeAccountEmail(email) {
  if (!isFirebaseConfigured || !db) return
  const normalized = normalizeAccountEmail(email)
  if (!normalized) return
  await deleteDoc(doc(db, 'accountEmails', normalized))
}

export async function accountEmailExists(email) {
  if (!isFirebaseConfigured || !db) return false
  const normalized = normalizeAccountEmail(email)
  if (!normalized) return false
  const snap = await getDoc(doc(db, 'accountEmails', normalized))
  return snap.exists()
}

export async function removeAccountEmailsForUid(uid) {
  if (!isFirebaseConfigured || !db || !uid) return
  const snap = await getDocs(query(collection(db, 'accountEmails'), where('uid', '==', uid)))
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)))
}
