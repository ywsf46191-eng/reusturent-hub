import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  createMenuCategory,
  deleteMenuCategory,
} from '../services/menuCategories.js'

const PLACE_NOUN = {
  restaurant: 'المطعم',
  mall: 'المول',
  store: 'المتجر',
}

const PLACE_UNLINKED = {
  restaurant: 'الحساب غير مربوط بمطعم — سجّل الخروج ثم ادخل من جديد',
  mall: 'الحساب غير مربوط بمول — سجّل الخروج ثم ادخل من جديد',
  store: 'الحساب غير مربوط بمتجر — سجّل الخروج ثم ادخل من جديد',
}

const PLACE_HINT = {
  restaurant: 'مثال: مشويات، مشروبات، حلويات...',
  mall: 'مثال: أزياء، إلكترونيات، منظفات...',
  store: 'مثال: أساسيات، طازج، عروض...',
}

export function MenuCategoriesPanel({
  restaurantId,
  categories = [],
  items = [],
  onMessage,
  compact = false,
}) {
  const { user } = useAuth()
  const placeNoun = PLACE_NOUN[user?.role] || 'المكان'
  const hint = PLACE_HINT[user?.role] || 'مثال: قسم 1، قسم 2...'
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  const onAdd = async (e) => {
    e.preventDefault()
    if (!restaurantId) {
      onMessage?.(PLACE_UNLINKED[user?.role] || 'الحساب غير مربوط بمكان — سجّل الخروج ثم ادخل من جديد')
      return
    }
    if (!name.trim()) {
      onMessage?.('اكتب اسم القسم أولاً ثم اضغط «قسم جديد»')
      return
    }
    setBusy(true)
    onMessage?.('')
    try {
      await createMenuCategory(restaurantId, name)
      setName('')
      onMessage?.('تم إضافة القسم')
    } catch (err) {
      onMessage?.(err.message || 'فشل إضافة القسم')
    } finally {
      setBusy(false)
    }
  }

  const onDelete = async (category) => {
    const count = items.filter((item) => item.categoryId === category.id).length
    const label = count
      ? `القسم «${category.name}» يحتوي ${count} صنف/أصناف. احذف الأصناف أولاً.`
      : `حذف قسم «${category.name}»؟`
    if (!window.confirm(label)) return
    if (count) return

    setBusy(true)
    onMessage?.('')
    try {
      await deleteMenuCategory(category.id, restaurantId)
      onMessage?.('تم حذف القسم')
    } catch (err) {
      onMessage?.(err.message || 'فشل حذف القسم')
    } finally {
      setBusy(false)
    }
  }

  const wrapClass = compact ? '' : 'card'
  const wrapStyle = compact ? { marginBottom: 14 } : { padding: 16, marginBottom: 14 }

  return (
    <div className={wrapClass} style={wrapStyle}>
      <h3 style={{ marginTop: 0, marginBottom: 8 }}>أقسام القائمة</h3>
      <p className="muted" style={{ marginTop: 0, marginBottom: 12, fontSize: 14 }}>
        أضف الأقسام التي تناسب {placeNoun} — ثم ضع الأصناف داخل كل قسم
      </p>

      <form
        className="field-framed"
        onSubmit={onAdd}
        style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}
      >
        <input
          className="input-framed"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={hint}
          style={{ flex: '1 1 200px', width: 'auto' }}
          disabled={busy || !restaurantId}
        />
        <button type="submit" className="btn btn-primary" disabled={busy}>
          + قسم جديد
        </button>
      </form>

      {categories.length === 0 ? (
        <p className="muted" style={{ margin: 0 }}>
          لا توجد أقسام بعد — أضف قسمك الأول ثم أضف الأصناف
        </p>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {categories.map((cat) => {
            const count = items.filter((item) => item.categoryId === cat.id).length
            return (
              <div
                key={cat.id}
                className="card"
                style={{
                  padding: '8px 12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span>
                  <strong>{cat.name}</strong>
                  <span className="muted"> ({count})</span>
                </span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: '2px 8px', fontSize: 12 }}
                  disabled={busy}
                  onClick={() => onDelete(cat)}
                >
                  حذف
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
