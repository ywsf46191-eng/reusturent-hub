import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { CATEGORIES, RESTAURANTS } from '../data/mock'
import {
  getRestaurantsCache,
  subscribeRestaurants,
} from '../services/restaurants'

function mapLocalRestaurants() {
  return RESTAURANTS.map((r) => {
    try {
      const raw = localStorage.getItem(`rh_cuisine_${r.id}`)
      if (raw) {
        const local = JSON.parse(raw)
        const cuisine = local.cuisineType || local.categoryId || r.cuisineType
        return {
          ...r,
          cuisineType: cuisine,
          categoryId: cuisine,
          category:
            local.category ||
            CATEGORIES.find((c) => c.id === cuisine)?.name ||
            r.category,
        }
      }
    } catch {
      /* ignore */
    }
    return r
  })
}

export function mapRestaurantRows(data) {
  return data
    .filter((r) => r && r.active !== false)
    .map((r) => {
      const cuisine = r.cuisineType || r.categoryId || 'mixed'
      return {
        ...r,
        logoUrl: r.logoUrl || r.logo || r.image || '',
        category:
          r.category ||
          CATEGORIES.find((c) => c.id === cuisine)?.name ||
          'مطعم',
        categoryId: cuisine,
        cuisineType: cuisine,
      }
    })
}

export function useRestaurants() {
  const { isFirebaseConfigured } = useAuth()
  const cached = isFirebaseConfigured ? getRestaurantsCache() : null
  const [items, setItems] = useState(() => {
    if (!isFirebaseConfigured) return mapLocalRestaurants()
    return cached?.length ? mapRestaurantRows(cached) : []
  })
  const [loading, setLoading] = useState(
    () => isFirebaseConfigured && !cached?.length
  )

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setItems(mapLocalRestaurants())
      setLoading(false)
      return undefined
    }

    return subscribeRestaurants((data) => {
      setItems(mapRestaurantRows(data))
      setLoading(false)
    }, { publicListing: true })
  }, [isFirebaseConfigured])

  return { items, loading }
}
