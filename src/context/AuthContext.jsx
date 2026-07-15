import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { auth, db, isFirebaseConfigured } from '../lib/firebase'
import {
  emailExists,
  findAccount,
  listAccounts,
  publicProfile,
  removeAccount,
  saveAccount,
} from '../lib/accounts'
import { ROLES } from '../data/mock'

const AuthContext = createContext(null)

const LOCAL_KEY = 'rh_user'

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

export function pathForRole(role) {
  return ROLES[role]?.path || '/app'
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readLocalUser)
  const [loading, setLoading] = useState(isFirebaseConfigured)
  const [cart, setCart] = useState([])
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

      let profile = {
        uid: fbUser.uid,
        email: fbUser.email,
        name: fbUser.displayName || 'مستخدم',
        role: 'customer',
        phone: '',
        region: '',
        subRegion: '',
        address: '',
      }

      try {
        const snap = await getDoc(doc(db, 'users', fbUser.uid))
        if (snap.exists()) profile = { ...profile, ...snap.data() }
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
      await signInWithEmailAndPassword(auth, email, password)
      return null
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

  const register = async (payload) => {
    const { name, email, password, phone, region, subRegion, address } = payload

    // التسجيل العام دائماً عميل فقط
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
      // يُفضّل لاحقاً Cloud Function + Admin SDK حتى لا نخرج المدير من الجلسة
      const uid = `biz-${Date.now()}`
      await setDoc(doc(db, 'managedAccounts', uid), {
        name,
        email,
        phone,
        role,
        businessName,
        tempPassword: password,
        createdAt: new Date().toISOString(),
        createdByAdmin: true,
        status: 'pending_activation',
      })
      return {
        uid,
        name,
        email,
        phone,
        role,
        businessName,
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
    })

    setAccountsVersion((v) => v + 1)
    return publicProfile(account)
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

  const value = {
    user,
    loading,
    cart,
    cartTotal,
    isFirebaseConfigured,
    login,
    register,
    logout,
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
