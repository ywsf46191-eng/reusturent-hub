import { useEffect, useState } from 'react'
import { FiX, FiUpload } from 'react-icons/fi'
import { compressImageFile, formatFileSize } from '../../../utils/compressImage.js'

const emptyForm = {
  name: '',
  price: '',
  categoryId: '',
  description: '',
  availableFrom: '',
  availableTo: '',
  image: null,
}

export default function AddItemModal({
  isOpen,
  onClose,
  onSave,
  loading = false,
  initialItem = null,
  categories = [],
}) {
  const [formData, setFormData] = useState(emptyForm)
  const [imagePreview, setImagePreview] = useState(null)
  const [imageInfo, setImageInfo] = useState('')
  const [compressing, setCompressing] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    const defaultCategoryId = categories[0]?.id || ''
    if (initialItem) {
      setFormData({
        name: initialItem.name || '',
        price: initialItem.price != null ? String(initialItem.price) : '',
        categoryId: initialItem.categoryId || defaultCategoryId,
        description: initialItem.description || '',
        availableFrom: initialItem.availableFrom || '',
        availableTo: initialItem.availableTo || '',
        image: null,
      })
      setImagePreview(initialItem.image || null)
      setImageInfo('')
    } else {
      setFormData({ ...emptyForm, categoryId: defaultCategoryId })
      setImagePreview(null)
      setImageInfo('')
    }
  }, [isOpen, initialItem, categories])

  if (!isOpen) return null

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setCompressing(true)
    setImageInfo('')
    try {
      const compressed = await compressImageFile(file)
      setFormData((prev) => ({ ...prev, image: compressed }))
      const reader = new FileReader()
      reader.onloadend = () => setImagePreview(reader.result)
      reader.readAsDataURL(compressed)
      if (compressed.size < file.size) {
        setImageInfo(
          `تم ضغط الصورة: ${formatFileSize(file.size)} ← ${formatFileSize(compressed.size)}`
        )
      } else {
        setImageInfo(`حجم الصورة: ${formatFileSize(compressed.size)}`)
      }
    } catch {
      setFormData((prev) => ({ ...prev, image: file }))
      const reader = new FileReader()
      reader.onloadend = () => setImagePreview(reader.result)
      reader.readAsDataURL(file)
      setImageInfo(`حجم الصورة: ${formatFileSize(file.size)}`)
    } finally {
      setCompressing(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!formData.categoryId) {
      return
    }
    onSave({
      id: initialItem?.id,
      categoryId: formData.categoryId,
      name: formData.name.trim(),
      description: formData.description.trim(),
      price: parseFloat(formData.price),
      imageFile: formData.image,
      image: initialItem?.image || '',
      available: initialItem?.available !== false,
      availableFrom: formData.availableFrom,
      availableTo: formData.availableTo,
      restaurantId: initialItem?.restaurantId,
    })
  }

  const isEdit = Boolean(initialItem?.id)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-[var(--border)]">
          <h2 className="text-lg font-bold text-[var(--text)]">
            {isEdit ? 'تعديل الصنف' : 'إضافة صنف جديد'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-[var(--bg)] flex items-center justify-center transition cursor-pointer"
          >
            <FiX size={20} className="text-[var(--text)]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-[var(--text)] mb-2">صورة الصنف</label>
            <div className="relative">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div className="border-2 border-dashed border-[var(--orange)] rounded-xl p-8 text-center hover:bg-[var(--orange-soft)] transition">
                {compressing ? (
                  <p className="text-sm text-[var(--muted)]">جارٍ ضغط الصورة...</p>
                ) : imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="معاينة الصورة"
                    className="max-h-48 mx-auto rounded-lg object-contain"
                  />
                ) : (
                  <>
                    <FiUpload size={40} className="mx-auto text-[var(--orange)] mb-2" />
                    <p className="text-sm text-[var(--muted)]">اضغط لاختيار صورة</p>
                    <p className="text-xs text-[var(--muted)] mt-1">تُضغَط تلقائياً لتخفيف الموقع</p>
                  </>
                )}
              </div>
              {imageInfo && !compressing && (
                <p className="text-xs text-[var(--success)] mt-2">{imageInfo}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--text)] mb-2">اسم الصنف</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border border-[var(--orange)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--orange)] transition"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text)] mb-2">السعر (شيكل)</label>
              <input
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                className="w-full px-4 py-2 border border-[var(--orange)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--orange)] transition"
                required
                min="0"
                step="0.01"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text)] mb-2">القسم</label>
            {categories.length === 0 ? (
              <p className="text-sm text-[var(--danger)]">
                أضف قسماً واحداً على الأقل من إدارة القائمة قبل إضافة صنف
              </p>
            ) : (
              <select
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                className="w-full px-4 py-2 border border-[var(--orange)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--orange)] transition"
                required
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--text)] mb-2">
                متاح من الساعة
              </label>
              <input
                type="time"
                value={formData.availableFrom}
                onChange={(e) => setFormData({ ...formData, availableFrom: e.target.value })}
                className="w-full px-4 py-2 border border-[var(--border)] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text)] mb-2">
                متاح حتى الساعة
              </label>
              <input
                type="time"
                value={formData.availableTo}
                onChange={(e) => setFormData({ ...formData, availableTo: e.target.value })}
                className="w-full px-4 py-2 border border-[var(--border)] rounded-lg"
              />
            </div>
          </div>
          <p className="text-xs text-[var(--muted)] -mt-3">
            اترك الوقت فارغاً ليكون الصنف متاحاً طوال اليوم. الزبون لن يستطيع الطلب خارج هذا الوقت.
          </p>

          <div>
            <label className="block text-sm font-medium text-[var(--text)] mb-2">الوصف</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows="3"
              className="w-full px-4 py-2 border border-[var(--orange)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--orange)] transition resize-none"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={loading || compressing || categories.length === 0}
              className="flex-1 px-4 py-2 bg-[var(--orange)] hover:bg-[var(--orange-dark)] text-white rounded-lg transition font-medium cursor-pointer disabled:opacity-60"
            >
              {loading ? 'جارٍ الحفظ...' : isEdit ? 'حفظ التعديلات' : '+ إضافة الصنف'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-[var(--border)] rounded-lg text-[var(--text)] hover:bg-[var(--bg)] transition font-medium cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
