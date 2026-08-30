import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  normalizeCustomerOrder,
  normalizeOrderItems,
} from '../services/orders'
import { formatOrderDate } from './dateRange'

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function itemsRows(order) {
  const items = normalizeOrderItems(order.items)
  if (!items.length) {
    return `<tr><td colspan="3">—</td></tr>`
  }
  return items
    .map((item) => {
      if (typeof item === 'string') {
        return `<tr><td>${escapeHtml(item)}</td><td>1</td><td>—</td></tr>`
      }
      const line = (Number(item.price) || 0) * (Number(item.qty) || 1)
      return `<tr>
        <td>${escapeHtml(item.name)}</td>
        <td>${escapeHtml(item.qty || 1)}</td>
        <td>${escapeHtml(line)} شيكل</td>
      </tr>`
    })
    .join('')
}

export function buildInvoiceHtml(order, { restaurantName, restaurantLogo, appName = 'RestaurantHub' } = {}) {
  const orderNo = order.orderNumber || order.id?.slice?.(-6)?.toUpperCase?.() || order.id
  const status = ORDER_STATUS_LABELS[order.status] || order.status || ''
  const payment =
    PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethodLabel || order.paymentMethod || '—'
  const customerName =
    order.customerName ||
    (typeof order.customer === 'object' ? order.customer?.name : order.customer) ||
    '—'
  const customerPhone =
    order.customerPhone ||
    (typeof order.customer === 'object' ? order.customer?.phone : null) ||
    order.phone ||
    '—'

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>فاتورة ${escapeHtml(orderNo)}</title>
  <style>
    @page { size: A4; margin: 16mm; }
    body {
      font-family: "Segoe UI", Tahoma, Arial, sans-serif;
      color: #1f2937;
      margin: 0;
      background: #fff;
    }
    .sheet {
      border: 3px double #c2410c;
      padding: 24px;
      max-width: 800px;
      margin: 0 auto;
    }
    .head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      border-bottom: 2px solid #f59e0b;
      padding-bottom: 16px;
      margin-bottom: 18px;
    }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand img {
      width: 72px; height: 72px; object-fit: contain;
      border: 1px solid #e5e7eb; border-radius: 12px; background: #fff;
    }
    .brand h1 { margin: 0; font-size: 22px; color: #9a3412; }
    .brand p { margin: 4px 0 0; color: #6b7280; font-size: 13px; }
    .meta { text-align: left; font-size: 13px; color: #4b5563; }
    .meta strong { color: #111827; }
    h2 { margin: 0 0 12px; font-size: 18px; color: #9a3412; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 18px; }
    .box {
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      padding: 12px;
      background: #fff7ed;
    }
    .box .label { color: #6b7280; font-size: 12px; margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin: 12px 0 18px; }
    th, td { border: 1px solid #e5e7eb; padding: 10px; text-align: right; font-size: 13px; }
    th { background: #fff7ed; color: #9a3412; }
    .totals { width: 280px; margin-inline-start: auto; }
    .totals div { display: flex; justify-content: space-between; margin: 6px 0; font-size: 14px; }
    .totals .grand { font-size: 18px; font-weight: 800; color: #c2410c; border-top: 2px solid #f59e0b; padding-top: 8px; }
    .foot {
      margin-top: 24px;
      border-top: 1px dashed #d1d5db;
      padding-top: 12px;
      text-align: center;
      color: #6b7280;
      font-size: 12px;
    }
    @media print {
      .no-print { display: none !important; }
      .sheet { border-width: 2px; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="head">
      <div class="brand">
        ${restaurantLogo ? `<img src="${escapeHtml(restaurantLogo)}" alt="شعار المطعم" />` : ''}
        <div>
          <h1>${escapeHtml(restaurantName || order.restaurantName || order.restaurant || 'المطعم')}</h1>
          <p>فاتورة رسمية عبر ${escapeHtml(appName)}</p>
        </div>
      </div>
      <div class="meta">
        <div><strong>رقم الفاتورة:</strong> ${escapeHtml(orderNo)}</div>
        <div><strong>التاريخ:</strong> ${escapeHtml(formatOrderDate(order))}</div>
        <div><strong>الحالة:</strong> ${escapeHtml(status)}</div>
      </div>
    </div>

    <div class="grid">
      <div class="box">
        <div class="label">بيانات المستلم</div>
        <div><strong>${escapeHtml(customerName)}</strong></div>
        <div>الجوال: ${escapeHtml(customerPhone)}</div>
        <div>العنوان: ${escapeHtml(order.address || '—')}</div>
      </div>
      <div class="box">
        <div class="label">بيانات الدفع</div>
        <div>الطريقة: ${escapeHtml(payment)}</div>
        <div>ملاحظة الدفع: ${escapeHtml(order.paymentNote || '—')}</div>
        <div>ملاحظات الطلب: ${escapeHtml(order.notes || '—')}</div>
      </div>
    </div>

    <h2>تفاصيل الأصناف</h2>
    <table>
      <thead>
        <tr><th>الصنف</th><th>الكمية</th><th>المبلغ</th></tr>
      </thead>
      <tbody>${itemsRows(order)}</tbody>
    </table>

    <div class="totals">
      <div><span>المجموع الفرعي</span><span>${escapeHtml(order.subtotal ?? order.total ?? 0)} شيكل</span></div>
      <div><span>التوصيل</span><span>${escapeHtml(order.deliveryFee ?? 0)} شيكل</span></div>
      <div><span>الخصم</span><span>${escapeHtml(order.discount ?? 0)} شيكل</span></div>
      <div class="grand"><span>الإجمالي</span><span>${escapeHtml(order.total ?? 0)} شيكل</span></div>
    </div>

    <div class="foot">
      صادرة إلكترونياً من منصة ${escapeHtml(appName)} باسم ${escapeHtml(restaurantName || order.restaurantName || 'المطعم')}
    </div>
  </div>
</body>
</html>`
}

function resolveCustomer(order) {
  if (typeof order.customer === 'object' && order.customer) {
    return {
      name: order.customerName || order.customer.name || '—',
      phone: order.customerPhone || order.customer.phone || order.phone || '—',
    }
  }
  return {
    name: order.customerName || order.customer || '—',
    phone: order.customerPhone || order.phone || '—',
  }
}

function openPrintDocument(html) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)

  const win = window.open(url, '_blank', 'noopener,noreferrer,width=900,height=1000')
  if (win) {
    const tryPrint = () => {
      try {
        win.focus()
        win.print()
      } catch {
        /* ignore */
      }
    }
    win.addEventListener?.('load', tryPrint)
    window.setTimeout(tryPrint, 500)
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    return
  }

  const iframe = document.createElement('iframe')
  iframe.setAttribute('title', 'print')
  iframe.style.cssText =
    'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none'
  document.body.appendChild(iframe)

  const cleanup = () => {
    URL.revokeObjectURL(url)
    iframe.remove()
  }

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus()
      iframe.contentWindow?.print()
    } finally {
      window.setTimeout(cleanup, 1500)
    }
  }
  iframe.src = url
}

export function printInvoice(order, options = {}) {
  const html = buildInvoiceHtml(normalizeCustomerOrder(order), options)
  openPrintDocument(html)
}

export function printOrdersReport(orders, { restaurantName, rangeLabel, restaurantLogo } = {}) {
  const rows = orders
    .map((order) => {
      const orderNo = order.orderNumber || order.id?.slice?.(-6)?.toUpperCase?.() || order.id
      const customer = resolveCustomer(order).name
      const items =
        typeof order.items === 'string'
          ? order.items
          : (order.items || [])
              .map((item) => (typeof item === 'string' ? item : `${item.name}×${item.qty || 1}`))
              .join('، ')
      return `<tr>
        <td>${escapeHtml(orderNo)}</td>
        <td>${escapeHtml(formatOrderDate(order))}</td>
        <td>${escapeHtml(customer)}</td>
        <td>${escapeHtml(resolveCustomer(order).phone)}</td>
        <td>${escapeHtml(items)}</td>
        <td>${escapeHtml(ORDER_STATUS_LABELS[order.status] || order.status || '—')}</td>
        <td>${escapeHtml(order.total ?? 0)}</td>
      </tr>`
    })
    .join('')

  const total = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0)

  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>تقرير الطلبات</title>
  <style>
    body { font-family: "Segoe UI", Tahoma, Arial, sans-serif; color: #111827; margin: 24px; }
    .head { display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #f59e0b; padding-bottom:12px; margin-bottom:16px; }
    .brand { display:flex; gap:12px; align-items:center; }
    .brand img { width:64px; height:64px; object-fit:contain; border-radius:10px; border:1px solid #e5e7eb; }
    table { width:100%; border-collapse: collapse; }
    th, td { border:1px solid #e5e7eb; padding:8px; font-size:12px; text-align:right; }
    th { background:#fff7ed; }
    .sum { margin-top:14px; font-weight:800; color:#c2410c; }
  </style>
</head>
<body>
  <div class="head">
    <div class="brand">
      ${restaurantLogo ? `<img src="${escapeHtml(restaurantLogo)}" alt="" />` : ''}
      <div>
        <h1 style="margin:0;font-size:20px;">${escapeHtml(restaurantName || 'المطعم')}</h1>
        <p style="margin:4px 0 0;color:#6b7280;">تقرير طلبات شامل — ${escapeHtml(rangeLabel || '')}</p>
        <p style="margin:2px 0 0;color:#6b7280;">RestaurantHub</p>
      </div>
    </div>
    <div>${escapeHtml(new Date().toLocaleString('ar'))}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th>رقم</th><th>التاريخ</th><th>المستلم</th><th>الجوال</th><th>الأصناف</th><th>الحالة</th><th>الإجمالي</th>
      </tr>
    </thead>
    <tbody>${rows || '<tr><td colspan="7">لا توجد طلبات</td></tr>'}</tbody>
  </table>
  <div class="sum">عدد الطلبات: ${orders.length} — الإجمالي: ${total} شيكل</div>
</body>
</html>`

  openPrintDocument(html)
}
