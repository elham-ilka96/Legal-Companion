import React from "react";

const formatTimeAgo = (isoString) => {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return "همین الان";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes.toLocaleString("fa-IR")} دقیقه پیش`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours.toLocaleString("fa-IR")} ساعت پیش`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days.toLocaleString("fa-IR")} روز پیش`;
  return `${Math.floor(days / 30).toLocaleString("fa-IR")} ماه پیش`;
};

const toEnglishDigits = (value) =>
  String(value || "")
    .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));

const jalaliToGregorian = (jy, jm, jd) => {
  jy += 1595;
  let days =
    -355668 + 365 * jy + Math.floor(jy / 33) * 8 +
    Math.floor(((jy % 33) + 3) / 4) + jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const monthDays = [
    0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28,
    31, 30, 31, 30, 31, 31, 30, 31, 30, 31,
  ];
  let gm;
  for (gm = 0; gm < 13 && gd > monthDays[gm]; gm++) gd -= monthDays[gm];
  return [gy, gm, gd];
};

// تبدیل تاریخ و ساعت جلسه (رشته) به Date
const parseHearingDate = (dateStr, timeStr) => {
  const match = toEnglishDigits(dateStr).match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  if (!match) return null;
  let [, y, m, d] = match.map(Number);
  if (y < 1700) [y, m, d] = jalaliToGregorian(y, m, d); // شمسی → میلادی
  const t = toEnglishDigits(timeStr).match(/(\d{1,2}):(\d{2})/);
  const hour = t ? Number(t[1]) : 23; // اگر ساعت نبود، آخر همان روز
  const minute = t ? Number(t[2]) : 59;
  return new Date(y, m - 1, d, hour, minute);
};

// نزدیک‌ترین ابلاغیه‌ی فعال که جلسه‌اش هنوز نیامده
const getNearestNotice = (notices) => {
  const now = new Date();
  const upcoming = notices
    .filter((n) => n.is_active)
    .map((n) => ({ notice: n, when: parseHearingDate(n.hearing_date, n.hearing_time || n.time) }))
    .filter((x) => x.when && x.when >= now)
    .sort((a, b) => a.when - b.when);
  return upcoming[0] || null;
};

const formatDaysLeft = (when) => {
  const startOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((startOf(when) - startOf(new Date())) / 86400000);
  if (days <= 0) return "امروز";
  return `${days.toLocaleString("fa-IR")} روز مانده`;
};

const formatNoteDateTime = (isoString) => {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const day = date.toLocaleDateString("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const time = date.toLocaleTimeString("fa-IR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${day}، ساعت ${time}`;
};

function HomeScreen({ 
  firstName, 
  getCurrentPersianDate, 
  onNavigate, 
  onAddNote, 
  notes = [], 
  notices = [],
  onNoteClick 
}) {
  const nearest = getNearestNotice(notices);
  return (
    <div className="home-screen">
      {/* هدر خوش‌آمدگویی */}
      <header className="dashboard-greeting">
        <h2 className="dashboard-hello">سلام، {firstName || "کاربر"}</h2>
        <p className="dashboard-date">{getCurrentPersianDate()}</p>
      </header>

      {/* پنل بارگذاری سند */}
      <div className="dashboard-upload-panel">
        <h3 className="dashboard-upload-title">پرونده‌های شما در یک نگاه</h3>
        <p className="dashboard-upload-description">
          سند دادگاه، ابلاغیه یا قرارداد جدید را بارگذاری کنید تا هوش مصنوعی آن را به زبان ساده تحلیل کند.
        </p>
        <button type="button" className="dashboard-upload-button" onClick={() => onNavigate("upload")}>
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" /><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" /></svg>
          بارگذاری سند جدید
        </button>
      </div>

      {/* دکمه‌های عملیات سریع */}
      <div className="dashboard-quick-actions">
        <div className="dashboard-action-card" onClick={() => onNavigate("cases")} role="button" tabIndex={0}>
          <svg className="dashboard-action-icon" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h6l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" /></svg>
          <span className="dashboard-action-label">مشاهده پرونده</span>
        </div>
        
        <div className="dashboard-action-card" onClick={onAddNote} role="button" tabIndex={0}>
          <svg className="dashboard-action-icon" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" /></svg>
          <span className="dashboard-action-label">افزودن یادداشت</span>
        </div>
        
        <div className="dashboard-action-card"
        onClick={() => onNavigate?.("lawyers")}
        >
          <svg className="dashboard-action-icon" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="2" width="12" height="20" rx="2" ry="2" /><line x1="12" y1="18" x2="12.01" y2="18" /></svg>
          <span className="dashboard-action-label">تماس با وکیل</span>
        </div>
      </div>

      {/* بخش نیازمند توجه */}
      <div className="dashboard-section-header">
        <h3 className="dashboard-section-title">نیازمند توجه</h3>
        <button type="button" className="dashboard-section-link">مشاهده همه</button>
      </div>

      <div className="dashboard-attention-panel">
        {/* نزدیک‌ترین مهلت */}
        <div
          className="dashboard-deadline-row"
          onClick={() => onNavigate("notices")}
          role="button"
          tabIndex={0}
          style={{ cursor: "pointer" }}
        >
  <div className="dashboard-deadline-icon-box">
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  </div>
  <div className="dashboard-deadline-text-col">
    <span className="dashboard-deadline-title">نزدیک‌ترین مهلت</span>
    <span className="dashboard-deadline-days">
      {nearest ? formatDaysLeft(nearest.when) : "مهلتی ثبت نشده است"}
    </span>
  </div>
  <svg className="dashboard-deadline-arrow" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="15 18 9 12 15 6" />
  </svg>
</div>

        {/* ابلاغیه */}
        {nearest && (
  <div className="dashboard-notice-box">
    <div className="dashboard-note-header">
      <span className="dashboard-note-time">
        {formatTimeAgo(nearest.notice.created_at)}
      </span>
      <button
        type="button"
        className="dashboard-notice-badge"
        onClick={() => onNavigate("notices")}
      >
        ابلاغیه
      </button>
    </div>

    <p className="dashboard-notice-title">
      ابلاغیه جدید از {nearest.notice.court || nearest.notice.branch || "مرجع قضایی"}
    </p>
    <p className="dashboard-notice-sub">
      یک ابلاغیه جدید برای پرونده ({nearest.notice.story_title || nearest.notice.document_title || "نامشخص"}) ثبت شد.
    </p>
    <p className="dashboard-notice-sub">
      متن کامل آن در بخش ابلاغیه‌ها در دسترس است.
    </p>
  </div>
)}

        {/* لیست یادداشت‌ها */}
        {notes.map((note) => (
          <div 
            className="dashboard-note-box" 
            key={note.id} 
            onClick={() => onNoteClick(note)} 
            role="button" 
            tabIndex={0} 
            style={{ cursor: "pointer" }}
          >
            <div className="dashboard-note-header">
              <span className="dashboard-note-time">
                {formatNoteDateTime(note.created_at)}
              </span>
              <span className="dashboard-note-badge">یادداشت</span>
            </div>
            <p className="dashboard-note-title">یادداشت: {note.title}</p>
            {note.body && <p className="dashboard-note-body">{note.body}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

export default HomeScreen;