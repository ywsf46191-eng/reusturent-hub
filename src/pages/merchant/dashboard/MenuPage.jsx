import { useEffect, useState } from "react";
import { FiPlus, FiEdit2, FiTrash2 } from "react-icons/fi";
import { GiChefToque } from "react-icons/gi";
import { MENU_CATEGORIES } from "../../../data/mock.js";
import AddItemModal from "./AddItemModal";
import { useAuth } from "../../../context/AuthContext";
import {
  createMenuItem,
  deleteMenuItem,
  subscribeMenuItems,
  toggleMenuItemAvailability,
  updateMenuItem,
} from "../../../services/menu";
import { availabilityLabel } from "../../../utils/availability";

function CategoryTabs({ categories, active, onChange, items }) {
  return (
    <div className="flex flex-wrap gap-2">
      {categories.map((cat) => {
        const count = items.filter((item) => item.categoryId === cat.id).length;
        return (
          <button
            key={cat.id}
            onClick={() => onChange(cat.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition cursor-pointer whitespace-nowrap ${
              active === cat.id
                ? "bg-[var(--orange)] text-white"
                : "bg-white border border-[var(--border)] text-[var(--text)] hover:bg-[var(--bg)]"
            }`}
          >
            {cat.name} ({count})
          </button>
        );
      })}
    </div>
  );
}

function MenuItemCard({ item, onToggle, onDelete, onEdit }) {
  const active = item.available !== false;

  return (
    <div className="bg-white border border-[var(--border)] rounded-[var(--radius)] shadow-[var(--shadow)] flex">
      <div className="w-24 sm:w-28 shrink-0 rounded-r-[var(--radius)] overflow-hidden">
        {item.image ? (
          <img src={item.image} alt={item.name} className="w-24 sm:w-28 h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-[var(--orange-soft)] flex items-center justify-center">
            <GiChefToque size={32} className="text-[var(--orange)]" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0 p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-[var(--text)] mb-1">{item.name}</h3>
          <button
            onClick={() => onToggle(item.id, !active)}
            className={`relative w-9 h-5 rounded-full transition mb-3 ${
              active ? "bg-[var(--orange)]" : "bg-gray-200"
            }`}
            aria-label="تفعيل/تعطيل الصنف"
          >
            <span
              className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${
                active ? "right-0.5" : "right-4"
              }`}
            />
          </button>
        </div>
        <p className="text-xs text-[var(--muted)] mb-1 line-clamp-2">{item.description}</p>
        <p className="text-xs text-[var(--muted)] mb-2">{availabilityLabel(item)}</p>
        <div className="flex items-center justify-between">
          <p className="text-[var(--orange)] font-bold mb-3">{item.price} شيكل</p>
          <div className="flex gap-2">
            <button
              onClick={() => onDelete(item.id)}
              className="w-8 h-8 rounded-full bg-red-50 text-[var(--danger)] flex items-center justify-center hover:bg-red-100 transition cursor-pointer"
            >
              <FiTrash2 size={14} />
            </button>
            <button
              onClick={() => onEdit(item)}
              className="w-8 h-8 rounded-full bg-blue-50 text-[var(--blue)] flex items-center justify-center hover:bg-blue-100 transition cursor-pointer"
            >
              <FiEdit2 size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MenuPage() {
  const { user, isFirebaseConfigured } = useAuth();
  const [activeCategory, setActiveCategory] = useState("grills");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);
  const restaurantId = user?.restaurantId || "r1";

  useEffect(() => {
    if (!isFirebaseConfigured || !restaurantId) return undefined;
    return subscribeMenuItems(restaurantId, setItems);
  }, [isFirebaseConfigured, restaurantId]);

  const handleSave = async (payload) => {
    if (!isFirebaseConfigured) return;
    setSaving(true);
    try {
      if (payload.id) {
        await updateMenuItem(payload.id, {
          name: payload.name,
          description: payload.description,
          price: payload.price,
          categoryId: payload.categoryId,
          availableFrom: payload.availableFrom || "",
          availableTo: payload.availableTo || "",
          imageFile: payload.imageFile,
          restaurantId,
        });
      } else {
        await createMenuItem(restaurantId, payload);
      }
      setIsModalOpen(false);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (itemId, available) => {
    if (!isFirebaseConfigured) return;
    await toggleMenuItemAvailability(itemId, available);
  };

  const handleDelete = async (itemId) => {
    if (!isFirebaseConfigured) return;
    await deleteMenuItem(itemId);
  };

  const activeItems = items.filter((item) => item.categoryId === activeCategory);

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
        <div className="order-1 sm:order-1 text-right">
          <h1 className="text-lg font-bold text-[var(--text)]">إدارة القائمة</h1>
          <p className="text-sm text-[var(--muted)]">{items.length} صنف</p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setIsModalOpen(true);
          }}
          disabled={!isFirebaseConfigured || saving}
          className="order-2 sm:order-2 self-start inline-flex items-center gap-2 bg-[var(--orange)] hover:bg-[var(--orange-dark)] transition text-white text-sm font-medium px-4 py-2 rounded-full cursor-pointer disabled:opacity-60"
        >
          إضافة صنف
          <FiPlus size={16} />
        </button>
      </div>

      <div className="mb-6">
        <CategoryTabs
          categories={MENU_CATEGORIES}
          active={activeCategory}
          onChange={setActiveCategory}
          items={items}
        />
      </div>

      {activeItems.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {activeItems.map((item) => (
            <MenuItemCard
              key={item.id}
              item={item}
              onToggle={handleToggle}
              onDelete={handleDelete}
              onEdit={(row) => {
                setEditing(row);
                setIsModalOpen(true);
              }}
            />
          ))}
        </div>
      ) : (
        <p className="text-sm text-[var(--muted)] text-center py-12">
          لا يوجد أصناف بهذا التصنيف بعد.
        </p>
      )}

      <AddItemModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
        loading={saving}
        initialItem={editing}
      />
    </div>
  );
}
