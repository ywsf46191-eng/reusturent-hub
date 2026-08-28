import { useEffect, useMemo, useState } from 'react'
import { MENU_CATEGORIES, MENU_ITEMS, ORDERS } from '../../data/mock'
import { EmptyState, StatusBadge } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import AddItemModal from '../merchant/dashboard/AddItemModal'
import {
  createMenuItem,
  deleteMenuItem,
  subscribeMenuItems,
  toggleMenuItemAvailability,
  updateMenuItem,
} from '../../services/menu'
import {
  confirmOrderReceived,
  ORDER_STATUS,
  ORDER_STATUS_LABELS,
  subscribeRestaurantOrders,
  updateOrderStatus,
} from '../../services/orders'
import {
  getRestaurant,
  getRestaurantByOwner,
  updateRestaurant,
} from '../../services/restaurants'
import { uploadRestaurantAsset } from '../../services/firestore'
import {
  getSubscriptionForRestaurant,
  subscribeNotifications,
} from '../../services/admin'
import { filterOrdersByRange, formatOrderDate, getDateRange } from '../../utils/dateRange'
import { availabilityLabel } from '../../utils/availability'
import { printInvoice, printOrdersReport } from '../../utils/invoice'

const LOCAL_MENU_KEY = 'rh_restaurant_menu'
const PERIOD_TABS = [
  { id: 'today', label: 'اليوم' },
  { id: 'yesterday', label: 'أمس' },
  { id: 'week', label: 'أسبوع' },
  { id: 'month', label: 'شهر' },
  { id: 'custom', label: 'مخصص' },
]

function readLocalMenu(restaurantId) {
  try {
    const raw = localStorage.getItem(LOCAL_MENU_KEY)
    if (raw) {
      const all = JSON.parse(raw)
      if (Array.isArray(all[restaurantId]) && all[restaurantId].length) return all[restaurantId]
    }
  } catch {
    // ignore
  }
  return MENU_ITEMS.filter((m) => m.restaurantId === restaurantId).map((m) => ({
    ...m,
    available: true,
    availableFrom: '',
    availableTo: '',
  }))
}

function writeLocalMenu(restaurantId, items) {
  try {
    const raw = localStorage.getItem(LOCAL_MENU_KEY)
    const all = raw ? JSON.parse(raw) : {}
    all[restaurantId] = items
    localStorage.setItem(LOCAL_MENU_KEY, JSON.stringify(all))
  } catch {
    // ignore
  }
}

function normalizeMockOrder(order) {
  return {
    ...order,
    customerName: order.customer || order.customerName || 'عميل',
    customerPhone: order.phone || '0500000000',
    address: order.address || '—',
    items:
      typeof order.items === 'string'
        ? order.items.split('،').map((name) => ({ name: name.trim(), qty: 1, price: 0 }))
        : order.items,
    paymentMethod: order.paymentMethod || 'transfer',
    paymentNote: order.paymentNote || '',
    receiptUrl: order.receiptUrl || '',
    notes: order.notes || '',
    restaurantName: order.restaurant || 'المطعم',
  }
}

export function RestaurantOrdersPage() {
  const { user, isFirebaseConfigured } = useAuth()
  const restaurantId = user?.restaurantId || 'r1'
  const [orders, setOrders] = useState(() => ORDERS.map(normalizeMockOrder))
  const [restaurant, setRestaurant] = useState(null)
  const [period, setPeriod] = useState('today')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [expandedId, setExpandedId] = useState('')
  const [busyId, setBusyId] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined
    return subscribeRestaurantOrders(restaurantId, setOrders)
  }, [isFirebaseConfigured, restaurantId])

  useEffect(() => {
    let cancelled = false
    async function loadRestaurant() {
      if (!isFirebaseConfigured) return
      try {
        const data = user?.restaurantId
          ? await getRestaurant(user.restaurantId)
          : await getRestaurantByOwner(user?.uid)
        if (!cancelled && data) setRestaurant(data)
      } catch {
        // ignore
      }
    }
    loadRestaurant()
    return () => {
      cancelled = true
    }
  }, [user, isFirebaseConfigured])

  const range = useMemo(
    () => getDateRange(period, customFrom, customTo),
    [period, customFrom, customTo]
  )

  const filtered = useMemo(() => filterOrdersByRange(orders, range), [orders, range])

  const restaurantName =
    restaurant?.name || user?.businessName || user?.name || 'المطعم'

  const runInvoice = (order) => {
    try {
      printInvoice(order, {
        restaurantName,
        restaurantLogo: restaurant?.logoUrl || '',
      })
    } catch (err) {
      setMessage(err.message)
    }
  }

  const runReport = () => {
    try {
      printOrdersReport(filtered, {
        restaurantName,
        restaurantLogo: restaurant?.logoUrl || '',
        rangeLabel: range.label,
      })
    } catch (err) {
      setMessage(err.message)
    }
  }

  const onConfirm = async (orderId) => {
    if (!isFirebaseConfigured) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, status: ORDER_STATUS.preparing, paymentConfirmed: true }
            : o
        )
      )
      return
    }
    setBusyId(orderId)
    try {
      await confirmOrderReceived(orderId)
    } finally {
      setBusyId('')
    }
  }

  const onReject = async (orderId) => {
    if (!isFirebaseConfigured) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: ORDER_STATUS.rejected } : o))
      )
      return
    }
    setBusyId(orderId)
    try {
      await updateOrderStatus(orderId, ORDER_STATUS.rejected)
    } finally {
      setBusyId('')
    }
  }

  const onReady = async (orderId) => {
    if (!isFirebaseConfigured) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: ORDER_STATUS.ready } : o))
      )
      return
    }
    setBusyId(orderId)
    try {
      await updateOrderStatus(orderId, ORDER_STATUS.ready)
    } finally {
      setBusyId('')
    }
  }

  return (
    <div>
      <h2 className="page-title">الطلبات</h2>
      <p className="page-sub">إدارة طلبات المطعم مع التفاصيل والفاتورة والتقارير</p>

      <div className="tabs" style={{ marginTop: 12, flexWrap: 'wrap' }}>
        {PERIOD_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`tab${period === tab.id ? ' active' : ''}`}
            onClick={() => setPeriod(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {period === 'custom' && (
        <div
          className="card"
          style={{
            padding: 12,
            marginTop: 10,
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
            alignItems: 'end',
          }}
        >
          <div className="field" style={{ margin: 0, flex: 1, minWidth: 140 }}>
            <label>من</label>
            <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
          </div>
          <div className="field" style={{ margin: 0, flex: 1, minWidth: 140 }}>
            <label>إلى</label>
            <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary" onClick={runReport}>
          طباعة تقرير شامل ({filtered.length})
        </button>
        <span className="muted" style={{ alignSelf: 'center' }}>
          الفترة: {range.label}
        </span>
      </div>
      {message && <p className="page-sub">{message}</p>}

      <div className="list" style={{ marginTop: 16 }}>
        {filtered.length === 0 && <EmptyState text="لا توجد طلبات في هذه الفترة" />}
        {filtered.map((order) => {
          const orderNo = order.orderNumber || String(order.id).slice(-6).toUpperCase()
          const statusLabel = ORDER_STATUS_LABELS[order.status] || order.status
          const open = expandedId === order.id
          const itemsText =
            typeof order.items === 'string'
              ? order.items
              : (order.items || [])
                  .map((item) => (typeof item === 'string' ? item : `${item.name} × ${item.qty || 1}`))
                  .join('، ')

          return (
            <div key={order.id} className="card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <strong>{orderNo}</strong>
                  <div className="muted">{formatOrderDate(order)}</div>
                  <div>{itemsText}</div>
                  <div className="muted" style={{ marginTop: 6 }}>
                    المستلم: {order.customerName || order.customer || '—'} ·{' '}
                    {order.customerPhone || order.phone || '—'}
                  </div>
                </div>
                <div style={{ textAlign: 'left' }}>
                  <StatusBadge status={order.status} />
                  <div style={{ color: 'var(--orange)', fontWeight: 800, marginTop: 8 }}>
                    {order.total} شيكل
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setExpandedId(open ? '' : order.id)}
                >
                  {open ? 'إخفاء التفاصيل' : 'تفاصيل الطلب والمستلم'}
                </button>
                <button type="button" className="btn btn-primary" onClick={() => runInvoice(order)}>
                  طباعة فاتورة رسمية
                </button>
                {order.status === ORDER_STATUS.new && (
                  <>
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={busyId === order.id}
                      onClick={() => onConfirm(order.id)}
                    >
                      تأكيد استلام الطلب
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={busyId === order.id}
                      onClick={() => onReject(order.id)}
                    >
                      رفض
                    </button>
                  </>
                )}
                {order.status === ORDER_STATUS.preparing && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={busyId === order.id}
                    onClick={() => onReady(order.id)}
                  >
                    جاهز للتوصيل
                  </button>
                )}
              </div>

              {open && (
                <div
                  className="card"
                  style={{
                    marginTop: 12,
                    padding: 12,
                    background: 'var(--bg)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <p>
                    <strong>حالة الطلب:</strong> {statusLabel}
                  </p>
                  <p>
                    <strong>اسم المستلم:</strong> {order.customerName || order.customer || '—'}
                  </p>
                  <p>
                    <strong>جوال المستلم:</strong> {order.customerPhone || order.phone || '—'}
                  </p>
                  <p>
                    <strong>عنوان التوصيل:</strong> {order.address || '—'}
                  </p>
                  <p>
                    <strong>ملاحظات الطلب:</strong> {order.notes || '—'}
                  </p>
                  <p>
                    <strong>ملاحظة الدفع:</strong> {order.paymentNote || '—'}
                  </p>
                  {order.receiptUrl && (
                    <div style={{ marginTop: 8 }}>
                      <strong>وصل التحويل:</strong>
                      <div style={{ marginTop: 8 }}>
                        <img
                          src={order.receiptUrl}
                          alt="وصل التحويل"
                          style={{
                            maxWidth: '100%',
                            maxHeight: 220,
                            borderRadius: 12,
                            border: '1px solid var(--border)',
                          }}
                        />
                      </div>
                    </div>
                  )}
                  <ul style={{ marginTop: 8 }}>
                    {(Array.isArray(order.items) ? order.items : []).map((item, idx) => (
                      <li key={idx}>
                        {typeof item === 'string'
                          ? item
                          : `${item.name} × ${item.qty || 1} — ${item.price || 0} شيكل`}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function RestaurantMenuManagePage() {
  const { user, isFirebaseConfigured } = useAuth()
  const restaurantId = user?.restaurantId || 'r1'
  const [items, setItems] = useState(() => readLocalMenu(restaurantId))
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setItems(readLocalMenu(restaurantId))
      return undefined
    }
    return subscribeMenuItems(restaurantId, (rows) => {
      setItems(rows.length ? rows : readLocalMenu(restaurantId))
    })
  }, [isFirebaseConfigured, restaurantId])

  const openAdd = () => {
    setEditing(null)
    setModalOpen(true)
  }

  const openEdit = (item) => {
    setEditing(item)
    setModalOpen(true)
  }

  const onSave = async (payload) => {
    setSaving(true)
    setMessage('')
    try {
      if (isFirebaseConfigured) {
        if (payload.id) {
          await updateMenuItem(payload.id, {
            name: payload.name,
            description: payload.description,
            price: payload.price,
            categoryId: payload.categoryId,
            availableFrom: payload.availableFrom || '',
            availableTo: payload.availableTo || '',
            imageFile: payload.imageFile,
            restaurantId,
          })
        } else {
          await createMenuItem(restaurantId, payload)
        }
      } else {
        setItems((prev) => {
          let next
          if (payload.id) {
            next = prev.map((item) =>
              item.id === payload.id
                ? {
                    ...item,
                    ...payload,
                    image: payload.imageFile
                      ? URL.createObjectURL(payload.imageFile)
                      : item.image,
                  }
                : item
            )
          } else {
            next = [
              {
                id: `local-${Date.now()}`,
                restaurantId,
                ...payload,
                image: payload.imageFile ? URL.createObjectURL(payload.imageFile) : '',
              },
              ...prev,
            ]
          }
          writeLocalMenu(restaurantId, next)
          return next
        })
      }
      setModalOpen(false)
      setEditing(null)
      setMessage('تم حفظ الصنف بنجاح')
    } catch (err) {
      setMessage(err.message || 'فشل حفظ الصنف')
    } finally {
      setSaving(false)
    }
  }

  const onToggle = async (item) => {
    const available = item.available === false
    if (isFirebaseConfigured) {
      await toggleMenuItemAvailability(item.id, available)
      return
    }
    setItems((prev) => {
      const next = prev.map((row) =>
        row.id === item.id ? { ...row, available } : row
      )
      writeLocalMenu(restaurantId, next)
      return next
    })
  }

  const onDelete = async (itemId) => {
    if (!window.confirm('حذف هذا الصنف؟')) return
    if (isFirebaseConfigured) {
      await deleteMenuItem(itemId)
      return
    }
    setItems((prev) => {
      const next = prev.filter((item) => item.id !== itemId)
      writeLocalMenu(restaurantId, next)
      return next
    })
  }

  const categoryName = (id) => MENU_CATEGORIES.find((c) => c.id === id)?.name || id

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div>
          <h2 className="page-title">القائمة</h2>
          <p className="page-sub">إضافة وتعديل الأصناف مع القسم ووقت التوفر</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          + إضافة صنف
        </button>
      </div>
      {message && <p className="page-sub">{message}</p>}

      <div className="list" style={{ marginTop: 16 }}>
        {items.length === 0 && <EmptyState text="لا توجد أصناف بعد" />}
        {items.map((item) => (
          <div key={item.id} className="card menu-row">
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-outline" onClick={() => openEdit(item)}>
                تعديل
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => onToggle(item)}>
                {item.available === false ? 'تفعيل' : 'إيقاف'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => onDelete(item.id)}>
                حذف
              </button>
            </div>
            <div>
              <strong>{item.name}</strong>
              <div className="muted">{item.description}</div>
              <div className="muted">
                القسم: {categoryName(item.categoryId)} · {availabilityLabel(item)}
              </div>
              <div style={{ color: 'var(--orange)', fontWeight: 800 }}>{item.price} شيكل</div>
            </div>
            {item.image ? <img src={item.image} alt={item.name} /> : <div className="menu-thumb" />}
          </div>
        ))}
      </div>

      <AddItemModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        onSave={onSave}
        loading={saving}
        initialItem={editing}
      />
    </div>
  )
}

export function RestaurantSubscriptionPage() {
  const { user, isFirebaseConfigured } = useAuth()
  const [subscription, setSubscription] = useState(null)
  const [notifications, setNotifications] = useState([])
  const [restaurant, setRestaurant] = useState(null)
  const [logoFile, setLogoFile] = useState(null)
  const [logoPreview, setLogoPreview] = useState('')
  const [savingLogo, setSavingLogo] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let unsub = () => {}
    let cancelled = false

    async function load() {
      const fallback = {
        name: user?.businessName || user?.name || 'المطعم',
        status: 'active',
        renew: 'شهري',
        type: 'monthly',
        price: 199,
      }

      if (!isFirebaseConfigured) {
        setSubscription(fallback)
        setNotifications([])
        return
      }

      try {
        const restaurantData = user?.restaurantId
          ? await getRestaurant(user.restaurantId)
          : await getRestaurantByOwner(user?.uid)
        if (!cancelled && restaurantData) {
          setRestaurant(restaurantData)
          setLogoPreview(restaurantData.logoUrl || '')
        }

        if (user?.restaurantId) {
          const sub = await getSubscriptionForRestaurant(user.restaurantId)
          if (!cancelled) {
            setSubscription(
              sub
                ? { ...sub, price: 199, type: 'monthly' }
                : fallback
            )
          }
        } else if (!cancelled) {
          setSubscription(fallback)
        }

        if (user?.uid) {
          unsub = subscribeNotifications(user.uid, (rows) => {
            if (!cancelled) setNotifications(rows)
          })
        }
      } catch {
        if (!cancelled) setSubscription(fallback)
      }
    }

    load()
    return () => {
      cancelled = true
      unsub()
    }
  }, [user, isFirebaseConfigured])

  const onLogoChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLogoFile(file)
    const reader = new FileReader()
    reader.onloadend = () => setLogoPreview(reader.result)
    reader.readAsDataURL(file)
  }

  const saveLogo = async () => {
    setMessage('')
    if (!logoFile) {
      setMessage('اختر صورة الشعار أولاً')
      return
    }
    setSavingLogo(true)
    try {
      if (isFirebaseConfigured && (restaurant?.id || user?.restaurantId)) {
        const id = restaurant?.id || user.restaurantId
        const logoUrl = await uploadRestaurantAsset(id, logoFile)
        await updateRestaurant(id, { logoUrl })
        setRestaurant((prev) => ({ ...(prev || {}), logoUrl }))
        setMessage('تم حفظ شعار المطعم')
      } else {
        localStorage.setItem('rh_restaurant_logo', logoPreview)
        setMessage('تم حفظ الشعار محلياً (فعّل Firebase للمزامنة)')
      }
      setLogoFile(null)
    } catch (err) {
      setMessage(err.message || 'فشل حفظ الشعار')
    } finally {
      setSavingLogo(false)
    }
  }

  const endsLabel = subscription?.endsAt
    ? new Date(subscription.endsAt).toLocaleDateString('ar')
    : subscription?.renew || '—'

  return (
    <div>
      <h2 className="page-title">الاشتراك</h2>
      <p className="page-sub">اشتراك شهري فقط + شعار المطعم</p>

      <div className="card" style={{ padding: 18, marginTop: 16 }}>
        <StatusBadge status={subscription?.status || 'active'} />
        <h3>الخطة الشهرية</h3>
        <p className="muted">التجديد: {endsLabel}</p>
        <strong style={{ color: 'var(--orange)', fontSize: 24 }}>199 شيكل / شهر</strong>
        <p className="muted" style={{ marginTop: 8 }}>
          الاشتراكات المتاحة للمنصة شهرية فقط.
        </p>
      </div>

      <div className="card" style={{ padding: 18, marginTop: 14 }}>
        <h3 style={{ marginTop: 0 }}>شعار المطعم</h3>
        <div style={{ position: 'relative', marginTop: 10 }}>
          <input
            type="file"
            accept="image/*"
            onChange={onLogoChange}
            style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', zIndex: 2 }}
          />
          <div
            style={{
              border: '2px dashed var(--orange)',
              borderRadius: 16,
              minHeight: 140,
              display: 'grid',
              placeItems: 'center',
              padding: 12,
            }}
          >
            {logoPreview ? (
              <img
                src={logoPreview}
                alt="شعار المطعم"
                style={{ maxHeight: 120, objectFit: 'contain' }}
              />
            ) : (
              <span className="muted">اضغط لرفع شعار المطعم</span>
            )}
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          style={{ marginTop: 12 }}
          disabled={savingLogo}
          onClick={saveLogo}
        >
          {savingLogo ? 'جارٍ الحفظ...' : 'حفظ الشعار'}
        </button>
        {message && <p className="page-sub">{message}</p>}
      </div>

      <div className="card" style={{ padding: 18, marginTop: 14 }}>
        <h3 style={{ marginTop: 0 }}>إشعارات الاشتراك</h3>
        {notifications.length === 0 ? (
          <p className="muted">لا توجد إشعارات حالياً.</p>
        ) : (
          <div className="list">
            {notifications.map((n) => (
              <div key={n.id} className="card" style={{ padding: 12 }}>
                <strong>{n.title}</strong>
                <div className="muted">{n.body}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export function RestaurantReviewsPage() {
  return (
    <div>
      <h2 className="page-title">التقييمات</h2>
      <div className="list" style={{ marginTop: 16 }}>
        {[
          { name: 'سارة', rating: 5, text: 'أكل ممتاز وتوصيل سريع' },
          { name: 'خالد', rating: 4, text: 'الطعم رائع والكمية جيدة' },
        ].map((r, i) => (
          <div key={i} className="card" style={{ padding: 14 }}>
            <strong>
              {r.name} · {'★'.repeat(r.rating)}
            </strong>
            <div className="muted">{r.text}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function RestaurantPaymentsPage() {
  return <RestaurantSubscriptionPage />
}
