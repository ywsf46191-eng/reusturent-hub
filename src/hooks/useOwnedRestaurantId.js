import { useEffect, useState } from 'react'
import { doc, setDoc } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase'
import { getRestaurantByOwner } from '../services/restaurants'

/**
 * Resolves the restaurant scope for a restaurant-owner user.
 * Never falls back to another restaurant's id (e.g. r1) when Firebase is on.
 */
export function useOwnedRestaurantId(user) {
  const [restaurantId, setRestaurantId] = useState(() => user?.restaurantId || '')

  useEffect(() => {
    let cancelled = false

    async function resolve() {
      if (user?.restaurantId) {
        setRestaurantId(user.restaurantId)
        return
      }

      if (!isFirebaseConfigured || !user?.uid || user?.role !== 'restaurant') {
        if (!isFirebaseConfigured) {
          setRestaurantId(user?.restaurantId || '')
        } else {
          setRestaurantId('')
        }
        return
      }

      try {
        const owned = await getRestaurantByOwner(user.uid)
        if (cancelled || !owned?.id) {
          if (!cancelled) setRestaurantId('')
          return
        }
        setRestaurantId(owned.id)
        try {
          await setDoc(
            doc(db, 'users', user.uid),
            { restaurantId: owned.id, updatedAt: new Date().toISOString() },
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
  }, [user?.uid, user?.restaurantId, user?.role])

  return restaurantId
}
