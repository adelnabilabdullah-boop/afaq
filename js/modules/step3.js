import { db, SUPER_ADMIN_EMAIL } from "../config/firebase.js?v=15";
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
} from "../data/catalog.js?v=15";
import { renderHomeTilesView, renderTileDirectoryView } from "./home-tiles.js?v=20";
import { renderAccountExtrasView } from "./account-admin.js?v=20";
import {
  injectCourseModals,
  ensureCourseGroupAndJoin,
  getCourseGroupWriteState,
  toggleCourseGroupLock,
  openCourseBookingModalV2,
  confirmPendingCourseBooking,
  openTrainerAttendanceDashboard,
  handleAdminApproveCourseCancel,
  handleAdminApproveCoursePostpone,
  openCertificateA4Modal,
  openHardcopyCertModal,
  payPendingHardcopyRequest,
  openBrandAssetsDownloadModal,
  deductTrainerPendingBalance,
  toggleCourseFundsFreeze
} from "./courses-system.js?v=20";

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

const SUBSCRIPTION_ROLES = ["agency", "tourism", "service"];

const CV_THEMES = [
  { id: "navy", labelAr: "كحلي وذهبي", labelEn: "Navy & Gold", color: "#0B1F3A" },
  { id: "emerald", labelAr: "زمردي", labelEn: "Emerald", color: "#0d4a3e" },
  { id: "royal", labelAr: "أزرق ملكي", labelEn: "Royal Blue", color: "#1a3b7c" },
  { id: "burgundy", labelAr: "عنابي", labelEn: "Burgundy", color: "#5c162e" }
];

// قوائم البلاغات المصنّفة لـ 3 فئات (كورس/مدرب/أكاديمية — شركة/مكتب/سياحة — مستخدم)
const REPORT_REASONS_BY_CATEGORY = {
  course: {
    titleAr: "🚩 بلاغ على كورس / مدرب / أكاديمية",
    titleEn: "🚩 Report Course / Trainer / Academy",
    ar: [
      "طلب دفع أموال خارج منصة آفاق / تحايل على الدفع",
      "إلغاء أو تأجيل محاضرة بدون إخطار مسبق",
      "المحتوى العلمي مخالف لوصف الكورس المعلن",
      "عدم الالتزام بوضع لوجو آفاق في الأونلاين أو البنر في الأوفلاين",
      "سوء معاملة أو إساءة داخل القاعة أو الشات الجماعي",
      "سبب آخر (يرجى التوضيح بالتفاصيل)"
    ],
    en: [
      "Requesting off-platform payment outside Afaq",
      "Canceling or delaying class without prior notice",
      "Course content does not match description",
      "Missing Afaq logo (online) or banner (offline)",
      "Misconduct in live session or group chat",
      "Other (explain in details)"
    ]
  },
  company: {
    titleAr: "🚩 بلاغ على شركة / مكتب عمالة / سياحة",
    titleEn: "🚩 Report Company / Recruitment / Tourism Office",
    ar: [
      "طلب رسوم أو أموال غير معلنة / شبهة نصب",
      "وظيفة أو عرض سفر وهمي أو بيانات مضللة",
      "الإخلال بميعاد المقابلة أو تفاصيل العرض",
      "إساءة استخدام بيانات المتقدمين (الـ CV / الهاتف)",
      "انتحال صفة أو مكتب غير مرخّص",
      "سبب آخر (يرجى التوضيح بالتفاصيل)"
    ],
    en: [
      "Undisclosed fees or suspected fraud",
      "Fake job listing or misleading travel offer",
      "Failure to honor interview schedule or offer terms",
      "Misuse of applicant CV or phone data",
      "Impersonation or unlicensed office",
      "Other (explain in details)"
    ]
  },
  person: {
    titleAr: "🚩 بلاغ على مستخدم (باحث / متدرب)",
    titleEn: "🚩 Report User (Applicant / Trainee)",
    ar: [
      "بيانات مزورة أو انتحال صفة في الـ CV",
      "إزعاج أو إساءة لفظية في الشات أو المحاضرة",
      "تخلف متكرر عن مواعيد المقابلات بعد تأكيد الحضور",
      "نشر محتوى غير لائق أو إعلانات مخالفة",
      "سبب آخر (يرجى التوضيح بالتفاصيل)"
    ],
    en: [
      "Falsified CV data or impersonation",
      "Harassment or verbal abuse in chat or class",
      "Repeated interview no-shows after confirmation",
      "Inappropriate content or violating posts",
      "Other (explain in details)"
    ]
  }
};

function resolveReportCategory(targetType = "", targetCollection = "") {
  const t = String(targetType || "").toLowerCase();
  const c = String(targetCollection || "").toLowerCase();
  if (c === "home_posts" || t.includes("course") || t.includes("trainer") || t.includes("center") || t.includes("academy")) {
    return "course";
  }
  if (t.includes("seeker") || t.includes("person") || t.includes("user") || t.includes("trainee")) {
    return "person";
  }
  return "company";
}

const s = {
  activeDirectoryType: "agency",
  directorySubTab: "pages",
  selectedOfficeId: null,
  jobsSubTab: "afaq",
  jobsViewMode: "all",
  selectedJobSpec: null,
  accountSubTab: "portfolio",
  adminSubTab: "verify",
  cvTheme: localStorage.getItem("afaq_cv_theme") || "navy",
  activeCvPreviewData: null,
  transferSettings: {
    ...DEFAULT_TRANSFER_SETTINGS,
    facebookUrl: "",
    freeTrialEnabled: true,
    freeTrialDays: 15,
    subPriceAgency: 100,
    subPriceTourism: 100,
    subPriceService: 50,
    featuredPrice7d: 100,
    featuredPrice30d: 250,
    trainerDepositEGP: 100,
    courseCommissionPct: 15,
    hardcopyCertPriceEGP: 300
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
  myCertificates: [],
  adminVerifyReqs: [],
  adminWalletReqs: [],
  adminManpowerReqs: [],
  adminPendingCourses: [],
  adminCourseChangeReqs: [],
  adminHardcopyReqs: [],
  adminReports: [],
  myChats: [],
  chatsUnsub: null,
  activeChatId: null,
  activeChatPeerName: "",
  activeChatMessages: [],
  messagesUnsub: null,
  currentAtsJob: null,
  currentAtsApplicants: [],
  selectedAtsIds: new Set(),
  liveRoom: {
    course: null,
    bookingId: null,
    isHost: false,
    practiceMode: false,
    stream: null,
    unsub: null,
    attendTimer: null,
    attendedSec: 0,
    micMuted: false
  },
  tempPhotoBase64: "",
  tempWalletProofBase64: "",
  tempEntityLogoBase64: "",
  draftExperiences: [],
  draftCertificates: [],
  draftEntityServices: [],
  draftTrainerPageCerts: [],
  editingCourseId: null,
  editingCourseMeta: null,
  verifyCompanyScope: "inside_egypt",
  verifyDocExpiry: "",
  verifyTrainerTitle: "المدرب",
  verifyPlacesTaught: "",
  verifyPlacesTrained: "",
  verifyTrainerBio: "",
  verifyTrainerCerts: [],
  verifyDocs: {
    idCard: { img: "", ocrRaw: "", ocrNum: "", val: "", edited: false },
    cr: { img: "", ocrRaw: "", ocrNum: "", val: "", edited: false },
    tax: { img: "", ocrRaw: "", ocrNum: "", val: "", edited: false },
    license: { img: "", ocrRaw: "", ocrNum: "", val: "", edited: false },
    foreignProof: { img: "", ocrRaw: "", ocrNum: "", val: "", edited: false }
  },
  reportTarget: null,
  featureTarget: null,
  selectedFeatureDays: 7,
  postModalMode: "afaq",
  initialized: false
};

const core = () => window.AfaqCore;
const isSuperAdmin = () => (core()?.state?.user?.email?.toLowerCase() || "") === SUPER_ADMIN_EMAIL;
const isPageOwnerAccount = () => core()?.isPageOwnerRole(core()?.state?.userData?.role);
const isTrainerOrCenter = () => ["trainer", "center"].includes(core()?.state?.userData?.role);

function getTrialDays() {
  if (s.transferSettings.freeTrialEnabled === false) return 0;
  return Math.max(0, Number(s.transferSettings.freeTrialDays ?? 15));
}

function getSubscriptionPrice(role) {
  if (role === "service") return Math.max(0, Number(s.transferSettings.subPriceService ?? 50));
  if (role === "tourism") return Math.max(0, Number(s.transferSettings.subPriceTourism ?? 100));
  if (role === "agency") return Math.max(0, Number(s.transferSettings.subPriceAgency ?? 100));
  return 0;
}

function getFeaturedPlanPrice(days) {
  if (Number(days) >= 30) return Math.max(0, Number(s.transferSettings.featuredPrice30d ?? 250));
  return Math.max(0, Number(s.transferSettings.featuredPrice7d ?? 100));
}

function getTrainerDepositEGP() {
  return Math.max(0, Number(s.transferSettings.trainerDepositEGP ?? 100));
}

function getCourseCommissionPct() {
  return Math.max(0, Number(s.transferSettings.courseCommissionPct ?? 15));
}

function getHardcopyCertPrice() {
  return Math.max(0, Number(s.transferSettings.hardcopyCertPriceEGP ?? 300));
}

function formatCourseProviderLine(c) {
  const isAr = core()?.state?.lang === "ar";
  if (c.providerDisplay) return c.providerDisplay;
  if (c.providerType === "center" && c.providerName) {
    return isAr
      ? `آفاق للتدريب بالتعاون مع ${c.providerName}`
      : `Afaq Training in partnership with ${c.providerName}`;
  }
  if (c.providerType === "trainer" && c.providerName) {
    const prefix = c.trainerTitle ? `${c.trainerTitle} ` : "";
    return isAr ? `آفاق للتدريب | ${prefix}${c.providerName}` : `Afaq Training | ${prefix}${c.providerName}`;
  }
  return c.providerName || (isAr ? "آفاق للتدريب | Afaq" : "Afaq Training");
}

function formatCourseModeLine(c) {
  const isAr = core()?.state?.lang === "ar";
  const loc = core().getLocalizedText(c.trainingLocation);
  if (c.deliveryMode === "offline") {
    return isAr
      ? `📍 أوفلاين (حضوري)${loc ? ` — ${loc}` : ""}`
      : `📍 Offline${loc ? ` — ${loc}` : ""}`;
  }
  return isAr ? "🌐 أونلاين (عن بُعد)" : "🌐 Online";
}

function canPostOfficeAd(targetType = "") {
  if (isSuperAdmin()) return true;
  if (!core()?.state?.userData || core()?.state?.isAccountSuspended) return false;
  const role = core().state.userData.role;
  if (!["agency", "tourism"].includes(role)) return false;
  if (targetType && role !== targetType) return false;
  const sub = core().getSubscriptionInfo(core().state.userData);
  return Boolean(sub?.active);
}

function isEntitySubscribed(office) {
  if (!office) return true;
  if (office.isSeed) return true;
  if (!SUBSCRIPTION_ROLES.includes(office.officeType)) return true;
  const paidEnd = Number(office.subPaidEndsAtMs || 0);
  const trialEnd = Number(office.subTrialEndsAtMs || 0);
  const now = Date.now();
  if (paidEnd > now || trialEnd > now) return true;
  if (office.verified && paidEnd === 0 && trialEnd === 0) return true;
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

// ===== التقييمات وقفل تقييم المدرب لمن تم تأكيد حضوره =====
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
    if (sb.avg !== sa.avg) return sb.avg - sa.avg;
    if (sb.count !== sa.count) return sb.count - sa.count;
    const va = a.verified ? 1 : 0;
    const vb = b.verified ? 1 : 0;
    if (vb !== va) return vb - va;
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
    if (!isEntitySubscribed(item)) return false;
    seen.add(item.id);
    return true;
  });

  const sorted = sortOfficesByRating(combined);
  const prioritized = sorted.filter((x) => getOfficeRatingStats(x.id).count > 0 || x.verified);
  return (prioritized.length ? prioritized : sorted).slice(0, limit);
}

function canUserRateTrainer(office) {
  const user = core()?.state?.user;
  if (!user || !office) return false;
  if (isSuperAdmin()) return true;
  const trainerUid = office.ownerId || office.id;
  const trainerCourseIds = new Set(
    getEffectiveCourses()
      .filter((c) => c.trainerId === trainerUid)
      .map((c) => c.id)
  );
  return s.myWalletRequests.some(
    (w) =>
      w.requestType === "course_booking" &&
      w.status === "approved" &&
      w.attendanceStatus === "attended" &&
      (w.trainerId === trainerUid || trainerCourseIds.has(w.courseId))
  );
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
  if (office.officeType === "trainer" && !canUserRateTrainer(office)) {
    showToast(isAr ? "تقييم المدرب يُفتح فقط بعد حضور الكورس وتأكيد حضورك." : "Only confirmed course attendees can rate this trainer.");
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

async function refundTrainerDepositIfPaid(course, reasonAr = "إلغاء الكورس من طرف آفاق") {
  const amt = Number(course?.depositPaidEGP || 0);
  if (!amt || course?.depositRefunded || !course?.trainerId) return;
  try {
    const uSnap = await getDoc(doc(db, "users", course.trainerId));
    if (uSnap.exists()) {
      const newBal = Number(uSnap.data().balanceEGP || 0) + amt;
      await updateDoc(doc(db, "users", course.trainerId), { balanceEGP: newBal });
    }
    await updateDoc(doc(db, "home_posts", course.id), { depositRefunded: true });
    core().sendNotification({
      userId: course.trainerId,
      type: "deposit_refunded",
      titleAr: `تم رد مبلغ جدية الكورس (${amt} ج.م) لمحفظتك ✓`,
      titleEn: `Course Deposit Refunded (${amt} EGP) ✓`,
      bodyAr: `تم إعادة مبلغ الجدية (${amt} ج.م) لمحفظتك بسبب: ${reasonAr}.`,
      bodyEn: `Your ${amt} EGP deposit was refunded to your wallet.`
    });
  } catch (_) {}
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
  const mode = document.getElementById("inpTrDeliveryMode")?.value || "offline";
  const titleWrap = document.getElementById("trTitlePrefixWrap");
  const titleVal = document.getElementById("inpTrTitlePrefix")?.value || "المدرب";
  const nameVal = (document.getElementById("inpTrProvider")?.value || "").trim() || (type === "center" ? "أكاديمية ..." : "الاسم");
  const lblProv = document.getElementById("lblTrProvider");
  const prevBox = document.getElementById("trCreditPreview");
  const depNote = document.getElementById("trainerCourseNoteBox");
  const locWrap = document.getElementById("trLocationWrap");
  const locInp = document.getElementById("inpTrLocation");
  const brandBox = document.getElementById("trBrandingConditionBox");
  const lblBrandAgree = document.getElementById("lblTrBrandingAgree");

  const isCenter = type === "center";
  const isOffline = mode === "offline";
  const entityWord = isCenter ? "مركز التدريب / الأكاديمية" : "المدرب الحر";

  if (titleWrap) titleWrap.classList.toggle("hidden", isCenter);
  if (lblProv) lblProv.textContent = isCenter ? "اسم الأكاديمية أو مركز التدريب" : "اسم المدرب الكامل";
  if (locWrap) locWrap.classList.toggle("hidden", !isOffline);
  if (locInp) locInp.required = isOffline;

  if (prevBox) {
    prevBox.textContent = isCenter
      ? `سيظهر على الكورس والشهادة: آفاق للتدريب بالشراكة مع ${nameVal} (${isOffline ? "أوفلاين" : "أونلاين"})`
      : `سيظهر على الكورس: آفاق للتدريب | ${titleVal} ${nameVal} (والشهادة تصدر باسم منصة آفاق فقط بدون اسم المدرب)`;
  }

  if (depNote) {
    const dep = getTrainerDepositEGP();
    const comm = getCourseCommissionPct();
    depNote.innerHTML = `🎓 <b>شروط نشر الكورس (${entityWord}):</b><br/>
      • يُخصم مبلغ جدية <b>${dep} ج.م</b> من المحفظة عند الإرسال + عمولة آفاق <b>${comm}%</b> (وصافي المستحقات ينزل في الرصيد المعلّق ويُتاح للسحب بعد انتهاء الكورس).<br/>
      • <b>تسليم البريزنتيشن:</b> يُفضّل قبل المحاضرة بـ <b>3–7 أيام</b> والحد الأقصى الإجباري <b>48 ساعة</b> قبل البدء.<br/>
      • يُرد مبلغ الجدية (100%) تلقائياً إذا رفضت أو ألغت آفاق الكورس، ولا يُرد إذا ألغاه ${entityWord}.`;
  }

  if (brandBox) {
    if (isOffline) {
      brandBox.innerHTML = `<strong>📢 التزام إجباري للكورس الأوفلاين (الحضوري):</strong><br/>
        يلتزم <b>${entityWord}</b> بوضع <b>بنر منصة آفاق الرسمي</b> داخل قاعة التدريب طوال فترة الكورس، وتسليم البريزنتيشن قبل البدء بـ 48 ساعة على الأقل.`;
    } else {
      brandBox.innerHTML = `<strong>📢 التزام إجباري للكورس الأونلاين:</strong><br/>
        يلتزم <b>${entityWord}</b> بوضع <b>لوجو منصة آفاق الرسمي</b> داخل شرائح البريزنتيشن (Slides) طوال جلسات الكورس، ورفعه للمراجعة قبل البدء بـ 48 ساعة على الأقل.`;
    }
  }

  if (lblBrandAgree) {
    lblBrandAgree.textContent = isOffline
      ? `أوافق وأتعهد بوضع بنر منصة آفاق الرسمي في القاعة ورفع البريزنتيشن قبل الموعد بـ 48 ساعة *`
      : `أوافق وأتعهد بوضع لوجو منصة آفاق داخل البريزنتيشن ورفعه للمراجعة قبل الموعد بـ 48 ساعة *`;
  }
}

function updateAdminCourseProviderFields() {
  const pType = document.getElementById("inpHomeProviderType")?.value || "afaq";
  const mode = document.getElementById("inpHomeDeliveryMode")?.value || "online";
  const titleWrap = document.getElementById("homeTrainerTitleWrap");
  const provWrap = document.getElementById("homeProviderNameWrap");
  const lblProv = document.getElementById("lblHomeProviderName");
  const locWrap = document.getElementById("homeLocationWrap");

  if (titleWrap) titleWrap.classList.toggle("hidden", pType !== "trainer");
  if (provWrap) provWrap.classList.toggle("hidden", pType === "afaq");
  if (locWrap) locWrap.classList.toggle("hidden", mode !== "offline");
  if (lblProv) lblProv.textContent = pType === "center" ? "اسم المركز / الأكاديمية (يظهر بالشراكة في الشهادة)" : "اسم المدرب";
}

// ===== نافذة البلاغات المصنّفة لـ 3 فئات منفصلة + التجميد التلقائي للرصيد المعلّق =====
function openReportModal({ targetType, targetId, targetTitle, targetOwnerId = "", targetCollection = "" }) {
  const { state, t, showToast, escapeHtml } = core();
  if (!state.user) {
    showToast(t("loginRequired"));
    document.getElementById("authModal")?.classList.remove("hidden");
    return;
  }

  const category = resolveReportCategory(targetType, targetCollection);
  const cfg = REPORT_REASONS_BY_CATEGORY[category] || REPORT_REASONS_BY_CATEGORY.company;
  const isAr = state.lang === "ar";
  const reasons = isAr ? cfg.ar : cfg.en;

  s.reportTarget = {
    targetType,
    reportCategory: category,
    targetId,
    targetTitle,
    targetOwnerId,
    targetCollection
  };

  const titleEl = document.getElementById("reportModalTitle");
  if (titleEl) titleEl.textContent = isAr ? cfg.titleAr : cfg.titleEn;

  const freezeEl = document.getElementById("reportFreezeNote");
  if (freezeEl) {
    if (category === "course") {
      freezeEl.innerHTML = isAr
        ? "⚠️ الدفع للكورسات يتم عبر <b>منصة آفاق فقط</b>. عند إرسال بلاغ على كورس يتم <b>تجميد الرصيد المعلّق للكورس تلقائياً</b> لحين مراجعة الإدارة للسجلات والفصل في الشكوى."
        : "⚠️ Course payments go strictly through <b>Afaq Platform</b>. Course reports <b>automatically freeze pending course funds</b> during Admin review.";
      freezeEl.classList.remove("hidden");
    } else {
      freezeEl.classList.add("hidden");
    }
  }

  const sel = document.getElementById("inpReportReason");
  if (sel) {
    sel.innerHTML = reasons.map((r) => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`).join("");
  }

  document.getElementById("reportTargetLabel").textContent = targetTitle || "-";
  document.getElementById("inpReportDetails").value = "";
  document.getElementById("reportModal").classList.remove("hidden");
}

async function handleReportSubmit(e) {
  e.preventDefault();
  const { state, showToast, sendNotification } = core();
  if (!s.reportTarget || !state.user) return;
  const btn = document.getElementById("btnSubmitReport");
  btn.disabled = true;
  try {
    const reason = document.getElementById("inpReportReason").value;
    const details = document.getElementById("inpReportDetails").value.trim();
    const isCourseReport = s.reportTarget.reportCategory === "course";

    await addDoc(collection(db, "reports"), {
      reporterId: state.user.uid,
      reporterEmail: state.user.email,
      reporterName: state.userData?.name || state.user.email,
      targetType: s.reportTarget.targetType,
      reportCategory: s.reportTarget.reportCategory || "company",
      autoFreezePendingCourseFunds: isCourseReport,
      targetId: s.reportTarget.targetId,
      targetTitle: s.reportTarget.targetTitle,
      targetOwnerId: s.reportTarget.targetOwnerId || "",
      targetCollection: s.reportTarget.targetCollection || "",
      reason,
      details,
      status: "pending",
      createdAt: serverTimestamp(),
      createdAtMs: Date.now()
    });

    // تجميد الرصيد المعلّق للكورس تلقائياً في Firestore لحين فصل الإدارة
    if (isCourseReport && s.reportTarget.targetCollection === "home_posts" && s.reportTarget.targetId) {
      await toggleCourseFundsFreeze(s.reportTarget.targetId, true, `بلاغ متدرب: ${reason}`);
    }

    sendNotification({
      userId: "ADMIN",
      type: "new_report",
      titleAr: `${isCourseReport ? "🔒 بلاغ كورس (تم تجميد الرصيد المعلّق):" : "🚩 بلاغ جديد:"} ${reason}`,
      titleEn: `🚩 New Report: ${reason}`,
      bodyAr: `بلاغ بخصوص (${s.reportTarget.targetTitle}) من ${state.userData?.name || state.user.email}: ${details.slice(0, 90)}`,
      bodyEn: `Report regarding (${s.reportTarget.targetTitle}).`,
      route: { tab: "account", subTab: "admin", adminTab: "reports" }
    });
    document.getElementById("reportModal").classList.add("hidden");
    s.reportTarget = null;
    showToast(
      isCourseReport
        ? "تم إرسال البلاغ وتجميد الرصيد المعلّق للكورس تلقائياً لحين مراجعة الإدارة 🔒🚩"
        : "تم إرسال البلاغ لإدارة منصة آفاق بنجاح وسيتم مراجعته فوراً 🚩"
    );
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
  }
}

function openFeaturePlanModal(colName, docId, titleText) {
  const { state, t, showToast } = core();
  if (!state.user) {
    showToast(t("loginRequired"));
    document.getElementById("authModal")?.classList.remove("hidden");
    return;
  }
  s.featureTarget = { colName, docId, titleText };
  s.selectedFeatureDays = 7;
  const p7 = getFeaturedPlanPrice(7);
  const p30 = getFeaturedPlanPrice(30);
  const freeAdmin = isSuperAdmin();

  document.getElementById("featureModalPostTitle").textContent = titleText || "";
  document.getElementById("featPlanPrice7").textContent = freeAdmin ? "مجاني للإدارة" : `${p7} ${t("egp")}`;
  document.getElementById("featPlanPrice30").textContent = freeAdmin ? "مجاني للإدارة" : `${p30} ${t("egp")}`;
  document.querySelectorAll(".plan-card-btn[data-fdays]").forEach((b) =>
    b.classList.toggle("selected", Number(b.dataset.fdays) === 7)
  );
  document.getElementById("featurePlanModal").classList.remove("hidden");
}

async function confirmFeatureExistingPost() {
  if (!s.featureTarget) return;
  const { colName, docId, titleText } = s.featureTarget;
  const days = s.selectedFeatureDays || 7;
  const { state, t, showToast, sendNotification } = core();
  const price = getFeaturedPlanPrice(days);
  const bal = Number(state.userData?.balanceEGP || 0);
  const isFree = isSuperAdmin() || price <= 0;

  if (!isFree && bal < price) {
    document.getElementById("featurePlanModal").classList.add("hidden");
    showToast(`رصيد محفظتك غير كافٍ للتمييز (مطلوب ${price} ${t("egp")}). اشحن المحفظة أولاً.`);
    openAccountWithTab("wallet");
    return;
  }

  const btn = document.getElementById("btnConfirmFeaturePlan");
  btn.disabled = true;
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
      titleAr: `تمييز إعلان (${days} يوم) ⭐`,
      titleEn: `Ad Featured (${days}d) ⭐`,
      bodyAr: `${state.userData?.name || state.user.email} ميّز إعلان (${titleText}) لمدة ${days} يوماً (${isFree ? "مجاني" : `${price} ج.م`}).`,
      bodyEn: `${state.userData?.name || state.user.email} featured (${titleText}) for ${days} days.`
    });

    document.getElementById("featurePlanModal").classList.add("hidden");
    s.featureTarget = null;
    showToast(`تم تمييز إعلانك بنجاح لمدة ${days} يوماً وظهر في أعلى القائمة ⭐`);
    core().refreshAccountUI();
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
  }
}

// ===== قاعة المحاضرات الأونلاين + الوضع التجريبي + تسجيل الحضور التلقائي =====
function stopLiveClassroomMedia() {
  if (s.liveRoom.attendTimer) {
    clearInterval(s.liveRoom.attendTimer);
    s.liveRoom.attendTimer = null;
  }
  if (s.liveRoom.unsub) {
    s.liveRoom.unsub();
    s.liveRoom.unsub = null;
  }
  if (s.liveRoom.stream) {
    s.liveRoom.stream.getTracks().forEach((tr) => tr.stop());
    s.liveRoom.stream = null;
  }
  const vid = document.getElementById("liveRoomVideo");
  if (vid) vid.srcObject = null;
}

async function saveTraineeOnlineAttendance() {
  const lr = s.liveRoom;
  if (!lr.bookingId || lr.isHost || lr.attendedSec < 10) return;
  const mins = Math.max(1, Math.round(lr.attendedSec / 60));
  try {
    await updateDoc(doc(db, "wallet_requests", lr.bookingId), {
      onlineAttendanceMins: mins,
      lastAttendedAtMs: Date.now()
    });
  } catch (_) {}
}

function closeLiveClassroomModal() {
  saveTraineeOnlineAttendance();
  stopLiveClassroomMedia();
  s.liveRoom.course = null;
  s.liveRoom.bookingId = null;
  s.liveRoom.practiceMode = false;
  document.getElementById("liveClassroomModal")?.classList.add("hidden");
}

async function openLiveClassroomModal(course, options = {}) {
  const { state, escapeHtml, getLocalizedText, showToast, sendNotification } = core();
  if (!state.user || !course?.id) {
    showToast(core().t("loginRequired"));
    return;
  }
  stopLiveClassroomMedia();

  const adminFlag = isSuperAdmin();
  const isHost = Boolean(options.isHost || adminFlag || course.trainerId === state.user.uid);
  const titleAr = getLocalizedText(course.title, "ar") || getLocalizedText(course.title) || "محاضرة آفاق";

  s.liveRoom = {
    course,
    bookingId: options.bookingId || null,
    isHost,
    practiceMode: false,
    stream: null,
    unsub: null,
    attendTimer: null,
    attendedSec: 0,
    micMuted: false
  };

  document.getElementById("liveClassroomTitle").textContent = `🎥 القاعة الأونلاين — ${titleAr}`;
  const body = document.getElementById("liveClassroomBody");
  body.innerHTML = `<p class="muted-sm">جاري تجهيز قاعة المحاضرة...</p>`;
  document.getElementById("liveClassroomModal").classList.remove("hidden");

  const renderRoomUI = (liveData) => {
    const status = liveData?.liveStatus || "idle";
    const hardMute = Boolean(liveData?.hardMuteLocked);
    const deckUrl = liveData?.presentationUrl || course.presentationUrl || "";
    const inPractice = s.liveRoom.practiceMode && status !== "live";

    const pillHtml = status === "live"
      ? `<span class="live-pill on-air">● بث مباشر الآن (LIVE)</span>`
      : inPractice
        ? `<span class="live-pill practice">🧪 وضع تجريبي (خاص بالمدرب فقط)</span>`
        : status === "ended"
          ? `<span class="live-pill idle">✓ انتهت المحاضرة</span>`
          : `<span class="live-pill idle">⏳ بانتظار بدء المحاضرة من المدرب</span>`;

    const canShowStageControls = isHost || status === "live";

    body.innerHTML = `
      <div class="live-room-shell">
        <div class="live-room-topbar">
          <div>
            <strong style="font-size:13.5px">${escapeHtml(titleAr)}</strong>
            <div style="font-size:11px;color:#cbd5e1">${escapeHtml(formatCourseProviderLine(liveData || course))}</div>
          </div>
          ${pillHtml}
        </div>

        <div class="live-room-stage">
          <div class="live-stage-brand">
            <img src="./logo.jpg" alt="Afaq" />
            <span>Afaq Live</span>
          </div>
          <video id="liveRoomVideo" autoplay playsinline muted class="${s.liveRoom.stream ? "" : "hidden"}"></video>
          <div id="liveStagePlaceholder" class="${s.liveRoom.stream ? "hidden" : ""}" style="padding:20px 10px">
            <div style="font-size:34px;margin-bottom:8px">${status === "live" ? "🎥" : inPractice ? "🧪" : "🎓"}</div>
            <div style="font-weight:800;font-size:15px;margin-bottom:6px">
              ${status === "live"
                ? (isHost ? "المحاضرة مفتوحة ومباشرة الآن للمتدربين" : "أنت متصل الآن داخل قاعة المحاضرة المباشرة")
                : inPractice
                  ? "أنت في الوضع التجريبي — اختبر الكاميرا والميكروفون ومشاركة الشاشة قبل دخول المتدربين"
                  : isHost
                    ? "اضغط «وضع تجريبي» للاختبار، أو «بدء المحاضرة مباشرة» لفتح القاعة للمتدربين"
                    : "القاعة مغلقة حالياً — ستفتح تلقائياً فور بدء المدرب للمحاضرة"}
            </div>
            ${deckUrl ? `<a href="${escapeHtml(deckUrl)}" target="_blank" rel="noopener" class="btn-gold btn-sm" style="display:inline-block;text-decoration:none;margin-top:8px">📑 فتح البريزنتيشن المعتمد للمحاضرة</a>` : ""}
          </div>
        </div>

        <div class="live-room-controls">
          ${isHost ? `
            ${status !== "live" ? `
              <button type="button" id="btnLivePractice" class="live-ctrl-btn ${inPractice ? "active" : ""}">🧪 وضع تجريبي</button>
              <button type="button" id="btnLiveGoOnAir" class="live-ctrl-btn success">🔴 بدء المحاضرة مباشرة</button>
            ` : `
              <button type="button" id="btnLiveEndSession" class="live-ctrl-btn danger">⏹️ إنهاء المحاضرة</button>
            `}
            <button type="button" id="btnLiveToggleCam" class="live-ctrl-btn">📷 كاميرا / صوت</button>
            <button type="button" id="btnLiveShareScreen" class="live-ctrl-btn">🖥️ مشاركة الشاشة</button>
            <button type="button" id="btnLiveHardMute" class="live-ctrl-btn ${hardMute ? "active" : ""}">
              ${hardMute ? "🔒 فك قفل الميوت عن المتدربين" : "🔇 كتم الجميع ومنع فك الميوت"}
            </button>
            ${adminFlag && status === "live" ? `<button type="button" id="btnLiveAdminStop" class="live-ctrl-btn danger">⛔ إيقاف إداري فوري</button>` : ""}
          ` : `
            ${canShowStageControls ? `
              <button type="button" id="btnStudentMic" class="live-ctrl-btn" ${hardMute ? "disabled style='opacity:0.5;cursor:not-allowed'" : ""}>
                ${hardMute ? "🔒 الميكروفون مقفول من المدرب" : (s.liveRoom.micMuted ? "🔇 الميكروفون مكتوم" : "🎙️ الميكروفون متاح")}
              </button>
              <button type="button" id="btnStudentRaiseHand" class="live-ctrl-btn">✋ رفع اليد للسؤال</button>
            ` : ""}
          `}
        </div>

        <div class="live-room-meta">
          ${!isHost && status === "live"
            ? `<div>⏱️ <strong>تسجيل الحضور الأونلاين تلقائياً:</strong> <span id="liveAttendCounter">${Math.floor(s.liveRoom.attendedSec / 60)} دقيقة</span> (يشترط حضور 75% فأكتر لاستحقاق شهادة آفاق).</div>`
            : ""}
          <div>🛡️ <strong>إشراف منصة آفاق:</strong> يحق لإدارة المنصة الدخول للمتابعة وضمان جودة المحاضرة والالتزام بوضع لوجو آفاق.</div>
        </div>
      </div>
    `;

    const vidEl = document.getElementById("liveRoomVideo");
    if (vidEl && s.liveRoom.stream) {
      vidEl.srcObject = s.liveRoom.stream;
      vidEl.play().catch(() => {});
    }

    if (!isHost && status === "live") {
      if (!s.liveRoom.attendTimer) {
        s.liveRoom.attendTimer = setInterval(() => {
          s.liveRoom.attendedSec += 5;
          const cnt = document.getElementById("liveAttendCounter");
          if (cnt) {
            const m = Math.floor(s.liveRoom.attendedSec / 60);
            const sec = s.liveRoom.attendedSec % 60;
            cnt.textContent = `${m} دقيقة و ${sec} ثانية`;
          }
          if (s.liveRoom.attendedSec % 60 === 0) saveTraineeOnlineAttendance();
        }, 5000);
      }
    } else if (s.liveRoom.attendTimer) {
      clearInterval(s.liveRoom.attendTimer);
      s.liveRoom.attendTimer = null;
    }

    document.getElementById("btnLivePractice")?.addEventListener("click", () => {
      s.liveRoom.practiceMode = !s.liveRoom.practiceMode;
      renderRoomUI(liveData);
    });

    document.getElementById("btnLiveGoOnAir")?.addEventListener("click", async () => {
      try {
        await updateDoc(doc(db, "home_posts", course.id), {
          liveStatus: "live",
          liveStartedAtMs: Date.now(),
          hardMuteLocked: true
        });
        s.liveRoom.practiceMode = false;
        showToast("بدأت المحاضرة المباشرة الآن وتم إشعار المتدربين 🔴");
        const snap = await getDocs(query(collection(db, "wallet_requests"), where("courseId", "==", course.id)));
        snap.docs.forEach((d) => {
          const b = d.data();
          if (b.requestType === "course_booking" && b.status === "approved" && b.userId) {
            sendNotification({
              userId: b.userId,
              type: "course_booked",
              titleAr: `🔴 بدأت محاضرة (${titleAr}) الآن!`,
              titleEn: `🔴 Live Session Started: ${titleAr}`,
              bodyAr: "اضغط هنا للدخول إلى القاعة الأونلاين وتسجيل حضورك تلقائياً.",
              bodyEn: "Tap to join the live online classroom now.",
              route: { tab: "requests" }
            });
          }
        });
      } catch (err) { showToast(err.message); }
    });

    document.getElementById("btnLiveEndSession")?.addEventListener("click", async () => {
      const ok = await core().showConfirm({
        title: "إنهاء المحاضرة المباشرة",
        bodyHtml: `هل تريد إنهاء البث المباشر لمحاضرة (<b>${escapeHtml(titleAr)}</b>)؟`
      });
      if (!ok) return;
      try {
        await updateDoc(doc(db, "home_posts", course.id), {
          liveStatus: "ended",
          liveEndedAtMs: Date.now()
        });
        if (s.liveRoom.stream) {
          s.liveRoom.stream.getTracks().forEach((tr) => tr.stop());
          s.liveRoom.stream = null;
        }
        showToast("تم إنهاء المحاضرة المباشرة وحفظ سجلات الحضور ✓");
      } catch (err) { showToast(err.message); }
    });

    document.getElementById("btnLiveAdminStop")?.addEventListener("click", async () => {
      const ok = await core().showConfirm({
        title: "⛔ إيقاف إداري فوري للمحاضرة",
        bodyHtml: "سيتم إيقاف القاعة فوراً وإخطار المدرب."
      });
      if (!ok) return;
      try {
        await updateDoc(doc(db, "home_posts", course.id), {
          liveStatus: "ended",
          stoppedByAdmin: true,
          liveEndedAtMs: Date.now()
        });
        showToast("تم إيقاف المحاضرة بقرار إداري ⛔");
      } catch (err) { showToast(err.message); }
    });

    document.getElementById("btnLiveHardMute")?.addEventListener("click", async () => {
      try {
        await updateDoc(doc(db, "home_posts", course.id), { hardMuteLocked: !hardMute });
        showToast(!hardMute ? "تم كتم الجميع وقفل فك الميوت 🔒" : "تم السماح للمتدربين بفتح الميكروفون 🔓");
      } catch (err) { showToast(err.message); }
    });

    document.getElementById("btnLiveToggleCam")?.addEventListener("click", async () => {
      if (s.liveRoom.stream) {
        s.liveRoom.stream.getTracks().forEach((tr) => tr.stop());
        s.liveRoom.stream = null;
        renderRoomUI(liveData);
        return;
      }
      try {
        s.liveRoom.stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        renderRoomUI(liveData);
      } catch (_) {
        showToast("يرجى السماح للمتصفح بالوصول للكاميرا والميكروفون.");
      }
    });

    document.getElementById("btnLiveShareScreen")?.addEventListener("click", async () => {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        showToast("مشاركة الشاشة مدعومة من الكمبيوتر؛ على الموبايل يمكنك فتح رابط البريزنتيشن مباشرة.");
        return;
      }
      try {
        if (s.liveRoom.stream) s.liveRoom.stream.getTracks().forEach((tr) => tr.stop());
        s.liveRoom.stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
        renderRoomUI(liveData);
      } catch (_) {
        showToast("تم إلغاء مشاركة الشاشة.");
      }
    });

    document.getElementById("btnStudentMic")?.addEventListener("click", () => {
      if (hardMute) return;
      s.liveRoom.micMuted = !s.liveRoom.micMuted;
      renderRoomUI(liveData);
    });

    document.getElementById("btnStudentRaiseHand")?.addEventListener("click", () => {
      showToast("تم إرسال إشارة رفع اليد للمدرب ✋");
    });
  };

  s.liveRoom.unsub = onSnapshot(doc(db, "home_posts", course.id), (snap) => {
    const liveData = snap.exists() ? { id: snap.id, ...snap.data() } : course;
    renderRoomUI(liveData);
  }, () => {
    renderRoomUI(course);
  });
}

// ===== حقن النوافذ (Modals) =====
function injectElements() {
  if (!document.getElementById("printContainer")) {
    const printDiv = document.createElement("div");
    printDiv.id = "printContainer";
    printDiv.className = "print-only-container";
    document.body.appendChild(printDiv);
  }

  if (document.getElementById("reportModal")) return;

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

    <div id="liveClassroomModal" class="modal hidden">
      <div class="modal-box ats-modal-box" style="max-width:780px">
        <div class="modal-header">
          <h3 id="liveClassroomTitle">🎥 القاعة الأونلاين — منصة آفاق</h3>
          <button class="close-modal" id="btnCloseLiveRoom">✕</button>
        </div>
        <div class="ats-modal-body" id="liveClassroomBody"></div>
      </div>
    </div>

    <div id="reportModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header">
          <h3 id="reportModalTitle">🚩 إبلاغ إدارة آفاق عن مخالفة</h3>
          <button class="close-modal" data-close-s3="reportModal">✕</button>
        </div>
        <div class="ats-modal-body">
          <div id="reportFreezeNote" class="expiry-banner warn hidden" style="margin-bottom:10px"></div>
          <div class="note-box" style="margin-top:0;margin-bottom:10px">
            الجهة أو المحتوى المُبلَّغ عنه: <strong id="reportTargetLabel"></strong>
          </div>
          <form id="reportForm">
            <div class="form-group">
              <label class="form-label">سبب البلاغ</label>
              <select id="inpReportReason" class="select-input"></select>
            </div>
            <div class="form-group">
              <label class="form-label">تفاصيل المشكلة (مطلوب)</label>
              <textarea id="inpReportDetails" class="textarea" required placeholder="اكتب ما حدث بالتفصيل لمساعدة الإدارة في التحقق واتخاذ الإجراء..."></textarea>
            </div>
            <button type="submit" id="btnSubmitReport" class="btn-danger full-width">إرسال البلاغ لإدارة منصة آفاق 🚩</button>
          </form>
        </div>
      </div>
    </div>

    <div id="featurePlanModal" class="modal hidden">
      <div class="modal-box confirm-modal-box">
        <div class="modal-header">
          <h3>⭐ تمييز الإعلان في أول القائمة</h3>
          <button class="close-modal" data-close-s3="featurePlanModal">✕</button>
        </div>
        <div class="modal-body">
          <div class="muted-sm" style="margin-bottom:8px">الإعلان: <strong id="featureModalPostTitle" style="color:var(--navy)"></strong></div>
          <div class="plan-cards-grid">
            <button type="button" class="plan-card-btn selected" data-fdays="7">
              <div class="plan-card-days">⭐ لمدة 7 أيام</div>
              <div class="plan-card-price" id="featPlanPrice7">100 ج.م</div>
            </button>
            <button type="button" class="plan-card-btn" data-fdays="30">
              <div class="plan-card-days">👑 لمدة 30 يوم (شهر)</div>
              <div class="plan-card-price" id="featPlanPrice30">250 ج.م</div>
            </button>
          </div>
          <p class="muted-xs" style="margin:10px 0 12px">يظهر إعلانك المميز في أول القائمة وفي شريط الإعلانات المميزة بالصفحة الرئيسية.</p>
          <button type="button" id="btnConfirmFeaturePlan" class="btn-gold full-width">تأكيد التمييز من المحفظة ⭐</button>
        </div>
      </div>
    </div>

    <div id="cvPreviewModal" class="modal hidden">
      <div class="modal-box ats-modal-box" style="max-width:840px">
        <div class="modal-header">
          <h3 id="cvModalTitle">🎨 الـ CV والبورتفوليو الملون (A4)</h3>
          <button class="close-modal" data-close-s3="cvPreviewModal">✕</button>
        </div>
        <div class="ats-modal-body">
          <div id="cvThemeBarWrap" class="cv-theme-bar"></div>
          <div class="cv-preview-scroll-box">
            <div id="cvPreviewContent"></div>
          </div>
          <div class="actions-row" style="margin-top:14px;flex-wrap:wrap;gap:8px">
            <button id="btnPrintSingleCV" class="btn-primary full-width">🖨️ طباعة / حفظ PDF ملون (A4)</button>
            <button id="btnShareSingleCV" class="btn-gold full-width">🔗 مشاركة رابط الـ CV (Share)</button>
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
                <option value="tourism">شركة سياحة وتأشيرات / Tourism & Visas</option>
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
              <label class="form-label">⭐ خيار تمييز الإعلان (اختياري — ويمكنك التمييز لاحقاً من طلباتي)</label>
              <select id="selFeaturePlanOnPost" class="select-input" style="margin-bottom:0"></select>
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
                <option value="advice">نصيحة توظيف وعمل (داخل وخارج مصر) / Career Tip</option>
                <option value="course">كورس وتدريب / Course</option>
                <option value="featured">إعلان مميز / Featured Ad</option>
              </select>
            </div>
            <div class="form-group"><label class="form-label">العنوان / Title</label><input type="text" id="inpHomeTitle" class="input" required /></div>
            <div id="homeCourseExtra" class="hidden">
              <div class="form-group">
                <label class="form-label">مُقدّم الكورس باسم آفاق للتدريب</label>
                <select id="inpHomeProviderType" class="select-input">
                  <option value="afaq">آفاق للتدريب مباشرة</option>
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
                <input type="text" id="inpHomeProvider" class="input" placeholder="مثال: أكاديمية النخبة أو عمر أحمد" />
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">نظام الحضور / Mode</label>
                  <select id="inpHomeDeliveryMode" class="select-input">
                    <option value="offline">أوفلاين / حضوري (في مقر التدريب)</option>
                    <option value="online">أونلاين (عبر الإنترنت)</option>
                  </select>
                </div>
                <div class="form-group"><label class="form-label">المدة / Duration</label><input type="text" id="inpHomeDuration" class="input" placeholder="4 أسابيع / 12 محاضرة" /></div>
              </div>
              <div id="homeLocationWrap" class="form-group">
                <label class="form-label">📍 مكان التدريب (للكورس الأوفلاين)</label>
                <input type="text" id="inpHomeLocation" class="input" placeholder="العنوان أو اسم قاعة/مركز التدريب..." />
              </div>
              <div class="form-row">
                <div class="form-group"><label class="form-label">تاريخ البدء / Start Date</label><input type="date" id="inpHomeStart" class="input" value="2027-01-15" /></div>
                <div class="form-group"><label class="form-label">سعر آفاق (ج.م) / Price</label><input type="number" id="inpHomePrice" class="input" value="500" /></div>
              </div>
              <div class="form-group"><label class="form-label">سعر السوق المقارن (اختياري)</label><input type="number" id="inpHomeMarketPrice" class="input" placeholder="1000" /></div>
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
          <div style="margin-bottom:10px">
            <button type="button" id="btnTrDownloadBrandKit" class="btn-gold btn-sm full-width">📥 تحميل لوجو آفاق للأونلاين وبنر القاعات للأوفلاين</button>
          </div>
          <form id="trainerCourseForm">
            <div class="form-group">
              <label class="form-label">نوع المُقدّم</label>
              <select id="inpTrType" class="select-input">
                <option value="trainer">مدرب حر (الشهادة باسم منصة آفاق فقط)</option>
                <option value="center">مركز تدريب / أكاديمية (بالشراكة مع المركز في الشهادة)</option>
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
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">نظام الكورس</label>
                <select id="inpTrDeliveryMode" class="select-input">
                  <option value="offline">📍 أوفلاين / حضوري</option>
                  <option value="online">🌐 أونلاين (عن بُعد)</option>
                </select>
              </div>
              <div class="form-group"><label class="form-label" id="lblTrDur"></label><input type="text" id="inpTrDur" class="input" placeholder="مثال: 4 أسابيع" required /></div>
            </div>
            <div id="trLocationWrap" class="form-group">
              <label class="form-label">📍 مكان التدريب / العنوان التفصيلي (إلزامي للأوفلاين) *</label>
              <input type="text" id="inpTrLocation" class="input" placeholder="مثال: القاهرة - مدينة نصر - قاعة ..." required />
            </div>
            <div id="trCreditPreview" class="note-box" style="margin-top:-2px;margin-bottom:10px;font-weight:800"></div>
            <div class="form-group"><label class="form-label" id="lblTrTitle"></label><input type="text" id="inpTrTitle" class="input" required /></div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" id="lblTrStart"></label><input type="date" id="inpTrStart" class="input" value="2027-01-25" required /></div>
              <div class="form-group"><label class="form-label" id="lblTrPrice"></label><input type="number" id="inpTrPrice" class="input" min="50" required /></div>
            </div>
            <div class="form-group"><label class="form-label" id="lblTrDetails"></label><textarea id="inpTrDetails" class="textarea" required></textarea></div>
            <div class="doc-capture-box" style="background:#FFFBEB;border-color:#F59E0B">
              <div id="trBrandingConditionBox" style="font-size:12px;color:#78350F;line-height:1.65;margin-bottom:8px"></div>
              <label class="checkbox-row" style="margin-bottom:0;font-weight:800">
                <input type="checkbox" id="chkTrBrandingAgree" required />
                <span id="lblTrBrandingAgree"></span>
              </label>
            </div>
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
          <div id="atsBulkPanel"></div>
          <div id="atsApplicantsList"></div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modals);
  injectCourseModals();

  document.querySelectorAll("[data-close-s3]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.closeS3)?.classList.add("hidden");
    });
  });

  document.getElementById("btnCloseLiveRoom")?.addEventListener("click", closeLiveClassroomModal);
  document.getElementById("btnTrDownloadBrandKit")?.addEventListener("click", () => {
    openBrandAssetsDownloadModal(getCoursesCtx());
  });

  document.querySelectorAll(".plan-card-btn[data-fdays]").forEach((b) => {
    b.addEventListener("click", () => {
      s.selectedFeatureDays = Number(b.dataset.fdays);
      document.querySelectorAll(".plan-card-btn[data-fdays]").forEach((x) =>
        x.classList.toggle("selected", Number(x.dataset.fdays) === s.selectedFeatureDays)
      );
    });
  });

  document.getElementById("btnConfirmFeaturePlan").addEventListener("click", confirmFeatureExistingPost);
  document.getElementById("reportForm").addEventListener("submit", handleReportSubmit);

  document.getElementById("inpHomeType").addEventListener("change", (e) => {
    document.getElementById("homeCourseExtra").classList.toggle("hidden", e.target.value !== "course");
  });
  document.getElementById("inpHomeProviderType").addEventListener("change", updateAdminCourseProviderFields);
  document.getElementById("inpHomeDeliveryMode").addEventListener("change", updateAdminCourseProviderFields);

  document.getElementById("inpTrType").addEventListener("change", updateTrainerCreditPreview);
  document.getElementById("inpTrTitlePrefix").addEventListener("change", updateTrainerCreditPreview);
  document.getElementById("inpTrProvider").addEventListener("input", updateTrainerCreditPreview);
  document.getElementById("inpTrDeliveryMode").addEventListener("change", updateTrainerCreditPreview);

  document.getElementById("postJobForm").addEventListener("submit", handlePostJobSubmit);
  document.getElementById("manpowerForm").addEventListener("submit", handleManpowerSubmit);
  document.getElementById("homePostForm").addEventListener("submit", handleHomePostSubmit);
  document.getElementById("trainerCourseForm").addEventListener("submit", handleTrainerCourseSubmit);
  document.getElementById("btnBulkPrintCVs").addEventListener("click", handleBulkPrintCVs);
  document.getElementById("btnExportExcel").addEventListener("click", handleExportExcel);
}

// ===== الـ CV الملون الاحترافي (4 ثيمات + كود QR + Share + طباعة عمودية A4) =====
function buildCVHtml(portfolio, email = "", afaqCerts = [], lang = core().state.lang, theme = s.cvTheme, ownerUid = "") {
  const { t, escapeHtml, getLocalizedText } = core();
  const isAr = lang === "ar";
  const dir = isAr ? "rtl" : "ltr";

  const nameRaw = getLocalizedText(portfolio.fullName, lang) || (isAr ? "مستخدم آفاق" : "Afaq Member");
  const name = escapeHtml(nameRaw);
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
  const initials = escapeHtml(nameRaw.trim().split(/\s+/).slice(0, 2).map((w) => w[0] || "").join(" "));

  const uidForQr = ownerUid || core()?.state?.user?.uid || "";
  const cvShareUrl = uidForQr
    ? `${window.location.origin}${window.location.pathname}?cv=${encodeURIComponent(uidForQr)}`
    : `${window.location.origin}${window.location.pathname}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=4&data=${encodeURIComponent(cvShareUrl)}`;
  const validTheme = CV_THEMES.some((x) => x.id === theme) ? theme : "navy";

  return `
    <div class="afaq-colored-cv cv-theme-${validTheme}" dir="${dir}">
      <aside class="ccv-side">
        <div>
          <div class="ccv-avatar-wrap">
            ${portfolio.photoBase64
              ? `<img src="${portfolio.photoBase64}" class="ccv-avatar-img" alt="Photo" />`
              : `<div class="ccv-avatar-init">${initials || "A"}</div>`}
            <div style="font-size:12px;color:#e2e8f0;font-weight:700">${escapeHtml(portfolio.experienceYears || 0)} ${escapeHtml(t("yearsExp"))}</div>
          </div>

          <div class="ccv-side-sec">
            <h4>📞 ${isAr ? "بيانات التواصل" : "Contact"}</h4>
            <ul class="ccv-side-list">
              ${city ? `<li>📍 ${city}</li>` : ""}
              ${phone ? `<li>📱 ${phone}</li>` : ""}
              ${finalEmail ? `<li>✉️ ${finalEmail}</li>` : ""}
              <li>🛂 ${escapeHtml(t(passportObj.key))}</li>
            </ul>
          </div>

          ${skillsList.length ? `
            <div class="ccv-side-sec">
              <h4>⚡ ${escapeHtml(t("skillsLabel"))}</h4>
              <div class="ccv-skills-wrap">
                ${skillsList.map((sk) => `<span class="ccv-skill-chip">${escapeHtml(sk)}</span>`).join("")}
              </div>
            </div>
          ` : ""}

          ${education ? `
            <div class="ccv-side-sec">
              <h4>🎓 ${escapeHtml(t("educationLabel"))}</h4>
              <div style="font-size:12px;line-height:1.7;color:#e6eef9">${education}</div>
            </div>
          ` : ""}

          ${languages ? `
            <div class="ccv-side-sec">
              <h4>🌐 ${escapeHtml(t("languagesLabel"))}</h4>
              <div style="font-size:12px;line-height:1.7;color:#e6eef9">${languages}</div>
            </div>
          ` : ""}
        </div>

        <div class="ccv-qr-card">
          <img src="${qrSrc}" alt="CV QR" />
          <small>${isAr ? "امسح لفتح البورتفوليو أونلاين" : "Scan for Online CV"}</small>
          <span style="font-size:9.5px;color:#64748b">Afaq Verified Portfolio</span>
        </div>
      </aside>

      <div class="ccv-main">
        <div class="ccv-header">
          <div>
            <h1>${name}</h1>
            <div class="ccv-role-pill">${title || escapeHtml(specLabel)}</div>
            <div style="font-size:12px;color:#64748b;margin-top:5px;font-weight:700">${escapeHtml(specLabel)}</div>
          </div>
          <div class="ccv-brand-mini">
            <img src="./logo.jpg" alt="Afaq" />
            <span>${isAr ? "منصة آفاق" : "Afaq"}</span>
          </div>
        </div>

        ${bio ? `
          <div class="ccv-block">
            <h3>👤 ${escapeHtml(t("bioLabel"))}</h3>
            <p class="ccv-bio">${bio}</p>
          </div>
        ` : ""}

        ${exps.length ? `
          <div class="ccv-block">
            <h3>💼 ${escapeHtml(t("experiencesHeading"))}</h3>
            ${exps.map((ex) => `
              <div class="ccv-exp-item">
                <strong>${escapeHtml(ex.role)}</strong>
                <span>${escapeHtml(ex.company || "")}${ex.period ? ` • ${escapeHtml(ex.period)}` : ""}</span>
              </div>
            `).join("")}
          </div>
        ` : ""}

        ${verifiedCerts.length ? `
          <div class="ccv-block">
            <h3>🏅 ${isAr ? "شهادات معتمدة من منصة آفاق" : "Accredited Afaq Certificates"}</h3>
            ${verifiedCerts.map((vc) => `
              <div class="ccv-cert-row">
                <div>
                  <strong>${escapeHtml(vc.courseTitleEn || vc.courseTitle || "Afaq Course")}</strong>
                  <div style="font-size:11px;color:#475569">Code: <b>${escapeHtml(vc.code)}</b> • ${escapeHtml(vc.issueDate || "")}</div>
                </div>
                <span style="color:#15803D;font-weight:800">✓ ${isAr ? "موثّقة" : "Verified"}</span>
              </div>
            `).join("")}
          </div>
        ` : ""}

        ${certs.length ? `
          <div class="ccv-block">
            <h3>📜 ${escapeHtml(t("certsHeading"))}</h3>
            ${certs.map((c) => `
              <div class="ccv-exp-item">
                <strong>${escapeHtml(c.title)}</strong>
                <span>${escapeHtml(c.issuer || "")}${c.year ? ` (${escapeHtml(c.year)})` : ""}</span>
              </div>
            `).join("")}
          </div>
        ` : ""}
      </div>
    </div>
  `;
}

function printPortraitCvHtml(html) {
  let pc = document.getElementById("printContainer");
  if (!pc) {
    pc = document.createElement("div");
    pc.id = "printContainer";
    pc.className = "print-only-container";
    document.body.appendChild(pc);
  }
  pc.innerHTML = html;

  const orientStyle = document.createElement("style");
  orientStyle.id = "afaqCvPortraitPage";
  orientStyle.textContent = "@media print { @page { size: A4 portrait; margin: 0; } }";
  document.head.appendChild(orientStyle);
  document.body.classList.add("print-cv-portrait");

  const cleanup = () => {
    document.body.classList.remove("print-cv-portrait");
    document.getElementById("afaqCvPortraitPage")?.remove();
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);
  setTimeout(() => {
    window.print();
    setTimeout(cleanup, 1500);
  }, 200);
}

function openSingleCVPreview(portfolio, email = "", afaqCerts = [], ownerUid = "") {
  const { state, t, showToast, getLocalizedText } = core();
  const isAr = state.lang === "ar";
  const resolvedUid = ownerUid || state.user?.uid || "";
  const merged = mergeUserCertificates(afaqCerts);
  s.activeCvPreviewData = { portfolio, email, afaqCerts: merged, ownerUid: resolvedUid };

  const renderCvInsideModal = () => {
    const html = buildCVHtml(portfolio, email, merged, state.lang, s.cvTheme, resolvedUid);
    document.getElementById("cvPreviewContent").innerHTML = html;

    const bar = document.getElementById("cvThemeBarWrap");
    if (bar) {
      bar.innerHTML = `
        <span style="font-size:12px;font-weight:800;color:var(--navy)">🎨 ${isAr ? "لون الـ CV:" : "CV Theme:"}</span>
        ${CV_THEMES.map((th) => `
          <button type="button" class="cv-swatch-btn ${s.cvTheme === th.id ? "active" : ""}" style="background:${th.color}" data-cvth="${th.id}">
            ${isAr ? th.labelAr : th.labelEn}
          </button>
        `).join("")}
      `;
      bar.querySelectorAll("[data-cvth]").forEach((btn) => {
        btn.addEventListener("click", () => {
          s.cvTheme = btn.dataset.cvth;
          localStorage.setItem("afaq_cv_theme", s.cvTheme);
          renderCvInsideModal();
        });
      });
    }

    const printBtn = document.getElementById("btnPrintSingleCV");
    if (printBtn) {
      printBtn.textContent = isAr ? "🖨️ طباعة / حفظ PDF ملون (A4)" : "🖨️ Print / Save Colored PDF (A4)";
      printBtn.onclick = () => printPortraitCvHtml(html);
    }

    const shareBtn = document.getElementById("btnShareSingleCV");
    if (shareBtn) {
      shareBtn.textContent = isAr ? "🔗 مشاركة رابط الـ CV (Share)" : "🔗 Share CV Link";
      shareBtn.onclick = async () => {
        const shareUrl = resolvedUid
          ? `${window.location.origin}${window.location.pathname}?cv=${encodeURIComponent(resolvedUid)}`
          : window.location.href;
        const personName = getLocalizedText(portfolio.fullName, state.lang) || "Afaq CV";
        if (navigator.share) {
          try {
            await navigator.share({ title: `${personName} — Afaq CV`, url: shareUrl });
            return;
          } catch (_) {}
        }
        try {
          await navigator.clipboard.writeText(shareUrl);
          showToast(isAr ? "تم نسخ رابط الـ CV المباشر للمشاركة ✓" : "CV link copied to clipboard ✓");
        } catch (_) {
          prompt(isAr ? "انسخ رابط الـ CV:" : "Copy CV link:", shareUrl);
        }
      };
    }
  };

  document.getElementById("cvModalTitle").textContent = t("cvTitle");
  renderCvInsideModal();
  document.getElementById("cvPreviewModal").classList.remove("hidden");
}

async function openPublicCVByUid(uid) {
  if (!uid) return;
  try {
    const uSnap = await getDoc(doc(db, "users", uid));
    if (!uSnap.exists() || !uSnap.data()?.portfolio) {
      core().showToast("لم يتم العثور على هذا البورتفوليو.");
      return;
    }
    const u = uSnap.data();
    let certs = Array.isArray(u.afaqCertificates) ? u.afaqCertificates : [];
    if (u.email) {
      try {
        const cSnap = await getDocs(query(collection(db, "certificates"), where("studentEmail", "==", u.email.toLowerCase())));
        const dbCerts = cSnap.docs.map((d) => d.data());
        const seen = new Set();
        certs = [...dbCerts, ...certs].filter((c) => c?.code && !seen.has(c.code) && seen.add(c.code));
      } catch (_) {}
    }
    openSingleCVPreview(u.portfolio, u.email || "", certs, uid);
  } catch (err) {
    core().showToast(err.message);
  }
}

function mergeUserCertificates(extraList = []) {
  const seen = new Set();
  const out = [];
  [...s.myCertificates, ...(Array.isArray(extraList) ? extraList : [])].forEach((c) => {
    if (!c?.code || seen.has(c.code)) return;
    seen.add(c.code);
    out.push(c);
  });
  return out;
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
    s.activeDirectoryType = oType === "center" ? "centers" : oType === "trainer" ? "trainers" : oType;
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
  document.getElementById("inpHomeDeliveryMode").value = "offline";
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

function getCoursesCtx() {
  return {
    core, s, isSuperAdmin,
    getCourseCommissionPct,
    formatCourseProviderLine, formatCourseModeLine,
    getEffectiveCourses, openChatThread,
    openAccountWithTab, openLiveClassroomModal, loadAllData
  };
}

function getHomeCtx() {
  return {
    core, s, isSuperAdmin, isTrainerOrCenter, canPostOfficeAd,
    getEffectiveCourses, getFeaturedItems, getAllOfficesByType,
    getOfficeRatingStats, getOfficeReviews, sortOfficesByRating, getTopRatedEntities,
    isEntitySubscribed, canUserRateTrainer, submitOfficeReview, deleteOfficeReview,
    formatCourseModeLine, openReportModal, openImageLightbox, openLiveClassroomModal,
    formatWhatsAppUrl, SEED_ADVICE, openAccountWithTab, openJobsWithTab,
    openManpowerModal, openHomePostModal, openTrainerCourseModal,
    openCourseBookingModal: (course) => openCourseBookingModalV2(course, getCoursesCtx()),
    openAdminEditCourseModal, handleAdminCancelCourse,
    deleteHomePost, startDirectChat, renderOfficePostsList, openPostJobModal
  };
}

function getAccountAdminCtx() {
  return {
    core, s, isSuperAdmin, isPageOwnerAccount,
    compressImageFile, loadTesseract, extractMainNumber,
    openImageLightbox, openSingleCVPreview, formatDateShort,
    getSubscriptionPrice, getTrialDays, getCourseCommissionPct, getHardcopyCertPrice,
    refundTrainerDepositIfPaid, getReqStatusBadge, formatCourseProviderLine,
    formatCourseModeLine, openAdminEditCourseModal, formatWhatsAppUrl, startDirectChat,
    getEffectiveCourses, mergeUserCertificates, getCoursesCtx,
    openCertificateA4Modal, openHardcopyCertModal, openTrainerAttendanceDashboard,
    openLiveClassroomModal, handleAdminApproveCourseCancel, handleAdminApproveCoursePostpone,
    loadAllData, renderHomeTab, renderAgenciesTab, renderJobsTab
  };
}

function renderHomeTab() { renderHomeTilesView(getHomeCtx()); }
function renderAgenciesTab() { renderTileDirectoryView(getHomeCtx()); }
function renderAccountExtras() { renderAccountExtrasView(getAccountAdminCtx()); }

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
  document.getElementById("inpHomeDeliveryMode").value = course.deliveryMode || "online";
  document.getElementById("inpHomeLocation").value = getLocalizedText(course.trainingLocation);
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
  const commPct = getCourseCommissionPct();
  try {
    if (course.isSeed) {
      await setDoc(doc(db, "home_posts", course.id), {
        type: "course", cancelled: true, approvalStatus: "approved",
        title: course.title, body: course.body, startDate: course.startDate,
        priceEGP: course.priceEGP, duration: course.duration,
        providerType: course.providerType || "afaq",
        providerName: course.providerName || "آفاق للتدريب | Afaq", createdAtMs: course.createdAtMs || Date.now()
      });
    } else {
      await updateDoc(doc(db, "home_posts", course.id), { cancelled: true });
      await refundTrainerDepositIfPaid(course, "إلغاء الكورس من طرف آفاق");
    }

    const snap = await getDocs(query(collection(db, "wallet_requests"), where("courseId", "==", course.id)));
    const titleAr = course.title?.ar || getLocalizedText(course.title, "ar");
    const titleEn = course.title?.en || getLocalizedText(course.title, "en");
    let totalPendingDeduct = 0;
    let trainerIdForDeduct = course.trainerId || "";

    for (const d of snap.docs) {
      const b = d.data();
      if (b.requestType !== "course_booking" || b.status === "cancelled" || b.status === "rejected") continue;
      const amt = Number(b.amountEGP || 0);
      if (b.trainerId) trainerIdForDeduct = b.trainerId;

      if (b.paidFromWallet && b.status === "approved" && amt > 0) {
        const uSnap = await getDoc(doc(db, "users", b.userId));
        if (uSnap.exists()) {
          await updateDoc(doc(db, "users", b.userId), { balanceEGP: Number(uSnap.data().balanceEGP || 0) + amt });
        }
        if (b.payoutStatus === "pending") {
          const pct = Number(b.commissionPct ?? commPct);
          const net = b.trainerNetEGP !== undefined ? Number(b.trainerNetEGP) : Math.max(0, amt - Math.round((amt * pct) / 100));
          totalPendingDeduct += net;
        }
        await updateDoc(doc(db, "wallet_requests", d.id), {
          status: "cancelled",
          payoutStatus: "refunded",
          cancelledByAdmin: true,
          refundedEGP: amt
        });
        sendNotification({
          userId: b.userId, type: "course_cancelled_admin",
          titleAr: "إلغاء كورس ورد المبلغ كاملاً لمحفظتك", titleEn: "Course Cancelled — Full Refund Issued",
          bodyAr: `تم إلغاء كورس (${titleAr}) ونزل المبلغ كاملاً (${amt} ج.م) في محفظتك بالتطبيق.`,
          bodyEn: `Course (${titleEn}) was cancelled. Full refund (${amt} EGP) returned to your wallet.`,
          route: { tab: "account", subTab: "wallet" }
        });
      } else {
        await updateDoc(doc(db, "wallet_requests", d.id), { status: "cancelled", payoutStatus: "refunded", cancelledByAdmin: true });
        sendNotification({
          userId: b.userId, type: "course_cancelled_admin",
          titleAr: "إشعار بإلغاء كورس", titleEn: "Course Cancellation Notice",
          bodyAr: `تم إلغاء كورس (${titleAr}) الذي قمت بتسجيل حجز فيه.`,
          bodyEn: `Course (${titleEn}) that you reserved has been cancelled.`
        });
      }
    }

    if (trainerIdForDeduct && totalPendingDeduct > 0) {
      await deductTrainerPendingBalance(trainerIdForDeduct, totalPendingDeduct);
    }

    showToast(t("courseCancelledRefunded"));
    await loadAllData();
  } catch (err) { showToast(err.message); }
}

async function handleHomePostSubmit(e) {
  e.preventDefault();
  const { state, t, createBilingualText, showToast, sendNotification } = core();
  const btn = document.getElementById("btnSubmitHomePost");
  btn.disabled = true;
  btn.textContent = t("translatingSaving");
  try {
    const type = document.getElementById("inpHomeType").value;
    const deliveryMode = document.getElementById("inpHomeDeliveryMode")?.value || "online";
    const locRaw = deliveryMode === "offline" ? (document.getElementById("inpHomeLocation")?.value || "").trim() : "";

    const [titleBi, bodyBi, durBi, locBi] = await Promise.all([
      createBilingualText(document.getElementById("inpHomeTitle").value),
      createBilingualText(document.getElementById("inpHomeBody").value),
      createBilingualText(document.getElementById("inpHomeDuration").value),
      createBilingualText(locRaw)
    ]);
    const payload = {
      type, title: titleBi, body: bodyBi, cancelled: false, approvalStatus: "approved",
      publishedBy: "آفاق للتدريب | Afaq", createdAt: serverTimestamp(), createdAtMs: Date.now()
    };
    if (type === "course") {
      const pType = document.getElementById("inpHomeProviderType").value || "afaq";
      const rawProv = document.getElementById("inpHomeProvider").value.trim();
      const trTitle = document.getElementById("inpHomeTrainerTitle").value || "المدرب";
      payload.providerType = pType;
      payload.trainerTitle = pType === "trainer" ? trTitle : "";
      payload.providerName = pType === "afaq" ? "آفاق للتدريب | Afaq" : (rawProv || "آفاق للتدريب | Afaq");
      payload.providerDisplay = "";
      payload.deliveryMode = deliveryMode;
      payload.trainingLocation = locBi;
      payload.startDate = document.getElementById("inpHomeStart").value || "2027-01-15";
      payload.priceEGP = Number(document.getElementById("inpHomePrice").value || 0);
      const mp = Number(document.getElementById("inpHomeMarketPrice").value || 0);
      if (mp > 0) payload.marketPriceEGP = mp;
      payload.duration = durBi;
    }

    let savedId = s.editingCourseId;
    if (s.editingCourseId) {
      await setDoc(doc(db, "home_posts", s.editingCourseId), payload, { merge: true });
      if (s.editingCourseMeta?.approveOnSave && s.editingCourseMeta?.trainerId) {
        sendNotification({
          userId: s.editingCourseMeta.trainerId, type: "trainer_course_approved",
          titleAr: "تمت الموافقة على نشر كورسك باسم آفاق للتدريب ✓", titleEn: "Your Course Was Approved ✓",
          bodyAr: `تم اعتماد ونشر كورس (${titleBi.ar}) وإنشاء الشات الجماعي الخاص به — يمكنك رفع البريزنتيشن وإدارة الحضور من «طلباتي».`,
          bodyEn: `Course (${titleBi.en}) is now live under Afaq Training.`
        });
      }
      if (type === "course") {
        await ensureCourseGroupAndJoin(
          { id: savedId, ...payload, trainerId: s.editingCourseMeta?.trainerId || state.user.uid },
          s.editingCourseMeta?.trainerId || state.user.uid,
          payload.providerName,
          true
        );
      }
      s.editingCourseId = null;
      s.editingCourseMeta = null;
    } else {
      const docRef = await addDoc(collection(db, "home_posts"), payload);
      savedId = docRef.id;
      if (type === "course") {
        await ensureCourseGroupAndJoin({ id: savedId, ...payload, trainerId: state.user.uid }, state.user.uid, payload.providerName, true);
      }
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
  document.getElementById("inpTrDeliveryMode").value = "offline";
  document.getElementById("inpTrProvider").value = core().getLocalizedText(state.userData?.companyName) || state.userData?.name || "";
  document.getElementById("chkTrBrandingAgree").checked = false;
  updateTrainerCreditPreview();
  document.getElementById("trainerCourseModal").classList.remove("hidden");
}

async function handleTrainerCourseSubmit(e) {
  e.preventDefault();
  const { state, t, createBilingualText, showToast, sendNotification } = core();
  const providerType = document.getElementById("inpTrType").value || "trainer";
  const deliveryMode = document.getElementById("inpTrDeliveryMode").value || "offline";
  const trainingLocRaw = deliveryMode === "offline" ? (document.getElementById("inpTrLocation").value || "").trim() : "";
  const agreedBranding = document.getElementById("chkTrBrandingAgree")?.checked;

  if (deliveryMode === "offline" && !trainingLocRaw) {
    showToast("يرجى كتابة مكان وعنوان التدريب للكورس الأوفلاين.");
    return;
  }
  if (!agreedBranding) {
    showToast("يرجى الموافقة على شرط اللوجو/البنر وتسليم البريزنتيشن قبل 48 ساعة.");
    return;
  }

  const depositNeeded = !isSuperAdmin() && ["trainer", "center"].includes(providerType) ? getTrainerDepositEGP() : 0;
  const bal = Number(state.userData?.balanceEGP || 0);

  if (depositNeeded > 0 && bal < depositNeeded) {
    showToast(`مطلوب رصيد جدية كورس (${depositNeeded} ${t("egp")}) في محفظتك أولاً (يُرد 100% لو تم الرفض أو الإلغاء من طرف آفاق).`);
    document.getElementById("trainerCourseModal").classList.add("hidden");
    openAccountWithTab("wallet");
    return;
  }

  const btn = document.getElementById("btnSubmitTrainerCourse");
  btn.disabled = true;
  btn.textContent = t("translatingSaving");
  try {
    const trainerTitle = providerType === "trainer" ? (document.getElementById("inpTrTitlePrefix").value || "المدرب") : "";
    const providerName = document.getElementById("inpTrProvider").value.trim();

    if (depositNeeded > 0) {
      const newBal = bal - depositNeeded;
      await updateDoc(doc(db, "users", state.user.uid), { balanceEGP: newBal });
      state.userData.balanceEGP = newBal;
      try {
        await addDoc(collection(db, "wallet_requests"), {
          requestType: "trainer_course_deposit",
          userId: state.user.uid,
          userEmail: state.user.email,
          userName: state.userData?.name || "",
          amountEGP: depositNeeded,
          method: "wallet",
          reference: `COURSE-DEPOSIT (${providerType}): ${document.getElementById("inpTrTitle").value.trim().slice(0, 35)}`,
          status: "approved",
          createdAt: serverTimestamp(),
          createdAtMs: Date.now()
        });
      } catch (_) {}
      core().refreshAccountUI();
    }

    const [titleBi, durBi, bodyBi, locBi] = await Promise.all([
      createBilingualText(document.getElementById("inpTrTitle").value),
      createBilingualText(document.getElementById("inpTrDur").value),
      createBilingualText(document.getElementById("inpTrDetails").value),
      createBilingualText(trainingLocRaw)
    ]);

    const brandingTermText = deliveryMode === "offline"
      ? "تعهّد بوضع بنر منصة آفاق الرسمي في القاعة ورفع البريزنتيشن قبل الموعد بـ 48 ساعة"
      : "تعهّد بوضع لوجو منصة آفاق داخل البريزنتيشن ورفعه للمراجعة قبل الموعد بـ 48 ساعة";

    await addDoc(collection(db, "home_posts"), {
      type: "course",
      approvalStatus: "pending",
      cancelled: false,
      trainerId: state.user.uid,
      trainerEmail: state.user.email,
      providerType,
      trainerTitle,
      providerName,
      providerDisplay: "",
      deliveryMode,
      trainingLocation: locBi,
      brandingTermsAccepted: true,
      brandingTermText,
      depositPaidEGP: depositNeeded,
      depositRefunded: false,
      commissionPct: getCourseCommissionPct(),
      fundsFrozen: false,
      payoutCompleted: false,
      title: titleBi,
      startDate: document.getElementById("inpTrStart").value || "2027-01-25",
      priceEGP: Number(document.getElementById("inpTrPrice").value || 0),
      duration: durBi,
      body: bodyBi,
      createdAt: serverTimestamp(),
      createdAtMs: Date.now()
    });

    const creditPreview = providerType === "center" ? `مركز ${providerName}` : `${trainerTitle} ${providerName}`;
    sendNotification({
      userId: "ADMIN",
      type: "trainer_course_pending",
      titleAr: `كورس ${deliveryMode === "offline" ? "أوفلاين" : "أونلاين"} جديد للمراجعة`,
      titleEn: "New Course Pending Review",
      bodyAr: `(${creditPreview}) أرسل كورس (${titleBi.ar})${depositNeeded ? ` — تم سداد جدية ${depositNeeded} ج.م` : ""}.`,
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
  const isAr = state.lang === "ar";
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
    const titleStr = getLocalizedText(post.title);
    return `
      <div class="job-card" style="${featured ? "border-color:#F59E0B;background:#FFFDF7" : ""}">
        <div class="job-card-head">
          <div>
            ${featured ? `<span class="featured-ribbon" style="margin-bottom:5px">⭐ إعلان مميز</span>` : ""}
            <div class="job-title">${escapeHtml(titleStr)}</div>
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
          ${isMine && !featured ? `<button class="btn-gold btn-sm btn-feat-office" data-id="${post.id}" data-title="${escapeHtml(titleStr)}">⭐ تمييز</button>` : ""}
          ${!isMine ? `<button class="btn-report-sm btn-rep-office-post" data-id="${post.id}" data-title="${escapeHtml(titleStr)}" data-owner="${post.posterId || ""}">🚩 ${isAr ? "إبلاغ" : "Report"}</button>` : ""}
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
    btn.addEventListener("click", () => openFeaturePlanModal("agency_posts", btn.dataset.id, btn.dataset.title))
  );
  container.querySelectorAll(".btn-rep-office-post").forEach((btn) =>
    btn.addEventListener("click", () => openReportModal({
      targetType: "office_post", targetId: btn.dataset.id, targetTitle: btn.dataset.title,
      targetOwnerId: btn.dataset.owner, targetCollection: "agency_posts"
    }))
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
  if (s.jobsSubTab === "companies") s.jobsSubTab = "afaq";
  const prevQ = document.getElementById("jobSearchInput")?.value || "";

  tab.innerHTML = `
    <div class="jobs-toolbar">
      <h2 style="font-size:17px;color:var(--navy)">${t("jobsTitle")}</h2>
      <div class="actions-row" style="margin-top:0">
        ${isSuperAdmin() ? `<button id="btnPostAfaqJob" class="btn-gold btn-sm">${t("postAfaqJobBtn")}</button>` : ""}
        ${canPostOfficeAd("agency") ? `<button id="btnPostAgencyJob" class="btn-gold btn-sm">${t("postOfficeAdBtn")}</button>` : ""}
        <button id="btnPostSeeker" class="btn-primary btn-sm">${t("postSeekerBtn")}</button>
      </div>
    </div>

    <div class="sub-tabs">
      <button class="sub-tab-btn ${s.jobsSubTab === "afaq" ? "active" : ""}" data-jtab="afaq">${t("subTabAfaqJobs")}</button>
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
  document.getElementById("btnPostAgencyJob")?.addEventListener("click", () => openPostJobModal("office", "agency"));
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

  if (s.jobsSubTab === "agency") {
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
      const titleStr = getLocalizedText(job.title);
      return `
        <div class="job-card" style="${featured ? "border-color:#F59E0B;background:#FFFDF7" : ""}">
          <div class="job-card-head">
            <div>
              ${featured ? `<span class="featured-ribbon" style="margin-bottom:5px">⭐ إعلان مميز</span>` : ""}
              <div class="job-title">${escapeHtml(titleStr)}</div>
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
            <button class="btn-report-sm btn-rep-job" data-id="${job.id}" data-title="${escapeHtml(titleStr)}" data-owner="${job.posterId || "ADMIN"}">🚩 ${isAr ? "إبلاغ" : "Report"}</button>
            ${isSuperAdmin() && !job.isSeed && !featured ? `<button class="btn-gold btn-sm btn-feat-job" data-id="${job.id}" data-title="${escapeHtml(titleStr)}">⭐ تمييز</button>` : ""}
            ${isSuperAdmin() && !job.isSeed ? `<button class="btn-danger-outline btn-del-job" data-id="${job.id}">${t("deleteBtn")}</button>` : ""}
          </div>
        </div>
      `;
    }).join("");

    document.getElementById("btnBackToSpecs")?.addEventListener("click", () => { s.selectedJobSpec = null; renderJobsListContent(searchQ); });
    listEl.querySelectorAll(".btn-apply-afaq").forEach((btn) => btn.addEventListener("click", () => handleApply(btn.dataset.id, "afaq", btn)));
    listEl.querySelectorAll(".btn-feat-job").forEach((btn) => btn.addEventListener("click", () => openFeaturePlanModal("jobs", btn.dataset.id, btn.dataset.title)));
    listEl.querySelectorAll(".btn-rep-job").forEach((btn) =>
      btn.addEventListener("click", () => openReportModal({
        targetType: "afaq_job", targetId: btn.dataset.id, targetTitle: btn.dataset.title,
        targetOwnerId: btn.dataset.owner, targetCollection: "jobs"
      }))
    );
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
    const titleStr = getLocalizedText(sk.title);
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
            <div class="job-title">${escapeHtml(titleStr)}</div>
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
          ${!isMine ? `<button class="btn-report-sm btn-rep-seeker" data-id="${sk.id}" data-title="${escapeHtml(titleStr)} (${name})" data-owner="${sk.posterId || ""}">🚩 ${isAr ? "إبلاغ" : "Report"}</button>` : ""}
          ${isMine && !sk.isSeed && !featured ? `<button class="btn-gold btn-sm btn-feat-sk" data-id="${sk.id}" data-title="${escapeHtml(titleStr)}">⭐ تمييز</button>` : ""}
          ${isMine && !sk.isSeed ? `<button class="btn-danger-outline btn-del-seeker" data-id="${sk.id}">${t("deleteBtn")}</button>` : ""}
        </div>
      </div>
    `;
  }).join("");

  document.getElementById("btnBackToSpecs")?.addEventListener("click", () => { s.selectedJobSpec = null; renderJobsListContent(searchQ); });
  listEl.querySelectorAll(".btn-view-sk-cv").forEach((btn) =>
    btn.addEventListener("click", () => {
      const sk = filtered[Number(btn.dataset.idx)];
      if (sk?.portfolio) openSingleCVPreview(sk.portfolio, sk.email || "", sk.afaqCertificates || [], sk.posterId || "");
    })
  );
  listEl.querySelectorAll(".btn-start-chat").forEach((btn) => btn.addEventListener("click", () => startDirectChat(btn.dataset.uid, btn.dataset.name)));
  listEl.querySelectorAll(".btn-feat-sk").forEach((btn) => btn.addEventListener("click", () => openFeaturePlanModal("jobs", btn.dataset.id, btn.dataset.title)));
  listEl.querySelectorAll(".btn-rep-seeker").forEach((btn) =>
    btn.addEventListener("click", () => openReportModal({
      targetType: "seeker_post", targetId: btn.dataset.id, targetTitle: btn.dataset.title,
      targetOwnerId: btn.dataset.owner, targetCollection: "jobs"
    }))
  );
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

  const p7 = getFeaturedPlanPrice(7);
  const p30 = getFeaturedPlanPrice(30);
  const selFeat = document.getElementById("selFeaturePlanOnPost");
  selFeat.innerHTML = `
    <option value="0">نشر عادي (مجاني)</option>
    <option value="7">⭐ تمييز لمدة 7 أيام (${isSuperAdmin() ? "مجاني للإدارة" : `${p7} ${t("egp")} من المحفظة`})</option>
    <option value="30">👑 تمييز لمدة 30 يوم / شهر (${isSuperAdmin() ? "مجاني للإدارة" : `${p30} ${t("egp")} من المحفظة`})</option>
  `;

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
  const { state, t, createBilingualText, showToast, sendNotification } = core();
  const featDays = Number(document.getElementById("selFeaturePlanOnPost")?.value || 0);
  const wantFeature = featDays > 0;
  const fPrice = wantFeature ? getFeaturedPlanPrice(featDays) : 0;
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
      ? { featured: true, featuredUntilMs: Date.now() + featDays * 24 * 60 * 60 * 1000 }
      : { featured: false, featuredUntilMs: 0 };

    if (wantFeature && !isSuperAdmin() && fPrice > 0) {
      const newBal = bal - fPrice;
      await updateDoc(doc(db, "users", state.user.uid), { balanceEGP: newBal });
      state.userData.balanceEGP = newBal;
      try {
        await addDoc(collection(db, "wallet_requests"), {
          requestType: "subscription_payment",
          userId: state.user.uid,
          userEmail: state.user.email,
          userName: state.userData?.name || "",
          amountEGP: fPrice,
          method: "wallet",
          reference: `FEATURE-AD (${featDays}d)`,
          status: "approved",
          createdAt: serverTimestamp(),
          createdAtMs: Date.now()
        });
      } catch (_) {}
      core().refreshAccountUI();
      sendNotification({
        userId: "ADMIN",
        type: "ad_featured",
        titleAr: `إعلان مميز جديد (${featDays} يوم) ⭐`,
        titleEn: `New Featured Ad (${featDays}d) ⭐`,
        bodyAr: `${state.userData?.name || state.user.email} نشر إعلان (${titleBi.ar}) مميزاً بـ ${fPrice} ج.م.`,
        bodyEn: `${state.userData?.name || state.user.email} featured (${titleBi.en}).`
      });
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
        portfolio: pf, afaqCertificates: mergeUserCertificates(state.userData?.afaqCertificates || []),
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
      portfolioSnapshot: pf, afaqCertificates: mergeUserCertificates(state.userData?.afaqCertificates || []),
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

// ===== تبويب طلباتي (مع القاعة الأونلاين + الحضور + الشهادات + تسوية المعلّق عند الإلغاء) =====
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
  const hardcopyReqs = s.myWalletRequests.filter((w) => w.requestType === "cert_hardcopy");
  const walletOps = s.myWalletRequests.filter((w) => !["course_booking", "cert_hardcopy"].includes(w.requestType));
  const manpowerReqs = s.myAgencyRequests.filter((r) => r.requestType === "manpower");
  const verifyReqs = s.myAgencyRequests.filter((r) => r.requestType === "office_verify");
  const myCourses = s.homePosts.filter((c) => c.type === "course" && c.trainerId === state.user.uid);

  if (!myPosts.length && !s.myApplications.length && !bookings.length && !hardcopyReqs.length && !walletOps.length && !manpowerReqs.length && !verifyReqs.length && !myCourses.length) {
    tab.innerHTML = `<div class="card empty-state"><h2>📋 ${t("accTabRequests")}</h2><p style="margin-top:8px">${t("noMyRequestsYet")}</p></div>`;
    return;
  }

  tab.innerHTML = `
    <h2 style="font-size:17px;color:var(--navy);margin-bottom:10px">📋 ${t("accTabRequests")}</h2>

    ${myCourses.length ? `
      <div class="section-card" style="margin-top:0">
        <div class="section-title">🎓 ${t("myTrainerCoursesSection")} (${myCourses.length})</div>
        ${myCourses.map((c) => `
          <div class="applicant-card" style="margin-top:8px">
            <div class="applicant-head">
              <div>
                <div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(c.title))}</div>
                <div class="muted-xs">👨‍🏫 ${escapeHtml(formatCourseProviderLine(c))}</div>
                <div class="muted-xs">${escapeHtml(formatCourseModeLine(c))}</div>
                <div class="muted-xs">${c.priceEGP} ${t("egp")} • 📅 ${escapeHtml(c.startDate || "")}${c.depositPaidEGP ? ` • جدية: ${c.depositPaidEGP} ج.م` : ""}</div>
                ${c.fundsFrozen ? `<div class="muted-xs" style="color:#dc2626;font-weight:800">🔒 الرصيد المعلّق للكورس مجمّد مؤقتاً لمراجعة الإدارة</div>` : ""}
              </div>
              ${c.cancelled ? `<span class="status-badge status-cancelled">ملغي</span>` : getReqStatusBadge(c.approvalStatus || "pending")}
            </div>
            ${c.approvalStatus === "approved" && !c.cancelled ? `
              <div class="actions-row" style="flex-wrap:wrap">
                <button class="btn-primary btn-sm btn-open-crs-dash" data-cid="${c.id}">📋 البريزنتيشن والحضور والشهادات</button>
                ${c.deliveryMode !== "offline" ? `<button class="btn-gold btn-sm btn-open-host-live" data-cid="${c.id}">🎥 القاعة الأونلاين / تجريبي</button>` : ""}
                <button class="btn-outline btn-sm btn-open-host-group" data-cid="${c.id}">💬 الشات الجماعي</button>
              </div>
            ` : ""}
          </div>
        `).join("")}
      </div>
    ` : ""}

    ${bookings.length ? `
      <div class="section-card">
        <div class="section-title">🎓 ${t("myBookingsSection")}</div>
        ${bookings.map((w) => {
          const isPending = w.status === "pending";
          const isApproved = w.status === "approved";
          const isOpen = w.status !== "cancelled" && w.status !== "rejected";
          const allowedCancel = isOpen && canCancelAtLeastOneDayBefore(w.courseStartDate) && w.attendanceStatus !== "attended";
          const fee15 = Math.round(Number(w.amountEGP || 0) * 0.15);
          return `
            <div class="applicant-card" style="margin-top:8px">
              <div class="applicant-head">
                <div>
                  <div style="font-weight:800;color:var(--navy)">${escapeHtml(w.courseTitle)}</div>
                  <div class="muted-xs">${w.amountEGP} ${t("egp")} • ${t("courseStarts")} ${escapeHtml(w.courseStartDate || "-")}</div>
                  ${w.studentNameEn ? `<div class="muted-xs" dir="ltr" style="text-align:start">Cert Name: ${escapeHtml(w.studentNameEn)}</div>` : ""}
                  ${w.onlineAttendanceMins ? `<div class="muted-xs" style="color:#15803D">⏱️ حضور أونلاين مسجّل: ${w.onlineAttendanceMins} دقيقة</div>` : ""}
                </div>
                ${isPending ? `<span class="status-badge status-pending">حجز مبدئي لحين الشحن</span>` : getReqStatusBadge(w.status)}
              </div>
              <div class="actions-row" style="flex-wrap:wrap">
                ${isPending ? `<button class="btn-gold btn-sm btn-pay-pending-booking" data-wid="${w.id}">💳 دفع وتأكيد الحجز الآن (${w.amountEGP} ج.م)</button>` : ""}
                ${isApproved && w.deliveryMode !== "offline" ? `<button class="btn-gold btn-sm btn-open-student-live" data-wid="${w.id}">🎥 دخول القاعة الأونلاين</button>` : ""}
                ${isApproved ? `<button class="btn-primary btn-sm btn-open-student-group" data-wid="${w.id}">💬 دخول الشات الجماعي للكورس</button>` : ""}
                ${w.certificateCode ? `<button class="btn-gold btn-sm btn-open-booking-cert" data-code="${escapeHtml(w.certificateCode)}">🏅 عرض وطباعة الشهادة (A4)</button>` : ""}
                ${isApproved ? `<button class="btn-report-sm btn-rep-booked-crs" data-cid="${w.courseId || ""}" data-title="${escapeHtml(w.courseTitle || "")}" data-owner="${w.trainerId || ""}">🚩 إبلاغ</button>` : ""}
                ${allowedCancel ? `<button class="btn-danger-outline btn-cancel-my-booking" data-wid="${w.id}">${w.paidFromWallet && isApproved ? `${t("cancelBookingFeeBtn")} (${fee15} ${t("egp")})` : t("cancelBookingFreeBtn")}</button>` : ""}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    ` : ""}

    ${hardcopyReqs.length ? `
      <div class="section-card">
        <div class="section-title">📦 طلبات الشهادات الورقية</div>
        ${hardcopyReqs.map((h) => `
          <div class="applicant-card" style="margin-top:8px">
            <div class="applicant-head">
              <div>
                <div style="font-weight:800;color:var(--navy)">🏅 ${escapeHtml(h.courseTitle)} (${escapeHtml(h.certCode)})</div>
                <div class="muted-xs">📍 ${escapeHtml(h.city)} — ${escapeHtml(h.address)} • 📞 ${escapeHtml(h.phone)}</div>
                <div class="muted-xs">💰 ${h.amountEGP} ${t("egp")}</div>
              </div>
              ${h.status === "pending"
                ? `<span class="status-badge status-pending">انتظار تأكيد دفع المبلغ</span>`
                : `<span class="status-badge status-approved">مدفوع — جاري التجهيز للشحن ✓</span>`}
            </div>
            ${h.status === "pending" ? `
              <div class="actions-row">
                <button class="btn-gold btn-sm btn-pay-pending-hc" data-hid="${h.id}">💳 دفع وتأكيد الشهادة الورقية (${h.amountEGP} ج.م)</button>
              </div>
            ` : ""}
          </div>
        `).join("")}
      </div>
    ` : ""}

    ${myPosts.length ? `
      <div class="section-card">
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
                ${!featured ? `<button class="btn-gold btn-sm btn-req-feature" data-col="${p._col}" data-id="${p.id}" data-title="${escapeHtml(getLocalizedText(p.title))}">⭐ تمييز الإعلان (7 أيام / شهر)</button>` : ""}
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

    ${walletOps.length ? `
      <div class="section-card">
        <div class="section-title">${t("myWalletReqsSection")}</div>
        ${walletOps.map((w) => `
          <div class="applicant-card" style="margin-top:8px">
            <div class="applicant-head">
              <div>
                <div style="font-weight:800;color:var(--navy)">${w.requestType === "withdrawal" ? "⬇️ سحب" : w.requestType === "trainer_course_deposit" ? "🎓 جدية كورس" : w.requestType === "subscription_payment" ? "⭐ اشتراك / تمييز" : "⬆️ شحن"}: ${w.amountEGP} ${t("egp")}</div>
                <div class="muted-xs">${escapeHtml(w.method || "")} • ${escapeHtml(w.reference || w.destination || "")}</div>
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
              <div><div style="font-weight:800;color:var(--navy)">${v.isRenewal ? "🔄 تجديد: " : ""}${escapeHtml(v.officeName || t("accTabVerify"))}</div><div class="muted-xs">${v.hasManualEdits ? t("adminEditedBadge") : t("adminNoEditBadge")}</div></div>
              ${getReqStatusBadge(v.status)}
            </div>
          </div>
        `).join("")}
      </div>
    ` : ""}
  `;

  tab.querySelectorAll(".btn-open-crs-dash").forEach((btn) =>
    btn.addEventListener("click", () => {
      const c = myCourses.find((x) => x.id === btn.dataset.cid);
      if (c) openTrainerAttendanceDashboard(c, getCoursesCtx());
    })
  );
  tab.querySelectorAll(".btn-open-host-live").forEach((btn) =>
    btn.addEventListener("click", () => {
      const c = myCourses.find((x) => x.id === btn.dataset.cid);
      if (c) openLiveClassroomModal(c, { isHost: true });
    })
  );
  tab.querySelectorAll(".btn-open-host-group").forEach((btn) =>
    btn.addEventListener("click", async () => {
      const c = myCourses.find((x) => x.id === btn.dataset.cid);
      if (!c) return;
      const chatId = await ensureCourseGroupAndJoin(c, state.user.uid, state.userData?.name || "المدرب", true);
      if (chatId) {
        openChatThread(chatId, `🎓 جروب: ${getLocalizedText(c.title)}`);
        core().openTab("chat");
      }
    })
  );

  tab.querySelectorAll(".btn-pay-pending-booking").forEach((btn) =>
    btn.addEventListener("click", () => {
      const w = bookings.find((x) => x.id === btn.dataset.wid);
      if (w) confirmPendingCourseBooking(w, getCoursesCtx());
    })
  );
  tab.querySelectorAll(".btn-open-student-live").forEach((btn) =>
    btn.addEventListener("click", () => {
      const w = bookings.find((x) => x.id === btn.dataset.wid);
      if (!w) return;
      const crs = getEffectiveCourses().find((c) => c.id === w.courseId) || {
        id: w.courseId, title: { ar: w.courseTitle }, startDate: w.courseStartDate, trainerId: w.trainerId, providerName: w.providerName
      };
      openLiveClassroomModal(crs, { isHost: false, bookingId: w.id });
    })
  );
  tab.querySelectorAll(".btn-open-student-group").forEach((btn) =>
    btn.addEventListener("click", async () => {
      const w = bookings.find((x) => x.id === btn.dataset.wid);
      if (!w) return;
      const crs = getEffectiveCourses().find((c) => c.id === w.courseId) || {
        id: w.courseId, title: { ar: w.courseTitle }, startDate: w.courseStartDate, trainerId: w.trainerId, providerName: w.providerName
      };
      const chatId = await ensureCourseGroupAndJoin(crs, state.user.uid, w.studentNameAr || w.userName, false);
      if (chatId) {
        openChatThread(chatId, `🎓 جروب: ${w.courseTitle}`);
        core().openTab("chat");
      }
    })
  );
  tab.querySelectorAll(".btn-open-booking-cert").forEach((btn) =>
    btn.addEventListener("click", async () => {
      const code = btn.dataset.code;
      let cert = s.myCertificates.find((x) => x.code === code);
      if (!cert) {
        const snap = await getDoc(doc(db, "certificates", code));
        if (snap.exists()) cert = snap.data();
      }
      if (cert) openCertificateA4Modal(cert, getCoursesCtx());
    })
  );
  tab.querySelectorAll(".btn-rep-booked-crs").forEach((btn) =>
    btn.addEventListener("click", () => openReportModal({
      targetType: "course",
      targetId: btn.dataset.cid,
      targetTitle: btn.dataset.title,
      targetOwnerId: btn.dataset.owner,
      targetCollection: "home_posts"
    }))
  );

  tab.querySelectorAll(".btn-pay-pending-hc").forEach((btn) =>
    btn.addEventListener("click", () => {
      const h = hardcopyReqs.find((x) => x.id === btn.dataset.hid);
      if (h) payPendingHardcopyRequest(h, getCoursesCtx());
    })
  );

  tab.querySelectorAll(".btn-req-feature").forEach((btn) =>
    btn.addEventListener("click", () => openFeaturePlanModal(btn.dataset.col, btn.dataset.id, btn.dataset.title))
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
          : `سيتم إلغاء الحجز المبدئي في (${escapeHtml(w.courseTitle)}) بدون أي خصم.`
      });
      if (!ok) return;
      btn.disabled = true;
      try {
        if (isPaid) {
          const newBal = Number(state.userData?.balanceEGP || 0) + refund;
          await updateDoc(doc(db, "users", state.user.uid), { balanceEGP: newBal });
          state.userData.balanceEGP = newBal;

          if (w.payoutStatus === "pending" && w.trainerId) {
            const pct = Number(w.commissionPct ?? getCourseCommissionPct());
            const netToDeduct = w.trainerNetEGP !== undefined
              ? Number(w.trainerNetEGP)
              : Math.max(0, amt - Math.round((amt * pct) / 100));
            await deductTrainerPendingBalance(w.trainerId, netToDeduct);
          }

          await updateDoc(doc(db, "wallet_requests", w.id), {
            status: "cancelled",
            payoutStatus: "refunded",
            cancelledFeeEGP: fee,
            refundedEGP: refund
          });
          showToast(t("bookingCancelledFee"));
        } else {
          await updateDoc(doc(db, "wallet_requests", w.id), { status: "cancelled", payoutStatus: "refunded" });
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

// ===== الدردشة الفردية والشات الجماعي للكورسات =====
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
    if (s.activeChatId) refreshActiveGroupControls();
    else renderChatTab();
  }, () => {});
}

async function sendDirectChatMessageSilently(targetUid, targetName, messageText) {
  const { state } = core();
  if (!state.user || !targetUid || targetUid === state.user.uid || !messageText) return;
  const ids = [state.user.uid, targetUid].sort();
  const chatId = `${ids[0]}__${ids[1]}`;
  const myName = isSuperAdmin() ? "إدارة منصة آفاق" : (state.userData?.name || state.user.email);
  const peerLabel = targetName || "مستخدم آفاق";
  const ref = doc(db, "chats", chatId);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        participants: ids,
        participantNames: { [state.user.uid]: myName, [targetUid]: peerLabel },
        lastMessage: messageText.slice(0, 120),
        updatedAt: serverTimestamp(),
        updatedAtMs: Date.now()
      });
    } else {
      await updateDoc(ref, {
        lastMessage: messageText.slice(0, 120),
        updatedAt: serverTimestamp(),
        updatedAtMs: Date.now()
      });
    }
    await addDoc(collection(db, "chats", chatId, "messages"), {
      senderId: state.user.uid,
      senderName: myName,
      text: messageText,
      createdAt: serverTimestamp(),
      createdAtMs: Date.now()
    });
  } catch (_) {}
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

function refreshActiveGroupControls() {
  const statusWrap = document.getElementById("chatGroupStatusWrap");
  const formEl = document.getElementById("chatSendForm");
  const lockedEl = document.getElementById("chatDisabledNotice");
  if (!statusWrap || !s.activeChatId) return;

  const { state, escapeHtml } = core();
  const chatObj = s.myChats.find((c) => c.id === s.activeChatId);
  if (!chatObj?.isCourseGroup) {
    statusWrap.innerHTML = "";
    formEl?.classList.remove("hidden");
    lockedEl?.classList.add("hidden");
    return;
  }

  const ws = getCourseGroupWriteState(chatObj, state.user?.uid, isSuperAdmin());
  statusWrap.innerHTML = `
    <div class="chat-lock-banner ${ws.isOpenForStudents ? "open" : ""}">${escapeHtml(ws.statusText)}</div>
    ${ws.canControl ? `
      <div class="chat-group-controls">
        <span class="muted-xs" style="font-weight:800;color:var(--navy)">تحكم الشات الجماعي:</span>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          <button type="button" class="${ws.mode === "open" ? "btn-success" : "btn-outline"} btn-sm btn-grp-mode" data-mode="open">🔓 فتح للكل</button>
          <button type="button" class="${ws.mode === "locked" ? "btn-danger-outline" : "btn-outline"} btn-sm btn-grp-mode" data-mode="locked">🔒 قفل للمدرب فقط</button>
          <button type="button" class="${ws.mode === "auto" ? "btn-gold" : "btn-outline"} btn-sm btn-grp-mode" data-mode="auto">⏳ تلقائي (3 أيام)</button>
        </div>
      </div>
    ` : ""}
  `;

  statusWrap.querySelectorAll(".btn-grp-mode").forEach((b) =>
    b.addEventListener("click", () => toggleCourseGroupLock(chatObj, b.dataset.mode, getCoursesCtx()))
  );

  if (ws.canSend) {
    formEl?.classList.remove("hidden");
    lockedEl?.classList.add("hidden");
  } else {
    formEl?.classList.add("hidden");
    if (lockedEl) {
      lockedEl.textContent = "🔒 الكتابة في هذا الجروب مقفولة حالياً للمتدربين — يمكنك قراءة تعليمات المدرب والمركز فقط.";
      lockedEl.classList.remove("hidden");
    }
  }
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
        <div id="chatGroupStatusWrap"></div>
        <div id="chatMessagesArea" class="chat-messages-area"></div>
        <div id="chatDisabledNotice" class="chat-disabled-bar hidden"></div>
        <form id="chatSendForm" class="chat-input-bar">
          <input type="text" id="inpChatMsg" class="input" required autocomplete="off" placeholder="${t("chatInputPlaceholder")}" />
          <button type="submit" class="btn-primary btn-sm">${t("sendBtn")}</button>
        </form>
      </div>
    `;
    refreshActiveGroupControls();
    renderChatMessagesOnly();

    document.getElementById("btnCloseChatThread").addEventListener("click", () => {
      if (typeof s.messagesUnsub === "function") { s.messagesUnsub(); s.messagesUnsub = null; }
      s.activeChatId = null;
      renderChatTab();
    });
    document.getElementById("chatSendForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const chatObj = s.myChats.find((c) => c.id === s.activeChatId);
      if (chatObj?.isCourseGroup) {
        const ws = getCourseGroupWriteState(chatObj, state.user?.uid, isSuperAdmin());
        if (!ws.canSend) {
          core().showToast("الكتابة غير متاحة حالياً في جروب الكورس.");
          return;
        }
      }
      const inp = document.getElementById("inpChatMsg");
      const text = inp.value.trim();
      if (!text || !s.activeChatId) return;
      inp.value = "";
      try {
        const senderLabel = isSuperAdmin() ? "إدارة منصة آفاق" : (state.userData?.name || state.user.email);
        await addDoc(collection(db, "chats", s.activeChatId, "messages"), {
          senderId: state.user.uid, senderName: senderLabel,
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
            if (c.isCourseGroup) {
              const title = `🎓 جروب: ${c.courseTitle || "كورس آفاق"}`;
              return `
                <div class="chat-list-item" data-cid="${c.id}" data-peer="${escapeHtml(title)}">
                  <div>
                    <div class="chat-peer-name">${escapeHtml(title)} <span class="chat-group-badge">جماعي</span></div>
                    <div class="chat-last-msg">${escapeHtml(c.lastMessage || "...")}</div>
                  </div>
                  <span class="muted-xs">${formatDateShort(c.updatedAtMs)}</span>
                </div>
              `;
            }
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

// ===== نظام متابعة المتقدمين (ATS) + الرسائل الجماعية ومواعيد المقابلات =====
async function openAtsModal(job) {
  const { t, getLocalizedText } = core();
  s.currentAtsJob = job;
  s.selectedAtsIds = new Set();
  document.getElementById("atsModalTitle").textContent = `${t("viewApplicants")} — ${getLocalizedText(job.title)}`;
  document.getElementById("btnBulkPrintCVs").textContent = t("bulkPrintCVs");
  document.getElementById("btnExportExcel").textContent = t("exportExcel");
  document.getElementById("atsBulkPanel").innerHTML = "";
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
  const bulkEl = document.getElementById("atsBulkPanel");
  const listEl = document.getElementById("atsApplicantsList");
  const { t, escapeHtml, getLocalizedText, showToast, sendNotification } = core();
  const apps = s.currentAtsApplicants;

  if (!apps.length) {
    if (bulkEl) bulkEl.innerHTML = "";
    listEl.innerHTML = `<p class="muted-sm">${t("noApplicantsYet")}</p>`;
    return;
  }

  const allSelected = apps.length > 0 && apps.every((a) => s.selectedAtsIds.has(a.id));

  if (bulkEl) {
    bulkEl.innerHTML = `
      <div class="ats-bulk-box">
        <h4>📨 إرسال ميعاد مقابلة أو رسالة جماعية للمتقدمين (${s.selectedAtsIds.size} محدد)</h4>
        <label class="ats-bulk-check-row">
          <input type="checkbox" id="chkAtsSelectAll" ${allSelected ? "checked" : ""} />
          <span>تحديد كل المتقدمين (${apps.length})</span>
        </label>
        <div class="form-row" style="margin-bottom:6px">
          <select id="selAtsBulkStatus" class="select-input" style="margin-bottom:0">
            <option value="interview">📅 تحديد ميعاد مقابلة (Interview)</option>
            <option value="hired">✅ قبول مبدئي / تعيين (Hired)</option>
            <option value="rejected">❌ اعتذار (Rejected)</option>
            <option value="keep">💬 رسالة فقط بدون تغيير الحالة</option>
          </select>
          <input type="text" id="inpAtsBulkMsg" class="input" style="margin-bottom:0" placeholder="مثال: موعد المقابلة يوم الأحد 11 ص بمقر الشركة..." />
        </div>
        <button type="button" id="btnSendAtsBulk" class="btn-primary btn-sm full-width">📨 إرسال جماعي للمحددين (إشعار + شات)</button>
      </div>
    `;

    document.getElementById("chkAtsSelectAll")?.addEventListener("change", (e) => {
      if (e.target.checked) apps.forEach((a) => s.selectedAtsIds.add(a.id));
      else s.selectedAtsIds.clear();
      renderAtsApplicants();
    });

    document.getElementById("btnSendAtsBulk")?.addEventListener("click", async () => {
      const targetApps = apps.filter((a) => s.selectedAtsIds.has(a.id));
      const msg = (document.getElementById("inpAtsBulkMsg")?.value || "").trim();
      const statusChoice = document.getElementById("selAtsBulkStatus")?.value || "interview";
      if (!targetApps.length) return showToast("اختر متقدماً واحداً على الأقل أولاً.");
      if (!msg) return showToast("اكتب تفاصيل ميعاد المقابلة أو نص الرسالة الجماعية.");

      const btn = document.getElementById("btnSendAtsBulk");
      btn.disabled = true;
      try {
        for (const app of targetApps) {
          const nextStatus = statusChoice === "keep" ? (app.status || "new") : statusChoice;
          await updateDoc(doc(db, "applications", app.id), {
            status: nextStatus,
            agencyNote: msg
          });
          app.status = nextStatus;
          app.agencyNote = msg;

          const pf = app.portfolioSnapshot || {};
          const applicantName = getLocalizedText(pf.fullName) || app.applicantEmail || "متقدم";
          const jobLabel = app.jobTitle?.ar || getLocalizedText(app.jobTitle) || "";

          sendNotification({
            userId: app.applicantId,
            type: "application_status",
            titleAr: statusChoice === "interview" ? `📅 دعوة مقابلة عمل: ${jobLabel}` : `تحديث على طلب التوظيف: ${jobLabel}`,
            titleEn: `Job Application Update: ${jobLabel}`,
            bodyAr: msg,
            bodyEn: msg,
            route: { tab: "requests" }
          });

          await sendDirectChatMessageSilently(
            app.applicantId,
            applicantName,
            `📌 بخصوص وظيفة (${jobLabel}): ${msg}`
          );
        }
        showToast(`تم إرسال الرسالة الجماعية وتحديث الحالة لـ ${targetApps.length} متقدم بنجاح ✓`);
        s.selectedAtsIds.clear();
        renderAtsApplicants();
      } catch (err) {
        showToast(err.message);
        btn.disabled = false;
      }
    });
  }

  listEl.innerHTML = apps.map((app, idx) => {
    const pf = app.portfolioSnapshot || {};
    const checked = s.selectedAtsIds.has(app.id);
    return `
      <div class="applicant-card">
        <div class="applicant-head">
          <div style="display:flex;align-items:flex-start;gap:8px">
            <input type="checkbox" class="ats-select-app" data-app-id="${app.id}" ${checked ? "checked" : ""} style="margin-top:4px;width:16px;height:16px" />
            <div>
              <div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(pf.fullName))}</div>
              <div class="muted-xs">${escapeHtml(getLocalizedText(pf.jobTitle))} • ${pf.experienceYears || 0} ${t("yearsExp")}</div>
              <div class="muted-xs">📞 ${escapeHtml(pf.phone || "")} • ${escapeHtml(app.applicantEmail || "")}</div>
            </div>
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

  listEl.querySelectorAll(".ats-select-app").forEach((chk) => {
    chk.addEventListener("change", () => {
      if (chk.checked) s.selectedAtsIds.add(chk.dataset.appId);
      else s.selectedAtsIds.delete(chk.dataset.appId);
      renderAtsApplicants();
    });
  });

  listEl.querySelectorAll(".btn-view-app-cv").forEach((btn) =>
    btn.addEventListener("click", () => {
      const app = apps[Number(btn.dataset.idx)];
      if (app?.portfolioSnapshot) openSingleCVPreview(app.portfolioSnapshot, app.applicantEmail, app.afaqCertificates || [], app.applicantId || "");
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
  const html = s.currentAtsApplicants
    .map((app, i) => `<div class="${i < s.currentAtsApplicants.length - 1 ? "cv-page-break" : ""}">${buildCVHtml(app.portfolioSnapshot || {}, app.applicantEmail, app.afaqCertificates || [], core().state.lang, s.cvTheme, app.applicantId || "")}</div>`)
    .join("");
  printPortraitCvHtml(html);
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

// ===== تحميل البيانات =====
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
  s.myCertificates = [];
  s.adminVerifyReqs = [];
  s.adminWalletReqs = [];
  s.adminManpowerReqs = [];
  s.adminPendingCourses = [];
  s.adminCourseChangeReqs = [];
  s.adminHardcopyReqs = [];
  s.adminReports = [];

  if (user) {
    try {
      const [appSnap, walSnap, agReqSnap, certSnap] = await Promise.all([
        getDocs(query(collection(db, "applications"), where("applicantId", "==", user.uid))),
        getDocs(query(collection(db, "wallet_requests"), where("userId", "==", user.uid))),
        getDocs(query(collection(db, "agency_requests"), where("userId", "==", user.uid))),
        getDocs(query(collection(db, "certificates"), where("studentEmail", "==", user.email.toLowerCase())))
      ]);
      s.myApplications = appSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      s.myApplications.forEach((a) => s.appliedJobIds.add(a.jobId));
      s.myWalletRequests = walSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      s.myAgencyRequests = agReqSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      s.myCertificates = certSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    } catch (_) {}

    if (isSuperAdmin()) {
      s.adminPendingCourses = s.homePosts.filter((c) => c.type === "course" && c.approvalStatus === "pending");
      try {
        const [allAgReqs, allWalReqs, allReports] = await Promise.all([
          getDocs(collection(db, "agency_requests")),
          getDocs(collection(db, "wallet_requests")),
          getDocs(collection(db, "reports"))
        ]);
        const agList = allAgReqs.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        s.adminVerifyReqs = agList.filter((x) => x.requestType === "office_verify");
        s.adminManpowerReqs = agList.filter((x) => x.requestType === "manpower");
        s.adminCourseChangeReqs = agList.filter((x) => ["course_postpone_req", "course_cancel_req"].includes(x.requestType));
        const walList = allWalReqs.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        s.adminWalletReqs = walList;
        s.adminHardcopyReqs = walList.filter((x) => x.requestType === "cert_hardcopy");
        s.adminReports = allReports.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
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
  navigateFromNotification,
  openPublicCVByUid,
  openLiveClassroomModal
};
