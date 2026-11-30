// ===== وحدة الصفحة الرئيسية والتيوبات وشاشات الأقسام (v8) =====

const ADVICE_COLORS = ["adv-c0", "adv-c1", "adv-c2", "adv-c3", "adv-c4", "adv-c5"];

const HOME_TILES = [
  { id: "tourism", icon: "🏝️", bg: "#E0F2FE", ar: "السياحة والتأشيرات", en: "Tourism & Visas" },
  { id: "agency", icon: "✈️", bg: "#FEF3C7", ar: "إلحاق العمالة", en: "Recruitment" },
  { id: "courses", icon: "🎓", bg: "#DCFCE7", ar: "الكورسات والمراكز", en: "Courses & Centers" },
  { id: "service", icon: "📄", bg: "#EDE9FE", ar: "خدمات السفر", en: "Travel Services" },
  { id: "company", icon: "🏢", bg: "#FCE7F3", ar: "الشركات المعتمدة", en: "Companies" },
  { id: "jobs_all", icon: "💼", bg: "#E0E7FF", ar: "الوظائف", en: "All Jobs" },
  { id: "jobs_afaq", icon: "⭐", bg: "#FEF9C3", ar: "وظائف آفاق", en: "Afaq Jobs" },
  { id: "jobs_seekers", icon: "👷", bg: "#FFEDD5", ar: "الباحثون عن عمل", en: "Job Seekers" },
  { id: "wallet", icon: "💳", bg: "#CCFBF1", ar: "المحفظة", en: "Wallet" }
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
    ar: "شركات السفر وإلحاق العمالة بالخارج",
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
    ar: "الكورسات والتدريبات ومراكز التدريب",
    en: "Courses & Training Centers",
    postsAr: "الكورسات والتدريبات",
    postsEn: "Courses & Training",
    pagesAr: "مراكز التدريب",
    pagesEn: "Training Centers",
    emptyPostsAr: "لا توجد كورسات مطابقة للبحث حالياً.",
    emptyPagesAr: "لا توجد مراكز تدريب أو أكاديميات مسجّلة حالياً."
  }
};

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

    <!-- 2. شبكة التيوبات (4 جنب بعض في الصف — مرنة لإضافة أي تيوبات مستقبلية) -->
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
              ${c.providerName ? `<div class="muted-xs" style="margin-top:4px">👨‍🏫 ${escapeHtml(c.providerName)}</div>` : ""}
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

    <!-- 5. شريط الإعلانات المميزة (إعلانات الإدارة + المنشورات المميّزة من المستخدمين) -->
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

  // حدث زر طلب العمالة (للشركات ومكاتب إلحاق العمالة والأدمن فقط)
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

  // أزرار الإدارة والمدربين
  document.getElementById("btnOpenHomePost")?.addEventListener("click", () => ctx.openHomePostModal());
  document.getElementById("btnOpenTrainerCourse")?.addEventListener("click", () => ctx.openTrainerCourseModal());

  // أحداث الـ 9 تيوبات
  container.querySelectorAll(".home-tile-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.tile;
      if (id === "wallet") {
        ctx.openAccountWithTab("wallet");
      } else if (id === "jobs_all") {
        ctx.openJobsWithTab("companies", "all");
      } else if (id === "jobs_afaq") {
        ctx.openJobsWithTab("afaq", "all");
      } else if (id === "jobs_seekers") {
        ctx.openJobsWithTab("seekers", "specs");
      } else {
        s.activeDirectoryType = id; // tourism | agency | courses | service | company
        s.directorySubTab = id === "courses" ? "posts" : "pages";
        s.selectedOfficeId = null;
        core().openTab("agencies");
        renderTileDirectoryView(ctx);
      }
    });
  });

  // عرض كل الكورسات
  document.getElementById("btnSeeAllCourses")?.addEventListener("click", () => {
    s.activeDirectoryType = "courses";
    s.directorySubTab = "posts";
    s.selectedOfficeId = null;
    core().openTab("agencies");
    renderTileDirectoryView(ctx);
  });

  // الضغط على أي كورس في الشريط المتحرك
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

  // حذف منشورات الرئيسية (للأدمن)
  container.querySelectorAll(".btn-del-home").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      ctx.deleteHomePost(btn.dataset.id);
    });
  });

  // زر فيسبوك لو اللينك لسه ما اتضافش من الإدارة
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

// ===== 2. شاشة عرض قسم التيوب المختار (السياحة، إلحاق العمالة، الكورسات والمراكز، خدمات السفر، الشركات المعتمدة) =====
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

  // عرض صفحة مكتب / شركة / مركز تدريب محدد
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

    const officePosts = s.agencyPosts.filter((p) => p.agencyId === office.id);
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
      <div class="home-block-title"><span>${isAr ? meta.postsAr : meta.postsEn} (${officePosts.length})</span></div>
      <div id="singleDirPostsBox"></div>
    `;

    document.getElementById("btnBackDirList").addEventListener("click", () => {
      s.selectedOfficeId = null;
      renderTileDirectoryView(ctx);
    });
    tab.querySelector(".btn-chat-dir-office")?.addEventListener("click", (e) => {
      ctx.startDirectChat(e.currentTarget.dataset.uid, e.currentTarget.dataset.name);
    });
    ctx.renderOfficePostsList(document.getElementById("singleDirPostsBox"), officePosts, meta.emptyPostsAr);
    return;
  }

  const prevQ = document.getElementById("dirSearchInput")?.value || "";
  const canPublishHere = dirType === "courses"
    ? (isSuperAdmin() || isTrainerOrCenter())
    : (isSuperAdmin() || state.userData?.role === dirType);

  tab.innerHTML = `
    <div class="jobs-toolbar">
      <div style="display:flex;align-items:center;gap:8px">
        <button id="btnBackHomeFromDir" class="btn-outline btn-sm">🏠 ${t("navHome")}</button>
        <h2 style="font-size:15.5px;color:var(--navy)">${isAr ? meta.ar : meta.en}</h2>
      </div>
      ${canPublishHere ? `
        <button id="btnDirAction" class="btn-gold btn-sm">
          ${dirType === "courses" ? t("submitTrainerCourseBtn") : t("postOfficeAdBtn")}
        </button>
      ` : ""}
    </div>

    <div class="sub-tabs">
      <button class="sub-tab-btn ${subTab === "posts" ? "active" : ""}" data-dirtab="posts">${isAr ? meta.postsAr : meta.postsEn}</button>
      <button class="sub-tab-btn ${subTab === "pages" ? "active" : ""}" data-dirtab="pages">${isAr ? meta.pagesAr : meta.pagesEn}</button>
    </div>

    <div class="search-box">
      <input type="text" id="dirSearchInput" list="professionsCatalogList" placeholder="${isAr ? "ابحث هنا بالاسم أو التخصص أو المنشور..." : "Search by name, specialty, or post..."}" value="${escapeHtml(prevQ)}" />
    </div>

    <div id="dirContentArea"></div>

    ${dirType === "agency" ? `
      <div class="legal-notice">
        <strong>${t("legalTitle")}</strong>
        <span>${t("legalText")}</span>
      </div>
    ` : ""}
  `;

  document.getElementById("btnBackHomeFromDir").addEventListener("click", () => {
    core().openTab("home");
  });

  tab.querySelectorAll("[data-dirtab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      s.directorySubTab = btn.dataset.dirtab;
      renderTileDirectoryView(ctx);
    });
  });

  document.getElementById("btnDirAction")?.addEventListener("click", () => {
    if (dirType === "courses") {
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
  const drawBody = () => {
    const area = document.getElementById("dirContentArea");
    if (!area) return;
    const q = (searchInp.value || "").trim().toLowerCase();

    // أ) قسم الكورسات ومراكز التدريب
    if (dirType === "courses") {
      if (subTab === "posts") {
        const list = getEffectiveCourses().filter((c) =>
          [c.title?.ar, c.title?.en, c.body?.ar, c.body?.en, c.providerName]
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
              ${c.providerName ? `<span class="job-tag">👨‍🏫 ${escapeHtml(c.providerName)}</span>` : ""}
            </div>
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
            const ok = await core().showConfirm({
              title: t("cancelCourseAdminBtn"),
              bodyHtml: t("cancelCourseConfirm")
            });
            if (ok) await ctx.handleAdminCancelCourse(course);
          })
        );
        return;
      }

      // مراكز التدريب والكورسات المسجلة
      const centers = getAllOfficesByType("center").filter((o) =>
        [o.name?.ar, o.name?.en, o.city?.ar, o.city?.en, o.about?.ar, o.about?.en]
          .filter(Boolean).join(" ").toLowerCase().includes(q)
      );
      drawOfficeCards(area, centers, meta.emptyPagesAr);
      return;
    }

    // ب) أقسام السياحة / إلحاق العمالة / خدمات السفر / الشركات المعتمدة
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
    drawOfficeCards(area, offices, meta.emptyPagesAr);
  };

  const drawOfficeCards = (area, list, emptyMsg) => {
    if (!list.length) {
      area.innerHTML = `<div class="card empty-state"><p>${emptyMsg}</p></div>`;
      return;
    }
    area.innerHTML = list.map((ag) => {
      const count = s.agencyPosts.filter((p) => p.agencyId === ag.id).length;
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
            ${ag.verified
              ? `<span class="job-tag">${count} ${t("postsCountLabel")}</span>`
              : `<span class="status-badge status-pending">${t("notActivatedBadge")}</span>`}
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

  searchInp.addEventListener("input", drawBody);
  drawBody();
}
