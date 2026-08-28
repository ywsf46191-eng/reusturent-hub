import { initializeApp, deleteApp } from 'firebase/app'
import {
  getAuth,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from 'firebase/auth'
import { doc, setDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db, firebaseConfig } from '../lib/firebase.js'

/**
 * Creates Auth user via a secondary app so the admin session stays signed in.
 * Works without Cloud Functions / Blaze plan.
 */
export async function createManagedAccountClient({
  name,
  email,
  password,
  phone,
  role,
  businessName = '',
}) {
  if (!firebaseConfig?.apiKey || !db) {
    throw new Error('Firebase غير مفعّل')
  }

  const secondary = initializeApp(firebaseConfig, `admin-create-${Date.now()}`)
  const secondaryAuth = getAuth(secondary)

  try {
    const cred = await createUserWithEmailAndPassword(
      secondaryAuth,
      String(email).trim().toLowerCase(),
      String(password)
    )
    await updateProfile(cred.user, { displayName: name })

    const profile = {
      name,
      email: String(email).trim().toLowerCase(),
      phone,
      role,
      businessName,
      region: '',
      subRegion: '',
      address: '',
      createdAt: new Date().toISOString(),
      createdByAdmin: true,
      mustChangePassword: true,
      status: 'active',
      provider: 'password',
    }

    if (role === 'restaurant') {
      const restaurantRef = doc(collection(db, 'restaurants'))
      await setDoc(restaurantRef, {
        name: businessName || name,
        ownerId: cred.user.uid,
        category: 'متنوع',
        categoryId: 'mixed',
        cuisineType: 'mixed',
        rating: 5,
        time: '30-45 دقيقة',
        fee: 10,
        minOrder: 50,
        badge: null,
        image: '',
        logoUrl: '',
        active: true,
        paymentInfo: {
          enableTransfer: true,
          enableJawwal: true,
          enablePalPay: true,
          transfer: { accountName: '', phone: '', barcodeUrl: '' },
          jawwal: { accountName: '', phone: '', barcodeUrl: '' },
          palpay: { accountName: '', phone: '', barcodeUrl: '' },
        },
        createdAt: serverTimestamp(),
      })
      profile.restaurantId = restaurantRef.id

      await addDoc(collection(db, 'subscriptions'), {
        restaurantId: restaurantRef.id,
        userId: cred.user.uid,
        name: businessName || name,
        type: 'restaurant',
        renew: 'شهري',
        status: 'active',
        endsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: serverTimestamp(),
      })
    }

    await setDoc(doc(db, 'users', cred.user.uid), profile)
    await signOut(secondaryAuth)

    return {
      uid: cred.user.uid,
      email: profile.email,
      role,
      restaurantId: profile.restaurantId || null,
      mustChangePassword: true,
    }
  } finally {
    try {
      await deleteApp(secondary)
    } catch {
      /* ignore */
    }
  }
}
