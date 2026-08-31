import {
  requireDb,
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
} from './firestore.js'

export const SUBSCRIPTION_TYPE_LABELS = {
  restaurant: 'مطعم',
  mall: 'مول',
  store: 'متجر',
  delivery: 'دليفري',
}

function subscriptionPlaceKey(sub) {
  if (sub.restaurantId) return `restaurant:${sub.restaurantId}`
  if (sub.mallId) return `mall:${sub.mallId}`
  if (sub.storeId) return `store:${sub.storeId}`
  if (sub.type === 'delivery' && sub.userId) return `delivery:${sub.userId}`
  return `id:${sub.id}`
}

function defaultSubscriptionDates() {
  const endsAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  return {
    status: 'active',
    renew: endsAt.toLocaleDateString('ar', { day: 'numeric', month: 'long' }),
    endsAt: endsAt.toISOString(),
  }
}

function dedupeSubscriptions(rows) {
  const map = new Map()
  for (const row of rows) {
    const key = subscriptionPlaceKey(row)
    const prev = map.get(key)
    if (!prev) {
      map.set(key, row)
      continue
    }
    const prevEnds = new Date(prev.endsAt || 0).getTime()
    const nextEnds = new Date(row.endsAt || 0).getTime()
    map.set(key, nextEnds >= prevEnds ? row : prev)
  }
  return Array.from(map.values()).sort((a, b) => {
    const typeOrder = { restaurant: 0, mall: 1, store: 2, delivery: 3 }
    const ta = typeOrder[a.type] ?? 9
    const tb = typeOrder[b.type] ?? 9
    if (ta !== tb) return ta - tb
    return String(a.name || '').localeCompare(String(b.name || ''), 'ar')
  })
}

export async function ensureSubscriptionForPlace({
  type,
  name,
  restaurantId = null,
  mallId = null,
  storeId = null,
  userId = null,
}) {
  const db = requireDb()
  const placeField =
    type === 'restaurant' ? 'restaurantId' : type === 'mall' ? 'mallId' : 'storeId'
  const placeId = restaurantId || mallId || storeId
  if (!placeId) return null

  const existing = await getDocs(
    query(collection(db, 'subscriptions'), where(placeField, '==', placeId))
  )
  if (!existing.empty) {
    const docSnap = existing.docs[0]
    const data = docSnap.data()
    const trimmedName = String(name || '').trim()
    const patch = {}
    if (trimmedName && data.name !== trimmedName) patch.name = trimmedName
    if (userId && data.userId !== userId) patch.userId = userId
    if (Object.keys(patch).length) {
      patch.updatedAt = serverTimestamp()
      await updateDoc(docSnap.ref, patch)
    }
    return { id: docSnap.id, ...data, ...patch }
  }

  const ref = await addDoc(collection(db, 'subscriptions'), {
    restaurantId,
    mallId,
    storeId,
    userId,
    name: String(name || '').trim() || '—',
    type,
    ...defaultSubscriptionDates(),
    createdAt: serverTimestamp(),
  })
  return { id: ref.id, type, name, restaurantId, mallId, storeId, userId }
}

function pickBestSubscription(group) {
  return group.sort((a, b) => {
    const endsDiff =
      new Date(b.endsAt || 0).getTime() - new Date(a.endsAt || 0).getTime()
    if (endsDiff !== 0) return endsDiff
    return String(b.id).localeCompare(String(a.id))
  })[0]
}

async function cleanupOrphanSubscriptions(rows, { restaurantIds, mallIds, storeIds }) {
  const db = requireDb()
  const deleteIds = []
  const kept = []

  for (const row of rows) {
    if (row.restaurantId && !restaurantIds.has(row.restaurantId)) {
      deleteIds.push(row.id)
      continue
    }
    if (row.mallId && !mallIds.has(row.mallId)) {
      deleteIds.push(row.id)
      continue
    }
    if (row.storeId && !storeIds.has(row.storeId)) {
      deleteIds.push(row.id)
      continue
    }
    if (row.type === 'restaurant' && !row.restaurantId) {
      deleteIds.push(row.id)
      continue
    }
    if (row.type === 'mall' && !row.mallId) {
      deleteIds.push(row.id)
      continue
    }
    if (row.type === 'store' && !row.storeId) {
      deleteIds.push(row.id)
      continue
    }
    kept.push(row)
  }

  if (deleteIds.length) {
    await Promise.all(
      deleteIds.map((id) => deleteDoc(doc(db, 'subscriptions', id)))
    )
  }

  return kept
}

export async function deleteSubscriptionsForPlace({
  restaurantId = null,
  mallId = null,
  storeId = null,
} = {}) {
  const db = requireDb()
  const field = restaurantId ? 'restaurantId' : mallId ? 'mallId' : storeId ? 'storeId' : null
  const value = restaurantId || mallId || storeId
  if (!field || !value) return

  const snap = await getDocs(
    query(collection(db, 'subscriptions'), where(field, '==', value))
  )
  if (snap.empty) return
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)))
}

async function cleanupDuplicateSubscriptions(rows) {
  const db = requireDb()
  const groups = new Map()

  for (const row of rows) {
    const key = subscriptionPlaceKey(row)
    if (key.startsWith('id:')) continue
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(row)
  }

  const kept = []
  const deleteIds = new Set()

  for (const group of groups.values()) {
    const best = pickBestSubscription([...group])
    kept.push(best)
    for (const row of group) {
      if (row.id !== best.id) deleteIds.add(row.id)
    }
  }

  for (const row of rows) {
    const key = subscriptionPlaceKey(row)
    if (key.startsWith('id:') && !deleteIds.has(row.id)) {
      kept.push(row)
    }
  }

  if (deleteIds.size) {
    await Promise.all(
      [...deleteIds].map((id) => deleteDoc(doc(db, 'subscriptions', id)))
    )
  }

  return dedupeSubscriptions(kept)
}

export async function syncAllSubscriptions() {
  const [{ listRestaurants }, { listMalls }, { listStores }] = await Promise.all([
    import('./restaurants.js'),
    import('./malls.js'),
    import('./stores.js'),
  ])

  const [restaurants, malls, stores] = await Promise.all([
    listRestaurants(),
    listMalls(),
    listStores(),
  ])

  const restaurantIds = new Set(restaurants.map((place) => place.id))
  const mallIds = new Set(malls.map((place) => place.id))
  const storeIds = new Set(stores.map((place) => place.id))

  await Promise.all([
    ...restaurants.map((place) =>
      ensureSubscriptionForPlace({
        type: 'restaurant',
        name: place.name,
        restaurantId: place.id,
        userId: place.ownerId || null,
      })
    ),
    ...malls.map((place) =>
      ensureSubscriptionForPlace({
        type: 'mall',
        name: place.name,
        mallId: place.id,
      })
    ),
    ...stores.map((place) =>
      ensureSubscriptionForPlace({
        type: 'store',
        name: place.name,
        storeId: place.id,
      })
    ),
  ])

  const db = requireDb()
  const snap = await getDocs(collection(db, 'subscriptions'))
  let rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
  rows = await cleanupOrphanSubscriptions(rows, { restaurantIds, mallIds, storeIds })
  return cleanupDuplicateSubscriptions(rows)
}

export async function renewSubscription(subscriptionId, { days = 30 } = {}) {
  const db = requireDb()
  const endsAt = new Date(Date.now() + Number(days) * 24 * 60 * 60 * 1000)
  const renewLabel = endsAt.toLocaleDateString('ar', {
    day: 'numeric',
    month: 'long',
  })

  await updateDoc(doc(db, 'subscriptions', subscriptionId), {
    status: 'active',
    endsAt: endsAt.toISOString(),
    renew: renewLabel,
    renewedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  return { endsAt: endsAt.toISOString(), renew: renewLabel }
}

export async function getSubscriptionForRestaurant(restaurantId) {
  if (!restaurantId) return null
  const db = requireDb()
  const queries = [
    query(collection(db, 'subscriptions'), where('restaurantId', '==', restaurantId)),
    query(collection(db, 'subscriptions'), where('mallId', '==', restaurantId)),
    query(collection(db, 'subscriptions'), where('storeId', '==', restaurantId)),
  ]
  for (const q of queries) {
    const snap = await getDocs(q)
    if (!snap.empty) {
      const d = snap.docs[0]
      return { id: d.id, ...d.data() }
    }
  }
  return null
}
