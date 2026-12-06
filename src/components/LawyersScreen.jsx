import { useEffect, useState } from "react";
import "./LawyersScreen.css";

const STORAGE_KEY = "savedLawyers";

const readLawyers = () => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

function LawyersScreen({ toPersianDigits, mobile, onClose }) {
  const [lawyers, setLawyers] = useState(readLawyers);
  const [searchQuery, setSearchQuery] = useState("");

  // مودال افزودن/ویرایش
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  // مودال تأیید حذف
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  // ذخیره در localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lawyers));
    } catch (e) {
      console.error("خطا در ذخیره وکلا:", e);
    }
  }, [lawyers]);

  const openAddModal = () => {
    setEditingId(null);
    setName("");
    setPhone("");
    setError("");
    setIsModalOpen(true);
  };

  const openEditModal = (lawyer) => {
    setEditingId(lawyer.id);
    setName(lawyer.name);
    setPhone(lawyer.phone);
    setError("");
    setIsModalOpen(true);
  };

  const handleSave = () => {
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      setError("نام وکیل را وارد کنید.");
      return;
    }
    if (!/^09\d{9}$/.test(trimmedPhone)) {
      setError("شماره موبایل معتبر نیست (باید با ۰۹ شروع شود و ۱۱ رقم باشد).");
      return;
    }

    if (editingId) {
      setLawyers((prev) =>
        prev.map((l) =>
          l.id === editingId
            ? { ...l, name: trimmedName, phone: trimmedPhone }
            : l
        )
      );
    } else {
      const id =
        (crypto && crypto.randomUUID && crypto.randomUUID()) ||
        String(Date.now());
      setLawyers((prev) => [
        ...prev,
        { id, name: trimmedName, phone: trimmedPhone },
      ]);
    }
    setIsModalOpen(false);
  };

  const handleDelete = (id) => {
    setLawyers((prev) => prev.filter((l) => l.id !== id));
    setDeleteConfirmId(null);
    setIsModalOpen(false);
  };

  const filtered = lawyers.filter((l) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim();
    return l.name.includes(q) || l.phone.includes(q);
  });

  const formatPhone = (p) => (toPersianDigits ? toPersianDigits(p) : p);

  return (
    <div className="lawyers-page">
      <div className="lawyers-header">
        <button
          className="back-circle-btn"
          onClick={onClose}
          aria-label="بازگشت"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
        <h1 className="lawyers-title">تماس با وکیل</h1>
        <button
          className="lawyers-add-btn"
          onClick={openAddModal}
          aria-label="افزودن وکیل"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>

      {lawyers.length > 0 && (
        <div className="cases-search-bar">
          <input
            type="text"
            placeholder="جستجو در نام یا شماره وکیل..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <svg
            className="search-icon"
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </div>
      )}

      <div className="lawyers-list">
        {filtered.length === 0 ? (
          <div className="lawyers-empty">
            <svg
              width="56"
              height="56"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <p>
              {lawyers.length === 0
                ? "هنوز وکیلی اضافه نکرده‌اید."
                : "وکیلی با این مشخصات یافت نشد."}
            </p>
            {lawyers.length === 0 && (
              <button className="lawyers-empty-add" onClick={openAddModal}>
                افزودن اولین وکیل
              </button>
            )}
          </div>
        ) : (
          filtered.map((lawyer) => (
            <div key={lawyer.id} className="lawyer-card">
              <a
                href={`tel:${lawyer.phone}`}
                className="lawyer-call-area"
                aria-label={`تماس با ${lawyer.name}`}
              >
                
                <div className="lawyer-info">
                  <h3 className="lawyer-name">{lawyer.name}</h3>
                  <p className="lawyer-phone" dir="ltr">
                    {formatPhone(lawyer.phone)}
                  </p>
                </div>
                <span className="lawyer-call-icon">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                </span>
              </a>
              <button
                className="lawyer-edit-btn"
                onClick={() => openEditModal(lawyer)}
                aria-label="ویرایش"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
                </svg>
              </button>
            </div>
          ))
        )}
      </div>

      {/* مودال افزودن/ویرایش وکیل */}
      {isModalOpen && (
        <div className="note-modal-backdrop" onClick={() => setIsModalOpen(false)}>
          <div className="note-modal" onClick={(e) => e.stopPropagation()}>
            <div className="note-modal-header">
              <h2 className="note-modal-title">
                {editingId ? "ویرایش وکیل" : "افزودن وکیل"}
              </h2>
              <button
                type="button"
                className="note-modal-close"
                onClick={() => setIsModalOpen(false)}
              >
                ×
              </button>
            </div>

            <label className="note-modal-label" htmlFor="lawyer-name">
              نام وکیل
            </label>
            <input
              id="lawyer-name"
              type="text"
              className="note-modal-input"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
              placeholder="مثال: علی رضایی"
            />

            <label className="note-modal-label" htmlFor="lawyer-phone">
              شماره موبایل
            </label>
            <input
              id="lawyer-phone"
              type="tel"
              className="note-modal-input"
              value={phone}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 11);
                setPhone(v);
                setError("");
              }}
              placeholder="09xxxxxxxxx"
              dir="ltr"
              inputMode="numeric"
            />

            {error && (
              <div className="error-message" role="alert">
                {error}
              </div>
            )}

            <div className="note-modal-actions">
              <button
                type="button"
                className="note-modal-save"
                onClick={handleSave}
              >
                {editingId ? "ذخیره تغییرات" : "ذخیره وکیل"}
              </button>
              <button
                type="button"
                className="note-modal-cancel"
                onClick={() => setIsModalOpen(false)}
              >
                انصراف
              </button>
            </div>

            {editingId && (
              <button
                type="button"
                className="note-delete-trigger"
                onClick={() => setDeleteConfirmId(editingId)}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  <line x1="10" y1="11" x2="10" y2="17"></line>
                  <line x1="14" y1="11" x2="14" y2="17"></line>
                </svg>
                حذف وکیل
              </button>
            )}
          </div>
        </div>
      )}

      {/* مودال تأیید حذف */}
      {deleteConfirmId && (
        <div
          className="note-modal-backdrop"
          onClick={() => setDeleteConfirmId(null)}
        >
          <div
            className="note-modal note-delete-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="note-modal-header">
              <h2 className="note-modal-title">حذف وکیل؟</h2>
              <button
                type="button"
                className="note-modal-close"
                onClick={() => setDeleteConfirmId(null)}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <p className="note-delete-description">
              آیا این وکیل از لیست شما حذف شود؟ این عملیات قابل بازگشت نیست.
            </p>
            <div className="note-delete-actions">
              <button
                type="button"
                className="note-modal-cancel"
                onClick={() => setDeleteConfirmId(null)}
              >
                انصراف
              </button>
              <button
                type="button"
                className="note-delete-confirm"
                onClick={() => handleDelete(deleteConfirmId)}
              >
                حذف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LawyersScreen;