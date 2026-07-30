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
} from '../../data/mock'
import { EmptyState, StatusBadge } from '../../components/ui'
import { listRestaurants } from '../../services/restaurants'
import { listMenuItems } from '../../services/menu'
import { createOrder } from '../../services/orders'

export function ModeSelectPage() {
  const { user } = useAuth()

  return (
    <div className="mode-pick">
      <div className="mode-pick-inner">
        <h1>مرحبا، {user?.name?.split(' ')[0] || 'أحمد'} 👋</h1>
        <p className="muted">اختر نوع التصفح للمتابعة</p>
        <div className="mode-grid">
          <Link to="/app/restaurants" className="mode-card restaurants">
            <span className="mode-emoji">🍽️</span>
            <h2>مطاعم</h2>
            <p className="muted">تصفح المطاعم والوجبات مع توصيل سريع</p>
          </Link>
          <Link to="/app/malls" className="mode-card malls">
            <span className="mode-emoji">🏬</span>
            <h2>مولات</h2>
            <p className="muted">تسوق من المولات والمتاجر بأسعار مميزة</p>
          </Link>
        </div>
      </div>
    </div>
  )
}

function PlaceListing({
  title,
  subtitle,
  items,
  categories,
  searchPlaceholder,
  linkPrefix,
  heroClass = 'orange-hero',
  resultsLabel,
  promo,
}) {
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')

  const list = useMemo(() => {
    return items.filter((r) => {
      const byCat = category === 'all' || r.categoryId === category
      const byQuery =
        !query.trim() ||
        r.name.includes(query.trim()) ||
        r.category.includes(query.trim())
      return byCat && byQuery
    })
  }, [items, category, query])

  return (
    <div>
      <div className="section-head">
        <Link to="/app" className="back-link">
          ← العودة للاختيار
        </Link>
      </div>

      <div className={heroClass}>
        <div>{subtitle}</div>
        <h1>{title}</h1>
        <p>{resultsLabel}</p>
      </div>

      <div className="search-bar-card">
        <span>🔍</span>
        <input
          placeholder={searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button className="btn btn-ghost" type="button" onClick={() => setQuery('')}>
            مسح
          </button>
        )}
      </div>

      <div className="tabs">
        {categories.map((c) => (
          <button
            key={c.id}
            className={`tab${category === c.id ? ' active' : ''}`}
            onClick={() => setCategory(c.id)}
          >
            {c.name}
          </button>
        ))}
      </div>

      {promo && <div className="promo">{promo}</div>}

      <div className="section-head">
        <strong>
          {list.length} نتيجة — {query ? `نتائج البحث عن «${query}»` : 'القائمة الكاملة'}
        </strong>
        <div className="tabs" style={{ margin: 0 }}>
          <button className="tab active">الأعلى تقييماً</button>
          <button className="tab">أقل رسوم</button>
          <button className="tab">الأسرع</button>
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState text="لا توجد نتائج مطابقة لبحثك" />
      ) : (
        <div className="restaurant-grid">
          {list.map((r) => (
            <Link
              key={r.id}
              to={`${linkPrefix}/${r.id}`}
              className="card restaurant-card"
            >
              <img src={r.image} alt={r.name} />
              <div className="body">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{r.name}</strong>
                  {r.badge && <span className="badge badge-orange">{r.badge}</span>}
                </div>
                <div className="muted">{r.category}</div>
                <div style={{ marginTop: 8 }}>
                  ⭐ {r.rating} · ⏱ {r.time} · {r.fee} شيكل
                </div>
                <div className="muted">أدنى طلب: {r.minOrder} شيكل</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export function RestaurantsPage() {
  const { user, isFirebaseConfigured } = useAuth()
  const [items, setItems] = useState(RESTAURANTS)

  useEffect(() => {
    if (!isFirebaseConfigured) return
    listRestaurants()
      .then((data) => {
        if (data.length) setItems(data)
      })
      .catch(() => {})
  }, [isFirebaseConfigured])

  return (
    <PlaceListing
      title="ماذا تشتهي اليوم؟"
      subtitle={`مرحبا، ${user?.name?.split(' ')[0] || 'أحمد'} 👋`}
      items={items}
      categories={CATEGORIES}
      searchPlaceholder="ابحث عن مطعم موجود..."
      linkPrefix="/app/restaurant"
      heroClass="orange-hero"
      resultsLabel="تصفح المطاعم المتاحة وابحث بالاسم"
      promo="عرض اليوم: توصيل مجاني على أول 3 طلبات 🚀"
    />
  )
}

export function MallsPage() {
  const { user } = useAuth()
  return (
    <PlaceListing
      title="تسوق من أفضل المولات"
      subtitle={`مرحبا، ${user?.name?.split(' ')[0] || 'أحمد'} 👋`}
      items={MALLS}
      categories={MALL_CATEGORIES}
      searchPlaceholder="ابحث عن مول موجود..."
      linkPrefix="/app/mall"
      heroClass="teal-hero"
      resultsLabel="تصفح المولات والمتاجر وابحث بالاسم"
      promo="عرض المولات: خصم على أول طلب تسوق هذا الأسبوع 🛍️"
    />
  )
}

export function RestaurantMenuPage() {
  const { id } = useParams()
  const { addToCart, isFirebaseConfigured } = useAuth()
  const [restaurant, setRestaurant] = useState(
    RESTAURANTS.find((r) => r.id === id) || RESTAURANTS[0]
  )
  const [menu, setMenu] = useState(MENU_ITEMS)
  const [cat, setCat] = useState('grills')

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

  const items = menu.filter(
    (m) => m.restaurantId === restaurant.id && m.categoryId === cat
  )

  return (
    <div>
      <div className="section-head">
        <Link to="/app/restaurants" className="back-link">
          ← رجوع للمطاعم
        </Link>
      </div>
      <div
        className="hero-banner"
        style={{
          backgroundImage: `url(${restaurant.image})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <h2 style={{ marginTop: 0 }}>{restaurant.name}</h2>
      <div className="tabs">
        {MENU_CATEGORIES.map((c) => (
          <button
            key={c.id}
            className={`tab${cat === c.id ? ' active' : ''}`}
            onClick={() => setCat(c.id)}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="list">
        {items.map((item) => (
          <div key={item.id} className="card menu-row">
            <button
              className="add-btn"
              onClick={() =>
                addToCart({
                  ...item,
                  restaurantId: restaurant.id,
                  restaurantName: restaurant.name,
                })
              }
              title="إضافة"
            >
              +
            </button>
            <div>
              <strong>{item.name}</strong>
              <div className="muted">{item.description}</div>
              <div style={{ color: 'var(--orange)', fontWeight: 800, marginTop: 6 }}>
                {item.price} شيكل
              </div>
            </div>
            {item.image ? (
              <img src={item.image} alt={item.name} />
            ) : (
              <div className="menu-thumb" />
            )}
          </div>
        ))}
        {items.length === 0 && <EmptyState text="لا توجد أصناف في هذا التصنيف" />}
      </div>
    </div>
  )
}

export function MallShopPage() {
  const { id } = useParams()
  const mall = MALLS.find((m) => m.id === id) || MALLS[0]
  const [cat, setCat] = useState(MALL_SHOP_CATEGORIES[0].id)
  const { addToCart } = useAuth()

  const items = MALL_ITEMS.filter((m) => m.mallId === mall.id && m.categoryId === cat)

  return (
    <div>
      <div className="section-head">
        <Link to="/app/malls" className="back-link">
          ← رجوع للمولات
        </Link>
      </div>
      <div
        className="hero-banner"
        style={{
          backgroundImage: `url(${mall.image})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <h2 style={{ marginTop: 0 }}>{mall.name}</h2>
      <div className="tabs">
        {MALL_SHOP_CATEGORIES.map((c) => (
          <button
            key={c.id}
            className={`tab${cat === c.id ? ' active' : ''}`}
            onClick={() => setCat(c.id)}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="list">
        {items.map((item) => (
          <div key={item.id} className="card menu-row">
            <button className="add-btn" onClick={() => addToCart(item)} title="إضافة">
              +
            </button>
            <div>
              <strong>{item.name}</strong>
              <div className="muted">{item.description}</div>
              <div style={{ color: 'var(--orange)', fontWeight: 800, marginTop: 6 }}>
                {item.price} شيكل
              </div>
            </div>
            {item.image ? (
              <img src={item.image} alt={item.name} />
            ) : (
              <div className="menu-thumb" />
            )}
          </div>
        ))}
        {items.length === 0 && <EmptyState text="لا توجد منتجات في هذا التصنيف" />}
      </div>
    </div>
  )
}

export function CartPage() {
  const { cart, updateQty, cartTotal, clearCart, user, isFirebaseConfigured } = useAuth()
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')

  const restaurantId = cart[0]?.restaurantId || 'r1'
  const restaurantName = cart[0]?.restaurantName || 'مطعم'

  const placeOrder = async () => {
    if (!isFirebaseConfigured || !user) return
    setSubmitting(true)
    setMessage('')
    try {
      await createOrder({
        customerId: user.uid,
        customer: { name: user.name, phone: user.phone },
        restaurantId,
        restaurantName,
        items: cart.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          qty: item.qty,
        })),
        total: cartTotal,
        address: user.address,
      })
      clearCart()
      setMessage('تم إرسال الطلب بنجاح')
    } catch (err) {
      setMessage(err.message || 'تعذر إرسال الطلب')
    } finally {
      setSubmitting(false)
    }
  }

  if (cart.length === 0) {
    return <EmptyState text="سلتك فارغة — تصفح المطاعم أو المولات وأضف أصنافاً" />
  }

  return (
    <div>
      <h2 className="page-title">السلة</h2>
      <div className="list">
        {cart.map((item) => (
          <div key={item.id} className="card menu-row">
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button className="btn btn-ghost" onClick={() => updateQty(item.id, item.qty - 1)}>
                −
              </button>
              <strong>{item.qty}</strong>
              <button className="btn btn-ghost" onClick={() => updateQty(item.id, item.qty + 1)}>
                +
              </button>
            </div>
            <div>
              <strong>{item.name}</strong>
              <div className="muted">{item.price} شيكل للوحدة</div>
            </div>
            <strong style={{ color: 'var(--orange)' }}>{item.price * item.qty} شيكل</strong>
          </div>
        ))}
      </div>
      <div
        className="card"
        style={{
          marginTop: 16,
          padding: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <div className="muted">الإجمالي</div>
          <strong style={{ fontSize: 24, color: 'var(--orange)' }}>{cartTotal} شيكل</strong>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={clearCart}>
            تفريغ
          </button>
          {isFirebaseConfigured ? (
            <button className="btn btn-primary" onClick={placeOrder} disabled={submitting}>
              {submitting ? 'جارٍ الإرسال...' : 'إتمام الطلب'}
            </button>
          ) : (
            <Link className="btn btn-primary" to="/app/track">
              إتمام الطلب
            </Link>
          )}
        </div>
      </div>
      {message && <p className="page-sub" style={{ marginTop: 12 }}>{message}</p>}
    </div>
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
  const { user } = useAuth()
  const [tab, setTab] = useState('orders')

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
          <strong>24</strong>
        </div>
        <div className="card stat">
          <span className="muted">شيكل محفظة</span>
          <strong>{user?.wallet ?? 850}</strong>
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
          ['wallet', 'المحفظة'],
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
          {ORDERS.map((o) => (
            <div
              key={o.id}
              className="card"
              style={{
                padding: 14,
                display: 'flex',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <strong>{o.restaurant}</strong>
                <div className="muted">
                  {o.date} • {o.id}
                </div>
                <div className="muted">{o.items}</div>
                <div style={{ color: 'var(--orange)', fontWeight: 800 }}>{o.total} شيكل</div>
              </div>
              <div style={{ textAlign: 'left' }}>
                <StatusBadge status={o.status} />
                <div style={{ marginTop: 10 }}>
                  <button className="btn btn-outline">إعادة الطلب</button>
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

      {tab === 'wallet' && (
        <div className="card" style={{ padding: 16 }}>
          <strong style={{ fontSize: 28, color: 'var(--orange)' }}>
            {user?.wallet ?? 850} شيكل
          </strong>
          <p className="muted">رصيد المحفظة الحالي — جاهز للمزامنة مع Firebase</p>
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
  return (
    <div>
      <h2 className="page-title">الدعم</h2>
      <p className="page-sub">كيف يمكننا مساعدتك؟</p>
      <div className="card" style={{ padding: 18, marginTop: 16 }}>
        <div className="field">
          <label>الموضوع</label>
          <input placeholder="مثال: مشكلة في طلب" />
        </div>
        <div className="field">
          <label>التفاصيل</label>
          <textarea rows={5} placeholder="اكتب رسالتك هنا..." />
        </div>
        <button className="btn btn-primary">إرسال</button>
      </div>
    </div>
  )
}

/** توافق مع الاستيرادات القديمة */
export const HomePage = ModeSelectPage
