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
