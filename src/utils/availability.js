/** تحويل وقت "HH:MM" إلى دقائق من منتصف الليل */
export function timeToMinutes(value) {
  if (!value || typeof value !== 'string') return null
  const [h, m] = value.split(':').map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return null
  return h * 60 + m
}

/** هل الصنف متاح الآن حسب نافذة الوقت (يدعم عبور منتصف الليل) */
export function isItemAvailableNow(item, now = new Date()) {
  if (item?.available === false) return false
  const from = timeToMinutes(item?.availableFrom)
  const to = timeToMinutes(item?.availableTo)
  if (from == null && to == null) return true
  if (from == null || to == null) return true

  const current = now.getHours() * 60 + now.getMinutes()
  if (from === to) return true
  if (from < to) return current >= from && current < to
  // مثال: 22:00 → 02:00
  return current >= from || current < to
}

export function availabilityLabel(item) {
  if (item?.available === false) return 'غير متاح'
  if (item?.availableFrom && item?.availableTo) {
    return `متاح ${item.availableFrom} – ${item.availableTo}`
  }
  return 'متاح طوال اليوم'
}
