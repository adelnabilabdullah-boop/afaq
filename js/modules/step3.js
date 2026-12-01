import { db, SUPER_ADMIN_EMAIL } from "../config/firebase.js?v=12";
import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  collection,
  query,
  where,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  SPECIALTY_KEYS,
  DEFAULT_TRANSFER_SETTINGS,
  GLOBAL_PROFESSIONS,
  SEED_COURSES,
  SEED_ADVICE,
  SEED_FEATURED,
  SEED_AGENCIES,
  SEED_AGENCY_POSTS,
  SEED_TOURISM_OFFICES,
  SEED_SERVICE_OFFICES,
  SEED_AFAQ_JOBS,
  SEED_SEEKERS
} from "../data/catalog.js?v=12";
import { renderHomeTilesView, renderTileDirectoryView } from "./home-tiles.js?v=12";

const PASSPORT_STATUSES = [
  { value: "valid", key: "passportValid" },
  { value: "expired", key: "passportExpired" },
  { value: "none", key: "passportNone" }
];

const TRAINER_TITLE_OPTIONS = [
  "المدرب",
  "المدرب الدكتور",
  "الدكتور",
  "المهندس",
  "الأستاذ",
  "الخبير"
];

const MONTHLY_SUB_PRICE = 100;
const TRIAL_DAYS = 15;

const s = {
  activeDirectoryType: "agency",
  directorySubTab: "pages",
  selectedOfficeId: null,
  jobsSubTab: "afaq",
  jobsViewMode: "all",
  selectedJobSpec: null,
  accountSubTab: "portfolio",
  adminSubTab: "verify",
  transferSettings: {
    ...DEFAULT_TRANSFER_SETTINGS,
    facebookUrl: "",
    featuredPriceEGP: 50,
    featuredDays: 7
  },
  homePosts: [],
  agencyPages: [],
  agencyPosts: [],
  jobs: [],
  reviews: [],
  myApplications: [],
  appliedJobIds: new Set(),
  myWalletRequests: [],
  myAgencyRequests: [],
  adminVerifyReqs: [],
  adminWalletReqs: [],
  adminManpowerReqs: [],
  adminPendingCourses: [],
  myChats: [],
  chatsUnsub: null,
  activeChatId: null,
  activeChatPeerName: "",
  activeChatMessages: [],
  messagesUnsub: null,
  currentAtsJob: null,
  currentAtsApplicants: [],
  tempPhotoBase64: "",
  tempWalletProofBase64: "",
  tempEntityLogoBase64: "",
  draftExperiences: [],
  draftCertificates: [],
  draftEntityServices: [],
  editingCourseId: null,
  editingCourseMeta: null,
  verifyDocs: {
    idCard: { img: "", ocrRaw: "", ocrNum: "", val: "", edited: false },
    cr: { img: "", ocrRaw: "", ocrNum: "", val: "", expiry: "", edited: false },
    tax: { img: "", ocrRaw: "", ocrNum: "", val: "", edited: false },
    license: { img: "", ocrRaw: "", ocrNum: "", val: "", edited: false }
  },
  postModalMode: "afaq",
  initialized: false
};

const core = () => window.AfaqCore;
const isSuperAdmin = () => (core()?.state?.user?.email?.toLowerCase() || "") === SUPER_ADMIN_EMAIL;
const isPageOwnerAccount = () => core()?.isPageOwnerRole(core()?.state?.userData?.role);
const isTrainerOrCenter = () => ["trainer", "center"].includes(core()?.state?.userData?.role);

function formatCourseProviderLine(c) {
  const isAr = core()?.state?.lang === "ar";
  if (c.providerDisplay) return c.providerDisplay;
  if (c.providerType === "center" && c.providerName) {
    return isAr
      ? `كورس من آفاق بالتعاون مع ${c.providerName}`
      : `Afaq Course in collaboration with ${c.providerName}`;
  }
  if (c.providerType === "trainer" && c.providerName) {
    const prefix = c.trainerTitle ? `${c.trainerTitle} ` : "";
    return isAr ? `آفاق | ${prefix}${c.providerName}` : `Afaq | ${prefix}${c.providerName}`;
  }
  return c.providerName || (isAr ? "منصة آفاق | Afaq" : "Afaq Platform");
}

function canPostOfficeAd(targetType = "") {
  if (isSuperAdmin()) return true;
  if (!core()?.state?.userData || core()?.state?.isAccountSuspended) return false;
  const role = core().state.userData.role;
  // مراكز التدريب لا تنشر منشورات مباشرة (ليها بورتفوليو وكورسات باسم آفاق فقط)
  if (role === "center") return false;
  if (targetType && role !== targetType) return false;
  if (core().isOfficeRole(role)) {
    const sub = core().getSubscriptionInfo(core().state.userData);
    return Boolean(sub?.active);
  }
  if (role === "company") {
    return Boolean(core().state.userData.verified);
  }
  return false;
}

function isFeaturedActive(item) {
  if (!item?.featured) return false;
  if (!item.featuredUntilMs) return true;
  return Number(item.featuredUntilMs) > Date.now();
}

function sortWithFeaturedFirst(list) {
  return [...list].sort((a, b) => {
    const fa = isFeaturedActive(a) ? 1 : 0;
    const fb = isFeaturedActive(b) ? 1 : 0;
    if (fb !== fa) return fb - fa;
    return (Number(b.createdAtMs) || 0) - (Number(a.createdAtMs) || 0);
  });
}

// ===== دوال التقييمات والترتيب التلقائي (الأعلى تقييماً أولاً) =====
function getOfficeReviews(officeId) {
  return s.reviews
    .filter((r) => r.officeId === officeId)
    .sort((a, b) => (Number(b.createdAtMs) || 0) - (Number(a.createdAtMs) || 0));
}

function getOfficeRatingStats(officeId) {
  const list = s.reviews.filter((r) => r.officeId === officeId);
  if (!list.length) return { avg: 0, count: 0 };
  const sum = list.reduce((acc, r) => acc + Number(r.rating || 0), 0);
  return { avg: sum / list.length, count: list.length };
}

function sortOfficesByRating(list) {
  return [...list].sort((a, b) => {
    const sa = getOfficeRatingStats(a.id);
    const sb = getOfficeRatingStats(b.id);
    // 1. الأعلى في متوسط التقييم
    if (sb.avg !== sa.avg) return sb.avg - sa.avg;
    // 2. الأكثر في عدد التقييمات عند تساوي النجوم
    if (sb.count !== sa.count) return sb.count - sa.count;
    // 3. الموثّق أولاً عند عدم وجود تقييمات
    const va = a.verified ? 1 : 0;
    const vb = b.verified ? 1 : 0;
    if (vb !== va) return vb - va;
    // 4. الأحدث تحديثاً
    return (Number(b.updatedAtMs || b.createdAtMs) || 0) - (Number(a.updatedAtMs || a.createdAtMs) || 0);
  });
}

function getTopRatedEntities(limit = 10) {
  const seen = new Set();
  const combined = [
    ...s.agencyPages,
    ...SEED_AGENCIES,
    ...SEED_TOURISM_OFFICES,
    ...SEED_SERVICE_OFFICES
  ].filter((item) => {
    if (!item?.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  const sorted = sortOfficesByRating(combined);
  const prioritized = sorted.filter((x) => getOfficeRatingStats(x.id).count > 0 || x.verified);
  return (prioritized.length ? prioritized : sorted).slice(0, limit);
}

async function submitOfficeReview(office, rating, comment) {
  const { state, showToast, sendNotification, getLocalizedText } = core();
  const isAr = state.lang === "ar";
  if (!state.user) {
    showToast(core().t("loginRequired"));
    document.getElementById("authModal")?.classList.remove("hidden");
    return;
  }
  if (office.id === state.user.uid || office.ownerId === state.user.uid) {
    showToast(isAr ? "لا يمكن لصاحب الصفحة تقييم صفحته بنفسه." : "You cannot rate your own page.");
    return;
  }

  const stars = Math.min(5, Math.max(1, Number(rating || 5)));
  const reviewId = `${office.id}_${state.user.uid}`;
  const reviewerName = state.userData?.name || state.user.email.split("@")[0];
  const officeTitle = getLocalizedText(office.name, "ar") || getLocalizedText(office.name, "en") || "";

  try {
    await setDoc(doc(db, "reviews", reviewId), {
      officeId: office.id,
      officeType: office.officeType || "agency",
      officeName: officeTitle,
      userId: state.user.uid,
      userName: reviewerName,
      rating: stars,
      comment: String(comment || "").trim().slice(0, 500),
      createdAt: serverTimestamp(),
      createdAtMs: Date.now()
    });

    if (office.ownerId && office.ownerId !== state.user.uid) {
      sendNotification({
        userId: office.ownerId,
        type: "new_review",
        titleAr: `تقييم جديد لصفحتك (${stars} ★)`,
        titleEn: `New Rating Received (${stars} ★)`,
        bodyAr: `${reviewerName} قيّم (${officeTitle}) بـ ${stars} نجوم${comment ? `: ${comment.slice(0, 80)}` : "."}`,
        bodyEn: `${reviewerName} rated (${officeTitle}) ${stars} stars.`,
        route: { tab: "agencies", officeType: office.officeType || "agency", officeId: office.id }
      });
    }

    showToast(isAr ? "تم حفظ تقييمك بنجاح ⭐" : "Your review was saved ⭐");
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  }
}

async function deleteOfficeReview(reviewId) {
  const { showToast, t } = core();
  try {
    await deleteDoc(doc(db, "reviews", reviewId));
    showToast(t("deletedSuccess"));
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  }
}

function compressImageFile(file, maxW = 640, maxH = 640, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = Math.round(img.width * ratio);
        const h = Math.round(img.height * ratio);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function loadTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
    script.onload = () => resolve(window.Tesseract);
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

function normalizeArabicDigits(str) {
  const arNums = "٠١٢٣٤٥٦٧٨٩";
  return String(str || "").replace(/[٠-٩]/g, (d) => arNums.indexOf(d));
}

function extractMainNumber(text) {
  const clean = normalizeArabicDigits(text);
  const matches = clean.match(/\d{4,16}/g);
  if (!matches) return "";
  matches.sort((a, b) => b.length - a.length);
  return matches[0] || "";
}

function formatWhatsAppUrl(phone, text = "") {
  let clean = String(phone || "").replace(/\D/g, "");
  if (clean.startsWith("01") && clean.length === 11) clean = "2" + clean;
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
}

function canCancelAtLeastOneDayBefore(startDateStr) {
  if (!startDateStr) return true;
  const start = new Date(`${startDateStr}T00:00:00`);
  if (Number.isNaN(start.getTime())) return true;
  const deadline = new Date(start.getTime() - 24 * 60 * 60 * 1000);
  return new Date() <= deadline;
}

function formatDateShort(ms) {
  if (!ms) return "-";
  return new Date(ms).toLocaleDateString(core().state.lang === "ar" ? "ar-EG" : "en-US");
}

function openImageLightbox(src) {
  if (!src) return;
  const modal = document.getElementById("imgLightboxModal");
  const img = document.getElementById("imgLightboxTarget");
  if (img && modal) {
    img.src = src;
    modal.classList.remove("hidden");
  }
}

function updateTrainerCreditPreview() {
  const type = document.getElementById("inpTrType")?.value || "trainer";
  const titleWrap = document.getElementById("trTitlePrefixWrap");
  const titleVal = document.getElementById("inpTrTitlePrefix")?.value || "المدرب";
  const nameVal = (document.getElementById("inpTrProvider")?.value || "").trim() || (type === "center" ? "أكاديمية ..." : "الاسم");
  const lblProv = document.getElementById("lblTrProvider");
  const prevBox = document.getElementById("trCreditPreview");

  if (titleWrap) titleWrap.classList.toggle("hidden", type !== "trainer");
  if (lblProv) {
    lblProv.textContent = type === "center"
      ? "اسم الأكاديمية أو مركز التدريب"
      : "اسم المدرب الكامل";
  }
  if (prevBox) {
    prevBox.textContent = type === "center"
      ? `سيظهر على الكورس: كورس من آفاق بالتعاون مع ${nameVal}`
      : `سيظهر على الكورس: آفاق | ${titleVal} ${nameVal}`;
  }
}

function updateAdminCourseProviderFields() {
  const pType = document.getElementById("inpHomeProviderType")?.value || "afaq";
  const titleWrap = document.getElementById("homeTrainerTitleWrap");
  const provWrap = document.getElementById("homeProviderNameWrap");
  const lblProv = document.getElementById("lblHomeProviderName");

  if (titleWrap) titleWrap.classList.toggle("hidden", pType !== "trainer");
  if (provWrap) provWrap.classList.toggle("hidden", pType === "afaq");
  if (lblProv) {
    lblProv.textContent = pType === "center"
      ? "اسم المركز / الأكاديمية (يظهر: بالتعاون مع...)"
      : "اسم المدرب";
  }
}

function injectElements() {
  if (document.getElementById("printContainer")) return;

  const printDiv = document.createElement("div");
  printDiv.id = "printContainer";
  document.body.appendChild(printDiv);

  const datalist = document.createElement("datalist");
  datalist.id = "professionsCatalogList";
  datalist.innerHTML = GLOBAL_PROFESSIONS.map(([arName, enName]) =>
    `<option value="${arName}"></option><option value="${enName}"></option>`
  ).join("");
  document.body.appendChild(datalist);

  const titleOptsHtml = TRAINER_TITLE_OPTIONS.map((opt) => `<option value="${opt}">${opt}</option>`).join("");

  const modals = document.createElement("div");
  modals.innerHTML = `
    <div id="imgLightboxModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3>معاينة الصورة / Image Preview</h3>
          <button class="close-modal" data-close-s3="imgLightboxModal">✕</button>
        </div>
        <div class="ats-modal-body" style="text-align:center">
          <img id="imgLightboxTarget" style="max-width:100%;max-height:72vh;border-radius:8px" alt="Preview" />
        </div>
      </div>
    </div>

    <div id="cvPreviewModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3 id="cvModalTitle">CV (A4)</h3>
          <button class="close-modal" data-close-s3="cvPreviewModal">✕</button>
        </div>
        <div class="ats-modal-body">
          <div id="cvPreviewContent"></div>
          <div class="actions-row" style="margin-top:14px">
            <button id="btnPrintSingleCV" class="btn-primary full-width"></button>
          </div>
        </div>
      </div>
    </div>

    <div id="courseBookingModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3 id="courseBookingTitle"></h3>
          <button class="close-modal" data-close-s3="courseBookingModal">✕</button>
        </div>
        <div class="ats-modal-body" id="courseBookingBody"></div>
      </div>
    </div>

    <div id="postJobModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3 id="postJobModalTitle"></h3>
          <button class="close-modal" data-close-s3="postJobModal">✕</button>
        </div>
        <div class="ats-modal-body">
          <form id="postJobForm">
            <div class="form-group">
              <label class="form-label" id="lblJobRole"></label>
              <input type="text" id="inpJobRole" list="professionsCatalogList" class="input" required />
            </div>
            <div id="officeTypePostWrap" class="form-group hidden">
              <label class="form-label">قسم النشر / Category</label>
              <select id="inpPostOfficeType" class="select-input">
                <option value="agency">شركة إلحاق عمالة بالخارج / Recruitment Agency</option>
                <option value="company">شركة معتمدة (داخل وخارج مصر) / Approved Company</option>
                <option value="tourism">شركة سياحة وتأشيرات / Tourism & Visas</option>
                <option value="service">مكتب خدمات سفر وترجمة / Travel Services</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" id="lblJobSpec"></label>
              <select id="inpJobSpec" class="select-input"></select>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" id="lblJobCountry"></label>
                <input type="text" id="inpJobCountry" class="input" required />
              </div>
              <div class="form-group">
                <label class="form-label" id="lblJobSalary"></label>
                <input type="text" id="inpJobSalary" class="input" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" id="lblJobReqs"></label>
              <textarea id="inpJobReqs" class="textarea" required></textarea>
            </div>
            <div id="featureAdOptBox" class="doc-capture-box" style="margin-bottom:10px">
              <label class="checkbox-row" style="margin-bottom:0">
                <input type="checkbox" id="chkFeatureAdNow" />
                <span id="lblFeatureAdNow">⭐ نشر كإعلان مميز (يظهر في الرئيسية وأعلى القسم)</span>
              </label>
            </div>
            <div id="seekerContactOpts" class="hidden" style="margin-bottom:10px;background:#F8FAFC;padding:10px;border-radius:10px;border:1px solid var(--border)">
              <div class="muted-xs" id="lblChatAlwaysOn" style="margin-bottom:6px"></div>
              <label class="checkbox-row"><input type="checkbox" id="chkShowWa" checked /> <span id="lblShowWa"></span></label>
              <label class="checkbox-row"><input type="checkbox" id="chkShowMail" checked /> <span id="lblShowMail"></span></label>
              <label class="checkbox-row"><input type="checkbox" id="chkShowPhone" checked /> <span id="lblShowPhone"></span></label>
            </div>
            <button type="submit" id="btnSubmitJob" class="btn-primary full-width"></button>
          </form>
        </div>
      </div>
    </div>

    <div id="manpowerModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3 id="manpowerModalTitle"></h3>
          <button class="close-modal" data-close-s3="manpowerModal">✕</button>
        </div>
        <div class="ats-modal-body">
          <p class="muted-sm" id="manpowerModalDesc"></p>
          <form id="manpowerForm">
            <div class="form-group"><label class="form-label" id="lblReqComp"></label><input type="text" id="inpReqComp" class="input" required /></div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" id="lblReqSpec"></label><input type="text" id="inpReqSpec" list="professionsCatalogList" class="input" required /></div>
              <div class="form-group"><label class="form-label" id="lblReqCount"></label><input type="number" id="inpReqCount" class="input" min="1" value="1" required /></div>
            </div>
            <div class="form-group"><label class="form-label" id="lblReqPhone"></label><input type="tel" id="inpReqPhone" class="input" required /></div>
            <div class="form-group"><label class="form-label" id="lblReqDetails"></label><textarea id="inpReqDetails" class="textarea" required></textarea></div>
            <button type="submit" id="btnSubmitManpower" class="btn-primary full-width"></button>
          </form>
        </div>
      </div>
    </div>

    <div id="homePostModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3 id="homePostModalTitle"></h3>
          <button class="close-modal" data-close-s3="homePostModal">✕</button>
        </div>
        <div class="ats-modal-body">
          <form id="homePostForm">
            <div class="form-group">
              <label class="form-label">النوع / Type</label>
              <select id="inpHomeType" class="select-input">
                <option value="advice">نصيحة سفر / Advice</option>
                <option value="course">كورس وتدريب / Course</option>
                <option value="featured">إعلان مميز / Featured Ad</option>
              </select>
            </div>
            <div class="form-group"><label class="form-label">العنوان / Title</label><input type="text" id="inpHomeTitle" class="input" required /></div>
            <div id="homeCourseExtra" class="hidden">
              <div class="form-group">
                <label class="form-label">مُقدّم الكورس باسم آفاق</label>
                <select id="inpHomeProviderType" class="select-input">
                  <option value="afaq">منصة آفاق مباشرة (منصة آفاق | Afaq)</option>
                  <option value="center">بالتعاون مع مركز تدريب / أكاديمية</option>
                  <option value="trainer">بالتعاون مع مدرب حر (مع اختيار اللقب)</option>
                </select>
              </div>
              <div id="homeTrainerTitleWrap" class="form-group hidden">
                <label class="form-label">لقب المدرب</label>
                <select id="inpHomeTrainerTitle" class="select-input">${titleOptsHtml}</select>
              </div>
              <div id="homeProviderNameWrap" class="form-group hidden">
                <label class="form-label" id="lblHomeProviderName">اسم المركز أو المدرب</label>
                <input type="text" id="inpHomeProvider" class="input" placeholder="مثال: أكاديمية النخبة أو أحمد علي" />
              </div>
              <div class="form-row">
                <div class="form-group"><label class="form-label">تاريخ البدء / Start Date</label><input type="date" id="inpHomeStart" class="input" value="2027-01-15" /></div>
                <div class="form-group"><label class="form-label">سعر آفاق (ج.م) / Price</label><input type="number" id="inpHomePrice" class="input" value="500" /></div>
              </div>
              <div class="form-row">
                <div class="form-group"><label class="form-label">سعر السوق (اختياري)</label><input type="number" id="inpHomeMarketPrice" class="input" placeholder="1000" /></div>
                <div class="form-group"><label class="form-label">المدة / Duration</label><input type="text" id="inpHomeDuration" class="input" placeholder="4 أسابيع + شهادة" /></div>
              </div>
            </div>
            <div class="form-group"><label class="form-label">التفاصيل / Details</label><textarea id="inpHomeBody" class="textarea" required></textarea></div>
            <button type="submit" id="btnSubmitHomePost" class="btn-primary full-width"></button>
          </form>
        </div>
      </div>
    </div>

    <div id="trainerCourseModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3 id="trainerCourseModalTitle"></h3>
          <button class="close-modal" data-close-s3="trainerCourseModal">✕</button>
        </div>
        <div class="ats-modal-body">
          <div class="company-info-banner" id="trainerCourseNoteBox"></div>
          <form id="trainerCourseForm">
            <div class="form-group">
              <label class="form-label">نوع المُقدّم</label>
              <select id="inpTrType" class="select-input">
                <option value="trainer">مدرب حر (يُعرض: آفاق | [اللقب] [الاسم])</option>
                <option value="center">مركز تدريب / أكاديمية (يُعرض: كورس من آفاق بالتعاون مع [اسم المركز])</option>
              </select>
            </div>
            <div id="trTitlePrefixWrap" class="form-group">
              <label class="form-label">اختر اللقب المناسب</label>
              <select id="inpTrTitlePrefix" class="select-input">${titleOptsHtml}</select>
            </div>
            <div class="form-group">
              <label class="form-label" id="lblTrProvider">الاسم</label>
              <input type="text" id="inpTrProvider" class="input" required />
            </div>
            <div id="trCreditPreview" class="note-box" style="margin-top:-4px;margin-bottom:10px;font-weight:800"></div>
            <div class="form-group"><label class="form-label" id="lblTrTitle"></label><input type="text" id="inpTrTitle" class="input" required /></div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" id="lblTrStart"></label><input type="date" id="inpTrStart" class="input" value="2027-01-25" required /></div>
              <div class="form-group"><label class="form-label" id="lblTrPrice"></label><input type="number" id="inpTrPrice" class="input" min="50" required /></div>
            </div>
            <div class="form-group"><label class="form-label" id="lblTrDur"></label><input type="text" id="inpTrDur" class="input" required /></div>
            <div class="form-group"><label class="form-label" id="lblTrDetails"></label><textarea id="inpTrDetails" class="textarea" required></textarea></div>
            <button type="submit" id="btnSubmitTrainerCourse" class="btn-primary full-width"></button>
          </form>
        </div>
      </div>
    </div>

    <div id="atsModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3 id="atsModalTitle">ATS</h3>
          <button class="close-modal" data-close-s3="atsModal">✕</button>
        </div>
        <div class="ats-modal-body">
          <div class="actions-row" style="margin-bottom:12px">
            <button id="btnBulkPrintCVs" class="btn-primary btn-sm"></button>
            <button id="btnExportExcel" class="btn-gold btn-sm"></button>
          </div>
          <div id="atsApplicantsList"></div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modals);

  document.querySelectorAll("[data-close-s3]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.closeS3)?.classList.add("hidden");
    });
  });

  document.getElementById("inpHomeType").addEventListener("change", (e) => {
    document.getElementById("homeCourseExtra").classList.toggle("hidden", e.target.value !== "course");
  });
  document.getElementById("inpHomeProviderType").addEventListener("change", updateAdminCourseProviderFields);

  document.getElementById("inpTrType").addEventListener("change", updateTrainerCreditPreview);
  document.getElementById("inpTrTitlePrefix").addEventListener("change", updateTrainerCreditPreview);
  document.getElementById("inpTrProvider").addEventListener("input", updateTrainerCreditPreview);

  document.getElementById("postJobForm").addEventListener("submit", handlePostJobSubmit);
  document.getElementById("manpowerForm").addEventListener("submit", handleManpowerSubmit);
  document.getElementById("homePostForm").addEventListener("submit", handleHomePostSubmit);
  document.getElementById("trainerCourseForm").addEventListener("submit", handleTrainerCourseSubmit);
  document.getElementById("btnBulkPrintCVs").addEventListener("click", handleBulkPrintCVs);
  document.getElementById("btnExportExcel").addEventListener("click", handleExportExcel);
}

function buildCVHtml(portfolio, email = "", afaqCerts = [], lang = core().state.lang) {
  const { t, escapeHtml, getLocalizedText } = core();
  const dir = lang === "ar" ? "rtl" : "ltr";

  const name = escapeHtml(getLocalizedText(portfolio.fullName, lang));
  const title = escapeHtml(getLocalizedText(portfolio.jobTitle, lang));
  const city = escapeHtml(getLocalizedText(portfolio.city, lang));
  const education = escapeHtml(getLocalizedText(portfolio.education, lang));
  const languages = escapeHtml(getLocalizedText(portfolio.languages, lang));
  const bio = escapeHtml(getLocalizedText(portfolio.bio, lang));
  const skillsList = getLocalizedText(portfolio.skills, lang).split(/[،,]/).map((x) => x.trim()).filter(Boolean);
  const exps = Array.isArray(portfolio.experiences) ? portfolio.experiences : [];
  const certs = Array.isArray(portfolio.certificates) ? portfolio.certificates : [];
  const verifiedCerts = Array.isArray(afaqCerts) ? afaqCerts : [];

  const specLabel = t(portfolio.specialty || "specOther");
  const passportObj = PASSPORT_STATUSES.find((p) => p.value === portfolio.passportStatus) || PASSPORT_STATUSES[0];
  const phone = escapeHtml(portfolio.phone || "");
  const finalEmail = escapeHtml(email || portfolio.email || "");

  return `
    <div class="cv-sheet" dir="${dir}">
      <div class="cv-header">
        <div>
          <div class="cv-name">${name}</div>
          <div class="cv-role">${title}</div>
          <div class="cv-contact">${phone}${phone && finalEmail ? " • " : ""}${finalEmail}${city ? ` • ${city}` : ""}</div>
        </div>
        ${portfolio.photoBase64 ? `<img src="${portfolio.photoBase64}" class="cv-photo" alt="Photo" />` : ""}
      </div>
      <div class="cv-grid">
        <div><strong>${t("specialtyLabel")}:</strong> ${escapeHtml(specLabel)}</div>
        <div><strong>${t("experienceYears")}:</strong> ${escapeHtml(portfolio.experienceYears || 0)} ${t("yearsExp")}</div>
        <div><strong>${t("educationLabel")}:</strong> ${education || "-"}</div>
        <div><strong>${t("passportStatus")}:</strong> ${escapeHtml(t(passportObj.key))}</div>
        ${languages ? `<div style="grid-column:1 / -1"><strong>${t("languagesLabel")}:</strong> ${languages}</div>` : ""}
      </div>
      ${bio ? `<div class="cv-section"><div class="cv-section-title">${t("bioLabel")}</div><div class="cv-text">${bio}</div></div>` : ""}
      ${exps.length ? `<div class="cv-section"><div class="cv-section-title">${t("experiencesHeading")}</div>${exps.map((ex) => `<div class="cv-list-item">• <strong>${escapeHtml(ex.role)}</strong>${ex.company ? ` — ${escapeHtml(ex.company)}` : ""}${ex.period ? ` (${escapeHtml(ex.period)})` : ""}</div>`).join("")}</div>` : ""}
      ${skillsList.length ? `<div class="cv-section"><div class="cv-section-title">${t("skillsLabel")}</div><div class="cv-skills">${skillsList.map((sk) => `<span class="cv-skill-item">${escapeHtml(sk)}</span>`).join("")}</div></div>` : ""}
      ${(certs.length || verifiedCerts.length) ? `<div class="cv-section"><div class="cv-section-title">${t("certsHeading")}</div>${verifiedCerts.map((vc) => `<div class="cv-list-item">• <strong>[Afaq Verified: ${escapeHtml(vc.code)}]</strong> ${escapeHtml(vc.courseTitle)} (${escapeHtml(vc.issueDate || "")})</div>`).join("")}${certs.map((c) => `<div class="cv-list-item">• ${escapeHtml(c.title)}${c.issuer ? ` — ${escapeHtml(c.issuer)}` : ""}${c.year ? ` (${escapeHtml(c.year)})` : ""}</div>`).join("")}</div>` : ""}
    </div>
  `;
}

function openSingleCVPreview(portfolio, email = "", afaqCerts = []) {
  const { t } = core();
  const html = buildCVHtml(portfolio, email, afaqCerts);
  document.getElementById("cvModalTitle").textContent = t("cvTitle");
  document.getElementById("cvPreviewContent").innerHTML = html;
  const printBtn = document.getElementById("btnPrintSingleCV");
  printBtn.textContent = t("printSavePDF");
  printBtn.onclick = () => {
    document.getElementById("printContainer").innerHTML = html;
    window.print();
  };
  document.getElementById("cvPreviewModal").classList.remove("hidden");
}

async function handleFeatureExistingPost(colName, docId, titleText) {
  const { state, t, showToast, sendNotification } = core();
  const price = Number(s.transferSettings.featuredPriceEGP ?? 50);
  const days = Number(s.transferSettings.featuredDays ?? 7);
  const bal = Number(state.userData?.balanceEGP || 0);
  const isFree = isSuperAdmin() || price <= 0;

  if (!isFree && bal < price) {
    showToast(`رصيد محفظتك غير كافٍ للتمييز (مطلوب ${price} ${t("egp")}). اشحن المحفظة أولاً.`);
    openAccountWithTab("wallet");
    return;
  }

  const ok = await core().showConfirm({
    title: "⭐ تمييز الإعلان",
    bodyHtml: isFree
      ? `هل تريد تمييز إعلان (<b>${core().escapeHtml(titleText)}</b>) لمدة ${days} أيام ليظهر في الصفحة الرئيسية وأعلى القسم؟`
      : `سيتم خصم <b>${price} ${t("egp")}</b> من محفظتك لتمييز إعلان (<b>${core().escapeHtml(titleText)}</b>) لمدة <b>${days} أيام</b> في الصفحة الرئيسية وأعلى القسم.`
  });
  if (!ok) return;

  try {
    const untilMs = Date.now() + days * 24 * 60 * 60 * 1000;
    if (!isFree) {
      const newBal = bal - price;
      await updateDoc(doc(db, "users", state.user.uid), { balanceEGP: newBal });
      state.userData.balanceEGP = newBal;
      try {
        await addDoc(collection(db, "wallet_requests"), {
          requestType: "subscription_payment",
          userId: state.user.uid,
          userEmail: state.user.email,
          userName: state.userData?.name || "",
          amountEGP: price,
          method: "wallet",
          reference: `FEATURE-AD (${days}d)`,
          status: "approved",
          createdAt: serverTimestamp(),
          createdAtMs: Date.now()
        });
      } catch (_) {}
    }

    await updateDoc(doc(db, colName, docId), { featured: true, featuredUntilMs: untilMs });
    sendNotification({
      userId: "ADMIN",
      type: "ad_featured",
      titleAr: "تمييز إعلان جديد ⭐",
      titleEn: "New Featured Ad ⭐",
      bodyAr: `${state.userData?.name || state.user.email} ميّز إعلان (${titleText}) لمدة ${days} أيام.`,
      bodyEn: `${state.userData?.name || state.user.email} featured (${titleText}) for ${days} days.`
    });

    showToast("تم تمييز إعلانك بنجاح وظهر الآن في الرئيسية وأعلى القسم ⭐");
    core().refreshAccountUI();
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  }
}

function getEffectiveCourses() {
  const dbCourses = s.homePosts.filter((x) => x.type === "course");
  const dbIds = new Set(dbCourses.map((c) => c.id));
  const seedRemaining = SEED_COURSES.filter((c) => !dbIds.has(c.id));
  return [...dbCourses, ...seedRemaining]
    .filter((c) => !c.cancelled && (!c.approvalStatus || c.approvalStatus === "approved"))
    .sort((a, b) => (Number(b.createdAtMs) || 0) - (Number(a.createdAtMs) || 0));
}

function getFeaturedItems() {
  const userFeaturedPosts = [
    ...s.agencyPosts.filter(isFeaturedActive).map((p) => ({
      id: p.id, title: p.title, body: p.requirements, createdAtMs: p.createdAtMs || 0,
      badge: core().getLocalizedText(p.agencyName), isAdminFeatured: false
    })),
    ...s.jobs.filter(isFeaturedActive).map((j) => ({
      id: j.id, title: j.title, body: j.requirements, createdAtMs: j.createdAtMs || 0,
      badge: core().getLocalizedText(j.country), isAdminFeatured: false
    }))
  ].sort((a, b) => (Number(b.createdAtMs) || 0) - (Number(a.createdAtMs) || 0));

  const adminFeatured = [...s.homePosts.filter((x) => x.type === "featured"), ...SEED_FEATURED].map((f) => ({
    ...f, isAdminFeatured: true
  }));
  return [...userFeaturedPosts, ...adminFeatured];
}

function getAllOfficesByType(type) {
  const fromDb = s.agencyPages.filter((p) => (p.officeType || "agency") === type);
  if (type === "agency") return [...fromDb, ...SEED_AGENCIES];
  if (type === "tourism") return [...fromDb, ...SEED_TOURISM_OFFICES];
  if (type === "service") return [...fromDb, ...SEED_SERVICE_OFFICES];
  return fromDb;
}

function openAccountWithTab(tabKey, adminSub = "") {
  s.accountSubTab = tabKey;
  if (adminSub) s.adminSubTab = adminSub;
  core().openTab("account");
  renderAccountExtras();
}

function openJobsWithTab(subTab, viewMode = "all") {
  s.jobsSubTab = subTab;
  s.jobsViewMode = viewMode;
  s.selectedJobSpec = null;
  core().openTab("jobs");
  renderJobsTab();
}

// التوجيه التفاعلي عند الضغط على أي إشعار
function navigateFromNotification(route) {
  if (!route || !route.tab) {
    core().openTab("home");
    return;
  }
  if (route.tab === "account") {
    openAccountWithTab(route.subTab || "portfolio", route.adminTab || "");
    return;
  }
  if (route.tab === "jobs") {
    openJobsWithTab(route.jobsTab || "afaq", "all");
    return;
  }
  if (route.tab === "agencies") {
    const oType = route.officeType || "agency";
    s.activeDirectoryType = oType === "center" ? "centers" : oType;
    s.selectedOfficeId = route.officeId || null;
    core().openTab("agencies");
    renderAgenciesTab();
    return;
  }
  if (route.tab === "requests") {
    core().openTab("requests");
    renderRequestsTab();
    return;
  }
  if (route.tab === "chat") {
    core().openTab("chat");
    renderChatTab();
    return;
  }
  core().openTab("home");
  renderHomeTab();
}

function openHomePostModal(defaultType = "advice") {
  const { t } = core();
  s.editingCourseId = null;
  s.editingCourseMeta = null;
  document.getElementById("homePostModalTitle").textContent = t("addHomePostBtn");
  document.getElementById("btnSubmitHomePost").textContent = t("publishJob");
  document.getElementById("homePostForm").reset();
  document.getElementById("inpHomeType").disabled = false;
  document.getElementById("inpHomeType").value = defaultType;
  document.getElementById("inpHomeProviderType").value = "afaq";
  document.getElementById("inpHomeStart").value = "2027-01-15";
  document.getElementById("homeCourseExtra").classList.toggle("hidden", defaultType !== "course");
  updateAdminCourseProviderFields();
  document.getElementById("homePostModal").classList.remove("hidden");
}

async function deleteHomePost(id) {
  const { t } = core();
  const ok = await core().showConfirm({ title: t("deleteBtn"), bodyHtml: t("confirmDeleteJob") });
  if (!ok) return;
  await deleteDoc(doc(db, "home_posts", id));
  core().showToast(t("deletedSuccess"));
  await loadAllData();
}

function getHomeCtx() {
  return {
    core, s, isSuperAdmin, isTrainerOrCenter, canPostOfficeAd,
    getEffectiveCourses, getFeaturedItems, getAllOfficesByType,
    getOfficeRatingStats, getOfficeReviews, sortOfficesByRating, getTopRatedEntities,
    submitOfficeReview, deleteOfficeReview,
    formatWhatsAppUrl, SEED_ADVICE, openAccountWithTab, openJobsWithTab,
    openManpowerModal, openHomePostModal, openTrainerCourseModal,
    openCourseBookingModal, openAdminEditCourseModal, handleAdminCancelCourse,
    deleteHomePost, startDirectChat, renderOfficePostsList, openPostJobModal
  };
}

function renderHomeTab() { renderHomeTilesView(getHomeCtx()); }
function renderAgenciesTab() { renderTileDirectoryView(getHomeCtx()); }

function openManpowerModal() {
  const { state, t } = core();
  document.getElementById("manpowerModalTitle").textContent = t("requestManpowerTitle");
  document.getElementById("manpowerModalDesc").textContent = t("requestManpowerDesc");
  document.getElementById("lblReqComp").textContent = t("reqCompanyName");
  document.getElementById("lblReqSpec").textContent = t("reqNeededSpec");
  document.getElementById("lblReqCount").textContent = t("reqCount");
  document.getElementById("lblReqPhone").textContent = t("phoneLabel");
  document.getElementById("lblReqDetails").textContent = t("reqDetails");
  document.getElementById("btnSubmitManpower").textContent = t("sendManpowerReq");
  document.getElementById("manpowerForm").reset();
  document.getElementById("inpReqComp").value = state.userData?.name || "";
  document.getElementById("inpReqPhone").value = state.userData?.portfolio?.phone || "";
  document.getElementById("manpowerModal").classList.remove("hidden");
}

async function handleManpowerSubmit(e) {
  e.preventDefault();
  const { state, t, showToast, sendNotification } = core();
  const btn = document.getElementById("btnSubmitManpower");
  btn.disabled = true;
  try {
    const comp = document.getElementById("inpReqComp").value.trim();
    const spec = document.getElementById("inpReqSpec").value.trim();
    const count = Number(document.getElementById("inpReqCount").value || 1);
    await addDoc(collection(db, "agency_requests"), {
      requestType: "manpower", userId: state.user.uid, userEmail: state.user.email,
      companyName: comp, neededSpec: spec, count,
      phone: document.getElementById("inpReqPhone").value.trim(),
      details: document.getElementById("inpReqDetails").value.trim(),
      status: "pending", createdAt: serverTimestamp(), createdAtMs: Date.now()
    });
    sendNotification({
      userId: "ADMIN", type: "manpower_request",
      titleAr: "طلب عمالة جديد من شركة / مكتب", titleEn: "New Manpower Request",
      bodyAr: `${comp} تطلب (${count}) ${spec}`, bodyEn: `${comp} requested (${count}) ${spec}`
    });
    document.getElementById("manpowerModal").classList.add("hidden");
    showToast(t("manpowerReqSent"));
    await loadAllData();
  } catch (err) { showToast(err.message); } finally { btn.disabled = false; }
}

function openAdminEditCourseModal(course, approveOnSave = false) {
  const { t, getLocalizedText } = core();
  s.editingCourseId = course.id;
  s.editingCourseMeta = { trainerId: course.trainerId || "", trainerEmail: course.trainerEmail || "", approveOnSave };
  document.getElementById("homePostModalTitle").textContent = approveOnSave ? "مراجعة وتعديل الكورس قبل النشر باسم آفاق" : t("editExtendCourseBtn");
  document.getElementById("btnSubmitHomePost").textContent = approveOnSave ? "اعتماد ونشر الكورس باسم آفاق ✓" : t("saveBtn");
  document.getElementById("inpHomeType").value = "course";
  document.getElementById("inpHomeType").disabled = true;
  document.getElementById("homeCourseExtra").classList.remove("hidden");

  const pType = course.providerType || (course.providerName && !course.providerName.includes("آفاق") ? "trainer" : "afaq");
  document.getElementById("inpHomeProviderType").value = pType;
  document.getElementById("inpHomeTrainerTitle").value = course.trainerTitle || "المدرب";
  document.getElementById("inpHomeProvider").value = pType === "afaq" ? "" : (course.providerName || "");
  updateAdminCourseProviderFields();

  document.getElementById("inpHomeTitle").value = getLocalizedText(course.title);
  document.getElementById("inpHomeStart").value = course.startDate || "2027-01-15";
  document.getElementById("inpHomePrice").value = course.priceEGP || 0;
  document.getElementById("inpHomeMarketPrice").value = course.marketPriceEGP || "";
  document.getElementById("inpHomeDuration").value = getLocalizedText(course.duration);
  document.getElementById("inpHomeBody").value = getLocalizedText(course.body);
  document.getElementById("homePostModal").classList.remove("hidden");
}

async function handleAdminCancelCourse(course) {
  const { t, getLocalizedText, showToast, sendNotification } = core();
  try {
    if (course.isSeed) {
      await setDoc(doc(db, "home_posts", course.id), {
        type: "course", cancelled: true, approvalStatus: "approved",
        title: course.title, body: course.body, startDate: course.startDate,
        priceEGP: course.priceEGP, duration: course.duration,
        providerType: course.providerType || "afaq",
        providerName: course.providerName || "منصة آفاق | Afaq", createdAtMs: course.createdAtMs || Date.now()
      });
    } else {
      await updateDoc(doc(db, "home_posts", course.id), { cancelled: true });
    }

    const snap = await getDocs(query(collection(db, "wallet_requests"), where("courseId", "==", course.id)));
    const titleAr = course.title?.ar || getLocalizedText(course.title, "ar");
    const titleEn = course.title?.en || getLocalizedText(course.title, "en");

    for (const d of snap.docs) {
      const b = d.data();
      if (b.requestType !== "course_booking" || b.status === "cancelled" || b.status === "rejected") continue;
      const amt = Number(b.amountEGP || 0);
      if (b.paidFromWallet && b.status === "approved" && amt > 0) {
        const uSnap = await getDoc(doc(db, "users", b.userId));
        if (uSnap.exists()) {
          await updateDoc(doc(db, "users", b.userId), { balanceEGP: Number(uSnap.data().balanceEGP || 0) + amt });
        }
        await updateDoc(doc(db, "wallet_requests", d.id), { status: "cancelled", cancelledByAdmin: true, refundedEGP: amt });
        sendNotification({
          userId: b.userId, type: "course_cancelled_admin",
          titleAr: "إلغاء كورس ورد المبلغ كاملاً لمحفظتك", titleEn: "Course Cancelled — Full Refund Issued",
          bodyAr: `تم إلغاء كورس (${titleAr}) من الإدارة، وتم رد المبلغ كاملاً (${amt} ج.م) لمحفظتك.`,
          bodyEn: `Course (${titleEn}) was cancelled by admin. Full refund (${amt} EGP) returned to your wallet.`
        });
      } else {
        await updateDoc(doc(db, "wallet_requests", d.id), { status: "cancelled", cancelledByAdmin: true });
        sendNotification({
          userId: b.userId, type: "course_cancelled_admin",
          titleAr: "إشعار بإلغاء كورس", titleEn: "Course Cancellation Notice",
          bodyAr: `تم إلغاء كورس (${titleAr}) الذي قمت بتسجيل حجز فيه.`,
          bodyEn: `Course (${titleEn}) that you reserved has been cancelled.`
        });
      }
    }

    showToast(t("courseCancelledRefunded"));
    await loadAllData();
  } catch (err) { showToast(err.message); }
}

function openCourseBookingModal(course) {
  const { state, t, escapeHtml, getLocalizedText, showToast, sendNotification } = core();
  const title = getLocalizedText(course.title);
  const price = Number(course.priceEGP || 0);
  const bal = Number(state.userData?.balanceEGP || 0);
  const canPayNow = bal >= price;
  const fee15 = Math.round(price * 0.15);
  const provLine = formatCourseProviderLine(course);

  document.getElementById("courseBookingTitle").textContent = t("bookCourseModalTitle");
  document.getElementById("courseBookingBody").innerHTML = `
    <div style="background:#F8FAFC;border:1px solid var(--border);border-radius:12px;padding:14px;margin-bottom:14px">
      <div style="font-size:16px;font-weight:800;color:var(--navy);margin-bottom:6px">${escapeHtml(title)}</div>
      <div class="muted-xs">📅 ${t("courseStarts")} <b>${escapeHtml(course.startDate || "2027-01-15")}</b></div>
      <div class="muted-xs" style="margin-top:4px;font-weight:800;color:var(--navy)">👨‍🏫 ${escapeHtml(provLine)}</div>
      <div class="muted-xs" style="margin-top:5px">💰 ${t("afaqPriceLabel")} <b>${price} ${t("egp")}</b> • ${t("walletBalance")}: <b>${bal} ${t("egp")}</b></div>
      <div class="note-box" style="margin-top:10px">
        • يمكنك إلغاء الحجز حتى قبل موعد بدء الكورس بيوم كامل.<br/>
        • الحجز غير المؤكد يُلغى بدون خصم، والحجز المؤكد والمدفوع يُخصم منه 15% (${fee15} ${t("egp")}) ويُعاد الباقي للمحفظة.<br/>
        • إذا ألغت الإدارة الكورس يعود المبلغ كاملاً (100%) لمحفظتك فوراً.
      </div>
    </div>
    <div class="actions-row" style="margin-top:0">
      ${canPayNow ? `<button id="btnBookPayNow" class="btn-primary full-width">${t("bookPayWalletBtn")}</button>` : ""}
      <button id="btnBookUnconfirmed" class="${canPayNow ? "btn-outline" : "btn-primary"} full-width">${t("bookPendingBtn")}</button>
    </div>
  `;
  document.getElementById("courseBookingModal").classList.remove("hidden");

  const doBooking = async (payNow) => {
    try {
      if (payNow) {
        const newBal = bal - price;
        await updateDoc(doc(db, "users", state.user.uid), { balanceEGP: newBal });
        state.userData.balanceEGP = newBal;
      }
      await addDoc(collection(db, "wallet_requests"), {
        requestType: "course_booking", userId: state.user.uid, userEmail: state.user.email,
        userName: state.userData?.name || "", courseId: course.id, courseTitle: title,
        courseStartDate: course.startDate || "2027-01-15", amountEGP: price, paidFromWallet: payNow,
        status: payNow ? "approved" : "pending", createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      sendNotification({
        userId: state.user.uid, type: "course_booked",
        titleAr: payNow ? "تم تأكيد حجز الكورس ✓" : "تم تسجيل طلب حجز كورس",
        titleEn: payNow ? "Course Booking Confirmed ✓" : "Course Reservation Logged",
        bodyAr: `${title} — يبدأ في ${course.startDate || "2027-01-15"}`,
        bodyEn: `${title} — Starts ${course.startDate || "2027-01-15"}`
      });
      sendNotification({
        userId: "ADMIN", type: "course_booked",
        titleAr: "حجز كورس جديد", titleEn: "New Course Booking",
        bodyAr: `${state.userData?.name || state.user.email} حجز كورس (${title}) — ${payNow ? "مدفوع" : "غير مؤكد"}`,
        bodyEn: `${state.userData?.name || state.user.email} booked (${title}) — ${payNow ? "Paid" : "Pending"}`
      });
      document.getElementById("courseBookingModal").classList.add("hidden");
      showToast(payNow ? t("bookedPaidSuccess") : t("bookedPendingSuccess"));
      core().refreshAccountUI();
      await loadAllData();
    } catch (err) { showToast(err.message); }
  };

  document.getElementById("btnBookPayNow")?.addEventListener("click", () => doBooking(true));
  document.getElementById("btnBookUnconfirmed")?.addEventListener("click", () => doBooking(false));
}

async function handleHomePostSubmit(e) {
  e.preventDefault();
  const { t, createBilingualText, showToast, sendNotification } = core();
  const btn = document.getElementById("btnSubmitHomePost");
  btn.disabled = true;
  btn.textContent = t("translatingSaving");
  try {
    const type = document.getElementById("inpHomeType").value;
    const [titleBi, bodyBi, durBi] = await Promise.all([
      createBilingualText(document.getElementById("inpHomeTitle").value),
      createBilingualText(document.getElementById("inpHomeBody").value),
      createBilingualText(document.getElementById("inpHomeDuration").value)
    ]);
    const payload = {
      type, title: titleBi, body: bodyBi, cancelled: false, approvalStatus: "approved",
      publishedBy: "آفاق | Afaq", createdAt: serverTimestamp(), createdAtMs: Date.now()
    };
    if (type === "course") {
      const pType = document.getElementById("inpHomeProviderType").value || "afaq";
      const rawProv = document.getElementById("inpHomeProvider").value.trim();
      const trTitle = document.getElementById("inpHomeTrainerTitle").value || "المدرب";
      payload.providerType = pType;
      payload.trainerTitle = pType === "trainer" ? trTitle : "";
      payload.providerName = pType === "afaq" ? "منصة آفاق | Afaq" : (rawProv || "منصة آفاق | Afaq");
      payload.providerDisplay = "";
      payload.startDate = document.getElementById("inpHomeStart").value || "2027-01-15";
      payload.priceEGP = Number(document.getElementById("inpHomePrice").value || 0);
      const mp = Number(document.getElementById("inpHomeMarketPrice").value || 0);
      if (mp > 0) payload.marketPriceEGP = mp;
      payload.duration = durBi;
    }
    if (s.editingCourseId) {
      await setDoc(doc(db, "home_posts", s.editingCourseId), payload, { merge: true });
      if (s.editingCourseMeta?.approveOnSave && s.editingCourseMeta?.trainerId) {
        sendNotification({
          userId: s.editingCourseMeta.trainerId, type: "trainer_course_approved",
          titleAr: "تمت الموافقة على نشر كورسك باسم آفاق ✓", titleEn: "Your Course Was Approved ✓",
          bodyAr: `تم اعتماد ونشر كورس (${titleBi.ar}) باسم منصة آفاق.`,
          bodyEn: `Course (${titleBi.en}) is now live under Afaq.`
        });
      }
      s.editingCourseId = null;
      s.editingCourseMeta = null;
    } else {
      await addDoc(collection(db, "home_posts"), payload);
    }
    document.getElementById("inpHomeType").disabled = false;
    document.getElementById("homePostModal").classList.add("hidden");
    showToast(t("jobPublished"));
    await loadAllData();
  } catch (err) { showToast(err.message); }
  finally { btn.disabled = false; btn.textContent = t("publishJob"); }
}

function openTrainerCourseModal() {
  const { state, t } = core();
  document.getElementById("trainerCourseModalTitle").textContent = t("trainerCourseModalTitle");
  document.getElementById("trainerCourseNoteBox").textContent = t("trainerCourseNote");
  document.getElementById("lblTrTitle").textContent = t("courseTitleLabel");
  document.getElementById("lblTrStart").textContent = t("courseStartLabel");
  document.getElementById("lblTrPrice").textContent = t("coursePriceLabel");
  document.getElementById("lblTrDur").textContent = t("courseDurationLabel");
  document.getElementById("lblTrDetails").textContent = t("courseDetailsLabel");
  document.getElementById("btnSubmitTrainerCourse").textContent = t("sendBtn");
  document.getElementById("trainerCourseForm").reset();

  const defaultType = state.userData?.role === "center" ? "center" : "trainer";
  document.getElementById("inpTrType").value = defaultType;
  document.getElementById("inpTrTitlePrefix").value = "المدرب";
  document.getElementById("inpTrProvider").value = core().getLocalizedText(state.userData?.companyName) || state.userData?.name || "";
  updateTrainerCreditPreview();
  document.getElementById("trainerCourseModal").classList.remove("hidden");
}

async function handleTrainerCourseSubmit(e) {
  e.preventDefault();
  const { state, t, createBilingualText, showToast, sendNotification } = core();
  const btn = document.getElementById("btnSubmitTrainerCourse");
  btn.disabled = true;
  btn.textContent = t("translatingSaving");
  try {
    const providerType = document.getElementById("inpTrType").value || "trainer";
    const trainerTitle = providerType === "trainer" ? (document.getElementById("inpTrTitlePrefix").value || "المدرب") : "";
    const providerName = document.getElementById("inpTrProvider").value.trim();

    const [titleBi, durBi, bodyBi] = await Promise.all([
      createBilingualText(document.getElementById("inpTrTitle").value),
      createBilingualText(document.getElementById("inpTrDur").value),
      createBilingualText(document.getElementById("inpTrDetails").value)
    ]);
    await addDoc(collection(db, "home_posts"), {
      type: "course", approvalStatus: "pending", cancelled: false,
      trainerId: state.user.uid, trainerEmail: state.user.email,
      providerType, trainerTitle, providerName, providerDisplay: "",
      title: titleBi, startDate: document.getElementById("inpTrStart").value || "2027-01-25",
      priceEGP: Number(document.getElementById("inpTrPrice").value || 0), duration: durBi, body: bodyBi,
      createdAt: serverTimestamp(), createdAtMs: Date.now()
    });
    const creditPreview = providerType === "center"
      ? `بالتعاون مع ${providerName}`
      : `${trainerTitle} ${providerName}`;
    sendNotification({
      userId: "ADMIN", type: "trainer_course_pending",
      titleAr: "كورس جديد مرسل للمراجعة", titleEn: "New Course Pending Review",
      bodyAr: `(${creditPreview}) أرسل كورس (${titleBi.ar}) للمراجعة قبل النشر باسم آفاق.`,
      bodyEn: `(${creditPreview}) submitted (${titleBi.en}) for review.`
    });
    document.getElementById("trainerCourseModal").classList.add("hidden");
    showToast(t("trainerCourseSent"));
    await loadAllData();
  } catch (err) { showToast(err.message); }
  finally { btn.disabled = false; btn.textContent = t("sendBtn"); }
}

function renderOfficePostsList(container, posts, emptyMsg) {
  const { state, t, escapeHtml, getLocalizedText } = core();
  const relTime = core().formatRelativeTime || (() => "");
  const sorted = sortWithFeaturedFirst(posts);
  if (!sorted.length) {
    if (emptyMsg) container.innerHTML = `<div class="card empty-state"><p>${emptyMsg}</p></div>`;
    return;
  }
  container.innerHTML = sorted.map((post) => {
    const applied = s.appliedJobIds.has(post.id);
    const isMine = isSuperAdmin() || post.posterId === state.user?.uid;
    const featured = isFeaturedActive(post);
    const timeStr = post.createdAtMs ? relTime(post.createdAtMs, state.lang) : "";
    return `
      <div class="job-card" style="${featured ? "border-color:#F59E0B;background:#FFFDF7" : ""}">
        <div class="job-card-head">
          <div>
            ${featured ? `<span class="featured-ribbon" style="margin-bottom:5px">⭐ إعلان مميز</span>` : ""}
            <div class="job-title">${escapeHtml(getLocalizedText(post.title))}</div>
            <div class="job-company">${escapeHtml(getLocalizedText(post.agencyName))} ${post.agencyVerified ? `<span class="blue-check">✓</span>` : ""}</div>
          </div>
          ${timeStr ? `<span class="post-time-badge">🕒 ${escapeHtml(timeStr)}</span>` : ""}
        </div>
        <div class="job-tags">
          <span class="job-tag">${escapeHtml(t(post.specialty || "specOther"))}</span>
          <span class="job-tag">📍 ${escapeHtml(getLocalizedText(post.country))}</span>
          <span class="job-tag salary">💰 ${escapeHtml(getLocalizedText(post.salary))}</span>
        </div>
        <div class="job-desc">${escapeHtml(getLocalizedText(post.requirements))}</div>
        <div class="actions-row">
          ${applied ? `<span class="verified-pill">${t("appliedBadge")}</span>` : `<button class="btn-primary btn-sm btn-apply-office" data-id="${post.id}">${t("applyNow")}</button>`}
          ${post.posterId ? `<button class="btn-contact btn-chat btn-chat-poster" data-uid="${post.posterId}" data-name="${escapeHtml(getLocalizedText(post.agencyName))}">💬 ${t("contactChat")}</button>` : ""}
          ${post.agencyId && !s.selectedOfficeId ? `<button class="btn-outline btn-sm btn-go-office" data-oid="${post.agencyId}" data-otype="${post.officeType || "agency"}">${t("openOfficePage")}</button>` : ""}
          ${isMine && !featured ? `<button class="btn-gold btn-sm btn-feat-office" data-id="${post.id}" data-title="${escapeHtml(getLocalizedText(post.title))}">⭐ تمييز</button>` : ""}
          ${isMine ? `<button class="btn-danger-outline btn-del-office-post" data-id="${post.id}">${t("deleteBtn")}</button>` : ""}
        </div>
      </div>
    `;
  }).join("");

  container.querySelectorAll(".btn-apply-office").forEach((btn) =>
    btn.addEventListener("click", () => handleApply(btn.dataset.id, "agency", btn))
  );
  container.querySelectorAll(".btn-chat-poster").forEach((btn) =>
    btn.addEventListener("click", () => startDirectChat(btn.dataset.uid, btn.dataset.name))
  );
  container.querySelectorAll(".btn-go-office").forEach((btn) =>
    btn.addEventListener("click", () => {
      s.activeDirectoryType = btn.dataset.otype || "agency";
      s.selectedOfficeId = btn.dataset.oid;
      core().openTab("agencies");
      renderAgenciesTab();
    })
  );
  container.querySelectorAll(".btn-feat-office").forEach((btn) =>
    btn.addEventListener("click", () => handleFeatureExistingPost("agency_posts", btn.dataset.id, btn.dataset.title))
  );
  container.querySelectorAll(".btn-del-office-post").forEach((btn) =>
    btn.addEventListener("click", async () => {
      const ok = await core().showConfirm({ title: t("deleteBtn"), bodyHtml: t("confirmDeleteJob") });
      if (!ok) return;
      await deleteDoc(doc(db, "agency_posts", btn.dataset.id));
      core().showToast(t("deletedSuccess"));
      await loadAllData();
    })
  );
}

function getJobsDatasetForSubTab(subTab) {
  if (subTab === "afaq") return [...s.jobs.filter((j) => j.category === "afaq"), ...SEED_AFAQ_JOBS];
  if (subTab === "companies") return s.agencyPosts.filter((p) => p.officeType === "company");
  if (subTab === "agency") return [...s.agencyPosts.filter((p) => (p.officeType || "agency") === "agency"), ...SEED_AGENCY_POSTS];
  if (subTab === "seekers") return [...s.jobs.filter((j) => j.category === "seeker"), ...SEED_SEEKERS];
  return [];
}

function renderJobsTab() {
  const tab = document.getElementById("tab-jobs");
  if (!tab) return;

  const { state, t, escapeHtml } = core();
  const isAr = state.lang === "ar";
  const showAts = isSuperAdmin() || canPostOfficeAd();
  if (s.jobsSubTab === "ats" && !showAts) s.jobsSubTab = "afaq";
  const prevQ = document.getElementById("jobSearchInput")?.value || "";

  tab.innerHTML = `
    <div class="jobs-toolbar">
      <h2 style="font-size:17px;color:var(--navy)">${t("jobsTitle")}</h2>
      <div class="actions-row" style="margin-top:0">
        ${isSuperAdmin() ? `<button id="btnPostAfaqJob" class="btn-gold btn-sm">${t("postAfaqJobBtn")}</button>` : ""}
        ${(canPostOfficeAd("company") || canPostOfficeAd("agency")) ? `<button id="btnPostCompanyOrAgency" class="btn-gold btn-sm">${t("postOfficeAdBtn")}</button>` : ""}
        <button id="btnPostSeeker" class="btn-primary btn-sm">${t("postSeekerBtn")}</button>
      </div>
    </div>

    <div class="sub-tabs">
      <button class="sub-tab-btn ${s.jobsSubTab === "afaq" ? "active" : ""}" data-jtab="afaq">${t("subTabAfaqJobs")}</button>
      <button class="sub-tab-btn ${s.jobsSubTab === "companies" ? "active" : ""}" data-jtab="companies">${isAr ? "وظائف الشركات" : "Company Jobs"}</button>
      <button class="sub-tab-btn ${s.jobsSubTab === "agency" ? "active" : ""}" data-jtab="agency">${isAr ? "مكاتب إلحاق العمالة" : "Agency Jobs"}</button>
      <button class="sub-tab-btn ${s.jobsSubTab === "seekers" ? "active" : ""}" data-jtab="seekers">${t("subTabSeekers")}</button>
      ${showAts ? `<button class="sub-tab-btn ${s.jobsSubTab === "ats" ? "active" : ""}" data-jtab="ats">ATS</button>` : ""}
    </div>

    ${s.jobsSubTab !== "ats" ? `
      <div class="view-mode-switch">
        <button class="view-mode-btn ${s.jobsViewMode === "all" ? "active" : ""}" data-vmode="all">📋 ${isAr ? "الأحدث (عرض الكل)" : "Newest (All)"}</button>
        <button class="view-mode-btn ${s.jobsViewMode === "specs" ? "active" : ""}" data-vmode="specs">🗂️ ${isAr ? "التصفح حسب التخصص" : "Browse by Specialty"}</button>
      </div>
      <div class="search-box">
        <input type="text" id="jobSearchInput" list="professionsCatalogList" placeholder="${t("searchJobsPlaceholder")}" value="${escapeHtml(prevQ)}" />
      </div>
    ` : ""}

    <div id="jobsListArea"></div>
  `;

  tab.querySelectorAll("[data-jtab]").forEach((btn) =>
    btn.addEventListener("click", () => { s.jobsSubTab = btn.dataset.jtab; s.selectedJobSpec = null; renderJobsTab(); })
  );
  tab.querySelectorAll("[data-vmode]").forEach((btn) =>
    btn.addEventListener("click", () => { s.jobsViewMode = btn.dataset.vmode; s.selectedJobSpec = null; renderJobsTab(); })
  );
  document.getElementById("btnPostAfaqJob")?.addEventListener("click", () => openPostJobModal("afaq"));
  document.getElementById("btnPostCompanyOrAgency")?.addEventListener("click", () => {
    openPostJobModal("office", state.userData?.role === "company" ? "company" : "agency");
  });
  document.getElementById("btnPostSeeker")?.addEventListener("click", () => {
    if (!state.user) {
      core().showToast(t("loginRequired"));
      document.getElementById("authModal")?.classList.remove("hidden");
      return;
    }
    openPostJobModal("seeker");
  });

  const searchInp = document.getElementById("jobSearchInput");
  searchInp?.addEventListener("input", () => renderJobsListContent(searchInp.value));
  renderJobsListContent(prevQ);
}

function renderJobsListContent(searchQ = "") {
  const listEl = document.getElementById("jobsListArea");
  if (!listEl) return;

  const { state, t, escapeHtml, getLocalizedText } = core();
  const relTime = core().formatRelativeTime || (() => "");
  const isAr = state.lang === "ar";
  const q = (searchQ || "").trim().toLowerCase();

  if (s.jobsSubTab === "ats") {
    const combined = [
      ...s.jobs.filter((j) => j.category === "afaq" && (isSuperAdmin() || j.posterId === state.user?.uid)),
      ...s.agencyPosts.filter((p) => isSuperAdmin() || p.posterId === state.user?.uid)
    ].sort((a, b) => (Number(b.createdAtMs) || 0) - (Number(a.createdAtMs) || 0));
    if (!combined.length) { listEl.innerHTML = `<div class="card empty-state"><p>${t("noJobsYet")}</p></div>`; return; }
    listEl.innerHTML = combined.map((item) => `
      <div class="job-card">
        <div class="job-title">${escapeHtml(getLocalizedText(item.title))}</div>
        <div class="job-tags"><span class="job-tag">${escapeHtml(t(item.specialty || "specOther"))}</span><span class="job-tag">📍 ${escapeHtml(getLocalizedText(item.country))}</span></div>
        <div class="actions-row"><button class="btn-primary btn-sm btn-open-ats" data-id="${item.id}">${t("viewApplicants")}</button></div>
      </div>
    `).join("");
    listEl.querySelectorAll(".btn-open-ats").forEach((btn) =>
      btn.addEventListener("click", () => { const found = combined.find((x) => x.id === btn.dataset.id); if (found) openAtsModal(found); })
    );
    return;
  }

  const dataset = getJobsDatasetForSubTab(s.jobsSubTab);

  if (s.jobsViewMode === "specs" && !s.selectedJobSpec && !q) {
    listEl.innerHTML = `
      <div class="spec-cards-grid">
        ${SPECIALTY_KEYS.map((k) => {
          const count = dataset.filter((item) => item.specialty === k).length;
          return `<button class="spec-card-btn" data-speckey="${k}"><span class="spec-card-title">${escapeHtml(t(k))}</span><span class="spec-card-count">${count} ${isAr ? "إعلان" : "items"}</span></button>`;
        }).join("")}
      </div>
    `;
    listEl.querySelectorAll(".spec-card-btn").forEach((btn) =>
      btn.addEventListener("click", () => { s.selectedJobSpec = btn.dataset.speckey; renderJobsListContent(searchQ); })
    );
    return;
  }

  const specHeaderHtml = s.selectedJobSpec ? `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;background:#EFF6FF;border:1px solid #BFDBFE;padding:9px 12px;border-radius:10px">
      <strong style="font-size:13px;color:var(--navy)">🗂️ ${escapeHtml(t(s.selectedJobSpec))}</strong>
      <button id="btnBackToSpecs" class="btn-outline btn-sm">${isAr ? "← كل التخصصات" : "← All Sectors"}</button>
    </div>
  ` : "";

  const filtered = sortWithFeaturedFirst(
    dataset.filter((item) => {
      if (s.selectedJobSpec && item.specialty !== s.selectedJobSpec) return false;
      const pf = item.portfolio || {};
      return [
        item.title?.ar, item.title?.en, item.agencyName?.ar, item.agencyName?.en,
        pf.fullName?.ar, pf.fullName?.en, pf.education?.ar, pf.education?.en,
        item.country?.ar, item.country?.en, pf.skills?.ar, pf.skills?.en,
        item.requirements?.ar, item.requirements?.en, t(item.specialty || "specOther")
      ].filter(Boolean).join(" ").toLowerCase().includes(q);
    })
  );

  if (s.jobsSubTab === "companies" || s.jobsSubTab === "agency") {
    listEl.innerHTML = `${specHeaderHtml}<div id="officeJobsCardsBox"></div>`;
    document.getElementById("btnBackToSpecs")?.addEventListener("click", () => { s.selectedJobSpec = null; renderJobsListContent(searchQ); });
    renderOfficePostsList(document.getElementById("officeJobsCardsBox"), filtered, t("noJobsYet"));
    return;
  }

  if (s.jobsSubTab === "afaq") {
    if (!filtered.length) {
      listEl.innerHTML = `${specHeaderHtml}<div class="card empty-state"><p>${t("noJobsYet")}</p></div>`;
      document.getElementById("btnBackToSpecs")?.addEventListener("click", () => { s.selectedJobSpec = null; renderJobsListContent(searchQ); });
      return;
    }
    listEl.innerHTML = `${specHeaderHtml}` + filtered.map((job) => {
      const applied = s.appliedJobIds.has(job.id);
      const featured = isFeaturedActive(job);
      const timeStr = job.createdAtMs ? relTime(job.createdAtMs, state.lang) : "";
      return `
        <div class="job-card" style="${featured ? "border-color:#F59E0B;background:#FFFDF7" : ""}">
          <div class="job-card-head">
            <div>
              ${featured ? `<span class="featured-ribbon" style="margin-bottom:5px">⭐ إعلان مميز</span>` : ""}
              <div class="job-title">${escapeHtml(getLocalizedText(job.title))}</div>
              <div class="job-company">${escapeHtml(getLocalizedText(job.posterName))} <span class="blue-check">✓</span></div>
            </div>
            ${timeStr ? `<span class="post-time-badge">🕒 ${escapeHtml(timeStr)}</span>` : ""}
          </div>
          <div class="job-tags">
            <span class="job-tag afaq-badge">آفاق | Afaq</span>
            <span class="job-tag">${escapeHtml(t(job.specialty || "specOther"))}</span>
            <span class="job-tag">📍 ${escapeHtml(getLocalizedText(job.country))}</span>
            <span class="job-tag salary">💰 ${escapeHtml(getLocalizedText(job.salary))}</span>
          </div>
          <div class="job-desc">${escapeHtml(getLocalizedText(job.requirements))}</div>
          <div class="actions-row">
            ${applied ? `<span class="verified-pill">${t("appliedBadge")}</span>` : `<button class="btn-primary btn-sm btn-apply-afaq" data-id="${job.id}">${t("applyNow")}</button>`}
            ${isSuperAdmin() && !job.isSeed && !featured ? `<button class="btn-gold btn-sm btn-feat-job" data-id="${job.id}" data-title="${escapeHtml(getLocalizedText(job.title))}">⭐ تمييز</button>` : ""}
            ${isSuperAdmin() && !job.isSeed ? `<button class="btn-danger-outline btn-del-job" data-id="${job.id}">${t("deleteBtn")}</button>` : ""}
          </div>
        </div>
      `;
    }).join("");

    document.getElementById("btnBackToSpecs")?.addEventListener("click", () => { s.selectedJobSpec = null; renderJobsListContent(searchQ); });
    listEl.querySelectorAll(".btn-apply-afaq").forEach((btn) => btn.addEventListener("click", () => handleApply(btn.dataset.id, "afaq", btn)));
    listEl.querySelectorAll(".btn-feat-job").forEach((btn) => btn.addEventListener("click", () => handleFeatureExistingPost("jobs", btn.dataset.id, btn.dataset.title)));
    listEl.querySelectorAll(".btn-del-job").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const ok = await core().showConfirm({ title: t("deleteBtn"), bodyHtml: t("confirmDeleteJob") });
        if (!ok) return;
        await deleteDoc(doc(db, "jobs", btn.dataset.id));
        core().showToast(t("deletedSuccess"));
        await loadAllData();
      })
    );
    return;
  }

  if (!filtered.length) {
    listEl.innerHTML = `${specHeaderHtml}<div class="card empty-state"><p>${t("noJobsYet")}</p></div>`;
    document.getElementById("btnBackToSpecs")?.addEventListener("click", () => { s.selectedJobSpec = null; renderJobsListContent(searchQ); });
    return;
  }

  listEl.innerHTML = `${specHeaderHtml}` + filtered.map((sk, idx) => {
    const pf = sk.portfolio || {};
    const name = escapeHtml(getLocalizedText(pf.fullName) || getLocalizedText(sk.posterName));
    const phone = sk.phone || pf.phone || "";
    const email = sk.email || pf.email || "";
    const prefs = sk.contactPrefs || { whatsapp: true, gmail: Boolean(email), phone: true, chat: true };
    const isMine = isSuperAdmin() || (!sk.isSeed && sk.posterId === state.user?.uid);
    const featured = isFeaturedActive(sk);
    const timeStr = sk.createdAtMs ? relTime(sk.createdAtMs, state.lang) : "";

    return `
      <div class="job-card" style="${featured ? "border-color:#F59E0B;background:#FFFDF7" : ""}">
        <div class="job-card-head">
          <div>
            ${featured ? `<span class="featured-ribbon" style="margin-bottom:5px">⭐ إعلان مميز</span>` : ""}
            <div class="job-title">${escapeHtml(getLocalizedText(sk.title))}</div>
            <div class="job-company">👤 ${name}${pf.education ? ` • ${escapeHtml(getLocalizedText(pf.education))}` : ""}</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
            <button class="btn-outline btn-sm btn-view-sk-cv" data-idx="${idx}">${t("viewCVBtn")}</button>
            ${timeStr ? `<span class="post-time-badge">🕒 ${escapeHtml(timeStr)}</span>` : ""}
          </div>
        </div>
        <div class="job-tags">
          <span class="job-tag">${escapeHtml(t(sk.specialty || "specOther"))}</span>
          <span class="job-tag">📍 ${escapeHtml(getLocalizedText(sk.country))}</span>
          <span class="job-tag salary">⭐ ${escapeHtml(getLocalizedText(sk.salary))}</span>
        </div>
        <div class="job-desc">${escapeHtml(getLocalizedText(sk.requirements))}</div>
        <div class="contact-actions-bar">
          <button class="btn-contact btn-chat btn-start-chat" data-uid="${sk.posterId}" data-name="${name}">💬 ${t("contactChat")}</button>
          ${prefs.whatsapp && phone ? `<a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(phone, `مرحباً ${name} - بخصوص إعلانك على منصة آفاق`)}">🟢 ${t("contactWhatsApp")}</a>` : ""}
          ${prefs.gmail && email ? `<a class="btn-contact btn-mail" href="mailto:${escapeHtml(email)}">✉️ ${t("contactGmail")}</a>` : ""}
          ${prefs.phone && phone ? `<a class="btn-contact btn-call" href="tel:${escapeHtml(phone)}">📞 ${escapeHtml(phone)}</a>` : ""}
          ${isMine && !sk.isSeed && !featured ? `<button class="btn-gold btn-sm btn-feat-sk" data-id="${sk.id}" data-title="${escapeHtml(getLocalizedText(sk.title))}">⭐ تمييز</button>` : ""}
          ${isMine && !sk.isSeed ? `<button class="btn-danger-outline btn-del-seeker" data-id="${sk.id}">${t("deleteBtn")}</button>` : ""}
        </div>
      </div>
    `;
  }).join("");

  document.getElementById("btnBackToSpecs")?.addEventListener("click", () => { s.selectedJobSpec = null; renderJobsListContent(searchQ); });
  listEl.querySelectorAll(".btn-view-sk-cv").forEach((btn) =>
    btn.addEventListener("click", () => {
      const sk = filtered[Number(btn.dataset.idx)];
      if (sk?.portfolio) openSingleCVPreview(sk.portfolio, sk.email || "", sk.afaqCertificates || []);
    })
  );
  listEl.querySelectorAll(".btn-start-chat").forEach((btn) => btn.addEventListener("click", () => startDirectChat(btn.dataset.uid, btn.dataset.name)));
  listEl.querySelectorAll(".btn-feat-sk").forEach((btn) => btn.addEventListener("click", () => handleFeatureExistingPost("jobs", btn.dataset.id, btn.dataset.title)));
  listEl.querySelectorAll(".btn-del-seeker").forEach((btn) =>
    btn.addEventListener("click", async () => {
      const ok = await core().showConfirm({ title: t("deleteBtn"), bodyHtml: t("confirmDeleteJob") });
      if (!ok) return;
      await deleteDoc(doc(db, "jobs", btn.dataset.id));
      core().showToast(t("deletedSuccess"));
      await loadAllData();
    })
  );
}

function openPostJobModal(mode, defaultOfficeType = "") {
  const { t, state } = core();
  s.postModalMode = mode;
  const titleKey = mode === "afaq" ? "postAfaqJobBtn" : mode === "office" ? "postOfficeAdBtn" : "postSeekerBtn";
  document.getElementById("postJobModalTitle").textContent = t(titleKey);
  document.getElementById("lblJobRole").textContent = t("jobRoleLabel");
  document.getElementById("inpJobRole").placeholder = t("searchProfessionsPlaceholder");
  document.getElementById("lblJobSpec").textContent = t("specialtyLabel");
  document.getElementById("inpJobSpec").innerHTML = SPECIALTY_KEYS.map((k) => `<option value="${k}">${t(k)}</option>`).join("");
  document.getElementById("lblJobCountry").textContent = t("countryLabel");
  document.getElementById("lblJobSalary").textContent = mode === "seeker" ? t("experienceYears") : t("salaryLabel");
  document.getElementById("lblJobReqs").textContent = t("requirementsLabel");
  document.getElementById("btnSubmitJob").textContent = t("publishJob");

  document.getElementById("officeTypePostWrap").classList.toggle("hidden", !(mode === "office" && isSuperAdmin()));
  const fPrice = Number(s.transferSettings.featuredPriceEGP ?? 50);
  const fDays = Number(s.transferSettings.featuredDays ?? 7);
  document.getElementById("lblFeatureAdNow").textContent = isSuperAdmin()
    ? `⭐ نشر كإعلان مميز لمدة ${fDays} أيام (مجاني للإدارة)`
    : `⭐ نشر كإعلان مميز لمدة ${fDays} أيام (${fPrice} ${t("egp")} من المحفظة)`;

  document.getElementById("seekerContactOpts").classList.toggle("hidden", mode !== "seeker");
  document.getElementById("lblChatAlwaysOn").textContent = t("chatAlwaysOnNote");
  document.getElementById("lblShowWa").textContent = t("showWhatsAppOpt");
  document.getElementById("lblShowMail").textContent = t("showGmailOpt");
  document.getElementById("lblShowPhone").textContent = t("showPhoneOpt");

  document.getElementById("postJobForm").reset();
  if (defaultOfficeType) {
    const sel = document.getElementById("inpPostOfficeType");
    if (sel) sel.value = defaultOfficeType;
  }
  if (mode === "seeker" && state.userData?.portfolio) {
    const pf = state.userData.portfolio;
    document.getElementById("inpJobRole").value = core().getLocalizedText(pf.jobTitle);
    document.getElementById("inpJobSpec").value = pf.specialty || "specOther";
    document.getElementById("inpJobCountry").value = core().getLocalizedText(pf.city);
    document.getElementById("inpJobSalary").value = `${pf.experienceYears || 0} ${t("yearsExp")}`;
    document.getElementById("inpJobReqs").value = core().getLocalizedText(pf.bio);
  }
  document.getElementById("postJobModal").classList.remove("hidden");
}

async function handlePostJobSubmit(e) {
  e.preventDefault();
  const { state, t, createBilingualText, showToast } = core();
  const wantFeature = document.getElementById("chkFeatureAdNow")?.checked || false;
  const fPrice = Number(s.transferSettings.featuredPriceEGP ?? 50);
  const fDays = Number(s.transferSettings.featuredDays ?? 7);
  const bal = Number(state.userData?.balanceEGP || 0);

  if (wantFeature && !isSuperAdmin() && fPrice > 0 && bal < fPrice) {
    showToast(`رصيد محفظتك غير كافٍ للتمييز (${fPrice} ${t("egp")}). انشر عادياً أو اشحن المحفظة أولاً.`);
    return;
  }

  const btn = document.getElementById("btnSubmitJob");
  btn.disabled = true;
  btn.textContent = t("translatingSaving");

  try {
    const [titleBi, countryBi, salaryBi, reqsBi] = await Promise.all([
      createBilingualText(document.getElementById("inpJobRole").value),
      createBilingualText(document.getElementById("inpJobCountry").value),
      createBilingualText(document.getElementById("inpJobSalary").value),
      createBilingualText(document.getElementById("inpJobReqs").value)
    ]);
    const spec = document.getElementById("inpJobSpec").value;
    const featureFields = wantFeature
      ? { featured: true, featuredUntilMs: Date.now() + fDays * 24 * 60 * 60 * 1000 }
      : { featured: false, featuredUntilMs: 0 };

    if (wantFeature && !isSuperAdmin() && fPrice > 0) {
      const newBal = bal - fPrice;
      await updateDoc(doc(db, "users", state.user.uid), { balanceEGP: newBal });
      state.userData.balanceEGP = newBal;
      core().refreshAccountUI();
    }

    if (s.postModalMode === "office") {
      const oType = isSuperAdmin() ? document.getElementById("inpPostOfficeType").value : (state.userData?.role || "agency");
      await addDoc(collection(db, "agency_posts"), {
        officeType: oType, agencyId: state.user.uid, posterId: state.user.uid,
        agencyName: state.userData?.companyName || await createBilingualText(state.userData?.name || state.user.email),
        agencyVerified: isSuperAdmin() || Boolean(state.userData?.verified),
        specialty: spec, title: titleBi, country: countryBi, salary: salaryBi, requirements: reqsBi,
        ...featureFields, createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
    } else if (s.postModalMode === "afaq") {
      await addDoc(collection(db, "jobs"), {
        category: "afaq", posterId: state.user.uid,
        posterName: { ar: "منصة آفاق | Afaq", en: "Afaq Platform" }, posterVerified: true,
        specialty: spec, title: titleBi, country: countryBi, salary: salaryBi, requirements: reqsBi,
        ...featureFields, createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
    } else {
      const pf = state.userData?.portfolio || {
        fullName: await createBilingualText(state.userData?.name || state.user.email),
        jobTitle: titleBi, specialty: spec, experienceYears: 0, city: countryBi,
        phone: state.userData?.portfolio?.phone || "", passportStatus: "valid",
        bio: reqsBi, skills: { ar: "", en: "" }, experiences: [], certificates: []
      };
      await addDoc(collection(db, "jobs"), {
        category: "seeker", posterId: state.user.uid, posterName: pf.fullName,
        specialty: spec, title: titleBi, country: countryBi, salary: salaryBi, requirements: reqsBi,
        phone: pf.phone || "", email: state.user.email,
        contactPrefs: {
          chat: true,
          whatsapp: document.getElementById("chkShowWa").checked,
          gmail: document.getElementById("chkShowMail").checked,
          phone: document.getElementById("chkShowPhone").checked
        },
        portfolio: pf, afaqCertificates: state.userData?.afaqCertificates || [],
        ...featureFields, createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
    }

    document.getElementById("postJobModal").classList.add("hidden");
    showToast(t("jobPublished"));
    await loadAllData();
  } catch (err) { showToast(err.message); }
  finally { btn.disabled = false; btn.textContent = t("publishJob"); }
}

async function handleApply(itemId, source, btnEl) {
  const { state, t, showToast, sendNotification } = core();
  if (!state.user || !state.userData) {
    showToast(t("loginRequired"));
    document.getElementById("authModal")?.classList.remove("hidden");
    return;
  }
  const pf = state.userData.portfolio;
  if (!pf || !pf.jobTitle || !pf.phone) {
    showToast(t("completePortfolioFirst"));
    openAccountWithTab("portfolio");
    return;
  }
  const allTargets = source === "agency" ? [...s.agencyPosts, ...SEED_AGENCY_POSTS] : [...s.jobs, ...SEED_AFAQ_JOBS];
  const item = allTargets.find((x) => x.id === itemId);
  if (!item) return;

  btnEl.disabled = true;
  try {
    await setDoc(doc(db, "applications", `${itemId}_${state.user.uid}`), {
      jobId: itemId, source, jobTitle: item.title,
      companyName: item.agencyName || item.posterName || { ar: "منصة آفاق", en: "Afaq" },
      posterId: item.posterId || "afaq-admin", applicantId: state.user.uid, applicantEmail: state.user.email,
      portfolioSnapshot: pf, afaqCertificates: state.userData?.afaqCertificates || [],
      status: "new", agencyNote: "", createdAt: serverTimestamp(), createdAtMs: Date.now()
    });
    sendNotification({
      userId: source === "afaq" ? "ADMIN" : (item.posterId || "ADMIN"),
      type: "new_application", titleAr: "متقدم جديد أرسل الـ CV", titleEn: "New Job Applicant Received",
      bodyAr: `${state.userData?.name || state.user.email} قدّم على: ${item.title?.ar || ""}`,
      bodyEn: `${state.userData?.name || state.user.email} applied for: ${item.title?.en || ""}`
    });
    showToast(t("applySuccess"));
    await loadAllData();
  } catch (err) { showToast(err.message); btnEl.disabled = false; }
}

function getReqStatusBadge(status) {
  const { t } = core();
  const map = {
    new: ["status-new", "statusNew"], pending: ["status-pending", "reqStatusPending"],
    interview: ["status-interview", "statusInterview"], hired: ["status-hired", "statusHired"],
    approved: ["status-approved", "reqStatusApproved"], rejected: ["status-rejected", "reqStatusRejected"],
    cancelled: ["status-cancelled", "reqStatusCancelled"]
  };
  const [cls, key] = map[status] || map.pending;
  return `<span class="status-badge ${cls}">${t(key)}</span>`;
}

function renderRequestsTab() {
  const tab = document.getElementById("tab-requests");
  if (!tab) return;
  const { state, t, escapeHtml, getLocalizedText, showToast, sendNotification } = core();

  if (!state.user || !state.userData) {
    tab.innerHTML = `<div class="card empty-state"><h2>📋 ${t("accTabRequests")}</h2><p style="margin:10px 0 14px">${t("loginPrompt")}</p><button id="btnReqLogin" class="btn-primary">${t("login")}</button></div>`;
    document.getElementById("btnReqLogin")?.addEventListener("click", () => document.getElementById("authModal")?.classList.remove("hidden"));
    return;
  }

  const myPosts = [
    ...s.agencyPosts.filter((p) => p.posterId === state.user.uid).map((p) => ({ ...p, _col: "agency_posts" })),
    ...s.jobs.filter((j) => j.posterId === state.user.uid).map((j) => ({ ...j, _col: "jobs" }))
  ].sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));

  const bookings = s.myWalletRequests.filter((w) => w.requestType === "course_booking");
  const walletOps = s.myWalletRequests.filter((w) => w.requestType !== "course_booking");
  const manpowerReqs = s.myAgencyRequests.filter((r) => r.requestType === "manpower");
  const verifyReqs = s.myAgencyRequests.filter((r) => r.requestType === "office_verify");
  const myCourses = s.homePosts.filter((c) => c.type === "course" && c.trainerId === state.user.uid);

  if (!myPosts.length && !s.myApplications.length && !bookings.length && !walletOps.length && !manpowerReqs.length && !verifyReqs.length && !myCourses.length) {
    tab.innerHTML = `<div class="card empty-state"><h2>📋 ${t("accTabRequests")}</h2><p style="margin-top:8px">${t("noMyRequestsYet")}</p></div>`;
    return;
  }

  tab.innerHTML = `
    <h2 style="font-size:17px;color:var(--navy);margin-bottom:10px">📋 ${t("accTabRequests")}</h2>
    ${myPosts.length ? `
      <div class="section-card" style="margin-top:0">
        <div class="section-title">📢 منشوراتي وإعلاناتي (${myPosts.length})</div>
        ${myPosts.map((p) => {
          const featured = isFeaturedActive(p);
          return `
            <div class="applicant-card" style="margin-top:8px">
              <div class="applicant-head">
                <div><div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(p.title))}</div><div class="muted-xs">📍 ${escapeHtml(getLocalizedText(p.country))} • ${formatDateShort(p.createdAtMs)}</div></div>
                ${featured ? `<span class="featured-ribbon">⭐ مميز حتى ${formatDateShort(p.featuredUntilMs)}</span>` : `<span class="status-badge status-new">عادي</span>`}
              </div>
              <div class="actions-row">
                ${!featured ? `<button class="btn-gold btn-sm btn-req-feature" data-col="${p._col}" data-id="${p.id}" data-title="${escapeHtml(getLocalizedText(p.title))}">⭐ تمييز الإعلان</button>` : ""}
                <button class="btn-danger-outline btn-req-delpost" data-col="${p._col}" data-id="${p.id}">${t("deleteBtn")}</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    ` : ""}

    ${s.myApplications.length ? `
      <div class="section-card">
        <div class="section-title">${t("myAppsSection")}</div>
        ${s.myApplications.map((a) => `
          <div class="applicant-card" style="margin-top:8px">
            <div class="applicant-head">
              <div><div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(a.jobTitle))}</div><div class="muted-xs">${t("postedBy")} ${escapeHtml(getLocalizedText(a.companyName))}</div></div>
              ${getReqStatusBadge(a.status)}
            </div>
            ${a.agencyNote ? `<div class="note-box"><strong>${t("interviewNoteLabel")}</strong> ${escapeHtml(a.agencyNote)}</div>` : ""}
          </div>
        `).join("")}
      </div>
    ` : ""}

    ${bookings.length ? `
      <div class="section-card">
        <div class="section-title">${t("myBookingsSection")}</div>
        ${bookings.map((w) => {
          const isOpen = w.status !== "cancelled" && w.status !== "rejected";
          const allowed = isOpen && canCancelAtLeastOneDayBefore(w.courseStartDate);
          const fee15 = Math.round(Number(w.amountEGP || 0) * 0.15);
          return `
            <div class="applicant-card" style="margin-top:8px">
              <div class="applicant-head">
                <div><div style="font-weight:800;color:var(--navy)">${escapeHtml(w.courseTitle)}</div><div class="muted-xs">${w.amountEGP} ${t("egp")} • ${t("courseStarts")} ${escapeHtml(w.courseStartDate || "-")}</div></div>
                ${getReqStatusBadge(w.status)}
              </div>
              ${allowed ? `<div class="actions-row"><button class="btn-danger-outline btn-cancel-my-booking" data-wid="${w.id}">${w.paidFromWallet && w.status === "approved" ? `${t("cancelBookingFeeBtn")} (${fee15} ${t("egp")})` : t("cancelBookingFreeBtn")}</button></div>` : ""}
            </div>
          `;
        }).join("")}
      </div>
    ` : ""}

    ${walletOps.length ? `
      <div class="section-card">
        <div class="section-title">${t("myWalletReqsSection")}</div>
        ${walletOps.map((w) => `
          <div class="applicant-card" style="margin-top:8px">
            <div class="applicant-head">
              <div>
                <div style="font-weight:800;color:var(--navy)">${w.requestType === "withdrawal" ? "⬇️ سحب" : w.requestType === "subscription_payment" ? "⭐ اشتراك / تمييز" : "⬆️ شحن"}: ${w.amountEGP} ${t("egp")}</div>
                <div class="muted-xs">${escapeHtml(w.method || "")} • ${escapeHtml(w.reference || w.destination || "")}</div>
              </div>
              ${getReqStatusBadge(w.status)}
            </div>
          </div>
        `).join("")}
      </div>
    ` : ""}

    ${myCourses.length ? `
      <div class="section-card">
        <div class="section-title">${t("myTrainerCoursesSection")}</div>
        ${myCourses.map((c) => `
          <div class="applicant-card" style="margin-top:8px">
            <div class="applicant-head">
              <div>
                <div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(c.title))}</div>
                <div class="muted-xs">👨‍🏫 ${escapeHtml(formatCourseProviderLine(c))}</div>
                <div class="muted-xs">${c.priceEGP} ${t("egp")} • ${escapeHtml(c.startDate || "")}</div>
              </div>
              ${getReqStatusBadge(c.approvalStatus || "pending")}
            </div>
          </div>
        `).join("")}
      </div>
    ` : ""}

    ${manpowerReqs.length ? `
      <div class="section-card">
        <div class="section-title">${t("myManpowerReqsSection")}</div>
        ${manpowerReqs.map((m) => `
          <div class="applicant-card" style="margin-top:8px">
            <div class="applicant-head">
              <div><div style="font-weight:800;color:var(--navy)">${escapeHtml(m.neededSpec)} (×${m.count || 1})</div><div class="muted-xs">${escapeHtml(m.companyName)}</div></div>
              ${getReqStatusBadge(m.status)}
            </div>
          </div>
        `).join("")}
      </div>
    ` : ""}

    ${verifyReqs.length ? `
      <div class="section-card">
        <div class="section-title">${t("myVerifyReqsSection")}</div>
        ${verifyReqs.map((v) => `
          <div class="applicant-card" style="margin-top:8px">
            <div class="applicant-head">
              <div><div style="font-weight:800;color:var(--navy)">${escapeHtml(v.officeName || t("accTabVerify"))}</div><div class="muted-xs">${v.hasManualEdits ? t("adminEditedBadge") : t("adminNoEditBadge")}</div></div>
              ${getReqStatusBadge(v.status)}
            </div>
          </div>
        `).join("")}
      </div>
    ` : ""}
  `;

  tab.querySelectorAll(".btn-req-feature").forEach((btn) =>
    btn.addEventListener("click", () => handleFeatureExistingPost(btn.dataset.col, btn.dataset.id, btn.dataset.title))
  );
  tab.querySelectorAll(".btn-req-delpost").forEach((btn) =>
    btn.addEventListener("click", async () => {
      const ok = await core().showConfirm({ title: t("deleteBtn"), bodyHtml: t("confirmDeleteJob") });
      if (!ok) return;
      await deleteDoc(doc(db, btn.dataset.col, btn.dataset.id));
      showToast(t("deletedSuccess"));
      await loadAllData();
    })
  );
  tab.querySelectorAll(".btn-cancel-my-booking").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const w = bookings.find((x) => x.id === btn.dataset.wid);
      if (!w) return;
      if (!canCancelAtLeastOneDayBefore(w.courseStartDate)) return showToast(t("cancelTooLateMsg"));
      const amt = Number(w.amountEGP || 0);
      const isPaid = Boolean(w.paidFromWallet && w.status === "approved");
      const fee = Math.round(amt * 0.15);
      const refund = Math.max(0, amt - fee);
      const ok = await core().showConfirm({
        title: isPaid ? t("cancelBookingFeeBtn") : t("cancelBookingFreeBtn"),
        bodyHtml: isPaid
          ? `سيتم إلغاء حجزك في (${escapeHtml(w.courseTitle)}) وخصم 15% (${fee} ${t("egp")}) وإعادة ${refund} ${t("egp")} لمحفظتك.`
          : `سيتم إلغاء الحجز غير المؤكد في (${escapeHtml(w.courseTitle)}) بدون أي خصم.`
      });
      if (!ok) return;
      btn.disabled = true;
      try {
        if (isPaid) {
          const newBal = Number(state.userData?.balanceEGP || 0) + refund;
          await updateDoc(doc(db, "users", state.user.uid), { balanceEGP: newBal });
          state.userData.balanceEGP = newBal;
          await updateDoc(doc(db, "wallet_requests", w.id), { status: "cancelled", cancelledFeeEGP: fee, refundedEGP: refund });
          showToast(t("bookingCancelledFee"));
        } else {
          await updateDoc(doc(db, "wallet_requests", w.id), { status: "cancelled" });
          showToast(t("bookingCancelledFree"));
        }
        sendNotification({
          userId: "ADMIN", type: "booking_cancelled_user",
          titleAr: "إلغاء حجز كورس من متدرب", titleEn: "Trainee Cancelled Course Booking",
          bodyAr: `${state.userData?.name || state.user.email} ألغى حجز (${w.courseTitle})`,
          bodyEn: `${state.userData?.name || state.user.email} cancelled (${w.courseTitle})`
        });
        core().refreshAccountUI();
        await loadAllData();
      } catch (err) { showToast(err.message); btn.disabled = false; }
    });
  });
}

function stopChatListeners() {
  if (typeof s.chatsUnsub === "function") { s.chatsUnsub(); s.chatsUnsub = null; }
  if (typeof s.messagesUnsub === "function") { s.messagesUnsub(); s.messagesUnsub = null; }
  s.myChats = [];
  s.activeChatId = null;
  s.activeChatMessages = [];
}

function startChatsListener() {
  if (typeof s.chatsUnsub === "function") { s.chatsUnsub(); s.chatsUnsub = null; }
  const user = core()?.state?.user;
  if (!user) { s.myChats = []; renderChatTab(); return; }
  const q = isSuperAdmin() ? collection(db, "chats") : query(collection(db, "chats"), where("participants", "array-contains", user.uid));
  s.chatsUnsub = onSnapshot(q, (snap) => {
    s.myChats = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
    renderChatTab();
  }, () => {});
}

async function startDirectChat(targetUid, targetName) {
  const { state, t, showToast } = core();
  if (!state.user) { showToast(t("loginRequired")); document.getElementById("authModal")?.classList.remove("hidden"); return; }
  const peerId = targetUid || "ADMIN";
  if (peerId === state.user.uid) { core().openTab("chat"); return; }
  const ids = [state.user.uid, peerId].sort();
  const chatId = `${ids[0]}__${ids[1]}`;
  const myName = state.userData?.name || state.user.email;
  const peerLabel = targetName || (peerId === "ADMIN" ? "إدارة آفاق | Afaq" : "User");
  try {
    const ref = doc(db, "chats", chatId);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        participants: ids, participantNames: { [state.user.uid]: myName, [peerId]: peerLabel },
        lastMessage: "", updatedAt: serverTimestamp(), updatedAtMs: Date.now()
      });
    }
    openChatThread(chatId, peerLabel);
    core().openTab("chat");
  } catch (err) { showToast(err.message); }
}

function openChatThread(chatId, peerName) {
  if (typeof s.messagesUnsub === "function") { s.messagesUnsub(); s.messagesUnsub = null; }
  s.activeChatId = chatId;
  s.activeChatPeerName = peerName;
  s.activeChatMessages = [];
  renderChatTab();
  s.messagesUnsub = onSnapshot(collection(db, "chats", chatId, "messages"), (snap) => {
    s.activeChatMessages = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
    renderChatMessagesOnly();
  }, () => {});
}

function renderChatMessagesOnly() {
  const area = document.getElementById("chatMessagesArea");
  if (!area) return;
  const { state, t, escapeHtml } = core();
  if (!s.activeChatMessages.length) {
    area.innerHTML = `<p class="muted-sm" style="text-align:center;margin:auto">${t("chatNoMessages")}</p>`;
    return;
  }
  area.innerHTML = s.activeChatMessages.map((m) => {
    const isMe = m.senderId === state.user?.uid;
    const timeStr = m.createdAtMs ? new Date(m.createdAtMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
    return `<div class="chat-bubble ${isMe ? "me" : "them"}"><div>${escapeHtml(m.text)}</div><span class="chat-bubble-time">${escapeHtml(m.senderName || "")} ${timeStr ? `• ${timeStr}` : ""}</span></div>`;
  }).join("");
  area.scrollTop = area.scrollHeight;
}

function renderChatTab() {
  const tab = document.getElementById("tab-chat");
  if (!tab) return;
  const { state, t, escapeHtml } = core();

  if (!state.user) {
    tab.innerHTML = `<div class="card empty-state"><h2>${t("chatTitle")}</h2><p style="margin:10px 0 14px">${t("chatLoginPrompt")}</p><button id="btnChatLogin" class="btn-primary">${t("login")}</button></div>`;
    document.getElementById("btnChatLogin")?.addEventListener("click", () => document.getElementById("authModal")?.classList.remove("hidden"));
    return;
  }

  if (s.activeChatId) {
    tab.innerHTML = `
      <div class="chat-thread-box">
        <div class="chat-thread-head">
          <button id="btnCloseChatThread" class="icon-btn btn-sm">${t("backBtn")}</button>
          <strong style="font-size:14px">${escapeHtml(s.activeChatPeerName)}</strong>
          <span></span>
        </div>
        <div id="chatMessagesArea" class="chat-messages-area"></div>
        <form id="chatSendForm" class="chat-input-bar">
          <input type="text" id="inpChatMsg" class="input" required autocomplete="off" placeholder="${t("chatInputPlaceholder")}" />
          <button type="submit" class="btn-primary btn-sm">${t("sendBtn")}</button>
        </form>
      </div>
    `;
    renderChatMessagesOnly();

    document.getElementById("btnCloseChatThread").addEventListener("click", () => {
      if (typeof s.messagesUnsub === "function") { s.messagesUnsub(); s.messagesUnsub = null; }
      s.activeChatId = null;
      renderChatTab();
    });
    document.getElementById("chatSendForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const inp = document.getElementById("inpChatMsg");
      const text = inp.value.trim();
      if (!text || !s.activeChatId) return;
      inp.value = "";
      try {
        await addDoc(collection(db, "chats", s.activeChatId, "messages"), {
          senderId: state.user.uid, senderName: state.userData?.name || state.user.email,
          text, createdAt: serverTimestamp(), createdAtMs: Date.now()
        });
        await updateDoc(doc(db, "chats", s.activeChatId), {
          lastMessage: text.slice(0, 120), updatedAt: serverTimestamp(), updatedAtMs: Date.now()
        });
      } catch (err) { core().showToast(err.message); }
    });
    return;
  }

  tab.innerHTML = `
    <div class="jobs-toolbar">
      <h2 style="font-size:17px;color:var(--navy)">${t("chatTitle")}</h2>
      ${!isSuperAdmin() ? `<button id="btnMsgAdmin" class="btn-primary btn-sm">${t("chatAdminBtn")}</button>` : ""}
    </div>
    <div id="chatListBox">
      ${!s.myChats.length
        ? `<div class="card empty-state"><p>${t("chatEmptyList")}</p></div>`
        : s.myChats.map((c) => {
            const names = c.participantNames || {};
            const parts = c.participants || [];
            let peerName = "";
            if (isSuperAdmin() && !parts.includes(state.user.uid)) {
              peerName = parts.map((id) => names[id] || id).join(" ↔ ");
            } else {
              const otherId = parts.find((p) => p !== state.user.uid) || "ADMIN";
              peerName = names[otherId] || (otherId === "ADMIN" ? "إدارة آفاق | Afaq" : otherId);
            }
            return `<div class="chat-list-item" data-cid="${c.id}" data-peer="${escapeHtml(peerName)}"><div><div class="chat-peer-name">💬 ${escapeHtml(peerName)}</div><div class="chat-last-msg">${escapeHtml(c.lastMessage || "...")}</div></div><span class="muted-xs">${formatDateShort(c.updatedAtMs)}</span></div>`;
          }).join("")}
    </div>
  `;

  document.getElementById("btnMsgAdmin")?.addEventListener("click", () => startDirectChat("ADMIN", "إدارة آفاق | Afaq"));
  tab.querySelectorAll(".chat-list-item").forEach((row) => row.addEventListener("click", () => openChatThread(row.dataset.cid, row.dataset.peer)));
}

function renderAccountExtras() {
  const container = document.getElementById("step3AccountExtra");
  if (!container) return;
  const { state, t } = core();
  if (!state.user || !state.userData) { container.innerHTML = ""; return; }

  const showAdmin = isSuperAdmin();
  if (s.accountSubTab === "admin" && !showAdmin) s.accountSubTab = "portfolio";

  container.innerHTML = `
    <div class="sub-tabs" style="margin-top:12px">
      <button class="sub-tab-btn ${s.accountSubTab === "portfolio" ? "active" : ""}" data-acctab="portfolio">${t("accTabPortfolio")}</button>
      <button class="sub-tab-btn ${s.accountSubTab === "wallet" ? "active" : ""}" data-acctab="wallet">${t("accTabWallet")}</button>
      <button class="sub-tab-btn ${s.accountSubTab === "verify" ? "active" : ""}" data-acctab="verify">${t("accTabVerify")}</button>
      <button class="sub-tab-btn ${s.accountSubTab === "settings" ? "active" : ""}" data-acctab="settings">${t("accTabSettings")}</button>
      ${showAdmin ? `<button class="sub-tab-btn ${s.accountSubTab === "admin" ? "active" : ""}" data-acctab="admin">${t("accTabAdmin")}</button>` : ""}
    </div>
    <div id="accountSubContent"></div>
  `;

  container.querySelectorAll("[data-acctab]").forEach((btn) =>
    btn.addEventListener("click", () => { s.accountSubTab = btn.dataset.acctab; renderAccountExtras(); })
  );

  const body = document.getElementById("accountSubContent");
  if (s.accountSubTab === "portfolio") renderPortfolioSection(body);
  else if (s.accountSubTab === "wallet") renderWalletSection(body);
  else if (s.accountSubTab === "verify") renderCameraVerifyAndSubSection(body);
  else if (s.accountSubTab === "settings") renderAccountSettingsSection(body);
  else if (s.accountSubTab === "admin") renderAdminPanelSection(body);
}

function renderPortfolioSection(body) {
  const { state, t, escapeHtml, getLocalizedText } = core();
  const u = state.userData;
  const p = u.portfolio || {};
  const afaqCerts = Array.isArray(u.afaqCertificates) ? u.afaqCertificates : [];
  s.tempPhotoBase64 = p.photoBase64 || "";
  s.draftExperiences = Array.isArray(p.experiences) ? [...p.experiences] : [];
  s.draftCertificates = Array.isArray(p.certificates) ? [...p.certificates] : [];

  const drawExps = () => {
    const box = document.getElementById("expsListBox");
    if (!box) return;
    box.innerHTML = s.draftExperiences.map((ex, i) => `
      <div class="repeater-item">
        <div><div style="font-size:13px;font-weight:700;color:var(--navy)">${escapeHtml(ex.role)}</div><div class="muted-xs">${escapeHtml(ex.company || "")}${ex.period ? ` • ${escapeHtml(ex.period)}` : ""}</div></div>
        <button type="button" class="btn-danger-outline btn-rem-exp" data-i="${i}">${t("deleteBtn")}</button>
      </div>
    `).join("");
    box.querySelectorAll(".btn-rem-exp").forEach((b) => b.addEventListener("click", () => { s.draftExperiences.splice(Number(b.dataset.i), 1); drawExps(); }));
  };

  const drawCerts = () => {
    const box = document.getElementById("certsListBox");
    if (!box) return;
    box.innerHTML = s.draftCertificates.map((c, i) => `
      <div class="repeater-item">
        <div><div style="font-size:13px;font-weight:700;color:var(--navy)">${escapeHtml(c.title)}</div><div class="muted-xs">${escapeHtml(c.issuer || "")}${c.year ? ` • ${escapeHtml(c.year)}` : ""}</div></div>
        <button type="button" class="btn-danger-outline btn-rem-cert" data-i="${i}">${t("deleteBtn")}</button>
      </div>
    `).join("");
    box.querySelectorAll(".btn-rem-cert").forEach((b) => b.addEventListener("click", () => { s.draftCertificates.splice(Number(b.dataset.i), 1); drawCerts(); }));
  };

  body.innerHTML = `
    <div class="section-card" style="margin-top:0">
      <div class="section-title">${t("portfolioTitle")}</div>
      <p class="muted-sm">${t("portfolioSubtitle")}</p>
      ${afaqCerts.length ? `<div style="margin:10px 0"><div class="form-label">🏅 ${t("afaqCertsHeading")}</div>${afaqCerts.map((ac) => `<div class="afaq-cert-pill"><strong>${escapeHtml(ac.courseTitle)}</strong> — <span>QR: ${escapeHtml(ac.code)}</span> (${escapeHtml(ac.issueDate || "")})</div>`).join("")}</div>` : ""}

      <form id="portfolioForm">
        <div class="form-group">
          <label class="form-label">${t("photoLabel")}</label>
          <div class="photo-upload-row">
            <img id="portfolioAvatarPreview" class="avatar-preview" src="${s.tempPhotoBase64 || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}" alt="Avatar" />
            <input type="file" id="inpPortfolioPhoto" accept="image/*" style="font-size:12px;max-width:100%" />
          </div>
        </div>
        <div class="form-group"><label class="form-label">${t("fullName")}</label><input type="text" id="pfFullName" class="input" required value="${escapeHtml(getLocalizedText(p.fullName) || u.name || "")}" /></div>
        <div class="form-group"><label class="form-label">${t("jobTitleLabel")}</label><input type="text" id="pfJobTitle" list="professionsCatalogList" class="input" required placeholder="${t("jobTitlePlaceholder")}" value="${escapeHtml(getLocalizedText(p.jobTitle))}" /></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">${t("specialtyLabel")}</label><select id="pfSpecialty" class="select-input">${SPECIALTY_KEYS.map((k) => `<option value="${k}" ${p.specialty === k ? "selected" : ""}>${t(k)}</option>`).join("")}</select></div>
          <div class="form-group"><label class="form-label">${t("experienceYears")}</label><input type="number" id="pfExpYears" class="input" min="0" max="60" value="${escapeHtml(p.experienceYears ?? "")}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">${t("educationLabel")}</label><input type="text" id="pfEducation" class="input" placeholder="${t("educationPlaceholder")}" value="${escapeHtml(getLocalizedText(p.education))}" /></div>
          <div class="form-group"><label class="form-label">${t("languagesLabel")}</label><input type="text" id="pfLanguages" class="input" placeholder="${t("languagesPlaceholder")}" value="${escapeHtml(getLocalizedText(p.languages))}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">${t("cityLabel")}</label><input type="text" id="pfCity" class="input" placeholder="${t("cityPlaceholder")}" value="${escapeHtml(getLocalizedText(p.city))}" /></div>
          <div class="form-group"><label class="form-label">${t("phoneLabel")}</label><input type="tel" id="pfPhone" class="input" required placeholder="${t("phonePlaceholder")}" value="${escapeHtml(p.phone || "")}" /></div>
        </div>
        <div class="form-group"><label class="form-label">${t("passportStatus")}</label><select id="pfPassport" class="select-input">${PASSPORT_STATUSES.map((ps) => `<option value="${ps.value}" ${p.passportStatus === ps.value ? "selected" : ""}>${t(ps.key)}</option>`).join("")}</select></div>
        <div class="form-group"><label class="form-label">${t("bioLabel")}</label><textarea id="pfBio" class="textarea" placeholder="${t("bioPlaceholder")}">${escapeHtml(getLocalizedText(p.bio))}</textarea></div>
        <div class="form-group"><label class="form-label">${t("skillsLabel")}</label><input type="text" id="pfSkills" class="input" placeholder="${t("skillsPlaceholder")}" value="${escapeHtml(getLocalizedText(p.skills))}" /></div>

        <div class="doc-capture-box">
          <div class="form-label">${t("experiencesHeading")}</div>
          <input type="text" id="inpExpRole" class="input" style="margin-bottom:6px" placeholder="${t("expRolePlaceholder")}" />
          <div class="form-row">
            <input type="text" id="inpExpComp" class="input" style="margin-bottom:0" placeholder="${t("expCompanyPlaceholder")}" />
            <input type="text" id="inpExpPeriod" class="input" style="margin-bottom:0" placeholder="${t("expPeriodPlaceholder")}" />
          </div>
          <button type="button" id="btnAddExpItem" class="btn-outline btn-sm" style="margin-top:8px">${t("addExpBtn")}</button>
          <div id="expsListBox" style="margin-top:8px"></div>
        </div>

        <div class="doc-capture-box">
          <div class="form-label">${t("certsHeading")}</div>
          <input type="text" id="inpCertTitle" class="input" style="margin-bottom:6px" placeholder="${t("certNamePlaceholder")}" />
          <div class="form-row">
            <input type="text" id="inpCertIssuer" class="input" style="margin-bottom:0" placeholder="${t("certIssuerPlaceholder")}" />
            <input type="text" id="inpCertYear" class="input" style="margin-bottom:0" placeholder="${t("certYearPlaceholder")}" />
          </div>
          <button type="button" id="btnAddCertItem" class="btn-outline btn-sm" style="margin-top:8px">${t("addCertBtn")}</button>
          <div id="certsListBox" style="margin-top:8px"></div>
        </div>

        <div class="actions-row">
          <button type="submit" id="btnSavePortfolio" class="btn-primary full-width">${t("savePortfolio")}</button>
          ${p.jobTitle ? `<button type="button" id="btnPreviewMyCV" class="btn-outline full-width">${t("previewPrintCV")}</button>` : ""}
        </div>
      </form>
    </div>
  `;

  drawExps();
  drawCerts();

  document.getElementById("btnAddExpItem").addEventListener("click", () => {
    const role = document.getElementById("inpExpRole").value.trim();
    if (!role) return;
    s.draftExperiences.push({ role, company: document.getElementById("inpExpComp").value.trim(), period: document.getElementById("inpExpPeriod").value.trim() });
    document.getElementById("inpExpRole").value = "";
    document.getElementById("inpExpComp").value = "";
    document.getElementById("inpExpPeriod").value = "";
    drawExps();
  });

  document.getElementById("btnAddCertItem").addEventListener("click", () => {
    const title = document.getElementById("inpCertTitle").value.trim();
    if (!title) return;
    s.draftCertificates.push({ title, issuer: document.getElementById("inpCertIssuer").value.trim(), year: document.getElementById("inpCertYear").value.trim() });
    document.getElementById("inpCertTitle").value = "";
    document.getElementById("inpCertIssuer").value = "";
    document.getElementById("inpCertYear").value = "";
    drawCerts();
  });

  document.getElementById("inpPortfolioPhoto").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    s.tempPhotoBase64 = await compressImageFile(file, 240, 280, 0.72);
    document.getElementById("portfolioAvatarPreview").src = s.tempPhotoBase64;
  });

  document.getElementById("portfolioForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnSavePortfolio");
    btn.disabled = true;
    btn.textContent = t("translatingSaving");
    try {
      const [fullNameBi, jobTitleBi, eduBi, langBi, cityBi, bioBi, skillsBi] = await Promise.all([
        core().createBilingualText(document.getElementById("pfFullName").value),
        core().createBilingualText(document.getElementById("pfJobTitle").value),
        core().createBilingualText(document.getElementById("pfEducation").value),
        core().createBilingualText(document.getElementById("pfLanguages").value),
        core().createBilingualText(document.getElementById("pfCity").value),
        core().createBilingualText(document.getElementById("pfBio").value),
        core().createBilingualText(document.getElementById("pfSkills").value)
      ]);
      const portfolio = {
        fullName: fullNameBi, jobTitle: jobTitleBi, specialty: document.getElementById("pfSpecialty").value,
        experienceYears: Number(document.getElementById("pfExpYears").value || 0),
        education: eduBi, languages: langBi, city: cityBi, phone: document.getElementById("pfPhone").value.trim(),
        email: state.user.email, passportStatus: document.getElementById("pfPassport").value,
        bio: bioBi, skills: skillsBi, experiences: s.draftExperiences, certificates: s.draftCertificates,
        photoBase64: s.tempPhotoBase64 || "", updatedAtMs: Date.now()
      };
      await setDoc(doc(db, "users", state.user.uid), { portfolio }, { merge: true });
      state.userData.portfolio = portfolio;
      core().showToast(t("portfolioSaved"));
      renderPortfolioSection(body);
    } catch (err) { core().showToast(err.message); }
    finally { btn.disabled = false; btn.textContent = t("savePortfolio"); }
  });

  document.getElementById("btnPreviewMyCV")?.addEventListener("click", () =>
    openSingleCVPreview(state.userData.portfolio, state.user.email, afaqCerts)
  );
}

function renderWalletSection(body) {
  const { state, t, escapeHtml, showToast, sendNotification } = core();
  s.tempWalletProofBase64 = "";

  body.innerHTML = `
    <div class="section-card" style="margin-top:0">
      <div class="wallet-box"><span>${t("walletBalance")}</span><span class="wallet-amount">${state.userData?.balanceEGP || 0} ${t("egp")}</span></div>
      <div class="section-title">${t("topUpTitle")}</div>
      <div class="note-box" style="margin-bottom:12px">
        <strong>${t("transferInfoHeading")}</strong><br/>
        • ${t("methodInstaPay")}: <b>${escapeHtml(s.transferSettings.instapay)}</b><br/>
        • ${t("methodEWallet")}: <b>${escapeHtml(s.transferSettings.ewallet)}</b><br/>
        • ${t("methodBank")}: <b>${escapeHtml(s.transferSettings.bank)}</b>
      </div>

      <form id="topUpForm">
        <div class="form-row">
          <div class="form-group"><label class="form-label">${t("topUpAmount")}</label><input type="number" id="inpTopUpAmount" class="input" min="50" required placeholder="500" /></div>
          <div class="form-group"><label class="form-label">${t("topUpMethod")}</label><select id="inpTopUpMethod" class="select-input"><option value="instapay">${t("methodInstaPay")}</option><option value="ewallet">${t("methodEWallet")}</option><option value="bank">${t("methodBank")}</option></select></div>
        </div>
        <div id="walletDynamicFields"></div>
        <div class="form-group">
          <label class="form-label">${t("proofScreenshotLabel")}</label>
          <input type="file" id="inpWalletProof" accept="image/*" required style="font-size:12px;max-width:100%" />
          <img id="walletProofPreview" class="doc-preview-img hidden" alt="Proof" />
        </div>
        <button type="submit" id="btnSendTopUp" class="btn-primary full-width">${t("sendTopUpBtn")}</button>
      </form>
    </div>

    <div class="section-card">
      <div class="section-title">⬇️ ${t("withdrawTitle")}</div>
      <form id="withdrawForm" style="margin-top:8px">
        <div class="form-row">
          <div class="form-group"><label class="form-label">${t("withdrawAmountLabel")}</label><input type="number" id="inpWithdrawAmount" class="input" min="50" required placeholder="200" /></div>
          <div class="form-group"><label class="form-label">${t("withdrawMethodLabel")}</label><select id="inpWithdrawMethod" class="select-input"><option value="instapay">${t("methodInstaPay")}</option><option value="ewallet">${t("methodEWallet")}</option><option value="bank">${t("methodBank")}</option></select></div>
        </div>
        <div class="form-group"><label class="form-label">${t("withdrawDestLabel")}</label><input type="text" id="inpWithdrawDest" class="input" required placeholder="01xxxxxxxxx / name@instapay / IBAN" /></div>
        <button type="submit" id="btnSendWithdraw" class="btn-outline full-width">${t("sendWithdrawBtn")}</button>
      </form>
    </div>
  `;

  const renderMethodInputs = () => {
    const method = document.getElementById("inpTopUpMethod").value;
    const dyn = document.getElementById("walletDynamicFields");
    if (method === "instapay") {
      dyn.innerHTML = `<div class="form-group"><label class="form-label">${t("senderInstaLabel")}</label><input type="text" id="inpSenderAccount" class="input" required placeholder="name@instapay" /></div>`;
    } else if (method === "ewallet") {
      dyn.innerHTML = `<div class="form-group"><label class="form-label">${t("senderWalletLabel")}</label><input type="tel" id="inpSenderPhone" class="input" required placeholder="01xxxxxxxxx" /></div>`;
    } else {
      dyn.innerHTML = `<div class="form-row"><div class="form-group"><label class="form-label">${t("senderBankAccountLabel")}</label><input type="text" id="inpSenderAccount" class="input" /></div><div class="form-group"><label class="form-label">${t("bankRefLabel")}</label><input type="text" id="inpBankRef" class="input" /></div></div>`;
    }
  };
  document.getElementById("inpTopUpMethod").addEventListener("change", renderMethodInputs);
  renderMethodInputs();

  document.getElementById("inpWalletProof").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    s.tempWalletProofBase64 = await compressImageFile(file, 640, 640, 0.7);
    const prev = document.getElementById("walletProofPreview");
    prev.src = s.tempWalletProofBase64;
    prev.classList.remove("hidden");
  });

  document.getElementById("topUpForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!s.tempWalletProofBase64) return showToast(t("proofRequiredErr"));
    const btn = document.getElementById("btnSendTopUp");
    btn.disabled = true;
    const amount = Number(document.getElementById("inpTopUpAmount").value || 0);
    const method = document.getElementById("inpTopUpMethod").value;
    const senderInfo = document.getElementById("inpSenderAccount")?.value.trim() || document.getElementById("inpSenderPhone")?.value.trim() || "";
    const bankRef = document.getElementById("inpBankRef")?.value.trim() || "";
    try {
      await addDoc(collection(db, "wallet_requests"), {
        requestType: "topup", userId: state.user.uid, userEmail: state.user.email, userName: state.userData?.name || "",
        amountEGP: amount, method, senderInfo, bankRef,
        reference: [senderInfo, bankRef].filter(Boolean).join(" • ") || "Screenshot",
        proofBase64: s.tempWalletProofBase64, status: "pending", createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      sendNotification({
        userId: "ADMIN", type: "wallet_topup",
        titleAr: "طلب شحن محفظة جديد", titleEn: "New Wallet Top-Up Request",
        bodyAr: `${state.userData?.name || state.user.email} طلب شحن ${amount} ج.م عبر ${method}`,
        bodyEn: `${state.userData?.name || state.user.email} requested ${amount} EGP top-up via ${method}`
      });
      showToast(t("topUpSent"));
      document.getElementById("topUpForm").reset();
      s.tempWalletProofBase64 = "";
      document.getElementById("walletProofPreview").classList.add("hidden");
      renderMethodInputs();
      await loadAllData();
    } catch (err) { showToast(err.message); } finally { btn.disabled = false; }
  });

  document.getElementById("withdrawForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const amount = Number(document.getElementById("inpWithdrawAmount").value || 0);
    if (amount > Number(state.userData?.balanceEGP || 0)) return showToast(t("withdrawInsufficient"));
    const btn = document.getElementById("btnSendWithdraw");
    btn.disabled = true;
    const method = document.getElementById("inpWithdrawMethod").value;
    const dest = document.getElementById("inpWithdrawDest").value.trim();
    try {
      await addDoc(collection(db, "wallet_requests"), {
        requestType: "withdrawal", userId: state.user.uid, userEmail: state.user.email, userName: state.userData?.name || "",
        amountEGP: amount, method, destination: dest, reference: dest, status: "pending", createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      sendNotification({
        userId: "ADMIN", type: "wallet_withdrawal",
        titleAr: "طلب سحب رصيد جديد", titleEn: "New Withdrawal Request",
        bodyAr: `${state.userData?.name || state.user.email} طلب سحب ${amount} ج.م إلى (${dest})`,
        bodyEn: `${state.userData?.name || state.user.email} requested ${amount} EGP payout to (${dest})`
      });
      showToast(t("withdrawSent"));
      document.getElementById("withdrawForm").reset();
      await loadAllData();
    } catch (err) { showToast(err.message); } finally { btn.disabled = false; }
  });
}

function renderCameraVerifyAndSubSection(body) {
  const { state, t, escapeHtml, showToast, sendNotification } = core();
  const sub = core().getSubscriptionInfo(state.userData);
  const docsConfig = [
    { key: "idCard", title: t("docIdCard"), fieldLabel: t("extractedIdNumber") },
    { key: "cr", title: t("docCommercialReg"), fieldLabel: t("extractedCrNumber"), hasExpiry: true },
    { key: "tax", title: t("docTaxCard"), fieldLabel: t("extractedTaxNumber") },
    { key: "license", title: t("docLaborLicense"), fieldLabel: t("extractedLicenseNumber") }
  ];

  const subCardHtml = sub.needed ? `
    <div class="sub-card ${sub.status === "active" ? "active" : sub.status === "trial" ? "trial" : sub.status === "expired" ? "expired" : ""}">
      <div class="sub-title">⭐ ${t("subBoxTitle")}</div>
      <div class="sub-meta">${t("subRuleDesc")}</div>
      <div class="sub-meta" style="margin-top:6px;font-weight:800">
        ${sub.status === "trial" ? `${t("subStatusTrial")} — ${t("subEndsAt")} ${formatDateShort(sub.endsAtMs)}`
          : sub.status === "active" ? `${t("subStatusActive")} — ${t("subEndsAt")} ${formatDateShort(sub.endsAtMs)}`
          : sub.status === "expired" ? t("subStatusExpired") : t("subStatusPending")}
      </div>
      ${state.userData?.verified ? `<button id="btnRenewOfficeSub" class="btn-primary btn-sm" style="margin-top:10px">${t("renewSubBtn")}</button>` : ""}
    </div>
  ` : "";

  body.innerHTML = `
    ${subCardHtml}
    <div class="section-card" style="margin-top:0">
      <div class="section-title">📷 ${t("verifyTitle")}</div>
      <p class="muted-sm">${t("verifyDesc")}</p>
      <div class="form-group"><label class="form-label">${t("reqCompanyName")}</label><input type="text" id="inpVerifyOfficeName" class="input" value="${escapeHtml(state.userData?.name || "")}" /></div>
      <div class="form-group"><label class="form-label">${t("cityLabel")}</label><input type="text" id="inpVerifyOfficeCity" class="input" placeholder="مثال: القاهرة - مدينة نصر" value="${escapeHtml(core().getLocalizedText(state.userData?.officeCity) || "")}" /></div>
      ${docsConfig.map((d) => {
        const cur = s.verifyDocs[d.key];
        return `
          <div class="doc-capture-box">
            <div class="doc-capture-head">
              <strong style="font-size:13px;color:var(--navy)">${d.title}</strong>
              <label class="btn-camera">${t("captureByCameraBtn")}<input type="file" accept="image/*" capture="environment" class="hidden cam-file-input" data-dockey="${d.key}" /></label>
            </div>
            <div id="ocrStatus-${d.key}" class="ocr-status">${cur.img ? t("ocrDone") : ""}</div>
            ${cur.img ? `<img src="${cur.img}" class="doc-preview-img btn-zoom-img" alt="${d.key}" />` : ""}
            <div class="form-group" style="margin-bottom:4px"><label class="form-label">${d.fieldLabel}</label><input type="text" class="input ocr-val-input" style="margin-bottom:0" data-dockey="${d.key}" value="${escapeHtml(cur.val)}" /></div>
            ${cur.ocrNum ? `<div class="ocr-original-hint">${t("ocrOriginalLabel")} <b>${escapeHtml(cur.ocrNum)}</b></div>` : ""}
            <div id="ocrWarn-${d.key}" class="ocr-edit-alert ${cur.edited ? "" : "hidden"}">${t("ocrEditedWarn")}</div>
            ${d.hasExpiry ? `<div class="form-group" style="margin-top:8px;margin-bottom:0"><label class="form-label">${t("extractedCrExpiry")}</label><input type="date" id="inpVerifyCrExpiry" class="input" style="margin-bottom:0" value="${escapeHtml(cur.expiry || "")}" /></div>` : ""}
          </div>
        `;
      }).join("")}
      <button id="btnSubmitVerifyDocs" class="btn-primary full-width">${t("submitVerifyBtn")}</button>
    </div>
  `;

  body.querySelectorAll(".btn-zoom-img").forEach((img) => img.addEventListener("click", () => openImageLightbox(img.src)));

  document.getElementById("btnRenewOfficeSub")?.addEventListener("click", async () => {
    const bal = Number(state.userData?.balanceEGP || 0);
    if (bal < MONTHLY_SUB_PRICE) { showToast(t("withdrawInsufficient")); s.accountSubTab = "wallet"; renderAccountExtras(); return; }
    const ok = await core().showConfirm({
      title: t("subBoxTitle"),
      bodyHtml: `سيتم خصم <b>${MONTHLY_SUB_PRICE} ${t("egp")}</b> من محفظتك وتفعيل اشتراك النشر وصفحة المكتب لمدة 30 يوماً.`
    });
    if (!ok) return;
    try {
      const base = Math.max(Date.now(), Number(state.userData?.subPaidEndsAtMs || 0), Number(state.userData?.subTrialEndsAtMs || 0));
      const newEnd = base + 30 * 24 * 60 * 60 * 1000;
      const newBal = bal - MONTHLY_SUB_PRICE;
      await updateDoc(doc(db, "users", state.user.uid), { balanceEGP: newBal, subPaidEndsAtMs: newEnd });
      await addDoc(collection(db, "wallet_requests"), {
        requestType: "subscription_payment", userId: state.user.uid, userEmail: state.user.email, userName: state.userData?.name || "",
        amountEGP: MONTHLY_SUB_PRICE, method: "wallet", reference: "SUB-30D", status: "approved", createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      state.userData.balanceEGP = newBal;
      state.userData.subPaidEndsAtMs = newEnd;
      sendNotification({
        userId: "ADMIN", type: "subscription_renewed",
        titleAr: "تجديد اشتراك مكتب (100 ج.م)", titleEn: "Office Subscription Renewed (100 EGP)",
        bodyAr: `${state.userData?.name || state.user.email} جدد اشتراكه الشهري لمدة 30 يوم.`,
        bodyEn: `${state.userData?.name || state.user.email} renewed monthly subscription.`
      });
      showToast(t("renewSubSuccess"));
      core().refreshAccountUI();
      renderAccountExtras();
    } catch (err) { showToast(err.message); }
  });

  body.querySelectorAll(".cam-file-input").forEach((inp) => {
    inp.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const key = inp.dataset.dockey;
      document.getElementById(`ocrStatus-${key}`).textContent = t("ocrScanning");
      try {
        const compressed = await compressImageFile(file, 720, 720, 0.7);
        s.verifyDocs[key].img = compressed;
        let detectedNum = "", rawText = "";
        try {
          const Tesseract = await loadTesseract();
          const res = await Tesseract.recognize(compressed, "ara+eng");
          rawText = (res?.data?.text || "").trim().slice(0, 250);
          detectedNum = extractMainNumber(rawText);
        } catch (_) {}
        s.verifyDocs[key].ocrRaw = rawText;
        s.verifyDocs[key].ocrNum = detectedNum;
        s.verifyDocs[key].val = detectedNum;
        s.verifyDocs[key].edited = false;
        renderCameraVerifyAndSubSection(body);
      } catch (err) { showToast(err.message); }
    });
  });

  body.querySelectorAll(".ocr-val-input").forEach((inp) => {
    inp.addEventListener("input", () => {
      const key = inp.dataset.dockey;
      const val = inp.value.trim();
      s.verifyDocs[key].val = val;
      const isEdited = Boolean(s.verifyDocs[key].ocrNum) && val !== s.verifyDocs[key].ocrNum;
      s.verifyDocs[key].edited = isEdited;
      document.getElementById(`ocrWarn-${key}`)?.classList.toggle("hidden", !isEdited);
    });
  });

  document.getElementById("inpVerifyCrExpiry")?.addEventListener("change", (e) => { s.verifyDocs.cr.expiry = e.target.value; });

  document.getElementById("btnSubmitVerifyDocs").addEventListener("click", async () => {
    if (!s.verifyDocs.idCard.img && !s.verifyDocs.cr.img) return showToast(t("captureRequiredErr"));
    const btn = document.getElementById("btnSubmitVerifyDocs");
    btn.disabled = true;
    try {
      const hasManualEdits = Object.values(s.verifyDocs).some((d) => d.edited);
      const officeName = document.getElementById("inpVerifyOfficeName").value.trim() || state.userData?.name || "";
      const officeCity = document.getElementById("inpVerifyOfficeCity").value.trim() || "";
      const reqRole = isPageOwnerAccount() ? state.userData.role : "agency";
      await addDoc(collection(db, "agency_requests"), {
        requestType: "office_verify", userId: state.user.uid, userEmail: state.user.email,
        officeName, officeCity, requestedRole: reqRole, docs: s.verifyDocs,
        crExpiry: s.verifyDocs.cr.expiry || "", hasManualEdits, status: "pending",
        createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
      sendNotification({
        userId: "ADMIN", type: "office_verify_request",
        titleAr: hasManualEdits ? "⚠️ طلب توثيق (تم تعديل أرقام OCR)" : "طلب توثيق جهة جديد",
        titleEn: hasManualEdits ? "⚠️ Verification (OCR Edited)" : "New Verification Request",
        bodyAr: `${officeName} (${reqRole}) أرسل صور المستندات للمراجعة.`,
        bodyEn: `${officeName} (${reqRole}) submitted documents for verification.`
      });
      showToast(t("verifyReqSent"));
      await loadAllData();
      core().openTab("requests");
    } catch (err) { showToast(err.message); btn.disabled = false; }
  });
}

function renderAccountSettingsSection(body) {
  const { state, t, escapeHtml, getLocalizedText, showToast } = core();
  const u = state.userData;
  const curRole = u.role || "seeker";
  const isAr = state.lang === "ar";
  const myPage = s.agencyPages.find((p) => p.id === state.user.uid) || {};

  s.tempEntityLogoBase64 = myPage.logoBase64 || "";
  s.draftEntityServices = Array.isArray(myPage.services)
    ? myPage.services.map((sv) => ({
        title: typeof sv.title === "string" ? sv.title : getLocalizedText(sv.title),
        price: typeof sv.price === "string" ? sv.price : getLocalizedText(sv.price),
        desc: typeof sv.desc === "string" ? sv.desc : getLocalizedText(sv.desc)
      }))
    : [];

  const serviceHints = {
    tourism: {
      secTitle: "✈️ خدمات التأشيرات والرحلات (بورتفوليو الشركة)",
      namePh: "مثال: تأشيرة سياحة الإمارات / حجز طيران وفنادق / عمرة",
      pricePh: "السعر أو المدة (اختياري) — مثال: 5 أيام عمل",
      descPh: "تفاصيل الأوراق المطلوبة وما تشمله الخدمة..."
    },
    service: {
      secTitle: "📄 خدمات السفر والترجمة (بورتفوليو المكتب)",
      namePh: "مثال: ترجمة معتمدة / تصديق خارجية / تجهيز ملف سفارة",
      pricePh: "السعر الاسترشادي (اختياري) — مثال: 250 ج.م",
      descPh: "تفاصيل الخدمة ومدة التسليم..."
    },
    center: {
      secTitle: "🎓 مجالات التدريب وبرامج التأهيل (بورتفوليو المركز)",
      namePh: "مثال: دبلومة اللغة الإنجليزية / تأهيل مهني وفني / برمجة",
      pricePh: "المدة أو المستوى (اختياري) — مثال: 6 أسابيع",
      descPh: "نبذة عما يتعلمه المتدرب في هذا المجال..."
    },
    default: {
      secTitle: "💼 الخدمات ومجالات العمل (بورتفوليو الجهة)",
      namePh: "اسم الخدمة أو مجال التخصص",
      pricePh: "السعر أو المدة (اختياري)",
      descPh: "تفاصيل مختصرة عن الخدمة..."
    }
  };
  const svHint = serviceHints[curRole] || serviceHints.default;

  const drawEntityServices = () => {
    const box = document.getElementById("entityServicesDraftBox");
    if (!box) return;
    if (!s.draftEntityServices.length) {
      box.innerHTML = `<p class="muted-xs">${isAr ? "لم تتم إضافة خدمات بعد — أضف خدماتك لتظهر في بورتفوليو الجهة." : "No services added yet."}</p>`;
      return;
    }
    box.innerHTML = s.draftEntityServices.map((sv, i) => `
      <div class="repeater-item">
        <div>
          <div style="font-size:13px;font-weight:800;color:var(--navy)">${escapeHtml(sv.title)}${sv.price ? ` <span class="entity-service-price">${escapeHtml(sv.price)}</span>` : ""}</div>
          ${sv.desc ? `<div class="muted-xs" style="margin-top:2px">${escapeHtml(sv.desc)}</div>` : ""}
        </div>
        <button type="button" class="btn-danger-outline btn-rem-esv" data-i="${i}">${t("deleteBtn")}</button>
      </div>
    `).join("");
    box.querySelectorAll(".btn-rem-esv").forEach((b) =>
      b.addEventListener("click", () => {
        s.draftEntityServices.splice(Number(b.dataset.i), 1);
        drawEntityServices();
      })
    );
  };

  body.innerHTML = `
    <div class="section-card" style="margin-top:0">
      <div class="section-title">⚙️ ${t("changeRoleTitle")}</div>
      <p class="muted-sm">${t("roleOfficeNote")}</p>
      <div class="form-group" style="margin-top:8px">
        <select id="selectNewRole" class="select-input">
          <option value="seeker" ${curRole === "seeker" ? "selected" : ""}>${t("roleSeeker")}</option>
          <option value="company" ${curRole === "company" ? "selected" : ""}>شركة (داخل أو خارج مصر)</option>
          <option value="agency" ${curRole === "agency" ? "selected" : ""}>${t("roleAgency")}</option>
          <option value="tourism" ${curRole === "tourism" ? "selected" : ""}>${t("roleTourism")}</option>
          <option value="service" ${curRole === "service" ? "selected" : ""}>${t("roleService")}</option>
          <option value="trainer" ${curRole === "trainer" ? "selected" : ""}>مدرب معتمد</option>
          <option value="center" ${curRole === "center" ? "selected" : ""}>مركز تدريب وتأهيل / أكاديمية</option>
        </select>
      </div>
      <button id="btnUpdateRole" class="btn-primary full-width">${t("changeRoleBtn")}</button>
    </div>

    ${isPageOwnerAccount() ? `
      <div class="section-card">
        <div class="section-title">🏢 بورتفوليو وصفحة الجهة الاحترافية</div>
        ${curRole === "center" ? `<div class="company-info-banner" style="margin-top:6px">🏫 مراكز التدريب والتأهيل تُعرض كبورتفوليو شريك لآفاق (بدون نشر منشورات مباشرة)، وتُنشر كورساتها باسم آفاق بالتعاون مع المركز.</div>` : ""}
        <form id="officePageForm" style="margin-top:10px">
          <div class="form-group">
            <label class="form-label">شعار الجهة / اللوجو (Logo)</label>
            <div class="photo-upload-row">
              <img id="entityLogoPreview" class="avatar-preview" src="${s.tempEntityLogoBase64 || "https://cdn-icons-png.flaticon.com/512/3135/3135715.png"}" alt="Logo" />
              <input type="file" id="inpEntityLogo" accept="image/*" style="font-size:12px;max-width:100%" />
            </div>
          </div>

          <div class="form-group"><label class="form-label">${t("reqCompanyName")}</label><input type="text" id="inpOfName" class="input" required value="${escapeHtml(getLocalizedText(myPage.name) || getLocalizedText(u.companyName) || u.name || "")}" /></div>

          <div class="form-row">
            <div class="form-group"><label class="form-label">${t("cityLabel")}</label><input type="text" id="inpOfCity" class="input" required placeholder="مثال: القاهرة - مدينة نصر" value="${escapeHtml(getLocalizedText(myPage.city) || "")}" /></div>
            <div class="form-group"><label class="form-label">${t("phoneLabel")}</label><input type="tel" id="inpOfPhone" class="input" placeholder="01xxxxxxxxx" value="${escapeHtml(myPage.phone || u.portfolio?.phone || "")}" /></div>
          </div>

          <div class="form-group"><label class="form-label">العنوان التفصيلي</label><input type="text" id="inpOfAddress" class="input" placeholder="الشارع، رقم العمارة، الدور..." value="${escapeHtml(getLocalizedText(myPage.address) || "")}" /></div>

          <div class="form-row">
            <div class="form-group"><label class="form-label">مواعيد العمل</label><input type="text" id="inpOfHours" class="input" placeholder="السبت - الخميس: 9 ص - 6 م" value="${escapeHtml(getLocalizedText(myPage.workingHours) || "")}" /></div>
            <div class="form-group"><label class="form-label">${t("licenseNo")}</label><input type="text" id="inpOfLicense" class="input" value="${escapeHtml(myPage.license || "")}" /></div>
          </div>

          <div class="form-group"><label class="form-label">رابط صفحة فيسبوك أو الموقع الإلكتروني (اختياري)</label><input type="url" id="inpOfWebsite" class="input" placeholder="https://facebook.com/..." value="${escapeHtml(myPage.website || "")}" /></div>

          <div class="form-group"><label class="form-label">نبذة التعريف (شغالين في إيه وبتقدموا إيه؟)</label><textarea id="inpOfAbout" class="textarea" placeholder="اكتب نبذة واضحة ومحترمة عن الجهة وخبراتها...">${escapeHtml(getLocalizedText(myPage.about) || "")}</textarea></div>

          <div class="doc-capture-box">
            <div class="form-label">${svHint.secTitle}</div>
            <input type="text" id="inpEsvTitle" class="input" style="margin-bottom:6px" placeholder="${svHint.namePh}" />
            <input type="text" id="inpEsvPrice" class="input" style="margin-bottom:6px" placeholder="${svHint.pricePh}" />
            <textarea id="inpEsvDesc" class="textarea" style="min-height:60px;margin-bottom:6px" placeholder="${svHint.descPh}"></textarea>
            <button type="button" id="btnAddEntityService" class="btn-outline btn-sm">+ إضافة خدمة للقائمة</button>
            <div id="entityServicesDraftBox" style="margin-top:8px"></div>
          </div>

          <div class="actions-row">
            <button type="submit" id="btnSaveOfficePage" class="btn-primary full-width">${t("saveBtn")}</button>
            ${myPage.id ? `<button type="button" id="btnPreviewMyEntityPage" class="btn-gold full-width">👁️ معاينة البورتفوليو الآن</button>` : ""}
          </div>
        </form>
      </div>
    ` : ""}
  `;

  if (isPageOwnerAccount()) drawEntityServices();

  document.getElementById("inpEntityLogo")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    s.tempEntityLogoBase64 = await compressImageFile(file, 240, 240, 0.78);
    document.getElementById("entityLogoPreview").src = s.tempEntityLogoBase64;
  });

  document.getElementById("btnAddEntityService")?.addEventListener("click", () => {
    const title = document.getElementById("inpEsvTitle").value.trim();
    if (!title) return;
    s.draftEntityServices.push({
      title,
      price: document.getElementById("inpEsvPrice").value.trim(),
      desc: document.getElementById("inpEsvDesc").value.trim()
    });
    document.getElementById("inpEsvTitle").value = "";
    document.getElementById("inpEsvPrice").value = "";
    document.getElementById("inpEsvDesc").value = "";
    drawEntityServices();
  });

  document.getElementById("btnPreviewMyEntityPage")?.addEventListener("click", () => {
    s.activeDirectoryType = curRole === "center" ? "centers" : curRole;
    s.selectedOfficeId = state.user.uid;
    core().openTab("agencies");
    renderAgenciesTab();
  });

  document.getElementById("btnUpdateRole").addEventListener("click", async () => {
    const newRole = document.getElementById("selectNewRole").value;
    try {
      await updateDoc(doc(db, "users", state.user.uid), { role: newRole });
      state.userData.role = newRole;
      showToast(t("roleUpdatedMsg"));
      core().refreshAccountUI();
      renderHomeTab();
      renderAgenciesTab();
      renderJobsTab();
      renderAccountExtras();
    } catch (err) { showToast(err.message); }
  });

  document.getElementById("officePageForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnSaveOfficePage");
    btn.disabled = true;
    btn.textContent = t("translatingSaving");
    try {
      const [nameBi, cityBi, addressBi, hoursBi, aboutBi] = await Promise.all([
        core().createBilingualText(document.getElementById("inpOfName").value),
        core().createBilingualText(document.getElementById("inpOfCity").value),
        core().createBilingualText(document.getElementById("inpOfAddress").value),
        core().createBilingualText(document.getElementById("inpOfHours").value),
        core().createBilingualText(document.getElementById("inpOfAbout").value)
      ]);
      const keepVerified = Boolean(myPage.verified ?? state.userData.verified);
      await setDoc(doc(db, "agency_pages", state.user.uid), {
        ownerId: state.user.uid,
        officeType: state.userData.role,
        verified: keepVerified,
        activated: keepVerified,
        logoBase64: s.tempEntityLogoBase64 || "",
        name: nameBi,
        city: cityBi,
        address: addressBi,
        workingHours: hoursBi,
        phone: document.getElementById("inpOfPhone").value.trim(),
        website: document.getElementById("inpOfWebsite").value.trim(),
        license: document.getElementById("inpOfLicense").value.trim(),
        about: aboutBi,
        services: s.draftEntityServices,
        updatedAtMs: Date.now()
      }, { merge: true });
      await updateDoc(doc(db, "users", state.user.uid), { companyName: nameBi });
      state.userData.companyName = nameBi;
      showToast(t("savedSuccess"));
      await loadAllData();
    } catch (err) { showToast(err.message); } finally { btn.disabled = false; btn.textContent = t("saveBtn"); }
  });
}

function renderAdminPanelSection(body) {
  const { t, escapeHtml, getLocalizedText, showToast, sendNotification } = core();

  body.innerHTML = `
    <div class="sub-tabs" style="margin-top:0">
      <button class="sub-tab-btn ${s.adminSubTab === "verify" ? "active" : ""}" data-admtab="verify">${t("adminTabVerify")} (${s.adminVerifyReqs.filter((x) => x.status === "pending").length})</button>
      <button class="sub-tab-btn ${s.adminSubTab === "wallet" ? "active" : ""}" data-admtab="wallet">${t("adminTabWallet")} (${s.adminWalletReqs.filter((x) => x.status === "pending" && x.requestType !== "course_booking").length})</button>
      <button class="sub-tab-btn ${s.adminSubTab === "courses" ? "active" : ""}" data-admtab="courses">${t("adminTabCourses")} (${s.adminPendingCourses.length})</button>
      <button class="sub-tab-btn ${s.adminSubTab === "manpower" ? "active" : ""}" data-admtab="manpower">${t("adminTabManpower")} (${s.adminManpowerReqs.length})</button>
      <button class="sub-tab-btn ${s.adminSubTab === "certs" ? "active" : ""}" data-admtab="certs">${t("adminTabCerts")}</button>
      <button class="sub-tab-btn ${s.adminSubTab === "notifs" ? "active" : ""}" data-admtab="notifs">${t("adminTabNotifs")}</button>
    </div>
    <div id="adminSubContent"></div>
  `;

  body.querySelectorAll("[data-admtab]").forEach((btn) =>
    btn.addEventListener("click", () => { s.adminSubTab = btn.dataset.admtab; renderAdminPanelSection(body); })
  );

  const sub = document.getElementById("adminSubContent");

  if (s.adminSubTab === "verify") {
    if (!s.adminVerifyReqs.length) { sub.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`; return; }
    sub.innerHTML = s.adminVerifyReqs.map((r) => {
      const entries = Object.entries(r.docs || {}).filter(([, d]) => d?.img || d?.val);
      return `
        <div class="admin-audit-card">
          <div class="applicant-head">
            <div><div style="font-weight:800;color:var(--navy)">${escapeHtml(r.officeName)} (${escapeHtml(r.requestedRole || "agency")})</div><div class="muted-xs">${escapeHtml(r.userEmail)} ${r.crExpiry ? `• CR Exp: ${escapeHtml(r.crExpiry)}` : ""}</div></div>
            ${getReqStatusBadge(r.status)}
          </div>
          <div class="${r.hasManualEdits ? "admin-audit-warn" : "admin-audit-ok"}">${r.hasManualEdits ? t("adminEditedBadge") : t("adminNoEditBadge")}</div>
          <div class="audit-thumbs-grid">
            ${entries.map(([k, d]) => `<div class="audit-thumb">${d.img ? `<img src="${d.img}" class="btn-zoom-audit" alt="${k}" />` : ""}<span>${k.toUpperCase()}: ${escapeHtml(d.val || "-")}</span>${d.edited ? `<span style="color:#DC2626">OCR: ${escapeHtml(d.ocrNum)} ⚠️</span>` : ""}</div>`).join("")}
          </div>
          ${r.status === "pending" ? `<div class="actions-row"><button class="btn-success btn-adm-approve-ver" data-id="${r.id}">${t("adminApproveBtn")}</button><button class="btn-danger-outline btn-adm-reject-ver" data-id="${r.id}">${t("adminRejectBtn")}</button></div>` : ""}
        </div>
      `;
    }).join("");

    sub.querySelectorAll(".btn-zoom-audit").forEach((img) => img.addEventListener("click", () => openImageLightbox(img.src)));
    sub.querySelectorAll(".btn-adm-approve-ver").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const req = s.adminVerifyReqs.find((x) => x.id === btn.dataset.id);
        if (!req) return;
        btn.disabled = true;
        try {
          const nameBi = await core().createBilingualText(req.officeName);
          const cityBi = await core().createBilingualText(req.officeCity || "مصر");
          const trialEnd = Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000;
          const officeRole = req.requestedRole || "agency";
          await updateDoc(doc(db, "agency_requests", req.id), { status: "approved" });
          await setDoc(doc(db, "users", req.userId), {
            role: officeRole, verified: true, status: "active", companyName: nameBi, officeCity: cityBi,
            commercialRegisterExpiry: req.crExpiry || null, subTrialEndsAtMs: trialEnd
          }, { merge: true });
          await setDoc(doc(db, "agency_pages", req.userId), {
            ownerId: req.userId, officeType: officeRole, verified: true, activated: true,
            name: nameBi, city: cityBi, license: req.docs?.license?.val || "",
            about: { ar: "جهة معتمدة وموثّقة على منصة آفاق.", en: "Verified and approved entity on Afaq platform." },
            updatedAtMs: Date.now()
          }, { merge: true });
          sendNotification({
            userId: req.userId, type: "office_verified",
            titleAr: "تم توثيق وتفعيل حسابك على آفاق ✓", titleEn: "Your Account is Verified & Activated ✓",
            bodyAr: "مبروك! حصلت على علامة التوثيق الزرقاء (✓) ويمكنك الآن إدارة صفحتك وبورتفوليو الجهة.",
            bodyEn: "Congratulations! You received the blue verification badge.",
            route: { tab: "account", subTab: "settings" }
          });
          showToast(t("reqStatusApproved"));
          await loadAllData();
        } catch (err) { showToast(err.message); btn.disabled = false; }
      })
    );
    sub.querySelectorAll(".btn-adm-reject-ver").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const req = s.adminVerifyReqs.find((x) => x.id === btn.dataset.id);
        await updateDoc(doc(db, "agency_requests", btn.dataset.id), { status: "rejected" });
        if (req) sendNotification({ userId: req.userId, type: "office_rejected", titleAr: "تحديث بخصوص طلب التوثيق", titleEn: "Verification Update", bodyAr: "لم يتم قبول الطلب الحالي؛ يرجى مراجعة وضوح الصور وإعادة الإرسال.", bodyEn: "Verification request declined." });
        showToast(t("reqStatusRejected"));
        await loadAllData();
      })
    );
    return;
  }

  if (s.adminSubTab === "wallet") {
    const ops = s.adminWalletReqs.filter((w) => w.requestType !== "course_booking");
    if (!ops.length) { sub.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`; return; }
    sub.innerHTML = ops.map((w) => `
      <div class="admin-audit-card">
        <div class="applicant-head">
          <div>
            <div style="font-weight:800;color:var(--navy)">${w.requestType === "withdrawal" ? "⬇️ طلب سحب" : w.requestType === "subscription_payment" ? "⭐ اشتراك / تمييز" : "⬆️ طلب شحن"}: ${w.amountEGP} ${t("egp")}</div>
            <div class="muted-xs">${escapeHtml(w.userName || w.userEmail)} • ${escapeHtml(w.method || "")} • ${escapeHtml(w.reference || w.destination || "")}</div>
          </div>
          ${getReqStatusBadge(w.status)}
        </div>
        ${w.proofBase64 ? `<img src="${w.proofBase64}" class="doc-preview-img btn-zoom-proof" alt="Proof" />` : ""}
        ${w.status === "pending" ? `<div class="actions-row"><button class="btn-success btn-adm-approve-wal" data-id="${w.id}">${t("adminApproveBtn")}</button><button class="btn-danger-outline btn-adm-reject-wal" data-id="${w.id}">${t("adminRejectBtn")}</button></div>` : ""}
      </div>
    `).join("");

    sub.querySelectorAll(".btn-zoom-proof").forEach((img) => img.addEventListener("click", () => openImageLightbox(img.src)));
    sub.querySelectorAll(".btn-adm-approve-wal").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const w = ops.find((x) => x.id === btn.dataset.id);
        if (!w) return;
        btn.disabled = true;
        try {
          const uSnap = await getDoc(doc(db, "users", w.userId));
          const curBal = Number(uSnap.data()?.balanceEGP || 0);
          const amt = Number(w.amountEGP || 0);
          if (w.requestType === "withdrawal") {
            if (curBal < amt) { showToast("رصيد المستخدم الحالي غير كافٍ."); btn.disabled = false; return; }
            await updateDoc(doc(db, "users", w.userId), { balanceEGP: curBal - amt });
            await updateDoc(doc(db, "wallet_requests", w.id), { status: "approved" });
            sendNotification({ userId: w.userId, type: "withdrawal_approved", titleAr: "تم تنفيذ طلب السحب ✓", titleEn: "Withdrawal Approved ✓", bodyAr: `تم تحويل ${amt} ج.م إلى (${w.destination || w.reference}).`, bodyEn: `${amt} EGP transferred.` });
          } else if (w.requestType === "topup") {
            await updateDoc(doc(db, "users", w.userId), { balanceEGP: curBal + amt });
            await updateDoc(doc(db, "wallet_requests", w.id), { status: "approved" });
            sendNotification({ userId: w.userId, type: "topup_approved", titleAr: "تم إضافة رصيد لمحفظتك ✓", titleEn: "Wallet Credited ✓", bodyAr: `تمت إضافة ${amt} ج.م لمحفظتك على آفاق.`, bodyEn: `${amt} EGP added to your wallet.` });
          }
          showToast(t("reqStatusApproved"));
          await loadAllData();
        } catch (err) { showToast(err.message); btn.disabled = false; }
      })
    );
    sub.querySelectorAll(".btn-adm-reject-wal").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const w = ops.find((x) => x.id === btn.dataset.id);
        await updateDoc(doc(db, "wallet_requests", btn.dataset.id), { status: "rejected" });
        if (w) sendNotification({ userId: w.userId, type: "wallet_rejected", titleAr: "تحديث على طلب المحفظة", titleEn: "Wallet Update", bodyAr: `تم رفض الطلب بقيمة ${w.amountEGP} ج.م.`, bodyEn: `Request of ${w.amountEGP} EGP declined.` });
        showToast(t("reqStatusRejected"));
        await loadAllData();
      })
    );
    return;
  }

  if (s.adminSubTab === "courses") {
    if (!s.adminPendingCourses.length) { sub.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`; return; }
    sub.innerHTML = s.adminPendingCourses.map((c) => `
      <div class="admin-audit-card">
        <div class="applicant-head">
          <div>
            <div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(c.title))}</div>
            <div class="muted-xs" style="font-weight:700;color:var(--navy)">👨‍🏫 ${escapeHtml(formatCourseProviderLine(c))}</div>
            <div class="muted-xs">${escapeHtml(c.trainerEmail || "")} • 📅 ${escapeHtml(c.startDate || "")} • 💰 ${c.priceEGP || 0} ${t("egp")}</div>
          </div>
          ${getReqStatusBadge("pending")}
        </div>
        <div class="job-desc">${escapeHtml(getLocalizedText(c.body))}</div>
        <div class="actions-row">
          <button class="btn-success btn-adm-edit-approve-crs" data-id="${c.id}">تعديل وموافقة ونشر باسم آفاق ✓</button>
          <button class="btn-danger-outline btn-adm-reject-crs" data-id="${c.id}">${t("adminRejectBtn")}</button>
        </div>
      </div>
    `).join("");

    sub.querySelectorAll(".btn-adm-edit-approve-crs").forEach((btn) =>
      btn.addEventListener("click", () => { const c = s.adminPendingCourses.find((x) => x.id === btn.dataset.id); if (c) openAdminEditCourseModal(c, true); })
    );
    sub.querySelectorAll(".btn-adm-reject-crs").forEach((btn) =>
      btn.addEventListener("click", async () => {
        const c = s.adminPendingCourses.find((x) => x.id === btn.dataset.id);
        await updateDoc(doc(db, "home_posts", btn.dataset.id), { approvalStatus: "rejected", cancelled: true });
        if (c?.trainerId) sendNotification({ userId: c.trainerId, type: "trainer_course_rejected", titleAr: "تحديث بخصوص الكورس المرسل", titleEn: "Submitted Course Update", bodyAr: `لم تتم الموافقة على نشر كورس (${c.title?.ar || ""}).`, bodyEn: `Course (${c.title?.en || ""}) was not approved.` });
        showToast(t("reqStatusRejected"));
        await loadAllData();
      })
    );
    return;
  }

  if (s.adminSubTab === "manpower") {
    if (!s.adminManpowerReqs.length) { sub.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`; return; }
    sub.innerHTML = s.adminManpowerReqs.map((m) => `
      <div class="admin-audit-card">
        <div class="applicant-head">
          <div><div style="font-weight:800;color:var(--navy)">${escapeHtml(m.neededSpec)} (×${m.count || 1})</div><div class="muted-xs">${escapeHtml(m.companyName)} • 📞 ${escapeHtml(m.phone)}</div></div>
          ${getReqStatusBadge(m.status)}
        </div>
        <div class="job-desc">${escapeHtml(m.details)}</div>
        <div class="contact-actions-bar">
          <button class="btn-contact btn-chat btn-chat-mp" data-uid="${m.userId}" data-name="${escapeHtml(m.companyName)}">💬 ${t("contactChat")}</button>
          <a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(m.phone)}">🟢 ${t("contactWhatsApp")}</a>
          <a class="btn-contact btn-call" href="tel:${escapeHtml(m.phone)}">📞 ${escapeHtml(m.phone)}</a>
        </div>
      </div>
    `).join("");
    sub.querySelectorAll(".btn-chat-mp").forEach((btn) => btn.addEventListener("click", () => startDirectChat(btn.dataset.uid, btn.dataset.name)));
    return;
  }

  if (s.adminSubTab === "certs") {
    sub.innerHTML = `
      <div class="section-card" style="margin-top:0">
        <div class="section-title">🏅 ${t("issueCertTitle")}</div>
        <form id="issueCertForm" style="margin-top:10px">
          <div class="form-group"><label class="form-label">${t("issueCertEmail")}</label><input type="email" id="inpCertEmail" class="input" required placeholder="user@gmail.com" /></div>
          <div class="form-group"><label class="form-label">${t("issueCertStudentEn")}</label><input type="text" id="inpCertStudent" class="input" required /></div>
          <div class="form-group"><label class="form-label">${t("issueCertCourse")}</label><input type="text" id="inpCertCourse" class="input" required /></div>
          <button type="submit" id="btnIssueCert" class="btn-primary full-width">${t("issueCertBtn")}</button>
        </form>
      </div>
    `;
    document.getElementById("issueCertForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("btnIssueCert");
      btn.disabled = true;
      const email = document.getElementById("inpCertEmail").value.trim().toLowerCase();
      const studentName = document.getElementById("inpCertStudent").value.trim();
      const courseTitle = document.getElementById("inpCertCourse").value.trim();
      const code = `AFAQ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const issueDate = new Date().toISOString().slice(0, 10);
      try {
        await setDoc(doc(db, "certificates", code), { code, studentEmail: email, studentNameEn: studentName, courseTitleEn: courseTitle, issueDate, createdAt: serverTimestamp() });
        const uSnap = await getDocs(query(collection(db, "users"), where("email", "==", email)));
        if (!uSnap.empty) {
          const uDoc = uSnap.docs[0];
          const existingCerts = Array.isArray(uDoc.data().afaqCertificates) ? uDoc.data().afaqCertificates : [];
          existingCerts.unshift({ code, courseTitle, issueDate });
          await updateDoc(doc(db, "users", uDoc.id), { afaqCertificates: existingCerts });
          sendNotification({ userId: uDoc.id, type: "cert_issued", titleAr: "مبروك! صدرت شهادتك على آفاق 🏅", titleEn: "Verified Certificate Issued 🏅", bodyAr: `تمت إضافة شهادة (${courseTitle}) بكود (${code}) في بورتفوليوك.`, bodyEn: `Certificate (${courseTitle}) added to your portfolio.` });
        }
        showToast(`${t("certIssuedSuccess")} (${code})`);
        document.getElementById("issueCertForm").reset();
      } catch (err) { showToast(err.message); } finally { btn.disabled = false; }
    });
    return;
  }

  sub.innerHTML = `
    <div class="section-card" style="margin-top:0">
      <div class="section-title">🔔 ${t("sendNotifTitle")}</div>
      <form id="adminSendNotifForm" style="margin-top:8px">
        <div class="form-group"><label class="form-label">${t("notifTargetLabel")}</label><input type="text" id="inpNotifTarget" class="input" required value="ALL" /></div>
        <div class="form-group"><label class="form-label">${t("notifTitleLabel")}</label><input type="text" id="inpNotifTitle" class="input" required /></div>
        <div class="form-group"><label class="form-label">${t("notifBodyLabel")}</label><textarea id="inpNotifBody" class="textarea" required></textarea></div>
        <div class="form-group">
          <label class="form-label">وجهة الإشعار عند الضغط عليه</label>
          <select id="inpNotifRouteTab" class="select-input">
            <option value="home">الصفحة الرئيسية</option>
            <option value="jobs">قسم الوظائف</option>
            <option value="courses">الكورسات والتدريب</option>
            <option value="requests">طلباتي</option>
            <option value="wallet">المحفظة</option>
          </select>
        </div>
        <button type="submit" id="btnAdminSendNotif" class="btn-primary full-width">${t("sendBtn")}</button>
      </form>
    </div>

    <div class="section-card">
      <div class="section-title">🏦 إعدادات التحويل، الفيسبوك، وتمييز الإعلانات</div>
      <form id="transferSettingsForm" style="margin-top:8px">
        <div class="form-group"><label class="form-label">${t("methodInstaPay")}</label><input type="text" id="inpSetInsta" class="input" value="${escapeHtml(s.transferSettings.instapay)}" required /></div>
        <div class="form-group"><label class="form-label">${t("methodEWallet")}</label><input type="text" id="inpSetWallet" class="input" value="${escapeHtml(s.transferSettings.ewallet)}" required /></div>
        <div class="form-group"><label class="form-label">${t("methodBank")}</label><input type="text" id="inpSetBank" class="input" value="${escapeHtml(s.transferSettings.bank)}" required /></div>
        <div class="form-group"><label class="form-label">رابط صفحة فيسبوك الخاصة بآفاق</label><input type="url" id="inpSetFb" class="input" placeholder="https://facebook.com/..." value="${escapeHtml(s.transferSettings.facebookUrl || "")}" /></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">سعر تمييز الإعلان (ج.م)</label><input type="number" id="inpSetFeatPrice" class="input" min="0" value="${Number(s.transferSettings.featuredPriceEGP ?? 50)}" required /></div>
          <div class="form-group"><label class="form-label">مدة التمييز (بالأيام)</label><input type="number" id="inpSetFeatDays" class="input" min="1" value="${Number(s.transferSettings.featuredDays ?? 7)}" required /></div>
        </div>
        <button type="submit" id="btnSaveTransferSettings" class="btn-gold full-width">${t("saveBtn")}</button>
      </form>
    </div>
  `;

  document.getElementById("adminSendNotifForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const targetRaw = document.getElementById("inpNotifTarget").value.trim();
    const title = document.getElementById("inpNotifTitle").value.trim();
    const msgBody = document.getElementById("inpNotifBody").value.trim();
    const destChoice = document.getElementById("inpNotifRouteTab").value;
    let route = { tab: "home" };
    if (destChoice === "jobs") route = { tab: "jobs", jobsTab: "afaq" };
    else if (destChoice === "courses") route = { tab: "agencies", officeType: "courses" };
    else if (destChoice === "requests") route = { tab: "requests" };
    else if (destChoice === "wallet") route = { tab: "account", subTab: "wallet" };

    let targetUid = "ALL";
    if (targetRaw.toUpperCase() !== "ALL") {
      const uSnap = await getDocs(query(collection(db, "users"), where("email", "==", targetRaw.toLowerCase())));
      if (uSnap.empty) return showToast("لم يتم العثور على مستخدم بهذا الإيميل.");
      targetUid = uSnap.docs[0].id;
    }
    await sendNotification({ userId: targetUid, type: "admin_broadcast", titleAr: title, titleEn: title, bodyAr: msgBody, bodyEn: msgBody, route });
    showToast(t("notifSentSuccess"));
    document.getElementById("adminSendNotifForm").reset();
    document.getElementById("inpNotifTarget").value = "ALL";
  });

  document.getElementById("transferSettingsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const updated = {
      instapay: document.getElementById("inpSetInsta").value.trim(),
      ewallet: document.getElementById("inpSetWallet").value.trim(),
      bank: document.getElementById("inpSetBank").value.trim(),
      facebookUrl: document.getElementById("inpSetFb").value.trim(),
      featuredPriceEGP: Number(document.getElementById("inpSetFeatPrice").value || 50),
      featuredDays: Number(document.getElementById("inpSetFeatDays").value || 7),
      updatedAtMs: Date.now()
    };
    await setDoc(doc(db, "settings", "transfer_accounts"), updated, { merge: true });
    s.transferSettings = updated;
    showToast(t("savedSuccess"));
    renderHomeTab();
  });
}

async function openAtsModal(job) {
  const { t, getLocalizedText } = core();
  s.currentAtsJob = job;
  document.getElementById("atsModalTitle").textContent = `${t("viewApplicants")} — ${getLocalizedText(job.title)}`;
  document.getElementById("btnBulkPrintCVs").textContent = t("bulkPrintCVs");
  document.getElementById("btnExportExcel").textContent = t("exportExcel");
  document.getElementById("atsApplicantsList").innerHTML = `<p class="muted-sm">...</p>`;
  document.getElementById("atsModal").classList.remove("hidden");
  try {
    const snap = await getDocs(query(collection(db, "applications"), where("jobId", "==", job.id)));
    s.currentAtsApplicants = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    renderAtsApplicants();
  } catch (err) {
    document.getElementById("atsApplicantsList").innerHTML = `<p class="error-msg">${err.message}</p>`;
  }
}

function renderAtsApplicants() {
  const listEl = document.getElementById("atsApplicantsList");
  const { t, escapeHtml, getLocalizedText, sendNotification } = core();
  const apps = s.currentAtsApplicants;
  if (!apps.length) { listEl.innerHTML = `<p class="muted-sm">${t("noApplicantsYet")}</p>`; return; }
  listEl.innerHTML = apps.map((app, idx) => {
    const pf = app.portfolioSnapshot || {};
    return `
      <div class="applicant-card">
        <div class="applicant-head">
          <div>
            <div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(pf.fullName))}</div>
            <div class="muted-xs">${escapeHtml(getLocalizedText(pf.jobTitle))} • ${pf.experienceYears || 0} ${t("yearsExp")}</div>
            <div class="muted-xs">📞 ${escapeHtml(pf.phone || "")} • ${escapeHtml(app.applicantEmail || "")}</div>
          </div>
          ${getReqStatusBadge(app.status)}
        </div>
        <div class="actions-row">
          <button class="btn-outline btn-sm btn-view-app-cv" data-idx="${idx}">${t("viewCVBtn")}</button>
          <button class="btn-contact btn-chat btn-chat-applicant" data-uid="${app.applicantId}" data-name="${escapeHtml(getLocalizedText(pf.fullName))}">💬 ${t("contactChat")}</button>
        </div>
        <div class="applicant-controls">
          <select class="select-input app-status-select" data-app-id="${app.id}">
            <option value="new" ${app.status === "new" ? "selected" : ""}>${t("statusNew")}</option>
            <option value="interview" ${app.status === "interview" ? "selected" : ""}>${t("statusInterview")}</option>
            <option value="hired" ${app.status === "hired" ? "selected" : ""}>${t("statusHired")}</option>
            <option value="rejected" ${app.status === "rejected" ? "selected" : ""}>${t("statusRejected")}</option>
          </select>
          <input type="text" class="input app-note-input" style="margin-bottom:0" data-app-id="${app.id}" placeholder="${t("interviewNotePlaceholder")}" value="${escapeHtml(app.agencyNote || "")}" />
          <button class="btn-primary btn-sm btn-save-app-status" data-app-id="${app.id}">${t("updateStatus")}</button>
        </div>
      </div>
    `;
  }).join("");

  listEl.querySelectorAll(".btn-view-app-cv").forEach((btn) =>
    btn.addEventListener("click", () => {
      const app = apps[Number(btn.dataset.idx)];
      if (app?.portfolioSnapshot) openSingleCVPreview(app.portfolioSnapshot, app.applicantEmail, app.afaqCertificates || []);
    })
  );
  listEl.querySelectorAll(".btn-chat-applicant").forEach((btn) =>
    btn.addEventListener("click", () => { document.getElementById("atsModal")?.classList.add("hidden"); startDirectChat(btn.dataset.uid, btn.dataset.name); })
  );
  listEl.querySelectorAll(".btn-save-app-status").forEach((btn) =>
    btn.addEventListener("click", async () => {
      const appId = btn.dataset.appId;
      const newStatus = listEl.querySelector(`.app-status-select[data-app-id="${appId}"]`).value;
      const note = listEl.querySelector(`.app-note-input[data-app-id="${appId}"]`).value.trim();
      await updateDoc(doc(db, "applications", appId), { status: newStatus, agencyNote: note });
      const app = apps.find((a) => a.id === appId);
      if (app) {
        app.status = newStatus;
        app.agencyNote = note;
        sendNotification({
          userId: app.applicantId, type: "application_status",
          titleAr: "تحديث على طلب التوظيف", titleEn: "Job Application Status Update",
          bodyAr: `${app.jobTitle?.ar || ""} — الحالة: ${newStatus}${note ? ` (${note})` : ""}`,
          bodyEn: `${app.jobTitle?.en || ""} — Status: ${newStatus}${note ? ` (${note})` : ""}`
        });
      }
      core().showToast(t("statusUpdated"));
      renderAtsApplicants();
    })
  );
}

function handleBulkPrintCVs() {
  const { t, showToast } = core();
  if (!s.currentAtsApplicants.length) return showToast(t("noApplicantsYet"));
  document.getElementById("printContainer").innerHTML = s.currentAtsApplicants
    .map((app, i) => `<div class="${i < s.currentAtsApplicants.length - 1 ? "cv-page-break" : ""}">${buildCVHtml(app.portfolioSnapshot || {}, app.applicantEmail, app.afaqCertificates || [])}</div>`)
    .join("");
  window.print();
}

function handleExportExcel() {
  const { state, t, getLocalizedText, showToast } = core();
  if (!s.currentAtsApplicants.length) return showToast(t("noApplicantsYet"));
  const csvCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
  const headers = [t("fullName"), t("jobTitleLabel"), t("specialtyLabel"), t("experienceYears"), t("cityLabel"), t("phoneLabel"), t("email"), "Status", t("interviewNoteLabel")];
  const rows = s.currentAtsApplicants.map((app) => {
    const pf = app.portfolioSnapshot || {};
    return [getLocalizedText(pf.fullName, state.lang), getLocalizedText(pf.jobTitle, state.lang), t(pf.specialty || "specOther"), pf.experienceYears || 0, getLocalizedText(pf.city, state.lang), pf.phone || "", app.applicantEmail || "", app.status || "new", app.agencyNote || ""].map(csvCell).join(",");
  });
  const blob = new Blob(["\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `afaq-applicants-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

async function loadAllData() {
  renderHomeTab();
  renderAgenciesTab();
  renderRequestsTab();
  renderJobsTab();
  renderChatTab();
  renderAccountExtras();

  try {
    const [homeSnap, agPagesSnap, agPostsSnap, jobsSnap, reviewsSnap, setSnap] = await Promise.all([
      getDocs(collection(db, "home_posts")),
      getDocs(collection(db, "agency_pages")),
      getDocs(collection(db, "agency_posts")),
      getDocs(collection(db, "jobs")),
      getDocs(collection(db, "reviews")),
      getDoc(doc(db, "settings", "transfer_accounts"))
    ]);
    s.homePosts = homeSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    s.agencyPages = agPagesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    s.agencyPosts = agPostsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    s.jobs = jobsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    s.reviews = reviewsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    if (setSnap.exists()) s.transferSettings = { ...s.transferSettings, ...setSnap.data() };
  } catch (err) {
    console.error("Load public data error:", err);
  }

  const user = core().state.user;
  s.myApplications = [];
  s.appliedJobIds = new Set();
  s.myWalletRequests = [];
  s.myAgencyRequests = [];
  s.adminVerifyReqs = [];
  s.adminWalletReqs = [];
  s.adminManpowerReqs = [];
  s.adminPendingCourses = [];

  if (user) {
    try {
      const [appSnap, walSnap, agReqSnap] = await Promise.all([
        getDocs(query(collection(db, "applications"), where("applicantId", "==", user.uid))),
        getDocs(query(collection(db, "wallet_requests"), where("userId", "==", user.uid))),
        getDocs(query(collection(db, "agency_requests"), where("userId", "==", user.uid)))
      ]);
      s.myApplications = appSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      s.myApplications.forEach((a) => s.appliedJobIds.add(a.jobId));
      s.myWalletRequests = walSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      s.myAgencyRequests = agReqSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    } catch (_) {}

    if (isSuperAdmin()) {
      s.adminPendingCourses = s.homePosts.filter((c) => c.type === "course" && c.approvalStatus === "pending");
      try {
        const [allAgReqs, allWalReqs] = await Promise.all([
          getDocs(collection(db, "agency_requests")),
          getDocs(collection(db, "wallet_requests"))
        ]);
        const agList = allAgReqs.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        s.adminVerifyReqs = agList.filter((x) => x.requestType === "office_verify");
        s.adminManpowerReqs = agList.filter((x) => x.requestType === "manpower");
        s.adminWalletReqs = allWalReqs.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      } catch (_) {}
    }
  }

  renderHomeTab();
  renderAgenciesTab();
  renderRequestsTab();
  renderJobsTab();
  renderChatTab();
  renderAccountExtras();
}

export function initStep3() {
  if (!s.initialized) {
    injectElements();
    s.initialized = true;
  }
  if (core()?.state?.user) startChatsListener();
  else stopChatListeners();
  loadAllData();
}

export function refreshStep3Language() {
  renderHomeTab();
  renderAgenciesTab();
  renderRequestsTab();
  renderJobsTab();
  renderChatTab();
  renderAccountExtras();
}

window.AfaqStep3 = {
  init: initStep3,
  refreshLanguage: refreshStep3Language,
  reload: loadAllData,
  navigateFromNotification
};
