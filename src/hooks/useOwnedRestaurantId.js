import { useEffect, useState } from 'react'
import { doc, setDoc } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase'
import { getRestaurantByOwner } from '../services/restaurants'
import { getMallByOwner } from '../services/malls'
import { getStoreByOwner } from '../services/stores'

function placeIdFromUser(user) {
  return user?.restaurantId || user?.mallId || user?.storeId || ''
}

async function findOwnedPlace(user) {
  if (!user?.uid) return null
  if (user.role === 'mall') return getMallByOwner(user.uid)
  if (user.role === 'store') return getStoreByOwner(user.uid)
  if (user.role === 'restaurant') return getRestaurantByOwner(user.uid)
  const [restaurant, mall, store] = await Promise.all([
    getRestaurantByOwner(user.uid).catch(() => null),
    getMallByOwner(user.uid).catch(() => null),
    getStoreByOwner(user.uid).catch(() => null),
  ])
  return restaurant || mall || store
}

/**
 * Resolves the place scope for a restaurant / mall / store owner.
 * Never falls back to another place's id when Firebase is on.
 */
export function useOwnedRestaurantId(user) {
  const [restaurantId, setRestaurantId] = useState(() => placeIdFromUser(user))

  useEffect(() => {
    let cancelled = false

    async function resolve() {
      const existing = placeIdFromUser(user)
      if (existing) {
        setRestaurantId(existing)
        return
      }

      const merchantRole = ['restaurant', 'mall', 'store'].includes(user?.role)
      if (!isFirebaseConfigured || !user?.uid || !merchantRole) {
        setRestaurantId(isFirebaseConfigured ? '' : existing)
        return
      }

      try {
        const owned = await findOwnedPlace(user)
        if (cancelled || !owned?.id) {
          if (!cancelled) setRestaurantId('')
          return
        }
        setRestaurantId(owned.id)
        try {
          const field = user.role === 'mall' ? 'mallId' : user.role === 'store' ? 'storeId' : 'restaurantId'
          await setDoc(
            doc(db, 'users', user.uid),
            { [field]: owned.id, restaurantId: owned.id, updatedAt: new Date().toISOString() },
            { merge: true }
          )
        } catch {
          // profile sync is best-effort; scope still works via local state
        }
      } catch {
        if (!cancelled) setRestaurantId('')
      }
    }

    resolve()
    return () => {
      cancelled = true
    }
  }, [user?.uid, user?.restaurantId, user?.mallId, user?.storeId, user?.role])

  return restaurantId
}
