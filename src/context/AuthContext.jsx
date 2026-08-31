import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  fetchSignInMethodsForEmail,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { auth, db, isFirebaseConfigured } from '../lib/firebase'
import { isAdminAccount } from '../lib/adminUids'
import {
  emailExists,
  findAccount,
  listAccounts,
  publicProfile,
  removeAccount,
  saveAccount,
} from '../lib/accounts'
import { ROLES } from '../data/mock'
import { createManagedAccountViaFunction } from '../services/admin'
import { createManagedAccountClient } from '../services/createManagedAccountClient'
import { getRestaurantByOwner, prefetchRestaurants } from '../services/restaurants'
import { getMallByOwner } from '../services/malls'
import { getStoreByOwner } from '../services/stores'
import { APP_NAME, APP_URL } from '../lib/branding'
import { formatAuthError, NO_ACCOUNT_MESSAGE, LOGIN_FAILED_MESSAGE } from '../lib/authErrors'
import { accountEmailExists, syncAccountEmail } from '../services/accountEmails'

let skipAuthListener = false

function withAuthAction(fn) {
  skipAuthListener = true
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      skipAuthListener = false
    })
}

const MERCHANT_ROLES = ['restaurant', 'mall', 'store']

async function findOwnedPlace(role, uid) {
  if (role === 'mall') return getMallByOwner(uid)
  if (role === 'store') return getStoreByOwner(uid)
  return getRestaurantByOwner(uid)
}

function placeIdField(role) {
  if (role === 'mall') return 'mallId'
  if (role === 'store') return 'storeId'
  return 'restaurantId'
}

function placeCollection(role) {
  if (role === 'mall') return 'malls'
  if (role === 'store') return 'stores'
  return 'restaurants'
}

async function attachRestaurantScope(profile, fbUser) {
  if (!profile || !MERCHANT_ROLES.includes(profile.role)) return profile

  const field = placeIdField(profile.role)
  let next = { ...profile }
  const existingId = next[field] || next.restaurantId

  if (!existingId) {
    const owned = await findOwnedPlace(profile.role, fbUser.uid)
    if (owned?.id) {
      next[field] = owned.id
      next.restaurantId = owned.id
    }
  } else {
    next[field] = existingId
    next.restaurantId = existingId
  }

  if (next.restaurantId) {
    try {
      await setDoc(
        doc(db, 'users', fbUser.uid),
        { [field]: next.restaurantId, restaurantId: next.restaurantId, updatedAt: new Date().toISOString() },
        { merge: true }
      )
    } catch {
      // الربط يُعاد في الدخول التالي إن فشلت المزامنة
    }

    const placeRef = doc(db, placeCollection(profile.role), next.restaurantId)
    const placeSnap = await getDoc(placeRef)
    if (placeSnap.exists()) {
      const place = placeSnap.data()
      if (!place.ownerId) {
        try {
          await setDoc(placeRef, { ownerId: fbUser.uid, updatedAt: new Date().toISOString() }, { merge: true })
        } catch {
          /* ignore */
        }
      }
      next = {
        ...next,
        businessName: next.businessName || place.name,
        logoUrl: place.logoUrl || next.logoUrl || '',
      }
    }
  }

  return next
}

const AuthContext = createContext(null)

const LOCAL_KEY = 'rh_user'
const GOOGLE_CREATE_KEY = 'rh_google_create'
const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })

function readGoogleCreateFlag() {
  try {
    const flagged = sessionStorage.getItem(GOOGLE_CREATE_KEY) === '1'
    sessionStorage.removeItem(GOOGLE_CREATE_KEY)
    return flagged
  } catch {
    return false
  }
}

function writeGoogleCreateFlag(createIfMissing) {
  try {
    if (createIfMissing) sessionStorage.setItem(GOOGLE_CREATE_KEY, '1')
    else sessionStorage.removeItem(GOOGLE_CREATE_KEY)
  } catch {
    /* ignore */
  }
}

function readLocalUser() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeLocalUser(user) {
  if (user) localStorage.setItem(LOCAL_KEY, JSON.stringify(user))
  else localStorage.removeItem(LOCAL_KEY)
}

async function loadExistingProfile(fbUser) {
  const ref = doc(db, 'users', fbUser.uid)
  const snap = await getDoc(ref)
  const admin = isAdminAccount({ uid: fbUser.uid, email: fbUser.email })

  if (!snap.exists()) return null

  const data = snap.data()
  if (admin && data.role !== 'admin') {
    await setDoc(ref, { role: 'admin', updatedAt: new Date().toISOString() }, { merge: true })
    await syncAccountEmail(fbUser.uid, fbUser.email)
    return attachRestaurantScope(
      { uid: fbUser.uid, email: fbUser.email, ...data, role: 'admin' },
      fbUser
    )
  }

  await syncAccountEmail(fbUser.uid, fbUser.email || data.email)
  return attachRestaurantScope({ uid: fbUser.uid, email: fbUser.email, ...data }, fbUser)
}

async function createUserProfile(fbUser, extra = {}) {
  const admin = isAdminAccount({ uid: fbUser.uid, email: fbUser.email })
  const profile = {
    name: extra.name || fbUser.displayName || (admin ? 'المدير' : 'مستخدم'),
    email: extra.email || fbUser.email || '',
    phone: extra.phone || '',
    region: extra.region || '',
    subRegion: extra.subRegion || '',
    address: extra.address || '',
    photoURL: fbUser.photoURL || '',
    role: admin ? 'admin' : 'customer',
    provider: extra.provider || 'password',
    createdAt: new Date().toISOString(),
  }
  await setDoc(doc(db, 'users', fbUser.uid), profile)
  await syncAccountEmail(fbUser.uid, profile.email)
  return attachRestaurantScope({ uid: fbUser.uid, ...profile }, fbUser)
}

async function resolveSessionProfile(fbUser, { createIfMissing = false } = {}) {
  const existing = await loadExistingProfile(fbUser)
  if (existing) return existing

  const admin = isAdminAccount({ uid: fbUser.uid, email: fbUser.email })
  if (createIfMissing || admin) {
    return createUserProfile(fbUser, {
      provider: fbUser.providerData?.[0]?.providerId || 'password',
    })
  }

  return null
}

export function pathForRole(role) {
  return ROLES[role]?.path || '/app'
}

export function labelForRole(role) {
  return ROLES[role]?.label || 'مستخدم'
}

export function themeClassForRole(role) {
  if (role === 'mall') return ' theme-malls'
  if (role === 'store') return ' theme-stores'
  return ''
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readLocalUser)
  const [loading, setLoading] = useState(() => {
    if (!isFirebaseConfigured) return false
    return !readLocalUser()
  })
  const [cart, setCart] = useState([])
  const [cartBump, setCartBump] = useState(0)
  const [accountsVersion, setAccountsVersion] = useState(0)

  useEffect(() => {
    if (isFirebaseConfigured) prefetchRestaurants().catch(() => {})
  }, [])

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false)
      return undefined
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (skipAuthListener) return

      if (!fbUser) {
        setUser(null)
        writeLocalUser(null)
        setLoading(false)
        return
      }

      try {
        const profile = await resolveSessionProfile(fbUser, {
          createIfMissing: readGoogleCreateFlag(),
        })
        if (!profile) {
          await signOut(auth)
          setUser(null)
          writeLocalUser(null)
          setLoading(false)
          return
        }
        setUser(profile)
        writeLocalUser(profile)
      } catch (err) {
        const code = String(err?.code || err?.message || '')
        if (code.includes('permission-denied') || code.includes('not-found')) {
          await signOut(auth).catch(() => {})
          setUser(null)
          writeLocalUser(null)
        }
      }
      setLoading(false)
    })

    return () => unsub()
  }, [])

  const login = async ({ email, password }) => {
    if (isFirebaseConfigured) {
      return withAuthAction(async () => {
        try {
          const cred = await signInWithEmailAndPassword(auth, email, password)
          const profile = await resolveSessionProfile(cred.user, { createIfMissing: false })
          if (!profile) {
            await signOut(auth)
            throw new Error(NO_ACCOUNT_MESSAGE)
          }
          setUser(profile)
          writeLocalUser(profile)
          setLoading(false)
          return profile
        } catch (err) {
          const code = err?.code || ''
          if (
            code.includes('invalid-credential') ||
            code.includes('wrong-password') ||
            code.includes('user-not-found')
          ) {
            throw new Error(LOGIN_FAILED_MESSAGE)
          }
          throw err instanceof Error ? err : formatAuthError(err, 'فشل تسجيل الدخول')
        }
      })
    }

    const account = findAccount(email, password)
    if (!account) {
      throw new Error(LOGIN_FAILED_MESSAGE)
    }

    const profile = publicProfile(account)
    setUser(profile)
    writeLocalUser(profile)
    return profile
  }

  const loginWithGoogle = async ({ createIfMissing = false } = {}) => {
    if (!isFirebaseConfigured) {
      throw new Error('فعّل Firebase لتسجيل الدخول عبر Google')
    }

    const finishGoogleUser = async (fbUser) => {
      const profile = await resolveSessionProfile(fbUser, { createIfMissing })
      if (!profile) {
        await signOut(auth)
        throw new Error(NO_ACCOUNT_MESSAGE)
      }
      setUser(profile)
      writeLocalUser(profile)
      setLoading(false)
      return profile
    }

    return withAuthAction(async () => {
      try {
        const result = await signInWithPopup(auth, googleProvider)
        return finishGoogleUser(result.user)
      } catch (err) {
        if (err?.message === NO_ACCOUNT_MESSAGE) throw err
        const code = String(err?.code || '')
        if (code.includes('account-exists')) throw err
        if (
          code.includes('popup-blocked') ||
          code.includes('cancelled-popup') ||
          code.includes('operation-not-supported') ||
          code.includes('web-storage-unsupported')
        ) {
          writeGoogleCreateFlag(createIfMissing)
          await signInWithRedirect(auth, googleProvider)
          return undefined
        }
        if (code.includes('popup-closed')) throw err
        throw formatAuthError(err, err?.message || 'فشل الدخول عبر Google')
      }
    })
  }

  const register = async (payload) => {
    const { name, email, password, phone, region, subRegion, address } = payload

    if (isFirebaseConfigured) {
      return withAuthAction(async () => {
        try {
          const cred = await createUserWithEmailAndPassword(auth, email, password)
          await updateProfile(cred.user, { displayName: name })
          const profile = await createUserProfile(cred.user, {
            name,
            email,
            phone,
            region,
            subRegion,
            address,
            provider: 'password',
          })
          setUser(profile)
          writeLocalUser(profile)
          setLoading(false)
          return profile
        } catch (err) {
          if (auth?.currentUser) {
            await signOut(auth).catch(() => {})
          }
          throw formatAuthError(err, 'فشل إنشاء الحساب')
        }
      })
    }

    if (emailExists(email)) {
      throw new Error('هذا الإيميل مستخدم مسبقاً')
    }

    const account = saveAccount({
      uid: `local-${Date.now()}`,
      name,
      email: email.trim().toLowerCase(),
      password,
      phone,
      region,
      subRegion,
      address,
      role: 'customer',
      wallet: 0,
      rating: 5,
      createdAt: new Date().toISOString(),
    })

    const profile = publicProfile(account)
    setUser(profile)
    writeLocalUser(profile)
    setAccountsVersion((v) => v + 1)
    return profile
  }

  const createManagedAccount = async ({
    name,
    email,
    password,
    phone,
    role,
    businessName = '',
    placePatch = {},
  }) => {
    if (!['restaurant', 'delivery', 'mall', 'store'].includes(role)) {
      throw new Error('يمكن إنشاء حساب مطعم أو مول أو متجر أو دليفري فقط من لوحة التحكم')
    }

    const normalizedEmail = String(email).trim().toLowerCase()

    if (isFirebaseConfigured) {
      try {
        return await createManagedAccountViaFunction({
          name,
          email: normalizedEmail,
          password,
          phone,
          role,
          businessName,
          placePatch,
        })
      } catch (err) {
        const msg = String(err?.message || err?.code || '')
        if (msg.includes('already-exists') || msg.includes('مستخدم مسبقاً')) {
          throw new Error('هذا الإيميل مرتبط بحساب موجود حالياً — احذفه من لوحة الإدارة أولاً')
        }
        try {
          return await createManagedAccountClient({
            name,
            email: normalizedEmail,
            password,
            phone,
            role,
            businessName,
            placePatch,
          })
        } catch (clientErr) {
          throw formatAuthError(clientErr, 'فشل إنشاء الحساب')
        }
      }
    }

    if (emailExists(email)) {
      throw new Error('هذا الإيميل مستخدم مسبقاً')
    }

    const account = saveAccount({
      uid: `biz-${Date.now()}`,
      name,
      email: email.trim().toLowerCase(),
      password,
      phone,
      role,
      businessName,
      region: '',
      subRegion: '',
      address: '',
      createdAt: new Date().toISOString(),
      createdByAdmin: true,
      mustChangePassword: true,
    })

    setAccountsVersion((v) => v + 1)
    return publicProfile(account)
  }

  const refreshProfile = async () => {
    if (!isFirebaseConfigured || !auth?.currentUser) return user
    const profile = await resolveSessionProfile(auth.currentUser, { createIfMissing: false })
    if (!profile) {
      await signOut(auth)
      setUser(null)
      writeLocalUser(null)
      return null
    }
    setUser(profile)
    writeLocalUser(profile)
    return profile
  }

  const getAccounts = () => {
    void accountsVersion
    return listAccounts()
  }

  const deleteManagedAccount = (uid) => {
    removeAccount(uid)
    setAccountsVersion((v) => v + 1)
  }

  const logout = async () => {
    if (isFirebaseConfigured && auth?.currentUser) {
      await signOut(auth)
    }
    setUser(null)
    writeLocalUser(null)
    setCart([])
  }

  const addToCart = (item) => {
    setCart((prev) => {
      const incomingRid = item?.restaurantId || ''
      const currentRid = prev[0]?.restaurantId || ''
      if (prev.length > 0 && incomingRid && currentRid && incomingRid !== currentRid) {
        const ok = window.confirm(
          'السلة تحتوي أصنافاً من مطعم آخر. هل تريد إفراغها وإضافة هذا الصنف فقط؟'
        )
        if (!ok) return prev
        return [{ ...item, qty: 1 }]
      }

      const existing = prev.find((x) => x.id === item.id)
      if (existing) {
        return prev.map((x) =>
          x.id === item.id ? { ...x, qty: x.qty + 1 } : x
        )
      }
      return [...prev, { ...item, qty: 1 }]
    })
    setCartBump((b) => b + 1)
  }

  const updateQty = (id, qty) => {
    setCart((prev) =>
      prev
        .map((x) => (x.id === id ? { ...x, qty } : x))
        .filter((x) => x.qty > 0)
    )
  }

  const clearCart = () => setCart([])

  const resetPassword = async (email) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('فعّل Firebase لإرسال رابط إعادة التعيين')
    }
    const normalized = String(email).trim().toLowerCase()
    const known = await accountEmailExists(normalized)
    if (!known) {
      const methods = await fetchSignInMethodsForEmail(auth, normalized)
      if (!methods.length) {
        throw new Error('لا يوجد حساب مسجّل بهذا الإيميل — تأكد من الإيميل أو أنشئ حساباً جديداً')
      }
    }
    await sendPasswordResetEmail(auth, normalized, {
      url: `${APP_URL}/login?reset=done`,
      handleCodeInApp: false,
    })
  }

  const changePassword = async ({ currentPassword, newPassword }) => {
    if (!isFirebaseConfigured || !auth?.currentUser) {
      throw new Error('يجب تسجيل الدخول لتغيير كلمة المرور')
    }
    const fbUser = auth.currentUser
    if (!fbUser.email) {
      throw new Error('تغيير كلمة المرور متاح فقط لحسابات الإيميل')
    }
    if (!currentPassword) {
      throw new Error('أدخل كلمة المرور الحالية')
    }
    if (!newPassword || newPassword.length < 6) {
      throw new Error('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل')
    }
    if (currentPassword === newPassword) {
      throw new Error('كلمة المرور الجديدة يجب أن تختلف عن الحالية')
    }

    try {
      const credential = EmailAuthProvider.credential(fbUser.email, currentPassword)
      await reauthenticateWithCredential(fbUser, credential)
      await updatePassword(fbUser, newPassword)
    } catch (err) {
      throw formatAuthError(err, 'فشل تغيير كلمة المرور')
    }

    if (user?.uid && db) {
      try {
        await setDoc(
          doc(db, 'users', user.uid),
          {
            mustChangePassword: false,
            passwordChangedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        )
      } catch {
        // كلمة المرور تغيّرت في Auth — لا نفشل العملية بسبب Firestore
      }
    }
  }

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  )

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  )

  const value = {
    user,
    loading,
    cart,
    cartTotal,
    cartCount,
    cartBump,
    isFirebaseConfigured,
    login,
    loginWithGoogle,
    register,
    logout,
    refreshProfile,
    resetPassword,
    changePassword,
    createManagedAccount,
    getAccounts,
    deleteManagedAccount,
    addToCart,
    updateQty,
    clearCart,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
