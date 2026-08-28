import { useEffect, useMemo, useState } from 'react'
import { RESTAURANTS, SUBSCRIPTIONS } from '../../data/mock'
import { StatusBadge } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import {
  listSubscriptions,
  listUsers,
  deleteUserDoc,
  deleteManagedAccountViaFunction,
  renewSubscription,
  seedInitialData,
  sendSubscriptionReminder,
} from '../../services/admin'
import { getRestaurantOrderStats } from '../../services/orders'
import { deleteRestaurant, getSupportSettings, listRestaurants, saveSupportSettings } from '../../services/restaurants'

const PERIODS = [
  { days: 7, label: 'آخر 7 أيام' },
  { days: 30, label: 'آخر 30 يوم' },
  { days: 90, label: 'آخر 3 أشهر' },
]

function mockRestaurantStats(days) {
  const weights = { 7: 1, 30: 3.2, 90: 8 }
  const factor = weights[days] || 1
  return RESTAURANTS.map((r, index) => {
    const orderCount = Math.max(0, Math.round((18 - index * 3) * factor))
    const revenue = orderCount * (70 + index * 12)
    return {
      id: r.id,
      name: r.name,
      orderCount,
      revenue,
    }
  }).sort((a, b) => b.orderCount - a.orderCount)
}

export function AdminDashboardPage() {
  const { isFirebaseConfigured } = useAuth()
  const [seedMsg, setSeedMsg] = useState('')
  const [periodDays, setPeriodDays] = useState(7)
  const [stats, setStats] = useState([])
  const [loadingStats, setLoadingStats] = useState(false)
  const [statsError, setStatsError] = useState('')

  const [seeding, setSeeding] = useState(false)

  const runSeed = async () => {
    setSeedMsg('')
    setSeeding(true)
    try {
      const result = await seedInitialData()
      setSeedMsg(`تمت تهيئة البيانات: ${result.restaurants} مطاعم و ${result.menuItems} أصناف`)
      // refresh stats after seed
      setPeriodDays((d) => d)
      const rows = await getRestaurantOrderStats({ days: periodDays }).catch(() =>
        mockRestaurantStats(periodDays)
      )
      setStats(rows.length ? rows : mockRestaurantStats(periodDays))
    } catch (err) {
      setSeedMsg(err.message || 'فشلت تهيئة البيانات')
    } finally {
      setSeeding(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoadingStats(true)
      setStatsError('')
      try {
        if (!isFirebaseConfigured) {
          if (!cancelled) setStats(mockRestaurantStats(periodDays))
          return
        }
        const rows = await getRestaurantOrderStats({ days: periodDays })
        if (!cancelled) setStats(rows)
      } catch (err) {
        if (!cancelled) {
          setStatsError(err.message || 'تعذر تحميل إحصائيات المطاعم')
          setStats(mockRestaurantStats(periodDays))
        }
      } finally {
        if (!cancelled) setLoadingStats(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [isFirebaseConfigured, periodDays])

  const totals = useMemo(() => {
    return stats.reduce(
      (acc, row) => {
        acc.orders += row.orderCount
        acc.revenue += row.revenue
        return acc
      },
      { orders: 0, revenue: 0 }
    )
  }, [stats])

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'end',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2 className="page-title">لوحة التحكم العامة</h2>
          <p className="page-sub">ملخص المنصة وإحصائيات طلبات كل مطعم حسب المدة</p>
        </div>
        {isFirebaseConfigured && (
          <button
            className="btn btn-primary"
            type="button"
            onClick={runSeed}
            disabled={seeding}
          >
            {seeding ? 'جارٍ التهيئة...' : 'تهيئة بيانات Firebase'}
          </button>
        )}
      </div>
      {seedMsg && (
        <p
          className="page-sub"
          style={{
            color: seedMsg.includes('تمت') ? 'var(--success)' : 'var(--danger)',
          }}
        >
          {seedMsg}
        </p>
      )}

      <div className="stats">
        <div className="card stat">
          <span className="muted">المطاعم في الإحصاء</span>
          <strong>{stats.length}</strong>
          <div className="muted">خلال الفترة المحددة</div>
        </div>
        <div className="card stat">
          <span className="muted">إجمالي الطلبات</span>
          <strong>{totals.orders}</strong>
          <div className="muted">حسب المدة المختارة</div>
        </div>
        <div className="card stat">
          <span className="muted">إجمالي الإيرادات</span>
          <strong>{totals.revenue}</strong>
          <div className="muted">شيكل</div>
        </div>
        <div className="card stat">
          <span className="muted">متوسط الطلبات / مطعم</span>
          <strong>
            {stats.length ? Math.round(totals.orders / stats.length) : 0}
          </strong>
          <div className="muted">خلال الفترة</div>
        </div>
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 14 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <div>
            <strong>طلبات كل مطعم حسب المدة</strong>
            <p className="muted" style={{ margin: '6px 0 0' }}>
              المدير يرى العدد فقط — تفاصيل الطلبات تظهر لصاحب المطعم
            </p>
          </div>
          <div className="tabs" style={{ margin: 0 }}>
            {PERIODS.map((p) => (
              <button
                key={p.days}
                type="button"
                className={`tab${periodDays === p.days ? ' active' : ''}`}
                onClick={() => setPeriodDays(p.days)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {loadingStats && (
          <p className="muted" style={{ marginTop: 14 }}>
            جارٍ تحميل الإحصائيات...
          </p>
        )}
        {statsError && (
          <p style={{ color: 'var(--danger)', marginTop: 10 }}>{statsError}</p>
        )}

        <div className="list" style={{ marginTop: 14 }}>
          {stats.length === 0 && !loadingStats && (
            <div className="empty card">لا توجد مطاعم أو طلبات في هذه المدة</div>
          )}
          {stats.map((row) => (
            <div
              key={row.id}
              className="card"
              style={{
                padding: 14,
                display: 'flex',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
                alignItems: 'center',
              }}
            >
              <div>
                <strong>{row.name}</strong>
                <div className="muted">معرّف: {row.id}</div>
              </div>
              <div style={{ textAlign: 'left', minWidth: 140 }}>
                <div>
                  <strong style={{ color: 'var(--orange)' }}>{row.orderCount}</strong>{' '}
                  <span className="muted">طلب</span>
                </div>
                <div className="muted">{row.revenue} شيكل</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function AdminAccountsPage() {
  const { createManagedAccount, getAccounts, deleteManagedAccount, isFirebaseConfigured } = useAuth()
  const [tab, setTab] = useState('restaurants')
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [loading, setLoading] = useState(false)
  const [users, setUsers] = useState([])
  const [places, setPlaces] = useState([])
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    businessName: '',
    role: 'restaurant',
  })

  const loadData = async () => {
    setLoading(true)
    setError('')
    try {
      if (isFirebaseConfigured) {
        const [userRows, restaurantRows] = await Promise.all([listUsers(), listRestaurants()])
        setUsers(userRows)
        setPlaces(restaurantRows)
      } else {
        setUsers(getAccounts())
        setPlaces(RESTAURANTS.map((r) => ({ ...r, mock: true })))
      }
    } catch (err) {
      setError(err.message || 'تعذر تحميل الحسابات من Firebase')
      setUsers(getAccounts())
      setPlaces(RESTAURANTS.map((r) => ({ ...r, mock: true })))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [isFirebaseConfigured])

  const restaurants = users.filter((a) => a.role === 'restaurant')
  const delivery = users.filter((a) => a.role === 'delivery')
  const customers = users.filter((a) => a.role === 'customer')

  const openCreate = (role) => {
    setForm({
      name: '',
      email: '',
      phone: '',
      password: '',
      businessName: '',
      role,
    })
    setError('')
    setOk('')
    setShowForm(true)
    setTab(role === 'delivery' ? 'delivery' : 'restaurants')
  }

  const onCreate = async (e) => {
    e.preventDefault()
    setError('')
    setOk('')
    try {
      await createManagedAccount(form)
      setOk(
        `تم إنشاء حساب ${form.role === 'restaurant' ? 'المطعم' : 'الدليفري'} بنجاح. يمكنه تسجيل الدخول بالإيميل وكلمة المرور.`
      )
      setShowForm(false)
      setForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        businessName: '',
        role: form.role,
      })
      await loadData()
    } catch (err) {
      setError(err.message || 'فشل إنشاء الحساب')
    }
  }

  const onDeleteUser = async (uid) => {
    if (!window.confirm('هل تريد حذف هذا الحساب؟')) return
    setError('')
    try {
      if (isFirebaseConfigured) {
        try {
          await deleteManagedAccountViaFunction(uid)
        } catch {
          await deleteUserDoc(uid)
        }
      } else {
        deleteManagedAccount(uid)
      }
      setOk('تم حذف الحساب')
      await loadData()
    } catch (err) {
      setError(err.message || 'فشل حذف الحساب')
    }
  }

  const onDeletePlace = async (restaurantId) => {
    if (!window.confirm('هل تريد حذف هذا المطعم من القائمة؟')) return
    setError('')
    try {
      if (isFirebaseConfigured) {
        await deleteRestaurant(restaurantId)
        setOk('تم حذف المطعم من Firebase')
      } else {
        setPlaces((prev) => prev.filter((p) => p.id !== restaurantId))
        setOk('تم إخفاء المطعم محلياً')
      }
      await loadData()
    } catch (err) {
      setError(err.message || 'فشل حذف المطعم')
    }
  }

  const roleLabel = {
    customer: 'عميل',
    restaurant: 'مطعم',
    delivery: 'دليفري',
    admin: 'مدير',
  }

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2 className="page-title">إدارة الحسابات</h2>
          <p className="page-sub">
            إنشاء حسابات المطاعم والدليفري من هنا — الحساب يُنشأ في Firebase Auth مباشرة، وكلمة المرور مؤقتة ويُجبر تغييرها عند أول دخول
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-ghost" type="button" onClick={loadData} disabled={loading}>
            تحديث القائمة
          </button>
          <button className="btn btn-primary" onClick={() => openCreate('restaurant')}>
            + حساب مطعم
          </button>
          <button className="btn btn-outline" onClick={() => openCreate('delivery')}>
            + حساب دليفري
          </button>
        </div>
      </div>

      {showForm && (
        <form className="card" style={{ padding: 16, marginTop: 14 }} onSubmit={onCreate}>
          <h3 style={{ marginTop: 0 }}>
            إنشاء حساب {form.role === 'restaurant' ? 'مطعم' : 'دليفري'}
          </h3>
          <div className="field">
            <label>اسم المسؤول</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>اسم المنشأة</label>
            <input
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              required
              placeholder={form.role === 'restaurant' ? 'مثال: مطعم الأصيل' : 'مثال: توصيل سريع'}
            />
          </div>
          <div className="field">
            <label>الإيميل</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>رقم الهاتف</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>كلمة المرور المؤقتة</label>
            <input
              type="text"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              minLength={6}
            />
          </div>
          {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary" type="submit">
              حفظ الحساب
            </button>
            <button className="btn btn-ghost" type="button" onClick={() => setShowForm(false)}>
              إلغاء
            </button>
          </div>
        </form>
      )}

      {ok && (
        <div className="card" style={{ padding: 12, marginTop: 12, color: 'var(--success)' }}>
          {ok}
        </div>
      )}
      {error && !showForm && (
        <div className="card" style={{ padding: 12, marginTop: 12, color: 'var(--danger)' }}>
          {error}
        </div>
      )}
      {loading && <p className="page-sub">جارٍ تحميل الحسابات...</p>}

      <div className="tabs">
        <button
          className={`tab${tab === 'restaurants' ? ' active' : ''}`}
          onClick={() => setTab('restaurants')}
        >
          المطاعم ({Math.max(restaurants.length, places.length)})
        </button>
        <button
          className={`tab${tab === 'delivery' ? ' active' : ''}`}
          onClick={() => setTab('delivery')}
        >
          الدليفري ({delivery.length})
        </button>
        <button
          className={`tab${tab === 'users' ? ' active' : ''}`}
          onClick={() => setTab('users')}
        >
          العملاء ({customers.length})
        </button>
      </div>

      {tab === 'restaurants' && (
        <div className="list">
          {restaurants.length === 0 && places.length === 0 && (
            <EmptyHint text="لا توجد حسابات مطاعم بعد — أنشئ حساباً من الزر أعلاه أو اضغط تهيئة بيانات Firebase من لوحة التحكم" />
          )}
          {restaurants.map((a) => (
            <AccountCard
              key={a.uid}
              account={a}
              roleLabel={roleLabel[a.role]}
              onDelete={() => onDeleteUser(a.uid)}
            />
          ))}
          {places.map((r) => (
            <div
              key={r.id}
              className="card"
              style={{ padding: 14, display: 'flex', justifyContent: 'space-between', gap: 12 }}
            >
              <div>
                <strong>{r.name}</strong>
                <div className="muted">
                  مطعم في القائمة · {r.category || r.cuisineType || '—'}
                  {r.rating != null ? ` · ⭐ ${r.rating}` : ''}
                </div>
              </div>
              <div style={{ textAlign: 'left' }}>
                <StatusBadge status="active" />
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ marginTop: 8 }}
                  onClick={() => onDeletePlace(r.id)}
                >
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'delivery' && (
        <div className="list">
          {delivery.length === 0 && (
            <EmptyHint text="لا توجد حسابات دليفري بعد — أنشئ حساباً من الزر أعلاه" />
          )}
          {delivery.map((a) => (
            <AccountCard
              key={a.uid}
              account={a}
              roleLabel={roleLabel[a.role]}
              onDelete={() => onDeleteUser(a.uid)}
            />
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="list">
          {customers.length === 0 && (
            <EmptyHint text="لا يوجد عملاء مسجّلون بعد في Firebase" />
          )}
          {customers.map((a) => (
            <div
              key={a.uid}
              className="card"
              style={{
                padding: 14,
                display: 'flex',
                gap: 12,
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div className="avatar">{(a.name || 'ع')[0]}</div>
                <div>
                  <strong>{a.name || 'عميل'}</strong>
                  <div className="muted">
                    {a.email || '—'} · عميل
                  </div>
                </div>
              </div>
              <button type="button" className="btn btn-ghost" onClick={() => onDeleteUser(a.uid)}>
                حذف
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function EmptyHint({ text }) {
  return <div className="empty card">{text}</div>
}

function AccountCard({ account, roleLabel, onDelete }) {
  return (
    <div
      className="card"
      style={{ padding: 14, display: 'flex', justifyContent: 'space-between', gap: 12 }}
    >
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <div className="avatar">{(account.name || 'ح')[0]}</div>
        <div>
          <strong>{account.businessName || account.name}</strong>
          <div className="muted">
            {account.name} · {account.email}
          </div>
          <div className="muted">
            {account.phone} · {roleLabel}
          </div>
        </div>
      </div>
      <div style={{ textAlign: 'left' }}>
        <StatusBadge status="active" />
        <button className="btn btn-ghost" style={{ marginTop: 8 }} onClick={onDelete}>
          حذف
        </button>
      </div>
    </div>
  )
}

const LOCAL_SUBS_KEY = 'rh_admin_subscriptions'
const LOCAL_NOTIF_KEY = 'rh_merchant_notifications'

function readLocalSubscriptions() {
  try {
    const raw = localStorage.getItem(LOCAL_SUBS_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore
  }
  return SUBSCRIPTIONS.map((s) => ({ ...s }))
}

function writeLocalSubscriptions(list) {
  localStorage.setItem(LOCAL_SUBS_KEY, JSON.stringify(list))
}

function pushLocalMerchantNotification(subscription) {
  try {
    const raw = localStorage.getItem(LOCAL_NOTIF_KEY)
    const list = raw ? JSON.parse(raw) : []
    list.unshift({
      id: `local-${Date.now()}`,
      title: 'تذكير بتجديد الاشتراك',
      body: `اشتراك ${subscription.name} يحتاج تجديداً. التجديد: ${subscription.renew}`,
      type: 'subscription',
      unread: true,
      time: 'الآن',
      restaurantName: subscription.name,
      createdAt: new Date().toISOString(),
    })
    localStorage.setItem(LOCAL_NOTIF_KEY, JSON.stringify(list.slice(0, 50)))
  } catch {
    // ignore
  }
}

export function AdminSubscriptionsPage() {
  const { isFirebaseConfigured } = useAuth()
  const [items, setItems] = useState(() => readLocalSubscriptions())
  const [busyId, setBusyId] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!isFirebaseConfigured) {
        setItems(readLocalSubscriptions())
        return
      }
      try {
        const rows = await listSubscriptions()
        if (!cancelled) setItems(rows.length ? rows : readLocalSubscriptions())
      } catch {
        if (!cancelled) setItems(readLocalSubscriptions())
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [isFirebaseConfigured])

  const activeCount = items.filter((s) => s.status === 'active').length

  const onRemind = async (subscription) => {
    setMessage('')
    setError('')
    setBusyId(subscription.id)
    try {
      if (isFirebaseConfigured && subscription.restaurantId) {
        await sendSubscriptionReminder(subscription)
      } else {
        pushLocalMerchantNotification(subscription)
      }
      setMessage(`تم إرسال تذكير اشتراك إلى: ${subscription.name}`)
    } catch (err) {
      setError(err.message || 'فشل إرسال التذكير')
    } finally {
      setBusyId('')
    }
  }

  const onRenew = async (subscription) => {
    setMessage('')
    setError('')
    setBusyId(subscription.id)
    try {
      if (isFirebaseConfigured && !String(subscription.id).startsWith('s')) {
        const result = await renewSubscription(subscription.id)
        setItems((prev) =>
          prev.map((s) =>
            s.id === subscription.id
              ? { ...s, status: 'active', renew: result.renew, endsAt: result.endsAt }
              : s
          )
        )
      } else {
        const endsAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        const renew = endsAt.toLocaleDateString('ar', { day: 'numeric', month: 'long' })
        const next = items.map((s) =>
          s.id === subscription.id
            ? { ...s, status: 'active', renew, endsAt: endsAt.toISOString() }
            : s
        )
        setItems(next)
        writeLocalSubscriptions(next)
      }
      setMessage(`تم تجديد اشتراك ${subscription.name} لمدة 30 يوماً`)
    } catch (err) {
      setError(err.message || 'فشل تجديد الاشتراك')
    } finally {
      setBusyId('')
    }
  }

  return (
    <div>
      <h2 className="page-title">إدارة الاشتراكات</h2>
      <div className="stats">
        <div className="card stat">
          <span className="muted">إجمالي الاشتراكات</span>
          <strong>{items.length}</strong>
        </div>
        <div className="card stat">
          <span className="muted">الاشتراكات النشطة</span>
          <strong>{activeCount}</strong>
        </div>
      </div>

      {message && (
        <div className="card" style={{ padding: 12, marginBottom: 12, color: 'var(--success)' }}>
          {message}
        </div>
      )}
      {error && (
        <div className="card" style={{ padding: 12, marginBottom: 12, color: 'var(--danger)' }}>
          {error}
        </div>
      )}

      <h3>جميع الاشتراكات</h3>
      <div className="list">
        {items.map((s) => (
          <div key={s.id} className="card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <strong>{s.name}</strong>
                <div className="muted">{s.type === 'restaurant' ? 'مطعم' : s.type}</div>
                <div className="muted">التجديد: {s.renew || '—'}</div>
              </div>
              <div style={{ textAlign: 'left' }}>
                <StatusBadge status={s.status} />
                <button
                  className="btn btn-outline"
                  style={{ marginTop: 8, display: 'block' }}
                  disabled={busyId === s.id}
                  onClick={() => onRenew(s)}
                >
                  تجديد الاشتراك
                </button>
              </div>
            </div>
            <button
              className="btn btn-ghost"
              style={{ marginTop: 10, width: '100%' }}
              disabled={busyId === s.id}
              onClick={() => onRemind(s)}
            >
              {busyId === s.id ? 'جارٍ التنفيذ...' : 'تذكير'}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export function AdminMessagesPage() {
  return (
    <div>
      <h2 className="page-title">الرسائل</h2>
      <div className="list" style={{ marginTop: 16 }}>
        {[
          ['مطعم الأصيل', 'نحتاج تفعيل الباقة الجديدة'],
          ['شركة توصيل سريع', 'تم حل مشكلة السائقين'],
        ].map(([from, msg]) => (
          <div key={from} className="card" style={{ padding: 14 }}>
            <strong>{from}</strong>
            <div className="muted">{msg}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function AdminWalletsPage() {
  return (
    <div>
      <h2 className="page-title">المحافظ</h2>
      <div className="stats">
        <div className="card stat">
          <span className="muted">إجمالي الأرصدة</span>
          <strong>54,820</strong>
        </div>
        <div className="card stat">
          <span className="muted">عمليات اليوم</span>
          <strong>126</strong>
        </div>
      </div>
      <div className="card" style={{ padding: 16 }}>
        جدول المحافظ والحركات — جاهز للربط مع مجموعة `wallets` في Firestore
      </div>
    </div>
  )
}

export function AdminSystemPage() {
  const [form, setForm] = useState({
    title: 'الدعم',
    subtitle: 'كيف يمكننا مساعدتك؟ نحن هنا على مدار الساعة',
    phone: '050-123-4567',
    email: 'support@restauranthub.com',
    faqTitle: 'الأسئلة الشائعة',
    faqText: 'إجابات سريعة لأكثر المشاكل',
    formTitle: 'أرسل رسالة',
    formSubtitle: 'صف مشكلتك وسنرد عليك خلال 24 ساعة',
  })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getSupportSettings()
      .then((data) => {
        if (!cancelled && data) setForm((prev) => ({ ...prev, ...data }))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const onSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const saved = await saveSupportSettings({
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        faqTitle: form.faqTitle.trim(),
        faqText: form.faqText.trim(),
        formTitle: form.formTitle.trim(),
        formSubtitle: form.formSubtitle.trim(),
      })
      setForm((prev) => ({ ...prev, ...saved }))
      setMessage('تم حفظ معلومات صفحة الدعم')
    } catch (err) {
      setError(err.message || 'فشل حفظ إعدادات الدعم')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <h2 className="page-title">النظام</h2>
      <div className="card" style={{ padding: 18, marginTop: 16 }}>
        <p>
          <strong>إعدادات Firebase:</strong> ضع مفاتيح المشروع في ملف <code>.env</code>
        </p>
        <p className="muted">
          التسجيل العام للعملاء فقط. حسابات المطاعم والدليفري تُنشأ من صفحة الحسابات.
        </p>
        <p className="muted">
          حساب المدير: سجّل دخول بالإيميل <code>ywsf46191@gmail.com</code>
          (UID: <code>ndUMQC6q5DMiNtL0QPz2TA5iRmu2</code>) — يُحوَّل تلقائياً لدور المدير.
        </p>
      </div>

      <div className="card" style={{ padding: 18, marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>معلومات صفحة الدعم</h3>
        <p className="muted" style={{ marginBottom: 16 }}>
          عدّل النصوص ورقم الهاتف والبريد كما تظهر للزبون في صفحة الدعم
        </p>
        <form onSubmit={onSave} style={{ display: 'grid', gap: 12 }}>
          {[
            ['title', 'عنوان الصفحة'],
            ['subtitle', 'النص التوضيحي'],
            ['phone', 'رقم الهاتف'],
            ['email', 'البريد الإلكتروني'],
            ['faqTitle', 'عنوان الأسئلة الشائعة'],
            ['faqText', 'وصف الأسئلة الشائعة'],
            ['formTitle', 'عنوان نموذج الرسالة'],
            ['formSubtitle', 'وصف نموذج الرسالة'],
          ].map(([key, label]) => (
            <div key={key} className="field">
              <label className="field-label">{label}</label>
              <input
                className="input"
                value={form[key] || ''}
                onChange={(e) => updateField(key, e.target.value)}
              />
            </div>
          ))}
          {error && <p style={{ color: 'var(--danger)', margin: 0 }}>{error}</p>}
          {message && <p style={{ color: 'var(--success)', margin: 0 }}>{message}</p>}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'جارٍ الحفظ...' : 'حفظ معلومات الدعم'}
          </button>
        </form>
      </div>
    </div>
  )
}
