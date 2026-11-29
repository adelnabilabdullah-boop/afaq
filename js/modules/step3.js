import { db, SUPER_ADMIN_EMAIL } from "../config/firebase.js";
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
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  SEED_SEEKERS,
  SEED_COURSES,
  SEED_ADVICE,
  SEED_FEATURED,
  SEED_AGENCIES,
  SEED_AGENCY_POSTS,
  SEED_SERVICES,
  SEED_AFAQ_JOBS
} from "../data/seedData.js";
import { ALL_SPECIALTY_KEYS, WORLD_PROFESSIONS, EXTRA_SEEKERS } from "../data/professions.js";

const PASSPORT_STATUSES = [
  { value: "valid", key: "passportValid" },
  { value: "expired", key: "passportExpired" },
  { value: "none", key: "passportNone" }
];

const s = {
  // التبويبات الداخلية
  agenciesSubTab: "posts", // posts | pages | services
  selectedAgencyId: null,
  jobsSubTab: "afaq", // afaq | seekers | ats
  accountSubTab: "portfolio", // portfolio | requests | wallet | verify | admin
  adminSubTab: "verify", // verify | wallet | manpower

  // البيانات
  homePosts: [],
  agencyPages: [],
  agencyPosts: [],
  jobs: [],
  myApplications: [],
  appliedJobIds: new Set(),
  myWalletRequests: [],
  myAgencyRequests: [],
  adminVerifyReqs: [],
  adminWalletReqs: [],
  adminManpowerReqs: [],

  // حالات مؤقتة
  currentAtsJob: null,
  currentAtsApplicants: [],
  tempPhotoBase64: "",
  verifyDocs: {
    idCard: { img: "", ocrRaw: "", ocrNum: "", val: "", edited: false },
    cr: { img: "", ocrRaw: "", ocrNum: "", val: "", expiry: "", edited: false },
    tax: { img: "", ocrRaw: "", ocrNum: "", val: "", edited: false },
    license: { img: "", ocrRaw: "", ocrNum: "", val: "", edited: false }
  },
  postModalMode: "afaq", // afaq | agency | seeker
  initialized: false
};

const core = () => window.AfaqCore;
const isSuperAdmin = () => (core()?.state?.user?.email?.toLowerCase() || "") === SUPER_ADMIN_EMAIL;
const isVerifiedAgency = () => core()?.state?.userData?.role === "agency" && Boolean(core()?.state?.userData?.verified);
const canPostAgencyAd = () => isSuperAdmin() || isVerifiedAgency();

// ===== أدوات مساعدة (ضغط الصور + تحميل Tesseract OCR عند الحاجة فقط) =====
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

function buildProfessionsDatalistHtml(lang) {
  return WORLD_PROFESSIONS.map((p) => {
    const label = lang === "ar" ? p.ar : p.en;
    return `<option value="${label}"></option>`;
  }).join("");
}

function formatWhatsAppUrl(phone, text = "") {
  let clean = String(phone || "").replace(/\D/g, "");
  if (clean.startsWith("01") && clean.length === 11) clean = "2" + clean;
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
}

// ===== حقن النوافذ المنبثقة وحاوية الطباعة A4 =====
function injectElements() {
  if (document.getElementById("printContainer")) return;

  const printDiv = document.createElement("div");
  printDiv.id = "printContainer";
  document.body.appendChild(printDiv);

  const datalist = document.createElement("datalist");
  datalist.id = "worldProfessionsList";
  document.body.appendChild(datalist);

  const modals = document.createElement("div");
  modals.innerHTML = `
    <!-- نافذة معاينة وطباعة CV (A4) -->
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

    <!-- نافذة نشر وظيفة / إعلان مكتب / باحث عن عمل -->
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
              <input type="text" id="inpJobRole" list="worldProfessionsList" class="input" required />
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

    <!-- نافذة طلب عمالة / متخصصين من آفاق -->
    <div id="manpowerModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3 id="manpowerModalTitle"></h3>
          <button class="close-modal" data-close-s3="manpowerModal">✕</button>
        </div>
        <div class="ats-modal-body">
          <p class="muted-sm" id="manpowerModalDesc"></p>
          <form id="manpowerForm">
            <div class="form-group">
              <label class="form-label" id="lblReqComp"></label>
              <input type="text" id="inpReqComp" class="input" required />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" id="lblReqSpec"></label>
                <input type="text" id="inpReqSpec" list="worldProfessionsList" class="input" required />
              </div>
              <div class="form-group">
                <label class="form-label" id="lblReqCount"></label>
                <input type="number" id="inpReqCount" class="input" min="1" value="1" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" id="lblReqPhone"></label>
              <input type="tel" id="inpReqPhone" class="input" required />
            </div>
            <div class="form-group">
              <label class="form-label" id="lblReqDetails"></label>
              <textarea id="inpReqDetails" class="textarea" required></textarea>
            </div>
            <button type="submit" id="btnSubmitManpower" class="btn-primary full-width"></button>
          </form>
        </div>
      </div>
    </div>

    <!-- نافذة إضافة منشور للصفحة الرئيسية (للأدمن فقط) -->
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
            <div class="form-group">
              <label class="form-label">العنوان / Title</label>
              <input type="text" id="inpHomeTitle" class="input" required />
            </div>
            <div id="homeCourseExtra" class="form-row hidden">
              <div class="form-group">
                <label class="form-label">تاريخ البدء / Start Date</label>
                <input type="date" id="inpHomeStart" class="input" value="2027-01-15" />
              </div>
              <div class="form-group">
                <label class="form-label">السعر (ج.م) / Price</label>
                <input type="number" id="inpHomePrice" class="input" value="500" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">التفاصيل / Details</label>
              <textarea id="inpHomeBody" class="textarea" required></textarea>
            </div>
            <button type="submit" id="btnSubmitHomePost" class="btn-primary full-width"></button>
          </form>
        </div>
      </div>
    </div>

    <!-- نافذة إدارة المتقدمين (ATS) -->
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
      document.getElementById(btn.dataset.closeS3).classList.add("hidden");
    });
  });

  document.getElementById("inpHomeType").addEventListener("change", (e) => {
    document.getElementById("homeCourseExtra").classList.toggle("hidden", e.target.value !== "course");
  });

  document.getElementById("postJobForm").addEventListener("submit", handlePostJobSubmit);
  document.getElementById("manpowerForm").addEventListener("submit", handleManpowerSubmit);
  document.getElementById("homePostForm").addEventListener("submit", handleHomePostSubmit);
  document.getElementById("btnBulkPrintCVs").addEventListener("click", handleBulkPrintCVs);
  document.getElementById("btnExportExcel").addEventListener("click", handleExportExcel);
}

// ===== 1. قالب الـ CV الرسمي A4 (أبيض وأسود نضيف) =====
function buildCVHtml(portfolio, email = "", lang = core().state.lang) {
  const { t, escapeHtml, getLocalizedText } = core();
  const dir = lang === "ar" ? "rtl" : "ltr";

  const name = escapeHtml(getLocalizedText(portfolio.fullName, lang));
  const title = escapeHtml(getLocalizedText(portfolio.jobTitle, lang));
  const city = escapeHtml(getLocalizedText(portfolio.city, lang));
  const bio = escapeHtml(getLocalizedText(portfolio.bio, lang));
  const skillsList = getLocalizedText(portfolio.skills, lang)
    .split(/[،,]/)
    .map((x) => x.trim())
    .filter(Boolean);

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
          <div class="cv-contact">
            ${phone}${phone && finalEmail ? " • " : ""}${finalEmail}${city ? ` • ${city}` : ""}
          </div>
        </div>
        ${portfolio.photoBase64 ? `<img src="${portfolio.photoBase64}" class="cv-photo" alt="Photo" />` : ""}
      </div>
      <div class="cv-grid">
        <div><strong>${t("specialtyLabel")}:</strong> ${escapeHtml(specLabel)}</div>
        <div><strong>${t("experienceYears")}:</strong> ${escapeHtml(portfolio.experienceYears || 0)} ${t("yearsExp")}</div>
        <div><strong>${t("cityLabel")}:</strong> ${city || "-"}</div>
        <div><strong>${t("passportStatus")}:</strong> ${escapeHtml(t(passportObj.key))}</div>
      </div>
      ${bio ? `<div class="cv-section"><div class="cv-section-title">${t("bioLabel")}</div><div class="cv-text">${bio}</div></div>` : ""}
      ${skillsList.length ? `<div class="cv-section"><div class="cv-section-title">${t("skillsLabel")}</div><div class="cv-skills">${skillsList.map((sk) => `<span class="cv-skill-item">${escapeHtml(sk)}</span>`).join("")}</div></div>` : ""}
    </div>
  `;
}

function openSingleCVPreview(portfolio, email = "") {
  const { t } = core();
  const html = buildCVHtml(portfolio, email);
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

function openManpowerModal() {
  const { state, t, showToast } = core();
  if (!state.user) {
    showToast(t("loginToApply"));
    document.getElementById("authModal")?.classList.remove("hidden");
    return;
  }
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
  const { state, t, showToast } = core();
  const btn = document.getElementById("btnSubmitManpower");
  btn.disabled = true;
  try {
    await addDoc(collection(db, "agency_requests"), {
      requestType: "manpower",
      userId: state.user.uid,
      userEmail: state.user.email,
      companyName: document.getElementById("inpReqComp").value.trim(),
      neededSpec: document.getElementById("inpReqSpec").value.trim(),
      count: Number(document.getElementById("inpReqCount").value || 1),
      phone: document.getElementById("inpReqPhone").value.trim(),
      details: document.getElementById("inpReqDetails").value.trim(),
      status: "pending",
      createdAt: serverTimestamp(),
      createdAtMs: Date.now()
    });
    document.getElementById("manpowerModal").classList.add("hidden");
    showToast(t("manpowerReqSent"));
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
  }
}

// ===== 2. تبويب الرئيسية (منشورات الأدمن فقط: نصائح + كورسات + إعلانات مميزة في الآخر) =====
function renderHomeTab() {
  const container = document.getElementById("homeDynamicContent");
  if (!container) return;

  const { state, t, escapeHtml, getLocalizedText } = core();
  const allHome = [...s.homePosts, ...SEED_ADVICE, ...SEED_COURSES, ...SEED_FEATURED];
  const advices = allHome.filter((x) => x.type === "advice");
  const courses = allHome.filter((x) => x.type === "course");
  const featured = allHome.filter((x) => x.type === "featured");

  container.innerHTML = `
    <!-- زر طلب عمالة / متخصصين من آفاق (متاح للجميع) -->
    <div class="manpower-cta-card">
      <div>
        <div style="font-size:15px;font-weight:800">${t("requestManpowerBtn")}</div>
        <p>${t("requestManpowerDesc")}</p>
      </div>
      <button id="btnHomeManpower" class="btn-gold">${t("requestManpowerBtn")}</button>
    </div>

    ${isSuperAdmin() ? `
      <div style="margin-bottom:14px">
        <button id="btnOpenHomePost" class="btn-primary full-width">${t("addHomePostBtn")}</button>
      </div>
    ` : ""}

    <!-- 1. نصائح السفر والتوظيف -->
    <div class="home-block">
      <div class="home-block-title"><span>💡 ${t("homeAdviceTitle")}</span></div>
      ${advices.map((a) => `
        <div class="advice-card">
          <h3>${escapeHtml(getLocalizedText(a.title))}</h3>
          <p>${escapeHtml(getLocalizedText(a.body))}</p>
          ${isSuperAdmin() && !a.isSeed ? `<button class="btn-danger-outline btn-del-home" style="margin-top:6px" data-id="${a.id}">${t("deleteJob")}</button>` : ""}
        </div>
      `).join("")}
    </div>

    <!-- 2. الكورسات والتدريبات المعتمدة -->
    <div class="home-block">
      <div class="home-block-title"><span>🎓 ${t("homeCoursesTitle")}</span></div>
      ${courses.map((c) => `
        <div class="course-card">
          <h3>${escapeHtml(getLocalizedText(c.title))}</h3>
          <div class="course-meta">
            <span class="job-tag">📅 ${t("courseStarts")} ${escapeHtml(c.startDate || "2027-01-15")}</span>
            ${c.duration ? `<span class="job-tag">⏱ ${escapeHtml(getLocalizedText(c.duration))}</span>` : ""}
          </div>
          <p class="job-desc">${escapeHtml(getLocalizedText(c.body))}</p>
          <div class="course-prices">
            <div>
              ${c.marketPriceEGP ? `<div class="price-old">${t("marketPriceLabel")} ${c.marketPriceEGP} ${t("egp")}</div>` : ""}
              <div class="price-new">${t("afaqPriceLabel")} ${c.priceEGP || 0} ${t("egp")}</div>
            </div>
            <div class="actions-row" style="margin-top:0">
              <button class="btn-primary btn-sm btn-enroll-course" data-id="${c.id}" data-price="${c.priceEGP || 0}" data-title="${escapeHtml(getLocalizedText(c.title))}">${t("enrollNowBtn")}</button>
              ${isSuperAdmin() && !c.isSeed ? `<button class="btn-danger-outline btn-del-home" data-id="${c.id}">${t("deleteJob")}</button>` : ""}
            </div>
          </div>
        </div>
      `).join("")}
    </div>

    <!-- 3. الإعلانات المميزة (في الآخر تحت) -->
    <div class="home-block">
      <div class="home-block-title"><span>⭐ ${t("homeFeaturedTitle")}</span></div>
      ${featured.map((f) => `
        <div class="featured-card">
          <h3>⭐ ${escapeHtml(getLocalizedText(f.title))}</h3>
          <p>${escapeHtml(getLocalizedText(f.body))}</p>
          ${isSuperAdmin() && !f.isSeed ? `<button class="btn-danger-outline btn-del-home" style="margin-top:6px" data-id="${f.id}">${t("deleteJob")}</button>` : ""}
        </div>
      `).join("")}
    </div>
  `;

  document.getElementById("btnHomeManpower")?.addEventListener("click", openManpowerModal);
  document.getElementById("btnOpenHomePost")?.addEventListener("click", () => {
    document.getElementById("homePostModalTitle").textContent = t("addHomePostBtn");
    document.getElementById("btnSubmitHomePost").textContent = t("publishJob");
    document.getElementById("homePostForm").reset();
    document.getElementById("homeCourseExtra").classList.add("hidden");
    document.getElementById("homePostModal").classList.remove("hidden");
  });

  container.querySelectorAll(".btn-del-home").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm(t("confirmDeleteJob"))) return;
      await deleteDoc(doc(db, "home_posts", btn.dataset.id));
      core().showToast(t("jobDeleted"));
      await loadAllData();
    });
  });

  container.querySelectorAll(".btn-enroll-course").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!state.user) {
        core().showToast(t("loginToApply"));
        document.getElementById("authModal")?.classList.remove("hidden");
        return;
      }
      if (!confirm(t("enrollConfirmMsg"))) return;
      const price = Number(btn.dataset.price || 0);
      const title = btn.dataset.title;
      try {
        await addDoc(collection(db, "wallet_requests"), {
          requestType: "course_booking",
          userId: state.user.uid,
          userEmail: state.user.email,
          userName: state.userData?.name || "",
          courseId: btn.dataset.id,
          courseTitle: title,
          amountEGP: price,
          method: "wallet",
          reference: `COURSE-${btn.dataset.id}`,
          status: "pending",
          createdAt: serverTimestamp(),
          createdAtMs: Date.now()
        });
        const bal = Number(state.userData?.balanceEGP || 0);
        core().showToast(bal >= price ? t("enrolledSuccess") : t("insufficientBalance"));
        await loadAllData();
      } catch (err) {
        core().showToast(err.message);
      }
    });
  });
}

async function handleHomePostSubmit(e) {
  e.preventDefault();
  const { t, createBilingualText, showToast } = core();
  const btn = document.getElementById("btnSubmitHomePost");
  btn.disabled = true;
  btn.textContent = t("translatingSaving");
  try {
    const type = document.getElementById("inpHomeType").value;
    const [titleBi, bodyBi] = await Promise.all([
      createBilingualText(document.getElementById("inpHomeTitle").value),
      createBilingualText(document.getElementById("inpHomeBody").value)
    ]);
    const payload = {
      type,
      title: titleBi,
      body: bodyBi,
      createdAt: serverTimestamp(),
      createdAtMs: Date.now()
    };
    if (type === "course") {
      payload.startDate = document.getElementById("inpHomeStart").value || "2027-01-15";
      payload.priceEGP = Number(document.getElementById("inpHomePrice").value || 0);
    }
    await addDoc(collection(db, "home_posts"), payload);
    document.getElementById("homePostModal").classList.add("hidden");
    showToast(t("jobPublished"));
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = t("publishJob");
  }
}

// ===== 3. تبويب مكاتب إلحاق العمالة وخدمات السفر =====
function renderAgenciesTab() {
  const tab = document.getElementById("tab-agencies");
  if (!tab) return;

  const { state, t, escapeHtml, getLocalizedText } = core();
  const allAgencies = [...s.agencyPages, ...SEED_AGENCIES];
  const allPosts = [...s.agencyPosts, ...SEED_AGENCY_POSTS];

  // لو المستخدم داخل على صفحة مكتب معين
  if (s.selectedAgencyId) {
    const ag = allAgencies.find((a) => a.id === s.selectedAgencyId);
    if (!ag) {
      s.selectedAgencyId = null;
      renderAgenciesTab();
      return;
    }
    const agPosts = allPosts.filter((p) => p.agencyId === ag.id);
    tab.innerHTML = `
      <button id="btnBackAgencies" class="btn-outline btn-sm" style="margin-bottom:12px">${t("backToAgencies")}</button>
      <div class="agency-profile-banner">
        <div class="agency-name-row">
          <h2 style="font-size:18px;color:#fff">${escapeHtml(getLocalizedText(ag.name))}</h2>
          ${ag.verified ? `<span class="blue-check">✓</span>` : ""}
        </div>
        <div style="font-size:12px;color:#F0D98C;margin-top:4px">
          ${ag.license ? `${t("licenseNo")} ${escapeHtml(ag.license)} • ` : ""}${escapeHtml(getLocalizedText(ag.city))}
        </div>
        <p>${escapeHtml(getLocalizedText(ag.about))}</p>
        ${ag.phone ? `
          <div class="actions-row">
            <a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(ag.phone)}">💬 ${t("contactWhatsApp")}</a>
            <a class="btn-contact btn-call" href="tel:${escapeHtml(ag.phone)}">📞 ${escapeHtml(ag.phone)}</a>
          </div>
        ` : ""}
      </div>
      <div class="home-block-title"><span>${t("subTabAgencyPosts")} (${agPosts.length})</span></div>
      <div id="singleAgencyPostsArea"></div>
    `;
    document.getElementById("btnBackAgencies").addEventListener("click", () => {
      s.selectedAgencyId = null;
      renderAgenciesTab();
    });
    renderAgencyPostsList(document.getElementById("singleAgencyPostsArea"), agPosts);
    return;
  }

  const prevQ = document.getElementById("agenciesSearchInput")?.value || "";
  const placeholder =
    s.agenciesSubTab === "posts"
      ? t("searchAgencyPostsPlaceholder")
      : s.agenciesSubTab === "pages"
        ? t("searchAgencyPagesPlaceholder")
        : t("searchServicesPlaceholder");

  tab.innerHTML = `
    <div class="jobs-toolbar">
      <h2 style="font-size:17px;color:var(--navy)">${t("agenciesTitle")}</h2>
      ${canPostAgencyAd() ? `<button id="btnOpenAgencyPost" class="btn-gold btn-sm">${t("postAgencyAdBtn")}</button>` : ""}
    </div>

    <div class="sub-tabs">
      <button class="sub-tab-btn ${s.agenciesSubTab === "posts" ? "active" : ""}" data-agtab="posts">${t("subTabAgencyPosts")}</button>
      <button class="sub-tab-btn ${s.agenciesSubTab === "pages" ? "active" : ""}" data-agtab="pages">${t("subTabAgencyPages")}</button>
      <button class="sub-tab-btn ${s.agenciesSubTab === "services" ? "active" : ""}" data-agtab="services">${t("subTabTravelServices")}</button>
    </div>

    <div class="search-box">
      <input type="text" id="agenciesSearchInput" placeholder="${placeholder}" value="${escapeHtml(prevQ)}" />
    </div>

    <div id="agenciesContentArea"></div>

    <div class="legal-notice">
      <strong>${t("legalTitle")}</strong>
      <span>${t("legalText")}</span>
    </div>
  `;

  tab.querySelectorAll("[data-agtab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      s.agenciesSubTab = btn.dataset.agtab;
      renderAgenciesTab();
    });
  });

  document.getElementById("btnOpenAgencyPost")?.addEventListener("click", () => {
    if (state.isAccountSuspended) {
      core().showToast(t("suspendedCantPost"));
      return;
    }
    openPostJobModal("agency");
  });

  const searchInp = document.getElementById("agenciesSearchInput");
  searchInp.addEventListener("input", () => renderAgenciesSubContent(searchInp.value));
  renderAgenciesSubContent(prevQ);
}

function renderAgenciesSubContent(searchQ = "") {
  const area = document.getElementById("agenciesContentArea");
  if (!area) return;

  const { t, escapeHtml, getLocalizedText } = core();
  const q = (searchQ || "").trim().toLowerCase();
  const allAgencies = [...s.agencyPages, ...SEED_AGENCIES];
  const allPosts = [...s.agencyPosts, ...SEED_AGENCY_POSTS];

  if (s.agenciesSubTab === "posts") {
    const filtered = allPosts.filter((p) => {
      const text = [p.title?.ar, p.title?.en, p.country?.ar, p.country?.en, p.agencyName?.ar, p.agencyName?.en, p.requirements?.ar, p.requirements?.en, t(p.specialty || "specOther")]
        .filter(Boolean).join(" ").toLowerCase();
      return text.includes(q);
    });
    renderAgencyPostsList(area, filtered);
    return;
  }

  if (s.agenciesSubTab === "pages") {
    const filtered = allAgencies.filter((a) => {
      const text = [a.name?.ar, a.name?.en, a.city?.ar, a.city?.en, a.license].filter(Boolean).join(" ").toLowerCase();
      return text.includes(q);
    });
    if (!filtered.length) {
      area.innerHTML = `<div class="card empty-state"><p>${t("noResults")}</p></div>`;
      return;
    }
    area.innerHTML = filtered.map((ag) => {
      const count = allPosts.filter((p) => p.agencyId === ag.id).length;
      return `
        <div class="job-card">
          <div class="job-card-head">
            <div>
              <div class="agency-name-row">
                <span class="job-title">${escapeHtml(getLocalizedText(ag.name))}</span>
                ${ag.verified ? `<span class="blue-check">✓</span>` : ""}
              </div>
              <div class="job-company">${ag.license ? `${t("licenseNo")} ${escapeHtml(ag.license)} • ` : ""}${escapeHtml(getLocalizedText(ag.city))}</div>
            </div>
            <span class="job-tag">${count} ${t("agencyPostsCount")}</span>
          </div>
          <p class="job-desc">${escapeHtml(getLocalizedText(ag.about))}</p>
          <button class="btn-primary btn-sm btn-open-ag-page" data-ag-id="${ag.id}">${t("openAgencyPage")}</button>
        </div>
      `;
    }).join("");

    area.querySelectorAll(".btn-open-ag-page").forEach((btn) => {
      btn.addEventListener("click", () => {
        s.selectedAgencyId = btn.dataset.agId;
        renderAgenciesTab();
      });
    });
    return;
  }

  // خدمات السفر (ترجمة، تصديقات، كشف طبي، طيران)
  const filteredSrv = SEED_SERVICES.filter((srv) => {
    const text = [srv.name.ar, srv.name.en, srv.category.ar, srv.category.en, srv.city.ar, srv.city.en, srv.details.ar, srv.details.en].join(" ").toLowerCase();
    return text.includes(q);
  });
  if (!filteredSrv.length) {
    area.innerHTML = `<div class="card empty-state"><p>${t("noResults")}</p></div>`;
    return;
  }
  area.innerHTML = filteredSrv.map((srv) => `
    <div class="job-card">
      <span class="service-cat-pill">${escapeHtml(getLocalizedText(srv.category))}</span>
      <div class="agency-name-row">
        <span class="job-title">${escapeHtml(getLocalizedText(srv.name))}</span>
        ${srv.verified ? `<span class="blue-check">✓</span>` : ""}
      </div>
      <div class="job-company">📍 ${escapeHtml(getLocalizedText(srv.city))}</div>
      <p class="job-desc">${escapeHtml(getLocalizedText(srv.details))}</p>
      <div class="contact-actions-bar">
        <a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(srv.phone)}">💬 ${t("contactWhatsApp")}</a>
        <a class="btn-contact btn-call" href="tel:${escapeHtml(srv.phone)}">📞 ${escapeHtml(srv.phone)}</a>
      </div>
    </div>
  `).join("");
}

function renderAgencyPostsList(container, posts) {
  const { t, escapeHtml, getLocalizedText } = core();
  if (!posts.length) {
    container.innerHTML = `<div class="card empty-state"><p>${t("noResults")}</p></div>`;
    return;
  }
  container.innerHTML = posts.map((post) => {
    const applied = s.appliedJobIds.has(post.id);
    return `
      <div class="job-card">
        <div class="job-card-head">
          <div>
            <div class="job-title">${escapeHtml(getLocalizedText(post.title))}</div>
            <div class="job-company">${escapeHtml(getLocalizedText(post.agencyName))} ${post.agencyVerified ? `<span class="blue-check">✓</span>` : ""}</div>
          </div>
        </div>
        <div class="job-tags">
          <span class="job-tag">${escapeHtml(t(post.specialty || "specOther"))}</span>
          <span class="job-tag">📍 ${escapeHtml(getLocalizedText(post.country))}</span>
          <span class="job-tag salary">💰 ${escapeHtml(getLocalizedText(post.salary))}</span>
        </div>
        <div class="job-desc">${escapeHtml(getLocalizedText(post.requirements))}</div>
        <div class="actions-row">
          ${applied ? `<span class="verified-pill">${t("appliedBadge")}</span>` : `<button class="btn-primary btn-sm btn-apply-any" data-source="agency" data-id="${post.id}">${t("applyNow")}</button>`}
          ${post.agencyId && !s.selectedAgencyId ? `<button class="btn-outline btn-sm btn-go-ag" data-ag-id="${post.agencyId}">${t("openAgencyPage")}</button>` : ""}
        </div>
      </div>
    `;
  }).join("");

  container.querySelectorAll(".btn-apply-any").forEach((btn) => {
    btn.addEventListener("click", () => handleApply(btn.dataset.id, "agency", btn));
  });
  container.querySelectorAll(".btn-go-ag").forEach((btn) => {
    btn.addEventListener("click", () => {
      s.selectedAgencyId = btn.dataset.agId;
      renderAgenciesTab();
    });
  });
}

// ===== 4. تبويب الوظائف (وظائف آفاق + باحثون عن عمل + ATS) =====
function renderJobsTab() {
  const tab = document.getElementById("tab-jobs");
  if (!tab) return;

  const { state, t, escapeHtml } = core();
  const showAts = isSuperAdmin() || isVerifiedAgency();
  const isCompany = state.userData?.role === "company" && !isSuperAdmin();

  if (s.jobsSubTab === "ats" && !showAts) s.jobsSubTab = "afaq";

  const prevQ = document.getElementById("jobSearchInput")?.value || "";
  const prevSpec = document.getElementById("jobSpecFilter")?.value || "all";

  tab.innerHTML = `
    <div class="jobs-toolbar">
      <h2 style="font-size:17px;color:var(--navy)">${t("jobsTitle")}</h2>
      <div class="actions-row" style="margin-top:0">
        ${isSuperAdmin() ? `<button id="btnPostAfaqJob" class="btn-gold btn-sm">${t("postAfaqJobBtn")}</button>` : ""}
        ${!isCompany ? `<button id="btnPostSeeker" class="btn-primary btn-sm">${t("postSeekerBtn")}</button>` : ""}
      </div>
    </div>

    ${isCompany ? `
      <div class="company-info-banner">
        <div>${t("companyNotice")}</div>
        <button id="btnCompanyManpower" class="btn-primary btn-sm" style="margin-top:8px">${t("requestManpowerBtn")}</button>
      </div>
    ` : ""}

    <div class="sub-tabs">
      <button class="sub-tab-btn ${s.jobsSubTab === "afaq" ? "active" : ""}" data-jtab="afaq">${t("subTabAfaqJobs")}</button>
      <button class="sub-tab-btn ${s.jobsSubTab === "seekers" ? "active" : ""}" data-jtab="seekers">${t("subTabSeekers")}</button>
      ${showAts ? `<button class="sub-tab-btn ${s.jobsSubTab === "ats" ? "active" : ""}" data-jtab="ats">${t("subTabMyATS")}</button>` : ""}
    </div>

    ${s.jobsSubTab !== "ats" ? `
      <div class="filter-bar">
        <select id="jobSpecFilter" class="select-input">
          <option value="all">${t("allSpecialties")}</option>
          ${ALL_SPECIALTY_KEYS.map((k) => `<option value="${k}" ${prevSpec === k ? "selected" : ""}>${t(k)}</option>`).join("")}
        </select>
        <input type="text" id="jobSearchInput" list="worldProfessionsList" class="input" style="margin-bottom:0" placeholder="${t("searchJobsPlaceholder")}" value="${escapeHtml(prevQ)}" />
      </div>
    ` : ""}

    <div id="jobsListArea"></div>
  `;

  tab.querySelectorAll("[data-jtab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      s.jobsSubTab = btn.dataset.jtab;
      renderJobsTab();
    });
  });

  document.getElementById("btnPostAfaqJob")?.addEventListener("click", () => openPostJobModal("afaq"));
  document.getElementById("btnCompanyManpower")?.addEventListener("click", openManpowerModal);
  document.getElementById("btnPostSeeker")?.addEventListener("click", () => {
    if (!state.user) {
      core().showToast(t("loginToApply"));
      document.getElementById("authModal")?.classList.remove("hidden");
      return;
    }
    openPostJobModal("seeker");
  });

  const searchInp = document.getElementById("jobSearchInput");
  const specSel = document.getElementById("jobSpecFilter");
  const onFilter = () => renderJobsListContent(searchInp?.value || "", specSel?.value || "all");
  searchInp?.addEventListener("input", onFilter);
  specSel?.addEventListener("change", onFilter);

  renderJobsListContent(prevQ, prevSpec);
}

function renderJobsListContent(searchQ = "", specFilter = "all") {
  const listEl = document.getElementById("jobsListArea");
  if (!listEl) return;

  const { state, t, escapeHtml, getLocalizedText } = core();
  const q = (searchQ || "").trim().toLowerCase();

  // --- إدارة المتقدمين (ATS) ---
  if (s.jobsSubTab === "ats") {
    const myAfaqJobs = s.jobs.filter((j) => j.category === "afaq" && (isSuperAdmin() || j.posterId === state.user?.uid));
    const myAgPosts = s.agencyPosts.filter((p) => isSuperAdmin() || p.posterId === state.user?.uid);
    const combined = [...myAfaqJobs, ...myAgPosts];
    if (!combined.length) {
      listEl.innerHTML = `<div class="card empty-state"><p>${t("noJobsYet")}</p></div>`;
      return;
    }
    listEl.innerHTML = combined.map((item) => `
      <div class="job-card">
        <div class="job-title">${escapeHtml(getLocalizedText(item.title))}</div>
        <div class="job-tags">
          <span class="job-tag">${escapeHtml(t(item.specialty || "specOther"))}</span>
          <span class="job-tag">📍 ${escapeHtml(getLocalizedText(item.country))}</span>
        </div>
        <div class="actions-row">
          <button class="btn-primary btn-sm btn-open-ats" data-id="${item.id}">${t("viewApplicants")}</button>
        </div>
      </div>
    `).join("");

    listEl.querySelectorAll(".btn-open-ats").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = combined.find((x) => x.id === btn.dataset.id);
        if (found) openAtsModal(found);
      });
    });
    return;
  }

  // --- وظائف آفاق ---
  if (s.jobsSubTab === "afaq") {
    const allAfaq = [...s.jobs.filter((j) => j.category === "afaq"), ...SEED_AFAQ_JOBS];
    const filtered = allAfaq.filter((j) => {
      if (specFilter !== "all" && j.specialty !== specFilter) return false;
      const hay = [j.title?.ar, j.title?.en, j.country?.ar, j.country?.en, j.requirements?.ar, j.requirements?.en, t(j.specialty || "specOther")].filter(Boolean).join(" ").toLowerCase();
      return hay.includes(q);
    });
    if (!filtered.length) {
      listEl.innerHTML = `<div class="card empty-state"><p>${t("noJobsYet")}</p></div>`;
      return;
    }
    listEl.innerHTML = filtered.map((job) => {
      const applied = s.appliedJobIds.has(job.id);
      return `
        <div class="job-card">
          <div class="job-title">${escapeHtml(getLocalizedText(job.title))}</div>
          <div class="job-company">${escapeHtml(getLocalizedText(job.posterName))} <span class="blue-check">✓</span></div>
          <div class="job-tags">
            <span class="job-tag afaq-badge">آفاق | Afaq</span>
            <span class="job-tag">${escapeHtml(t(job.specialty || "specOther"))}</span>
            <span class="job-tag">📍 ${escapeHtml(getLocalizedText(job.country))}</span>
            <span class="job-tag salary">💰 ${escapeHtml(getLocalizedText(job.salary))}</span>
          </div>
          <div class="job-desc">${escapeHtml(getLocalizedText(job.requirements))}</div>
          <div class="actions-row">
            ${applied ? `<span class="verified-pill">${t("appliedBadge")}</span>` : `<button class="btn-primary btn-sm btn-apply-afaq" data-id="${job.id}">${t("applyNow")}</button>`}
            ${isSuperAdmin() && !job.isSeed ? `<button class="btn-danger-outline btn-del-job" data-id="${job.id}">${t("deleteJob")}</button>` : ""}
          </div>
        </div>
      `;
    }).join("");

    listEl.querySelectorAll(".btn-apply-afaq").forEach((btn) => {
      btn.addEventListener("click", () => handleApply(btn.dataset.id, "afaq", btn));
    });
    listEl.querySelectorAll(".btn-del-job").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm(t("confirmDeleteJob"))) return;
        await deleteDoc(doc(db, "jobs", btn.dataset.id));
        core().showToast(t("jobDeleted"));
        await loadAllData();
      });
    });
    return;
  }

  // --- باحثون عن عمل (140 باحث جاهز + كل من ينشر نفسه) ---
  const liveSeekers = s.jobs.filter((j) => j.category === "seeker");
  const allSeekers = [...liveSeekers, ...SEED_SEEKERS, ...EXTRA_SEEKERS];
  const filtered = allSeekers.filter((sk) => {
    if (specFilter !== "all" && sk.specialty !== specFilter) return false;
    const pf = sk.portfolio || {};
    const hay = [
      sk.title?.ar, sk.title?.en,
      pf.fullName?.ar, pf.fullName?.en,
      sk.country?.ar, sk.country?.en,
      pf.skills?.ar, pf.skills?.en,
      sk.requirements?.ar, sk.requirements?.en,
      t(sk.specialty || "specOther")
    ].filter(Boolean).join(" ").toLowerCase();
    return hay.includes(q);
  });

  if (!filtered.length) {
    listEl.innerHTML = `<div class="card empty-state"><p>${t("noJobsYet")}</p></div>`;
    return;
  }

  listEl.innerHTML = filtered.slice(0, 60).map((sk, idx) => {
    const pf = sk.portfolio || {};
    const name = escapeHtml(getLocalizedText(pf.fullName) || getLocalizedText(sk.posterName));
    const phone = sk.phone || pf.phone || "";
    const email = sk.email || pf.email || "";
    const prefs = sk.contactPrefs || { whatsapp: true, gmail: Boolean(email), phone: true, chat: true };

    return `
      <div class="job-card">
        <div class="job-card-head">
          <div>
            <div class="job-title">${escapeHtml(getLocalizedText(sk.title))}</div>
            <div class="job-company">👤 ${name}</div>
          </div>
          <button class="btn-outline btn-sm btn-view-sk-cv" data-idx="${idx}">${t("viewCVBtn")}</button>
        </div>
        <div class="job-tags">
          <span class="job-tag">${escapeHtml(t(sk.specialty || "specOther"))}</span>
          <span class="job-tag">📍 ${escapeHtml(getLocalizedText(sk.country))}</span>
          <span class="job-tag salary">⭐ ${escapeHtml(getLocalizedText(sk.salary))}</span>
        </div>
        <div class="job-desc">${escapeHtml(getLocalizedText(sk.requirements))}</div>
        <div class="contact-actions-bar">
          <button class="btn-contact btn-chat btn-start-chat" data-name="${name}">💬 ${t("contactChat")}</button>
          ${prefs.whatsapp && phone ? `<a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(phone, `مرحباً ${name} - بخصوص إعلانك على منصة آفاق`)}">🟢 ${t("contactWhatsApp")}</a>` : ""}
          ${prefs.gmail && email ? `<a class="btn-contact btn-mail" href="mailto:${escapeHtml(email)}">✉️ ${t("contactGmail")}</a>` : ""}
          ${prefs.phone && phone ? `<a class="btn-contact btn-call" href="tel:${escapeHtml(phone)}">📞 ${escapeHtml(phone)}</a>` : ""}
        </div>
      </div>
    `;
  }).join("");

  const visibleSlice = filtered.slice(0, 60);
  listEl.querySelectorAll(".btn-view-sk-cv").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sk = visibleSlice[Number(btn.dataset.idx)];
      if (sk?.portfolio) openSingleCVPreview(sk.portfolio, sk.email || "");
    });
  });

  listEl.querySelectorAll(".btn-start-chat").forEach((btn) => {
    btn.addEventListener("click", () => {
      core().showToast(t("chatStartingSoon"));
      document.querySelector('[data-tab="chat"]')?.click();
    });
  });
}

// ===== 5. نشر إعلان (وظيفة آفاق / إعلان مكتب / باحث عن عمل) =====
function openPostJobModal(mode) {
  const { t, state } = core();
  s.postModalMode = mode;

  const titleKey = mode === "afaq" ? "postAfaqJobBtn" : mode === "agency" ? "postAgencyAdBtn" : "postSeekerBtn";
  document.getElementById("postJobModalTitle").textContent = t(titleKey);
  document.getElementById("lblJobRole").textContent = t("jobRoleLabel");
  document.getElementById("inpJobRole").placeholder = t("searchProfessionsPlaceholder");
  document.getElementById("lblJobSpec").textContent = t("specialtyLabel");
  document.getElementById("inpJobSpec").innerHTML = ALL_SPECIALTY_KEYS.map((k) => `<option value="${k}">${t(k)}</option>`).join("");
  document.getElementById("lblJobCountry").textContent = t("countryLabel");
  document.getElementById("lblJobSalary").textContent = mode === "seeker" ? t("experienceYears") : t("salaryLabel");
  document.getElementById("lblJobReqs").textContent = t("requirementsLabel");
  document.getElementById("btnSubmitJob").textContent = t("publishJob");

  const seekerOpts = document.getElementById("seekerContactOpts");
  seekerOpts.classList.toggle("hidden", mode !== "seeker");
  document.getElementById("lblChatAlwaysOn").textContent = t("chatAlwaysOnNote");
  document.getElementById("lblShowWa").textContent = t("showWhatsAppOpt");
  document.getElementById("lblShowMail").textContent = t("showGmailOpt");
  document.getElementById("lblShowPhone").textContent = t("showPhoneOpt");

  document.getElementById("postJobForm").reset();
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

    if (s.postModalMode === "agency") {
      const agName = state.userData?.companyName || await createBilingualText(state.userData?.name || state.user.email);
      await addDoc(collection(db, "agency_posts"), {
        agencyId: state.user.uid,
        posterId: state.user.uid,
        agencyName: agName,
        agencyVerified: Boolean(state.userData?.verified),
        specialty: spec,
        title: titleBi,
        country: countryBi,
        salary: salaryBi,
        requirements: reqsBi,
        createdAt: serverTimestamp(),
        createdAtMs: Date.now()
      });
    } else if (s.postModalMode === "afaq") {
      await addDoc(collection(db, "jobs"), {
        category: "afaq",
        posterId: state.user.uid,
        posterName: { ar: "منصة آفاق | Afaq", en: "Afaq Platform" },
        posterVerified: true,
        specialty: spec,
        title: titleBi,
        country: countryBi,
        salary: salaryBi,
        requirements: reqsBi,
        createdAt: serverTimestamp(),
        createdAtMs: Date.now()
      });
    } else {
      const pf = state.userData?.portfolio || {
        fullName: await createBilingualText(state.userData?.name || state.user.email),
        jobTitle: titleBi,
        specialty: spec,
        experienceYears: 0,
        city: countryBi,
        phone: state.userData?.portfolio?.phone || "",
        passportStatus: "valid",
        bio: reqsBi,
        skills: { ar: "", en: "" }
      };
      await addDoc(collection(db, "jobs"), {
        category: "seeker",
        posterId: state.user.uid,
        posterName: pf.fullName,
        specialty: spec,
        title: titleBi,
        country: countryBi,
        salary: salaryBi,
        requirements: reqsBi,
        phone: pf.phone || "",
        email: state.user.email,
        contactPrefs: {
          chat: true,
          whatsapp: document.getElementById("chkShowWa").checked,
          gmail: document.getElementById("chkShowMail").checked,
          phone: document.getElementById("chkShowPhone").checked
        },
        portfolio: pf,
        createdAt: serverTimestamp(),
        createdAtMs: Date.now()
      });
    }

    document.getElementById("postJobModal").classList.add("hidden");
    showToast(t("jobPublished"));
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = t("publishJob");
  }
}

async function handleApply(itemId, source, btnEl) {
  const { state, t, showToast } = core();
  if (!state.user || !state.userData) {
    showToast(t("loginToApply"));
    document.getElementById("authModal")?.classList.remove("hidden");
    return;
  }
  const pf = state.userData.portfolio;
  if (!pf || !pf.jobTitle || !pf.phone) {
    showToast(t("completePortfolioFirst"));
    document.querySelector('[data-tab="account"]')?.click();
    return;
  }

  const allTargets = source === "agency"
    ? [...s.agencyPosts, ...SEED_AGENCY_POSTS]
    : [...s.jobs, ...SEED_AFAQ_JOBS];
  const item = allTargets.find((x) => x.id === itemId);
  if (!item) return;

  btnEl.disabled = true;
  try {
    await setDoc(doc(db, "applications", `${itemId}_${state.user.uid}`), {
      jobId: itemId,
      source,
      jobTitle: item.title,
      companyName: item.agencyName || item.posterName || { ar: "منصة آفاق", en: "Afaq" },
      posterId: item.posterId || "afaq-admin",
      applicantId: state.user.uid,
      applicantEmail: state.user.email,
      portfolioSnapshot: pf,
      status: "new",
      agencyNote: "",
      createdAt: serverTimestamp(),
      createdAtMs: Date.now()
    });
    showToast(t("applySuccess"));
    await loadAllData();
  } catch (err) {
    showToast(err.message);
    btnEl.disabled = false;
  }
}

// ===== 6. تبويب حسابي (البورتفوليو | طلباتي | المحفظة | التوثيق بالكاميرا OCR | لوحة الإدارة) =====
function renderAccountExtras() {
  const container = document.getElementById("step3AccountExtra");
  if (!container) return;

  const { state, t } = core();
  if (!state.user || !state.userData) {
    container.innerHTML = "";
    return;
  }

  const showAdmin = isSuperAdmin();
  if (s.accountSubTab === "admin" && !showAdmin) s.accountSubTab = "portfolio";

  container.innerHTML = `
    <div class="sub-tabs" style="margin-top:12px">
      <button class="sub-tab-btn ${s.accountSubTab === "portfolio" ? "active" : ""}" data-acctab="portfolio">${t("accTabPortfolio")}</button>
      <button class="sub-tab-btn ${s.accountSubTab === "requests" ? "active" : ""}" data-acctab="requests">${t("accTabRequests")}</button>
      <button class="sub-tab-btn ${s.accountSubTab === "wallet" ? "active" : ""}" data-acctab="wallet">${t("accTabWallet")}</button>
      <button class="sub-tab-btn ${s.accountSubTab === "verify" ? "active" : ""}" data-acctab="verify">${t("accTabVerify")}</button>
      ${showAdmin ? `<button class="sub-tab-btn ${s.accountSubTab === "admin" ? "active" : ""}" data-acctab="admin">${t("accTabAdmin")}</button>` : ""}
    </div>
    <div id="accountSubContent"></div>
  `;

  container.querySelectorAll("[data-acctab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      s.accountSubTab = btn.dataset.acctab;
      renderAccountExtras();
    });
  });

  const body = document.getElementById("accountSubContent");
  if (s.accountSubTab === "portfolio") renderPortfolioSection(body);
  else if (s.accountSubTab === "requests") renderMyRequestsSection(body);
  else if (s.accountSubTab === "wallet") renderWalletSection(body);
  else if (s.accountSubTab === "verify") renderCameraVerifySection(body);
  else if (s.accountSubTab === "admin") renderAdminPanelSection(body);
}

// --- 6.1 البورتفوليو والـ CV الـ A4 ---
function renderPortfolioSection(body) {
  const { state, t, escapeHtml, getLocalizedText } = core();
  const u = state.userData;
  const p = u.portfolio || {};
  s.tempPhotoBase64 = p.photoBase64 || "";

  body.innerHTML = `
    <div class="section-card" style="margin-top:0">
      <div class="section-title">${t("portfolioTitle")}</div>
      <p class="muted-sm">${t("portfolioSubtitle")}</p>
      <form id="portfolioForm">
        <div class="form-group">
          <label class="form-label">${t("photoLabel")}</label>
          <div class="photo-upload-row">
            <img id="portfolioAvatarPreview" class="avatar-preview" src="${s.tempPhotoBase64 || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}" alt="Avatar" />
            <input type="file" id="inpPortfolioPhoto" accept="image/*" style="font-size:12px;max-width:100%" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">${t("fullName")}</label>
          <input type="text" id="pfFullName" class="input" required value="${escapeHtml(getLocalizedText(p.fullName) || u.name || "")}" />
        </div>
        <div class="form-group">
          <label class="form-label">${t("jobTitleLabel")}</label>
          <input type="text" id="pfJobTitle" list="worldProfessionsList" class="input" required placeholder="${t("jobTitlePlaceholder")}" value="${escapeHtml(getLocalizedText(p.jobTitle))}" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">${t("specialtyLabel")}</label>
            <select id="pfSpecialty" class="select-input">
              ${ALL_SPECIALTY_KEYS.map((k) => `<option value="${k}" ${p.specialty === k ? "selected" : ""}>${t(k)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">${t("experienceYears")}</label>
            <input type="number" id="pfExpYears" class="input" min="0" max="60" value="${escapeHtml(p.experienceYears ?? "")}" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">${t("cityLabel")}</label>
            <input type="text" id="pfCity" class="input" placeholder="${t("cityPlaceholder")}" value="${escapeHtml(getLocalizedText(p.city))}" />
          </div>
          <div class="form-group">
            <label class="form-label">${t("phoneLabel")}</label>
            <input type="tel" id="pfPhone" class="input" required placeholder="${t("phonePlaceholder")}" value="${escapeHtml(p.phone || "")}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">${t("passportStatus")}</label>
          <select id="pfPassport" class="select-input">
            ${PASSPORT_STATUSES.map((ps) => `<option value="${ps.value}" ${p.passportStatus === ps.value ? "selected" : ""}>${t(ps.key)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">${t("bioLabel")}</label>
          <textarea id="pfBio" class="textarea" placeholder="${t("bioPlaceholder")}">${escapeHtml(getLocalizedText(p.bio))}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label">${t("skillsLabel")}</label>
          <input type="text" id="pfSkills" class="input" placeholder="${t("skillsPlaceholder")}" value="${escapeHtml(getLocalizedText(p.skills))}" />
        </div>
        <div class="actions-row">
          <button type="submit" id="btnSavePortfolio" class="btn-primary full-width">${t("savePortfolio")}</button>
          ${p.jobTitle ? `<button type="button" id="btnPreviewMyCV" class="btn-outline full-width">${t("previewPrintCV")}</button>` : ""}
        </div>
      </form>
    </div>
  `;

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
      const [fullNameBi, jobTitleBi, cityBi, bioBi, skillsBi] = await Promise.all([
        core().createBilingualText(document.getElementById("pfFullName").value),
        core().createBilingualText(document.getElementById("pfJobTitle").value),
        core().createBilingualText(document.getElementById("pfCity").value),
        core().createBilingualText(document.getElementById("pfBio").value),
        core().createBilingualText(document.getElementById("pfSkills").value)
      ]);
      const portfolio = {
        fullName: fullNameBi,
        jobTitle: jobTitleBi,
        specialty: document.getElementById("pfSpecialty").value,
        experienceYears: Number(document.getElementById("pfExpYears").value || 0),
        city: cityBi,
        phone: document.getElementById("pfPhone").value.trim(),
        email: state.user.email,
        passportStatus: document.getElementById("pfPassport").value,
        bio: bioBi,
        skills: skillsBi,
        photoBase64: s.tempPhotoBase64 || "",
        updatedAtMs: Date.now()
      };
      await setDoc(doc(db, "users", state.user.uid), { portfolio }, { merge: true });
      state.userData.portfolio = portfolio;
      core().showToast(t("portfolioSaved"));
      renderPortfolioSection(body);
    } catch (err) {
      core().showToast(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = t("savePortfolio");
    }
  });

  document.getElementById("btnPreviewMyCV")?.addEventListener("click", () => {
    openSingleCVPreview(state.userData.portfolio, state.user.email);
  });
}

// --- 6.2 طلباتي (كل التقديمات + شحن المحفظة + الكورسات + طلبات العمالة + التوثيق) ---
function getReqStatusBadge(status) {
  const { t } = core();
  const map = {
    new: ["status-new", "statusNew"],
    pending: ["status-pending", "reqStatusPending"],
    interview: ["status-interview", "statusInterview"],
    hired: ["status-hired", "statusHired"],
    approved: ["status-approved", "reqStatusApproved"],
    rejected: ["status-rejected", "reqStatusRejected"]
  };
  const [cls, key] = map[status] || map.pending;
  return `<span class="status-badge ${cls}">${t(key)}</span>`;
}

function renderMyRequestsSection(body) {
  const { t, escapeHtml, getLocalizedText } = core();
  const manpowerReqs = s.myAgencyRequests.filter((r) => r.requestType === "manpower");
  const verifyReqs = s.myAgencyRequests.filter((r) => r.requestType === "office_verify");

  if (!s.myApplications.length && !s.myWalletRequests.length && !s.myAgencyRequests.length) {
    body.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`;
    return;
  }

  body.innerHTML = `
    ${s.myApplications.length ? `
      <div class="section-card" style="margin-top:0">
        <div class="section-title">${t("myAppsSection")}</div>
        ${s.myApplications.map((a) => `
          <div class="applicant-card" style="margin-top:8px">
            <div class="applicant-head">
              <div>
                <div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(a.jobTitle))}</div>
                <div class="muted-xs">${t("postedBy")} ${escapeHtml(getLocalizedText(a.companyName))}</div>
              </div>
              ${getReqStatusBadge(a.status)}
            </div>
            ${a.agencyNote ? `<div class="note-box"><strong>${t("interviewNoteLabel")}</strong> ${escapeHtml(a.agencyNote)}</div>` : ""}
          </div>
        `).join("")}
      </div>
    ` : ""}

    ${s.myWalletRequests.length ? `
      <div class="section-card">
        <div class="section-title">${t("myWalletReqsSection")}</div>
        ${s.myWalletRequests.map((w) => `
          <div class="applicant-card" style="margin-top:8px">
            <div class="applicant-head">
              <div>
                <div style="font-weight:800;color:var(--navy)">${w.requestType === "course_booking" ? escapeHtml(w.courseTitle) : `${w.amountEGP} ${t("egp")} (${escapeHtml(w.method)})`}</div>
                <div class="muted-xs">${escapeHtml(w.reference || "")}</div>
              </div>
              ${getReqStatusBadge(w.status)}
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
              <div>
                <div style="font-weight:800;color:var(--navy)">${escapeHtml(m.neededSpec)} (×${m.count || 1})</div>
                <div class="muted-xs">${escapeHtml(m.companyName)}</div>
              </div>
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
              <div>
                <div style="font-weight:800;color:var(--navy)">${escapeHtml(v.officeName || t("accTabVerify"))}</div>
                <div class="muted-xs">${v.hasManualEdits ? t("adminEditedBadge") : t("adminNoEditBadge")}</div>
              </div>
              ${getReqStatusBadge(v.status)}
            </div>
          </div>
        `).join("")}
      </div>
    ` : ""}
  `;
}

// --- 6.3 المحفظة الشغالة ---
function renderWalletSection(body) {
  const { state, t, showToast } = core();
  body.innerHTML = `
    <div class="section-card" style="margin-top:0">
      <div class="wallet-box">
        <span>${t("walletBalance")}</span>
        <span class="wallet-amount">${state.userData?.balanceEGP || 0} ${t("egp")}</span>
      </div>
      <div class="section-title">${t("topUpTitle")}</div>
      <form id="topUpForm" style="margin-top:8px">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">${t("topUpAmount")}</label>
            <input type="number" id="inpTopUpAmount" class="input" min="50" required placeholder="500" />
          </div>
          <div class="form-group">
            <label class="form-label">${t("topUpMethod")}</label>
            <select id="inpTopUpMethod" class="select-input">
              <option value="Vodafone Cash">${t("methodVodafone")}</option>
              <option value="InstaPay">${t("methodInstaPay")}</option>
              <option value="Bank Transfer">${t("methodBank")}</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">${t("topUpRef")}</label>
          <input type="text" id="inpTopUpRef" class="input" required placeholder="010xxxxxxxx / Ref #" />
        </div>
        <button type="submit" id="btnSendTopUp" class="btn-primary full-width">${t("sendTopUpBtn")}</button>
      </form>
    </div>
  `;

  document.getElementById("topUpForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnSendTopUp");
    btn.disabled = true;
    try {
      await addDoc(collection(db, "wallet_requests"), {
        requestType: "topup",
        userId: state.user.uid,
        userEmail: state.user.email,
        userName: state.userData?.name || "",
        amountEGP: Number(document.getElementById("inpTopUpAmount").value || 0),
        method: document.getElementById("inpTopUpMethod").value,
        reference: document.getElementById("inpTopUpRef").value.trim(),
        status: "pending",
        createdAt: serverTimestamp(),
        createdAtMs: Date.now()
      });
      showToast(t("topUpSent"));
      document.getElementById("topUpForm").reset();
      await loadAllData();
    } catch (err) {
      showToast(err.message);
    } finally {
      btn.disabled = false;
    }
  });
}

// --- 6.4 التوثيق بالكاميرا + قراءة OCR التلقائية + كشف التعديل اليدوي ---
function renderCameraVerifySection(body) {
  const { state, t, escapeHtml, showToast } = core();
  const docsConfig = [
    { key: "idCard", title: t("docIdCard"), fieldLabel: t("extractedIdNumber") },
    { key: "cr", title: t("docCommercialReg"), fieldLabel: t("extractedCrNumber"), hasExpiry: true },
    { key: "tax", title: t("docTaxCard"), fieldLabel: t("extractedTaxNumber") },
    { key: "license", title: t("docLaborLicense"), fieldLabel: t("extractedLicenseNumber") }
  ];

  body.innerHTML = `
    <div class="section-card" style="margin-top:0">
      <div class="section-title">📷 ${t("verifyTitle")}</div>
      <p class="muted-sm">${t("verifyDesc")}</p>

      <div class="form-group">
        <label class="form-label">${t("reqCompanyName")}</label>
        <input type="text" id="inpVerifyOfficeName" class="input" value="${escapeHtml(state.userData?.name || "")}" />
      </div>

      ${docsConfig.map((d) => {
        const cur = s.verifyDocs[d.key];
        return `
          <div class="doc-capture-box">
            <div class="doc-capture-head">
              <strong style="font-size:13px;color:var(--navy)">${d.title}</strong>
              <label class="btn-camera">
                ${t("captureByCameraBtn")}
                <input type="file" accept="image/*" capture="environment" class="hidden cam-file-input" data-dockey="${d.key}" />
              </label>
            </div>
            <div id="ocrStatus-${d.key}" class="ocr-status">${cur.img ? t("ocrDone") : ""}</div>
            ${cur.img ? `<img src="${cur.img}" class="doc-preview-img" alt="${d.key}" />` : ""}
            <div class="form-group" style="margin-bottom:4px">
              <label class="form-label">${d.fieldLabel}</label>
              <input type="text" class="input ocr-val-input" style="margin-bottom:0" data-dockey="${d.key}" value="${escapeHtml(cur.val)}" />
            </div>
            ${cur.ocrNum ? `<div class="ocr-original-hint">${t("ocrOriginalLabel")} <b>${escapeHtml(cur.ocrNum)}</b></div>` : ""}
            <div id="ocrWarn-${d.key}" class="ocr-edit-alert ${cur.edited ? "" : "hidden"}">${t("ocrEditedWarn")}</div>
            ${d.hasExpiry ? `
              <div class="form-group" style="margin-top:8px;margin-bottom:0">
                <label class="form-label">${t("extractedCrExpiry")}</label>
                <input type="date" id="inpVerifyCrExpiry" class="input" style="margin-bottom:0" value="${escapeHtml(cur.expiry || "")}" />
              </div>
            ` : ""}
          </div>
        `;
      }).join("")}

      <button id="btnSubmitVerifyDocs" class="btn-primary full-width">${t("submitVerifyBtn")}</button>
    </div>
  `;

  // التصوير المباشر بالكاميرا + قراءة OCR
  body.querySelectorAll(".cam-file-input").forEach((inp) => {
    inp.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const key = inp.dataset.dockey;
      const statusEl = document.getElementById(`ocrStatus-${key}`);
      statusEl.textContent = t("ocrScanning");

      try {
        const compressed = await compressImageFile(file, 720, 720, 0.7);
        s.verifyDocs[key].img = compressed;

        let detectedNum = "";
        let rawText = "";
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
        renderCameraVerifySection(body);
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  // كشف التعديل اليدوي مقارنة بقراءة الكاميرا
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

  document.getElementById("inpVerifyCrExpiry")?.addEventListener("change", (e) => {
    s.verifyDocs.cr.expiry = e.target.value;
  });

  // إرسال طلب التوثيق للإدارة
  document.getElementById("btnSubmitVerifyDocs").addEventListener("click", async () => {
    if (!s.verifyDocs.idCard.img && !s.verifyDocs.cr.img) {
      showToast(t("captureRequiredErr"));
      return;
    }
    const btn = document.getElementById("btnSubmitVerifyDocs");
    btn.disabled = true;
    try {
      const hasManualEdits = Object.values(s.verifyDocs).some((d) => d.edited);
      await addDoc(collection(db, "agency_requests"), {
        requestType: "office_verify",
        userId: state.user.uid,
        userEmail: state.user.email,
        officeName: document.getElementById("inpVerifyOfficeName").value.trim() || state.userData?.name || "",
        requestedRole: state.userData?.role === "service" ? "service" : "agency",
        docs: s.verifyDocs,
        crExpiry: s.verifyDocs.cr.expiry || "",
        hasManualEdits,
        status: "pending",
        createdAt: serverTimestamp(),
        createdAtMs: Date.now()
      });
      showToast(t("verifyReqSent"));
      await loadAllData();
      s.accountSubTab = "requests";
      renderAccountExtras();
    } catch (err) {
      showToast(err.message);
      btn.disabled = false;
    }
  });
}

// --- 6.5 لوحة الإدارة (Super Admin فقط) ---
function renderAdminPanelSection(body) {
  const { t, escapeHtml, showToast } = core();

  body.innerHTML = `
    <div class="sub-tabs" style="margin-top:0">
      <button class="sub-tab-btn ${s.adminSubTab === "verify" ? "active" : ""}" data-admtab="verify">${t("adminTabVerifyReqs")} (${s.adminVerifyReqs.length})</button>
      <button class="sub-tab-btn ${s.adminSubTab === "wallet" ? "active" : ""}" data-admtab="wallet">${t("adminTabWalletReqs")} (${s.adminWalletReqs.length})</button>
      <button class="sub-tab-btn ${s.adminSubTab === "manpower" ? "active" : ""}" data-admtab="manpower">${t("adminTabManpowerReqs")} (${s.adminManpowerReqs.length})</button>
    </div>
    <div id="adminSubContent"></div>
  `;

  body.querySelectorAll("[data-admtab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      s.adminSubTab = btn.dataset.admtab;
      renderAdminPanelSection(body);
    });
  });

  const sub = document.getElementById("adminSubContent");

  if (s.adminSubTab === "verify") {
    if (!s.adminVerifyReqs.length) {
      sub.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`;
      return;
    }
    sub.innerHTML = s.adminVerifyReqs.map((r) => {
      const docs = r.docs || {};
      const entries = Object.entries(docs).filter(([, d]) => d?.img || d?.val);
      return `
        <div class="admin-audit-card">
          <div class="applicant-head">
            <div>
              <div style="font-weight:800;color:var(--navy)">${escapeHtml(r.officeName)}</div>
              <div class="muted-xs">${escapeHtml(r.userEmail)} • ${r.crExpiry ? `CR Exp: ${escapeHtml(r.crExpiry)}` : ""}</div>
            </div>
            ${getReqStatusBadge(r.status)}
          </div>
          <div class="${r.hasManualEdits ? "admin-audit-warn" : "admin-audit-ok"}">
            ${r.hasManualEdits ? t("adminEditedBadge") : t("adminNoEditBadge")}
          </div>
          <div class="audit-thumbs-grid">
            ${entries.map(([k, d]) => `
              <div class="audit-thumb">
                ${d.img ? `<img src="${d.img}" onclick="window.open('${d.img}')" alt="${k}" />` : ""}
                <span>${k.toUpperCase()}: ${escapeHtml(d.val || "-")}</span>
                ${d.edited ? `<span style="color:#DC2626">OCR: ${escapeHtml(d.ocrNum)} ⚠️</span>` : ""}
              </div>
            `).join("")}
          </div>
          ${r.status === "pending" ? `
            <div class="actions-row">
              <button class="btn-success btn-adm-approve-ver" data-id="${r.id}">${t("adminApproveBtn")}</button>
              <button class="btn-danger-outline btn-adm-reject-ver" data-id="${r.id}">${t("adminRejectBtn")}</button>
            </div>
          ` : ""}
        </div>
      `;
    }).join("");

    sub.querySelectorAll(".btn-adm-approve-ver").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const req = s.adminVerifyReqs.find((x) => x.id === btn.dataset.id);
        if (!req) return;
        btn.disabled = true;
        try {
          await updateDoc(doc(db, "agency_requests", req.id), { status: "approved" });
          await setDoc(doc(db, "users", req.userId), {
            role: req.requestedRole || "agency",
            verified: true,
            companyName: await core().createBilingualText(req.officeName),
            commercialRegisterExpiry: req.crExpiry || null
          }, { merge: true });
          showToast(t("reqStatusApproved"));
          await loadAllData();
        } catch (err) {
          showToast(err.message);
        }
      });
    });

    sub.querySelectorAll(".btn-adm-reject-ver").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await updateDoc(doc(db, "agency_requests", btn.dataset.id), { status: "rejected" });
        showToast(t("reqStatusRejected"));
        await loadAllData();
      });
    });
    return;
  }

  if (s.adminSubTab === "wallet") {
    if (!s.adminWalletReqs.length) {
      sub.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`;
      return;
    }
    sub.innerHTML = s.adminWalletReqs.map((w) => `
      <div class="admin-audit-card">
        <div class="applicant-head">
          <div>
            <div style="font-weight:800;color:var(--navy)">${escapeHtml(w.userName || w.userEmail)} — ${w.amountEGP} ${t("egp")}</div>
            <div class="muted-xs">${escapeHtml(w.method)} • ${escapeHtml(w.reference)} ${w.courseTitle ? `• ${escapeHtml(w.courseTitle)}` : ""}</div>
          </div>
          ${getReqStatusBadge(w.status)}
        </div>
        ${w.status === "pending" ? `
          <div class="actions-row">
            <button class="btn-success btn-adm-approve-wal" data-id="${w.id}">${t("adminApproveBtn")}</button>
            <button class="btn-danger-outline btn-adm-reject-wal" data-id="${w.id}">${t("adminRejectBtn")}</button>
          </div>
        ` : ""}
      </div>
    `).join("");

    sub.querySelectorAll(".btn-adm-approve-wal").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const w = s.adminWalletReqs.find((x) => x.id === btn.dataset.id);
        if (!w) return;
        btn.disabled = true;
        try {
          await updateDoc(doc(db, "wallet_requests", w.id), { status: "approved" });
          if (w.requestType === "topup") {
            const uSnap = await getDoc(doc(db, "users", w.userId));
            const oldBal = Number(uSnap.data()?.balanceEGP || 0);
            await updateDoc(doc(db, "users", w.userId), { balanceEGP: oldBal + Number(w.amountEGP || 0) });
          }
          showToast(t("reqStatusApproved"));
          await loadAllData();
        } catch (err) {
          showToast(err.message);
        }
      });
    });

    sub.querySelectorAll(".btn-adm-reject-wal").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await updateDoc(doc(db, "wallet_requests", btn.dataset.id), { status: "rejected" });
        showToast(t("reqStatusRejected"));
        await loadAllData();
      });
    });
    return;
  }

  // طلبات عمالة الشركات المرسلة لآفاق
  if (!s.adminManpowerReqs.length) {
    sub.innerHTML = `<div class="card empty-state"><p>${t("noMyRequestsYet")}</p></div>`;
    return;
  }
  sub.innerHTML = s.adminManpowerReqs.map((m) => `
    <div class="admin-audit-card">
      <div class="applicant-head">
        <div>
          <div style="font-weight:800;color:var(--navy)">${escapeHtml(m.neededSpec)} (×${m.count || 1})</div>
          <div class="muted-xs">${escapeHtml(m.companyName)} • 📞 ${escapeHtml(m.phone)}</div>
        </div>
        ${getReqStatusBadge(m.status)}
      </div>
      <div class="job-desc">${escapeHtml(m.details)}</div>
      <div class="contact-actions-bar">
        <a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(m.phone)}">💬 ${t("contactWhatsApp")}</a>
        <a class="btn-contact btn-call" href="tel:${escapeHtml(m.phone)}">📞 ${escapeHtml(m.phone)}</a>
      </div>
    </div>
  `).join("");
}

// ===== 7. لوحة متابعة المتقدمين (ATS) + الطباعة الجماعية A4 + تصدير Excel =====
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
  const { t, escapeHtml, getLocalizedText } = core();
  const apps = s.currentAtsApplicants;
  if (!apps.length) {
    listEl.innerHTML = `<p class="muted-sm">${t("noApplicantsYet")}</p>`;
    return;
  }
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

  listEl.querySelectorAll(".btn-view-app-cv").forEach((btn) => {
    btn.addEventListener("click", () => {
      const app = apps[Number(btn.dataset.idx)];
      if (app?.portfolioSnapshot) openSingleCVPreview(app.portfolioSnapshot, app.applicantEmail);
    });
  });

  listEl.querySelectorAll(".btn-save-app-status").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const appId = btn.dataset.appId;
      const newStatus = listEl.querySelector(`.app-status-select[data-app-id="${appId}"]`).value;
      const note = listEl.querySelector(`.app-note-input[data-app-id="${appId}"]`).value.trim();
      btn.disabled = true;
      try {
        await updateDoc(doc(db, "applications", appId), { status: newStatus, agencyNote: note });
        const app = apps.find((a) => a.id === appId);
        if (app) { app.status = newStatus; app.agencyNote = note; }
        core().showToast(t("statusUpdated"));
        renderAtsApplicants();
      } catch (err) {
        core().showToast(err.message);
        btn.disabled = false;
      }
    });
  });
}

function handleBulkPrintCVs() {
  const { t, showToast } = core();
  if (!s.currentAtsApplicants.length) return showToast(t("noApplicantsYet"));
  document.getElementById("printContainer").innerHTML = s.currentAtsApplicants
    .map((app, i) => `<div class="${i < s.currentAtsApplicants.length - 1 ? "cv-page-break" : ""}">${buildCVHtml(app.portfolioSnapshot || {}, app.applicantEmail)}</div>`)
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

// ===== 8. تحميل البيانات من Firestore =====
async function loadAllData() {
  try {
    const [homeSnap, agPagesSnap, agPostsSnap, jobsSnap] = await Promise.all([
      getDocs(collection(db, "home_posts")),
      getDocs(collection(db, "agency_pages")),
      getDocs(collection(db, "agency_posts")),
      getDocs(collection(db, "jobs"))
    ]);
    s.homePosts = homeSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    s.agencyPages = agPagesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    s.agencyPosts = agPostsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    s.jobs = jobsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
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
  renderJobsTab();
  renderAccountExtras();
}

export function initStep3() {
  if (!s.initialized) {
    injectElements();
    s.initialized = true;
  }
  const dl = document.getElementById("worldProfessionsList");
  if (dl) dl.innerHTML = buildProfessionsDatalistHtml(core().state.lang);
  loadAllData();
}

export function refreshStep3Language() {
  const dl = document.getElementById("worldProfessionsList");
  if (dl) dl.innerHTML = buildProfessionsDatalistHtml(core().state.lang);
  renderHomeTab();
  renderAgenciesTab();
  renderJobsTab();
  renderAccountExtras();
}

window.AfaqStep3 = { init: initStep3, refreshLanguage: refreshStep3Language, reload: loadAllData };
