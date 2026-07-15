import { useState } from 'react'
import { DRIVERS, ORDERS } from '../../data/mock'
import { StatusBadge } from '../../components/ui'

export function DeliveryOrdersPage() {
  const orders = [
    {
      ...ORDERS[2],
      status: 'delivering',
      driver: 'محمد أحمد',
    },
    {
      id: 'ORD-3042',
      restaurant: 'برغر برايم',
      customer: 'نورة السبيعي',
      address: 'حي العليا، طريق الملك فهد',
      distance: '2.1 كم',
      total: 145,
      status: 'waiting',
      driver: null,
    },
    {
      id: 'ORD-3040',
      restaurant: 'بيتزا روما',
      customer: 'فهد العتيبي',
      address: 'حي الروضة',
      distance: '4.5 كم',
      total: 180,
      status: 'received',
      driver: 'خالد سالم',
    },
  ]

  return (
    <div>
      <h2 className="page-title">إدارة الطلبات</h2>
      <p className="page-sub">
        <span style={{ color: 'var(--success)' }}>● مباشر</span> · 3 طلب نشط
      </p>
      <div className="list" style={{ marginTop: 16 }}>
        {orders.map((o) => (
          <div key={o.id} className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <strong>{o.restaurant}</strong>
                <div className="muted">{o.id}</div>
                <div>👤 {o.customer}</div>
                <div>📍 {o.address}</div>
                <div>↗ {o.distance}</div>
                {o.driver && <div>السائق: {o.driver}</div>}
              </div>
              <div style={{ textAlign: 'left' }}>
                <StatusBadge status={o.status} />
                <div style={{ color: 'var(--orange)', fontWeight: 800, fontSize: 22, marginTop: 10 }}>
                  {o.total} شيكل
                </div>
                {!o.driver && (
                  <button className="btn btn-primary" style={{ marginTop: 10 }}>
                    تعيين سائق
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function DriversPage() {
  const [drivers, setDrivers] = useState(DRIVERS)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', area: '' })

  const stats = {
    active: drivers.filter((d) => d.status === 'active').length,
    busy: drivers.filter((d) => d.status === 'busy').length,
    unavailable: drivers.filter((d) => d.status === 'unavailable').length,
  }

  const addDriver = (e) => {
    e.preventDefault()
    setDrivers((prev) => [
      {
        id: `d${Date.now()}`,
        ...form,
        rating: 5,
        deliveries: 0,
        status: 'active',
      },
      ...prev,
    ])
    setForm({ name: '', phone: '', area: '' })
    setShowForm(false)
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 className="page-title">إدارة السائقين</h2>
          <p className="page-sub">{drivers.length} سائق مسجل</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
          + إضافة سائق
        </button>
      </div>

      {showForm && (
        <form className="card" style={{ padding: 16, marginTop: 14 }} onSubmit={addDriver}>
          <div className="field">
            <label>الاسم</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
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
            <label>المنطقة</label>
            <input
              value={form.area}
              onChange={(e) => setForm({ ...form, area: e.target.value })}
              required
            />
          </div>
          <button className="btn btn-primary">حفظ السائق</button>
        </form>
      )}

      <div className="stats">
        <div className="card stat">
          <span className="muted">نشطون</span>
          <strong>{stats.active}</strong>
        </div>
        <div className="card stat">
          <span className="muted">مشغولون</span>
          <strong>{stats.busy}</strong>
        </div>
        <div className="card stat">
          <span className="muted">غير متاحون</span>
          <strong>{stats.unavailable}</strong>
        </div>
      </div>

      <div className="list">
        {drivers.map((d) => (
          <div key={d.id} className="card" style={{ padding: 14, display: 'flex', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <div className="avatar">{d.name[0]}</div>
              <div>
                <strong>
                  {d.name}{' '}
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      display: 'inline-block',
                      borderRadius: '50%',
                      background:
                        d.status === 'active'
                          ? 'var(--success)'
                          : d.status === 'busy'
                            ? 'var(--orange)'
                            : '#9ca3af',
                    }}
                  />
                </strong>
                <div className="muted">{d.phone}</div>
                <div>
                  ⭐ {d.rating} · 📍 {d.area}
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'left' }}>
              <div>
                <strong>{d.deliveries}</strong>
                <div className="muted">توصيل</div>
              </div>
              <button
                className="btn btn-ghost"
                style={{ marginTop: 8 }}
                onClick={() => setDrivers((prev) => prev.filter((x) => x.id !== d.id))}
              >
                🗑
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function DeliveryTrackingPage() {
  return (
    <div>
      <h2 className="page-title">التتبع المباشر</h2>
      <div className="chart-placeholder" style={{ marginTop: 16, height: 360 }}>
        خريطة تتبع السائقين والطلبات — جاهزة للربط مع Firebase + Maps
      </div>
    </div>
  )
}

export function DeliverySubscriptionPage() {
  return (
    <div>
      <h2 className="page-title">الاشتراك</h2>
      <div className="card" style={{ padding: 18, marginTop: 16 }}>
        <StatusBadge status="active" />
        <h3>باقة شركات التوصيل</h3>
        <p className="muted">التجديد: 20 مارس 2027</p>
        <strong style={{ color: 'var(--orange)', fontSize: 24 }}>299 شيكل / شهر</strong>
      </div>
    </div>
  )
}

export function DeliveryPerformancePage() {
  return (
    <div>
      <h2 className="page-title">الأداء</h2>
      <div className="stats">
        <div className="card stat">
          <span className="muted">طلبات اليوم</span>
          <strong>48</strong>
        </div>
        <div className="card stat">
          <span className="muted">متوسط التوصيل</span>
          <strong>28د</strong>
        </div>
        <div className="card stat">
          <span className="muted">تقييم السائقين</span>
          <strong>4.8</strong>
        </div>
      </div>
      <div className="chart-placeholder">مخطط أداء أسبوعي — جاهز لبيانات Firebase</div>
    </div>
  )
}
