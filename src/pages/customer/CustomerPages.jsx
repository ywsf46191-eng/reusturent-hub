import { useEffect, useMemo, useState } from 'react'

import { Link, useParams } from 'react-router-dom'

import { useAuth } from '../../context/AuthContext'
import { ChangePasswordForm } from '../../components/ChangePasswordForm'

import {

  CATEGORIES,

  MALL_CATEGORIES,

  MALL_ITEMS,

  MALL_SHOP_CATEGORIES,

  MALLS,

  MENU_ITEMS,

  NOTIFICATIONS,

  ORDERS,

  RESTAURANTS,

  STORE_CATEGORIES,

  STORE_ITEMS,

  STORE_SHOP_CATEGORIES,

  STORES,

} from '../../data/mock'

import { AddToCartButton, EmptyState, StatusBadge } from '../../components/ui'
import { Modal } from '../../components/Modal'
import { PlaceListing } from './PlaceListing'
import {
  FiHeadphones,
  FiHelpCircle,
  FiMail,
  FiMapPin,
  FiMessageSquare,
  FiPhone,
  FiSend,
  FiTag,
  FiTruck,
  FiUser,
} from '../../components/icons'

import { getSupportSettings, subscribeRestaurant } from '../../services/restaurants'
import { getMall, subscribeMallItems, subscribeMalls } from '../../services/malls'
import { getStore, subscribeStoreItems, subscribeStores } from '../../services/stores'

import { subscribeMenuItems } from '../../services/menu'
import { subscribeMenuCategories } from '../../services/menuCategories'
import { availabilityLabel, isItemAvailableNow } from '../../utils/availability'
import { printInvoice } from '../../utils/invoice'
import { formatOrderDate } from '../../utils/dateRange'
import { cancelCustomerOrder, listCustomerOrders, normalizeCustomerOrder } from '../../services/orders'
import { useRestaurants } from '../../hooks/useRestaurants'
import {
  createSupportTicket,
  markNotificationsRead,
  subscribeNotifications,
} from '../../services/admin'

const ALL_ITEMS_CATEGORY = { id: '__all__', name: 'الكل' }

function deriveCategories(items, restaurantCategories) {
  const idsWithItems = new Set(items.map((item) => item.categoryId).filter(Boolean))
  const matched = (restaurantCategories || []).filter((category) => idsWithItems.has(category.id))
  if (matched.length) return matched
  if (items.length) return [ALL_ITEMS_CATEGORY]
  return []
}



function PlaceDetailPage({

  place,

  backTo,

  backLabel,

  allCategories,

  items,

  placeKey,

  onAddToCart,

  emptyCategoriesText = 'لا توجد أقسام في قائمة هذا المكان بعد',

}) {

  const categories = useMemo(

    () => deriveCategories(items, allCategories),

    [items, allCategories]

  )

  const [cat, setCat] = useState(categories[0]?.id || '')
  const [selectedItem, setSelectedItem] = useState(null)

  useEffect(() => {

    if (categories.length && !categories.find((c) => c.id === cat)) {

      setCat(categories[0].id)

    }

  }, [categories, cat])



  const showCategoryTabs = categories.length > 0 && categories[0].id !== ALL_ITEMS_CATEGORY.id
  const showItems = items.length > 0 || categories.length > 0
  const filtered = items.filter((item) => {
    const belongs = !item[placeKey] || item[placeKey] === place.id
    if (!belongs) return false
    if (cat === ALL_ITEMS_CATEGORY.id) return true
    if (!cat) return !showCategoryTabs
    return item.categoryId === cat
  })



  return (

    <div>

      <div className="section-head">

        <Link to={backTo} className="back-link">

          {backLabel}

        </Link>

      </div>

      <div

        className="hero-banner"

        style={{

          backgroundImage: `url(${place.logoUrl || place.image})`,

          backgroundSize: 'cover',

          backgroundPosition: 'center',

        }}

      />

      <h2 style={{ marginTop: 0 }}>{place.name}</h2>

      <div className="muted" style={{ marginBottom: 12 }}>

        {place.category} · ⭐ {place.rating} · ⏱ {place.time} · أدنى طلب {place.minOrder} شيكل

      </div>



      {showCategoryTabs && (
      <div className="tabs">

        {categories.map((c) => (

          <button

            key={c.id}

            className={`tab${cat === c.id ? ' active' : ''}`}

            onClick={() => setCat(c.id)}

          >

            {c.name}

          </button>

        ))}

      </div>
      )}



      {!showItems && (
        <EmptyState text={emptyCategoriesText} />
      )}

      {showItems && (
      <div className="menu-grid">

        {filtered.map((item) => (

          <article
            key={item.id}
            className="card menu-card menu-card-tappable"
            onClick={() => setSelectedItem(item)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setSelectedItem(item)
              }
            }}
            role="button"
            tabIndex={0}
          >
            <div className="menu-card-media">
              {item.image ? (
                <img src={item.image} alt={item.name} />
              ) : (
                <div className="menu-thumb" />
              )}
            </div>
            <div className="menu-card-body">
              <strong className="menu-card-title">{item.name}</strong>
              <p className="muted menu-card-desc">{item.description}</p>
              <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>
                {availabilityLabel(item)}
              </div>
              <div className="menu-card-footer">
                <div className="menu-card-price">{item.price} شيكل</div>
                <AddToCartButton
                  onAdd={(cartItem, e) => {
                    e?.stopPropagation?.()
                    if (!isItemAvailableNow(cartItem)) {
                      window.alert(`هذا الصنف غير متاح الآن. ${availabilityLabel(cartItem)}`)
                      return
                    }
                    onAddToCart(cartItem)
                  }}
                  item={item}
                />
              </div>
            </div>
          </article>

        ))}

        {filtered.length === 0 && (
          <EmptyState text="لا توجد أصناف في هذا القسم" />
        )}
      </div>
      )}

      <Modal
        open={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={selectedItem?.name}
        className="item-modal"
      >
        {selectedItem && (
          <div className="item-modal-content">
            <div className="item-modal-media">
              {selectedItem.image ? (
                <img src={selectedItem.image} alt={selectedItem.name} />
              ) : (
                <div className="menu-thumb" />
              )}
            </div>
            <p className="item-modal-desc">{selectedItem.description}</p>
            <div className="item-modal-footer">
              <strong className="item-modal-price">{selectedItem.price} شيكل</strong>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  if (!isItemAvailableNow(selectedItem)) {
                    window.alert(`هذا الصنف غير متاح الآن. ${availabilityLabel(selectedItem)}`)
                    return
                  }
                  onAddToCart(selectedItem)
                  setSelectedItem(null)
                }}
              >
                إضافة للسلة
              </button>
            </div>
          </div>
        )}
      </Modal>

    </div>

  )

}



export function RestaurantsPage() {

  const { user } = useAuth()
  const { items, loading } = useRestaurants()

  if (loading) {
    return <p className="page-sub">جارٍ تحميل المطاعم...</p>
  }

  return (

    <PlaceListing

      title="المطاعم"

      subtitle={`مرحبا، ${user?.name?.split(' ')[0] || 'أحمد'}`}

      items={items}

      categories={CATEGORIES}

      searchPlaceholder="ابحث عن مطعم بالاسم..."

      linkPrefix="/app/restaurant"

      resultsTitle="أسماء المطاعم"

      promo="اضغط على المطعم لعرض الأقسام والأصناف"

    />

  )

}



export function MallsPage() {
  const { user, isFirebaseConfigured } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setItems(MALLS)
      setLoading(false)
      return undefined
    }
    return subscribeMalls((data) => {
      setItems(data.filter((m) => m.active !== false))
      setLoading(false)
    })
  }, [isFirebaseConfigured])

  if (loading) {
    return <p className="page-sub">جارٍ تحميل المولات...</p>
  }

  return (
    <PlaceListing
      title="المولات"
      subtitle={`مرحبا، ${user?.name?.split(' ')[0] || 'أحمد'}`}
      items={items}

      categories={MALL_CATEGORIES}

      searchPlaceholder="ابحث عن مول بالاسم..."

      linkPrefix="/app/mall"

      resultsTitle="أسماء المولات"

      promo="اضغط على المول لعرض الأقسام والمنتجات"

      showBackLink

      backTo="/app"

      backLabel="← رجوع للمطاعم"

    />

  )

}



export function StoresPage() {
  const { user, isFirebaseConfigured } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setItems(STORES)
      setLoading(false)
      return undefined
    }
    return subscribeStores((data) => {
      setItems(data.filter((s) => s.active !== false))
      setLoading(false)
    })
  }, [isFirebaseConfigured])

  if (loading) {
    return <p className="page-sub">جارٍ تحميل المتاجر...</p>
  }

  return (
    <PlaceListing
      title="المتاجر"
      subtitle={`مرحبا، ${user?.name?.split(' ')[0] || 'أحمد'}`}
      items={items}

      categories={STORE_CATEGORIES}

      searchPlaceholder="ابحث عن متجر بالاسم..."

      linkPrefix="/app/store"

      resultsTitle="أسماء المتاجر"

      promo="اضغط على المتجر لعرض الأقسام والمنتجات"

      showBackLink

      backTo="/app"

      backLabel="← رجوع للمطاعم"

    />

  )

}



export function RestaurantMenuPage() {

  const { id } = useParams()

  const { addToCart, isFirebaseConfigured } = useAuth()

  const [restaurant, setRestaurant] = useState(

    RESTAURANTS.find((r) => r.id === id) || null

  )

  const [menu, setMenu] = useState(
    MENU_ITEMS.filter((m) => m.restaurantId === id)
  )

  const [categories, setCategories] = useState([])
  const [missing, setMissing] = useState(false)
  const [loadingPlace, setLoadingPlace] = useState(Boolean(isFirebaseConfigured))



  useEffect(() => {

    if (!isFirebaseConfigured) {
      setLoadingPlace(false)
      return undefined
    }

    setMissing(false)
    setLoadingPlace(true)

    const unsubRestaurant = subscribeRestaurant(id, (found) => {
      setLoadingPlace(false)
      if (found && found.active !== false) {
        setRestaurant(found)
        setMissing(false)
      } else {
        setRestaurant(null)
        setMissing(true)
      }
    })

    const unsubMenu = subscribeMenuItems(id, (data) => {
      setMenu(data)
    })

    const unsubCategories = subscribeMenuCategories(id, setCategories)

    return () => {
      unsubRestaurant()
      unsubMenu()
      unsubCategories()
    }

  }, [id, isFirebaseConfigured])

  if (loadingPlace) {
    return <p className="page-sub">جارٍ تحميل المطعم...</p>
  }

  if (missing || !restaurant) {
    return (
      <div>
        <Link to="/app" className="back-link">← رجوع للمطاعم</Link>
        <EmptyState text="هذا المطعم غير متاح أو تم حذفه" />
      </div>
    )
  }



  return (

    <PlaceDetailPage

      place={restaurant}

      backTo="/app"

      backLabel="← رجوع للمطاعم"

      allCategories={categories}

      items={menu}

      placeKey="restaurantId"

      emptyCategoriesText="لا توجد أقسام في قائمة هذا المطعم بعد"

      onAddToCart={(item) =>

        addToCart({

          ...item,

          restaurantId: restaurant.id,

          restaurantName: restaurant.name,

        })

      }

    />

  )

}



export function MallShopPage() {
  const { id } = useParams()
  const { addToCart, isFirebaseConfigured } = useAuth()
  const [mall, setMall] = useState(null)
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const fallback = MALLS.find((s) => s.id === id) || MALLS[0]
      setMall(fallback)
      setProducts(
        MALL_ITEMS.filter((item) => item.mallId === fallback.id || item.storeId === fallback.id)
      )
      setCategories(MALL_SHOP_CATEGORIES)
      setLoading(false)
      return undefined
    }

    let cancelled = false
    setLoading(true)
    setCategories([])
    setProducts([])

    getMall(id)
      .then((found) => {
        if (cancelled) return
        setMall(found && found.active !== false ? found : null)
      })
      .catch(() => {
        if (!cancelled) setMall(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    const unsubItems = subscribeMallItems(id, (rows) => {
      if (!cancelled) setProducts(rows)
    })
    const unsubCategories = subscribeMenuCategories(id, (rows) => {
      if (!cancelled) setCategories(rows)
    })

    return () => {
      cancelled = true
      unsubItems()
      unsubCategories()
    }
  }, [id, isFirebaseConfigured])

  if (loading) {
    return <p className="page-sub">جارٍ تحميل المول...</p>
  }

  if (!mall) {
    return <EmptyState text="المول غير موجود أو تم حذفه" />
  }

  return (
    <PlaceDetailPage
      place={mall}
      backTo="/app/malls"
      backLabel="← رجوع للمولات"
      allCategories={categories}
      items={products.map((p) => ({ ...p, mallId: p.mallId || mall.id }))}
      placeKey="mallId"
      emptyCategoriesText="لا توجد أقسام في قائمة هذا المول بعد"
      onAddToCart={(item) =>
        addToCart({
          ...item,
          restaurantId: mall.id,
          restaurantName: mall.name,
        })
      }
    />
  )
}



export function StoreShopPage() {
  const { id } = useParams()
  const { addToCart, isFirebaseConfigured } = useAuth()
  const [store, setStore] = useState(null)
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const fallback = STORES.find((m) => m.id === id) || STORES[0]
      setStore(fallback)
      setProducts(STORE_ITEMS.filter((item) => item.storeId === fallback.id))
      setCategories(STORE_SHOP_CATEGORIES)
      setLoading(false)
      return undefined
    }

    let cancelled = false
    setLoading(true)
    setCategories([])
    setProducts([])

    getStore(id)
      .then((found) => {
        if (cancelled) return
        setStore(found && found.active !== false ? found : null)
      })
      .catch(() => {
        if (!cancelled) setStore(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    const unsubItems = subscribeStoreItems(id, (rows) => {
      if (!cancelled) setProducts(rows)
    })
    const unsubCategories = subscribeMenuCategories(id, (rows) => {
      if (!cancelled) setCategories(rows)
    })

    return () => {
      cancelled = true
      unsubItems()
      unsubCategories()
    }
  }, [id, isFirebaseConfigured])

  if (loading) {
    return <p className="page-sub">جارٍ تحميل المتجر...</p>
  }

  if (!store) {
    return <EmptyState text="المتجر غير موجود أو تم حذفه" />
  }

  return (
    <PlaceDetailPage
      place={store}
      backTo="/app/stores"
      backLabel="← رجوع للمتاجر"
      allCategories={categories}
      items={products.map((p) => ({ ...p, storeId: p.storeId || store.id }))}
      placeKey="storeId"
      emptyCategoriesText="لا توجد أقسام في قائمة هذا المتجر بعد"
      onAddToCart={(item) =>
        addToCart({
          ...item,
          restaurantId: store.id,
          restaurantName: store.name,
        })
      }
    />
  )
}



export function TrackPage() {

  const active = ORDERS.find((o) => o.status === 'delivering')



  return (

    <div>

      <h2 className="page-title">تتبع الطلب</h2>

      <p className="page-sub">تابع طلبك الحالي لحظة بلحظة</p>

      {active ? (

        <div className="card" style={{ padding: 18, marginTop: 16 }}>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>

            <div>

              <strong>{active.restaurant}</strong>

              <div className="muted">{active.id}</div>

            </div>

            <StatusBadge status={active.status} />

          </div>

          <div className="chart-placeholder" style={{ margin: '18px 0' }}>

            خريطة التتبع المباشر — جاهزة للربط مع Firebase / Maps

          </div>

          <div className="list">

            <div>السائق: {active.driver}</div>

            <div>العنوان: {active.address}</div>

            <div>المسافة: {active.distance}</div>

            <div style={{ color: 'var(--orange)', fontWeight: 800 }}>

              {active.total} شيكل

            </div>

          </div>

        </div>

      ) : (

        <EmptyState text="لا يوجد طلب قيد التوصيل الآن" />

      )}

    </div>

  )

}



export function AccountPage() {
  const { user, isFirebaseConfigured } = useAuth()
  const [tab, setTab] = useState('orders')
  const [orders, setOrders] = useState([])
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [ordersError, setOrdersError] = useState('')
  const [cancelingId, setCancelingId] = useState('')

  useEffect(() => {
    if (tab === 'wallet') setTab('orders')
  }, [tab])

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!isFirebaseConfigured || !user?.uid) {
        if (!cancelled) {
          setOrders([])
          setOrdersError('')
        }
        return
      }
      setLoadingOrders(true)
      setOrdersError('')
      try {
        const rows = await listCustomerOrders(user.uid)
        if (!cancelled) setOrders(rows)
      } catch (err) {
        if (!cancelled) {
          setOrders([])
          setOrdersError(err.message || 'تعذر تحميل الطلبات من السيرفر')
        }
      } finally {
        if (!cancelled) setLoadingOrders(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [user, isFirebaseConfigured])

  const formatItems = (order) => {
    const items = order.items
    if (typeof items === 'string') return items
    return (items || [])
      .map((item) =>
        typeof item === 'string' ? item : `${item.name} × ${item.qty || 1}`
      )
      .join('، ')
  }

  return (
    <div>
      <div className="profile-banner">
        <div className="avatar">{(user?.name || 'ح')[0]}</div>
        <div>
          <h2 style={{ margin: 0 }}>{user?.name || 'حسابي'}</h2>
          <div>{user?.email || '—'}</div>
          <div>{user?.phone || '—'}</div>
        </div>
      </div>

      <div className="stats">
        <div className="card stat">
          <span className="muted">طلب</span>
          <strong>{orders.length}</strong>
        </div>
        {user?.rating != null && (
          <div className="card stat">
            <span className="muted">تقييم</span>
            <strong>{user.rating}</strong>
          </div>
        )}
      </div>

      <div className="tabs">
        {[
          ['orders', 'الطلبات'],
          ['account', 'الحساب'],
        ].map(([id, label]) => (
          <button
            key={id}
            className={`tab${tab === id ? ' active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="list">
          {loadingOrders && <p className="muted">جارٍ تحميل الطلبات...</p>}
          {ordersError && (
            <div className="card" style={{ padding: 12, color: 'var(--danger)' }}>
              {ordersError}
            </div>
          )}
          {!loadingOrders && !ordersError && orders.length === 0 && (
            <EmptyState text="لا توجد طلبات بعد — اطلب من أي مطعم وستُحفظ طلباتك هنا على السيرفر" />
          )}
          {orders.map((o) => (
            <div
              key={o.id}
              className="card"
              style={{
                padding: 14,
                display: 'flex',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <strong>{o.restaurantName || o.restaurant || 'مطعم'}</strong>
                <div className="muted">
                  {formatOrderDate(o)} • {String(o.id).slice(-6).toUpperCase()}
                </div>
                <div className="muted">{formatItems(o)}</div>
                <div style={{ color: 'var(--orange)', fontWeight: 800 }}>{o.total} شيكل</div>
              </div>
              <div style={{ textAlign: 'left' }}>
                <StatusBadge status={o.status} />
                <div style={{ marginTop: 10, display: 'grid', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      try {
                        printInvoice(normalizeCustomerOrder(o), {
                          restaurantName: o.restaurantName || o.restaurant || 'المطعم',
                        })
                      } catch (err) {
                        window.alert(err.message || 'تعذر فتح الفاتورة للطباعة')
                      }
                    }}
                  >
                    عرض / طباعة الفاتورة
                  </button>
                  {o.status === 'new' && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={cancelingId === o.id}
                      onClick={async () => {
                        if (!window.confirm('هل تريد إلغاء هذا الطلب؟')) return
                        setCancelingId(o.id)
                        try {
                          await cancelCustomerOrder(o.id)
                          setOrders((prev) =>
                            prev.map((row) => (row.id === o.id ? { ...row, status: 'canceled' } : row))
                          )
                        } catch (err) {
                          window.alert(err.message || 'تعذر إلغاء الطلب')
                        } finally {
                          setCancelingId('')
                        }
                      }}
                    >
                      {cancelingId === o.id ? 'جارٍ الإلغاء...' : 'إلغاء الطلب'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'account' && (
        <div>
          <div className="card" style={{ padding: 16 }}>
            <p>
              <strong>المنطقة:</strong> {user?.region || 'الرياض'}
            </p>
            <p>
              <strong>المنطقة الفرعية:</strong> {user?.subRegion || 'النزهة'}
            </p>
            <p>
              <strong>العنوان:</strong> {user?.address || 'شارع الأمير محمد'}
            </p>
          </div>
          <ChangePasswordForm />
        </div>
      )}
    </div>
  )
}



export function NotificationsPage() {
  const { user, isFirebaseConfigured } = useAuth()
  const [items, setItems] = useState([])

  useEffect(() => {
    if (!isFirebaseConfigured || !user?.uid) {
      setItems(NOTIFICATIONS)
      return undefined
    }
    return subscribeNotifications(user.uid, setItems)
  }, [user, isFirebaseConfigured])

  const formatTime = (n) => {
    if (n.time) return n.time
    const raw = n.createdAt
    if (!raw) return ''
    const date = typeof raw.toDate === 'function' ? raw.toDate() : new Date(raw)
    if (Number.isNaN(date.getTime())) return ''
    return date.toLocaleString('ar')
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="page-title">الإشعارات</h2>
        <button
          className="btn btn-outline"
          onClick={() => {
            if (isFirebaseConfigured) {
              markNotificationsRead(items).catch(() => {})
            }
            setItems((prev) => prev.map((n) => ({ ...n, unread: false })))
          }}
        >
          تحديد الكل كمقروء
        </button>
      </div>
      <div className="list" style={{ marginTop: 16 }}>
        {items.length === 0 && <EmptyState text="لا توجد إشعارات حالياً" />}
        {items.map((n) => (
          <div key={n.id} className={`card notif${n.unread ? ' unread' : ''}`}>
            <div>
              {n.type === 'success'
                ? '✅'
                : n.type === 'offer'
                  ? '🏷️'
                  : n.type === 'delivery'
                    ? '🚚'
                    : 'ℹ️'}
            </div>
            <div>
              <strong>{n.title}</strong>
              <div className="muted">{n.body}</div>
              <div className="muted">{formatTime(n)}</div>
            </div>
            {n.unread ? <div className="dot" /> : <span />}
          </div>
        ))}
      </div>
    </div>
  )
}



export function SupportPage() {
  const { user, isFirebaseConfigured } = useAuth()
  const [settings, setSettings] = useState(() => ({
    title: 'الدعم',
    subtitle: 'كيف يمكننا مساعدتك؟ نحن هنا على مدار الساعة',
    phone: '050-123-4567',
    email: 'support@restauranthub.com',
    faqTitle: 'الأسئلة الشائعة',
    faqText: 'إجابات سريعة لأكثر المشاكل',
    formTitle: 'أرسل رسالة',
    formSubtitle: 'صف مشكلتك وسنرد عليك خلال 24 ساعة',
  }))
  const [subject, setSubject] = useState('')
  const [details, setDetails] = useState('')
  const [sending, setSending] = useState(false)
  const [supportMsg, setSupportMsg] = useState('')

  useEffect(() => {
    let cancelled = false
    getSupportSettings()
      .then((data) => {
        if (!cancelled && data) setSettings(data)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const sendTicket = async () => {
    if (!subject.trim() || !details.trim()) {
      setSupportMsg('اكتب الموضوع والتفاصيل قبل الإرسال')
      return
    }
    if (!isFirebaseConfigured || !user?.uid) {
      setSupportMsg('سجّل الدخول مع تفعيل Firebase لإرسال الرسالة')
      return
    }
    setSending(true)
    setSupportMsg('')
    try {
      await createSupportTicket({
        userId: user.uid,
        subject: subject.trim(),
        body: details.trim(),
        email: user.email,
        name: user.name,
      })
      setSubject('')
      setDetails('')
      setSupportMsg('تم إرسال رسالتك — سنراجعها من لوحة الإدارة')
    } catch (err) {
      setSupportMsg(err.message || 'تعذر إرسال الرسالة')
    } finally {
      setSending(false)
    }
  }

  const phoneHref = `tel:${String(settings.phone || '').replace(/\s+/g, '')}`
  const mailHref = `mailto:${settings.email || ''}`

  return (
    <div className="support-page">
      <div className="page-header-card framed-card">
        <span className="page-header-icon">
          <FiHeadphones size={28} aria-hidden />
        </span>
        <div>
          <h2 className="page-title">{settings.title}</h2>
          <p className="page-sub">{settings.subtitle}</p>
        </div>
      </div>

      <div className="support-channels">
        <a href={phoneHref} className="support-channel framed-card">
          <span className="support-channel-icon">
            <FiPhone size={22} aria-hidden />
          </span>
          <div>
            <strong>اتصل بنا</strong>
            <span className="muted">{settings.phone}</span>
          </div>
        </a>
        <a href={mailHref} className="support-channel framed-card">
          <span className="support-channel-icon">
            <FiMail size={22} aria-hidden />
          </span>
          <div>
            <strong>راسلنا</strong>
            <span className="muted">{settings.email}</span>
          </div>
        </a>
        <div className="support-channel framed-card">
          <span className="support-channel-icon">
            <FiHelpCircle size={22} aria-hidden />
          </span>
          <div>
            <strong>{settings.faqTitle}</strong>
            <span className="muted">{settings.faqText}</span>
          </div>
        </div>
      </div>

      <div className="card support-form-card framed-card">
        <div className="support-form-head">
          <span className="support-form-head-icon">
            <FiMessageSquare size={22} aria-hidden />
          </span>
          <div>
            <h3>{settings.formTitle}</h3>
            <p className="muted">{settings.formSubtitle}</p>
          </div>
        </div>

        <div className="field field-framed">
          <label className="field-label">
            <FiMessageSquare size={16} aria-hidden />
            الموضوع
          </label>
          <input
            className="input-framed"
            placeholder="مثال: مشكلة في طلب"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
        </div>

        <div className="field field-framed">
          <label className="field-label">
            <FiHelpCircle size={16} aria-hidden />
            التفاصيل
          </label>
          <textarea
            className="input-framed"
            rows={5}
            placeholder="اكتب رسالتك هنا..."
            value={details}
            onChange={(e) => setDetails(e.target.value)}
          />
        </div>

        {supportMsg && (
          <p className="muted" style={{ color: supportMsg.includes('تم إرسال') ? 'var(--success)' : 'var(--danger)' }}>
            {supportMsg}
          </p>
        )}

        <button
          type="button"
          className="btn btn-primary btn-with-icon"
          onClick={sendTicket}
          disabled={sending}
        >
          <FiSend size={18} aria-hidden />
          {sending ? 'جارٍ الإرسال...' : 'إرسال الرسالة'}
        </button>
      </div>
    </div>
  )
}



export const HomePage = RestaurantsPage


