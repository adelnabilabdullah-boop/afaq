/* =========================================================
   منصة آفاق (Afaq) — المرحلة 2 (ثنائي اللغة بالكامل AR / EN)
   محرك الترجمة + الـ CV الملون A4 + بورتفوليو الـ 5 جهات + التوثيق ✓
   ========================================================= */

let afaqLang = localStorage.getItem("afaq_lang") || "ar";

const AFAQ_DICT = {
  ar: {
    brandTitle: "منصة آفاق",
    brandSub: "التدريب • التوظيف • السياحة",
    navHome: "🏠 الرئيسية والهوية",
    navCv: "🎨 الـ CV والبورتفوليو الملون",
    navPortfolios: "🏢 بورتفوليو الجهات والتوثيق ✓",
    navCerts: "🎓 إدارة واعتماد الشهادات",
    navQr: "📷 التحقق من شهادة (QR)",
    navReports: "🚩 نظام البلاغات المصنّف",
    navBrandAssets: "🎨 لوجو وبنر المدربين (إدارة)",
    navTerms: "📜 الشروط والرسوم والاسترداد",
    topTerms: "📜 الشروط",
    heroBadge: "منصة آفاق — التدريب والتوظيف والسياحة",
    heroTitle: "أهلاً بك في منصة آفاق (Afaq)",
    heroDesc: "منصة مصرية متكاملة للتدريب الأونلاين والأوفلاين، التوظيف وإلحاق العمالة، وخدمات السياحة والسفر، بشهادات معتمدة وبورتفوليو احترافي.",
    heroBtnCv: "🎨 اصنع CV ملون بـ QR",
    heroBtnPf: "🏢 بورتفوليو الجهات",
    heroBtnCert: "🎓 الشهادات A4",
    homeQuickTitle: "قواعد المنصة والمعلومات السريعة (ⓘ)",
    card1Title: "الرصيد المعلّق والعمولة",
    card1Desc: "عمولة المنصة 15% وتُتاح مستحقات المدربين والأكاديميات للسحب بعد انتهاء الكورس.",
    card2Title: "السحب للمدربين والأكاديميات",
    card2Desc: "بنكي أو محفظة إلكترونية بنفس اسم صاحب الحساب المسجّل، والتحويل خلال يوم عمل.",
    card3Title: "البريزنتيشن والهوية البصرية",
    card3Desc: "تسليم قبل المحاضرة بـ 3–7 أيام (بحد أقصى 48 ساعة) مع التزام وضع اللوجو أو البنر.",
    btnDownloadAssets: "📥 تحميل اللوجو والبنر",
    btnAdminAssets: "⚙️ رفع/تحديث (إدارة)",
    cvSecTitle: "🎨 منشئ الـ CV والبورتفوليو الفردي الملون (A4)",
    cvSecDesc: "اختر اللون، عدّل بياناتك، أضف أي أقسام إضافية بحرية، وشارك رابطك أو اطبعه بكود QR جاهز.",
    btnShareCv: "🔗 مشاركة (Share)",
    btnPrintCv: "🖨️ طباعة / PDF ملون A4",
    pfSecTitle: "🏢 البورتفوليو الملون للجهات + التوثيق ✓",
    pfSecDesc: "كل فئة حساب ليها تصميم وألوان مختلفة (شركات — إلحاق عمالة — سياحة — مدربين — أكاديميات) مع حفظ مستندات التوثيق للإدارة فقط.",
    btnUploadDoc: "📄 رفع سجل تجاري / ترخيص",
    certSecTitle: "🎓 طابور اعتماد وطباعة الشهادات (لوحة الإدارة)",
    certSecDesc: "شهادة الأكاديمية (بالشراكة مع...) مقابل المدرب الفردي (بدون اسم مدرب)، وزر الطباعة الورقية (بالإمضاء بدون ختم).",
    btnScanQr: "📷 مسح QR",
    repSecTitle: "🚩 نظام البلاغات المصنّف حسب الفئة",
    repSecDesc: "كل فئة بتظهر فيها أسباب البلاغ الخاصة بيها فقط، وبلاغ الكورس بيجمّد الرصيد المعلّق تلقائياً.",
    repCard1Title: "1. بلاغ على كورس / مدرب / أكاديمية",
    repCard1Desc: "يشمل: طلب أموال خارج منصة آفاق، عدم الالتزام باللوجو/البنر، أو مخالفة المحتوى — مع تجميد تلقائي للرصيد المعلّق.",
    repCard1Btn: "🚩 تجربة بلاغ كورس",
    repCard2Title: "2. بلاغ على شركة / مكتب عمالة / سياحة",
    repCard2Desc: "يشمل: طلب رسوم غير معلنة، وظيفة أو عرض سفر وهمي، أو إساءة استخدام بيانات الـ CV.",
    repCard2Btn: "🚩 تجربة بلاغ شركة/مكتب",
    repCard3Title: "3. بلاغ على مستخدم (باحث / متدرب)",
    repCard3Desc: "يشمل: بيانات مزورة في الـ CV، إساءة في الشات أو المحاضرة، أو عدم حضور مقابلات متكرر.",
    repCard3Btn: "🚩 تجربة بلاغ شخص",
    mHome: "الرئيسية", mCv: "الـ CV", mPf: "الجهات", mCert: "الشهادات", mRep: "البلاغات"
  },
  en: {
    brandTitle: "Afaq Platform",
    brandSub: "Training • Recruitment • Tourism",
    navHome: "🏠 Home & Identity",
    navCv: "🎨 Colored CV & Portfolio",
    navPortfolios: "🏢 Organization Portfolios ✓",
    navCerts: "🎓 Certificates Approval",
    navQr: "📷 Verify Certificate (QR)",
    navReports: "🚩 Categorized Reports",
    navBrandAssets: "🎨 Trainer Logo & Banner (Admin)",
    navTerms: "📜 Terms, Fees & Refund",
    topTerms: "📜 Terms",
    heroBadge: "Afaq Platform — Training, Recruitment & Tourism",
    heroTitle: "Welcome to Afaq Platform",
    heroDesc: "An integrated Egyptian platform for live online & offline training, recruitment agencies, and travel services with verified certificates and colored portfolios.",
    heroBtnCv: "🎨 Build Colored CV + QR",
    heroBtnPf: "🏢 Entities Portfolios",
    heroBtnCert: "🎓 A4 Certificates",
    homeQuickTitle: "Platform Rules & Quick Info (ⓘ)",
    card1Title: "Pending Balance & Commission",
    card1Desc: "Afaq commission is 15%. Instructor & academy earnings unlock for withdrawal after course completion.",
    card2Title: "Withdrawals (Trainers & Academies)",
    card2Desc: "Bank account or e-wallet matching the registered account name. Processed within 1 business day.",
    card3Title: "Presentation & Visual Identity",
    card3Desc: "Submit 3–7 days before class (48h max deadline) with mandatory Afaq logo (online) or banner (offline).",
    btnDownloadAssets: "📥 Download Logo & Banner",
    btnAdminAssets: "⚙️ Upload / Update (Admin)",
    cvSecTitle: "🎨 Colored Personal CV & Portfolio Builder (A4)",
    cvSecDesc: "Pick your color theme, customize your bio and extra sections freely, print in full color, or share with QR.",
    btnShareCv: "🔗 Share Portfolio",
    btnPrintCv: "🖨️ Print / Save Colored PDF",
    pfSecTitle: "🏢 Colored Entity Portfolios & Verification ✓",
    pfSecDesc: "Distinct visual themes for Companies, Recruitment Agencies, Tourism, Trainers, and Academies. Verification documents stay private to Admin.",
    btnUploadDoc: "📄 Upload Commercial Reg / License",
    certSecTitle: "🎓 Certificate Approval & Printing Queue (Admin)",
    certSecDesc: "Academy courses show 'In Partnership with...'; solo trainers show no trainer name. Paper print keeps signature without stamp.",
    btnScanQr: "📷 Scan QR",
    repSecTitle: "🚩 Smart Categorized Reporting System",
    repSecDesc: "Tailored reasons per entity type. Course reports automatically freeze pending course funds until Admin review.",
    repCard1Title: "1. Report Course / Trainer / Academy",
    repCard1Desc: "Covers off-platform payment requests, missing Afaq logo/banner, or misleading content — with auto-freeze of pending balance.",
    repCard1Btn: "🚩 Test Course Report",
    repCard2Title: "2. Report Company / Agency / Tourism",
    repCard2Desc: "Covers undisclosed fees, fake job/travel offers, or misuse of applicant CV data.",
    repCard2Btn: "🚩 Test Company Report",
    repCard3Title: "3. Report User (Applicant / Trainee)",
    repCard3Desc: "Covers falsified CV data, misconduct in chat/class, or repeated interview no-shows.",
    repCard3Btn: "🚩 Test User Report",
    mHome: "Home", mCv: "CV", mPf: "Entities", mCert: "Certs", mRep: "Reports"
  }
};

function isEn() { return afaqLang === "en"; }

function toggleAfaqLang() {
  afaqLang = isEn() ? "ar" : "en";
  localStorage.setItem("afaq_lang", afaqLang);
  applyAfaqLanguage();
}

function applyAfaqLanguage() {
  const dict = AFAQ_DICT[afaqLang] || AFAQ_DICT.ar;
  document.documentElement.lang = afaqLang;
  document.documentElement.dir = isEn() ? "ltr" : "rtl";

  document.querySelectorAll("[data-i18n]").forEach(el => {
    const k = el.getAttribute("data-i18n");
    if (dict[k]) el.textContent = dict[k];
  });

  const topBtn = document.getElementById("topbarLangBtn");
  const sideBtn = document.getElementById("sidebarLangBtn");
  if (topBtn) topBtn.textContent = isEn() ? "🌐 عربي" : "🌐 EN";
  if (sideBtn) sideBtn.textContent = isEn() ? "🌐 العربية" : "🌐 English";

  renderCvStudio();
  renderEntitiesView();
  renderAdminCertsList();
  renderReportsLog();
}

/* ---------- ترجمة تلميحات (ⓘ) والشروط والبلاغات حسب اللغة ---------- */
const AFAQ_INFO_TIPS_EN = {
  pending_balance: "Pending Balance: Course earnings after Afaq's 15% commission. Automatically moves to Withdrawable Balance once the course completes (unless an open dispute exists).",
  withdrawal: "Withdrawals are exclusively for Trainers, Academies, and Training Centers via Bank Account or E-Wallet under the exact registered account name. Processed within 1 business day.",
  presentation_48h: "Presentations should be uploaded 3–7 days before class (mandatory 48h deadline). Late uploads alert Admin to decide whether to pause or proceed. Afaq logo (online) and banner (offline) are required.",
  paper_cert: "Printed Certificate (300 EGP): Printed with CEO signature and hand-stamped with Afaq's physical ink stamp. Verification QR status updates to 'Digital + Physical Stamped Copy'.",
  featured_ad: "Featured Ad (100 EGP for 7 days): Pins your listing at the top with a Featured badge automatically for 7 days.",
  verification: "Verified Badge ✓: Granted to Companies, Recruitment Agencies, Tourism Offices, and Academies after Admin reviews their private commercial register or official license."
};

const _origShowInfoTip = window.showInfoTip;
window.showInfoTip = function (key) {
  if (!isEn()) return _origShowInfoTip(key);
  const text = AFAQ_INFO_TIPS_EN[key] || "Helpful guide from Afaq Platform.";
  openAfaqModal("ℹ️ Quick Information", `<p style="line-height:1.85;font-size:15px;margin:0;">${text}</p>`);
};

const AFAQ_TERMS_EN = {
  trainers: `
    <h4>Trainers, Academies &amp; Training Centers</h4>
    <ul>
      <li><strong>Course Approval:</strong> All online live and offline courses require Afaq Management approval before publishing.</li>
      <li><strong>Presentation Deadline:</strong> Recommended 3–7 days prior; mandatory <strong>48-hour</strong> deadline before class. Delays trigger an Admin alert to pause or proceed.</li>
      <li><strong>Visual Identity:</strong> Official <strong>Afaq Logo</strong> is mandatory in online slides; <strong>Afaq Banner</strong> is mandatory in offline halls.</li>
      <li><strong>Certificates:</strong> Issued under Afaq Platform. Academies display <em>"In Partnership with [Name]"</em>; solo trainers are never named on certificates.</li>
      <li><strong>Commission &amp; Payouts:</strong> 15% platform fee. Earnings stay in Pending Balance until course completion. Withdrawals (Bank/E-Wallet matching registered name) are exclusive to Trainers &amp; Academies and settle within <strong>1 business day</strong>.</li>
    </ul>`,
  companies: `
    <h4>Companies, Recruitment &amp; Tourism Agencies</h4>
    <ul>
      <li><strong>Direct Publishing:</strong> Agencies &amp; companies publish directly while bearing full legal responsibility for listing accuracy.</li>
      <li><strong>Verification ✓:</strong> Upload official license/commercial register (private to Admin) to earn the Verified badge.</li>
      <li><strong>Fair Reviews &amp; Featured Ads:</strong> Only actual applicants/clients may rate agencies. Featured Ads cost <strong>100 EGP / 7 days</strong> and are non-refundable once active.</li>
    </ul>`,
  users: `
    <h4>Job Seekers &amp; Trainees</h4>
    <ul>
      <li><strong>Accurate Data:</strong> Full English name must be accurate as it auto-prints on accredited certificates.</li>
      <li><strong>Certificate Eligibility:</strong> Online live attendance is tracked automatically; minimum <strong>75% attendance</strong> is required.</li>
      <li><strong>Printed Copy:</strong> Hardcopy stamped certificate costs <strong>300 EGP</strong> and updates QR verification status accordingly.</li>
    </ul>`,
  refund: `
    <h4>Paymob Payments &amp; Refund Policy</h4>
    <ul>
      <li><strong>Automatic Top-Up:</strong> Instant wallet deposits via <strong>Paymob</strong> (Visa/Mastercard &amp; E-Wallets).</li>
      <li><strong>100% Refund:</strong> If a course is canceled by the provider/Admin, or requested by the trainee at least <strong>48 hours</strong> before start.</li>
      <li><strong>Disputes:</strong> After course start or within 48 hours, refunds require a verified report; Admin freezes pending course funds during investigation.</li>
      <li><strong>Non-Refundable:</strong> Activated Featured Ads, subscriptions, and printed certificates already in production.</li>
    </ul>`,
  moderation: `
    <h4>Admin Oversight &amp; 3-Strike Policy</h4>
    <ul>
      <li><strong>Full Oversight:</strong> Afaq Management may review posts, chats, and live classes, intervene officially as <strong>"Afaq Platform Management"</strong>, and freeze/edit/archive any violation permanently.</li>
      <li><strong>3-Strike System:</strong> 1st &amp; 2nd warnings are logged officially; the <strong>3rd strike results in an account block</strong>.</li>
      <li><strong>Immediate Block:</strong> Fraud, forgery, or requesting off-platform payments result in instant balance freeze or ban.</li>
    </ul>`
};

const _origOpenTerms = window.openTermsModal;
window.openTermsModal = function (defaultTab = "trainers") {
  if (!isEn()) return _origOpenTerms(defaultTab);
  const tabs = [
    ["trainers", "Trainers & Academies"],
    ["companies", "Companies & Tourism"],
    ["users", "Users & Trainees"],
    ["refund", "Payments & Refund"],
    ["moderation", "Moderation & Strikes"]
  ];
  const html = `
    <div class="terms-tabs">
      ${tabs.map(([id, label]) => `<button class="terms-tab ${id === defaultTab ? "active" : ""}" data-tab="${id}">${label}</button>`).join("")}
    </div>
    <div id="afaqTermsBody" class="terms-box">${AFAQ_TERMS_EN[defaultTab]}</div>
  `;
  openAfaqModal("📜 Terms, Fees & Refund Policy — Afaq Platform", html);
  document.querySelectorAll(".terms-tab").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll(".terms-tab").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("afaqTermsBody").innerHTML = AFAQ_TERMS_EN[btn.dataset.tab];
    };
  });
};

const AFAQ_REPORT_REASONS_EN = {
  course: [
    "Requesting off-platform payment outside Afaq",
    "Canceling or delaying class without prior notice",
    "Course content does not match published description",
    "Not displaying Afaq logo (online) or banner (offline)",
    "Misconduct inside live class or group chat"
  ],
  company: [
    "Undisclosed fees or suspected fraud",
    "Fake job listing or misleading travel offer",
    "Failure to honor scheduled interview or offer terms",
    "Misuse of applicant CV or phone contact data",
    "Violation of Afaq platform standards"
  ],
  person: [
    "Falsified CV data or impersonation",
    "Harassment or verbal abuse in chat or class",
    "Repeated interview no-shows after confirmation",
    "Inappropriate content or violating posts"
  ]
};

const _origOpenReport = window.openReportModal;
window.openReportModal = function (opts) {
  if (!isEn()) return _origOpenReport(opts);
  const { targetType, targetId, targetName, courseId = null, onSubmit } = opts;
  const reasons = AFAQ_REPORT_REASONS_EN[targetType] || AFAQ_REPORT_REASONS_EN.person;
  const typeLabel = targetType === "course"
    ? "Report Course / Trainer / Academy"
    : targetType === "company"
      ? "Report Company / Agency / Tourism"
      : "Report User";

  const freezeNote = targetType === "course"
    ? `<div style="background:#fff8e1;border:1px solid #f0c36d;padding:10px;border-radius:10px;font-size:13px;margin-bottom:12px;">
         ⚠️ Payments go strictly through Afaq. Reporting a course <strong>automatically freezes its pending balance</strong> until Admin reviews logs and chat.
       </div>`
    : "";

  const html = `
    ${freezeNote}
    <p style="margin-top:0;"><strong>Reported Party:</strong> ${escapeHtml(targetName)}</p>
    <label style="display:block;font-weight:700;margin-bottom:6px;">Select Reason:</label>
    <select id="afaqReportReason" style="width:100%;padding:10px;border:1.5px solid #cbd4e1;border-radius:10px;margin-bottom:12px;font-family:inherit;">
      ${reasons.map(r => `<option value="${r}">${r}</option>`).join("")}
      <option value="Other">Other (explain below)</option>
    </select>
    <label style="display:block;font-weight:700;margin-bottom:6px;">Additional Details (optional):</label>
    <textarea id="afaqReportDetails" rows="4" placeholder="Describe the issue clearly..."
      style="width:100%;padding:10px;border:1.5px solid #cbd4e1;border-radius:10px;margin-bottom:14px;font-family:inherit;"></textarea>
    <button class="afaq-btn afaq-btn-danger" id="afaqReportSubmitBtn">🚨 Submit Report to Afaq Management</button>
  `;
  openAfaqModal(`🚩 ${typeLabel}`, html);

  document.getElementById("afaqReportSubmitBtn").onclick = async () => {
    const payload = {
      id: "REP-" + Date.now().toString().slice(-5),
      targetType, targetId, targetName, courseId,
      reason: document.getElementById("afaqReportReason").value,
      details: document.getElementById("afaqReportDetails").value.trim(),
      autoFreezePendingCourseFunds: targetType === "course",
      status: "open",
      createdAt: new Date().toLocaleString("en-GB")
    };
    AFAQ_REPORTS_LOG.unshift(payload);
    if (onSubmit) await onSubmit(payload);
    closeAfaqModal();
    renderReportsLog();
  };
};

/* ---------- بيانات الـ CV الفردي ---------- */
const AFAQ_CV_STORAGE_KEY = "afaq_user_cv_v2";

const DEFAULT_USER_CV = {
  id: "USER-AFAQ-101",
  theme: "navy",
  fullNameAr: "محمد أحمد حسن علي",
  fullNameEn: "MOHAMED AHMED HASSAN ALI",
  jobTitle: "مهندس ومشرف تنفيذ مواقع إنشائية",
  jobTitleEn: "Senior Civil Site Supervisor",
  phone: "0100-000-0000",
  email: "mohamed.hassan@example.com",
  city: "القاهرة — مصر (متاح للسفر)",
  experienceYears: "6 Years Exp. / 6 سنوات خبرة",
  photoUrl: "",
  bio: "مشرف تنفيذ إنشاءات وتشطيبات بخبرة عملية في إدارة فرق العمل بالمواقع الكبرى، متابعة الجداول الزمنية، وضبط جودة الأعمال وفق المواصفات الهندسية.",
  skills: ["إدارة المواقع", "قراءة المخططات", "حصر الكميات", "التشطيبات", "HSE Safety", "AutoCAD"],
  experiences: [
    {
      role: "مشرف تنفيذ مواقع أول / Senior Site Supervisor",
      place: "شركة النيل للمقاولات — القاهرة",
      period: "2023 – Present",
      desc: "الإشراف اليومي على فرق التنفيذ والتشطيبات، إعداد التقارير الفنية، ومراجعة مستخلصات المقاولين."
    },
    {
      role: "مشرف موقع إنشاءات / Construction Supervisor",
      place: "مجموعة الخليج للمقاولات — الإمارات",
      period: "2020 – 2023",
      desc: "متابعة أعمال الهيكل الخرساني والمباني والتسليم للاستشاري طبقاً لمعايير الجودة."
    }
  ],
  education: "B.Sc. — Cairo University (2019)",
  customSections: [
    { title: "اللغات / Languages", content: "Arabic (Native) • English (Very Good)" },
    { title: "معلومات إضافية / Additional Info", content: "Valid Driving License • Ready for GCC Relocation" }
  ],
  showAfaqCerts: true
};

/* ---------- بيانات بورتفوليو الجهات (ثنائية اللغة AR / EN) ---------- */
const AFAQ_ENTITIES_STORE = [
  {
    id: "ENT-COMP-01", type: "company",
    typeLabelAr: "شركة توظيف مباشر", typeLabelEn: "Direct Hiring Company",
    nameAr: "المجموعة العالمية للمقاولات والإنشاءات", nameEn: "Al-Alamiya Contracting & Construction Group",
    cityAr: "القاهرة الجديدة — مصر", cityEn: "New Cairo, Egypt",
    verified: true, docUploaded: true, docName: "commercial_reg.jpg", rating: "4.8",
    statsAr: [{ v: "14", l: "وظيفة نشطة" }, { v: "320+", l: "تم تعيينهم" }, { v: "12 سنة", l: "في السوق" }],
    statsEn: [{ v: "14", l: "Open Jobs" }, { v: "320+", l: "Hired" }, { v: "12 Yrs", l: "Experience" }],
    bioAr: "شركة مقاولات متكاملة متخصصة في المشروعات السكنية والإدارية الكبرى والتشطيبات المتكاملة في مصر والشرق الأوسط.",
    bioEn: "Full-scale contracting company specializing in major residential, commercial, and finishing projects across Egypt and MENA.",
    tagsAr: ["هندسة مدنية", "إشراف تنفيذ", "تشطيبات", "سلامة مهنية"],
    tagsEn: ["Civil Eng", "Site Supervision", "Finishing", "HSE"],
    highlightsAr: ["رواتب مجزية وتأمينات اجتماعية وطبية", "تعاقد مباشر بدون وسطاء", "مقابلات أسبوعية منتظمة"],
    highlightsEn: ["Competitive salaries & medical/social insurance", "Direct hiring with zero broker fees", "Weekly structured interviews"]
  },
  {
    id: "ENT-AGNC-02", type: "agency",
    typeLabelAr: "مكتب إلحاق عمالة بالخارج", typeLabelEn: "Overseas Recruitment Agency",
    nameAr: "مكتب الرواد لإلحاق العمالة المصرية بالخارج", nameEn: "Al-Rowad Overseas Recruitment Agency",
    cityAr: "المهندسين — الجيزة", cityEn: "Mohandessin, Giza",
    licenseNo: "License #842", verified: true, docUploaded: true, docName: "agency_license.jpg", rating: "4.9",
    statsAr: [{ v: "28", l: "فرصة سفر" }, { v: "1,450+", l: "مسافر" }, { v: "4 دول", l: "وجهات التعاقد" }],
    statsEn: [{ v: "28", l: "Active Offers" }, { v: "1,450+", l: "Placed" }, { v: "4 GCC", l: "Destinations" }],
    bioAr: "مكتب مرخص لإلحاق الكوادر الهندسية والفنية والطبية والإدارية بكبرى الشركات في السعودية والإمارات وقطر والكويت.",
    bioEn: "Licensed agency placing engineering, technical, medical, and admin professionals in KSA, UAE, Qatar, and Kuwait.",
    tagsAr: ["السعودية", "الإمارات", "قطر", "عمالة فنية", "مهندسين"],
    tagsEn: ["KSA", "UAE", "Qatar", "Technicians", "Engineers"],
    highlightsAr: ["ترخيص رسمي معتمد من وزارة العمل", "تأكيد مواعيد المقابلات عبر آفاق", "تقييمات حقيقية من المتقدمين فقط"],
    highlightsEn: ["Ministry of Labor licensed", "Instant interview confirmations on Afaq", "Verified applicant-only ratings"]
  },
  {
    id: "ENT-TOUR-03", type: "tourism",
    typeLabelAr: "مكتب سياحة وحجز طيران", typeLabelEn: "Tourism & Flight Booking Office",
    nameAr: "أفق للسياحة وحجوزات الطيران والتأشيرات", nameEn: "Ofoq Travel, Flights & Visa Services",
    cityAr: "مدينة نصر — القاهرة", cityEn: "Nasr City, Cairo",
    licenseNo: "Tourism Lic. A-1920", verified: false, docUploaded: true, docName: "tourism_license.jpg", rating: "4.7",
    statsAr: [{ v: "19", l: "عرض نشط" }, { v: "24/7", l: "دعم الحجز" }, { v: "4.7 ★", l: "تقييم العملاء" }],
    statsEn: [{ v: "19", l: "Live Offers" }, { v: "24/7", l: "Booking Support" }, { v: "4.7 ★", l: "Client Rating" }],
    bioAr: "حجز تذاكر طيران دولي وداخلي بأفضل الأسعار، برامج عمرة مميزة، تجهيز ملفات التأشيرات، ورحلات شرم الشيخ والغردقة.",
    bioEn: "International & domestic flight tickets, Umrah packages, visa file preparation, and Red Sea holiday trips.",
    tagsAr: ["حجز طيران", "برامج عمرة", "تأشيرات", "رحلات داخلية"],
    tagsEn: ["Flights", "Umrah", "Visas", "Trips"],
    highlightsAr: ["إصدار فوري لتذاكر الطيران", "عروض حصرية لمستخدمي منصة آفاق", "استفسار وحجز مباشر عبر المنصة"],
    highlightsEn: ["Instant flight ticketing", "Exclusive deals for Afaq members", "Direct booking inquiries in-app"]
  },
  {
    id: "ENT-TRNR-04", type: "trainer",
    typeLabelAr: "مدرب معتمد", typeLabelEn: "Certified Trainer",
    nameAr: "م. طارق منصور — مدرب إدارة مشروعات", nameEn: "Eng. Tarek Mansour — Project Management Trainer",
    cityAr: "أونلاين + القاهرة", cityEn: "Online + Cairo",
    verified: true, docUploaded: true, docName: "trainer_id.jpg", rating: "4.9",
    statsAr: [{ v: "18", l: "دورة منفّذة" }, { v: "890+", l: "متدرب" }, { v: "11 سنة", l: "خبرة تدريب" }],
    statsEn: [{ v: "18", l: "Courses" }, { v: "890+", l: "Trainees" }, { v: "11 Yrs", l: "Teaching" }],
    bioAr: "مدرب محترف في إدارة المواقع الإنشائية، التخطيط الزمني، وإعداد التقارير الهندسية العملية للمهندسين والمشرفين.",
    bioEn: "Professional instructor in construction site management, scheduling, and practical site reporting.",
    tagsAr: ["إدارة مشروعات", "إشراف مواقع", "PMP تطبيقي"],
    tagsEn: ["Project Mgmt", "Site Supervision", "Practical PMP"],
    highlightsAr: ["محاضرات لايف تفاعلية عبر قاعة آفاق", "الشهادة تصدر رسمياً باسم منصة آفاق", "تطبيق عملي على مشاريع حقيقية"],
    highlightsEn: ["Interactive live sessions inside Afaq", "Certificates issued officially by Afaq", "Real-world construction case studies"]
  },
  {
    id: "ENT-ACAD-05", type: "academy",
    typeLabelAr: "أكاديمية ومركز تدريب شريك", typeLabelEn: "Partner Training Academy",
    nameAr: "أكاديمية النيل الهندسية للتدريب", nameEn: "Nile Engineering Academy",
    cityAr: "الدقي — الجيزة", cityEn: "Dokki, Giza",
    verified: true, docUploaded: true, docName: "academy_reg.jpg", rating: "4.9",
    statsAr: [{ v: "34", l: "برنامج تدريبي" }, { v: "2,100+", l: "خريج" }, { v: "شريك ✓", l: "في شهادات آفاق" }],
    statsEn: [{ v: "34", l: "Programs" }, { v: "2,100+", l: "Graduates" }, { v: "Partner ✓", l: "Afaq Co-Branded" }],
    bioAr: "أكاديمية تدريبية متخصصة في الدبلومات الهندسية والتقنية والإدارية بقاعات مجهزة بالكامل وبرامج أونلاين مباشرة.",
    bioEn: "Specialized training academy offering engineering, tech, and business diplomas online and in fully equipped halls.",
    tagsAr: ["دبلومات هندسية", "شراكة شهادات آفاق", "قاعات مجهزة"],
    tagsEn: ["Engineering Diplomas", "Afaq Co-Branded Certs", "Equipped Halls"],
    highlightsAr: ["اسم الأكاديمية يظهر بالشراكة في شهادة آفاق", "قاعات تدريب مجهزة بالكامل", "تقييمات معتمدة من الخريجين"],
    highlightsEn: ["Academy name co-branded on Afaq certificates", "Fully equipped offline training rooms", "Verified graduate reviews"]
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

/* ---------- التنقل الموحّد ---------- */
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

/* ---------- 1. الـ CV الفردي الملون A4 (يدعم AR / EN) ---------- */
function renderCvStudio() {
  renderCvEditor();
  renderCvPreview();
}

function renderCvEditor() {
  const box = document.getElementById("cvEditorContainer");
  if (!box) return;
  const en = isEn();

  const themes = [
    ["navy", en ? "Navy & Gold" : "كحلي وذهبي", "#0f2544"],
    ["emerald", en ? "Emerald" : "زمردي فخم", "#0d4a3e"],
    ["royal", en ? "Royal Blue" : "أزرق ملكي", "#1a3b7c"],
    ["burgundy", en ? "Burgundy" : "عنابي راقي", "#5c162e"]
  ];

  box.innerHTML = `
    <h4 style="margin:0 0 10px;color:#0f2544;">🎨 ${en ? "Choose CV Color Theme" : "اختر لون الـ CV"}</h4>
    <div class="theme-swatches">
      ${themes.map(([id, label, color]) => `
        <button class="swatch-btn ${currentUserCv.theme === id ? "active" : ""}"
          style="background:${color};" onclick="setCvTheme('${id}')">${label}</button>
      `).join("")}
    </div>

    <div class="cv-field"><label>${en ? "Profile Photo (Optional):" : "الصورة الشخصية (اختياري):"}</label><input type="file" accept="image/*" onchange="uploadCvPhoto(event)" /></div>
    <div class="cv-field"><label>${en ? "Full Name (Arabic):" : "الاسم بالكامل (عربي):"}</label><input type="text" value="${escapeHtml(currentUserCv.fullNameAr)}" oninput="updateCvField('fullNameAr', this.value)" /></div>
    <div class="cv-field"><label>${en ? "Full Name (English — for Certificates):" : "الاسم الرباعي (إنجليزي — للشهادات):"}</label><input type="text" value="${escapeHtml(currentUserCv.fullNameEn)}" oninput="updateCvField('fullNameEn', this.value)" /></div>
    <div class="cv-field"><label>${en ? "Job Title / Specialty:" : "المسمى الوظيفي / التخصص:"}</label><input type="text" value="${escapeHtml(en ? (currentUserCv.jobTitleEn || currentUserCv.jobTitle) : currentUserCv.jobTitle)}" oninput="updateCvField('${en ? "jobTitleEn" : "jobTitle"}', this.value)" /></div>
    <div class="cv-field"><label>${en ? "Professional Summary:" : "النبذة المهنية:"}</label><textarea rows="3" oninput="updateCvField('bio', this.value)">${escapeHtml(currentUserCv.bio)}</textarea></div>
    <div class="cv-field"><label>${en ? "Location & Travel Readiness:" : "المحافظة والجاهزية للسفر:"}</label><input type="text" value="${escapeHtml(currentUserCv.city)}" oninput="updateCvField('city', this.value)" /></div>
    <div class="cv-field"><label>${en ? "Phone:" : "رقم التواصل:"}</label><input type="text" value="${escapeHtml(currentUserCv.phone)}" oninput="updateCvField('phone', this.value)" /></div>
    <div class="cv-field"><label>${en ? "Email:" : "البريد الإلكتروني:"}</label><input type="text" value="${escapeHtml(currentUserCv.email)}" oninput="updateCvField('email', this.value)" /></div>
    <div class="cv-field"><label>${en ? "Education:" : "المؤهل الدراسي:"}</label><input type="text" value="${escapeHtml(currentUserCv.education)}" oninput="updateCvField('education', this.value)" /></div>
    <div class="cv-field"><label>${en ? "Skills (comma separated):" : "المهارات (افصل بفاصلة):"}</label><input type="text" value="${escapeHtml(currentUserCv.skills.join(en ? ", " : "، "))}" oninput="updateCvSkills(this.value)" /></div>

    <hr style="border:none;border-top:1px solid #e5e9f0;margin:14px 0;" />

    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <strong style="font-size:13.5px;color:#0f2544;">💼 ${en ? "Work Experience" : "الخبرات العملية"}</strong>
      <button class="afaq-btn afaq-btn-outline" style="padding:5px 10px;font-size:12px;" onclick="openAddExpModal()">+ ${en ? "Add Experience" : "إضافة خبرة"}</button>
    </div>
    ${currentUserCv.experiences.map((exp, idx) => `
      <div class="custom-sec-item">
        <div>
          <strong style="font-size:12.5px;">${escapeHtml(exp.role)}</strong>
          <div style="font-size:11.5px;color:#556;">${escapeHtml(exp.place)} (${escapeHtml(exp.period)})</div>
        </div>
        <button class="afaq-btn afaq-btn-danger" style="padding:4px 8px;font-size:11px;" onclick="removeCvExp(${idx})">${en ? "Del" : "حذف"}</button>
      </div>
    `).join("")}

    <hr style="border:none;border-top:1px solid #e5e9f0;margin:14px 0;" />

    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <strong style="font-size:13.5px;color:#0f2544;">✨ ${en ? "Custom Extra Sections" : "إضافات وأقسام مخصصة"}</strong>
      <button class="afaq-btn afaq-btn-gold" style="padding:5px 10px;font-size:12px;" onclick="openAddCustomSecModal()">+ ${en ? "Add Section" : "قسم جديد"}</button>
    </div>
    ${currentUserCv.customSections.map((sec, idx) => `
      <div class="custom-sec-item">
        <div>
          <strong style="font-size:12.5px;">${escapeHtml(sec.title)}</strong>
          <div style="font-size:11.5px;color:#556;">${escapeHtml(sec.content)}</div>
        </div>
        <button class="afaq-btn afaq-btn-danger" style="padding:4px 8px;font-size:11px;" onclick="removeCustomSec(${idx})">${en ? "Del" : "حذف"}</button>
      </div>
    `).join("")}

    <label style="display:flex;align-items:center;gap:8px;margin-top:12px;font-size:13px;font-weight:700;cursor:pointer;">
      <input type="checkbox" ${currentUserCv.showAfaqCerts ? "checked" : ""} onchange="updateCvField('showAfaqCerts', this.checked)" />
      ${en ? "Auto-display verified Afaq certificates in CV" : "إظهار شهادات منصة آفاق المعتمدة تلقائياً في الـ CV"}
    </label>
  `;
}

function buildCvSheetHTML(cv) {
  const en = isEn();
  const portfolioUrl = `${window.location.origin}${window.location.pathname}?portfolio=cv:${encodeURIComponent(cv.id)}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(portfolioUrl)}`;

  const displayName = en ? cv.fullNameEn : cv.fullNameAr;
  const subName = en ? cv.fullNameAr : cv.fullNameEn;
  const displayRole = en ? (cv.jobTitleEn || cv.jobTitle) : cv.jobTitle;

  const initials = (displayName || "AF").trim().split(/\s+/).slice(0, 2).map(w => w[0]).join(" ");
  const avatarHTML = cv.photoUrl
    ? `<img class="cv-avatar-img" src="${cv.photoUrl}" alt="${escapeHtml(displayName)}" />`
    : `<div class="cv-avatar-initials">${escapeHtml(initials)}</div>`;

  const approvedCerts = (typeof AFAQ_CERTS_STORE !== "undefined" ? AFAQ_CERTS_STORE : [])
    .filter(c => c.approvalStatus === "approved");

  const certsHTML = cv.showAfaqCerts && approvedCerts.length
    ? `
      <div class="cv-block">
        <h3>🎓 ${en ? "Accredited Afaq Certificates" : "شهادات معتمدة من منصة آفاق"}</h3>
        ${approvedCerts.map(c => `
          <div class="cv-cert-badge-row">
            <div>
              <strong>${escapeHtml(c.courseTitle)}</strong>
              <div style="font-size:11.5px;color:#4a5a6e;">
                ${c.providerType === "academy" && c.partnerName ? (en ? `In Partnership with ${escapeHtml(c.partnerName)} • ` : `بالشراكة مع ${escapeHtml(c.partnerName)} • `) : ""}
                ${en ? "ID:" : "كود التحقق:"} <strong>${c.id}</strong> (${c.issuedDate})
              </div>
            </div>
            <span style="color:#1b7a46;font-weight:800;font-size:11.5px;">✓ ${en ? "Verified" : "موثّقة"}</span>
          </div>
        `).join("")}
      </div>
    ` : "";

  return `
    <div id="afaqCvPrintTarget" class="afaq-cv-sheet theme-${cv.theme}" dir="${en ? "ltr" : "rtl"}">
      <aside class="cv-side">
        <div>
          <div class="cv-avatar-wrap">
            ${avatarHTML}
            <div style="font-size:12px;color:#e2e8f0;font-weight:700;">${escapeHtml(cv.experienceYears || "")}</div>
          </div>

          <div class="cv-side-sec">
            <h4>📞 ${en ? "Contact" : "بيانات التواصل"}</h4>
            <ul class="cv-contact-list">
              <li>📍 ${escapeHtml(cv.city)}</li>
              <li>📱 ${escapeHtml(cv.phone)}</li>
              <li>✉️ ${escapeHtml(cv.email)}</li>
            </ul>
          </div>

          <div class="cv-side-sec">
            <h4>⚡ ${en ? "Core Skills" : "المهارات الأساسية"}</h4>
            <div class="cv-skill-tags">
              ${cv.skills.filter(Boolean).map(s => `<span class="cv-skill-pill">${escapeHtml(s)}</span>`).join("")}
            </div>
          </div>

          <div class="cv-side-sec">
            <h4>🎓 ${en ? "Education" : "المؤهل الدراسي"}</h4>
            <div style="font-size:12.5px;line-height:1.7;color:#e6eef9;">${escapeHtml(cv.education)}</div>
          </div>
        </div>

        <div class="cv-qr-box">
          <img src="${qrSrc}" alt="Portfolio QR" />
          <small>${en ? "Scan for Online Portfolio" : "امسح لفتح البورتفوليو أونلاين"}</small>
          <span style="font-size:10px;color:#556;">Afaq Verified Portfolio</span>
        </div>
      </aside>

      <div class="cv-main">
        <div class="cv-header-banner">
          <div>
            <h1>${escapeHtml(displayName)}</h1>
            <div class="en-name">${escapeHtml(subName)}</div>
            <div class="job-role">${escapeHtml(displayRole)}</div>
          </div>
          <div class="cv-afaq-mini-brand">
            <img src="${AFAQ_ASSETS.logo}" alt="Afaq" />
            <span>${en ? "Afaq Platform" : "منصة آفاق"}</span>
          </div>
        </div>

        <div class="cv-block">
          <h3>👤 ${en ? "Professional Summary" : "النبذة المهنية"}</h3>
          <p class="cv-bio-text">${escapeHtml(cv.bio)}</p>
        </div>

        <div class="cv-block">
          <h3>💼 ${en ? "Work Experience" : "الخبرات العملية"}</h3>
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

function setCvTheme(theme) { currentUserCv.theme = theme; saveUserCv(); renderCvStudio(); }
function updateCvField(field, value) { currentUserCv[field] = value; saveUserCv(); renderCvPreview(); }
function updateCvSkills(raw) { currentUserCv.skills = raw.split(/[،,]/).map(s => s.trim()).filter(Boolean); saveUserCv(); renderCvPreview(); }

function uploadCvPhoto(e) {
  const file = e.target.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = () => { currentUserCv.photoUrl = r.result; saveUserCv(); renderCvPreview(); };
  r.readAsDataURL(file);
}

function openAddExpModal() {
  const en = isEn();
  openAfaqModal(en ? "💼 Add Work Experience" : "💼 إضافة خبرة عملية جديدة", `
    <div class="cv-field"><label>${en ? "Job Role:" : "المسمى الوظيفي:"}</label><input id="newExpRole" /></div>
    <div class="cv-field"><label>${en ? "Company & Location:" : "اسم الشركة والمكان:"}</label><input id="newExpPlace" /></div>
    <div class="cv-field"><label>${en ? "Period:" : "الفترة الزمنية:"}</label><input id="newExpPeriod" placeholder="2022 – 2025" /></div>
    <div class="cv-field"><label>${en ? "Key Achievements:" : "أبرز المهام والإنجازات:"}</label><textarea id="newExpDesc" rows="3"></textarea></div>
    <button class="afaq-btn afaq-btn-primary" onclick="saveNewExp()">💾 ${en ? "Save to CV" : "حفظ وإضافة للـ CV"}</button>
  `);
}

function saveNewExp() {
  const role = document.getElementById("newExpRole").value.trim();
  const place = document.getElementById("newExpPlace").value.trim();
  const period = document.getElementById("newExpPeriod").value.trim();
  const desc = document.getElementById("newExpDesc").value.trim();
  if (!role) return alert(isEn() ? "Please enter job role." : "يرجى كتابة المسمى الوظيفي.");
  currentUserCv.experiences.unshift({ role, place, period, desc });
  saveUserCv(); closeAfaqModal(); renderCvStudio();
}

function removeCvExp(idx) { currentUserCv.experiences.splice(idx, 1); saveUserCv(); renderCvStudio(); }

function openAddCustomSecModal() {
  const en = isEn();
  openAfaqModal(en ? "✨ Add Custom Section" : "✨ إضافة قسم مخصص في البورتفوليو", `
    <div class="cv-field"><label>${en ? "Section Title (Projects, Awards, Licenses...):" : "عنوان القسم (المشاريع، الجوائز، الرخص...):"}</label><input id="newSecTitle" /></div>
    <div class="cv-field"><label>${en ? "Content:" : "المحتوى:"}</label><textarea id="newSecContent" rows="4"></textarea></div>
    <button class="afaq-btn afaq-btn-gold" onclick="saveNewCustomSec()">➕ ${en ? "Add to CV" : "إضافة للـ CV"}</button>
  `);
}

function saveNewCustomSec() {
  const title = document.getElementById("newSecTitle").value.trim();
  const content = document.getElementById("newSecContent").value.trim();
  if (!title || !content) return alert(isEn() ? "Please enter title and content." : "يرجى كتابة العنوان والمحتوى.");
  currentUserCv.customSections.push({ title, content });
  saveUserCv(); closeAfaqModal(); renderCvStudio();
}

function removeCustomSec(idx) { currentUserCv.customSections.splice(idx, 1); saveUserCv(); renderCvStudio(); }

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
  setTimeout(() => { window.print(); setTimeout(cleanup, 1200); }, 200);
}

/* ---------- 2. بورتفوليو الجهات الملون (AR / EN) + التوثيق ✓ ---------- */
function renderEntitiesView() {
  const filterBar = document.getElementById("portfolioFilterBar");
  const grid = document.getElementById("entitiesGrid");
  if (!filterBar || !grid) return;
  const en = isEn();

  const filters = [
    ["all", en ? "All (5 Types)" : "الكل (5 فئات)"],
    ["company", en ? "🏢 Companies" : "🏢 الشركات"],
    ["agency", en ? "✈️ Recruitment" : "✈️ إلحاق العمالة"],
    ["tourism", en ? "🌴 Tourism" : "🌴 السياحة والطيران"],
    ["trainer", en ? "👨‍🏫 Trainers" : "👨‍🏫 المدربون"],
    ["academy", en ? "🎓 Academies" : "🎓 الأكاديميات"]
  ];

  filterBar.innerHTML = filters.map(([id, label]) => `
    <button class="pf-filter-btn ${activeEntityFilter === id ? "active" : ""}"
      onclick="setEntityFilter('${id}')">${label}</button>
  `).join("");

  const list = activeEntityFilter === "all"
    ? AFAQ_ENTITIES_STORE
    : AFAQ_ENTITIES_STORE.filter(e => e.type === activeEntityFilter);

  grid.innerHTML = list.map(ent => {
    const name = en ? ent.nameEn : ent.nameAr;
    const typeLabel = en ? ent.typeLabelEn : ent.typeLabelAr;
    const city = en ? ent.cityEn : ent.cityAr;
    const bio = en ? ent.bioEn : ent.bioAr;
    const stats = en ? ent.statsEn : ent.statsAr;
    const tags = en ? ent.tagsEn : ent.tagsAr;

    return `
      <article class="entity-card entity-type-${ent.type}">
        <div class="entity-banner">
          <span class="entity-type-chip">${typeLabel}</span>
          ${ent.verified
            ? `<span class="verified-pill">✓ ${en ? "Verified" : "موثّق"}</span>`
            : `<span class="unverified-pill">⏳ ${en ? "Pending" : "بانتظار التوثيق"}</span>`}
          <h3 style="margin:6px 0 4px;font-size:17px;">${escapeHtml(name)}</h3>
          <div style="font-size:12.5px;opacity:0.92;">📍 ${escapeHtml(city)} ${ent.licenseNo ? `&bull; ${escapeHtml(ent.licenseNo)}` : ""}</div>
        </div>

        <div class="entity-body">
          <div>
            <p style="margin:0 0 10px;font-size:13px;line-height:1.75;color:#475569;">${escapeHtml(bio)}</p>
            <div class="entity-stats-row">
              ${stats.map(st => `<div class="entity-stat"><strong>${st.v}</strong><span>${st.l}</span></div>`).join("")}
            </div>
            <div class="entity-tags" style="margin-top:10px;">
              ${tags.map(t => `<span class="entity-tag">#${escapeHtml(t)}</span>`).join("")}
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:6px;padding-top:10px;border-top:1px solid #eef2f7;">
            <button class="afaq-btn afaq-btn-primary" onclick="openEntityPortfolioModal('${ent.id}')">👁️ ${en ? "Open Portfolio" : "فتح البورتفوليو"}</button>
            <button class="afaq-btn afaq-btn-gold" onclick="sharePortfolioLink('entity', '${ent.id}')">🔗 Share</button>
            <button class="afaq-btn afaq-btn-outline" onclick="toggleAdminVerifyEntity('${ent.id}')">${ent.verified ? (en ? "Revoke ✓" : "إلغاء التوثيق") : (en ? "Approve ✓" : "✓ اعتماد التوثيق")}</button>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function setEntityFilter(type) { activeEntityFilter = type; renderEntitiesView(); }
function toggleAdminVerifyEntity(entityId) {
  const ent = AFAQ_ENTITIES_STORE.find(e => e.id === entityId);
  if (!ent) return;
  ent.verified = !ent.verified;
  renderEntitiesView();
}

function openEntityPortfolioModal(entityId) {
  const ent = AFAQ_ENTITIES_STORE.find(e => e.id === entityId);
  if (!ent) return;
  const en = isEn();
  const name = en ? ent.nameEn : ent.nameAr;
  const typeLabel = en ? ent.typeLabelEn : ent.typeLabelAr;
  const city = en ? ent.cityEn : ent.cityAr;
  const bio = en ? ent.bioEn : ent.bioAr;
  const stats = en ? ent.statsEn : ent.statsAr;
  const highlights = en ? ent.highlightsEn : ent.highlightsAr;

  const shareUrl = `${window.location.origin}${window.location.pathname}?portfolio=entity:${encodeURIComponent(ent.id)}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${encodeURIComponent(shareUrl)}`;
  const reportType = (ent.type === "trainer" || ent.type === "academy") ? "course" : "company";

  const html = `
    <div class="entity-type-${ent.type}" style="border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
      <div class="entity-banner" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div>
          <span class="entity-type-chip">${typeLabel}</span>
          ${ent.verified ? `<span class="verified-pill">✓ ${en ? "Afaq Verified" : "موثّق رسمياً من آفاق"}</span>` : `<span class="unverified-pill">${en ? "Unverified" : "غير موثّق بعد"}</span>`}
          <h2 style="margin:6px 0 4px;">${escapeHtml(name)}</h2>
          <div style="font-size:13px;">📍 ${escapeHtml(city)} ${ent.licenseNo ? `&bull; 🪪 ${escapeHtml(ent.licenseNo)}` : ""} &bull; ⭐ ${ent.rating}</div>
        </div>
        <div style="background:#fff;padding:6px;border-radius:10px;text-align:center;">
          <img src="${qrSrc}" style="width:82px;height:82px;display:block;" alt="QR" />
          <small style="color:#0f2544;font-size:10px;font-weight:800;">Portfolio QR</small>
        </div>
      </div>

      <div style="padding:18px;background:#fff;">
        <div class="entity-stats-row" style="margin-bottom:16px;">
          ${stats.map(st => `<div class="entity-stat"><strong>${st.v}</strong><span>${st.l}</span></div>`).join("")}
        </div>

        <h4 style="margin:0 0 6px;color:#0f2544;">${en ? "About" : "نبذة عن الجهة"}</h4>
        <p style="margin:0 0 14px;line-height:1.85;color:#334155;">${escapeHtml(bio)}</p>

        <h4 style="margin:0 0 8px;color:#0f2544;">${en ? "Key Highlights" : "أبرز المميزات والخدمات"}</h4>
        <ul style="margin:0 0 16px;padding-inline-start:20px;line-height:1.9;color:#334155;">
          ${highlights.map(h => `<li>${escapeHtml(h)}</li>`).join("")}
        </ul>

        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;margin-bottom:14px;font-size:12.5px;color:#475569;">
          🔒 <strong>${en ? "Verification Document (Admin Only):" : "مستند التوثيق (للإدارة فقط):"}</strong>
          ${ent.docUploaded ? `${en ? "Uploaded" : "تم رفع"} (${ent.docName}) — ${en ? "Private to Admin." : "محفوظ للإدارة ولا يظهر للجمهور."}` : (en ? "Not uploaded yet." : "لم يتم رفع مستندات بعد.")}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button class="afaq-btn afaq-btn-gold" onclick="sharePortfolioLink('entity', '${ent.id}')">🔗 ${en ? "Share Portfolio" : "مشاركة البورتفوليو"}</button>
          <button class="afaq-btn afaq-btn-danger" onclick="reportEntityById('${ent.id}', '${reportType}')">🚩 ${en ? "Report Violation" : "إبلاغ عن مخالفة"}</button>
        </div>
      </div>
    </div>
  `;
  openAfaqModal(`🏢 ${typeLabel}`, html);
}

function reportEntityById(entityId, reportType) {
  const ent = AFAQ_ENTITIES_STORE.find(e => e.id === entityId);
  if (!ent) return;
  openReportModal({ targetType: reportType, targetId: ent.id, targetName: isEn() ? ent.nameEn : ent.nameAr });
}

function openVerificationUploadModal() {
  const en = isEn();
  const html = `
    <div style="background:#eef6ff;border:1px solid #bfdbfe;padding:12px;border-radius:10px;margin-bottom:14px;font-size:13px;line-height:1.8;">
      🔒 ${en
        ? "<strong>Strict Privacy:</strong> Your commercial register or official license is sent privately to Afaq Management only and never shown publicly."
        : "<strong>خصوصية تامة:</strong> صورة السجل التجاري أو الترخيص الرسمي توصل لإدارة منصة آفاق فقط للمراجعة ولا تظهر للجمهور نهائياً."}
    </div>
    <div class="cv-field">
      <label>${en ? "Select Entity:" : "اختر الجهة:"}</label>
      <select id="verifyEntitySelect">
        ${AFAQ_ENTITIES_STORE.map(e => `<option value="${e.id}">${escapeHtml(en ? e.nameEn : e.nameAr)}</option>`).join("")}
      </select>
    </div>
    <div class="cv-field"><label>${en ? "Commercial Reg / License Number:" : "رقم السجل التجاري أو الترخيص:"}</label><input id="verifyLicenseInput" type="text" placeholder="e.g. License #842" /></div>
    <div class="cv-field"><label>${en ? "Upload Document:" : "ارفع صورة السجل التجاري / الترخيص:"}</label><input id="verifyDocFile" type="file" accept="image/*,.pdf" /></div>
    <button class="afaq-btn afaq-btn-success" onclick="submitVerificationRequest()">📤 ${en ? "Submit for Verification ✓" : "إرسال للإدارة لطلب التوثيق ✓"}</button>
  `;
  openAfaqModal(en ? "📄 Account Verification Request ✓" : "📄 طلب توثيق الحساب (شارة موثّق ✓)", html);
}

function submitVerificationRequest() {
  const entId = document.getElementById("verifyEntitySelect").value;
  const lic = document.getElementById("verifyLicenseInput").value.trim();
  const file = document.getElementById("verifyDocFile").files[0];
  const ent = AFAQ_ENTITIES_STORE.find(e => e.id === entId);
  if (!ent) return;
  if (lic) ent.licenseNo = lic;
  ent.docUploaded = true;
  ent.docName = file ? file.name : "verification_doc.jpg";
  closeAfaqModal();
  renderEntitiesView();
  alert(isEn() ? "Verification document submitted securely to Afaq Management." : "تم إرسال مستند التوثيق بنجاح لإدارة منصة آفاق.");
}

async function sharePortfolioLink(kind, id) {
  const ent = kind === "entity" ? AFAQ_ENTITIES_STORE.find(e => e.id === id) : null;
  const title = ent ? (isEn() ? ent.nameEn : ent.nameAr) : (isEn() ? currentUserCv.fullNameEn : currentUserCv.fullNameAr);
  const url = `${window.location.origin}${window.location.pathname}?portfolio=${encodeURIComponent(kind + ":" + id)}`;

  if (navigator.share) {
    try { await navigator.share({ title: `${title} — Afaq`, url }); return; } catch (e) {}
  }
  try {
    await navigator.clipboard.writeText(url);
    alert((isEn() ? "Portfolio link copied:\n" : "تم نسخ رابط البورتفوليو:\n") + url);
  } catch (e) {
    prompt(isEn() ? "Copy portfolio link:" : "انسخ رابط البورتفوليو:", url);
  }
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/* ---------- التشغيل التلقائي ---------- */
window.addEventListener("DOMContentLoaded", () => {
  applyAfaqLanguage();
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
