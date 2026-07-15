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

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readLocalUser)
  const [loading, setLoading] = useState(isFirebaseConfigured)
  const [cart, setCart] = useState([])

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

  const login = async ({ email, password, role = 'customer' }) => {
    if (isFirebaseConfigured) {
      await signInWithEmailAndPassword(auth, email, password)
      return
    }

    const local = {
      uid: `local-${Date.now()}`,
      email,
      name: email.split('@')[0] || 'أحمد السعيد',
      role,
      phone: '0501234567',
      region: 'الرياض',
      subRegion: 'النزهة',
      address: 'شارع الأمير محمد',
      wallet: 850,
      rating: 4.8,
    }
    setUser(local)
    writeLocalUser(local)
  }

  const register = async (payload) => {
    const {
      name,
      email,
      password,
      phone,
      region,
      subRegion,
      address,
      role = 'customer',
    } = payload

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
        role,
        createdAt: new Date().toISOString(),
      })
      return
    }

    const local = {
      uid: `local-${Date.now()}`,
      name,
      email,
      phone,
      region,
      subRegion,
      address,
      role,
      wallet: 0,
      rating: 5,
    }
    setUser(local)
    writeLocalUser(local)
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
