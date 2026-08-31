import { useEffect, useMemo, useState } from 'react'
import { CATEGORIES } from '../../data/mock'
import { StatusBadge } from '../../components/ui'
import { ChangePasswordForm } from '../../components/ChangePasswordForm'
import { useAuth } from '../../context/AuthContext'
import {
  listSubscriptions,
  listUsers,
  listWallets,
  listSupportTickets,
  deleteManagedAccountFully,
  renewSubscription,
  seedInitialData,
  sendSubscriptionReminder,
  SUBSCRIPTION_TYPE_LABELS,
  updateUserDoc,
} from '../../services/admin'
import { getPlaceOrderStats } from '../../services/orders'
import {
  deleteRestaurant,
  getSupportSettings,
  hideUnownedNameDuplicates,
  listRestaurants,
  placeNameKey,
  saveSupportSettings,
  updateRestaurant,
} from '../../services/restaurants'
import { APP_NAME, FIREBASE_EMAIL_TEMPLATE } from '../../lib/branding'
import { syncAccountEmail } from '../../services/accountEmails'
import { AdminPlacesSection } from './AdminPlacesSection'

const CUISINE_OPTIONS = CATEGORIES.filter((c) => c.id !== 'all')

function normalizePlaceName(value) {
  return String(value || '').trim().toLowerCase()
}

const PERIODS = [
  { days: 7, label: 'آخر 7 أيام' },
  { days: 30, label: 'آخر 30 يوم' },
  { days: 90, label: 'آخر 3 أشهر' },
]

const PLACE_KINDS = [
  { id: 'restaurant', tab: 'المطاعم', noun: 'مطعم', plural: 'مطاعم', owner: 'صاحب المطعم' },
  { id: 'mall', tab: 'المولات', noun: 'مول', plural: 'مولات', owner: 'صاحب المول' },
  { id: 'store', tab: 'المتاجر', noun: 'متجر', plural: 'متاجر', owner: 'صاحب المتجر' },
]

export function AdminDashboardPage() {
  const { isFirebaseConfigured } = useAuth()
  const [seedMsg, setSeedMsg] = useState('')
  const [periodDays, setPeriodDays] = useState(7)
  const [placeKind, setPlaceKind] = useState('restaurant')
  const [statsByKind, setStatsByKind] = useState({
    restaurants: [],
    malls: [],
    stores: [],
  })
  const [loadingStats, setLoadingStats] = useState(false)
  const [statsError, setStatsError] = useState('')

  const [seeding, setSeeding] = useState(false)

  const kindMeta = PLACE_KINDS.find((k) => k.id === placeKind) || PLACE_KINDS[0]
  const stats =
    placeKind === 'mall'
      ? statsByKind.malls
      : placeKind === 'store'
        ? statsByKind.stores
        : statsByKind.restaurants

  const loadStats = async () => {
    const rows = await getPlaceOrderStats({ days: periodDays })
    setStatsByKind(rows)
  }

  const runSeed = async () => {
    setSeedMsg('')
    setSeeding(true)
    try {
      const result = await seedInitialData()
      setSeedMsg(`تمت تهيئة البيانات: ${result.restaurants} مطاعم و ${result.menuItems} أصناف`)
      await loadStats()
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
          if (!cancelled) {
            setStatsByKind({ restaurants: [], malls: [], stores: [] })
          }
          return
        }
        const rows = await getPlaceOrderStats({ days: periodDays })
        if (!cancelled) setStatsByKind(rows)
      } catch (err) {
        if (!cancelled) {
          setStatsError(err.message || 'تعذر تحميل الإحصائيات')
          setStatsByKind({ restaurants: [], malls: [], stores: [] })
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
          <p className="page-sub">ملخص المنصة وإحصائيات طلبات المطاعم والمولات والمتاجر حسب المدة</p>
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
          <span className="muted">{kindMeta.tab} في الإحصاء</span>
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
          <span className="muted">متوسط الطلبات / {kindMeta.noun}</span>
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
            <strong>طلبات كل {kindMeta.noun} حسب المدة</strong>
            <p className="muted" style={{ margin: '6px 0 0' }}>
              المدير يرى العدد فقط — تفاصيل الطلبات تظهر ل{kindMeta.owner}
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

        <div className="tabs" style={{ marginTop: 14 }}>
          {PLACE_KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              className={`tab${placeKind === k.id ? ' active' : ''}`}
              onClick={() => setPlaceKind(k.id)}
            >
              {k.tab} ({k.id === 'mall' ? statsByKind.malls.length : k.id === 'store' ? statsByKind.stores.length : statsByKind.restaurants.length})
            </button>
          ))}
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
            <div className="empty card">لا توجد {kindMeta.plural} أو طلبات في هذه المدة</div>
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
  const { createManagedAccount, deleteManagedAccount, isFirebaseConfigured } = useAuth()
  const [tab, setTab] = useState('restaurants')
  const [showForm, setShowForm] = useState(false)
  const [editPlace, setEditPlace] = useState(null)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [loading, setLoading] = useState(false)
  const [savingPlace, setSavingPlace] = useState(false)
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
  const [editForm, setEditForm] = useState({
    email: '',
    managerName: '',
    phone: '',
    name: '',
    cuisineType: 'eastern',
    fee: 10,
    time: '',
    rating: 4.5,
    image: '',
    logoUrl: '',
  })

  const loadData = async () => {
    setLoading(true)
    setError('')
    try {
      if (isFirebaseConfigured) {
        await hideUnownedNameDuplicates().catch(() => 0)
        const [userRows, restaurantRows] = await Promise.all([listUsers(), listRestaurants()])
        await Promise.all(
          userRows.filter((u) => u.email).map((u) => syncAccountEmail(u.uid, u.email).catch(() => {}))
        )
        setUsers(userRows)
        setPlaces(restaurantRows)
      } else {
        setUsers([])
        setPlaces([])
      }
    } catch (err) {
      setError(err.message || 'تعذر تحميل الحسابات من Firebase')
      setUsers([])
      setPlaces([])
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

  const findPlaceForAccount = (account) =>
    places.find((p) => p.id === account.restaurantId || p.ownerId === account.uid) || null

  const findAccountForPlace = (place) =>
    users.find((u) => u.uid === place.ownerId || u.restaurantId === place.id) || null

  const restaurantCount = places.length

  const openEditRestaurant = (account, place) => {
    setShowForm(false)
    setEditPlace({ kind: 'restaurant', account, place })
    setEditForm({
      email: account?.email || '',
      managerName: account?.name || '',
      phone: account?.phone || '',
      name: place?.name || account?.businessName || account?.name || '',
      cuisineType: place?.cuisineType || place?.categoryId || 'eastern',
      fee: place?.fee ?? 10,
      time: place?.time || '',
      rating: place?.rating ?? 4.5,
      image: place?.image || '',
      logoUrl: place?.logoUrl || '',
    })
    setError('')
    setOk('')
    setTab('restaurants')
  }

  const openEditPlace = (place) => {
    const account = findAccountForPlace(place)
    if (account) {
      openEditRestaurant(account, place)
      return
    }
    setShowForm(false)
    setEditPlace({ kind: 'place', place })
    setEditForm({
      email: '',
      managerName: '',
      phone: '',
      name: place.name || '',
      cuisineType: place.cuisineType || place.categoryId || 'eastern',
      fee: place.fee ?? 10,
      time: place.time || '',
      rating: place.rating ?? 4.5,
      image: place.image || '',
      logoUrl: place.logoUrl || '',
    })
    setError('')
    setOk('')
    setTab('restaurants')
  }

  const openCreate = (role) => {
    setEditPlace(null)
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

  const onSavePlace = async (e) => {
    e.preventDefault()
    if (!editPlace) return
    setError('')
    setOk('')
    setSavingPlace(true)
    try {
      const cuisine = editForm.cuisineType || 'mixed'
      const restaurantPatch = {
        name: editForm.name.trim(),
        cuisineType: cuisine,
        categoryId: cuisine,
        category: CUISINE_OPTIONS.find((c) => c.id === cuisine)?.name || '',
        fee: Number(editForm.fee) || 0,
        time: String(editForm.time || '').trim(),
        rating: Number(editForm.rating) || 0,
        image: String(editForm.image || '').trim(),
        logoUrl: String(editForm.logoUrl || '').trim(),
      }
      if (!restaurantPatch.name) throw new Error('اسم المطعم مطلوب')

      if (editPlace.kind === 'restaurant' && editPlace.account) {
        const userPatch = {
          name: editForm.managerName.trim() || editPlace.account.name,
          phone: editForm.phone.trim(),
          businessName: restaurantPatch.name,
        }
        if (isFirebaseConfigured) {
          await updateUserDoc(editPlace.account.uid, userPatch)
          if (editPlace.place?.id) {
            await updateRestaurant(editPlace.place.id, restaurantPatch)
          }
          setOk('تم تحديث حساب المطعم ومعلوماته')
        } else {
          setOk('تم تحديث معلومات المطعم محلياً')
        }
      } else if (editPlace.kind === 'place' && editPlace.place?.id) {
        if (isFirebaseConfigured && editPlace.place?.id) {
          await updateRestaurant(editPlace.place.id, restaurantPatch)
          setOk('تم تحديث معلومات المطعم')
        } else {
          setPlaces((prev) =>
            prev.map((p) => (p.id === editPlace.place.id ? { ...p, ...restaurantPatch } : p))
          )
          setOk('تم تحديث معلومات المطعم محلياً')
        }
      }

      setEditPlace(null)
      await loadData()
    } catch (err) {
      setError(err.message || 'فشل تحديث المطعم')
    } finally {
      setSavingPlace(false)
    }
  }

  const formatCreateError = (err) => {
    const msg = String(err?.message || '')
    if (msg.includes('email-already-in-use') || msg.includes('already-exists') || msg.includes('مستخدم مسبقاً')) {
      return 'هذا الإيميل مرتبط بحساب موجود حالياً — احذفه من لوحة الإدارة أولاً ثم أنشئه من جديد'
    }
    return msg || 'فشل إنشاء الحساب'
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
      setError(formatCreateError(err))
    }
  }

  const onDeleteUser = async (uid) => {
    if (!window.confirm('هل تريد حذف هذا الحساب؟ لن يتمكن من تسجيل الدخول حتى ينشئ حساباً جديداً.')) return
    setError('')
    const account = users.find((u) => u.uid === uid)
    const restaurantId = account?.restaurantId || findPlaceForAccount(account || {})?.id
    const mallId = account?.mallId || ''
    const storeId = account?.storeId || ''
    try {
      if (isFirebaseConfigured) {
        await deleteManagedAccountFully(uid, {
          email: account?.email,
          restaurantId,
          mallId,
          storeId,
        })
        setOk('تم حذف الحساب بالكامل من الموقع ومن Firebase Authentication — يمكن إعادة استخدام نفس الإيميل')
      } else {
        deleteManagedAccount(uid)
        setOk('تم حذف الحساب')
      }
      await loadData()
    } catch (err) {
      setError(err.message || 'فشل حذف الحساب')
    }
  }

  const onTogglePlace = async (place) => {
    if (!place?.id || !isFirebaseConfigured) return
    setError('')
    try {
      const nextActive = place.active === false
      await updateRestaurant(place.id, { active: nextActive })
      setOk(nextActive ? 'تم تشغيل المطعم — سيظهر للعملاء' : 'تم إيقاف المطعم — اختفى من قائمة العملاء')
      await loadData()
    } catch (err) {
      setError(err.message || 'فشل تغيير حالة المطعم')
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
    mall: 'مول',
    store: 'متجر',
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
            إنشاء حسابات المطاعم والدليفري والمولات والمتاجر من هنا — الحساب يُنشأ في Firebase Auth بإيميل وكلمة مرور مؤقتة، ويُجبر تغييرها عند أول دخول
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

      {editPlace && (
        <form className="card" style={{ padding: 16, marginTop: 14 }} onSubmit={onSavePlace}>
          <h3 style={{ marginTop: 0 }}>تعديل معلومات المطعم</h3>
          <p className="muted" style={{ marginTop: 0 }}>
            {editPlace.account?.uid
              ? `حساب: ${editPlace.account.uid}`
              : ''}
            {editPlace.place?.id ? ` · مطعم: ${editPlace.place.id}` : ''}
          </p>
          {editForm.email && (
            <div className="field">
              <label>الإيميل (تسجيل الدخول)</label>
              <input value={editForm.email} readOnly dir="ltr" style={{ opacity: 0.85 }} />
            </div>
          )}
          {editPlace.kind === 'restaurant' && (
            <>
              <div className="field">
                <label>اسم المسؤول</label>
                <input
                  value={editForm.managerName}
                  onChange={(e) => setEditForm({ ...editForm, managerName: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>رقم الهاتف</label>
                <input
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                />
              </div>
            </>
          )}
          <div className="field">
            <label>اسم المطعم</label>
            <input
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label>نوع المطبخ</label>
            <select
              value={editForm.cuisineType}
              onChange={(e) => setEditForm({ ...editForm, cuisineType: e.target.value })}
            >
              {CUISINE_OPTIONS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>رسوم التوصيل (شيكل)</label>
            <input
              type="number"
              min="0"
              step="1"
              value={editForm.fee}
              onChange={(e) => setEditForm({ ...editForm, fee: e.target.value })}
            />
          </div>
          <div className="field">
            <label>وقت التوصيل</label>
            <input
              value={editForm.time}
              onChange={(e) => setEditForm({ ...editForm, time: e.target.value })}
              placeholder="مثال: 30-45 دقيقة"
            />
          </div>
          <div className="field">
            <label>التقييم</label>
            <input
              type="number"
              min="0"
              max="5"
              step="0.1"
              value={editForm.rating}
              onChange={(e) => setEditForm({ ...editForm, rating: e.target.value })}
            />
          </div>
          <div className="field">
            <label>رابط صورة الغلاف</label>
            <input
              value={editForm.image}
              onChange={(e) => setEditForm({ ...editForm, image: e.target.value })}
              placeholder="https://..."
              dir="ltr"
            />
          </div>
          <div className="field">
            <label>رابط الشعار</label>
            <input
              value={editForm.logoUrl}
              onChange={(e) => setEditForm({ ...editForm, logoUrl: e.target.value })}
              placeholder="https://..."
              dir="ltr"
            />
          </div>
          {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" type="submit" disabled={savingPlace}>
              {savingPlace ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}
            </button>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => setEditPlace(null)}
              disabled={savingPlace}
            >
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
          المطاعم ({restaurantCount})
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
        <button
          className={`tab${tab === 'malls' ? ' active' : ''}`}
          onClick={() => setTab('malls')}
        >
          المولات
        </button>
        <button
          className={`tab${tab === 'stores' ? ' active' : ''}`}
          onClick={() => setTab('stores')}
        >
          المتاجر
        </button>
      </div>

      {tab === 'restaurants' && (
        <div className="list">
          {restaurantCount === 0 && (
            <EmptyHint text="لا توجد حسابات مطاعم بعد — أنشئ حساباً من الزر أعلاه أو اضغط تهيئة بيانات Firebase من لوحة التحكم" />
          )}
          {places.map((place) => {
            const account = findAccountForPlace(place)
            if (account) {
              return (
                <AccountCard
                  key={place.id}
                  account={account}
                  roleLabel={roleLabel[account.role]}
                  active={place.active !== false}
                  onEdit={() => openEditRestaurant(account, place)}
                  onToggle={() => onTogglePlace(place)}
                  onDelete={() => onDeleteUser(account.uid)}
                />
              )
            }

            return (
              <div
                key={place.id}
                className="card"
                style={{ padding: 14, display: 'flex', justifyContent: 'space-between', gap: 12 }}
              >
                <div>
                  <strong>{place.name}</strong>
                  <div className="muted">
                    {places.filter((row) => placeNameKey(row.name) === placeNameKey(place.name)).length > 1
                      ? 'نسخة مكررة بدون حساب — احذفها إن كان لها نفس الاسم'
                      : 'مطعم في القائمة'}
                    {' · '}
                    {place.category || place.cuisineType || '—'}
                    {place.rating != null ? ` · ⭐ ${place.rating}` : ''}
                  </div>
                </div>
                <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <StatusBadge status={place.active === false ? 'paused' : 'active'} />
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => openEditPlace(place)}
                  >
                    تعديل معلومات
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => onTogglePlace(place)}
                  >
                    {place.active === false ? 'تشغيل' : 'إيقاف'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => onDeletePlace(place.id)}
                  >
                    حذف
                  </button>
                </div>
              </div>
            )
          })}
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

      {tab === 'malls' && (
        <AdminPlacesSection kind="mall" isFirebaseConfigured={isFirebaseConfigured} />
      )}

      {tab === 'stores' && (
        <AdminPlacesSection kind="store" isFirebaseConfigured={isFirebaseConfigured} />
      )}
    </div>
  )
}

function EmptyHint({ text }) {
  return <div className="empty card">{text}</div>
}

function AccountCard({ account, roleLabel, onEdit, onDelete, onToggle, active = true }) {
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
      <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <StatusBadge status={active ? 'active' : 'paused'} />
        {onEdit && (
          <button type="button" className="btn btn-outline" onClick={onEdit}>
            تعديل معلومات
          </button>
        )}
        {onToggle && (
          <button type="button" className="btn btn-ghost" onClick={onToggle}>
            {active ? 'إيقاف' : 'تشغيل'}
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={onDelete}>
          حذف
        </button>
      </div>
    </div>
  )
}

const LOCAL_NOTIF_KEY = 'rh_merchant_notifications'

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
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      if (!isFirebaseConfigured) {
        if (!cancelled) {
          setItems([])
          setLoading(false)
        }
        return
      }
      try {
        const rows = await listSubscriptions()
        if (!cancelled) setItems(rows)
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'تعذر تحميل الاشتراكات')
          setItems([])
        }
      } finally {
        if (!cancelled) setLoading(false)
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
        if (isFirebaseConfigured) {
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
      if (isFirebaseConfigured && !String(subscription.id).startsWith('local-')) {
        const result = await renewSubscription(subscription.id)
        setItems((prev) =>
          prev.map((s) =>
            s.id === subscription.id
              ? { ...s, status: 'active', renew: result.renew, endsAt: result.endsAt }
              : s
          )
        )
      } else {
        throw new Error('تجديد الاشتراك متاح فقط عبر Firebase')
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

      {loading && <p className="muted">جارٍ التحميل...</p>}

      <h3>جميع الاشتراكات</h3>
      <div className="list">
        {!loading && items.length === 0 && (
          <EmptyHint text="لا توجد اشتراكات مسجّلة بعد" />
        )}
        {items.map((s) => (
          <div key={s.id} className="card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <strong>{s.name}</strong>
                <div className="muted">{SUBSCRIPTION_TYPE_LABELS[s.type] || s.type || '—'}</div>
                <div className="muted">
                  التجديد:{' '}
                  {s.endsAt
                    ? new Date(s.endsAt).toLocaleDateString('ar')
                    : s.renew || '—'}
                </div>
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
  const { isFirebaseConfigured } = useAuth()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      if (!isFirebaseConfigured) {
        if (!cancelled) {
          setTickets([])
          setLoading(false)
        }
        return
      }
      try {
        const rows = await listSupportTickets()
        if (!cancelled) setTickets(rows)
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'تعذر تحميل الرسائل')
          setTickets([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [isFirebaseConfigured])

  return (
    <div>
      <h2 className="page-title">الرسائل</h2>
      <p className="page-sub">رسائل الدعم المرسلة من العملاء</p>
      {error && (
        <div className="card" style={{ padding: 12, marginBottom: 12, color: 'var(--danger)' }}>
          {error}
        </div>
      )}
      {loading && <p className="muted">جارٍ التحميل...</p>}
      <div className="list" style={{ marginTop: 16 }}>
        {!loading && tickets.length === 0 && (
          <EmptyHint text="لا توجد رسائل دعم حتى الآن" />
        )}
        {tickets.map((ticket) => (
          <div key={ticket.id} className="card" style={{ padding: 14 }}>
            <strong>{ticket.subject || ticket.userName || 'رسالة دعم'}</strong>
            <div className="muted">{ticket.body || ticket.message || '—'}</div>
            {(ticket.userEmail || ticket.email) && (
              <div className="muted" style={{ marginTop: 6, fontSize: 12 }}>
                {ticket.userEmail || ticket.email}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export function AdminWalletsPage() {
  const { isFirebaseConfigured } = useAuth()
  const [wallets, setWallets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      if (!isFirebaseConfigured) {
        if (!cancelled) {
          setWallets([])
          setLoading(false)
        }
        return
      }
      try {
        const rows = await listWallets()
        if (!cancelled) setWallets(rows)
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'تعذر تحميل المحافظ')
          setWallets([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [isFirebaseConfigured])

  const totalBalance = wallets.reduce((sum, w) => sum + (Number(w.balance) || 0), 0)

  return (
    <div>
      <h2 className="page-title">المحافظ</h2>
      <p className="page-sub">أرصدة محافظ المستخدمين من Firebase</p>
      <div className="stats">
        <div className="card stat">
          <span className="muted">إجمالي الأرصدة</span>
          <strong>{totalBalance.toLocaleString('ar')}</strong>
          <div className="muted">شيكل</div>
        </div>
        <div className="card stat">
          <span className="muted">عدد المحافظ</span>
          <strong>{wallets.length}</strong>
        </div>
      </div>
      {error && (
        <div className="card" style={{ padding: 12, marginBottom: 12, color: 'var(--danger)' }}>
          {error}
        </div>
      )}
      {loading && <p className="muted">جارٍ التحميل...</p>}
      <div className="list" style={{ marginTop: 16 }}>
        {!loading && wallets.length === 0 && (
          <EmptyHint text="لا توجد محافظ مسجّلة بعد" />
        )}
        {wallets.map((wallet) => (
          <div key={wallet.id} className="card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <strong>{wallet.userName}</strong>
                <div className="muted">{wallet.userEmail}</div>
                <div className="muted">{wallet.role}</div>
              </div>
              <div style={{ textAlign: 'left' }}>
                <strong style={{ color: 'var(--orange)', fontSize: 20 }}>
                  {(Number(wallet.balance) || 0).toLocaleString('ar')} {wallet.currency || 'شيكل'}
                </strong>
              </div>
            </div>
          </div>
        ))}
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
  const [copyMsg, setCopyMsg] = useState('')

  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopyMsg(`تم نسخ ${label}`)
      window.setTimeout(() => setCopyMsg(''), 2500)
    } catch {
      setCopyMsg('تعذر النسخ — انسخ يدوياً')
    }
  }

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
          حسابات المدير: <code>superadmin@gmail.com</code> و <code>ywsf46191@gmail.com</code>
          — يُحوَّلان تلقائياً لدور المدير عند تسجيل الدخول.
        </p>
      </div>

      <ChangePasswordForm />

      <div className="card" style={{ padding: 18, marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>بريد إعادة تعيين كلمة المرور</h3>
        <p className="muted">
          رسائل Firebase قد تصل إلى «غير المرغوب فيه» لأن المرسل الافتراضي{' '}
          <code>noreply@...firebaseapp.com</code>. لتظهر باسم {APP_NAME}:
        </p>
        <ol className="muted" style={{ lineHeight: 1.8, paddingInlineStart: 20 }}>
          <li>
            Firebase Console → Project Settings → General → Public-facing name ={' '}
            <strong>{APP_NAME}</strong>
          </li>
          <li>
            Authentication → Templates → Password reset → انسخ العنوان والنص أدناه
          </li>
          <li>
            Authentication → Settings → Authorized domains → تأكد من وجود{' '}
            <code>restaurant-hub.web.app</code>
          </li>
        </ol>
        <div className="field">
          <label>عنوان البريد (Subject)</label>
          <textarea readOnly rows={2} value={FIREBASE_EMAIL_TEMPLATE.subject} />
          <button
            type="button"
            className="btn btn-outline"
            style={{ marginTop: 8 }}
            onClick={() => copyText(FIREBASE_EMAIL_TEMPLATE.subject, 'العنوان')}
          >
            نسخ العنوان
          </button>
        </div>
        <div className="field">
          <label>نص البريد (Body)</label>
          <textarea readOnly rows={10} value={FIREBASE_EMAIL_TEMPLATE.body} />
          <button
            type="button"
            className="btn btn-outline"
            style={{ marginTop: 8 }}
            onClick={() => copyText(FIREBASE_EMAIL_TEMPLATE.body, 'النص')}
          >
            نسخ النص
          </button>
        </div>
        {copyMsg && <p style={{ color: 'var(--success)', margin: 0 }}>{copyMsg}</p>}
        <p className="muted" style={{ marginBottom: 0, fontSize: 13 }}>
          لإرسال من نطاق بريد خاص (أقل spam) يحتاج SMTP مخصص في Firebase Blaze — اختياري لاحقاً.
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
