import { useState } from 'react'
import { FiPlus } from 'react-icons/fi'

export function IconBox({ icon: Icon, size = 18, className = '' }) {
  return (
    <span className={`icon-box${className ? ` ${className}` : ''}`}>
      <Icon size={size} aria-hidden />
    </span>
  )
}

export function IconButton({ icon: Icon, label, className = 'icon-btn', ...props }) {
  return (
    <button type="button" className={className} {...props}>
      <Icon size={18} aria-hidden />
      {label && <span className="icon-btn-label">{label}</span>}
    </button>
  )
}

export function Logo({ compact = false }) {
  return (
    <div className="logo">
      {!compact && <span>RESTAURANT</span>}
      <span className="hub">HUB</span>
    </div>
  )
}

export function StatusBadge({ status }) {
  const map = {
    delivered: ['تم التسليم', 'badge-green'],
    canceled: ['ملغي', 'badge-red'],
    delivering: ['جاري التوصيل', 'badge-purple'],
    preparing: ['قيد التحضير', 'badge-orange'],
    waiting: ['انتظار سائق', 'badge-blue'],
    received: ['تم الاستلام', 'badge-purple'],
    active: ['نشط', 'badge-green'],
    paused: ['متوقف', 'badge-gray'],
    ended: ['انتهى', 'badge-gray'],
    busy: ['مشغول', 'badge-orange'],
    unavailable: ['غير متاح', 'badge-gray'],
  }
  const [label, cls] = map[status] || [status, 'badge-gray']
  return <span className={`badge ${cls}`}>{label}</span>
}

export function EmptyState({ text = 'لا توجد بيانات حالياً' }) {
  return <div className="empty card">{text}</div>
}

export function AddToCartButton({ onAdd, item, label = '+' }) {
  const [popping, setPopping] = useState(false)

  const handleClick = (e) => {
    e.stopPropagation()
    setPopping(true)
    onAdd(item, e)
    window.setTimeout(() => setPopping(false), 450)
  }

  return (
    <button
      type="button"
      className={`add-btn${popping ? ' add-btn-pop' : ''}`}
      onClick={handleClick}
      title="إضافة للسلة"
      aria-label="إضافة للسلة"
    >
      <FiPlus size={22} aria-hidden />
    </button>
  )
}
