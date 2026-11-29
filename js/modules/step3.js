import { db, SUPER_ADMIN_EMAIL } from "../config/firebase.js";
import {
  doc,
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

const SPECIALTIES = [
  "specConstruction",
  "specEngineering",
  "specMedical",
  "specHospitality",
  "specIT",
  "specSales",
  "specDriving",
  "specTech",
  "specOther"
];

const PASSPORT_STATUSES = [
  { value: "valid", key: "passportValid" },
  { value: "expired", key: "passportExpired" },
  { value: "none", key: "passportNone" }
];

const step3State = {
  jobsSubTab: "all",
  jobs: [],
  myApplications: [],
  appliedJobIds: new Set(),
  currentAtsJob: null,
  currentAtsApplicants: [],
  tempPhotoBase64: "",
  initialized: false
};

const core = () => window.AfaqCore;
const isSuperAdmin = () => {
  const email = core()?.state?.user?.email?.toLowerCase() || "";
  return email === SUPER_ADMIN_EMAIL;
};
const canPostJobs = () => {
  const role = core()?.state?.userData?.role;
  return role === "agency" || isSuperAdmin();
};

// ===== ضغط الصورة الشخصية مجاناً (بدون Firebase Storage) =====
function compressImageFile(file, maxW = 240, maxH = 280, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        const ratio = Math.min(maxW / w, maxH / h, 1);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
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

// ===== حقن النوافذ وحاوية الطباعة A4 تلقائياً =====
function injectStep3Elements() {
  if (document.getElementById("printContainer")) return;

  const printDiv = document.createElement("div");
  printDiv.id = "printContainer";
  document.body.appendChild(printDiv);

  const modalsWrapper = document.createElement("div");
  modalsWrapper.innerHTML = `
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

    <!-- نافذة نشر وظيفة جديدة -->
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
              <input type="text" id="inpJobRole" class="input" required />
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
            <button type="submit" id="btnSubmitJob" class="btn-primary full-width"></button>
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
  document.body.appendChild(modalsWrapper);

  document.querySelectorAll("[data-close-s3]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.closeS3).classList.add("hidden");
    });
  });

  document.getElementById("postJobForm").addEventListener("submit", handlePostJobSubmit);
  document.getElementById("btnBulkPrintCVs").addEventListener("click", handleBulkPrintCVs);
  document.getElementById("btnExportExcel").addEventListener("click", handleExportExcel);
}

// ===== 1. بناء قالب السيرة الذاتية A4 (أبيض وأسود نظيف) =====
function buildCVHtml(portfolio, email = "", lang = core().state.lang) {
  const { t, escapeHtml, getLocalizedText } = core();
  const isAr = lang === "ar";
  const dir = isAr ? "rtl" : "ltr";

  const name = escapeHtml(getLocalizedText(portfolio.fullName, lang));
  const title = escapeHtml(getLocalizedText(portfolio.jobTitle, lang));
  const city = escapeHtml(getLocalizedText(portfolio.city, lang));
  const bio = escapeHtml(getLocalizedText(portfolio.bio, lang));
  const skillsRaw = getLocalizedText(portfolio.skills, lang);
  const skillsList = skillsRaw
    .split(/[،,]/)
    .map((s) => s.trim())
    .filter(Boolean);

  const specLabel = t(portfolio.specialty || "specOther");
  const passportObj = PASSPORT_STATUSES.find((p) => p.value === portfolio.passportStatus) || PASSPORT_STATUSES[0];
  const passportLabel = t(passportObj.key);
  const expText = `${escapeHtml(portfolio.experienceYears || "0")} ${t("yearsExp")}`;
  const phone = escapeHtml(portfolio.phone || "");

  const photoHtml = portfolio.photoBase64
    ? `<img src="${portfolio.photoBase64}" class="cv-photo" alt="Photo" />`
    : "";

  return `
    <div class="cv-sheet" dir="${dir}">
      <div class="cv-header">
        <div>
          <div class="cv-name">${name}</div>
          <div class="cv-role">${title}</div>
          <div class="cv-contact">
            ${phone ? `${phone}` : ""}${phone && email ? " • " : ""}${escapeHtml(email)}${city ? ` • ${city}` : ""}
          </div>
        </div>
        ${photoHtml}
      </div>

      <div class="cv-grid">
        <div><strong>${t("specialtyLabel")}:</strong> ${escapeHtml(specLabel)}</div>
        <div><strong>${t("experienceYears")}:</strong> ${expText}</div>
        <div><strong>${t("cityLabel")}:</strong> ${city || "-"}</div>
        <div><strong>${t("passportStatus")}:</strong> ${escapeHtml(passportLabel)}</div>
      </div>

      ${bio ? `
        <div class="cv-section">
          <div class="cv-section-title">${t("bioLabel")}</div>
          <div class="cv-text">${bio}</div>
        </div>
      ` : ""}

      ${skillsList.length ? `
        <div class="cv-section">
          <div class="cv-section-title">${t("skillsLabel")}</div>
          <div class="cv-skills">
            ${skillsList.map((s) => `<span class="cv-skill-item">${escapeHtml(s)}</span>`).join("")}
          </div>
        </div>
      ` : ""}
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
    const printBox = document.getElementById("printContainer");
    printBox.innerHTML = html;
    window.print();
  };

  document.getElementById("cvPreviewModal").classList.remove("hidden");
}

// ===== 2. قسم حسابي (تغيير نوع الحساب + بيانات الشركة + البورتفوليو المترجم) =====
function renderAccountExtras() {
  const container = document.getElementById("step3AccountExtra");
  if (!container) return;

  const { state, t, escapeHtml, getLocalizedText } = core();
  if (!state.user || !state.userData) {
    container.innerHTML = "";
    return;
  }

  const u = state.userData;
  const p = u.portfolio || {};
  step3State.tempPhotoBase64 = p.photoBase64 || "";

  const currentRole = u.role || "seeker";
  const specOptions = SPECIALTIES.map(
    (k) => `<option value="${k}" ${p.specialty === k ? "selected" : ""}>${t(k)}</option>`
  ).join("");
  const passportOptions = PASSPORT_STATUSES.map(
    (ps) => `<option value="${ps.value}" ${p.passportStatus === ps.value ? "selected" : ""}>${t(ps.key)}</option>`
  ).join("");

  const agencySectionHtml = canPostJobs()
    ? `
      <div class="section-card">
        <div class="section-title">${t("agencySetupTitle")}</div>
        <div class="form-group" style="margin-top:8px">
          <label class="form-label">${t("companyNameLabel")}</label>
          <input type="text" id="inpAgencyName" class="input" value="${escapeHtml(getLocalizedText(u.companyName) || u.name || "")}" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">${t("licenseNumberLabel")}</label>
            <input type="text" id="inpAgencyLicense" class="input" value="${escapeHtml(u.licenseNumber || "")}" />
          </div>
          <div class="form-group">
            <label class="form-label">${t("crExpiryLabel")}</label>
            <input type="date" id="inpCrExpiry" class="input" value="${escapeHtml(u.commercialRegisterExpiry || "")}" />
          </div>
        </div>
        <button id="btnSaveAgencyInfo" class="btn-primary full-width">${t("saveAgencyInfo")}</button>
      </div>
    `
    : "";

  container.innerHTML = `
    <!-- اختيار نوع الحساب -->
    <div class="section-card">
      <div class="section-title">${t("switchRoleTitle")}</div>
      <div class="search-row" style="margin-top:8px">
        <select id="selectUserRole" class="select-input">
          <option value="seeker" ${currentRole === "seeker" ? "selected" : ""}>${t("roleSeeker")}</option>
          <option value="agency" ${currentRole === "agency" ? "selected" : ""}>${t("roleAgency")}</option>
          <option value="trainer" ${currentRole === "trainer" ? "selected" : ""}>${t("roleTrainer")}</option>
          <option value="service" ${currentRole === "service" ? "selected" : ""}>${t("roleService")}</option>
        </select>
        <button id="btnSaveRole" class="btn-primary btn-sm">${t("saveRole")}</button>
      </div>
    </div>

    ${agencySectionHtml}

    <!-- البورتفوليو المترجم تلقائياً ومولّد الـ CV -->
    <div class="section-card">
      <div class="section-title">${t("portfolioTitle")}</div>
      <p class="muted-sm">${t("portfolioSubtitle")}</p>

      <form id="portfolioForm">
        <div class="form-group">
          <label class="form-label">${t("photoLabel")}</label>
          <div class="photo-upload-row">
            <img id="portfolioAvatarPreview" class="avatar-preview" src="${step3State.tempPhotoBase64 || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}" alt="Avatar" />
            <input type="file" id="inpPortfolioPhoto" accept="image/*" style="font-size:12px;max-width:100%" />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">${t("fullName")}</label>
          <input type="text" id="pfFullName" class="input" required value="${escapeHtml(getLocalizedText(p.fullName) || u.name || "")}" />
        </div>

        <div class="form-group">
          <label class="form-label">${t("jobTitleLabel")}</label>
          <input type="text" id="pfJobTitle" class="input" required placeholder="${t("jobTitlePlaceholder")}" value="${escapeHtml(getLocalizedText(p.jobTitle))}" />
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">${t("specialtyLabel")}</label>
            <select id="pfSpecialty" class="select-input">${specOptions}</select>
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
          <select id="pfPassport" class="select-input">${passportOptions}</select>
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

  // حفظ نوع الحساب
  document.getElementById("btnSaveRole").addEventListener("click", async () => {
    const newRole = document.getElementById("selectUserRole").value;
    try {
      await setDoc(doc(db, "users", state.user.uid), { role: newRole }, { merge: true });
      state.userData.role = newRole;
      core().showToast(t("roleUpdated"));
      if (typeof core().refreshAccountUI === "function") core().refreshAccountUI();
      renderAccountExtras();
      renderJobsTab();
    } catch (err) {
      core().showToast(err.message);
    }
  });

  // حفظ بيانات الشركة
  const btnAgency = document.getElementById("btnSaveAgencyInfo");
  if (btnAgency) {
    btnAgency.addEventListener("click", async () => {
      const compName = document.getElementById("inpAgencyName").value.trim();
      const lic = document.getElementById("inpAgencyLicense").value.trim();
      const crDate = document.getElementById("inpCrExpiry").value;
      btnAgency.disabled = true;
      btnAgency.textContent = t("translatingSaving");
      try {
        const companyBilingual = await core().createBilingualText(compName);
        const updates = {
          companyName: companyBilingual,
          licenseNumber: lic,
          commercialRegisterExpiry: crDate || null
        };
        await setDoc(doc(db, "users", state.user.uid), updates, { merge: true });
        Object.assign(state.userData, updates);
        core().showToast(t("agencyInfoSaved"));
        if (typeof core().refreshAccountUI === "function") core().refreshAccountUI();
      } catch (err) {
        core().showToast(err.message);
      } finally {
        btnAgency.disabled = false;
        btnAgency.textContent = t("saveAgencyInfo");
      }
    });
  }

  // رفع وضغط الصورة الشخصية
  document.getElementById("inpPortfolioPhoto").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      step3State.tempPhotoBase64 = compressed;
      document.getElementById("portfolioAvatarPreview").src = compressed;
    } catch (_) {}
  });

  // حفظ البورتفوليو مع الترجمة التلقائية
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

      const portfolioData = {
        fullName: fullNameBi,
        jobTitle: jobTitleBi,
        specialty: document.getElementById("pfSpecialty").value,
        experienceYears: Number(document.getElementById("pfExpYears").value || 0),
        city: cityBi,
        phone: document.getElementById("pfPhone").value.trim(),
        passportStatus: document.getElementById("pfPassport").value,
        bio: bioBi,
        skills: skillsBi,
        photoBase64: step3State.tempPhotoBase64 || "",
        updatedAtMs: Date.now()
      };

      await setDoc(doc(db, "users", state.user.uid), { portfolio: portfolioData }, { merge: true });
      state.userData.portfolio = portfolioData;
      core().showToast(t("portfolioSaved"));
      renderAccountExtras();
    } catch (err) {
      core().showToast(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = t("savePortfolio");
    }
  });

  // معاينة الـ CV الشخصي
  const btnPreview = document.getElementById("btnPreviewMyCV");
  if (btnPreview) {
    btnPreview.addEventListener("click", () => {
      openSingleCVPreview(state.userData.portfolio, state.user.email);
    });
  }
}

// ===== 3. تحميل الوظائف وطلبات المستخدم =====
async function loadJobsData() {
  try {
    const snap = await getDocs(collection(db, "jobs"));
    step3State.jobs = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch (err) {
    console.error("Load jobs error:", err);
  }

  const user = core().state.user;
  step3State.myApplications = [];
  step3State.appliedJobIds = new Set();

  if (user) {
    try {
      const q = query(collection(db, "applications"), where("applicantId", "==", user.uid));
      const snap = await getDocs(q);
      step3State.myApplications = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      step3State.myApplications.forEach((app) => step3State.appliedJobIds.add(app.jobId));
    } catch (err) {
      console.error("Load applications error:", err);
    }
  }

  renderJobsTab();
}

// ===== 4. عرض تبويب الوظائف (الكل / طلباتي / وظائفي ATS) =====
function renderJobsTab() {
  const tab = document.getElementById("tab-jobs");
  if (!tab) return;

  const { state, t, escapeHtml, getLocalizedText } = core();
  const loggedIn = Boolean(state.user);
  const showMyJobs = loggedIn && canPostJobs();

  if (step3State.jobsSubTab === "myApps" && !loggedIn) step3State.jobsSubTab = "all";
  if (step3State.jobsSubTab === "myJobs" && !showMyJobs) step3State.jobsSubTab = "all";

  const prevSearch = document.getElementById("jobSearchInput")?.value || "";

  tab.innerHTML = `
    <div class="jobs-toolbar">
      <h2 style="font-size:18px;color:var(--navy)">${t("jobsTitle")}</h2>
      ${showMyJobs ? `<button id="btnOpenPostJob" class="btn-gold">${t("postJobBtn")}</button>` : ""}
    </div>

    <div class="sub-tabs">
      <button class="sub-tab-btn ${step3State.jobsSubTab === "all" ? "active" : ""}" data-subtab="all">${t("tabAllJobs")}</button>
      ${loggedIn ? `<button class="sub-tab-btn ${step3State.jobsSubTab === "myApps" ? "active" : ""}" data-subtab="myApps">${t("tabMyApps")}</button>` : ""}
      ${showMyJobs ? `<button class="sub-tab-btn ${step3State.jobsSubTab === "myJobs" ? "active" : ""}" data-subtab="myJobs">${t("tabMyJobs")}</button>` : ""}
    </div>

    ${step3State.jobsSubTab === "all" ? `
      <div class="search-box">
        <input type="text" id="jobSearchInput" placeholder="${t("searchJobsPlaceholder")}" value="${escapeHtml(prevSearch)}" />
      </div>
    ` : ""}

    <div id="jobsListArea"></div>
  `;

  tab.querySelectorAll(".sub-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      step3State.jobsSubTab = btn.dataset.subtab;
      renderJobsTab();
    });
  });

  const btnPost = document.getElementById("btnOpenPostJob");
  if (btnPost) {
    btnPost.addEventListener("click", () => {
      if (state.isAccountSuspended) {
        core().showToast(t("suspendedCantPost"));
        return;
      }
      openPostJobModal();
    });
  }

  const searchInp = document.getElementById("jobSearchInput");
  if (searchInp) {
    searchInp.addEventListener("input", () => renderJobsListContent(searchInp.value));
  }

  renderJobsListContent(prevSearch);
}

function getStatusBadgeHtml(status) {
  const { t } = core();
  const map = {
    new: { cls: "status-new", key: "statusNew" },
    interview: { cls: "status-interview", key: "statusInterview" },
    hired: { cls: "status-hired", key: "statusHired" },
    rejected: { cls: "status-rejected", key: "statusRejected" }
  };
  const info = map[status] || map.new;
  return `<span class="status-badge ${info.cls}">${t(info.key)}</span>`;
}

function renderJobsListContent(searchQuery = "") {
  const listEl = document.getElementById("jobsListArea");
  if (!listEl) return;

  const { state, t, escapeHtml, getLocalizedText } = core();

  // --- عرض: طلباتي ---
  if (step3State.jobsSubTab === "myApps") {
    if (!step3State.myApplications.length) {
      listEl.innerHTML = `<div class="card empty-state"><p>${t("noMyAppsYet")}</p></div>`;
      return;
    }

    listEl.innerHTML = step3State.myApplications
      .map((app) => {
        const jobTitle = escapeHtml(getLocalizedText(app.jobTitle));
        const company = escapeHtml(getLocalizedText(app.companyName));
        const noteHtml = app.agencyNote
          ? `<div class="note-box"><strong>${t("interviewNoteLabel")}</strong> ${escapeHtml(app.agencyNote)}</div>`
          : "";
        return `
          <div class="job-card">
            <div class="job-card-head">
              <div>
                <div class="job-title">${jobTitle}</div>
                <div class="job-company">${t("postedBy")} ${company}</div>
              </div>
              ${getStatusBadgeHtml(app.status)}
            </div>
            ${noteHtml}
          </div>
        `;
      })
      .join("");
    return;
  }

  // --- عرض: وظائفي (ATS) ---
  if (step3State.jobsSubTab === "myJobs") {
    const myJobs = step3State.jobs.filter(
      (j) => j.posterId === state.user?.uid || isSuperAdmin()
    );
    if (!myJobs.length) {
      listEl.innerHTML = `<div class="card empty-state"><p>${t("noJobsYet")}</p></div>`;
      return;
    }

    listEl.innerHTML = myJobs
      .map((job) => {
        const title = escapeHtml(getLocalizedText(job.title));
        const country = escapeHtml(getLocalizedText(job.country));
        const salary = escapeHtml(getLocalizedText(job.salary));
        return `
          <div class="job-card">
            <div class="job-title">${title}</div>
            <div class="job-tags">
              <span class="job-tag">${escapeHtml(t(job.specialty || "specOther"))}</span>
              <span class="job-tag">${country}</span>
              <span class="job-tag salary">${salary}</span>
            </div>
            <div class="actions-row">
              <button class="btn-primary btn-sm btn-open-ats" data-job-id="${job.id}">${t("viewApplicants")}</button>
              <button class="btn-danger-outline btn-delete-job" data-job-id="${job.id}">${t("deleteJob")}</button>
            </div>
          </div>
        `;
      })
      .join("");

    listEl.querySelectorAll(".btn-open-ats").forEach((btn) => {
      btn.addEventListener("click", () => {
        const job = step3State.jobs.find((j) => j.id === btn.dataset.jobId);
        if (job) openAtsModal(job);
      });
    });

    listEl.querySelectorAll(".btn-delete-job").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm(t("confirmDeleteJob"))) return;
        try {
          await deleteDoc(doc(db, "jobs", btn.dataset.jobId));
          core().showToast(t("jobDeleted"));
          await loadJobsData();
        } catch (err) {
          core().showToast(err.message);
        }
      });
    });
    return;
  }

  // --- عرض: كل الوظائف ---
  const q = (searchQuery || "").trim().toLowerCase();
  const filtered = step3State.jobs.filter((j) => {
    const haystack = [
      j.title?.ar, j.title?.en,
      j.country?.ar, j.country?.en,
      j.salary?.ar, j.salary?.en,
      j.posterName?.ar, j.posterName?.en,
      t(j.specialty || "specOther")
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  if (!filtered.length) {
    listEl.innerHTML = `<div class="card empty-state"><p>${t("noJobsYet")}</p></div>`;
    return;
  }

  listEl.innerHTML = filtered
    .map((job) => {
      const title = escapeHtml(getLocalizedText(job.title));
      const poster = escapeHtml(getLocalizedText(job.posterName));
      const country = escapeHtml(getLocalizedText(job.country));
      const salary = escapeHtml(getLocalizedText(job.salary));
      const reqs = escapeHtml(getLocalizedText(job.requirements));
      const blueCheck = job.posterVerified ? `<span class="blue-check">✓</span>` : "";
      const applied = step3State.appliedJobIds.has(job.id);

      return `
        <div class="job-card">
          <div class="job-card-head">
            <div>
              <div class="job-title">${title}</div>
              <div class="job-company">${poster} ${blueCheck}</div>
            </div>
          </div>
          <div class="job-tags">
            <span class="job-tag">${escapeHtml(t(job.specialty || "specOther"))}</span>
            <span class="job-tag">📍 ${country}</span>
            <span class="job-tag salary">💰 ${salary}</span>
          </div>
          <div class="job-desc">${reqs}</div>
          <div class="actions-row">
            ${
              applied
                ? `<span class="verified-pill">${t("appliedBadge")}</span>`
                : `<button class="btn-primary btn-sm btn-apply-job" data-job-id="${job.id}">${t("applyNow")}</button>`
            }
          </div>
        </div>
      `;
    })
    .join("");

  listEl.querySelectorAll(".btn-apply-job").forEach((btn) => {
    btn.addEventListener("click", () => handleApplyToJob(btn.dataset.jobId, btn));
  });
}

// ===== 5. نشر وظيفة جديدة (مع الترجمة التلقائية) =====
function openPostJobModal() {
  const { t } = core();
  document.getElementById("postJobModalTitle").textContent = t("postJobTitle");
  document.getElementById("lblJobRole").textContent = t("jobRoleLabel");
  document.getElementById("inpJobRole").placeholder = t("jobRolePlaceholder");
  document.getElementById("lblJobSpec").textContent = t("specialtyLabel");
  document.getElementById("inpJobSpec").innerHTML = SPECIALTIES.map(
    (k) => `<option value="${k}">${t(k)}</option>`
  ).join("");
  document.getElementById("lblJobCountry").textContent = t("countryLabel");
  document.getElementById("inpJobCountry").placeholder = t("countryPlaceholder");
  document.getElementById("lblJobSalary").textContent = t("salaryLabel");
  document.getElementById("inpJobSalary").placeholder = t("salaryPlaceholder");
  document.getElementById("lblJobReqs").textContent = t("requirementsLabel");
  document.getElementById("inpJobReqs").placeholder = t("requirementsPlaceholder");
  document.getElementById("btnSubmitJob").textContent = t("publishJob");
  document.getElementById("postJobForm").reset();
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

    const posterName =
      state.userData.companyName && typeof state.userData.companyName === "object"
        ? state.userData.companyName
        : await createBilingualText(state.userData.name || state.user.email);

    await addDoc(collection(db, "jobs"), {
      posterId: state.user.uid,
      posterName,
      posterVerified: Boolean(state.userData.verified),
      title: titleBi,
      specialty: document.getElementById("inpJobSpec").value,
      country: countryBi,
      salary: salaryBi,
      requirements: reqsBi,
      createdAt: serverTimestamp(),
      createdAtMs: Date.now()
    });

    document.getElementById("postJobModal").classList.add("hidden");
    showToast(t("jobPublished"));
    await loadJobsData();
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = t("publishJob");
  }
}

// ===== 6. التقديم على وظيفة بضغطة واحدة =====
async function handleApplyToJob(jobId, btnEl) {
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

  const job = step3State.jobs.find((j) => j.id === jobId);
  if (!job) return;

  btnEl.disabled = true;
  try {
    const appId = `${jobId}_${state.user.uid}`;
    await setDoc(doc(db, "applications", appId), {
      jobId,
      jobTitle: job.title,
      companyName: job.posterName,
      posterId: job.posterId,
      applicantId: state.user.uid,
      applicantEmail: state.user.email,
      portfolioSnapshot: pf,
      status: "new",
      agencyNote: "",
      createdAt: serverTimestamp(),
      createdAtMs: Date.now()
    });
    showToast(t("applySuccess"));
    await loadJobsData();
  } catch (err) {
    showToast(err.message);
    btnEl.disabled = false;
  }
}

// ===== 7. لوحة متابعة المتقدمين (ATS) + الطباعة الجماعية + تصدير Excel =====
async function openAtsModal(job) {
  const { t, getLocalizedText } = core();
  step3State.currentAtsJob = job;

  document.getElementById("atsModalTitle").textContent = `${t("viewApplicants")} — ${getLocalizedText(job.title)}`;
  document.getElementById("btnBulkPrintCVs").textContent = t("bulkPrintCVs");
  document.getElementById("btnExportExcel").textContent = t("exportExcel");
  document.getElementById("atsApplicantsList").innerHTML = `<p class="muted-sm">...</p>`;
  document.getElementById("atsModal").classList.remove("hidden");

  try {
    const q = query(collection(db, "applications"), where("jobId", "==", job.id));
    const snap = await getDocs(q);
    step3State.currentAtsApplicants = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    renderAtsApplicants();
  } catch (err) {
    document.getElementById("atsApplicantsList").innerHTML = `<p class="error-msg">${err.message}</p>`;
  }
}

function renderAtsApplicants() {
  const listEl = document.getElementById("atsApplicantsList");
  const { t, escapeHtml, getLocalizedText } = core();
  const apps = step3State.currentAtsApplicants;

  if (!apps.length) {
    listEl.innerHTML = `<p class="muted-sm">${t("noApplicantsYet")}</p>`;
    return;
  }

  listEl.innerHTML = apps
    .map((app, idx) => {
      const pf = app.portfolioSnapshot || {};
      const name = escapeHtml(getLocalizedText(pf.fullName));
      const role = escapeHtml(getLocalizedText(pf.jobTitle));
      const city = escapeHtml(getLocalizedText(pf.city));
      return `
        <div class="applicant-card">
          <div class="applicant-head">
            <div>
              <div style="font-weight:800;color:var(--navy)">${name}</div>
              <div class="muted-xs">${role} • ${pf.experienceYears || 0} ${t("yearsExp")} ${city ? `• ${city}` : ""}</div>
              <div class="muted-xs">📞 ${escapeHtml(pf.phone || "")} • ${escapeHtml(app.applicantEmail || "")}</div>
            </div>
            ${getStatusBadgeHtml(app.status)}
          </div>

          <div class="actions-row">
            <button class="btn-outline btn-sm btn-view-app-cv" data-idx="${idx}">${t("applicantCvBtn")}</button>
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
    })
    .join("");

  listEl.querySelectorAll(".btn-view-app-cv").forEach((btn) => {
    btn.addEventListener("click", () => {
      const app = apps[Number(btn.dataset.idx)];
      if (app?.portfolioSnapshot) {
        openSingleCVPreview(app.portfolioSnapshot, app.applicantEmail);
      }
    });
  });

  listEl.querySelectorAll(".btn-save-app-status").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const appId = btn.dataset.appId;
      const app = apps.find((a) => a.id === appId);
      const newStatus = listEl.querySelector(`.app-status-select[data-app-id="${appId}"]`).value;
      const note = listEl.querySelector(`.app-note-input[data-app-id="${appId}"]`).value.trim();

      btn.disabled = true;
      try {
        await updateDoc(doc(db, "applications", appId), {
          status: newStatus,
          agencyNote: note
        });
        if (app) {
          app.status = newStatus;
          app.agencyNote = note;
          try {
            await addDoc(collection(db, "notifications"), {
              userId: app.applicantId,
              type: "application_status",
              titleAr: "تحديث على طلب التوظيف",
              titleEn: "Job Application Update",
              bodyAr: `${app.jobTitle?.ar || ""} — ${note || newStatus}`,
              bodyEn: `${app.jobTitle?.en || ""} — ${note || newStatus}`,
              read: false,
              createdAt: serverTimestamp()
            });
          } catch (_) {}
        }
        core().showToast(t("statusUpdated"));
        renderAtsApplicants();
      } catch (err) {
        core().showToast(err.message);
        btn.disabled = false;
      }
    });
  });
}

// طباعة جماعية لكل المتقدمين (كل CV في صفحة A4 مستقلة)
function handleBulkPrintCVs() {
  const { t, showToast } = core();
  const apps = step3State.currentAtsApplicants;
  if (!apps.length) {
    showToast(t("noApplicantsYet"));
    return;
  }

  const printBox = document.getElementById("printContainer");
  printBox.innerHTML = apps
    .map((app, i) => {
      const breakClass = i < apps.length - 1 ? "cv-page-break" : "";
      return `<div class="${breakClass}">${buildCVHtml(app.portfolioSnapshot || {}, app.applicantEmail)}</div>`;
    })
    .join("");
  window.print();
}

// تصدير قائمة المتقدمين لملف Excel (CSV يدعم العربي والإنجليزي بدون رموز غريبة)
function handleExportExcel() {
  const { state, t, getLocalizedText, showToast } = core();
  const apps = step3State.currentAtsApplicants;
  if (!apps.length) {
    showToast(t("noApplicantsYet"));
    return;
  }

  const csvCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
  const headers = [
    t("fullName"),
    t("jobTitleLabel"),
    t("specialtyLabel"),
    t("experienceYears"),
    t("cityLabel"),
    t("phoneLabel"),
    t("email"),
    t("passportStatus"),
    "Status",
    t("interviewNoteLabel")
  ];

  const rows = apps.map((app) => {
    const pf = app.portfolioSnapshot || {};
    const passportObj = PASSPORT_STATUSES.find((p) => p.value === pf.passportStatus) || PASSPORT_STATUSES[0];
    return [
      getLocalizedText(pf.fullName, state.lang),
      getLocalizedText(pf.jobTitle, state.lang),
      t(pf.specialty || "specOther"),
      pf.experienceYears || 0,
      getLocalizedText(pf.city, state.lang),
      pf.phone || "",
      app.applicantEmail || "",
      t(passportObj.key),
      app.status || "new",
      app.agencyNote || ""
    ]
      .map(csvCell)
      .join(",");
  });

  const csvContent = "\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `afaq-applicants-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ===== نقطة التشغيل والتحديث من app.js =====
export function initStep3() {
  if (!step3State.initialized) {
    injectStep3Elements();
    step3State.initialized = true;
  }
  renderAccountExtras();
  loadJobsData();
}

export function refreshStep3Language() {
  renderAccountExtras();
  renderJobsTab();
  if (step3State.currentAtsJob && !document.getElementById("atsModal")?.classList.contains("hidden")) {
    renderAtsApplicants();
  }
}

window.AfaqStep3 = {
  init: initStep3,
  refreshLanguage: refreshStep3Language,
  reload: loadJobsData
};
