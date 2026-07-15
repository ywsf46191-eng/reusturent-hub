import { useState } from 'react'
import { RESTAURANTS, SUBSCRIPTIONS } from '../../data/mock'
import { StatusBadge } from '../../components/ui'

export function AdminDashboardPage() {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end' }}>
        <div>
          <h2 className="page-title">لوحة التحكم العامة</h2>
          <p className="page-sub">الأربعاء، 15 يوليو 2026</p>
        </div>
      </div>

      <div className="stats">
        <div className="card stat">
          <span className="muted">إجمالي المستخدمين</span>
          <strong>12,847</strong>
          <div className="muted">+8% هذا الشهر</div>
        </div>
        <div className="card stat">
          <span className="muted">المطاعم والمحلات</span>
          <strong>342</strong>
          <div className="muted">15 جديد</div>
        </div>
        <div className="card stat">
          <span className="muted">إيرادات الشهر</span>
          <strong>1297</strong>
          <div className="muted">شيكل</div>
        </div>
        <div className="card stat">
          <span className="muted">طلبات اليوم</span>
          <strong>267</strong>
          <div className="muted">+22% عن أمس</div>
        </div>
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 14 }}>
        <strong>الطلبات والإيرادات — آخر 7 أيام</strong>
        <div className="chart-placeholder" style={{ marginTop: 12 }}>
          مخطط خطي — يُربَط لاحقاً بتجميعات Firestore
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 14 }}>
        <div className="card" style={{ padding: 16 }}>
          <strong>آخر الطلبات</strong>
          <div className="list" style={{ marginTop: 12 }}>
            {[
              ['#3041', 'جاري التوصيل', 'delivering'],
              ['#3040', 'قيد التحضير', 'preparing'],
              ['#3039', 'تم التسليم', 'delivered'],
            ].map(([id, , status]) => (
              <div key={id} style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{id}</span>
                <StatusBadge status={status} />
              </div>
            ))}
          </div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <strong>توزيع الطلبات</strong>
          <div className="chart-placeholder" style={{ marginTop: 12, height: 180 }}>
            مشهيات 35% · برجر 25% · بيتزا 20%
          </div>
        </div>
      </div>
    </div>
  )
}

export function AdminAccountsPage() {
  const [tab, setTab] = useState('restaurants')

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="page-title">إدارة الحسابات</h2>
        <button className="btn btn-primary">+ إضافة</button>
      </div>
      <div className="tabs">
        <button
          className={`tab${tab === 'restaurants' ? ' active' : ''}`}
          onClick={() => setTab('restaurants')}
        >
          المطاعم
        </button>
        <button
          className={`tab${tab === 'users' ? ' active' : ''}`}
          onClick={() => setTab('users')}
        >
          المستخدمون
        </button>
      </div>

      {tab === 'restaurants' ? (
        <div className="list">
          {RESTAURANTS.map((r) => (
            <div key={r.id} className="card" style={{ padding: 14, display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <strong>{r.name}</strong>
                <div className="muted">{r.category} · ⭐ {r.rating}</div>
              </div>
              <StatusBadge status="active" />
            </div>
          ))}
        </div>
      ) : (
        <div className="list">
          {['أحمد السعيد', 'سارة العتيبي', 'نورة السبيعي'].map((name) => (
            <div key={name} className="card" style={{ padding: 14, display: 'flex', gap: 12, alignItems: 'center' }}>
              <div className="avatar">{name[0]}</div>
              <div>
                <strong>{name}</strong>
                <div className="muted">عميل</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function AdminSubscriptionsPage() {
  return (
    <div>
      <h2 className="page-title">إدارة الاشتراكات</h2>
      <div className="stats">
        <div className="card stat">
          <span className="muted">إيرادات الشهر</span>
          <strong>1297</strong>
        </div>
        <div className="card stat">
          <span className="muted">الاشتراكات النشطة</span>
          <strong>2</strong>
        </div>
      </div>
      <h3>جميع الاشتراكات</h3>
      <div className="list">
        {SUBSCRIPTIONS.map((s) => (
          <div key={s.id} className="card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <strong>{s.name}</strong>
                <div className="muted">{s.type}</div>
                <div className="muted">التجديد: {s.renew}</div>
              </div>
              <div style={{ textAlign: 'left' }}>
                <StatusBadge status={s.status} />
                {s.status === 'ended' && (
                  <button className="btn btn-outline" style={{ marginTop: 8, display: 'block' }}>
                    تجديد الاشتراك
                  </button>
                )}
              </div>
            </div>
            <button className="btn btn-ghost" style={{ marginTop: 10, width: '100%' }}>
              تذكير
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
  return (
    <div>
      <h2 className="page-title">النظام</h2>
      <div className="card" style={{ padding: 18, marginTop: 16 }}>
        <p>
          <strong>إعدادات Firebase:</strong> ضع مفاتيح المشروع في ملف <code>.env</code>
        </p>
        <p className="muted">
          النسخة الحالية تعمل بوضع محلي (Mock) حتى تُضبط مفاتيح Firebase الفعلية.
        </p>
      </div>
    </div>
  )
}
