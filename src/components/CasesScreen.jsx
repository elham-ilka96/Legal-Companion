import { useState, useEffect } from "react";
import "./CasesScreen.css";

function CasesScreen({
  authToken,
  toPersianDigits,
  registerGoBack,
  initialStoryId,
  initialStoryTitle,
  onStoryOpened,
  initialDocumentId,
  initialDocumentTitle,
  onDocumentOpened,
}) {
  const [activeScreen, setActiveScreen] = useState("list"); // list | story | case | document
  const [stories, setStories] = useState([]);
  const [selectedStory, setSelectedStory] = useState(null);
  const [selectedCase, setSelectedCase] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  console.log("========== CASES SCREEN PROPS ==========");
console.log("initialStoryId:", initialStoryId);
console.log("initialDocumentId:", initialDocumentId);
console.log("initialDocumentTitle:", initialDocumentTitle);
console.log("authToken exists:", !!authToken);

  // دریافت لیست داستان‌ها از بک‌اند
  useEffect(() => {
    const fetchStories = async () => {
      if (!authToken) return;
      try {
        const res = await fetch("http://127.0.0.1:8001/api/legal-stories/", {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = await res.json();
          setStories(data);
        }
      } catch (e) {
        console.error("خطا در دریافت داستان‌ها:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchStories();
  }, [authToken]);

  // بازگشت به صفحه قبل
  const handleBack = () => {
    if (activeScreen === "document") {
      setActiveScreen("case");
      setSelectedDocument(null);
    } else if (activeScreen === "case") {
      setActiveScreen("story");
      setSelectedCase(null);
    } else if (activeScreen === "story") {
      setActiveScreen("list");
      setSelectedStory(null);
    }
  };

  // بستن کامل صفحه سند و برگشت به لیست اصلی
  const handleCloseAll = () => {
    setActiveScreen("list");
    setSelectedDocument(null);
    setSelectedCase(null);
    setSelectedStory(null);
  };

  // وقتی روی یک داستان کلیک می‌شود
  const handleStoryClick = async (storyId) => {
    try {
      const res = await fetch(`http://127.0.0.1:8001/api/legal-stories/${storyId}/`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedStory(data);
        setActiveScreen("story");
      }
    } catch (e) {
      console.error("خطا در دریافت جزئیات داستان:", e);
    }
  };

 
  

 useEffect(() => {
  const openFromNotice = async () => {
    // اگر توکن نداریم یا لیست داستان‌ها هنوز نیامده، کاری نکن
    if (!authToken || stories.length === 0) return;

    // حداقل باید یا شناسه یا عنوان سند را داشته باشیم
    if (!initialDocumentTitle && !initialDocumentId) return;

    const normalize = (str) =>
      String(str || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");

    // بررسی می‌کند آیا این سند همان سند ابلاغیه هست یا نه
    const isTargetDocument = (doc) => {
      if (initialDocumentId && String(doc.id) === String(initialDocumentId)) {
        return true;
      }
      if (!initialDocumentTitle) return false;

      const fileName = normalize(doc.filename || doc.original_filename);
      const noticeTitle = normalize(initialDocumentTitle);
      if (!fileName || !noticeTitle) return false;

      if (fileName === noticeTitle) return true;

      // تطابق نسبی برای اختلاف‌های کوچک (فاصله، پسوند، پیشوند)
      if (fileName.includes(noticeTitle) || noticeTitle.includes(fileName)) {
        return true;
      }
      return false;
    };

    const findDocInStory = (storyData) => {
      for (const c of storyData.cases || []) {
        const doc = (c.documents || []).find(isTargetDocument);
        if (doc) return { caseData: c, document: doc };
      }
      return null;
    };

    try {
      // ساخت لیست اولویت‌دار از داستان‌هایی که باید بررسی شوند
      const storiesToCheck = [];

      // ۱) اول بر اساس شناسه
      if (initialStoryId) {
        const s = stories.find(
          (x) => String(x.id) === String(initialStoryId)
        );
        if (s) storiesToCheck.push(s);
      }

      // ۲) بعد بر اساس عنوان
      if (initialStoryTitle) {
        const s = stories.find(
          (x) => normalize(x.title) === normalize(initialStoryTitle)
        );
        if (s && !storiesToCheck.find((y) => y.id === s.id)) {
          storiesToCheck.push(s);
        }
      }

      // ۳) در نهایت بقیه داستان‌ها (اگر شناسه/عنوان مچ نشدند)
      stories.forEach((s) => {
        if (!storiesToCheck.find((y) => y.id === s.id)) {
          storiesToCheck.push(s);
        }
      });

      for (const story of storiesToCheck) {
        try {
          const res = await fetch(
            `http://127.0.0.1:8001/api/legal-stories/${story.id}/`,
            { headers: { Authorization: `Bearer ${authToken}` } }
          );
          if (!res.ok) continue;

          const data = await res.json();
          const found = findDocInStory(data);
          if (!found) continue;

          // سند پیدا شد — مستقیم برو به صفحه سند (همان صفحه «خلاصه هوشمند»)
          setSelectedStory(data);
          setSelectedCase(found.caseData);
          setSelectedDocument(found.document);
          setActiveScreen("document");

          onStoryOpened?.();
          onDocumentOpened?.();
          return;
        } catch (e) {
          console.error("خطا در بررسی داستان:", e);
        }
      }

      console.error(
        "سند موردنظر ابلاغیه در هیچ داستانی پیدا نشد:",
        { initialDocumentTitle, initialDocumentId }
      );
    } catch (error) {
      console.error("خطا در بازکردن سند از ابلاغیه:", error);
    }
  };

  openFromNotice();
}, [
  authToken,
  stories,
  initialStoryId,
  initialStoryTitle,
  initialDocumentId,
  initialDocumentTitle,
  onStoryOpened,
  onDocumentOpened,
]);
 
  
  // -----------------------------------------
  // ۱. صفحه لیست داستان‌ها
  // -----------------------------------------
  if (activeScreen === "list") {
    const filteredStories = stories.filter((s) =>
      s.title.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
      <div className="cases-list-page">
        <div className="cases-header">
          <h1 className="cases-title">پرونده‌ها</h1>
        </div>

        <div className="cases-search-bar">
          <input
            type="text"
            placeholder="جستجو در عنوان یا شماره پرونده..."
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

        <div className="stories-list">
          {loading ? (
            <p className="loading-text">در حال بارگذاری...</p>
          ) : filteredStories.length === 0 ? (
            <p className="empty-text">هیچ پرونده‌ای یافت نشد.</p>
          ) : (
            filteredStories.map((story) => (
              <div
                key={story.id}
                className="story-card"
                onClick={() => handleStoryClick(story.id)}
              >
                <div className="story-card-header">
                  <h3 className="story-card-title">{story.title}</h3>
                </div>
                <div className="story-card-details">
                  <p className="story-card-date">
                    {new Date(
                      story.last_document_date || story.created_at
                    ).toLocaleDateString("fa-IR")}{" "}
                    {(() => {
                      const branch =
                        story.last_document_court ||
                        story.branch ||
                        story.court;
                      if (!branch) return "";
                      return branch.startsWith("شعبه")
                        ? branch
                        : `شعبه ${branch}`;
                    })()}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // -----------------------------------------
  // ۲. صفحه جزئیات داستان
  // -----------------------------------------
  if (activeScreen === "story" && selectedStory) {
    return (
      <div className="story-detail-page">
        <div className="detail-header">
          <button className="back-circle-btn" onClick={handleBack}>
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
          <h1 className="detail-title-blue">{selectedStory.title}</h1>
        </div>

        <div className="white-card">
          <h2 className="card-title-blue">خلاصه داستان</h2>
          <p className="summary-text">
            {selectedStory.summary || "خلاصه‌ای ثبت نشده است."}
          </p>
        </div>

        <h3 className="section-title-black">پرونده‌های مرتبط</h3>
        <div className="related-cases-list">
          {selectedStory.cases && selectedStory.cases.length > 0 ? (
            selectedStory.cases.map((c) => (
              <div
                key={c.id}
                className="white-card case-card-clickable case-card-outlined"
                onClick={() => {
                  setSelectedCase(c);
                  setActiveScreen("case");
                }}
              >
                <div className="case-card-row">
                  <div>
                    <h4 className="case-card-title">{c.title}</h4>
                    <p className="case-card-number">
                      شماره: <span dir="ltr">{c.case_number}</span>
                    </p>
                  </div>
                  <span className="case-card-court">{c.court}</span>
                </div>
              </div>
            ))
          ) : (
            <p className="empty-text-small">پرونده‌ای ثبت نشده است.</p>
          )}
        </div>

        <h3 className="section-title-black">افراد مرتبط</h3>
        <div className="people-tags">
          {(() => {
            const allPeople =
              selectedStory.cases?.flatMap((c) => c.people || []) || [];
            const uniquePeople = [];
            const rolesSeen = new Set();

            allPeople.forEach((p) => {
              if (!rolesSeen.has(p.role)) {
                rolesSeen.add(p.role);
                uniquePeople.push(p);
              }
            });

            return uniquePeople.length > 0 ? (
              uniquePeople.map((person, idx) => (
                <div key={idx} className="person-tag-white">
                  {person.name}
                </div>
              ))
            ) : (
              <p className="empty-text-small">فردی ثبت نشده است.</p>
            );
          })()}
        </div>
      </div>
    );
  }

  // -----------------------------------------
  // ۳. صفحه جزئیات پرونده (Case)
  // -----------------------------------------
  if (activeScreen === "case" && selectedCase) {
    return (
      <div className="case-detail-page">
        <div className="detail-header">
          <button className="back-circle-btn" onClick={handleBack}>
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
          <h1 className="detail-title-black">جزئیات پرونده</h1>
        </div>

        <div className="white-card">
          <h2 className="card-title-blue">خلاصه پرونده</h2>
          <p className="summary-text">
            {selectedCase.summary || "خلاصه‌ای برای این پرونده ثبت نشده است."}
          </p>
        </div>

        <h3 className="section-title-black">مراحل پرونده</h3>
        <div className="documents-timeline-list">
          {selectedCase.documents && selectedCase.documents.length > 0 ? (
            selectedCase.documents.map((doc, index) => (
              <div key={doc.id} className="timeline-item">
                <div className="timeline-graphic">
                  <div className="timeline-dot"></div>
                  {index !== selectedCase.documents.length - 1 && (
                    <div className="timeline-line"></div>
                  )}
                </div>

                <div
                  className="doc-step-card"
                  onClick={() => {
                    setSelectedDocument(doc);
                    setActiveScreen("document");
                  }}
                >
                  <div className="doc-step-content">
                    <h4 className="doc-step-title">{doc.filename}</h4>
                    <p className="doc-step-date">
                      تاریخ: {new Date(doc.date).toLocaleDateString("fa-IR")}
                    </p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="empty-text-small">سندی برای این پرونده ثبت نشده است.</p>
          )}
        </div>
      </div>
    );
  }

  // -----------------------------------------
  // ۴. صفحه جزئیات سند (Document)
  // -----------------------------------------
  if (activeScreen === "document" && selectedDocument) {
    const documentPreviewUrl = `http://127.0.0.1:8001/api/paperless/document/${selectedDocument.paperless_id}/preview/?token=${authToken}`;
    const issuingAuthority =
      selectedDocument.facts?.court || selectedCase?.court;

    return (
      <div className="document-detail-page">
        <div className="detail-header doc-header">
          <h1 className="detail-title-black doc-title-right">
            {selectedDocument.filename}
          </h1>
          <button
            className="close-circle-btn"
            onClick={handleCloseAll}
            title="بستن"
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

        <div className="doc-meta-row">
          <span className="doc-date-text">
            تاریخ سند: {new Date(selectedDocument.date).toLocaleDateString("fa-IR")}
          </span>
        </div>

        <div className="ai-summary-box">
          <div className="ai-summary-header">
            <svg
              className="ai-summary-icon"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z" />
              <path d="M19 2v5m-2.5-2.5h5" />
              <circle cx="5" cy="18" r="1.5" />
            </svg>
            <h3 className="ai-summary-title">خلاصه هوشمند</h3>
          </div>
          <p>{selectedDocument.summary || "خلاصه‌ای ثبت نشده است."}</p>
        </div>

        <h3 className="section-title-black-small" style={{ marginTop: 0 }}>
          اطلاعات استخراج شده{" "}
        </h3>
        {(selectedDocument.facts?.case_number || issuingAuthority) && (
          <div className="white-card" style={{ marginBottom: "16px" }}>
            <div className="facts-grid">
              {selectedDocument.facts?.case_number && (
                <div className="fact-row">
                  <span className="fact-label">شماره پرونده</span>
                  <span className="fact-value" dir="ltr">
                    {selectedDocument.facts.case_number}
                  </span>
                </div>
              )}
              {issuingAuthority && (
                <div className="fact-row">
                  <span className="fact-label">مرجع صادرکننده</span>
                  <span className="fact-value">{issuingAuthority}</span>
                </div>
              )}
            </div>
          </div>
        )}

        <h3
          className="section-title-black-small"
          style={{ marginTop: "0px" }}
        >
          تصویر سند اصلی{" "}
        </h3>

        {selectedDocument.paperless_id ? (
          <a
            href={documentPreviewUrl}
            target="_blank"
            rel="noreferrer"
            className="document-scan-box"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="56"
              height="56"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#9ca3af"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
              <polyline points="10 9 9 9 8 9"></polyline>
            </svg>
            <span>برای مشاهده نسخه اصلی اسکن شده کلیک کنید</span>
          </a>
        ) : (
          <div className="document-scan-box">
            <p
              style={{
                textAlign: "center",
                color: "#9ca3af",
                fontSize: "0.85rem",
                margin: 0,
              }}
            >
              فایلی برای نمایش موجود نیست.
            </p>
          </div>
        )}
      </div>
    );
  }

  return null;
}

export default CasesScreen;