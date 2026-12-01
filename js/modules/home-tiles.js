// ===== وحدة الصفحة الرئيسية والـ 12 أيقونة سريعة وشاشات الأقسام (v11) =====

const ADVICE_COLORS = ["adv-c0", "adv-c1", "adv-c2", "adv-c3", "adv-c4", "adv-c5"];

// 12 أيقونة سريعة (3 صفوف × 4 أيقونات متساوية)
const HOME_TILES = [
  // الصف 1: الوظائف والباحثون عن عمل
  { id: "jobs_afaq", icon: "⭐", bg: "#FEF9C3", ar: "وظائف آفاق", en: "Afaq Jobs" },
  { id: "jobs_companies", icon: "🏢", bg: "#E0E7FF", ar: "وظائف الشركات", en: "Company Jobs" },
  { id: "jobs_agency", icon: "✈️", bg: "#FEF3C7", ar: "وظائف المكاتب", en: "Agency Jobs" },
  { id: "jobs_seekers", icon: "👷", bg: "#FFEDD5", ar: "الباحثون عن عمل", en: "Job Seekers" },

  // الصف 2: صفحات المكاتب والشركات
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
    postsAr: "منشورات السياحة",
    postsEn: "Tourism Posts",
    pagesAr: "الشركات المسجلة",
    pagesEn: "Registered Companies",
    emptyPostsAr: "لا توجد منشورات لشركات السياحة والتأشيرات حالياً.",
    emptyPagesAr: "لا توجد شركات سياحة وتأشيرات مسجّلة حالياً."
  },
  agency: {
    ar: "مكاتب إلحاق العمالة بالخارج",
    en: "Overseas Recruitment Agencies",
    postsAr: "منشورات المكاتب",
    postsEn: "Agency Posts",
    pagesAr: "المكاتب المسجلة",
    pagesEn: "Agencies List",
    emptyPostsAr: "لا توجد منشورات لمكاتب إلحاق العمالة حالياً.",
    emptyPagesAr: "لا توجد مكاتب مسجلة مطابقة للبحث."
  },
  service: {
    ar: "مكاتب خدمات السفر والترجمة",
    en: "Travel Services & Translation",
    postsAr: "منشورات الخدمات",
    postsEn: "Service Posts",
    pagesAr: "المكاتب المسجلة",
    pagesEn: "Service Offices",
    emptyPostsAr: "لا توجد منشورات لخدمات السفر والترجمة حالياً.",
    emptyPagesAr: "لا توجد مكاتب خدمات سفر مسجّلة حالياً."
  },
  company: {
    ar: "الشركات المعتمدة (داخل وخارج مصر)",
    en: "Approved Companies (Local & Abroad)",
    postsAr: "منشورات الشركات",
    postsEn: "Company Posts",
    pagesAr: "الشركات المسجلة",
    pagesEn: "Approved Companies",
    emptyPostsAr: "لا توجد منشورات للشركات المعتمدة حالياً.",
    emptyPagesAr: "لا توجد شركات معتمدة مسجّلة حالياً."
  },
  courses: {
    ar: "الكورسات والتدريبات المعتمدة",
    en: "Verified Courses & Training",
    postsAr: "الكورسات والتدريبات",
    postsEn: "Courses & Training",
    pagesAr: "الكورسات",
    pagesEn: "Courses",
    emptyPostsAr: "لا توجد كورسات مطابقة للبحث حالياً.",
    emptyPagesAr: "لا توجد كورسات حالياً."
  },
  centers: {
    ar: "مراكز التدريب والأكاديميات",
    en: "Training Centers & Academies",
    postsAr: "مراكز التدريب",
    postsEn: "Training Centers",
    pagesAr: "المراكز المسجلة",
    pagesEn: "Registered Centers",
    emptyPostsAr: "لا توجد مراكز تدريب مسجّلة حالياً.",
    emptyPagesAr: "لا توجد مراكز تدريب أو أكاديميات مسجّلة حالياً."
  }
};

function getCourseProviderLine(c, isAr) {
  if (c.providerDisplay) return c.providerDisplay;
  if (c.providerType === "center" && c.providerName) {
    return isAr
      ? `كورس من آفاق بالتعاون مع ${c.providerName}`
      : `Afaq Course in collaboration with ${c.providerName}`;
  }
  if (c.providerType === "trainer" && c.providerName) {
    const prefix = c.trainerTitle ? `${c.trainerTitle} ` : "";
    return isAr ? `آفاق | ${prefix}${c.providerName}` : `Afaq | ${prefix}${c.providerName}`;
  }
  return c.providerName || (isAr ? "منصة آفاق | Afaq" : "Afaq Platform");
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
    getEffectiveCourses,
    getFeaturedItems,
    SEED_ADVICE
  } = ctx;

  const { state, t, escapeHtml, getLocalizedText } = core();
  const isAr = state.lang === "ar";
  const advices = [...s.homePosts.filter((x) => x.type === "advice"), ...SEED_ADVICE];
  const courses = getEffectiveCourses();
  const featuredItems = getFeaturedItems();
  const fbUrl = (s.transferSettings?.facebookUrl || "").trim();

  container.innerHTML = `
    <!-- 1. كارت طلب عمالة من آفاق (مخصص للشركات ومكاتب إلحاق العمالة) -->
    <div class="manpower-cta-card">
      <div>
        <div style="font-size:15px;font-weight:800">${t("requestManpowerBtn")}</div>
        <p>${isAr ? "خدمة مخصصة للشركات ومكاتب إلحاق العمالة فقط — أرسل احتياجك وسنتولى الترشيح." : "For Companies & Recruitment Agencies only — send your staffing needs."}</p>
      </div>
      <button id="btnHomeManpower" class="btn-gold">${t("requestManpowerBtn")}</button>
    </div>

    ${(isSuperAdmin() || isTrainerOrCenter()) ? `
      <div class="actions-row" style="margin-top:0;margin-bottom:14px">
        ${isSuperAdmin() ? `<button id="btnOpenHomePost" class="btn-primary full-width">${t("addHomePostBtn")}</button>` : ""}
        ${(isTrainerOrCenter() || isSuperAdmin()) ? `<button id="btnOpenTrainerCourse" class="btn-gold full-width">${t("submitTrainerCourseBtn")}</button>` : ""}
      </div>
    ` : ""}

    <!-- 2. شبكة الـ 12 أيقونة سريعة (3 صفوف × 4 أيقونات) -->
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

    <!-- 3. شريط معلومات ونصائح السفر المتحرك بألوان مختلفة -->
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

    <!-- 4. شريط الكورسات المتحرك في صف واحد -->
    <div class="home-block">
      <div class="home-block-title">
        <span>🎓 ${t("homeCoursesTitle")}</span>
        <button id="btnSeeAllCourses" class="btn-outline btn-sm">${isAr ? "عرض الكل" : "See All"}</button>
      </div>
      <div class="h-scroll-strip">
        ${courses.map((c) => `
          <div class="course-slide-card" data-course-id="${c.id}">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
                <span class="job-tag afaq-badge">آفاق | Afaq</span>
                <span class="job-tag">📅 ${escapeHtml(c.startDate || "2027-01-15")}</span>
              </div>
              <h3>${escapeHtml(getLocalizedText(c.title))}</h3>
              <div class="muted-xs" style="margin-top:4px;font-weight:700;color:var(--navy)">👨‍🏫 ${escapeHtml(getCourseProviderLine(c, isAr))}</div>
              <p class="muted-xs" style="margin-top:6px;line-height:1.5">${escapeHtml(getLocalizedText(c.body)).slice(0, 95)}...</p>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px dashed var(--border);padding-top:8px;margin-top:4px">
              <div>
                ${c.marketPriceEGP ? `<div class="price-old">${c.marketPriceEGP} ${t("egp")}</div>` : ""}
                <div class="price-new" style="font-size:14px">${c.priceEGP || 0} ${t("egp")}</div>
              </div>
              <span class="btn-primary btn-sm">${t("enrollNowBtn")}</span>
            </div>
          </div>
        `).join("")}
      </div>
    </div>

    <!-- 5. شريط الإعلانات المميزة -->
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

    <!-- 6. أيقونة فيسبوك أسفل الصفحة الرئيسية -->
    <a id="btnHomeFacebook" class="fb-footer-card" href="${fbUrl ? escapeHtml(fbUrl) : "#"}" ${fbUrl ? 'target="_blank" rel="noopener"' : ""}>
      <div style="display:flex;align-items:center;gap:10px">
        <span class="fb-footer-icon">f</span>
        <div>
          <div>${isAr ? "تابع صفحة منصة آفاق على فيسبوك" : "Follow Afaq Platform on Facebook"}</div>
          <div style="font-size:11px;font-weight:600;opacity:0.9">${isAr ? "أحدث الوظائف والكورسات ونصائح السفر يومياً" : "Latest jobs, courses & travel tips daily"}</div>
        </div>
      </div>
      <span>${isAr ? "←" : "→"}</span>
    </a>
  `;

  // حدث زر طلب العمالة
  document.getElementById("btnHomeManpower")?.addEventListener("click", async () => {
    if (!state.user) {
      core().showToast(t("loginRequired"));
      document.getElementById("authModal")?.classList.remove("hidden");
      return;
    }
    const role = state.userData?.role || "seeker";
    const allowed = isSuperAdmin() || role === "company" || role === "agency";
    if (!allowed) {
      const goSettings = await core().showConfirm({
        title: t("requestManpowerBtn"),
        bodyHtml: isAr
          ? "هذه الخدمة مخصصة لحسابات <b>الشركات</b> و<b>مكاتب إلحاق العمالة</b> فقط.<br/>هل تريد الذهاب إلى إعدادات حسابك لتغيير نوع الحساب؟"
          : "This service is exclusively for <b>Companies</b> and <b>Recruitment Agencies</b>.<br/>Would you like to open Account Settings to switch your account type?",
        okText: isAr ? "الذهاب للإعدادات" : "Open Settings"
      });
      if (goSettings) ctx.openAccountWithTab("settings");
      return;
    }
    ctx.openManpowerModal();
  });

  document.getElementById("btnOpenHomePost")?.addEventListener("click", () => ctx.openHomePostModal());
  document.getElementById("btnOpenTrainerCourse")?.addEventListener("click", () => ctx.openTrainerCourseModal());

  // أحداث الـ 12 أيقونة سريعة
  container.querySelectorAll(".home-tile-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.tile;
      if (id === "wallet") {
        ctx.openAccountWithTab("wallet");
      } else if (id === "portfolio") {
        ctx.openAccountWithTab("portfolio");
      } else if (id === "jobs_afaq") {
        ctx.openJobsWithTab("afaq", "all");
      } else if (id === "jobs_companies") {
        ctx.openJobsWithTab("companies", "all");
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
      } else if (id === "centers") {
        s.activeDirectoryType = "centers";
        s.directorySubTab = "pages";
        s.selectedOfficeId = null;
        core().openTab("agencies");
        renderTileDirectoryView(ctx);
      } else {
        // agency | tourism | service | company
        s.activeDirectoryType = id;
        s.directorySubTab = "pages";
        s.selectedOfficeId = null;
        core().openTab("agencies");
        renderTileDirectoryView(ctx);
      }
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
          ? "أضف رابط صفحة الفيسبوك من (حسابي ← لوحة الإدارة ← الإشعارات والإعدادات)."
          : (isAr ? "سيتم تفعيل رابط صفحة فيسبوك قريباً." : "Facebook page link coming soon.")
      );
    }
  });
}

// ===== 2. شاشة عرض قسم الأيقونة المختارة =====
export function renderTileDirectoryView(ctx) {
  const tab = document.getElementById("tab-agencies");
  if (!tab) return;

  const {
    core,
    s,
    isSuperAdmin,
    isTrainerOrCenter,
    canPostOfficeAd,
    getEffectiveCourses,
    getAllOfficesByType,
    formatWhatsAppUrl
  } = ctx;

  const { state, t, escapeHtml, getLocalizedText } = core();
  const isAr = state.lang === "ar";
  const dirType = s.activeDirectoryType || "agency";
  const meta = DIRECTORY_META[dirType] || DIRECTORY_META.agency;
  const subTab = s.directorySubTab || "pages";

  // عرض صفحة جهة / مكتب / مركز تدريب محدد
  if (s.selectedOfficeId) {
    const allOffices = [
      ...getAllOfficesByType("agency"),
      ...getAllOfficesByType("tourism"),
      ...getAllOfficesByType("service"),
      ...getAllOfficesByType("company"),
      ...getAllOfficesByType("center")
    ];
    const office = allOffices.find((o) => o.id === s.selectedOfficeId);
    if (!office) {
      s.selectedOfficeId = null;
      renderTileDirectoryView(ctx);
      return;
    }

    const isCenter = office.officeType === "center";
    const officePosts = isCenter ? [] : s.agencyPosts.filter((p) => p.agencyId === office.id);
    const centerCourses = isCenter
      ? getEffectiveCourses().filter((c) => c.trainerId === office.ownerId)
      : [];

    tab.innerHTML = `
      <button id="btnBackDirList" class="btn-outline btn-sm" style="margin-bottom:12px">${t("backToOffices")}</button>
      <div class="agency-profile-banner">
        <div class="agency-name-row">
          <h2 style="font-size:18px;color:#fff">${escapeHtml(getLocalizedText(office.name))}</h2>
          ${office.verified ? `<span class="blue-check">✓</span>` : ""}
        </div>
        <div style="font-size:12px;color:#F0D98C;margin-top:4px">
          ${office.license ? `${t("licenseNo")} ${escapeHtml(office.license)} • ` : ""}📍 ${escapeHtml(getLocalizedText(office.city))}
        </div>
        ${!office.verified ? `<div style="margin-top:6px"><span class="status-badge status-pending">${t("notActivatedBadge")}</span></div>` : ""}
        <p>${escapeHtml(getLocalizedText(office.about))}</p>
        <div class="actions-row">
          ${office.ownerId ? `<button class="btn-contact btn-chat btn-chat-dir-office" data-uid="${office.ownerId}" data-name="${escapeHtml(getLocalizedText(office.name))}">💬 ${t("contactChat")}</button>` : ""}
          ${office.phone ? `<a class="btn-contact btn-wa" target="_blank" href="${formatWhatsAppUrl(office.phone)}">🟢 ${t("contactWhatsApp")}</a>` : ""}
          ${office.phone ? `<a class="btn-contact btn-call" href="tel:${escapeHtml(office.phone)}">📞 ${escapeHtml(office.phone)}</a>` : ""}
        </div>
      </div>
      ${isCenter
        ? `<div class="company-info-banner">${isAr ? "تُنشر كورسات هذا المركز باسم <b>منصة آفاق</b> بعد المراجعة والاعتماد." : "Courses from this center are published under <b>Afaq Platform</b> after review."}</div>
           <div class="home-block-title"><span>🎓 ${isAr ? "كورسات بالتعاون مع المركز" : "Courses with this Center"} (${centerCourses.length})</span></div>
           <div id="singleCenterCoursesBox"></div>`
        : `<div class="home-block-title"><span>${isAr ? meta.postsAr : meta.postsEn} (${officePosts.length})</span></div>
           <div id="singleDirPostsBox"></div>`
      }
    `;

    document.getElementById("btnBackDirList").addEventListener("click", () => {
      s.selectedOfficeId = null;
      renderTileDirectoryView(ctx);
    });
    tab.querySelector(".btn-chat-dir-office")?.addEventListener("click", (e) => {
      ctx.startDirectChat(e.currentTarget.dataset.uid, e.currentTarget.dataset.name);
    });

    if (isCenter) {
      const box = document.getElementById("singleCenterCoursesBox");
      if (!centerCourses.length) {
        box.innerHTML = `<div class="card empty-state"><p>${isAr ? "لا توجد كورسات منشورة بالتعاون مع هذا المركز حالياً." : "No published courses with this center yet."}</p></div>`;
      } else {
        box.innerHTML = centerCourses.map((c) => `
          <div class="course-card">
            <h3>${escapeHtml(getLocalizedText(c.title))}</h3>
            <div class="muted-xs" style="margin-bottom:6px">📅 ${escapeHtml(c.startDate || "")} • 💰 ${c.priceEGP || 0} ${t("egp")}</div>
            <button class="btn-primary btn-sm btn-enroll-cc" data-cid="${c.id}">${t("enrollNowBtn")}</button>
          </div>
        `).join("");
        box.querySelectorAll(".btn-enroll-cc").forEach((b) =>
          b.addEventListener("click", () => {
            const crs = centerCourses.find((x) => x.id === b.dataset.cid);
            if (crs) ctx.openCourseBookingModal(crs);
          })
        );
      }
    } else {
      ctx.renderOfficePostsList(document.getElementById("singleDirPostsBox"), officePosts, meta.emptyPostsAr);
    }
    return;
  }

  const prevQ = document.getElementById("dirSearchInput")?.value || "";
  const isCoursesOnly = dirType === "courses";
  const isCentersOnly = dirType === "centers";
  const canPublishHere = isCoursesOnly
    ? (isSuperAdmin() || isTrainerOrCenter())
    : isCentersOnly
      ? false
      : (isSuperAdmin() || state.userData?.role === dirType);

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
          ? "🏫 دليل مراكز التدريب والأكاديميات المسجّلة — المراكز لا تنشر منشورات مباشرة، وإنما تُنشر كورساتها باسم <b>منصة آفاق بالتعاون مع المركز</b> بعد المراجعة."
          : "🏫 Registered Training Centers directory — centers do not post directly; their courses are published under <b>Afaq Platform</b> after review."}
      </div>
    ` : ""}

    ${(!isCoursesOnly && !isCentersOnly) ? `
      <div class="sub-tabs">
        <button class="sub-tab-btn ${subTab === "posts" ? "active" : ""}" data-dirtab="posts">${isAr ? meta.postsAr : meta.postsEn}</button>
        <button class="sub-tab-btn ${subTab === "pages" ? "active" : ""}" data-dirtab="pages">${isAr ? meta.pagesAr : meta.pagesEn}</button>
      </div>
    ` : ""}

    <div class="search-box">
      <input type="text" id="dirSearchInput" list="professionsCatalogList" placeholder="${isAr ? "ابحث هنا بالاسم أو التخصص..." : "Search by name or specialty..."}" value="${escapeHtml(prevQ)}" />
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
  const drawOfficeCards = (area, list, emptyMsg, hidePostCount = false) => {
    if (!list.length) {
      area.innerHTML = `<div class="card empty-state"><p>${emptyMsg}</p></div>`;
      return;
    }
    area.innerHTML = list.map((ag) => {
      const count = hidePostCount ? 0 : s.agencyPosts.filter((p) => p.agencyId === ag.id).length;
      return `
        <div class="job-card">
          <div class="job-card-head">
            <div>
              <div class="agency-name-row">
                <span class="job-title">${escapeHtml(getLocalizedText(ag.name))}</span>
                ${ag.verified ? `<span class="blue-check">✓</span>` : ""}
              </div>
              <div class="job-company">📍 ${escapeHtml(getLocalizedText(ag.city))}</div>
            </div>
            ${!hidePostCount
              ? (ag.verified
                  ? `<span class="job-tag">${count} ${t("postsCountLabel")}</span>`
                  : `<span class="status-badge status-pending">${t("notActivatedBadge")}</span>`)
              : (ag.verified
                  ? `<span class="verified-pill">✓ ${isAr ? "معتمد" : "Verified"}</span>`
                  : `<span class="status-badge status-pending">${t("notActivatedBadge")}</span>`)}
          </div>
          <p class="job-desc">${escapeHtml(getLocalizedText(ag.about))}</p>
          <button class="btn-outline btn-sm btn-open-dir-office" data-oid="${ag.id}">${t("openOfficePage")}</button>
        </div>
      `;
    }).join("");

    area.querySelectorAll(".btn-open-dir-office").forEach((btn) => {
      btn.addEventListener("click", () => {
        s.selectedOfficeId = btn.dataset.oid;
        renderTileDirectoryView(ctx);
      });
    });
  };

  const drawBody = () => {
    const area = document.getElementById("dirContentArea");
    if (!area) return;
    const q = (searchInp.value || "").trim().toLowerCase();

    if (isCoursesOnly) {
      const list = getEffectiveCourses().filter((c) =>
        [c.title?.ar, c.title?.en, c.body?.ar, c.body?.en, c.providerName, c.providerDisplay]
          .filter(Boolean).join(" ").toLowerCase().includes(q)
      );
      if (!list.length) {
        area.innerHTML = `<div class="card empty-state"><p>${meta.emptyPostsAr}</p></div>`;
        return;
      }
      area.innerHTML = list.map((c) => `
        <div class="course-card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px">
            <h3>${escapeHtml(getLocalizedText(c.title))}</h3>
            <span class="job-tag afaq-badge">آفاق | Afaq</span>
          </div>
          <div class="course-meta">
            <span class="job-tag">📅 ${t("courseStarts")} ${escapeHtml(c.startDate || "2027-01-15")}</span>
            ${c.duration ? `<span class="job-tag">⏱ ${escapeHtml(getLocalizedText(c.duration))}</span>` : ""}
          </div>
          <div class="muted-xs" style="font-weight:800;color:var(--navy);margin-bottom:6px">👨‍🏫 ${escapeHtml(getCourseProviderLine(c, isAr))}</div>
          <p class="job-desc">${escapeHtml(getLocalizedText(c.body))}</p>
          <div class="course-prices">
            <div>
              ${c.marketPriceEGP ? `<div class="price-old">${t("marketPriceLabel")} ${c.marketPriceEGP} ${t("egp")}</div>` : ""}
              <div class="price-new">${t("afaqPriceLabel")} ${c.priceEGP || 0} ${t("egp")}</div>
            </div>
            <div class="actions-row" style="margin-top:0">
              <button class="btn-primary btn-sm btn-dir-enroll" data-cid="${c.id}">${t("enrollNowBtn")}</button>
              ${isSuperAdmin() ? `<button class="btn-outline btn-sm btn-dir-edit-crs" data-cid="${c.id}">${t("editExtendCourseBtn")}</button>` : ""}
              ${isSuperAdmin() ? `<button class="btn-danger-outline btn-dir-cancel-crs" data-cid="${c.id}">${t("cancelCourseAdminBtn")}</button>` : ""}
            </div>
          </div>
        </div>
      `).join("");

      area.querySelectorAll(".btn-dir-enroll").forEach((b) =>
        b.addEventListener("click", () => {
          if (!state.user) {
            core().showToast(t("loginRequired"));
            document.getElementById("authModal")?.classList.remove("hidden");
            return;
          }
          const course = list.find((c) => c.id === b.dataset.cid);
          if (course) ctx.openCourseBookingModal(course);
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
      const centers = getAllOfficesByType("center").filter((o) =>
        [o.name?.ar, o.name?.en, o.city?.ar, o.city?.en, o.about?.ar, o.about?.en]
          .filter(Boolean).join(" ").toLowerCase().includes(q)
      );
      drawOfficeCards(area, centers, meta.emptyPagesAr, true);
      return;
    }

    if (subTab === "posts") {
      const posts = s.agencyPosts
        .filter((p) => (p.officeType || "agency") === dirType)
        .filter((p) =>
          [p.title?.ar, p.title?.en, p.country?.ar, p.country?.en, p.agencyName?.ar, p.agencyName?.en, p.requirements?.ar, p.requirements?.en, t(p.specialty || "specOther")]
            .filter(Boolean).join(" ").toLowerCase().includes(q)
        );
      ctx.renderOfficePostsList(area, posts, meta.emptyPostsAr);
      return;
    }

    const offices = getAllOfficesByType(dirType).filter((o) =>
      [o.name?.ar, o.name?.en, o.city?.ar, o.city?.en, o.license]
        .filter(Boolean).join(" ").toLowerCase().includes(q)
    );
    drawOfficeCards(area, offices, meta.emptyPagesAr, false);
  };

  searchInp.addEventListener("input", drawBody);
  drawBody();
}
