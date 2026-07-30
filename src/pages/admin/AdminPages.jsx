import { useState } from 'react'
import { RESTAURANTS, SUBSCRIPTIONS } from '../../data/mock'
import { StatusBadge } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { seedInitialDataViaFunction } from '../../services/admin'

export function AdminDashboardPage() {
  const { isFirebaseConfigured } = useAuth()
  const [seedMsg, setSeedMsg] = useState('')

  const runSeed = async () => {
    setSeedMsg('')
    try {
      const result = await seedInitialDataViaFunction()
      setSeedMsg(`تمت تهيئة البيانات: ${result.restaurants} مطاعم و ${result.menuItems} أصناف`)
    } catch (err) {
      setSeedMsg(err.message || 'فشلت تهيئة البيانات — تأكد من نشر Cloud Functions')
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end' }}>
        <div>
          <h2 className="page-title">لوحة التحكم العامة</h2>
          <p className="page-sub">الأربعاء، 15 يوليو 2026</p>
        </div>
        {isFirebaseConfigured && (
          <button className="btn btn-primary" type="button" onClick={runSeed}>
            تهيئة بيانات Firebase
          </button>
        )}
      </div>
      {seedMsg && <p className="page-sub">{seedMsg}</p>}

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
  const { createManagedAccount, getAccounts, deleteManagedAccount } = useAuth()
  const [tab, setTab] = useState('restaurants')
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    businessName: '',
    role: 'restaurant',
  })

  const accounts = getAccounts()
  const restaurants = accounts.filter((a) => a.role === 'restaurant')
  const delivery = accounts.filter((a) => a.role === 'delivery')
  const customers = accounts.filter((a) => a.role === 'customer')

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
    } catch (err) {
      setError(err.message || 'فشل إنشاء الحساب')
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div>
          <h2 className="page-title">إدارة الحسابات</h2>
          <p className="page-sub">إنشاء حسابات المطاعم والدليفري من هنا فقط</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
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

      <div className="tabs">
        <button
          className={`tab${tab === 'restaurants' ? ' active' : ''}`}
          onClick={() => setTab('restaurants')}
        >
          المطاعم ({restaurants.length})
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
          {restaurants.length === 0 && (
            <EmptyHint text="لا توجد حسابات مطاعم بعد — أنشئ حساباً من الزر أعلاه" />
          )}
          {restaurants.map((a) => (
            <AccountCard
              key={a.uid}
              account={a}
              roleLabel={roleLabel[a.role]}
              onDelete={() => deleteManagedAccount(a.uid)}
            />
          ))}
          {RESTAURANTS.map((r) => (
            <div key={r.id} className="card" style={{ padding: 14, display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <strong>{r.name}</strong>
                <div className="muted">واجهة عرض · {r.category} · ⭐ {r.rating}</div>
              </div>
              <StatusBadge status="active" />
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
              onDelete={() => deleteManagedAccount(a.uid)}
            />
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="list">
          {customers.map((a) => (
            <div key={a.uid} className="card" style={{ padding: 14, display: 'flex', gap: 12, alignItems: 'center' }}>
              <div className="avatar">{(a.name || 'ع')[0]}</div>
              <div>
                <strong>{a.name}</strong>
                <div className="muted">{a.email} · عميل</div>
              </div>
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
    <div className="card" style={{ padding: 14, display: 'flex', justifyContent: 'space-between', gap: 12 }}>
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
          التسجيل العام للعملاء فقط. حسابات المطاعم والدليفري تُنشأ من صفحة الحسابات.
        </p>
        <p className="muted">
          حساب المدير التجريبي: <code>admin@restauranthub.com</code> / <code>123456</code>
        </p>
      </div>
    </div>
  )
}
