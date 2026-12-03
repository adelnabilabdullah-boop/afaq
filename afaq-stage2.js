/* =========================================================
   منصة آفاق (Afaq) — المرحلة 2 (كامل ومرتّب بدون ترقيع)
   ========================================================= */

const AFAQ_CV_STORAGE_KEY = "afaq_user_cv_v2";

const DEFAULT_USER_CV = {
  id: "USER-AFAQ-101",
  theme: "navy",
  fullNameAr: "محمد أحمد حسن علي",
  fullNameEn: "MOHAMED AHMED HASSAN ALI",
  jobTitle: "مهندس ومشرف تنفيذ مواقع إنشائية",
  phone: "0100-000-0000",
  email: "mohamed.hassan@example.com",
  city: "القاهرة — مصر (متاح للسفر)",
  experienceYears: "6 سنوات خبرة",
  photoUrl: "",
  bio: "مشرف تنفيذ إنشاءات وتشطيبات بخبرة عملية في إدارة فرق العمل بالمواقع الكبرى، متابعة الجداول الزمنية، وضبط جودة الأعمال وفق المواصفات الهندسية.",
  skills: ["إدارة المواقع", "قراءة المخططات", "حصر الكميات", "أعمال التشطيبات", "السلامة المهنية HSE", "AutoCAD"],
  experiences: [
    {
      role: "مشرف تنفيذ مواقع أول",
      place: "شركة النيل للمقاولات العامة — القاهرة",
      period: "2023 – حتى الآن",
      desc: "الإشراف اليومي على فرق التنفيذ والتشطيبات، إعداد التقارير الفنية، ومراجعة مستخلصات المقاولين."
    },
    {
      role: "مشرف موقع إنشاءات",
      place: "مجموعة الخليج للمقاولات — الإمارات",
      period: "2020 – 2023",
      desc: "متابعة أعمال الهيكل الخرساني والمباني والتسليم للاستشاري طبقاً لمعايير الجودة."
    }
  ],
  education: "بكالوريوس — جامعة القاهرة (2019)",
  customSections: [
    { title: "اللغات", content: "العربية (اللغة الأم) • الإنجليزية (جيد جداً في المصطلحات الهندسية)" },
    { title: "معلومات إضافية", content: "رخصة قيادة سارية • جاهز للسفر الفوري لدول الخليج" }
  ],
  showAfaqCerts: true
};

const AFAQ_ENTITIES_STORE = [
  {
    id: "ENT-COMP-01",
    type: "company",
    typeLabel: "شركة توظيف مباشر",
    name: "المجموعة العالمية للمقاولات والإنشاءات",
    city: "القاهرة الجديدة — مصر",
    verified: true,
    docUploaded: true,
    docName: "السجل_التجاري_العالمية.jpg",
    rating: "4.8",
    stats: [{ v: "14", l: "وظيفة نشطة" }, { v: "320+", l: "تم تعيينهم" }, { v: "12 سنة", l: "في السوق" }],
    bio: "شركة مقاولات متكاملة متخصصة في المشروعات السكنية والإدارية الكبرى والتشطيبات المتكاملة في مصر والشرق الأوسط.",
    tags: ["هندسة مدنية", "إشراف تنفيذ", "تشطيبات", "سلامة مهنية"],
    highlights: ["رواتب مجزية وتأمينات اجتماعية وطبية", "تعاقد مباشر بدون وسطاء", "مقابلات أسبوعية منتظمة"]
  },
  {
    id: "ENT-AGNC-02",
    type: "agency",
    typeLabel: "مكتب إلحاق عمالة بالخارج",
    name: "مكتب الرواد لإلحاق العمالة المصرية بالخارج",
    city: "المهندسين — الجيزة",
    licenseNo: "ترخيص قوى عاملة رقم 842",
    verified: true,
    docUploaded: true,
    docName: "ترخيص_مكتب_الرواد.jpg",
    rating: "4.9",
    stats: [{ v: "28", l: "فرصة سفر" }, { v: "1,450+", l: "مسافر" }, { v: "4 دول", l: "وجهات التعاقد" }],
    bio: "مكتب مرخص لإلحاق الكوادر الهندسية والفنية والطبية والإدارية بكبرى الشركات في السعودية والإمارات وقطر والكويت.",
    tags: ["السعودية", "الإمارات", "قطر", "عمالة فنية", "مهندسين"],
    highlights: ["ترخيص رسمي معتمد من وزارة العمل", "تأكيد مواعيد المقابلات عبر آفاق", "تقييمات حقيقية من المتقدمين فقط"]
  },
  {
    id: "ENT-TOUR-03",
    type: "tourism",
    typeLabel: "مكتب سياحة وحجز طيران",
    name: "أفق للسياحة وحجوزات الطيران والتأشيرات",
    city: "مدينة نصر — القاهرة",
    licenseNo: "ترخيص وزارة السياحة أ — 1920",
    verified: false,
    docUploaded: true,
    docName: "رخصة_سياحة_افق.jpg",
    rating: "4.7",
    stats: [{ v: "19", l: "عرض نشط" }, { v: "24/7", l: "دعم الحجز" }, { v: "4.7 ★", l: "تقييم العملاء" }],
    bio: "حجز تذاكر طيران دولي وداخلي بأفضل الأسعار، برامج عمرة مميزة، تجهيز ملفات التأشيرات، ورحلات شرم الشيخ والغردقة.",
    tags: ["حجز طيران", "برامج عمرة", "تأشيرات عمل وزيارة", "رحلات داخلية"],
    highlights: ["إصدار فوري لتذاكر الطيران", "عروض حصرية لمستخدمي منصة آفاق", "إمكانية الاستفسار والحجز المباشر"]
  },
  {
    id: "ENT-TRNR-04",
    type: "trainer",
    typeLabel: "مدرب معتمد",
    name: "م. طارق منصور — مدرب إدارة مشروعات",
    city: "أونلاين + القاهرة",
    verified: true,
    docUploaded: true,
    docName: "بطاقة_واعتماد_المدرب.jpg",
    rating: "4.9",
    stats: [{ v: "18", l: "دورة منفّذة" }, { v: "890+", l: "متدرب" }, { v: "11 سنة", l: "خبرة تدريب" }],
    bio: "مدرب محترف في إدارة المواقع الإنشائية، التخطيط الزمني، وإعداد التقارير الهندسية العملية للمهندسين والمشرفين.",
    tags: ["إدارة مشروعات", "إشراف مواقع", "PMP تطبيقي", "تخطيط زمني"],
    highlights: ["محاضرات لايف تفاعلية عبر قاعة آفاق", "الشهادة تصدر رسمياً باسم منصة آفاق", "تطبيق عملي على مشاريع حقيقية"]
  },
  {
    id: "ENT-ACAD-05",
    type: "academy",
    typeLabel: "أكاديمية ومركز تدريب شريك",
    name: "أكاديمية النيل الهندسية للتدريب (Nile Engineering Academy)",
    city: "الدقي — الجيزة",
    verified: true,
    docUploaded: true,
    docName: "سجل_اكاديمية_النيل.jpg",
    rating: "4.9",
    stats: [{ v: "34", l: "برنامج تدريبي" }, { v: "2,100+", l: "خريج" }, { v: "شريك ✓", l: "في شهادات آفاق" }],
    bio: "أكاديمية تدريبية متخصصة في الدبلومات الهندسية والتقنية والإدارية بقاعات مجهزة بالكامل وبرامج أونلاين مباشرة.",
    tags: ["دبلومات هندسية", "شراكة شهادات آفاق", "قاعات مجهزة", "تدريب عملي"],
    highlights: ["اسم الأكاديمية يظهر بالشراكة في شهادة آفاق", "قاعات تدريب مكيفة ومجهزة بالكامل", "تقييمات معتمدة من الخريجين"]
  }
];

let currentUserCv = loadUserCv();
let activeEntityFilter = "all";

function loadUserCv() {
  try {
    const saved = localStorage.getItem(AFAQ_CV_STORAGE_KEY);
    return saved ? { ...DEFAULT_USER_CV, ...JSON.parse(saved) } : JSON.parse(JSON.stringify(DEFAULT_USER_CV));
  } catch (e) {
    return JSON.parse(JSON.stringify(DEFAULT_USER_CV));
  }
}

function saveUserCv() {
  try { localStorage.setItem(AFAQ_CV_STORAGE_KEY, JSON.stringify(currentUserCv)); } catch (e) {}
}

/* ---------- التنقل الموحّد بين كل الشاشات ---------- */
function openAfaqView(viewName) {
  document.querySelectorAll(".stage-view").forEach(v => v.classList.remove("active"));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add("active");

  document.querySelectorAll(".nav-item, .m-nav-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.view === viewName);
  });

  if (viewName === "cv") renderCvStudio();
  if (viewName === "portfolios") renderEntitiesView();
  if (viewName === "certs" && typeof renderAdminCertsList === "function") renderAdminCertsList();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- 1. منشئ وبناء الـ CV الملون A4 ---------- */
function renderCvStudio() {
  renderCvEditor();
  renderCvPreview();
}

function renderCvEditor() {
  const box = document.getElementById("cvEditorContainer");
  if (!box) return;

  const themes = [
    ["navy", "كحلي وذهبي", "#0f2544"],
    ["emerald", "زمردي فخم", "#0d4a3e"],
    ["royal", "أزرق ملكي", "#1a3b7c"],
    ["burgundy", "عنابي راقي", "#5c162e"]
  ];

  box.innerHTML = `
    <h4 style="margin:0 0 10px;color:#0f2544;">🎨 اختر لون الـ CV</h4>
    <div class="theme-swatches">
      ${themes.map(([id, label, color]) => `
        <button class="swatch-btn ${currentUserCv.theme === id ? "active" : ""}"
          style="background:${color};" onclick="setCvTheme('${id}')">${label}</button>
      `).join("")}
    </div>

    <div class="cv-field">
      <label>الصورة الشخصية (اختياري):</label>
      <input type="file" accept="image/*" onchange="uploadCvPhoto(event)" />
    </div>

    <div class="cv-field">
      <label>الاسم بالكامل (عربي):</label>
      <input type="text" value="${escapeHtml(currentUserCv.fullNameAr)}" oninput="updateCvField('fullNameAr', this.value)" />
    </div>

    <div class="cv-field">
      <label>الاسم الرباعي (إنجليزي — يطابق الشهادات):</label>
      <input type="text" value="${escapeHtml(currentUserCv.fullNameEn)}" oninput="updateCvField('fullNameEn', this.value)" />
    </div>

    <div class="cv-field">
      <label>المسمى الوظيفي / التخصص:</label>
      <input type="text" value="${escapeHtml(currentUserCv.jobTitle)}" oninput="updateCvField('jobTitle', this.value)" />
    </div>

    <div class="cv-field">
      <label>النبذة المهنية:</label>
      <textarea rows="3" oninput="updateCvField('bio', this.value)">${escapeHtml(currentUserCv.bio)}</textarea>
    </div>

    <div class="cv-field">
      <label>المحافظة والجاهزية للسفر:</label>
      <input type="text" value="${escapeHtml(currentUserCv.city)}" oninput="updateCvField('city', this.value)" />
    </div>

    <div class="cv-field">
      <label>رقم التواصل:</label>
      <input type="text" value="${escapeHtml(currentUserCv.phone)}" oninput="updateCvField('phone', this.value)" />
    </div>

    <div class="cv-field">
      <label>البريد الإلكتروني:</label>
      <input type="text" value="${escapeHtml(currentUserCv.email)}" oninput="updateCvField('email', this.value)" />
    </div>

    <div class="cv-field">
      <label>المؤهل الدراسي:</label>
      <input type="text" value="${escapeHtml(currentUserCv.education)}" oninput="updateCvField('education', this.value)" />
    </div>

    <div class="cv-field">
      <label>المهارات (افصل بين كل مهارة بفاصلة):</label>
      <input type="text" value="${escapeHtml(currentUserCv.skills.join("، "))}" oninput="updateCvSkills(this.value)" />
    </div>

    <hr style="border:none;border-top:1px solid #e5e9f0;margin:14px 0;" />

    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <strong style="font-size:13.5px;color:#0f2544;">💼 الخبرات العملية</strong>
      <button class="afaq-btn afaq-btn-outline" style="padding:5px 10px;font-size:12px;" onclick="openAddExpModal()">+ إضافة خبرة</button>
    </div>
    ${currentUserCv.experiences.map((exp, idx) => `
      <div class="custom-sec-item">
        <div>
          <strong style="font-size:12.5px;">${escapeHtml(exp.role)}</strong>
          <div style="font-size:11.5px;color:#556;">${escapeHtml(exp.place)} (${escapeHtml(exp.period)})</div>
        </div>
        <button class="afaq-btn afaq-btn-danger" style="padding:4px 8px;font-size:11px;" onclick="removeCvExp(${idx})">حذف</button>
      </div>
    `).join("")}

    <hr style="border:none;border-top:1px solid #e5e9f0;margin:14px 0;" />

    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <strong style="font-size:13.5px;color:#0f2544;">✨ إضافات وأقسام مخصصة</strong>
      <button class="afaq-btn afaq-btn-gold" style="padding:5px 10px;font-size:12px;" onclick="openAddCustomSecModal()">+ قسم جديد</button>
    </div>
    ${currentUserCv.customSections.map((sec, idx) => `
      <div class="custom-sec-item">
        <div>
          <strong style="font-size:12.5px;">${escapeHtml(sec.title)}</strong>
          <div style="font-size:11.5px;color:#556;">${escapeHtml(sec.content)}</div>
        </div>
        <button class="afaq-btn afaq-btn-danger" style="padding:4px 8px;font-size:11px;" onclick="removeCustomSec(${idx})">حذف</button>
      </div>
    `).join("")}

    <label style="display:flex;align-items:center;gap:8px;margin-top:12px;font-size:13px;font-weight:700;cursor:pointer;">
      <input type="checkbox" ${currentUserCv.showAfaqCerts ? "checked" : ""} onchange="updateCvField('showAfaqCerts', this.checked)" />
      إظهار شهادات منصة آفاق المعتمدة تلقائياً في الـ CV
    </label>
  `;
}

function buildCvSheetHTML(cv) {
  const portfolioUrl = `${window.location.origin}${window.location.pathname}?portfolio=cv:${encodeURIComponent(cv.id)}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(portfolioUrl)}`;

  const initials = (cv.fullNameAr || "آفاق").trim().split(/\s+/).slice(0, 2).map(w => w[0]).join(" ");
  const avatarHTML = cv.photoUrl
    ? `<img class="cv-avatar-img" src="${cv.photoUrl}" alt="${escapeHtml(cv.fullNameAr)}" />`
    : `<div class="cv-avatar-initials">${escapeHtml(initials)}</div>`;

  const approvedCerts = (typeof AFAQ_CERTS_STORE !== "undefined" ? AFAQ_CERTS_STORE : [])
    .filter(c => c.approvalStatus === "approved");

  const certsHTML = cv.showAfaqCerts && approvedCerts.length
    ? `
      <div class="cv-block">
        <h3>🎓 شهادات معتمدة من منصة آفاق</h3>
        ${approvedCerts.map(c => `
          <div class="cv-cert-badge-row">
            <div>
              <strong>${escapeHtml(c.courseTitle)}</strong>
              <div style="font-size:11.5px;color:#4a5a6e;">
                ${c.providerType === "academy" && c.partnerName ? `بالشراكة مع ${escapeHtml(c.partnerName)} • ` : ""}
                كود التحقق: <strong>${c.id}</strong> (${c.issuedDate})
              </div>
            </div>
            <span style="color:#1b7a46;font-weight:800;font-size:11.5px;">✓ موثّقة</span>
          </div>
        `).join("")}
      </div>
    ` : "";

  return `
    <div id="afaqCvPrintTarget" class="afaq-cv-sheet theme-${cv.theme}">
      <aside class="cv-side">
        <div>
          <div class="cv-avatar-wrap">
            ${avatarHTML}
            <div style="font-size:12px;color:#e2e8f0;font-weight:700;">${escapeHtml(cv.experienceYears || "")}</div>
          </div>

          <div class="cv-side-sec">
            <h4>📞 بيانات التواصل</h4>
            <ul class="cv-contact-list">
              <li>📍 ${escapeHtml(cv.city)}</li>
              <li>📱 ${escapeHtml(cv.phone)}</li>
              <li>✉️ ${escapeHtml(cv.email)}</li>
            </ul>
          </div>

          <div class="cv-side-sec">
            <h4>⚡ المهارات الأساسية</h4>
            <div class="cv-skill-tags">
              ${cv.skills.filter(Boolean).map(s => `<span class="cv-skill-pill">${escapeHtml(s)}</span>`).join("")}
            </div>
          </div>

          <div class="cv-side-sec">
            <h4>🎓 المؤهل الدراسي</h4>
            <div style="font-size:12.5px;line-height:1.7;color:#e6eef9;">${escapeHtml(cv.education)}</div>
          </div>
        </div>

        <div class="cv-qr-box">
          <img src="${qrSrc}" alt="Portfolio QR" />
          <small>امسح لفتح البورتفوليو أونلاين</small>
          <span style="font-size:10px;color:#556;">Afaq Verified Portfolio</span>
        </div>
      </aside>

      <div class="cv-main">
        <div class="cv-header-banner">
          <div>
            <h1>${escapeHtml(cv.fullNameAr)}</h1>
            <div class="en-name">${escapeHtml(cv.fullNameEn)}</div>
            <div class="job-role">${escapeHtml(cv.jobTitle)}</div>
          </div>
          <div class="cv-afaq-mini-brand">
            <img src="${AFAQ_ASSETS.logo}" alt="Afaq" />
            <span>منصة آفاق</span>
          </div>
        </div>

        <div class="cv-block">
          <h3>👤 النبذة المهنية</h3>
          <p class="cv-bio-text">${escapeHtml(cv.bio)}</p>
        </div>

        <div class="cv-block">
          <h3>💼 الخبرات العملية</h3>
          ${cv.experiences.map(exp => `
            <div class="cv-timeline-item">
              <strong>${escapeHtml(exp.role)}</strong>
              <div class="meta">${escapeHtml(exp.place)} &bull; ${escapeHtml(exp.period)}</div>
              <p>${escapeHtml(exp.desc)}</p>
            </div>
          `).join("")}
        </div>

        ${certsHTML}

        ${cv.customSections.map(sec => `
          <div class="cv-block">
            <h3>✨ ${escapeHtml(sec.title)}</h3>
            <p style="margin:0;font-size:13.5px;line-height:1.8;color:#313e4f;">${escapeHtml(sec.content)}</p>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function renderCvPreview() {
  const container = document.getElementById("cvPreviewContainer");
  if (!container) return;
  container.innerHTML = buildCvSheetHTML(currentUserCv);
}

function setCvTheme(theme) {
  currentUserCv.theme = theme;
  saveUserCv();
  renderCvStudio();
}

function updateCvField(field, value) {
  currentUserCv[field] = value;
  saveUserCv();
  renderCvPreview();
}

function updateCvSkills(raw) {
  currentUserCv.skills = raw.split(/[،,]/).map(s => s.trim()).filter(Boolean);
  saveUserCv();
  renderCvPreview();
}

function uploadCvPhoto(e) {
  const file = e.target.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    currentUserCv.photoUrl = r.result;
    saveUserCv();
    renderCvPreview();
  };
  r.readAsDataURL(file);
}

function openAddExpModal() {
  openAfaqModal("💼 إضافة خبرة عملية جديدة", `
    <div class="cv-field"><label>المسمى الوظيفي:</label><input id="newExpRole" placeholder="مثال: مهندس موقع" /></div>
    <div class="cv-field"><label>اسم الشركة والمكان:</label><input id="newExpPlace" placeholder="مثال: شركة كذا — القاهرة" /></div>
    <div class="cv-field"><label>الفترة الزمنية:</label><input id="newExpPeriod" placeholder="مثال: 2022 – 2025" /></div>
    <div class="cv-field"><label>أبرز المهام والإنجازات:</label><textarea id="newExpDesc" rows="3"></textarea></div>
    <button class="afaq-btn afaq-btn-primary" onclick="saveNewExp()">💾 حفظ وإضافة للـ CV</button>
  `);
}

function saveNewExp() {
  const role = document.getElementById("newExpRole").value.trim();
  const place = document.getElementById("newExpPlace").value.trim();
  const period = document.getElementById("newExpPeriod").value.trim();
  const desc = document.getElementById("newExpDesc").value.trim();
  if (!role) return alert("يرجى كتابة المسمى الوظيفي.");
  currentUserCv.experiences.unshift({ role, place, period, desc });
  saveUserCv();
  closeAfaqModal();
  renderCvStudio();
}

function removeCvExp(idx) {
  currentUserCv.experiences.splice(idx, 1);
  saveUserCv();
  renderCvStudio();
}

function openAddCustomSecModal() {
  openAfaqModal("✨ إضافة قسم مخصص في البورتفوليو", `
    <div class="cv-field"><label>عنوان القسم (مثل: الدورات، المشاريع، الجوائز، الرخص):</label><input id="newSecTitle" placeholder="مثال: أبرز المشاريع المنفّذة" /></div>
    <div class="cv-field"><label>المحتوى:</label><textarea id="newSecContent" rows="4" placeholder="اكتب التفاصيل التي تريد إظهارها..."></textarea></div>
    <button class="afaq-btn afaq-btn-gold" onclick="saveNewCustomSec()">➕ إضافة للـ CV</button>
  `);
}

function saveNewCustomSec() {
  const title = document.getElementById("newSecTitle").value.trim();
  const content = document.getElementById("newSecContent").value.trim();
  if (!title || !content) return alert("يرجى كتابة العنوان والمحتوى.");
  currentUserCv.customSections.push({ title, content });
  saveUserCv();
  closeAfaqModal();
  renderCvStudio();
}

function removeCustomSec(idx) {
  currentUserCv.customSections.splice(idx, 1);
  saveUserCv();
  renderCvStudio();
}

function printAfaqCv() {
  const orientStyle = document.createElement("style");
  orientStyle.id = "afaqCvPortraitPage";
  orientStyle.textContent = "@media print { @page { size: A4 portrait; margin: 0; } }";
  document.head.appendChild(orientStyle);
  document.body.classList.add("print-mode-cv");

  const cleanup = () => {
    document.body.classList.remove("print-mode-cv");
    const s = document.getElementById("afaqCvPortraitPage");
    if (s) s.remove();
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);

  setTimeout(() => {
    window.print();
    setTimeout(cleanup, 1200);
  }, 200);
}

/* ---------- 2. البورتفوليو الملون للجهات (5 فئات) + شارة التوثيق ✓ ---------- */
function renderEntitiesView() {
  const filterBar = document.getElementById("portfolioFilterBar");
  const grid = document.getElementById("entitiesGrid");
  if (!filterBar || !grid) return;

  const filters = [
    ["all", "الكل (5 فئات)"],
    ["company", "🏢 الشركات"],
    ["agency", "✈️ إلحاق العمالة"],
    ["tourism", "🌴 السياحة والطيران"],
    ["trainer", "👨‍🏫 المدربون"],
    ["academy", "🎓 الأكاديميات"]
  ];

  filterBar.innerHTML = filters.map(([id, label]) => `
    <button class="pf-filter-btn ${activeEntityFilter === id ? "active" : ""}"
      onclick="setEntityFilter('${id}')">${label}</button>
  `).join("");

  const list = activeEntityFilter === "all"
    ? AFAQ_ENTITIES_STORE
    : AFAQ_ENTITIES_STORE.filter(e => e.type === activeEntityFilter);

  grid.innerHTML = list.map(ent => `
    <article class="entity-card entity-type-${ent.type}">
      <div class="entity-banner">
        <span class="entity-type-chip">${ent.typeLabel}</span>
        ${ent.verified
          ? `<span class="verified-pill">✓ موثّق</span>`
          : `<span class="unverified-pill">⏳ بانتظار التوثيق</span>`}
        <h3 style="margin:6px 0 4px;font-size:17px;">${escapeHtml(ent.name)}</h3>
        <div style="font-size:12.5px;opacity:0.92;">📍 ${escapeHtml(ent.city)} ${ent.licenseNo ? `&bull; ${escapeHtml(ent.licenseNo)}` : ""}</div>
      </div>

      <div class="entity-body">
        <div>
          <p style="margin:0 0 10px;font-size:13px;line-height:1.75;color:#475569;">${escapeHtml(ent.bio)}</p>
          <div class="entity-stats-row">
            ${ent.stats.map(st => `<div class="entity-stat"><strong>${st.v}</strong><span>${st.l}</span></div>`).join("")}
          </div>
          <div class="entity-tags" style="margin-top:10px;">
            ${ent.tags.map(t => `<span class="entity-tag">#${escapeHtml(t)}</span>`).join("")}
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:6px;padding-top:10px;border-top:1px solid #eef2f7;">
          <button class="afaq-btn afaq-btn-primary" onclick="openEntityPortfolioModal('${ent.id}')">👁️ فتح البورتفوليو</button>
          <button class="afaq-btn afaq-btn-gold" onclick="sharePortfolioLink('entity', '${ent.id}')">🔗 Share</button>
          <button class="afaq-btn afaq-btn-outline" onclick="toggleAdminVerifyEntity('${ent.id}')">${ent.verified ? "إلغاء التوثيق (إدارة)" : "✓ اعتماد التوثيق (إدارة)"}</button>
        </div>
      </div>
    </article>
  `).join("");
}

function setEntityFilter(type) {
  activeEntityFilter = type;
  renderEntitiesView();
}

function toggleAdminVerifyEntity(entityId) {
  const ent = AFAQ_ENTITIES_STORE.find(e => e.id === entityId);
  if (!ent) return;
  ent.verified = !ent.verified;
  renderEntitiesView();
}

function openEntityPortfolioModal(entityId) {
  const ent = AFAQ_ENTITIES_STORE.find(e => e.id === entityId);
  if (!ent) return;

  const shareUrl = `${window.location.origin}${window.location.pathname}?portfolio=entity:${encodeURIComponent(ent.id)}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${encodeURIComponent(shareUrl)}`;
  const reportType = (ent.type === "trainer" || ent.type === "academy") ? "course" : "company";

  const html = `
    <div class="entity-type-${ent.type}" style="border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
      <div class="entity-banner" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div>
          <span class="entity-type-chip">${ent.typeLabel}</span>
          ${ent.verified ? `<span class="verified-pill">✓ موثّق رسمياً من آفاق</span>` : `<span class="unverified-pill">غير موثّق بعد</span>`}
          <h2 style="margin:6px 0 4px;">${escapeHtml(ent.name)}</h2>
          <div style="font-size:13px;">📍 ${escapeHtml(ent.city)} ${ent.licenseNo ? `&bull; 🪪 ${escapeHtml(ent.licenseNo)}` : ""} &bull; ⭐ التقييم: ${ent.rating}</div>
        </div>
        <div style="background:#fff;padding:6px;border-radius:10px;text-align:center;">
          <img src="${qrSrc}" style="width:82px;height:82px;display:block;" alt="QR" />
          <small style="color:#0f2544;font-size:10px;font-weight:800;">QR البورتفوليو</small>
        </div>
      </div>

      <div style="padding:18px;background:#fff;">
        <div class="entity-stats-row" style="margin-bottom:16px;">
          ${ent.stats.map(st => `<div class="entity-stat"><strong>${st.v}</strong><span>${st.l}</span></div>`).join("")}
        </div>

        <h4 style="margin:0 0 6px;color:#0f2544;">نبذة عن الجهة</h4>
        <p style="margin:0 0 14px;line-height:1.85;color:#334155;">${escapeHtml(ent.bio)}</p>

        <h4 style="margin:0 0 8px;color:#0f2544;">أبرز المميزات والخدمات</h4>
        <ul style="margin:0 0 16px;padding-inline-start:20px;line-height:1.9;color:#334155;">
          ${ent.highlights.map(h => `<li>${escapeHtml(h)}</li>`).join("")}
        </ul>

        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;margin-bottom:14px;font-size:12.5px;color:#475569;">
          🔒 <strong>مستند التوثيق (للإدارة فقط):</strong> ${ent.docUploaded ? `تم رفع (${ent.docName}) — محفوظ في الإدارة ولا يظهر للجمهور.` : "لم يتم رفع مستندات بعد."}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button class="afaq-btn afaq-btn-gold" onclick="sharePortfolioLink('entity', '${ent.id}')">🔗 مشاركة البورتفوليو</button>
          <button class="afaq-btn afaq-btn-danger" onclick="reportEntityById('${ent.id}', '${reportType}')">🚩 إبلاغ عن مخالفة</button>
        </div>
      </div>
    </div>
  `;
  openAfaqModal(`🏢 بورتفوليو — ${ent.typeLabel}`, html);
}

function reportEntityById(entityId, reportType) {
  const ent = AFAQ_ENTITIES_STORE.find(e => e.id === entityId);
  if (!ent) return;
  openReportModal({ targetType: reportType, targetId: ent.id, targetName: ent.name });
}

/* ---------- 3. رفع السجل التجاري / الترخيص للتوثيق ---------- */
function openVerificationUploadModal() {
  const html = `
    <div style="background:#eef6ff;border:1px solid #bfdbfe;padding:12px;border-radius:10px;margin-bottom:14px;font-size:13px;line-height:1.8;">
      🔒 <strong>خصوصية تامة:</strong> صورة السجل التجاري أو الترخيص الرسمي توصل <strong>لإدارة منصة آفاق فقط</strong> للمراجعة، ولا تظهر للجمهور نهائياً. فور الموافقة تظهر <strong>شارة «موثّق ✓»</strong>.
    </div>
    <div class="cv-field">
      <label>اختر الجهة:</label>
      <select id="verifyEntitySelect">
        ${AFAQ_ENTITIES_STORE.map(e => `<option value="${e.id}">${escapeHtml(e.name)} (${e.typeLabel})</option>`).join("")}
      </select>
    </div>
    <div class="cv-field">
      <label>رقم السجل التجاري أو الترخيص:</label>
      <input id="verifyLicenseInput" type="text" placeholder="مثال: سجل تجاري 45920 / ترخيص 842" />
    </div>
    <div class="cv-field">
      <label>ارفع صورة السجل التجاري / الترخيص:</label>
      <input id="verifyDocFile" type="file" accept="image/*,.pdf" />
    </div>
    <button class="afaq-btn afaq-btn-success" onclick="submitVerificationRequest()">📤 إرسال للإدارة لطلب شارة التوثيق ✓</button>
  `;
  openAfaqModal("📄 طلب توثيق الحساب (شارة موثّق ✓)", html);
}

function submitVerificationRequest() {
  const entId = document.getElementById("verifyEntitySelect").value;
  const lic = document.getElementById("verifyLicenseInput").value.trim();
  const file = document.getElementById("verifyDocFile").files[0];
  const ent = AFAQ_ENTITIES_STORE.find(e => e.id === entId);
  if (!ent) return;
  if (lic) ent.licenseNo = lic;
  ent.docUploaded = true;
  ent.docName = file ? file.name : "مستند_توثيق_مرفوع.jpg";
  closeAfaqModal();
  renderEntitiesView();
  alert("تم إرسال مستند التوثيق بنجاح لإدارة منصة آفاق (محفوظ بسرية تامة للمراجعة).");
}

/* ---------- 4. المشاركة المباشرة (Share) ---------- */
async function sharePortfolioLink(kind, id) {
  const ent = kind === "entity" ? AFAQ_ENTITIES_STORE.find(e => e.id === id) : null;
  const title = ent ? ent.name : currentUserCv.fullNameAr;
  const url = `${window.location.origin}${window.location.pathname}?portfolio=${encodeURIComponent(kind + ":" + id)}`;

  if (navigator.share) {
    try {
      await navigator.share({ title: `${title} — منصة آفاق`, text: "تصفح البورتفوليو الرسمي على منصة آفاق:", url });
      return;
    } catch (e) {}
  }
  try {
    await navigator.clipboard.writeText(url);
    alert("تم نسخ رابط البورتفوليو المباشر:\n" + url);
  } catch (e) {
    prompt("انسخ رابط البورتفوليو للمشاركة:", url);
  }
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* ---------- التشغيل التلقائي ---------- */
window.addEventListener("DOMContentLoaded", () => {
  renderCvStudio();
  renderEntitiesView();

  const params = new URLSearchParams(window.location.search);
  const pfParam = params.get("portfolio");
  if (pfParam) {
    if (pfParam.startsWith("entity:")) {
      openAfaqView("portfolios");
      openEntityPortfolioModal(pfParam.replace("entity:", ""));
    } else {
      openAfaqView("cv");
    }
  }
});
