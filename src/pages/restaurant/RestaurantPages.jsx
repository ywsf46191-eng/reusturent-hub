import { MENU_ITEMS, ORDERS } from '../../data/mock'
import { EmptyState, StatusBadge } from '../../components/ui'

export function RestaurantOrdersPage() {
  const orders = ORDERS

  return (
    <div>
      <h2 className="page-title">الطلبات</h2>
      <p className="page-sub">إدارة طلبات المطعم</p>
      <div className="list" style={{ marginTop: 16 }}>
        {orders.map((o) => (
          <div key={o.id} className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <strong>{o.id}</strong>
                <div className="muted">{o.date}</div>
                <div>{o.items}</div>
              </div>
              <div style={{ textAlign: 'left' }}>
                <StatusBadge status={o.status} />
                <div style={{ color: 'var(--orange)', fontWeight: 800, marginTop: 8 }}>
                  {o.total} شيكل
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function RestaurantMenuManagePage() {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 className="page-title">القائمة</h2>
          <p className="page-sub">تعديل أصناف القائمة</p>
        </div>
        <button className="btn btn-primary">+ إضافة صنف</button>
      </div>
      <div className="list" style={{ marginTop: 16 }}>
        {MENU_ITEMS.filter((m) => m.restaurantId === 'r1').map((item) => (
          <div key={item.id} className="card menu-row">
            <button className="btn btn-outline">تعديل</button>
            <div>
              <strong>{item.name}</strong>
              <div className="muted">{item.description}</div>
              <div style={{ color: 'var(--orange)', fontWeight: 800 }}>{item.price} شيكل</div>
            </div>
            {item.image ? <img src={item.image} alt={item.name} /> : <div className="menu-thumb" />}
          </div>
        ))}
      </div>
    </div>
  )
}

export function RestaurantSubscriptionPage() {
  return (
    <div>
      <h2 className="page-title">الاشتراك</h2>
      <div className="card" style={{ padding: 18, marginTop: 16 }}>
        <StatusBadge status="active" />
        <h3>الخطة الشهرية</h3>
        <p className="muted">التجديد: 1 فبراير 2027</p>
        <strong style={{ color: 'var(--orange)', fontSize: 24 }}>199 شيكل / شهر</strong>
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
        {false && <EmptyState />}
      </div>
    </div>
  )
}
