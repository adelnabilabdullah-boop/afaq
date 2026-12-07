// ===== وحدة الرئيسية الموحّدة (v28): البنرات المصوّرة، خصوصية البث، الـ 12 أيقونة، قفل الـ 3 ساعات، صور الأوفلاين، ومجانية المكاتب والسياحة =====
import { db } from "../config/firebase.js?v=15";
import {
  addDoc,
  collection,
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const ADVICE_COLORS = ["adv-c0", "adv-c1", "adv-c2", "adv-c3", "adv-c4", "adv-c5"];

const ENTITY_HERO_GRADIENTS = {
  company: "linear-gradient(135deg, #1e293b 0%, #3b5998 100%)",
  agency: "linear-gradient(135deg, #0B1F3A 0%, #b88625 100%)",
  tourism: "linear-gradient(135deg, #0b6e75 0%, #d97706 100%)",
  service: "linear-gradient(135deg, #312e81 0%, #6366f1 100%)",
  trainer: "linear-gradient(135deg, #4c1d95 0%, #7c3aed 100%)",
  center: "linear-gradient(135deg, #065f46 0%, #b88625 100%)"
};

const DEFAULT_BANNERS = [
  {
    id: "def-1",
    badge: "✨ منصة آفاق الموثّقة",
    title: "بوابتك الآمنة لوظائف ومكاتب السفر المعتمدة",
    subtitle: "تعامل بثقة مع شركات ومكاتب إلحاق عمالة وسياحة موثّقة ومُقيّمة من العملاء.",
    ctaText: "تصفّح مكاتب العمالة ←",
    targetTab: "agencies",
    gradient: "linear-gradient(135deg, #091A32 0%, #1E3A8A 55%, #D4AF37 145%)"
  },
  {
    id: "def-2",
    badge: "🎥 قاعة محاضرات لايف بملء الشاشة",
    title: "كورسات وتدريبات معتمدة بجدول مواعيد وشهادة QR",
    subtitle: "احضر أونلاين بالبرزنتيشن والشات المباشر أو أوفلاين في مراكز معتمدة ومُراقَبة.",
    ctaText: "استكشف الكورسات الآن ←",
    targetTab: "courses",
    gradient: "linear-gradient(135deg, #1E1B4B 0%, #5B21B6 58%, #0EA5E9 145%)"
  },
  {
    id: "def-3",
    badge: "⭐ ميّز إعلانك الآن",
    title: "اجعل إعلانك أو الـ CV في أول الصفحة أمام الجميع",
    subtitle: "متاح للباحثين عن عمل ومكاتب إلحاق العمالة والسياحة لتصدّر نتائج البحث والرئيسية.",
    ctaText: "تصفّح الوظائف والباحثين ←",
    targetTab: "jobs",
    gradient: "linear-gradient(135deg, #064E3B 0%, #0F766E 55%, #D4AF37 145%)"
  },
  {
    id: "def-4",
    badge: "🛡️ فحص فوري للشهادات بدون تسجيل",
    title: "تحقق من أي شهادة آفاق بالكاميرا أو كود QR في ثانية",
    subtitle: "حماية كاملة للمتدربين والشركات من الشهادات غير المعتمدة.",
    ctaText: "افتح ماسح QR الآن ←",
    targetTab: "qr",
    gradient: "linear-gradient(135deg, #0B1F3A 0%, #334155 55%, #B45309 145%)"
  }
];

let handledEntityDeepLink = false;
let bannerTimer = null;
let lastHomeCtx = null;

function getHomeTiles(role) {
  const isBiz = ["company", "agency", "tourism", "service"].includes(role);
  const isTr = ["trainer", "center"].includes(role);
  const lastTile = isBiz
    ? { id: "portfolio", icon: "🏢", bg: "#FEE2E2", ar: "صفحتي الرسمية", en: "My Official Page" }
    : isTr
      ? { id: "portfolio", icon: "🎥", bg: "#FEE2E2", ar: "استوديو التدريب", en: "Training Studio" }
      : { id: "portfolio", icon: "🪪", bg: "#FEE2E2", ar: "بورتفوليو / CV", en: "Portfolio / CV" };

  return [
    { id: "jobs_afaq", icon: "⭐", bg: "#FEF9C3", ar: "وظائف آفاق", en: "Afaq Jobs" },
    { id: "trainers", icon: "👨‍🏫", bg: "#E0E7FF", ar: "تقييم المدربين", en: "Trainers & Ratings" },
    { id: "jobs_agency", icon: "✈️", bg: "#FEF3C7", ar: "وظائف المكاتب", en: "Agency Jobs" },
    { id: "jobs_seekers", icon: "👷", bg: "#FFEDD5", ar: "الباحثون عن عمل", en: "Job Seekers" },

    { id: "agency", icon: "🏛️", bg: "#DBEAFE", ar: "مكاتب إلحاق العمالة", en: "Recruitment Offices" },
    { id: "tourism", icon: "🏝️", bg: "#E0F2FE", ar: "شركات السياحة", en: "Tourism & Visas" },
    { id: "service", icon: "📄", bg: "#EDE9FE", ar: "خدمات السفر", en: "Travel Services" },
    { id: "company", icon: "🏬", bg: "#FCE7F3", ar: "الشركات المعتمدة", en: "Approved Companies" },

    { id: "courses", icon: "🎓", bg: "#DCFCE7", ar: "الكورسات والتدريب", en: "Courses" },
    { id: "centers", icon: "🏫", bg: "#F3E8FF", ar: "مراكز التدريب", en: "Training Centers" },
    { id: "wallet", icon: "💳", bg: "#CCFBF1", ar: "المحفظة", en: "Wallet" },
    lastTile
  ];
}

const DIRECTORY_META = {
  tourism: {
    ar: "شركات السياحة والتأشيرات", en: "Tourism & Visa Companies",
    badgeAr: "شركة سياحة وتأشيرات", badgeEn: "Tourism & Visas",
    servicesHeadingAr: "✈️ خدمات السياحة والتأشيرات", servicesHeadingEn: "✈️ Tourism & Visa Services",
    postsAr: "منشورات السياحة", postsEn: "Tourism Posts",
    pagesAr: "الشركات (الأعلى تقييماً)", pagesEn: "Companies (Top Rated)",
    emptyPostsAr: "لا توجد منشورات لشركات السياحة والتأشيرات حالياً.",
    emptyPagesAr: "لا توجد شركات سياحة وتأشيرات موثّقة حالياً.",
    allowPostsTab: true
  },
  agency: {
    ar: "مكاتب إلحاق العمالة بالخارج", en: "Overseas Recruitment Agencies",
    badgeAr: "شركة إلحاق عمالة بالخارج", badgeEn: "Recruitment Agency",
    servicesHeadingAr: "💼 مجالات التوظيف والخدمات", servicesHeadingEn: "💼 Recruitment Services",
    postsAr: "منشورات المكاتب", postsEn: "Agency Posts",
    pagesAr: "المكاتب (الأعلى تقييماً)", pagesEn: "Agencies (Top Rated)",
    emptyPostsAr: "لا توجد منشورات لمكاتب إلحاق العمالة حالياً.",
    emptyPagesAr: "لا توجد مكاتب موثّقة مطابقة للبحث.",
    allowPostsTab: true
  },
  service: {
    ar: "مكاتب خدمات السفر والترجمة", en: "Travel Services & Translation",
    badgeAr: "مكتب خدمات سفر وترجمة", badgeEn: "Travel Services Office",
    servicesHeadingAr: "📄 قائمة الخدمات والأسعار الاسترشادية", servicesHeadingEn: "📄 Services & Guide Prices",
    postsAr: "خدمات السفر", postsEn: "Travel Services",
    pagesAr: "المكاتب (الأعلى تقييماً)", pagesEn: "Offices (Top Rated)",
    emptyPostsAr: "مكاتب الخدمات تُعرض كبورتفوليو خدمات فقط.",
    emptyPagesAr: "لا توجد مكاتب خدمات سفر موثّقة حالياً.",
    allowPostsTab: false
  },
  company: {
    ar: "الشركات المعتمدة (داخل وخارج مصر)", en: "Approved Companies (Local & Abroad)",
    badgeAr: "شركة معتمدة", badgeEn: "Approved Company",
    servicesHeadingAr: "🏢 مجالات عمل الشركة", servicesHeadingEn: "🏢 Company Specialties",
    postsAr: "الشركات المعتمدة", postsEn: "Approved Companies",
    pagesAr: "الشركات (الأعلى تقييماً)", pagesEn: "Companies (Top Rated)",
    emptyPostsAr: "الشركات المعتمدة تطلب احتياجاتها من العمالة عبر منصة آفاق فقط.",
    emptyPagesAr: "لا توجد شركات معتمدة حالياً.",
    allowPostsTab: false
  },
  courses: {
    ar: "الكورسات والتدريبات المعتمدة", en: "Verified Courses & Training",
    badgeAr: "كورس معتمد من آفاق", badgeEn: "Afaq Course",
    servicesHeadingAr: "🎓 الكورسات", servicesHeadingEn: "🎓 Courses",
    postsAr: "الكورسات والتدريبات", postsEn: "Courses & Training",
    pagesAr: "الكورسات", pagesEn: "Courses",
    emptyPostsAr: "لا توجد كورسات مطابقة للبحث حالياً.",
    emptyPagesAr: "لا توجد كورسات حالياً.",
    allowPostsTab: false
  },
  centers: {
    ar: "مراكز التدريب والتأهيل", en: "Training Centers & Academies",
    badgeAr: "مركز تدريب وتأهيل شريك لآفاق", badgeEn: "Afaq Partner Training Center",
    servicesHeadingAr: "🎓 مجالات التدريب وبرامج التأهيل", servicesHeadingEn: "🎓 Training & Qualification Programs",
    postsAr: "مراكز التدريب", postsEn: "Training Centers",
    pagesAr: "المراكز (الأعلى تقييماً)", pagesEn: "Centers (Top Rated)",
    emptyPostsAr: "لا توجد مراكز تدريب مسجّلة حالياً.",
    emptyPagesAr: "لا توجد مراكز تدريب أو أكاديميات موثّقة حالياً.",
    allowPostsTab: false
  },
  trainers: {
    ar: "المدربون المعتمدون وتقييماتهم", en: "Verified Trainers & Ratings",
    badgeAr: "مدرب معتمد على آفاق", badgeEn: "Verified Afaq Trainer",
    servicesHeadingAr: "🎯 مجالات وتخصصات التدريب", servicesHeadingEn: "🎯 Training Specialties",
    postsAr: "المدربون", postsEn: "Trainers",
    pagesAr: "المدربون (الأعلى تقييماً)", pagesEn: "Trainers (Top Rated)",
    emptyPostsAr: "لا يوجد مدربون مسجّلون حالياً.",
    emptyPagesAr: "لا يوجد مدربون معتمدون حالياً.",
    allowPostsTab: false
  }
};

function renderStars(avg) {
  const rounded = Math.round(Number(avg || 0));
  let out = "";
  for (let i = 1; i <= 5; i++) out += i <= rounded ? "★" : "☆";
  return out;
}

function getEntityTypeBadge(officeType, isAr) {
  const key = officeType === "center" ? "centers" : officeType === "trainer" ? "trainers" : (officeType || "agency");
  const m = DIRECTORY_META[key] || DIRECTORY_META.agency;
  return isAr ? m.badgeAr : m.badgeEn;
}

function getCourseProviderLine(c, isAr) {
  if (c.providerDisplay) return c.providerDisplay;
  if (c.providerType === "center" && c.providerName) {
    return isAr ? `آفاق للتدريب بالشراكة مع ${c.providerName}` : `Afaq Training in partnership with ${c.providerName}`;
  }
  if (c.providerType === "trainer" && c.providerName) {
    const prefix = c.trainerTitle ? `${c.trainerTitle} ` : "";
    return isAr ? `آفاق للتدريب | ${prefix}${c.providerName}` : `Afaq Training | ${prefix}${c.providerName}`;
  }
  return c.providerName || (isAr ? "آفاق للتدريب | Afaq" : "Afaq Training");
}

function getCourseModeText(c, ctx, isAr) {
  if (ctx.formatCourseModeLine) return ctx.formatCourseModeLine(c);
  if (c.deliveryMode === "offline") return isAr ? "📍 أوفلاين (حضوري)" : "📍 Offline";
  if (c.deliveryMode === "hybrid") return isAr ? "🔄 هجين (أونلاين + حضوري)" : "🔄 Hybrid";
  return isAr ? "🎥 أونلاين (قاعة آفاق اللايف)" : "🎥 Online";
}

function buildLogoHtml(office, nameStr, cls = "top-rated-logo") {
  const imgSrc = office?.logoBase64 || office?.logoData || "";
  if (imgSrc) return `<img src="${imgSrc}" class="${cls}" alt="Logo" />`;
  const initial = (nameStr || "آ").trim().charAt(0).toUpperCase();
  return `<div class="${cls}">${initial}</div>`;
}

function getEntityShareUrl(oTypeKey, officeId) {
  return `${window.location.origin}${window.location.pathname}?entity=${encodeURIComponent(`${oTypeKey}:${officeId}`)}`;
}

async function shareEntityPortfolio(office, oTypeKey, nameStr, ctx) {
  const isAr = ctx.core().state.lang === "ar";
  const url = getEntityShareUrl(oTypeKey, office.id);
  if (navigator.share) {
    try {
      await navigator.share({
        title: `${nameStr} — ${isAr ? "منصة آفاق" : "Afaq Platform"}`,
        text: isAr ? `تصفح صفحة وبورتفوليو ${nameStr} الموثّق على منصة آفاق:` : `View ${nameStr}'s verified page on Afaq:`,
        url
      });
      return;
    } catch (_) {}
  }
  try {
    await navigator.clipboard.writeText(url);
    ctx.core().showToast(isAr ? "تم نسخ رابط الصفحة للمشاركة ✓" : "Page link copied ✓");
  } catch (_) {
    prompt(isAr ? "انسخ رابط الصفحة:" : "Copy link:", url);
  }
}

function findUserApprovedBookingForCourse(courseId, s) {
  return (s.myWalletRequests || []).find(
    (w) => w.requestType === "course_booking" && w.courseId === courseId && w.status === "approved"
  ) || null;
}

// ===== نافذة عرض صور وفيديوهات المحاضرة الأوفلاين للزوار + زر التواصل للاستفسار =====
async function openPublicOfflineGalleryModal(course, ctx) {
  const { core, openImageLightbox, openInquiryChat } = ctx;
  const { escapeHtml, getLocalizedText } = core();
  const titleStr = getLocalizedText(course.title) || "كورس أوفلاين";

  let modal = document.getElementById("afaqPublicOfflineGalleryModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "afaqPublicOfflineGalleryModal";
    modal.className = "modal hidden";
    modal.innerHTML = `
      <div class="modal-box ats-modal-box" style="max-width:680px">
        <div class="modal-header">
          <h3 id="pubOffGalTitle">📸 صور وفيديوهات المحاضرة الأوفلاين</h3>
          <button class="close-modal" id="pubOffGalClose">✕</button>
        </div>
        <div class="ats-modal-body" id="pubOffGalBody"></div>
      </div>
    `;
    modal.querySelector("#pubOffGalClose").addEventListener("click", () => modal.classList.add("hidden"));
    document.body.appendChild(modal);
  }

  modal.querySelector("#pubOffGalTitle").textContent = `📸 صور من قاعة: ${titleStr}`;
  const body = modal.querySelector("#pubOffGalBody");
  body.innerHTML = `<div class="muted-sm" style="text-align:center;padding:24px">⏳ جاري تحميل صور وفيديوهات القاعة...</div>`;
  modal.classList.remove("hidden");

  try {
    const snap = await getDocs(collection(db, "home_posts", course.id, "offline_media"));
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));

    body.innerHTML = `
      <div class="note-box" style="margin-top:0;margin-bottom:10px">
        🛡️ صور وفيديوهات موثّقة من داخل قاعة التدريب الأوفلاين بإشراف ومتابعة منصة آفاق.
      </div>
      ${items.length ? `
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:9px;margin-bottom:12px">
          ${items.map((it) => `
            <div style="border:1px solid #E2E8F0;border-radius:11px;padding:7px;background:#fff">
              ${it.mediaType === "video_url"
                ? `<div style="height:110px;border-radius:8px;background:#0B1F3A;color:#FDE68A;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:6px">
                     <div style="font-size:24px">🎥</div>
                     <a href="${escapeHtml(it.url)}" target="_blank" rel="noopener" class="btn-gold btn-sm" style="margin-top:5px;text-decoration:none;font-size:11px">مشاهدة الفيديو</a>
                   </div>`
                : `<img src="${escapeHtml(it.imageData)}" class="btn-pub-off-zoom" style="width:100%;height:110px;object-fit:cover;border-radius:8px;cursor:pointer" alt="Offline Hall" />`}
              <div style="font-size:11.5px;font-weight:700;color:#0B1F3A;margin-top:5px">${escapeHtml(it.caption || "من داخل المحاضرة")}</div>
            </div>
          `).join("")}
        </div>
      ` : `<div class="card" style="text-align:center;color:#64748B;margin-bottom:12px">لم تُرفع صور من القاعة بعد — يمكنك التواصل معنا في الشات للاستفسار عن تفاصيل الكورس.</div>`}

      <button type="button" id="btnPubOffInquire" class="btn-primary full-width">💬 تواصل مع دعم آفاق للاستفسار عن هذا الكورس</button>
    `;

    body.querySelectorAll(".btn-pub-off-zoom").forEach((img) => img.addEventListener("click", () => openImageLightbox?.(img.src)));
    body.querySelector("#btnPubOffInquire")?.addEventListener("click", () => {
      modal.classList.add("hidden");
      openInquiryChat?.(`استفسار بخصوص الكورس الأوفلاين: ${titleStr}`);
    });
  } catch (err) {
    body.innerHTML = `<p class="error-msg">${escapeHtml(err.message)}</p>`;
  }
}

function tryHandleEntityDeepLink(ctx) {
  if (handledEntityDeepLink) return;
  const raw = new URLSearchParams(window.location.search).get("entity");
  if (!raw) return;

  const { core, s, getAllOfficesByType } = ctx;
  const parts = raw.split(":");
  const typeParam = parts.length > 1 ? parts[0] : "";
  const targetId = parts.length > 1 ? parts.slice(1).join(":") : parts[0];

  const allOffices = [
    ...getAllOfficesByType("agency"),
    ...getAllOfficesByType("tourism"),
    ...getAllOfficesByType("service"),
    ...getAllOfficesByType("company"),
    ...getAllOfficesByType("center"),
    ...getAllOfficesByType("trainer")
  ];

  const found = allOffices.find((o) => o.id === targetId);
  if (found) {
    handledEntityDeepLink = true;
    const oType = found.officeType || typeParam || "agency";
    s.activeDirectoryType = oType === "center" ? "centers" : oType === "trainer" ? "trainers" : oType;
    s.selectedOfficeId = found.id;
    core().openTab("agencies");
    renderTileDirectoryView(ctx);
  }
}

function setupBannerSlider(root, count, ctx) {
  clearInterval(bannerTimer);
  const track = root.querySelector("#afaqBannerTrack");
  const dots = Array.from(root.querySelectorAll(".afaq-banner-dot"));
  if (!track || count <= 1) return;

  let current = 0;
  const goTo = (idx) => {
    current = (idx + count) % count;
    const slide = track.children[current];
    if (slide) slide.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    dots.forEach((d, i) => d.classList.toggle("active", i === current));
  };

  dots.forEach((d) => d.addEventListener("click", () => goTo(Number(d.dataset.dot || 0))));
  bannerTimer = setInterval(() => {
    if (document.getElementById("tab-home")?.classList.contains("active")) goTo(current + 1);
  }, 4800);

  root.querySelectorAll(".afaq-banner-slide").forEach((sl) => {
    sl.addEventListener("click", () => {
      const target = sl.dataset.bnTarget || "jobs";
      if (target === "qr") document.getElementById("btnVerifyCert")?.click();
      else if (target === "courses") {
        ctx.s.activeDirectoryType = "courses";
        ctx.s.directorySubTab = "posts";
        ctx.s.selectedOfficeId = null;
        ctx.core().openTab("agencies");
        renderTileDirectoryView(ctx);
      } else if (target === "agencies" || target === "tourism") {
        ctx.s.activeDirectoryType = target === "tourism" ? "tourism" : "agency";
        ctx.s.directorySubTab = "pages";
        ctx.s.selectedOfficeId = null;
        ctx.core().openTab("agencies");
        renderTileDirectoryView(ctx);
      } else if (target === "account") {
        ctx.core().openTab("account");
      } else {
        ctx.openJobsWithTab("afaq", "all");
      }
    });
  });
}

// ===== 1. رسم الصفحة الرئيسية المطوّرة والمنظّمة =====
export function renderHomeTilesView(ctx) {
  lastHomeCtx = ctx;
  const container = document.getElementById("homeDynamicContent");
  if (!container) return;

  const {
    core, s, isSuperAdmin, isTrainerOrCenter, isUnverifiedBusiness, requireVerifiedAccount,
    getEffectiveCourses, getFeaturedItems, SEED_ADVICE, getCurrency,
    getCourseRegistrationStatus, openInquiryChat, openSingleCVPreview
  } = ctx;

  const getStats = ctx.getOfficeRatingStats || (() => ({ avg: 0, count: 0 }));
  const getTopRated = ctx.getTopRatedEntities || (() => []);
  const checkVerified = requireVerifiedAccount || (() => true);
  const needsVerifyLock = Boolean(isUnverifiedBusiness && isUnverifiedBusiness());
  const cur = getCurrency ? getCurrency() : core().t("egp");

  const { state, t, escapeHtml, getLocalizedText } = core();
  const isAr = state.lang === "ar";
  const role = state.userData?.role || "seeker";
  const tiles = getHomeTiles(role);
  const advices = [...s.homePosts.filter((x) => x.type === "advice"), ...SEED_ADVICE];
  const courses = getEffectiveCourses();
  const featuredItems = getFeaturedItems();
  const topRated = getTopRated(10);
  const fbUrl = (s.transferSettings?.facebookUrl || "").trim();

  const now = Date.now();
  const activeBanners = (s.banners || []).filter((b) => {
    if (b.active === false) return false;
    if (b.expiresAt) {
      const exp = Date.parse(`${b.expiresAt}T23:59:59`);
      if (!Number.isNaN(exp) && exp < now) return false;
    }
    return true;
  });
  const bannersToShow = activeBanners.length ? activeBanners : DEFAULT_BANNERS;

  // لا يظهر في الرئيسية إلا الندوات العامة المعلنة صراحة (isPublic: true) — محاضرات الكورسات والبث الداخلي مخفية تماماً عن العامة
  const publicLiveSessions = (s.liveSessions || []).filter(
    (ls) => ls.isPublic === true && (ls.status === "live" || ls.status === "scheduled")
  );

  container.innerHTML = `
    <!-- 0. شريط الإعلان العاجل (يظهر فقط عند تفعيله من الإدارة) -->
    ${s.urgentBanner?.active && s.urgentBanner?.text ? `
      <div style="background:linear-gradient(90deg,#991B1B,#DC2626);color:#fff;padding:9px 13px;border-radius:12px;font-size:12.5px;font-weight:800;margin-bottom:10px;display:flex;align-items:center;gap:7px;box-shadow:0 4px 12px rgba(220,38,38,0.22)">
        <span>📢</span><span>${escapeHtml(s.urgentBanner.text)}</span>
      </div>
    ` : ""}

    ${needsVerifyLock ? `
      <div class="expiry-banner danger" style="margin-bottom:12px;display:flex;flex-direction:column;gap:8px;align-items:flex-start">
        <div>
          🔒 <b>${isAr ? "حسابك مقفول لحين التوثيق!" : "Account Verification Required!"}</b><br/>
          ${isAr
            ? "لا يُسمح للشركات والمكاتب والمدربين ومراكز التدريب بأي نشر أو تعامل قبل رفع أوراق التوثيق وموافقة إدارة آفاق."
            : "Business, Office, Trainer & Center accounts require verification before any action."}
        </div>
        <button id="btnHomeGoVerifyNow" class="btn-gold btn-sm">📷 ${isAr ? "توثيق حسابي الآن ←" : "Verify Now →"}</button>
      </div>
    ` : ""}

    <!-- 1. سلايدر البنرات المصوّرة الاحترافي -->
    <div class="afaq-banner-section">
      <div class="afaq-banner-track" id="afaqBannerTrack">
        ${bannersToShow.map((b, idx) => `
          <div class="afaq-banner-slide" data-bn-target="${escapeHtml(b.targetTab || "jobs")}" data-bn-idx="${idx}"
               style="${b.imageData ? `background-image:url('${escapeHtml(b.imageData)}')` : `background:${b.gradient || DEFAULT_BANNERS[0].gradient}`}">
            <div class="afaq-banner-content">
              <span class="afaq-banner-badge">${escapeHtml(b.badge || "✨ منصة آفاق")}</span>
              <h2 class="afaq-banner-title">${escapeHtml(b.title || "")}</h2>
              ${b.subtitle ? `<p class="afaq-banner-sub">${escapeHtml(b.subtitle)}</p>` : ""}
              <span class="afaq-banner-cta">${escapeHtml(b.ctaText || "اكتشف الآن ←")}</span>
            </div>
          </div>
        `).join("")}
      </div>
      <div class="afaq-banner-dots">
        ${bannersToShow.map((_, i) => `<button type="button" class="afaq-banner-dot ${i === 0 ? "active" : ""}" data-dot="${i}" aria-label="Slide ${i + 1}"></button>`).join("")}
      </div>
    </div>

    <!-- 2. شريط الندوات العامة المفتوحة (يظهر فقط لو الإدارة فتحت ندوة عامة للجميع) -->
    ${publicLiveSessions.length ? `
      <div class="home-block" id="homeLiveStripBlock">
        <div class="home-block-title">
          <span>🔴 ${isAr ? "ندوات آفاق العامة المباشرة" : "Public Live Seminars"}</span>
          <span class="muted-xs">${publicLiveSessions.length}</span>
        </div>
        <div class="h-scroll-strip">
          ${publicLiveSessions.slice(0, 8).map((ls) => `
            <div class="pro-mini-entity" style="flex:0 0 242px;border-color:${ls.status === "live" ? "#FCA5A5" : "#FDE68A"};background:${ls.status === "live" ? "#FFF5F5" : "#FFFBEB"}">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
                <span style="font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:999px;background:${ls.status === "live" ? "#DC2626;color:#fff" : "#D97706;color:#fff"}">
                  ${ls.status === "live" ? "🔴 لايف الآن" : "🕒 قادمة"}
                </span>
                <span class="muted-xs">${escapeHtml(ls.scheduledDate || "")} ${escapeHtml(ls.startTime || "")}</span>
              </div>
              <div style="font-weight:800;font-size:13px;color:#0B1F3A;margin-bottom:2px">${escapeHtml(ls.courseTitle || "ندوة آفاق")}</div>
              <div class="muted-xs" style="margin-bottom:8px">${escapeHtml(ls.lectureTitle || "")} • ${escapeHtml(ls.trainerName || "")}</div>
              <button type="button" class="btn-primary btn-sm full-width btn-join-home-live" data-sid="${escapeHtml(ls.id)}">
                ${ls.status === "live" ? "🎥 دخول الندوة الآن" : "🚪 معاينة الندوة"}
              </button>
            </div>
          `).join("")}
        </div>
      </div>
    ` : ""}

    <!-- 3. شبكة الـ 12 أيقونة السريعة بديزاين مطوّر -->
    <div class="home-block">
      <div class="home-block-title"><span>⚡ ${isAr ? "الأقسام السريعة" : "Quick Sections"}</span></div>
      <div class="home-tiles-grid">
        ${tiles.map((tile) => `
          <button class="home-tile-btn" data-tile="${tile.id}" style="border-radius:15px;box-shadow:0 3px 10px rgba(11,31,58,0.06)">
            <span class="home-tile-icon" style="background:${tile.bg}">${tile.icon}</span>
            <span class="home-tile-label">${isAr ? tile.ar : tile.en}</span>
          </button>
        `).join("")}
      </div>
    </div>

    <!-- 4. كارت طلب عمالة من آفاق (للشركات داخل وخارج مصر والمكاتب الموثّقة) -->
    <div class="manpower-cta-card">
      <div>
        <div style="font-size:14.5px;font-weight:800">${t("requestManpowerBtn")}</div>
        <p>${isAr ? "للشركات (داخل وخارج مصر) ومكاتب إلحاق العمالة الموثّقة — أرسل احتياجك من العمالة وتصلك خلاصة المرشحين." : "For verified Companies (Local & Abroad) & Agencies — send your staffing needs."}</p>
      </div>
      <button id="btnHomeManpower" class="btn-gold">${t("requestManpowerBtn")}</button>
    </div>

    ${(isSuperAdmin() || (isTrainerOrCenter() && !needsVerifyLock)) ? `
      <div class="actions-row" style="margin-top:0;margin-bottom:14px">
        ${isSuperAdmin() ? `<button id="btnOpenHomePost" class="btn-primary full-width">${t("addHomePostBtn")}</button>` : ""}
        ${(isTrainerOrCenter() || isSuperAdmin()) ? `<button id="btnOpenTrainerCourse" class="btn-gold full-width">${t("submitTrainerCourseBtn")}</button>` : ""}
      </div>
    ` : ""}

    <!-- 5. شريط الإعلانات المميزة والباحثين عن عمل المميّزين -->
    ${featuredItems.length ? `
      <div class="home-block">
        <div class="home-block-title">
          <span>⭐ ${isAr ? "إعلانات وباحثون عن عمل مميّزون" : "Featured Ads & Job Seekers"}</span>
          ${role === "seeker" ? `<button id="btnHomeFeatureMySeekerAd" class="btn-outline btn-sm" style="padding:3px 9px;font-size:11px">⭐ ميّز إعلانك</button>` : `<span class="muted-xs">${isAr ? "اسحب ↔" : "Swipe ↔"}</span>`}
        </div>
        <div class="h-scroll-strip">
          ${featuredItems.map((f, fIdx) => `
            <div class="featured-slide-card ${f.kind === "seeker" ? "btn-open-feat-seeker" : ""}" data-fidx="${fIdx}" style="${f.kind === "seeker" ? "cursor:pointer" : ""}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px">
                <span class="featured-ribbon">⭐ ${f.kind === "seeker" ? (isAr ? "باحث مميز" : "Featured Seeker") : (isAr ? "إعلان مميز" : "Featured")}</span>
                ${f.badge ? `<span class="muted-xs">${escapeHtml(f.badge)}</span>` : ""}
              </div>
              <h3 style="font-size:13.5px;font-weight:800;color:var(--navy);margin-bottom:4px">${escapeHtml(getLocalizedText(f.title))}</h3>
              <p style="font-size:12px;color:#423309;line-height:1.55">${escapeHtml(getLocalizedText(f.body)).slice(0, 115)}</p>
              ${f.kind === "seeker" ? `<div style="margin-top:6px;font-size:11px;font-weight:800;color:#1E3A8A">👁️ عرض الـ CV والتواصل ←</div>` : ""}
              ${f.isAdminFeatured && isSuperAdmin() && !f.isSeed ? `<button class="btn-danger-outline btn-del-home" style="margin-top:8px" data-id="${f.id}">${t("deleteBtn")}</button>` : ""}
            </div>
          `).join("")}
        </div>
      </div>
    ` : ""}

    <!-- 6. شريط الكورسات المعتمدة (بقاعدة غلق الاشتراك قبل 3 ساعات + صور الأوفلاين + استفسار) -->
    <div class="home-block">
      <div class="home-block-title">
        <span>🎓 ${t("homeCoursesTitle")}</span>
        <button id="btnSeeAllCourses" class="btn-outline btn-sm">${isAr ? "عرض الكل" : "See All"}</button>
      </div>
      <div class="h-scroll-strip">
        ${courses.map((c) => {
          const trStats = c.trainerId ? getStats(c.trainerId) : { avg: 0, count: 0 };
          const reg = getCourseRegistrationStatus ? getCourseRegistrationStatus(c) : { closed: false };
          const isOff = c.deliveryMode === "offline" || c.deliveryMode === "hybrid";
          return `
            <div class="course-slide-card" data-course-id="${c.id}">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap">
                  <span class="job-tag afaq-badge">آفاق للتدريب</span>
                  <span class="job-tag">${c.deliveryMode === "offline" ? "📍 أوفلاين" : c.deliveryMode === "hybrid" ? "🔄 هجين" : "🎥 أونلاين"}</span>
                </div>
                <h3>${escapeHtml(getLocalizedText(c.title))}</h3>
                <div class="muted-xs" style="margin-top:4px;font-weight:700;color:var(--navy)">
                  👨‍🏫 ${escapeHtml(getCourseProviderLine(c, isAr))}
                  ${trStats.count > 0 ? `<span class="rating-pill" style="margin-inline-start:4px">★ ${trStats.avg.toFixed(1)}</span>` : ""}
                </div>
                <div class="muted-xs" style="margin-top:3px;color:#1D4ED8;font-weight:700">
                  📅 ${escapeHtml(c.startDate || "")} ${c.timeFrom ? `⏰ ${escapeHtml(c.timeFrom)}` : ""} • ${escapeHtml(getCourseModeText(c, ctx, isAr))}
                </div>
                <p class="muted-xs" style="margin-top:5px;line-height:1.5">${escapeHtml(getLocalizedText(c.body)).slice(0, 75)}...</p>
              </div>
              <div style="border-top:1px dashed var(--border);padding-top:8px;margin-top:6px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
                  <div>
                    ${c.marketPriceEGP ? `<div class="price-old">${c.marketPriceEGP} ${cur}</div>` : ""}
                    <div class="price-new" style="font-size:14px">${Number(c.priceEGP || 0) > 0 ? `${c.priceEGP} ${cur}` : (isAr ? "مجاني" : "Free")}</div>
                  </div>
                  ${reg.closed
                    ? `<span class="status-badge status-approved" style="font-size:10.5px">✅ تم — أُغلق الاشتراك</span>`
                    : `<span class="btn-primary btn-sm btn-slide-enroll" data-cid="${c.id}">${t("enrollNowBtn")}</span>`}
                </div>
                <div style="display:flex;gap:5px">
                  ${isOff ? `<button type="button" class="btn-outline btn-sm btn-slide-off-pics" data-cid="${c.id}" style="flex:1;font-size:11px;padding:4px 6px">📸 صور القاعة</button>` : ""}
                  <button type="button" class="btn-outline btn-sm btn-slide-inquire" data-ctitle="${escapeHtml(getLocalizedText(c.title))}" style="flex:1;font-size:11px;padding:4px 6px">💬 استفسار</button>
                </div>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </div>

    <!-- 7. شريط الصفحات الموثّقة الأعلى تقييماً -->
    ${topRated.length ? `
      <div class="home-block">
        <div class="home-block-title">
          <span>🏆 ${isAr ? "الصفحات الموثّقة والأعلى تقييماً" : "Verified & Top Rated Pages"}</span>
          <span class="muted-xs">${isAr ? "اسحب ↔" : "Swipe ↔"}</span>
        </div>
        <div class="h-scroll-strip">
          ${topRated.map((entity) => {
            const nameStr = getLocalizedText(entity.name);
            const stats = getStats(entity.id);
            const typeBadge = getEntityTypeBadge(entity.officeType, isAr);
            return `
              <div class="top-rated-card" data-oid="${entity.id}" data-otype="${entity.officeType || "agency"}">
                <div class="top-rated-head">
                  ${buildLogoHtml(entity, nameStr, "top-rated-logo")}
                  <div style="min-width:0;flex:1">
                    <div class="agency-name-row" style="gap:4px">
                      <span style="font-size:13px;font-weight:800;color:var(--navy);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(nameStr)}</span>
                      ${entity.verified ? `<span class="blue-check" style="width:15px;height:15px;font-size:9px">✓</span>` : ""}
                    </div>
                    <div class="muted-xs" style="margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(typeBadge)}</div>
                  </div>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;border-top:1px dashed var(--border);padding-top:7px">
                  ${stats.count > 0
                    ? `<span class="rating-pill">★ ${stats.avg.toFixed(1)} (${stats.count})</span>`
                    : `<span class="rating-pill muted">${isAr ? "موثّق" : "Verified"}</span>`}
                  <span class="muted-xs" style="font-weight:800;color:var(--navy)">${isAr ? "فتح الصفحة ←" : "Open Page →"}</span>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    ` : ""}

    <!-- 8. شريط نصائح التوظيف والعمل -->
    <div class="home-block">
      <div class="home-block-title">
        <span>💡 ${t("homeAdviceTitle")}</span>
        <span class="muted-xs">${isAr ? "اسحب ↔" : "Swipe ↔"}</span>
      </div>
      <div class="h-scroll-strip">
        ${advices.map((a, idx) => `
          <div class="advice-slide-card ${ADVICE_COLORS[idx % ADVICE_COLORS.length]}">
            <h3>${escapeHtml(getLocalizedText(a.title))}</h3>
            <p>${escapeHtml(getLocalizedText(a.body))}</p>
            ${isSuperAdmin() && !a.isSeed ? `<button class="btn-danger-outline btn-del-home" style="margin-top:8px" data-id="${a.id}">${t("deleteBtn")}</button>` : ""}
          </div>
        `).join("")}
      </div>
    </div>

    <!-- 9. كارت مركز الدعم المباشر (مكان شيك وواضح بدل الزرار العشوائي فوق) -->
    <div id="btnHomeSupportCard" class="card" style="background:linear-gradient(135deg,#0B1F3A,#163A6B);color:#fff;border:1px solid rgba(212,175,55,0.45);display:flex;justify-content:space-between;align-items:center;gap:10px;cursor:pointer;margin-bottom:12px">
      <div>
        <div style="font-weight:800;font-size:14px;color:#FDE68A">🎧 ${isAr ? "مركز خدمة عملاء ودعم آفاق المباشر" : "Afaq Live Support Center"}</div>
        <div style="font-size:11.5px;color:#E2E8F0;margin-top:2px">${isAr ? "تواصل معنا مباشرة داخل شات التطبيق لأي استفسار أو مساعدة." : "Chat directly with Afaq support inside the app."}</div>
      </div>
      <span class="btn-gold btn-sm" style="flex-shrink:0">${isAr ? "فتح الشات ←" : "Chat →"}</span>
    </div>

    <!-- 10. فيسبوك آفاق -->
    <a id="btnHomeFacebook" class="fb-footer-card" href="${fbUrl ? escapeHtml(fbUrl) : "#"}" ${fbUrl ? 'target="_blank" rel="noopener"' : ""}>
      <div style="display:flex;align-items:center;gap:10px">
        <span class="fb-footer-icon">f</span>
        <div>
          <div>${isAr ? "تابع صفحة منصة آفاق على فيسبوك" : "Follow Afaq Platform on Facebook"}</div>
          <div style="font-size:11px;font-weight:600;opacity:0.9">${isAr ? "أحدث الوظائف والكورسات ونصائح التوظيف يومياً" : "Latest jobs, courses & career tips daily"}</div>
        </div>
      </div>
      <span>${isAr ? "←" : "→"}</span>
    </a>
  `;

  setupBannerSlider(container, bannersToShow.length, ctx);

  document.getElementById("btnHomeGoVerifyNow")?.addEventListener("click", () => ctx.openAccountWithTab("verify"));
  document.getElementById("btnHomeSupportCard")?.addEventListener("click", () => openInquiryChat?.(""));

  container.querySelectorAll(".btn-join-home-live").forEach((b) => {
    b.addEventListener("click", async () => {
      const mod = window.AfaqLiveRoom || (await import("./live-classroom.js?v=28"));
      mod.openLiveClassroom(b.dataset.sid);
    });
  });

  document.getElementById("btnHomeFeatureMySeekerAd")?.addEventListener("click", () => {
    if (!state.user) { core().showToast(t("loginRequired")); document.getElementById("authModal")?.classList.remove("hidden"); return; }
    ctx.openPostJobModal("seeker", "", 7);
  });

  container.querySelectorAll(".btn-open-feat-seeker").forEach((card) => {
    card.addEventListener("click", () => {
      const item = featuredItems[Number(card.dataset.fidx)];
      if (item?.portfolio && openSingleCVPreview) {
        openSingleCVPreview(item.portfolio, item.email || "", item.afaqCertificates || [], item.posterId || "");
      } else {
        ctx.openJobsWithTab("seekers", "all");
      }
    });
  });

  document.getElementById("btnHomeManpower")?.addEventListener("click", async () => {
    if (!state.user) { core().showToast(t("loginRequired")); document.getElementById("authModal")?.classList.remove("hidden"); return; }
    if (!isSuperAdmin() && (state.userData?.role || "seeker") === "seeker") {
      const goSettings = await core().showConfirm({
        title: t("requestManpowerBtn"),
        bodyHtml: isAr ? "هذه الخدمة مخصصة لحسابات <b>الشركات (داخل وخارج مصر) ومكاتب إلحاق العمالة الموثّقة فقط</b>." : "Exclusively for verified Companies & Agencies.",
        okText: isAr ? "الذهاب للإعدادات" : "Open Settings"
      });
      if (goSettings) ctx.openAccountWithTab("settings");
      return;
    }
    if (!checkVerified()) return;
    ctx.openManpowerModal();
  });

  document.getElementById("btnOpenHomePost")?.addEventListener("click", () => ctx.openHomePostModal());
  document.getElementById("btnOpenTrainerCourse")?.addEventListener("click", () => {
    if (!checkVerified()) return;
    ctx.openTrainerCourseModal();
  });

  container.querySelectorAll(".home-tile-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.tile;
      if (id === "wallet") ctx.openAccountWithTab("wallet");
      else if (id === "portfolio") {
        const targetAccTab = ["company", "agency", "tourism", "service"].includes(role)
          ? "business_studio"
          : ["trainer", "center"].includes(role) ? "training_studio" : "portfolio";
        ctx.openAccountWithTab(targetAccTab);
      }
      else if (id === "jobs_afaq") ctx.openJobsWithTab("afaq", "all");
      else if (id === "jobs_agency") ctx.openJobsWithTab("agency", "all");
      else if (id === "jobs_seekers") ctx.openJobsWithTab("seekers", "specs");
      else if (id === "courses") {
        s.activeDirectoryType = "courses";
        s.directorySubTab = "posts";
        s.selectedOfficeId = null;
        core().openTab("agencies");
        renderTileDirectoryView(ctx);
      } else {
        s.activeDirectoryType = id;
        s.directorySubTab = "pages";
        s.selectedOfficeId = null;
        core().openTab("agencies");
        renderTileDirectoryView(ctx);
      }
    });
  });

  container.querySelectorAll(".top-rated-card").forEach((card) => {
    card.addEventListener("click", () => {
      const oType = card.dataset.otype || "agency";
      s.activeDirectoryType = oType === "center" ? "centers" : oType === "trainer" ? "trainers" : oType;
      s.selectedOfficeId = card.dataset.oid;
      core().openTab("agencies");
      renderTileDirectoryView(ctx);
    });
  });

  document.getElementById("btnSeeAllCourses")?.addEventListener("click", () => {
    s.activeDirectoryType = "courses";
    s.directorySubTab = "posts";
    s.selectedOfficeId = null;
    core().openTab("agencies");
    renderTileDirectoryView(ctx);
  });

  container.querySelectorAll(".btn-slide-enroll").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!state.user) { core().showToast(t("loginRequired")); document.getElementById("authModal")?.classList.remove("hidden"); return; }
      if (!checkVerified()) return;
      const course = courses.find((c) => c.id === btn.dataset.cid);
      if (course) ctx.openCourseBookingModal(course);
    });
  });

  container.querySelectorAll(".btn-slide-off-pics").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const course = courses.find((c) => c.id === btn.dataset.cid);
      if (course) openPublicOfflineGalleryModal(course, ctx);
    });
  });

  container.querySelectorAll(".btn-slide-inquire").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openInquiryChat?.(`استفسار بخصوص كورس: ${btn.dataset.ctitle}`);
    });
  });

  container.querySelectorAll(".btn-del-home").forEach((btn) => {
    btn.addEventListener("click", (e) => { e.stopPropagation(); ctx.deleteHomePost(btn.dataset.id); });
  });

  document.getElementById("btnHomeFacebook")?.addEventListener("click", (e) => {
    if (!fbUrl) {
      e.preventDefault();
      core().showToast(isSuperAdmin() ? "أضف رابط الفيسبوك من لوحة الإدارة ← الرسوم والعملات والإشعارات." : "سيتم تفعيل رابط صفحة فيسبوك قريباً.");
    }
  });

  tryHandleEntityDeepLink(ctx);
}

// ===== 2. شاشة الدليل وصفحة المكتب / السياحة / الشركة / المدرب بنظام الفيسبوك =====
export function renderTileDirectoryView(ctx) {
  lastHomeCtx = ctx;
  const tab = document.getElementById("tab-agencies");
  if (!tab) return;

  const {
    core, s, isSuperAdmin, isTrainerOrCenter, canPostOfficeAd, requireVerifiedAccount,
    getEffectiveCourses, getAllOfficesByType, formatWhatsAppUrl, getCurrency,
    getCourseRegistrationStatus, openInquiryChat, compressImageFile, loadAllData
  } = ctx;

  const getStats = ctx.getOfficeRatingStats || (() => ({ avg: 0, count: 0 }));
  const getReviews = ctx.getOfficeReviews || (() => []);
  const sortByRating = ctx.sortOfficesByRating || ((arr) => arr);
  const isSubscribed = ctx.isEntitySubscribed || (() => true);
  const canRateTrainer = ctx.canUserRateTrainer || (() => false);
  const checkVerified = requireVerifiedAccount || (() => true);
  const cur = getCurrency ? getCurrency() : core().t("egp");

  const { state, t, escapeHtml, getLocalizedText } = core();
  const relTime = core().formatRelativeTime || (() => "");
  const isAr = state.lang === "ar";
  const dirType = s.activeDirectoryType || "agency";
  const meta = DIRECTORY_META[dirType] || DIRECTORY_META.agency;
  const subTab = s.directorySubTab || "pages";

  // ===== أ) صفحة الجهة الرسمية (نظام الفيسبوك) =====
  if (s.selectedOfficeId) {
    const allOffices = [
      ...getAllOfficesByType("agency"),
      ...getAllOfficesByType("tourism"),
      ...getAllOfficesByType("service"),
      ...getAllOfficesByType("company"),
      ...getAllOfficesByType("center"),
      ...getAllOfficesByType("trainer")
    ];
    const office = allOffices.find((o) => o.id === s.selectedOfficeId);
    if (!office) {
      s.selectedOfficeId = null;
      renderTileDirectoryView(ctx);
      return;
    }

    const rawOfficeType = office.officeType || "agency";
    const oTypeKey = rawOfficeType === "center" ? "centers" : rawOfficeType === "trainer" ? "trainers" : rawOfficeType;
    const officeMeta = DIRECTORY_META[oTypeKey] || meta;
    const heroGradient = ENTITY_HERO_GRADIENTS[rawOfficeType] || ENTITY_HERO_GRADIENTS.agency;
    const isCenter = rawOfficeType === "center";
    const isTrainer = rawOfficeType === "trainer";
    const isCompany = rawOfficeType === "company";
    const isServiceOffice = rawOfficeType === "service";
    const isOwner = Boolean(state.user && (office.ownerId === state.user.uid || office.id === state.user.uid));
    const activeSub = isSubscribed(office);
    const showBlueCheck = Boolean(office.verified) && activeSub;

    // النشر المباشر متاح فقط لمكاتب إلحاق العمالة وشركات السياحة الموثّقة (مجاني حالياً) — الشركات تطلب عمالة من آفاق فقط
    const canFbPublish = Boolean((isSuperAdmin() || (isOwner && office.verified && activeSub)) && ["agency", "tourism"].includes(rawOfficeType));

    const nameStr = getLocalizedText(office.name);
    const cityStr = getLocalizedText(office.city);
    const addressStr = getLocalizedText(office.address);
    const hoursStr = getLocalizedText(office.workingHours);
    const aboutStr = getLocalizedText(office.about);
    const websiteUrl = (office.website || "").trim();
    const servicesList = Array.isArray(office.services) ? office.services : [];
    const countriesList = Array.isArray(office.countries) ? office.countries : [];
    const trainerCerts = Array.isArray(office.trainerCerts) ? office.trainerCerts : [];

    const shareUrl = getEntityShareUrl(rawOfficeType, office.id);
    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=4&data=${encodeURIComponent(shareUrl)}`;

    const stats = getStats(office.id);
    const reviews = getReviews(office.id);
    const myExistingReview = state.user ? reviews.find((r) => r.userId === state.user.uid) : null;
    const officePosts = (isCenter || isTrainer || isCompany || isServiceOffice) ? [] : s.agencyPosts.filter((p) => p.agencyId === office.id);
    const partnerCourses = (isCenter || isTrainer) ? getEffectiveCourses().filter((c) => c.trainerId === office.ownerId || c.providerName === nameStr) : [];
    const trainerRatingAllowed = !isTrainer || canRateTrainer(office);

    const coverBgStyle = office.coverData
      ? `background-image:url('${escapeHtml(office.coverData)}')`
      : `background:${heroGradient}`;

    let pendingFbPostImg = "";

    tab.innerHTML = `
      <div class="fb-page-shell">
        <div class="fb-cover-box" style="${coverBgStyle}">
          <button type="button" class="fb-cover-back" id="btnBackDirList">← ${isAr ? "رجوع" : "Back"}</button>
          <span class="fb-cover-badge">${escapeHtml(getEntityTypeBadge(rawOfficeType, isAr))}</span>
        </div>

        <div class="fb-profile-body">
          <div class="fb-avatar-row">
            ${buildLogoHtml(office, nameStr, "fb-avatar-img")}
            <div style="display:flex;gap:5px;flex-wrap:wrap">
              <button type="button" id="btnShareEntity" class="btn-gold btn-sm">🔗 Share</button>
              <button type="button" id="btnZoomEntityQr" class="btn-outline btn-sm">QR</button>
              ${isOwner ? `<button type="button" id="btnEditMyEntityPortfolio" class="btn-primary btn-sm">⚙️ تعديل</button>` : `<button type="button" id="btnReportEntity" class="btn-report-sm">🚩 إبلاغ</button>`}
            </div>
          </div>

          <div class="fb-page-title">
            <span>${escapeHtml(isTrainer && office.trainerTitle ? `${office.trainerTitle} ${nameStr}` : nameStr)}</span>
            ${showBlueCheck ? `<span class="blue-check">✓</span>` : `<span class="status-badge status-pending">${!activeSub ? "غير مسجل" : "قيد التوثيق"}</span>`}
          </div>

          <div class="fb-page-meta">
            <span>⭐ <b>${stats.count ? stats.avg.toFixed(1) : "—"}</b> (${stats.count})</span>
            ${cityStr ? `<span>📍 ${escapeHtml(cityStr)}</span>` : ""}
            ${office.license ? `<span>📜 ${escapeHtml(office.license)}</span>` : ""}
            ${hoursStr ? `<span>⏰ ${escapeHtml(hoursStr)}</span>` : ""}
          </div>

          <div class="fb-actions-grid">
            ${office.ownerId && !isOwner ? `<button class="btn-contact btn-gold btn-chat-dir-office" data-uid="${office.ownerId}" data-name="${escapeHtml(nameStr)}">💬 ${t("contactChat")}</button>` : ""}
            ${office.phone ? `<a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(office.phone, `مرحباً ${nameStr} — تواصل عبر منصة آفاق`)}">🟢 ${t("contactWhatsApp")}</a>` : ""}
            ${office.phone ? `<a class="btn-contact btn-call" href="tel:${escapeHtml(office.phone)}">📞 ${escapeHtml(office.phone)}</a>` : ""}
            ${websiteUrl ? `<a class="btn-contact btn-web" target="_blank" rel="noopener" href="${escapeHtml(websiteUrl)}">🌐 الموقع</a>` : ""}
          </div>
        </div>
      </div>

      ${!activeSub ? `
        <div class="expiry-banner danger">⚠️ هذه الجهة حالياً <b>غير مسجّلة من آفاق</b> بسبب انتهاء الاشتراك الشهري.</div>
      ` : ""}

      <!-- صندوق النشر المباشر المجاني لمكاتب إلحاق العمالة والسياحة الموثّقة -->
      ${canFbPublish ? `
        <div class="fb-composer-card">
          <div class="fb-composer-head">✍️ انشر منشوراً جديداً على صفحتك الرسمية (مجاني حالياً — ويمكنك تمييزه ⭐ بعد النشر)</div>
          <input type="text" id="fbQuickTitle" class="input" placeholder="عنوان الوظيفة أو العرض السياحي *" />
          <div class="form-row">
            <input type="text" id="fbQuickCountry" class="input" placeholder="الدولة (مثلاً: السعودية / الإمارات)" />
            <input type="text" id="fbQuickSalary" class="input" placeholder="الراتب أو السعر" />
          </div>
          <textarea id="fbQuickBody" class="textarea" rows="2" placeholder="اكتب التفاصيل والشروط المطلوبة..."></textarea>
          <img id="fbQuickImgPrev" class="fb-post-photo hidden" style="max-height:150px" alt="Preview" />
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px">
            <label class="btn-outline btn-sm" style="cursor:pointer">📷 إرفاق صورة<input type="file" id="fbQuickImgFile" accept="image/*" style="display:none" /></label>
            <button type="button" id="fbQuickPublishBtn" class="btn-primary btn-sm">نشر على صفحتي 🚀</button>
          </div>
        </div>
      ` : (isOwner && isCompany && office.verified ? `
        <div class="company-info-banner" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <span>🏬 حساب الشركات المعتمدة (داخل وخارج مصر) مخصص لطلب العمالة عبر <b>منصة آفاق</b> بدون نشر مباشر.</span>
          <button type="button" id="btnCompanyPageManpower" class="btn-gold btn-sm">📋 اطلب عمالة من آفاق الآن</button>
        </div>
      ` : (isOwner && !office.verified ? `
        <div class="expiry-banner danger" style="margin-bottom:10px">🔒 لا يمكنك النشر أو التعامل قبل توثيق الحساب من تبويب «التوثيق» وموافقة إدارة آفاق.</div>
      ` : ""))}

      <!-- منشورات الصفحة أو كورساتها -->
      ${(isCenter || isTrainer) ? `
        <div class="entity-portfolio-section">
          <div class="entity-section-heading">🎓 ${isAr ? "كورسات آفاق المعتمدة" : "Afaq Courses"} (${partnerCourses.length})</div>
          <div id="singleCenterCoursesBox"></div>
        </div>
      ` : (!isCompany && !isServiceOffice ? `
        <div class="entity-portfolio-section">
          <div class="entity-section-heading">📢 ${isAr ? officeMeta.postsAr : officeMeta.postsEn} (${officePosts.length})</div>
          <div id="singleDirPostsBox"></div>
        </div>
      ` : "")}

      <!-- النبذة والخدمات والدول -->
      <div class="entity-portfolio-section">
        <div class="entity-section-heading">✨ ${isTrainer ? "نبذة المدرب وخبراته" : "نبذة التعريف والخدمات"}</div>
        <p class="job-desc" style="margin-top:0">${escapeHtml(aboutStr || "جهة موثّقة على منصة آفاق.")}</p>

        ${countriesList.length ? `
          <div class="pro-tag-list" style="margin-bottom:10px">
            ${countriesList.map((cn) => `<span class="pro-tag-chip" style="background:#ECFDF5;color:#065F46;border-color:#A7F3D0">🌍 ${escapeHtml(cn)}</span>`).join("")}
          </div>
        ` : ""}

        ${servicesList.length ? `
          <div class="entity-services-grid" style="margin-bottom:10px">
            ${servicesList.map((sv) => `
              <div class="entity-service-card">
                <div class="entity-service-head">
                  <span class="entity-service-title">${escapeHtml(getLocalizedText(sv.title))}</span>
                  ${sv.price ? `<span class="entity-service-price">${escapeHtml(getLocalizedText(sv.price))}</span>` : ""}
                </div>
                ${sv.desc ? `<div class="entity-service-desc">${escapeHtml(getLocalizedText(sv.desc))}</div>` : ""}
              </div>
            `).join("")}
          </div>
        ` : ""}

        ${isTrainer ? `
          ${office.placesTaught ? `<div class="note-box"><strong>🏫 درّب سابقاً في:</strong><br/>${escapeHtml(getLocalizedText(office.placesTaught))}</div>` : ""}
          ${office.placesTrained ? `<div class="note-box"><strong>📚 تدرّب وتأهّل في:</strong><br/>${escapeHtml(getLocalizedText(office.placesTrained))}</div>` : ""}
        ` : `
          <div class="entity-info-grid">
            <div class="entity-info-cell"><div class="entity-info-label">📍 المدينة</div><div class="entity-info-val">${escapeHtml(cityStr || "-")}</div></div>
            <div class="entity-info-cell"><div class="entity-info-label">🗺️ العنوان</div><div class="entity-info-val">${escapeHtml(addressStr || cityStr || "-")}</div></div>
            ${hoursStr ? `<div class="entity-info-cell"><div class="entity-info-label">🕒 المواعيد</div><div class="entity-info-val">${escapeHtml(hoursStr)}</div></div>` : ""}
            ${office.license ? `<div class="entity-info-cell"><div class="entity-info-label">📜 الترخيص</div><div class="entity-info-val">${escapeHtml(office.license)}</div></div>` : ""}
          </div>
        `}
      </div>

      ${isTrainer && trainerCerts.length ? `
        <div class="entity-portfolio-section">
          <div class="entity-section-heading">🏅 شهادات واعتمادات المدرب (${trainerCerts.length})</div>
          <div class="cert-thumbs-row">
            ${trainerCerts.map((tc) => `
              <div class="cert-thumb-item">
                ${tc.img ? `<img src="${tc.img}" class="btn-zoom-trainer-cert" alt="Cert" />` : ""}
                <div class="cert-thumb-title">${escapeHtml(tc.title || "شهادة معتمدة")}</div>
              </div>
            `).join("")}
          </div>
        </div>
      ` : ""}

      <!-- التقييمات -->
      <div class="entity-portfolio-section">
        <div class="entity-section-heading">⭐ تقييمات وآراء المتعاملين (${stats.count})</div>
        <div class="rating-summary-banner">
          <div><div class="rating-big-num">${stats.count ? stats.avg.toFixed(1) : "0.0"}</div><div class="muted-xs">${stats.count} تقييم حقيقي</div></div>
          <div style="text-align:end"><div class="stars-row" style="font-size:18px">${renderStars(stats.avg)}</div></div>
        </div>

        ${!isOwner ? (
          trainerRatingAllowed ? `
            <div class="doc-capture-box" style="margin-bottom:12px">
              <div class="form-label">${myExistingReview ? "تعديل تقييمك:" : "قيّم تجربتك بكل أمانة:"}</div>
              <div class="star-picker" id="officeStarPicker">
                ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-pick-btn ${(myExistingReview?.rating || 5) >= n ? "active" : ""}" data-star="${n}">★</button>`).join("")}
              </div>
              <textarea id="inpReviewComment" class="textarea" style="min-height:66px;margin-bottom:8px" placeholder="اكتب تجربتك لمساعدة غيرك...">${escapeHtml(myExistingReview?.comment || "")}</textarea>
              <button type="button" id="btnSubmitOfficeReview" class="btn-primary btn-sm full-width">${myExistingReview ? "تحديث التقييم ⭐" : "إرسال التقييم ⭐"}</button>
            </div>
          ` : `<div class="company-info-banner">🔒 تقييم المدرب متاح فقط للمتدربين الذين حجزوا وحضروا معه كورساً عبر آفاق.</div>`
        ) : ""}

        <div id="officeReviewsList">
          ${!reviews.length
            ? `<p class="muted-sm" style="text-align:center;padding:8px 0">لا توجد تقييمات بعد.</p>`
            : reviews.map((rv) => {
                const canDel = isSuperAdmin() || (state.user && rv.userId === state.user.uid);
                return `
                  <div class="review-card">
                    <div class="review-head">
                      <div><span class="review-author">👤 ${escapeHtml(rv.userName || "مستخدم آفاق")}</span> <span class="muted-xs">${escapeHtml(relTime(rv.createdAtMs, state.lang))}</span></div>
                      <span class="stars-row">${renderStars(rv.rating)}</span>
                    </div>
                    ${rv.comment ? `<div class="review-comment">${escapeHtml(rv.comment)}</div>` : ""}
                    ${canDel ? `<div style="margin-top:6px"><button class="btn-danger-outline btn-sm btn-del-review" data-rid="${rv.id}">${t("deleteBtn")}</button></div>` : ""}
                  </div>
                `;
              }).join("")}
        </div>
      </div>
    `;

    tab.querySelector("#btnCompanyPageManpower")?.addEventListener("click", () => ctx.openManpowerModal());

    tab.querySelector("#fbQuickImgFile")?.addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      pendingFbPostImg = await compressImageFile(f, 920, 920, 0.72);
      const prev = tab.querySelector("#fbQuickImgPrev");
      if (prev) { prev.src = pendingFbPostImg; prev.classList.remove("hidden"); }
    });

    tab.querySelector("#fbQuickPublishBtn")?.addEventListener("click", async () => {
      const titleVal = tab.querySelector("#fbQuickTitle").value.trim();
      const bodyVal = tab.querySelector("#fbQuickBody").value.trim();
      if (!titleVal || !bodyVal) return core().showToast("اكتب عنوان وتفاصيل المنشور أولاً.");
      const btn = tab.querySelector("#fbQuickPublishBtn");
      btn.disabled = true;
      try {
        const [titleBi, countryBi, salaryBi, reqsBi] = await Promise.all([
          core().createBilingualText(titleVal),
          core().createBilingualText(tab.querySelector("#fbQuickCountry").value.trim() || cityStr || "مصر"),
          core().createBilingualText(tab.querySelector("#fbQuickSalary").value.trim() || "يُحدد في المقابلة"),
          core().createBilingualText(bodyVal)
        ]);
        await addDoc(collection(db, "agency_posts"), {
          officeType: rawOfficeType, agencyId: office.id, posterId: state.user.uid,
          agencyName: office.name || { ar: nameStr, en: nameStr },
          agencyVerified: Boolean(office.verified),
          specialty: "specOther", title: titleBi, country: countryBi, salary: salaryBi,
          requirements: reqsBi, imageData: pendingFbPostImg,
          featured: false, featuredUntilMs: 0,
          createdAt: serverTimestamp(), createdAtMs: Date.now()
        });
        pendingFbPostImg = "";
        core().showToast("تم نشر المنشور على صفحتك الرسمية بنجاح ✅");
        await loadAllData();
      } catch (err) { core().showToast(err.message); btn.disabled = false; }
    });

    document.getElementById("btnBackDirList").addEventListener("click", () => { s.selectedOfficeId = null; renderTileDirectoryView(ctx); });
    document.getElementById("btnShareEntity")?.addEventListener("click", () => shareEntityPortfolio(office, rawOfficeType, nameStr, ctx));
    document.getElementById("btnZoomEntityQr")?.addEventListener("click", () => ctx.openImageLightbox?.(qrSrc));
    document.getElementById("btnEditMyEntityPortfolio")?.addEventListener("click", () => {
      ctx.openAccountWithTab(["trainer", "center"].includes(rawOfficeType) ? "training_studio" : "business_studio");
    });
    document.getElementById("btnReportEntity")?.addEventListener("click", () => {
      ctx.openReportModal?.({ targetType: isTrainer ? "trainer" : isCenter ? "center" : "entity_page", targetId: office.id, targetTitle: nameStr, targetOwnerId: office.ownerId || office.id, targetCollection: "agency_pages" });
    });
    tab.querySelectorAll(".btn-zoom-trainer-cert").forEach((img) => img.addEventListener("click", () => ctx.openImageLightbox?.(img.src)));
    tab.querySelector(".btn-chat-dir-office")?.addEventListener("click", (e) => {
      if (!checkVerified()) return;
      ctx.startDirectChat(e.currentTarget.dataset.uid, e.currentTarget.dataset.name);
    });

    let chosenStars = Number(myExistingReview?.rating || 5);
    const starBtns = tab.querySelectorAll("#officeStarPicker .star-pick-btn");
    starBtns.forEach((b) => b.addEventListener("click", () => {
      chosenStars = Number(b.dataset.star);
      starBtns.forEach((x) => x.classList.toggle("active", Number(x.dataset.star) <= chosenStars));
    }));

    document.getElementById("btnSubmitOfficeReview")?.addEventListener("click", async () => {
      if (!state.user) { core().showToast(t("loginRequired")); document.getElementById("authModal")?.classList.remove("hidden"); return; }
      if (!checkVerified()) return;
      if (ctx.submitOfficeReview) await ctx.submitOfficeReview(office, chosenStars, (document.getElementById("inpReviewComment")?.value || "").trim());
    });

    tab.querySelectorAll(".btn-del-review").forEach((b) => {
      b.addEventListener("click", async () => {
        const ok = await core().showConfirm({ title: t("deleteBtn"), bodyHtml: "هل تريد حذف هذا التقييم نهائياً؟" });
        if (ok && ctx.deleteOfficeReview) await ctx.deleteOfficeReview(b.dataset.rid);
      });
    });

    if (isCenter || isTrainer) {
      const box = document.getElementById("singleCenterCoursesBox");
      if (!partnerCourses.length) {
        box.innerHTML = `<p class="muted-sm">لا توجد كورسات معتمدة منشورة حالياً.</p>`;
      } else {
        box.innerHTML = partnerCourses.map((c) => {
          const isHost = Boolean(isSuperAdmin() || (state.user && c.trainerId === state.user.uid));
          const booking = findUserApprovedBookingForCourse(c.id, s);
          const canEnterLive = c.deliveryMode !== "offline" && (isHost || Boolean(booking));
          const reg = getCourseRegistrationStatus ? getCourseRegistrationStatus(c) : { closed: false };
          const isOff = c.deliveryMode === "offline" || c.deliveryMode === "hybrid";
          return `
            <div class="course-card">
              <h3>${escapeHtml(getLocalizedText(c.title))}</h3>
              <div class="muted-xs" style="color:#1D4ED8;font-weight:700;margin-bottom:4px">${escapeHtml(getCourseModeText(c, ctx, isAr))}</div>
              <div class="muted-xs" style="margin-bottom:6px">📅 ${escapeHtml(c.startDate || "")} ${c.timeFrom ? `⏰ ${escapeHtml(c.timeFrom)}` : ""} • 💰 ${c.priceEGP || 0} ${cur}</div>
              <div class="actions-row" style="margin-top:0;flex-wrap:wrap">
                ${reg.closed ? `<span class="status-badge status-approved">✅ تم — أُغلق الاشتراك</span>` : `<button class="btn-primary btn-sm btn-enroll-cc" data-cid="${c.id}">${t("enrollNowBtn")}</button>`}
                ${canEnterLive ? `<button class="btn-gold btn-sm btn-live-cc" data-cid="${c.id}">🎥 القاعة اللايف</button>` : ""}
                ${isOff ? `<button class="btn-outline btn-sm btn-off-pics-cc" data-cid="${c.id}">📸 صور القاعة</button>` : ""}
                <button class="btn-outline btn-sm btn-inq-cc" data-ctitle="${escapeHtml(getLocalizedText(c.title))}">💬 استفسار</button>
              </div>
            </div>
          `;
        }).join("");

        box.querySelectorAll(".btn-enroll-cc").forEach((b) => b.addEventListener("click", () => {
          if (!state.user) { core().showToast(t("loginRequired")); document.getElementById("authModal")?.classList.remove("hidden"); return; }
          if (!checkVerified()) return;
          const crs = partnerCourses.find((x) => x.id === b.dataset.cid);
          if (crs) ctx.openCourseBookingModal(crs);
        }));
        box.querySelectorAll(".btn-live-cc").forEach((b) => b.addEventListener("click", () => {
          const crs = partnerCourses.find((x) => x.id === b.dataset.cid);
          if (!crs || !ctx.openLiveClassroomModal) return;
          const isHost = Boolean(isSuperAdmin() || (state.user && crs.trainerId === state.user.uid));
          ctx.openLiveClassroomModal(crs, { isHost, bookingId: findUserApprovedBookingForCourse(crs.id, s)?.id || null });
        }));
        box.querySelectorAll(".btn-off-pics-cc").forEach((b) => b.addEventListener("click", () => {
          const crs = partnerCourses.find((x) => x.id === b.dataset.cid);
          if (crs) openPublicOfflineGalleryModal(crs, ctx);
        }));
        box.querySelectorAll(".btn-inq-cc").forEach((b) => b.addEventListener("click", () => openInquiryChat?.(`استفسار بخصوص كورس: ${b.dataset.ctitle}`)));
      }
    } else if (!isCompany && !isServiceOffice) {
      ctx.renderOfficePostsList(document.getElementById("singleDirPostsBox"), officePosts, officeMeta.emptyPostsAr);
    }
    return;
  }

  // ===== ب) شاشة الدليل الرئيسية للقسم المختار =====
  const prevQ = document.getElementById("dirSearchInput")?.value || "";
  const isCoursesOnly = dirType === "courses";
  const isCentersOnly = dirType === "centers";
  const isTrainersOnly = dirType === "trainers";
  const allowPostsTab = Boolean(meta.allowPostsTab);
  const canPublishHere = isCoursesOnly ? (isSuperAdmin() || isTrainerOrCenter()) : allowPostsTab ? (isSuperAdmin() || state.userData?.role === dirType) : false;

  tab.innerHTML = `
    <div class="jobs-toolbar">
      <div style="display:flex;align-items:center;gap:8px">
        <button id="btnBackHomeFromDir" class="btn-outline btn-sm">🏠 ${t("navHome")}</button>
        <h2 style="font-size:15.5px;color:var(--navy)">${isAr ? meta.ar : meta.en}</h2>
      </div>
      ${canPublishHere ? `<button id="btnDirAction" class="btn-gold btn-sm">${isCoursesOnly ? t("submitTrainerCourseBtn") : t("postOfficeAdBtn")}</button>` : ""}
    </div>

    ${dirType === "company" ? `
      <div class="company-info-banner">🏬 دليل الشركات المعتمدة (داخل وخارج مصر) — تسجيل مجاني وتطلب احتياجاتها من العمالة عبر <b>منصة آفاق</b> فقط.</div>
    ` : ""}

    ${allowPostsTab ? `
      <div class="sub-tabs">
        <button class="sub-tab-btn ${subTab === "pages" ? "active" : ""}" data-dirtab="pages">${isAr ? meta.pagesAr : meta.pagesEn}</button>
        <button class="sub-tab-btn ${subTab === "posts" ? "active" : ""}" data-dirtab="posts">${isAr ? meta.postsAr : meta.postsEn}</button>
      </div>
    ` : ""}

    <div class="search-box">
      <input type="text" id="dirSearchInput" list="professionsCatalogList" placeholder="${isAr ? "ابحث هنا بالاسم أو الخدمة أو المدينة..." : "Search..."}" value="${escapeHtml(prevQ)}" />
    </div>

    <div id="dirContentArea"></div>
  `;

  document.getElementById("btnBackHomeFromDir").addEventListener("click", () => core().openTab("home"));
  tab.querySelectorAll("[data-dirtab]").forEach((btn) => btn.addEventListener("click", () => { s.directorySubTab = btn.dataset.dirtab; renderTileDirectoryView(ctx); }));
  document.getElementById("btnDirAction")?.addEventListener("click", () => {
    if (!checkVerified()) return;
    if (isCoursesOnly) {
      if (isSuperAdmin()) ctx.openHomePostModal("course");
      else ctx.openTrainerCourseModal();
      return;
    }
    if (!canPostOfficeAd(dirType)) { core().showToast(t("subRequiredToPost")); ctx.openAccountWithTab("verify"); return; }
    ctx.openPostJobModal("office", dirType);
  });

  const searchInp = document.getElementById("dirSearchInput");

  const buildOfficeCardHtml = (ag, hidePostCount, expiredFlag) => {
    const nameStr = getLocalizedText(ag.name);
    const fullName = ag.officeType === "trainer" && ag.trainerTitle ? `${ag.trainerTitle} ${nameStr}` : nameStr;
    const stats = getStats(ag.id);
    const count = hidePostCount ? 0 : s.agencyPosts.filter((p) => p.agencyId === ag.id).length;
    const svList = Array.isArray(ag.services) ? ag.services.slice(0, 3) : [];
    const showCheck = Boolean(ag.verified) && !expiredFlag;

    return `
      <div class="job-card ${expiredFlag ? "office-expired-card" : ""}">
        <div class="job-card-head">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1">
            ${buildLogoHtml(ag, nameStr, "top-rated-logo")}
            <div style="min-width:0">
              <div class="agency-name-row">
                <span class="job-title">${escapeHtml(fullName)}</span>
                ${showCheck ? `<span class="blue-check">✓</span>` : ""}
              </div>
              <div class="job-company">📍 ${escapeHtml(getLocalizedText(ag.city))}</div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
            ${expiredFlag
              ? `<span class="badge-unregistered">غير مسجل من آفاق</span>`
              : (stats.count > 0 ? `<span class="rating-pill">★ ${stats.avg.toFixed(1)} (${stats.count})</span>` : `<span class="rating-pill muted">جديد</span>`)}
            ${!expiredFlag && !hidePostCount && ag.verified ? `<span class="muted-xs">${count} منشور</span>` : ""}
          </div>
        </div>
        <p class="job-desc">${escapeHtml(getLocalizedText(ag.about))}</p>
        ${svList.length ? `<div class="job-tags" style="margin-top:0">${svList.map((sv) => `<span class="job-tag">✓ ${escapeHtml(getLocalizedText(sv.title))}</span>`).join("")}</div>` : ""}
        <div class="actions-row" style="margin-top:6px">
          <button class="${expiredFlag ? "btn-outline" : "btn-primary"} btn-sm btn-open-dir-office" data-oid="${ag.id}">فتح الصفحة والمنشورات ←</button>
          <button class="btn-outline btn-sm btn-share-dir-office" data-oid="${ag.id}" data-otype="${ag.officeType || dirType}" data-name="${escapeHtml(nameStr)}">🔗 Share</button>
        </div>
      </div>
    `;
  };

  const drawOfficeCards = (area, list, emptyMsg, hidePostCount = false) => {
    if (!list.length) { area.innerHTML = `<div class="card empty-state"><p>${emptyMsg}</p></div>`; return; }
    const activeList = sortByRating(list.filter((ag) => isSubscribed(ag)));
    const expiredList = sortByRating(list.filter((ag) => !isSubscribed(ag)));
    let html = activeList.map((ag) => buildOfficeCardHtml(ag, hidePostCount, false)).join("");
    if (expiredList.length) {
      html += `<div class="unregistered-section-divider">⚠️ جهات غير مسجّلة حالياً (اشتراك منتهي)</div>`;
      html += expiredList.map((ag) => buildOfficeCardHtml(ag, hidePostCount, true)).join("");
    }
    area.innerHTML = html;
    area.querySelectorAll(".btn-open-dir-office").forEach((btn) => btn.addEventListener("click", () => { s.selectedOfficeId = btn.dataset.oid; renderTileDirectoryView(ctx); }));
    area.querySelectorAll(".btn-share-dir-office").forEach((btn) => btn.addEventListener("click", () => shareEntityPortfolio({ id: btn.dataset.oid }, btn.dataset.otype, btn.dataset.name, ctx)));
  };

  const drawBody = () => {
    const area = document.getElementById("dirContentArea");
    if (!area) return;
    const q = (searchInp.value || "").trim().toLowerCase();

    if (isCoursesOnly) {
      const list = getEffectiveCourses().filter((c) =>
        [c.title?.ar, c.title?.en, c.body?.ar, c.body?.en, c.providerName, c.providerDisplay, c.location, c.trainingLocation?.ar]
          .filter(Boolean).join(" ").toLowerCase().includes(q)
      );
      if (!list.length) { area.innerHTML = `<div class="card empty-state"><p>${meta.emptyPostsAr}</p></div>`; return; }

      area.innerHTML = list.map((c) => {
        const trStats = c.trainerId ? getStats(c.trainerId) : { avg: 0, count: 0 };
        const isHost = Boolean(isSuperAdmin() || (state.user && c.trainerId === state.user.uid));
        const booking = findUserApprovedBookingForCourse(c.id, s);
        const canEnterLive = c.deliveryMode !== "offline" && (isHost || Boolean(booking));
        const reg = getCourseRegistrationStatus ? getCourseRegistrationStatus(c) : { closed: false };
        const isOff = c.deliveryMode === "offline" || c.deliveryMode === "hybrid";
        const sched = Array.isArray(c.schedule) ? c.schedule : [];

        return `
          <div class="course-card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;flex-wrap:wrap">
              <h3>${escapeHtml(getLocalizedText(c.title))}</h3>
              <span class="job-tag afaq-badge">آفاق للتدريب</span>
            </div>
            <div class="course-meta">
              <span class="job-tag">📅 ${escapeHtml(c.startDate || "")} ${c.timeFrom ? `⏰ ${escapeHtml(c.timeFrom)} - ${escapeHtml(c.timeTo || "")}` : ""}</span>
              ${c.duration ? `<span class="job-tag">⏱ ${escapeHtml(getLocalizedText(c.duration))}</span>` : ""}
              ${trStats.count > 0 ? `<span class="rating-pill">★ ${trStats.avg.toFixed(1)}</span>` : ""}
              ${reg.closed ? `<span class="status-badge status-approved">✅ تم — أُغلق الاشتراك (قبل 3 ساعات)</span>` : `<span class="status-badge status-new">🟢 الاشتراك مفتوح</span>`}
            </div>
            <div class="muted-xs" style="font-weight:800;color:var(--navy);margin-bottom:4px">👨‍🏫 ${escapeHtml(getCourseProviderLine(c, isAr))}</div>
            <div class="muted-xs" style="font-weight:700;color:#1D4ED8;margin-bottom:6px">${escapeHtml(getCourseModeText(c, ctx, isAr))}</div>
            ${c.days?.length ? `<div class="muted-xs" style="margin-bottom:5px">🗓️ الأيام: <b>${escapeHtml(Array.isArray(c.days) ? c.days.join("، ") : c.days)}</b></div>` : ""}
            <p class="job-desc">${escapeHtml(getLocalizedText(c.body))}</p>

            ${sched.length ? `
              <details style="margin:6px 0 8px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:9px;padding:7px 9px;font-size:12px">
                <summary style="cursor:pointer;font-weight:800;color:#1E3A8A">📅 عرض جدول المحاضرات (${sched.length} محاضرة)</summary>
                <div style="margin-top:5px">
                  ${sched.map((l, i) => `<div style="padding:3px 0;border-bottom:1px dashed #E2E8F0">${i + 1}. ${escapeHtml(l.title || "")} — ${escapeHtml(l.date || "")} (${escapeHtml(l.timeFrom || "")} - ${escapeHtml(l.timeTo || "")})</div>`).join("")}
                </div>
              </details>
            ` : ""}

            <div class="course-prices">
              <div>
                ${c.marketPriceEGP ? `<div class="price-old">${t("marketPriceLabel")} ${c.marketPriceEGP} ${cur}</div>` : ""}
                <div class="price-new">${t("afaqPriceLabel")} ${Number(c.priceEGP || 0) > 0 ? `${c.priceEGP} ${cur}` : "مجاني"}</div>
              </div>
              <div class="actions-row" style="margin-top:0;flex-wrap:wrap">
                ${reg.closed ? `<button class="btn-outline btn-sm" disabled style="opacity:0.75">✅ تم — أُغلق الاشتراك</button>` : `<button class="btn-primary btn-sm btn-dir-enroll" data-cid="${c.id}">${t("enrollNowBtn")}</button>`}
                ${canEnterLive ? `<button class="btn-gold btn-sm btn-dir-live-crs" data-cid="${c.id}">🎥 القاعة اللايف</button>` : ""}
                ${isOff ? `<button class="btn-outline btn-sm btn-dir-off-pics" data-cid="${c.id}">📸 صور المحاضرة الأوفلاين</button>` : ""}
                <button class="btn-outline btn-sm btn-dir-inquire-crs" data-ctitle="${escapeHtml(getLocalizedText(c.title))}">💬 استفسار</button>
                <button class="btn-report-sm btn-report-crs" data-cid="${c.id}" data-title="${escapeHtml(getLocalizedText(c.title))}" data-owner="${c.trainerId || "ADMIN"}">🚩 إبلاغ</button>
                ${isSuperAdmin() ? `<button class="btn-outline btn-sm btn-dir-edit-crs" data-cid="${c.id}">${t("editExtendCourseBtn")}</button>` : ""}
                ${isSuperAdmin() ? `<button class="btn-danger-outline btn-dir-cancel-crs" data-cid="${c.id}">${t("cancelCourseAdminBtn")}</button>` : ""}
              </div>
            </div>
          </div>
        `;
      }).join("");

      area.querySelectorAll(".btn-dir-enroll").forEach((b) => b.addEventListener("click", () => {
        if (!state.user) { core().showToast(t("loginRequired")); document.getElementById("authModal")?.classList.remove("hidden"); return; }
        if (!checkVerified()) return;
        const course = list.find((c) => c.id === b.dataset.cid);
        if (course) ctx.openCourseBookingModal(course);
      }));
      area.querySelectorAll(".btn-dir-live-crs").forEach((b) => b.addEventListener("click", () => {
        const course = list.find((c) => c.id === b.dataset.cid);
        if (!course || !ctx.openLiveClassroomModal) return;
        const isHost = Boolean(isSuperAdmin() || (state.user && course.trainerId === state.user.uid));
        ctx.openLiveClassroomModal(course, { isHost, bookingId: findUserApprovedBookingForCourse(course.id, s)?.id || null });
      }));
      area.querySelectorAll(".btn-dir-off-pics").forEach((b) => b.addEventListener("click", () => {
        const course = list.find((c) => c.id === b.dataset.cid);
        if (course) openPublicOfflineGalleryModal(course, ctx);
      }));
      area.querySelectorAll(".btn-dir-inquire-crs").forEach((b) => b.addEventListener("click", () => openInquiryChat?.(`استفسار بخصوص كورس: ${b.dataset.ctitle}`)));
      area.querySelectorAll(".btn-report-crs").forEach((b) => b.addEventListener("click", () => ctx.openReportModal?.({ targetType: "course", targetId: b.dataset.cid, targetTitle: b.dataset.title, targetOwnerId: b.dataset.owner, targetCollection: "home_posts" })));
      area.querySelectorAll(".btn-dir-edit-crs").forEach((b) => b.addEventListener("click", () => { const c = list.find((x) => x.id === b.dataset.cid); if (c) ctx.openAdminEditCourseModal(c, false); }));
      area.querySelectorAll(".btn-dir-cancel-crs").forEach((b) => b.addEventListener("click", async () => {
        const c = list.find((x) => x.id === b.dataset.cid);
        if (!c) return;
        const ok = await core().showConfirm({ title: t("cancelCourseAdminBtn"), bodyHtml: t("cancelCourseConfirm") });
        if (ok) await ctx.handleAdminCancelCourse(c);
      }));
      return;
    }

    if (isCentersOnly) {
      drawOfficeCards(area, getAllOfficesByType("center").filter((o) => [o.name?.ar, o.name?.en, o.city?.ar, o.about?.ar].filter(Boolean).join(" ").toLowerCase().includes(q)), meta.emptyPagesAr, true);
      return;
    }
    if (isTrainersOnly) {
      drawOfficeCards(area, getAllOfficesByType("trainer").filter((o) => [o.name?.ar, o.name?.en, o.trainerTitle, o.city?.ar, o.about?.ar].filter(Boolean).join(" ").toLowerCase().includes(q)), meta.emptyPagesAr, true);
      return;
    }
    if (allowPostsTab && subTab === "posts") {
      const posts = s.agencyPosts.filter((p) => (p.officeType || "agency") === dirType).filter((p) => [p.title?.ar, p.title?.en, p.country?.ar, p.agencyName?.ar, p.requirements?.ar].filter(Boolean).join(" ").toLowerCase().includes(q));
      ctx.renderOfficePostsList(area, posts, meta.emptyPostsAr);
      return;
    }

    drawOfficeCards(area, getAllOfficesByType(dirType).filter((o) => [o.name?.ar, o.name?.en, o.city?.ar, o.about?.ar, o.license].filter(Boolean).join(" ").toLowerCase().includes(q)), meta.emptyPagesAr, !allowPostsTab);
  };

  searchInp.addEventListener("input", drawBody);
  drawBody();
}

window.AfaqProHome = {
  refreshHomeWidgets: () => { if (lastHomeCtx?.loadAllData) lastHomeCtx.loadAllData(); else if (lastHomeCtx) renderHomeTilesView(lastHomeCtx); },
  openEntityPage: (uid) => {
    if (!lastHomeCtx || !uid) return;
    const { s, core } = lastHomeCtx;
    const found = (s.agencyPages || []).find((p) => p.id === uid || p.ownerId === uid);
    const oType = found?.officeType || core().state?.userData?.role || "agency";
    s.activeDirectoryType = oType === "center" ? "centers" : oType === "trainer" ? "trainers" : oType;
    s.selectedOfficeId = found?.id || uid;
    core().openTab("agencies");
    renderTileDirectoryView(lastHomeCtx);
  }
};
