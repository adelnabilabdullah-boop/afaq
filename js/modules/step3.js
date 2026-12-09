// ===== النواة الرئيسية الموحّدة لـ step3 (v32): بدون بث مباشر + جروبات واتساب للكورسات + شارة اكتمال العدد + معاينة بروفايل المستخدمين للإدارة =====
import { db, SUPER_ADMIN_EMAIL } from "../config/firebase.js?v=32";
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
  SPECIALTY_KEYS,
  DEFAULT_TRANSFER_SETTINGS,
  GLOBAL_PROFESSIONS,
  SEED_COURSES,
  SEED_ADVICE,
  SEED_FEATURED,
  SEED_AGENCIES,
  SEED_COMPANIES,
  SEED_TRAINERS,
  SEED_AGENCY_POSTS,
  SEED_TOURISM_OFFICES,
  SEED_SERVICE_OFFICES,
  SEED_AFAQ_JOBS,
  SEED_SEEKERS
} from "../data/catalog.js?v=32";
import { renderHomeTilesView, renderTileDirectoryView } from "./home-tiles.js?v=32";
import { renderAccountExtrasView } from "./account-admin.js?v=32";
import {
  injectCourseModals,
  openCourseBookingModalV2,
  confirmPendingCourseBooking,
  handleTraineeCancelBooking,
  openTrainerAttendanceDashboard,
  handleAdminApproveCourseCancel,
  handleAdminApproveCoursePostpone,
  openCertificateA4Modal,
  openHardcopyCertModal,
  payPendingHardcopyRequest,
  openBrandAssetsDownloadModal,
  deductTrainerPendingBalance,
  toggleCourseFundsFreeze,
  parseCairoDateTimeMs
} from "./courses-system.js?v=32";
import {
  openSingleCVPreview as openSingleCVPreviewExtra,
  openPublicCVByUid as openPublicCVByUidExtra,
  stopChatListeners,
  startChatsListener,
  startDirectChat as startDirectChatExtra,
  openChatThread as openChatThreadExtra,
  openChatById as openChatByIdExtra,
  openOrCreateManpowerChat as openOrCreateManpowerChatExtra,
  renderChatTab as renderChatTabExtra,
  openAtsModal as openAtsModalExtra,
  handleBulkPrintCVs,
  handleExportExcel
} from "./step3-extra.js?v=32";

const TRAINER_TITLE_OPTIONS = ["المدرب", "المدرب الدكتور", "الدكتور", "المهندس", "الأستاذ", "الخبير"];
const SUBSCRIPTION_ROLES = ["agency", "tourism", "service"];
const THREE_HOURS_MS = 3 * 60 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const JOBS_BATCH_SIZE = 25;

const REPORT_REASONS_BY_CATEGORY = {
  course: {
    titleAr: "🚩 بلاغ على كورس / مدرب / أكاديمية",
    titleEn: "🚩 Report Course / Trainer / Academy",
    ar: [
      "طلب دفع أموال خارج منصة آفاق / تحايل على الدفع",
      "إلغاء أو تأجيل محاضرة بدون إخطار مسبق",
      "المحتوى العلمي مخالف لوصف الكورس المعلن",
      "عدم الالتزام بوضع لوجو آفاق أو البنر في القاعة",
      "سوء معاملة أو إساءة داخل جروب الكورس",
      "سبب آخر (يرجى التوضيح بالتفاصيل)"
    ],
    en: [
      "Requesting off-platform payment outside Afaq",
      "Canceling or delaying class without prior notice",
      "Course content does not match description",
      "Missing Afaq logo or banner",
      "Misconduct in course WhatsApp group",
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
      "إزعاج أو إساءة لفظية في الشات أو جروب الكورس",
      "تخلف متكرر عن مواعيد المقابلات بعد تأكيد الحضور",
      "نشر محتوى غير لائق أو إعلانات مخالفة",
      "سبب آخر (يرجى التوضيح بالتفاصيل)"
    ],
    en: [
      "Falsified CV data or impersonation",
      "Harassment or verbal abuse in chat or course group",
      "Repeated interview no-shows after confirmation",
      "Inappropriate content or violating posts",
      "Other (explain in details)"
    ]
  }
};

function resolveReportCategory(targetType = "", targetCollection = "") {
  const t = String(targetType || "").toLowerCase();
  const c = String(targetCollection || "").toLowerCase();
  if (c === "home_posts" || t.includes("course") || t.includes("trainer") || t.includes("center") || t.includes("academy")) return "course";
  if (t.includes("seeker") || t.includes("person") || t.includes("user") || t.includes("trainee")) return "person";
  return "company";
}

const s = {
  activeDirectoryType: "agency",
  directorySubTab: "pages",
  selectedOfficeId: null,
  jobsSubTab: "afaq",
  jobsViewMode: "all",
  selectedJobSpec: null,
  jobsPageLimit: JOBS_BATCH_SIZE,
  accountSubTab: "portfolio",
  adminSubTab: "verify",
  walletPrefillAmount: 0,
  walletPrefillReason: "",
  cvTheme: localStorage.getItem("afaq_cv_theme") || "navy",
  activeCvPreviewData: null,
  transferSettings: {
    ...DEFAULT_TRANSFER_SETTINGS,
    currencySymbol: "ج.م",
    showDemoCatalog: true,
    paymobEnabled: false,
    paymobApplePayEnabled: true,
    paymobGooglePayEnabled: true,
    paymobWorkerUrl: "",
    paymobPaymentLink: "",
    subscriptionsFreeNow: true,
    officesFreeMode: true,
    facebookUrl: "",
    supportEmail: "",
    freeTrialEnabled: true,
    freeTrialDays: 15,
    subPriceAgency: 0,
    subPriceTourism: 0,
    subPriceService: 0,
    featuredPrice7d: 100,
    featuredPrice30d: 250,
    trainerDepositEGP: 100,
    courseDepositEGP: 100,
    courseCommissionPct: 15,
    hardcopyCertPriceEGP: 300
  },
  homePosts: [],
  agencyPages: [],
  agencyPosts: [],
  jobs: [],
  reviews: [],
  banners: [],
  urgentBanner: { active: false, text: "" },
  myApplications: [],
  appliedJobIds: new Set(),
  myWalletRequests: [],
  myAgencyRequests: [],
  myCertificates: [],
  adminUsers: [],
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
const isSuperAdmin = () => (core()?.state?.user?.email?.toLowerCase() || "") === SUPER_ADMIN_EMAIL.toLowerCase();
const isAdminOrStaff = () => isSuperAdmin() || Boolean(window.AfaqRBAC?.isStaff());
const isPageOwnerAccount = () => core()?.isPageOwnerRole(core()?.state?.userData?.role);
const isTrainerOrCenter = () => ["trainer", "center"].includes(core()?.state?.userData?.role);
const isDemoCatalogEnabled = () => s.transferSettings?.showDemoCatalog !== false;

function isUnverifiedBusiness() {
  const st = core()?.state;
  if (!st?.user || !st?.userData) return false;
  if (isAdminOrStaff()) return false;
  const role = st.userData.role || "seeker";
  if (role === "seeker") return false;
  return !Boolean(st.userData.verified);
}

function requireVerifiedAccount() {
  const st = core()?.state;
  if (!st?.user) return true;
  if (st.isAccountSuspended) {
    core().showToast(st.lang === "ar" ? "⛔ حسابك موقوف حالياً؛ يرجى مراجعة الإدارة أو تجديد المستندات." : "⛔ Your account is suspended.");
    openAccountWithTab("verify");
    return false;
  }
  if (!isUnverifiedBusiness()) return true;
  core().showToast(
    st.lang === "ar"
      ? "🔒 يجب توثيق حسابك برفع الأوراق وموافقة الإدارة أولاً قبل تنفيذ أي إجراء داخل التطبيق."
      : "🔒 Please verify your account by uploading required documents before taking actions."
  );
  openAccountWithTab("verify");
  return false;
}

// ===== العملة + مجانية المكاتب + الأسعار + قفل الـ 3 ساعات بتوقيت القاهرة =====
const getCurrency = () => (s.transferSettings?.currencySymbol || "").trim() || core()?.t("egp") || "ج.م";
const isSubscriptionsFreeNow = () => s.transferSettings?.subscriptionsFreeNow !== false && s.transferSettings?.officesFreeMode !== false;
const getTrialDays = () => (s.transferSettings.freeTrialEnabled === false ? 0 : Math.max(0, Number(s.transferSettings.freeTrialDays ?? 15)));
const getSubscriptionPrice = (role) => {
  if (isSubscriptionsFreeNow()) return 0;
  return role === "service" ? Math.max(0, Number(s.transferSettings.subPriceService ?? 0))
    : role === "tourism" ? Math.max(0, Number(s.transferSettings.subPriceTourism ?? 0))
    : role === "agency" ? Math.max(0, Number(s.transferSettings.subPriceAgency ?? 0)) : 0;
};
const getFeaturedPlanPrice = (days) => Number(days) >= 30
  ? Math.max(0, Number(s.transferSettings.featuredPrice30d ?? s.transferSettings.featuredPrice30EGP ?? 250))
  : Math.max(0, Number(s.transferSettings.featuredPrice7d ?? s.transferSettings.featuredPrice7EGP ?? 100));
const getTrainerDepositEGP = () => Math.max(0, Number(s.transferSettings.courseDepositEGP ?? s.transferSettings.trainerDepositEGP ?? 100));
const getCourseCommissionPct = () => Math.max(0, Number(s.transferSettings.courseCommissionPct ?? 15));
const getHardcopyCertPrice = () => Math.max(0, Number(s.transferSettings.hardcopyCertPriceEGP ?? 300));

function getCourseStartAtMs(course) {
  if (!course) return 0;
  if (Number(course.startAtMs) > 0) return Number(course.startAtMs);
  if (Array.isArray(course.schedule) && course.schedule.length) {
    const first = course.schedule[0];
    if (Number(first?.startAtMs) > 0) return Number(first.startAtMs);
    const ms = parseCairoDateTimeMs(first?.date || course.startDate, first?.timeFrom || course.timeFrom || "20:00");
    if (ms) return ms;
  }
  return parseCairoDateTimeMs(course.startDate || course.courseStartDate, course.timeFrom || course.courseTimeFrom || course.startTime || "20:00");
}

export function getCourseRegistrationStatus(course) {
  if (!course) return { closed: false, started: false, hoursLeft: 999, labelAr: "التسجيل مفتوح", labelEn: "Open" };
  if (course.cancelled) return { closed: true, started: true, hoursLeft: 0, labelAr: "⛔ ملغي", labelEn: "Cancelled" };
  if (course.isFull || course.fullDemo) return { closed: true, started: false, hoursLeft: 0, labelAr: "✅ تم اكتمال العدد", labelEn: "✅ Full Capacity" };
  if (course.completedDemo) return { closed: true, started: true, hoursLeft: 0, labelAr: "✅ تم التنفيذ — انتهى الكورس", labelEn: "✅ Completed" };

  const startMs = getCourseStartAtMs(course);
  if (!startMs) return { closed: false, started: false, hoursLeft: 999, labelAr: "التسجيل مفتوح", labelEn: "Open" };

  const now = Date.now();
  const cutoffMs = startMs - THREE_HOURS_MS;
  const started = now >= startMs;
  const closed = now >= cutoffMs;
  const hoursLeft = Math.max(0, Math.ceil((cutoffMs - now) / (60 * 60 * 1000)));

  if (started) return { closed: true, started: true, hoursLeft: 0, labelAr: "✅ تم التنفيذ — انتهى موعد الاشتراك", labelEn: "✅ Closed — Started" };
  if (closed) return { closed: true, started: false, hoursLeft: 0, labelAr: "✅ تم — أُغلق الاشتراك (قبل البدء بـ 3 ساعات)", labelEn: "✅ Closed (3h cutoff)" };
  return { closed: false, started: false, hoursLeft, labelAr: "🟢 الاشتراك متاح", labelEn: "🟢 Open" };
}

const isCourseRegistrationClosed = (course) => getCourseRegistrationStatus(course).closed;

function formatCourseProviderLine(c) {
  const isAr = core()?.state?.lang === "ar";
  if (c.providerDisplay) return c.providerDisplay;
  if (c.providerType === "center" && c.providerName) return isAr ? `آفاق للتدريب بالشراكة مع ${c.providerName}` : `Afaq Training in partnership with ${c.providerName}`;
  if (c.providerType === "trainer" && c.providerName) {
    const prefix = c.trainerTitle ? `${c.trainerTitle} ` : "";
    return isAr ? `آفاق للتدريب | ${prefix}${c.providerName}` : `Afaq Training | ${prefix}${c.providerName}`;
  }
  return c.providerName || (isAr ? "آفاق للتدريب | Afaq" : "Afaq Training");
}

function formatCourseModeLine(c) {
  const isAr = core()?.state?.lang === "ar";
  const loc = core().getLocalizedText(c.trainingLocation) || c.location || "";
  if (c.deliveryMode === "offline") return isAr ? `📍 أوفلاين (حضوري)${loc ? ` — ${loc}` : ""}` : `📍 Offline${loc ? ` — ${loc}` : ""}`;
  if (c.deliveryMode === "hybrid") return isAr ? `🔄 هجين (أونلاين + حضوري)${loc ? ` — ${loc}` : ""}` : `🔄 Hybrid${loc ? ` — ${loc}` : ""}`;
  return isAr ? "💬 أونلاين (متابعة عبر جروب واتساب الكورس)" : "💬 Online (Course WhatsApp Group)";
}

function canPostOfficeAd(targetType = "") {
  if (isSuperAdmin()) return true;
  if (!core()?.state?.userData || core()?.state?.isAccountSuspended || isUnverifiedBusiness()) return false;
  const role = core().state.userData.role;
  if (!["agency", "tourism"].includes(role)) return false;
  if (targetType && role !== targetType) return false;
  if (isSubscriptionsFreeNow() || getSubscriptionPrice(role) <= 0) return true;
  return Boolean(core().getSubscriptionInfo(core().state.userData)?.active);
}

function isEntitySubscribed(office) {
  if (!office) return false;
  if (office.unregisteredDirectory) return false;
  if (office.isSeed || !SUBSCRIPTION_ROLES.includes(office.officeType)) return true;
  if (isSubscriptionsFreeNow() || getSubscriptionPrice(office.officeType) <= 0) return true;
  const paidEnd = Number(office.subPaidEndsAtMs || 0);
  const trialEnd = Number(office.subTrialEndsAtMs || 0);
  const now = Date.now();
  if (paidEnd > now || trialEnd > now) return true;
  return Boolean(office.verified && paidEnd === 0 && trialEnd === 0);
}

const isFeaturedActive = (item) => Boolean(item?.featured && (!item.featuredUntilMs || Number(item.featuredUntilMs) > Date.now()));
const isPostFull = (item) => Boolean(item?.isFull || item?.fullDemo || item?.isClosed || item?.closedDemo);
const sortWithFeaturedFirst = (list) => [...list].sort((a, b) => {
  const fullDiff = (isPostFull(a) ? 1 : 0) - (isPostFull(b) ? 1 : 0);
  if (fullDiff !== 0) return fullDiff;
  return (isFeaturedActive(b) ? 1 : 0) - (isFeaturedActive(a) ? 1 : 0) || (Number(b.createdAtMs) || 0) - (Number(a.createdAtMs) || 0);
});

function getOfficeReviews(officeId) {
  return s.reviews.filter((r) => r.officeId === officeId).sort((a, b) => (Number(b.createdAtMs) || 0) - (Number(a.createdAtMs) || 0));
}

function getOfficeRatingStats(officeId) {
  const list = s.reviews.filter((r) => r.officeId === officeId);
  if (list.length) return { avg: list.reduce((acc, r) => acc + Number(r.rating || 0), 0) / list.length, count: list.length };
  const seedTr = SEED_TRAINERS.find((x) => x.id === officeId);
  if (seedTr && isDemoCatalogEnabled()) return { avg: Number(seedTr.ratingAvg || 0), count: Number(seedTr.ratingCount || 0) };
  return { avg: 0, count: 0 };
}

function sortOfficesByRating(list) {
  return [...list].sort((a, b) => {
    const sa = getOfficeRatingStats(a.id);
    const sb = getOfficeRatingStats(b.id);
    const avgA = sa.count > 0 ? sa.avg : Number(a.ratingAvg || 0);
    const avgB = sb.count > 0 ? sb.avg : Number(b.ratingAvg || 0);
    if (avgB !== avgA) return avgB - avgA;
    const cntA = sa.count > 0 ? sa.count : Number(a.ratingCount || 0);
    const cntB = sb.count > 0 ? sb.count : Number(b.ratingCount || 0);
    if (cntB !== cntA) return cntB - cntA;
    const diffVer = (b.verified ? 1 : 0) - (a.verified ? 1 : 0);
    if (diffVer !== 0) return diffVer;
    return (Number(b.updatedAtMs || b.createdAtMs) || 0) - (Number(a.updatedAtMs || a.createdAtMs) || 0);
  });
}

function getTopRatedEntities(limit = 12) {
  const seen = new Set();
  const demoTrs = isDemoCatalogEnabled() ? SEED_TRAINERS.slice(0, 10) : [];
  const combined = [...s.agencyPages.filter((p) => Boolean(p.verified) && !p.unregisteredDirectory), ...demoTrs].filter((item) => {
    if (!item?.id || seen.has(item.id) || item.unregisteredDirectory || !isEntitySubscribed(item)) return false;
    seen.add(item.id);
    return true;
  });
  return sortOfficesByRating(combined).slice(0, limit);
}

function canUserRateTrainer(office) {
  const user = core()?.state?.user;
  if (!user || !office) return false;
  if (isSuperAdmin()) return true;
  const trainerUid = office.ownerId || office.id;
  const trainerCourseIds = new Set(getEffectiveCourses().filter((c) => c.trainerId === trainerUid).map((c) => c.id));
  return s.myWalletRequests.some((w) => w.requestType === "course_booking" && w.status === "approved" && w.attendanceStatus === "attended" && (w.trainerId === trainerUid || trainerCourseIds.has(w.courseId)));
}

async function submitOfficeReview(office, rating, comment) {
  const { state, showToast, sendNotification, getLocalizedText } = core();
  const isAr = state.lang === "ar";
  if (!state.user) { showToast(core().t("loginRequired")); document.getElementById("authModal")?.classList.remove("hidden"); return; }
  if (!requireVerifiedAccount()) return;
  if (office.id === state.user.uid || office.ownerId === state.user.uid) return showToast(isAr ? "لا يمكن لصاحب الصفحة تقييم صفحته بنفسه." : "You cannot rate your own page.");
  if (office.officeType === "trainer" && !canUserRateTrainer(office)) return showToast(isAr ? "تقييم المدرب يُفتح فقط بعد حضور الكورس وتأكيد حضورك." : "Only confirmed course attendees can rate this trainer.");

  const stars = Math.min(5, Math.max(1, Number(rating || 5)));
  const reviewerName = state.userData?.name || state.user.email.split("@")[0];
  const officeTitle = getLocalizedText(office.name, "ar") || getLocalizedText(office.name, "en") || "";
  try {
    await setDoc(doc(db, "reviews", `${office.id}_${state.user.uid}`), {
      officeId: office.id, officeType: office.officeType || "agency", officeName: officeTitle,
      userId: state.user.uid, userName: reviewerName, rating: stars,
      comment: String(comment || "").trim().slice(0, 500), createdAt: serverTimestamp(), createdAtMs: Date.now()
    });
    if (office.ownerId && office.ownerId !== state.user.uid) {
      sendNotification({
        userId: office.ownerId, type: "new_review",
        titleAr: `تقييم جديد لصفحتك (${stars} ★)`, titleEn: `New Rating Received (${stars} ★)`,
        bodyAr: `${reviewerName} قيّم (${officeTitle}) بـ ${stars} نجوم${comment ? `: ${comment.slice(0, 80)}` : "."}`,
        bodyEn: `${reviewerName} rated (${officeTitle}) ${stars} stars.`,
        route: { tab: "agencies", officeType: office.officeType || "agency", officeId: office.id }
      });
    }
    showToast(isAr ? "تم حفظ تقييمك بنجاح ⭐" : "Your review was saved ⭐");
    await loadAllData();
  } catch (err) { showToast(err.message); }
}

async function deleteOfficeReview(reviewId) {
  try {
    await deleteDoc(doc(db, "reviews", reviewId));
    core().showToast(core().t("deletedSuccess"));
    await loadAllData();
  } catch (err) { core().showToast(err.message); }
}

async function refundTrainerDepositIfPaid(course, reasonAr = "إلغاء الكورس من طرف آفاق") {
  const amt = Number(course?.depositPaidEGP || 0);
  if (!amt || course?.depositRefunded || course?.depositForfeited || !course?.trainerId) return;
  const cur = getCurrency();
  try {
    const uSnap = await getDoc(doc(db, "users", course.trainerId));
    if (uSnap.exists()) await updateDoc(doc(db, "users", course.trainerId), { balanceEGP: Number(uSnap.data().balanceEGP || 0) + amt });
    await updateDoc(doc(db, "home_posts", course.id), { depositRefunded: true });
    core().sendNotification({
      userId: course.trainerId, type: "deposit_refunded",
      titleAr: `تم رد مبلغ جدية الكورس (${amt} ${cur}) لمحفظتك ✓`, titleEn: `Course Deposit Refunded (${amt}) ✓`,
      bodyAr: `تم إعادة مبلغ الجدية (${amt} ${cur}) لمحفظتك بدون أي تأثير على التقييم بسبب: ${reasonAr}.`, bodyEn: `Your deposit was refunded.`,
      route: { tab: "account", subTab: "wallet" }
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
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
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

function extractMainNumber(text) {
  const arNums = "٠١٢٣٤٥٦٧٨٩";
  const clean = String(text || "").replace(/[٠-٩]/g, (d) => arNums.indexOf(d));
  const matches = clean.match(/\d{4,16}/g);
  return matches ? matches.sort((a, b) => b.length - a.length)[0] || "" : "";
}

function formatWhatsAppUrl(phone, text = "") {
  let clean = String(phone || "").replace(/\D/g, "");
  if (clean.startsWith("01") && clean.length === 11) clean = "2" + clean;
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
}

function canCancelAtLeast24hBefore(courseOrBooking) {
  const startMs = getCourseStartAtMs(courseOrBooking);
  if (!startMs) return true;
  return (startMs - Date.now()) >= TWENTY_FOUR_HOURS_MS;
}

const formatDateShort = (ms) => ms ? new Date(ms).toLocaleDateString(core().state.lang === "ar" ? "ar-EG" : "en-US") : "-";

function openImageLightbox(src) {
  if (!src) return;
  const modal = document.getElementById("imgLightboxModal");
  const img = document.getElementById("imgLightboxTarget");
  if (img && modal) { img.src = src; modal.classList.remove("hidden"); }
}

function mergeUserCertificates(extraList = []) {
  const seen = new Set();
  return [...s.myCertificates, ...(Array.isArray(extraList) ? extraList : [])].filter((c) => c?.code && !seen.has(c.code) && seen.add(c.code));
}

function getReqStatusBadge(status) {
  const map = {
    new: ["status-new", "statusNew"], pending: ["status-pending", "reqStatusPending"],
    interview: ["status-interview", "statusInterview"], hired: ["status-hired", "statusHired"],
    approved: ["status-approved", "reqStatusApproved"], rejected: ["status-rejected", "reqStatusRejected"],
    cancelled: ["status-cancelled", "reqStatusCancelled"]
  };
  const [cls, key] = map[status] || map.pending;
  return `<span class="status-badge ${cls}">${core().t(key)}</span>`;
}

// ===== التحويل الفوري للمحفظة مع تعبئة المبلغ الناقص تلقائياً =====
function openWalletWithPrefill(amount = 0, reason = "") {
  s.walletPrefillAmount = Math.max(0, Math.ceil(Number(amount || 0)));
  s.walletPrefillReason = String(reason || "").trim();
  openAccountWithTab("wallet");
}

// ===== تبديل حالة «تم اكتمال العدد» لأي منشور أو كورس =====
async function togglePostFullStatus(colName, docId, currentFull = false) {
  if (!isAdminOrStaff() && !core()?.state?.user) return;
  const nextVal = !Boolean(currentFull);
  try {
    await updateDoc(doc(db, colName, docId), { isFull: nextVal });
    core().showToast(nextVal ? "✅ تم وضع شارة «تم اكتمال العدد» وإيقاف التقديم على المنشور" : "🟢 تم إعادة فتح التقديم على المنشور");
    await loadAllData();
  } catch (err) {
    core().showToast(err.message);
  }
}

// ===== معاينة بروفايل أي مستخدم أو ناشر للإدارة =====
async function openUserProfileInspectModal(uid, fallbackTitle = "") {
  if (!isAdminOrStaff()) return;
  if (!uid || uid === "ADMIN" || uid === "afaq-admin" || String(uid).startsWith("seed_")) {
    core().showToast(fallbackTitle ? `هذا منشور رسمي: ${fallbackTitle}` : "لا يوجد ملف مستخدم خارجي لهذا المنشور.");
    return;
  }

  let modal = document.getElementById("adminUserProfileModal");
  if (!modal) {
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div id="adminUserProfileModal" class="modal hidden">
        <div class="modal-box ats-modal-box">
          <div class="modal-header">
            <h3 id="adminUserProfileTitle">👤 ملف المستخدم / الناشر</h3>
            <button class="close-modal" data-close-s3="adminUserProfileModal">✕</button>
          </div>
          <div class="ats-modal-body" id="adminUserProfileBody"></div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
    modal = document.getElementById("adminUserProfileModal");
    modal.querySelector("[data-close-s3]")?.addEventListener("click", () => modal.classList.add("hidden"));
  }

  const bodyEl = document.getElementById("adminUserProfileBody");
  const titleEl = document.getElementById("adminUserProfileTitle");
  if (titleEl) titleEl.textContent = `👤 ملف: ${fallbackTitle || uid}`;
  if (bodyEl) bodyEl.innerHTML = `<p class="muted-sm" style="text-align:center;padding:20px">جاري تحميل بيانات الحساب...</p>`;
  modal.classList.remove("hidden");

  try {
    let userObj = s.adminUsers.find((u) => u.id === uid);
    if (!userObj) {
      const uSnap = await getDoc(doc(db, "users", uid));
      if (uSnap.exists()) userObj = { id: uSnap.id, ...uSnap.data() };
    }
    const pageObj = s.agencyPages.find((p) => p.id === uid || p.ownerId === uid);
    const cur = getCurrency();

    if (!userObj && !pageObj) {
      bodyEl.innerHTML = `<div class="empty-state"><p>لم يتم العثور على سجل لهذا الحساب (${escapeHtml(uid)}).</p></div>`;
      return;
    }

    const u = userObj || {};
    const pf = u.portfolio || {};
    const phone = pf.phone || u.phone || pageObj?.phone || "";
    const email = u.email || pageObj?.email || "";
    const roleMap = {
      seeker: "باحث عن عمل / متدرب",
      agency: "مكتب إلحاق عمالة",
      tourism: "شركة سياحة وتأشيرات",
      service: "مكتب خدمات سفر",
      company: "شركة توظيف",
      trainer: "مدرب معتمد",
      center: "مركز تدريب / أكاديمية"
    };

    bodyEl.innerHTML = `
      <div class="section-card" style="margin-top:0">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">
          <div>
            <h4 style="margin:0 0 4px;color:var(--navy)">${escapeHtml(u.name || core().getLocalizedText(pageObj?.name) || fallbackTitle)} ${u.verified || pageObj?.verified ? "✓" : ""}</h4>
            <div class="muted-xs">الدور: <b>${escapeHtml(roleMap[u.role] || u.role || "-")}</b></div>
            ${email ? `<div class="muted-xs" dir="ltr" style="text-align:start">📧 ${escapeHtml(email)}</div>` : ""}
            ${phone ? `<div class="muted-xs" dir="ltr" style="text-align:start">📞 ${escapeHtml(phone)}</div>` : ""}
          </div>
          <div style="text-align:end">
            <span class="status-badge ${u.verified ? "status-approved" : "status-pending"}">${u.verified ? "موثّق ✓" : "غير موثّق"}</span>
            <div class="muted-xs" style="margin-top:6px">الرصيد: <b>${Number(u.balanceEGP || 0)} ${cur}</b></div>
            ${Number(u.pendingBalanceEGP || 0) > 0 ? `<div class="muted-xs" style="color:#B45309">المعلّق: <b>${u.pendingBalanceEGP} ${cur}</b></div>` : ""}
          </div>
        </div>

        ${pf.jobTitle ? `
          <div class="note-box" style="margin-top:10px">
            <div><strong>المسمى الوظيفي:</strong> ${escapeHtml(core().getLocalizedText(pf.jobTitle))}</div>
            ${pf.city ? `<div><strong>المدينة / الدولة:</strong> ${escapeHtml(core().getLocalizedText(pf.city))}</div>` : ""}
            ${pf.experienceYears ? `<div><strong>سنوات الخبرة:</strong> ${escapeHtml(String(pf.experienceYears))}</div>` : ""}
            ${pf.education ? `<div><strong>المؤهل:</strong> ${escapeHtml(core().getLocalizedText(pf.education))}</div>` : ""}
          </div>
        ` : ""}

        <div class="actions-row" style="margin-top:12px;flex-wrap:wrap">
          <button type="button" id="btnInspChatUser" class="btn-primary btn-sm">💬 مراسلة مباشرة</button>
          ${phone ? `<a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(phone, `مرحباً ${u.name || ""} — معك إدارة منصة آفاق`)}">🟢 واتساب</a>` : ""}
          ${pf.jobTitle ? `<button type="button" id="btnInspOpenCv" class="btn-gold btn-sm">🎨 عرض الـ CV الملون</button>` : ""}
          ${pageObj ? `<button type="button" id="btnInspOpenPage" class="btn-outline btn-sm">🏢 فتح صفحة الجهة</button>` : ""}
        </div>
      </div>
    `;

    bodyEl.querySelector("#btnInspChatUser")?.addEventListener("click", () => {
      modal.classList.add("hidden");
      startDirectChat(uid, u.name || fallbackTitle || "مستخدم");
    });
    bodyEl.querySelector("#btnInspOpenCv")?.addEventListener("click", () => {
      modal.classList.add("hidden");
      openSingleCVPreview(pf, email, u.afaqCertificates || [], uid);
    });
    bodyEl.querySelector("#btnInspOpenPage")?.addEventListener("click", () => {
      modal.classList.add("hidden");
      s.activeDirectoryType = pageObj.officeType || "agency";
      s.selectedOfficeId = pageObj.id;
      core().openTab("agencies");
      renderAgenciesTab();
    });
  } catch (err) {
    bodyEl.innerHTML = `<div class="error-msg">${escapeHtml(err.message)}</div>`;
  }
}

function openInquiryChat(topicText = "") {
  const user = core()?.state?.user;
  if (!user) {
    if (window.AfaqUX?.openAiSupport) window.AfaqUX.openAiSupport();
    else { core().showToast(core().t("loginRequired")); document.getElementById("authModal")?.classList.remove("hidden"); }
    return;
  }
  if (window.AfaqStudios?.openSupportChatThread) {
    window.AfaqStudios.openSupportChatThread(user.uid, core().state.userData?.name || "الدعم الفني", false, topicText);
  } else {
    core().openTab("chat");
    renderChatTab();
  }
}

// ===== دوال الربط مع step3-extra.js =====
function getExtraCtx() {
  return {
    core, s, isSuperAdmin, requireVerifiedAccount, formatCourseProviderLine,
    mergeUserCertificates, formatDateShort, getCoursesCtx, getReqStatusBadge
  };
}
const openSingleCVPreview = (portfolio, email = "", afaqCerts = [], ownerUid = "") => openSingleCVPreviewExtra(portfolio, email, afaqCerts, ownerUid, getExtraCtx());
const openPublicCVByUid = (uid) => openPublicCVByUidExtra(uid, getExtraCtx());
const startDirectChat = (targetUid, targetName) => startDirectChatExtra(targetUid, targetName, getExtraCtx());
const openChatThread = (chatId, peerName) => openChatThreadExtra(chatId, peerName, getExtraCtx());
const openChatById = (chatId, peerName = "") => openChatByIdExtra(chatId, peerName, getExtraCtx());
const openOrCreateManpowerChat = (req, autoNavigate = true) => openOrCreateManpowerChatExtra(req, getExtraCtx(), autoNavigate);
const renderChatTab = () => renderChatTabExtra(getExtraCtx());
const openAtsModal = (job) => openAtsModalExtra(job, getExtraCtx());

function updateTrainerCreditPreview() {
  const role = core()?.state?.userData?.role || "trainer";
  const isLockedTrainer = role === "trainer" && !isSuperAdmin();
  const typeSel = document.getElementById("inpTrType");
  const modeSel = document.getElementById("inpTrDeliveryMode");

  if (isLockedTrainer) {
    if (typeSel) { typeSel.value = "trainer"; typeSel.disabled = true; }
    if (modeSel) { modeSel.value = "online"; modeSel.disabled = true; }
  } else {
    if (typeSel) typeSel.disabled = false;
    if (modeSel) modeSel.disabled = false;
  }

  const type = typeSel?.value || "trainer";
  const mode = isLockedTrainer ? "online" : (modeSel?.value || "online");
  const titleVal = document.getElementById("inpTrTitlePrefix")?.value || "المدرب";
  const nameVal = (document.getElementById("inpTrProvider")?.value || "").trim() || (type === "center" ? "أكاديمية ..." : "الاسم");
  const isCenter = type === "center";
  const isOffline = mode === "offline" || mode === "hybrid";
  const entityWord = isCenter ? "مركز التدريب / الأكاديمية" : "المدرب الحر";
  const cur = getCurrency();

  document.getElementById("trTitlePrefixWrap")?.classList.toggle("hidden", isCenter);
  const lblProv = document.getElementById("lblTrProvider");
  if (lblProv) lblProv.textContent = isCenter ? "اسم الأكاديمية أو مركز التدريب" : "اسم المدرب الكامل";
  document.getElementById("trLocationWrap")?.classList.toggle("hidden", !isOffline);
  document.getElementById("trObserverConsentWrap")?.classList.toggle("hidden", !isOffline);
  const locInp = document.getElementById("inpTrLocation");
  if (locInp) locInp.required = isOffline;
  const obsChk = document.getElementById("chkTrObserverAgree");
  if (obsChk) obsChk.required = isOffline;

  const prevBox = document.getElementById("trCreditPreview");
  if (prevBox) {
    prevBox.textContent = isCenter
      ? `سيظهر على الكورس والشهادة: آفاق للتدريب بالشراكة مع ${nameVal} (${mode === "offline" ? "أوفلاين" : mode === "hybrid" ? "هجين" : "أونلاين"})`
      : `سيظهر على الكورس: آفاق للتدريب | ${titleVal} ${nameVal} — أونلاين (متابعة عبر جروب واتساب الكورس + لوجو آفاق الإجباري)`;
  }

  const depNote = document.getElementById("trainerCourseNoteBox");
  if (depNote) {
    depNote.innerHTML = `🎓 <b>شروط نشر الكورس (${entityWord}):</b><br/>
      • يُخصم مبلغ جدية <b>${getTrainerDepositEGP()} ${cur}</b> من المحفظة عند الإرسال + عمولة آفاق <b>${getCourseCommissionPct()}%</b>.<br/>
      • <b>قاعدة الإلغاء:</b> إذا ألغى المدرب/الأكاديمية الكورس في أي وقت ← <b>يُخصم مبلغ الجدية 100% وينزل تقييم إداري (1★)</b>. ولو رفضت الإدارة يُرد 100%.<br/>
      • يُغلق الاشتراك قبل البدء بـ <b>3 ساعات</b> (توقيت القاهرة) وتُضاف أرقام الواتساب المسجلة للمتدربين إلى جروب الكورس.`;
  }

  const brandBox = document.getElementById("trBrandingConditionBox");
  if (brandBox) {
    brandBox.innerHTML = isOffline
      ? `<strong>📢 التزام إجباري للكورس الأوفلاين:</strong> يلتزم <b>${entityWord}</b> بطباعة وتعليق <b>بنر منصة آفاق الرسمي</b> في القاعة، ورفع <b>صور وفيديوهات</b> من المحاضرة لإدارة آفاق، وتأكيد حضور المتدربين قبل اعتماد الشهادات.`
      : `<strong>📢 التزام إجباري للكورس الأونلاين:</strong> يُدمج <b>لوجو منصة آفاق</b> على شرائح البريزنتيشن والـ PDF، وتتم المتابعة مع المتدربين عبر <b>جروب واتساب الكورس</b> بمشاركة إدارة آفاق.`;
  }

  const lblAgree = document.getElementById("lblTrBrandingAgree");
  if (lblAgree) {
    lblAgree.textContent = isOffline
      ? "أتعهد بتعليق بنر منصة آفاق في القاعة ورفع صور وفيديوهات المحاضرة *"
      : "أوافق على وضع لوجو منصة آفاق الإجباري على البرزنتيشن والمتابعة عبر جروب واتساب الكورس *";
  }
}

function updateAdminCourseProviderFields() {
  const pType = document.getElementById("inpHomeProviderType")?.value || "afaq";
  const mode = document.getElementById("inpHomeDeliveryMode")?.value || "online";
  document.getElementById("homeTrainerTitleWrap")?.classList.toggle("hidden", pType !== "trainer");
  document.getElementById("homeProviderNameWrap")?.classList.toggle("hidden", pType === "afaq");
  document.getElementById("homeLocationWrap")?.classList.toggle("hidden", mode === "online");
  const lblProv = document.getElementById("lblHomeProviderName");
  if (lblProv) lblProv.textContent = pType === "center" ? "اسم المركز / الأكاديمية (يظهر بالشراكة في الشهادة)" : "اسم المدرب";
}

function openReportModal({ targetType, targetId, targetTitle, targetOwnerId = "", targetCollection = "" }) {
  const { state, t, showToast, escapeHtml } = core();
  if (!state.user) { showToast(t("loginRequired")); document.getElementById("authModal")?.classList.remove("hidden"); return; }
  const category = resolveReportCategory(targetType, targetCollection);
  const cfg = REPORT_REASONS_BY_CATEGORY[category] || REPORT_REASONS_BY_CATEGORY.company;
  const isAr = state.lang === "ar";
  s.reportTarget = { targetType, reportCategory: category, targetId, targetTitle, targetOwnerId, targetCollection };

  const titleEl = document.getElementById("reportModalTitle");
  if (titleEl) titleEl.textContent = isAr ? cfg.titleAr : cfg.titleEn;
  const freezeEl = document.getElementById("reportFreezeNote");
  if (freezeEl) {
    if (category === "course") {
      freezeEl.innerHTML = isAr
        ? "⚠️ الدفع للكورسات يتم عبر <b>منصة آفاق فقط</b>. عند إرسال بلاغ على كورس يتم <b>تجميد الرصيد المعلّق للكورس تلقائياً</b> لحين مراجعة الإدارة."
        : "⚠️ Course reports <b>automatically freeze pending course funds</b> during Admin review.";
      freezeEl.classList.remove("hidden");
    } else freezeEl.classList.add("hidden");
  }
  const sel = document.getElementById("inpReportReason");
  if (sel) sel.innerHTML = (isAr ? cfg.ar : cfg.en).map((r) => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`).join("");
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
      reporterId: state.user.uid, reporterEmail: state.user.email, reporterName: state.userData?.name || state.user.email,
      targetType: s.reportTarget.targetType, reportCategory: s.reportTarget.reportCategory || "company",
      autoFreezePendingCourseFunds: isCourseReport, targetId: s.reportTarget.targetId,
      targetTitle: s.reportTarget.targetTitle, targetOwnerId: s.reportTarget.targetOwnerId || "",
      targetCollection: s.reportTarget.targetCollection || "", reason, details,
      status: "pending", createdAt: serverTimestamp(), createdAtMs: Date.now()
    });
    if (isCourseReport && s.reportTarget.targetCollection === "home_posts" && s.reportTarget.targetId) {
      await toggleCourseFundsFreeze(s.reportTarget.targetId, true, `بلاغ متدرب: ${reason}`);
    }
    sendNotification({
      userId: "ADMIN", type: "new_report",
      titleAr: `${isCourseReport ? "🔒 بلاغ كورس (تم تجميد الرصيد):" : "🚩 بلاغ جديد:"} ${reason}`,
      titleEn: `🚩 New Report: ${reason}`,
      bodyAr: `بلاغ بخصوص (${s.reportTarget.targetTitle}) من ${state.userData?.name || state.user.email}: ${details.slice(0, 90)}`,
      bodyEn: `Report regarding (${s.reportTarget.targetTitle}).`,
      route: { tab: "account", subTab: "admin", adminTab: "reports" }
    });
    document.getElementById("reportModal").classList.add("hidden");
    s.reportTarget = null;
    showToast(isCourseReport ? "تم إرسال البلاغ وتجميد الرصيد المعلّق للكورس لحين مراجعة الإدارة 🔒🚩" : "تم إرسال البلاغ لإدارة منصة آفاق بنجاح 🚩");
    await loadAllData();
  } catch (err) { showToast(err.message); } finally { btn.disabled = false; }
}

function openFeaturePlanModal(colName, docId, titleText) {
  const { state, t, showToast } = core();
  if (!state.user) { showToast(t("loginRequired")); document.getElementById("authModal")?.classList.remove("hidden"); return; }
  if (!requireVerifiedAccount()) return;
  const cur = getCurrency();
  s.featureTarget = { colName, docId, titleText };
  s.selectedFeatureDays = 7;
  const freeAdmin = isSuperAdmin();
  document.getElementById("featureModalPostTitle").textContent = titleText || "";
  document.getElementById("featPlanPrice7").textContent = freeAdmin ? "مجاني للإدارة" : `${getFeaturedPlanPrice(7)} ${cur}`;
  document.getElementById("featPlanPrice30").textContent = freeAdmin ? "مجاني للإدارة" : `${getFeaturedPlanPrice(30)} ${cur}`;
  document.querySelectorAll(".plan-card-btn[data-fdays]").forEach((b) => b.classList.toggle("selected", Number(b.dataset.fdays) === 7));
  document.getElementById("featurePlanModal").classList.remove("hidden");
}

async function confirmFeatureExistingPost() {
  if (!s.featureTarget) return;
  const { colName, docId, titleText } = s.featureTarget;
  const days = s.selectedFeatureDays || 7;
  const { state, showToast, sendNotification } = core();
  const cur = getCurrency();
  const price = getFeaturedPlanPrice(days);
  const isFree = isSuperAdmin() || price <= 0;

  const btn = document.getElementById("btnConfirmFeaturePlan");
  btn.disabled = true;
  try {
    const uRef = doc(db, "users", state.user.uid);
    const uSnap = await getDoc(uRef);
    const liveBal = Number(uSnap.exists() ? (uSnap.data()?.balanceEGP || 0) : (state.userData?.balanceEGP || 0));

    if (!isFree && liveBal < price) {
      const deficit = Math.max(1, price - liveBal);
      document.getElementById("featurePlanModal").classList.add("hidden");
      showToast(`رصيد محفظتك (${liveBal} ${cur}) غير كافٍ للتمييز (${price} ${cur}) — جاري تحويلك لشحن ${deficit} ${cur} 💳`);
      openWalletWithPrefill(deficit, `تمييز إعلان (${days} يوم): ${titleText}`);
      return;
    }

    const untilMs = Date.now() + days * 24 * 60 * 60 * 1000;
    if (!isFree) {
      const newBal = liveBal - price;
      await updateDoc(uRef, { balanceEGP: newBal });
      state.userData.balanceEGP = newBal;
      try {
        await addDoc(collection(db, "wallet_requests"), {
          requestType: "subscription_payment", userId: state.user.uid, userEmail: state.user.email,
          userName: state.userData?.name || "", amountEGP: price, method: "wallet",
          reference: `FEATURE-AD (${days}d): ${titleText}`, status: "approved", createdAt: serverTimestamp(), createdAtMs: Date.now()
        });
      } catch (_) {}
    }
    await updateDoc(doc(db, colName, docId), { featured: true, featuredUntilMs: untilMs });
    sendNotification({
      userId: "ADMIN", type: "ad_featured",
      titleAr: `تمييز إعلان (${days} يوم) ⭐`, titleEn: `Ad Featured (${days}d) ⭐`,
      bodyAr: `${state.userData?.name || state.user.email} ميّز إعلان (${titleText}) لمدة ${days} يوماً (${isFree ? "مجاني" : `${price} ${cur}`}).`,
      bodyEn: `${state.userData?.name || state.user.email} featured (${titleText}) for ${days} days.`,
      route: { tab: "account", subTab: "admin", adminTab: "wallet" }
    });
    document.getElementById("featurePlanModal").classList.add("hidden");
    s.featureTarget = null;
    showToast(`تم تمييز إعلانك بنجاح لمدة ${days} يوماً وظهر في أعلى القائمة والرئيسية ⭐`);
    core().refreshAccountUI();
    await loadAllData();
  } catch (err) { showToast(err.message); } finally { btn.disabled = false; }
}

// ===== حقن النوافذ والكتالوج (715+ مهنة في datalist) =====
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
  datalist.innerHTML = GLOBAL_PROFESSIONS.map(([arName, enName]) => `<option value="${arName}"></option><option value="${enName}"></option>`).join("");
  document.body.appendChild(datalist);

  const titleOptsHtml = TRAINER_TITLE_OPTIONS.map((opt) => `<option value="${opt}">${opt}</option>`).join("");

  const modals = document.createElement("div");
  modals.innerHTML = `
    <div id="imgLightboxModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header"><h3>معاينة الصورة / Image Preview</h3><button class="close-modal" data-close-s3="imgLightboxModal">✕</button></div>
        <div class="ats-modal-body" style="text-align:center"><img id="imgLightboxTarget" style="max-width:100%;max-height:72vh;border-radius:8px" alt="Preview" /></div>
      </div>
    </div>

    <div id="reportModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header"><h3 id="reportModalTitle">🚩 إبلاغ إدارة آفاق عن مخالفة</h3><button class="close-modal" data-close-s3="reportModal">✕</button></div>
        <div class="ats-modal-body">
          <div id="reportFreezeNote" class="expiry-banner warn hidden" style="margin-bottom:10px"></div>
          <div class="note-box" style="margin-top:0;margin-bottom:10px">الجهة أو المحتوى المُبلَّغ عنه: <strong id="reportTargetLabel"></strong></div>
          <form id="reportForm">
            <div class="form-group"><label class="form-label">سبب البلاغ</label><select id="inpReportReason" class="select-input"></select></div>
            <div class="form-group"><label class="form-label">تفاصيل المشكلة (مطلوب)</label><textarea id="inpReportDetails" class="textarea" required placeholder="اكتب ما حدث بالتفصيل..."></textarea></div>
            <button type="submit" id="btnSubmitReport" class="btn-danger full-width">إرسال البلاغ لإدارة منصة آفاق 🚩</button>
          </form>
        </div>
      </div>
    </div>

    <div id="featurePlanModal" class="modal hidden">
      <div class="modal-box confirm-modal-box">
        <div class="modal-header"><h3>⭐ تمييز الإعلان في أول القائمة والرئيسية</h3><button class="close-modal" data-close-s3="featurePlanModal">✕</button></div>
        <div class="modal-body">
          <div class="muted-sm" style="margin-bottom:8px">الإعلان: <strong id="featureModalPostTitle" style="color:var(--navy)"></strong></div>
          <div class="plan-cards-grid">
            <button type="button" class="plan-card-btn selected" data-fdays="7"><div class="plan-card-days">⭐ لمدة 7 أيام</div><div class="plan-card-price" id="featPlanPrice7">100 ج.م</div></button>
            <button type="button" class="plan-card-btn" data-fdays="30"><div class="plan-card-days">👑 لمدة 30 يوم (شهر)</div><div class="plan-card-price" id="featPlanPrice30">250 ج.م</div></button>
          </div>
          <p class="muted-xs" style="margin:10px 0 12px">يظهر إعلانك المميز بشارة ذهبية في أول القائمة وفي شريط الإعلانات المميزة بالصفحة الرئيسية.</p>
          <button type="button" id="btnConfirmFeaturePlan" class="btn-gold full-width">تأكيد التمييز من المحفظة ⭐</button>
        </div>
      </div>
    </div>

    <div id="cvPreviewModal" class="modal hidden">
      <div class="modal-box ats-modal-box" style="max-width:840px">
        <div class="modal-header"><h3 id="cvModalTitle">🎨 الـ CV والبورتفوليو الملون (A4)</h3><button class="close-modal" data-close-s3="cvPreviewModal">✕</button></div>
        <div class="ats-modal-body">
          <div id="cvThemeBarWrap" class="cv-theme-bar"></div>
          <div class="cv-preview-scroll-box"><div id="cvPreviewContent"></div></div>
          <div class="actions-row" style="margin-top:14px;flex-wrap:wrap;gap:8px">
            <button id="btnPrintSingleCV" class="btn-primary full-width">🖨️ طباعة / حفظ PDF ملون (A4)</button>
            <button id="btnShareSingleCV" class="btn-gold full-width">🔗 مشاركة رابط الـ CV (Share)</button>
          </div>
        </div>
      </div>
    </div>

    <div id="courseBookingModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header"><h3 id="courseBookingTitle"></h3><button class="close-modal" data-close-s3="courseBookingModal">✕</button></div>
        <div class="ats-modal-body" id="courseBookingBody"></div>
      </div>
    </div>

    <div id="postJobModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header"><h3 id="postJobModalTitle"></h3><button class="close-modal" data-close-s3="postJobModal">✕</button></div>
        <div class="ats-modal-body">
          <form id="postJobForm">
            <div class="form-group"><label class="form-label" id="lblJobRole"></label><input type="text" id="inpJobRole" list="professionsCatalogList" class="input" required /></div>
            <div id="officeTypePostWrap" class="form-group hidden">
              <label class="form-label">قسم النشر / Category</label>
              <select id="inpPostOfficeType" class="select-input">
                <option value="agency">شركة إلحاق عمالة بالخارج / Recruitment Agency</option>
                <option value="tourism">شركة سياحة وتأشيرات / Tourism & Visas</option>
              </select>
            </div>
            <div class="form-group"><label class="form-label" id="lblJobSpec"></label><select id="inpJobSpec" class="select-input"></select></div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" id="lblJobCountry"></label><input type="text" id="inpJobCountry" class="input" required /></div>
              <div class="form-group"><label class="form-label" id="lblJobSalary"></label><input type="text" id="inpJobSalary" class="input" required /></div>
            </div>
            <div class="form-group"><label class="form-label" id="lblJobReqs"></label><textarea id="inpJobReqs" class="textarea" required></textarea></div>
            <div id="featureAdOptBox" class="doc-capture-box" style="margin-bottom:10px">
              <label class="form-label">⭐ خيار تمييز الإعلان (يظهر في الرئيسية وأول القائمة)</label>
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
        <div class="modal-header"><h3 id="manpowerModalTitle"></h3><button class="close-modal" data-close-s3="manpowerModal">✕</button></div>
        <div class="ats-modal-body">
          <p class="muted-sm" id="manpowerModalDesc"></p>
          <div class="note-box" style="margin:6px 0 10px">💬 فور إرسال الطلب سيتم <b>فتح شات تواصل مباشر مع إدارة آفاق</b> لمتابعة الترشيحات خطوة بخطوة.</div>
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
        <div class="modal-header"><h3 id="homePostModalTitle"></h3><button class="close-modal" data-close-s3="homePostModal">✕</button></div>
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
              <div id="homeTrainerTitleWrap" class="form-group hidden"><label class="form-label">لقب المدرب</label><select id="inpHomeTrainerTitle" class="select-input">${titleOptsHtml}</select></div>
              <div id="homeProviderNameWrap" class="form-group hidden"><label class="form-label" id="lblHomeProviderName">اسم المركز أو المدرب</label><input type="text" id="inpHomeProvider" class="input" placeholder="مثال: أكاديمية النخبة أو عمر أحمد" /></div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">نظام الحضور / Mode</label>
                  <select id="inpHomeDeliveryMode" class="select-input"><option value="online">💬 أونلاين (جروب واتساب الكورس)</option><option value="offline">📍 أوفلاين / حضوري</option><option value="hybrid">🔄 هجين (أونلاين + حضوري)</option></select>
                </div>
                <div class="form-group"><label class="form-label">المدة / Duration</label><input type="text" id="inpHomeDuration" class="input" placeholder="أسبوعين / 4 محاضرات" /></div>
              </div>
              <div id="homeLocationWrap" class="form-group"><label class="form-label">📍 مكان التدريب (للكورس الأوفلاين)</label><input type="text" id="inpHomeLocation" class="input" placeholder="العنوان أو اسم قاعة/مركز التدريب..." /></div>
              <div class="form-row">
                <div class="form-group"><label class="form-label">تاريخ البدء</label><input type="date" id="inpHomeStart" class="input" value="2027-01-15" /></div>
                <div class="form-group"><label class="form-label">ساعة البدء (بتوقيت القاهرة)</label><input type="time" id="inpHomeStartTime" class="input" value="20:00" /></div>
              </div>
              <div class="form-row">
                <div class="form-group"><label class="form-label">سعر آفاق</label><input type="number" id="inpHomePrice" class="input" value="500" /></div>
                <div class="form-group"><label class="form-label">سعر السوق (اختياري)</label><input type="number" id="inpHomeMarketPrice" class="input" placeholder="1000" /></div>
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
        <div class="modal-header"><h3 id="trainerCourseModalTitle"></h3><button class="close-modal" data-close-s3="trainerCourseModal">✕</button></div>
        <div class="ats-modal-body">
          <div class="company-info-banner" id="trainerCourseNoteBox"></div>
          <div style="margin-bottom:10px"><button type="button" id="btnTrDownloadBrandKit" class="btn-gold btn-sm full-width">📥 تحميل لوجو آفاق للأونلاين وبنر القاعات للأوفلاين</button></div>
          <form id="trainerCourseForm">
            <div class="form-group">
              <label class="form-label">نوع المُقدّم</label>
              <select id="inpTrType" class="select-input">
                <option value="trainer">مدرب حر (أونلاين فقط — الشهادة باسم منصة آفاق)</option>
                <option value="center">مركز تدريب / أكاديمية (أونلاين وأوفلاين بالشراكة)</option>
              </select>
            </div>
            <div id="trTitlePrefixWrap" class="form-group"><label class="form-label">اختر اللقب المناسب</label><select id="inpTrTitlePrefix" class="select-input">${titleOptsHtml}</select></div>
            <div class="form-group"><label class="form-label" id="lblTrProvider">الاسم</label><input type="text" id="inpTrProvider" class="input" required /></div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">نظام الكورس</label>
                <select id="inpTrDeliveryMode" class="select-input">
                  <option value="online">💬 أونلاين (متابعة عبر جروب واتساب الكورس)</option>
                  <option value="offline">📍 أوفلاين / حضوري (للمراكز فقط)</option>
                  <option value="hybrid">🔄 هجين (للمراكز فقط)</option>
                </select>
              </div>
              <div class="form-group"><label class="form-label" id="lblTrDur"></label><input type="text" id="inpTrDur" class="input" placeholder="مثال: أسبوعين (سبت واثنين)" required /></div>
            </div>
            <div id="trLocationWrap" class="form-group hidden"><label class="form-label">📍 مكان التدريب / العنوان التفصيلي (إلزامي للأوفلاين) *</label><input type="text" id="inpTrLocation" class="input" placeholder="مثال: القاهرة - مدينة نصر - قاعة ..." /></div>
            <div id="trCreditPreview" class="note-box" style="margin-top:-2px;margin-bottom:10px;font-weight:800"></div>
            <div class="form-group"><label class="form-label" id="lblTrTitle"></label><input type="text" id="inpTrTitle" class="input" required /></div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" id="lblTrStart"></label><input type="date" id="inpTrStart" class="input" value="2027-01-25" required /></div>
              <div class="form-group"><label class="form-label">من الساعة (القاهرة) *</label><input type="time" id="inpTrTimeFrom" class="input" value="20:00" required /></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label">إلى الساعة (القاهرة) *</label><input type="time" id="inpTrTimeTo" class="input" value="22:00" required /></div>
              <div class="form-group"><label class="form-label" id="lblTrPrice"></label><input type="number" id="inpTrPrice" class="input" min="0" required /></div>
            </div>
            <div class="form-group"><label class="form-label" id="lblTrDetails"></label><textarea id="inpTrDetails" class="textarea" required></textarea></div>
            <div class="doc-capture-box" style="background:#FFFBEB;border-color:#F59E0B">
              <div id="trBrandingConditionBox" style="font-size:12px;color:#78350F;line-height:1.65;margin-bottom:8px"></div>
              <label class="checkbox-row" style="margin-bottom:6px;font-weight:800"><input type="checkbox" id="chkTrBrandingAgree" required /><span id="lblTrBrandingAgree"></span></label>
              <div id="trObserverConsentWrap" class="hidden">
                <label class="checkbox-row" style="margin-bottom:0;font-weight:800;color:#92400E">
                  <input type="checkbox" id="chkTrObserverAgree" />
                  <span>أوافق على حق إدارة آفاق أو أي مراقب جودة من طرفها في حضور المحاضرات الأوفلاين (معلنة أو مفاجئة) *</span>
                </label>
              </div>
            </div>
            <button type="submit" id="btnSubmitTrainerCourse" class="btn-primary full-width"></button>
          </form>
        </div>
      </div>
    </div>

    <div id="atsModal" class="modal hidden">
      <div class="modal-box ats-modal-box">
        <div class="modal-header"><h3 id="atsModalTitle">ATS</h3><button class="close-modal" data-close-s3="atsModal">✕</button></div>
        <div class="ats-modal-body">
          <div class="actions-row" style="margin-bottom:12px"><button id="btnBulkPrintCVs" class="btn-primary btn-sm"></button><button id="btnExportExcel" class="btn-gold btn-sm"></button></div>
          <div id="atsBulkPanel"></div>
          <div id="atsApplicantsList"></div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modals);
  injectCourseModals();

  document.querySelectorAll("[data-close-s3]").forEach((btn) => btn.addEventListener("click", () => document.getElementById(btn.dataset.closeS3)?.classList.add("hidden")));
  document.getElementById("btnTrDownloadBrandKit")?.addEventListener("click", () => openBrandAssetsDownloadModal(getCoursesCtx()));
  document.querySelectorAll(".plan-card-btn[data-fdays]").forEach((b) => {
    b.addEventListener("click", () => {
      s.selectedFeatureDays = Number(b.dataset.fdays);
      document.querySelectorAll(".plan-card-btn[data-fdays]").forEach((x) => x.classList.toggle("selected", Number(x.dataset.fdays) === s.selectedFeatureDays));
    });
  });

  document.getElementById("btnConfirmFeaturePlan").addEventListener("click", confirmFeatureExistingPost);
  document.getElementById("reportForm").addEventListener("submit", handleReportSubmit);
  document.getElementById("inpHomeType").addEventListener("change", (e) => document.getElementById("homeCourseExtra").classList.toggle("hidden", e.target.value !== "course"));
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
  document.getElementById("btnBulkPrintCVs").addEventListener("click", () => handleBulkPrintCVs(getExtraCtx()));
  document.getElementById("btnExportExcel").addEventListener("click", () => handleExportExcel(getExtraCtx()));
}

function getEffectiveCourses() {
  const dbCourses = s.homePosts.filter((x) => x.type === "course" || x.category === "courses");
  const dbIds = new Set(dbCourses.map((c) => c.id));
  const showDemo = isDemoCatalogEnabled();
  const seedPool = SEED_COURSES.filter((c) => !dbIds.has(c.id) && (showDemo || !c.isDemo));
  return [...dbCourses, ...seedPool]
    .filter((c) => !c.cancelled && (!c.approvalStatus || c.approvalStatus === "approved"))
    .sort((a, b) => (Number(b.createdAtMs) || 0) - (Number(a.createdAtMs) || 0));
}

function getFeaturedItems() {
  const demoSeekers = isDemoCatalogEnabled() ? SEED_SEEKERS.filter(isFeaturedActive).slice(0, 14) : [];
  const allFeaturedSeekers = [...s.jobs.filter((j) => j.category === "seeker" && isFeaturedActive(j)), ...demoSeekers];

  const userFeaturedPosts = [
    ...allFeaturedSeekers.map((j) => ({
      id: j.id, kind: "seeker", posterId: j.posterId || "", portfolio: j.portfolio || null, email: j.email || "",
      afaqCertificates: j.afaqCertificates || [], title: j.title, body: j.requirements,
      createdAtMs: j.createdAtMs || 0, badge: `👷 باحث مميز • ${core().getLocalizedText(j.country) || ""}`, isAdminFeatured: false
    })),
    ...s.agencyPosts.filter(isFeaturedActive).map((p) => ({
      id: p.id, kind: "office", title: p.title, body: p.requirements,
      createdAtMs: p.createdAtMs || 0, badge: core().getLocalizedText(p.agencyName), isAdminFeatured: false
    })),
    ...s.jobs.filter((j) => j.category !== "seeker" && isFeaturedActive(j)).map((j) => ({
      id: j.id, kind: "job", title: j.title, body: j.requirements,
      createdAtMs: j.createdAtMs || 0, badge: core().getLocalizedText(j.country), isAdminFeatured: false
    }))
  ].sort((a, b) => (Number(b.createdAtMs) || 0) - (Number(a.createdAtMs) || 0));

  const adminFeatured = [...s.homePosts.filter((x) => x.type === "featured"), ...SEED_FEATURED].map((f) => ({ ...f, isAdminFeatured: true }));
  return [...userFeaturedPosts, ...adminFeatured];
}

function getAllOfficesByType(type) {
  const currentUid = core()?.state?.user?.uid || "";
  const adminFlag = isAdminOrStaff();
  const fromDb = s.agencyPages.filter((p) => {
    if ((p.officeType || "agency") !== type) return false;
    return Boolean(p.verified || p.unregisteredDirectory || adminFlag || (currentUid && (p.ownerId === currentUid || p.id === currentUid)));
  });
  const dbIds = new Set(fromDb.map((x) => x.id));

  if (type === "agency") return [...fromDb, ...SEED_AGENCIES.filter((x) => !dbIds.has(x.id))];
  if (type === "company") return [...fromDb, ...SEED_COMPANIES.filter((x) => !dbIds.has(x.id))];
  if (type === "trainer") return isDemoCatalogEnabled() ? [...fromDb, ...SEED_TRAINERS.filter((x) => !dbIds.has(x.id))] : fromDb;
  if (type === "tourism") return [...fromDb, ...SEED_TOURISM_OFFICES.filter((x) => !dbIds.has(x.id))];
  if (type === "service") return [...fromDb, ...SEED_SERVICE_OFFICES.filter((x) => !dbIds.has(x.id))];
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
  s.jobsPageLimit = JOBS_BATCH_SIZE;
  core().openTab("jobs");
  renderJobsTab();
}

function navigateFromNotification(route) {
  if (!route || !route.tab) { core().openTab("home"); return; }
  if (route.supportUid !== undefined && window.AfaqStudios?.openSupportChatThread) {
    window.AfaqStudios.openSupportChatThread(route.supportUid || core().state.user?.uid || "", route.supportName || "الدعم الفني");
    return;
  }
  if (route.tab === "chat" && route.chatId) {
    openChatById(route.chatId, route.peerName || "");
    return;
  }
  if (route.tab === "account") { openAccountWithTab(route.subTab || "portfolio", route.adminTab || ""); return; }
  if (route.tab === "jobs") { openJobsWithTab(route.jobsTab || "afaq", "all"); return; }
  if (route.tab === "agencies") {
    const oType = route.officeType || "agency";
    s.activeDirectoryType = oType === "center" ? "centers" : oType === "trainer" ? "trainers" : oType;
    s.selectedOfficeId = route.officeId || null;
    core().openTab("agencies");
    renderAgenciesTab();
    return;
  }
  if (route.tab === "requests") { core().openTab("requests"); renderRequestsTab(); return; }
  if (route.tab === "chat") { core().openTab("chat"); renderChatTab(); return; }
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
  document.getElementById("inpHomeDeliveryMode").value = "online";
  document.getElementById("inpHomeStart").value = "2027-01-15";
  document.getElementById("inpHomeStartTime").value = "20:00";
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
    core, s, isSuperAdmin, isAdminOrStaff, getCurrency, getCourseCommissionPct,
    getCourseRegistrationStatus, isCourseRegistrationClosed,
    formatCourseProviderLine, formatCourseModeLine, formatWhatsAppUrl, getEffectiveCourses,
    openChatThread, openAccountWithTab, openWalletWithPrefill, openInquiryChat,
    openUserProfileInspectModal, togglePostFullStatus, loadAllData
  };
}

function getHomeCtx() {
  return {
    core, s, isSuperAdmin, isAdminOrStaff, isTrainerOrCenter, canPostOfficeAd,
    isUnverifiedBusiness, requireVerifiedAccount, getCurrency, isSubscriptionsFreeNow,
    getCourseRegistrationStatus, isCourseRegistrationClosed, getFeaturedPlanPrice,
    getEffectiveCourses, getFeaturedItems, getAllOfficesByType, getOfficeRatingStats, getOfficeReviews,
    sortOfficesByRating, getTopRatedEntities, isEntitySubscribed, canUserRateTrainer, submitOfficeReview,
    deleteOfficeReview, formatCourseModeLine, openReportModal, openImageLightbox,
    openInquiryChat, openSingleCVPreview, compressImageFile, openWalletWithPrefill,
    openUserProfileInspectModal, togglePostFullStatus,
    formatWhatsAppUrl, SEED_ADVICE, openAccountWithTab, openJobsWithTab, openManpowerModal, openHomePostModal,
    openTrainerCourseModal,
    openCourseBookingModal: (course) => {
      if (!requireVerifiedAccount()) return;
      if (isCourseRegistrationClosed(course)) {
        core().showToast(
          course?.isFull || course?.fullDemo
            ? "✅ تم اكتمال العدد — أُغلق التسجيل في هذا الكورس."
            : "✅ تم — أُغلق باب الاشتراك في هذا الكورس (آخر موعد قبل البدء بـ 3 ساعات)."
        );
        return;
      }
      openCourseBookingModalV2(course, getCoursesCtx());
    },
    openAdminEditCourseModal, handleAdminCancelCourse, deleteHomePost, startDirectChat, renderOfficePostsList, openPostJobModal, loadAllData
  };
}

function getAccountAdminCtx() {
  return {
    core, s, isSuperAdmin, isAdminOrStaff, isPageOwnerAccount, isUnverifiedBusiness, requireVerifiedAccount,
    getCurrency, isSubscriptionsFreeNow, getCourseRegistrationStatus, isCourseRegistrationClosed,
    compressImageFile, loadTesseract, extractMainNumber, openImageLightbox, openSingleCVPreview, formatDateShort,
    getSubscriptionPrice, getTrialDays, getCourseCommissionPct, getHardcopyCertPrice, getFeaturedPlanPrice,
    refundTrainerDepositIfPaid, getReqStatusBadge, formatCourseProviderLine, formatCourseModeLine,
    openAdminEditCourseModal, formatWhatsAppUrl, startDirectChat, openOrCreateManpowerChat,
    openUserProfileInspectModal, togglePostFullStatus,
    getEffectiveCourses, mergeUserCertificates, getCoursesCtx, openCertificateA4Modal, openHardcopyCertModal,
    openTrainerAttendanceDashboard, openFeaturePlanModal, openPostJobModal,
    openInquiryChat, openWalletWithPrefill,
    handleAdminApproveCourseCancel, handleAdminApproveCoursePostpone, loadAllData, renderHomeTab, renderAgenciesTab, renderJobsTab
  };
}

const renderHomeTab = () => renderHomeTilesView(getHomeCtx());
const renderAgenciesTab = () => renderTileDirectoryView(getHomeCtx());
const renderAccountExtras = () => renderAccountExtrasView(getAccountAdminCtx());

function openManpowerModal() {
  if (!requireVerifiedAccount()) return;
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
  document.getElementById("inpReqPhone").value = state.userData?.portfolio?.phone || state.userData?.phone || "";
  document.getElementById("manpowerModal").classList.remove("hidden");
}

// إرسال طلب عمالة + فتح شات متابعة مباشر مربوط برقم الطلب فوراً
async function handleManpowerSubmit(e) {
  e.preventDefault();
  if (!requireVerifiedAccount()) return;
  const { state, showToast, sendNotification } = core();
  const btn = document.getElementById("btnSubmitManpower");
  btn.disabled = true;
  try {
    const comp = document.getElementById("inpReqComp").value.trim();
    const spec = document.getElementById("inpReqSpec").value.trim();
    const count = Number(document.getElementById("inpReqCount").value || 1);
    const phone = document.getElementById("inpReqPhone").value.trim();
    const details = document.getElementById("inpReqDetails").value.trim();

    const payload = {
      requestType: "manpower", userId: state.user.uid, userEmail: state.user.email,
      userRole: state.userData?.role || "company",
      companyName: comp, neededSpec: spec, count, phone, details,
      status: "pending", createdAt: serverTimestamp(), createdAtMs: Date.now()
    };
    const docRef = await addDoc(collection(db, "agency_requests"), payload);

    const chatId = await openOrCreateManpowerChat({ id: docRef.id, ...payload }, true);

    sendNotification({
      userId: "ADMIN", type: "manpower_request",
      titleAr: `🤝 طلب عمالة جديد: ${comp} (${spec})`,
      titleEn: "New Manpower Request",
      bodyAr: `${comp} تطلب (${count}) ${spec} — تم فتح شات متابعة مباشر للطلب.`,
      bodyEn: `${comp} requested (${count}) ${spec}`,
      route: chatId ? { tab: "chat", chatId, peerName: `🤝 طلب عمالة: ${comp} (${spec})` } : { tab: "account", subTab: "admin", adminTab: "manpower" }
    });

    document.getElementById("manpowerModal").classList.add("hidden");
    showToast("تم إرسال طلب العمالة وفتح شات متابعة مباشر مع إدارة آفاق 🤝✓");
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
  document.getElementById("inpHomeLocation").value = getLocalizedText(course.trainingLocation) || course.location || "";
  updateAdminCourseProviderFields();

  document.getElementById("inpHomeTitle").value = getLocalizedText(course.title);
  document.getElementById("inpHomeStart").value = course.startDate || "2027-01-15";
  document.getElementById("inpHomeStartTime").value = course.timeFrom || course.startTime || "20:00";
  document.getElementById("inpHomePrice").value = course.priceEGP || 0;
  document.getElementById("inpHomeMarketPrice").value = course.marketPriceEGP || "";
  document.getElementById("inpHomeDuration").value = getLocalizedText(course.duration);
  document.getElementById("inpHomeBody").value = getLocalizedText(course.body);
  document.getElementById("homePostModal").classList.remove("hidden");
}

async function handleAdminCancelCourse(course) {
  const { t, getLocalizedText, showToast, sendNotification } = core();
  const commPct = getCourseCommissionPct();
  const cur = getCurrency();
  try {
    if (course.isSeed) {
      await setDoc(doc(db, "home_posts", course.id), {
        type: "course", category: "courses", cancelled: true, approvalStatus: "approved", title: course.title, body: course.body,
        startDate: course.startDate, priceEGP: course.priceEGP, duration: course.duration,
        providerType: course.providerType || "afaq", providerName: course.providerName || "آفاق للتدريب | Afaq", createdAtMs: course.createdAtMs || Date.now()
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
        if (uSnap.exists()) await updateDoc(doc(db, "users", b.userId), { balanceEGP: Number(uSnap.data().balanceEGP || 0) + amt });
        if (b.payoutStatus === "pending") {
          const pct = Number(b.commissionPct ?? commPct);
          totalPendingDeduct += b.trainerNetEGP !== undefined ? Number(b.trainerNetEGP) : Math.max(0, amt - Math.round((amt * pct) / 100));
        }
        await updateDoc(doc(db, "wallet_requests", d.id), { status: "cancelled", payoutStatus: "refunded", cancelledByAdmin: true, refundedEGP: amt });
        sendNotification({
          userId: b.userId, type: "course_cancelled_admin",
          titleAr: "إلغاء كورس ورد المبلغ كاملاً لمحفظتك", titleEn: "Course Cancelled — Full Refund Issued",
          bodyAr: `تم إلغاء كورس (${titleAr}) ونزل المبلغ كاملاً (${amt} ${cur}) في محفظتك بالتطبيق.`, bodyEn: `Course (${titleEn}) was cancelled. ${amt} returned.`,
          route: { tab: "account", subTab: "wallet" }
        });
      } else {
        await updateDoc(doc(db, "wallet_requests", d.id), { status: "cancelled", payoutStatus: "refunded", cancelledByAdmin: true });
        sendNotification({ userId: b.userId, type: "course_cancelled_admin", titleAr: "إشعار بإلغاء كورس", titleEn: "Course Cancellation Notice", bodyAr: `تم إلغاء كورس (${titleAr}) الذي قمت بتسجيل حجز فيه.`, bodyEn: `Course (${titleEn}) was cancelled.` });
      }
    }
    if (trainerIdForDeduct && totalPendingDeduct > 0) await deductTrainerPendingBalance(trainerIdForDeduct, totalPendingDeduct);
    showToast(t("courseCancelledRefunded"));
    await loadAllData();
  } catch (err) { showToast(err.message); }
}

async function handleHomePostSubmit(e) {
  e.preventDefault();
  const { t, createBilingualText, showToast, sendNotification } = core();
  const btn = document.getElementById("btnSubmitHomePost");
  btn.disabled = true;
  btn.textContent = t("translatingSaving");
  try {
    const type = document.getElementById("inpHomeType").value;
    const deliveryMode = document.getElementById("inpHomeDeliveryMode")?.value || "online";
    const locRaw = deliveryMode !== "online" ? (document.getElementById("inpHomeLocation")?.value || "").trim() : "";
    const [titleBi, bodyBi, durBi, locBi] = await Promise.all([
      createBilingualText(document.getElementById("inpHomeTitle").value),
      createBilingualText(document.getElementById("inpHomeBody").value),
      createBilingualText(document.getElementById("inpHomeDuration").value),
      createBilingualText(locRaw)
    ]);
    const payload = {
      type,
      ...(type === "course" ? { category: "courses" } : {}),
      title: titleBi, body: bodyBi, cancelled: false, approvalStatus: "approved",
      publishedBy: "آفاق للتدريب | Afaq", createdAt: serverTimestamp(), createdAtMs: Date.now()
    };
    if (type === "course") {
      const pType = document.getElementById("inpHomeProviderType").value || "afaq";
      const rawProv = document.getElementById("inpHomeProvider").value.trim();
      const startD = document.getElementById("inpHomeStart").value || "2027-01-15";
      const startT = document.getElementById("inpHomeStartTime")?.value || "20:00";
      payload.providerType = pType;
      payload.trainerTitle = pType === "trainer" ? (document.getElementById("inpHomeTrainerTitle").value || "المدرب") : "";
      payload.providerName = pType === "afaq" ? "آفاق للتدريب | Afaq" : (rawProv || "آفاق للتدريب | Afaq");
      payload.providerDisplay = "";
      payload.deliveryMode = deliveryMode;
      payload.trainingLocation = locBi;
      payload.location = locRaw;
      payload.startDate = startD;
      payload.timeFrom = startT;
      payload.startAtMs = parseCairoDateTimeMs(startD, startT);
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
          titleAr: "تمت الموافقة على نشر كورسك باسم آفاق للتدريب ✓", titleEn: "Your Course Was Approved ✓",
          bodyAr: `تم اعتماد ونشر كورس (${titleBi.ar}) ويمكنك متابعة المتدربين وأرقام الواتساب من لوحة الكورس.`, bodyEn: `Course (${titleBi.en}) is now live.`,
          route: { tab: "requests" }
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
  } catch (err) { showToast(err.message); } finally { btn.disabled = false; btn.textContent = t("publishJob"); }
}

function openTrainerCourseModal() {
  if (!requireVerifiedAccount()) return;
  const { state, t } = core();
  document.getElementById("trainerCourseModalTitle").textContent = t("trainerCourseModalTitle");
  document.getElementById("lblTrTitle").textContent = t("courseTitleLabel");
  document.getElementById("lblTrStart").textContent = t("courseStartLabel");
  document.getElementById("lblTrPrice").textContent = t("coursePriceLabel");
  document.getElementById("lblTrDur").textContent = t("courseDurationLabel");
  document.getElementById("lblTrDetails").textContent = t("courseDetailsLabel");
  document.getElementById("btnSubmitTrainerCourse").textContent = t("sendBtn");
  document.getElementById("trainerCourseForm").reset();
  const isCenter = state.userData?.role === "center";
  document.getElementById("inpTrType").value = isCenter ? "center" : "trainer";
  document.getElementById("inpTrTitlePrefix").value = "المدرب";
  document.getElementById("inpTrDeliveryMode").value = isCenter ? "offline" : "online";
  document.getElementById("inpTrTimeFrom").value = "20:00";
  document.getElementById("inpTrTimeTo").value = "22:00";
  document.getElementById("inpTrProvider").value = core().getLocalizedText(state.userData?.companyName) || state.userData?.name || "";
  document.getElementById("chkTrBrandingAgree").checked = false;
  if (document.getElementById("chkTrObserverAgree")) document.getElementById("chkTrObserverAgree").checked = false;
  updateTrainerCreditPreview();
  document.getElementById("trainerCourseModal").classList.remove("hidden");
}

async function handleTrainerCourseSubmit(e) {
  e.preventDefault();
  if (!requireVerifiedAccount()) return;
  const { state, t, createBilingualText, showToast, sendNotification } = core();
  const cur = getCurrency();
  const role = state.userData?.role || "trainer";
  const isLockedTrainer = role === "trainer" && !isSuperAdmin();
  const providerType = isLockedTrainer ? "trainer" : (document.getElementById("inpTrType").value || "trainer");
  const deliveryMode = isLockedTrainer ? "online" : (document.getElementById("inpTrDeliveryMode").value || "online");
  const isOffline = deliveryMode === "offline" || deliveryMode === "hybrid";
  const trainingLocRaw = isOffline ? (document.getElementById("inpTrLocation").value || "").trim() : "";

  if (isOffline && !trainingLocRaw) return showToast("يرجى كتابة مكان وعنوان التدريب للكورس الأوفلاين.");
  if (!document.getElementById("chkTrBrandingAgree")?.checked) return showToast("يرجى الموافقة على شرط الهوية البصرية لمنصة آفاق.");
  if (isOffline && !document.getElementById("chkTrObserverAgree")?.checked) return showToast("يجب الموافقة على حق إدارة آفاق ومراقب الجودة في حضور المحاضرة الأوفلاين.");

  const depositNeeded = !isSuperAdmin() && ["trainer", "center"].includes(providerType) ? getTrainerDepositEGP() : 0;
  const btn = document.getElementById("btnSubmitTrainerCourse");
  btn.disabled = true;
  btn.textContent = t("translatingSaving");

  try {
    const uRef = doc(db, "users", state.user.uid);
    const uSnap = await getDoc(uRef);
    const liveBal = Number(uSnap.exists() ? (uSnap.data()?.balanceEGP || 0) : (state.userData?.balanceEGP || 0));

    if (depositNeeded > 0 && liveBal < depositNeeded) {
      const deficit = Math.max(1, depositNeeded - liveBal);
      showToast(`مطلوب رصيد جدية كورس (${depositNeeded} ${cur}) — جاري تحويلك لشحن ${deficit} ${cur} 💳`);
      document.getElementById("trainerCourseModal").classList.add("hidden");
      openWalletWithPrefill(deficit, `جدية طرح كورس: ${document.getElementById("inpTrTitle").value.trim()}`);
      return;
    }

    const trainerTitle = providerType === "trainer" ? (document.getElementById("inpTrTitlePrefix").value || "المدرب") : "";
    const providerName = document.getElementById("inpTrProvider").value.trim();
    const startD = document.getElementById("inpTrStart").value || "2027-01-25";
    const timeFrom = document.getElementById("inpTrTimeFrom")?.value || "20:00";
    const timeTo = document.getElementById("inpTrTimeTo")?.value || "22:00";

    if (depositNeeded > 0) {
      const newBal = liveBal - depositNeeded;
      await updateDoc(uRef, { balanceEGP: newBal });
      state.userData.balanceEGP = newBal;
      try {
        await addDoc(collection(db, "wallet_requests"), {
          requestType: "course_deposit", userId: state.user.uid, userEmail: state.user.email,
          userName: state.userData?.name || "", amountEGP: depositNeeded, method: "wallet",
          reference: `COURSE-DEPOSIT (${providerType}): ${document.getElementById("inpTrTitle").value.trim().slice(0, 35)}`,
          status: "approved", createdAt: serverTimestamp(), createdAtMs: Date.now()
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

    const brandingTermText = isOffline
      ? "تعهّد بتعليق بنر منصة آفاق الرسمي في القاعة ورفع صور وفيديوهات المحاضرة والموافقة على حضور مراقب جودة من آفاق"
      : "تعهّد بوضع لوجو منصة آفاق الإجباري على البرزنتيشن والمتابعة عبر جروب واتساب الكورس";

    await addDoc(collection(db, "home_posts"), {
      type: "course", category: "courses", approvalStatus: "pending", cancelled: false,
      trainerId: state.user.uid, trainerEmail: state.user.email,
      trainerPhone: state.userData?.portfolio?.phone || state.userData?.phone || "",
      providerType, trainerTitle, providerName, providerDisplay: "", deliveryMode,
      trainingLocation: locBi, location: trainingLocRaw,
      offlineObserverAgreed: isOffline,
      brandingTermsAccepted: true, brandingTermText,
      depositPaidEGP: depositNeeded, depositRefunded: false, depositForfeited: false,
      commissionPct: getCourseCommissionPct(), fundsFrozen: false, payoutCompleted: false,
      title: titleBi,
      startDate: startD, timeFrom, timeTo, startAtMs: parseCairoDateTimeMs(startD, timeFrom),
      priceEGP: Number(document.getElementById("inpTrPrice").value || 0),
      duration: durBi, body: bodyBi,
      createdAt: serverTimestamp(), createdAtMs: Date.now()
    });

    const creditPreview = providerType === "center" ? `مركز ${providerName}` : `${trainerTitle} ${providerName}`;
    sendNotification({
      userId: "ADMIN", type: "trainer_course_pending",
      titleAr: `كورس ${isOffline ? "أوفلاين" : "أونلاين"} جديد للمراجعة`, titleEn: "New Course Pending Review",
      bodyAr: `(${creditPreview}) أرسل كورس (${titleBi.ar})${depositNeeded ? ` — جدية ${depositNeeded} ${cur}` : ""}.`, bodyEn: `(${creditPreview}) submitted (${titleBi.en}).`,
      route: { tab: "account", subTab: "admin", adminTab: "courses" }
    });
    document.getElementById("trainerCourseModal").classList.add("hidden");
    showToast(t("trainerCourseSent"));
    await loadAllData();
  } catch (err) { showToast(err.message); } finally { btn.disabled = false; btn.textContent = t("sendBtn"); }
}

function renderOfficePostsList(container, posts, emptyMsg) {
  const { state, t, escapeHtml, getLocalizedText } = core();
  const relTime = core().formatRelativeTime || (() => "");
  const isAr = state.lang === "ar";
  const adminFlag = isAdminOrStaff();
  const sorted = sortWithFeaturedFirst(posts);
  if (!sorted.length) { if (emptyMsg) container.innerHTML = `<div class="card empty-state"><p>${emptyMsg}</p></div>`; return; }

  container.innerHTML = sorted.map((post) => {
    const applied = s.appliedJobIds.has(post.id);
    const isMine = adminFlag || post.posterId === state.user?.uid;
    const featured = isFeaturedActive(post);
    const isFull = isPostFull(post);
    const timeStr = post.createdAtMs ? relTime(post.createdAtMs, state.lang) : "";
    const titleStr = getLocalizedText(post.title);
    const agencyTitle = getLocalizedText(post.agencyName);
    return `
      <div class="job-card" style="${isFull ? "opacity:0.93;background:#F8FAFC" : featured ? "border-color:#F59E0B;background:#FFFDF7" : ""}">
        <div class="job-card-head">
          <div>
            ${featured && !isFull ? `<span class="featured-ribbon" style="margin-bottom:5px">⭐ إعلان مميز</span>` : ""}
            ${isFull ? `<span class="status-badge status-approved" style="margin-bottom:5px;display:inline-block">✅ ${isAr ? "تم اكتمال العدد — أُغلق التقديم" : "Full Capacity — Closed"}</span>` : ""}
            <div class="job-title">${escapeHtml(titleStr)}</div>
            <div class="job-company">
              ${escapeHtml(agencyTitle)} ${post.agencyVerified ? `<span class="blue-check">✓</span>` : ""}
              ${adminFlag && post.posterId ? `<button type="button" class="btn-outline btn-xs btn-inspect-user" data-uid="${post.posterId}" data-uname="${escapeHtml(agencyTitle)}" style="margin-inline-start:6px;padding:2px 7px;font-size:11px">👤 بروفايل الناشر</button>` : ""}
            </div>
          </div>
          ${timeStr ? `<span class="post-time-badge">🕒 ${escapeHtml(timeStr)}</span>` : ""}
        </div>
        <div class="job-tags">
          ${post.specialty ? `<span class="job-tag">${escapeHtml(t(post.specialty))}</span>` : ""}
          ${post.country ? `<span class="job-tag">📍 ${escapeHtml(getLocalizedText(post.country))}</span>` : ""}
          ${post.salary ? `<span class="job-tag salary">💰 ${escapeHtml(getLocalizedText(post.salary))}</span>` : ""}
        </div>
        <div class="job-desc">${escapeHtml(getLocalizedText(post.requirements))}</div>
        ${post.imageData ? `<img src="${post.imageData}" class="fb-post-photo btn-zoom-office-post" alt="Post" />` : ""}
        <div class="actions-row">
          ${isFull
            ? `<span class="muted-xs" style="color:#15803D;font-weight:800">✓ ${isAr ? "تم استيفاء العدد المطلوب لهذا العرض" : "Capacity filled"}</span>`
            : `${applied ? `<span class="verified-pill">${t("appliedBadge")}</span>` : `<button class="btn-primary btn-sm btn-apply-office" data-id="${post.id}">${t("applyNow")}</button>`}
               ${post.posterId ? `<button class="btn-contact btn-chat btn-chat-poster" data-uid="${post.posterId}" data-name="${escapeHtml(agencyTitle)}">💬 ${t("contactChat")}</button>` : ""}`}
          ${post.agencyId && !s.selectedOfficeId ? `<button class="btn-outline btn-sm btn-go-office" data-oid="${post.agencyId}" data-otype="${post.officeType || "agency"}">${t("openOfficePage")}</button>` : ""}
          ${isMine && !featured && !isFull ? `<button class="btn-gold btn-sm btn-feat-office" data-id="${post.id}" data-title="${escapeHtml(titleStr)}">⭐ تمييز</button>` : ""}
          ${isMine ? `<button class="btn-outline btn-sm btn-toggle-full-office" data-id="${post.id}" data-full="${isFull ? "1" : "0"}">${isFull ? "🟢 إعادة الفتح" : "✅ تم اكتمال العدد"}</button>` : ""}
          ${!isMine && !isFull ? `<button class="btn-report-sm btn-rep-office-post" data-id="${post.id}" data-title="${escapeHtml(titleStr)}" data-owner="${post.posterId || ""}">🚩 ${isAr ? "إبلاغ" : "Report"}</button>` : ""}
          ${isMine ? `<button class="btn-danger-outline btn-del-office-post" data-id="${post.id}">${t("deleteBtn")}</button>` : ""}
        </div>
      </div>
    `;
  }).join("");

  container.querySelectorAll(".btn-inspect-user").forEach((btn) => btn.addEventListener("click", () => openUserProfileInspectModal(btn.dataset.uid, btn.dataset.uname)));
  container.querySelectorAll(".btn-zoom-office-post").forEach((img) => img.addEventListener("click", () => openImageLightbox(img.src)));
  container.querySelectorAll(".btn-apply-office").forEach((btn) => btn.addEventListener("click", () => handleApply(btn.dataset.id, "agency", btn)));
  container.querySelectorAll(".btn-chat-poster").forEach((btn) => btn.addEventListener("click", () => startDirectChat(btn.dataset.uid, btn.dataset.name)));
  container.querySelectorAll(".btn-go-office").forEach((btn) => btn.addEventListener("click", () => { s.activeDirectoryType = btn.dataset.otype || "agency"; s.selectedOfficeId = btn.dataset.oid; core().openTab("agencies"); renderAgenciesTab(); }));
  container.querySelectorAll(".btn-feat-office").forEach((btn) => btn.addEventListener("click", () => openFeaturePlanModal("agency_posts", btn.dataset.id, btn.dataset.title)));
  container.querySelectorAll(".btn-toggle-full-office").forEach((btn) => btn.addEventListener("click", () => togglePostFullStatus("agency_posts", btn.dataset.id, btn.dataset.full === "1")));
  container.querySelectorAll(".btn-rep-office-post").forEach((btn) => btn.addEventListener("click", () => openReportModal({ targetType: "office_post", targetId: btn.dataset.id, targetTitle: btn.dataset.title, targetOwnerId: btn.dataset.owner, targetCollection: "agency_posts" })));
  container.querySelectorAll(".btn-del-office-post").forEach((btn) => btn.addEventListener("click", async () => {
    const ok = await core().showConfirm({ title: t("deleteBtn"), bodyHtml: t("confirmDeleteJob") });
    if (!ok) return;
    await deleteDoc(doc(db, "agency_posts", btn.dataset.id));
    core().showToast(t("deletedSuccess"));
    await loadAllData();
  }));
}

function getJobsDatasetForSubTab(subTab) {
  if (subTab === "afaq") {
    const liveAfaq = s.jobs.filter((j) => j.category === "afaq");
    return isDemoCatalogEnabled() ? [...liveAfaq, ...SEED_AFAQ_JOBS] : liveAfaq;
  }
  if (subTab === "agency") return [...s.agencyPosts.filter((p) => (p.officeType || "agency") === "agency"), ...SEED_AGENCY_POSTS];
  if (subTab === "seekers") {
    const liveSeekers = s.jobs.filter((j) => j.category === "seeker");
    return isDemoCatalogEnabled() ? [...liveSeekers, ...SEED_SEEKERS] : liveSeekers;
  }
  return [];
}

function renderJobsTab() {
  const tab = document.getElementById("tab-jobs");
  if (!tab) return;
  const { state, t, escapeHtml } = core();
  const isAr = state.lang === "ar";
  const role = state.userData?.role || "seeker";
  const isSeekerOrGuest = !state.user || role === "seeker" || isSuperAdmin();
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
        ${isSeekerOrGuest ? `<button id="btnPostSeeker" class="btn-primary btn-sm">${t("postSeekerBtn")}</button>` : ""}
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
        <button class="view-mode-btn ${s.jobsViewMode === "specs" ? "active" : ""}" data-vmode="specs">🗂️ ${isAr ? "التصفح حسب الـ 28 قطاع" : "Browse 28 Sectors"}</button>
      </div>
      <div class="search-box"><input type="text" id="jobSearchInput" list="professionsCatalogList" placeholder="${t("searchJobsPlaceholder")}" value="${escapeHtml(prevQ)}" /></div>
    ` : ""}
    <div id="jobsListArea"></div>
  `;

  tab.querySelectorAll("[data-jtab]").forEach((btn) => btn.addEventListener("click", () => { s.jobsSubTab = btn.dataset.jtab; s.selectedJobSpec = null; s.jobsPageLimit = JOBS_BATCH_SIZE; renderJobsTab(); }));
  tab.querySelectorAll("[data-vmode]").forEach((btn) => btn.addEventListener("click", () => { s.jobsViewMode = btn.dataset.vmode; s.selectedJobSpec = null; s.jobsPageLimit = JOBS_BATCH_SIZE; renderJobsTab(); }));
  document.getElementById("btnPostAfaqJob")?.addEventListener("click", () => openPostJobModal("afaq"));
  document.getElementById("btnPostAgencyJob")?.addEventListener("click", () => openPostJobModal("office", "agency"));
  document.getElementById("btnPostSeeker")?.addEventListener("click", () => {
    if (!state.user) { core().showToast(t("loginRequired")); document.getElementById("authModal")?.classList.remove("hidden"); return; }
    if (!requireVerifiedAccount()) return;
    openPostJobModal("seeker");
  });
  const searchInp = document.getElementById("jobSearchInput");
  searchInp?.addEventListener("input", () => { s.jobsPageLimit = JOBS_BATCH_SIZE; renderJobsListContent(searchInp.value); });
  renderJobsListContent(prevQ);
}

function renderJobsListContent(searchQ = "") {
  const listEl = document.getElementById("jobsListArea");
  if (!listEl) return;
  const { state, t, escapeHtml, getLocalizedText } = core();
  const relTime = core().formatRelativeTime || (() => "");
  const isAr = state.lang === "ar";
  const adminFlag = isAdminOrStaff();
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
    listEl.querySelectorAll(".btn-open-ats").forEach((btn) => btn.addEventListener("click", () => { const found = combined.find((x) => x.id === btn.dataset.id); if (found) openAtsModal(found); }));
    return;
  }

  const dataset = getJobsDatasetForSubTab(s.jobsSubTab);
  if (s.jobsViewMode === "specs" && !s.selectedJobSpec && !q) {
    listEl.innerHTML = `<div class="spec-cards-grid">${SPECIALTY_KEYS.map((k) => `<button class="spec-card-btn" data-speckey="${k}"><span class="spec-card-title">${escapeHtml(t(k))}</span><span class="spec-card-count">${dataset.filter((item) => item.specialty === k).length} ${isAr ? "إعلان" : "items"}</span></button>`).join("")}</div>`;
    listEl.querySelectorAll(".spec-card-btn").forEach((btn) => btn.addEventListener("click", () => { s.selectedJobSpec = btn.dataset.speckey; s.jobsPageLimit = JOBS_BATCH_SIZE; renderJobsListContent(searchQ); }));
    return;
  }

  const specHeaderHtml = s.selectedJobSpec ? `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;background:#EFF6FF;border:1px solid #BFDBFE;padding:9px 12px;border-radius:10px"><strong style="font-size:13px;color:var(--navy)">🗂️ ${escapeHtml(t(s.selectedJobSpec))}</strong><button id="btnBackToSpecs" class="btn-outline btn-sm">${isAr ? "← كل التخصصات" : "← All Sectors"}</button></div>` : "";

  const filtered = sortWithFeaturedFirst(dataset.filter((item) => {
    if (s.selectedJobSpec && item.specialty !== s.selectedJobSpec) return false;
    if (!q) return true;
    const pf = item.portfolio || {};
    return [item.title?.ar, item.title?.en, item.agencyName?.ar, item.agencyName?.en, pf.fullName?.ar, pf.fullName?.en, pf.education?.ar, pf.education?.en, item.country?.ar, item.country?.en, pf.skills?.ar, pf.skills?.en, item.requirements?.ar, item.requirements?.en, t(item.specialty || "specOther")].filter(Boolean).join(" ").toLowerCase().includes(q);
  }));

  if (s.jobsSubTab === "agency") {
    listEl.innerHTML = `${specHeaderHtml}<div id="officeJobsCardsBox"></div>`;
    document.getElementById("btnBackToSpecs")?.addEventListener("click", () => { s.selectedJobSpec = null; renderJobsListContent(searchQ); });
    renderOfficePostsList(document.getElementById("officeJobsCardsBox"), filtered, t("noJobsYet"));
    return;
  }

  if (!filtered.length) {
    listEl.innerHTML = `${specHeaderHtml}<div class="card empty-state"><p>${t("noJobsYet")}</p></div>`;
    document.getElementById("btnBackToSpecs")?.addEventListener("click", () => { s.selectedJobSpec = null; renderJobsListContent(searchQ); });
    return;
  }

  if (s.jobsSubTab === "afaq") {
    const orderedAfaq = [
      ...filtered.filter((j) => !isPostFull(j)),
      ...filtered.filter((j) => isPostFull(j))
    ];
    const visibleAfaq = orderedAfaq.slice(0, s.jobsPageLimit);
    const afaqCountHtml = `<div class="muted-xs" style="margin:0 4px 8px">إجمالي الوظائف: <b>${orderedAfaq.length}</b> (معروض ${visibleAfaq.length})</div>`;
    const afaqLoadMoreHtml = orderedAfaq.length > visibleAfaq.length
      ? `<div class="afaq-load-more-wrap"><button type="button" id="btnJobsLoadMore" class="afaq-load-more-btn">عرض المزيد (+${Math.min(JOBS_BATCH_SIZE, orderedAfaq.length - visibleAfaq.length)}) — متبقي ${orderedAfaq.length - visibleAfaq.length}</button></div>`
      : "";

    listEl.innerHTML = specHeaderHtml + afaqCountHtml + visibleAfaq.map((job) => {
      const applied = s.appliedJobIds.has(job.id);
      const featured = isFeaturedActive(job);
      const isClosed = isPostFull(job);
      const timeStr = job.createdAtMs ? relTime(job.createdAtMs, state.lang) : "";
      const titleStr = getLocalizedText(job.title);
      const salaryStr = getLocalizedText(job.salary).trim();
      return `
        <div class="job-card" style="${featured ? "border-color:#F59E0B;background:#FFFDF7" : isClosed ? "opacity:0.94;background:#F8FAFC" : ""}">
          <div class="job-card-head">
            <div>
              ${featured && !isClosed ? `<span class="featured-ribbon" style="margin-bottom:5px">⭐ إعلان مميز</span>` : ""}
              ${isClosed ? `<span class="status-badge status-approved" style="margin-bottom:5px;display:inline-block">✅ ${isAr ? "تم اكتمال العدد — أُغلق التقديم" : "Full Capacity — Closed"}</span>` : ""}
              <div class="job-title">${escapeHtml(titleStr)}</div>
              <div class="job-company">${escapeHtml(getLocalizedText(job.posterName))} <span class="blue-check">✓</span></div>
            </div>
            ${timeStr ? `<span class="post-time-badge">🕒 ${escapeHtml(timeStr)}</span>` : ""}
          </div>
          <div class="job-tags">
            <span class="job-tag afaq-badge">آفاق | Afaq</span>
            <span class="job-tag">${escapeHtml(t(job.specialty || "specOther"))}</span>
            <span class="job-tag">🌍 ${escapeHtml(getLocalizedText(job.country))}</span>
            ${salaryStr ? `<span class="job-tag salary">💰 ${escapeHtml(salaryStr)}</span>` : ""}
          </div>
          <div class="job-desc">${escapeHtml(getLocalizedText(job.requirements))}</div>
          <div class="actions-row">
            ${isClosed
              ? `<span class="muted-xs" style="color:#15803D;font-weight:800">✓ ${isAr ? "تم اكتمال العدد وإغلاق هذه الوظيفة بنجاح" : "Position successfully filled"}</span>`
              : `${applied ? `<span class="verified-pill">${t("appliedBadge")}</span>` : `<button class="btn-primary btn-sm btn-apply-afaq" data-id="${job.id}">${t("applyNow")}</button>`}
                 <button class="btn-report-sm btn-rep-job" data-id="${job.id}" data-title="${escapeHtml(titleStr)}" data-owner="${job.posterId || "ADMIN"}">🚩 ${isAr ? "إبلاغ" : "Report"}</button>`}
            ${adminFlag && !job.isSeed ? `<button class="btn-outline btn-sm btn-toggle-full-job" data-id="${job.id}" data-full="${isClosed ? "1" : "0"}">${isClosed ? "🟢 إعادة فتح التقديم" : "✅ تم اكتمال العدد"}</button>` : ""}
            ${isSuperAdmin() && !job.isSeed && !featured && !isClosed ? `<button class="btn-gold btn-sm btn-feat-job" data-id="${job.id}" data-title="${escapeHtml(titleStr)}">⭐ تمييز</button>` : ""}
            ${isSuperAdmin() && !job.isSeed ? `<button class="btn-danger-outline btn-del-job" data-id="${job.id}">${t("deleteBtn")}</button>` : ""}
          </div>
        </div>
      `;
    }).join("") + afaqLoadMoreHtml;

    document.getElementById("btnBackToSpecs")?.addEventListener("click", () => { s.selectedJobSpec = null; renderJobsListContent(searchQ); });
    document.getElementById("btnJobsLoadMore")?.addEventListener("click", () => { s.jobsPageLimit += JOBS_BATCH_SIZE; renderJobsListContent(searchQ); });
    listEl.querySelectorAll(".btn-apply-afaq").forEach((btn) => btn.addEventListener("click", () => handleApply(btn.dataset.id, "afaq", btn)));
    listEl.querySelectorAll(".btn-toggle-full-job").forEach((btn) => btn.addEventListener("click", () => togglePostFullStatus("jobs", btn.dataset.id, btn.dataset.full === "1")));
    listEl.querySelectorAll(".btn-feat-job").forEach((btn) => btn.addEventListener("click", () => openFeaturePlanModal("jobs", btn.dataset.id, btn.dataset.title)));
    listEl.querySelectorAll(".btn-rep-job").forEach((btn) => btn.addEventListener("click", () => openReportModal({ targetType: "afaq_job", targetId: btn.dataset.id, targetTitle: btn.dataset.title, targetOwnerId: btn.dataset.owner, targetCollection: "jobs" })));
    listEl.querySelectorAll(".btn-del-job").forEach((btn) => btn.addEventListener("click", async () => {
      const ok = await core().showConfirm({ title: t("deleteBtn"), bodyHtml: t("confirmDeleteJob") });
      if (!ok) return;
      await deleteDoc(doc(db, "jobs", btn.dataset.id));
      core().showToast(t("deletedSuccess"));
      await loadAllData();
    }));
    return;
  }

  const visibleList = filtered.slice(0, s.jobsPageLimit);
  const countLineHtml = `<div class="muted-xs" style="margin:0 4px 8px">إجمالي النتائج: <b>${filtered.length}</b> (معروض ${visibleList.length})</div>`;
  const loadMoreHtml = filtered.length > visibleList.length
    ? `<div class="afaq-load-more-wrap"><button type="button" id="btnJobsLoadMore" class="afaq-load-more-btn">عرض المزيد (+${Math.min(JOBS_BATCH_SIZE, filtered.length - visibleList.length)}) — متبقي ${filtered.length - visibleList.length}</button></div>`
    : "";

  // تبويب الباحثون عن عمل (مفتوح للجميع + تحميل تدريجي 25 + معاينة البروفايل للإدارة)
  listEl.innerHTML = specHeaderHtml + countLineHtml + visibleList.map((sk, idx) => {
    const pf = sk.portfolio || {};
    const name = escapeHtml(getLocalizedText(pf.fullName) || getLocalizedText(sk.posterName));
    const titleStr = getLocalizedText(sk.title);
    const phone = sk.phone || pf.phone || "";
    const email = sk.email || pf.email || "";
    const prefs = sk.contactPrefs || { whatsapp: Boolean(phone), gmail: Boolean(email), phone: Boolean(phone), chat: true };
    const isMine = adminFlag || (!sk.isSeed && sk.posterId === state.user?.uid);
    const featured = isFeaturedActive(sk);
    const isFull = isPostFull(sk);
    const timeStr = sk.createdAtMs ? relTime(sk.createdAtMs, state.lang) : "";
    return `
      <div class="job-card" style="${isFull ? "opacity:0.93;background:#F8FAFC" : featured ? "border-color:#F59E0B;background:#FFFDF7" : ""}">
        <div class="job-card-head">
          <div>
            ${featured && !isFull ? `<span class="featured-ribbon" style="margin-bottom:5px">⭐ إعلان باحث مميز</span>` : ""}
            ${isFull ? `<span class="status-badge status-approved" style="margin-bottom:5px;display:inline-block">✅ ${isAr ? "تم التوظيف / اكتمال العدد" : "Hired / Unavailable"}</span>` : ""}
            <div class="job-title">${escapeHtml(titleStr)}</div>
            <div class="job-company">
              👤 ${name}${pf.education ? ` • ${escapeHtml(getLocalizedText(pf.education))}` : ""}
              ${adminFlag && !sk.isSeed && sk.posterId ? `<button type="button" class="btn-outline btn-xs btn-inspect-seeker" data-uid="${sk.posterId}" data-uname="${name}" style="margin-inline-start:6px;padding:2px 7px;font-size:11px">👤 بروفايل الحساب</button>` : ""}
            </div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px"><button class="btn-outline btn-sm btn-view-sk-cv" data-idx="${idx}">${t("viewCVBtn")}</button>${timeStr ? `<span class="post-time-badge">🕒 ${escapeHtml(timeStr)}</span>` : ""}</div>
        </div>
        <div class="job-tags"><span class="job-tag">${escapeHtml(t(sk.specialty || "specOther"))}</span><span class="job-tag">📍 ${escapeHtml(getLocalizedText(sk.country))}</span><span class="job-tag salary">⭐ ${escapeHtml(getLocalizedText(sk.salary))}</span></div>
        <div class="job-desc">${escapeHtml(getLocalizedText(sk.requirements))}</div>
        <div class="contact-actions-bar">
          ${!isFull ? `
            <button class="btn-contact btn-chat btn-start-chat" data-uid="${sk.posterId}" data-name="${name}">💬 ${t("contactChat")}</button>
            ${prefs.whatsapp && phone ? `<a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(phone, `مرحباً ${name} - بخصوص إعلانك على منصة آفاق`)}">🟢 ${t("contactWhatsApp")}</a>` : ""}
            ${prefs.gmail && email ? `<a class="btn-contact btn-mail" href="mailto:${escapeHtml(email)}">✉️ ${t("contactGmail")}</a>` : ""}
            ${prefs.phone && phone ? `<a class="btn-contact btn-call" href="tel:${escapeHtml(phone)}">📞 ${escapeHtml(phone)}</a>` : ""}
          ` : `<span class="muted-xs" style="color:#15803D;font-weight:800">✓ ${isAr ? "تم توظيف هذا المرشح / إغلاق الإعلان" : "Candidate hired / closed"}</span>`}
          ${!isMine && !sk.isSeed && !isFull ? `<button class="btn-report-sm btn-rep-seeker" data-id="${sk.id}" data-title="${escapeHtml(titleStr)} (${name})" data-owner="${sk.posterId || ""}">🚩 ${isAr ? "إبلاغ" : "Report"}</button>` : ""}
          ${isMine && !sk.isSeed ? `<button class="btn-outline btn-sm btn-toggle-full-sk" data-id="${sk.id}" data-full="${isFull ? "1" : "0"}">${isFull ? "🟢 إعادة التنشيط" : "✅ تم اكتمال العدد"}</button>` : ""}
          ${isMine && !sk.isSeed && !featured && !isFull ? `<button class="btn-gold btn-sm btn-feat-sk" data-id="${sk.id}" data-title="${escapeHtml(titleStr)}">⭐ تمييز</button>` : ""}
          ${isMine && !sk.isSeed ? `<button class="btn-danger-outline btn-del-seeker" data-id="${sk.id}">${t("deleteBtn")}</button>` : ""}
        </div>
      </div>
    `;
  }).join("") + loadMoreHtml;

  document.getElementById("btnBackToSpecs")?.addEventListener("click", () => { s.selectedJobSpec = null; renderJobsListContent(searchQ); });
  document.getElementById("btnJobsLoadMore")?.addEventListener("click", () => { s.jobsPageLimit += JOBS_BATCH_SIZE; renderJobsListContent(searchQ); });
  listEl.querySelectorAll(".btn-inspect-seeker").forEach((btn) => btn.addEventListener("click", () => openUserProfileInspectModal(btn.dataset.uid, btn.dataset.uname)));
  listEl.querySelectorAll(".btn-view-sk-cv").forEach((btn) => btn.addEventListener("click", () => { const sk = visibleList[Number(btn.dataset.idx)]; if (sk?.portfolio) openSingleCVPreview(sk.portfolio, sk.email || "", sk.afaqCertificates || [], sk.posterId || ""); }));
  listEl.querySelectorAll(".btn-start-chat").forEach((btn) => btn.addEventListener("click", () => startDirectChat(btn.dataset.uid, btn.dataset.name)));
  listEl.querySelectorAll(".btn-toggle-full-sk").forEach((btn) => btn.addEventListener("click", () => togglePostFullStatus("jobs", btn.dataset.id, btn.dataset.full === "1")));
  listEl.querySelectorAll(".btn-feat-sk").forEach((btn) => btn.addEventListener("click", () => openFeaturePlanModal("jobs", btn.dataset.id, btn.dataset.title)));
  listEl.querySelectorAll(".btn-rep-seeker").forEach((btn) => btn.addEventListener("click", () => openReportModal({ targetType: "seeker_post", targetId: btn.dataset.id, targetTitle: btn.dataset.title, targetOwnerId: btn.dataset.owner, targetCollection: "jobs" })));
  listEl.querySelectorAll(".btn-del-seeker").forEach((btn) => btn.addEventListener("click", async () => {
    const ok = await core().showConfirm({ title: t("deleteBtn"), bodyHtml: t("confirmDeleteJob") });
    if (!ok) return;
    await deleteDoc(doc(db, "jobs", btn.dataset.id));
    core().showToast(t("deletedSuccess"));
    await loadAllData();
  }));
}

function openPostJobModal(mode, defaultOfficeType = "", defaultFeaturedDays = 0) {
  if (!requireVerifiedAccount()) return;
  const { t, state } = core();
  const role = state.userData?.role || "seeker";
  if (mode === "office" && !canPostOfficeAd(defaultOfficeType)) {
    core().showToast("النشر المباشر متاح لمكاتب إلحاق العمالة وشركات السياحة الموثّقة فقط (الشركات تطلب عمالة من آفاق).");
    return;
  }
  if (mode === "seeker" && role !== "seeker" && !isSuperAdmin()) {
    core().showToast("إعلانات الباحثين عن عمل مخصصة لحسابات الأفراد والباحثين عن عمل فقط.");
    return;
  }
  const cur = getCurrency();
  s.postModalMode = mode;
  document.getElementById("postJobModalTitle").textContent = t(mode === "afaq" ? "postAfaqJobBtn" : mode === "office" ? "postOfficeAdBtn" : "postSeekerBtn");
  document.getElementById("lblJobRole").textContent = t("jobRoleLabel");
  document.getElementById("inpJobRole").placeholder = t("searchProfessionsPlaceholder");
  document.getElementById("lblJobSpec").textContent = t("specialtyLabel");
  document.getElementById("inpJobSpec").innerHTML = SPECIALTY_KEYS.map((k) => `<option value="${k}">${t(k)}</option>`).join("");
  document.getElementById("lblJobCountry").textContent = t("countryLabel");
  document.getElementById("lblJobSalary").textContent = mode === "seeker" ? t("experienceYears") : t("salaryLabel");
  document.getElementById("lblJobReqs").textContent = t("requirementsLabel");
  document.getElementById("btnSubmitJob").textContent = t("publishJob");
  document.getElementById("officeTypePostWrap").classList.toggle("hidden", !(mode === "office" && isSuperAdmin()));
  document.getElementById("selFeaturePlanOnPost").innerHTML = `
    <option value="0">نشر عادي (مجاني)</option>
    <option value="7">⭐ تمييز لمدة 7 أيام (${isSuperAdmin() ? "مجاني للإدارة" : `${getFeaturedPlanPrice(7)} ${cur} من المحفظة`})</option>
    <option value="30">👑 تمييز لمدة 30 يوم / شهر (${isSuperAdmin() ? "مجاني للإدارة" : `${getFeaturedPlanPrice(30)} ${cur} من المحفظة`})</option>
  `;
  document.getElementById("seekerContactOpts").classList.toggle("hidden", mode !== "seeker");
  document.getElementById("lblChatAlwaysOn").textContent = t("chatAlwaysOnNote");
  document.getElementById("lblShowWa").textContent = t("showWhatsAppOpt");
  document.getElementById("lblShowMail").textContent = t("showGmailOpt");
  document.getElementById("lblShowPhone").textContent = t("showPhoneOpt");
  document.getElementById("postJobForm").reset();
  if (defaultFeaturedDays) document.getElementById("selFeaturePlanOnPost").value = String(defaultFeaturedDays);
  if (defaultOfficeType) { const sel = document.getElementById("inpPostOfficeType"); if (sel) sel.value = defaultOfficeType; }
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
  if (!requireVerifiedAccount()) return;
  const { state, t, createBilingualText, showToast, sendNotification } = core();
  const cur = getCurrency();
  const featDays = Number(document.getElementById("selFeaturePlanOnPost")?.value || 0);
  const wantFeature = featDays > 0;
  const fPrice = wantFeature ? getFeaturedPlanPrice(featDays) : 0;

  const btn = document.getElementById("btnSubmitJob");
  btn.disabled = true;
  btn.textContent = t("translatingSaving");

  try {
    const uRef = doc(db, "users", state.user.uid);
    const uSnap = await getDoc(uRef);
    const liveBal = Number(uSnap.exists() ? (uSnap.data()?.balanceEGP || 0) : (state.userData?.balanceEGP || 0));

    if (wantFeature && !isSuperAdmin() && fPrice > 0 && liveBal < fPrice) {
      const deficit = Math.max(1, fPrice - liveBal);
      document.getElementById("postJobModal").classList.add("hidden");
      showToast(`رصيدك (${liveBal} ${cur}) غير كافٍ للتمييز (${fPrice} ${cur}) — جاري تحويلك لشحن ${deficit} ${cur} 💳`);
      openWalletWithPrefill(deficit, `تمييز إعلان (${featDays} يوم)`);
      return;
    }

    const [titleBi, countryBi, salaryBi, reqsBi] = await Promise.all([
      createBilingualText(document.getElementById("inpJobRole").value),
      createBilingualText(document.getElementById("inpJobCountry").value),
      createBilingualText(document.getElementById("inpJobSalary").value),
      createBilingualText(document.getElementById("inpJobReqs").value)
    ]);
    const spec = document.getElementById("inpJobSpec").value;
    const featureFields = wantFeature ? { featured: true, featuredUntilMs: Date.now() + featDays * 24 * 60 * 60 * 1000 } : { featured: false, featuredUntilMs: 0 };

    if (wantFeature && !isSuperAdmin() && fPrice > 0) {
      const newBal = liveBal - fPrice;
      await updateDoc(uRef, { balanceEGP: newBal });
      state.userData.balanceEGP = newBal;
      try {
        await addDoc(collection(db, "wallet_requests"), {
          requestType: "subscription_payment", userId: state.user.uid, userEmail: state.user.email,
          userName: state.userData?.name || "", amountEGP: fPrice, method: "wallet",
          reference: `FEATURE-AD (${featDays}d)`, status: "approved", createdAt: serverTimestamp(), createdAtMs: Date.now()
        });
      } catch (_) {}
      core().refreshAccountUI();
      sendNotification({
        userId: "ADMIN", type: "ad_featured",
        titleAr: `إعلان مميز جديد (${featDays} يوم) ⭐`, titleEn: `New Featured Ad (${featDays}d) ⭐`,
        bodyAr: `${state.userData?.name || state.user.email} نشر إعلان (${titleBi.ar}) مميزاً بـ ${fPrice} ${cur}.`,
        bodyEn: `${state.userData?.name || state.user.email} featured (${titleBi.en}).`,
        route: { tab: "account", subTab: "admin", adminTab: "wallet" }
      });
    }

    if (s.postModalMode === "office") {
      const oType = isSuperAdmin() ? document.getElementById("inpPostOfficeType").value : (state.userData?.role || "agency");
      await addDoc(collection(db, "agency_posts"), {
        officeType: oType, agencyId: state.user.uid, posterId: state.user.uid,
        agencyName: state.userData?.companyName || await createBilingualText(state.userData?.name || state.user.email),
        agencyVerified: isSuperAdmin() || Boolean(state.userData?.verified),
        specialty: spec, title: titleBi, country: countryBi, salary: salaryBi, requirements: reqsBi,
        isFull: false, ...featureFields, createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
    } else if (s.postModalMode === "afaq") {
      await addDoc(collection(db, "jobs"), {
        category: "afaq", posterId: state.user.uid, posterName: { ar: "منصة آفاق | Afaq", en: "Afaq Platform" }, posterVerified: true,
        specialty: spec, title: titleBi, country: countryBi, salary: salaryBi, requirements: reqsBi,
        isFull: false, ...featureFields, createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
    } else {
      const pf = state.userData?.portfolio || {
        fullName: await createBilingualText(state.userData?.name || state.user.email),
        jobTitle: titleBi, specialty: spec, experienceYears: 0, city: countryBi,
        phone: state.userData?.portfolio?.phone || "", passportStatus: "valid", bio: reqsBi, skills: { ar: "", en: "" }, experiences: [], certificates: []
      };
      await addDoc(collection(db, "jobs"), {
        category: "seeker", posterId: state.user.uid, posterName: pf.fullName,
        specialty: spec, title: titleBi, country: countryBi, salary: salaryBi, requirements: reqsBi,
        phone: pf.phone || "", email: state.user.email,
        contactPrefs: { chat: true, whatsapp: document.getElementById("chkShowWa").checked, gmail: document.getElementById("chkShowMail").checked, phone: document.getElementById("chkShowPhone").checked },
        portfolio: pf, afaqCertificates: mergeUserCertificates(state.userData?.afaqCertificates || []),
        isFull: false, ...featureFields, createdAt: serverTimestamp(), createdAtMs: Date.now()
      });
    }
    document.getElementById("postJobModal").classList.add("hidden");
    showToast(t("jobPublished"));
    await loadAllData();
  } catch (err) { showToast(err.message); } finally { btn.disabled = false; btn.textContent = t("publishJob"); }
}

async function handleApply(itemId, source, btnEl) {
  const { state, t, showToast, sendNotification } = core();
  if (!state.user || !state.userData) { showToast(t("loginRequired")); document.getElementById("authModal")?.classList.remove("hidden"); return; }
  if (!requireVerifiedAccount()) return;
  const pf = state.userData.portfolio;
  if (!pf || !pf.jobTitle || !pf.phone) { showToast(t("completePortfolioFirst")); openAccountWithTab("portfolio"); return; }
  const allTargets = source === "agency" ? [...s.agencyPosts, ...SEED_AGENCY_POSTS] : [...s.jobs, ...SEED_AFAQ_JOBS];
  const item = allTargets.find((x) => x.id === itemId);
  if (!item) return;
  if (isPostFull(item)) { showToast("✅ تم اكتمال العدد — أُغلق التقديم على هذا الإعلان."); return; }

  btnEl.disabled = true;
  try {
    await setDoc(doc(db, "applications", `${itemId}_${state.user.uid}`), {
      jobId: itemId, source, jobTitle: item.title, companyName: item.agencyName || item.posterName || { ar: "منصة آفاق", en: "Afaq" },
      posterId: item.posterId || "afaq-admin", applicantId: state.user.uid, applicantEmail: state.user.email,
      portfolioSnapshot: pf, afaqCertificates: mergeUserCertificates(state.userData?.afaqCertificates || []),
      status: "new", agencyNote: "", createdAt: serverTimestamp(), createdAtMs: Date.now()
    });
    sendNotification({
      userId: source === "afaq" ? "ADMIN" : (item.posterId || "ADMIN"), type: "new_application",
      titleAr: "متقدم جديد أرسل الـ CV", titleEn: "New Job Applicant Received",
      bodyAr: `${state.userData?.name || state.user.email} قدّم على: ${item.title?.ar || ""}`, bodyEn: `${state.userData?.name || state.user.email} applied for: ${item.title?.en || ""}`,
      route: { tab: "jobs", jobsTab: "ats" }
    });
    showToast(t("applySuccess"));
    await loadAllData();
  } catch (err) { showToast(err.message); btnEl.disabled = false; }
}

function renderRequestsTab() {
  const tab = document.getElementById("tab-requests");
  if (!tab) return;
  const { state, t, escapeHtml, getLocalizedText, showToast } = core();
  const cur = getCurrency();
  if (!state.user || !state.userData) {
    tab.innerHTML = `<div class="card empty-state"><h2>📋 ${t("accTabRequests")}</h2><p style="margin:10px 0 14px">${t("loginPrompt")}</p><button id="btnReqLogin" class="btn-primary">${t("login")}</button></div>`;
    document.getElementById("btnReqLogin")?.addEventListener("click", () => document.getElementById("authModal")?.classList.remove("hidden"));
    return;
  }

  const myPosts = [...s.agencyPosts.filter((p) => p.posterId === state.user.uid).map((p) => ({ ...p, _col: "agency_posts" })), ...s.jobs.filter((j) => j.posterId === state.user.uid).map((j) => ({ ...j, _col: "jobs" }))].sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  const bookings = s.myWalletRequests.filter((w) => w.requestType === "course_booking");
  const hardcopyReqs = s.myWalletRequests.filter((w) => w.requestType === "cert_hardcopy");
  const walletOps = s.myWalletRequests.filter((w) => !["course_booking", "cert_hardcopy"].includes(w.requestType));
  const manpowerReqs = s.myAgencyRequests.filter((r) => r.requestType === "manpower");
  const verifyReqs = s.myAgencyRequests.filter((r) => r.requestType === "office_verify");
  const myCourses = s.homePosts.filter((c) => (c.type === "course" || c.category === "courses") && c.trainerId === state.user.uid);

  if (!myPosts.length && !s.myApplications.length && !bookings.length && !hardcopyReqs.length && !walletOps.length && !manpowerReqs.length && !verifyReqs.length && !myCourses.length) {
    tab.innerHTML = `<div class="card empty-state"><h2>📋 ${t("accTabRequests")}</h2><p style="margin-top:8px">${t("noMyRequestsYet")}</p></div>`;
    return;
  }

  tab.innerHTML = `
    <h2 style="font-size:17px;color:var(--navy);margin-bottom:10px">📋 ${t("accTabRequests")}</h2>
    ${myCourses.length ? `<div class="section-card" style="margin-top:0"><div class="section-title">🎓 ${t("myTrainerCoursesSection")} (${myCourses.length})</div>${myCourses.map((c) => {
      const isOff = c.deliveryMode === "offline" || c.deliveryMode === "hybrid";
      const isFull = isPostFull(c);
      return `
      <div class="applicant-card" style="margin-top:8px">
        <div class="applicant-head">
          <div>
            <div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(c.title))}</div>
            <div class="muted-xs">👨‍🏫 ${escapeHtml(formatCourseProviderLine(c))} • ${escapeHtml(formatCourseModeLine(c))}</div>
            <div class="muted-xs">${c.priceEGP} ${cur} • 📅 ${escapeHtml(c.startDate || "")} ${c.timeFrom ? `⏰ ${escapeHtml(c.timeFrom)}` : ""}${c.depositPaidEGP ? ` • جدية: ${c.depositPaidEGP} ${cur}` : ""}</div>
            ${c.fundsFrozen ? `<div class="muted-xs" style="color:#dc2626;font-weight:800">🔒 الرصيد المعلّق للكورس مجمّد مؤقتاً لمراجعة الإدارة</div>` : ""}
          </div>
          ${c.cancelled ? `<span class="status-badge status-cancelled">ملغي</span>` : isFull ? `<span class="status-badge status-approved">✅ تم اكتمال العدد</span>` : getReqStatusBadge(c.approvalStatus || "pending")}
        </div>
        ${c.approvalStatus === "approved" && !c.cancelled ? `<div class="actions-row" style="flex-wrap:wrap">
          <button class="btn-primary btn-sm btn-open-crs-dash" data-cid="${c.id}">📋 المتدربون (أرقام الواتساب) والشهادات</button>
          ${isOff ? `<button class="btn-gold btn-sm btn-open-host-offmedia" data-cid="${c.id}" data-ctitle="${escapeHtml(getLocalizedText(c.title))}">📸 صور وفيديو الأوفلاين</button>` : ""}
          <button class="btn-outline btn-sm btn-toggle-full-crs" data-cid="${c.id}" data-full="${isFull ? "1" : "0"}">${isFull ? "🟢 إعادة فتح الحجز" : "✅ تم اكتمال العدد"}</button>
        </div>` : ""}
      </div>`;
    }).join("")}</div>` : ""}

    ${bookings.length ? `<div class="section-card"><div class="section-title">🎓 ${t("myBookingsSection")}</div>${bookings.map((w) => {
      const isPending = w.status === "pending";
      const isApproved = w.status === "approved";
      const linkedCrs = getEffectiveCourses().find((c) => c.id === w.courseId) || { startDate: w.courseStartDate, timeFrom: w.courseTimeFrom || "20:00", startAtMs: w.courseStartAtMs || 0 };
      const regClosed = isCourseRegistrationClosed(linkedCrs);
      const allowedCancel = w.status !== "cancelled" && w.status !== "rejected" && canCancelAtLeast24hBefore(linkedCrs) && w.attendanceStatus !== "attended";
      return `
        <div class="applicant-card" style="margin-top:8px">
          <div class="applicant-head">
            <div>
              <div style="font-weight:800;color:var(--navy)">${escapeHtml(w.courseTitle)}</div>
              <div class="muted-xs">${w.amountEGP} ${cur} • ${t("courseStarts")} ${escapeHtml(w.courseStartDate || "-")}</div>
              ${w.studentNameEn ? `<div class="muted-xs" dir="ltr" style="text-align:start">Cert Name: ${escapeHtml(w.studentNameEn)}</div>` : ""}
              ${w.whatsappPhone ? `<div class="muted-xs" style="color:#15803D;font-weight:700" dir="ltr" style="text-align:start">🟢 WhatsApp: ${escapeHtml(w.whatsappPhone)}</div>` : ""}
            </div>
            ${isPending ? `<span class="status-badge status-pending">${regClosed ? "تم — أُغلق الاشتراك" : "حجز مبدئي لحين الشحن"}</span>` : getReqStatusBadge(w.status)}
          </div>
          ${isApproved ? `<div class="note-box" style="margin:6px 0;font-size:12px">🟢 تم تأكيد اشتراكك بنجاح؛ ستتم إضافتك إلى <b>جروب واتساب الكورس</b> عبر رقم الواتساب المسجل لديك لمتابعة المحاضرات والتفاصيل.</div>` : ""}
          <div class="actions-row" style="flex-wrap:wrap">
            ${isPending && !regClosed ? `<button class="btn-gold btn-sm btn-pay-pending-booking" data-wid="${w.id}">💳 دفع وتأكيد الحجز الآن (${w.amountEGP} ${cur})</button>` : ""}
            ${isApproved ? `<button class="btn-primary btn-sm btn-ask-course-wa" data-title="${escapeHtml(w.courseTitle || "")}">💬 استفسار عن جروب الواتساب</button>` : ""}
            ${w.certificateCode ? `<button class="btn-gold btn-sm btn-open-booking-cert" data-code="${escapeHtml(w.certificateCode)}">🏅 عرض وطباعة الشهادة (A4)</button>` : ""}
            ${isApproved ? `<button class="btn-report-sm btn-rep-booked-crs" data-cid="${w.courseId || ""}" data-title="${escapeHtml(w.courseTitle || "")}" data-owner="${w.trainerId || ""}">🚩 إبلاغ</button>` : ""}
            ${allowedCancel ? `<button class="btn-danger-outline btn-cancel-my-booking" data-wid="${w.id}">${w.paidFromWallet && isApproved ? `إلغاء الحجز (استرداد 85% — خصم 15%)` : t("cancelBookingFreeBtn")}</button>` : ""}
          </div>
        </div>`;
    }).join("")}</div>` : ""}

    ${manpowerReqs.length ? `<div class="section-card"><div class="section-title">🤝 ${t("myManpowerReqsSection")}</div>${manpowerReqs.map((m) => `
      <div class="applicant-card" style="margin-top:8px">
        <div class="applicant-head">
          <div>
            <div style="font-weight:800;color:var(--navy)">${escapeHtml(m.neededSpec)} (×${m.count || 1})</div>
            <div class="muted-xs">${escapeHtml(m.companyName)}</div>
          </div>
          ${getReqStatusBadge(m.status)}
        </div>
        ${m.adminNote ? `<div class="note-box"><strong>ملاحظة إدارة آفاق:</strong> ${escapeHtml(m.adminNote)}</div>` : ""}
        <div class="actions-row" style="margin-top:6px">
          <button class="btn-primary btn-sm btn-open-my-mp-chat" data-mpid="${m.id}">💬 شات متابعة الطلب مع إدارة آفاق</button>
        </div>
      </div>`).join("")}</div>` : ""}

    ${hardcopyReqs.length ? `<div class="section-card"><div class="section-title">📦 طلبات الشهادات الورقية</div>${hardcopyReqs.map((h) => `
      <div class="applicant-card" style="margin-top:8px">
        <div class="applicant-head"><div><div style="font-weight:800;color:var(--navy)">🏅 ${escapeHtml(h.courseTitle)} (${escapeHtml(h.certCode)})</div><div class="muted-xs">📍 ${escapeHtml(h.city)} — ${escapeHtml(h.address)} • 📞 ${escapeHtml(h.phone)} • 💰 ${h.amountEGP} ${cur}</div></div>${h.status === "pending" ? `<span class="status-badge status-pending">انتظار تأكيد دفع المبلغ</span>` : `<span class="status-badge status-approved">مدفوع — جاري التجهيز للشحن ✓</span>`}</div>
        ${h.status === "pending" ? `<div class="actions-row"><button class="btn-gold btn-sm btn-pay-pending-hc" data-hid="${h.id}">💳 دفع وتأكيد الشهادة الورقية (${h.amountEGP} ${cur})</button></div>` : ""}
      </div>`).join("")}</div>` : ""}

    ${myPosts.length ? `<div class="section-card"><div class="section-title">📢 منشوراتي وإعلاناتي (${myPosts.length})</div>${myPosts.map((p) => {
      const featured = isFeaturedActive(p);
      const isFull = isPostFull(p);
      return `<div class="applicant-card" style="margin-top:8px"><div class="applicant-head"><div><div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(p.title))}</div><div class="muted-xs">📍 ${escapeHtml(getLocalizedText(p.country))} • ${formatDateShort(p.createdAtMs)}</div></div>${isFull ? `<span class="status-badge status-approved">✅ تم اكتمال العدد</span>` : featured ? `<span class="featured-ribbon">⭐ مميز حتى ${formatDateShort(p.featuredUntilMs)}</span>` : `<span class="status-badge status-new">عادي</span>`}</div><div class="actions-row">${!featured && !isFull ? `<button class="btn-gold btn-sm btn-req-feature" data-col="${p._col}" data-id="${p.id}" data-title="${escapeHtml(getLocalizedText(p.title))}">⭐ تمييز الإعلان</button>` : ""}<button class="btn-outline btn-sm btn-req-togglefull" data-col="${p._col}" data-id="${p.id}" data-full="${isFull ? "1" : "0"}">${isFull ? "🟢 إعادة الفتح" : "✅ تم اكتمال العدد"}</button><button class="btn-danger-outline btn-req-delpost" data-col="${p._col}" data-id="${p.id}">${t("deleteBtn")}</button></div></div>`;
    }).join("")}</div>` : ""}

    ${s.myApplications.length ? `<div class="section-card"><div class="section-title">${t("myAppsSection")}</div>${s.myApplications.map((a) => `<div class="applicant-card" style="margin-top:8px"><div class="applicant-head"><div><div style="font-weight:800;color:var(--navy)">${escapeHtml(getLocalizedText(a.jobTitle))}</div><div class="muted-xs">${t("postedBy")} ${escapeHtml(getLocalizedText(a.companyName))}</div></div>${getReqStatusBadge(a.status)}</div>${a.agencyNote ? `<div class="note-box"><strong>${t("interviewNoteLabel")}</strong> ${escapeHtml(a.agencyNote)}</div>` : ""}</div>`).join("")}</div>` : ""}

    ${walletOps.length ? `<div class="section-card"><div class="section-title">${t("myWalletReqsSection")}</div>${walletOps.map((w) => `<div class="applicant-card" style="margin-top:8px"><div class="applicant-head"><div><div style="font-weight:800;color:var(--navy)">${w.requestType === "withdrawal" ? "⬇️ سحب" : w.requestType === "course_deposit" || w.requestType === "trainer_course_deposit" ? "🎓 جدية كورس" : w.requestType === "subscription_payment" ? "⭐ اشتراك / تمييز" : "⬆️ إيداع"}: ${w.amountEGP} ${cur}</div><div class="muted-xs">${escapeHtml(w.method || "")} • ${escapeHtml(w.reference || w.destination || "")}</div></div>${getReqStatusBadge(w.status)}</div></div>`).join("")}</div>` : ""}

    ${verifyReqs.length ? `<div class="section-card"><div class="section-title">${t("myVerifyReqsSection")}</div>${verifyReqs.map((v) => `<div class="applicant-card" style="margin-top:8px"><div class="applicant-head"><div><div style="font-weight:800;color:var(--navy)">${v.isRenewal ? "🔄 تجديد: " : ""}${escapeHtml(v.officeName || t("accTabVerify"))}</div><div class="muted-xs">${v.hasManualEdits ? t("adminEditedBadge") : t("adminNoEditBadge")}</div></div>${getReqStatusBadge(v.status)}</div></div>`).join("")}</div>` : ""}
  `;

  tab.querySelectorAll(".btn-open-crs-dash").forEach((btn) => btn.addEventListener("click", () => { const c = myCourses.find((x) => x.id === btn.dataset.cid); if (c) openTrainerAttendanceDashboard(c, getCoursesCtx()); }));
  tab.querySelectorAll(".btn-open-host-offmedia").forEach((btn) => btn.addEventListener("click", () => window.AfaqOfflineMedia?.open(btn.dataset.cid, btn.dataset.ctitle, { isAdmin: false })));
  tab.querySelectorAll(".btn-toggle-full-crs").forEach((btn) => btn.addEventListener("click", () => togglePostFullStatus("home_posts", btn.dataset.cid, btn.dataset.full === "1")));
  tab.querySelectorAll(".btn-open-my-mp-chat").forEach((btn) => btn.addEventListener("click", () => {
    const m = manpowerReqs.find((x) => x.id === btn.dataset.mpid);
    if (m) openOrCreateManpowerChat(m, true);
  }));
  tab.querySelectorAll(".btn-pay-pending-booking").forEach((btn) => btn.addEventListener("click", () => { const w = bookings.find((x) => x.id === btn.dataset.wid); if (w) confirmPendingCourseBooking(w, getCoursesCtx()); }));
  tab.querySelectorAll(".btn-ask-course-wa").forEach((btn) => btn.addEventListener("click", () => openInquiryChat(`استفسار بخصوص جروب الواتساب لكورس: ${btn.dataset.title}`)));
  tab.querySelectorAll(".btn-open-booking-cert").forEach((btn) => btn.addEventListener("click", async () => {
    const code = btn.dataset.code;
    let cert = s.myCertificates.find((x) => x.code === code);
    if (!cert) { const snap = await getDoc(doc(db, "certificates", code)); if (snap.exists()) cert = snap.data(); }
    if (cert) openCertificateA4Modal(cert, getCoursesCtx());
  }));
  tab.querySelectorAll(".btn-rep-booked-crs").forEach((btn) => btn.addEventListener("click", () => openReportModal({ targetType: "course", targetId: btn.dataset.cid, targetTitle: btn.dataset.title, targetOwnerId: btn.dataset.owner, targetCollection: "home_posts" })));
  tab.querySelectorAll(".btn-pay-pending-hc").forEach((btn) => btn.addEventListener("click", () => { const h = hardcopyReqs.find((x) => x.id === btn.dataset.hid); if (h) payPendingHardcopyRequest(h, getCoursesCtx()); }));
  tab.querySelectorAll(".btn-req-feature").forEach((btn) => btn.addEventListener("click", () => openFeaturePlanModal(btn.dataset.col, btn.dataset.id, btn.dataset.title)));
  tab.querySelectorAll(".btn-req-togglefull").forEach((btn) => btn.addEventListener("click", () => togglePostFullStatus(btn.dataset.col, btn.dataset.id, btn.dataset.full === "1")));
  tab.querySelectorAll(".btn-req-delpost").forEach((btn) => btn.addEventListener("click", async () => {
    const ok = await core().showConfirm({ title: t("deleteBtn"), bodyHtml: t("confirmDeleteJob") });
    if (!ok) return;
    await deleteDoc(doc(db, btn.dataset.col, btn.dataset.id));
    showToast(t("deletedSuccess"));
    await loadAllData();
  }));
  tab.querySelectorAll(".btn-cancel-my-booking").forEach((btn) => btn.addEventListener("click", () => {
    const w = bookings.find((x) => x.id === btn.dataset.wid);
    if (w) handleTraineeCancelBooking(w, getCoursesCtx());
  }));
}

async function loadAllData() {
  renderHomeTab();
  renderAgenciesTab();
  renderRequestsTab();
  renderJobsTab();
  renderChatTab();
  renderAccountExtras();

  try {
    const [homeSnap, agPagesSnap, agPostsSnap, jobsSnap, reviewsSnap, setSnap, bannersSnap, globalSetSnap] = await Promise.all([
      getDocs(collection(db, "home_posts")),
      getDocs(collection(db, "agency_pages")),
      getDocs(collection(db, "agency_posts")),
      getDocs(collection(db, "jobs")),
      getDocs(collection(db, "reviews")),
      getDoc(doc(db, "settings", "transfer_accounts")),
      getDocs(collection(db, "banners")).catch(() => null),
      getDoc(doc(db, "app_settings", "global")).catch(() => null)
    ]);
    s.homePosts = homeSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    s.agencyPages = agPagesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    s.agencyPosts = agPostsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    s.jobs = jobsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    s.reviews = reviewsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    if (setSnap.exists()) s.transferSettings = { ...s.transferSettings, ...setSnap.data() };
    s.banners = bannersSnap ? bannersSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : [];
    const gSet = globalSetSnap?.exists() ? globalSetSnap.data() : {};
    s.urgentBanner = { active: Boolean(gSet.urgentBannerActive), text: String(gSet.urgentBannerText || "") };
  } catch (err) {
    console.error("Load public data error:", err);
  }

  const user = core().state.user;
  s.myApplications = [];
  s.appliedJobIds = new Set();
  s.myWalletRequests = [];
  s.myAgencyRequests = [];
  s.myCertificates = [];
  s.adminUsers = [];
  s.adminVerifyReqs = [];
  s.adminWalletReqs = [];
  s.adminManpowerReqs = [];
  s.adminPendingCourses = [];
  s.adminCourseChangeReqs = [];
  s.adminHardcopyReqs = [];
  s.adminReports = [];

  if (user) {
    if (window.AfaqRBAC?.refresh) await window.AfaqRBAC.refresh(user).catch(() => {});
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

    if (isAdminOrStaff()) {
      s.adminPendingCourses = s.homePosts.filter((c) => (c.type === "course" || c.category === "courses") && c.approvalStatus === "pending");
      try {
        const [allUsers, allAgReqs, allWalReqs, allReports] = await Promise.all([
          getDocs(collection(db, "users")).catch(() => null),
          getDocs(collection(db, "agency_requests")).catch(() => null),
          getDocs(collection(db, "wallet_requests")).catch(() => null),
          getDocs(collection(db, "reports")).catch(() => null)
        ]);
        if (allUsers) s.adminUsers = allUsers.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        if (allAgReqs) {
          const agList = allAgReqs.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
          s.adminVerifyReqs = agList.filter((x) => x.requestType === "office_verify");
          s.adminManpowerReqs = agList.filter((x) => x.requestType === "manpower");
          s.adminCourseChangeReqs = agList.filter((x) => ["course_postpone_req", "course_cancel_req"].includes(x.requestType));
        }
        if (allWalReqs) {
          const walList = allWalReqs.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
          s.adminWalletReqs = walList;
          s.adminHardcopyReqs = walList.filter((x) => x.requestType === "cert_hardcopy");
        }
        if (allReports) s.adminReports = allReports.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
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
  if (core()?.state?.user) startChatsListener(getExtraCtx());
  else stopChatListeners(s);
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
  openAccountWithTab,
  openWalletWithPrefill,
  openInquiryChat,
  openChatById,
  openOrCreateManpowerChat,
  openUserProfileInspectModal,
  togglePostFullStatus,
  isUnverifiedBusiness,
  isCourseRegistrationClosed,
  getCourseRegistrationStatus,
  getCurrency,
  getTransferSettings: () => s.transferSettings
};
