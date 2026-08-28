import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { auth, db, isFirebaseConfigured } from '../lib/firebase'
import { isAdminUid } from '../lib/adminUids'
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

const AuthContext = createContext(null)

const LOCAL_KEY = 'rh_user'
const googleProvider = new GoogleAuthProvider()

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

function customerProfileFromAuth(fbUser) {
  return {
    uid: fbUser.uid,
    email: fbUser.email || '',
    name: fbUser.displayName || 'مستخدم',
    role: isAdminUid(fbUser.uid) ? 'admin' : 'customer',
    phone: '',
    region: '',
    subRegion: '',
    address: '',
    photoURL: fbUser.photoURL || '',
  }
}

async function ensureUserProfile(fbUser, extra = {}) {
  const ref = doc(db, 'users', fbUser.uid)
  const snap = await getDoc(ref)
  const admin = isAdminUid(fbUser.uid)

  if (snap.exists()) {
    const data = snap.data()
    if (admin && data.role !== 'admin') {
      await setDoc(ref, { role: 'admin', updatedAt: new Date().toISOString() }, { merge: true })
      return { uid: fbUser.uid, email: fbUser.email, ...data, role: 'admin' }
    }
    return { uid: fbUser.uid, email: fbUser.email, ...data }
  }

  const profile = {
    name: fbUser.displayName || (admin ? 'المدير' : 'مستخدم'),
    email: fbUser.email || '',
    phone: '',
    region: '',
    subRegion: '',
    address: '',
    photoURL: fbUser.photoURL || '',
    role: admin ? 'admin' : 'customer',
    provider: extra.provider || 'password',
    createdAt: new Date().toISOString(),
  }
  await setDoc(ref, profile)
  return { uid: fbUser.uid, ...profile }
}

export function pathForRole(role) {
  return ROLES[role]?.path || '/app'
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readLocalUser)
  const [loading, setLoading] = useState(isFirebaseConfigured)
  const [cart, setCart] = useState([])
  const [cartBump, setCartBump] = useState(0)
  const [accountsVersion, setAccountsVersion] = useState(0)

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false)
      return undefined
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null)
        writeLocalUser(null)
        setLoading(false)
        return
      }

      let profile = customerProfileFromAuth(fbUser)

      try {
        profile = await ensureUserProfile(fbUser, {
          provider: fbUser.providerData?.[0]?.providerId || 'password',
        })
        if (profile.role === 'restaurant' && profile.restaurantId) {
          const restaurantSnap = await getDoc(doc(db, 'restaurants', profile.restaurantId))
          if (restaurantSnap.exists()) {
            const restaurant = restaurantSnap.data()
            profile = {
              ...profile,
              businessName: profile.businessName || restaurant.name,
              logoUrl: restaurant.logoUrl || profile.logoUrl || '',
            }
          }
        }
      } catch {
        // keep fallback profile
      }

      setUser(profile)
      writeLocalUser(profile)
      setLoading(false)
    })

    return () => unsub()
  }, [])

  const login = async ({ email, password }) => {
    if (isFirebaseConfigured) {
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password)
        const profile = await ensureUserProfile(cred.user, { provider: 'password' })
        setUser(profile)
        writeLocalUser(profile)
        return profile
      } catch (err) {
        const code = err?.code || ''
        if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
          throw new Error(
            'بيانات الدخول غير صحيحة — تأكد أن الحساب أُنشئ من لوحة الأدمن بنجاح، أو أنشئ الحساب من جديد'
          )
        }
        throw err
      }
    }

    const account = findAccount(email, password)
    if (!account) {
      throw new Error('بيانات الدخول غير صحيحة')
    }

    const profile = publicProfile(account)
    setUser(profile)
    writeLocalUser(profile)
    return profile
  }

  const loginWithGoogle = async () => {
    if (!isFirebaseConfigured) {
      throw new Error('فعّل Firebase لتسجيل الدخول عبر Google')
    }
    const result = await signInWithPopup(auth, googleProvider)
    const profile = await ensureUserProfile(result.user, { provider: 'google' })
    setUser(profile)
    writeLocalUser(profile)
    return profile
  }

  const register = async (payload) => {
    const { name, email, password, phone, region, subRegion, address } = payload

    if (isFirebaseConfigured) {
      const cred = await createUserWithEmailAndPassword(auth, email, password)
      await updateProfile(cred.user, { displayName: name })
      await setDoc(doc(db, 'users', cred.user.uid), {
        name,
        email,
        phone,
        region,
        subRegion,
        address,
        role: 'customer',
        provider: 'password',
        createdAt: new Date().toISOString(),
      })
      return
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
  }) => {
    if (role !== 'restaurant' && role !== 'delivery') {
      throw new Error('يمكن إنشاء حساب مطعم أو دليفري فقط من لوحة التحكم')
    }

    if (isFirebaseConfigured) {
      try {
        return await createManagedAccountViaFunction({
          name,
          email,
          password,
          phone,
          role,
          businessName,
        })
      } catch {
        // Cloud Functions may be unavailable (Spark plan) — create via secondary Auth app
        return createManagedAccountClient({
          name,
          email,
          password,
          phone,
          role,
          businessName,
        })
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
    const profile = await ensureUserProfile(auth.currentUser)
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
