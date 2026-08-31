import { initializeApp, deleteApp } from 'firebase/app'
import {
  getAuth,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from 'firebase/auth'
import { doc, setDoc, collection, getDocs, serverTimestamp } from 'firebase/firestore'
import { db, firebaseConfig } from '../lib/firebase.js'
import { syncAccountEmail } from './accountEmails.js'
import { formatAuthError } from '../lib/authErrors.js'
import { ensureSubscriptionForPlace } from './subscriptions.js'
import { clearRestaurantsCache } from './restaurants.js'

/**
 * Creates Auth user via a secondary app so the admin session stays signed in.
 * Works without Cloud Functions / Blaze plan.
 */
const PLACE_DEFAULTS = {
  restaurant: {
    collection: 'restaurants',
    category: 'متنوع',
    categoryId: 'mixed',
    extra: { cuisineType: 'mixed', badge: null },
  },
  mall: {
    collection: 'malls',
    category: 'مول تجاري',
    categoryId: 'mixed',
    extra: {},
  },
  store: {
    collection: 'stores',
    category: 'متجر',
    categoryId: 'mixed',
    extra: {},
  },
}

function emptyPaymentInfo() {
  return {
    enableTransfer: true,
    enableJawwal: true,
    enablePalPay: true,
    transfer: { accountName: '', phone: '', barcodeUrl: '' },
    jawwal: { accountName: '', phone: '', barcodeUrl: '' },
    palpay: { accountName: '', phone: '', barcodeUrl: '' },
  }
}

export async function createManagedAccountClient({
  name,
  email,
  password,
  phone,
  role,
  businessName = '',
  placePatch = {},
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

    const placeConfig = PLACE_DEFAULTS[role]
    if (placeConfig) {
      const displayName = String(businessName || name || '').trim()
      const existingSnap = await getDocs(collection(db, placeConfig.collection))
      const reusable = existingSnap.docs.find((d) => {
        const data = d.data()
        return String(data.name || '').trim() === displayName && !data.ownerId
      })
      const placeRef = reusable?.ref || doc(collection(db, placeConfig.collection))
      await setDoc(
        placeRef,
        {
          name: displayName || name,
          ownerId: cred.user.uid,
          category: placePatch.category || reusable?.data()?.category || placeConfig.category,
          categoryId: placePatch.categoryId || reusable?.data()?.categoryId || placeConfig.categoryId,
          rating: placePatch.rating ?? reusable?.data()?.rating ?? 4.5,
          time: placePatch.time || reusable?.data()?.time || '30-45 دقيقة',
          fee: placePatch.fee ?? reusable?.data()?.fee ?? 10,
          minOrder: placePatch.minOrder ?? reusable?.data()?.minOrder ?? 50,
          image: placePatch.image || reusable?.data()?.image || '',
          logoUrl: placePatch.logoUrl || reusable?.data()?.logoUrl || '',
          active: true,
          paymentInfo: reusable?.data()?.paymentInfo || emptyPaymentInfo(),
          ...placeConfig.extra,
          updatedAt: serverTimestamp(),
          ...(reusable ? {} : { createdAt: serverTimestamp() }),
        },
        { merge: Boolean(reusable) }
      )

      if (role === 'restaurant') {
        profile.restaurantId = placeRef.id
        clearRestaurantsCache()
      } else if (role === 'mall') {
        profile.mallId = placeRef.id
        profile.restaurantId = placeRef.id
      } else if (role === 'store') {
        profile.storeId = placeRef.id
        profile.restaurantId = placeRef.id
      }

      await ensureSubscriptionForPlace({
        type: role,
        name: businessName || name,
        restaurantId: role === 'restaurant' ? placeRef.id : null,
        mallId: role === 'mall' ? placeRef.id : null,
        storeId: role === 'store' ? placeRef.id : null,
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
      mallId: profile.mallId || null,
      storeId: profile.storeId || null,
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
