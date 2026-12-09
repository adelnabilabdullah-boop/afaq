/* ===== Afaq Core Engine (v29): Mandatory First-Login Role/Terms + Updated Policies + RBAC Notifications + Dynamic Legal/Social Links ===== */
import { auth, db, googleProvider, SUPER_ADMIN_EMAIL } from "./config/firebase.js?v=31";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  deleteUser,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import ar from "./i18n/ar.js?v=31";
import en from "./i18n/en.js?v=31";

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js?v=31").catch(() => {});
  });
}

const SUBSCRIPTION_ROLES = ["agency", "tourism", "service"];
const PAGE_OWNER_ROLES = ["agency", "tourism", "service", "company", "center", "trainer"];

const state = {
  lang: localStorage.getItem("afaq_lang") || "ar",
  user: null,
  userData: null,
  staffPerms: [],
  isStaffUser: false,
  platformConfig: {
    currencySymbol: "ج.م",
    officesFreeMode: true,
    supportEmail: "",
    facebookUrl: ""
  },
  isAccountSuspended: false,
  isRegisterMode: false,
  pendingName: "",
  pendingRole: "seeker",
  pendingFromEmailRegister: false,
  notifications: [],
  notifUnsub: null
};

let step3Mod = null;
let activeQrStream = null;
let activeQrTimer = null;
let handledUrlCv = false;
let autoVerifyRedirectUid = null;
let settingsUnsub = null;

const t = (key) => (state.lang === "ar" ? ar[key] : en[key]) || key;

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getCurrency() {
  return (
    state.platformConfig?.currencySymbol ||
    window.AfaqStep3?.getCurrency?.() ||
    t("egp") ||
    "ج.م"
  );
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
  return Boolean(user?.email && user.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase());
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
  // المكاتب مجانية حالياً بعد التوثيق طالما وضع المجانية مفعّل من الإدارة
  if (state.platformConfig?.officesFreeMode !== false) {
    return { needed: false, active: true, status: "free_promo", endsAtMs: 0, daysLeft: 999 };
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
   مراقبة إعدادات المنصة (العملة + إيميل خدمة العملاء + رابط فيسبوك + مجانية المكاتب)
   ========================================================= */
function startPlatformSettingsListener() {
  if (settingsUnsub) return;
  settingsUnsub = onSnapshot(doc(db, "settings", "transfer_accounts"), (snap) => {
    if (snap.exists()) {
      const d = snap.data() || {};
      state.platformConfig = {
        ...state.platformConfig,
        currencySymbol: d.currencySymbol || "ج.م",
        officesFreeMode: d.officesFreeMode !== false,
        supportEmail: String(d.supportEmail || "").trim(),
        facebookUrl: String(d.facebookUrl || "").trim()
      };
      renderLegalEntryPoints();
      renderAccountView();
    }
  }, () => {});
}

/* =========================================================
   الشروط والأحكام وجدول الرسوم وسياسة الاسترداد والخصوصية (v29)
   ========================================================= */
function getTermsContent() {
  const cur = escapeHtml(getCurrency());
  return {
    ar: {
      trainers: `
        <h4>شروط المدربين والأكاديميات ومراكز التدريب</h4>
        <ul>
          <li><strong>التوثيق الإلزامي:</strong> يُشترط رفع المستندات الرسمية وموافقة إدارة آفاق قبل طرح أي كورس أو فتح بث مباشر.</li>
          <li><strong>نظام التدريب:</strong> <strong>المدرب الفردي</strong> يقدّم كورسات <strong>أونلاين فقط</strong> داخل قاعة آفاق اللايف مع لوجو آفاق الإجباري. بينما <strong>مراكز التدريب والأكاديميات</strong> تقدّم كورسات أونلاين وأوفلاين وهجين مع تعليق <strong>بنر آفاق الرسمي</strong> داخل القاعة، ورفع صور وفيديوهات المحاضرة، والموافقة الإلزامية على حضور <strong>مراقب جودة من آفاق</strong>.</li>
          <li><strong>مبلغ الجدية وإلغاء الكورس:</strong> عند رفع كورس يُخصم مبلغ جدية (100 ${cur} قابلة للتعديل من الإدارة). <strong>في حال ألغى المدرب أو الأكاديمية الكورس بنفسه في أي وقت بعد طرحه: يُخصم مبلغ الجدية بالكامل 100% (لا يُرد) وينزل تقييم إداري تلقائي (نجمة واحدة 1★)</strong> يقلل من تقييمه على المنصة. أما إذا رفضت الإدارة الكورس أو ألغته فيُرد مبلغ الجدية 100% دون أي تأثير على التقييم.</li>
          <li><strong>مواعيد القاعة والجروب:</strong> يُغلق الاشتراك وتُفتح قاعة المحاضرة اللايف تلقائياً قبل البدء بـ <strong>3 ساعات</strong> (بتوقيت القاهرة)، ويُضاف المتدربون المؤكدون مباشرة لجروب الكورس (مع تحكم المدرب في فتحه وقفله). وفي حال تأخر المدرب عن دخول المحاضرة يصل تنبيه فوري لإدارة آفاق.</li>
          <li><strong>التسويق والشهادات:</strong> تُنشر الكورسات وتُسوّق باسم <strong>منصة آفاق</strong>. الشهادات تصدر بالإنجليزية مع كود QR بعد تأكيد الحضور وموافقة الإدارة فقط (باسم الشراكة للمراكز فقط، ولا يُكتب اسم المدرب الفردي).</li>
          <li><strong>العمولة والسحب الحصري:</strong> عمولة آفاق <strong>15%</strong>، والمستحقات تنزل بالرصيد المعلّق وتُفك بعد انتهاء الكورس. <strong>السحب حصري للمدربين ومراكز التدريب فقط</strong> خلال <strong>يوم عمل واحد</strong> عبر حساب بنكي أو محفظة إلكترونية.</li>
        </ul>`,
      companies: `
        <h4>شروط الشركات ومكاتب إلحاق العمالة والسياحة والخدمات</h4>
        <ul>
          <li><strong>التوثيق الإلزامي:</strong> تُرفع الأوراق الرسمية (سري للإدارة فقط) للحصول على شارة <strong>«موثّق ✓»</strong> قبل النشر أو إرسال طلبات العمالة.</li>
          <li><strong>مكاتب إلحاق العمالة والسياحة:</strong> التسجيل والنشر <strong>مجاني حالياً</strong> بعد التوثيق، ويمكن للمكتب <strong>⭐ تمييز إعلانه</strong> وقت النشر أو بعده عبر المحفظة، كما يمكنه طلب عمالة من آفاق بشات مباشر.</li>
          <li><strong>الشركات (داخل وخارج مصر):</strong> التسجيل مجاني وتظهر في الدليل، ويُحظر النشر المباشر؛ ويمكنها تصفح <strong>الباحثين عن عمل</strong> مباشرة وإرسال <strong>«طلب عمالة من آفاق»</strong> ليُفتح شات متابعة مباشر مع إدارة آفاق.</li>
          <li><strong>المصداقية والقانون:</strong> الالتزام التام بقانون العمل (عمولة إلحاق العمالة بحد أقصى 2% من راتب السنة الأولى بعد استلام العقد الموثّق) وعدم تحصيل أي مبالغ مخالفة.</li>
        </ul>`,
      users: `
        <h4>شروط الباحثين عن عمل والمتدربين</h4>
        <ul>
          <li><strong>بدون توثيق أوراق:</strong> حساب الباحث عن عمل نشط فوراً لبناء الـ CV الملون (A4 + QR)، نشر إعلان باحث (مع خيار التمييز)، التقديم على الوظائف، وحجز الكورسات.</li>
          <li><strong>الاسم الرباعي بالإنجليزية:</strong> يُرجى كتابته بدقة عند حجز أي كورس لأنه يُطبع على شهادة آفاق الرسمية.</li>
          <li><strong>غلق الاشتراك والحضور:</strong> يُغلق الاشتراك قبل بدء الكورس بـ <strong>3 ساعات</strong> وتُفتح القاعة اللايف تلقائياً؛ ويُحتسب الحضور الأونلاين تلقائياً (يُشترط <strong>75% فأكتر</strong> لاستحقاق الشهادة بعد موافقة الإدارة).</li>
          <li><strong>النسخة الورقية المختومة:</strong> يمكن طلب شهادة ورقية مختومة بختم آفاق الحقيقي وتُحدّث حالتها في فحص الـ QR.</li>
        </ul>`,
      refund: `
        <h4>المحفظة والدفع وسياسة الاسترداد</h4>
        <ul>
          <li><strong>وسائل الإيداع:</strong> شحن المحفظة بالتحويل عبر <strong>محفظة إلكترونية</strong> أو <strong>إنستا باي</strong> أو <strong>حساب بنكي</strong>، بالإضافة لأي وسيلة دفع إلكتروني تفعّلها الإدارة.</li>
          <li><strong>شروط التحويل اليدوي:</strong> يجب أن يتم التحويل من محفظة أو حساب <strong>باسم صاحب الحساب المسجّل على آفاق نفسه</strong>، ورفع الإيصال خلال مهلة <strong>10 دقائق</strong> من فتح صفحة الإيداع؛ وأي تحويل من اسم مختلف يُرفض. (1) <strong>محفظة إلكترونية</strong> (التحويل من نفس رقم المستخدم وإرفاق الإيصال)، (2) <strong>إنستا باي InstaPay</strong> (عبر الرابط المباشر أو العنوان وإرفاق الإيصال)، (3) <strong>حساب بنكي</strong> (من حساب باسم المستخدم مع رقم المرجع والإيصال).</li>
          <li><strong>استرداد المتدرب عند الإلغاء:</strong> إذا ألغى المتدرب حجزه <strong>قبل بدء الكورس بـ 24 ساعة أو أكثر</strong> ← يُخصم <strong>15%</strong> رسوم إدارية ويُرد <strong>85%</strong> فوراً لمحفظته داخل التطبيق. وخلال آخر 24 ساعة قبل البدء يُغلق الإلغاء. وإذا ألغى المدرب/المركز أو الإدارة الكورس ← يسترد المتدرب <strong>100%</strong> لمحفظته.</li>
          <li><strong>السحب من المحفظة:</strong> متاح <strong>حصرياً للمدربين ومراكز التدريب فقط</strong> (حساب بنكي أو محفظة إلكترونية) ويُنفذ خلال <strong>يوم عمل واحد</strong>.</li>
          <li><strong>الخدمات المنفّذة:</strong> رسوم تمييز الإعلانات والشهادات الورقية لا تُسترد بعد التفعيل أو بدء الطباعة.</li>
        </ul>`,
      moderation: `
        <h4>الرقابة الإدارية ونظام الإنذارات والخصوصية</h4>
        <ul>
          <li><strong>الرقابة والتدخل الفوري:</strong> يحق لإدارة آفاق متابعة المنشورات والمحادثات والقاعات اللايف والرد الرسمي باسم <strong>«إدارة منصة آفاق»</strong>، وتجميد رصيد أي كورس عليه بلاغ مفتوح لحين الفصل العادل.</li>
          <li><strong>نظام الإنذارات والحظر:</strong> الإنذار الأول والثاني تنبيه مسجّل، والثالث حظر الحساب؛ ويُطبّق الحظر الفوري في حالات النصب أو التزوير أو طلب الدفع خارج المنصة.</li>
          <li><strong>الخصوصية وحذف الحساب:</strong> تُستخدم الكاميرا والميكروفون حصرياً داخل قاعة المحاضرات اللايف وماسح الـ QR وتصوير مستندات التوثيق. وتُحفظ أوراق التوثيق بسرية تامة للإدارة فقط، ويمكنك في أي وقت طلب حذف حسابك نهائياً من «حسابي».</li>
        </ul>`
    },
    en: {
      trainers: `
        <h4>Trainers, Academies &amp; Training Centers</h4>
        <ul>
          <li><strong>Mandatory Verification:</strong> Official documents must be verified by Admin before submitting courses or going live.</li>
          <li><strong>Delivery Rules:</strong> Solo trainers deliver <strong>Online Only</strong> in Afaq Live Room with the mandatory Afaq logo. Training centers may deliver Online, Offline, or Hybrid with the Afaq printed banner, hall photos/videos, and mandatory consent for Afaq Quality Observer visits.</li>
          <li><strong>Seriousness Deposit &amp; Cancellation Penalty:</strong> Publishing requires a seriousness deposit (default 100 ${cur}). <strong>If a Trainer or Academy cancels a course at any time after submission, 100% of the deposit is forfeited and an automatic 1★ administrative rating is applied</strong> to their profile. If Admin rejects/cancels, 100% of the deposit is refunded with no rating impact.</li>
          <li><strong>3-Hour Cutoff &amp; Live Room:</strong> Registration closes and the Live Classroom opens automatically <strong>3 hours before</strong> each lecture (Cairo time). Confirmed trainees immediately join the course group chat (locked/unlocked by the trainer). Late trainer entry triggers an instant Admin alert.</li>
          <li><strong>Certificates &amp; Exclusive Payouts:</strong> Issued in English with QR only after attendance confirmation &amp; Admin approval. Commission is <strong>15%</strong>. Withdrawals are <strong>exclusively for Trainers &amp; Centers</strong> within <strong>1 business day</strong> (Bank Account or E-Wallet).</li>
        </ul>`,
      companies: `
        <h4>Companies, Recruitment Agencies, Tourism &amp; Travel Services</h4>
        <ul>
          <li><strong>Mandatory Verification ✓:</strong> Documents (private to Admin) are required to activate your verified account.</li>
          <li><strong>Recruitment &amp; Tourism Offices:</strong> Registration and posting are <strong>currently free</strong> after verification, with paid <strong>⭐ Featured Ads</strong> available at posting or later.</li>
          <li><strong>Companies (Local &amp; Abroad):</strong> Free registration and directory listing; no direct posting. May browse Job Seekers and submit <strong>Manpower Requests</strong> with direct Admin follow-up chat.</li>
        </ul>`,
      users: `
        <h4>Job Seekers &amp; Trainees</h4>
        <ul>
          <li><strong>No Document Verification:</strong> Active immediately for bilingual A4+QR CV, seeker listings (with optional featuring), job applications, and course bookings.</li>
          <li><strong>Attendance &amp; Certificates:</strong> Enrollment closes 3 hours prior; online attendance is tracked automatically (<strong>75%+</strong> required for Admin-approved QR certificates).</li>
        </ul>`,
      refund: `
        <h4>Wallet &amp; Refund Policy</h4>
        <ul>
          <li><strong>Deposit Methods:</strong> Transfer via E-Wallet, InstaPay, or Bank account, plus any online payment method enabled by Admin.</li>
          <li><strong>Manual Transfer Rules:</strong> Transfers must come from an account in the <strong>registered account holder's own name</strong>, with the receipt uploaded within <strong>10 minutes</strong> of opening the deposit page. Transfers from a different name are rejected.</li>
          <li><strong>Trainee Refunds:</strong> Canceling <strong>24+ hours before course start</strong> deducts a <strong>15% fee</strong> and refunds <strong>85%</strong> to your in-app wallet. Within 24 hours, cancellation is closed. Provider/Admin cancellation issues a <strong>100% refund</strong>.</li>
          <li><strong>Withdrawals:</strong> Exclusively for Trainers &amp; Training Centers within <strong>1 business day</strong> via Bank Account or E-Wallet.</li>
        </ul>`,
      moderation: `
        <h4>Admin Oversight, Strikes &amp; Privacy</h4>
        <ul>
          <li><strong>Oversight:</strong> Afaq Management may inspect listings, chats, and live classrooms, freeze disputed course balances, and apply a 3-strike policy (instant ban for fraud or off-platform payment solicitation).</li>
          <li><strong>Privacy &amp; Deletion:</strong> Camera/microphone are used solely for Live Classrooms, QR scanning, and verification capture. You may request permanent account deletion anytime from your Account tab.</li>
        </ul>`
    }
  };
}

function getRoleRegistrationSummary(role) {
  const isAr = state.lang === "ar";
  const cur = escapeHtml(getCurrency());
  if (role === "trainer" || role === "center") {
    return isAr
      ? `<strong>📌 شروط المدربين ومراكز التدريب:</strong>
         <ul>
           <li><strong>التوثيق إلزامي</strong> قبل نشر أي كورس. ${role === "trainer" ? "المدرب الفردي أونلاين فقط." : "المركز أونلاين وأوفلاين بإقرار مراقب الجودة وبنر آفاق."}</li>
           <li>إلغاء الكورس من جهتك في أي وقت يؤدي لـ <strong>خصم مبلغ الجدية 100% (100 ${cur}) ونزول تقييم إداري (1★)</strong>.</li>
           <li>العمولة <strong>15%</strong> والسحب حصري للمدربين والمراكز (بنك أو محفظة) خلال يوم عمل بعد انتهاء الكورس.</li>
         </ul>`
      : `<strong>📌 Trainers &amp; Centers Summary:</strong>
         <ul>
           <li><strong>Mandatory verification</strong> required. ${role === "trainer" ? "Solo trainers: Online only." : "Centers: Online & Offline with Afaq banner & observer consent."}</li>
           <li>Self-cancellation forfeits <strong>100% deposit + automatic 1★ rating penalty</strong>.</li>
           <li><strong>15%</strong> commission; exclusive withdrawals within 1 business day (Bank/E-Wallet).</li>
         </ul>`;
  }
  if (role === "company") {
    return isAr
      ? `<strong>📌 شروط الشركات (داخل وخارج مصر):</strong>
         <ul>
           <li><strong>التسجيل مجاني</strong> مع توثيق الأوراق الرسمية (سري للإدارة فقط).</li>
           <li>تتيح تصفح <strong>الباحثين عن عمل</strong> وإرسال <strong>«طلب عمالة من آفاق»</strong> بشات متابعة مباشر (بدون نشر مباشر).</li>
         </ul>`
      : `<strong>📌 Companies Summary:</strong>
         <ul>
           <li><strong>Free registration</strong> with mandatory document verification.</li>
           <li>Browse Job Seekers &amp; submit <strong>Manpower Requests</strong> with direct Admin chat (no direct posting).</li>
         </ul>`;
  }
  if (["agency", "tourism", "service"].includes(role)) {
    return isAr
      ? `<strong>📌 شروط مكاتب إلحاق العمالة والسياحة وخدمات السفر:</strong>
         <ul>
           <li><strong>التوثيق إلزامي</strong>، والتسجيل والنشر <strong>مجاني حالياً</strong> بعد التوثيق مع إمكانية ⭐ تمييز الإعلان.</li>
           <li>الالتزام التام بقانون العمل وعدم تحصيل أي رسوم مخالفة قبل استلام العقد الموثّق.</li>
         </ul>`
      : `<strong>📌 Agencies &amp; Tourism Offices:</strong>
         <ul>
           <li><strong>Mandatory verification</strong>; posting is <strong>currently free</strong> with optional ⭐ Featured Ads.</li>
           <li>Full compliance with labor &amp; travel laws is strictly required.</li>
         </ul>`;
  }
  return isAr
    ? `<strong>📌 إرشادات الباحثين عن عمل والمتدربين:</strong>
       <ul>
         <li><strong>لا يحتاج توثيق أوراق:</strong> حسابك نشط فوراً للـ CV والوظائف وحجز الكورسات.</li>
         <li>عند إلغاء حجز كورس قبل البدء بـ 24 ساعة أو أكثر يُخصم <strong>15%</strong> ويُرد <strong>85%</strong> لمحفظتك (و100% لو ألغاه المدرب/الإدارة).</li>
       </ul>`
    : `<strong>📌 Job Seekers &amp; Trainees:</strong>
       <ul>
         <li><strong>No verification needed:</strong> Active immediately for CV, jobs &amp; courses.</li>
         <li>Course cancellation 24h+ prior refunds <strong>85%</strong> (15% fee) to your wallet (100% if provider cancels).</li>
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

/* =========================================================
   نافذة اختيار نوع الحساب والموافقة على الشروط الإجبارية لأول دخول (Google + Email)
   ========================================================= */
function ensureOnboardingModalDom() {
  if (document.getElementById("onboardingRoleModal")) return;
  const wrap = document.createElement("div");
  wrap.innerHTML = `
    <div id="onboardingRoleModal" class="modal hidden">
      <div class="modal-box">
        <div class="modal-header">
          <h3 id="onboardModalTitle">👋 مرحباً بك في آفاق — اختر نوع حسابك</h3>
        </div>
        <div class="modal-body" id="onboardModalBody"></div>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);
}

function openOnboardingRoleModal() {
  if (!state.user || isSuperAdminUser(state.user)) return;
  ensureOnboardingModalDom();
  const modal = document.getElementById("onboardingRoleModal");
  const titleEl = document.getElementById("onboardModalTitle");
  const bodyEl = document.getElementById("onboardModalBody");
  if (!modal || !bodyEl) return;

  const isAr = state.lang === "ar";
  let chosenRole = state.userData?.role || "seeker";

  const roleOptions = [
    { id: "seeker", icon: "👤", ar: "باحث عن عمل / متدرب", subAr: "نشط فوراً بدون توثيق أوراق", en: "Job Seeker / Trainee", subEn: "Active immediately" },
    { id: "agency", icon: "✈️", ar: "مكتب إلحاق عمالة", subAr: "نشر مجاني حالياً بعد التوثيق", en: "Recruitment Agency", subEn: "Verified posting" },
    { id: "tourism", icon: "🌍", ar: "شركة سياحة وتأشيرات", subAr: "نشر مجاني حالياً بعد التوثيق", en: "Tourism & Visas", subEn: "Verified posting" },
    { id: "company", icon: "🏢", ar: "شركة (داخل / خارج مصر)", subAr: "تصفح الباحثين وطلب عمالة من آفاق", en: "Company (Local/Abroad)", subEn: "Manpower requests" },
    { id: "trainer", icon: "🎤", ar: "مدرب معتمد", subAr: "كورسات أونلاين فقط + سحب أرباح", en: "Verified Trainer", subEn: "Online courses + payouts" },
    { id: "center", icon: "🏫", ar: "مركز تدريب / أكاديمية", subAr: "أونلاين وأوفلاين + سحب أرباح", en: "Training Center / Academy", subEn: "Online & Offline + payouts" },
    { id: "service", icon: "📑", ar: "مكتب خدمات سفر", subAr: "ترجمة وتصديقات وخدمات سفر", en: "Travel Services Office", subEn: "Attestation & travel docs" }
  ];

  if (titleEl) {
    titleEl.textContent = isAr
      ? "👋 خطوة واحدة لإكمال حسابك — اختر نوع الحساب"
      : "👋 One Step to Activate — Choose Your Account Type";
  }

  const renderContent = () => {
    bodyEl.innerHTML = `
      <p class="muted-sm" style="margin-top:0;margin-bottom:8px">
        ${isAr
          ? "اختر صفتك الحقيقية على منصة آفاق لتفعيل الصلاحيات المناسبة لحسابك:"
          : "Select your account type to activate the right permissions on Afaq:"}
      </p>
      <div class="onboard-role-grid">
        ${roleOptions.map((r) => `
          <button type="button" class="onboard-role-opt ${chosenRole === r.id ? "selected" : ""}" data-onb-role="${r.id}">
            <strong>${r.icon} ${isAr ? r.ar : r.en}</strong>
            <span>${isAr ? r.subAr : r.subEn}</span>
          </button>
        `).join("")}
      </div>

      <div class="register-terms-box" style="margin:8px 0">
        <div class="terms-summary-box">${getRoleRegistrationSummary(chosenRole)}</div>
        <button type="button" id="btnOnbFullTerms" class="terms-inline-link" style="margin-top:6px">
          ${isAr ? "📜 قراءة الشروط والأحكام وسياسة الاسترداد الكاملة ←" : "📜 Read Full Terms & Refund Policy →"}
        </button>
        <label class="checkbox-row" style="margin-top:8px;font-weight:800;font-size:12.5px">
          <input type="checkbox" id="chkOnbAgree" />
          <span>${isAr ? "قرأت وأوافق على شروط ومعايير وسياسة استرداد منصة آفاق *" : "I agree to Afaq Platform Terms & Refund Policy *"}</span>
        </label>
      </div>

      <div id="onbErr" class="error-msg hidden" style="margin-bottom:8px"></div>
      <button type="button" id="btnOnbSaveContinue" class="btn-primary full-width">
        ${isAr ? "تأكيد نوع الحساب والمتابعة ✓" : "Confirm Account Type & Continue ✓"}
      </button>
    `;

    bodyEl.querySelectorAll("[data-onb-role]").forEach((btn) => {
      btn.addEventListener("click", () => {
        chosenRole = btn.dataset.onbRole;
        renderContent();
      });
    });

    bodyEl.querySelector("#btnOnbFullTerms")?.addEventListener("click", () => {
      const tab = ["trainer", "center"].includes(chosenRole)
        ? "trainers"
        : ["company", "agency", "tourism", "service"].includes(chosenRole)
          ? "companies"
          : "users";
      openTermsModal(tab);
    });

    bodyEl.querySelector("#btnOnbSaveContinue")?.addEventListener("click", async () => {
      const errEl = bodyEl.querySelector("#onbErr");
      if (!bodyEl.querySelector("#chkOnbAgree")?.checked) {
        errEl.textContent = isAr
          ? "يرجى وضع علامة صح للموافقة على الشروط والأحكام وسياسة الاسترداد أولاً."
          : "Please check the box to agree to the Terms & Refund Policy first.";
        errEl.classList.remove("hidden");
        return;
      }
      const saveBtn = bodyEl.querySelector("#btnOnbSaveContinue");
      saveBtn.disabled = true;
      try {
        await updateDoc(doc(db, "users", state.user.uid), {
          role: chosenRole,
          roleConfirmed: true,
          needsOnboarding: false,
          termsAccepted: true,
          termsAcceptedAtMs: Date.now()
        });
        state.userData.role = chosenRole;
        state.userData.roleConfirmed = true;
        state.userData.needsOnboarding = false;
        state.userData.termsAccepted = true;
        modal.classList.add("hidden");
        refreshAccountUI();
        try { step3Mod?.initStep3?.(); } catch (_) {}

        if (chosenRole !== "seeker" && !state.userData.verified) {
          autoVerifyRedirectUid = state.user.uid;
          window.AfaqStep3?.openAccountWithTab?.("verify");
          showToast(
            isAr
              ? "🔒 تم حفظ نوع حسابك! يرجى رفع أوراق التوثيق الآن لتفعيل الصلاحيات."
              : "🔒 Account type saved! Please upload verification documents now."
          );
        } else {
          showToast(isAr ? "مرحباً بك في منصة آفاق! حسابك نشط الآن ✓" : "Welcome to Afaq! Your account is active ✓");
        }
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove("hidden");
        saveBtn.disabled = false;
      }
    });
  };

  renderContent();
  modal.classList.remove("hidden");
}

/* =========================================================
   حذف الحساب نهائياً من داخل التطبيق (متطلب Google Play)
   ========================================================= */
async function handleInAppAccountDeletion() {
  const isAr = state.lang === "ar";
  if (!state.user || isSuperAdminUser(state.user)) {
    showToast(isAr ? "لا يمكن حذف حساب المدير العام من هنا." : "Super Admin account cannot be deleted here.");
    return;
  }
  const bal = Number(state.userData?.balanceEGP || 0);
  const pend = Number(state.userData?.pendingBalanceEGP || 0);
  if (bal > 0 || pend > 0) {
    showToast(
      isAr
        ? `⛔ يوجد رصيد في حسابك (${bal + pend} ${getCurrency()}). يرجى تصفية رصيدك أو التواصل مع خدمة العملاء قبل حذف الحساب.`
        : `⛔ Your account has an active balance. Please settle it with support before deleting your account.`
    );
    return;
  }

  const ok = await showConfirm({
    title: isAr ? "🗑️ تأكيد حذف الحساب نهائياً" : "🗑️ Permanently Delete Account",
    bodyHtml: isAr
      ? "سيتم حذف ملفك وبياناتك على منصة آفاق بشكل نهائي ولا يمكن التراجع عن هذا الإجراء. هل أنت متأكد؟"
      : "Your profile and account data on Afaq will be permanently deleted. This action cannot be undone. Proceed?",
    okText: isAr ? "نعم، احذف حسابي" : "Yes, Delete My Account",
    cancelText: isAr ? "تراجع" : "Cancel"
  });
  if (!ok) return;

  try {
    const uid = state.user.uid;
    const email = state.user.email || "";
    await addDoc(collection(db, "agency_requests"), {
      requestType: "account_deletion_log",
      userId: uid,
      userEmail: email,
      status: "completed",
      createdAt: serverTimestamp(),
      createdAtMs: Date.now()
    }).catch(() => {});
    await deleteDoc(doc(db, "users", uid)).catch(() => {});
    try {
      await deleteUser(state.user);
    } catch (_) {
      await signOut(auth);
    }
    showToast(isAr ? "تم حذف حسابك وبياناتك بنجاح." : "Your account has been deleted.");
  } catch (err) {
    showToast(err.message);
  }
}

/* =========================================================
   روابط الفوتر وحسابي (الشروط + إيميل خدمة العملاء + فيسبوك من الإدارة)
   ========================================================= */
function renderLegalEntryPoints() {
  const isAr = state.lang === "ar";
  const arrow = isAr ? "←" : "→";
  const supportEmail = state.platformConfig?.supportEmail || "";
  const facebookUrl = state.platformConfig?.facebookUrl || "";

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
      ${(supportEmail || facebookUrl) ? `
        <div class="afaq-footer-links" style="margin-top:6px">
          ${supportEmail ? `<a class="afaq-footer-link" href="mailto:${escapeHtml(supportEmail)}">✉️ ${isAr ? "خدمة العملاء:" : "Support:"} ${escapeHtml(supportEmail)}</a>` : ""}
          ${(supportEmail && facebookUrl) ? `<span class="afaq-footer-dot">•</span>` : ""}
          ${facebookUrl ? `<a class="afaq-footer-link" href="${escapeHtml(facebookUrl)}" target="_blank" rel="noopener">📘 ${isAr ? "صفحة آفاق الرسمية على فيسبوك" : "Official Afaq Facebook Page"}</a>` : ""}
        </div>
      ` : ""}
      <div style="margin-top:5px">${isAr ? "© منصة آفاق — جميع الحقوق محفوظة" : "© Afaq Platform — All rights reserved"}</div>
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
      <h4 class="account-legal-title">⚖️ ${isAr ? "الشروط والأحكام وخدمة العملاء" : "Terms, Support & Privacy"}</h4>
      <div class="account-legal-list">
        <button type="button" class="account-legal-row" data-open-terms="${defaultTab}">
          <span>📜 ${isAr ? "الشروط والأحكام ومعايير الاستخدام" : "Terms & Platform Standards"}</span>
          <span class="account-legal-arrow">${arrow}</span>
        </button>
        <button type="button" class="account-legal-row" data-open-terms="refund">
          <span>💳 ${isAr ? "المحفظة والدفع وسياسة الاسترداد" : "Wallet, Payments & Refund Policy"}</span>
          <span class="account-legal-arrow">${arrow}</span>
        </button>
        <button type="button" class="account-legal-row" data-open-terms="moderation">
          <span>🛡️ ${isAr ? "الرقابة الإدارية والخصوصية" : "Admin Oversight & Privacy"}</span>
          <span class="account-legal-arrow">${arrow}</span>
        </button>
        ${supportEmail ? `
          <a class="account-legal-row" href="mailto:${escapeHtml(supportEmail)}" style="text-decoration:none">
            <span>✉️ ${isAr ? `إيميل خدمة العملاء (${escapeHtml(supportEmail)})` : `Customer Service (${escapeHtml(supportEmail)})`}</span>
            <span class="account-legal-arrow">${arrow}</span>
          </a>
        ` : ""}
        ${facebookUrl ? `
          <a class="account-legal-row" href="${escapeHtml(facebookUrl)}" target="_blank" rel="noopener" style="text-decoration:none">
            <span>📘 ${isAr ? "صفحة منصة آفاق الرسمية على فيسبوك" : "Afaq Official Facebook Page"}</span>
            <span class="account-legal-arrow">${arrow}</span>
          </a>
        ` : ""}
        <a class="account-legal-row" href="./privacy.html" target="_blank" rel="noopener" style="text-decoration:none">
          <span>🔒 ${isAr ? "سياسة الخصوصية وحماية البيانات" : "Privacy Policy"}</span>
          <span class="account-legal-arrow">${arrow}</span>
        </a>
        ${state.user && !isSuperAdminUser(state.user) ? `
          <button type="button" id="btnInAppDeleteAccount" class="account-legal-row" style="color:#DC2626">
            <span>🗑️ ${isAr ? "حذف حسابي وبياناتي نهائياً" : "Delete My Account Permanently"}</span>
            <span class="account-legal-arrow">${arrow}</span>
          </button>
        ` : `
          <a class="account-legal-row" href="./delete-account.html" target="_blank" rel="noopener" style="text-decoration:none">
            <span>🗑️ ${isAr ? "طلب حذف الحساب والبيانات" : "Request Account Deletion"}</span>
            <span class="account-legal-arrow">${arrow}</span>
          </a>
        `}
      </div>
    `;
    legalCard.querySelectorAll("[data-open-terms]").forEach((btn) => {
      btn.addEventListener("click", () => openTermsModal(btn.dataset.openTerms));
    });
    legalCard.querySelector("#btnInAppDeleteAccount")?.addEventListener("click", handleInAppAccountDeletion);
  }
}

function openTermsModal(defaultTab = "trainers") {
  const modal = document.getElementById("termsModal");
  const titleEl = document.getElementById("termsModalTitle");
  const tabsBar = document.getElementById("termsTabsBar");
  const bodyEl = document.getElementById("termsModalBody");
  if (!modal || !tabsBar || !bodyEl) return;

  const isAr = state.lang === "ar";
  const allTerms = getTermsContent();
  const dict = allTerms[isAr ? "ar" : "en"];
  if (titleEl) {
    titleEl.textContent = isAr
      ? "📜 الشروط والأحكام وسياسة الاسترداد والخصوصية — آفاق"
      : "📜 Terms, Refund Policy & Privacy — Afaq Platform";
  }

  const tabs = isAr
    ? [
        ["trainers", "المدربون والمراكز"],
        ["companies", "الشركات والمكاتب"],
        ["users", "الباحثون والمتدربون"],
        ["refund", "المحفظة والاسترداد"],
        ["moderation", "الرقابة والخصوصية"]
      ]
    : [
        ["trainers", "Trainers & Centers"],
        ["companies", "Companies & Agencies"],
        ["users", "Seekers & Trainees"],
        ["refund", "Wallet & Refund"],
        ["moderation", "Moderation & Privacy"]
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
   نظام الإشعارات الموحد + فلترة صلاحيات الموظفين (RBAC) + التوجيه الدقيق
   ========================================================= */
function getLocalReadBroadcasts() {
  try { return new Set(JSON.parse(localStorage.getItem("afaq_read_all_notifs") || "[]")); }
  catch (_) { return new Set(); }
}

function markBroadcastReadLocally(id) {
  const set = getLocalReadBroadcasts();
  set.add(id);
  localStorage.setItem("afaq_read_all_notifs", JSON.stringify(Array.from(set).slice(-150)));
}

function requiredPermForAdminNotif(n) {
  const type = n?.type || "general";
  if (n?.route?.adminTab) return n.route.adminTab;
  if (type === "new_report") return "reports";
  if (type === "office_verify_request") return "verify";
  if (["wallet_topup", "wallet_withdrawal", "subscription_renewed", "ad_featured", "course_booked", "booking_cancelled_user"].includes(type)) return "wallet";
  if (["trainer_course_pending", "trainer_late_alert", "course_cancel_req", "course_postpone_req", "offline_media_uploaded"].includes(type)) return "courses";
  if (type === "cert_approval_pending") return "certs";
  if (type === "manpower_request") return "manpower";
  if (type === "support_chat_message") return "support_chat";
  return "super";
}

function canCurrentUserSeeNotif(n) {
  if (!n) return false;
  if (n.userId !== "ADMIN") return true;
  if (isSuperAdminUser(state.user)) return true;
  if (!state.isStaffUser) return false;
  const need = requiredPermForAdminNotif(n);
  if (need === "super") return false;
  return state.staffPerms.includes(need);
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
    if (["trainer_course_pending", "trainer_late_alert", "course_cancel_req", "course_postpone_req", "offline_media_uploaded"].includes(type)) {
      return { tab: "account", subTab: "admin", adminTab: "courses" };
    }
    if (type === "cert_approval_pending") return { tab: "account", subTab: "admin", adminTab: "certs" };
    if (type === "manpower_request") return { tab: "account", subTab: "admin", adminTab: "manpower" };
    if (type === "support_chat_message") return { tab: "chat", supportUid: n.senderUid || "" };
    if (type === "new_application") return { tab: "jobs", jobsTab: "ats" };
    return { tab: "account", subTab: "admin", adminTab: "verify" };
  }

  if (type === "new_application") return { tab: "jobs", jobsTab: "ats" };
  if (type === "new_chat_message") return { tab: "chat", chatId: n.chatId || "" };
  if (type === "support_chat_message") return { tab: "chat", supportUid: state.user?.uid || "" };
  if (type === "live_started") return { tab: "requests" };
  if (["topup_approved", "withdrawal_approved", "wallet_rejected", "deposit_refunded", "trainer_penalty"].includes(type)) {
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
    "manpower_request",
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

async function loadStaffPermissionsForUser(user) {
  state.isStaffUser = false;
  state.staffPerms = [];
  if (!user?.email) return;
  if (isSuperAdminUser(user)) {
    state.isStaffUser = true;
    state.staffPerms = ["verify", "wallet", "courses", "certs", "manpower", "reports", "support_chat", "settings"];
    return;
  }
  try {
    const emailKey = user.email.toLowerCase();
    const sSnap = await getDoc(doc(db, "staff_roles", emailKey));
    if (sSnap.exists() && sSnap.data()?.active !== false) {
      state.isStaffUser = true;
      state.staffPerms = Array.isArray(sSnap.data()?.perms) ? sSnap.data().perms : [];
    }
  } catch (_) {}
}

function startNotificationsListener(user) {
  stopNotificationsListener();
  const notifBtn = document.getElementById("btnNotifications");
  if (!user) { notifBtn?.classList.add("hidden"); return; }
  notifBtn?.classList.remove("hidden");

  const includeAdmin = isSuperAdminUser(user) || state.isStaffUser;
  const targets = includeAdmin ? [user.uid, "ALL", "ADMIN"] : [user.uid, "ALL"];
  const q = query(collection(db, "notifications"), where("userId", "in", targets));

  state.notifUnsub = onSnapshot(q, (snap) => {
    state.notifications = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter(canCurrentUserSeeNotif)
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
      .slice(0, 60);
    updateNotificationsUI();
  }, () => {});
}

function isNotifUnread(n) {
  if (n.userId === "ALL" || (n.userId === "ADMIN" && !isSuperAdminUser(state.user))) {
    return !getLocalReadBroadcasts().has(n.id);
  }
  return !n.read;
}

async function handleNotificationClick(n) {
  if (!n) return;
  if (isNotifUnread(n)) {
    if (n.userId === "ALL" || (n.userId === "ADMIN" && !isSuperAdminUser(state.user))) {
      markBroadcastReadLocally(n.id);
    } else {
      try { await updateDoc(doc(db, "notifications", n.id), { read: true }); } catch (_) {}
    }
    updateNotificationsUI();
  }
  document.getElementById("notificationsModal")?.classList.add("hidden");
  const route = inferNotificationRoute(n);

  // توجيه مباشر للقاعة اللايف لو الإشعار فيه sessionId
  if (route?.liveSessionId && window.AfaqLiveRoom?.openLiveClassroom) {
    window.AfaqLiveRoom.openLiveClassroom(route.liveSessionId);
    return;
  }
  // توجيه مباشر لشات الدعم الفني
  if (route?.supportUid !== undefined && window.AfaqStudios?.openSupportChatThread) {
    window.AfaqStudios.openSupportChatThread(route.supportUid || state.user?.uid || "", route.supportName || "الدعم الفني");
    return;
  }
  // توجيه مباشر لمحادثة دردشة أو طلب عمالة أو جروب كورس
  if (route?.tab === "chat" && route?.chatId && window.AfaqStep3?.openChatById) {
    window.AfaqStep3.openChatById(route.chatId, route.peerName || "");
    return;
  }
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
    if (n.userId === "ALL" || (n.userId === "ADMIN" && !isSuperAdminUser(state.user))) {
      markBroadcastReadLocally(n.id);
    } else {
      try { await updateDoc(doc(db, "notifications", n.id), { read: true }); } catch (_) {}
    }
  }
  updateNotificationsUI();
});

function openTab(tabName) {
  const navTarget = tabName === "agencies" ? "home" : tabName;
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.tab === navTarget));
  document.querySelectorAll(".tab-view").forEach((v) => v.classList.toggle("active", v.id === `tab-${tabName}`));
  window.AfaqUX?.recordTabVisit?.(tabName);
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
  translateText, createBilingualText, getLocalizedText, getCurrency,
  refreshAccountUI, sendNotification, isOfficeRole, isPageOwnerRole, getSubscriptionInfo, openTab,
  openTermsModal, openOnboardingRoleModal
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
          : "⛔ Your official documents expired. Please upload renewed documents from Account > Verify.";
        return;
      }
      if (daysLeft <= 7) {
        banner.className = "expiry-banner warn";
        banner.textContent = isAr
          ? `⚠️ تنبيه: متبقي ${daysLeft} أيام على انتهاء صلاحية مستنداتك/تصريحك. يرجى رفع الأوراق المجددة.`
          : `⚠️ Reminder: ${daysLeft} days left before your documents expire.`;
        const todayKey = `afaq_doc_notif_${user.uid}_${new Date().toISOString().slice(0, 10)}`;
        if (!localStorage.getItem(todayKey)) {
          localStorage.setItem(todayKey, "1");
          sendNotification({
            userId: user.uid,
            type: "cr_expiry_warning",
            titleAr: `تنبيه تجديد المستندات (متبقي ${daysLeft} أيام)`,
            titleEn: `Document Renewal Notice (${daysLeft} days left)`,
            bodyAr: "يرجى رفع الأوراق والتصاريح المجددة من شاشة التوثيق لاعتماد المدة الجديدة دون توقف حسابك.",
            bodyEn: "Please upload renewed documents in the Verify tab.",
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
      ? `⏳ تنبيه: متبقي ${sub.daysLeft} أيام على انتهاء اشتراكك. جدّد من المحفظة للاستمرار كجهة مسجّلة.`
      : `⏳ Reminder: ${sub.daysLeft} days left in your subscription.`;
    return;
  }

  if (sub.needed && sub.status === "expired") {
    banner.className = "expiry-banner warn";
    banner.textContent = isAr
      ? "⚠️ انتهى اشتراكك: جدّد من (حسابي ← التوثيق والاشتراك) للعودة فوراً."
      : "⚠️ Subscription expired: renew in Account > Verify.";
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
    if (resEl) resEl.innerHTML = `<strong style="color:var(--danger)">${isAr ? "المتصفح لا يدعم الكاميرا مباشرة. استخدم زر «مسح من صورة»." : "Camera not supported. Use Scan from Image."}</strong>`;
    return;
  }

  stopQrCamera();
  await loadJsQrFallback();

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
document.getElementById("btnScanQrFile")?.addEventListener("click", () => document.getElementById("qrFileInput")?.click());

document.getElementById("qrFileInput")?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const resEl = document.getElementById("certResult");
  const isAr = state.lang === "ar";
  stopQrCamera();
  await loadJsQrFallback();

  const img = new Image();
  const objUrl = URL.createObjectURL(file);
  img.onload = async () => {
    try {
      const maxDim = 1200;
      let w = img.naturalWidth, h = img.naturalHeight;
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
    } catch (_) { URL.revokeObjectURL(objUrl); }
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
        ? "تم إرسال رابط تغيير كلمة المرور إلى بريدك الإلكتروني (راجع الوارد أو Spam)."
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
  state.pendingFromEmailRegister = false;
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
      ? "يرجى وضع علامة صح للموافقة على شروط ومعايير وسياسة استرداد منصة آفاق أولاً."
      : "Please check the box to agree to Afaq Platform Terms first.";
    errEl.classList.remove("hidden");
    return;
  }

  try {
    if (state.isRegisterMode) {
      state.pendingName = name;
      state.pendingRole = chosenRole || "seeker";
      state.pendingFromEmailRegister = true;
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      if (name) await updateProfile(cred.user, { displayName: name });
    } else {
      state.pendingFromEmailRegister = false;
      await signInWithEmailAndPassword(auth, email, pass);
    }
    authModal.classList.add("hidden");
  } catch (err) {
    state.pendingFromEmailRegister = false;
    errEl.textContent = err.message;
    errEl.classList.remove("hidden");
  }
});

async function ensureUserDoc(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const confirmedViaEmailForm = Boolean(state.pendingFromEmailRegister);
    const newUser = {
      name: state.pendingName || user.displayName || user.email.split("@")[0],
      email: user.email.toLowerCase(),
      role: confirmedViaEmailForm ? (state.pendingRole || "seeker") : "seeker",
      roleConfirmed: confirmedViaEmailForm,
      needsOnboarding: !confirmedViaEmailForm && !isSuperAdminUser(user),
      balanceEGP: 0,
      pendingBalanceEGP: 0,
      isModerator: false,
      verified: false,
      afaqCertificates: [],
      termsAccepted: confirmedViaEmailForm,
      termsAcceptedAtMs: confirmedViaEmailForm ? Date.now() : 0,
      createdAt: serverTimestamp(),
      createdAtMs: Date.now()
    };
    await setDoc(ref, newUser);
    state.pendingName = "";
    state.pendingRole = "seeker";
    state.pendingFromEmailRegister = false;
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
  const cur = escapeHtml(getCurrency());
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
  if (sub.status === "free_promo") {
    subBadge = `<span class="status-badge status-approved">🎁 ${isAr ? "نشر مجاني مفعّل للمكتب" : "Free Posting Active"}</span>`;
  } else if (sub.needed) {
    if (sub.status === "trial") subBadge = `<span class="status-badge status-pending">${t("subStatusTrial")} (${sub.daysLeft})</span>`;
    else if (sub.status === "active") subBadge = `<span class="status-badge status-approved">${t("subStatusActive")} (${sub.daysLeft})</span>`;
    else if (sub.status === "expired") subBadge = `<span class="badge-unregistered">غير مسجل من آفاق (منتهي)</span>`;
    else subBadge = `<span class="status-badge status-pending">${t("subStatusPending")}</span>`;
  }

  const pendingBoxHtml = (isTrainingProvider || pendingBal > 0 || isAdmin)
    ? `<div class="wallet-box" style="background:#FFFBEB;border:1px solid #F59E0B;margin-top:6px">
         <span style="color:#92400E;font-weight:700">⏳ ${isAr ? "الرصيد المعلّق (الكورسات)" : "Pending Balance"}</span>
         <span class="wallet-amount" style="color:#B45309">${pendingBal} ${cur}</span>
       </div>`
    : "";

  box.innerHTML = `
    <div class="agency-name-row" style="margin-bottom:6px"><h2 style="color:var(--navy)">${escapeHtml(state.userData.name)}</h2>${blueCheck}</div>
    <p class="muted-sm">${escapeHtml(state.user.email)} • <b>${roleLabel}</b></p>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px">${statusTag}${subBadge}</div>
    <div class="wallet-box"><span>${t("walletBalance")}</span><span class="wallet-amount">${state.userData.balanceEGP || 0} ${cur}</span></div>
    ${pendingBoxHtml}
    <button id="btnLogout" class="btn-danger" style="margin-top:10px">${t("logout")}</button>
  `;
  document.getElementById("btnLogout")?.addEventListener("click", async () => { await signOut(auth); showToast(t("logout")); });
}

async function loadAndInitStep3() {
  try {
    if (!step3Mod) {
      step3Mod = await import("./modules/step3.js?v=31");
    }
    step3Mod.initStep3();

    if (!handledUrlCv) {
      const cvUid = urlParams.get("cv");
      if (cvUid && window.AfaqStep3?.openPublicCVByUid) {
        handledUrlCv = true;
        window.AfaqStep3.openPublicCVByUid(cvUid);
      }
    }

    // نافذة اختيار نوع الحساب والموافقة على الشروط الإجبارية لأول دخول (خاصة مع Google)
    if (
      state.user &&
      !isSuperAdminUser(state.user) &&
      (state.userData?.needsOnboarding === true || state.userData?.termsAccepted === false)
    ) {
      openOnboardingRoleModal();
      return;
    }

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

startPlatformSettingsListener();

onAuthStateChanged(auth, async (user) => {
  state.user = user;
  if (user) {
    try { state.userData = await ensureUserDoc(user); }
    catch (_) { state.userData = { name: user.displayName || user.email.split("@")[0], email: user.email, role: "seeker", balanceEGP: 0, pendingBalanceEGP: 0 }; }
    await loadStaffPermissionsForUser(user);
    await checkCommercialRegisterExpiry(user, state.userData);
    startNotificationsListener(user);
  } else {
    state.userData = null;
    state.isStaffUser = false;
    state.staffPerms = [];
    state.isAccountSuspended = false;
    autoVerifyRedirectUid = null;
    document.getElementById("onboardingRoleModal")?.classList.add("hidden");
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
