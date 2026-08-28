function startOfDay(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

function endOfDay(date) {
  const d = new Date(date)
  d.setHours(23, 59, 59, 999)
  return d
}

function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

export function getDateRange(preset, customFrom = '', customTo = '') {
  const now = new Date()
  switch (preset) {
    case 'today':
      return { from: startOfDay(now), to: endOfDay(now), label: 'اليوم' }
    case 'yesterday': {
      const y = addDays(now, -1)
      return { from: startOfDay(y), to: endOfDay(y), label: 'أمس' }
    }
    case 'week':
      return { from: startOfDay(addDays(now, -6)), to: endOfDay(now), label: 'آخر أسبوع' }
    case 'month':
      return { from: startOfDay(addDays(now, -29)), to: endOfDay(now), label: 'آخر شهر' }
    case 'custom': {
      const from = customFrom ? startOfDay(new Date(customFrom)) : startOfDay(now)
      const to = customTo ? endOfDay(new Date(customTo)) : endOfDay(now)
      return { from, to, label: 'تاريخ مخصص' }
    }
    default:
      return { from: startOfDay(now), to: endOfDay(now), label: 'اليوم' }
  }
}

export function orderCreatedDate(order) {
  if (!order) return null
  if (order.createdAt?.toDate) return order.createdAt.toDate()
  if (typeof order.createdAt?.toMillis === 'function') {
    return new Date(order.createdAt.toMillis())
  }
  if (typeof order.createdAt === 'number') return new Date(order.createdAt)
  if (typeof order.createdAt === 'string') {
    const parsed = Date.parse(order.createdAt)
    if (!Number.isNaN(parsed)) return new Date(parsed)
  }
  if (order.date === 'اليوم') return new Date()
  if (order.date) {
    const parsed = Date.parse(order.date)
    if (!Number.isNaN(parsed)) return new Date(parsed)
  }
  return null
}

export function filterOrdersByRange(orders, range) {
  return orders.filter((order) => {
    const created = orderCreatedDate(order)
    if (!created) return range.label === 'اليوم'
    return created >= range.from && created <= range.to
  })
}

export function formatOrderDate(order) {
  const created = orderCreatedDate(order)
  if (!created) return order.date || '—'
  return created.toLocaleString('ar', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
