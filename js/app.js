import { auth, db, googleProvider, SUPER_ADMIN_EMAIL } from "./config/firebase.js?v=15";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  collection,
  query,
  where,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import ar from "./i18n/ar.js?v=15";
import en from "./i18n/en.js?v=15";

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    regs.forEach((r) => r.unregister());
  }).catch(() => {});
}

const SUBSCRIPTION_ROLES = ["agency", "tourism", "service"];
const PAGE_OWNER_ROLES = ["agency", "tourism", "service", "company", "center", "trainer"];

const state = {
  lang: localStorage.getItem("afaq_lang") || "ar",
  user: null,
  userData: null,
  isAccountSuspended: false,
  isRegisterMode: false,
  pendingName: "",
  pendingRole: "seeker",
  notifications: [],
  notifUnsub: null
};

let step3Mod = null;
let activeQrStream = null;
let activeQrTimer = null;
let handledUrlCv = false;
let autoVerifyRedirectUid = null;

const t = (key) => (state.lang === "ar" ? ar[key] : en[key]) || key;

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.add("hidden"), 3500);
}

function showConfirm({ title = "", bodyHtml = "", okText = "", cancelText = "" } = {}) {
  return new Promise((resolve) => {
    const modal = document.getElementById("confirmModal");
    const titleEl = document.getElementById("confirmModalTitle");
    const bodyEl = document.getElementById("confirmModalBody");
    const okBtn = document.getElementById("confirmModalOk");
    const cancelBtn = document.getElementById("confirmModalCancel");
    const closeBtn = document.getElementById("confirmModalCloseBtn");

    titleEl.textContent = title || t("confirmBtn");
    bodyEl.innerHTML = bodyHtml;
    okBtn.textContent = okText || t("confirmBtn");
    cancelBtn.textContent = cancelText || t("cancelBtn");

    const cleanup = (result) => {
      modal.classList.add("hidden");
      okBtn.onclick = null;
      cancelBtn.onclick = null;
      closeBtn.onclick = null;
      resolve(result);
    };

    okBtn.onclick = () => cleanup(true);
    cancelBtn.onclick = () => cleanup(false);
    closeBtn.onclick = () => cleanup(false);
    modal.classList.remove("hidden");
  });
}

function syncHeaderAuthButton() {
  const headerBtn = document.getElementById("btnAuthHeader");
  if (!headerBtn) return;
  if (state.user) {
    headerBtn.classList.add("hidden");
    headerBtn.style.display = "none";
  } else {
    headerBtn.classList.remove("hidden");
    headerBtn.style.display = "";
    headerBtn.textContent = t("login");
  }
}

function formatRelativeTime(ms, lang = state.lang) {
  if (!ms) return "";
  const diff = Math.max(0, Date.now() - Number(ms));
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (lang === "ar") {
    if (mins < 2) return "الآن";
    if (mins < 60) return `منذ ${mins} دقيقة`;
    if (hours === 1) return "منذ ساعة";
    if (hours === 2) return "منذ ساعتين";
    if (hours < 24) return `منذ ${hours} ساعات`;
    if (days === 1) return "منذ يوم";
    if (days === 2) return "منذ يومين";
    if (days <= 10) return `منذ ${days} أيام`;
    if (days <= 30) return `منذ ${days} يوماً`;
    return new Date(ms).toLocaleDateString("ar-EG");
  }
  if (mins < 2) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days <= 30) return `${days}d ago`;
  return new Date(ms).toLocaleDateString("en-US");
}

function isArabicText(text) {
  return /[\u0600-\u06FF]/.test(text || "");
}

export async function translateText(text, fromLang, toLang) {
  const clean = (text || "").trim();
  if (!clean) return "";
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean.slice(0, 500))}&langpair=${fromLang}|${toLang}`;
    const res = await fetch(url);
    const data = await res.json();
    const translated = data?.responseData?.translatedText;
    if (translated && !translated.toUpperCase().includes("MYMEMORY WARNING")) {
      return translated;
    }
    return clean;
  } catch (_) {
    return clean;
  }
}

export async function createBilingualText(inputText) {
  const clean = (inputText || "").trim();
  if (!clean) return { ar: "", en: "" };
  if (isArabicText(clean)) {
    const enText = await translateText(clean, "ar", "en");
    return { ar: clean, en: enText };
  }
  const arText = await translateText(clean, "en", "ar");
  return { ar: arText, en: clean };
}

export function getLocalizedText(field, lang = state.lang) {
  if (!field) return "";
  if (typeof field === "string") return field;
  return field[lang] || field.ar || field.en || "";
}

function isSuperAdminUser(user = state.user) {
  return Boolean(user?.email && user.email.toLowerCase() === SUPER_ADMIN_EMAIL);
}

function isOfficeRole(role) {
  return SUBSCRIPTION_ROLES.includes(role);
}

function isPageOwnerRole(role) {
  return PAGE_OWNER_ROLES.includes(role);
}

function getSubscriptionInfo(userData = state.userData) {
  if (!userData || !isOfficeRole(userData.role)) {
    return { needed: false, active: true, status: "none", endsAtMs: 0, daysLeft: 0 };
  }
  if (!userData.verified) {
    return { needed: true, active: false, status: "pending", endsAtMs: 0, daysLeft: 0 };
  }
  const now = Date.now();
  const paidEnd = Number(userData.subPaidEndsAtMs || 0);
  const trialEnd = Number(userData.subTrialEndsAtMs || 0);

  if (paidEnd > now) {
    return { needed: true, active: true, status: "active", endsAtMs: paidEnd, daysLeft: Math.ceil((paidEnd - now) / (1000 * 60 * 60 * 24)) };
  }
  if (trialEnd > now) {
    return { needed: true, active: true, status: "trial", endsAtMs: trialEnd, daysLeft: Math.ceil((trialEnd - now) / (1000 * 60 * 60 * 24)) };
  }
  return { needed: true, active: false, status: "expired", endsAtMs: Math.max(paidEnd, trialEnd), daysLeft: 0 };
}

/* =========================================================
   الشروط والأحكام وجدول الرسوم وسياسة الاسترداد (عربي / إنجليزي)
   ========================================================= */
const TERMS_CONTENT = {
  ar: {
    trainers: `
      <h4>شروط المدربين والأكاديميات ومراكز التدريب</h4>
      <ul>
        <li><strong>التوثيق الإلزامي:</strong> يتطلب الحساب رفع الأوراق المطلوبة وموافقة إدارة آفاق قبل النشر أو تقديم الكورسات.</li>
        <li><strong>اعتماد الكورسات:</strong> لا يُنشر أي كورس (أونلاين أو أوفلاين) إلا بعد مراجعة وموافقة إدارة منصة آفاق.</li>
        <li><strong>تسليم البريزنتيشن (العرض التقديمي):</strong> يُفضّل رفعه قبل المحاضرة بـ <strong>3 إلى 7 أيام</strong>، و<strong>الحد الأقصى الإجباري هو 48 ساعة</strong> قبل البدء (أونلاين وأوفلاين). في حال التأخر يصل إشعار لإدارة المنصة ويحق لها إيقاف أو تأجيل المحاضرة.</li>
        <li><strong>الهوية البصرية (إجباري):</strong> وضع <strong>لوجو منصة آفاق الرسمي</strong> في شرائح البريزنتيشن للأونلاين، ووضع <strong>بنر آفاق الرسمي</strong> داخل قاعة التدريب للأوفلاين (يُحمَّل مباشرة من المنصة).</li>
        <li><strong>سياسة الشهادات:</strong> تصدر باسم منصة آفاق؛ ويُكتب <em>«بالشراكة مع [اسم الأكاديمية/المركز]»</em> للأكاديميات والمراكز فقط، بينما <strong>لا يُذكر اسم المدرب الفردي</strong> على الشهادة.</li>
        <li><strong>العمولة والمستحقات والسحب:</strong> عمولة منصة آفاق <strong>15%</strong>، والمستحقات تنزل في <strong>الرصيد المعلّق</strong> وتُتاح للسحب بعد انتهاء الكورس بالكامل. السحب حصري للمدربين والأكاديميات (بنك أو محفظة إلكترونية بنفس الاسم المسجل) خلال <strong>يوم عمل واحد</strong>.</li>
      </ul>`,
    companies: `
      <h4>شروط الشركات ومكاتب إلحاق العمالة والسياحة والخدمات</h4>
      <ul>
        <li><strong>التوثيق الإلزامي:</strong> تُرفع الأوراق الرسمية (السجل التجاري / الترخيص) للمراجعة من الإدارة فقط لتفعيل الحساب والحصول على شارة <strong>«موثّق ✓»</strong> قبل تنفيذ أي إجراء داخل التطبيق.</li>
        <li><strong>النشر والمصداقية:</strong> تتحمل الجهة المسؤولية القانونية الكاملة عن صحة الوظائف وعروض السفر والأسعار والمواعيد، مع حظر طلب أي رسوم غير معلنة أو مخالفة للقانون.</li>
        <li><strong>سرية البيانات والتقييمات:</strong> حماية بيانات الـ CV والهواتف واجب إلزامي، والتقييم مقتصر على من قدّم أو حجز فعلياً عبر المنصة.</li>
        <li><strong>الإعلانات المميزة والاشتراكات:</strong> تثبيت الإعلان المميز لمدة <strong>7 أيام مقابل 100 ج.م</strong> يُخصم من المحفظة ولا يُسترد بعد التفعيل.</li>
      </ul>`,
    users: `
      <h4>شروط الباحثين عن عمل والمتدربين</h4>
      <ul>
        <li><strong>بدون توثيق أوراق:</strong> حساب الباحث عن عمل لا يتطلب رفع بطاقة أو سجل تجاري، ويُفعّل فوراً لبناء الـ CV والتقديم على الوظائف وحجز الكورسات.</li>
        <li><strong>دقة البيانات:</strong> الالتزام بكتابة الاسم الرباعي بالإنجليزية بدقة لأنه يُطبع تلقائياً على الشهادات المعتمدة.</li>
        <li><strong>استحقاق الشهادة:</strong> في الكورسات الأونلاين يُحتسب الحضور تلقائياً ويُشترط <strong>75% فأكتر</strong> للتأهل لاعتماد الشهادة.</li>
        <li><strong>النسخة الورقية المختومة:</strong> يمكن طلب طباعة الشهادة وختمها بختم آفاق الحقيقي مقابل <strong>300 ج.م</strong> وتُحدَّث حالتها في التحقق (QR).</li>
      </ul>`,
    refund: `
      <h4>الدفع الإلكتروني (Paymob) وسياسة الاسترداد</h4>
      <ul>
        <li><strong>الشحن الأوتوماتيك:</strong> شحن المحفظة يتم عبر بوابة <strong>Paymob</strong> (Visa / Mastercard والمحافظ الإلكترونية) أو التحويل المباشر.</li>
        <li><strong>استرداد كامل 100%:</strong> عند إلغاء الكورس من جهة التدريب أو الإدارة، أو طلب المتدرب الإلغاء قبل بدء الكورس بـ <strong>48 ساعة على الأقل</strong>.</li>
        <li><strong>النزاعات والبلاغات:</strong> بعد البدء أو خلال أقل من 48 ساعة، عند تقديم بلاغ رسمي على كورس يتم <strong>تجميد المبلغ المعلّق</strong> لحين فحص الإدارة للسجلات والشات والفصل العادل.</li>
        <li><strong>الخدمات المنفّذة:</strong> رسوم الإعلانات المميزة والاشتراكات والشهادات الورقية غير قابلة للاسترداد بعد بدء التنفيذ.</li>
      </ul>`,
    moderation: `
      <h4>الرقابة الإدارية ونظام الإنذارات والحظر (1 – 2 – 3)</h4>
      <ul>
        <li><strong>الرقابة والتدخل:</strong> يحق لإدارة آفاق مراجعة المنشورات والمحادثات والمحاضرات المباشرة، والرد الرسمي باسم <strong>«إدارة منصة آفاق»</strong>، وتجميد أو حذف أي مخالفة مع أرشفتها.</li>
        <li><strong>الإنذارات:</strong> الإنذار الأول والثاني تنبيه رسمي مسجّل، و<strong>الإنذار الثالث يؤدي لحظر الحساب</strong>.</li>
        <li><strong>الحظر الفوري:</strong> التجميد الفوري للرصيد أو الحظر المباشر في حالات النصب أو التزوير أو طلب دفع أموال خارج المنصة.</li>
      </ul>`
  },
  en: {
    trainers: `
      <h4>Trainers, Academies &amp; Training Centers</h4>
      <ul>
        <li><strong>Mandatory Verification:</strong> Documents must be submitted and approved by Admin before publishing or hosting courses.</li>
        <li><strong>Presentation Deadline:</strong> Recommended 3–7 days prior; mandatory <strong>48-hour deadline</strong> before class (online &amp; offline).</li>
        <li><strong>Visual Identity (Mandatory):</strong> Display the official <strong>Afaq Logo</strong> in online slides and the <strong>Afaq Banner</strong> in offline training rooms.</li>
        <li><strong>Certificates:</strong> Issued under Afaq Platform; academies/centers appear as <em>"In Partnership with [Name]"</em> while solo trainers are never named on certificates.</li>
        <li><strong>Commission &amp; Payouts:</strong> 15% commission. Earnings unlock after course completion. Withdrawals within <strong>1 business day</strong>.</li>
      </ul>`,
    companies: `
      <h4>Companies, Recruitment, Tourism &amp; Travel Offices</h4>
      <ul>
        <li><strong>Mandatory Verification ✓:</strong> Upload commercial register/official license (private to Admin) to activate your account and receive the Verified badge.</li>
        <li><strong>Accuracy:</strong> Entities bear full legal responsibility for job listings, travel packages, prices, and schedules.</li>
        <li><strong>Privacy &amp; Featured Ads:</strong> Applicant CV/phone privacy is mandatory. Featured Ads (<strong>100 EGP / 7 days</strong>) are non-refundable once active.</li>
      </ul>`,
    users: `
      <h4>Job Seekers &amp; Trainees</h4>
      <ul>
        <li><strong>No Document Verification Needed:</strong> Job seeker accounts are active immediately for CV building, job applications, and course bookings.</li>
        <li><strong>Accurate English Name:</strong> Enter your full English name accurately for accredited certificates.</li>
        <li><strong>Attendance:</strong> Minimum <strong>75% automated online attendance</strong> is required for certificate eligibility.</li>
        <li><strong>Printed Copy:</strong> Hardcopy stamped certificate costs <strong>300 EGP</strong> and updates QR verification status.</li>
      </ul>`,
    refund: `
      <h4>Paymob Payments &amp; Refund Policy</h4>
      <ul>
        <li><strong>Instant Deposits:</strong> Wallet top-ups via <strong>Paymob</strong> (Visa/Mastercard &amp; E-Wallets) or direct transfer.</li>
        <li><strong>100% Refund:</strong> If a course is canceled by the provider/Admin, or canceled by the trainee at least <strong>48 hours</strong> before start.</li>
        <li><strong>Disputes:</strong> Course reports freeze pending funds until Admin reviews logs and chat.</li>
        <li><strong>Non-Refundable:</strong> Active Featured Ads, subscriptions, and printed certificates already in production.</li>
      </ul>`,
    moderation: `
      <h4>Admin Oversight &amp; 3-Strike Policy</h4>
      <ul>
        <li><strong>Oversight:</strong> Afaq Management may review listings, chats, and live sessions, intervene officially, and archive violations.</li>
        <li><strong>3 Strikes:</strong> Strikes 1 &amp; 2 are logged warnings; <strong>Strike 3 blocks the account</strong>.</li>
        <li><strong>Instant Ban:</strong> Fraud, forgery, or off-platform payment requests trigger immediate freeze/ban.</li>
      </ul>`
  }
};

function getRoleRegistrationSummary(role) {
  const isAr = state.lang === "ar";
  if (role === "trainer" || role === "center") {
    return isAr
      ? `<strong>📌 شروط مهمة للمدربين والمراكز:</strong>
         <ul>
           <li><strong>التوثيق إلزامي</strong> برفع البطاقة/المستندات وموافقة الإدارة قبل بدء العمل.</li>
           <li>رفع البريزنتيشن قبل المحاضرة بـ <strong>3–7 أيام (وبحد أقصى 48 ساعة)</strong> مع لوجو/بنر آفاق.</li>
           <li>عمولة المنصة <strong>15%</strong>، والسحب خلال يوم عمل بعد انتهاء الكورس بنفس اسم الحساب المسجل.</li>
         </ul>`
      : `<strong>📌 Key Rules for Trainers &amp; Academies:</strong>
         <ul>
           <li><strong>Mandatory verification</strong> required before hosting courses.</li>
           <li>Upload presentation <strong>3–7 days prior (48h mandatory max)</strong> with Afaq Logo/Banner.</li>
           <li><strong>15%</strong> commission; withdrawals within 1 business day after course completion.</li>
         </ul>`;
  }
  if (["company", "agency", "tourism", "service"].includes(role)) {
    return isAr
      ? `<strong>📌 شروط مهمة للشركات ومكاتب إلحاق العمالة والسياحة:</strong>
         <ul>
           <li><strong>التوثيق إلزامي</strong> برفع السجل التجاري/الترخيص (سري للإدارة فقط) قبل تنفيذ أي إجراء داخل التطبيق.</li>
           <li>الالتزام التام بمصداقية الوظائف وعروض السفر وعدم طلب أي رسوم غير معلنة.</li>
           <li>حماية سرية بيانات الـ CV والالتزام بمواعيد المقابلات المرسلة عبر المنصة.</li>
         </ul>`
      : `<strong>📌 Key Rules for Companies, Agencies &amp; Tourism:</strong>
         <ul>
           <li><strong>Mandatory verification</strong> required before taking actions inside the app.</li>
           <li>Full accuracy in jobs &amp; travel offers; undisclosed fees are strictly prohibited.</li>
           <li>Respect applicant CV privacy and honor scheduled interviews.</li>
         </ul>`;
  }
  return isAr
    ? `<strong>📌 إرشادات للباحثين عن عمل والمتدربين:</strong>
       <ul>
         <li><strong>لا يحتاج توثيق أوراق:</strong> حسابك يُفعّل فوراً لإنشاء الـ CV والتقديم على الوظائف وحجز الكورسات.</li>
         <li>كتابة اسمك الرباعي بالإنجليزية بدقة لإصدار شهادات آفاق المعتمدة (حضور <strong>75% فأكتر</strong> للأونلاين).</li>
         <li>يتم الدفع للكورسات عبر منصة آفاق فقط لضمان حقك وسياسة الاسترداد.</li>
       </ul>`
    : `<strong>📌 Guidelines for Job Seekers &amp; Trainees:</strong>
       <ul>
         <li><strong>No verification documents needed:</strong> Your account is active immediately.</li>
         <li>Enter accurate profile details &amp; full English name for accredited certificates.</li>
         <li>All course payments go strictly through Afaq to protect your refund rights.</li>
       </ul>`;
}

function updateRegisterTermsBox() {
  const box = document.getElementById("registerTermsBox");
  const summary = document.getElementById("registerTermsSummary");
  const agreeLabel = document.getElementById("authAgreeLabel");
  const linkBtn = document.getElementById("btnOpenTermsFromAuth");
  const roleEl = document.getElementById("authRole");
  if (!box || !summary) return;

  box.classList.toggle("hidden", !state.isRegisterMode);
  if (!state.isRegisterMode) return;

  const role = roleEl?.value || "seeker";
  summary.innerHTML = getRoleRegistrationSummary(role);
  if (agreeLabel) {
    agreeLabel.textContent = state.lang === "ar"
      ? "قرأت وأوافق على شروط ومعايير وسياسة استرداد منصة آفاق"
      : "I have read and agree to Afaq Platform's Terms & Refund Policy";
  }
  if (linkBtn) {
    linkBtn.textContent = state.lang === "ar"
      ? "قراءة الشروط والأحكام الكاملة ←"
      : "Read Full Terms & Refund Policy →";
  }
}

function renderLegalEntryPoints() {
  const isAr = state.lang === "ar";
  const arrow = isAr ? "←" : "→";

  const footer = document.getElementById("afaqHomeFooter");
  if (footer) {
    footer.innerHTML = `
      <div class="afaq-footer-links">
        <button type="button" class="afaq-footer-link" data-open-terms="trainers">${isAr ? "شروط المدربين والمراكز" : "Trainers & Centers"}</button>
        <span class="afaq-footer-dot">•</span>
        <button type="button" class="afaq-footer-link" data-open-terms="companies">${isAr ? "شروط الشركات والمكاتب" : "Companies & Agencies"}</button>
        <span class="afaq-footer-dot">•</span>
        <button type="button" class="afaq-footer-link" data-open-terms="refund">${isAr ? "الدفع والاسترداد" : "Refund Policy"}</button>
        <span class="afaq-footer-dot">•</span>
        <a class="afaq-footer-link" href="./privacy.html" target="_blank" rel="noopener">${isAr ? "سياسة الخصوصية" : "Privacy Policy"}</a>
        <span class="afaq-footer-dot">•</span>
        <a class="afaq-footer-link" href="./delete-account.html" target="_blank" rel="noopener">${isAr ? "حذف الحساب" : "Delete Account"}</a>
      </div>
      <div>${isAr ? "© منصة آفاق — جميع الحقوق محفوظة" : "© Afaq Platform — All rights reserved"}</div>
    `;
    footer.querySelectorAll("[data-open-terms]").forEach((btn) => {
      btn.addEventListener("click", () => openTermsModal(btn.dataset.openTerms));
    });
  }

  const legalCard = document.getElementById("accountLegalCard");
  if (legalCard) {
    const role = state.userData?.role || "seeker";
    const defaultTab = (role === "trainer" || role === "center")
      ? "trainers"
      : ["company", "agency", "tourism", "service"].includes(role)
        ? "companies"
        : "users";

    legalCard.innerHTML = `
      <h4 class="account-legal-title">⚖️ ${isAr ? "الشروط والأحكام والخصوصية" : "Terms, Privacy & Policies"}</h4>
      <div class="account-legal-list">
        <button type="button" class="account-legal-row" data-open-terms="${defaultTab}">
          <span>📜 ${isAr ? "الشروط والأحكام ومعايير الاستخدام" : "Terms & Platform Standards"}</span>
          <span class="account-legal-arrow">${arrow}</span>
        </button>
        <button type="button" class="account-legal-row" data-open-terms="refund">
          <span>💳 ${isAr ? "جدول الرسوم والدفع وسياسة الاسترداد" : "Fees, Payments & Refund Policy"}</span>
          <span class="account-legal-arrow">${arrow}</span>
        </button>
        <button type="button" class="account-legal-row" data-open-terms="moderation">
          <span>🛡️ ${isAr ? "الرقابة الإدارية ونظام الإنذارات" : "Admin Oversight & Strike Policy"}</span>
          <span class="account-legal-arrow">${arrow}</span>
        </button>
        <a class="account-legal-row" href="./privacy.html" target="_blank" rel="noopener" style="text-decoration:none">
          <span>🔒 ${isAr ? "سياسة الخصوصية وحماية البيانات" : "Privacy Policy"}</span>
          <span class="account-legal-arrow">${arrow}</span>
        </a>
        <a class="account-legal-row" href="./delete-account.html" target="_blank" rel="noopener" style="text-decoration:none">
          <span>🗑️ ${isAr ? "طلب حذف الحساب والبيانات" : "Request Account Deletion"}</span>
          <span class="account-legal-arrow">${arrow}</span>
        </a>
      </div>
    `;
    legalCard.querySelectorAll("[data-open-terms]").forEach((btn) => {
      btn.addEventListener("click", () => openTermsModal(btn.dataset.openTerms));
    });
  }
}

function openTermsModal(defaultTab = "trainers") {
  const modal = document.getElementById("termsModal");
  const titleEl = document.getElementById("termsModalTitle");
  const tabsBar = document.getElementById("termsTabsBar");
  const bodyEl = document.getElementById("termsModalBody");
  if (!modal || !tabsBar || !bodyEl) return;

  const isAr = state.lang === "ar";
  const dict = TERMS_CONTENT[isAr ? "ar" : "en"];
  if (titleEl) {
    titleEl.textContent = isAr
      ? "📜 الشروط والأحكام وجدول الرسوم وسياسة الاسترداد — آفاق"
      : "📜 Terms, Fees & Refund Policy — Afaq Platform";
  }

  const tabs = isAr
    ? [
        ["trainers", "المدربون والمراكز"],
        ["companies", "الشركات والمكاتب"],
        ["users", "المستخدمون"],
        ["refund", "الدفع والاسترداد"],
        ["moderation", "الرقابة والإنذارات"]
      ]
    : [
        ["trainers", "Trainers & Centers"],
        ["companies", "Companies & Agencies"],
        ["users", "Users"],
        ["refund", "Payments & Refund"],
        ["moderation", "Moderation"]
      ];

  const activeTab = dict[defaultTab] ? defaultTab : "trainers";
  tabsBar.innerHTML = tabs
    .map(([id, label]) => `<button type="button" class="terms-tab-btn ${id === activeTab ? "active" : ""}" data-term-tab="${id}">${label}</button>`)
    .join("");
  bodyEl.innerHTML = dict[activeTab];

  tabsBar.querySelectorAll(".terms-tab-btn").forEach((btn) => {
    btn.onclick = () => {
      tabsBar.querySelectorAll(".terms-tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      bodyEl.innerHTML = dict[btn.dataset.termTab] || "";
    };
  });

  modal.classList.remove("hidden");
}

document.getElementById("btnOpenTermsFromAuth")?.addEventListener("click", () => {
  const role = document.getElementById("authRole")?.value || "seeker";
  const tab = (role === "trainer" || role === "center")
    ? "trainers"
    : ["company", "agency", "tourism", "service"].includes(role)
      ? "companies"
      : "users";
  openTermsModal(tab);
});
document.getElementById("authRole")?.addEventListener("change", updateRegisterTermsBox);

/* =========================================================
   الإشعارات
   ========================================================= */
function getLocalReadBroadcasts() {
  try { return new Set(JSON.parse(localStorage.getItem("afaq_read_all_notifs") || "[]")); }
  catch (_) { return new Set(); }
}

function markBroadcastReadLocally(id) {
  const set = getLocalReadBroadcasts();
  set.add(id);
  localStorage.setItem("afaq_read_all_notifs", JSON.stringify(Array.from(set).slice(-100)));
}

function inferNotificationRoute(n) {
  if (n?.route && n.route.tab) return n.route;
  const type = n?.type || "general";
  const isAdmTarget = n?.userId === "ADMIN";

  if (isAdmTarget) {
    if (type === "new_report") return { tab: "account", subTab: "admin", adminTab: "reports" };
    if (type === "office_verify_request") return { tab: "account", subTab: "admin", adminTab: "verify" };
    if (["wallet_topup", "wallet_withdrawal", "subscription_renewed", "ad_featured", "course_booked", "booking_cancelled_user"].includes(type)) {
      return { tab: "account", subTab: "admin", adminTab: "wallet" };
    }
    if (type === "trainer_course_pending") return { tab: "account", subTab: "admin", adminTab: "courses" };
    if (type === "manpower_request") return { tab: "account", subTab: "admin", adminTab: "manpower" };
    if (type === "new_application") return { tab: "jobs", jobsTab: "ats" };
    return { tab: "account", subTab: "admin", adminTab: "verify" };
  }

  if (type === "new_application") return { tab: "jobs", jobsTab: "ats" };
  if (type === "new_chat_message") return { tab: "chat" };
  if (["topup_approved", "withdrawal_approved", "wallet_rejected", "deposit_refunded"].includes(type)) {
    return { tab: "account", subTab: "wallet" };
  }
  if (type === "cert_issued") return { tab: "account", subTab: "portfolio" };
  if (["cr_expiry_warning", "sub_expiry_warning", "office_rejected"].includes(type)) {
    return { tab: "account", subTab: "verify" };
  }
  if ([
    "application_status",
    "course_booked",
    "course_cancelled_admin",
    "trainer_course_approved",
    "trainer_course_rejected",
    "office_verified",
    "report_resolved"
  ].includes(type)) {
    return { tab: "requests" };
  }
  if (type === "new_review") return { tab: "agencies" };
  return { tab: "home" };
}

async function sendNotification({ userId, type = "general", titleAr = "", titleEn = "", bodyAr = "", bodyEn = "", route = null }) {
  if (!userId) return;
  try {
    const resolvedRoute = route || inferNotificationRoute({ userId, type });
    await addDoc(collection(db, "notifications"), {
      userId,
      type,
      titleAr: titleAr || titleEn,
      titleEn: titleEn || titleAr,
      bodyAr: bodyAr || bodyEn,
      bodyEn: bodyEn || bodyAr,
      route: resolvedRoute,
      read: false,
      createdAt: serverTimestamp(),
      createdAtMs: Date.now()
    });
  } catch (_) {}
}

function stopNotificationsListener() {
  if (typeof state.notifUnsub === "function") {
    state.notifUnsub();
    state.notifUnsub = null;
  }
  state.notifications = [];
  updateNotificationsUI();
}

function startNotificationsListener(user) {
  stopNotificationsListener();
  const notifBtn = document.getElementById("btnNotifications");
  if (!user) { notifBtn?.classList.add("hidden"); return; }
  notifBtn?.classList.remove("hidden");

  const targets = isSuperAdminUser(user) ? [user.uid, "ALL", "ADMIN"] : [user.uid, "ALL"];
  const q = query(collection(db, "notifications"), where("userId", "in", targets));

  state.notifUnsub = onSnapshot(q, (snap) => {
    state.notifications = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
      .slice(0, 50);
    updateNotificationsUI();
  }, () => {});
}

function isNotifUnread(n) {
  if (n.userId === "ALL") return !getLocalReadBroadcasts().has(n.id);
  return !n.read;
}

async function handleNotificationClick(n) {
  if (!n) return;
  if (isNotifUnread(n)) {
    if (n.userId === "ALL") markBroadcastReadLocally(n.id);
    else {
      try { await updateDoc(doc(db, "notifications", n.id), { read: true }); } catch (_) {}
    }
    updateNotificationsUI();
  }
  document.getElementById("notificationsModal")?.classList.add("hidden");
  const route = inferNotificationRoute(n);
  if (window.AfaqStep3?.navigateFromNotification) {
    window.AfaqStep3.navigateFromNotification(route);
  } else if (route?.tab) {
    openTab(route.tab);
  }
}

function updateNotificationsUI() {
  const badge = document.getElementById("notifBadge");
  const listEl = document.getElementById("notificationsList");
  const unreadCount = state.notifications.filter(isNotifUnread).length;
  const isAr = state.lang === "ar";

  if (badge) {
    badge.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
    badge.classList.toggle("hidden", unreadCount === 0);
  }
  if (!listEl) return;
  if (!state.notifications.length) {
    listEl.innerHTML = `<p class="muted-sm" style="text-align:center;padding:18px 0">${t("noNotifications")}</p>`;
    return;
  }

  listEl.innerHTML = state.notifications.map((n) => {
    const title = escapeHtml(isAr ? (n.titleAr || n.titleEn) : (n.titleEn || n.titleAr));
    const body = escapeHtml(isAr ? (n.bodyAr || n.bodyEn) : (n.bodyEn || n.bodyAr));
    const unread = isNotifUnread(n);
    const timeLabel = formatRelativeTime(n.createdAtMs, state.lang);
    return `
      <div class="notif-item clickable ${unread ? "unread" : ""}" data-nid="${n.id}">
        <div class="notif-head-row">
          <div class="notif-title">${title}</div>
          <span class="notif-arrow">${isAr ? "فتح ←" : "Open →"}</span>
        </div>
        <div class="notif-body">${body}</div>
        ${timeLabel ? `<div class="notif-time">🕒 ${escapeHtml(timeLabel)}</div>` : ""}
      </div>
    `;
  }).join("");

  listEl.querySelectorAll(".notif-item.clickable").forEach((row) => {
    row.addEventListener("click", () => {
      const found = state.notifications.find((x) => x.id === row.dataset.nid);
      if (found) handleNotificationClick(found);
    });
  });
}

document.getElementById("btnNotifications")?.addEventListener("click", () => {
  updateNotificationsUI();
  document.getElementById("notificationsModal")?.classList.remove("hidden");
});

document.getElementById("btnMarkAllRead")?.addEventListener("click", async () => {
  for (const n of state.notifications.filter(isNotifUnread)) {
    if (n.userId === "ALL") markBroadcastReadLocally(n.id);
    else { try { await updateDoc(doc(db, "notifications", n.id), { read: true }); } catch (_) {} }
  }
  updateNotificationsUI();
});

function openTab(tabName) {
  const navTarget = tabName === "agencies" ? "home" : tabName;
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.tab === navTarget));
  document.querySelectorAll(".tab-view").forEach((v) => v.classList.toggle("active", v.id === `tab-${tabName}`));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-item").forEach((btn) => btn.addEventListener("click", () => openTab(btn.dataset.tab)));

function refreshAccountUI() {
  checkCommercialRegisterExpiry(state.user, state.userData);
  renderAccountView();
  renderLegalEntryPoints();
  syncHeaderAuthButton();
}

window.AfaqCore = {
  state, t, showToast, showConfirm, escapeHtml, formatRelativeTime,
  translateText, createBilingualText, getLocalizedText,
  refreshAccountUI, sendNotification, isOfficeRole, isPageOwnerRole, getSubscriptionInfo, openTab,
  openTermsModal
};

function updateQrModalLabels() {
  const isAr = state.lang === "ar";
  const startBtn = document.getElementById("btnStartQrCam");
  const stopBtn = document.getElementById("btnStopQrCam");
  const fileBtn = document.getElementById("btnScanQrFile");
  if (startBtn) startBtn.textContent = isAr ? "📷 فتح الكاميرا لمسح QR" : "📷 Scan QR with Camera";
  if (stopBtn) stopBtn.textContent = isAr ? "⏹️ إغلاق الكاميرا" : "⏹️ Stop Camera";
  if (fileBtn) fileBtn.textContent = isAr ? "🖼️ مسح من صورة" : "🖼️ Scan from Image";
}

function applyLanguage() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
  const langBtn = document.getElementById("btnLang");
  if (langBtn) langBtn.textContent = state.lang === "ar" ? "EN" : "عربي";

  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });

  updateAuthModalLabels();
  updateQrModalLabels();
  syncHeaderAuthButton();
  checkCommercialRegisterExpiry(state.user, state.userData);
  renderAccountView();
  renderLegalEntryPoints();
  updateNotificationsUI();
  try { step3Mod?.refreshStep3Language?.(); } catch (_) {}
}

document.getElementById("btnLang")?.addEventListener("click", () => {
  state.lang = state.lang === "ar" ? "en" : "ar";
  localStorage.setItem("afaq_lang", state.lang);
  applyLanguage();
});

async function checkCommercialRegisterExpiry(user, userData) {
  const banner = document.getElementById("expiryBanner");
  if (!banner) return;
  state.isAccountSuspended = false;
  const isAr = state.lang === "ar";

  if (!user || !userData) { banner.className = "expiry-banner hidden"; banner.textContent = ""; return; }
  if (userData.status === "suspended") {
    state.isAccountSuspended = true;
    banner.className = "expiry-banner danger";
    banner.textContent = t("crExpiredSuspended");
    return;
  }

  const expiryRaw = userData.docExpiryDate || userData.commercialRegisterExpiry;
  if (expiryRaw) {
    const expiryDate = expiryRaw?.toDate ? expiryRaw.toDate() : new Date(expiryRaw);
    if (!Number.isNaN(expiryDate.getTime())) {
      const diffMs = expiryDate.setHours(23, 59, 59, 999) - Date.now();
      const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      if (daysLeft < 0) {
        state.isAccountSuspended = true;
        banner.className = "expiry-banner danger";
        banner.textContent = isAr
          ? "⛔ انتهت صلاحية مستنداتك/تصريحك الرسمي وتم إيقاف الحساب مؤقتاً. يرجى رفع الأوراق المجددة من (حسابي ← التوثيق)."
          : "⛔ Your official documents/permit expired. Please upload renewed documents from Account > Verify.";
        return;
      }
      if (daysLeft <= 7) {
        banner.className = "expiry-banner warn";
        banner.textContent = isAr
          ? `⚠️ تنبيه: متبقي ${daysLeft} أيام على انتهاء صلاحية مستنداتك/تصريحك. يرجى رفع الأوراق المجددة قبل الإيقاف التلقائي.`
          : `⚠️ Reminder: ${daysLeft} days left before your documents expire. Please upload renewed documents.`;
        const todayKey = `afaq_doc_notif_${user.uid}_${new Date().toISOString().slice(0, 10)}`;
        if (!localStorage.getItem(todayKey)) {
          localStorage.setItem(todayKey, "1");
          sendNotification({
            userId: user.uid,
            type: "cr_expiry_warning",
            titleAr: `تنبيه تجديد المستندات (متبقي ${daysLeft} أيام)`,
            titleEn: `Document Renewal Notice (${daysLeft} days left)`,
            bodyAr: "يرجى رفع الأوراق والتصاريح المجددة من شاشة التوثيق لاعتماد المدة الجديدة دون توقف حسابك.",
            bodyEn: "Please upload your renewed documents in the Verify tab to extend validity.",
            route: { tab: "account", subTab: "verify" }
          });
        }
        return;
      }
    }
  }

  const sub = getSubscriptionInfo(userData);
  if (sub.needed && sub.active && sub.daysLeft > 0 && sub.daysLeft <= 3) {
    banner.className = "expiry-banner warn";
    banner.textContent = isAr
      ? `⏳ تنبيه: متبقي ${sub.daysLeft} أيام على انتهاء اشتراكك/الفترة المجانية. جدّد من المحفظة حتى لا ينزل مكتبك لآخر الصفحة كـ «غير مسجل من آفاق».`
      : `⏳ Reminder: ${sub.daysLeft} days left in your subscription. Renew from Wallet to stay listed as verified.`;
    const subKey = `afaq_sub_notif_${user.uid}_${new Date().toISOString().slice(0, 10)}`;
    if (!localStorage.getItem(subKey)) {
      localStorage.setItem(subKey, "1");
      sendNotification({
        userId: user.uid,
        type: "sub_expiry_warning",
        titleAr: `تنبيه تجديد الاشتراك (متبقي ${sub.daysLeft} أيام) ⏳`,
        titleEn: `Subscription Renewal Notice (${sub.daysLeft} days left) ⏳`,
        bodyAr: "اقترب موعد انتهاء اشتراك مكتبك على آفاق. اضغط هنا للتجديد حتى تظل في أعلى الدليل بعلامة التوثيق.",
        bodyEn: "Your subscription is expiring soon. Tap here to renew and keep your top listing.",
        route: { tab: "account", subTab: "verify" }
      });
    }
    return;
  }

  if (sub.needed && sub.status === "expired") {
    banner.className = "expiry-banner warn";
    banner.textContent = isAr
      ? "⚠️ انتهى اشتراكك: تم نقل صفحتك لآخر القائمة بوسم «غير مسجل من آفاق». جدّد الاشتراك من (حسابي ← التوثيق والاشتراك) للعودة فوراً."
      : "⚠️ Subscription expired: your page is now listed at the bottom as unregistered. Renew in Account > Verify.";
    return;
  }

  banner.className = "expiry-banner hidden";
  banner.textContent = "";
}

/* =========================================================
   التحقق من الشهادات: كاميرا QR حية + صورة + بحث Firestore
   ========================================================= */
function extractCertCodeFromQr(decodedText) {
  const text = String(decodedText || "").trim();
  try {
    const url = new URL(text);
    const code = url.searchParams.get("cert") || url.searchParams.get("verify");
    if (code) return code.trim().toUpperCase();
  } catch (_) {}
  return text.toUpperCase();
}

function loadJsQrFallback() {
  if (typeof window.jsQR === "function") return Promise.resolve(true);
  const urls = [
    "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js",
    "https://cdnjs.cloudflare.com/ajax/libs/jsqr/1.4.0/jsQR.min.js"
  ];
  return new Promise((resolve) => {
    let idx = 0;
    const tryNext = () => {
      if (idx >= urls.length) return resolve(false);
      const s = document.createElement("script");
      s.src = urls[idx++];
      s.onload = () => resolve(typeof window.jsQR === "function");
      s.onerror = tryNext;
      document.head.appendChild(s);
    };
    tryNext();
  });
}

async function decodeQrFromCanvas(canvas, ctx) {
  if ("BarcodeDetector" in window) {
    try {
      const detector = new BarcodeDetector({ formats: ["qr_code"] });
      const codes = await detector.detect(canvas);
      if (codes && codes.length && codes[0].rawValue) return codes[0].rawValue;
    } catch (_) {}
  }
  if (typeof window.jsQR === "function") {
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = window.jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: "attemptBoth" });
    if (code && code.data) return code.data;
  }
  return null;
}

function stopQrCamera() {
  if (activeQrTimer) { clearInterval(activeQrTimer); activeQrTimer = null; }
  if (activeQrStream) {
    activeQrStream.getTracks().forEach((tr) => tr.stop());
    activeQrStream = null;
  }
  const video = document.getElementById("qrVideo");
  if (video) video.srcObject = null;
  document.getElementById("qrCameraBox")?.classList.add("hidden");
  document.getElementById("btnStopQrCam")?.classList.add("hidden");
  document.getElementById("btnStartQrCam")?.classList.remove("hidden");
}

async function runCertificateCheck(codeRaw) {
  const code = String(codeRaw || "").trim().toUpperCase();
  const resultEl = document.getElementById("certResult");
  const isAr = state.lang === "ar";
  if (!code || !resultEl) return;
  resultEl.classList.remove("hidden");
  resultEl.textContent = "...";
  try {
    const snap = await getDoc(doc(db, "certificates", code));
    if (snap.exists()) {
      const c = snap.data();
      const copyBadge = c.isPrintedPaper
        ? `<div class="cert-copy-pill paper">✅ ${isAr ? "نسخة رقمية + مطبوعة ورقياً ومختومة" : "Digital + Printed & Stamped Copy"}</div>`
        : `<div class="cert-copy-pill digital">📄 ${isAr ? "نسخة رقمية فقط" : "Digital Copy Only"}</div>`;

      const isCenter = c.providerType === "center" || c.providerType === "academy";
      const partnerLine = (isCenter && (c.partnerName || c.providerLineEn))
        ? `<div class="muted-xs">${escapeHtml(c.providerLineEn || `In Partnership with ${c.partnerName}`)}</div>`
        : "";

      resultEl.innerHTML = `
        <strong style="color:var(--success)">✓ ${t("certValid")}</strong><br/>
        <b>${escapeHtml(c.studentNameEn || c.studentName || "")}</b>
        ${c.studentNameAr ? `<div class="muted-xs">${escapeHtml(c.studentNameAr)}</div>` : ""}
        <div style="margin-top:4px">${escapeHtml(c.courseTitleEn || c.courseTitle || "")}</div>
        ${partnerLine}
        <div class="muted-xs">Code: <b>${escapeHtml(c.code || code)}</b> • Date: ${escapeHtml(c.issueDate || "")}</div>
        ${copyBadge}
      `;
    } else {
      resultEl.innerHTML = `<strong style="color:var(--danger)">${t("certNotFound")}</strong>`;
    }
  } catch (err) {
    resultEl.textContent = err.message;
  }
}

document.getElementById("btnVerifyCert")?.addEventListener("click", () => {
  updateQrModalLabels();
  document.getElementById("certModal")?.classList.remove("hidden");
});

document.getElementById("btnCheckCert")?.addEventListener("click", () => {
  runCertificateCheck(document.getElementById("certCodeInput")?.value);
});

document.getElementById("btnStartQrCam")?.addEventListener("click", async () => {
  const resEl = document.getElementById("certResult");
  const isAr = state.lang === "ar";
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    resEl?.classList.remove("hidden");
    if (resEl) resEl.innerHTML = `<strong style="color:var(--danger)">${isAr ? "المتصفح لا يدعم الكاميرا مباشرة. استخدم زر «مسح من صورة»." : "Camera not supported here. Use Scan from Image."}</strong>`;
    return;
  }

  stopQrCamera();
  if (!("BarcodeDetector" in window)) await loadJsQrFallback();
  else loadJsQrFallback();

  try {
    try {
      activeQrStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
    } catch (_) {
      activeQrStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    }

    const video = document.getElementById("qrVideo");
    video.srcObject = activeQrStream;
    await video.play();

    document.getElementById("qrCameraBox")?.classList.remove("hidden");
    document.getElementById("btnStartQrCam")?.classList.add("hidden");
    document.getElementById("btnStopQrCam")?.classList.remove("hidden");

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    let busy = false;

    activeQrTimer = setInterval(async () => {
      if (busy || !video.videoWidth || !video.videoHeight) return;
      busy = true;
      try {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const raw = await decodeQrFromCanvas(canvas, ctx);
        if (raw) {
          stopQrCamera();
          const code = extractCertCodeFromQr(raw);
          const inp = document.getElementById("certCodeInput");
          if (inp) inp.value = code;
          runCertificateCheck(code);
        }
      } catch (_) {}
      busy = false;
    }, 220);
  } catch (_) {
    stopQrCamera();
    resEl?.classList.remove("hidden");
    if (resEl) {
      resEl.innerHTML = `<strong style="color:var(--danger)">${isAr ? "يرجى السماح للمتصفح بفتح الكاميرا، أو استخدم زر «مسح من صورة»." : "Please allow camera permission, or use Scan from Image."}</strong>`;
    }
  }
});

document.getElementById("btnStopQrCam")?.addEventListener("click", stopQrCamera);

document.getElementById("btnScanQrFile")?.addEventListener("click", () => {
  document.getElementById("qrFileInput")?.click();
});

document.getElementById("qrFileInput")?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const resEl = document.getElementById("certResult");
  const isAr = state.lang === "ar";
  stopQrCamera();

  if (!("BarcodeDetector" in window)) await loadJsQrFallback();
  else loadJsQrFallback();

  const img = new Image();
  const objUrl = URL.createObjectURL(file);
  img.onload = async () => {
    try {
      const maxDim = 1200;
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (w > maxDim || h > maxDim) {
        const r = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * r);
        h = Math.round(h * r);
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);

      let raw = await decodeQrFromCanvas(canvas, ctx);
      if (!raw) { await loadJsQrFallback(); raw = await decodeQrFromCanvas(canvas, ctx); }
      URL.revokeObjectURL(objUrl);

      if (raw) {
        const code = extractCertCodeFromQr(raw);
        const inp = document.getElementById("certCodeInput");
        if (inp) inp.value = code;
        runCertificateCheck(code);
      } else {
        resEl?.classList.remove("hidden");
        if (resEl) resEl.innerHTML = `<strong style="color:var(--danger)">${isAr ? "لم يتم العثور على كود QR واضح في الصورة." : "No clear QR code found in this image."}</strong>`;
      }
    } catch (_) {
      URL.revokeObjectURL(objUrl);
    }
  };
  img.src = objUrl;
  e.target.value = "";
});

const urlParams = new URLSearchParams(window.location.search);
const urlCertParam = urlParams.get("cert") || urlParams.get("verify");
if (urlCertParam) {
  const inp = document.getElementById("certCodeInput");
  if (inp) inp.value = urlCertParam;
  document.getElementById("certModal")?.classList.remove("hidden");
  runCertificateCheck(urlCertParam);
}

/* =========================================================
   المصادقة وتسجيل الدخول / إنشاء الحساب
   ========================================================= */
const authModal = document.getElementById("authModal");

function updateAuthModalLabels() {
  document.getElementById("authName")?.classList.toggle("hidden", !state.isRegisterMode);
  document.getElementById("authRole")?.classList.toggle("hidden", !state.isRegisterMode);
  document.getElementById("forgotPassRow")?.classList.toggle("hidden", state.isRegisterMode);
  updateRegisterTermsBox();

  const forgotBtn = document.getElementById("btnForgotPassword");
  if (forgotBtn) forgotBtn.textContent = state.lang === "ar" ? "نسيت كلمة المرور؟" : "Forgot password?";
  const titleEl = document.getElementById("authModalTitle");
  const submitEl = document.getElementById("btnEmailSubmit");
  const swText = document.getElementById("authSwitchText");
  const swLink = document.getElementById("toggleAuthMode");
  if (titleEl) titleEl.textContent = state.isRegisterMode ? t("registerTitle") : t("loginTitle");
  if (submitEl) submitEl.textContent = state.isRegisterMode ? t("createAccount") : t("login");
  if (swText) swText.textContent = state.isRegisterMode ? t("hasAccount") : t("noAccount");
  if (swLink) swLink.textContent = state.isRegisterMode ? t("login") : t("createAccount");
}

document.getElementById("btnAuthHeader")?.addEventListener("click", () => {
  if (state.user) openTab("account");
  else authModal?.classList.remove("hidden");
});

document.querySelectorAll(".close-modal[data-close]").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (btn.dataset.close === "certModal") stopQrCamera();
    document.getElementById(btn.dataset.close)?.classList.add("hidden");
  });
});

document.getElementById("toggleAuthMode")?.addEventListener("click", (e) => {
  e.preventDefault();
  state.isRegisterMode = !state.isRegisterMode;
  updateAuthModalLabels();
});

document.getElementById("btnForgotPassword")?.addEventListener("click", async () => {
  const email = (document.getElementById("authEmail")?.value || "").trim();
  const errEl = document.getElementById("authError");
  const isAr = state.lang === "ar";
  errEl.classList.add("hidden");

  if (!email) {
    errEl.textContent = isAr
      ? "اكتب بريدك الإلكتروني في الخانة أعلاه أولاً ثم اضغط «نسيت كلمة المرور؟»."
      : "Enter your email address above first, then tap Forgot Password.";
    errEl.classList.remove("hidden");
    document.getElementById("authEmail")?.focus();
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    showToast(
      isAr
        ? "تم إرسال رابط تغيير كلمة المرور إلى بريدك الإلكتروني (راجع البريد الوارد أو الرسائل غير المرغوب فيها Spam)."
        : "Password reset link sent to your email (check Inbox or Spam)."
    );
  } catch (err) {
    errEl.textContent = isAr
      ? `تعذّر الإرسال: ${err.message} (إذا كنت مسجّلاً بحساب Google استخدم زر المتابعة بحساب Google).`
      : err.message;
    errEl.classList.remove("hidden");
  }
});

document.getElementById("btnGoogleLogin")?.addEventListener("click", async () => {
  const errEl = document.getElementById("authError");
  errEl.classList.add("hidden");
  try { await signInWithPopup(auth, googleProvider); authModal.classList.add("hidden"); }
  catch (err) { errEl.textContent = err.message; errEl.classList.remove("hidden"); }
});

document.getElementById("emailAuthForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("authEmail").value.trim();
  const pass = document.getElementById("authPassword").value;
  const name = document.getElementById("authName").value.trim();
  const chosenRole = document.getElementById("authRole").value;
  const errEl = document.getElementById("authError");
  errEl.classList.add("hidden");

  if (state.isRegisterMode && !document.getElementById("authAgreeTerms")?.checked) {
    errEl.textContent = state.lang === "ar"
      ? "يرجى وضع علامة صح للموافقة على شروط ومعايير منصة آفاق أولاً."
      : "Please check the box to agree to Afaq Platform Terms first.";
    errEl.classList.remove("hidden");
    return;
  }

  try {
    if (state.isRegisterMode) {
      state.pendingName = name;
      state.pendingRole = chosenRole || "seeker";
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      if (name) await updateProfile(cred.user, { displayName: name });
    } else {
      await signInWithEmailAndPassword(auth, email, pass);
    }
    authModal.classList.add("hidden");
  } catch (err) { errEl.textContent = err.message; errEl.classList.remove("hidden"); }
});

async function ensureUserDoc(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const newUser = {
      name: state.pendingName || user.displayName || user.email.split("@")[0],
      email: user.email.toLowerCase(),
      role: state.pendingRole || "seeker",
      balanceEGP: 0,
      pendingBalanceEGP: 0,
      isModerator: false,
      verified: false,
      afaqCertificates: [],
      termsAccepted: true,
      termsAcceptedAtMs: Date.now(),
      createdAt: serverTimestamp(),
      createdAtMs: Date.now()
    };
    await setDoc(ref, newUser);
    state.pendingName = "";
    state.pendingRole = "seeker";
    return newUser;
  }
  return snap.data();
}

function getRoleLabel(user, userData) {
  if (isSuperAdminUser(user)) return t("roleAdmin");
  const isAr = state.lang === "ar";
  const roles = {
    seeker: t("roleSeeker"), company: t("roleCompany"), agency: t("roleAgency"),
    tourism: t("roleTourism"), service: t("roleService"), trainer: t("roleTrainer"),
    center: isAr ? "مركز تدريب وتأهيل / أكاديمية" : "Training Center / Academy"
  };
  return roles[userData?.role] || t("roleSeeker");
}

function renderAccountView() {
  const box = document.getElementById("accountContainer");
  if (!box) return;
  if (!state.user || !state.userData) {
    box.innerHTML = `<div class="empty-state"><p style="margin-bottom:14px">${t("loginPrompt")}</p><button id="btnOpenAuthFromAccount" class="btn-primary">${t("login")}</button></div>`;
    document.getElementById("btnOpenAuthFromAccount")?.addEventListener("click", () => authModal?.classList.remove("hidden"));
    return;
  }

  const isAr = state.lang === "ar";
  const isAdmin = isSuperAdminUser(state.user);
  const role = state.userData?.role || "seeker";
  const isSeeker = !isAdmin && role === "seeker";
  const isVerified = isAdmin || Boolean(state.userData.verified);
  const roleLabel = getRoleLabel(state.user, state.userData);
  const blueCheck = isVerified ? `<span class="blue-check">✓</span>` : "";
  const sub = getSubscriptionInfo(state.userData);
  const isTrainingProvider = ["trainer", "center"].includes(role);
  const pendingBal = Number(state.userData?.pendingBalanceEGP || 0);

  const statusTag = state.isAccountSuspended
    ? `<span style="color:var(--danger);font-weight:700">${t("accountSuspended")}</span>`
    : isVerified
      ? `<span class="verified-pill">✓ ${t("accountVerified")}</span>`
      : isSeeker
        ? `<span class="verified-pill" style="background:#ECFDF5;color:#15803D;border-color:#86EFAC">✓ ${isAr ? "حساب باحث عن عمل نشط (بدون توثيق)" : "Active Job Seeker Account"}</span>`
        : `<span class="status-badge status-pending">🔒 ${isAr ? "مطلوب توثيق الحساب لتفعيل الصلاحيات" : "Verification Required"}</span>`;

  let subBadge = "";
  if (sub.needed) {
    if (sub.status === "trial") subBadge = `<span class="status-badge status-pending">${t("subStatusTrial")} (${sub.daysLeft})</span>`;
    else if (sub.status === "active") subBadge = `<span class="status-badge status-approved">${t("subStatusActive")} (${sub.daysLeft})</span>`;
    else if (sub.status === "expired") subBadge = `<span class="badge-unregistered">غير مسجل من آفاق (منتهي)</span>`;
    else subBadge = `<span class="status-badge status-pending">${t("subStatusPending")}</span>`;
  }

  const pendingBoxHtml = (isTrainingProvider || pendingBal > 0 || isAdmin)
    ? `<div class="wallet-box" style="background:#FFFBEB;border:1px solid #F59E0B;margin-top:6px">
         <span style="color:#92400E;font-weight:700">⏳ ${isAr ? "الرصيد المعلّق (الكورسات)" : "Pending Balance"}</span>
         <span class="wallet-amount" style="color:#B45309">${pendingBal} ${t("egp")}</span>
       </div>`
    : "";

  box.innerHTML = `
    <div class="agency-name-row" style="margin-bottom:6px"><h2 style="color:var(--navy)">${escapeHtml(state.userData.name)}</h2>${blueCheck}</div>
    <p class="muted-sm">${escapeHtml(state.user.email)} • <b>${roleLabel}</b></p>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px">${statusTag}${subBadge}</div>
    <div class="wallet-box"><span>${t("walletBalance")}</span><span class="wallet-amount">${state.userData.balanceEGP || 0} ${t("egp")}</span></div>
    ${pendingBoxHtml}
    <button id="btnLogout" class="btn-danger" style="margin-top:10px">${t("logout")}</button>
  `;
  document.getElementById("btnLogout")?.addEventListener("click", async () => { await signOut(auth); showToast(t("logout")); });
}

async function loadAndInitStep3() {
  try {
    if (!step3Mod) {
      step3Mod = await import("./modules/step3.js?v=21");
    }
    step3Mod.initStep3();

    // فتح الـ CV أونلاين تلقائياً عند مسح كود QR الخاص بالبورتفوليو (?cv=UID)
    if (!handledUrlCv) {
      const cvUid = urlParams.get("cv");
      if (cvUid && window.AfaqStep3?.openPublicCVByUid) {
        handledUrlCv = true;
        window.AfaqStep3.openPublicCVByUid(cvUid);
      }
    }

    // توجيه تلقائي لشاشة التوثيق عند تسجيل الدخول لحسابات الشركات/المكاتب/المدربين/المراكز غير الموثّقة
    const hasDeepLink = Boolean(urlCertParam || urlParams.get("cv") || urlParams.get("entity"));
    if (
      !hasDeepLink &&
      state.user &&
      window.AfaqStep3?.isUnverifiedBusiness?.() &&
      autoVerifyRedirectUid !== state.user.uid
    ) {
      autoVerifyRedirectUid = state.user.uid;
      window.AfaqStep3.openAccountWithTab?.("verify");
      showToast(
        state.lang === "ar"
          ? "🔒 مرحباً بك! يرجى رفع أوراق التوثيق أولاً لتفعيل حسابك على آفاق."
          : "🔒 Welcome! Please upload your verification documents to activate your account."
      );
    }
  } catch (err) {
    console.error("Step3 error:", err);
    const box = document.getElementById("homeDynamicContent");
    if (box) {
      box.innerHTML = `
        <div class="error-msg" style="direction:ltr;text-align:left;white-space:pre-wrap">
          <strong>Module Error:</strong>\n${escapeHtml(err?.message || String(err))}
        </div>
      `;
    }
  }
}

onAuthStateChanged(auth, async (user) => {
  state.user = user;
  if (user) {
    try { state.userData = await ensureUserDoc(user); }
    catch (_) { state.userData = { name: user.displayName || user.email.split("@")[0], email: user.email, role: "seeker", balanceEGP: 0, pendingBalanceEGP: 0 }; }
    await checkCommercialRegisterExpiry(user, state.userData);
    startNotificationsListener(user);
  } else {
    state.userData = null;
    state.isAccountSuspended = false;
    autoVerifyRedirectUid = null;
    checkCommercialRegisterExpiry(null, null);
    stopNotificationsListener();
  }
  syncHeaderAuthButton();
  renderAccountView();
  renderLegalEntryPoints();
  await loadAndInitStep3();
  syncHeaderAuthButton();
});

applyLanguage();
