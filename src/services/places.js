import { getRestaurant, normalizePaymentInfo, updateRestaurant } from './restaurants.js'
import { getMall, updateMall } from './malls.js'
import { getStore, updateStore } from './stores.js'

export async function resolvePlace(placeId) {
  if (!placeId) return null

  const restaurant = await getRestaurant(placeId).catch(() => null)
  if (restaurant) {
    return {
      ...restaurant,
      placeType: 'restaurant',
      active: restaurant.active !== false,
      paymentInfo: restaurant.paymentInfo || normalizePaymentInfo(restaurant),
    }
  }

  const mall = await getMall(placeId).catch(() => null)
  if (mall) {
    return {
      ...mall,
      placeType: 'mall',
      active: mall.active !== false,
      paymentInfo: normalizePaymentInfo(mall.paymentInfo || mall),
    }
  }

  const store = await getStore(placeId).catch(() => null)
  if (store) {
    return {
      ...store,
      placeType: 'store',
      active: store.active !== false,
      paymentInfo: normalizePaymentInfo(store.paymentInfo || store),
    }
  }

  return null
}

export async function updatePlace(placeId, patch) {
  const place = await resolvePlace(placeId)
  if (!place) throw new Error('المكان غير موجود')
  if (place.placeType === 'mall') return updateMall(placeId, patch)
  if (place.placeType === 'store') return updateStore(placeId, patch)
  return updateRestaurant(placeId, patch)
}

export function applyKnownDiscount(code, subtotal) {
  const normalized = String(code || '').trim().toUpperCase()
  const amount = Number(subtotal) || 0
  if (normalized === 'SAVE10') return Math.round(amount * 0.1)
  if (normalized === 'FREE5') return Math.min(5, amount)
  return 0
}
