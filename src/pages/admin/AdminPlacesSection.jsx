import { useEffect, useState } from 'react'
import { StatusBadge } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { deleteManagedAccountFully } from '../../services/admin'
import { deleteMall, listMalls, updateMall } from '../../services/malls'
import { deleteStore, listStores, updateStore } from '../../services/stores'

const MALL_TYPES = [
  { id: 'fashion', name: 'أزياء' },
  { id: 'tools', name: 'أدوات' },
  { id: 'perfumes', name: 'عطور' },
  { id: 'veterinary', name: 'بيطري' },
  { id: 'mixed', name: 'متنوع' },
]

const STORE_TYPES = [
  { id: 'grocery', name: 'بقالة' },
  { id: 'vegetables', name: 'خضار' },
  { id: 'bakery', name: 'مخبز' },
  { id: 'drinks', name: 'مشروبات' },
  { id: 'mixed', name: 'متنوع' },
]

const emptyForm = () => ({
  managerName: '',
  email: '',
  phone: '',
  password: '',
  name: '',
  categoryId: 'mixed',
  fee: 10,
  minOrder: 50,
  time: '30-45 دقيقة',
  rating: 4.5,
  image: '',
  logoUrl: '',
})

export function AdminPlacesSection({ kind, isFirebaseConfigured }) {
  const { createManagedAccount } = useAuth()
  const isMall = kind === 'mall'
  const categories = isMall ? MALL_TYPES : STORE_TYPES
  const label = isMall ? 'المول' : 'المتجر'
  const labelPlural = isMall ? 'المولات' : 'المتاجر'

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm())

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      if (!isFirebaseConfigured) {
        setItems([])
        return
      }
      const rows = isMall ? await listMalls() : await listStores()
      setItems(rows)
    } catch (err) {
      setError(err.message || `تعذر تحميل ${labelPlural}`)
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [isFirebaseConfigured, kind])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm())
    setShowForm(true)
    setError('')
    setOk('')
  }

  const openEdit = (item) => {
    setEditing(item)
    setForm({
      ...emptyForm(),
      managerName: item.managerName || '',
      email: item.ownerEmail || '',
      phone: item.phone || '',
      name: item.name || '',
      categoryId: item.categoryId || 'mixed',
      fee: item.fee ?? 10,
      minOrder: item.minOrder ?? 50,
      time: item.time || '',
      rating: item.rating ?? 4.5,
      image: item.image || '',
      logoUrl: item.logoUrl || '',
    })
    setShowForm(true)
    setError('')
    setOk('')
  }

  const buildPayload = () => {
    const categoryId = form.categoryId || 'mixed'
    return {
      name: form.name.trim(),
      categoryId,
      category: categories.find((c) => c.id === categoryId)?.name || label,
      fee: Number(form.fee) || 0,
      minOrder: Number(form.minOrder) || 0,
      time: String(form.time || '').trim(),
      rating: Number(form.rating) || 0,
      image: String(form.image || '').trim(),
      logoUrl: String(form.logoUrl || '').trim(),
      active: true,
    }
  }

  const onSave = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) {
      setError(`اسم ${label} مطلوب`)
      return
    }
    if (!editing && (!form.email.trim() || !form.password || !form.phone.trim() || !form.managerName.trim())) {
      setError('اسم المسؤول والإيميل والهاتف وكلمة المرور مطلوبة لإنشاء حساب الدخول')
      return
    }
    setSaving(true)
    setError('')
    setOk('')
    try {
      const payload = buildPayload()
      if (!isFirebaseConfigured) {
        setOk('تم الحفظ محلياً — فعّل Firebase للحفظ على السيرفر')
        setShowForm(false)
        return
      }
      if (editing?.id) {
        if (isMall) await updateMall(editing.id, payload)
        else await updateStore(editing.id, payload)
        setOk(`تم تحديث ${label}`)
      } else {
        await createManagedAccount({
          name: form.managerName.trim(),
          email: form.email.trim(),
          password: form.password,
          phone: form.phone.trim(),
          role: isMall ? 'mall' : 'store',
          businessName: payload.name,
          placePatch: payload,
        })
        setOk(`تم إنشاء حساب ${label} — يمكنه الدخول بالإيميل وكلمة المرور لإضافة الأصناف والصور`)
      }
      setShowForm(false)
      await load()
    } catch (err) {
      setError(err.message || 'فشل الحفظ')
    } finally {
      setSaving(false)
    }
  }

  const onDelete = async (item) => {
    if (!window.confirm(`هل تريد حذف هذا ${label}؟`)) return
    setError('')
    try {
      if (isFirebaseConfigured) {
        if (item.ownerId) {
          await deleteManagedAccountFully(item.ownerId, {
            mallId: isMall ? item.id : '',
            storeId: isMall ? '' : item.id,
          })
        } else if (isMall) {
          await deleteMall(item.id)
        } else {
          await deleteStore(item.id)
        }
      }
      setOk(`تم حذف ${label}`)
      await load()
    } catch (err) {
      setError(err.message || 'فشل الحذف')
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
        <p className="page-sub" style={{ margin: 0 }}>
          إنشاء حساب {label} بإيميل وكلمة مرور — صاحب الحساب يدخل لوحة التحكم ويضيف الأصناف والصور
        </p>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          + {label} جديد
        </button>
      </div>

      {showForm && (
        <form className="card" style={{ padding: 16, marginBottom: 14 }} onSubmit={onSave}>
          <h3 style={{ marginTop: 0 }}>{editing ? `تعديل ${label}` : `إضافة ${label}`}</h3>
          {!editing && (
            <>
              <div className="field">
                <label>اسم المسؤول</label>
                <input
                  value={form.managerName}
                  onChange={(e) => setForm({ ...form, managerName: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>الإيميل (تسجيل الدخول)</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  dir="ltr"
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
            </>
          )}
          <div className="field">
            <label>اسم {label}</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="field">
            <label>التصنيف</label>
            <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>رسوم التوصيل</label>
            <input type="number" min="0" value={form.fee} onChange={(e) => setForm({ ...form, fee: e.target.value })} />
          </div>
          <div className="field">
            <label>الحد الأدنى للطلب</label>
            <input
              type="number"
              min="0"
              value={form.minOrder}
              onChange={(e) => setForm({ ...form, minOrder: e.target.value })}
            />
          </div>
          <div className="field">
            <label>وقت التوصيل</label>
            <input value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} placeholder="30-45 دقيقة" />
          </div>
          <div className="field">
            <label>التقييم</label>
            <input
              type="number"
              min="0"
              max="5"
              step="0.1"
              value={form.rating}
              onChange={(e) => setForm({ ...form, rating: e.target.value })}
            />
          </div>
          <div className="field">
            <label>رابط الصورة</label>
            <input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} dir="ltr" />
          </div>
          <div className="field">
            <label>رابط الشعار</label>
            <input value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} dir="ltr" />
          </div>
          {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'جارٍ الحفظ...' : 'حفظ'}
            </button>
            <button className="btn btn-ghost" type="button" onClick={() => setShowForm(false)}>
              إلغاء
            </button>
          </div>
        </form>
      )}

      {ok && <div className="card" style={{ padding: 12, marginBottom: 12, color: 'var(--success)' }}>{ok}</div>}
      {error && !showForm && (
        <div className="card" style={{ padding: 12, marginBottom: 12, color: 'var(--danger)' }}>
          {error}
        </div>
      )}
      {loading && <p className="muted">جارٍ التحميل...</p>}

      <div className="list">
        {!loading && items.length === 0 && (
          <div className="empty card">لا توجد {labelPlural} بعد — اضغط «{label} جديد» للإضافة</div>
        )}
        {items.map((item) => (
          <div
            key={item.id}
            className="card"
            style={{ padding: 14, display: 'flex', justifyContent: 'space-between', gap: 12 }}
          >
            <div>
              <strong>{item.name}</strong>
              <div className="muted">
                {item.category || '—'}
                {item.rating != null ? ` · ⭐ ${item.rating}` : ''}
                {item.ownerId ? ' · له حساب دخول' : ' · بدون حساب دخول'}
              </div>
            </div>
            <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <StatusBadge status={item.active === false ? 'paused' : 'active'} />
              <button type="button" className="btn btn-outline" onClick={() => openEdit(item)}>
                تعديل
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={async () => {
                  if (!isFirebaseConfigured) return
                  try {
                    const next = item.active === false
                    if (isMall) await updateMall(item.id, { active: next })
                    else await updateStore(item.id, { active: next })
                    setOk(next ? `تم تشغيل ${label}` : `تم إيقاف ${label}`)
                    await load()
                  } catch (err) {
                    setError(err.message || 'فشل تغيير الحالة')
                  }
                }}
              >
                {item.active === false ? 'تشغيل' : 'إيقاف'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => onDelete(item)}>
                حذف
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
