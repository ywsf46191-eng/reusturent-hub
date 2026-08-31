import { useEffect, useMemo, useState } from 'react'
import { FiCreditCard, FiUpload, FiSave, FiImage } from 'react-icons/fi'
import { useAuth } from '../../../context/AuthContext'
import { CATEGORIES, RESTAURANTS } from '../../../data/mock'
import { useOwnedRestaurantId } from '../../../hooks/useOwnedRestaurantId'
import {
  emptyPaymentInfo,
  loadLocalPaymentInfo,
  normalizePaymentInfo,
  saveLocalPaymentInfo,
} from '../../../services/restaurants'
import { resolvePlace, updatePlace } from '../../../services/places'
import { uploadRestaurantAsset } from '../../../services/firestore'

const CUISINE_OPTIONS = CATEGORIES.filter((c) => c.id !== 'all')

const MALL_TYPE_OPTIONS = [
  { id: 'fashion', name: 'أزياء' },
  { id: 'tools', name: 'أدوات' },
  { id: 'perfumes', name: 'عطور' },
  { id: 'veterinary', name: 'بيطري' },
  { id: 'mixed', name: 'متنوع' },
]

const STORE_TYPE_OPTIONS = [
  { id: 'grocery', name: 'بقالة' },
  { id: 'vegetables', name: 'خضار' },
  { id: 'bakery', name: 'مخبز' },
  { id: 'drinks', name: 'مشروبات' },
  { id: 'mixed', name: 'متنوع' },
]

function placeCopy(role) {
  if (role === 'mall') {
    return {
      noun: 'المول',
      categoryLabel: 'تصنيف المول',
      options: MALL_TYPE_OPTIONS,
      defaultId: 'mixed',
      logoLabel: 'شعار المول',
      logoHint: 'اضغط لرفع شعار المول',
      missing: 'لا يوجد مول مرتبط بالحساب',
    }
  }
  if (role === 'store') {
    return {
      noun: 'المتجر',
      categoryLabel: 'تصنيف المتجر',
      options: STORE_TYPE_OPTIONS,
      defaultId: 'mixed',
      logoLabel: 'شعار المتجر',
      logoHint: 'اضغط لرفع شعار المتجر',
      missing: 'لا يوجد متجر مرتبط بالحساب',
    }
  }
  return {
    noun: 'المطعم',
    categoryLabel: 'نوع المطبخ',
    options: CUISINE_OPTIONS,
    defaultId: 'eastern',
    logoLabel: 'شعار المطعم',
    logoHint: 'اضغط لرفع شعار المطعم',
    missing: 'لا يوجد مطعم مرتبط بالحساب',
  }
}

const METHOD_META = [
  { id: 'transfer', enableKey: 'enableTransfer', title: 'التحويل البنكي' },
  { id: 'jawwal', enableKey: 'enableJawwal', title: 'جوال بي' },
  { id: 'palpay', enableKey: 'enablePalPay', title: 'بال بي' },
]

export default function PaymentSettingsPage() {
  const { user, isFirebaseConfigured } = useAuth()
  const copy = useMemo(() => placeCopy(user?.role), [user?.role])
  const ownedRestaurantId = useOwnedRestaurantId(user)
  const [restaurantId, setRestaurantId] = useState(ownedRestaurantId || '')
  const [categoryId, setCategoryId] = useState(copy.defaultId)
  const [form, setForm] = useState(emptyPaymentInfo())
  const [barcodeFiles, setBarcodeFiles] = useState({})
  const [logoFile, setLogoFile] = useState(null)
  const [logoPreview, setLogoPreview] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError('')
      try {
        if (!isFirebaseConfigured) {
          const id = ownedRestaurantId || user?.restaurantId || ''
          setRestaurantId(id)
          if (!id) {
            setForm(emptyPaymentInfo())
            return
          }
          const local = loadLocalPaymentInfo(id)
          const mock = RESTAURANTS.find((r) => r.id === id)
          const info = local || normalizePaymentInfo(mock?.paymentInfo || emptyPaymentInfo())
          setForm(info)
          const localCat = mock?.categoryId || mock?.cuisineType || copy.defaultId
          setCategoryId(copy.options.some((o) => o.id === localCat) ? localCat : copy.defaultId)
          setLogoPreview(mock?.logoUrl || '')
          return
        }

        const id = ownedRestaurantId || user?.restaurantId || user?.mallId || user?.storeId
        const restaurant = id ? await resolvePlace(id) : null

        if (cancelled) return

        if (!restaurant) {
          setError('لم يتم العثور على منشأة مرتبطة بحسابك')
          setRestaurantId('')
          return
        }

        setRestaurantId(restaurant.id)
        setForm(normalizePaymentInfo(restaurant.paymentInfo || emptyPaymentInfo()))
        setLogoPreview(restaurant.logoUrl || '')
        const currentCat = restaurant.categoryId || restaurant.cuisineType || copy.defaultId
        setCategoryId(copy.options.some((o) => o.id === currentCat) ? currentCat : copy.defaultId)
      } catch (err) {
        if (!cancelled) setError(err.message || 'تعذر تحميل بيانات الدفع')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [user, isFirebaseConfigured, ownedRestaurantId, copy])

  const updateEnable = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const updateMethod = (methodId, key, value) => {
    setForm((prev) => ({
      ...prev,
      [methodId]: { ...prev[methodId], [key]: value },
    }))
  }

  const onBarcodeChange = (methodId, e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setBarcodeFiles((prev) => ({ ...prev, [methodId]: file }))
    const reader = new FileReader()
    reader.onloadend = () => {
      updateMethod(methodId, 'barcodeUrl', reader.result)
    }
    reader.readAsDataURL(file)
  }

  const onLogoChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLogoFile(file)
    const reader = new FileReader()
    reader.onloadend = () => setLogoPreview(reader.result)
    reader.readAsDataURL(file)
  }

  const resolveBarcodeUrl = async (methodId, currentUrl) => {
    const file = barcodeFiles[methodId]
    if (!file) return currentUrl || ''
    if (isFirebaseConfigured) {
      return uploadRestaurantAsset(restaurantId, file)
    }
    return currentUrl || ''
  }

  const onSave = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')

    if (!restaurantId) {
      setError(copy.missing)
      return
    }

    setSaving(true)
    try {
      const uploadOrKeep = async (methodId, currentUrl) => {
        try {
          return await resolveBarcodeUrl(methodId, currentUrl)
        } catch (err) {
          if (!currentUrl) throw err
          return currentUrl
        }
      }
      const [transferBarcode, jawwalBarcode, palpayBarcode] = await Promise.all([
        uploadOrKeep('transfer', form.transfer.barcodeUrl),
        uploadOrKeep('jawwal', form.jawwal.barcodeUrl),
        uploadOrKeep('palpay', form.palpay.barcodeUrl),
      ])

      let logoUrl = logoPreview.startsWith('http') ? logoPreview : ''
      let imageWarning = ''
      if (logoFile && isFirebaseConfigured) {
        try {
          logoUrl = await uploadRestaurantAsset(restaurantId, logoFile)
        } catch (err) {
          imageWarning = err.message || 'تعذر رفع الشعار'
        }
      } else if (logoFile && logoPreview) {
        logoUrl = logoPreview
      }

      const paymentInfo = normalizePaymentInfo({
        enableTransfer: form.enableTransfer,
        enableJawwal: form.enableJawwal,
        enablePalPay: form.enablePalPay,
        transfer: {
          accountName: form.transfer.accountName.trim(),
          phone: form.transfer.phone.trim(),
          barcodeUrl: transferBarcode,
        },
        jawwal: {
          accountName: form.jawwal.accountName.trim(),
          phone: form.jawwal.phone.trim(),
          barcodeUrl: jawwalBarcode,
        },
        palpay: {
          accountName: form.palpay.accountName.trim(),
          phone: form.palpay.phone.trim(),
          barcodeUrl: palpayBarcode,
        },
      })

      const selected = copy.options.find((c) => c.id === categoryId)
      const categoryPatch = {
        categoryId,
        category: selected?.name || '',
        ...(user?.role === 'restaurant' ? { cuisineType: categoryId } : {}),
      }

      if (!isFirebaseConfigured) {
        saveLocalPaymentInfo(restaurantId, paymentInfo)
        localStorage.setItem(
          `rh_cuisine_${restaurantId}`,
          JSON.stringify(categoryPatch)
        )
        setForm(paymentInfo)
        setBarcodeFiles({})
        setLogoFile(null)
        setMessage('تم حفظ بيانات الدفع محلياً (فعّل Firebase للمزامنة)')
        return
      }

      await updatePlace(restaurantId, {
        paymentInfo,
        ...categoryPatch,
        ...(logoUrl ? { logoUrl } : {}),
      })
      setForm(paymentInfo)
      setBarcodeFiles({})
      setLogoFile(null)
      if (logoUrl) setLogoPreview(logoUrl)
      setMessage(imageWarning ? `تم حفظ البيانات — ${imageWarning}` : 'تم حفظ بيانات الدفع والشعار بنجاح')
      if (imageWarning) setError(imageWarning)
    } catch (err) {
      setError(err.message || 'فشل حفظ بيانات الدفع')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <p className="text-sm text-[var(--muted)]">جارٍ تحميل بيانات الدفع...</p>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-3xl">
      <div>
        <h2 className="text-lg font-bold text-[var(--text)] flex items-center gap-2">
          <FiCreditCard className="text-[var(--orange)]" />
          بيانات الدفع والتحويل
        </h2>
        <p className="text-sm text-[var(--muted)] mt-1">
          لكل طريقة: اسم الحساب + رقم الجوال + الباركود — عطّل أي طريقة لا تريدها
        </p>
      </div>

      <form
        onSubmit={onSave}
        className="bg-white border border-[var(--border)] rounded-[var(--radius)] p-4 sm:p-6 space-y-5 shadow-[var(--shadow)]"
      >
        <div>
          <label className="block text-sm font-medium text-[var(--text)] mb-2">{copy.categoryLabel}</label>
          <select
            className="w-full border border-[var(--border)] rounded-xl px-3 py-2.5 text-sm"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            {copy.options.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-[var(--text)] mb-2">{copy.logoLabel}</label>
          <div className="relative">
            <input
              type="file"
              accept="image/*"
              onChange={onLogoChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="border-2 border-dashed border-[var(--orange)] rounded-xl p-6 text-center hover:bg-[var(--orange-soft)] transition min-h-[120px] flex flex-col items-center justify-center">
              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt={copy.logoLabel}
                  className="max-h-28 mx-auto rounded-lg object-contain"
                />
              ) : (
                <p className="text-sm text-[var(--muted)]">{copy.logoHint}</p>
              )}
            </div>
          </div>
        </div>

        {METHOD_META.map(({ id, enableKey, title }) => {
          const enabled = form[enableKey]
          const method = form[id] || { accountName: '', phone: '', barcodeUrl: '' }
          return (
            <div key={id} className="space-y-4 border border-[var(--border)] rounded-xl p-4">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-sm font-semibold text-[var(--text)]">تفعيل {title}</span>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => updateEnable(enableKey, e.target.checked)}
                />
              </label>

              {enabled && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[var(--text)] mb-2">
                        اسم الحساب
                      </label>
                      <input
                        className="w-full border border-[var(--border)] rounded-xl px-3 py-2.5 text-sm"
                        value={method.accountName}
                        onChange={(e) => updateMethod(id, 'accountName', e.target.value)}
                        placeholder="اسم صاحب الحساب"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[var(--text)] mb-2">
                        رقم الجوال
                      </label>
                      <input
                        className="w-full border border-[var(--border)] rounded-xl px-3 py-2.5 text-sm"
                        value={method.phone}
                        onChange={(e) => updateMethod(id, 'phone', e.target.value)}
                        placeholder="05xxxxxxxx"
                        dir="ltr"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-2">
                      الباركود
                    </label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => onBarcodeChange(id, e)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />
                      <div className="border-2 border-dashed border-[var(--orange)] rounded-xl p-6 text-center hover:bg-[var(--orange-soft)] transition min-h-[120px] flex flex-col items-center justify-center">
                        {method.barcodeUrl ? (
                          <img
                            src={method.barcodeUrl}
                            alt={`باركود ${title}`}
                            className="max-h-36 mx-auto rounded-lg object-contain"
                          />
                        ) : (
                          <>
                            <FiImage size={32} className="text-[var(--orange)] mb-2" />
                            <p className="text-sm text-[var(--muted)] flex items-center gap-1">
                              <FiUpload size={14} /> اضغط لرفع صورة الباركود
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )
        })}

        {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
        {message && <p className="text-sm text-[var(--success)]">{message}</p>}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 bg-[var(--orange)] hover:opacity-90 text-white text-sm font-medium px-5 py-2.5 rounded-[var(--radius)] disabled:opacity-60"
        >
          <FiSave size={16} />
          {saving ? 'جارٍ الحفظ...' : 'حفظ الدفع والشعار'}
        </button>
      </form>
    </div>
  )
}
