import { useState } from "react";
import { FiX, FiUpload } from "react-icons/fi";
import { MENU_CATEGORIES } from "../../../data/mock.js";

export default function AddItemModal({ isOpen, onClose, onAdd, loading = false }) {
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    categoryId: "grills",
    description: "",
    image: null,
  });

  const [imagePreview, setImagePreview] = useState(null);

  if (!isOpen) return null;

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData({ ...formData, image: file });
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onAdd({
      categoryId: formData.categoryId,
      name: formData.name,
      description: formData.description,
      price: parseFloat(formData.price),
      imageFile: formData.image,
      available: true,
    });
    setFormData({
      name: "",
      price: "",
      categoryId: "grills",
      description: "",
      image: null,
    });
    setImagePreview(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-[var(--border)]">
        
          <h2 className="text-lg font-bold text-[var(--text)]">إضافة صنف جديد</h2>
            <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-[var(--bg)] flex items-center justify-center transition cursor-pointer"
          >
            <FiX size={20} className="text-[var(--text)]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-[var(--text)] mb-2">
              صورة الصنف
            </label>
            <div className="relative">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div className="border-2 border-dashed border-[var(--orange)] rounded-xl p-8 text-center hover:bg-[var(--orange-soft)] transition">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="معاينة الصورة"
                    className="max-h-48 mx-auto rounded-lg object-contain"
                  />
                ) : (
                  <>
                    <FiUpload size={40} className="mx-auto text-[var(--orange)] mb-2" />
                    <p className="text-sm text-[var(--muted)]">اضغط لاختيار صورة</p>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--text)] mb-2">
                اسم الصنف
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border border-[var(--orange)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--orange)] transition"
                placeholder="أدخل اسم الصنف"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text)] mb-2">
                السعر (شيكل)
              </label>
              <input
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                className="w-full px-4 py-2 border border-[var(--orange)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--orange)] transition"
                placeholder="أدخل السعر"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text)] mb-2">
              الفئة
            </label>
            <select
              value={formData.categoryId}
              onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
              className="w-full px-4 py-2 border border-[var(--orange)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--orange)] transition"
            >
              {MENU_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--text)] mb-2">
              الوصف
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows="4"
              className="w-full px-4 py-2 border border-[var(--orange)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--orange)] transition resize-none"
              placeholder="أدخل وصف الصنف"
            />
          </div>

          <div className="flex gap-3 pt-4">
             <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-[var(--orange)] hover:bg-[var(--orange-dark)] text-white rounded-lg transition font-medium cursor-pointer disabled:opacity-60"
            >
              {loading ? "جارٍ الحفظ..." : "+ إضافة الصنف"}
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
  );
}