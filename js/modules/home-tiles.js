// ===== وحدة الرئيسية، بوابة التوثيق الإلزامي، البورتفوليو الملون بـ QR وShare، ونظام الكورسات (v21) =====

const ADVICE_COLORS = ["adv-c0", "adv-c1", "adv-c2", "adv-c3", "adv-c4", "adv-c5"];

// ألوان وهوية بصرية مستقلة لكل فئة بورتفوليو
const ENTITY_HERO_GRADIENTS = {
  company: "linear-gradient(135deg, #1e293b 0%, #3b5998 100%)",
  agency: "linear-gradient(135deg, #0B1F3A 0%, #b88625 100%)",
  tourism: "linear-gradient(135deg, #0b6e75 0%, #d97706 100%)",
  service: "linear-gradient(135deg, #312e81 0%, #6366f1 100%)",
  trainer: "linear-gradient(135deg, #4c1d95 0%, #7c3aed 100%)",
  center: "linear-gradient(135deg, #065f46 0%, #b88625 100%)"
};

let handledEntityDeepLink = false;

// 12 أيقونة سريعة (3 صفوف × 4 أيقونات متساوية)
const HOME_TILES = [
  // الصف 1: الوظائف والمدربون والباحثون
  { id: "jobs_afaq", icon: "⭐", bg: "#FEF9C3", ar: "وظائف آفاق", en: "Afaq Jobs" },
  { id: "trainers", icon: "👨‍🏫", bg: "#E0E7FF", ar: "تقييم المدربين", en: "Trainers & Ratings" },
  { id: "jobs_agency", icon: "✈️", bg: "#FEF3C7", ar: "وظائف المكاتب", en: "Agency Jobs" },
  { id: "jobs_seekers", icon: "👷", bg: "#FFEDD5", ar: "الباحثون عن عمل", en: "Job Seekers" },

  // الصف 2: صفحات وبورتفوليو المكاتب والشركات
  { id: "agency", icon: "🏛️", bg: "#DBEAFE", ar: "مكاتب إلحاق العمالة", en: "Recruitment Offices" },
  { id: "tourism", icon: "🏝️", bg: "#E0F2FE", ar: "شركات السياحة", en: "Tourism & Visas" },
  { id: "service", icon: "📄", bg: "#EDE9FE", ar: "خدمات السفر", en: "Travel Services" },
  { id: "company", icon: "🏬", bg: "#FCE7F3", ar: "الشركات المعتمدة", en: "Approved Companies" },

  // الصف 3: التدريب والخدمات الشخصية
  { id: "courses", icon: "🎓", bg: "#DCFCE7", ar: "الكورسات والتدريب", en: "Courses" },
  { id: "centers", icon: "🏫", bg: "#F3E8FF", ar: "مراكز التدريب", en: "Training Centers" },
  { id: "wallet", icon: "💳", bg: "#CCFBF1", ar: "المحفظة", en: "Wallet" },
  { id: "portfolio", icon: "🪪", bg: "#FEE2E2", ar: "بورتفوليو / CV", en: "Portfolio / CV" }
];

const DIRECTORY_META = {
  tourism: {
    ar: "شركات السياحة والتأشيرات",
    en: "Tourism & Visa Companies",
    badgeAr: "شركة سياحة وتأشيرات",
    badgeEn: "Tourism & Visas",
    servicesHeadingAr: "✈️ خدمات السياحة والتأشيرات",
    servicesHeadingEn: "✈️ Tourism & Visa Services",
    postsAr: "منشورات السياحة",
    postsEn: "Tourism Posts",
    pagesAr: "الشركات (الأعلى تقييماً)",
    pagesEn: "Companies (Top Rated)",
    emptyPostsAr: "لا توجد منشورات لشركات السياحة والتأشيرات حالياً.",
    emptyPagesAr: "لا توجد شركات سياحة وتأشيرات مسجّلة حالياً.",
    allowPostsTab: true
  },
  agency: {
    ar: "مكاتب إلحاق العمالة بالخارج",
    en: "Overseas Recruitment Agencies",
    badgeAr: "شركة إلحاق عمالة بالخارج",
    badgeEn: "Recruitment Agency",
    servicesHeadingAr: "💼 مجالات التوظيف والخدمات",
    servicesHeadingEn: "💼 Recruitment Services",
    postsAr: "منشورات المكاتب",
    postsEn: "Agency Posts",
    pagesAr: "المكاتب (الأعلى تقييماً)",
    pagesEn: "Agencies (Top Rated)",
    emptyPostsAr: "لا توجد منشورات لمكاتب إلحاق العمالة حالياً.",
    emptyPagesAr: "لا توجد مكاتب مسجلة مطابقة للبحث.",
    allowPostsTab: true
  },
  service: {
    ar: "مكاتب خدمات السفر والترجمة",
    en: "Travel Services & Translation",
    badgeAr: "مكتب خدمات سفر وترجمة",
    badgeEn: "Travel Services Office",
    servicesHeadingAr: "📄 قائمة الخدمات والأسعار الاسترشادية",
    servicesHeadingEn: "📄 Services & Guide Prices",
    postsAr: "خدمات السفر",
    postsEn: "Travel Services",
    pagesAr: "المكاتب (الأعلى تقييماً)",
    pagesEn: "Offices (Top Rated)",
    emptyPostsAr: "مكاتب الخدمات تُعرض كبورتفوليو خدمات فقط.",
    emptyPagesAr: "لا توجد مكاتب خدمات سفر مسجّلة حالياً.",
    allowPostsTab: false
  },
  company: {
    ar: "الشركات المعتمدة (داخل وخارج مصر)",
    en: "Approved Companies (Local & Abroad)",
    badgeAr: "شركة معتمدة",
    badgeEn: "Approved Company",
    servicesHeadingAr: "🏢 مجالات عمل الشركة",
    servicesHeadingEn: "🏢 Company Specialties",
    postsAr: "الشركات المعتمدة",
    postsEn: "Approved Companies",
    pagesAr: "الشركات (الأعلى تقييماً)",
    pagesEn: "Companies (Top Rated)",
    emptyPostsAr: "الشركات المعتمدة تطلب عمالة من آفاق فقط بدون نشر مباشر.",
    emptyPagesAr: "لا توجد شركات معتمدة مسجّلة حالياً.",
    allowPostsTab: false
  },
  courses: {
    ar: "الكورسات والتدريبات المعتمدة",
    en: "Verified Courses & Training",
    badgeAr: "كورس معتمد من آفاق",
    badgeEn: "Afaq Course",
    servicesHeadingAr: "🎓 الكورسات",
    servicesHeadingEn: "🎓 Courses",
    postsAr: "الكورسات والتدريبات",
    postsEn: "Courses & Training",
    pagesAr: "الكورسات",
    pagesEn: "Courses",
    emptyPostsAr: "لا توجد كورسات مطابقة للبحث حالياً.",
    emptyPagesAr: "لا توجد كورسات حالياً.",
    allowPostsTab: false
  },
  centers: {
    ar: "مراكز التدريب والتأهيل",
    en: "Training Centers & Academies",
    badgeAr: "مركز تدريب وتأهيل شريك لآفاق",
    badgeEn: "Afaq Partner Training Center",
    servicesHeadingAr: "🎓 مجالات التدريب وبرامج التأهيل",
    servicesHeadingEn: "🎓 Training & Qualification Programs",
    postsAr: "مراكز التدريب",
    postsEn: "Training Centers",
    pagesAr: "المراكز (الأعلى تقييماً)",
    pagesEn: "Centers (Top Rated)",
    emptyPostsAr: "لا توجد مراكز تدريب مسجّلة حالياً.",
    emptyPagesAr: "لا توجد مراكز تدريب أو أكاديميات مسجّلة حالياً.",
    allowPostsTab: false
  },
  trainers: {
    ar: "المدربون المعتمدون وتقييماتهم",
    en: "Verified Trainers & Ratings",
    badgeAr: "مدرب معتمد على آفاق",
    badgeEn: "Verified Afaq Trainer",
    servicesHeadingAr: "🎯 مجالات وتخصصات التدريب",
    servicesHeadingEn: "🎯 Training Specialties",
    postsAr: "المدربون",
    postsEn: "Trainers",
    pagesAr: "المدربون (الأعلى تقييماً)",
    pagesEn: "Trainers (Top Rated)",
    emptyPostsAr: "لا يوجد مدربون مسجّلون حالياً.",
    emptyPagesAr: "لا يوجد مدربون معتمدون مسجّلون حالياً.",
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
    return isAr
      ? `آفاق للتدريب بالشراكة مع ${c.providerName}`
      : `Afaq Training in partnership with ${c.providerName}`;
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
  return isAr ? "🌐 أونلاين (عن بُعد)" : "🌐 Online";
}

function buildLogoHtml(office, nameStr, cls = "top-rated-logo") {
  if (office?.logoBase64) {
    return `<img src="${office.logoBase64}" class="${cls}" alt="Logo" />`;
  }
  const initial = (nameStr || "A").trim().charAt(0).toUpperCase();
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
        text: isAr ? `تصفح بورتفوليو ${nameStr} الموثّق على منصة آفاق:` : `View ${nameStr}'s verified portfolio on Afaq:`,
        url
      });
      return;
    } catch (_) {}
  }
  try {
    await navigator.clipboard.writeText(url);
    ctx.core().showToast(isAr ? "تم نسخ رابط البورتفوليو للمشاركة ✓" : "Portfolio link copied ✓");
  } catch (_) {
    prompt(isAr ? "انسخ رابط البورتفوليو:" : "Copy portfolio link:", url);
  }
}

function findUserApprovedBookingForCourse(courseId, s) {
  return (s.myWalletRequests || []).find(
    (w) => w.requestType === "course_booking" && w.courseId === courseId && w.status === "approved"
  ) || null;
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

// ===== 1. رسم الصفحة الرئيسية الكاملة =====
export function renderHomeTilesView(ctx) {
  const container = document.getElementById("homeDynamicContent");
  if (!container) return;

  const {
    core,
    s,
    isSuperAdmin,
    isTrainerOrCenter,
    isUnverifiedBusiness,
    requireVerifiedAccount,
    getEffectiveCourses,
    getFeaturedItems,
    SEED_ADVICE
  } = ctx;

  const getStats = ctx.getOfficeRatingStats || (() => ({ avg: 0, count: 0 }));
  const getTopRated = ctx.getTopRatedEntities || (() => []);
  const checkVerified = requireVerifiedAccount || (() => true);
  const needsVerifyLock = Boolean(isUnverifiedBusiness && isUnverifiedBusiness());

  const { state, t, escapeHtml, getLocalizedText } = core();
  const isAr = state.lang === "ar";
  const advices = [...s.homePosts.filter((x) => x.type === "advice"), ...SEED_ADVICE];
  const courses = getEffectiveCourses();
  const featuredItems = getFeaturedItems();
  const topRated = getTopRated(10);
  const fbUrl = (s.transferSettings?.facebookUrl || "").trim();

  container.innerHTML = `
    ${needsVerifyLock ? `
      <div class="expiry-banner danger" style="margin-bottom:12px;display:flex;flex-direction:column;gap:8px;align-items:flex-start">
        <div>
          🔒 <b>${isAr ? "حسابك غير موثّق بعد!" : "Account Verification Required!"}</b><br/>
          ${isAr
            ? "حسابات الشركات والمكاتب والمدربين ومراكز التدريب تتطلب <b>رفع أوراق التوثيق وموافقة الإدارة</b> قبل تنفيذ أي إجراء داخل التطبيق (نشر، طلب عمالة، كورسات، أو شات)."
            : "Business, Office, Trainer & Center accounts require <b>document verification & Admin approval</b> before taking actions on Afaq."}
        </div>
        <button id="btnHomeGoVerifyNow" class="btn-gold btn-sm">📷 ${isAr ? "توثيق حسابي الآن ←" : "Verify My Account Now →"}</button>
      </div>
    ` : ""}

    <!-- 1. كارت طلب عمالة من آفاق -->
    <div class="manpower-cta-card">
      <div>
        <div style="font-size:15px;font-weight:800">${t("requestManpowerBtn")}</div>
        <p>${isAr ? "خدمة مخصصة للشركات ومكاتب إلحاق العمالة ومكاتب السياحة والمكاتب فقط — أرسل احتياجك وسنتولى الترشيح." : "Exclusively for Companies, Recruitment, Tourism & Offices — send your staffing needs."}</p>
      </div>
      <button id="btnHomeManpower" class="btn-gold">${t("requestManpowerBtn")}</button>
    </div>

    ${(isSuperAdmin() || isTrainerOrCenter()) ? `
      <div class="actions-row" style="margin-top:0;margin-bottom:14px">
        ${isSuperAdmin() ? `<button id="btnOpenHomePost" class="btn-primary full-width">${t("addHomePostBtn")}</button>` : ""}
        ${(isTrainerOrCenter() || isSuperAdmin()) ? `<button id="btnOpenTrainerCourse" class="btn-gold full-width">${t("submitTrainerCourseBtn")}</button>` : ""}
      </div>
    ` : ""}

    <!-- 2. شبكة الـ 12 أيقونة سريعة -->
    <div class="home-block">
      <div class="home-block-title"><span>⚡ ${isAr ? "الأقسام السريعة" : "Quick Sections"}</span></div>
      <div class="home-tiles-grid">
        ${HOME_TILES.map((tile) => `
          <button class="home-tile-btn" data-tile="${tile.id}">
            <span class="home-tile-icon" style="background:${tile.bg}">${tile.icon}</span>
            <span class="home-tile-label">${isAr ? tile.ar : tile.en}</span>
          </button>
        `).join("")}
      </div>
    </div>

    <!-- 3. شريط الأعلى تقييماً على آفاق -->
    ${topRated.length ? `
      <div class="home-block">
        <div class="home-block-title">
          <span>🏆 ${isAr ? "الأعلى تقييماً على آفاق" : "Top Rated on Afaq"}</span>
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
                  <span class="muted-xs" style="font-weight:800;color:var(--navy)">${isAr ? "البورتفوليو ←" : "Portfolio →"}</span>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    ` : ""}

    <!-- 4. شريط نصائح التوظيف والعمل (داخل وخارج مصر) -->
    <div class="home-block">
      <div class="home-block-title">
        <span>💡 ${t("homeAdviceTitle")}</span>
        <span class="muted-xs">${isAr ? "اسحب لليمين واليسار ↔" : "Swipe ↔"}</span>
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

    <!-- 5. شريط الكورسات -->
    <div class="home-block">
      <div class="home-block-title">
        <span>🎓 ${t("homeCoursesTitle")}</span>
        <button id="btnSeeAllCourses" class="btn-outline btn-sm">${isAr ? "عرض الكل" : "See All"}</button>
      </div>
      <div class="h-scroll-strip">
        ${courses.map((c) => {
          const trStats = c.trainerId ? getStats(c.trainerId) : { avg: 0, count: 0 };
          return `
            <div class="course-slide-card" data-course-id="${c.id}">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap">
                  <span class="job-tag afaq-badge">آفاق للتدريب</span>
                  <span class="job-tag">${c.deliveryMode === "offline" ? (isAr ? "📍 أوفلاين" : "📍 Offline") : (isAr ? "🌐 أونلاين" : "🌐 Online")}</span>
                </div>
                <h3>${escapeHtml(getLocalizedText(c.title))}</h3>
                <div class="muted-xs" style="margin-top:4px;font-weight:700;color:var(--navy)">
                  👨‍🏫 ${escapeHtml(getCourseProviderLine(c, isAr))}
                  ${trStats.count > 0 ? `<span class="rating-pill" style="margin-inline-start:4px">★ ${trStats.avg.toFixed(1)}</span>` : ""}
                </div>
                <div class="muted-xs" style="margin-top:3px;color:#1D4ED8;font-weight:700">${escapeHtml(getCourseModeText(c, ctx, isAr))}</div>
                <p class="muted-xs" style="margin-top:5px;line-height:1.5">${escapeHtml(getLocalizedText(c.body)).slice(0, 85)}...</p>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px dashed var(--border);padding-top:8px;margin-top:4px">
                <div>
                  ${c.marketPriceEGP ? `<div class="price-old">${c.marketPriceEGP} ${t("egp")}</div>` : ""}
                  <div class="price-new" style="font-size:14px">${c.priceEGP || 0} ${t("egp")}</div>
                </div>
                <span class="btn-primary btn-sm">${t("enrollNowBtn")}</span>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </div>

    <!-- 6. شريط الإعلانات المميزة -->
    ${featuredItems.length ? `
      <div class="home-block">
        <div class="home-block-title">
          <span>⭐ ${t("homeFeaturedTitle")}</span>
          <span class="muted-xs">${isAr ? "اسحب ↔" : "Swipe ↔"}</span>
        </div>
        <div class="h-scroll-strip">
          ${featuredItems.map((f) => `
            <div class="featured-slide-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px">
                <span class="featured-ribbon">⭐ ${isAr ? "إعلان مميز" : "Featured"}</span>
                ${f.badge ? `<span class="muted-xs">${escapeHtml(f.badge)}</span>` : ""}
              </div>
              <h3 style="font-size:13.5px;font-weight:800;color:var(--navy);margin-bottom:4px">${escapeHtml(getLocalizedText(f.title))}</h3>
              <p style="font-size:12px;color:#423309;line-height:1.55">${escapeHtml(getLocalizedText(f.body)).slice(0, 120)}</p>
              ${f.isAdminFeatured && isSuperAdmin() && !f.isSeed ? `<button class="btn-danger-outline btn-del-home" style="margin-top:8px" data-id="${f.id}">${t("deleteBtn")}</button>` : ""}
            </div>
          `).join("")}
        </div>
      </div>
    ` : ""}

    <!-- 7. أيقونة فيسبوك أسفل الصفحة الرئيسية -->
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

  document.getElementById("btnHomeGoVerifyNow")?.addEventListener("click", () => {
    ctx.openAccountWithTab("verify");
  });

  document.getElementById("btnHomeManpower")?.addEventListener("click", async () => {
    if (!state.user) {
      core().showToast(t("loginRequired"));
      document.getElementById("authModal")?.classList.remove("hidden");
      return;
    }
    const role = state.userData?.role || "seeker";
    const allowed = isSuperAdmin() || role !== "seeker";
    if (!allowed) {
      const goSettings = await core().showConfirm({
        title: t("requestManpowerBtn"),
        bodyHtml: isAr
          ? "هذه الخدمة مخصصة لحسابات <b>الشركات ومكاتب إلحاق العمالة ومكاتب السياحة والمكاتب فقط</b> (غير متاحة لحسابات الباحثين عن عمل).<br/>هل تريد الذهاب إلى إعدادات حسابك لتغيير نوع الحساب؟"
          : "This service is exclusively for <b>Companies, Recruitment Agencies, Tourism &amp; Business Offices only</b> (not available for Job Seekers).<br/>Would you like to open Account Settings to switch your account type?",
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
      if (id === "wallet") {
        ctx.openAccountWithTab("wallet");
      } else if (id === "portfolio") {
        ctx.openAccountWithTab("portfolio");
      } else if (id === "jobs_afaq") {
        ctx.openJobsWithTab("afaq", "all");
      } else if (id === "jobs_agency") {
        ctx.openJobsWithTab("agency", "all");
      } else if (id === "jobs_seekers") {
        ctx.openJobsWithTab("seekers", "specs");
      } else if (id === "courses") {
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

  container.querySelectorAll(".course-slide-card").forEach((card) => {
    card.addEventListener("click", () => {
      if (!state.user) {
        core().showToast(t("loginRequired"));
        document.getElementById("authModal")?.classList.remove("hidden");
        return;
      }
      if (!checkVerified()) return;
      const course = courses.find((c) => c.id === card.dataset.courseId);
      if (course) ctx.openCourseBookingModal(course);
    });
  });

  container.querySelectorAll(".btn-del-home").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      ctx.deleteHomePost(btn.dataset.id);
    });
  });

  document.getElementById("btnHomeFacebook")?.addEventListener("click", (e) => {
    if (!fbUrl) {
      e.preventDefault();
      core().showToast(
        isSuperAdmin()
          ? "أضف رابط صفحة الفيسبوك من (حسابي ← لوحة الإدارة ← الإعدادات والأسعار)."
          : (isAr ? "سيتم تفعيل رابط صفحة فيسبوك قريباً." : "Facebook page link coming soon.")
      );
    }
  });

  tryHandleEntityDeepLink(ctx);
}

// ===== 2. شاشة عرض قسم الأيقونة المختارة + البورتفوليو الملون بـ QR وShare والتقييمات =====
export function renderTileDirectoryView(ctx) {
  const tab = document.getElementById("tab-agencies");
  if (!tab) return;

  const {
    core,
    s,
    isSuperAdmin,
    isTrainerOrCenter,
    canPostOfficeAd,
    requireVerifiedAccount,
    getEffectiveCourses,
    getAllOfficesByType,
    formatWhatsAppUrl
  } = ctx;

  const getStats = ctx.getOfficeRatingStats || (() => ({ avg: 0, count: 0 }));
  const getReviews = ctx.getOfficeReviews || (() => []);
  const sortByRating = ctx.sortOfficesByRating || ((arr) => arr);
  const isSubscribed = ctx.isEntitySubscribed || (() => true);
  const canRateTrainer = ctx.canUserRateTrainer || (() => false);
  const checkVerified = requireVerifiedAccount || (() => true);

  const { state, t, escapeHtml, getLocalizedText } = core();
  const relTime = core().formatRelativeTime || (() => "");
  const isAr = state.lang === "ar";
  const dirType = s.activeDirectoryType || "agency";
  const meta = DIRECTORY_META[dirType] || DIRECTORY_META.agency;
  const subTab = s.directorySubTab || "pages";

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
    const oTypeKey = rawOfficeType === "center"
      ? "centers"
      : rawOfficeType === "trainer"
        ? "trainers"
        : rawOfficeType;
    const officeMeta = DIRECTORY_META[oTypeKey] || meta;
    const heroGradient = ENTITY_HERO_GRADIENTS[rawOfficeType] || ENTITY_HERO_GRADIENTS.agency;
    const isCenter = rawOfficeType === "center";
    const isTrainer = rawOfficeType === "trainer";
    const isCompany = rawOfficeType === "company";
    const isServiceOffice = rawOfficeType === "service";
    const isOwner = Boolean(state.user && office.ownerId === state.user.uid);
    const activeSub = isSubscribed(office);
    const showBlueCheck = Boolean(office.verified) && activeSub;

    const nameStr = getLocalizedText(office.name);
    const cityStr = getLocalizedText(office.city);
    const addressStr = getLocalizedText(office.address);
    const hoursStr = getLocalizedText(office.workingHours);
    const aboutStr = getLocalizedText(office.about);
    const websiteUrl = (office.website || "").trim();
    const servicesList = Array.isArray(office.services) ? office.services : [];
    const trainerCerts = Array.isArray(office.trainerCerts) ? office.trainerCerts : [];

    const shareUrl = getEntityShareUrl(rawOfficeType, office.id);
    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=4&data=${encodeURIComponent(shareUrl)}`;

    const stats = getStats(office.id);
    const reviews = getReviews(office.id);
    const myExistingReview = state.user ? reviews.find((r) => r.userId === state.user.uid) : null;
    const officePosts = (isCenter || isTrainer || isCompany || isServiceOffice)
      ? []
      : s.agencyPosts.filter((p) => p.agencyId === office.id);
    const partnerCourses = (isCenter || isTrainer)
      ? getEffectiveCourses().filter((c) => c.trainerId === office.ownerId || c.providerName === nameStr)
      : [];

    const trainerRatingAllowed = !isTrainer || canRateTrainer(office);

    tab.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;flex-wrap:wrap">
        <button id="btnBackDirList" class="btn-outline btn-sm">${t("backToOffices")}</button>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button id="btnShareEntity" class="btn-gold btn-sm">🔗 ${isAr ? "مشاركة (Share)" : "Share"}</button>
          ${isOwner ? `<button id="btnEditMyEntityPortfolio" class="btn-primary btn-sm">✏️ ${isAr ? "تعديل البورتفوليو" : "Edit Portfolio"}</button>` : ""}
          ${!isOwner ? `<button id="btnReportEntity" class="btn-report-sm">🚩 ${isAr ? "إبلاغ" : "Report"}</button>` : ""}
        </div>
      </div>

      ${!activeSub ? `
        <div class="expiry-banner danger">
          ⚠️ ${isAr
            ? "هذه الجهة حالياً <b>غير مسجّلة من آفاق</b> بسبب انتهاء الاشتراك الشهري أو عدم التجديد."
            : "This entity is currently <b>unregistered on Afaq</b> (subscription expired)."}
        </div>
      ` : ""}

      <div class="entity-portfolio-hero" style="background:${heroGradient}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
          <div style="min-width:0;flex:1">
            <span class="entity-partner-badge">
              ${!activeSub
                ? (isAr ? "⚠️ غير مسجل من آفاق" : "⚠️ Unregistered on Afaq")
                : isCenter
                  ? (isAr ? "🤝 شريك تدريب وتأهيل معتمد مع منصة آفاق" : "🤝 Official Afaq Training Partner")
                  : isTrainer
                    ? (isAr ? `👨‍🏫 ${escapeHtml(office.trainerTitle || "مدرب معتمد")} على منصة آفاق` : "👨‍🏫 Verified Trainer on Afaq")
                    : `🏛️ ${escapeHtml(getEntityTypeBadge(rawOfficeType, isAr))}`}
            </span>
            <div class="entity-hero-top">
              ${buildLogoHtml(office, nameStr, "entity-logo-box")}
              <div style="min-width:0;flex:1">
                <div class="agency-name-row">
                  <h2 style="font-size:18px;color:#fff;line-height:1.35">${escapeHtml(isTrainer && office.trainerTitle ? `${office.trainerTitle} ${nameStr}` : nameStr)}</h2>
                  ${showBlueCheck ? `<span class="blue-check">✓</span>` : ""}
                </div>
                <div class="entity-hero-meta">
                  <span class="rating-pill">★ ${stats.count ? stats.avg.toFixed(1) : "—"} (${stats.count} ${isAr ? "تقييم" : "reviews"})</span>
                  ${cityStr ? `<span class="entity-meta-chip">📍 ${escapeHtml(cityStr)}</span>` : ""}
                  ${office.license ? `<span class="entity-meta-chip">📜 ${t("licenseNo")} ${escapeHtml(office.license)}</span>` : ""}
                  ${!activeSub
                    ? `<span class="badge-unregistered">${isAr ? "غير مسجل من آفاق" : "Unregistered"}</span>`
                    : (!office.verified ? `<span class="status-badge status-pending">${t("notActivatedBadge")}</span>` : "")}
                </div>
              </div>
            </div>
          </div>

          <div id="btnZoomEntityQr" title="${isAr ? "اضغط لتكبير QR البورتفوليو" : "Tap to enlarge QR"}" style="background:#fff;padding:5px;border-radius:10px;text-align:center;flex-shrink:0;cursor:pointer;border:2px solid rgba(255,255,255,0.45)">
            <img src="${qrSrc}" alt="Portfolio QR" style="width:66px;height:66px;display:block;border-radius:4px" />
            <div style="font-size:9px;font-weight:800;color:#0B1F3A;margin-top:2px">QR</div>
          </div>
        </div>

        <div class="actions-row" style="margin-top:14px">
          ${office.ownerId && !isOwner ? `<button class="btn-contact btn-gold btn-chat-dir-office" data-uid="${office.ownerId}" data-name="${escapeHtml(nameStr)}">💬 ${t("contactChat")}</button>` : ""}
          ${office.phone ? `<a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(office.phone, `مرحباً ${nameStr} — تواصل عبر منصة آفاق`)}">🟢 ${t("contactWhatsApp")}</a>` : ""}
          ${office.phone ? `<a class="btn-contact btn-call" href="tel:${escapeHtml(office.phone)}">📞 ${escapeHtml(office.phone)}</a>` : ""}
          ${websiteUrl ? `<a class="btn-contact btn-web" target="_blank" rel="noopener" href="${escapeHtml(websiteUrl)}">🌐 ${isAr ? "الصفحة / الموقع" : "Page / Web"}</a>` : ""}
        </div>
      </div>

      <div class="entity-portfolio-section">
        <div class="entity-section-heading">✨ ${isTrainer ? (isAr ? "نبذة المدرب وخبراته العملية" : "Trainer Bio & Experience") : (isAr ? "نبذة التعريف ومجال العمل" : "About & Overview")}</div>
        <p class="job-desc" style="margin-top:0">${escapeHtml(aboutStr || (isAr ? "جهة مسجّلة على منصة آفاق." : "Registered entity on Afaq."))}</p>

        ${isTrainer ? `
          ${office.placesTaught ? `<div class="note-box"><strong>🏫 الأماكن التي درّب فيها سابقاً:</strong><br/>${escapeHtml(getLocalizedText(office.placesTaught))}</div>` : ""}
          ${office.placesTrained ? `<div class="note-box"><strong>📚 أماكن التأهيل والدراسة التي تدرّب فيها:</strong><br/>${escapeHtml(getLocalizedText(office.placesTrained))}</div>` : ""}
        ` : `
          <div class="entity-info-grid">
            <div class="entity-info-cell">
              <div class="entity-info-label">📍 ${isAr ? "المدينة / المحافظة" : "City"}</div>
              <div class="entity-info-val">${escapeHtml(cityStr || "-")}</div>
            </div>
            <div class="entity-info-cell">
              <div class="entity-info-label">🗺️ ${isAr ? "العنوان التفصيلي" : "Address"}</div>
              <div class="entity-info-val">${escapeHtml(addressStr || cityStr || "-")}</div>
            </div>
            ${hoursStr ? `
              <div class="entity-info-cell">
                <div class="entity-info-label">🕒 ${isAr ? "مواعيد العمل" : "Working Hours"}</div>
                <div class="entity-info-val">${escapeHtml(hoursStr)}</div>
              </div>
            ` : ""}
            ${office.license ? `
              <div class="entity-info-cell">
                <div class="entity-info-label">📜 ${isAr ? "رقم الترخيص / السجل" : "License No."}</div>
                <div class="entity-info-val">${escapeHtml(office.license)}</div>
              </div>
            ` : ""}
          </div>
        `}
      </div>

      ${isTrainer && trainerCerts.length ? `
        <div class="entity-portfolio-section">
          <div class="entity-section-heading">🏅 ${isAr ? "شهادات واعتمادات المدرب" : "Trainer Certificates"} (${trainerCerts.length})</div>
          <div class="cert-thumbs-row">
            ${trainerCerts.map((tc) => `
              <div class="cert-thumb-item">
                ${tc.img ? `<img src="${tc.img}" class="btn-zoom-trainer-cert" alt="${escapeHtml(tc.title || "Cert")}" />` : ""}
                <div class="cert-thumb-title">${escapeHtml(tc.title || "شهادة معتمدة")}</div>
              </div>
            `).join("")}
          </div>
        </div>
      ` : ""}

      <div class="entity-portfolio-section">
        <div class="entity-section-heading">${isAr ? officeMeta.servicesHeadingAr : officeMeta.servicesHeadingEn}</div>
        ${servicesList.length ? `
          <div class="entity-services-grid">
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
        ` : `
          <p class="muted-sm">${isAr
            ? "لم يضف صاحب الصفحة تفاصيل الخدمات بعد — يمكن إضافتها من (حسابي ← الإعدادات ← بورتفوليو الجهة)."
            : "No detailed services listed yet."}</p>
        `}
      </div>

      ${(isCenter || isTrainer)
        ? `<div class="entity-portfolio-section">
             <div class="entity-section-heading">🎓 ${isAr ? (isTrainer ? "كورسات آفاق مع هذا المدرب" : "كورسات آفاق بالشراكة مع المركز") : "Afaq Courses"} (${partnerCourses.length})</div>
             <div class="company-info-banner" style="margin-bottom:10px">
               ${isAr ? "تُنشر جميع الكورسات بعد المراجعة والاعتماد باسم <b>آفاق للتدريب</b>." : "All courses are reviewed and published under <b>Afaq Training</b>."}
             </div>
             <div id="singleCenterCoursesBox"></div>
           </div>`
        : (isCompany
            ? `<div class="company-info-banner">${isAr ? "🏬 الشركات المعتمدة تظهر ببياناتها الكاملة مجاناً وتطلب احتياجاتها من العمالة عبر <b>منصة آفاق</b> (بدون نشر مباشر)." : "🏬 Approved companies request manpower through <b>Afaq Platform</b>."}</div>`
            : isServiceOffice
              ? `<div class="company-info-banner">${isAr ? "📄 مكاتب خدمات السفر والترجمة تعرض بورتفوليو خدماتها الكامل وأرقام تواصلها مباشرة." : "📄 Travel service offices showcase their services portfolio and direct contacts."}</div>`
              : `<div class="entity-portfolio-section">
                   <div class="entity-section-heading">📢 ${isAr ? officeMeta.postsAr : officeMeta.postsEn} (${officePosts.length})</div>
                   <div id="singleDirPostsBox"></div>
                 </div>`)
      }

      <div class="entity-portfolio-section">
        <div class="entity-section-heading">⭐ ${isAr ? "تقييمات وآراء المتعاملين" : "Ratings & Reviews"}</div>
        <div class="rating-summary-banner">
          <div>
            <div class="rating-big-num">${stats.count ? stats.avg.toFixed(1) : "0.0"}</div>
            <div class="muted-xs">${stats.count} ${isAr ? "تقييم حقيقي" : "reviews"}</div>
          </div>
          <div style="text-align:end">
            <div class="stars-row" style="font-size:18px">${renderStars(stats.avg)}</div>
            <div class="muted-xs">${isAr ? "الجهات الأعلى تقييماً تظهر أولاً" : "Top rated appear first"}</div>
          </div>
        </div>

        ${!isOwner ? (
          trainerRatingAllowed ? `
            <div class="doc-capture-box" style="margin-bottom:12px">
              <div class="form-label">${myExistingReview
                ? (isAr ? "تعديل تقييمك السابق:" : "Update your review:")
                : (isAr ? "قيّم تجربتك بكل أمانة:" : "Rate your experience:")}</div>
              <div class="star-picker" id="officeStarPicker">
                ${[1, 2, 3, 4, 5].map((n) => `
                  <button type="button" class="star-pick-btn ${(myExistingReview?.rating || 5) >= n ? "active" : ""}" data-star="${n}">★</button>
                `).join("")}
              </div>
              <textarea id="inpReviewComment" class="textarea" style="min-height:66px;margin-bottom:8px" placeholder="${isAr ? "اكتب تجربتك بكل أمانة لمساعدة غيرك..." : "Share your honest experience..."}">${escapeHtml(myExistingReview?.comment || "")}</textarea>
              <button type="button" id="btnSubmitOfficeReview" class="btn-primary btn-sm full-width">
                ${myExistingReview ? (isAr ? "تحديث التقييم ⭐" : "Update Review ⭐") : (isAr ? "إرسال التقييم ⭐" : "Submit Review ⭐")}
              </button>
            </div>
          ` : `
            <div class="company-info-banner">
              🔒 ${isAr
                ? "لضمان مصداقية التقييمات، إضافة تقييم للمدرب متاحة <b>فقط للمتدربين الذين حجزوا وحضروا معه كورساً عبر آفاق</b>."
                : "To ensure authentic ratings, only trainees who booked a course with this trainer on Afaq can submit a review."}
            </div>
          `
        ) : `<div class="muted-xs" style="margin-bottom:10px">${isAr ? "لا يمكن لصاحب الصفحة تقييم صفحته بنفسه." : "Page owners cannot rate their own page."}</div>`}

        <div id="officeReviewsList">
          ${!reviews.length
            ? `<p class="muted-sm" style="text-align:center;padding:8px 0">${isAr ? "لا توجد تقييمات بعد." : "No reviews yet."}</p>`
            : reviews.map((rv) => {
                const canDel = isSuperAdmin() || (state.user && rv.userId === state.user.uid);
                return `
                  <div class="review-card">
                    <div class="review-head">
                      <div>
                        <span class="review-author">👤 ${escapeHtml(rv.userName || "مستخدم آفاق")}</span>
                        <span class="muted-xs" style="margin-inline-start:6px">${escapeHtml(relTime(rv.createdAtMs, state.lang))}</span>
                      </div>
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

    document.getElementById("btnBackDirList").addEventListener("click", () => {
      s.selectedOfficeId = null;
      renderTileDirectoryView(ctx);
    });
    document.getElementById("btnShareEntity")?.addEventListener("click", () => {
      shareEntityPortfolio(office, rawOfficeType, nameStr, ctx);
    });
    document.getElementById("btnZoomEntityQr")?.addEventListener("click", () => {
      ctx.openImageLightbox?.(qrSrc);
    });
    document.getElementById("btnEditMyEntityPortfolio")?.addEventListener("click", () => {
      ctx.openAccountWithTab("settings");
    });
    document.getElementById("btnReportEntity")?.addEventListener("click", () => {
      ctx.openReportModal?.({
        targetType: isTrainer ? "trainer" : isCenter ? "center" : "entity_page",
        targetId: office.id,
        targetTitle: nameStr,
        targetOwnerId: office.ownerId || office.id,
        targetCollection: "agency_pages"
      });
    });
    tab.querySelectorAll(".btn-zoom-trainer-cert").forEach((img) =>
      img.addEventListener("click", () => ctx.openImageLightbox?.(img.src))
    );
    tab.querySelector(".btn-chat-dir-office")?.addEventListener("click", (e) => {
      if (!checkVerified()) return;
      ctx.startDirectChat(e.currentTarget.dataset.uid, e.currentTarget.dataset.name);
    });

    let chosenStars = Number(myExistingReview?.rating || 5);
    const starBtns = tab.querySelectorAll("#officeStarPicker .star-pick-btn");
    const paintStars = (val) => {
      chosenStars = val;
      starBtns.forEach((b) => b.classList.toggle("active", Number(b.dataset.star) <= val));
    };
    starBtns.forEach((b) => b.addEventListener("click", () => paintStars(Number(b.dataset.star))));

    document.getElementById("btnSubmitOfficeReview")?.addEventListener("click", async () => {
      if (!state.user) {
        core().showToast(t("loginRequired"));
        document.getElementById("authModal")?.classList.remove("hidden");
        return;
      }
      if (!checkVerified()) return;
      const comment = (document.getElementById("inpReviewComment")?.value || "").trim();
      if (ctx.submitOfficeReview) await ctx.submitOfficeReview(office, chosenStars, comment);
    });

    tab.querySelectorAll(".btn-del-review").forEach((b) => {
      b.addEventListener("click", async () => {
        const ok = await core().showConfirm({
          title: t("deleteBtn"),
          bodyHtml: isAr ? "هل تريد حذف هذا التقييم نهائياً؟" : "Delete this review permanently?"
        });
        if (ok && ctx.deleteOfficeReview) await ctx.deleteOfficeReview(b.dataset.rid);
      });
    });

    if (isCenter || isTrainer) {
      const box = document.getElementById("singleCenterCoursesBox");
      if (!partnerCourses.length) {
        box.innerHTML = `<p class="muted-sm">${isAr ? "لا توجد كورسات منشورة حالياً." : "No published courses yet."}</p>`;
      } else {
        box.innerHTML = partnerCourses.map((c) => {
          const isHost = Boolean(isSuperAdmin() || (state.user && c.trainerId === state.user.uid));
          const booking = findUserApprovedBookingForCourse(c.id, s);
          const canEnterLive = c.deliveryMode !== "offline" && (isHost || Boolean(booking));
          return `
            <div class="course-card">
              <h3>${escapeHtml(getLocalizedText(c.title))}</h3>
              <div class="muted-xs" style="color:#1D4ED8;font-weight:700;margin-bottom:4px">${escapeHtml(getCourseModeText(c, ctx, isAr))}</div>
              <div class="muted-xs" style="margin-bottom:6px">📅 ${escapeHtml(c.startDate || "")}${c.duration ? ` • ⏱ ${escapeHtml(getLocalizedText(c.duration))}` : ""} • 💰 ${c.priceEGP || 0} ${t("egp")}</div>
              <div class="actions-row" style="margin-top:0;flex-wrap:wrap">
                <button class="btn-primary btn-sm btn-enroll-cc" data-cid="${c.id}">${t("enrollNowBtn")}</button>
                ${canEnterLive ? `<button class="btn-gold btn-sm btn-live-cc" data-cid="${c.id}">🎥 ${isHost ? (isAr ? "القاعة / تجريبي" : "Live / Practice") : (isAr ? "القاعة الأونلاين" : "Live Room")}</button>` : ""}
                <button class="btn-report-sm btn-report-cc" data-cid="${c.id}" data-title="${escapeHtml(getLocalizedText(c.title))}" data-owner="${c.trainerId || "ADMIN"}">🚩 ${isAr ? "إبلاغ" : "Report"}</button>
              </div>
            </div>
          `;
        }).join("");

        box.querySelectorAll(".btn-enroll-cc").forEach((b) =>
          b.addEventListener("click", () => {
            if (!state.user) {
              core().showToast(t("loginRequired"));
              document.getElementById("authModal")?.classList.remove("hidden");
              return;
            }
            if (!checkVerified()) return;
            const crs = partnerCourses.find((x) => x.id === b.dataset.cid);
            if (crs) ctx.openCourseBookingModal(crs);
          })
        );
        box.querySelectorAll(".btn-live-cc").forEach((b) =>
          b.addEventListener("click", () => {
            const crs = partnerCourses.find((x) => x.id === b.dataset.cid);
            if (!crs || !ctx.openLiveClassroomModal) return;
            const isHost = Boolean(isSuperAdmin() || (state.user && crs.trainerId === state.user.uid));
            const booking = findUserApprovedBookingForCourse(crs.id, s);
            ctx.openLiveClassroomModal(crs, { isHost, bookingId: booking?.id || null });
          })
        );
        box.querySelectorAll(".btn-report-cc").forEach((b) =>
          b.addEventListener("click", () => {
            ctx.openReportModal?.({
              targetType: "course",
              targetId: b.dataset.cid,
              targetTitle: b.dataset.title,
              targetOwnerId: b.dataset.owner,
              targetCollection: "home_posts"
            });
          })
        );
      }
    } else if (!isCompany && !isServiceOffice) {
      ctx.renderOfficePostsList(document.getElementById("singleDirPostsBox"), officePosts, officeMeta.emptyPostsAr);
    }
    return;
  }

  // ===== شاشة الدليل الرئيسية للقسم =====
  const prevQ = document.getElementById("dirSearchInput")?.value || "";
  const isCoursesOnly = dirType === "courses";
  const isCentersOnly = dirType === "centers";
  const isTrainersOnly = dirType === "trainers";
  const allowPostsTab = Boolean(meta.allowPostsTab);

  const canPublishHere = isCoursesOnly
    ? (isSuperAdmin() || isTrainerOrCenter())
    : allowPostsTab
      ? (isSuperAdmin() || state.userData?.role === dirType)
      : false;

  tab.innerHTML = `
    <div class="jobs-toolbar">
      <div style="display:flex;align-items:center;gap:8px">
        <button id="btnBackHomeFromDir" class="btn-outline btn-sm">🏠 ${t("navHome")}</button>
        <h2 style="font-size:15.5px;color:var(--navy)">${isAr ? meta.ar : meta.en}</h2>
      </div>
      ${canPublishHere ? `
        <button id="btnDirAction" class="btn-gold btn-sm">
          ${isCoursesOnly ? t("submitTrainerCourseBtn") : t("postOfficeAdBtn")}
        </button>
      ` : ""}
    </div>

    ${isCentersOnly ? `
      <div class="company-info-banner">
        ${isAr
          ? "🏫 مراكز التدريب والتأهيل الشريكة لآفاق — مرتّبة <b>حسب الأعلى تقييماً</b>. لكل مركز بورتفوليو تعريفي شامل، وتُنشر كورساته باسم <b>آفاق للتدريب بالشراكة مع المركز</b>."
          : "🏫 Partner Training Centers — sorted by <b>highest rating</b>."}
      </div>
    ` : ""}

    ${isTrainersOnly ? `
      <div class="company-info-banner">
        ${isAr
          ? "👨‍🏫 دليل المدربين المعتمدين وتقييماتهم — التقييمات حقيقية 100% من المتدربين الذين حجزوا وحضروا مع المدرب عبر آفاق."
          : "👨‍🏫 Verified Trainers & Ratings — reviews are submitted exclusively by verified course attendees."}
      </div>
    ` : ""}

    ${dirType === "company" ? `
      <div class="company-info-banner">
        ${isAr
          ? "🏬 دليل الشركات المعتمدة (داخل وخارج مصر) — تسجيل الشركات مجاني بالكامل، وتطلب احتياجاتها من العمالة عبر <b>منصة آفاق</b>."
          : "🏬 Approved Companies directory — free registration, staffing requests handled through <b>Afaq Platform</b>."}
      </div>
    ` : ""}

    ${allowPostsTab ? `
      <div class="sub-tabs">
        <button class="sub-tab-btn ${subTab === "pages" ? "active" : ""}" data-dirtab="pages">${isAr ? meta.pagesAr : meta.pagesEn}</button>
        <button class="sub-tab-btn ${subTab === "posts" ? "active" : ""}" data-dirtab="posts">${isAr ? meta.postsAr : meta.postsEn}</button>
      </div>
    ` : ""}

    <div class="search-box">
      <input type="text" id="dirSearchInput" list="professionsCatalogList" placeholder="${isAr ? "ابحث هنا بالاسم أو الخدمة أو المدينة..." : "Search by name, service, or city..."}" value="${escapeHtml(prevQ)}" />
    </div>

    <div id="dirContentArea"></div>

    ${dirType === "agency" ? `
      <div class="legal-notice">
        <strong>${t("legalTitle")}</strong>
        <span>${t("legalText")}</span>
      </div>
    ` : ""}
  `;

  document.getElementById("btnBackHomeFromDir").addEventListener("click", () => core().openTab("home"));

  tab.querySelectorAll("[data-dirtab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      s.directorySubTab = btn.dataset.dirtab;
      renderTileDirectoryView(ctx);
    });
  });

  document.getElementById("btnDirAction")?.addEventListener("click", () => {
    if (!checkVerified()) return;
    if (isCoursesOnly) {
      if (isSuperAdmin()) ctx.openHomePostModal("course");
      else ctx.openTrainerCourseModal();
      return;
    }
    if (!canPostOfficeAd(dirType)) {
      core().showToast(t("subRequiredToPost"));
      ctx.openAccountWithTab("verify");
      return;
    }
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
              ? `<span class="badge-unregistered">${isAr ? "غير مسجل من آفاق" : "Unregistered"}</span>`
              : (stats.count > 0
                  ? `<span class="rating-pill">★ ${stats.avg.toFixed(1)} (${stats.count})</span>`
                  : `<span class="rating-pill muted">${isAr ? "بدون تقييم" : "New"}</span>`)}
            ${!expiredFlag && !hidePostCount
              ? (ag.verified
                  ? `<span class="muted-xs">${count} ${t("postsCountLabel")}</span>`
                  : `<span class="status-badge status-pending">${t("notActivatedBadge")}</span>`)
              : ""}
            ${!expiredFlag && hidePostCount && ag.verified
              ? `<span class="verified-pill" style="font-size:10px">✓ ${isAr ? "معتمد" : "Verified"}</span>`
              : ""}
          </div>
        </div>
        <p class="job-desc">${escapeHtml(getLocalizedText(ag.about))}</p>
        ${svList.length ? `
          <div class="job-tags" style="margin-top:0">
            ${svList.map((sv) => `<span class="job-tag">✓ ${escapeHtml(getLocalizedText(sv.title))}</span>`).join("")}
          </div>
        ` : ""}
        <div class="actions-row" style="margin-top:6px">
          <button class="${expiredFlag ? "btn-outline" : "btn-primary"} btn-sm btn-open-dir-office" data-oid="${ag.id}">
            ${isAr ? "عرض البورتفوليو والتقييمات ←" : "View Portfolio & Reviews →"}
          </button>
          <button class="btn-outline btn-sm btn-share-dir-office" data-oid="${ag.id}" data-otype="${ag.officeType || dirType}" data-name="${escapeHtml(nameStr)}">🔗 Share</button>
        </div>
      </div>
    `;
  };

  const drawOfficeCards = (area, list, emptyMsg, hidePostCount = false) => {
    if (!list.length) {
      area.innerHTML = `<div class="card empty-state"><p>${emptyMsg}</p></div>`;
      return;
    }

    const activeList = sortByRating(list.filter((ag) => isSubscribed(ag)));
    const expiredList = sortByRating(list.filter((ag) => !isSubscribed(ag)));

    let html = activeList.map((ag) => buildOfficeCardHtml(ag, hidePostCount, false)).join("");
    if (expiredList.length) {
      html += `
        <div class="unregistered-section-divider">
          ⚠️ ${isAr ? "جهات غير مسجّلة حالياً من آفاق (اشتراك منتهي)" : "Currently Unregistered on Afaq (Subscription Expired)"}
        </div>
      `;
      html += expiredList.map((ag) => buildOfficeCardHtml(ag, hidePostCount, true)).join("");
    }

    area.innerHTML = html;

    area.querySelectorAll(".btn-open-dir-office").forEach((btn) => {
      btn.addEventListener("click", () => {
        s.selectedOfficeId = btn.dataset.oid;
        renderTileDirectoryView(ctx);
      });
    });
    area.querySelectorAll(".btn-share-dir-office").forEach((btn) => {
      btn.addEventListener("click", () => {
        shareEntityPortfolio({ id: btn.dataset.oid }, btn.dataset.otype, btn.dataset.name, ctx);
      });
    });
  };

  const drawBody = () => {
    const area = document.getElementById("dirContentArea");
    if (!area) return;
    const q = (searchInp.value || "").trim().toLowerCase();

    if (isCoursesOnly) {
      const list = getEffectiveCourses().filter((c) =>
        [c.title?.ar, c.title?.en, c.body?.ar, c.body?.en, c.providerName, c.providerDisplay, c.trainingLocation?.ar, c.trainingLocation?.en]
          .filter(Boolean).join(" ").toLowerCase().includes(q)
      );
      if (!list.length) {
        area.innerHTML = `<div class="card empty-state"><p>${meta.emptyPostsAr}</p></div>`;
        return;
      }
      area.innerHTML = list.map((c) => {
        const trStats = c.trainerId ? getStats(c.trainerId) : { avg: 0, count: 0 };
        const isHost = Boolean(isSuperAdmin() || (state.user && c.trainerId === state.user.uid));
        const booking = findUserApprovedBookingForCourse(c.id, s);
        const canEnterLive = c.deliveryMode !== "offline" && (isHost || Boolean(booking));
        return `
          <div class="course-card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px">
              <h3>${escapeHtml(getLocalizedText(c.title))}</h3>
              <span class="job-tag afaq-badge">آفاق للتدريب</span>
            </div>
            <div class="course-meta">
              <span class="job-tag">📅 ${t("courseStarts")} ${escapeHtml(c.startDate || "2027-01-15")}</span>
              ${c.duration ? `<span class="job-tag">⏱ ${escapeHtml(getLocalizedText(c.duration))}</span>` : ""}
              ${c.createdAtMs ? `<span class="post-time-badge">🕒 ${escapeHtml(relTime(c.createdAtMs, state.lang))}</span>` : ""}
              ${trStats.count > 0 ? `<span class="rating-pill">★ ${trStats.avg.toFixed(1)} (${trStats.count})</span>` : ""}
            </div>
            <div class="muted-xs" style="font-weight:800;color:var(--navy);margin-bottom:4px">👨‍🏫 ${escapeHtml(getCourseProviderLine(c, isAr))}</div>
            <div class="muted-xs" style="font-weight:700;color:#1D4ED8;margin-bottom:6px">${escapeHtml(getCourseModeText(c, ctx, isAr))}</div>
            <p class="job-desc">${escapeHtml(getLocalizedText(c.body))}</p>
            <div class="course-prices">
              <div>
                ${c.marketPriceEGP ? `<div class="price-old">${t("marketPriceLabel")} ${c.marketPriceEGP} ${t("egp")}</div>` : ""}
                <div class="price-new">${t("afaqPriceLabel")} ${c.priceEGP || 0} ${t("egp")}</div>
              </div>
              <div class="actions-row" style="margin-top:0;flex-wrap:wrap">
                <button class="btn-primary btn-sm btn-dir-enroll" data-cid="${c.id}">${t("enrollNowBtn")}</button>
                ${canEnterLive ? `<button class="btn-gold btn-sm btn-dir-live-crs" data-cid="${c.id}">🎥 ${isHost ? (isAr ? "القاعة / تجريبي" : "Live / Practice") : (isAr ? "القاعة الأونلاين" : "Live Room")}</button>` : ""}
                <button class="btn-report-sm btn-report-crs" data-cid="${c.id}" data-title="${escapeHtml(getLocalizedText(c.title))}" data-owner="${c.trainerId || "ADMIN"}">🚩 ${isAr ? "إبلاغ" : "Report"}</button>
                ${isSuperAdmin() ? `<button class="btn-outline btn-sm btn-dir-edit-crs" data-cid="${c.id}">${t("editExtendCourseBtn")}</button>` : ""}
                ${isSuperAdmin() ? `<button class="btn-danger-outline btn-dir-cancel-crs" data-cid="${c.id}">${t("cancelCourseAdminBtn")}</button>` : ""}
              </div>
            </div>
          </div>
        `;
      }).join("");

      area.querySelectorAll(".btn-dir-enroll").forEach((b) =>
        b.addEventListener("click", () => {
          if (!state.user) {
            core().showToast(t("loginRequired"));
            document.getElementById("authModal")?.classList.remove("hidden");
            return;
          }
          if (!checkVerified()) return;
          const course = list.find((c) => c.id === b.dataset.cid);
          if (course) ctx.openCourseBookingModal(course);
        })
      );
      area.querySelectorAll(".btn-dir-live-crs").forEach((b) =>
        b.addEventListener("click", () => {
          const course = list.find((c) => c.id === b.dataset.cid);
          if (!course || !ctx.openLiveClassroomModal) return;
          const isHost = Boolean(isSuperAdmin() || (state.user && course.trainerId === state.user.uid));
          const booking = findUserApprovedBookingForCourse(course.id, s);
          ctx.openLiveClassroomModal(course, { isHost, bookingId: booking?.id || null });
        })
      );
      area.querySelectorAll(".btn-report-crs").forEach((b) =>
        b.addEventListener("click", () => {
          ctx.openReportModal?.({
            targetType: "course",
            targetId: b.dataset.cid,
            targetTitle: b.dataset.title,
            targetOwnerId: b.dataset.owner,
            targetCollection: "home_posts"
          });
        })
      );
      area.querySelectorAll(".btn-dir-edit-crs").forEach((b) =>
        b.addEventListener("click", () => {
          const course = list.find((c) => c.id === b.dataset.cid);
          if (course) ctx.openAdminEditCourseModal(course, false);
        })
      );
      area.querySelectorAll(".btn-dir-cancel-crs").forEach((b) =>
        b.addEventListener("click", async () => {
          const course = list.find((c) => c.id === b.dataset.cid);
          if (!course) return;
          const ok = await core().showConfirm({ title: t("cancelCourseAdminBtn"), bodyHtml: t("cancelCourseConfirm") });
          if (ok) await ctx.handleAdminCancelCourse(course);
        })
      );
      return;
    }

    if (isCentersOnly) {
      const centers = getAllOfficesByType("center").filter((o) => {
        const svText = (o.services || []).map((x) => `${x.title?.ar || x.title || ""} ${x.desc?.ar || x.desc || ""}`).join(" ");
        return [o.name?.ar, o.name?.en, o.city?.ar, o.city?.en, o.about?.ar, o.about?.en, svText]
          .filter(Boolean).join(" ").toLowerCase().includes(q);
      });
      drawOfficeCards(area, centers, meta.emptyPagesAr, true);
      return;
    }

    if (isTrainersOnly) {
      const trainers = getAllOfficesByType("trainer").filter((o) => {
        const svText = (o.services || []).map((x) => `${x.title?.ar || x.title || ""}`).join(" ");
        return [o.name?.ar, o.name?.en, o.trainerTitle, o.city?.ar, o.about?.ar, o.placesTaught?.ar, o.placesTrained?.ar, svText]
          .filter(Boolean).join(" ").toLowerCase().includes(q);
      });
      drawOfficeCards(area, trainers, meta.emptyPagesAr, true);
      return;
    }

    if (allowPostsTab && subTab === "posts") {
      const posts = s.agencyPosts
        .filter((p) => (p.officeType || "agency") === dirType)
        .filter((p) =>
          [p.title?.ar, p.title?.en, p.country?.ar, p.country?.en, p.agencyName?.ar, p.agencyName?.en, p.requirements?.ar, p.requirements?.en, t(p.specialty || "specOther")]
            .filter(Boolean).join(" ").toLowerCase().includes(q)
        );
      ctx.renderOfficePostsList(area, posts, meta.emptyPostsAr);
      return;
    }

    const offices = getAllOfficesByType(dirType).filter((o) => {
      const svText = (o.services || []).map((x) => `${x.title?.ar || x.title || ""} ${x.desc?.ar || x.desc || ""}`).join(" ");
      return [o.name?.ar, o.name?.en, o.city?.ar, o.city?.en, o.address?.ar, o.address?.en, o.license, svText]
        .filter(Boolean).join(" ").toLowerCase().includes(q);
    });
    drawOfficeCards(area, offices, meta.emptyPagesAr, !allowPostsTab);
  };

  searchInp.addEventListener("input", drawBody);
  drawBody();
}
