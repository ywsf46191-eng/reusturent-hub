import { useEffect, useState } from 'react'
import { FiBell, FiCreditCard } from 'react-icons/fi'
import { useAuth } from '../../../context/AuthContext'
import {
  getSubscriptionForRestaurant,
  subscribeNotifications,
} from '../../../services/admin'
import { StatusBadge } from '../../../components/ui'

const LOCAL_NOTIF_KEY = 'rh_merchant_notifications'

function readLocalNotifications(businessName) {
  try {
    const raw = localStorage.getItem(LOCAL_NOTIF_KEY)
    const list = raw ? JSON.parse(raw) : []
    if (!businessName) return list
    return list.filter(
      (n) => !n.restaurantName || n.restaurantName === businessName
    )
  } catch {
    return []
  }
}

export default function SubscriptionPage() {
  const { user, isFirebaseConfigured } = useAuth()
  const [subscription, setSubscription] = useState(null)
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let unsub = () => {}
    let cancelled = false

    async function load() {
      setLoading(true)
      try {
        const placeId = user?.restaurantId || user?.mallId || user?.storeId
        if (isFirebaseConfigured && placeId) {
          const sub = await getSubscriptionForRestaurant(placeId)
          if (!cancelled) setSubscription(sub)
        } else if (!cancelled) {
          setSubscription({
            name: user?.businessName || user?.name || 'مطعمك',
            status: 'active',
            renew: 'قريباً',
            type: 'restaurant',
          })
        }

        if (isFirebaseConfigured && user?.uid) {
          unsub = subscribeNotifications(user.uid, (rows) => {
            if (!cancelled) setNotifications(rows)
          })
        } else if (!cancelled) {
          setNotifications(readLocalNotifications(user?.businessName || user?.name))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
      unsub()
    }
  }, [user, isFirebaseConfigured])

  const endsLabel = subscription?.endsAt
    ? new Date(subscription.endsAt).toLocaleDateString('ar')
    : subscription?.renew || '—'

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-3xl">
      <div>
        <h1 className="text-lg font-bold text-[var(--text)] flex items-center gap-2">
          <FiCreditCard className="text-[var(--orange)]" />
          الاشتراك
        </h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          حالة اشتراكك وإشعارات التذكير من إدارة المنصة
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-[var(--muted)]">جارٍ التحميل...</p>
      ) : (
        <div className="bg-white border border-[var(--border)] rounded-[var(--radius)] p-4 sm:p-6 shadow-[var(--shadow)] space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <strong>{subscription?.name || user?.businessName || 'مطعمك'}</strong>
            {subscription?.status && <StatusBadge status={subscription.status} />}
          </div>
          <p className="text-sm text-[var(--muted)]">تاريخ التجديد: {endsLabel}</p>
          {!subscription && (
            <p className="text-sm text-[var(--muted)]">لا يوجد اشتراك مسجّل بعد.</p>
          )}
        </div>
      )}

      <div className="bg-white border border-[var(--border)] rounded-[var(--radius)] p-4 sm:p-6 shadow-[var(--shadow)]">
        <h2 className="font-bold text-[var(--text)] flex items-center gap-2 mb-4">
          <FiBell /> إشعارات الاشتراك
        </h2>
        {notifications.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">لا توجد إشعارات حالياً.</p>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3"
              >
                <strong className="text-sm text-[var(--text)]">{n.title}</strong>
                <p className="text-sm text-[var(--muted)] mt-1">{n.body}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
