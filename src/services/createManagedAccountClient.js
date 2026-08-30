import { initializeApp, deleteApp } from 'firebase/app'
import {
  getAuth,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from 'firebase/auth'
import { doc, setDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db, firebaseConfig } from '../lib/firebase.js'
import { syncAccountEmail } from './accountEmails.js'
import { formatAuthError } from '../lib/authErrors.js'
import { ensureSubscriptionForPlace } from './subscriptions.js'
import { clearRestaurantsCache } from './restaurants.js'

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
      clearRestaurantsCache()

      await ensureSubscriptionForPlace({
        type: 'restaurant',
        name: businessName || name,
        restaurantId: restaurantRef.id,
        userId: cred.user.uid,
      })
    }

    await setDoc(doc(db, 'users', cred.user.uid), profile)
    await syncAccountEmail(cred.user.uid, profile.email)
    await setDoc(doc(db, 'wallets', cred.user.uid), {
      userId: cred.user.uid,
      balance: 0,
      currency: 'ILS',
      updatedAt: serverTimestamp(),
    })
    await signOut(secondaryAuth)

    return {
      uid: cred.user.uid,
      email: profile.email,
      role,
      restaurantId: profile.restaurantId || null,
      mustChangePassword: true,
    }
  } catch (err) {
    throw formatAuthError(err, 'فشل إنشاء الحساب')
  } finally {
    try {
      await deleteApp(secondary)
    } catch {
      /* ignore */
    }
  }
}
