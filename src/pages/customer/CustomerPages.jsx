import { useEffect, useMemo, useState } from 'react'

import { Link, useParams } from 'react-router-dom'

import { useAuth } from '../../context/AuthContext'

import {

  CATEGORIES,

  MALL_CATEGORIES,

  MALL_ITEMS,

  MALL_SHOP_CATEGORIES,

  MALLS,

  MENU_CATEGORIES,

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

import { getSupportSettings, listRestaurants } from '../../services/restaurants'

import { listMenuItems } from '../../services/menu'
import { availabilityLabel, isItemAvailableNow } from '../../utils/availability'
import { printInvoice } from '../../utils/invoice'
import { listCustomerOrders } from '../../services/orders'

function deriveCategories(items, allCategories) {

  const ids = [...new Set(items.map((item) => item.categoryId))]

  const matched = allCategories.filter((c) => ids.includes(c.id))

  return matched.length ? matched : allCategories

}



function PlaceDetailPage({

  place,

  backTo,

  backLabel,

  allCategories,

  items,

  placeKey,

  onAddToCart,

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



  const filtered = items.filter(

    (item) => item[placeKey] === place.id && item.categoryId === cat

  )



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

        {filtered.length === 0 && <EmptyState text="لا توجد أصناف في هذا التصنيف" />}

      </div>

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

  const { user, isFirebaseConfigured } = useAuth()

  const [items, setItems] = useState(RESTAURANTS)



  useEffect(() => {

    if (!isFirebaseConfigured) {
      setItems(
        RESTAURANTS.map((r) => {
          try {
            const raw = localStorage.getItem(`rh_cuisine_${r.id}`)
            if (raw) {
              const local = JSON.parse(raw)
              const cuisine = local.cuisineType || local.categoryId || r.cuisineType
              return {
                ...r,
                cuisineType: cuisine,
                categoryId: cuisine,
                category: local.category || CATEGORIES.find((c) => c.id === cuisine)?.name || r.category,
              }
            }
          } catch {
            /* ignore */
          }
          return r
        })
      )
      return
    }

    listRestaurants()

      .then((data) => {

        if (data.length) {
          setItems(
            data.map((r) => {
              const cuisine = r.cuisineType || r.categoryId || 'mixed'
              return {
                ...r,
                logoUrl: r.logoUrl || r.logo || r.image || '',
                category: r.category || CATEGORIES.find((c) => c.id === cuisine)?.name || 'مطعم',
                categoryId: cuisine,
                cuisineType: cuisine,
              }
            })
          )
        }

      })

      .catch(() => {})

  }, [isFirebaseConfigured])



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

  const { user } = useAuth()



  return (

    <PlaceListing

      title="المولات"

      subtitle={`مرحبا، ${user?.name?.split(' ')[0] || 'أحمد'}`}

      items={MALLS}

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

  const { user } = useAuth()



  return (

    <PlaceListing

      title="المتاجر"

      subtitle={`مرحبا، ${user?.name?.split(' ')[0] || 'أحمد'}`}

      items={STORES}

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

    RESTAURANTS.find((r) => r.id === id) || RESTAURANTS[0]

  )

  const [menu, setMenu] = useState(

    MENU_ITEMS.filter((m) => m.restaurantId === (id || 'r1'))

  )



  useEffect(() => {

    if (!isFirebaseConfigured) return

    listRestaurants()

      .then((data) => {

        const found = data.find((r) => r.id === id)

        if (found) setRestaurant(found)

      })

      .catch(() => {})

    listMenuItems(id)

      .then((data) => {

        if (data.length) setMenu(data)

      })

      .catch(() => {})

  }, [id, isFirebaseConfigured])



  return (

    <PlaceDetailPage

      place={restaurant}

      backTo="/app"

      backLabel="← رجوع للمطاعم"

      allCategories={MENU_CATEGORIES}

      items={menu}

      placeKey="restaurantId"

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

  const { addToCart } = useAuth()

  const mall = MALLS.find((s) => s.id === id) || MALLS[0]

  const products = MALL_ITEMS.filter((item) => item.mallId === mall.id || item.storeId === mall.id)



  return (

    <PlaceDetailPage

      place={mall}

      backTo="/app/malls"

      backLabel="← رجوع للمولات"

      allCategories={MALL_SHOP_CATEGORIES}

      items={products.map((p) => ({ ...p, mallId: p.mallId || mall.id }))}

      placeKey="mallId"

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

  const { addToCart } = useAuth()

  const store = STORES.find((m) => m.id === id) || STORES[0]

  const products = STORE_ITEMS.filter((item) => item.storeId === store.id)



  return (

    <PlaceDetailPage

      place={store}

      backTo="/app/stores"

      backLabel="← رجوع للمتاجر"

      allCategories={STORE_SHOP_CATEGORIES}

      items={products}

      placeKey="storeId"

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
  const [orders, setOrders] = useState(ORDERS)
  const [loadingOrders, setLoadingOrders] = useState(false)

  useEffect(() => {
    if (tab === 'wallet') setTab('orders')
  }, [tab])

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!isFirebaseConfigured || !user?.uid) {
        setOrders(ORDERS)
        return
      }
      setLoadingOrders(true)
      try {
        const rows = await listCustomerOrders(user.uid)
        if (!cancelled) setOrders(rows.length ? rows : ORDERS)
      } catch {
        if (!cancelled) setOrders(ORDERS)
      } finally {
        if (!cancelled) setLoadingOrders(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [user, isFirebaseConfigured])

  return (
    <div>
      <div className="profile-banner">
        <div className="avatar">{(user?.name || 'أ')[0]}</div>
        <div>
          <h2 style={{ margin: 0 }}>{user?.name || 'أحمد محمد السعيد'}</h2>
          <div>{user?.email || 'ahmed@example.com'}</div>
          <div>{user?.phone || '0501234567'}</div>
        </div>
      </div>

      <div className="stats">
        <div className="card stat">
          <span className="muted">طلب</span>
          <strong>{orders.length}</strong>
        </div>
        <div className="card stat">
          <span className="muted">تقييم</span>
          <strong>{user?.rating ?? 4.8}</strong>
        </div>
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
                  {o.date || o.id} • {String(o.id).slice(-6).toUpperCase()}
                </div>
                <div className="muted">
                  {typeof o.items === 'string'
                    ? o.items
                    : (o.items || [])
                        .map((item) =>
                          typeof item === 'string' ? item : `${item.name} × ${item.qty || 1}`
                        )
                        .join('، ')}
                </div>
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
                        printInvoice(o, {
                          restaurantName: o.restaurantName || o.restaurant || 'المطعم',
                        })
                      } catch (err) {
                        window.alert(err.message || 'تعذر فتح الفاتورة للطباعة')
                      }
                    }}
                  >
                    عرض / طباعة الفاتورة
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'account' && (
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
      )}
    </div>
  )
}



export function NotificationsPage() {

  const [items, setItems] = useState(NOTIFICATIONS)



  return (

    <div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>

        <h2 className="page-title">الإشعارات</h2>

        <button

          className="btn btn-outline"

          onClick={() => setItems((prev) => prev.map((n) => ({ ...n, unread: false })))}

        >

          تحديد الكل كمقروء

        </button>

      </div>

      <div className="list" style={{ marginTop: 16 }}>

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

              <div className="muted">{n.time}</div>

            </div>

            {n.unread ? <div className="dot" /> : <span />}

          </div>

        ))}

      </div>

    </div>

  )

}



export function SupportPage() {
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
          <input className="input-framed" placeholder="مثال: مشكلة في طلب" />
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
          />
        </div>

        <button type="button" className="btn btn-primary btn-with-icon">
          <FiSend size={18} aria-hidden />
          إرسال الرسالة
        </button>
      </div>
    </div>
  )
}



export const HomePage = RestaurantsPage


